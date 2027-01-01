// Checks a backup file before it may replace anything. Every record is brought
// into the shape the app expects: what can be repaired is repaired, records that
// make no sense (a workout without a date) are left out and counted. At the end
// the calculations are run on a copy, so data that would break a screen is
// refused while the current data is still in place.
import { migrate, usable, defaultSettings } from './state.js';
import { isoDate, fromIso, plural, MAX_KG } from './util.js';
import { MEALS } from './nutrition.js';
import { POSES } from './photos.js';
import { allExercises, statsChanged } from './stats.js';
import { recommend } from './progression.js';
import { formReport } from './analysis.js';
import { buildReport } from './reports.js';
import { planStatus, experimentOf, nextSession } from './experiment.js';
import { programsOf, nextFullSession, programResult, CORE } from './programs.js';
import { YEAR, YEAR_KEY, YEAR_LIFTS, openTests, suggestions, isYear } from './yearState.js';
import { liftProgramsOf, liftResults, nextLiftSession } from './liftPrograms.js';
import { weekPlanOf, todayPlan, planAhead } from './weekPlan.js';
import { waitingYear, dataOn } from './yearWaiting.js';
import { tagOldWarmups } from './repairs.js';

const isLift = l => CORE.includes(l);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const list = v => (Array.isArray(v) ? v : []);
const text = (v, max = 100000) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '').slice(0, max);
const num = (v, min = -Infinity, max = Infinity) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.trim().replace(',', '.')) : NaN;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const idx = v => (Number.isInteger(v) && v >= 0 && v < 100000 ? v : null);
const time = v => (typeof v === 'string' && /^([01]?\d|2[0-3]):[0-5]\d$/.test(v) ? v : null);
const day = v => {
  if (typeof v !== 'string' || !/^(19|20|21)\d\d-\d\d-\d\d$/.test(v)) return null;
  return isoDate(fromIso(v)) === v ? v : null;
};
// Ids end up in file names, links and attributes. The same id always becomes the
// same one, so references between records keep working.
export const safeId = v => text(v, 80).replace(/[^\w.:-]/g, '_').replace(/\.{2,}/g, '_');
let made = 0;
const newId = () => `u${Date.now().toString(36)}${(made++).toString(36)}`;

// Drops keys that are undefined, so a repaired record looks like a stored one.
const tidy = o => { for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; };
const link = v => (isObj(v) && safeId(v.id) && idx(v.idx) != null ? { ...v, id: safeId(v.id), idx: v.idx } : undefined);

function cleanSet(s, live) {
  if (!isObj(s)) return null;
  const extra = { warm: s.warm ? true : undefined, note: text(s.note) || undefined, rpe: num(s.rpe, 1, 10) ?? undefined };
  // A set of the workout in progress holds what was typed, possibly nothing yet.
  if (live) return tidy({ ...s, ...extra, kg: text(s.kg, 12), reps: text(s.reps, 12), done: s.done === true, doneAt: num(s.doneAt, 1) ?? undefined });
  const kg = s.kg == null || s.kg === '' ? 0 : num(s.kg, 0, MAX_KG), reps = s.reps == null || s.reps === '' ? 0 : num(s.reps, 0, 100000);
  if (kg == null || reps == null) return null;
  return tidy({ ...s, ...extra, kg, reps });
}

function cleanExercise(ex, lost, live) {
  if (!isObj(ex) || !Array.isArray(ex.sets)) return null;
  const sets = ex.sets.map(s => cleanSet(s, live)).filter(Boolean);
  lost.sets += ex.sets.length - sets.length;
  return tidy({
    ...ex, name: text(ex.name, 200).trim() ? text(ex.name, 200) : 'Vaja', muscle: text(ex.muscle, 100), sets, note: text(ex.note) || undefined,
    ss: typeof ex.ss === 'number' ? num(ex.ss) ?? undefined : safeId(ex.ss) || undefined,
    program: link(ex.program), liftProgram: link(ex.liftProgram)
  });
}

function cleanWorkout(w, lost) {
  if (!isObj(w) || !day(w.dateISO) || !Array.isArray(w.exercises)) return null;
  const exercises = w.exercises.map(e => cleanExercise(e, lost)).filter(Boolean);
  if (w.exercises.length && !exercises.length) return null;
  lost.exercises += w.exercises.length - exercises.length;
  return tidy({ ...w, id: safeId(w.id) || newId(), name: text(w.name, 200) || 'Trening', durationMin: num(w.durationMin, 0, 6000) ?? 0, exercises, program: link(w.program) });
}

const liftLink = s => {
  const l = isObj(s) && isLift(s.lift) ? link(s) : undefined;
  if (l && 'skips' in l) l.skips = list(l.skips).filter(i => idx(i) != null);
  return l;
};

function cleanActive(w, lost) {
  if (!isObj(w) || !num(w.startedAt, 1) || !Array.isArray(w.exercises)) return null;
  const r = isObj(w.rest) && num(w.rest.until, 1) && num(w.rest.total, 1, 86400) ? { ...w.rest, next: text(w.rest.next, 300) } : undefined;
  return tidy({
    ...w, id: safeId(w.id) || newId(), name: text(w.name, 200), exercises: w.exercises.map(e => cleanExercise(e, lost, true)).filter(Boolean),
    programSession: link(w.programSession), rest: r,
    liftSessions: Array.isArray(w.liftSessions) ? w.liftSessions.map(liftLink).filter(Boolean) : undefined
  });
}

function cleanMorning(e) {
  if (!isObj(e)) return null;
  const fix = { weight: v => num(v, 20, 400), waist: v => num(v, 20, 300), bed: time, wake: time, note: v => text(v), quality: v => num(v, 0, 5), mood: v => num(v, 0, 5), energy: v => num(v, 0, 10), stress: v => num(v, 0, 10) };
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, fix[k] ? fix[k](v) : v]));
}

function cleanTemplate(t) {
  if (!isObj(t) || !Array.isArray(t.exercises)) return null;
  const exercises = t.exercises.filter(e => isObj(e) && text(e.name).trim())
    .map(e => tidy({ ...e, name: text(e.name, 200), muscle: text(e.muscle, 100), sets: num(e.sets, 1, 50) ?? undefined }));
  return { ...t, id: safeId(t.id) || newId(), name: text(t.name, 200) || 'Predloga', summary: text(t.summary, 300), exercises };
}

// What the one-year program keeps on its entry (yearState.js); null when its
// weights could not be calculated from it.
function cleanYear(y, lost) {
  if (!isObj(y)) return null;
  const phases = YEAR.phases.length, week = idx, kg = v => num(v, 1, MAX_KG), perLift = (o, fn) => Object.fromEntries(YEAR_LIFTS.map(l => [l, fn(isObj(o) ? o[l] : null, l)]));
  const sequence = list(y.sequence).map(s => (isObj(s) && num(s.phase, 1, phases) && num(s.week, 1, YEAR.weeksPerPhase) && idx(s.phase) && idx(s.week) ? { phase: s.phase, week: s.week, repeat: idx(s.repeat) ?? 0 } : null));
  if (!sequence.length || sequence.includes(null)) return null;
  const maxes = perLift(y.maxes, o => list(o).filter(m => isObj(m) && kg(m.value) && week(m.fromSeq)).map(m => tidy({
    ...m, value: kg(m.value), kind: ['start', 'tested', 'estimated', 'set'].includes(m.kind) ? m.kind : 'set', atSeq: week(m.atSeq) ?? undefined, dateISO: day(m.dateISO) || undefined,
    any: m.any === true || undefined, rm: isObj(m.rm) && kg(m.rm.set) ? { before: kg(m.rm.before), set: kg(m.rm.set) } : undefined,
    old: kg(m.old) ?? undefined, done: week(m.done) ?? undefined, why: text(m.why, 20) || undefined, workoutId: safeId(m.workoutId) || undefined,
    ...('weight' in m ? { weight: kg(m.weight), reps: num(m.reps, 1, 100), rpe: num(m.rpe, 1, 10) } : {})
  })));
  const goals = perLift(y.goals, kg), goalKg = perLift(y.goalKg, kg), planned = perLift(y.planned, o => (Array.isArray(o) && o.length === phases + 1 && o.every(kg) ? o.map(kg) : null));
  if (YEAR_LIFTS.some(l => !maxes[l].some(m => m.fromSeq === 1) || !goals[l] || !goalKg[l] || !planned[l])) return null;
  for (const l of YEAR_LIFTS) lost.maxes += list(y.maxes[l]).length - maxes[l].length;
  const short = Object.fromEntries(Object.entries(isObj(y.short) ? y.short : {}).filter(([q, n]) => /^\d{1,3}$/.test(q) && (n === 3 || n === 4)));
  return tidy({
    ...y, sequence, maxes, goals, goalKg, planned, old: idx(y.old) ?? undefined, short: Object.keys(short).length ? short : undefined,
    settings: isObj(y.settings) ? tidy({ homeRack: y.settings.homeRack === true, was: list(y.settings.was).some(w => isObj(w) && week(w.upTo)) ? y.settings.was.filter(w => isObj(w) && week(w.upTo)).map(w => ({ upTo: w.upTo, homeRack: w.homeRack === true })) : undefined }) : undefined,
    weekGoal: isObj(y.weekGoal) && num(y.weekGoal.was, 1, 14) && num(y.weekGoal.set, 1, 14) ? { was: num(y.weekGoal.was), set: num(y.weekGoal.set) } : undefined,
    tests: Array.isArray(y.tests) ? y.tests.filter(t => isObj(t) && week(t.seq) && YEAR_LIFTS.includes(t.lift) && ['kept', 'later'].includes(t.how)).map(t => tidy({ ...t, iso: day(t.iso) || undefined })) : undefined,
    seen: isObj(y.seen) ? Object.fromEntries(Object.entries(y.seen).filter(([l, q]) => YEAR_LIFTS.includes(l) && week(q))) : undefined,
    asked: isObj(y.asked) ? Object.fromEntries(Object.entries(y.asked).map(([k, v]) => [safeId(k), text(v, 40)])) : undefined
  });
}

// { id, key, startISO, … } of a running or finished program.
function cleanEntry(e, lost) {
  if (!isObj(e) || !safeId(e.id) || !safeId(e.key) || !day(e.startISO)) return null;
  const year = e.key === YEAR_KEY ? cleanYear(e.year, lost) : undefined;
  if (year === null) return null;
  const ints = v => list(v).filter(i => idx(i) != null);
  const maxes = isObj(e.oneRm) ? Object.fromEntries(CORE.map(l => [l, num(e.oneRm[l], 1, MAX_KG)]).filter(([, v]) => v)) : num(e.oneRm, 1, MAX_KG) ?? undefined;
  return tidy({
    ...e, id: safeId(e.id), key: safeId(e.key), year, oneRm: maxes, basis: num(e.basis, 1, MAX_KG) ?? undefined, endISO: day(e.endISO) || undefined,
    lift: isLift(e.lift) ? e.lift : undefined, stance: text(e.stance, 20) || undefined, weeks: idx(e.weeks) || undefined,
    firstDay: idx(e.firstDay) || undefined, planIdx: idx(e.planIdx) ?? undefined, breakOk: day(e.breakOk) || undefined,
    days: Array.isArray(e.days) ? ints(e.days).filter(i => i < 7) : undefined,
    edits: Array.isArray(e.edits) ? e.edits.filter(x => isObj(x) && isLift(x.lift) && num(x.kg, 1, MAX_KG) && num(x.old, 1, MAX_KG))
      .map(x => ({ ...x, kg: num(x.kg), old: num(x.old), at: idx(x.at) ?? 0, done: ints(x.done), iso: day(x.iso) || day(e.startISO), why: text(x.why, 40) })) : undefined,
    skipped: Array.isArray(e.skipped) ? e.skipped.filter(x => isObj(x) && idx(x.idx) != null).map(x => ({ ...x, iso: day(x.iso) || day(e.startISO) })) : undefined,
    steps: Array.isArray(e.steps) ? e.steps.filter(x => isObj(x) && num(x.step, 0.1, 20)).map(x => ({ ...x, step: num(x.step), done: ints(x.done) })) : undefined,
    result: isObj(e.result) ? { ...e.result, kind: text(e.result.kind, 10), kg: num(e.result.kg, 0, MAX_KG) ?? 0, before: num(e.result.before, 0, MAX_KG), ...('after' in e.result ? { after: num(e.result.after, 0, MAX_KG) } : {}) } : undefined
  });
}

const history = (st, lost) => list(st.history).map(e => cleanEntry(e, lost)).filter(e => { if (!e) lost.programs++; return !!e; });
function running(e, lost) {
  if (e == null) return null;
  const c = cleanEntry(e, lost);
  if (!c) lost.programs++;
  return c;
}

function cleanBenchPlan(p) {
  if (!isObj(p) || !Array.isArray(p.items) || !p.items.length || !num(p.basis, 1, MAX_KG)) return undefined;
  const items = p.items.map(it => (isObj(it) && safeId(it.key) && day(it.startISO) && day(it.endISO) && Array.isArray(it.forecast) && it.forecast.length === 3 && it.forecast.every(f => num(f) != null)
    ? { ...it, key: safeId(it.key), weeks: idx(it.weeks) || 6, why: text(it.why, 1000), sets: typeof it.sets === 'number' ? it.sets : text(it.sets, 300) } : null));
  if (items.some(i => !i)) return undefined;
  const b = p.breakWeek;
  return { ...p, id: safeId(p.id), basis: num(p.basis), endISO: day(p.endISO) || items[items.length - 1].endISO, createdISO: day(p.createdISO) || items[0].startISO, items, breakWeek: isObj(b) && day(b.startISO) && day(b.endISO) ? b : null };
}

// The one-year program that begins later (yearWaiting.js).
function cleanWaiting(w) {
  if (!isObj(w) || !day(w.startISO) || fromIso(w.startISO).getDay() !== 1) return null;
  const kg = o => Object.fromEntries(YEAR_LIFTS.map(l => [l, num(isObj(o) ? o[l] : null, 1, MAX_KG)]).filter(([, v]) => v));
  const maxes = kg(w.maxes), goalKg = kg(w.goalKg), days = [...new Set(list(w.days).filter(i => idx(i) != null && i < 7))].sort();
  return YEAR_LIFTS.every(l => maxes[l] && goalKg[l]) && days.length ? { maxes, goalKg, startISO: w.startISO, days, homeRack: w.homeRack === true, known: kg(w.known) } : null;
}
function cleanPrograms(d, lost) {
  if (d.programs != null) {
    const p = isObj(d.programs) ? d.programs : {}, rm = isObj(p.oneRm) ? p.oneRm : {};
    const waiting = cleanWaiting(p.waiting);
    if (p.waiting != null && !waiting) lost.programs++;
    d.programs = { ...p, oneRm: Object.fromEntries(CORE.map(l => [l, num(rm[l], 1, MAX_KG)]).filter(([, v]) => v)), active: running(p.active, lost), history: history(p, lost) };
    delete d.programs.waiting;
    if (waiting) d.programs.waiting = waiting;
  }
  if (d.liftPrograms != null) {
    const p = isObj(d.liftPrograms) ? d.liftPrograms : {}, active = {};
    for (const [lift, e] of Object.entries(isObj(p.active) ? p.active : {})) {
      if (!isLift(lift) || e == null) continue;
      const c = running(e, lost);
      if (c) active[lift] = { ...c, lift };
    }
    d.liftPrograms = { ...p, active, history: history(p, lost).filter(e => e.lift) };
  }
  if (d.experiment != null) {
    const p = isObj(d.experiment) ? d.experiment : {}, base = experimentOf({}).oneRm;
    d.experiment = tidy({ ...p, oneRm: num(p.oneRm, 1, MAX_KG) ?? base, active: running(p.active, lost), history: history(p, lost), plan: cleanBenchPlan(p.plan) });
  }
  if (d.weekPlan != null) {
    const days = isObj(d.weekPlan) && Array.isArray(d.weekPlan.days) && d.weekPlan.days.length === 7 ? d.weekPlan.days : null;
    if (!days) delete d.weekPlan;
    else d.weekPlan = tidy({ ...d.weekPlan, moves: cleanMoves(d.weekPlan.moves), days: days.map(x => ({ ...(isObj(x) ? x : {}), templateId: (isObj(x) && safeId(x.templateId)) || null, lifts: list(isObj(x) && x.lifts).filter(l => l === 'full' || isLift(l)) })) });
  }
}

// Sessions put on another day (moves.js).
function cleanMoves(m) {
  const out = {};
  for (const slot of [...CORE, 'full']) {
    const x = isObj(m) ? m[slot] : null;
    if (!isObj(x) || !safeId(x.id) || !isObj(x.at)) continue;
    const at = {};
    for (const [ord, v] of Object.entries(x.at)) if (/^\d{1,5}$/.test(ord) && isObj(v) && day(v.iso)) at[ord] = { iso: v.iso, ...(day(v.week) ? { week: v.week } : {}) };
    if (Object.keys(at).length) out[slot] = { id: safeId(x.id), at };
  }
  return Object.keys(out).length ? out : undefined;
}

const per100 = p => Object.fromEntries(['kcal', 'protein', 'carbs', 'fat'].map(k => [k, isObj(p) ? num(p[k], 0, 10000) : null]));
const foodBase = e => ({ ...e, name: text(e.name, 300) || 'Živilo', brand: text(e.brand, 200), code: text(e.code, 60), per100: per100(e.per100), servingG: num(e.servingG, 0.1, 100000) });
function cleanNutrition(n, lost) {
  const log = {}, products = {};
  for (const [iso, entries] of Object.entries(isObj(n.log) ? n.log : {})) {
    const good = day(iso) ? list(entries).filter(isObj).map(e => ({ ...foodBase(e), id: safeId(e.id) || newId(), grams: num(e.grams, 0, 1000000) ?? 0, meal: MEALS.some(m => m.key === e.meal) ? e.meal : 'snack', productKey: text(e.productKey, 200) || null })) : [];
    lost.food += list(entries).length - good.length;
    if (good.length) log[iso] = good;
  }
  for (const [key, p] of Object.entries(isObj(n.products) ? n.products : {})) {
    if (isObj(p)) products[key] = { ...foodBase(p), key, source: text(p.source, 20) }; else lost.food++;
  }
  const known = new Set(Object.keys(products)), favorites = [...new Set(list(n.favorites))].filter(k => known.has(k));
  return { ...n, log, products, ...(n.favorites != null ? { favorites } : {}) };
}

function cleanSettings(s) {
  const def = defaultSettings(), out = { ...s };
  for (const [k, v] of Object.entries(def)) {
    if (v === null || !(k in out)) continue;
    if (typeof out[k] !== typeof v || Array.isArray(out[k]) !== Array.isArray(v) || out[k] === null) out[k] = v;
  }
  if (!/^#[0-9a-f]{6}$/i.test(out.accent || def.accent)) out.accent = def.accent;
  if (!time(out.morningTime || def.morningTime)) out.morningTime = def.morningTime;
  if (!['S', 'M', 'L'].includes(out.textSize)) out.textSize = def.textSize;
  out.userName = text(out.userName, 100);
  out.themePick = text(out.themePick, 20) || null;
  out.goalWeightKg = num(out.goalWeightKg, 20, 400);
  for (const k of ['lastBackupAt', 'lastAutoBackupAt']) out[k] = num(out[k], 1);
  for (const [k, min, max] of [['goalPerWeek', 0, 14], ['defaultRestSec', 5, 3600], ['loadStep', 0.1, 20], ['barKg', 0, 100], ['plateauWeeks', 2, 16]]) if (k in out) out[k] = num(out[k], min, max) ?? def[k];
  if (out.plates) out.plates = out.plates.map(p => num(p, 0.1, 100)).filter(Boolean);
  if (out.plates && !out.plates.length) out.plates = def.plates;
  const pairs = (o, fn) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).map(([k, v]) => [k, fn(v)]).filter(([, v]) => v != null));
  if (out.restByExercise) out.restByExercise = pairs(out.restByExercise, v => num(v, 0, 3600));
  if (out.toggles) out.toggles = pairs(out.toggles, v => (typeof v === 'boolean' ? v : null));
  if (out.nutritionGoals != null) out.nutritionGoals = pairs(out.nutritionGoals, v => num(v, 0, 100000));
  if (out.progression != null) out.progression = pairs(out.progression, v => (isObj(v) ? pairs(v, x => (typeof x === 'boolean' || Number.isFinite(x) ? x : typeof x === 'string' ? safeId(x) : null)) : null));
  return out;
}

// Runs what the screens calculate. Works on a copy: these functions fill in data.
function tryOut(data, now = new Date()) {
  const d = migrate(JSON.parse(JSON.stringify(data)));
  tagOldWarmups(d);
  for (const e of allExercises(d)) recommend(d, e.name, now);
  formReport(d, now);
  for (const kind of ['week', 'month']) buildReport(d, kind, now, now);
  experimentOf(d); planStatus(d); nextSession(d, now);
  const full = programsOf(d);
  nextFullSession(d, now);
  for (const h of full.history) programResult(d, h);
  openTests(d, now);
  if (isYear(full.active)) suggestions(d, full.active, now);
  const lifts = liftProgramsOf(d);
  for (const lift of Object.keys(lifts.active)) nextLiftSession(d, lift, now);
  for (const h of [...Object.values(lifts.active), ...lifts.history]) liftResults(d, h);
  weekPlanOf(d); todayPlan(d, now); planAhead(d, now);
  const waiting = waitingYear(d);
  if (waiting) planAhead(dataOn(d, fromIso(waiting.startISO)), fromIso(waiting.startISO));
}
function worksWith(data) {
  try { tryOut(data); return null; } catch (e) { return e; } finally { statsChanged(); }
}

const FORMS = [
  ['workouts', ['trening', 'treninga', 'treningi', 'treningov']], ['exercises', ['vaja', 'vaji', 'vaje', 'vaj']], ['sets', ['serija', 'seriji', 'serije', 'serij']],
  ['mornings', ['jutranji vpis', 'jutranja vpisa', 'jutranji vpisi', 'jutranjih vpisov']], ['templates', ['predloga', 'predlogi', 'predloge', 'predlog']],
  ['programs', ['program', 'programa', 'programi', 'programov']], ['maxes', ['max programa', 'maksa programa', 'maksi programa', 'maksov programa']], ['photos', ['slika', 'sliki', 'slike', 'slik']], ['food', ['vnos hrane', 'vnosa hrane', 'vnosi hrane', 'vnosov hrane']]
];

// { data, files, lost } or { error }. lost: "2 treninga, 1 serija" — records that
// could not be read and are left out; '' when everything is there.
export function readBackup(raw) {
  let d = null;
  // An own "__proto__" key would change how the objects behave.
  try { d = JSON.parse(raw, (k, v) => (k === '__proto__' ? undefined : v)); } catch (e) { /* not JSON */ }
  if (!usable(d) || !isObj(d.settings)) return { error: 'Datoteke ni bilo mogoče prebrati. Izberi datoteko .json, ki jo je naredila ta aplikacija.' };
  const lost = { workouts: 0, exercises: 0, sets: 0, mornings: 0, templates: 0, programs: 0, maxes: 0, photos: 0, food: 0 };
  // A whole section of the wrong kind counts as one unreadable record.
  if (d.wellness != null && !isObj(d.wellness)) lost.mornings++;
  if (d.templates != null && !Array.isArray(d.templates)) lost.templates++;
  if (d.photos != null && !Array.isArray(d.photos)) lost.photos++;
  if (d.nutrition != null && !isObj(d.nutrition)) lost.food++;
  const rawFiles = isObj(d.photoFiles) ? d.photoFiles : {};
  delete d.photoFiles;

  const total = d.workouts.length;
  d.workouts = d.workouts.map(w => cleanWorkout(w, lost)).filter(Boolean);
  lost.workouts = total - d.workouts.length;
  if (total && !d.workouts.length) return { error: 'V datoteki ni nobenega berljivega treninga, zato je nisem uporabil. Podatki v aplikaciji so ostali, kot so bili.' };
  if (d.trash != null) d.trash = list(d.trash).filter(isObj).map(t => ({ at: num(t.at, 0) ?? 0, pos: num(t.pos, 0) ?? 0, workout: cleanWorkout(t.workout, { exercises: 0, sets: 0 }) })).filter(t => t.workout);
  d.settings = cleanSettings(d.settings);
  d.meta = isObj(d.meta) ? d.meta : {};
  delete d.meta.intro; // whoever has a backup is not new here
  if (d.meta.seenReports != null) d.meta.seenReports = list(d.meta.seenReports).filter(k => typeof k === 'string');
  const mornings = {};
  for (const [iso, e] of Object.entries(isObj(d.wellness) ? d.wellness : {})) {
    const c = day(iso) && cleanMorning(e);
    if (c) mornings[iso] = c; else lost.mornings++;
  }
  d.wellness = mornings;
  if (d.wellnessSkips != null) d.wellnessSkips = Object.fromEntries(Object.entries(isObj(d.wellnessSkips) ? d.wellnessSkips : {}).filter(([iso, s]) => day(iso) && isObj(s)).map(([iso, s]) => [iso, { ...s, reason: text(s.reason, 200) }]));
  const templates = list(d.templates).map(cleanTemplate);
  d.templates = templates.filter(Boolean);
  lost.templates += templates.length - d.templates.length;
  if (d.activeWorkout != null) {
    d.activeWorkout = cleanActive(d.activeWorkout, lost);
    if (!d.activeWorkout) lost.workouts++;
  } else d.activeWorkout = null;
  cleanPrograms(d, lost);
  if (d.nutrition != null) d.nutrition = cleanNutrition(isObj(d.nutrition) ? d.nutrition : {}, lost);

  const files = {};
  for (const [id, b64] of Object.entries(rawFiles)) if (safeId(id) && typeof b64 === 'string' && b64 && !/[^A-Za-z0-9+/=\s]/.test(b64)) files[safeId(id)] = b64;
  if (d.photos != null) {
    const photos = list(d.photos);
    d.photos = photos.filter(p => isObj(p) && safeId(p.id) && day(p.dateISO))
      .map(p => ({ ...p, id: safeId(p.id), pose: POSES.some(x => x.key === p.pose) ? p.pose : 'other', w: num(p.w, 1) ?? 3, h: num(p.h, 1) ?? 4, at: num(p.at, 0) ?? 0 }));
    lost.photos += photos.length - d.photos.length;
  }
  const listed = new Set(list(d.photos).map(p => p.id));
  for (const id of Object.keys(files)) if (!listed.has(id)) delete files[id];

  let error = worksWith(d);
  if (error) {
    // The log matters most: without the state of the programs it may still work.
    const bare = { ...d };
    for (const k of ['programs', 'liftPrograms', 'weekPlan', 'experiment']) delete bare[k];
    if (d.experiment) bare.experiment = { oneRm: d.experiment.oneRm, active: null, history: [] };
    if (worksWith(bare)) return { error: `Podatki v datoteki so poškodovani (${error.message}), zato je nisem uporabil. Podatki v aplikaciji so ostali, kot so bili.` };
    d = bare;
    lost.programs = Math.max(1, lost.programs);
  }
  return { data: d, files, lost: FORMS.filter(([k]) => lost[k] > 0).map(([k, f]) => plural(lost[k], f)).join(', ') };
}

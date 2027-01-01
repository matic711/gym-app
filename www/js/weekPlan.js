// Weekly plan: for every weekday a template (e.g. Pull) and the program
// sessions of single lifts (deadlift program, bench experiment). "Danes" on
// Domov builds today's workout from it: program lifts first, then the template.
import { dowMon, addDays, isoDate, fromIso, startOfWeek, same } from './util.js';
import { setMove } from './moves.js';
import { LIFTS, programsOf, fullProgramByKey, nextFullSession, workoutForSession, sessionPrescription, sessionsOf as fullSessionsOf, weekOf } from './programs.js';
import { liftProgramsOf, liftProgramByKey, nextLiftSession, liftWorkoutExercises, liftPrescription, whereText, upcomingLiftIdx } from './liftPrograms.js';
import { experimentOf, nextSession as nextBenchSession, sessionPlan as benchSessionPlan } from './experiment.js';
import { DAYS_PER_WEEK, dayNo, earliest, daysFit, weekLength, isYear } from './yearState.js';

export const DAY_NAMES = ['Ponedeljek', 'Torek', 'Sreda', 'Četrtek', 'Petek', 'Sobota', 'Nedelja'];
export const DAY_SHORT = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned'];

export function weekPlanOf(data) {
  if (!data.weekPlan || !Array.isArray(data.weekPlan.days) || data.weekPlan.days.length !== 7) {
    data.weekPlan = { days: Array.from({ length: 7 }, () => ({ templateId: null, lifts: [] })) };
  }
  return data.weekPlan;
}

export function planConfigured(data, now = new Date()) {
  const plan = weekPlanOf(data);
  return plan.days.some(d => d.templateId || d.lifts.length) || Object.keys(plan.moves || {}).some(slot => comingSessions(data, slot, now).length > 0);
}

// Lifts that can be put on days: running lift programs and the bench experiment
// (bench has one slot: a bench lift program and the experiment never run together),
// and the running full program (slot 'full'; beside it run only lift programs
// for lifts it does not train).
export function plannableLifts(data) {
  const out = [];
  const fp = programsOf(data).active && fullProgramByKey(programsOf(data).active.key);
  if (fp) out.push({ lift: 'full', label: fp.name, perWeek: fp.days });
  for (const e of Object.values(liftProgramsOf(data).active)) {
    const p = e && liftProgramByKey(e.key);
    if (p) out.push({ lift: e.lift, label: `${LIFTS[e.lift].label} (${p.short})`, perWeek: p.perWeek });
  }
  if (experimentOf(data).active && !out.some(l => l.lift === 'bench')) out.unshift({ lift: 'bench', label: 'Bench (eksperiment)', perWeek: 2 });
  return out;
}

export function setLiftDays(data, lift, dayIdxs) {
  const plan = weekPlanOf(data);
  plan.days.forEach((d, i) => {
    d.lifts = d.lifts.filter(l => l !== lift);
    if (dayIdxs.includes(i)) d.lifts.push(lift);
  });
}

export function liftDays(data, lift) {
  return weekPlanOf(data).days.map((d, i) => (d.lifts.includes(lift) ? i : -1)).filter(i => i >= 0);
}

// ---- on which day the next sessions are ----------------------------------------------

// The running program in a slot of the plan: { slot, kind, n (its next session), id, perWeek }.
function programIn(data, slot, now) {
  if (slot === 'full') { const n = nextFullSession(data, now); return n && { slot, kind: 'full', n, id: n.active.id, perWeek: n.prog.days }; }
  if (slot === 'bench' && !liftProgramsOf(data).active.bench) {
    const n = experimentOf(data).active ? nextBenchSession(data, now) : null;
    return n && { slot, kind: 'bench', n, id: n.active.id, perWeek: 2 };
  }
  const n = nextLiftSession(data, slot, now);
  return n && { slot, kind: 'lift', n, id: n.entry.id, perWeek: n.prog.perWeek };
}

// Days between two sessions on planned days: one day off, unless the plan itself
// has the program on two days in a row.
function restDays(days) {
  return days.some(d => days.includes((d + 1) % 7)) ? 1 : 2;
}

// The sessions of one program (next ones in order, `idxs`) from today on:
// [{ iso, idx, ord, moved }]. Each is on the date it was moved to, or else on the
// next planned day; a week gets no more of them than the program has. In the
// one-year program (n.sessions; n.on: dates of the last sessions by day) every day
// has its own days off after the others.
export function placeSessions(n, days, perWeek, idxs, now, until) {
  const out = [], today = isoDate(now), S = n.sessions, gaps = S && daysFit(days), rest = S ? 1 : restDays(days), on = { ...n.on };
  if (S) idxs = idxs.filter(i => !S[i].optional); // days by choice are never planned
  let last = n.last || '', k = 0, ord = n.count, left = Math.max(0, perWeek - n.thisWeek), week = isoDate(startOfWeek(now));
  const fixed = () => { const iso = (n.fixed || {})[ord]; return iso && iso >= today && iso > last ? iso : null; };
  const early = iso => (S ? gaps && iso < earliest(on, S[idxs[k]].day) : last && iso > last && iso < isoDate(addDays(fromIso(last), rest)));
  for (let d = new Date(now); isoDate(d) <= until && k < idxs.length; d = addDays(d, 1)) {
    const iso = isoDate(d), wk = isoDate(startOfWeek(d));
    if (wk !== week) { week = wk; left = perWeek; }
    if ((n.from && iso < n.from) || iso === last) continue;
    const f = fixed();
    if (f ? iso !== f : !days.includes(dowMon(d)) || left <= 0 || early(iso) || (S && dayOff(S, idxs[k], days, d, last))) continue;
    out.push({ iso, idx: idxs[k], ord, moved: !!f });
    if (!(n.late || []).includes(iso)) left--;
    last = iso; if (S) on[S[idxs[k]].day] = iso;
    k++; ord++;
  }
  return out;
}
// A week of the one-year program without one of its days keeps the others where
// they usually are: the planned day of the missing one stays free, as long as
// there are more days left in the week than sessions.
function dayOff(S, idx, days, d, last) {
  const s = S[idx], before = S[idx - 1];
  if (!before || before.seq !== s.seq || !last) return false;
  const missing = dayNo(s.day) - dayNo(before.day) - 1, wd = dowMon(d), iso = isoDate(d);
  let passed = 0;
  for (let x = addDays(fromIso(last), 1); isoDate(x) < iso && passed < missing; x = addDays(x, 1)) if (days.includes(dowMon(x))) passed++;
  return passed < missing && days.filter(x => x >= wd).length > S.slice(idx).filter(x => x.seq === s.seq).length;
}

const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);
function idxsOf(data, p) {
  return p.kind === 'full' ? range(p.n.idx, fullSessionsOf(p.n.active).length) : p.kind === 'bench' ? range(p.n.idx, p.n.total) : upcomingLiftIdx(data, p.n.entry, 120);
}

// Coming sessions of the program in a slot, day by day until `until`.
export function comingSessions(data, slot, now = new Date(), until = isoDate(addDays(now, 27))) {
  const p = programIn(data, slot, now);
  return p ? placeSessions(p.n, liftDays(data, slot), p.perWeek, idxsOf(data, p), now, until) : [];
}

// The one-year program: this week does not end by Sunday any more, but it would
// without the day that goes first. { entry, seq }, or null.
export function lostDay(data, now = new Date()) {
  const n = nextFullSession(data, now);
  if (!n || !isYear(n.active) || n.active.startISO > isoDate(now)) return null;
  const e = n.active, { seq } = n.sess, w = weekLength(data, e), sunday = isoDate(addDays(startOfWeek(now), 6));
  if (!w || w.seq !== seq || w.now !== DAYS_PER_WEEK || !w.options.includes(4) || (e.year.asked || {}).lost === String(seq)) return null;
  const ends = year => {
    const active = { ...e, year }, all = fullSessionsOf(active);
    return comingSessions({ ...data, programs: { ...data.programs, active } }, 'full', now, sunday).some(s => all[s.idx].seq === seq && (all[s.idx + 1] || {}).seq !== seq);
  };
  return !ends(e.year) && ends({ ...e.year, short: { ...e.year.short, [seq]: 4 } }) ? { entry: e, seq } : null;
}

// How many sessions of the program were done or skipped so far: the `ord` of the next one.
export const nextOrd = (data, slot, now = new Date()) => { const p = programIn(data, slot, now); return p ? p.n.count : 0; };

// Puts session `ord` of the program in a slot on another day (iso null: back to the plan).
export function moveSession(data, slot, ord, iso, now = new Date()) {
  const p = programIn(data, slot, now);
  if (!p) return;
  weekPlanOf(data);
  setMove(data, slot, p.id, ord, null, null, now);
  const planned = comingSessions(data, slot, now).find(s => s.ord === ord);
  if (iso && !(planned && planned.iso === iso)) setMove(data, slot, p.id, ord, iso, planned ? isoDate(startOfWeek(fromIso(planned.iso))) : null, now);
}

// What today holds: { dayName, tpl, parts: [{ lift, kind, n, blocked }], rest }.
export function todayPlan(data, now = new Date()) {
  const i = dowMon(now), today = isoDate(now), plan = weekPlanOf(data);
  const day = plan.days[i];
  const tpl = day.templateId ? data.templates.find(t => t.id === day.templateId) || null : null;
  const parts = [];
  for (const slot of new Set([...day.lifts, ...Object.keys(plan.moves || {})])) {
    const p = programIn(data, slot, now);
    if (!p) continue;
    const here = placeSessions(p.n, liftDays(data, slot), p.perWeek, [p.n.idx], now, today).length > 0;
    // Done today, or the week is full: said so on its usual day.
    if (here || (p.n.blocked && (p.n.doneToday || day.lifts.includes(slot)))) parts.push({ lift: slot, kind: p.kind, n: p.n, blocked: here ? null : p.n.blocked });
  }
  return { dayIndex: i, dayName: DAY_NAMES[i], tpl, parts, rest: !tpl && !parts.length };
}

const tplName = tpl => (tpl.summary ? `${tpl.name} · ${tpl.summary}` : tpl.name);
export const untouched = ex => !ex.note && (ex.sets || []).every(st => !st.done && String(st.kg ?? '').trim() === '' && String(st.reps ?? '').trim() === '');
const partLabel = p => (p.kind === 'full' ? p.n.prog.name : p.kind === 'bench' ? 'bench' : p.lift === 'ohp' ? 'OHP' : LIFTS[p.lift].label.toLowerCase());

// Today's planned program sessions that workout w does not hold yet (not done today).
export function missingToday(data, w, now = new Date()) {
  if (!w) return [];
  return todayPlan(data, now).parts.filter(p => {
    if (p.blocked) return false;
    if (p.kind === 'lift') return !(w.liftSessions || []).some(s => s.lift === p.lift);
    if (p.kind === 'full') return !w.programSession;
    return !(w.exercises || []).some(e => same(e.name, 'Bench Press'));
  });
}

// Puts a program's exercises first in workout w. Those already in w move up: an
// untouched one is replaced by the program's rows, one already begun keeps its
// sets and gets as many more as the program still wants.
export function placeFirst(w, exercises) {
  const first = [];
  for (const ex of exercises) {
    if (first.some(t => same(t.name, ex.name))) continue;
    const i = w.exercises.findIndex(e => same(e.name, ex.name));
    const old = i >= 0 ? w.exercises.splice(i, 1)[0] : null;
    if (!old || untouched(old)) { first.push(ex); continue; }
    const work = e => e.sets.filter(s => !s.warm);
    first.push({ ...old, fit: true, sets: [...old.sets, ...work(ex).slice(work(old).length)] });
  }
  w.exercises = [...first, ...w.exercises];
}

// Puts today's planned program sessions first in workout w and tags them, so
// that any workout started on a program day begins with the program.
// Returns the parts it added.
export function applyTodayProgram(data, w, now = new Date(), uid = () => String(Date.now())) {
  const tp = todayPlan(data, now);
  const parts = tp.parts.filter(p => !p.blocked);
  const added = [];
  const top = [];
  const liftSessions = [...(w.liftSessions || [])];
  for (const p of parts) {
    if (p.kind === 'lift') {
      if (liftSessions.some(s => s.lift === p.lift)) continue;
      const ls = { lift: p.lift, id: p.n.entry.id, idx: p.n.idx };
      liftSessions.push(ls);
      top.push(...liftWorkoutExercises(data, [ls]));
    } else if (p.kind === 'full') {
      if (w.programSession) continue;
      const fw = workoutForSession(data, p.n, uid);
      w.programSession = fw.programSession;
      top.push(...fw.exercises);
    } else {
      top.push({ name: 'Bench Press', muscle: 'Chest', sets: [{ kg: '', reps: '', done: false }] });
    }
    added.push(p);
  }
  placeFirst(w, top);
  w.liftSessions = liftSessions;
  return added;
}

// A new workout for today: the program sessions planned today first, then the
// template (the day's template unless opts.template is given; null = none).
export function buildTodayWorkout(data, now, uid, opts = {}) {
  const tp = todayPlan(data, now);
  const tpl = 'template' in opts ? opts.template : tp.tpl;
  const w = {
    id: uid(), name: '', startedAt: Date.now(),
    exercises: tpl ? tpl.exercises.map(ex => ({ name: ex.name, muscle: ex.muscle, sets: Array.from({ length: ex.sets || 3 }, () => ({ kg: '', reps: '', done: false })), ...(ex.sets ? { setsWanted: ex.sets } : {}) })) : [],
    liftSessions: []
  };
  const added = applyTodayProgram(data, w, now, uid);
  const full = added.find(p => p.kind === 'full');
  const names = [full ? (full.n.prog.year ? full.n.sess.name : `${full.n.prog.name} · ${full.n.sess.name}`) : null, tpl ? tplName(tpl) : null, ...added.filter(p => p.kind !== 'full').map(partLabel)].filter(Boolean);
  w.name = names.join(' + ') || opts.fallbackName || 'Trening';
  return w;
}

export { partLabel };

// ---- schedule ahead ---------------------------------------------------------------

const exLines = exercises => exercises.map(e => ({ name: e.name, title: e.title || '' }));

// What is planned day by day until `until` (ISO date): [{ iso, dayIndex, tpl, items }],
// items = [{ kind, lift, head, where, test, exercises: [{ name, title }] }].
// Weights come from today's maxes; AMAP sets and tests can still move them.
export function planAhead(data, now = new Date(), until = isoDate(addDays(startOfWeek(now), 13))) {
  const plan = weekPlanOf(data);
  const byDay = new Map();
  const add = (iso, item) => { if (!byDay.has(iso)) byDay.set(iso, []); byDay.get(iso).push(item); };
  for (const { lift: slot } of plannableLifts(data)) {
    const p = programIn(data, slot, now);
    if (!p) continue;
    const { n, kind } = p;
    for (const { iso, idx, ord, moved } of comingSessions(data, slot, now, until)) {
      const at = { kind, lift: slot, ord, moved };
      if (kind === 'full') {
        const pr = sessionPrescription(data, n.active, idx, now);
        if (pr) add(iso, { ...at, head: n.prog.name, where: `${pr.sess.name}${pr.sess.place ? ` · ${pr.sess.place}` : ''} · ${weekOf(n.prog, fullSessionsOf(n.active), idx)}`, test: !!pr.sess.test, exercises: exLines(pr.exercises) });
      } else if (kind === 'bench') {
        const sp = benchSessionPlan(data, n.active, idx);
        if (sp) add(iso, { ...at, head: `Bench · ${n.prog.name}`, where: `${sp.sess.name || ''} · teden ${Math.floor(idx / 2) + 1}/${n.weeks}`.replace(/^ · /, ''), test: !!sp.sess.test, exercises: [{ name: 'Bench Press', title: sp.title }] });
      } else {
        const pr = liftPrescription(data, n.entry, idx);
        if (!pr) continue;
        const test = pr.sess.ex.some(e => e.rows.some(r => r.w && (r.w.test || r.w.rmtest)));
        add(iso, { ...at, head: `${LIFTS[slot].label} · ${n.prog.short}`, where: whereText(n.prog, pr.cycle, pr.sess.week, pr.sess.day), test, exercises: exLines(pr.exercises) });
      }
    }
  }
  const out = [];
  for (let d = startOfWeek(now); isoDate(d) <= until; d = addDays(d, 1)) {
    const iso = isoDate(d), i = dowMon(d);
    const day = plan.days[i];
    const tpl = day.templateId ? data.templates.find(t => t.id === day.templateId) || null : null;
    out.push({ iso, dayIndex: i, tpl, items: byDay.get(iso) || [] });
  }
  return out;
}

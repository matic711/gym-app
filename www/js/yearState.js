// The one-year program (yearProgram.js, yearEngine.js) on the app's data. It runs
// as a full program (programs.js); what is its own lives on its entry:
//   entry.year = {
//     old                               weeks up to this one have the days of before
//                                       the third revision (yearOld.js), 0: none
//     settings                          see yearEngine.js; none: not asked yet
//     short: { seq: 4 | 3 }             weeks with fewer sessions
//     weekGoal: { was, set }            the weekly goal it raised
//     sequence, maxes, goals, planned   see yearEngine.js
//     goalKg: { lift: kg }              the goal as typed, in the reps of the test
//     tests: [{ seq, lift, how, iso }]  tests without a result: 'kept' (the max
//                                       stays), 'later' (to be repeated)
//     seen: { lift: seq }               the suggestion of this week was answered
//     asked: { key: answer } }          other questions already answered
// The reps of the last Mag/Ort sets are read from the workouts, so a corrected
// workout corrects the weights that follow from it.
import { YEAR_PROGRAM as P } from './yearProgram.js';
import * as E from './yearEngine.js';
import { OLD_DAYS, OLD_GAPS, OLD_ACCESSORIES, oldItems } from './yearOld.js';
import { warmups } from './programEngine.js';
import { exerciseHistory } from './stats.js';
import { stepAt, skippedIdx } from './programTweaks.js';
import { isoDate, fromIso, addDays, startOfWeek, fmtKg, same, plural } from './util.js';

export const YEAR_KEY = P.id;
export const YEAR_LIFTS = Object.keys(P.lifts);
export const YEAR = P;
export const liftName = l => (l === 'deadlift' ? 'Mrtvi dvig' : P.lifts[l].name);
export const isYear = entry => !!entry && entry.key === YEAR_KEY && !!entry.year;
const allItems = P.phases.flatMap(p => p.weeks.flatMap(w => w.sessions.flatMap(s => s.items)));
// How many reps a lift is tested (and its goal set) with, and its exercise.
export const testReps = Object.fromEntries(YEAR_LIFTS.map(l => [l, allItems.find(i => i.lift === l && i.kind === 'test').testReps]));
export const liftExercise = Object.fromEntries(YEAR_LIFTS.map(l => [l, allItems.find(i => i.lift === l && i.kind === 'test').exercise]));
export const setText = (lift, kg) => (testReps[lift] === 1 ? `${fmtKg(kg)} kg` : `${fmtKg(kg)} kg × ${testReps[lift]}`);

// ---- sessions -------------------------------------------------------------------------

const DAY = Object.fromEntries([...P.days, ...OLD_DAYS].map(d => [d.id, d]));
export const dayNo = id => Number(id.slice(1));
export const DAYS_PER_WEEK = P.days.length;
export const SUGGESTED_DAYS = P.days.map(d => d.weekday);
const A = P.accessoryRules, R = P.schedule, isLight = pos => A.lightWeeks.includes(pos.week); // half the accessory sets
const isIntro = pos => A.introWeeks.phase === pos.phase && A.introWeeks.weeks.includes(pos.week);
const firstSequence = P.phases.flatMap((p, i) => p.weeks.map(w => ({ phase: i + 1, week: w.week, repeat: 0 })));

const sentence = t => { const x = t.replace(/^[\s,;]+/, ''); return x ? `${x[0].toUpperCase()}${x.slice(1)}.` : ''; };
function accessory(a, pos, most = Infinity) {
  const x = pos.phase % 2 ? a.odd : a.even, light = isLight(pos), sets = light ? Math.ceil(x.sets * A.lightSetsFactor) : Math.min(x.sets, most);
  const start = /^Začni pri (\d+) % deadlift maksa/.exec(a.note);
  const note = sentence(start ? a.note.slice(start[0].length) : a.note), free = x.repsMin == null;
  const reserve = free || /rezervi/.test(note) ? [] : [`${A.repsInReserve.join(' do ')} ponovitve v rezervi.`];
  return { kind: free ? 'free' : 'dp', name: a.exercise, sets, min: x.repsMin, max: x.repsMax, note: [note, ...reserve].filter(Boolean).join(' '), ...(light ? { light } : {}), ...(start ? { startFrom: { lift: 'deadlift', share: Number(start[1]) / 100 } } : {}) };
}
const most = pos => (isIntro(pos) ? A.introWeeks.maxSets : Infinity);
// The tests of week 12 are still to come on these days.
const noAccessories = (day, pos) => pos.week === A.testWeek && A.skipInTestWeek.includes(day);
const accessoriesOf = (day, pos) => (noAccessories(day, pos) ? [] : P.accessories.filter(a => a.day === day).map(a => accessory(a, pos, most(pos))));

// Week seq day by day: [{ day, items, more: accessories }]. A day with neither is
// not there. short: a week with four sessions leaves out the day that goes first,
// one with three keeps the main lifts on the days that stay.
function weekDays(y, pos, seq) {
  const short = (y.short || {})[seq], cut = R.threeDayWeek, drop = R.ifDropped;
  let days = E.weekSessions(P, y, seq).map(s => ({ ...s, more: accessoriesOf(s.day, pos) }));
  if (short === 3) {
    const moved = days.flatMap(s => s.items.filter(i => i.lift === cut.moveLift.lift));
    days = days.filter(s => cut.days.includes(s.day)).map(s => (s.day === cut.moveLift.to ? { ...s, items: [...s.items, ...moved] } : s));
  } else if (short === 4) {
    const sets = { sets: drop.sets, repsMin: drop.repsMin, repsMax: drop.repsMax }, instead = accessory({ exercise: drop.exercise, odd: sets, even: sets, note: '' }, pos, most(pos));
    days = days.filter(s => s.day !== R.dropFirst).map(s => (s.day === drop.addTo[drop.addTo.length - 1] ? { ...s, more: [instead, ...s.more] } : s));
  }
  return days.filter(s => s.items.length || s.more.length);
}
// The same for a week trained with the days of before. Its fifth day was by choice
// and there in every week with full accessories.
function oldWeekDays(pos) {
  const items = oldItems(E.phaseWeek(P, pos).sessions);
  return OLD_DAYS.filter(d => !d.optional || items[d.id].length || !isLight(pos)).map(d => ({
    day: d.id, items: items[d.id], more: pos.week === A.testWeek && d.id !== 'o4' ? [] : OLD_ACCESSORIES.filter(a => a.day === d.id).map(a => accessory(a, pos))
  }));
}

function buildSession(pos, seq, { day, items, more }) {
  const ex = [], rest = [];
  for (const it of items) {
    if (it.kind === 'rest') { rest.push(it); continue; }
    const have = ex.find(e => e.name === it.exercise);
    if (have) have.items.push(it); else ex.push({ kind: 'year', name: it.exercise, lift: it.lift, items: [it] });
  }
  return { name: DAY[day].name, place: DAY[day].place || '', phase: pos.phase, week: pos.week, repeat: pos.repeat, seq, day, optional: !!DAY[day].optional, light: isLight(pos), test: items.some(i => i.kind === 'test'), rest, ex: [...ex, ...more] };
}

// Every session of the year in order. Workouts name theirs by its place in this
// list, so nothing may change it for weeks that were already trained.
const built = new WeakMap(), whole = { sequence: firstSequence, settings: { homeRack: true } };
export function yearSessions(entry) {
  const y = entry && entry.year ? entry.year : whole, key = JSON.stringify([y.old, y.settings, y.short]);
  if (!built.has(y.sequence)) built.set(y.sequence, new Map());
  const made = built.get(y.sequence);
  if (!made.has(key)) made.set(key, y.sequence.flatMap((pos, i) => (i < (y.old || 0) ? oldWeekDays(pos) : weekDays(y, pos, i + 1)).map(s => buildSession(pos, i + 1, s))));
  return made.get(key);
}
// "1. Deadlift in lažji bench · doma"
export const sessionTitle = s => `${dayNo(s.day)}. ${s.name}${s.place ? ` · ${s.place}` : ''}`;

// A program started before the third revision: the weeks already begun keep their
// days, the coming ones get the new ones. Returns the entries it changed.
export function adoptLayout(data) {
  const w = data.activeWorkout && data.activeWorkout.programSession;
  return yearsOf(data).filter(e => e.year.old == null).map(e => {
    const n = e.year.sequence.length, all = yearSessions({ ...e, year: { ...e.year, old: n } });
    const last = Math.max(-1, ...passedIdx(data, e), ...(w && w.id === e.id ? [w.idx] : []));
    e.year.old = e.endISO && !e.stopped ? n : last < 0 ? 0 : (all[last] || all[all.length - 1]).seq;
    return e;
  });
}

// The same for the whole data when the app is updated or a backup restored: the
// plan gets the fifth day, if it still has the days that were suggested before.
export function updateYear(data) {
  const entry = (data.programs || {}).active, days = (data.weekPlan || {}).days;
  if (!adoptLayout(data).includes(entry)) return;
  const on = () => (Array.isArray(days) ? days.map((d, i) => (d && (d.lifts || []).includes('full') ? i : -1)).filter(i => i >= 0) : []);
  if (String(on()) === '0,2,3,5') days[4].lifts = [...(days[4].lifts || []), 'full'];
  raiseWeekGoal(data, entry, on());
}

// While it runs, the weekly goal is at least as high as its days a week.
export function raiseWeekGoal(data, entry, days) {
  const s = data.settings, set = Math.min(DAYS_PER_WEEK, days.length);
  if (isYear(entry) && s.goalPerWeek > 0 && s.goalPerWeek < set) { entry.year.weekGoal = { was: s.goalPerWeek, set }; s.goalPerWeek = set; }
}
// The week in progress: of the first session still ahead that is not by choice.
export function currentSeq(data, entry) {
  const all = yearSessions(entry), last = Math.max(-1, ...passedIdx(data, entry));
  return (all.find((s, i) => i > last && !s.optional) || all[all.length - 1]).seq;
}
export const weekText = s => `faza ${s.phase}, teden ${s.week}/${P.weeksPerPhase}${s.repeat ? ' (ponovitev)' : ''}`;

// ---- days off ---------------------------------------------------------------------------

const GAPS = [...R.minFreeDaysBetween, ...OLD_GAPS];
const after = (iso, days) => isoDate(addDays(fromIso(iso), days));
// The first date with enough days off before a session of `day`, '' when nothing
// is in the way. on: { day: date of the last session of that day }
export const earliest = (on, day) => GAPS.filter(g => g.to === day && on[g.from]).map(g => after(on[g.from], g.days + 1)).reduce((a, b) => (b > a ? b : a), '');
// The dates of the last sessions, by day.
export function lastOn(data, entry) {
  const all = yearSessions(entry), on = {};
  for (const [i, w] of doneOf(data, entry)) { const s = all[i]; if (s && !(on[s.day] >= w.dateISO)) on[s.day] = w.dateISO; }
  return on;
}
// What session idx started on `now` comes too soon after: { from, to, days, iso }, or
// null. planned: sessions still before it, [{ idx, iso }].
export function tooSoon(data, entry, idx, now = new Date(), planned = []) {
  const all = yearSessions(entry), s = all[idx], on = lastOn(data, entry), today = isoDate(now);
  for (const p of planned) on[all[p.idx].day] = p.iso;
  const free = x => after(on[x.from], x.days + 1);
  const g = s && GAPS.filter(x => x.to === s.day && on[x.from] && on[x.from] <= today && free(x) > today).sort((a, b) => (free(a) < free(b) ? 1 : -1))[0];
  return g ? { from: DAY[g.from].name, to: s.name, days: g.days, iso: on[g.from] } : null;
}
// Whether a whole week, with these days off, fits on the chosen weekdays. With
// fewer days than sessions it takes longer anyway.
export function daysFit(days) {
  if (days.length < DAYS_PER_WEEK) return true;
  const on = {}, start = fromIso(P.startISO);
  let k = -1;
  for (let week = 0; week < 2; week++) for (const { id } of P.days) {
    do k++; while (!days.includes(k % 7) || isoDate(addDays(start, k)) < earliest(on, id));
    if (k >= 7 * (week + 1)) return false;
    on[id] = isoDate(addDays(start, k));
  }
  return true;
}
export const gapText = (from, to, days) => `Med treningoma »${from}« in »${to}« naj ${days === 1 ? 'bo vsaj 1 dan' : days === 2 ? 'bosta vsaj 2 dneva' : `bo vsaj ${days} dni`} premora.`;
// The days off that are missing when the sessions follow on the first chosen days of every week.
export function missingGaps(days) {
  const at = Object.fromEntries(P.days.map((d, i) => [d.id, [...days].sort((a, b) => a - b)[i]]));
  return R.minFreeDaysBetween.filter(g => (at[g.to] - at[g.from] + 7) % 7 <= g.days).map(g => gapText(DAY[g.from].name, DAY[g.to].name, g.days));
}

// ---- state ----------------------------------------------------------------------------

export function newYear({ maxes, goalKg, homeRack }) {
  const goals = Object.fromEntries(YEAR_LIFTS.map(l => [l, E.goalAsMax(P, l, goalKg[l], testReps[l])]));
  const { sequence, maxes: list, planned, settings } = E.createState(P, { maxes, goals, homeRack });
  for (const l of YEAR_LIFTS) delete list[l][0].dateISO; // it is the start of the entry
  return { old: 0, sequence, maxes: list, goals, planned, goalKg: { ...goalKg }, settings };
}

const doneOf = (data, entry) => new Map(data.workouts.filter(w => w.program && w.program.id === entry.id).map(w => [w.program.idx, w]));
const workSets = (w, name) => {
  const ex = w && w.exercises.find(e => same(e.name, name));
  return ex ? ex.sets.filter(s => !s.warm && Number(s.reps) > 0).map(s => ({ kg: Number(s.kg) || 0, reps: Number(s.reps), rpe: s.rpe })) : [];
};
export const passedIdx = (data, entry) => [...new Set([...doneOf(data, entry).keys(), ...skippedIdx(entry)])].sort((a, b) => a - b);

// The working sets of a lift in a done session next to what was planned: [{ seq,
// weight, reps, targetReps, rpe, planned }]. A set with less weight than planned,
// or left out, counts as missed.
function setsVsPlan(entry, i, w, lift, state) {
  const s = yearSessions(entry)[i], e = s && s.ex.find(x => x.kind === 'year' && x.name === liftExercise[lift]);
  if (!e) return [];
  const { seq } = s, sets = workSets(w, e.name);
  // What is by choice is never missed.
  const plan = e.items.some(x => x.kind === 'test') ? [] : e.items.filter(it => !it.optional).flatMap(it => Array(it.sets).fill({ kg: E.resolveItem(P, state, seq, it, stepAt(entry, i)).load, reps: it.repsMin }));
  const out = sets.map((x, k) => ({ seq, weight: x.kg, reps: x.reps, targetReps: plan[k] ? (x.kg < plan[k].kg * 0.97 ? x.reps + 1 : plan[k].reps) : null, rpe: x.rpe ?? null, planned: plan[k] ? plan[k].kg : null }));
  if (sets.length) for (const x of plan.slice(sets.length)) out.push({ seq, weight: x.kg, reps: 0, targetReps: x.reps, rpe: null, planned: x.kg });
  return out;
}

// After a missed heaviest set the lift is not loaded more than that the next time,
// until the user repeats the week, goes on (seen) or the max changes:
// { lift: { seq: kg } }. Filled in week by week, because a held week is also the
// plan the week after it is judged by.
function addHolds(entry, done, passed, state) {
  const all = yearSessions(entry), { seen = {}, maxes } = entry.year;
  state.hold = {};
  for (const lift of YEAR_LIFTS) {
    const hold = state.hold[lift] = {}, weeks = new Map();
    all.forEach((s, i) => { if (s.ex.some(e => e.kind === 'year' && e.name === liftExercise[lift] && e.items.some(it => !it.optional))) weeks.set(s.seq, [...(weeks.get(s.seq) || []), i]); });
    let miss = null; // { seq, kg }
    for (const [seq, idxs] of weeks) {
      if (miss && !(seen[lift] >= miss.seq) && !maxes[lift].some(m => m.fromSeq > miss.seq && m.fromSeq <= seq)) hold[seq] = miss.kg;
      const logs = idxs.filter(i => done.has(i)).flatMap(i => setsVsPlan(entry, i, done.get(i), lift, state));
      if (logs.length) {
        const kg = Math.max(...logs.map(l => l.planned || 0));
        miss = kg && logs.some(l => l.planned === kg && l.reps < l.targetReps) ? { seq, kg } : null;
      } else if (!idxs.every(i => passed.has(i))) break;
    }
  }
}

// The state for the calculations, with the reps of the 8+ sets from the workouts.
// A session that was left out did not earn anything.
export function yearState(data, entry) {
  const all = yearSessions(entry), done = doneOf(data, entry), last = Math.max(-1, ...passedIdx(data, entry));
  const { sequence, maxes, goals, planned } = entry.year, state = { startISO: entry.startISO, sequence, maxes, goals, planned, amrap: {} };
  for (let i = 0; i <= last; i++) {
    const e = all[i] && all[i].ex.find(x => x.kind === 'year' && x.items.some(it => it.amrap));
    if (!e) continue;
    const it = e.items.find(x => x.amrap), set = workSets(done.get(i), e.name).pop();
    const kg = set ? E.resolveItem(P, state, all[i].seq, it, stepAt(entry, i)).load : 0;
    // Much lighter than planned earns nothing; a little is a max corrected later.
    state.amrap[all[i].seq] = set && set.kg >= kg * 0.92 ? set.reps : 0;
  }
  addHolds(entry, done, new Set(passedIdx(data, entry)), state);
  return state;
}

// The first session not done yet, past a day by choice.
export function nextIdx(data, entry) {
  const all = yearSessions(entry);
  let i = Math.max(-1, ...passedIdx(data, entry)) + 1;
  while (all[i] && all[i].optional) i++;
  return i;
}

// Monday of a week of the program: the real one for weeks already begun, for
// those to come counted on from the one in progress.
export function weekDates(data, entry, now = new Date()) {
  const all = yearSessions(entry), first = new Map(), monday = iso => isoDate(startOfWeek(fromIso(iso)));
  for (const [i, w] of doneOf(data, entry)) { const s = all[i]; if (s && !(first.get(s.seq) <= w.dateISO)) first.set(s.seq, w.dateISO); }
  const last = Math.max(-1, ...passedIdx(data, entry)), next = all.find((s, i) => i > last && !s.optional), begun = Math.max(0, ...first.keys());
  const cur = next ? next.seq : entry.year.sequence.length;
  const base = first.has(cur) ? monday(first.get(cur))
    : [monday(entry.startISO), isoDate(startOfWeek(now)), ...(begun ? [isoDate(addDays(fromIso(monday(first.get(begun))), 7))] : [])].reduce((a, b) => (b > a ? b : a));
  return seq => (seq < cur && first.has(seq) ? monday(first.get(seq)) : isoDate(addDays(fromIso(base), 7 * (seq - cur))));
}

// ---- what to do -------------------------------------------------------------------------

const restText = ([a, b]) => { const [f, u] = a % 60 || b % 60 ? [1, 's'] : [60, 'min']; return a === b ? `${a / f} ${u}` : `${a / f}–${b / f} ${u}`; };
const range = it => (it.repsMax == null ? `${it.repsMin}+` : it.repsMax !== it.repsMin ? `${it.repsMin}–${it.repsMax}` : String(it.repsMin));
const pctText = p => `${fmtKg(Math.round(p * 1000) / 10)} %`;
const maxWord = l => (P.lifts[l].baseReps === 1 ? 'maksa' : `${P.lifts[l].baseReps}RM`);
const TYPES = { program: 'prepisano iz programa', adapted: 'prilagojeno', own: 'lastna zasnova' };

const SAFE = {
  spot: 'Test bencha vedno s pomočnikom.',
  home: 'Doma samo v racku z varnostnimi prečkami.',
  rack: 'Brez pomočnika samo v stojalu z varnostnimi prečkami.'
};

// Weeks where the program moves on to another one with much more volume.
const JUMPS = [{ phase: 3, week: 9, lift: 'bench' }];
const repsOf = (pos, lift) => E.phaseWeek(P, pos).sessions.flatMap(s => s.items).filter(i => i.lift === lift && i.kind === 'work').reduce((a, i) => a + i.sets * (i.repsMin + (i.repsMax ?? i.repsMin)) / 2, 0);
// What to know about week seq as a whole, '' mostly: a jump in volume, the week
// before it and in it.
export function weekNote(entry, seq) {
  const Q = entry.year.sequence, here = Q[seq - 1], next = Q[seq], at = pos => pos && JUMPS.find(j => j.phase === pos.phase && j.week === pos.week);
  const j = at(here) || at(next);
  if (!j) return '';
  const most = Math.max(...[1, 2, 3, 4].map(n => repsOf({ phase: j.phase, week: j.week - n }, j.lift)));
  return `${at(here) ? 'Ta teden' : 'Naslednji teden'} je pri vaji ${liftName(j.lift)} približno ${repsOf(j, j.lift)} delovnih ponovitev, v štirih tednih pred tem največ ${most}. Program preide na drugo osnovo. Če serije ne gredo, ponovi teden ali znižaj max v orodjih programa.`;
}

// The rows of one main exercise in session idx, with the explanation of each set.
export function yearExercise(data, entry, idx, e, state = yearState(data, entry)) {
  const s = yearSessions(entry)[idx], step = stepAt(entry, idx), rows = [], why = [], titles = [], notes = [];
  const add = t => { if (t && !notes.includes(t)) notes.push(t); };
  for (const it of e.items) {
    const r = E.resolveItem(P, state, s.seq, it, step), src = P.sources[it.src];
    let what;
    if (it.kind === 'test') {
      const tries = [...new Set(r.attempts)], goal = it.checkpoint === 'phase' && r.load > tries[tries.length - 1];
      tries.forEach((kg, i) => rows.push({ kg, reps: it.testReps, working: true, label: `${i + 1}. poskus`, confirm: true }));
      if (goal) rows.push({ kg: r.load, reps: it.testReps, working: true, label: 'cilj faze', confirm: true });
      what = `Test ${it.testReps}RM`;
      titles.push(`Test ${it.testReps}RM: ${rows.filter(x => x.working).map(x => fmtKg(x.kg)).join(' → ')} kg`);
      add(it.checkpoint === 'phase' ? `Cilj faze: ${fmtKg(r.load)} kg${it.testReps > 1 ? ` × ${it.testReps}` : ''}.` : `Cilj: preseči ${setText(it.lift, r.load)}.`);
    } else {
      for (let i = 0; i < it.sets; i++) rows.push({ kg: r.load, reps: it.repsMin, working: true, label: it.amrap ? '8 ali več' : it.repsMax !== it.repsMin ? range(it) : '', ...(it.amrap ? { amrap: true, confirm: true } : it.repsMax !== it.repsMin ? { range: range(it) } : {}), ...(it.restSec ? { rest: it.restSec[1] } : {}) });
      what = `${it.sets} × ${range(it)} @ ${fmtKg(r.load)} kg`;
      titles.push(it.sets > 1 ? `${it.sets} × ${range(it)} @ ${fmtKg(r.load)}` : `${fmtKg(r.load)} × ${range(it)}`);
      if (it.restSec) add(`Počitek ${restText(it.restSec)}.`);
      if (r.addKg) add(`Dodatek +${fmtKg(r.addKg)} kg.`);
      if (r.planned) add(`Teža ostane pri ${fmtKg(r.load)} kg, ker zadnjič najtežja serija ni šla v celoti. Po načrtu je ${fmtKg(r.planned)} kg.`);
    }
    add(it.note);
    if (it.optional && !s.optional) add('Po želji: če zmanjka časa ali moči, ta del izpusti.');
    why.push({ what, share: it.kind === 'test' ? '' : `${pctText(it.pct)} ${maxWord(it.lift)} (${fmtKg(Math.round(r.max * 10) / 10)} kg)${r.addKg ? ` + ${fmtKg(r.addKg)} kg` : ''}, navzdol na ${fmtKg(step)} kg${r.planned ? `, zadržano pri ${fmtKg(r.load)} kg` : ''}`, type: TYPES[src.type], from: src.from, why: src.why });
  }
  if (e.lift === 'hack') add(P.lifts.hack.variantNote);
  if (e.lift === 'bench' && s.place === 'doma') add(SAFE.home);
  else if (e.lift === 'bench' && !notes.some(t => /pomočnik/.test(t))) add(e.items.some(i => i.kind === 'test') ? SAFE.spot : SAFE.rack);
  if (JUMPS.some(j => j.phase === s.phase && j.week === s.week && j.lift === e.lift)) add(weekNote(entry, s.seq));
  if (e === s.ex[0]) for (const it of s.rest) add(`${it.exercise} ta teden počiva.`);
  const work = rows.filter(r => r.working);
  return { rows: [...warmups(work[0].kg), ...rows], title: titles.join(', ') + (/kg$/.test(titles[titles.length - 1]) ? '' : ' kg') + (!s.optional && e.items.every(i => i.optional) ? ' · po želji' : ''), desc: notes.join(' '), why };
}

// An accessory without a history: where the program says how to start.
export const accessoryStart = (data, entry, idx, e) => (e.startFrom ? E.floorTo(E.activeMax(yearState(data, entry), e.startFrom.lift, yearSessions(entry)[idx].seq) * e.startFrom.share, stepAt(entry, idx)) : null);

// ---- maxes ---------------------------------------------------------------------------------

// The week a change made now is in force from: this one while the lift was not
// trained in it yet, otherwise the next.
export function changeSeq(data, entry, lift, idx) {
  const all = yearSessions(entry), cur = (all[idx] || all[all.length - 1]).seq;
  return passedIdx(data, entry).some(i => all[i] && all[i].seq === cur && all[i].ex.some(e => e.lift === lift)) ? cur + 1 : cur;
}
export const maxNow = (data, entry, lift, idx) => E.activeMax(entry.year, lift, changeSeq(data, entry, lift, idx));

// The max set by hand, after a break or by an accepted suggestion. why: 'manual',
// 'break', 'raise', 'lower'. Changed again before the next workout: one change.
export function setYearMax(data, entry, lift, kg, why, idx, now = new Date()) {
  const y = entry.year, count = passedIdx(data, entry).length, from = changeSeq(data, entry, lift, idx);
  const list = y.maxes[lift], last = list[list.length - 1], again = last.kind === 'set' && last.done === count;
  const old = again ? last.old : E.activeMax(y, lift, from);
  y.maxes[lift] = again ? list.slice(0, -1) : [...list];
  if (Math.abs(kg - old) >= 0.01) y.maxes[lift].push({ value: Math.round(kg * 100) / 100, fromSeq: from, kind: 'set', why, old, done: count, dateISO: isoDate(now) });
}
// That change while no workout was done since: { kg, old, why, iso }, or null.
export function openChange(data, entry, lift) {
  const e = entry.year.maxes[lift][entry.year.maxes[lift].length - 1];
  return e.kind === 'set' && e.done === passedIdx(data, entry).length ? { kg: e.value, old: e.old, why: e.why, iso: e.dateISO } : null;
}
export function undoChange(data, entry, lift) { if (openChange(data, entry, lift)) entry.year.maxes[lift] = entry.year.maxes[lift].slice(0, -1); }

// Before the first workout the start itself changes, and with it the plan.
export function setStart(entry, lift, kg) {
  entry.year.maxes[lift] = [{ value: kg, fromSeq: 1, kind: 'start' }];
  entry.year.planned[lift] = E.plannedMaxes(P, lift, kg, entry.year.goals[lift]);
}
// A goal reached early: the next one, a phase's worth of progress higher.
export const higherGoal = (entry, lift, seq) => asTest(lift, Math.max(target(entry, lift, seq).goal, E.activeMax(entry.year, lift, seq)) + P.lifts[lift].maxGainPerPhase);
export function setGoal(entry, lift, kg) {
  entry.year.goalKg = { ...entry.year.goalKg, [lift]: kg };
  entry.year.goals = { ...entry.year.goals, [lift]: E.goalAsMax(P, lift, kg, testReps[lift]) };
}

// The best set of a lift in the last half year: { kg, reps, iso, value }, or null.
export function bestRecent(data, lift, now = new Date()) {
  const from = isoDate(addDays(now, -183));
  let best = null;
  for (const h of exerciseHistory(data, liftExercise[lift])) {
    if (h.dateISO < from) continue;
    for (const s of h.work) {
      const e = E.estimateMax(P, lift, { weight: Number(s.kg) || 0, reps: Number(s.reps) || 0, rpe: s.rpe });
      if (e.ok && (!best || e.value > best.value)) best = { kg: Number(s.kg), reps: Number(s.reps), iso: h.dateISO, value: e.value };
    }
  }
  return best;
}
export const goalMax = (lift, kg) => E.goalAsMax(P, lift, kg, testReps[lift]);
// The heaviest test at the end of the year that the program's own steps allow.
export const plannedMost = (lift, max) => asTest(lift, max + P.phases.length * P.lifts[lift].maxGainPerPhase);

export const target = (entry, lift, seq) => E.nextTarget(P, entry.year, lift, Math.min(seq, entry.year.sequence.length));
// A lift against the plan made at the start: { max, start, plan, diff, versus, aim,
// status }. aim is the goal of the phase in progress, null after the last test.
export function standing(data, entry, lift, idx) {
  const y = entry.year, seq = changeSeq(data, entry, lift, idx), over = seq > y.sequence.length, max = E.activeMax(y, lift, seq), t = target(entry, lift, seq);
  const plan = over ? y.planned[lift][P.phases.length] : t.plan, diff = Math.round((max - plan) * 10) / 10;
  return { max, start: y.maxes[lift][0].value, plan, diff, versus: diff > 0 ? 'ahead' : diff < 0 ? 'behind' : 'on-plan', aim: over ? null : t.value, status: !over ? t.status : asTest(lift, max) >= y.goalKg[lift] ? 'goal-reached' : 'ok' };
}
// A max as the weight of the lift's test ("90 kg × 3").
export const asTest = (lift, max, step = P.lifts[lift].stepKg) => E.weightFor(P, lift, max, testReps[lift], step);

// ---- tests -----------------------------------------------------------------------------------

const yearsOf = data => { const p = data.programs || {}; return [p.active, ...(p.history || [])].filter(isYear); };
export const yearById = (data, id) => yearsOf(data).find(e => e.id === id) || null;

// Tests whose session is behind us and which have no result yet, the last one of
// each lift: [{ entry, seq, lift, reps, checkpoint, later, changed, iso, sets }].
// later: to be repeated; changed: the set the result was taken from was corrected
// or deleted in the log. The last tests of the year can still be entered after
// the program has ended.
function testedYear(data, now) {
  const p = data.programs || {}, ended = (p.history || []).filter(isYear).filter(h => !h.stopped).pop();
  return isYear(p.active) ? p.active : ended && ended.endISO >= isoDate(addDays(now, -60)) ? ended : null;
}
export function openTests(data, now = new Date()) {
  const entry = testedYear(data, now);
  if (!entry) return [];
  const all = yearSessions(entry), done = doneOf(data, entry), last = Math.max(-1, ...passedIdx(data, entry)), out = {};
  for (let i = 0; i <= last; i++) {
    for (const e of all[i] && all[i].test ? all[i].ex : []) {
      const it = e.kind === 'year' && e.items.find(x => x.kind === 'test');
      if (!it) continue;
      const { seq } = all[i], { lift } = it, w = done.get(i), sets = workSets(w, e.name);
      const mark = (entry.year.tests || []).find(x => x.seq === seq && x.lift === lift), found = testAt(entry, lift, seq), known = found && !found.any ? found : null;
      const changed = !!(known && known.workoutId && !sets.some(s => s.kg === known.weight && s.reps === known.reps));
      out[lift] = (known && !changed) || (mark && mark.how === 'kept') ? null
        : { entry, seq, lift, reps: it.testReps, checkpoint: it.checkpoint, later: !!mark, changed, iso: w ? w.dateISO : null, workoutId: w ? w.id : null, sets };
    }
  }
  return Object.values(out).filter(Boolean);
}
// A test the user does in any week, for the same form. One the program is still
// waiting for comes first, a result of this week is corrected.
export function testNow(data, entry, lift, now = new Date()) {
  const open = openTests(data, now).find(t => t.entry === entry && t.lift === lift), seq = repeatable(data, entry) || 1;
  if (open) return open;
  if (testAt(entry, lift, seq)) return lastTest(data, entry, lift, now);
  // The sets of the last days that say the most.
  const from = isoDate(addDays(now, -6)), seen = new Set(), sets = [];
  for (const h of exerciseHistory(data, liftExercise[lift])) for (const s of h.dateISO >= from ? h.work : []) {
    const x = { kg: Number(s.kg) || 0, reps: Number(s.reps) || 0, rpe: s.rpe }, key = `${x.kg}:${x.reps}:${x.rpe}`;
    const est = E.estimateMax(P, lift, { weight: x.kg, reps: x.reps, rpe: x.rpe });
    if (!seen.has(key) && est.ok) { seen.add(key); sets.push({ ...x, value: est.value }); }
  }
  const all = yearSessions(entry), last = Math.max(-1, ...passedIdx(data, entry));
  return { entry, seq, lift, reps: testReps[lift], checkpoint: 'mid', any: true, later: false, changed: false, iso: isoDate(now), workoutId: null,
    ahead: all.some((s, i) => i > last && s.seq === seq && s.ex.some(e => e.lift === lift && e.items.some(i2 => i2.kind === 'test'))),
    sets: sets.sort((a, b) => b.value - a.value).slice(0, 6).map(({ value, ...x }) => x) };
}
// The last result of a lift, to be corrected: like a test, edit: true. null: none.
export function lastTest(data, entry, lift, now = new Date()) {
  const m = entry.year.maxes[lift].filter(x => x.atSeq).sort((a, b) => a.atSeq - b.atSeq).pop();
  if (!m || testedYear(data, now) !== entry) return null;
  const all = yearSessions(entry), done = doneOf(data, entry), planned = m.any ? -1 : all.findIndex(s => s.seq === m.atSeq && s.ex.some(e => e.lift === lift && e.items.some(i => i.kind === 'test')));
  const w = data.workouts.find(x => x.id === m.workoutId) || done.get(planned), it = planned < 0 ? null : all[planned].ex.find(e => e.lift === lift).items.find(i => i.kind === 'test');
  return { entry, seq: m.atSeq, lift, reps: testReps[lift], checkpoint: it ? it.checkpoint : 'mid', any: !!m.any, edit: true, later: false, changed: false, iso: m.dateISO || (w ? w.dateISO : null), workoutId: w ? w.id : null, sets: w ? workSets(w, liftExercise[lift]) : [] };
}
// Suggested attempts, from the max in force.
export const attempts = (entry, seq, lift) => [...new Set(P.adaptation.testAttempts.map(a => E.weightFor(P, lift, E.activeMax(entry.year, lift, seq) * a, testReps[lift])))];
// The result of the test of a week, or undefined.
export const testAt = (entry, lift, seq) => entry.year.maxes[lift].find(m => m.atSeq === seq);
// A result with the reps the program asked for and nothing left; the rest are estimates.
export const isTest = (lift, m) => m.kind === 'tested' || (m.kind === 'estimated' && !m.log && m.reps === testReps[lift] && (m.rpe == null || m.rpe >= 10));

// The logged set that says the most, as the first proposal of the form.
export function bestSet(lift, sets) {
  let best = null;
  for (const s of sets) {
    const e = E.estimateMax(P, lift, { weight: s.kg, reps: s.reps, rpe: s.rpe });
    if (e.ok && (!best || e.value > best.value)) best = { value: e.value, weight: s.kg, reps: s.reps, rpe: s.rpe ?? null };
  }
  return best;
}

// What a result would do: E.recordTest's result, nothing is written.
export const readTest = (entry, t) => E.recordTest(P, entry.year, t).result;
// Writes the result. The new max is in force from the next week, or from the first
// week without a workout of this lift when the result comes later. log: the
// estimate from ordinary sets, always marked as one. any: not the program's test.
export function saveTest(data, entry, { log = false, any = false, ...t }) {
  const old = testAt(entry, t.lift, t.seq);
  const fromSeq = old ? old.fromSeq : Math.max(t.seq + 1, changeSeq(data, entry, t.lift, Math.max(-1, ...passedIdx(data, entry)) + 1));
  const { state, result } = E.recordTest(P, entry.year, { ...t, fromSeq, confirmed: true });
  if (!result.applied) return result;
  entry.year.maxes = state.maxes;
  const m = testAt(entry, t.lift, t.seq);
  if (!m.dateISO) delete m.dateISO;
  if (log) Object.assign(m, { kind: 'estimated', log: true });
  if (any) m.any = true; else markTest(entry, t.seq, t.lift, null);
  return { ...result, fromSeq };
}
// The max before the test stays: nothing of the test is used.
export function keepMax(entry, seq, lift, now = new Date(), any = false) {
  entry.year.maxes[lift] = entry.year.maxes[lift].filter(m => m.atSeq !== seq || !!m.any !== any);
  if (!any) markTest(entry, seq, lift, 'kept', now);
}
// The result stays as it was typed, although the log says something else now.
export function keepResult(entry, seq, lift) { const m = testAt(entry, lift, seq); if (m) delete m.workoutId; }

// The weights of a lift in week seq with two maxes: [{ sets, reps, before, after }].
export function compareWeek(data, entry, lift, seq, before, after) {
  const state = { ...yearState(data, entry), hold: {} }, pos = state.sequence[seq - 1], out = [];
  if (!pos) return out;
  const at = value => ({ ...state, maxes: { ...state.maxes, [lift]: [{ value, fromSeq: 1, kind: 'start' }] } });
  const step = stepAt(entry, Infinity), kg = (it, m) => E.resolveItem(P, at(m), seq, it, step).load;
  for (const s of E.weekSessions(P, entry.year, seq)) for (const it of s.items) if (it.lift === lift && it.kind === 'work' && !it.optional) out.push({ exercise: it.exercise, sets: it.sets, reps: range(it), before: kg(it, before), after: kg(it, after) });
  return out;
}

// how: 'kept' (no new max), 'later' (it will be repeated), null: forget the mark.
export function markTest(entry, seq, lift, how, now = new Date()) {
  const y = entry.year, rest = (y.tests || []).filter(t => t.seq !== seq || t.lift !== lift);
  if (how) rest.push({ seq, lift, how, iso: isoDate(now) });
  if (rest.length) y.tests = rest; else delete y.tests;
}

// Working sets of the main exercise of a lift in the program's workouts, with what
// was planned: see setsVsPlan.
export const liftLogs = (data, entry, lift, state = yearState(data, entry)) => [...doneOf(data, entry)].sort((x, y) => x[0] - y[0]).flatMap(([i, w]) => setsVsPlan(entry, i, w, lift, state));

// Without a test: { value, from: { weight, reps, rpe } } from the sets of the last
// three weeks with an RPE, or null.
export const estimateWithoutTest = (data, entry, lift, seq) => E.estimateFromLogs(P, lift, seq, liftLogs(data, entry, lift));

// Suggestions from the workouts since the last week: [{ lift, seq, type, value,
// reason, held }]. held: the weight that is not exceeded until the answer.
export function suggestions(data, entry, now = new Date()) {
  const state = yearState(data, entry), rep = repeatable(data, entry);
  return YEAR_LIFTS.map(lift => {
    const logs = liftLogs(data, entry, lift, state), seq = Math.max(0, ...logs.map(l => l.seq));
    if (!seq || (entry.year.seen || {})[lift] >= seq || openChange(data, entry, lift)) return null;
    // A test since then says more than the sets before it.
    if (entry.year.maxes[lift].some(m => m.atSeq >= seq) || openTests(data, now).some(t => t.lift === lift)) return null;
    const s = E.suggestAdjustment(P, state, lift, seq, logs);
    const held = Object.entries(state.hold[lift]).find(([q]) => Number(q) > seq);
    return s && (s.type !== 'repeat-week' || rep === seq) ? { lift, seq, ...s, ...(held ? { held: held[1] } : {}) } : null;
  }).filter(Boolean);
}
export function answered(entry, s) { entry.year.seen = { ...entry.year.seen, [s.lift]: s.seq }; }

// Phase 4 is written for lifters with some experience in the deadlift: asked once,
// when phase 3 is over.
export function askExperience(data, entry) {
  const last = yearSessions(entry)[Math.max(-1, ...passedIdx(data, entry))];
  return !!last && ((last.phase === P.phases.length - 1 && last.week === P.weeksPerPhase) || last.phase === P.phases.length) && !(entry.year.asked || {}).experience;
}
// The note about the week as a whole that was not read yet, or ''.
export const openNote = (data, entry) => ((entry.year.asked || {}).volume ? '' : weekNote(entry, currentSeq(data, entry)));
export function noteRead(entry) { entry.year.asked = { ...entry.year.asked, volume: 'seen' }; }
export function answerExperience(entry, v) { entry.year.asked = { ...entry.year.asked, experience: v }; }

// ---- shifts ---------------------------------------------------------------------------------

// The week that can still be done again: the one in progress, or the last one
// while nothing of the next was done. null: none.
export function repeatable(data, entry) {
  const all = yearSessions(entry), passed = passedIdx(data, entry);
  return passed.length && all[passed[passed.length - 1]] ? all[passed[passed.length - 1]].seq : null;
}
// Puts the same week once more behind it. Returns a function that takes it back.
export function repeatWeek(data, entry) {
  const seq = repeatable(data, entry), y = entry.year;
  if (seq == null) return null;
  const before = JSON.parse(JSON.stringify(y)), moves = data.weekPlan && data.weekPlan.moves, full = moves && moves.full, s = E.repeatWeek({ sequence: y.sequence, maxes: y.maxes, amrap: {} }, seq);
  y.sequence = s.sequence; y.maxes = s.maxes;
  if (y.seen) y.seen = Object.fromEntries(Object.entries(y.seen).map(([l, q]) => [l, q > seq ? q + 1 : q]));
  if (y.short) y.short = Object.fromEntries(Object.entries(y.short).map(([q, n]) => [Number(q) > seq ? Number(q) + 1 : q, n]));
  if (seq < y.old) y.old++;
  if (y.settings && y.settings.was) y.settings.was = y.settings.was.map(w => ({ ...w, upTo: w.upTo > seq ? w.upTo + 1 : w.upTo }));
  if (full) delete moves.full;
  return () => { entry.year = before; if (full) moves.full = full; };
}
export const repeatsText = n => plural(n, ['ponovljen teden', 'ponovljena tedna', 'ponovljeni tedni', 'ponovljenih tednov']);

// The week in progress as it can still be changed: the days of it that were done
// or left out, also the one of a workout that is open.
function begunDays(data, entry) {
  const all = yearSessions(entry), seq = currentSeq(data, entry), w = data.activeWorkout && data.activeWorkout.programSession;
  const idxs = [...passedIdx(data, entry), ...(w && w.id === entry.id ? [w.idx] : [])];
  return { seq, days: new Set(idxs.filter(i => all[i] && all[i].seq === seq).map(i => all[i].day)) };
}

// What the answer about the rack changes (null: not answered yet).
export function rackText(on) {
  const W = R.withoutHomeRack, home = P.days.find(d => d.place === 'doma'), to = DAY[W.moveLightBenchTo];
  return on == null ? 'Bench doma je varen samo v racku z varnostnimi prečkami.'
    : on ? `Lažji bench je doma, pri treningu »${home.name}«.` : `Doma je samo deadlift. Lažji bench pride v fitnes, na konec treninga »${to.name}«.`;
}
// Sets it from the first week that has not begun yet. Returns that week.
export function setRack(data, entry, on) {
  const y = entry.year, { seq, days } = begunDays(data, entry), from = days.size ? seq + 1 : seq, was = [];
  // How it was in the weeks before, without steps that changed nothing.
  for (const { upTo } of [...((y.settings && y.settings.was) || []).filter(w => w.upTo < from - 1), ...(from > 1 ? [{ upTo: from - 1 }] : [])]) {
    const homeRack = E.rackIn(y, upTo), last = was[was.length - 1];
    if (last && last.homeRack === homeRack) last.upTo = upTo; else was.push({ upTo, homeRack });
  }
  if (was.length && was[was.length - 1].homeRack === on) was.pop();
  y.settings = { homeRack: on, ...(was.length ? { was } : {}) };
  return from;
}

// How many sessions the week in progress can have: { seq, now, full, options }, or
// null when there is nothing to choose any more. What is begun stays as it is.
export function weekLength(data, entry) {
  const { seq, days } = begunDays(data, entry), y = entry.year, pos = y.sequence[seq - 1];
  if (seq <= (y.old || 0)) return null;
  const week = n => weekDays({ ...y, short: n ? { [seq]: n } : undefined }, pos, seq), whole = week(), full = whole.length;
  const cur = (y.short || {})[seq] ? week(y.short[seq]) : whole, begun = Math.max(-1, ...cur.map((s, i) => (days.has(s.day) ? i : -1))) + 1;
  const same = n => JSON.stringify(week(n).slice(0, begun)) === JSON.stringify(cur.slice(0, begun));
  const options = [full, ...(whole.some(s => s.day === R.dropFirst) ? [4] : []), 3].filter(n => n === cur.length || same(n < full ? n : 0));
  return options.length > 1 ? { seq, now: cur.length, full, options } : null;
}
// Returns a function that takes it back, or null.
export function setWeekLength(data, entry, n) {
  const w = weekLength(data, entry), y = entry.year, before = y.short, moves = data.weekPlan && data.weekPlan.moves, full = moves && moves.full;
  if (!w || n === w.now || !w.options.includes(n)) return null;
  const short = { ...before };
  if (n < w.full) short[w.seq] = n; else delete short[w.seq];
  if (Object.keys(short).length) y.short = short; else delete y.short;
  if (full) delete moves.full; // they count the sessions
  return () => { if (before) y.short = before; else delete y.short; if (full) moves.full = full; };
}
// "Skrajšaj": the exercise of an open workout that goes first when time runs out,
// from the last accessory on, then what is by choice. Never a main lift. -1: none.
export function firstToDrop(entry, w, untouched) {
  const ps = w.programSession, s = ps && ps.id === entry.id ? yearSessions(entry)[ps.idx] : null;
  if (!s) return -1;
  const by = [...s.ex.filter(e => e.kind !== 'year').reverse(), ...s.ex.filter(e => e.kind === 'year' && e.items.every(i => i.optional))];
  for (const e of by) { const i = w.exercises.findIndex(x => same(x.name, e.name)); if (i >= 0 && untouched(w.exercises[i])) return i; }
  return -1;
}

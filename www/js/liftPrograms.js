// Programs for a single lift (bench, squat, deadlift, overhead press) that run
// next to each other. A program is a cycle of a few weeks, usually ending with
// a new max; it repeats with that max until stopped. Results per cycle.
// Exercises of a lift session are tagged with ex.liftProgram = { id, idx }.
import { isoDate, same } from './util.js';
import { LIFTS, getOneRm, setOneRm } from './programs.js';
import { NUCKOLS } from './liftProgramsData.js';
import { LIFTVAULT } from './liftProgramsVault.js';
import {
  makeEngine, prescribe, rpePct, exIn
} from './programEngine.js';
import { skippedIdx, startStep, emptyRow } from './programTweaks.js';
import { datesOf } from './moves.js';

export { rpePct };

export const LIFT_PROGRAMS = [...NUCKOLS, ...LIFTVAULT];
export function liftProgramByKey(key) { return LIFT_PROGRAMS.find(p => p.key === key) || null; }
export const PROGRAM_LIFTS = ['bench', 'squat', 'deadlift', 'ohp'];

// ---- state -----------------------------------------------------------------------

export function liftProgramsOf(data) {
  if (!data.liftPrograms) data.liftPrograms = { active: {}, history: [] };
  return data.liftPrograms;
}
export function activeLiftPrograms(data) { return Object.values(liftProgramsOf(data).active).filter(Boolean); }

const cache = new WeakMap();
function sessionsOf(entry) {
  const p = liftProgramByKey(entry.key);
  if (!p) return [];
  if (!cache.has(p)) cache.set(p, p.build());
  return cache.get(p);
}

// Sessions done: [{ idx, workout }] in order (a session tags several exercises).
export function liftDone(data, id) {
  const byIdx = new Map();
  for (const w of data.workouts) {
    for (const ex of w.exercises || []) {
      if (ex.liftProgram && ex.liftProgram.id === id && !byIdx.has(ex.liftProgram.idx)) byIdx.set(ex.liftProgram.idx, { idx: ex.liftProgram.idx, workout: w });
    }
  }
  return [...byIdx.values()].sort((a, b) => a.idx - b.idx);
}

// Names of the exercises a program uses; "opposite" is the other deadlift stance.
function exName(entry, n) {
  if (n === 'main') return LIFTS[entry.lift].name;
  if (n === 'opposite') return entry.stance === 'sumo' ? 'Deadlift (klasični)' : 'Sumo Deadlift';
  return n;
}

// ---- the engine ------------------------------------------------------------------

function engine(data, entry) {
  const prog = liftProgramByKey(entry.key);
  const done = new Map(liftDone(data, entry.id).map(d => [d.idx, d.workout]));
  const E = makeEngine({
    data, S: sessionsOf(entry), done, entry,
    startOf: () => entry.oneRm, liftOf: () => entry.lift, nameOf: e => exName(entry, e.n), isMain: e => e.n === 'main'
  });
  return { ...E, prog };
}

// Exercises of session idx (absolute: cycle × sessions per cycle + session).
export function liftPrescription(data, entry, idx) {
  const E = engine(data, entry);
  if (!E.prog || !E.per) return null;
  const p = prescribe(E, idx);
  return { prog: E.prog, sess: p.sess, cycle: p.c + 1, max: E.maxFor(p.c, p.i, entry.lift), exercises: p.exercises };
}

// "cikel 2, teden 3, dan 1" — programs without a fixed cycle count weeks only.
export function whereText(prog, cycle, week, day) {
  return prog && prog.open ? `teden ${cycle}, dan ${day}` : `cikel ${cycle}, teden ${week}, dan ${day}`;
}

// Order of the days within a week: programs go day 1, day 2, …; entry.firstDay
// puts another day first (e.g. the light day). Test weeks keep their order
// (the easy day comes before the test).
const isTestSess = s => s.ex.some(e => e.rows.some(r => r.w && (r.w.test || r.w.rmtest)));
function orderOf(entry) {
  const S = sessionsOf(entry);
  const all = S.map((_, i) => i);
  const first = entry.firstDay || 1;
  if (first === 1) return all;
  const out = [];
  for (let i = 0; i < S.length;) {
    let j = i;
    while (j < S.length && S[j].week === S[i].week) j++;
    const wk = all.slice(i, j);
    const at = wk.findIndex(k => S[k].day === first);
    out.push(...(at > 0 && !wk.some(k => isTestSess(S[k])) ? [...wk.slice(at), ...wk.slice(0, at)] : wk));
    i = j;
  }
  return out;
}

// The next `count` sessions in order (absolute idx: cycle × sessions per cycle + session):
// the first ones not done (or skipped) yet, from the cycle of the latest one on.
export function upcomingLiftIdx(data, entry, count = 1) {
  const per = sessionsOf(entry).length;
  if (!per) return [];
  const ord = orderOf(entry);
  const done = new Set([...liftDone(data, entry.id).map(d => d.idx), ...skippedIdx(entry)]);
  const last = done.size ? Math.max(...done) : -1;
  const out = [];
  for (let c = last < 0 ? 0 : Math.floor(last / per); out.length < count && c < 500; c++) {
    for (const i of ord) {
      if (!done.has(c * per + i)) out.push(c * per + i);
      if (out.length >= count) break;
    }
  }
  return out;
}

// Which of the open sessions `before` are left out once session idx is done ahead
// of them: those of earlier weeks. The other days of its own week still wait for
// their turn, except when idx is the test, which ends the cycle.
export function leftOut(entry, idx, before) {
  const S = sessionsOf(entry), per = S.length;
  const week = i => `${Math.floor(i / per)}:${S[i % per].week}`;
  return isTestSess(S[idx % per]) ? [...before] : before.filter(i => week(i) !== week(idx));
}

// Week 1 of a program day by day, for choosing which day comes first: [{ day, idx }].
export function firstWeekDays(prog) {
  const S = sessionsOf({ key: prog.key });
  return S.map((s, idx) => ({ day: s.day, idx, week: s.week })).filter(x => x.week === S[0].week);
}

// Next session of a lift's program and whether it can be done today.
export function nextLiftSession(data, lift, now = new Date()) {
  const entry = liftProgramsOf(data).active[lift];
  if (!entry) return null;
  const prog = liftProgramByKey(entry.key);
  if (!prog) return null;
  const S = sessionsOf(entry), per = S.length;
  const done = liftDone(data, entry.id);
  const idx = upcomingLiftIdx(data, entry, 1)[0];
  const sess = S[idx % per];
  const dates = datesOf(data, lift, entry, done, now), { thisWeek } = dates;
  let blocked = null;
  if (dates.doneToday) blocked = 'Današnji trening programa je že opravljen.';
  else if (thisWeek >= prog.perWeek && !dates.today) blocked = `Ta teden opravljeno (${prog.perWeek}/${prog.perWeek}).`;
  const test = sess.ex.some(e => e.rows.some(r => r.w && (r.w.test || r.w.rmtest)));
  const cycle = Math.floor(idx / per) + 1;
  return { ...dates, entry, prog, idx, cycle, week: sess.week, day: sess.day, where: whereText(prog, cycle, sess.week, sess.day), test, thisWeek, blocked };
}

// Per cycle: { cycle, before, after, ... } — after once the cycle is complete.
export function liftResults(data, entry) {
  const E = engine(data, entry);
  if (!E.per) return [];
  const done = liftDone(data, entry.id);
  const cycles = done.length ? Math.floor(done[done.length - 1].idx / E.per) + 1 : 0;
  const skipped = skippedIdx(entry);
  const out = [];
  for (let c = 0; c < cycles; c++) {
    const inC = done.filter(d => Math.floor(d.idx / E.per) === c);
    if (!inC.length) continue; // skipped as a whole
    const complete = inC.some(d => d.idx === c * E.per + E.per - 1) || skipped.includes(c * E.per + E.per - 1);
    const firstKg = E.loggedTop(c * E.per, exName(entry, E.S[0].ex[0].n));
    out.push({
      cycle: c + 1, before: E.maxFor(c, 0, entry.lift), after: complete ? E.maxFor(c + 1, 0, entry.lift) : null, tested: !!E.testResult(c, entry.lift),
      startISO: inC[0].workout.dateISO, endISO: inC[inC.length - 1].workout.dateISO, sessions: inC.length, per: E.per, complete, firstKg
    });
  }
  return out;
}

// Suggestion card for an exercise that belongs to a lift session of this workout.
export function liftRec(data, workout, name) {
  for (const ls of (workout && workout.liftSessions) || []) {
    const entry = liftProgramsOf(data).active[ls.lift];
    if (!entry || entry.id !== ls.id) continue;
    const pr = liftPrescription(data, entry, ls.idx);
    const e = pr && pr.exercises.find(x => same(x.name, name));
    if (!e) continue;
    const work = e.rows.filter(r => r.working);
    return {
      type: 'program', program: true, title: e.title, reason: e.desc, link: '#/programi',
      head: `${pr.prog.short} · ${whereText(pr.prog, pr.cycle, pr.sess.week, pr.sess.day)}`, last: '',
      plan: e.rows, kg: work.length ? work[0].kg : null, reps: work.map(r => r.reps)
    };
  }
  return null;
}

// Exercises (empty rows) for the lift sessions planned in a workout.
export function liftWorkoutExercises(data, sessions) {
  const out = [];
  for (const ls of sessions) {
    const entry = liftProgramsOf(data).active[ls.lift];
    const pr = entry && liftPrescription(data, entry, ls.idx);
    if (!pr) continue;
    for (const e of pr.exercises) {
      if (out.some(o => same(o.name, e.name))) continue;
      out.push({ name: e.name, muscle: e.muscle, sets: e.rows.map(emptyRow), fit: true });
    }
  }
  return out;
}

// ---- start, stop, finish ---------------------------------------------------------

export function startLiftProgram(data, key, oneRm, opts = {}, now = new Date()) {
  const prog = liftProgramByKey(key);
  const st = liftProgramsOf(data);
  if (st.active[prog.lift]) stopLiftProgram(data, prog.lift, now);
  if (oneRm > 0) setOneRm(data, prog.lift, oneRm);
  st.active[prog.lift] = {
    id: 'lp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    key, lift: prog.lift, startISO: isoDate(now), oneRm: oneRm || getOneRm(data, prog.lift), ...startStep(data), ...(opts.stance ? { stance: opts.stance } : {}), ...(opts.firstDay > 1 ? { firstDay: opts.firstDay } : {})
  };
  return st.active[prog.lift];
}

// A stopped program keeps its days in the weekly plan, so it can be resumed as it was.
export function stopLiftProgram(data, lift, now = new Date()) {
  const st = liftProgramsOf(data);
  const entry = st.active[lift];
  if (!entry) return;
  const days = ((data.weekPlan && data.weekPlan.days) || []).map((d, i) => ((d.lifts || []).includes(lift) ? i : -1)).filter(i => i >= 0);
  if (liftDone(data, entry.id).length) st.history.push({ ...entry, endISO: isoDate(now), days });
  delete st.active[lift];
}

// Where a program (running or stopped) goes on: "cikel 1, teden 2, dan 1".
export function liftNextWhere(data, entry) {
  const S = sessionsOf(entry), prog = liftProgramByKey(entry.key);
  const idx = upcomingLiftIdx(data, entry, 1)[0];
  if (!S.length || idx == null) return '';
  const sess = S[idx % S.length];
  return whereText(prog, Math.floor(idx / S.length) + 1, sess.week, sess.day);
}

// The place of any session in the program, and the same as text: "cikel 1, teden 2, dan 1".
export function liftWhere(entry, idx) {
  const s = liftSessionAt(entry, idx);
  return whereText(liftProgramByKey(entry.key), s.cycle, s.week, s.day);
}
export function liftSessionAt(entry, idx) {
  const S = sessionsOf(entry), sess = S[idx % S.length];
  return { cycle: Math.floor(idx / S.length) + 1, week: sess.week, day: sess.day, test: isTestSess(sess) };
}

// Resumes a stopped program where it stopped: same id, so its done sessions count
// again. A program running on the same lift is stopped. Returns { entry, days }.
export function resumeLiftProgram(data, id, now = new Date()) {
  const st = liftProgramsOf(data);
  const h = st.history.find(x => x.id === id);
  if (!h || !liftProgramByKey(h.key)) return null;
  if (st.active[h.lift]) stopLiftProgram(data, h.lift, now);
  st.history = st.history.filter(x => x.id !== id);
  const { endISO, days, ...entry } = h;
  st.active[h.lift] = entry;
  return { entry, days: days || [] };
}

// Called when a workout is finished: tags the exercises of each lift session it
// contained; a finished test (or a new max from AMAP sets) becomes the lift's 1RM.
export function tagLiftWorkout(data, workout, sessions) {
  const st = liftProgramsOf(data);
  for (const ls of sessions || []) {
    const entry = st.active[ls.lift];
    if (!entry || entry.id !== ls.id) continue;
    const pr = liftPrescription(data, entry, ls.idx);
    if (!pr) continue;
    let tagged = false;
    for (const e of pr.exercises) {
      const ex = exIn(workout, e.name);
      if (ex && ex.sets.some(s => !s.warm)) { ex.liftProgram = { id: entry.id, idx: ls.idx }; tagged = true; }
    }
    if (tagged) {
      const E = engine(data, entry);
      const c = Math.floor(ls.idx / E.per);
      const t = E.testResult(c, entry.lift);
      if (t) setOneRm(data, entry.lift, t);
      // A later session than the next one was chosen: those before it are left out.
      const open = leftOut(entry, ls.idx, ls.skips || []).filter(i => !skippedIdx(entry).includes(i) && !liftDone(data, entry.id).some(d => d.idx === i));
      if (open.length) entry.skipped = [...(entry.skipped || []), ...open.map(idx => ({ idx, iso: workout.dateISO }))];
    }
  }
}

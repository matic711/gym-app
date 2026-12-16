// Programs for a single lift (bench, squat, deadlift, overhead press) that run
// next to each other. A program is a cycle of a few weeks, usually ending with
// a new max; it repeats with that max until stopped. Results per cycle.
// Exercises of a lift session are tagged with ex.liftProgram = { id, idx }.
import { isoDate, addDays, startOfWeek } from './util.js';
import { LIFTS, getOneRm, setOneRm } from './programs.js';
import { NUCKOLS } from './liftProgramsData.js';
import { LIFTVAULT } from './liftProgramsVault.js';
import { makeEngine, prescribe, rpePct, setsOf, exIn, same } from './programEngine.js';

export { rpePct };

export const LIFT_PROGRAMS = [...NUCKOLS, ...LIFTVAULT];
export function liftProgramByKey(key) { return LIFT_PROGRAMS.find(p => p.key === key) || null; }
export const PROGRAM_LIFTS = ['bench', 'squat', 'deadlift'];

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
    data, S: sessionsOf(entry), done,
    startOf: () => entry.oneRm, liftOf: () => entry.lift, nameOf: e => exName(entry, e.n), isMain: e => e.n === 'main'
  });
  return { ...E, prog };
}

// Exercises of session idx (absolute: cycle × sessions per cycle + session).
export function liftPrescription(data, entry, idx) {
  const E = engine(data, entry);
  if (!E.prog || !E.per) return null;
  const p = prescribe(E, idx);
  return { prog: E.prog, sess: p.sess, cycle: p.c + 1, max: E.weekMax(p.c, p.sess.week, entry.lift), exercises: p.exercises };
}

// "cikel 2, teden 3, dan 1" — programs without a fixed cycle count weeks only.
export function whereText(prog, cycle, week, day) {
  return prog && prog.open ? `teden ${cycle}, dan ${day}` : `cikel ${cycle}, teden ${week}, dan ${day}`;
}

// Next session of a lift's program and whether it can be done today.
export function nextLiftSession(data, lift, now = new Date()) {
  const entry = liftProgramsOf(data).active[lift];
  if (!entry) return null;
  const prog = liftProgramByKey(entry.key);
  if (!prog) return null;
  const S = sessionsOf(entry), per = S.length;
  const done = liftDone(data, entry.id);
  const idx = done.length ? done[done.length - 1].idx + 1 : 0;
  const sess = S[idx % per];
  const from = isoDate(startOfWeek(now)), to = isoDate(addDays(startOfWeek(now), 6)), today = isoDate(now);
  const thisWeek = done.filter(d => d.workout.dateISO >= from && d.workout.dateISO <= to).length;
  let blocked = null;
  if (done.some(d => d.workout.dateISO === today)) blocked = 'Današnji trening programa je že opravljen.';
  else if (thisWeek >= prog.perWeek) blocked = `Ta teden opravljeno (${prog.perWeek}/${prog.perWeek}).`;
  const test = sess.ex.some(e => e.rows.some(r => r.w && (r.w.test || r.w.rmtest)));
  const cycle = Math.floor(idx / per) + 1;
  return { entry, prog, idx, cycle, week: sess.week, day: sess.day, where: whereText(prog, cycle, sess.week, sess.day), test, thisWeek, blocked };
}

// Per cycle: { cycle, before, after, ... } — after once the cycle is complete.
export function liftResults(data, entry) {
  const E = engine(data, entry);
  if (!E.per) return [];
  const done = liftDone(data, entry.id);
  const cycles = done.length ? Math.floor(done[done.length - 1].idx / E.per) + 1 : 0;
  const out = [];
  for (let c = 0; c < cycles; c++) {
    const inC = done.filter(d => Math.floor(d.idx / E.per) === c);
    const complete = inC.some(d => d.idx === c * E.per + E.per - 1);
    const firstKg = E.loggedTop(c * E.per, exName(entry, E.S[0].ex[0].n));
    out.push({
      cycle: c + 1, before: E.startMax(c, entry.lift), after: complete ? E.startMax(c + 1, entry.lift) : null, tested: !!E.testResult(c, entry.lift),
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
      out.push({ name: e.name, muscle: e.muscle, sets: e.rows.map(() => ({ kg: '', reps: '', done: false })) });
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
    key, lift: prog.lift, startISO: isoDate(now), oneRm: oneRm || getOneRm(data, prog.lift), ...(opts.stance ? { stance: opts.stance } : {})
  };
  return st.active[prog.lift];
}

export function stopLiftProgram(data, lift, now = new Date()) {
  const st = liftProgramsOf(data);
  const entry = st.active[lift];
  if (!entry) return;
  if (liftDone(data, entry.id).length) st.history.push({ ...entry, endISO: isoDate(now) });
  delete st.active[lift];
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
      if (ex && ex.sets.length) { ex.liftProgram = { id: entry.id, idx: ls.idx }; tagged = true; }
    }
    if (tagged) {
      const E = engine(data, entry);
      const c = Math.floor(ls.idx / E.per);
      const t = E.testResult(c, entry.lift);
      if (t) setOneRm(data, entry.lift, t);
    }
  }
}

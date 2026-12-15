// Programs for a single lift (deadlift, squat, overhead press) that run next
// to each other and next to the bench program. A program is a cycle of a few
// weeks that ends with a 1RM test; it then repeats with the new max until
// stopped. Results per cycle: max before → after.
// Exercises of a lift session are tagged with ex.liftProgram = { id, idx }.
import { isoDate, fromIso, addDays, startOfWeek } from './util.js';
import { exerciseHistory } from './stats.js';
import { LIFTS, getOneRm, setOneRm, muscleOf, fmtKg } from './programs.js';

const f25 = kg => Math.floor(kg / 2.5 + 1e-9) * 2.5;
const r25 = kg => Math.round(kg / 2.5) * 2.5;
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// RPE chart (RTS / Mike Tuchscherer): % of 1RM for 1–12 reps at an RPE.
const RPE_CHART = {
  10: [100, 95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68],
  9.5: [97.8, 93.9, 90.7, 87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7],
  9: [95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3],
  8.5: [93.9, 90.7, 87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64],
  8: [92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3, 62.6],
  7.5: [90.7, 87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64, 61.3],
  7: [89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3, 62.6, 59.9],
  6.5: [87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64, 61.3, 58.6],
  6: [86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3, 62.6, 59.9, 57.2]
};
export function rpePct(reps, rpe) {
  const row = RPE_CHART[rpe] || RPE_CHART[8];
  return row[Math.min(12, Math.max(1, Math.round(reps))) - 1];
}

// ---- building blocks -------------------------------------------------------------
// Percent work on the lift: rows [pct, sets, reps].
const P = rows => ({ kind: 'pct', rows });
// Sets of a variation at an RPE; later weeks repeat the weight used in week `sameAs`.
const V = (variant, sets, reps, rpe, sameAs = null) => ({ kind: 'rpe', variant, sets, reps, rpe, sameAs });
// Accessory: sets × reps, weight by feel (starts from the last time it was done).
const A = (name, sets, reps, note = '') => ({ kind: 'acc', name, sets, reps, note });
const TEST = { kind: 'test' };

// The other deadlift stance for "opposite stance" days.
function variantName(lift, variant, stance) {
  if (variant === 'opposite' && lift === 'deadlift') return stance === 'sumo' ? 'Deadlift (klasični)' : 'Sumo Deadlift';
  return LIFTS[lift].name;
}

// ---- programs --------------------------------------------------------------------
// Greg Nuckols (Strengtheory, "28 programs"): Deadlift 2× per week, intermediate.
// From the original sheet: day 1 primary stance at 75/80/85/65 % with RDLs and
// rows; day 2 opposite stance 3–5 × 6 (first set RPE 8, then the same weight);
// week 4 day 2 a new 1RM. Loads rounded down to 2.5 kg like the sheet.
function nuckolsDl2Int() {
  return [
    { week: 1, day: 1, ex: [P([[75, 8, 3]]), A('Romanian Deadlift', 3, 8), A('Barbell Row', 4, 8, 'ali veslanje z ročko')] },
    { week: 1, day: 2, ex: [V('opposite', 3, 6, 8)] },
    { week: 2, day: 1, ex: [P([[80, 6, 3]]), A('Romanian Deadlift', 4, 8), A('Barbell Row', 4, 10, 'ali veslanje z ročko')] },
    { week: 2, day: 2, ex: [V('opposite', 4, 6, 8, 1)] },
    { week: 3, day: 1, ex: [P([[85, 4, 3]]), A('Romanian Deadlift', 5, 8), A('Barbell Row', 4, 12, 'ali veslanje z ročko')] },
    { week: 3, day: 2, ex: [V('opposite', 5, 6, 8, 1)] },
    { week: 4, day: 1, ex: [P([[65, 4, 3]]), A('Romanian Deadlift', 2, 8), A('Barbell Row', 2, 8, 'ali veslanje z ročko')] },
    { week: 4, day: 2, test: true, ex: [TEST] }
  ];
}

export const LIFT_PROGRAMS = [
  { key: 'nuckols-dl-2x-int', lift: 'deadlift', name: 'Nuckols · mrtvi dvig 2× (srednji nivo)', perWeek: 2, weeks: 4, build: nuckolsDl2Int,
    origin: 'Greg Nuckols · Strengtheory »28 programov«',
    desc: 'Dan 1: glavna stoja 8 × 3 → 6 × 3 → 4 × 3 pri 75–85 % + RDL in veslanje. Dan 2: nasprotna stoja 3–5 × 6 (prva serija RPE 8). 4. teden lažje in nov 1RM; nato nov cikel z novim maksom.',
    stance: true }
];
export function liftProgramByKey(key) { return LIFT_PROGRAMS.find(p => p.key === key) || null; }
export const PROGRAM_LIFTS = ['deadlift', 'squat', 'ohp'];

// ---- state -----------------------------------------------------------------------

export function liftProgramsOf(data) {
  if (!data.liftPrograms) data.liftPrograms = { active: {}, history: [] };
  return data.liftPrograms;
}

export function activeLiftPrograms(data) {
  return Object.values(liftProgramsOf(data).active).filter(Boolean);
}

function sessionsOf(entry) {
  const p = liftProgramByKey(entry.key);
  return p ? p.build() : [];
}

// Sessions done: [{ idx, workout }] in order (one per session, though a session
// tags several exercises).
export function liftDone(data, id) {
  const byIdx = new Map();
  for (const w of data.workouts) {
    for (const ex of w.exercises || []) {
      if (ex.liftProgram && ex.liftProgram.id === id && !byIdx.has(ex.liftProgram.idx)) byIdx.set(ex.liftProgram.idx, { idx: ex.liftProgram.idx, workout: w });
    }
  }
  return [...byIdx.values()].sort((a, b) => a.idx - b.idx);
}

function setsOf(ex) { return ex ? ex.sets.map(s => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) || 0 })).filter(s => s.reps > 0) : []; }
function exIn(workout, name) { return (workout.exercises || []).find(e => same(e.name, name)); }

// Max a cycle runs from: the start max, then each cycle's tested 1RM.
function cycleMax(data, entry, c, memo = new Map()) {
  if (c <= 0) return entry.oneRm;
  if (memo.has(c)) return memo.get(c);
  const all = sessionsOf(entry);
  const per = all.length;
  const prev = cycleMax(data, entry, c - 1, memo);
  const test = liftDone(data, entry.id).find(d => d.idx === c * per - 1);
  let kg = prev;
  if (test && all[per - 1].test) {
    const best = Math.max(0, ...setsOf(exIn(test.workout, LIFTS[entry.lift].name)).map(s => s.kg));
    if (best > 0) kg = best;
  }
  memo.set(c, kg);
  return kg;
}

// Per cycle: { cycle, before, after, startISO, endISO } (after only once tested).
export function liftResults(data, entry) {
  const all = sessionsOf(entry);
  const per = all.length;
  const done = liftDone(data, entry.id);
  const cycles = done.length ? Math.floor(done[done.length - 1].idx / per) + 1 : 0;
  const out = [];
  for (let c = 0; c < cycles; c++) {
    const inC = done.filter(d => Math.floor(d.idx / per) === c);
    const tested = inC.some(d => d.idx === c * per + per - 1);
    out.push({ cycle: c + 1, before: cycleMax(data, entry, c), after: tested ? cycleMax(data, entry, c + 1) : null,
      startISO: inC[0].workout.dateISO, endISO: inC[inC.length - 1].workout.dateISO, sessions: inC.length, complete: tested });
  }
  return out;
}

// ---- prescription ----------------------------------------------------------------

function warmups(firstKg) {
  if (!(firstKg > 0)) return [];
  const out = [];
  if (firstKg >= 60) out.push({ kg: 20, reps: 8 });
  for (const [f, reps] of [[0.5, 5], [0.7, 3], [0.85, 1]]) {
    const kg = r25(firstKg * f);
    if (kg > 20 && kg < firstKg - 2.5 && !out.some(o => o.kg === kg)) out.push({ kg, reps });
  }
  return out.map(o => ({ ...o, working: false, label: 'ogrevanje' }));
}

function lastTop(data, name, beforeIso) {
  const hist = exerciseHistory(data, name).filter(h => !beforeIso || h.dateISO <= beforeIso);
  return hist.length ? hist[hist.length - 1].topKg || null : null;
}

const title = (rows) => {
  const work = rows.filter(r => r.working);
  if (!work.length) return '';
  if (work.every(r => r.kg == null)) return `${work.length} × ${work[0].reps} · izberi težo`;
  const g = [];
  for (const r of work) {
    const l = g[g.length - 1];
    if (l && l.kg === r.kg && l.reps === r.reps && !r.confirm) l.n++;
    else g.push({ kg: r.kg, reps: r.reps, n: 1 });
  }
  return g.map(x => (x.n > 1 ? `${x.n} × ${x.reps} @ ${fmtKg(x.kg)}` : `${fmtKg(x.kg)} × ${x.reps}`)).join(', ') + ' kg';
};

// Exercises of session idx (absolute: cycles × sessions per cycle).
export function liftPrescription(data, entry, idx) {
  const prog = liftProgramByKey(entry.key);
  const all = sessionsOf(entry);
  if (!prog || !all.length) return null;
  const per = all.length, cycle = Math.floor(idx / per), sess = all[idx % per];
  const max = cycleMax(data, entry, cycle);
  const lift = entry.lift, liftName = LIFTS[lift].name;
  const exercises = sess.ex.map(e => {
    if (e.kind === 'pct') {
      const work = [];
      for (const [p, n, r] of e.rows) { const kg = f25(max * p / 100); for (let i = 0; i < n; i++) work.push({ kg, reps: r, working: true }); }
      const rows = [...warmups(work[0].kg), ...work];
      return { name: liftName, rows, title: title(rows), desc: `${e.rows.map(([p]) => `${p} %`).join(', ')} od maksa ${fmtKg(max)} kg.` };
    }
    if (e.kind === 'rpe') {
      const name = variantName(lift, e.variant, entry.stance);
      let kg = null, desc;
      if (e.sameAs) {
        // "Same weight as week 1": the weight used that week in this cycle.
        const ref = all.findIndex(s => s.week === e.sameAs && s.ex.some(x => x.kind === 'rpe'));
        const d = liftDone(data, entry.id).find(x => x.idx === cycle * per + ref);
        const sets = d ? setsOf(exIn(d.workout, name)) : [];
        if (sets.length) kg = Math.max(...sets.map(s => s.kg));
        desc = kg ? `Ista teža kot ${e.sameAs}. teden (${fmtKg(kg)} kg).` : `Ista teža kot ${e.sameAs}. teden.`;
      }
      if (!kg) {
        // Suggestion: the variation ~90 % of the main stance, RPE chart for reps @ RPE.
        kg = f25(max * 0.9 * rpePct(e.reps, e.rpe) / 100);
        desc = desc || `Prva serija naj bo RPE ${e.rpe} (še ${10 - e.rpe} ponovitvi v rezervi). Predlog ${fmtKg(kg)} kg — prilagodi po občutku, ostale serije z isto težo.`;
      }
      const work = Array.from({ length: e.sets }, () => ({ kg, reps: e.reps, working: true }));
      const rows = [...warmups(kg), ...work];
      return { name, rows, title: title(rows), desc };
    }
    if (e.kind === 'acc') {
      const kg = lastTop(data, e.name);
      const rows = Array.from({ length: e.sets }, () => ({ kg, reps: e.reps, working: true }));
      return { name: e.name, rows, title: title(rows), desc: `Teža po občutku (~2 ponovitvi v rezervi)${e.note ? ` · ${e.note}` : ''}.` };
    }
    // 1RM test at the end of the cycle.
    const a1 = r25(max * 0.95), a2 = Math.max(a1 + 2.5, r25(max)), a3 = Math.max(a2 + 2.5, r25(max * 1.03));
    const rows = [...[[20, 8], [0.5, 5], [0.65, 3], [0.75, 2], [0.85, 1]].map(([f, reps]) => ({ kg: f > 1 ? f : r25(max * f), reps, working: false, label: 'ogrevanje' })),
      ...[a1, a2, a3].map((kg, i) => ({ kg, reps: 1, working: true, label: `${i + 1}. poskus`, confirm: true }))];
    return { name: liftName, rows, title: `Nov 1RM: ${fmtKg(a1)} → ${fmtKg(a2)} → ${fmtKg(a3)} kg`, desc: 'Brez odstopanj v tehniki. Počitek med poskusi 3–5 min; 3. poskus samo, če je 2. šel gladko.' };
  });
  return { prog, sess, cycle: cycle + 1, max, exercises: exercises.map(e => ({ ...e, muscle: muscleOf(e.name) || (e.name.includes('Deadlift') ? 'Back' : '') })) };
}

// Next session of a lift's program and whether it can be done today.
export function nextLiftSession(data, lift, now = new Date()) {
  const entry = liftProgramsOf(data).active[lift];
  if (!entry) return null;
  const prog = liftProgramByKey(entry.key);
  if (!prog) return null;
  const per = sessionsOf(entry).length;
  const done = liftDone(data, entry.id);
  const idx = done.length ? done[done.length - 1].idx + 1 : 0;
  const sess = sessionsOf(entry)[idx % per];
  const from = isoDate(startOfWeek(now)), to = isoDate(addDays(startOfWeek(now), 6)), today = isoDate(now);
  const thisWeek = done.filter(d => d.workout.dateISO >= from && d.workout.dateISO <= to).length;
  let blocked = null;
  if (done.some(d => d.workout.dateISO === today)) blocked = 'Današnji trening programa je že opravljen.';
  else if (thisWeek >= prog.perWeek) blocked = `Ta teden opravljeno (${prog.perWeek}/${prog.perWeek}).`;
  return { entry, prog, idx, cycle: Math.floor(idx / per) + 1, week: sess.week, day: sess.day, test: !!sess.test, thisWeek, blocked };
}

// Suggestion card for an exercise that belongs to a lift session of this workout.
export function liftRec(data, workout, exName) {
  const list = (workout && workout.liftSessions) || [];
  for (const ls of list) {
    const entry = liftProgramsOf(data).active[ls.lift];
    if (!entry || entry.id !== ls.id) continue;
    const pr = liftPrescription(data, entry, ls.idx);
    const e = pr && pr.exercises.find(x => same(x.name, exName));
    if (!e) continue;
    const work = e.rows.filter(r => r.working);
    return {
      type: 'program', program: true, title: e.title, reason: e.desc, link: '#/programi',
      head: `${pr.prog.name} · cikel ${pr.cycle} · teden ${pr.sess.week}, dan ${pr.sess.day}`, last: '',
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

// Called when a workout is finished: tags the exercises of each lift session
// it contained; a finished test takes the new 1RM as the lift's max.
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
    if (tagged && pr.sess.test) {
      const best = Math.max(0, ...setsOf(exIn(workout, LIFTS[entry.lift].name)).map(s => s.kg));
      if (best > 0) setOneRm(data, entry.lift, best);
    }
  }
}

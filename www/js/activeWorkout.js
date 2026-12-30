// The workout in progress, without any screen code: suggestions, rows, ticking,
// supersets and what gets saved at the end.
import { exerciseHistory } from './stats.js';
import { recommend, bodyweightLike } from './progression.js';
import { isBench, experimentRec, experimentOf, tagWorkout } from './experiment.js';
import { programRec, tagFullWorkout } from './programs.js';
import { liftRec, tagLiftWorkout } from './liftPrograms.js';
import { floorStep } from './programTweaks.js';
import { toNum, validKg, validReps, MAX_KG, MAX_REPS, isoDate, fromIso, same } from './util.js';

export const exKey = name => String(name || '').trim().toLowerCase();
export const kgText = kg => (kg == null || Number.isNaN(Number(kg)) ? '' : String(Math.round(kg * 100) / 100).replace('.', ','));
const filled = v => String(v ?? '').trim() !== '';
export const emptySet = (warm = false) => ({ kg: '', reps: '', done: false, ...(warm ? { warm: true } : {}) });
export const isWarmRow = r => !r.working && r.label === 'ogrevanje';

// The suggestion for an exercise: the program's session, the bench experiment
// while it runs, otherwise double progression / the automatic suggestion.
export function recFor(data, name, w = data.activeWorkout) {
  const pr = programRec(data, w, name) || liftRec(data, w, name);
  if (pr) return pr;
  if (isBench(name) && experimentOf(data).active && !(w && w.programSession)) return experimentRec(data);
  return recommend(data, name);
}

// Rows of a suggestion: { kg, reps, working, label, confirm } per set.
export function planRows(rec) {
  if (!rec || rec.blocked) return [];
  if (rec.plan && rec.plan.length) return rec.plan;
  return (rec.reps || []).map(r => ({ kg: rec.kg, reps: r, working: true }));
}

// The planned row for set si, matched by kind: the n-th warm-up with the n-th
// planned warm-up, the n-th working set with the n-th planned one.
export function planFor(rec, sets, si) {
  const rows = planRows(rec);
  if (!rows.length) return null;
  const warm = !!sets[si].warm;
  const list = rows.filter(r => isWarmRow(r) === warm);
  const n = sets.slice(0, si).filter(s => !!s.warm === warm).length;
  if (list[n]) return list[n];
  if (warm) return null;
  const work = rows.filter(r => r.working);
  return work.length ? { ...work[work.length - 1], label: '', confirm: false } : null;
}

// The set before it in the same exercise last time (warm-ups with warm-ups).
export function prevFor(hist, sets, si) {
  if (!hist) return null;
  const warm = !!sets[si].warm;
  const n = sets.slice(0, si).filter(s => !!s.warm === warm).length;
  return hist.sets.filter(s => !!s.warm === warm)[n] || null;
}

export const untouched = ex => ex.sets.every(s => !s.done && !filled(s.kg) && !filled(s.reps));

// Untouched exercises get exactly as many rows as the plan has — once, so that
// rows added or deleted afterwards stay as they are.
export function fitRows(data, only) {
  const w = data.activeWorkout;
  if (!w) return false;
  let changed = false;
  for (const ex of w.exercises) {
    if (only ? ex !== only : ex.fit) continue;
    if (!untouched(ex)) { ex.fit = true; continue; }
    const rec = recFor(data, ex.name);
    ex.fit = true;
    changed = true;
    const rows = planRows(rec);
    if (!rows.length) continue;
    const strict = rec.program || (rec.rule && rec.rule.dp);
    // A number of sets chosen in the template beats a mere suggestion.
    if (!strict && ex.setsWanted) continue;
    ex.sets = rows.map(r => emptySet(isWarmRow(r)));
  }
  return changed;
}

// ---- ticking a set -----------------------------------------------------------

// Checks the typed (or planned) numbers and marks the set done.
// Returns null, or { field, text } when something is missing or impossible.
export function tick(ex, si, plan, prev, now = Date.now()) {
  const set = ex.sets[si];
  let kg = filled(set.kg) ? toNum(set.kg) : null;
  if (filled(set.kg) && !validKg(kg)) return { field: 'kg', text: `Teža mora biti med 0 in ${MAX_KG} kg.` };
  if (kg == null) {
    if (plan && plan.kg != null) kg = plan.kg;
    else if (prev && Number(prev.kg) >= 0) kg = Number(prev.kg);
    else if (bodyweightLike(ex.name)) kg = 0;
    else return { field: 'kg', text: 'Vpiši težo (0 = lastna teža).' };
  }
  let reps = filled(set.reps) ? toNum(set.reps) : null;
  if (filled(set.reps) && !(validReps(reps) && Number.isInteger(reps))) return { field: 'reps', text: `Ponovitve: celo število od 1 do ${MAX_REPS}. Neuspelo serijo pusti neodkljukano.` };
  if (reps == null) {
    if (plan && plan.confirm) return { field: 'reps', text: plan.amrap ? 'Vpiši, koliko ponovitev je šlo.' : 'Vpiši opravljene ponovitve.' };
    reps = plan && Number(plan.reps) > 0 ? Number(plan.reps) : prev && Number(prev.reps) > 0 ? Number(prev.reps) : null;
    if (!(reps > 0)) return { field: 'reps', text: 'Vpiši ponovitve.' };
  }
  set.kg = kgText(kg);
  set.reps = String(reps);
  set.done = true;
  set.doneAt = now;
  delete set.auto;
  return null;
}
// The sets of an exercise still to do, lighter by a share (0.1 = 10 %).
// Returns how many changed.
export function lighten(ex, rec, share, step) {
  let n = 0;
  ex.sets.forEach((s, si) => {
    if (s.done || s.warm) return;
    const plan = planFor(rec, ex.sets, si), kg = toNum(s.kg) ?? (plan ? plan.kg : null);
    if (!(kg > 0)) return;
    s.kg = kgText(floorStep(kg * (1 - share), step));
    if (!filled(s.reps)) s.auto = true;
    n++;
  });
  return n;
}
export function untick(set) { set.done = false; delete set.doneAt; }

// ---- supersets ------------------------------------------------------------------

// Exercises of the superset that exercise ei belongs to (indexes, in order).
export function groupOf(w, ei) {
  const id = w.exercises[ei] && w.exercises[ei].ss;
  if (!id) return [ei];
  let a = ei, b = ei;
  while (a > 0 && w.exercises[a - 1].ss === id) a--;
  while (b < w.exercises.length - 1 && w.exercises[b + 1].ss === id) b++;
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}
export function linkNext(w, ei, uid) {
  const a = w.exercises[ei], b = w.exercises[ei + 1];
  if (!a || !b) return;
  const id = a.ss || uid();
  a.ss = id;
  const old = b.ss;
  b.ss = id;
  if (old) for (let i = ei + 2; i < w.exercises.length && w.exercises[i].ss === old; i++) w.exercises[i].ss = id;
}
// A superset is a run of neighbours; after moving or removing, single ones are freed.
export function cleanGroups(w) {
  w.exercises.forEach((ex, i) => {
    const g = groupOf(w, i);
    if (ex.ss && g.length < 2) delete ex.ss;
  });
  const seen = new Set();
  let last = null;
  for (const ex of w.exercises) {
    if (ex.ss && ex.ss !== last && seen.has(ex.ss)) { delete ex.ss; }
    if (ex.ss) seen.add(ex.ss);
    last = ex.ss || null;
  }
  w.exercises.forEach((ex, i) => { if (ex.ss && groupOf(w, i).length < 2) delete ex.ss; });
}
export function splitGroup(w, ei) { for (const i of groupOf(w, ei)) delete w.exercises[i].ss; }

// What comes after exercise ei: { ei, si, rest } — rest: false inside a superset round.
export function nextSet(w, ei) {
  const pending = i => w.exercises[i].sets.findIndex(s => !s.done);
  const done = i => w.exercises[i].sets.filter(s => s.done).length;
  const group = groupOf(w, ei);
  if (group.length > 1) {
    const open = group.filter(i => pending(i) >= 0);
    // The one furthest behind goes next, in the order of the superset after this one.
    const order = [...group.filter(i => i > ei), ...group.filter(i => i <= ei)];
    const next = order.filter(i => open.includes(i)).sort((a, b) => done(a) - done(b))[0];
    if (next != null) return { ei: next, si: pending(next), rest: done(next) >= done(ei) || next === ei };
  } else if (pending(ei) >= 0) return { ei, si: pending(ei), rest: true };
  for (let k = 1; k < w.exercises.length; k++) {
    const i = (ei + k) % w.exercises.length;
    if (pending(i) >= 0) return { ei: i, si: pending(i), rest: true };
  }
  return null;
}

// plan: the planned row of the set, which may say how long to rest.
export function restSecFor(data, ex, set, plan) {
  const s = data.settings;
  const own = (s.restByExercise || {})[exKey(ex.name)];
  const base = own != null ? own : (plan && plan.rest) || s.defaultRestSec || 90;
  return set && set.warm ? Math.min(60, base) : base;
}

// ---- finishing --------------------------------------------------------------------

const repsReady = s => validReps(toNum(s.reps)) && Number.isInteger(toNum(s.reps));
const setReady = s => validKg(toNum(s.kg)) && repsReady(s);
const counts = s => s.done && repsReady(s);

// What would be saved: ticked sets; typed but not ticked; filled in by "Uporabi" and not ticked.
export function finishState(w) {
  const all = w.exercises.flatMap(ex => ex.sets);
  return {
    done: all.filter(counts).length,
    typed: all.filter(s => !s.done && !s.auto && setReady(s)).length,
    auto: all.filter(s => !s.done && s.auto && setReady(s)).length
  };
}

// The day a workout belongs to: the day it was started (a workout finished after
// midnight stays on its day; one opened long before the first set moves to it).
export function workoutDay(w) {
  const first = Math.min(...w.exercises.flatMap(ex => ex.sets).filter(s => s.done && s.doneAt).map(s => s.doneAt));
  const start = Number.isFinite(first) && first - w.startedAt > 6 * 3600000 ? first : w.startedAt;
  return isoDate(new Date(start));
}

const doneTimes = w => w.exercises.flatMap(ex => ex.sets).filter(s => s.done && s.doneAt).map(s => s.doneAt);

// Time since the start. The phone's clock may have been set back meanwhile:
// ticked sets then show how far the workout already was.
export function elapsedMs(w, now = Date.now()) {
  const times = doneTimes(w);
  return Math.max(0, Math.max(now, ...times) - Math.min(w.startedAt, ...times));
}

// What to do in a planned set: "5", "5+", or as many as possible.
export function repsText(row) {
  if (!row) return '';
  if (row.range) return row.range;
  if (row.amrap) return `${row.reps}+`;
  if (row.label === 'AMAP') return 'čim več';
  return row.label === 'AMAP − 2' ? row.label : String(row.reps);
}

// Minutes; a workout left open is counted to its last set.
function durationOf(w, now) {
  const times = doneTimes(w);
  let start = w.startedAt, end = now;
  if (times.length) {
    const first = Math.min(...times), last = Math.max(...times);
    if (first < start) start = first; // the clock was set back
    if (last > end) end = last;
    if (first - start > 30 * 60000) start = first - 5 * 60000;
    if (now - last > 30 * 60000) end = last + 5 * 60000;
  }
  return Math.max(1, Math.round((end - start) / 60000));
}

// extra: which unticked sets are saved too (a function of the set).
export function savedWorkout(w, extra = () => false, now = Date.now()) {
  const groups = new Map();
  return {
    id: w.id, dateISO: workoutDay(w), name: String(w.name || '').trim() || 'Trening', durationMin: durationOf(w, now),
    exercises: w.exercises.map((ex, i) => {
      const inGroup = ex.ss && groupOf(w, i).length > 1;
      if (inGroup && !groups.has(ex.ss)) groups.set(ex.ss, groups.size + 1);
      return {
        name: ex.name, muscle: ex.muscle || '',
        ...(ex.note ? { note: ex.note } : {}), ...(inGroup ? { ss: groups.get(ex.ss) } : {}),
        sets: ex.sets.filter(s => counts(s) || (!s.done && setReady(s) && extra(s))).map(s => ({
          kg: toNum(s.kg) || 0, reps: toNum(s.reps) || 0, done: true,
          ...(s.warm ? { warm: true } : {}), ...(s.rpe ? { rpe: s.rpe } : {}), ...(s.note ? { note: s.note } : {})
        }))
      };
    }).filter(ex => ex.sets.length)
  };
}

// Program sessions in this workout: how many of their working sets were done.
// [{ key, name, planned, done }]
export function programShare(data, w, saved) {
  const out = [];
  const share = (key, label, recs) => {
    let planned = 0, done = 0;
    for (const [name, rec] of recs) {
      const work = planRows(rec).filter(r => r.working).length;
      planned += work;
      const ex = saved.exercises.find(e => same(e.name, name));
      done += Math.min(work, ex ? ex.sets.filter(s => !s.warm).length : 0);
    }
    if (planned) out.push({ key, name: label, planned, done });
  };
  const recsOf = pick => w.exercises.map(e => [e.name, pick(e.name)]).filter(([, r]) => r && !r.blocked);
  if (w.programSession) {
    const recs = recsOf(n => programRec(data, w, n));
    share('full', recs[0] ? recs[0][1].head : 'program', recs);
  } else if (experimentOf(data).active && !(w.liftSessions || []).some(s => s.lift === 'bench') && w.exercises.some(e => isBench(e.name))) {
    const recs = recsOf(n => (isBench(n) ? experimentRec(data) : null));
    share('bench', recs[0] ? recs[0][1].last : 'bench', recs);
  }
  for (const s of w.liftSessions || []) {
    const recs = recsOf(n => liftRec(data, { liftSessions: [s] }, n));
    share('lift:' + s.lift, recs[0] ? recs[0][1].head : s.lift, recs);
  }
  return out;
}

// Saves the workout and moves its programs on. count: keys from programShare that count as done.
export function commitWorkout(data, w, saved, count) {
  const day = fromIso(saved.dateISO);
  data.workouts.push(saved);
  if (w.programSession) { if (count.includes('full')) tagFullWorkout(data, saved, w.programSession, day); }
  else if (count.includes('bench')) tagWorkout(data, saved, day);
  const lifts = (w.liftSessions || []).filter(s => count.includes('lift:' + s.lift));
  if (lifts.length) tagLiftWorkout(data, saved, lifts);
  data.activeWorkout = null;
}

// Last note written for this exercise in an earlier workout: { dateISO, note }.
export function lastNote(data, name) {
  const hist = exerciseHistory(data, name);
  for (let i = hist.length - 1; i >= 0; i--) {
    const h = hist[i];
    const text = [h.note, ...h.sets.map((s, k) => (s.note ? `${k + 1}. serija: ${s.note}` : ''))].filter(Boolean).join(' · ');
    if (text) return { dateISO: h.dateISO, note: text };
  }
  return null;
}

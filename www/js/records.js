// What counts as a record, for the workout in progress, Analitika and the
// reports alike: a working set heavier than any before, or more reps with the
// heaviest weight so far. Exercises without weight (pull-ups) go by reps.
import { fmtKg, plural, toNum, validKg, validReps } from './util.js';
import { bodyweightLike, workingSets } from './progression.js';

const beyond = (a, b) => a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);
export const better = (best, top) => (!best || beyond(top, best) ? top : best);

// The best set of one session: { kg, reps }, or null without working sets.
export function sessionBest(h) {
  const ws = workingSets(h);
  return ws.sets.length ? { kg: ws.top, reps: Math.max(...ws.sets.map(s => s.reps)) } : null;
}

// The best set of all the sessions; null for an exercise never done before.
export function bestOf(hist) {
  let best = null;
  for (const h of hist) {
    const top = sessionBest(h);
    if (top) best = better(best, top);
  }
  return best;
}

// Is `top` a record after `best`: 'kg', 'reps' or ''. The first time is not one.
export function recordKind(name, best, top) {
  if (!best || !top || !beyond(top, best)) return '';
  if (top.kg > best.kg) return 'kg';
  return top.kg > 0 || bodyweightLike(name) ? 'reps' : '';
}

export const setText = b => (b.kg ? `${fmtKg(b.kg)} kg × ${b.reps}` : `${b.reps} pon.`);
export const recordsStr = n => (n === 1 ? 'Nov rekord' : plural(n, ['nov rekord', 'nova rekorda', 'novi rekordi', 'novih rekordov']));

// The records of a workout that is not in the history yet, at most one per
// exercise: [{ name, set, top, before }]. bestBefore(ex) gives bestOf() of it.
export function workoutRecords(w, bestBefore) {
  const tops = new Map();
  for (const ex of w.exercises) {
    for (const set of ex.sets) {
      const top = { kg: toNum(set.kg), reps: toNum(set.reps) };
      if (set.warm || !set.done || !validKg(top.kg) || !validReps(top.reps)) continue;
      const key = ex.name.trim().toLowerCase(), t = tops.get(key);
      if (!t || beyond(top, t.top)) tops.set(key, { name: ex.name, ex, set, top });
    }
  }
  return [...tops.values()].map(({ ex, ...t }) => ({ ...t, before: bestBefore(ex) })).filter(t => recordKind(t.name, t.before, t.top));
}

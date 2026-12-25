// Per-exercise statistics derived from finished workouts.
import { fromIso } from './util.js';

// Estimated one-rep max (Epley). Never shown in the UI — analysis.js uses it
// only to compare sessions done with different rep counts.
export function e1rm(kg, reps) {
  kg = Number(kg) || 0;
  reps = Number(reps) || 0;
  if (!kg || !reps) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

// Every exercise with its sessions, built once per change of the workouts. The
// store calls statsChanged() on every save; a longer or replaced list of
// workouts is noticed by itself.
let index = null, revision = 0;
export function statsChanged() { revision++; }

const keyOf = name => String(name).trim().toLowerCase();

function indexOf(data) {
  const ws = data.workouts;
  if (index && index.ws === ws && index.n === ws.length && index.rev === revision) return index.map;
  const map = new Map();
  for (const w of ws) {
    const today = new Map(); // the same exercise twice in one workout is one session
    for (const ex of w.exercises) {
      const key = keyOf(ex.name);
      if (!ex.sets || !ex.sets.some(s => !s.warm)) continue;
      let h = today.get(key);
      if (!h) {
        h = { dateISO: w.dateISO, workoutId: w.id, workoutName: w.name, name: ex.name, muscle: ex.muscle || '', note: '', sets: [], work: [], topKg: 0, topReps: 0, volume: 0, totalReps: 0 };
        today.set(key, h);
      }
      if (ex.note) h.note = h.note ? `${h.note} · ${ex.note}` : ex.note;
      for (const s of ex.sets) {
        h.sets.push(s);
        if (s.warm) continue;
        h.work.push(s);
        const kg = Number(s.kg) || 0, reps = Number(s.reps) || 0;
        if (kg > h.topKg || (kg === h.topKg && reps > h.topReps)) { h.topKg = kg; h.topReps = reps; }
        h.volume += kg * reps;
        h.totalReps += reps;
      }
    }
    for (const [key, h] of today) {
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(h);
    }
  }
  for (const list of map.values()) list.sort((a, b) => (a.dateISO < b.dateISO ? -1 : a.dateISO > b.dateISO ? 1 : 0));
  index = { ws, n: ws.length, rev: revision, map };
  return map;
}

// One entry per workout in which the exercise appears, oldest first. `sets`
// holds every set (warm-ups have warm: true), `work` only the working sets;
// topKg, volume and reps come from the working sets.
export function exerciseHistory(data, name) {
  return [...(indexOf(data).get(keyOf(name)) || [])];
}

// Which sessions of an exercise were light days: the weight dipped at least 5 %
// under the usual one and was back within four weeks. The latest session counts
// as light too; a second one in a row is a new level. [true/false per session]
export function lightDays(hist) {
  const day = h => fromIso(h.dateISO).getTime() / 86400000;
  const out = hist.map(() => false);
  let ref = 0; // the last ordinary session
  for (let i = 1; i < hist.length; i++) {
    const usual = hist[ref].topKg * 0.95, soon = h => day(h) - day(hist[ref]) <= 28.5;
    if (hist[i].topKg < usual && soon(hist[i]) && (i === hist.length - 1 ? i === ref + 1 : hist.slice(i + 1).some(h => h.topKg >= usual && soon(h)))) out[i] = true;
    else ref = i;
  }
  return out;
}

// Every exercise that appears in a finished workout, most recently done first.
export function allExercises(data) {
  const out = [];
  for (const list of indexOf(data).values()) {
    const last = list[list.length - 1];
    let bestKg = 0, bestReps = 0;
    for (const h of list) if (h.topKg > bestKg || (h.topKg === bestKg && h.topReps > bestReps)) { bestKg = h.topKg; bestReps = h.topReps; }
    const withMuscle = [...list].reverse().find(h => h.muscle);
    out.push({ name: last.name, muscle: withMuscle ? withMuscle.muscle : '', count: list.length, lastISO: last.dateISO, bestKg, bestReps });
  }
  return out.sort((a, b) => b.lastISO.localeCompare(a.lastISO) || b.count - a.count);
}

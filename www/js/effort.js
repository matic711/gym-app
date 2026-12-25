// Which workouts say something about strength. A percentage-based program sets
// the weights in advance, often well below the limit: lifting them shows
// nothing about getting weaker or stronger. A set to failure, a test or a
// weight that follows the results does.
import { liftProgramsOf, liftPrescription } from './liftPrograms.js';
import { programsOf, sessionPrescription } from './programs.js';
import { experimentOf, sessionPlan, sessionsFor, isBench } from './experiment.js';
import { fromIso } from './util.js';

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const find = (st, id) => [...(st.active && !st.active.key ? Object.values(st.active) : [st.active]), ...(st.history || [])].find(e => e && e.id === id);
const kindOf = rows => {
  const work = (rows || []).filter(r => r.working), limit = work.filter(r => r.confirm);
  if (limit.length) return { kind: 'max', kg: limit.map(r => r.kg) };
  return work.some(r => r.kg > 0) ? { kind: 'planned' } : null;
};

function lookUp(data, w, ex) {
  if (ex.liftProgram) {
    const entry = find(liftProgramsOf(data), ex.liftProgram.id);
    const pr = entry && liftPrescription(data, entry, ex.liftProgram.idx);
    const e = pr && pr.exercises.find(x => x && same(x.name, ex.name));
    return e ? kindOf(e.rows) : null;
  }
  if (ex.program && isBench(ex.name)) {
    const entry = find(experimentOf(data), ex.program.id);
    const s = entry && sessionsFor(entry)[ex.program.idx];
    const kind = s ? kindOf((sessionPlan(data, entry, ex.program.idx) || {}).rows) : null;
    return kind && kind.kind === 'planned' && (s.rule || s.dp) ? null : kind;
  }
  if (w.program) {
    const entry = find(programsOf(data), w.program.id);
    const pr = entry && sessionPrescription(data, entry, w.program.idx, fromIso(w.dateISO));
    const e = pr && pr.exercises.find(x => same(x.name, ex.name));
    const kind = e ? kindOf(e.rows) : null;
    return kind && kind.kind === 'planned' && e.kind !== 'pct' && e.kind !== 'lv' ? null : kind;
  }
  return null;
}

// { kind: 'planned' }: a program set the weight of this exercise.
// { kind: 'max', kg }: it had a set to failure, a test or a record attempt, at
// these weights. null: an ordinary workout.
// Remembered per logged exercise: what a program prescribed does not change.
const known = new WeakMap();
export function effortOf(data, w, ex) {
  if (!ex.liftProgram && !ex.program && !w.program) return null;
  if (!known.has(ex)) {
    let kind = null;
    try { kind = lookUp(data, w, ex); } catch (e) { /* unknown program: an ordinary workout */ }
    known.set(ex, kind);
  }
  return known.get(ex);
}

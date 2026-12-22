// One-off corrections of older data.
import { liftProgramsOf, liftPrescription } from './liftPrograms.js';
import { programsOf, sessionPrescription } from './programs.js';
import { experimentOf, sessionPlan, isBench } from './experiment.js';
import { fromIso } from './util.js';
import { statsChanged } from './stats.js';

const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Marks the warm-up sets of earlier program workouts (saved before warm-ups had
// their own mark): sets before the first working set whose weight is one of the
// program's warm-up weights. Weights and reps stay as they are.
export function tagOldWarmups(data) {
  data.meta = data.meta || {};
  if (data.meta.warmTagged) return 0;
  const lifts = [...Object.values(liftProgramsOf(data).active).filter(Boolean), ...liftProgramsOf(data).history];
  const fulls = [programsOf(data).active, ...programsOf(data).history].filter(Boolean);
  const exp = experimentOf(data), benches = [exp.active, ...(exp.history || [])].filter(Boolean);
  let n = 0;
  for (const w of data.workouts) {
    let full = null;
    if (w.program) {
      const entry = fulls.find(e => e.id === w.program.id);
      try { full = entry && sessionPrescription(data, entry, w.program.idx, fromIso(w.dateISO)); } catch (e) { /* unknown program */ }
    }
    for (const ex of w.exercises) {
      if (!ex.sets || ex.sets.some(s => s.warm)) continue;
      let rows = null;
      try {
        if (ex.liftProgram) {
          const entry = lifts.find(e => e.id === ex.liftProgram.id);
          const pr = entry && liftPrescription(data, entry, ex.liftProgram.idx);
          rows = pr && (pr.exercises.find(e => same(e.name, ex.name)) || {}).rows;
        } else if (full) rows = (full.exercises.find(e => same(e.name, ex.name)) || {}).rows;
        else if (ex.program && isBench(ex.name)) {
          const entry = benches.find(e => e.id === ex.program.id);
          const p = entry && sessionPlan(data, entry, ex.program.idx);
          rows = p && p.rows;
        }
      } catch (e) { rows = null; }
      if (!rows) continue;
      const warmKg = rows.filter(r => !r.working && r.label === 'ogrevanje' && r.kg > 0).map(r => r.kg);
      const work = rows.find(r => r.working && r.kg > 0);
      if (!warmKg.length || !work) continue;
      for (const s of ex.sets) {
        const kg = Number(s.kg) || 0;
        if (kg >= work.kg * 0.97) break; // working sets start here
        if (warmKg.some(k => Math.abs(k - kg) < 0.1)) { s.warm = true; n++; }
      }
      if (ex.sets.every(s => s.warm)) { for (const s of ex.sets) delete s.warm; }
    }
  }
  data.meta.warmTagged = true;
  statsChanged();
  return n;
}

// Changes made to a running program, kept on its entry so that everything done
// before a change is still read with the numbers it was done with:
//   entry.edits   [{ lift, kg, old, at, done, iso, why }]  the max was set to kg
//   entry.steps   [{ step, done }]                         rounding of weights
//   entry.skipped [{ idx, iso }]                           sessions left out
// `done` lists the sessions finished or skipped by then — the change applies to
// all the others; `at` is the session that was next.

export const DEFAULT_STEP = 2.5;
export const BAR = 20; // kg, the empty bar
const clean = x => Math.round(x * 1000) / 1000;
export const floorStep = (kg, step = DEFAULT_STEP) => clean(Math.floor(kg / step + 1e-9) * step);
export const roundStep = (kg, step = DEFAULT_STEP) => clean(Math.round(kg / step) * step);

export function stepAt(entry, idx) {
  let step = DEFAULT_STEP;
  for (const s of entry.steps || []) if (!s.done.includes(idx)) step = s.step;
  return step;
}

export const editsAt = (entry, lift, idx) => (entry.edits || []).filter(e => e.lift === lift && !e.done.includes(idx));

// How much a weight read from session `from` (null: the start of the program)
// has to change for session `to`, because the max was corrected in between.
export function ratio(entry, lift, from, to) {
  let q = 1;
  for (const e of editsAt(entry, lift, to)) if ((from == null || from < 0 || e.done.includes(from)) && e.old > 0) q *= e.kg / e.old;
  return q;
}
// The same for the max itself: the sum of the corrections.
export const shift = (entry, lift, idx) => editsAt(entry, lift, idx).reduce((a, e) => a + e.kg - e.old, 0);

export const skippedIdx = entry => (entry.skipped || []).map(s => s.idx);

// Weights that follow from what was done before: goes through the earlier
// sessions `prevs` of one kind ([{ idx, … }]) up to session idx. `start` holds
// the raw starting weights ({ kg, … }), fold(d, state, round) returns the
// weights after session d. Corrections of the max move every weight along.
export function replay(entry, lift, prevs, idx, start, fold) {
  const at = i => (prevs[i] ? prevs[i].idx : idx);
  const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  const round = i => kg => floorStep(kg, stepAt(entry, at(i)));
  const move = (o, from, i) => { const q = ratio(entry, lift, from, at(i)); return q === 1 ? o : each(o, v => round(i)(v * q)); };
  let state = move(each(start, round(0)), null, 0);
  prevs.forEach((d, i) => { state = move(fold(d, state, round(i + 1)), d.idx, i + 1); });
  return state;
}

// The weight step chosen in Nastavitve, for a program that starts now.
export function startStep(data) {
  const step = data.settings && data.settings.loadStep;
  return step > 0 && step !== DEFAULT_STEP ? { steps: [{ step, done: [] }] } : {};
}

// An empty row of a workout for a planned set.
export const emptyRow = r => ({ kg: '', reps: '', done: false, ...(!r.working && r.label === 'ogrevanje' ? { warm: true } : {}) });

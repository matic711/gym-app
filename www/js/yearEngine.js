// Calculations of the one-year program (yearProgram.js): weights from the maxes
// in force, tests, goals and shifts. Pure functions: no screen, no storage, and
// what they are given never changes.
//
// seq is the position of a week in state.sequence, from 1. A repeated week gets
// its own, so weeks and dates stay right after a shift.
//
// state: { startISO, sequence: [{ phase, week, repeat }],
//   maxes: { lift: [{ value, fromSeq, kind, … }] },  what was tested, never overwritten
//   goals: { lift: max at the end of the year }, planned: { lift: [start, … after phase 4] },
//   amrap: { seq: reps of the last set of Mag/Ort },
//   hold: { lift: { seq: kg } },   no set of that week heavier than this (optional)
//   settings: { homeRack, was: [{ upTo, homeRack }] } }  a rack with safety bars at
//                                  home; was: how it was up to an earlier week

const EPS = 1e-9;
const clone = x => JSON.parse(JSON.stringify(x));
const r2 = x => Math.round(x * 100) / 100;
const r4 = x => Math.round((x + EPS) * 1e4) / 1e4;
export const floorTo = (x, step) => r4(Math.floor(r4(x) / step + EPS) * step);
// The nearest step, exactly in the middle down (126.25 -> 125).
export const nearTo = (x, step) => r4(Math.ceil(r4(x) / step - 0.5 - EPS) * step);

// ---- a set as a max ------------------------------------------------------------

// Share of the 1RM at these reps and RPE (to half a point; without RPE it is 10).
export function repPct(program, reps, rpe) {
  const row = program.rpeTable[String(rpe == null ? 10 : Math.round(rpe * 2) / 2)];
  return row && Number.isInteger(reps) && reps >= 1 && reps <= row.length ? row[reps - 1] : null;
}

// How much of the lift's max (1RM, or 8RM where that is its base) `reps` allow.
const shareOfMax = (program, lift, reps) => (reps === program.lifts[lift].baseReps ? 1 : repPct(program, reps, 10) / repPct(program, program.lifts[lift].baseReps, 10));

// A finished set as the max of the lift: exact when it is the lift's own test
// (1RM, 8RM) with nothing left, otherwise worked out from the RPE table.
export function estimateMax(program, lift, set) {
  const L = program.lifts[lift], A = program.adaptation;
  if (!L || !Number.isFinite(set.weight) || !(set.weight > 0) || (set.rpe != null && !Number.isFinite(set.rpe))) return { ok: false, reason: 'invalid' };
  if (set.reps > A.maxTestReps) return { ok: false, reason: 'too-many-reps' };
  if (set.rpe != null && set.rpe < A.minTestRpe) return { ok: false, reason: 'too-easy' };
  const p = repPct(program, set.reps, set.rpe);
  if (p == null) return { ok: false, reason: 'invalid' };
  const exact = set.reps === L.baseReps && (set.rpe == null || set.rpe >= 10);
  if (exact) return { ok: true, value: r2(set.weight), exact, factor: 1 };
  const factor = (A.estimateDiscount[`base${L.baseReps}`].find(d => set.reps <= d.repsTo) || { factor: 1 }).factor;
  return { ok: true, value: r2(set.weight / p * repPct(program, L.baseReps, 10) * factor), exact, factor };
}

// The other way round: the weight for `reps` that belongs to a max.
export const weightFor = (program, lift, max, reps, step) => nearTo(max * shareOfMax(program, lift, reps), step || program.lifts[lift].stepKg);
// A goal typed as weight x reps, as a max (an estimate to a whole kilo).
export const goalAsMax = (program, lift, weight, reps) => (reps === program.lifts[lift].baseReps ? weight : Math.round(weight / shareOfMax(program, lift, reps)));

// ---- state -----------------------------------------------------------------------

// maxes and goals: { lift: kg }; homeRack: a rack with safety bars is at home
export function createState(program, { maxes, goals, startISO, homeRack }) {
  const sequence = program.phases.flatMap((p, i) => p.weeks.map(w => ({ phase: i + 1, week: w.week, repeat: 0 })));
  const lifts = Object.keys(program.lifts), start = startISO || program.startISO;
  return {
    startISO: start, sequence, amrap: {}, settings: { homeRack: homeRack === true }, goals: Object.fromEntries(lifts.map(l => [l, goals[l]])),
    maxes: Object.fromEntries(lifts.map(l => [l, [{ value: maxes[l], fromSeq: 1, kind: 'start', dateISO: start }]])),
    planned: Object.fromEntries(lifts.map(l => [l, plannedMaxes(program, l, maxes[l], goals[l])]))
  };
}

export function activeEntry(state, lift, seq) {
  return state.maxes[lift].reduce((best, e) => (e.fromSeq <= seq && (!best || e.fromSeq >= best.fromSeq) ? e : best), null);
}
export const activeMax = (state, lift, seq) => activeEntry(state, lift, seq).value;
export function setMax(state, lift, entry) { const s = clone(state); s.maxes[lift].push(clone(entry)); return s; }
export function recordAmrap(state, seq, reps) { const s = clone(state); s.amrap[seq] = reps; return s; }

export function weekStartISO(state, seq) {
  const [y, m, d] = state.startISO.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 7 * (seq - 1))).toISOString().slice(0, 10);
}
export const phaseWeek = (program, pos) => program.phases[pos.phase - 1].weeks[pos.week - 1];

// Until the user says that the rack is there, it is not.
export function rackIn(state, seq) {
  const s = state.settings || {}, before = (s.was || []).find(w => seq <= w.upTo);
  return (before || s).homeRack === true;
}
// The sessions of week seq. Without a rack there is no bench at home: the lighter
// one goes to the end of another day, in a week with a bench test it is left out.
export function weekSessions(program, state, seq) {
  const { sessions } = phaseWeek(program, state.sequence[seq - 1]);
  if (rackIn(state, seq)) return sessions;
  const R = program.schedule.withoutHomeRack, home = program.days.find(d => d.place === 'doma').id, bench = i => i.lift === 'bench';
  const light = sessions.filter(s => s.day === home).flatMap(s => s.items.filter(bench)), test = sessions.some(s => s.items.some(i => bench(i) && i.kind === 'test'));
  return sessions.map(s => (s.day === home ? { ...s, items: s.items.filter(i => !bench(i)) }
    : s.day === R.moveLightBenchTo && !(test && R.dropLightBenchInBenchTestWeek) ? { ...s, items: [...s.items, ...light] } : s));
}

// ---- goals --------------------------------------------------------------------------

// The way from one max to the goal: what is left, shared among the phases left.
function towards(program, lift, cur, goal, left) {
  const L = program.lifts[lift], gap = goal - cur;
  if (gap <= 0) return { value: r4(cur + L.stepKg), status: 'goal-reached' };
  return { value: r4(cur + Math.min(gap / left, L.maxGainPerPhase)), status: gap / left > L.maxGainPerPhase + EPS ? 'goal-at-risk' : 'ok' };
}

// The plan made at the start: the max before each phase and at the end of the
// year. A lift tested in its own reps is planned in whole steps.
export function plannedMaxes(program, lift, start, goal) {
  const L = program.lifts[lift], out = [start], n = program.phases.length;
  const tests = program.phases.flatMap(p => p.weeks.flatMap(w => w.sessions.flatMap(s => s.items))).filter(i => i.lift === lift && i.kind === 'test');
  const exact = tests.every(t => t.testReps === L.baseReps);
  for (let i = 0; i < n; i++) {
    const cur = out[i], next = goal > cur ? towards(program, lift, cur, goal, n - i).value : cur;
    out.push(exact && next > cur ? Math.max(cur, nearTo(next, L.stepKg)) : next);
  }
  return out;
}

// The goal at the end of the phase in progress.
export function nextTarget(program, state, lift, seq) {
  const pos = state.sequence[seq - 1], cur = activeMax(state, lift, seq), goal = state.goals[lift], plan = state.planned[lift][pos.phase - 1];
  return { ...towards(program, lift, cur, goal, program.phases.length - pos.phase + 1), goal, plan, versusPlan: cur > plan + EPS ? 'ahead' : cur < plan - EPS ? 'behind' : 'on-plan' };
}

// ---- weights -------------------------------------------------------------------------

const stepOfWeek = (program, pos) => phaseWeek(program, pos).sessions.flatMap(s => s.items).reduce((a, it) => (it.progressStep != null ? it.progressStep : a), null);

// Mag/Ort: the addition grows only after a last set with 8 reps or more. A set
// that is not written down (still to come) counts as done.
export function earnedSteps(program, state, seq) {
  const phase = state.sequence[seq - 1].phase, target = program.adaptation.magOrt.amrapTarget;
  let planned = 0, earned = 0, last = null;
  for (let i = 1; i <= seq; i++) {
    const pos = state.sequence[i - 1], step = pos.phase === phase ? stepOfWeek(program, pos) : null;
    if (step == null) continue;
    if (step > planned) { if (last == null || last >= target) earned += step - planned; planned = step; }
    last = state.amrap[i] == null ? null : state.amrap[i];
  }
  return earned;
}

// The weight of one line of the program. step: the smallest jump on the bar.
export function resolveItem(program, state, seq, item, step = program.lifts[item.lift].stepKg) {
  const max = activeMax(state, item.lift, seq), out = { id: item.id, lift: item.lift, kind: item.kind, max };
  if (item.kind === 'rest') return out;
  if (item.kind === 'test') {
    // Within a phase the test is for beating the max in force, at its end for the goal of the phase.
    const target = item.checkpoint === 'phase' ? nextTarget(program, state, item.lift, seq).value : max;
    return { ...out, testReps: item.testReps, load: weightFor(program, item.lift, target, item.testReps, step), attempts: program.adaptation.testAttempts.map(a => weightFor(program, item.lift, max * a, item.testReps, step)) };
  }
  const addKg = item.progressStep != null ? earnedSteps(program, state, seq) * program.adaptation.magOrt.kgPerStep : 0;
  const load = floorTo(max * item.pct + addKg, step), hold = ((state.hold || {})[item.lift] || {})[seq];
  return { ...out, addKg, load: hold < load ? hold : load, ...(hold < load ? { planned: load } : {}) };
}

export function resolveWeek(program, state, seq, step) {
  const pos = state.sequence[seq - 1];
  return {
    seq, ...pos, startISO: weekStartISO(state, seq),
    sessions: weekSessions(program, state, seq).map(s => ({ day: s.day, items: s.items.map(it => ({ ...it, ...resolveItem(program, state, seq, it, step) })) }))
  };
}

// ---- tests and adjustments ---------------------------------------------------------

// t: { lift, seq, weight, reps, rpe, dateISO, confirmed, workoutId } → { state, result }.
// The new max is in force from the week after the test. An unusual change leaves
// the state as it is until the call comes with confirmed. Entering the same
// week's test again corrects it.
export function recordTest(program, state, t) {
  const est = estimateMax(program, t.lift, t), A = program.adaptation;
  if (!est.ok) return { state, result: { ok: false, reason: est.reason } };
  if (!Number.isInteger(t.seq) || t.seq < 1 || t.seq > state.sequence.length) return { state, result: { ok: false, reason: 'invalid-week' } };
  const prev = activeMax(state, t.lift, t.seq), change = est.value / prev - 1;
  const result = { ok: true, value: est.value, exact: est.exact, previous: prev, change: Math.round(change * 1e4) / 1e4, needsConfirm: change > A.confirmIfGainOver + EPS || change < -A.confirmIfDropOver - EPS };
  if (result.needsConfirm && !t.confirmed) return { state, result };
  const from = t.fromSeq == null ? t.seq + 1 : t.fromSeq;
  const s = clone(state);
  s.maxes[t.lift] = s.maxes[t.lift].filter(e => e.atSeq == null || e.atSeq !== t.seq);
  s.maxes[t.lift].push({ value: est.value, fromSeq: from, atSeq: t.seq, kind: est.exact ? 'tested' : 'estimated', weight: t.weight, reps: t.reps, rpe: t.rpe == null ? null : t.rpe, dateISO: t.dateISO || null, ...(t.workoutId ? { workoutId: t.workoutId } : {}) });
  result.applied = true;
  if (from <= s.sequence.length) result.next = nextTarget(program, s, t.lift, from);
  return { state: s, result };
}

// Without a test: the best estimate from the last three weeks (RPE 8 or more, up
// to 6 reps, for lifts with an 8RM up to 10). logs: [{ seq, weight, reps, rpe }]
export function estimateFromLogs(program, lift, seq, logs) {
  const maxReps = program.lifts[lift].baseReps > 1 ? 10 : 6;
  let best = null;
  for (const l of logs) {
    if (l.seq > seq || l.seq < seq - 2 || l.rpe == null || l.rpe < 8 || l.reps > maxReps) continue;
    const e = estimateMax(program, lift, l);
    if (e.ok && (!best || e.value > best.value)) best = { value: e.value, from: l };
  }
  return best;
}

// A suggestion between two tests, never used by itself: null or
// { type: 'raise' | 'lower' | 'repeat-week', value, reason }.
// logs: the working sets of the lift, [{ seq, weight, reps, targetReps, rpe }]
export function suggestAdjustment(program, state, lift, seq, logs) {
  const E = program.adaptation.early, max = activeMax(state, lift, seq), entry = activeEntry(state, lift, seq), byWeek = new Map();
  for (const l of logs) {
    if (l.seq > seq) continue;
    if (!byWeek.has(l.seq)) byWeek.set(l.seq, { missed: false, best: null });
    const w = byWeek.get(l.seq);
    if (l.targetReps != null && l.reps < l.targetReps) w.missed = true;
    // An estimate from an easy or long set is not reliable enough to act on.
    if (l.rpe == null || l.rpe < E.minRpe || l.reps > E.maxReps[`base${program.lifts[lift].baseReps}`]) continue;
    // Without the discount: that is a safeguard for a new max, here it would look like a drop.
    const e = estimateMax(program, lift, l), value = e.ok ? e.value / e.factor : null;
    if (value != null && (w.best == null || value > w.best)) w.best = value;
  }
  const weeks = [...byWeek.keys()].sort((a, b) => a - b).slice(-E.weeksInRow).map(k => byWeek.get(k));
  if (!weeks.length) return null;
  const full = weeks.length === E.weeksInRow, cooled = entry.kind === 'start' || seq - entry.fromSeq >= E.cooldownWeeks;
  const lower = reason => ({ type: 'lower', value: r4(max * (1 - E.lowerBy)), reason });
  if (full && weeks.every(w => w.missed)) return lower('missed-twice');
  if (weeks[weeks.length - 1].missed) return { type: 'repeat-week', reason: 'missed-once' };
  if (!full || !cooled || weeks.some(w => w.best == null)) return null;
  if (weeks.every(w => w.best >= max * E.gainRatio - EPS)) return { type: 'raise', value: r4(max * (1 + E.raiseBy)), reason: 'stronger-than-max' };
  return weeks.every(w => w.best <= max * E.dropRatio + EPS) ? lower('weaker-than-max') : null;
}

// Does the whole week again: everything after it moves by 7 days, together with
// the maxes that come into force later.
export function repeatWeek(state, seq) {
  const s = clone(state), pos = s.sequence[seq - 1];
  s.sequence.splice(seq, 0, { phase: pos.phase, week: pos.week, repeat: pos.repeat + 1 });
  for (const list of Object.values(s.maxes)) for (const e of list) {
    if (e.fromSeq > seq) e.fromSeq++;
    if (e.atSeq > seq) e.atSeq++;
  }
  s.amrap = Object.fromEntries(Object.entries(s.amrap).map(([k, v]) => [Number(k) > seq ? Number(k) + 1 : k, v]));
  return s;
}

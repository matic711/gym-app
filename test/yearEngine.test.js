// The one-year program. The weights to compare with come from a separate
// calculation in exact decimals; all maxes and goals here are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { YEAR_PROGRAM as P } from '../www/js/yearProgram.js';
import * as E from '../www/js/yearEngine.js';
import { oldItems } from '../www/js/yearOld.js';
import VECTORS from './support/yearVectors.json';

const MAXES = { bench: 100, deadlift: 180, ohp: 62.5, hack: 140 }, GOALS = { bench: 115, deadlift: 205, ohp: 70, hack: 165 };
const fresh = () => E.createState(P, { maxes: MAXES, goals: GOALS, homeRack: true });
const at = (phase, week) => (phase - 1) * 12 + week;
const from = (s, lift, value, fromSeq) => E.setMax(s, lift, { value, fromSeq, kind: 'tested' });
const tested = (s, lift, seq, weight, reps, more = {}) => E.recordTest(P, s, { lift, seq, weight, reps, confirmed: true, ...more }).state;
// The separate calculation lists the sets in the order of the days of before.
const loads = (s, step) => s.sequence.map((_, i) => Object.values(oldItems(E.resolveWeek(P, s, i + 1, step).sessions)).flat().filter(i => i.kind === 'work').map(i => i.load));

test('the program: 4 phases of 12 weeks, known lifts and sources', () => {
  const items = P.phases.flatMap(p => p.weeks.flatMap(w => w.sessions.flatMap(s => s.items)));
  assert.deepEqual(P.phases.map(p => p.weeks.map(w => w.week).join()), Array(4).fill('1,2,3,4,5,6,7,8,9,10,11,12'));
  assert.equal(items.length, 398);
  assert.equal(new Set(items.map(i => i.id)).size, 398);
  for (const it of items) {
    assert.ok(P.sources[it.src] && !/[{}]/.test(P.sources[it.src].why), it.id);
    assert.ok(P.lifts[it.lift] && it.exercise);
    if (it.kind === 'work') assert.ok(it.pct > 0.5 && it.pct < 1.03 && it.sets > 0 && it.repsMin > 0, it.id);
  }
});

test('weights as in the separate calculation: by plan', () => {
  let s = fresh();
  const phase = { bench: [105, 107.5, 112.5], deadlift: [185, 192.5, 197.5], ohp: [64.5, 66.25, 68], hack: [147.5, 152.5, 160] };
  for (const [l, v] of Object.entries(phase)) v.forEach((kg, i) => { s = from(s, l, kg, at(i + 2, 1)); });
  assert.deepEqual(loads(s, 2.5), VECTORS[0].weeks);
});

test('weights as in the separate calculation: with tests, missed sets and small plates', () => {
  let s = fresh();
  s = tested(s, 'bench', at(1, 4), 102.5, 1);
  s = tested(s, 'ohp', at(1, 4), 57.5, 3);
  s = tested(s, 'bench', at(1, 8), 105, 1);
  s = tested(s, 'ohp', at(1, 8), 60, 3);
  s = tested(s, 'bench', at(4, 5), 112.5, 1);
  for (const [l, v] of Object.entries({ bench: [107.5, 110, 110], deadlift: [177.5, 190, 195], ohp: [65.08, 66, 67.33], hack: [142.5, 150, 157.5] })) v.forEach((kg, i) => { s = from(s, l, kg, at(i + 2, 1)); });
  s = E.recordAmrap(E.recordAmrap(s, at(2, 5), 6), at(2, 9), 5);
  assert.deepEqual(loads(s, 1.25), VECTORS[1].weeks);
});

test('the plan reaches the goal and the targets follow it', () => {
  const s = fresh();
  for (const l of Object.keys(MAXES)) { assert.equal(s.planned[l][0], MAXES[l]); assert.ok(Math.abs(s.planned[l][4] - GOALS[l]) < 0.01, l); }
  assert.deepEqual(s.planned.bench, [100, 102.5, 107.5, 110, 115]); // 103.75 lies in the middle: down
  assert.equal(E.nextTarget(P, s, 'bench', 1).versusPlan, 'on-plan');
  assert.deepEqual([E.nextTarget(P, from(s, 'bench', 110, 13), 'bench', 13)].map(t => [t.versusPlan, t.status]), [['ahead', 'ok']]);
  const slow = E.nextTarget(P, from(s, 'bench', 98, 13), 'bench', 13);
  assert.deepEqual([slow.value, slow.status, slow.versusPlan], [103, 'goal-at-risk', 'behind']);
  const over = E.nextTarget(P, from(s, 'bench', 116, 25), 'bench', 25);
  assert.deepEqual([over.value, over.status], [118.5, 'goal-reached']);
  assert.deepEqual(E.plannedMaxes(P, 'bench', 120, 115), [120, 120, 120, 120, 120]);
});

test('a test is in force from the next week and is kept in the history', () => {
  const s = fresh(), r = E.recordTest(P, s, { lift: 'bench', seq: 4, weight: 105, reps: 1 });
  assert.deepEqual([r.result.value, r.result.exact, r.result.applied], [105, true, true]);
  assert.deepEqual([4, 5].map(q => E.activeMax(r.state, 'bench', q)), [100, 105]);
  assert.equal(E.activeMax(s, 'bench', 5), 100, 'the given state stays as it is');
  assert.deepEqual(r.state.maxes.bench.map(e => e.kind), ['start', 'tested']);
});

test('entering the same test again corrects it, later tests stay', () => {
  let s = tested(tested(fresh(), 'bench', 4, 105, 1), 'bench', 8, 107.5, 1);
  s = tested(s, 'bench', 4, 102.5, 1);
  assert.deepEqual(s.maxes.bench.map(e => e.value), [100, 107.5, 102.5]);
  assert.deepEqual([5, 8, 9, 20].map(q => E.activeMax(s, 'bench', q)), [102.5, 102.5, 107.5, 107.5]);
});

test('a set as a max', () => {
  const est = (l, weight, reps, rpe) => E.estimateMax(P, l, { weight, reps, rpe });
  assert.equal(est('bench', 60, 3).value, 65.08);
  assert.equal(est('bench', 100, 5, 9).value, 116.49);
  assert.deepEqual([est('hack', 150, 8).value, est('hack', 150, 8).exact, est('hack', 150, 10).exact], [150, true, false]);
  assert.deepEqual([est('bench', 60, 15).reason, est('bench', 90, 5, 6).reason, est('bench', 0, 5).reason, est('bench', 90, 2.5).reason], ['too-many-reps', 'too-easy', 'invalid', 'invalid']);
  assert.equal(E.goalAsMax(P, 'bench', 115, 1), 115);
  assert.equal(E.goalAsMax(P, 'ohp', 64, 3), 69);
});

test('an unusual change waits for a confirmation', () => {
  const s = fresh(), rec = (weight, confirmed) => E.recordTest(P, s, { lift: 'bench', seq: 4, weight, reps: 1, confirmed });
  assert.deepEqual([107.5, 108, 95, 94.9].map(kg => rec(kg).result.needsConfirm), [false, true, false, true]);
  assert.equal(rec(108).state, s);
  assert.equal(E.activeMax(rec(108, true).state, 'bench', 5), 108);
});

test('Mag/Ort: a last set under 8 reps holds the addition', () => {
  const add = (s, w) => E.resolveWeek(P, s, at(2, w)).sessions[0].items.find(i => i.progressStep != null).addKg;
  const s = fresh(), missed = E.recordAmrap(s, at(2, 5), 6);
  assert.deepEqual([3, 5, 6, 7, 11].map(w => add(s, w)), [2.5, 2.5, 5, 7.5, 12.5]);
  assert.deepEqual([3, 5, 6, 7, 11].map(w => add(missed, w)), [2.5, 2.5, 2.5, 5, 10]);
});

test('a repeated week moves everything after it by 7 days', () => {
  const s = E.repeatWeek(tested(E.recordAmrap(fresh(), 20, 9), 'bench', 12, 105, 1), 6);
  assert.equal(s.sequence.length, 49);
  assert.deepEqual([s.sequence[5], s.sequence[6], s.sequence[7]], [{ phase: 1, week: 6, repeat: 0 }, { phase: 1, week: 6, repeat: 1 }, { phase: 1, week: 7, repeat: 0 }]);
  assert.deepEqual([13, 14].map(q => E.activeMax(s, 'bench', q)), [100, 105]);
  assert.deepEqual(s.amrap, { 21: 9 });
  assert.equal(E.weekStartISO(s, 8), '2027-03-08');
  assert.deepEqual(tested(s, 'bench', 13, 102.5, 1).maxes.bench.map(e => e.value), [100, 102.5], 'the moved test can still be corrected');
});

test('suggestions between tests', () => {
  const s = fresh(), say = (seq, logs, st = s) => E.suggestAdjustment(P, st, 'bench', seq, logs.map(([q, weight, reps, targetReps, rpe]) => ({ seq: q, weight, reps, targetReps, rpe })));
  assert.equal(say(5, [[5, 80, 4, 5, 10]]).type, 'repeat-week');
  assert.deepEqual(say(6, [[5, 80, 4, 5, 10], [6, 80, 4, 5, 10]]), { type: 'lower', value: 95, reason: 'missed-twice' });
  assert.deepEqual(say(7, [[6, 93, 3, 3, 8], [7, 98, 1, 1, 8]]), { type: 'raise', value: 102.5, reason: 'stronger-than-max' });
  assert.equal(say(7, [[6, 93, 3, 3, 8], [7, 98, 1, 1, 8]], from(s, 'bench', 100, 5)), null, 'not so soon after a change');
  assert.equal(say(3, [[2, 85, 3, 3, 7], [3, 90, 1, 1, 7]]), null);
});

test('without a test: the best recent estimate', () => {
  const logs = [{ seq: 10, weight: 95, reps: 3, rpe: 7 }, { seq: 11, weight: 90, reps: 3, rpe: 9 }, { seq: 5, weight: 120, reps: 1, rpe: 10 }];
  assert.equal(E.estimateFromLogs(P, 'bench', 12, logs).value, 100.9);
  assert.equal(E.estimateFromLogs(P, 'bench', 12, []), null);
});

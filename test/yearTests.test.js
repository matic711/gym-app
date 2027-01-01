// Tests, goals and suggestions of the one-year program on the app's data, with
// made-up maxes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, defaultSettings } from '../www/js/state.js';
import { addDays, fromIso } from '../www/js/util.js';
import { startYearProgram, stopFullProgram, programsOf, sessionPrescription, nextFullSession, sessionsOf } from '../www/js/programs.js';
import { setLiftDays } from '../www/js/weekPlan.js';
import { runningProgram, skipNext } from '../www/js/programAdmin.js';
import { readBackup } from '../www/js/importData.js';
import * as Y from '../www/js/yearState.js';
import { activeMax } from '../www/js/yearEngine.js';
import { yearLine, yearChartHtml } from '../www/js/components/yearChart.js';
import { trainOn, copy } from './support/person.js';

const START = '2027-01-18', at = iso => { const d = fromIso(iso); d.setHours(18); return d; };
function begin(days = 0) {
  const data = { ...emptyData(), settings: defaultSettings() };
  startYearProgram(data, { maxes: { bench: 100, deadlift: 160, ohp: 65, hack: 140 }, goalKg: { bench: 115, deadlift: 190, ohp: 64, hack: 170 }, startISO: START, homeRack: true }, at(START));
  setLiftDays(data, 'full', Y.SUGGESTED_DAYS);
  run(data, START, days);
  return data;
}
const run = (data, iso, n) => { for (let i = 0; i < n; i++) trainOn(data, addDays(at(iso), i)); };
const active = data => programsOf(data).active;
const top = (data, seq, lift, day = null) => { const i = sessionsOf(active(data)).findIndex(s => s.seq === seq && (!day || s.day === day) && s.ex.some(e => e.lift === lift)); return sessionPrescription(data, active(data), i).exercises.find(e => e.lift === lift).rows.find(r => r.working).kg; };
const lastSets = (data, name) => data.workouts[data.workouts.length - 1].exercises.find(e => e.name === name).sets.filter(s => !s.warm);

test('a result is in force from the next week, one entered late from the first week still open', () => {
  const data = begin(26), e = active(data), [t] = Y.openTests(data, at('2027-02-12'));
  assert.deepEqual([t.lift, t.seq, t.reps, t.checkpoint, t.sets.length], ['bench', 4, 1, 'mid', 3]);
  assert.deepEqual(Y.bestSet('bench', t.sets), { value: 100, weight: 100, reps: 1, rpe: null });
  const late = copy(data);
  assert.equal(Y.saveTest(data, e, { lift: 'bench', seq: 4, weight: 105, reps: 1 }).fromSeq, 5);
  assert.deepEqual([top(data, 4, 'bench'), top(data, 5, 'bench', 'd2'), top(data, 6, 'bench', 'd2')], [70, 82.5, 82.5]);
  assert.deepEqual(Y.compareWeek(data, e, 'bench', 5, 100, 105).map(r => [r.sets, r.reps, r.before, r.after]), [[1, '12', 60, 65], [3, '8–10', 60, 65], [4, '5', 80, 82.5], [2, '3', 85, 87.5]]);
  // Corrected later: the same week stays.
  run(data, '2027-02-13', 10);
  Y.saveTest(data, e, { lift: 'bench', seq: 4, weight: 102.5, reps: 1 });
  assert.deepEqual(e.year.maxes.bench.map(m => [m.value, m.fromSeq]), [[100, 1], [102.5, 5]]);
  run(late, '2027-02-13', 4); // Monday of week 5 is done with the old max
  assert.equal(Y.saveTest(late, active(late), { lift: 'bench', seq: 4, weight: 105, reps: 1 }).fromSeq, 6);
});

test('unusual results change nothing until they are confirmed', () => {
  const data = begin(26), e = active(data), before = copy(e);
  const read = (weight, reps, rpe) => Y.readTest(e, { lift: 'bench', seq: 4, weight, reps, rpe });
  assert.deepEqual([read(107.5, 1).needsConfirm, read(110, 1).needsConfirm, read(95, 1).needsConfirm, read(92.5, 1).needsConfirm], [false, true, false, true]);
  assert.deepEqual([read(80, 12).reason, read(80, 5, 6).reason], ['too-many-reps', 'too-easy']);
  assert.deepEqual(e, before);
});

test('no test: the max stays, or an estimate that is always marked as one', () => {
  const data = begin(26), e = active(data);
  Y.keepMax(e, 4, 'bench', at('2027-02-12'));
  assert.deepEqual([Y.openTests(data, at('2027-02-12')), e.year.maxes.bench.length], [[], 1]);
  const other = begin(26), o = active(other);
  assert.equal(Y.estimateWithoutTest(other, o, 'ohp', 4), null, 'light sets say nothing');
  other.workouts.find(w => w.program.idx === 11).exercises[0].sets.filter(s => !s.warm)[0].rpe = 9;
  const est = Y.estimateWithoutTest(other, o, 'bench', 4);
  assert.ok(est && est.from.rpe >= 8);
  Y.saveTest(other, o, { ...est.from, lift: 'bench', seq: 4, log: true });
  const m = Y.testAt(o, 'bench', 4);
  assert.deepEqual([m.kind, m.log, Y.isTest('bench', m)], ['estimated', true, false]);
});

test('a test that is repeated, corrected in the log, skipped, or the last one of the year', () => {
  const data = begin(26), e = active(data), now = at('2027-02-12'), open = () => Y.openTests(data, now)[0];
  Y.markTest(e, 4, 'bench', 'later', now);
  assert.equal(open().later, true);
  Y.saveTest(data, e, { lift: 'bench', seq: 4, weight: 100, reps: 1, workoutId: open().workoutId });
  assert.equal(open(), undefined);
  assert.equal(e.year.tests, undefined);
  data.workouts.find(w => w.program.idx === 16).exercises[0].sets.filter(s => !s.warm)[2].kg = 102.5;
  assert.equal(open().changed, true);
  Y.keepResult(e, 4, 'bench');
  assert.equal(open(), undefined);
  skipNext(data, runningProgram(data, 'full', now), now); // OHP, day 5
  assert.deepEqual([open().lift, open().iso, open().sets], ['ohp', null, []]);
  stopFullProgram(data, now);
  assert.deepEqual(Y.openTests(data, now), []);
});

test('OHP and hack squat: the test in its own reps', () => {
  const data = begin(28), e = active(data);
  const r = Y.saveTest(data, e, { lift: 'ohp', seq: 4, weight: 60, reps: 3 });
  assert.deepEqual([r.exact, Y.isTest('ohp', Y.testAt(e, 'ohp', 4))], [false, true]);
  assert.equal(Y.asTest('ohp', r.value), 60);
  Y.saveTest(data, e, { lift: 'ohp', seq: 4, weight: 55, reps: 5, rpe: 9 });
  assert.equal(Y.isTest('ohp', Y.testAt(e, 'ohp', 4)), false, 'another set is an estimate');
  assert.deepEqual([Y.setText('hack', 150), Y.setText('bench', 105)], ['150 kg × 8', '105 kg']);
});

test('suggestions: missed once, missed twice, answered; nothing changes by itself', () => {
  const data = begin(3), e = active(data), hints = () => Y.suggestions(data, e, at('2027-02-02')).map(s => [s.lift, s.type, s.seq]);
  assert.deepEqual(hints(), []);
  lastSets(data, 'Bench Press').forEach(s => { s.reps -= 2; });
  assert.deepEqual(hints(), [['bench', 'repeat-week', 1]]);
  Y.answered(e, { lift: 'bench', seq: 1 });
  assert.deepEqual(hints(), []);
  run(data, '2027-01-21', 7);
  lastSets(data, 'Bench Press')[0].reps = 3;
  const [s] = Y.suggestions(data, e, at('2027-01-27'));
  assert.deepEqual([s.type, s.value, s.reason], ['lower', 95, 'missed-twice']);
  assert.equal(activeMax(e.year, 'bench', 3), 100);
  Y.setYearMax(data, e, 'bench', s.value, s.type, nextFullSession(data, at('2027-01-28')).idx, at('2027-01-28'));
  assert.deepEqual([activeMax(e.year, 'bench', 2), activeMax(e.year, 'bench', 3)], [100, 95]);
  assert.deepEqual(hints(), []);
});

test('suggestions from RPE come after two strong weeks and never right after a change', () => {
  const data = begin(14), e = active(data);
  const mark = rpe => data.workouts.forEach(w => w.exercises.filter(x => x.name === 'Bench Press').forEach(x => x.sets.filter(s => !s.warm).forEach(s => { s.rpe = rpe; })));
  mark(8);
  data.workouts.forEach(w => w.exercises.filter(x => x.name === 'Bench Press').forEach(x => x.sets.filter(s => !s.warm).forEach(s => { s.reps += 3; })));
  const [s] = Y.suggestions(data, e, at('2027-02-01'));
  assert.deepEqual([s.lift, s.type, s.value], ['bench', 'raise', 102.5]);
  data.workouts.forEach(w => w.exercises.filter(x => x.name === 'Bench Press').forEach(x => x.sets.filter(s => !s.warm).forEach(s => { s.reps -= 3; })));
  mark(10);
  assert.equal(Y.suggestions(data, e, at('2027-02-01')).length, 1, 'too heavy for the max');
  e.year.maxes.bench.push({ value: 100, fromSeq: 2, kind: 'tested', atSeq: 1 });
  assert.deepEqual(Y.suggestions(data, e, at('2027-02-01')), []);
});

test('goals: changed only by the user, without a change of weights', () => {
  const data = begin(), e = active(data), kg = [1, 5, 14].map(q => top(data, q, 'bench'));
  assert.equal(Y.target(e, 'bench', 1).status, 'ok');
  Y.setGoal(e, 'bench', 140);
  assert.deepEqual([Y.target(e, 'bench', 1).status, e.year.goalKg.bench], ['goal-at-risk', 140]);
  Y.setGoal(e, 'bench', 95);
  assert.equal(Y.target(e, 'bench', 1).status, 'goal-reached');
  assert.equal(Y.higherGoal(e, 'bench', 1), 105);
  assert.deepEqual([1, 5, 14].map(q => top(data, q, 'bench')), kg);
});

test('phase 4 asks once whether its deadlift program suits', () => {
  const data = begin(), e = active(data), S = sessionsOf(e), i = S.findIndex(s => s.phase === 3 && s.week === 12);
  e.skipped = S.slice(0, i).map((_, idx) => ({ idx, iso: START }));
  assert.equal(Y.askExperience(data, e), false);
  e.skipped.push({ idx: i, iso: START });
  assert.equal(Y.askExperience(data, e), true);
  Y.answerExperience(e, 'yes');
  assert.equal(Y.askExperience(data, e), false);
});

test('the backup keeps results, answers and questions', () => {
  const data = begin(28), e = active(data);
  Y.saveTest(data, e, { lift: 'bench', seq: 4, weight: 90, reps: 3, rpe: 9.5, log: true });
  Y.markTest(e, 4, 'ohp', 'later', at('2027-02-13'));
  Y.answered(e, { lift: 'hack', seq: 4 });
  Y.answerExperience(e, 'no');
  assert.deepEqual(readBackup(JSON.stringify(data)).data.programs.active, copy(e));
});

test('the overview compares each max with the plan made at the start', () => {
  const data = begin(), e = active(data), n = e.year.sequence.length, all = sessionsOf(e);
  const now = Y.standing(data, e, 'bench', 0);
  assert.deepEqual([now.max, now.diff, now.versus], [100, 0, 'on-plan']);
  assert.ok(now.aim > 100);
  e.year.maxes.bench.push({ value: 105, fromSeq: 5, kind: 'tested', atSeq: 4, weight: 105, reps: 1 });
  assert.equal(Y.standing(data, e, 'bench', all.findIndex(s => s.seq === 5)).versus, 'ahead');
  // After the last test there is no goal of a phase any more, and the sign fits the word.
  e.skipped = all.map((s, idx) => ({ idx, iso: START }));
  e.year.maxes.bench.push({ value: 110, fromSeq: n + 1, kind: 'tested', atSeq: n, weight: 110, reps: 1 });
  const end = Y.standing(data, e, 'bench', all.length);
  assert.deepEqual([end.max, end.aim, end.plan, end.diff, end.versus, end.status], [110, null, 115, -5, 'behind', 'ok']);
  e.year.maxes.bench[2].value = 115;
  assert.equal(Y.standing(data, e, 'bench', all.length).status, 'goal-reached');
});

test('the chart: maxes from the week they are in force, the plan week by week, estimates apart', () => {
  const data = begin(), e = active(data), n = e.year.sequence.length;
  e.year.maxes.bench.push({ value: 105, fromSeq: 5, kind: 'tested', atSeq: 4, weight: 105, reps: 1 }, { value: 107, fromSeq: 9, kind: 'estimated', atSeq: 8, weight: 97.5, reps: 3 }, { value: 100, fromSeq: 11, kind: 'set', why: 'lower', old: 107, done: 40 });
  const L = yearLine(e, 'bench', 12);
  assert.deepEqual([L.at(4), L.at(5), L.at(9), L.at(12)], [100, 105, 107, 100]);
  assert.deepEqual(L.marks.map(m => [m.x, m.kind]), [[0, 'start'], [4, 'test'], [8, 'estimate'], [10, 'set']]);
  assert.deepEqual([L.plan(0), L.plan(12), L.plan(n)], [100, e.year.planned.bench[1], e.year.planned.bench[4]]);
  // A repeated week moves the plan with it.
  e.year.sequence.splice(6, 0, { ...e.year.sequence[5], repeat: 1 });
  assert.equal(yearLine(e, 'bench', 12).plan(13), e.year.planned.bench[1]);
  for (const l of Y.YEAR_LIFTS) assert.doesNotMatch(yearChartHtml(e, l, 12, 'cilj'), /NaN|undefined/);
});

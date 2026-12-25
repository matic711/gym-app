import { test } from 'node:test';
import assert from 'node:assert/strict';
import { person } from './support/person.js';
import { exerciseHistory, statsChanged } from '../www/js/stats.js';
import { bestOf, recordKind, workoutRecords } from '../www/js/records.js';
import { recordsIn } from '../www/js/reports.js';

const done = (kg, reps, o = {}) => ({ kg: String(kg), reps: String(reps), done: true, ...o });
const session = (iso, name, ...sets) => ({ id: iso + name, dateISO: iso, name: 'T', exercises: [{ name, sets: sets.map(([kg, reps]) => ({ kg, reps, done: true })) }] });
const active = (...exercises) => ({ exercises: exercises.map(([name, ...sets]) => ({ name, sets })) });
const past = { workouts: [session('2026-12-01', 'Bench Press', [100, 5], [100, 6], [80, 12]), session('2026-12-08', 'Bench Press', [95, 9]), session('2026-12-08', 'Pull-ups', [0, 8]), session('2026-12-08', 'Leg Press', [0, 10])] };
const records = w => workoutRecords(w, ex => bestOf(exerciseHistory(past, ex.name))).map(r => [r.name, r.top.kg, r.top.reps, r.before.kg, r.before.reps]);

test('rekord je večja teža ali več ponovitev z najtežjo do zdaj', () => {
  const best = { kg: 100, reps: 6 };
  for (const [kg, reps, kind] of [[102.5, 1, 'kg'], [100, 7, 'reps'], [100, 6, ''], [97.5, 12, ''], [100, 5, '']]) assert.equal(recordKind('Bench Press', best, { kg, reps }), kind, `${kg} × ${reps}`);
  assert.equal(recordKind('Bench Press', null, { kg: 200, reps: 1 }), '', 'prvič ni rekord');
  assert.equal(recordKind('Pull-ups', { kg: 0, reps: 8 }, { kg: 0, reps: 9 }), 'reps');
  assert.equal(recordKind('Leg Press', { kg: 0, reps: 8 }, { kg: 0, reps: 9 }), '', 'nevpisana teža');
});

test('trening v teku: ena oznaka na vajo, na najboljši odkljukani delovni seriji', () => {
  assert.deepEqual(records(active(['Bench Press', done('102,5', 3), done('102,5', 5), done('102,5', 5), done(100, 9)])), [['Bench Press', 102.5, 5, 100, 6]]);
  const first = active(['Bench Press', done('102,5', 5), done('102,5', 5)]);
  assert.equal(workoutRecords(first, () => ({ kg: 100, reps: 6 }))[0].set, first.exercises[0].sets[0], 'enaka serija oznake ne premakne');
  assert.deepEqual(records(active(['Bench Press', done(120, 5, { warm: true }), done(120, 5, { done: false }), done(100, 6)])), []);
  assert.deepEqual(records(active(['bench press ', done(90, 5)], ['Bench Press', done(105, 1)], ['Pull-ups', done(0, 10)], ['Hip Thrust', done(200, 5)], ['Leg Press', done(0, 12)])), [['Bench Press', 105, 1, 100, 6], ['Pull-ups', 0, 10, 0, 8]]);
  assert.deepEqual(records(active(['Bench Press', done('', 5), done('abc', 5), done(5000, 5), done(110, '')])), [], 'nemogoče številke');
});

test('kar je med treningom rekord, je rekord tudi v Analitiki', () => {
  const data = person(10);
  const all = [...data.workouts].sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  let n = 0;
  for (const w of all.filter(x => all.filter(y => y.dateISO === x.dateISO).length === 1)) {
    data.workouts = all.filter(x => x.dateISO < w.dateISO);
    statsChanged();
    const live = workoutRecords(w, ex => bestOf(exerciseHistory(data, ex.name))).map(r => r.name).sort();
    data.workouts = all;
    statsChanged();
    assert.deepEqual(recordsIn(data, { startIso: w.dateISO, endIso: w.dateISO }).map(r => r.name).sort(), live, w.dateISO);
    n += live.length;
  }
  assert.ok(n > 5, `${n} rekordov`);
});

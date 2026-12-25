import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate, isPristine } from '../www/js/state.js';
import { deleteWorkout, restoreWorkout, trashOf, dropOldTrash, emptyTrash } from '../www/js/trash.js';
import { readBackup } from '../www/js/importData.js';
import { addEntry, removeEntry } from '../www/js/nutrition.js';

const DAY = 86400000;
const workout = (id, iso, extra = {}) => ({ id, dateISO: iso, name: 'Push ' + id, durationMin: 60, exercises: [{ name: 'Bench Press', muscle: 'Chest', sets: [{ kg: 60, reps: 8, done: true, rpe: 8 }], ...extra }] });
const make = () => { const d = migrate(emptyData()); d.workouts.push(workout('a', '2026-05-01'), workout('b', '2026-05-03', { liftProgram: { id: 'p', idx: 2 } }), workout('c', '2026-05-05')); return d; };

test('izbrisan trening se vrne na isto mesto, enak kot prej', () => {
  const d = make(), before = JSON.stringify(d);
  assert.ok(deleteWorkout(d, 'b'));
  assert.deepEqual(d.workouts.map(w => w.id), ['a', 'c']);
  assert.equal(restoreWorkout(d, 'b').id, 'b');
  assert.equal(JSON.stringify(d), before);
  assert.equal(deleteWorkout(d, 'x'), false);
  assert.equal(restoreWorkout(d, 'x'), null);
});

test('medtem ponovljen trening programa šteje enkrat', () => {
  const d = make();
  deleteWorkout(d, 'b');
  d.workouts.push(workout('n', '2026-05-06', { liftProgram: { id: 'p', idx: 2 } }));
  assert.equal(restoreWorkout(d, 'b').exercises[0].liftProgram, undefined);
  assert.equal(d.workouts.length, 4);
});

test('koš se po 30 dneh izprazni in pride skozi kopijo', () => {
  const d = make(), now = Date.now();
  deleteWorkout(d, 'a', now - 31 * DAY);
  deleteWorkout(d, 'b', now - 2 * DAY);
  dropOldTrash(d, now);
  assert.deepEqual(trashOf(d).map(t => t.workout.id), ['b']);
  const raw = JSON.parse(JSON.stringify(d));
  raw.trash.push({ at: now, workout: { nope: 1 } }, 7, null);
  const back = readBackup(JSON.stringify(raw)).data;
  assert.deepEqual(trashOf(back).map(t => t.workout.id), ['b']);
  restoreWorkout(back, 'b');
  assert.deepEqual(back.workouts.map(w => w.id), ['b', 'c']);
  assert.equal(readBackup(JSON.stringify({ ...raw, trash: 'x' })).data.trash.length, 0);

  const only = migrate(emptyData());
  only.workouts.push(workout('z', '2026-05-01'));
  deleteWorkout(only, 'z');
  assert.equal(isPristine(only), false); // still worth asking before it is replaced
  emptyTrash(only);
  assert.equal(isPristine(only), true);
});

test('izbrisan vnos hrane se vrne na isto mesto', () => {
  const d = migrate(emptyData()), p = { name: 'Riž', per100: { kcal: 350, protein: 7, carbs: 77, fat: 1 } };
  for (const g of [100, 150, 200]) addEntry(d, '2026-05-01', p, g, 'lunch');
  const before = JSON.stringify(d), log = d.nutrition.log['2026-05-01'];
  removeEntry(d, '2026-05-01', log[1].id)();
  assert.equal(JSON.stringify(d), before);
});

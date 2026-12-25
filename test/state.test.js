import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { store, migrate, isPristine, emptyData } from '../www/js/state.js';
import { person, copy } from './support/person.js';

const KEY = 'gymapp:v1', DAILY = 'gymapp:v1:daily', DAY = 'gymapp:v1:dailyDate', BROKEN = 'gymapp:v1:broken';
const base = person(3);
const start = () => new store.constructor();
beforeEach(() => localStorage.clear());

test('nova namestitev: trije primeri predlog, brez obvestila', () => {
  const s = start();
  assert.equal(s.recovery, null);
  assert.deepEqual(s.data.templates.map(t => t.name), ['Push', 'Pull', 'Noge']);
  assert.ok(isPristine(s.data));
});

test('kar je shranjeno, je ob zagonu enako', () => {
  const s = start();
  s.data = copy(base);
  assert.ok(s.save());
  const again = start();
  assert.equal(again.recovery, null);
  assert.deepEqual(copy(again.data), copy(base));
});

test('poškodovani podatki: dnevna kopija, izvirnik ostane', () => {
  localStorage.setItem(KEY, '{"workouts":[{"id"');
  localStorage.setItem(DAILY, JSON.stringify(base));
  localStorage.setItem(DAY, '2026-12-19');
  const s = start();
  assert.deepEqual(s.recovery, { from: 'daily', dateISO: '2026-12-19', kept: true });
  assert.equal(s.data.workouts.length, base.workouts.length);
  assert.equal(localStorage.getItem(BROKEN), '{"workouts":[{"id"');
  assert.equal(start().recovery, null);
});

test('izginuli podatki: dnevna kopija z obvestilom', () => {
  localStorage.setItem(DAILY, JSON.stringify(base));
  localStorage.setItem(DAY, '2026-12-19');
  const s = start();
  assert.equal(s.recovery.missing, true);
  assert.equal(s.data.workouts.length, base.workouts.length);
  assert.equal(JSON.parse(localStorage.getItem(KEY)).workouts.length, base.workouts.length);
});

test('po »Izbriši vse podatke« se nič ne vrne', () => {
  const s = start();
  s.data = copy(base);
  s.save();
  s.reset();
  localStorage.removeItem(KEY);
  const again = start();
  assert.equal(again.recovery, null);
  assert.equal(again.data.workouts.length, 0);
});

test('polna shramba: napaka se pokaže, podatki ostanejo v spominu', () => {
  const s = start();
  localStorage.limit = 500;
  s.data = copy(base);
  assert.equal(s.save(), false);
  assert.ok(s.saveError);
  assert.equal(s.data.workouts.length, base.workouts.length);
  localStorage.limit = Infinity;
  assert.ok(s.save());
  assert.equal(s.saveError, null);
});

test('stari podatki se preselijo brez izgube', () => {
  const old = {
    settings: { userName: 'Test', weightUnit: 'kg', clock: '24', toggles: { sound: false } },
    workouts: [{ id: 'a', dateISO: '2025-03-01', name: 'Noge', durationMin: 60, exercises: [{ name: 'Počep', muscle: 'Noge', sets: [{ kg: 100, reps: 5, done: true }, { kg: 100, reps: 5, done: true }] }, { name: 'Moja vaja', muscle: 'Drugo', sets: [{ kg: 12.5, reps: 11, done: true }] }] }],
    templates: [{ id: 't', name: 'A', exercises: [{ name: 'Potisk s prsi', muscle: 'Prsa' }] }],
    activeWorkout: null
  };
  const before = copy(old);
  const d = migrate(copy(old));
  assert.equal(d.settings.userName, 'Test');
  assert.equal(d.settings.toggles.sound, false);
  assert.equal(d.settings.toggles.autoBackup, true);
  assert.equal(d.settings.weightUnit, undefined);
  assert.equal(d.workouts[0].exercises[0].name, 'Squat');
  assert.equal(d.workouts[0].exercises[1].name, 'Moja vaja');
  assert.deepEqual(d.workouts[0].exercises.map(e => e.sets), before.workouts[0].exercises.map(e => e.sets));
  assert.deepEqual(d.wellness, {});
  const once = copy(d);
  assert.deepEqual(copy(migrate(d)), once); // a second start changes nothing
});

test('isPristine: vse, kar je naredil uporabnik, šteje', () => {
  assert.ok(isPristine(migrate(emptyData())));
  for (const change of [
    d => d.workouts.push(base.workouts[0]), d => { d.wellness['2026-12-01'] = { weight: 80 }; }, d => { d.activeWorkout = { exercises: [] }; },
    d => d.templates.push({ id: 'x', name: 'Moja', exercises: [] }), d => { d.photos = [{ id: 'f' }]; }, d => { d.nutrition = { log: {}, products: { a: {} } }; },
    d => { d.liftPrograms = { active: { ohp: { id: 'x' } }, history: [] }; }, d => { d.programs = { oneRm: {}, active: null, history: [{}] }; }
  ]) { const d = migrate(emptyData()); change(d); assert.equal(isPristine(d), false, String(change)); }
});

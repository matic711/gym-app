import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { getOneRm, setOneRm, readOneRm, startFullProgram, programsOf, LIFTS, FULL_PROGRAMS } from '../www/js/programs.js';
import { experimentOf, startProgram, acceptPlan, planStatus, nextSession } from '../www/js/experiment.js';
import { LIFT_PROGRAMS, startLiftProgram, liftProgramsOf } from '../www/js/liftPrograms.js';
import { oneRmChanged, correctMax, maxInfo, runningProgram } from '../www/js/programAdmin.js';
import { dropMadeUpBenchMax } from '../www/js/repairs.js';
import { person } from './support/person.js';

const fresh = () => migrate(emptyData());
const bench = (d, kg, reps) => d.workouts.push({ id: 'b' + kg, dateISO: '2026-05-04', name: 'x', durationMin: 60, exercises: [{ name: 'Bench Press', muscle: 'Chest', sets: [{ kg, reps, done: true }] }] });

test('nova namestitev nima 1RM za bench', () => {
  const d = fresh();
  assert.equal(getOneRm(d, 'bench'), null);
  assert.equal(experimentOf(d).oneRm, null);
});

test('brez 1RM se ne začne ne program ne načrt', () => {
  const d = fresh();
  startProgram(d, 'sheiko', undefined);
  assert.equal(experimentOf(d).active, null);
  assert.equal(nextSession(d), null);
  acceptPlan(d);
  assert.equal(planStatus(d), null);
  startProgram(d, 'sheiko', 60);
  assert.equal(experimentOf(d).active.basis, 60);
});

test('vpisan 1RM: številka v mejah ali nič', () => {
  assert.equal(readOneRm('102,5'), 102.5);
  assert.equal(readOneRm(' 80 kg '), 80);
  assert.equal(readOneRm('17.5'), 17.5);
  for (const bad of ['', null, undefined, 'sto', '5', '1200', '1.250,5', '-80', '80x5']) assert.equal(readOneRm(bad), null, String(bad));
});

test('110 kg, ki jih ni nihče vpisal, se odstrani; enkrat in samo takrat', () => {
  const d = fresh();
  setOneRm(d, 'bench', 110);
  assert.equal(dropMadeUpBenchMax(d), true);
  assert.equal(getOneRm(d, 'bench'), null);
  setOneRm(d, 'bench', 110); // now the user's own
  assert.equal(dropMadeUpBenchMax(d), false);
  assert.equal(getOneRm(d, 'bench'), 110);
});

test('uporabljen ali verjeten 1RM 110 kg ostane', () => {
  const cases = {
    'drug 1RM': d => setOneRm(d, 'bench', 100),
    'bench eksperiment': d => startProgram(d, 'sheiko', 110),
    'načrt': d => { setOneRm(d, 'bench', 110); acceptPlan(d); },
    'program po dvigih': d => startLiftProgram(d, LIFT_PROGRAMS.find(p => p.lift === 'bench').key, 110),
    'celoten program': d => startFullProgram(d, 'gzclp', { bench: 110, squat: 140, deadlift: 170, ohp: 60 }),
    'treningi na tej ravni': d => { setOneRm(d, 'bench', 110); bench(d, 90, 3); }
  };
  for (const [name, set] of Object.entries(cases)) {
    const d = fresh();
    set(d);
    const kg = getOneRm(d, 'bench');
    assert.equal(dropMadeUpBenchMax(d), false, name);
    assert.equal(getOneRm(d, 'bench'), kg, name);
  }
  const weak = fresh();
  setOneRm(weak, 'bench', 110);
  bench(weak, 60, 5);
  assert.equal(dropMadeUpBenchMax(weak), true);
  assert.equal(getOneRm(person(10), 'bench') > 0, true);
});

const train = (d, tag, key, iso) => d.workouts.push({ id: 'w' + iso, dateISO: iso, name: 'x', durationMin: 60, exercises: [{ name: LIFTS.squat.name, muscle: 'Quads', sets: [{ kg: 80, reps: 5, done: true }], [key]: tag }] });

test('nov 1RM: program brez treninga začne iz njega, tekoči vpraša', () => {
  const d = fresh();
  setOneRm(d, 'squat', 100);
  startLiftProgram(d, LIFT_PROGRAMS.find(p => p.lift === 'squat').key, 100, {}, new Date(2026, 4, 4));
  const entry = liftProgramsOf(d).active.squat;
  assert.deepEqual(oneRmChanged(d, 'squat', 110), []);
  assert.equal(entry.oneRm, 110);
  assert.deepEqual(oneRmChanged(d, 'bench', 80), []); // another lift
  assert.equal(entry.oneRm, 110);

  train(d, { id: entry.id, idx: 0 }, 'liftProgram', '2026-05-04');
  const [x, ...more] = oneRmChanged(d, 'squat', 120);
  assert.equal(more.length, 0);
  assert.equal(x.kg, 120);
  assert.equal(entry.oneRm, 110); // nothing changes until the answer
  assert.ok(correctMax(d, x.r, 'squat', x.kg, 'manual'));
  assert.equal(maxInfo(d, runningProgram(d, 'lift:squat'), 'squat').kg, 120);
  assert.deepEqual(oneRmChanged(d, 'squat', 120), []); // already uses it
});

test('nov 1RM velja tudi za še nezačeta celoten program in bench eksperiment', () => {
  const d = fresh();
  startFullProgram(d, FULL_PROGRAMS[0].key, { bench: 80, squat: 100, deadlift: 120, ohp: 50 });
  oneRmChanged(d, 'squat', 105);
  assert.equal(programsOf(d).active.oneRm.squat, 105);
  const e = fresh();
  startProgram(e, 'sheiko', 60);
  oneRmChanged(e, 'bench', 65);
  assert.equal(experimentOf(e).active.basis, 65);
});

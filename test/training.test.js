import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { recommend } from '../www/js/progression.js';
import { LIFT_PROGRAMS, startLiftProgram, stopLiftProgram, resumeLiftProgram, nextLiftSession, liftPrescription, liftProgramsOf } from '../www/js/liftPrograms.js';
import { FULL_PROGRAMS, startFullProgram, startYearProgram, nextFullSession, sessionPrescription, sessionsOf } from '../www/js/programs.js';
import { addDays, isoDate } from '../www/js/util.js';
import { person, trainOn } from './support/person.js';

const DAY = new Date(2026, 0, 5, 18); // a Monday
const fresh = () => migrate(emptyData());
const log = (name, list, muscle = 'Chest') => {
  const d = fresh();
  list.forEach((sets, i) => d.workouts.push({ id: 'w' + i, dateISO: isoDate(addDays(DAY, i * 4)), name: 'x', durationMin: 60, exercises: [{ name, muscle, sets: sets.map(([kg, reps, o]) => ({ kg, reps, done: true, ...o })) }] }));
  return recommend(d, name, addDays(DAY, list.length * 4));
};

// ---- suggested weights

test('vse serije na vrhu razpona: teža gre gor', () => {
  const r = log('Bench Press', [[[80, 6], [80, 6], [80, 6]], [[80, 8], [80, 8], [80, 8]]]);
  assert.equal(r.kg, 82.5);
});

test('pod vrhom razpona: ista teža', () => {
  const r = log('Bench Press', [[[80, 7], [80, 6], [80, 6]], [[80, 7], [80, 7], [80, 6]]]);
  assert.equal(r.kg, 80);
});

test('ogrevanje in test maksimuma ne spremenita predloga', () => {
  const work = [[80, 7], [80, 7], [80, 6]];
  assert.equal(log('Bench Press', [work, [[40, 8, { warm: true }], [60, 5, { warm: true }], ...work]]).kg, 80);
  assert.equal(log('Bench Press', [work, [[60, 5, { warm: true }], [100, 1], [105, 1]]]).kg, 80);
});

test('vsak predlog ima smiselno težo in ponovitve', () => {
  const d = person(10);
  const names = [...new Set(d.workouts.flatMap(w => w.exercises.map(e => e.name)))];
  assert.ok(names.length > 4);
  for (const n of names) {
    const r = recommend(d, n, new Date(2026, 11, 21, 18));
    if (!r) continue;
    assert.ok(Number.isFinite(r.kg) && r.kg >= 0, `${n}: ${r.kg}`);
    for (const p of r.plan || []) assert.ok(Number.isFinite(p.kg) && p.kg >= 0 && p.reps > 0, `${n}: ${JSON.stringify(p)}`);
  }
});

// ---- programs

const MAXES = [{ bench: 60, squat: 80, deadlift: 100, ohp: 40 }, { bench: 112.5, squat: 152.5, deadlift: 187.5, ohp: 67.5 }, { bench: 180, squat: 260, deadlift: 300, ohp: 110 }];
const check = (where, ex, top) => {
  assert.ok(ex.length, `${where}: brez vaj`);
  for (const e of ex) {
    assert.ok(e.rows.length, `${where}, ${e.name}: brez serij`);
    for (const r of e.rows) {
      if (r.kg == null) continue; // the weight is up to the user
      assert.ok(Number.isFinite(r.kg) && r.kg >= 0, `${where}, ${e.name}: ${r.kg} kg`);
      assert.ok(Math.abs(r.kg / 2.5 - Math.round(r.kg / 2.5)) < 1e-6, `${where}, ${e.name}: ${r.kg} kg ni na 2,5 kg`);
      assert.ok(r.kg <= top * 1.4, `${where}, ${e.name}: ${r.kg} kg je preveč za maks. ${top}`);
    }
  }
};

test(`programi za en dvig (${LIFT_PROGRAMS.length}): vsi treningi imajo prave teže`, () => {
  assert.equal(new Set(LIFT_PROGRAMS.map(p => p.key)).size, LIFT_PROGRAMS.length);
  for (const mx of MAXES) for (const p of LIFT_PROGRAMS) {
    const d = fresh();
    const e = startLiftProgram(d, p.key, mx[p.lift], p.stance ? { stance: 'conv' } : {}, DAY);
    const n = p.build().length;
    assert.ok(n > 0, p.key);
    for (let i = 0; i < n; i++) check(`${p.key} ${mx[p.lift]} kg, trening ${i + 1}`, liftPrescription(d, e, i).exercises, Math.max(...Object.values(mx)));
  }
});

test(`celotni programi (${FULL_PROGRAMS.length}): vsi treningi imajo prave teže`, () => {
  assert.equal(new Set(FULL_PROGRAMS.map(p => p.key)).size, FULL_PROGRAMS.length);
  for (const mx of MAXES) for (const p of FULL_PROGRAMS) {
    const d = fresh();
    if (p.year) startYearProgram(d, { maxes: { ...mx, hack: mx.squat }, goalKg: { bench: mx.bench * 1.1, deadlift: mx.deadlift * 1.1, ohp: mx.ohp, hack: mx.squat * 1.1 }, startISO: isoDate(DAY) }, DAY);
    else startFullProgram(d, p.key, mx, DAY);
    const a = nextFullSession(d, DAY).active, n = sessionsOf(a).length;
    for (let i = 0; i < n; i++) check(`${p.key}, trening ${i + 1}`, sessionPrescription(d, a, i, DAY).exercises, mx.deadlift);
  }
});

test('prekinjen program se nadaljuje tam, kjer je ostal', () => {
  const d = fresh(), p = LIFT_PROGRAMS.find(x => x.lift === 'ohp');
  startLiftProgram(d, p.key, 60, {}, DAY);
  d.weekPlan = { days: Array.from({ length: 7 }, (_, i) => ({ templateId: null, lifts: i === 0 || i === 3 ? ['ohp'] : [] })) };
  for (let i = 0; i < 7; i++) trainOn(d, addDays(DAY, i));
  const at = nextLiftSession(d, 'ohp', addDays(DAY, 7)).idx, id = liftProgramsOf(d).active.ohp.id;
  assert.ok(at >= 1);
  stopLiftProgram(d, 'ohp', addDays(DAY, 7));
  assert.equal(nextLiftSession(d, 'ohp', addDays(DAY, 7)), null);
  resumeLiftProgram(d, id, addDays(DAY, 8));
  assert.equal(nextLiftSession(d, 'ohp', addDays(DAY, 8)).idx, at);
});

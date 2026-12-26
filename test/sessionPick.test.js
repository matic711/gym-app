import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { LIFT_PROGRAMS, startLiftProgram, liftProgramsOf, nextLiftSession, liftPrescription, liftWhere } from '../www/js/liftPrograms.js';
import { startFullProgram, nextFullSession, FULL_PROGRAMS } from '../www/js/programs.js';
import { sessionChoices, addSession } from '../www/js/sessionPick.js';
import { setLiftDays, applyTodayProgram } from '../www/js/weekPlan.js';
import { runningProgram, lastSkip, undoSkip } from '../www/js/programAdmin.js';
import { savedWorkout, programShare, commitWorkout, fitRows, planFor, recFor } from '../www/js/activeWorkout.js';

const KEY = 'nuckols-bench-2x-int', SAT = new Date(2026, 11, 26, 18);
const set = (kg, reps, o) => ({ kg: String(kg), reps: String(reps), done: true, ...o });
const empty = () => ({ kg: '', reps: '', done: false });
// Week 1 of the bench program done on the given days, planned on Monday and Thursday.
function bencher(days) {
  const d = migrate(emptyData());
  startLiftProgram(d, KEY, 110, {}, new Date(2026, 11, 14, 18));
  setLiftDays(d, 'bench', [0, 3]);
  const e = liftProgramsOf(d).active.bench;
  days.forEach((iso, idx) => d.workouts.push({ id: 'w' + idx, dateISO: iso, name: 'x', durationMin: 60, exercises: liftPrescription(d, e, idx).exercises.map(x => ({ name: x.name, muscle: x.muscle, liftProgram: { id: e.id, idx }, sets: x.rows.map(r => ({ kg: r.kg || 20, reps: Number(r.reps) || 8, done: true })) })) }));
  d.activeWorkout = { id: 'aw', name: 'Trening', startedAt: +SAT, exercises: [{ name: 'Lateral Raise', muscle: 'Shoulders', sets: [set(10, 12), empty()] }], liftSessions: [] };
  return { d, e, w: d.activeWorkout };
}
const finish = d => {
  const w = d.activeWorkout, saved = savedWorkout(w, () => false, +SAT + 36e5);
  commitWorkout(d, w, saved, programShare(d, w, saved).filter(s => s.done).map(s => s.key));
};
const pick = (d, idx) => { const c = sessionChoices(d, d.activeWorkout, SAT)[0], it = c.items.find(x => x.idx === idx); addSession(d, d.activeWorkout, c.r, idx, it.skips); fitRows(d); return it; };

test('trening programa se doda na dan, ki ni v planu, tudi ko je teden že poln', () => {
  for (const days of [['2026-12-14', '2026-12-17'], ['2026-12-21', '2026-12-24']]) {
    const { d, e, w } = bencher(days);
    const [c] = sessionChoices(d, w, SAT);
    assert.equal(c.items[0].where, 'cikel 1, teden 2, dan 1');
    assert.equal(!!c.note, days[0] === '2026-12-21');
    assert.deepEqual(c.items[0].next, { where: 'cikel 1, teden 2, dan 2', iso: '2026-12-28' });
    pick(d, 2);
    const p = liftPrescription(d, e, 2);
    assert.deepEqual(w.exercises.map(x => x.name), [...p.exercises.map(x => x.name), 'Lateral Raise']);
    assert.equal(w.exercises[0].sets.length, p.exercises[0].rows.length);
    assert.equal(w.exercises.at(-1).sets[0].reps, '12');
    w.exercises[0].sets.forEach((s, i) => { const r = planFor(recFor(d, 'Bench Press'), w.exercises[0].sets, i); Object.assign(s, set(r.kg, Number(r.reps) || 5)); });
    finish(d);
    const n = nextLiftSession(d, 'bench', new Date(2026, 11, 28, 18));
    assert.equal(n.where, 'cikel 1, teden 2, dan 2');
    assert.equal(n.blocked, null);
    assert.equal(e.skipped, undefined);
  }
});

test('kar je pri vaji že narejeno, ostane, doda se samo razlika', () => {
  const { d, e, w } = bencher(['2026-12-14', '2026-12-17']);
  w.exercises.push({ name: 'Bench Press', muscle: 'Chest', note: 'ozko', sets: [set(60, 5, { warm: true }), set(87.5, 5), empty()] });
  pick(d, 2);
  const work = liftPrescription(d, e, 2).exercises[0].rows.filter(r => r.label !== 'ogrevanje').length;
  const b = w.exercises[0];
  assert.deepEqual([b.name, b.note, b.sets.length, b.sets[1].kg, b.sets[1].done], ['Bench Press', 'ozko', 1 + work, '87.5', true]);
  const plan = d2 => { const x = migrate(JSON.parse(JSON.stringify(d2))); applyTodayProgram(x, x.activeWorkout, new Date(2026, 11, 28, 18)); return x.activeWorkout.exercises[0].sets.length; };
  const o = bencher(['2026-12-14', '2026-12-17']);
  o.w.exercises.push({ name: 'Bench Press', muscle: 'Chest', sets: [set(87.5, 5)] });
  assert.equal(plan(o.d), work);
});

test('poznejši trening: prejšnji se preskočijo šele, ko je opravljen, in se dajo vrniti', () => {
  const { d, e, w } = bencher(['2026-12-14']);
  assert.deepEqual(pick(d, 2).skips, [1]);
  assert.equal(e.skipped, undefined);
  assert.equal(nextLiftSession(d, 'bench', SAT).idx, 1);
  Object.assign(w.exercises[0].sets.at(-1), set(90, 3));
  finish(d);
  assert.deepEqual(e.skipped, [{ idx: 1, iso: '2026-12-26' }]);
  assert.equal(nextLiftSession(d, 'bench', SAT).idx, 3);
  const r = runningProgram(d, 'lift:bench', SAT);
  assert.ok(lastSkip(r));
  undoSkip(r);
  assert.equal(nextLiftSession(d, 'bench', SAT).idx, 1);
});

test('dan 1 pred dnem 2, čeprav se teden začne z 2. dnem: dan 2 ostane na vrsti', () => {
  const { d, e, w } = bencher(['2026-12-14', '2026-12-17']);
  e.firstDay = 2;
  pick(d, 3); // in the workout as the next one
  const it = pick(d, 2);
  assert.deepEqual([it.skips, it.next], [[], { where: 'cikel 1, teden 2, dan 2', iso: '2026-12-28' }]);
  w.liftSessions[0].skips = [3]; // chosen in 1.1.45, which still left it out
  Object.assign(w.exercises[0].sets.at(-1), set(92.5, 3));
  finish(d);
  assert.equal(e.skipped, undefined);
  assert.equal(nextLiftSession(d, 'bench', new Date(2026, 11, 28, 18)).idx, 3);
  // The test (week 4, day 2) ends the cycle: the open day before it is left out too.
  const t = bencher(['2026-12-14', '2026-12-17']);
  assert.deepEqual(sessionChoices(t.d, t.w, SAT)[0].items.map(x => x.skips), [[], [], [2, 3], [2, 3], [2, 3, 4, 5], [2, 3, 4, 5, 6]]);
});

test('drug trening istega programa zamenja prejšnjega, začete vaje ostanejo', () => {
  const { d, e, w } = bencher(['2026-12-14']);
  pick(d, 1);
  const first = w.exercises.map(x => x.name);
  Object.assign(w.exercises[0].sets[0], set(80, 8));
  assert.equal(sessionChoices(d, w, SAT)[0].held, 1);
  pick(d, 2);
  assert.deepEqual(w.liftSessions, [{ lift: 'bench', id: e.id, idx: 2, skips: [1] }]);
  const now = w.exercises.map(x => x.name), want = liftPrescription(d, e, 2).exercises.map(x => x.name);
  assert.deepEqual(now.slice(0, want.length), want);
  assert.ok(now.includes(first[0]) && now.includes('Lateral Raise'));
  assert.equal(new Set(now).size, now.length);
  assert.equal(addSession(d, w, sessionChoices(d, w, SAT)[0].r, 2), false);
});

test('vsi programi: vsak ponujeni trening se da dodati in opraviti', () => {
  for (const p of LIFT_PROGRAMS) for (const nth of [0, 2]) {
    const d = migrate(emptyData());
    startLiftProgram(d, p.key, 100, {}, SAT);
    d.activeWorkout = { id: 'aw', name: 'T', startedAt: +SAT, exercises: [], liftSessions: [] };
    const [c] = sessionChoices(d, d.activeWorkout, SAT), it = c.items[nth];
    assert.equal(it.where, liftWhere(c.r.entry, it.idx));
    assert.equal(it.next.iso, null);
    pick(d, it.idx);
    assert.deepEqual(d.activeWorkout.exercises.map(e => e.name), it.exercises.map(e => e.name), p.key);
    d.activeWorkout.exercises.forEach(e => e.sets.forEach(s => Object.assign(s, set(50, 5))));
    finish(d);
    assert.equal(liftWhere(c.r.entry, sessionChoices(d, { exercises: [] }, SAT)[0].items[0].idx), it.next.where, p.key);
  }
  for (const p of FULL_PROGRAMS) {
    const d = migrate(emptyData());
    startFullProgram(d, p.key, { bench: 100, squat: 140, deadlift: 180, ohp: 60 }, SAT);
    d.activeWorkout = { id: 'aw', name: 'T', startedAt: +SAT, exercises: [], liftSessions: [] };
    const c = sessionChoices(d, d.activeWorkout, SAT).find(x => x.r.kind === 'full');
    pick(d, c.items[1].idx);
    assert.equal(d.activeWorkout.programSession.idx, 1);
    d.activeWorkout.exercises.forEach(e => e.sets.forEach(s => Object.assign(s, set(50, 5))));
    finish(d);
    assert.equal(nextFullSession(d, SAT).idx, 2, p.key);
  }
});

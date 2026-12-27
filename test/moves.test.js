// A program session on another day, and one done earlier that is written down later.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { LIFT_PROGRAMS, startLiftProgram, stopLiftProgram, liftProgramsOf, nextLiftSession, liftPrescription, liftDone } from '../www/js/liftPrograms.js';
import { FULL_PROGRAMS, startFullProgram, nextFullSession, programsOf } from '../www/js/programs.js';
import { startProgram, nextSession, experimentOf } from '../www/js/experiment.js';
import { setLiftDays, comingSessions, moveSession, todayPlan, planAhead, planConfigured, buildTodayWorkout } from '../www/js/weekPlan.js';
import { runningPrograms, runningProgram, sessionWhere } from '../www/js/programAdmin.js';
import { openSessions, pastWorkout, savePast } from '../www/js/sessionPick.js';
import { readBackup } from '../www/js/importData.js';
import { addDays, isoDate, dayStr } from '../www/js/util.js';
import { trainOn } from './support/person.js';

const at = (m, d) => new Date(m === 12 ? 2026 : 2027, m - 1, d, 18);
const KEY = 'nuckols-bench-2x-int';
let ids = 0;
const uid = () => 'p' + ids++;
const past = (d, key, idx, iso) => { const r = runningProgram(d, key), w = pastWorkout(d, r, idx, iso, uid); for (const e of w.exercises) for (const s of e.sets) { s.kg = Number(String(s.kg).replace(',', '.')) || 20; s.reps = Number(s.reps) || 6; } savePast(d, w, r, idx); return w; };
// Two weeks of the bench program, day 2 first; planned on Tuesday and Saturday.
function bencher(days = ['2026-12-16', '2026-12-17', '2026-12-23', '2026-12-26']) {
  const d = migrate(emptyData());
  startLiftProgram(d, KEY, 110, {}, at(12, 16));
  liftProgramsOf(d).active.bench.firstDay = 2;
  setLiftDays(d, 'bench', [1, 5]);
  days.forEach((iso, i) => past(d, 'lift:bench', [1, 0, 3, 2][i], iso));
  return d;
}
const dates = (d, now, slot = 'bench') => comingSessions(d, slot, now).slice(0, 4).map(s => s.iso);
const idxs = (d, now) => comingSessions(d, 'bench', now).slice(0, 4).map(s => s.idx);
const today = (d, now) => todayPlan(d, now).parts.map(p => [p.n.idx, p.blocked]);

test('brez premikov so treningi na dneh iz plana', () => {
  const d = bencher(), now = at(12, 27);
  assert.deepEqual(liftDone(d, liftProgramsOf(d).active.bench.id).map(x => [x.idx, x.workout.dateISO]), [[0, '2026-12-17'], [1, '2026-12-16'], [2, '2026-12-26'], [3, '2026-12-23']]);
  assert.deepEqual(dates(d, now), ['2026-12-29', '2027-01-02', '2027-01-05', '2027-01-09']);
  assert.deepEqual(idxs(d, now), [5, 4, 6, 7]);
  assert.equal(nextLiftSession(d, 'bench', now).where, 'cikel 1, teden 3, dan 2');
});

test('naslednji trening gre na izbrani dan, ostali ostanejo po planu', () => {
  const d = bencher();
  moveSession(d, 'bench', 4, '2026-12-30', at(12, 27));
  assert.deepEqual(dates(d, at(12, 27)), ['2026-12-30', '2027-01-02', '2027-01-05', '2027-01-09']);
  assert.deepEqual(idxs(d, at(12, 27)), [5, 4, 6, 7]);
  assert.deepEqual(today(d, at(12, 29)), []);
  assert.deepEqual(today(d, at(12, 30)), [[5, null]]);
  assert.equal(buildTodayWorkout(d, at(12, 30), uid).liftSessions[0].idx, 5);
  assert.equal(planAhead(d, at(12, 27)).find(x => x.iso === '2026-12-30').items[0].moved, true);
  // Done on that day: the date is used up.
  past(d, 'lift:bench', 5, '2026-12-30');
  assert.deepEqual(dates(d, at(12, 30)), ['2027-01-02', '2027-01-05', '2027-01-09', '2027-01-12']);
  assert.match(today(d, at(12, 30))[0][1], /Današnji/);
});

test('trening lahko prestaviš tudi na danes, ko je teden že poln', () => {
  const d = bencher(), now = at(12, 27);
  assert.deepEqual(today(d, now), []);
  moveSession(d, 'bench', 4, '2026-12-27', now);
  assert.deepEqual(today(d, now), [[5, null]]);
  assert.equal(nextLiftSession(d, 'bench', now).blocked, null);
  past(d, 'lift:bench', 5, '2026-12-27');
  assert.deepEqual(dates(d, now).slice(0, 2), ['2026-12-29', '2027-01-02']);
});

test('dva treninga programa ne prideta dan za dnem, razen če je tako v planu', () => {
  const d = bencher();
  moveSession(d, 'bench', 4, '2027-01-01', at(12, 27)); // Friday, Saturday is planned
  assert.deepEqual(dates(d, at(12, 27)).slice(0, 2), ['2027-01-01', '2027-01-05']);
  setLiftDays(d, 'bench', [4, 5]);
  assert.deepEqual(dates(d, at(12, 27)).slice(0, 2), ['2027-01-01', '2027-01-02']);
});

test('trening, zamaknjen v naslednji teden, temu tednu ne vzame mesta', () => {
  const d = bencher(['2026-12-16', '2026-12-17', '2026-12-23']);
  setLiftDays(d, 'bench', [3, 5]); // Thursday and Saturday
  const sat = at(12, 26);
  moveSession(d, 'bench', 3, '2026-12-28', sat);
  assert.deepEqual(dates(d, sat).slice(0, 3), ['2026-12-28', '2026-12-31', '2027-01-02']);
  past(d, 'lift:bench', 2, '2026-12-28');
  assert.deepEqual(dates(d, at(12, 28)).slice(0, 3), ['2026-12-31', '2027-01-02', '2027-01-07']);
  assert.equal(nextLiftSession(d, 'bench', at(12, 29)).thisWeek, 0);
});

test('če izbrani dan mine brez treninga, trening počaka na naslednji dan iz plana', () => {
  const d = bencher();
  moveSession(d, 'bench', 4, '2026-12-30', at(12, 27));
  assert.deepEqual(dates(d, at(12, 31)).slice(0, 2), ['2027-01-02', '2027-01-05']);
  assert.deepEqual(idxs(d, at(12, 31)).slice(0, 2), [5, 4]);
});

test('premik nazaj na dan iz plana ne pusti ničesar za sabo', () => {
  const d = bencher(), before = JSON.stringify(d);
  moveSession(d, 'bench', 4, '2026-12-30', at(12, 27));
  moveSession(d, 'bench', 4, null, at(12, 27));
  assert.equal(JSON.stringify(d), before);
  moveSession(d, 'bench', 4, '2026-12-29', at(12, 27)); // its own day
  assert.equal(JSON.stringify(d), before);
});

test('kasnejši trening se prestavi posebej; prejšnji ga lahko prehiti', () => {
  const d = bencher(), now = at(12, 27);
  moveSession(d, 'bench', 5, '2027-01-03', now);
  assert.deepEqual(dates(d, now).slice(0, 3), ['2026-12-29', '2027-01-03', '2027-01-05']);
  moveSession(d, 'bench', 4, '2027-01-04', now); // past the later one: that date goes
  assert.deepEqual(dates(d, now).slice(0, 2), ['2027-01-04', '2027-01-09']);
});

test('program brez dni v planu dobi samo izbrani dan', () => {
  const d = bencher(), now = at(12, 27);
  setLiftDays(d, 'bench', []);
  assert.deepEqual(dates(d, now), []);
  moveSession(d, 'bench', 4, '2026-12-28', now);
  assert.deepEqual(dates(d, now), ['2026-12-28']);
  assert.equal(planConfigured(d, now), true);
  assert.equal(planConfigured(d, at(12, 29)), false);
  assert.deepEqual(today(d, at(12, 28)), [[5, null]]);
});

test('nov program ne podeduje premikov, stari dan nima učinka', () => {
  const d = bencher(), now = at(12, 27);
  moveSession(d, 'bench', 4, '2026-12-30', now);
  stopLiftProgram(d, 'bench', now);
  assert.deepEqual(todayPlan(d, at(12, 30)).parts, []);
  startLiftProgram(d, KEY, 110, {}, now);
  setLiftDays(d, 'bench', [1, 5]);
  assert.deepEqual(dates(d, now).slice(0, 2), ['2026-12-29', '2027-01-02']);
});

test('premiki pri vseh programih: vsak trening enkrat, po vrsti, največ eden na dan', () => {
  const starts = [
    ...LIFT_PROGRAMS.map(p => [p.lift, p.perWeek, d => startLiftProgram(d, p.key, 100, p.stance ? { stance: 'conv' } : {}, at(12, 21))]),
    ...FULL_PROGRAMS.map(p => ['full', p.days, d => startFullProgram(d, p.key, { bench: 100, squat: 140, deadlift: 170, ohp: 60 }, at(12, 21))]),
    ['bench', 2, d => startProgram(d, 'sheiko', 100, at(12, 21), { weeks: 6 })]
  ];
  let seed = 7;
  const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
  for (const [slot, perWeek, start] of starts) {
    const d = migrate(emptyData());
    start(d);
    setLiftDays(d, slot, [[0], [1, 5], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5]][Math.min(6, perWeek) - 1]);
    const plain = comingSessions(d, slot, at(12, 21)).map(s => s.idx);
    assert.ok(plain.length, slot);
    for (let i = 0; i < 6; i++) {
      const list = comingSessions(d, slot, at(12, 21)), s = list[rnd(Math.min(5, list.length))];
      const iso = isoDate(addDays(at(12, 21), rnd(16)));
      const before = list.find(x => x.ord === s.ord - 1);
      if (before && iso <= before.iso) continue;
      moveSession(d, slot, s.ord, iso, at(12, 21));
      const now = comingSessions(d, slot, at(12, 21));
      assert.equal(now.find(x => x.ord === s.ord).iso, iso, slot);
      now.forEach((x, k) => { assert.equal(x.ord, k); assert.ok(!k || x.iso > now[k - 1].iso); });
      const n = Math.min(now.length, plain.length);
      assert.deepEqual(now.slice(0, n).map(x => x.idx), plain.slice(0, n));
      assert.doesNotThrow(() => { planAhead(d, at(12, 21)); todayPlan(d, at(12, 23)); });
    }
  }
});

test('uvoz obdrži premike in zavrže pokvarjene', () => {
  const d = bencher();
  moveSession(d, 'bench', 4, '2026-12-30', at(12, 27));
  const copy = f => { const c = JSON.parse(JSON.stringify(d)); f(c.weekPlan.moves); const r = readBackup(JSON.stringify(c)); return (r.data || r).weekPlan; };
  assert.deepEqual(copy(() => {}).moves, d.weekPlan.moves);
  assert.equal(copy(m => { m.bench.at = { 4: { iso: 'jutri' }, x: { iso: '2026-12-30' } }; }).moves, undefined);
  assert.equal(copy(m => { m.bench = 5; m.zzz = { id: 'a', at: {} }; }).moves, undefined);
  assert.deepEqual(copy(m => { m.bench.at[4].week = '<b>'; }).moves.bench.at, { 4: { iso: '2026-12-30' } });
});

test('opravljen trening se vpiše za nazaj, trening v teku ostane', () => {
  const d = bencher(['2026-12-16', '2026-12-17']);
  const e = liftProgramsOf(d).active.bench, r = runningProgram(d, 'lift:bench');
  d.activeWorkout = { id: 'a', name: 'Noge', startedAt: +at(12, 27), exercises: [], liftSessions: [] };
  assert.deepEqual(openSessions(d, r).slice(0, 2).map(s => s.where), ['cikel 1, teden 2, dan 2', 'cikel 1, teden 2, dan 1']);
  const w = pastWorkout(d, r, 3, '2026-12-23', uid), p = liftPrescription(d, e, 3);
  assert.deepEqual(w.exercises.map(x => x.name), p.exercises.map(x => x.name));
  w.exercises.forEach((x, i) => assert.equal(x.sets.length, p.exercises[i].rows.filter(q => q.working).length));
  past(d, 'lift:bench', 3, '2026-12-23');
  assert.equal(d.activeWorkout.id, 'a');
  assert.deepEqual(liftDone(d, e.id).map(x => x.idx), [0, 1, 3]);
  assert.equal(nextLiftSession(d, 'bench', at(12, 27)).idx, 2);
  assert.equal(nextLiftSession(d, 'bench', at(12, 27)).thisWeek, 1);
});

test('vpis brez vaj programa ostane navaden trening', () => {
  const d = bencher(['2026-12-16']), r = runningProgram(d, 'lift:bench'), w = pastWorkout(d, r, 0, '2026-12-17', uid);
  w.exercises = [{ name: 'Leg Press', muscle: 'Quads', sets: [{ kg: 100, reps: 10, done: true }] }];
  assert.equal(savePast(d, w, r, 0), false);
  assert.equal(d.workouts.length, 2);
  assert.equal(nextLiftSession(d, 'bench', at(12, 27)).idx, 0);
});

test('vpis za nazaj deluje pri vseh vrstah programov in zadnji trening program konča', () => {
  for (const [key, start, next, active] of [
    ['full', d => startFullProgram(d, 'gzclp', { bench: 100, squat: 140, deadlift: 170, ohp: 60 }, at(12, 1)), nextFullSession, d => programsOf(d).active],
    ['bench', d => startProgram(d, 'sheiko', 100, at(12, 1), { weeks: 6 }), nextSession, d => experimentOf(d).active],
    ['lift:bench', d => startLiftProgram(d, KEY, 110, {}, at(12, 1)), (d, n) => nextLiftSession(d, 'bench', n), d => liftProgramsOf(d).active.bench]
  ]) {
    const d = migrate(emptyData());
    start(d);
    const total = 60;
    let i = 0;
    for (; i < total && active(d); i++) {
      const n = next(d, at(12, 27));
      if (!n) break;
      assert.equal(openSessions(d, runningProgram(d, key))[0].idx, n.idx, key);
      const w = past(d, key, n.idx, isoDate(addDays(at(12, 1), i)));
      assert.ok(w.exercises.some(e => e.program || e.liftProgram) || w.program, key);
      const after = active(d) && next(d, at(12, 27));
      if (after) assert.ok(after.idx > n.idx, key);
    }
    assert.ok(d.workouts.length >= 8, key);
    assert.ok(!active(d) || i === total, `${key} ni končan`);
  }
});

test('oseba, ki trenira po planu s premiki, konča iste treninge', () => {
  const run = shift => {
    const d = bencher([]);
    for (let i = 0; i < 40; i++) {
      const day = addDays(at(12, 16), i);
      if (shift && i % 9 === 3) { const s = comingSessions(d, 'bench', day)[0]; if (s) moveSession(d, 'bench', s.ord, isoDate(addDays(day, 2)), day); }
      trainOn(d, day);
    }
    return liftDone(d, d.liftPrograms.active.bench ? d.liftPrograms.active.bench.id : d.liftPrograms.history[0].id).map(x => x.idx);
  };
  const a = run(false), b = run(true), n = Math.min(a.length, b.length);
  assert.ok(n >= 6, `${a.length} ${b.length}`);
  assert.deepEqual(b.slice(0, n), a.slice(0, n));
});

test('ime dneva', () => {
  const now = at(12, 27);
  assert.deepEqual(['2026-12-27', '2026-12-28', '2026-12-30'].map(x => dayStr(x, now)), ['danes', 'jutri', 'sreda, 30. december']);
  assert.ok(runningPrograms(bencher(), now).every(r => sessionWhere(r, r.idx)));
});

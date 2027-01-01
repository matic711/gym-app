// What the independent test of the one-year program found, each with the case
// that showed it. All numbers are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, defaultSettings } from '../www/js/state.js';
import { addDays, fromIso, isoDate, toNum } from '../www/js/util.js';
import { startYearProgram, programsOf, sessionPrescription, sessionsOf, getOneRm, setOneRm, programResult, saveYearTest, dropYearTest } from '../www/js/programs.js';
import { setLiftDays } from '../www/js/weekPlan.js';
import { readBackup } from '../www/js/importData.js';
import * as Y from '../www/js/yearState.js';
import * as E from '../www/js/yearEngine.js';
import { copy } from './support/person.js';

const P = Y.YEAR, START = '2027-01-18', at = iso => { const d = fromIso(iso); d.setHours(18); return d; };
function begin() {
  const data = { ...emptyData(), settings: defaultSettings() };
  startYearProgram(data, { maxes: { bench: 100, deadlift: 160, ohp: 65, hack: 140 }, goalKg: { bench: 115, deadlift: 190, ohp: 64, hack: 170 }, startISO: START, homeRack: true }, at(START));
  setLiftDays(data, 'full', Y.SUGGESTED_DAYS);
  return data;
}
const active = data => programsOf(data).active;
const find = (data, phase, week, day) => sessionsOf(active(data)).findIndex(s => s.phase === phase && s.week === week && s.day === day && !s.repeat);
const dateOf = (data, idx) => { const s = sessionsOf(active(data))[idx]; return isoDate(addDays(at(START), 7 * (s.seq - 1) + Number(s.day[1]) - 1)); };
const plan = (data, idx, now = at(dateOf(data, idx))) => sessionPrescription(data, active(data), idx, now).exercises;
// Everything before session idx left out, the maxes of the tests there kept.
function jumpTo(data, idx) {
  active(data).skipped = sessionsOf(active(data)).slice(0, idx).map((_, i) => ({ idx: i, iso: START }));
  for (const s of sessionsOf(active(data)).slice(0, idx)) for (const x of s.ex) if ((x.items || []).some(it => it.kind === 'test')) Y.keepMax(active(data), s.seq, x.lift, at(START));
}
// Session idx done as prescribed; change(sets, name) may alter what was done.
function train(data, idx, change = () => {}) {
  const iso = dateOf(data, idx), exercises = plan(data, idx).map(e => {
    const sets = e.rows.map(r => ({ kg: r.kg ?? 40, reps: toNum(r.reps) || 10, ...(r.working ? {} : { warm: true }) }));
    change(sets.filter(s => !s.warm), e.name);
    return { name: e.name, muscle: e.muscle, sets };
  });
  const w = { id: `w${idx}`, dateISO: iso, name: 'x', durationMin: 60, exercises, program: { id: active(data).id, idx } };
  data.workouts = [...data.workouts, w];
  return w;
}
const heavy = (data, idx, lift) => { const r = plan(data, idx).find(e => e.lift === lift).rows.filter(x => x.working); return r.reduce((a, x) => (x.kg > a.kg ? x : a)); };

test('light weeks: half of the accessory sets, none before the tests of week 12', () => {
  const S = Y.yearSessions(null), sets = (p, w, d) => S.find(s => s.phase === p && s.week === w && s.day === d).ex.filter(e => e.kind !== 'year').map(e => e.sets);
  for (const p of [1, 2, 3, 4]) {
    for (const d of ['d1', 'd2', 'd3', 'd4', 'd5']) {
      const full = sets(p, 5, d);
      assert.ok(full.length);
      for (const w of [4, 8]) assert.deepEqual(sets(p, w, d), full.map(n => Math.ceil(n / 2)), `p${p} t${w} ${d}`);
      if (d === 'd4') assert.equal(S.some(s => s.phase === p && s.week === 12 && s.day === d), false, 'nothing is left of the day');
      else assert.deepEqual(sets(p, 12, d), d === 'd5' ? full.map(n => Math.ceil(n / 2)) : [], `p${p} t12 ${d}`);
      // The first three weeks begin with two sets.
      for (const w of [1, 2, 3]) assert.deepEqual(sets(p, w, d), p === 1 ? full.map(n => Math.min(2, n)) : full, `p${p} t${w} ${d}`);
    }
  }
});

test('light weeks: accessories never get heavier, and do not count for the progression', () => {
  const data = begin();
  for (const d of ['d1', 'd2', 'd3', 'd4', 'd5']) {
    const week = w => find(data, 1, w, d);
    jumpTo(data, week(3));
    data.workouts = [];
    const top = new Map(plan(data, week(3)).filter(e => e.kind === 'dp').map(e => [e.name, sessionsOf(active(data))[week(3)].ex.find(x => x.name === e.name).max]));
    train(data, week(3), (sets, name) => sets.forEach(s => { if (top.has(name)) { s.kg = 40; s.reps = top.get(name); } }));
    for (const e of plan(data, week(4)).filter(x => x.kind === 'dp')) {
      const work = e.rows.filter(r => r.working);
      assert.ok(work.every(r => r.kg === 40), `${d} ${e.name}: ${work.map(r => r.kg)}`);
      assert.match(e.desc, /Lahek teden/);
    }
    train(data, week(4));
    // The weight earned in week 3 comes in week 5, which also has more sets again.
    for (const e of plan(data, week(5)).filter(x => x.kind === 'dp')) assert.ok(e.rows.filter(r => r.working).every(r => r.kg > 40), `${d} ${e.name}`);
  }
});

test('light weeks: reps do not grow either, the first time there is nothing to hold', () => {
  const data = begin(), i = find(data, 1, 3, 'd4'), next = find(data, 1, 4, 'd4');
  jumpTo(data, i);
  train(data, i, sets => sets.forEach(s => { s.kg = 50; s.reps = 9; }));
  const row = plan(data, next).find(e => e.name === 'Close-grip Lat Pulldown');
  assert.deepEqual(row.rows.filter(r => r.working).map(r => [r.kg, r.reps]), [[50, 9], [50, 9]]);
  const fresh = begin();
  jumpTo(fresh, find(fresh, 1, 4, 'd4'));
  assert.match(plan(fresh, find(fresh, 1, 4, 'd4')).find(e => e.kind === 'dp').desc, /Prvič/);
});

test('accessories say how many reps to keep in reserve', () => {
  const data = begin();
  for (const [w, d] of [[1, 'd1'], [1, 'd2'], [1, 'd3'], [2, 'd4'], [4, 'd5']]) for (const e of plan(data, find(data, 1, w, d)).filter(x => x.kind === 'dp')) assert.equal((e.desc.match(/v rezervi/g) || []).length, 1, `${d} ${e.name}: ${e.desc}`);
});

test('suggestions: sets under RPE 8 or with many reps say nothing about the max', () => {
  const st = E.createState(P, { maxes: { bench: 100, deadlift: 160, ohp: 65, hack: 140 }, goals: { bench: 115, deadlift: 190, ohp: 69, hack: 170 }, startISO: START });
  const say = (lift, logs) => E.suggestAdjustment(P, st, lift, logs[logs.length - 1][0], logs.map(([seq, weight, reps, rpe]) => ({ seq, weight, reps, targetReps: reps, rpe })));
  assert.equal(say('bench', [[2, 70, 5, 7], [3, 70, 5, 7]]), null, 'too light');
  assert.equal(say('bench', [[2, 60, 9, 8], [3, 60, 9, 8]]), null, 'too many reps');
  assert.equal(say('hack', [[2, 100, 9, 8], [3, 100, 9, 8]]).type, 'lower', 'a lift with an 8RM up to 10');
  assert.equal(say('bench', [[2, 70, 5, 8], [3, 70, 5, 8]]).reason, 'weaker-than-max');
  // The discount of an estimate is a safeguard for a new max; here it would look like a drop.
  assert.equal(say('bench', [[2, 82.5, 5, 10], [3, 82.5, 5, 10]]), null);
});

test('a weight must be a number', () => {
  assert.deepEqual(E.estimateMax(P, 'bench', { weight: '105', reps: 1 }), { ok: false, reason: 'invalid' });
  assert.deepEqual(E.estimateMax(P, 'bench', { weight: NaN, reps: 1 }), { ok: false, reason: 'invalid' });
});

test('a test needs a week of the program and an RPE that is a number', () => {
  const maxes = { bench: 100, deadlift: 160, ohp: 65, hack: 140 };
  const st = E.createState(P, { maxes, goals: maxes }), ok = { lift: 'bench', seq: 4, weight: 102.5, reps: 1 };
  for (const bad of [{ rpe: '9' }, { seq: 0 }, { seq: 49 }, { seq: undefined }, { seq: '4' }]) {
    const r = E.recordTest(P, st, { ...ok, ...bad });
    assert.equal(r.result.ok, false, JSON.stringify(bad)); assert.equal(r.state, st);
  }
  assert.ok(E.recordTest(P, st, { ...ok, seq: 48 }).result.ok);
});

test('after a missed heaviest set the next week is not heavier until the user decides', () => {
  for (const [phase, missed, next] of [[2, 142.5, 145], [4, 157.5, 162.5]]) {
    const data = begin(), e = active(data), i = find(data, phase, 10, 'd1'), n = find(data, phase, 11, 'd1');
    jumpTo(data, i);
    assert.equal(heavy(data, i, 'deadlift').kg, missed);
    const clean = copy(data);
    train(clean, find(clean, phase, 10, 'd1'));
    assert.equal(heavy(clean, n, 'deadlift').kg, next, 'done as planned: heavier');
    train(data, i, (sets, name) => { if (name === 'Deadlift') sets.forEach(s => { if (s.kg === missed) s.reps -= 1; }); });
    assert.equal(heavy(data, n, 'deadlift').kg, missed, `phase ${phase}: held`);
    assert.match(plan(data, n).find(x => x.lift === 'deadlift').desc, /ostane pri .* kg, ker/);
    assert.ok(plan(data, n).filter(x => x.lift === 'bench').every(x => !/ostane pri/.test(x.desc)), 'each lift on its own');
    const [s] = Y.suggestions(data, e, at(dateOf(data, i)));
    assert.deepEqual([s.lift, s.type, s.held], ['deadlift', 'repeat-week', missed]);
    const later = copy(data);
    Y.answered(e, s);
    assert.equal(heavy(data, n, 'deadlift').kg, next, 'going on is the user\'s choice');
    // Ignored, and the held weight done: not a miss, no second suggestion.
    train(later, n);
    assert.deepEqual(Y.suggestions(later, active(later), at(dateOf(later, n))), []);
    assert.equal(later.workouts[0].exercises.find(x => x.name === 'Deadlift').sets.filter(x => !x.warm).length, sessionPrescription(later, active(later), i).exercises.find(x => x.lift === 'deadlift').rows.filter(r => r.working).length);
  }
});

test('a missed lighter set, a new max or a repeated week hold nothing', () => {
  const data = begin(), i = find(data, 2, 10, 'd1'), n = find(data, 2, 11, 'd1');
  jumpTo(data, i);
  const light = copy(data);
  train(light, i, (sets, name) => { if (name === 'Deadlift') sets[0].reps -= 1; });
  assert.equal(heavy(light, n, 'deadlift').kg, 145);
  train(data, i, (sets, name) => { if (name === 'Deadlift') sets.forEach(s => { if (s.kg === 142.5) s.reps -= 1; }); });
  const max = copy(data), e = active(max);
  Y.setYearMax(max, e, 'deadlift', 170, 'manual', i + 1, at(dateOf(max, i)));
  assert.ok(heavy(max, n, 'deadlift').kg > 145);
  Y.repeatWeek(data, active(data));
  const again = sessionsOf(active(data)).findIndex(s => s.repeat && s.day === 'd1');
  assert.equal(heavy(data, again, 'deadlift').kg, 142.5);
});

test('a corrected test puts the 1RM of the app back', () => {
  const data = begin(), e = active(data), rm = () => getOneRm(data, 'bench'), t = x => ({ lift: 'bench', seq: 4, ...x });
  jumpTo(data, find(data, 1, 5, 'd1'));
  setOneRm(data, 'bench', 102.5); // set by hand after the start
  saveYearTest(data, e, t({ weight: 150, reps: 1 }));
  assert.equal(rm(), 150);
  saveYearTest(data, e, t({ weight: 110, reps: 1 }));
  assert.equal(rm(), 110);
  saveYearTest(data, e, t({ weight: 95, reps: 3, rpe: 9 }));
  assert.equal(rm(), 102.5, 'an estimate: the one from before the test');
  saveYearTest(data, e, t({ weight: 110, reps: 1 }));
  dropYearTest(data, e, 4, 'bench');
  assert.deepEqual([rm(), Y.testAt(e, 'bench', 4)], [102.5, undefined]);
  // Changed by hand after the test: that is the user's.
  saveYearTest(data, e, t({ weight: 110, reps: 1 }));
  setOneRm(data, 'bench', 107.5);
  saveYearTest(data, e, t({ weight: 95, reps: 3, rpe: 9 }));
  assert.equal(rm(), 107.5);
  // The backup keeps it.
  saveYearTest(data, e, t({ weight: 110, reps: 1 }));
  assert.deepEqual(readBackup(JSON.stringify(data)).data.programs.active, copy(e));
});

test('a result saved by an older version: the 1RM goes back to the last real one', () => {
  const data = begin(), e = active(data);
  jumpTo(data, find(data, 1, 5, 'd1'));
  e.year.maxes.bench = [...e.year.maxes.bench, { value: 150, fromSeq: 5, atSeq: 4, kind: 'tested', weight: 150, reps: 1, rpe: null }];
  setOneRm(data, 'bench', 150);
  saveYearTest(data, e, { lift: 'bench', seq: 4, weight: 95, reps: 3, rpe: 9 });
  assert.equal(getOneRm(data, 'bench'), 100);
});

test('a test in any week, also where the program has none', () => {
  const data = begin(), e = active(data), i = find(data, 2, 6, 'd1');
  jumpTo(data, i);
  train(data, i);
  const now = at(dateOf(data, i)), t = Y.testNow(data, e, 'bench', now);
  assert.deepEqual([t.seq, t.lift, t.reps, t.any, t.later, t.changed], [18, 'bench', 1, true, false, false]);
  assert.ok(t.sets.length, 'the sets of the last days are there to choose from');
  assert.deepEqual(Y.attempts(e, 18, 'bench'), [90, 95, 100]);
  assert.equal(saveYearTest(data, e, { lift: 'bench', seq: t.seq, weight: 107.5, reps: 1, any: true }).fromSeq, 19);
  assert.deepEqual([E.activeMax(e.year, 'bench', 18), E.activeMax(e.year, 'bench', 19), getOneRm(data, 'bench')], [100, 107.5, 107.5]);
  assert.equal(Y.isTest('bench', Y.testAt(e, 'bench', 18)), true);
  assert.deepEqual(readBackup(JSON.stringify(data)).data.programs.active, copy(e));
  assert.equal(Y.testNow(data, e, 'ohp', now).reps, 3);
});

test('a test in any week does not stand for the planned one of the same week', () => {
  const data = begin(), e = active(data), i = find(data, 1, 4, 'd1');
  jumpTo(data, i);
  train(data, i);
  saveYearTest(data, e, { lift: 'bench', seq: 4, weight: 102.5, reps: 1, any: true });
  assert.deepEqual(Y.openTests(data, at(dateOf(data, i))), []);
  train(data, i + 1); train(data, i + 2);
  const [t] = Y.openTests(data, at(dateOf(data, i + 2)));
  assert.deepEqual([t.lift, t.seq], ['bench', 4]);
  saveYearTest(data, e, { lift: 'bench', seq: 4, weight: 105, reps: 1 });
  assert.deepEqual(e.year.maxes.bench.map(m => [m.value, m.fromSeq, !!m.any]), [[100, 1, false], [105, 5, false]]);
  assert.deepEqual(Y.openTests(data, at(dateOf(data, i + 2))), []);
});

test('the last result of a lift can be corrected later', () => {
  const data = begin(), e = active(data), i = find(data, 1, 4, 'd2');
  jumpTo(data, i);
  const w = train(data, i);
  assert.equal(Y.lastTest(data, e, 'bench', at(START)), null, 'the start is not a test');
  saveYearTest(data, e, { lift: 'bench', seq: 4, weight: 105, reps: 1, workoutId: w.id, dateISO: w.dateISO });
  for (const k of [1, 2, 3, 4]) train(data, i + k);
  const t = Y.lastTest(data, e, 'bench', at(dateOf(data, i + 4)));
  assert.deepEqual([t.seq, t.lift, t.reps, t.edit, t.sets.length], [4, 'bench', 1, true, 3]);
  const before = copy(data.workouts), kg = heavy(data, i + 5, 'bench').kg;
  assert.equal(saveYearTest(data, e, { lift: 'bench', seq: t.seq, weight: 102.5, reps: 1 }).fromSeq, 5);
  assert.deepEqual([e.year.maxes.bench.length, E.activeMax(e.year, 'bench', 5)], [2, 102.5]);
  assert.deepEqual(data.workouts, before, 'what was done stays');
  assert.ok(kg > 0);
});

test('the jump in bench volume in phase 3 is announced a week before and in its week', () => {
  const data = begin(), e = active(data), seq = week => sessionsOf(e)[find(data, 3, week, 'd1')].seq;
  const reps = w => P.phases[2].weeks[w - 1].sessions.flatMap(s => s.items).filter(i => i.lift === 'bench' && i.kind === 'work').reduce((a, i) => a + i.sets * (i.repsMin + i.repsMax) / 2, 0);
  assert.deepEqual([Math.max(...[5, 6, 7, 8].map(reps)), reps(9)], [31, 65]);
  assert.match(Y.weekNote(e, seq(8)), /Naslednji teden .*65.*31/);
  assert.match(Y.weekNote(e, seq(9)), /Ta teden .*65.*31/);
  for (const w of [1, 7, 10]) assert.equal(Y.weekNote(e, seq(w)), '');
  jumpTo(data, find(data, 3, 9, 'd1'));
  assert.match(plan(data, find(data, 3, 9, 'd1')).find(x => x.lift === 'bench').desc, /65/);
  assert.equal(plan(data, find(data, 3, 10, 'd1')).find(x => x.lift === 'bench').desc.includes('65'), false);
});

test('the finished year counts the sessions it asks for', () => {
  const data = begin();
  active(data).year.old = 48; // the days of before: the fifth one was by choice
  const S = sessionsOf(active(data));
  const r = programResult(data, active(data));
  assert.equal(r.planned, S.filter(s => !s.optional).length);
  const five = S.findIndex(s => s.optional);
  jumpTo(data, five);
  train(data, five);
  assert.equal(programResult(data, active(data)).done, 0, 'the fifth day is on top');
  assert.equal(programResult(data, active(data)).extra, 1);
});

test('the source of the 12RM set says where its weight comes from', () => {
  assert.equal(/12RM.*(iz|po) (tabel|RTS)/.test(P.sources.s4.why), false);
  assert.match(P.sources.s4.why, /62 % .*ocena.*10 ponovitev/);
});

test('import: a max that cannot be read is named, not lost without a word', () => {
  const data = begin(), e = active(data);
  jumpTo(data, find(data, 1, 5, 'd1'));
  saveYearTest(data, e, { lift: 'bench', seq: 4, weight: 105, reps: 1 });
  data.workouts = [{ id: 'a', dateISO: START, name: 'x', durationMin: 1, exercises: [{ name: 'Squat', muscle: 'Quads', sets: [{ kg: 100, reps: 5 }] }] }];
  assert.equal(readBackup(JSON.stringify(data)).lost, '');
  for (const patch of [{ value: null }, { fromSeq: 'pet' }]) {
    const bad = copy(data);
    Object.assign(active(bad).year.maxes.bench[1], patch);
    const r = readBackup(JSON.stringify(bad));
    assert.equal(r.data.programs.active.year.maxes.bench.length, 1);
    assert.equal(r.lost, '1 max programa', JSON.stringify(patch));
  }
});

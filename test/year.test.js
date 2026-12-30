// The one-year program in the app: start, days, storage and import. All maxes
// and goals here are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { uid, emptyData, defaultSettings, migrate } from '../www/js/state.js';
import { addDays, isoDate, fromIso, dowMon } from '../www/js/util.js';
import { startYearProgram, programsOf, nextFullSession, sessionPrescription, programWorkouts, stopFullProgram, resumeFullProgram, sessionsOf, getOneRm, fullProgramLifts, programResult } from '../www/js/programs.js';
import { acceptPlan, experimentOf } from '../www/js/experiment.js';
import { setLiftDays, comingSessions, todayPlan, planAhead } from '../www/js/weekPlan.js';
import { runningProgram, skipNext, correctMax, maxInfo, openEdit, undoEdit, breakInfo, applyBreak } from '../www/js/programAdmin.js';
import { sessionChoices } from '../www/js/sessionPick.js';
import { readBackup } from '../www/js/importData.js';
import * as Y from '../www/js/yearState.js';
import * as E from '../www/js/yearEngine.js';
import { workoutForSession, programRec } from '../www/js/programs.js';
import { recFor, planFor, lighten, restSecFor, fitRows, tick } from '../www/js/activeWorkout.js';
import { person, trainOn, copy } from './support/person.js';

export const MAXES = { bench: 100, deadlift: 160, ohp: 65, hack: 140 }, GOALS = { bench: 115, deadlift: 190, ohp: 64, hack: 170 };
const START = '2027-01-18', at = (iso, h = 18) => { const d = fromIso(iso); d.setHours(h); return d; };
export function begin(data = { ...emptyData(), settings: defaultSettings() }, days = Y.SUGGESTED_DAYS, startISO = START) {
  startYearProgram(data, { maxes: MAXES, goalKg: GOALS, startISO }, at('2027-01-17'));
  setLiftDays(data, 'full', days);
  return data;
}
const active = data => programsOf(data).active;
const run = (data, fromISO, days) => { for (let i = 0; i < days; i++) trainOn(data, addDays(at(fromISO), i)); };
const main = (data, idx) => sessionPrescription(data, active(data), idx).exercises.filter(e => e.kind === 'year');
const done = data => programWorkouts(data, active(data).id).map(d => { const s = sessionsOf(active(data))[d.idx]; return `${d.workout.dateISO.slice(5)} ${s.phase}.${s.week}${s.day}`; });

test('start: a plan of the bench experiment makes room, the 1RMs are taken over', () => {
  const data = { ...emptyData(), settings: defaultSettings() };
  experimentOf(data).oneRm = 100;
  acceptPlan(data, at('2027-01-04'));
  assert.ok(experimentOf(data).plan);
  begin(data);
  assert.equal(experimentOf(data).plan, undefined);
  assert.deepEqual([getOneRm(data, 'bench'), getOneRm(data, 'deadlift'), getOneRm(data, 'ohp'), getOneRm(data, 'squat')], [100, 160, 65, null]);
  assert.deepEqual(fullProgramLifts(Y.YEAR_KEY), ['bench', 'deadlift', 'ohp']);
  assert.equal(active(data).year.goals.ohp, 69);
});

test('nothing before the start, then four days a week with a day off where it is needed', () => {
  const data = begin();
  const n = nextFullSession(data, at('2027-01-17'));
  assert.match(n.blocked, /Začetek programa: jutri/);
  assert.equal(comingSessions(data, 'full', at('2027-01-17'))[0].iso, START);
  run(data, '2027-01-17', 15);
  assert.deepEqual(done(data), ['01-18 1.1d1', '01-20 1.1d2', '01-21 1.1d3', '01-23 1.1d4', '01-25 1.2d1', '01-27 1.2d2', '01-28 1.2d3', '01-30 1.2d4']);
});

test('a missed day waits, the days off stay', () => {
  const data = begin();
  run(data, '2027-01-19', 14); // Monday was missed
  assert.deepEqual(done(data), ['01-20 1.1d1', '01-23 1.1d2', '01-25 1.1d3', '01-27 1.1d4', '01-30 1.2d1', '02-01 1.2d2']);
  const plan = comingSessions(data, 'full', at('2027-02-02')).map(s => s.iso);
  assert.deepEqual(plan.slice(0, 3), ['2027-02-03', '2027-02-06', '2027-02-08']);
});

test('the fifth day: by choice, only in the week it belongs to, never in the way', () => {
  const four = begin();
  run(four, START, 7);
  assert.equal(sessionsOf(active(four))[nextFullSession(four, at('2027-01-25')).idx].day, 'd1');
  const choice = sessionChoices(four, { exercises: [] }, at('2027-01-24'))[0].items;
  assert.deepEqual(choice.slice(0, 2).map(i => sessionsOf(active(four))[i.idx].day), ['d5', 'd1']);
  assert.deepEqual(choice[1].skips, [], 'leaving it out is not a skip');

  const five = begin(undefined, [0, 2, 3, 5, 6]);
  run(five, START, 28);
  assert.deepEqual(done(five).filter(x => x.endsWith('d5')), ['01-24 1.1d5', '01-31 1.2d5', '02-07 1.3d5'], 'none in the light week');
  assert.equal(done(five).pop(), '02-13 1.4d4', 'the free Sunday stays free');
  const missed = begin(undefined, [0, 2, 3, 5, 6]);
  run(missed, START, 6);
  assert.equal(sessionsOf(active(missed))[nextFullSession(missed, at('2027-01-25')).idx].day, 'd1');
  assert.equal(comingSessions(missed, 'full', at('2027-01-24')).slice(0, 2).map(s => sessionsOf(active(missed))[s.idx].day).join(), 'd5,d1');
});

test('today: rows, warm-ups, accessories and light weeks', () => {
  const data = begin();
  const p = sessionPrescription(data, active(data), 0, at(START));
  assert.deepEqual(p.exercises.map(e => e.name), ['Bench Press', 'Deadlift', 'One-arm Dumbbell Row', 'Plank']);
  assert.equal(p.exercises[0].title, '4 × 5 @ 80, 2 × 3 @ 85 kg');
  assert.deepEqual(p.exercises[0].rows.filter(r => r.working).map(r => r.kg), [80, 80, 80, 80, 85, 85]);
  assert.ok(p.exercises[0].rows.some(r => r.label === 'ogrevanje'));
  assert.equal(p.exercises[0].why[0].share, '80 % maksa (100 kg), navzdol na 2,5 kg');
  assert.match(p.exercises[0].why[0].from, /Nuckols/);
  const legs = sessionPrescription(data, active(data), 1, at(START));
  assert.match(legs.exercises[0].desc, /ista elastika/);
  assert.equal(legs.exercises[1].rows[0].kg, 87.5, 'RDL starts from 55 % of the deadlift max');
  const S = sessionsOf(active(data)), light = S.find(s => s.week === 4 && s.day === 'd4');
  assert.ok(light.ex.filter(e => e.kind === 'dp').every(e => e.sets === 2));
  assert.equal(S.filter(s => s.optional).length, 36);
  const next = planAhead(data, at(START), '2027-01-31').filter(d => d.items.length);
  assert.equal(next.length, 8);
  assert.match(next[0].items[0].where, /faza 1, teden 1\/12/);
});

test('a finished workout keeps its weights, the coming ones follow the max', () => {
  const data = begin();
  run(data, START, 28);
  const before = copy(data.workouts), e = active(data);
  assert.equal(Y.openTests(data, at('2027-02-14')).map(t => t.lift).join(), 'bench,ohp');
  const next = nextFullSession(data, at('2027-02-15')).idx;
  assert.equal(main(data, next)[0].rows.find(r => r.working).kg, 80);
  Y.saveTest(data, e, { lift: 'bench', seq: 4, weight: 105, reps: 1 });
  assert.equal(main(data, next)[0].rows.find(r => r.working).kg, 82.5, '80 % of 105 is 84');
  assert.deepEqual(data.workouts, before);
  assert.deepEqual(main(data, 0)[0].rows.filter(r => r.working).map(r => r.kg), [80, 80, 80, 80, 85, 85]);
});

test('skip, repeat a week and undo', () => {
  const data = begin();
  run(data, START, 8);
  const r = () => runningProgram(data, 'full', at('2027-01-26'));
  assert.equal(r().where, 'Noge · faza 1, teden 2/12');
  skipNext(data, r(), at('2027-01-26'));
  assert.equal(r().where, 'Drugi bench dan in hrbet · faza 1, teden 2/12');
  const undo = Y.repeatWeek(data, active(data));
  run(data, '2027-01-28', 12);
  assert.deepEqual(done(data).slice(5), ['01-28 1.2d3', '01-30 1.2d4', '02-01 1.2d1', '02-03 1.2d2', '02-04 1.2d3', '02-06 1.2d4', '02-08 1.3d1']);
  assert.equal(Y.weekDates(data, active(data), at('2027-02-08'))(5), '2027-02-15');
  undo();
  assert.equal(active(data).year.sequence.length, 48);
});

test('the max set by hand: from this week or the next, undone, before the first workout the start', () => {
  const data = begin();
  run(data, START, 1);
  const r = () => runningProgram(data, 'full', at('2027-01-19'));
  correctMax(data, r(), 'deadlift', 140, 'manual', at('2027-01-19'));
  correctMax(data, r(), 'hack', 130, 'manual', at('2027-01-19'));
  assert.deepEqual([main(data, 0)[1].rows.find(x => x.working).kg, main(data, 5)[1].rows.find(x => x.working).kg], [112.5, 77.5], '57 % of 140 from the second week');
  assert.equal(main(data, 1)[0].rows.find(x => x.working).kg, 110, 'hack squat already this week');
  assert.deepEqual([maxInfo(data, r(), 'deadlift').kg, openEdit(data, r(), 'deadlift').old], [140, 160]);
  undoEdit(data, r(), 'deadlift');
  assert.equal(maxInfo(data, r(), 'deadlift').kg, 160);
  assert.equal(active(data).year.maxes.deadlift.length, 1);
  assert.equal(breakInfo(data, runningProgram(data, 'full', at('2027-02-10')), at('2027-02-10')).pct, 10);
  applyBreak(data, runningProgram(data, 'full', at('2027-02-10')), 10, at('2027-02-10'));
  assert.equal(maxInfo(data, r(), 'bench').kg, 90);
});

test('stop and go on where it stopped', () => {
  const data = begin();
  run(data, START, 14);
  const { id } = active(data), n = nextFullSession(data, at('2027-02-01')).idx;
  stopFullProgram(data, at('2027-02-01'));
  assert.equal(nextFullSession(data), null);
  const { days } = resumeFullProgram(data, id, at('2027-03-01'));
  setLiftDays(data, 'full', days);
  assert.equal(nextFullSession(data, at('2027-03-01')).idx, n);
  assert.equal(todayPlan(data, at('2027-03-01')).parts.length, 1);
  assert.equal(Y.weekDates(data, active(data), at('2027-03-01'))(3), '2027-03-01');
});

test('a backup from before and one with the program lose nothing', () => {
  const old = person(4, new Date(2027, 0, 16, 18));
  delete old.programs.active;
  const a = readBackup(JSON.stringify(old));
  assert.equal(a.data.workouts.length, old.workouts.length);
  const data = begin(copy(old));
  run(data, START, 28);
  Y.saveTest(data, active(data), { lift: 'bench', seq: 4, weight: 105, reps: 1, dateISO: '2027-02-11' });
  Y.markTest(active(data), 4, 'ohp', 'later', at('2027-02-14'));
  const b = readBackup(JSON.stringify(data));
  assert.deepEqual(b.data.programs.active, active(migrate(copy(data))));
  assert.equal(b.data.workouts.length, data.workouts.length);
  assert.equal(b.data.workouts.filter(w => w.program && w.program.id === active(data).id).length, 16);
});

test('a damaged program is left out, everything else stays', () => {
  const data = begin();
  run(data, START, 7);
  for (const harm of [y => { y.sequence = 'x'; }, y => { y.maxes.bench = [{ value: 'veliko', fromSeq: 1 }]; }, y => { delete y.planned; }, y => { y.sequence[3].phase = 9; }]) {
    const bad = copy(data); harm(bad.programs.active.year);
    const r = readBackup(JSON.stringify(bad));
    assert.equal(r.data.programs.active, null);
    assert.equal(r.data.workouts.length, 4);
  }
});

test('the whole year can be trained to the end', () => {
  const data = begin();
  let day = at(START), n = 0;
  while (active(data) && n++ < 400) {
    trainOn(data, day);
    const e = active(data) || programsOf(data).history[0];
    for (const t of Y.openTests(data, day)) Y.saveTest(data, e, { lift: t.lift, seq: t.seq, weight: Y.asTest(t.lift, Y.target(e, t.lift, t.seq).value), reps: t.reps });
    day = addDays(day, 1);
  }
  const e = programsOf(data).history[0];
  assert.equal(e.endISO, '2027-12-18');
  assert.equal(programWorkouts(data, e.id).length, 192);
  assert.deepEqual(Y.openTests(data, day), []);
  const r = programResult(data, e);
  assert.equal(r.lifts.bench.before, 100);
  assert.ok(r.lifts.bench.after >= 115 && r.lifts.deadlift.after >= 187.5 && r.lifts.ohp.diff > 0 && r.lifts.squat.diff === null);
  assert.ok(E.activeMax(e.year, 'hack', 48) > 140);
  assert.equal(dowMon(fromIso(e.endISO)), 5);
});

// A workout of session n of the program, open.
const openWorkout = (data, iso) => {
  data.activeWorkout = workoutForSession(data, nextFullSession(data, at(iso)), uid);
  fitRows(data);
  return data.activeWorkout;
};

test('a set to 8 or more: the reps must be typed, fewer than 8 hold the addition', () => {
  const data = begin();
  run(data, START, 7 * 16); // up to phase 2, week 5
  const w = openWorkout(data, '2027-05-10'), ex = w.exercises[1], rec = recFor(data, ex.name);
  assert.equal(ex.name, 'Deadlift');
  assert.match(rec.title, /× 8\+ kg$/);
  const last = ex.sets.length - 1, plan = planFor(rec, ex.sets, last);
  assert.equal(tick(ex, last, plan, null).text, 'Vpiši, koliko ponovitev je šlo.');
  data.activeWorkout = null;
  run(data, '2027-05-10', 1);
  const e = active(data), idx = sessionsOf(e).findIndex(s => s.seq === 18 && s.day === 'd1'), single = () => main(data, idx)[1].rows.filter(r => r.working)[5].kg;
  assert.equal(single(), 160 * 0.9 + 5 - 1.5, 'two additions');
  const set = data.workouts[data.workouts.length - 1].exercises[1].sets.filter(s => !s.warm).pop();
  set.reps = 6;
  assert.equal(single(), 160 * 0.9 + 2.5 - 1.5, 'corrected in the log, corrected in the plan');
  set.reps = 8; set.kg -= 12.5;
  assert.equal(single(), 145, 'a much lighter set earns nothing');
  assert.equal(Y.yearState(data, e).amrap[17], 0);
});

test('an exercise that hurts: the sets left get lighter, the ones done stay', () => {
  const data = begin(), w = openWorkout(data, START), ex = w.exercises[0], rec = recFor(data, ex.name);
  const first = ex.sets.findIndex(s => !s.warm);
  tick(ex, first, planFor(rec, ex.sets, first), null);
  assert.equal(lighten(ex, rec, 0.1, 2.5), 5);
  assert.deepEqual(ex.sets.filter(s => !s.warm).map(s => s.kg), ['80', '70', '70', '70', '75', '75']);
  assert.deepEqual(rec.why.map(x => x.what), ['4 × 5 @ 80 kg', '2 × 3 @ 85 kg']);
  assert.equal(programRec(data, w, 'Plank').title, '3 serije');
});

test('the rest the program asks for, unless the exercise has its own', () => {
  const data = begin();
  assert.equal(restSecFor(data, { name: 'Deadlift' }, {}, { rest: 180 }), 180);
  data.settings.restByExercise = { deadlift: 240 };
  assert.equal(restSecFor(data, { name: 'Deadlift' }, {}, { rest: 180 }), 240);
  assert.equal(restSecFor(data, { name: 'Bench Press' }, {}, null), 90);
});

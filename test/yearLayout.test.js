// The one-year program with the days of its third revision: five sessions, two
// places, a rack at home or not, weeks with fewer sessions, days off in between,
// and a program that waits for its first Monday. All maxes are made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { uid, emptyData, defaultSettings, migrate, isPristine } from '../www/js/state.js';
import { addDays, isoDate, fromIso } from '../www/js/util.js';
import { startYearProgram, startFullProgram, stopFullProgram, resumeFullProgram, closeFullProgram, programsOf, sessionPrescription, sessionsOf, programWorkouts, nextFullSession, getOneRm, setOneRm, workoutForSession, programRec } from '../www/js/programs.js';
import { experimentOf, startProgram } from '../www/js/experiment.js';
import { startLiftProgram, activeLiftPrograms, LIFT_PROGRAMS } from '../www/js/liftPrograms.js';
import { setLiftDays, liftDays, comingSessions, planAhead, todayPlan, lostDay, weekPlanOf } from '../www/js/weekPlan.js';
import { trainingNeed } from '../www/js/reminders.js';
import { planNotifications } from '../www/js/notifications.js';
import { readBackup } from '../www/js/importData.js';
import { commitWorkout, savedWorkout, programShare, fitRows } from '../www/js/activeWorkout.js';
import { beginYear, setWaiting, dropWaiting, beginWaiting, waitingYear, waitingMaxes, replacedByYear, trainingNeedOn, scheduleAhead } from '../www/js/yearWaiting.js';
import * as Y from '../www/js/yearState.js';
import { trainOn, copy } from './support/person.js';

const MAXES = { bench: 100, deadlift: 160, ohp: 65, hack: 140 }, GOALS = { bench: 115, deadlift: 190, ohp: 64, hack: 170 };
const START = '2027-01-18', at = (iso, h = 18) => { const d = fromIso(iso); d.setHours(h); return d; };
const empty = () => ({ ...emptyData(), settings: defaultSettings() });
function begin(homeRack = true, days = Y.SUGGESTED_DAYS, data = empty()) {
  startYearProgram(data, { maxes: MAXES, goalKg: GOALS, startISO: START, homeRack }, at(START));
  setLiftDays(data, 'full', days);
  return data;
}
const active = data => programsOf(data).active;
const run = (data, iso, n) => { for (let i = 0; i < n; i++) trainOn(data, addDays(at(iso), i)); };
const at1 = (data, phase, week, day) => sessionsOf(active(data)).findIndex(s => s.phase === phase && s.week === week && s.day === day && !s.repeat);
const plan = (data, idx) => sessionPrescription(data, active(data), idx, at(START)).exercises;
const titles = (data, ...a) => plan(data, at1(data, ...a)).filter(e => e.kind === 'year').map(e => `${e.name} ${e.title}`);
const days = (data, seq) => sessionsOf(active(data)).filter(s => s.seq === seq).map(s => s.day).join();
const done = data => programWorkouts(data, active(data).id).map(d => { const s = sessionsOf(active(data))[d.idx]; return `${d.workout.dateISO.slice(5)} ${s.week}${s.day}`; });
const settle = (data, idx, iso = START) => { active(data).skipped = Array.from({ length: idx }, (_, i) => ({ idx: i, iso })); };

// ---- days and the rack ---------------------------------------------------------------

test('the first week, with a rack at home and without one', () => {
  const rack = begin(true), none = begin(false);
  assert.deepEqual(sessionsOf(active(rack)).slice(0, 5).map(Y.sessionTitle), ['1. Deadlift in lažji bench · doma', '2. Težek bench · fitnes', '3. Noge · fitnes', '4. Hrbet in biceps · fitnes', '5. OHP, rame in triceps · fitnes']);
  const names = (d, day) => titles(d, 1, 1, day).map(t => t.replace(/ (\d|Test).*/, ''));
  assert.deepEqual([names(rack, 'd1'), names(rack, 'd2'), names(rack, 'd3'), names(rack, 'd4'), names(rack, 'd5')], [['Deadlift', 'Close-grip Bench Press'], ['Bench Press'], ['Hack Squat'], [], ['Overhead Press']]);
  assert.deepEqual([names(none, 'd1'), names(none, 'd5')], [['Deadlift'], ['Overhead Press', 'Close-grip Bench Press']]);
  assert.match(plan(rack, 0).find(e => e.lift === 'bench').desc, /Doma samo v racku z varnostnimi prečkami/);
  assert.match(plan(none, 4).find(e => e.lift === 'bench').desc, /stojalu z varnostnimi prečkami/);
  // The same sets on another day weigh the same.
  assert.equal(titles(rack, 1, 1, 'd1')[1], titles(none, 1, 1, 'd5')[1]);
});

test('no rack: without any bench at home all year, and none beside the test', () => {
  const data = begin(false), S = sessionsOf(active(data)), bench = s => s.ex.some(e => e.lift === 'bench');
  assert.equal(S.filter(s => s.place === 'doma' && bench(s)).length, 0);
  for (const s of S.filter(x => x.ex.some(e => (e.items || []).some(i => i.lift === 'bench' && i.kind === 'test')))) {
    assert.equal(s.day, 'd2');
    assert.equal(S.some(x => x.seq === s.seq && x.day === 'd5' && bench(x)), false, `teden ${s.seq}`);
  }
  for (const s of sessionsOf(active(begin(true)))) for (const e of s.ex) for (const i of e.items || []) if (i.kind === 'test') assert.equal(s.day, { bench: 'd2', ohp: 'd5', deadlift: 'd1', hack: 'd3' }[i.lift]);
});

test('the rack can be changed any time, from the next week on, and what was done stays', () => {
  const data = begin(true), e = active(data);
  run(data, START, 9); // week 1 and two days of week 2
  const before = copy(data.workouts), list = copy(sessionsOf(e).slice(0, 10));
  assert.equal(Y.setRack(data, e, false), 3);
  const has = w => titles(data, 1, w, 'd1').some(t => /Bench/.test(t));
  assert.deepEqual([1, 2, 3, 5].map(has), [true, true, false, false]);
  assert.deepEqual(copy(sessionsOf(e).slice(0, 10)), list);
  Y.setRack(data, e, true); // changed back at once: as if nothing happened
  assert.deepEqual(e.year.settings, { homeRack: true });
  Y.setRack(data, e, false);
  run(data, '2027-01-27', 14);
  Y.setRack(data, e, true);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(has), [true, true, false, false, true, true]);
  assert.deepEqual(data.workouts.slice(0, before.length), before);
  assert.deepEqual(readBackup(JSON.stringify(data)).data.programs.active, copy(e));
});

test('a program without an answer about the rack has no bench at home', () => {
  const data = begin(true);
  delete active(data).year.settings;
  assert.equal(titles(data, 1, 1, 'd1').length, 1);
  Y.setRack(data, active(data), true);
  assert.equal(titles(data, 1, 1, 'd1').length, 2);
});

// ---- accessories -----------------------------------------------------------------------

test('accessories: two sets in the first three weeks, all in week 5, half in the light ones', () => {
  const data = begin(), S = sessionsOf(active(data)), sets = (p, w) => S.filter(s => s.phase === p && s.week === w).flatMap(s => s.ex.filter(e => e.kind !== 'year').map(e => e.sets));
  const full = sets(1, 5);
  assert.equal(full.length, 18);
  for (const w of [1, 2, 3]) assert.ok(sets(1, w).length === 18 && sets(1, w).every(n => n === 2), `teden ${w}`);
  for (const w of [4, 8]) assert.deepEqual(sets(1, w), full.map(n => Math.ceil(n / 2)));
  assert.ok(Math.max(...sets(2, 1)) > 2, 'only in the first phase');
});

test('more sets than the last time are no missed sets', () => {
  const data = begin(), i = at1(data, 1, 3, 'd5'), n = at1(data, 1, 5, 'd5'), name = 'Lateral Raise';
  settle(data, i);
  const e = s => s.ex.find(x => x.name === name), S = sessionsOf(active(data));
  const log = (idx, iso, count, reps) => data.workouts.push({ id: `w${idx}`, dateISO: iso, name: 'x', durationMin: 60, program: { id: active(data).id, idx }, exercises: [{ name, muscle: 'Shoulders', sets: Array.from({ length: count }, () => ({ kg: 10, reps })) }] });
  assert.deepEqual([e(S[i]).sets, e(S[n]).sets], [2, 4]);
  log(i, '2027-02-06', 2, e(S[i]).max);
  const x = sessionPrescription(data, active(data), n, at('2027-02-20')).exercises.find(y => y.name === name);
  assert.ok(x.rows.length === 4 && x.rows.every(r => r.kg > 10), 'all sets at the top: heavier');
  const less = copy(data);
  less.workouts[0].exercises[0].sets.pop();
  const y = sessionPrescription(less, active(less), n, at('2027-02-20')).exercises.find(z => z.name === name);
  assert.ok(y.rows.every(r => r.kg === 10), 'one of two sets left out: the same weight');
});

// ---- a day without a main lift ------------------------------------------------------------

test('the back day has no main lift: it opens, can be shortened, and is saved to the diary', () => {
  const data = begin();
  run(data, START, 4);
  const now = at('2027-01-22'), n = nextFullSession(data, now), { parts } = todayPlan(data, now);
  assert.deepEqual([n.sess.day, n.blocked, parts.length], ['d4', null, 1]);
  const w = { ...workoutForSession(data, n, uid), dateISO: isoDate(now), startedAt: +now };
  data.activeWorkout = w;
  fitRows(data);
  assert.equal(w.exercises.length, 7);
  assert.ok(w.exercises.every(e => e.sets.length === 2 && programRec(data, w, e.name)));
  w.exercises.forEach(e => e.sets.forEach(s => { s.kg = '40'; s.reps = '10'; s.done = true; }));
  const saved = savedWorkout(w, () => true, +now + 3600000);
  commitWorkout(data, w, saved, programShare(data, w, saved).map(p => p.key));
  const last = data.workouts[data.workouts.length - 1];
  assert.deepEqual([last.program.idx, last.exercises.length, last.dateISO], [3, 7, '2027-01-22']);
  assert.match(last.name, /Hrbet in biceps/);
  assert.equal(nextFullSession(data, at('2027-01-23')).sess.day, 'd5');
});

test('shorten: the last accessory first, never the main lift', () => {
  const data = begin(), e = active(data), n = nextFullSession(data, at(START)), w = workoutForSession(data, n, uid), left = () => w.exercises.map(x => x.name);
  const drop = () => { const i = Y.firstToDrop(e, w, () => true); if (i >= 0) w.exercises.splice(i, 1); return i >= 0; };
  assert.deepEqual(left(), ['Deadlift', 'Close-grip Bench Press', 'Pull-ups', 'Plank']);
  drop(); assert.deepEqual(left(), ['Deadlift', 'Close-grip Bench Press', 'Pull-ups']);
  drop(); assert.deepEqual(left(), ['Deadlift', 'Close-grip Bench Press']);
  assert.equal(drop(), false);
  const again = workoutForSession(data, n, uid);
  assert.equal(again.exercises[Y.firstToDrop(e, again, x => x.name !== 'Plank')].name, 'Pull-ups', 'what is begun stays');
});

// ---- days off --------------------------------------------------------------------------------

test('a session too soon after another one: said, never blocked', () => {
  const data = begin();
  run(data, START, 1);
  const e = active(data), t = Y.tooSoon(data, e, 1, at('2027-01-19'));
  assert.deepEqual(t, { from: 'Deadlift in lažji bench', to: 'Težek bench', days: 1, iso: START });
  assert.match(Y.gapText(t.from, t.to, t.days), /vsaj 1 dan premora/);
  assert.equal(Y.tooSoon(data, e, 1, at('2027-01-20')), null);
  assert.equal(nextFullSession(data, at('2027-01-19')).blocked, null);
  run(data, '2027-01-20', 1);
  // Legs on Saturday: the deadlift on Monday has only one day of the two it needs.
  run(data, '2027-01-23', 1);
  settle(data, 5);
  assert.deepEqual([Y.tooSoon(data, e, 5, at('2027-01-25')).from, Y.tooSoon(data, e, 5, at('2027-01-26'))], ['Noge', null]);
});

test('the chosen days: which of them leave too little rest', () => {
  assert.deepEqual([Y.daysFit(Y.SUGGESTED_DAYS), Y.missingGaps(Y.SUGGESTED_DAYS).length], [true, 0]);
  assert.equal(Y.daysFit([0, 1, 2, 3, 4]), false);
  assert.match(Y.missingGaps([0, 1, 2, 3, 4]).join(' '), /Deadlift in lažji bench.*Težek bench/);
  assert.equal(Y.daysFit([0, 2, 4]), true, 'fewer days: it only takes longer');
});

test('every plan keeps the days off it asks for, all year', () => {
  for (const d of [Y.SUGGESTED_DAYS, [0, 2, 4, 5], [1, 3, 5], [0, 1, 2, 3, 4, 5, 6]]) {
    const data = begin(true, d), S = sessionsOf(active(data)), list = comingSessions(data, 'full', at(START), '2029-12-31'), on = {};
    assert.equal(list.length, S.length, d.join());
    for (const x of list) {
      const s = S[x.idx], from = Y.earliest(on, s.day);
      assert.ok(!from || x.iso >= from, `${d.join()}: ${x.iso} ${s.week}${s.day}`);
      on[s.day] = x.iso;
    }
  }
});

// ---- weeks with fewer sessions ------------------------------------------------------------

test('four sessions: the back day goes, three: the main lifts stay', () => {
  const data = begin(), e = active(data), mains = seq => sessionsOf(e).filter(s => s.seq === seq).flatMap(s => s.ex.filter(x => x.kind === 'year').map(x => `${x.lift} ${x.items.map(i => i.id)}`)).sort();
  const full = mains(1);
  assert.deepEqual(Y.weekLength(data, e), { seq: 1, now: 5, full: 5, options: [5, 4, 3] });
  const undo = Y.setWeekLength(data, e, 4);
  assert.equal(days(data, 1), 'd1,d2,d3,d5');
  assert.deepEqual(mains(1), full);
  const back = sessionsOf(e)[3].ex.filter(x => x.kind !== 'year');
  assert.deepEqual([back[0].name, back[0].sets], ['Close-grip Lat Pulldown', 2], 'four sets, two in the first weeks');
  undo();
  assert.equal(days(data, 1), 'd1,d2,d3,d4,d5');
  Y.setWeekLength(data, e, 3);
  assert.equal(days(data, 1), 'd1,d2,d5');
  assert.deepEqual(mains(1), full);
  const main2 = sessionsOf(e)[1].ex.filter(x => x.kind === 'year').map(x => x.lift);
  assert.deepEqual(main2, ['bench', 'hack']);
  assert.deepEqual([days(data, 2), sessionsOf(e).length], ['d1,d2,d3,d4,d5', 234], 'only this week');
  assert.deepEqual(readBackup(JSON.stringify(data)).data.programs.active, copy(e));
  run(data, START, 8);
  assert.deepEqual(done(data), ['01-18 1d1', '01-20 1d2', '01-23 1d5', '01-25 2d1']);
});

test('only what is still ahead can be changed, the workouts keep their sessions', () => {
  const data = begin(), e = active(data);
  run(data, START, 3); // d1, d2
  assert.deepEqual(Y.weekLength(data, e).options, [5, 4], 'the heavy bench day is done without hack squat');
  const names = data.workouts.map(w => sessionsOf(e)[w.program.idx].day);
  Y.setWeekLength(data, e, 4);
  run(data, '2027-01-21', 5);
  assert.deepEqual(data.workouts.map(w => sessionsOf(e)[w.program.idx].day), [...names, 'd3', 'd5', 'd1']);
  const later = begin();
  run(later, START, 5); // also the back day
  assert.equal(Y.weekLength(later, active(later)), null);
  assert.equal(Y.setWeekLength(later, active(later), 4), null);
});

test('a lost day: leaving out the back day is offered only when it helps', () => {
  const data = begin();
  run(data, START, 1);
  assert.equal(lostDay(data, at('2027-01-20')), null, 'all in order');
  assert.equal(lostDay(data, at('2027-01-21')).seq, 1, 'Wednesday was lost');
  const keep = copy(data);
  active(keep).year.asked = { lost: '1' };
  assert.equal(lostDay(keep, at('2027-01-21')), null, 'answered');
  Y.setWeekLength(data, active(data), 4);
  assert.equal(lostDay(data, at('2027-01-21')), null);
  run(data, '2027-01-21', 7);
  assert.deepEqual(done(data).slice(1, 4), ['01-21 1d2', '01-22 1d3', '01-23 1d5']);
});

// ---- a program from before ----------------------------------------------------------------

// A state saved by 1.1.48 to 1.1.50, after `n` sessions of the old days.
function fromBefore(n, planDays = [0, 2, 3, 5], goal = 4) {
  const data = begin(true, planDays), e = active(data);
  for (const k of ['old', 'settings', 'weekGoal']) delete e.year[k];
  data.settings.goalPerWeek = goal;
  const old = Y.yearSessions({ ...e, year: { ...e.year, old: 48 } });
  for (let i = 0; i < n; i++) data.workouts.push({ id: `w${i}`, dateISO: isoDate(addDays(at(START), Math.floor(i / 5) * 7 + i % 5)), name: old[i].name, durationMin: 60, exercises: old[i].ex.map(x => ({ name: x.name, muscle: 'Chest', sets: [{ kg: 50, reps: 5 }] })), program: { id: e.id, idx: i } });
  return { data, old };
}

test('a program from before: the weeks trained keep their days, the next ones get the new ones', () => {
  const { data, old } = fromBefore(7), before = copy(data.workouts), saved = copy(data);
  const now = migrate(copy(data)), e = active(now), all = sessionsOf(e);
  assert.equal(e.year.old, 2);
  assert.deepEqual(now.workouts, before);
  for (const w of now.workouts) assert.deepEqual([all[w.program.idx].name, all[w.program.idx].ex.map(x => x.name)], [old[w.program.idx].name, w.exercises.map(x => x.name)]);
  assert.deepEqual(all.filter(s => s.seq === 2).map(s => s.day), ['o1', 'o2', 'o3', 'o4', 'o5']);
  assert.deepEqual(all.filter(s => s.seq === 3).map(s => s.day), ['d1', 'd2', 'd3', 'd4', 'd5']);
  // Once is enough, and the next step is in the week in progress.
  assert.deepEqual(copy(migrate(copy(now))), copy(now));
  assert.equal(nextFullSession(now, at('2027-01-27')).sess.day, 'o3');
  assert.deepEqual(liftDays(now, 'full'), [0, 2, 3, 4, 5]);
  assert.deepEqual([now.settings.goalPerWeek, e.year.weekGoal], [5, { was: 4, set: 5 }]);
  const r = readBackup(JSON.stringify(saved));
  assert.deepEqual([r.lost, copy(migrate(r.data)).workouts, migrate(r.data).programs.active.year.old], ['', before, 2]);
});

test('not started yet: everything new; other days of the plan stay as they are', () => {
  const fresh = migrate(fromBefore(0).data);
  assert.deepEqual([active(fresh).year.old, days(fresh, 1)], [0, 'd1,d2,d3,d4,d5']);
  const own = migrate(fromBefore(3, [1, 3, 5, 6]).data);
  assert.deepEqual([liftDays(own, 'full'), own.settings.goalPerWeek], [[1, 3, 5, 6], 4]);
  const high = migrate(fromBefore(3, [0, 2, 3, 5], 6).data);
  assert.deepEqual([high.settings.goalPerWeek, active(high).year.weekGoal], [6, undefined]);
});

test('a finished or stopped program from before reads the same', () => {
  const { data, old } = fromBefore(7), e = active(data);
  for (const stopped of [true, undefined]) {
    const x = copy(data);
    x.programs.history = [{ ...copy(e), endISO: '2027-02-01', ...(stopped ? { stopped } : {}) }]; x.programs.active = null;
    const h = migrate(x).programs.history[0];
    assert.equal(h.year.old, stopped ? 2 : 48);
    assert.deepEqual(sessionsOf(h).slice(0, 10).map(s => s.name), old.slice(0, 10).map(s => s.name));
  }
});

test('an open workout of the old days is finished as it was begun', () => {
  const { data, old } = fromBefore(5);
  data.activeWorkout = { ...workoutForSession(data, nextFullSession({ ...data, programs: { ...data.programs, active: { ...active(data), year: { ...active(data).year, old: 48 } } } }, at('2027-01-25')), uid) };
  const now = migrate(data);
  assert.equal(now.activeWorkout.programSession.idx, 5);
  assert.equal(sessionsOf(active(now))[5].name, old[5].name);
  assert.equal(active(now).year.old, 2);
});

// ---- the program waits for its first Monday ---------------------------------------------------

const NOW = at('2027-01-04');
// Someone in the middle of a bench program and a deadlift program.
function busy() {
  const data = empty();
  setOneRm(data, 'bench', 100);
  setOneRm(data, 'deadlift', 160);
  const dl = LIFT_PROGRAMS.find(p => p.lift === 'deadlift').key;
  startLiftProgram(data, dl, 160, { stance: 'conv' }, at('2026-12-21'));
  startProgram(data, 'sheiko', 100, at('2026-12-21'), { weeks: 6, planIdx: 0 });
  setLiftDays(data, 'bench', [1, 4]);
  setLiftDays(data, 'deadlift', [3]);
  weekPlanOf(data).days[2].templateId = 't1';
  data.templates = [{ id: 't1', name: 'Noge', summary: '', exercises: [{ name: 'Leg Press', muscle: 'Quads', sets: 3 }] }];
  data.settings.goalPerWeek = 4;
  return data;
}
const WAIT = { maxes: MAXES, goalKg: GOALS, startISO: START, days: Y.SUGGESTED_DAYS, homeRack: true };

test('a later start changes nothing until its Monday', () => {
  const data = busy(), before = copy(data);
  setWaiting(data, WAIT);
  const { waiting, ...rest } = data.programs;
  assert.deepEqual(copy({ ...data, programs: rest }), { ...before, programs: copy({ ...before.programs }) });
  assert.equal(waiting.startISO, START);
  for (const d of ['2027-01-05', '2027-01-17']) assert.equal(beginWaiting(data, at(d)), false);
  assert.ok(experimentOf(data).active && activeLiftPrograms(data).length === 1);
  assert.deepEqual([replacedByYear(data).stop.map(s => s.kind), replacedByYear(data).keep], [['bench', 'lift'], []]);
  assert.equal(isPristine(data), false);
  assert.deepEqual(readBackup(JSON.stringify(data)).data.programs.waiting, copy(waiting));
});

test('its Monday: the others stop, the plan and the goal follow the program', () => {
  const data = busy();
  setWaiting(data, WAIT);
  data.activeWorkout = { id: 'x', exercises: [] };
  assert.equal(beginWaiting(data, at(START)), false, 'not while a workout is open');
  data.activeWorkout = null;
  assert.equal(beginWaiting(data, at(START)), true);
  assert.deepEqual([experimentOf(data).active, activeLiftPrograms(data).length, waitingYear(data)], [null, 0, null]);
  assert.equal(active(data).startISO, START);
  assert.deepEqual([liftDays(data, 'full'), liftDays(data, 'bench'), liftDays(data, 'deadlift')], [[0, 2, 3, 4, 5], [], []]);
  assert.deepEqual([data.weekPlan.days[2].templateId, data.templates.length], ['t1', 1], 'own templates stay');
  assert.equal(data.settings.goalPerWeek, 5);
  assert.equal(beginWaiting(data, at(START)), false);
  const e = active(data);
  stopFullProgram(data, at('2027-02-01'));
  assert.equal(data.settings.goalPerWeek, 4, 'as it was');
  resumeFullProgram(data, e.id, at('2027-02-08'));
  assert.equal(data.settings.goalPerWeek, 5);
  data.settings.goalPerWeek = 3;
  closeFullProgram(data, at('2027-02-09'));
  assert.equal(data.settings.goalPerWeek, 3, 'changed by the user: stays');
});

test('the app opened later: from the Monday of that week', () => {
  for (const [day, from] of [['2027-01-20', START], ['2027-01-27', '2027-01-25']]) {
    const data = busy();
    setWaiting(data, WAIT);
    beginWaiting(data, at(day));
    assert.equal(active(data).startISO, from);
  }
});

test('a new 1RM set in the meantime counts, otherwise the max that was typed', () => {
  const data = busy();
  setWaiting(data, { ...WAIT, maxes: { ...MAXES, bench: 97.5 } });
  assert.deepEqual(waitingMaxes(data).bench, { kg: 97.5, fresh: false });
  setOneRm(data, 'bench', 105);
  assert.deepEqual(waitingMaxes(data).bench, { kg: 105, fresh: true });
  beginWaiting(data, at(START));
  assert.deepEqual([active(data).year.maxes.bench[0].value, active(data).year.maxes.hack[0].value], [105, 140]);
  const other = busy();
  setWaiting(other, WAIT); dropWaiting(other);
  assert.equal(beginWaiting(other, at(START)), false);
});

test('the plan ahead and the reminders change over on that Monday', () => {
  const data = busy();
  setWaiting(data, WAIT);
  const before = copy(data), list = scheduleAhead(data, NOW, '2027-01-31'), own = planAhead(data, NOW, '2027-01-17');
  assert.deepEqual(list.slice(0, own.length), own);
  const year = list.filter(d => d.items.some(i => i.kind === 'full')).map(d => d.iso);
  assert.deepEqual(year, ['18', '20', '21', '22', '23', '25', '27', '28', '29', '30'].map(d => `2027-01-${d}`));
  assert.ok(list.filter(d => d.iso >= START).every(d => d.items.every(i => i.kind !== 'bench' && i.lift !== 'deadlift')));
  assert.deepEqual(copy(data), before, 'only looked at');
  assert.deepEqual(trainingNeedOn(data, at(START)), { urgent: true, reason: 'Na vrsti: Deadlift in lažji bench' });
  assert.equal(trainingNeedOn(data, at('2027-01-19')), null);
});

test('reminders: on the days of the program, with the name of the session', () => {
  const data = begin();
  data.settings.goalPerWeek = 5;
  // Nothing done yet: the first session waits on every planned day.
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].filter(i => trainingNeed(data, addDays(at(START), i))), [0, 2, 3, 4, 5]);
  assert.equal(trainingNeed(data, at('2027-01-20')).reason, 'Na vrsti: Deadlift in lažji bench');
  run(data, START, 1);
  assert.equal(trainingNeed(data, at(START)), null, 'done today');
  assert.equal(trainingNeed(data, at('2027-01-19')), null, 'a day off');
  const list = planNotifications(data, at('2027-01-19', 8)).filter(n => /trening$/.test(n.title));
  assert.deepEqual([isoDate(list[0].at), list[0].body, list[0].title], ['2027-01-20', 'Na vrsti: Težek bench.', 'Danes je dan za trening']);
});

test('beginning at once does the same as a start that has waited', () => {
  const a = busy(), b = busy();
  beginYear(a, WAIT, at(START));
  setWaiting(b, WAIT); beginWaiting(b, at(START));
  const clean = d => { const x = copy(d); delete x.programs.active.id; return [x.programs, x.weekPlan, x.settings]; };
  assert.deepEqual(clean(a), clean(b));
});

test('import: a start that is damaged is left out and named, the rest stays', () => {
  const data = busy();
  setWaiting(data, WAIT);
  for (const harm of [w => { w.maxes.bench = 'x'; }, w => { w.startISO = 'danes'; }, w => { w.days = 'pon'; }, w => { delete w.goalKg; }]) {
    const bad = copy(data); harm(bad.programs.waiting);
    const r = readBackup(JSON.stringify(bad));
    assert.ok(!r.data.programs.waiting);
    assert.ok(r.data.experiment.active);
  }
  const year = begin();
  Y.setWeekLength(year, active(year), 4);
  for (const harm of [y => { y.old = 'vse'; }, y => { y.short = { x: 9 }; }, y => { y.settings = 'da'; }]) {
    const bad = copy(year); harm(active(bad).year);
    const r = readBackup(JSON.stringify(bad)), e = r.data.programs.active;
    assert.ok(e && Y.yearSessions(e).length > 190, 'the program still reads');
  }
});

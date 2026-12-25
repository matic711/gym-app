import { test } from 'node:test';
import assert from 'node:assert/strict';
import { store, emptyData, migrate } from '../www/js/state.js';
import { recommend, progressionSets } from '../www/js/progression.js';
import { elapsedMs, repsText, savedWorkout } from '../www/js/activeWorkout.js';
import { restLeftMs, resumeRest, stopRest, startRest } from '../www/js/restTimer.js';
import { nextTemplate, templateMinutes, templateOf } from '../www/js/templates.js';
import { startProgram, makePlan, acceptPlan, planStatus, experimentOf } from '../www/js/experiment.js';
import { LIFT_PROGRAMS, startLiftProgram, liftProgramsOf, liftPrescription } from '../www/js/liftPrograms.js';
import { buildReport } from '../www/js/reports.js';
import { planNotifications } from '../www/js/notifications.js';
import { statsChanged } from '../www/js/stats.js';
import { daysAgo, recentFirst } from '../www/js/util.js';

const NOW = new Date(2026, 11, 18, 18);
const fresh = () => migrate(emptyData());
const ex = (name, ...sets) => ({ name, muscle: '', sets: sets.map(([kg, reps]) => ({ kg, reps, done: true })) });
const wk = (dateISO, exercises, extra = {}) => ({ id: dateISO + Math.random(), dateISO, name: 'Trening', durationMin: 60, exercises, ...extra });
const bench = (...days) => {
  const d = fresh();
  d.settings.progression = { 'bench press': { dp: true, sets: 3, min: 6, max: 8, rangeLocked: true } };
  days.forEach((sets, i) => d.workouts.push(wk(`2026-12-${String(3 + i * 4).padStart(2, '0')}`, [ex('Bench Press', ...sets)])));
  statsChanged();
  return recommend(d, 'Bench Press', NOW);
};

test('težka enojka malo nad delovno težo ne postane delovna teža', () => {
  const base = [[100, 8], [100, 8], [100, 7]];
  const r = bench(base, [[102.5, 1], [100, 8], [100, 8]]);
  assert.equal(r.kg, 100);
  assert.equal(r.reps.length, 3);
  assert.equal(bench(base, [[102.5, 1], [100, 8], [100, 8], [100, 8]]).kg, 102.5); // all sets at the top: now it goes up
  assert.equal(bench(base, [[102.5, 2], [100, 8], [100, 7]]).kg, 100);
});

test('serija, ki ni uspela, ostane delovna teža', () => {
  const rule = { min: 6, max: 8 };
  const top = sets => progressionSets({ sets: sets.map(([kg, reps]) => ({ kg, reps, done: true })) }, rule, 70).top;
  assert.equal(top([[72.5, 2]]), 72.5);
  assert.equal(top([[72.5, 2], [70, 6]]), 72.5);
  assert.equal(top([[72.5, 3], [72.5, 2], [70, 6], [70, 6]]), 72.5);
  assert.equal(top([[72.5, 1], [70, 4]]), 72.5); // the usual weight didn't go either
  assert.equal(top([[72.5, 1], [70, 6]]), 70);
});

test('počitek in ura treninga, ko se ura telefona premakne nazaj', () => {
  const now = Date.now();
  store.data.activeWorkout = { id: 'a', name: '', startedAt: now, exercises: [] };
  try {
    startRest(90);
    store.data.activeWorkout.rest.until += 3600000;
    assert.ok(restLeftMs() <= 90000);
    resumeRest();
    assert.ok(store.data.activeWorkout.rest.until <= Date.now() + 90000);
  } finally { stopRest(); store.data.activeWorkout = null; } // also stops its timer
  const m = 60000, set = at => ({ kg: 100, reps: 5, done: true, doneAt: at });
  // began at 18:00, half an hour in the clock went back an hour, finished 55 min after the start
  const w = { id: 'b', name: 'x', startedAt: now, exercises: [{ name: 'Squat', sets: [set(now + 10 * m), set(now + 30 * m), set(now - 20 * m), set(now - 8 * m)] }] };
  assert.equal(elapsedMs(w, now - 5 * m), 50 * m);
  assert.equal(savedWorkout(w, () => false, now - 5 * m).durationMin, 50);
  assert.equal(elapsedMs({ startedAt: now, exercises: [] }, now + 5 * m), 5 * m);
  assert.equal(elapsedMs({ startedAt: now, exercises: [] }, now - 5 * m), 0);
});

test('serija do odpovedi: »čim več«, ne ocena ponovitev', () => {
  assert.equal(repsText({ reps: 5, amrap: true }), '5+');
  assert.equal(repsText({ reps: 7, label: 'AMAP' }), 'čim več');
  assert.equal(repsText({ reps: 8 }), '8');
  // Programs mark such sets in one of two ways; none of them shows a bare number.
  let n = 0;
  for (const p of LIFT_PROGRAMS) {
    const d = fresh();
    startLiftProgram(d, p.key, 100, {}, NOW);
    p.build().forEach((s, i) => liftPrescription(d, liftProgramsOf(d).active[p.lift], i).exercises.flatMap(e => e.rows).filter(r => /AMAP|odpovedi/.test(r.label)).forEach(r => { n++; assert.match(repsText(r), /^čim več$|\+$|^AMAP − 2$/, `${p.key} ${i} ${r.label}`); }));
  }
  assert.ok(n > 50);
});

test('naslednja predloga sledi zadnji opravljeni', () => {
  const d = fresh();
  const t = (id, name, ...names) => ({ id, name, exercises: names.map(n => ({ name: n, muscle: '' })) });
  d.templates = [t('a', 'Push', 'Bench Press', 'Overhead Press', 'Dip'), t('b', 'Pull', 'Barbell Row', 'Pull-ups'), t('c', 'Noge', 'Squat', 'Leg Curl', 'Calf Raise')];
  assert.equal(nextTemplate(d).id, 'a');
  d.workouts = [wk('2026-12-14', [ex('Bench Press', [100, 5]), ex('Dip', [0, 8])], { durationMin: 80 }), wk('2026-12-12', [ex('Squat', [140, 5])])];
  assert.equal(nextTemplate(d).id, 'b');
  d.workouts.push(wk('2026-12-15', [ex('Squat', [140, 5]), ex('Leg Curl', [40, 10])]));
  assert.equal(nextTemplate(d).id, 'a'); // after the last one the first again
  d.workouts.push(wk('2026-12-16', [ex('Running', [0, 1])])); // from no template
  assert.equal(nextTemplate(d).id, 'a');
  assert.equal(templateOf(d.templates, d.workouts[3]), null);
  assert.equal(templateMinutes(d, d.templates[0]), 80);          // what it took
  assert.equal(templateMinutes({ ...d, settings: { defaultRestSec: 180 } }, d.templates[1]), 25); // 6 sets
  assert.equal(nextTemplate({ ...d, templates: [] }), null);
  assert.deepEqual(recentFirst([{ dateISO: '2026-01-01', n: 1 }, { dateISO: '2026-01-02', n: 2 }, { dateISO: '2026-01-02', n: 3 }]).map(w => w.n), [3, 2, 1]);
});

test('načrt pove datum, ko se res konča', () => {
  const d = fresh();
  experimentOf(d).oneRm = 100;
  for (const day of [new Date(2026, 9, 5), new Date(2026, 11, 21), new Date(2027, 5, 7)]) {
    const p = makePlan(d, day);
    assert.equal(p.endISO, p.items[2].endISO);
  }
  assert.equal(makePlan(d, new Date(2026, 11, 21)).endISO, '2027-04-25');
  acceptPlan(d, new Date(2026, 11, 21));
  experimentOf(d).plan.endISO = '2027-03-31'; // accepted in an older version
  assert.equal(planStatus(d).items[2].endISO, '2027-04-25');
});

test('števila in besedila', () => {
  assert.equal(daysAgo(2), 'pred 2 dnevoma');
  assert.equal(daysAgo(5), 'pred 5 dnevi');
  const d = fresh();
  const names = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Barbell Row'];
  for (const n of [1, 2, 3, 5]) {
    d.workouts = [wk('2026-11-24', names.map(x => ex(x, [50, 5]))), wk('2026-12-01', names.map(x => ex(x, [50, 5]))), wk('2026-12-08', names.map((x, i) => ex(x, [i < n ? 60 : 50, 5])))];
    statsChanged();
    const r = buildReport(d, 'week', new Date(2026, 11, 8), NOW);
    const text = [...r.summary, ...r.insights.map(i => i.text)].join(' ');
    assert.equal(r.records.length, n);
    const want = { 1: 'Nov rekord: ', 2: '2 nova rekorda: ', 3: '3 novi rekordi: ', 5: '5 novih rekordov: ' }[n];
    assert.equal(text.split(want).length - 1, 2, text);
    assert.doesNotMatch(text, /\bsi\b|cut/);
  }
  for (const n of planNotifications(d, NOW)) assert.doesNotMatch(n.title + n.body, /\bsi (spal|vpisal)|nisi/);
});

test('poln prostor: podatki so shranjeni, za izgubljeno dnevno kopijo se izve', () => {
  localStorage.clear();
  store.data = migrate({ ...emptyData(), workouts: [wk('2026-12-01', [ex('Squat', ...Array(200).fill([100, 5]))])] });
  let told = 0;
  store.onNoCopy = () => told++;
  assert.ok(store.save());
  assert.equal(store.noCopy, false);
  localStorage.limit = JSON.stringify(store.data).length * 1.5;
  store.data.workouts[0].name = 'Dolg trening z daljšim imenom';
  assert.ok(store.save()); assert.ok(store.save());
  assert.equal(store.saveError, null);
  assert.equal(store.noCopy, true);
  assert.equal(told, 1);
  assert.match(localStorage.getItem('gymapp:v1'), /daljšim imenom/);
  localStorage.limit = Infinity;
  assert.ok(store.save());
  assert.equal(store.noCopy, false);
  store.onNoCopy = null;
  localStorage.clear();
});

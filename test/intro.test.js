import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { store, migrate, needsIntro, emptyData, defaultSettings } from '../www/js/state.js';
import { applyIntro } from '../www/js/screens/uvod.js';
import { planNotifications } from '../www/js/notifications.js';
import { needsMorningCheckin } from '../www/js/reminders.js';
import { pendingReport } from '../www/js/reports.js';
import { readBackup } from '../www/js/importData.js';
import { restoreBackup } from '../www/js/restore.js';
import { person, copy } from './support/person.js';

const base = person(3);
const MORNING = new Date(2026, 11, 21, 6, 0), SUNDAY = new Date(2026, 11, 20, 20, 0);
const start = () => new store.constructor();
const answers = { name: ' Test ', goal: 3, time: '06:45', weight: true, sleep: true, mood: false, food: false, morning: false, alarm: false, lock: false, training: false, reports: false };
const intro = change => { const d = start().data; applyIntro(d, { ...answers, ...change }); return d; };
beforeEach(() => localStorage.clear());

test('nova namestitev: uvod, brez obvestil, zaklepa in poročil', () => {
  const d = start().data;
  assert.ok(needsIntro(d));
  assert.deepEqual(planNotifications(d, MORNING), []);
  d.wellness['2026-12-19'] = { weight: 80 };
  assert.equal(needsMorningCheckin(d, MORNING), false);
  assert.equal(pendingReport(d, SUNDAY), null);
});

test('uvod je ob naslednjem zagonu še tu, dokler ni odgovora', () => {
  start();
  const again = start();
  assert.ok(needsIntro(again.data));
  applyIntro(again.data, answers);
  again.save();
  assert.equal(needsIntro(start().data), false);
});

test('uvod nikoli ne prekrije podatkov', () => {
  assert.equal(needsIntro(base), false);
  assert.equal(needsIntro(migrate({ workouts: [] })), false); // an app in use, still empty
  assert.equal(needsIntro({ ...copy(base), meta: { intro: true } }), false);
});

test('dosedanji uporabniki: manjkajoče nastavitve ostanejo, kot so bile', () => {
  const { toggles } = migrate({ workouts: [], settings: { toggles: { trackWaist: true } } }).settings;
  assert.deepEqual(toggles, { ...defaultSettings().toggles, trackWaist: true });
  for (const k of ['remindMorning', 'morningAlarm', 'morningGate', 'remindTraining', 'reportWeekly', 'reportMonthly']) assert.equal(toggles[k], true, k);
  const mine = copy(base);
  mine.settings.toggles.morningAlarm = false;
  assert.deepEqual(migrate(copy(mine)).settings.toggles, mine.settings.toggles);
});

test('odgovori v uvodu: nič, trening, poročila, jutranji vpis z alarmom', () => {
  assert.deepEqual(planNotifications(intro({}), MORNING), []);
  const { settings } = intro({});
  assert.deepEqual([settings.userName, settings.goalPerWeek, settings.toggles.trackSleep, settings.toggles.trackStress], ['Test', 3, true, false]);

  const titles = d => [...new Set(planNotifications(d, MORNING).map(n => n.title))];
  assert.deepEqual(titles(intro({ training: true })), ['Čas je za trening', 'Danes je dan za trening']);
  assert.deepEqual(titles(intro({ reports: true })), ['Tedensko poročilo']);

  const quiet = planNotifications(intro({ morning: true }), MORNING), loud = planNotifications(intro({ morning: true, alarm: true, lock: true }), MORNING);
  assert.ok(quiet.length && quiet.every(n => !n.alarm));
  assert.equal(+quiet[0].at, +new Date(2026, 11, 21, 6, 45));
  assert.ok(loud[0].alarm);
});

test('alarm in zaklep brez jutranjega vpisa ali meritev nista vklopljena', () => {
  for (const change of [{ alarm: true, lock: true }, { morning: true, alarm: true, lock: true, weight: false, sleep: false }]) {
    const t = intro(change).settings.toggles;
    assert.deepEqual([t.remindMorning, t.morningAlarm, t.morningGate], [false, false, false]);
  }
});

test('obnovitev namesto uvoda: nastavitve iz kopije, tudi če je v njej še uvod', async () => {
  store.data = start().data;
  const file = copy(base);
  file.meta.intro = true;
  file.workouts = [];
  const { data, files } = readBackup(JSON.stringify(file));
  assert.equal(data.meta.intro, undefined);
  await restoreBackup(data, files);
  assert.equal(needsIntro(store.data), false);
  assert.equal(store.data.settings.toggles.morningAlarm, true);
});

test('Izbriši vse: aplikacija je spet nova', () => {
  store.data = copy(base);
  store.reset();
  assert.ok(needsIntro(store.data));
  assert.deepEqual(planNotifications(store.data, MORNING), []);
  assert.deepEqual(copy(store.data), copy(emptyData()));
});

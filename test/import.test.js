import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readBackup, safeId } from '../www/js/importData.js';
import { migrate } from '../www/js/state.js';
import { person, copy } from './support/person.js';

const base = person();
const B64 = '/9j/4AAQSkZJRg==';
const read = d => readBackup(JSON.stringify(d));
const change = fn => { const d = copy(base); fn(d); return read(d); };

test('dobra kopija ostane do zapisa enaka', () => {
  const r = read({ ...copy(base), photoFiles: { fa1: B64, fa2: B64 } });
  assert.equal(r.error, undefined);
  assert.equal(r.lost, '');
  assert.deepEqual(r.data, copy(base));
  assert.deepEqual(r.files, { fa1: B64, fa2: B64 });
});

test('trening v teku se ohrani', () => {
  const w = { id: 'aw', name: 'Teče', startedAt: 1766000000000, programSession: null, liftSessions: [{ lift: 'deadlift', id: 'lp1', idx: 3 }], rest: { until: 1766000100000, total: 90, next: 'Squat' },
    exercises: [{ name: 'Squat', muscle: 'Quads', ss: 'g1', setsWanted: 3, sets: [{ kg: '142,5', reps: '5', done: true, doneAt: 1766000050000, rpe: 8 }, { kg: '', reps: '', done: false }] }] };
  const r = change(d => { d.activeWorkout = w; });
  delete w.programSession;
  assert.equal(r.lost, '');
  assert.deepEqual(r.data.activeWorkout, w);
});

test('kar ni kopija te aplikacije, se zavrne', () => {
  for (const t of ['', 'abc', '{"workouts":[{"id"', '{"a":1}', '[]', 'null', '"type","date"', '{"workouts":[]}', '{"workouts":{},"settings":{}}', '{"workouts":[],"settings":[]}']) {
    assert.match(readBackup(t).error || '', /ni bilo mogoče prebrati/, t);
  }
});

test('poškodovani zapisi se izpustijo in preštejejo', () => {
  const n = base.workouts.length;
  let r = change(d => { d.workouts.push(null, { id: 'a' }, { id: 'b', dateISO: '2026-02-31', name: 'x', exercises: [] }, { id: 'c', dateISO: '2026-02-01', name: 'x' }); });
  assert.equal(r.data.workouts.length, n);
  assert.equal(r.lost, '4 treningi');
  r = change(d => { d.workouts[0].exercises.push({ name: 'Brez serij' }); d.workouts[0].exercises[0].sets.push({ kg: 'abc', reps: 5 }, null); d.wellness.jutri = {}; d.templates.push(null); });
  assert.equal(r.lost, '1 vaja, 2 seriji, 1 jutranji vpis, 1 predloga');
  assert.equal(change(d => { d.wellness = 'abc'; d.templates = { a: 1 }; }).lost, '1 jutranji vpis, 1 predloga');
  assert.match(change(d => { d.workouts = [null, 1]; }).error, /nobenega berljivega treninga/);
});

test('popravljivo se popravi', () => {
  const r = change(d => {
    d.workouts[0].exercises[0].sets[0] = { kg: '102,5', reps: '5', done: true };
    d.settings.accent = 'red;background:url(x)'; d.settings.plates = 'x'; d.settings.toggles = null; d.settings.loadStep = -1; d.settings.morningTime = '99:99'; d.settings.goalWeightKg = '85';
    d.nutrition.log[Object.keys(d.nutrition.log)[0]][0].meal = 'x';
  });
  assert.equal(r.lost, '');
  assert.deepEqual(r.data.workouts[0].exercises[0].sets[0], { kg: 102.5, reps: 5, done: true });
  const s = r.data.settings;
  assert.deepEqual([s.accent, s.plates[0], typeof s.toggles, s.loadStep, s.morningTime, s.goalWeightKg], ['#1F63E8', 25, 'object', 2.5, '07:30', 85]);
  assert.equal(Object.values(r.data.nutrition.log)[0][0].meal, 'snack');
});

test('manjkajoči ali napačni deli se nadomestijo', () => {
  for (const key of ['wellness', 'templates', 'meta', 'nutrition', 'programs', 'liftPrograms', 'experiment', 'weekPlan', 'photos', 'wellnessSkips', 'activeWorkout']) {
    for (const v of [undefined, null, 'abc', 7, [], {}, [null], { active: 5, history: 3 }, { days: [1, 2, 3, 4, 5, 6, 7] }]) {
      const r = change(d => { if (v === undefined) delete d[key]; else d[key] = v; });
      assert.equal(r.error, undefined, `${key} = ${JSON.stringify(v)}: ${r.error}`);
      assert.equal(r.data.workouts.length, base.workouts.length);
      migrate(copy(r.data));
    }
  }
});

test('neznan program ne podre uvoza', () => {
  const r = change(d => { d.programs.active = { id: 'x', key: 'ne-obstaja', startISO: '2026-12-01', oneRm: { bench: 100 } }; d.liftPrograms.active.squat = { id: 'y', key: 'ne-obstaja', lift: 'squat', startISO: '2026-12-01', oneRm: 100 }; });
  assert.equal(r.error, undefined);
  assert.equal(r.data.workouts.length, base.workouts.length);
});

test('id-ji so varni in se ujemajo med zapisi', () => {
  const evil = '"><img src=x onerror=alert(1)>', path = '../../../databases/x';
  const r = readBackup(JSON.stringify({ ...copy(base), templates: [{ ...base.templates[0], id: evil }], weekPlan: { days: base.weekPlan.days.map(() => ({ templateId: evil, lifts: [evil, 'bench'] })) },
    photos: [{ id: path, dateISO: '2026-12-01', pose: evil, w: '3"', h: 4, at: 1 }], photoFiles: { [path]: B64, tuja: B64, fa1: '<svg>' } }));
  const id = r.data.templates[0].id;
  assert.match(id, /^[\w.:-]+$/);
  assert.equal(r.data.weekPlan.days[0].templateId, id);
  assert.deepEqual(r.data.weekPlan.days[0].lifts, ['bench']);
  assert.deepEqual(Object.keys(r.files), [r.data.photos[0].id]);
  assert.ok(!/[/\\]|\.\./.test(r.data.photos[0].id));
  assert.deepEqual([r.data.photos[0].pose, r.data.photos[0].w], ['other', 3]);
  assert.equal(safeId('code:123'), 'code:123');
});

test('__proto__ iz datoteke se ne upošteva', () => {
  const r = readBackup(JSON.stringify(base).replace('{', '{"__proto__":{"zlo":1},'));
  assert.equal(r.error, undefined);
  assert.equal(r.data.zlo, undefined);
  assert.equal({}.zlo, undefined);
});

test('naključno pokvarjene datoteke: uvoz jih popravi ali zavrne, nikoli ne odpove', () => {
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const small = person(4), junk = [null, undefined, '', 'abc', -1, 1e9, 0, [], {}, [null], true, '2026-13-45', { id: 5 }, NaN];
  for (let i = 0; i < 400; i++) {
    const d = copy(small);
    for (let k = 0; k < 3; k++) {
      let at = d;
      for (let depth = rnd(7); depth > 0; depth--) {
        const next = Object.values(at).filter(v => v && typeof v === 'object' && Object.keys(v).length);
        if (!next.length) break;
        at = next[rnd(next.length)];
      }
      const keys = Object.keys(at);
      const bad = junk[rnd(junk.length)];
      at[keys[rnd(keys.length)]] = bad && typeof bad === 'object' ? copy(bad) : bad;
    }
    const text = JSON.stringify(d);
    const r = readBackup(text);
    if (r.error) continue;
    assert.equal(readBackup(JSON.stringify(r.data)).lost, '', 'popravljeni podatki so že v redu');
  }
});

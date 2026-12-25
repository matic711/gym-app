import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { store, migrate, emptyData } from '../www/js/state.js';
import { restoreBackup, undoRestore, undoInfo, expireUndo, forgetAllUndo } from '../www/js/restore.js';
import { exportBackup, runAutoBackup } from '../www/js/backup.js';
import { countMissing } from '../www/js/photos.js';
import { files, state } from './support/filesystem.js';
import { person, copy } from './support/person.js';

const base = person(3), other = migrate({ ...emptyData(), workouts: [copy(base.workouts[0])], photos: [{ id: 'nova', dateISO: '2026-12-01', pose: 'front', w: 3, h: 4, at: 1 }] });
const B64 = '/9j/4AAQSkZJRg==', DAY = 86400000, NOW = Date.UTC(2026, 11, 20);
const photos = () => [...files.keys()].filter(k => /slike/.test(k)).map(k => k.replace(/.*\//, '')).sort();
beforeEach(() => {
  localStorage.clear(); files.clear(); state.failWrites = state.cutWrites = false;
  store.data = copy(base); store.save();
  for (const p of base.photos) files.set(`DATA/slike/${p.id}.jpg`, B64);
});

test('zamenjava in razveljavitev vrneta natanko prejšnje podatke in slike', async () => {
  const r = await restoreBackup(copy(other), { nova: B64 }, { now: NOW });
  assert.deepEqual([r.photos, r.undo, r.photoError], [1, true, null]);
  assert.equal(store.data.workouts.length, 1);
  assert.deepEqual(photos(), ['fa1.jpg', 'fa2.jpg', 'nova.jpg']);
  await undoRestore();
  assert.deepEqual(copy(store.data), copy(base));
  assert.deepEqual(photos(), ['fa1.jpg', 'fa2.jpg']);
  assert.equal(undoInfo(), null);
  assert.equal(JSON.parse(localStorage.getItem('gymapp:v1')).workouts.length, base.workouts.length);
});

test('več zamenjav zapored: vrnejo se po vrsti, ostanejo največ tri', async () => {
  for (let i = 1; i <= 5; i++) await restoreBackup({ ...copy(other), workouts: Array.from({ length: i }, () => copy(base.workouts[0])) }, null, { now: NOW + i });
  assert.equal([...files.keys()].filter(k => /pred-obnovitvijo/.test(k)).length, 3);
  await undoRestore();
  assert.equal(store.data.workouts.length, 4);
  await undoRestore();
  assert.equal(store.data.workouts.length, 3);
});

test('če trenutnih podatkov ni mogoče shraniti na stran, se nič ne zamenja', async () => {
  state.failWrites = true;
  await assert.rejects(restoreBackup(copy(other), null, { now: NOW }), e => e.code === 'undo');
  assert.deepEqual(copy(store.data), copy(base));
  const r = await restoreBackup(copy(other), null, { now: NOW, force: true });
  assert.equal(r.undo, false);
  assert.equal(store.data.workouts.length, 1);
});

test('napol zapisana kopija se zazna in ne ostane v aplikaciji', async () => {
  state.cutWrites = true;
  await assert.rejects(restoreBackup(copy(other), null, { now: NOW }), e => e.code === 'undo');
  assert.deepEqual(copy(store.data), copy(base));
  assert.equal(undoInfo(), null);
  assert.equal([...files.keys()].filter(k => /pred-obnovitvijo/.test(k)).length, 0);
});

test('prevelika kopija: vse ostane, kot je bilo', async () => {
  localStorage.limit = 2 * JSON.stringify(base).length + 2000;
  await assert.rejects(restoreBackup({ ...copy(other), meta: { junk: 'x'.repeat(localStorage.limit) } }, null, { now: NOW }), /ni dovolj prostora/);
  assert.deepEqual(copy(store.data), copy(base));
  assert.equal(JSON.parse(localStorage.getItem('gymapp:v1')).workouts.length, base.workouts.length);
  assert.equal(undoInfo(), null);
  assert.deepEqual(photos(), ['fa1.jpg', 'fa2.jpg']);
});

test('po 30 dneh se stara kopija in njene slike odstranijo', async () => {
  await restoreBackup(copy(other), { nova: B64 }, { now: NOW });
  await expireUndo(NOW + 29 * DAY);
  assert.ok(undoInfo());
  await expireUndo(NOW + 31 * DAY);
  assert.equal(undoInfo(), null);
  assert.deepEqual(photos(), ['nova.jpg']);
});

test('brisanje vsega odstrani tudi kopije', async () => {
  await restoreBackup(copy(other), { nova: B64 }, { now: NOW });
  store.reset();
  await forgetAllUndo();
  assert.equal([...files.keys()].filter(k => /pred-obnovitvijo/.test(k)).length, 0);
});

test('seznam samodejnih kopij ostane od tega telefona', async () => {
  const mine = [{ path: 'Gym aplikacija/a.json', dir: 'DOCUMENTS', at: 1 }];
  store.data.meta.autoBackups = copy(mine);
  await restoreBackup({ ...copy(other), meta: { autoBackups: [{ path: 'DCIM/slika.jpg', dir: 'EXTERNAL', at: 1 }], autoBackupPlace: 'x' } }, null, { now: NOW });
  assert.deepEqual(store.data.meta.autoBackups, mine);
  assert.equal(store.data.meta.autoBackupPlace, undefined);
});

test('tedenska kopija: enkrat na teden, zadnje štiri', async () => {
  const fs = { writeFile: async o => { files.set(`${o.directory}/${o.path}`, o.data); }, deleteFile: async o => { files.delete(`${o.directory}/${o.path}`); } };
  let made = 0;
  for (let i = 0; i < 50; i++) if (await runAutoBackup(store, { fs, native: true, now: new Date(NOW + i * DAY) })) made++;
  assert.equal(made, 8);
  const kept = [...files.keys()].filter(k => /gym-kopija-/.test(k));
  assert.equal(kept.length, 4);
  assert.equal(JSON.parse(files.get(kept[3])).workouts.length, base.workouts.length);
});

test('kopija pove, katerih slik v njej ni', async () => {
  files.delete('DATA/slike/fa1.jpg');
  const said = [], blobs = [];
  globalThis.alert = t => said.push(t);
  globalThis.document = { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } };
  const make = URL.createObjectURL;
  URL.createObjectURL = b => { blobs.push(b); return 'blob:x'; };
  try { await exportBackup(store.data); } finally { URL.createObjectURL = make; delete globalThis.document; delete globalThis.alert; }
  assert.match(said.join(), /manjka 1 slika od 2/);
  const saved = JSON.parse(await blobs[0].text());
  assert.deepEqual(Object.keys(saved.photoFiles), ['fa2']);
  assert.equal(saved.workouts.length, base.workouts.length);
  assert.equal(await countMissing(saved, saved.photoFiles), 1);
});

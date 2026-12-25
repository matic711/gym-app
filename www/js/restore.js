// Replacing the app's data with a backup file, and taking that back. Before
// anything is replaced, the current data is written to a file in the app's own
// storage; "Razveljavi obnovitev" in Nastavitve brings it back for a month. The
// last three are kept, so that trying several files in a row loses nothing.
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { store, migrate, isPristine } from './state.js';
import { photoList, restorePhotoFiles, removePhotoFiles } from './photos.js';
import { fromIso, fmtDate, plural } from './util.js';

const UNDO_KEY = 'gymapp:v1:undo'; // [{ at, about }], oldest first; one file each
const KEEP = 3, KEEP_MS = 30 * 86400000;
const fileOf = u => ({ path: `pred-obnovitvijo-${u.at}.json`, directory: Directory.Data, encoding: Encoding.UTF8 });

// "12 treningov, zadnji 14. december 2026, trening v teku, 3 slike"
export function aboutData(d) {
  const out = [plural(d.workouts.length, ['trening', 'treninga', 'treningi', 'treningov'])];
  const last = d.workouts.map(w => w.dateISO).sort().pop();
  if (last) out.push(`zadnji ${fmtDate(fromIso(last))} ${last.slice(0, 4)}`);
  if (d.activeWorkout) out.push('trening v teku');
  const days = Object.keys(d.wellness || {}).length, photos = (d.photos || []).length;
  const food = Object.keys((d.nutrition && d.nutrition.log) || {}).length;
  if (days) out.push(plural(days, ['jutranji vpis', 'jutranja vpisa', 'jutranji vpisi', 'jutranjih vpisov']));
  if (food) out.push(`prehrana za ${plural(food, ['dan', 'dneva', 'dni', 'dni'])}`);
  if (photos) out.push(plural(photos, ['slika', 'sliki', 'slike', 'slik']));
  return out.join(', ');
}

function list() {
  try {
    const l = JSON.parse(localStorage.getItem(UNDO_KEY));
    return Array.isArray(l) ? l.filter(u => u && u.at > 0) : [];
  } catch (e) { return []; }
}
function setList(l) {
  if (l.length) localStorage.setItem(UNDO_KEY, JSON.stringify(l)); else localStorage.removeItem(UNDO_KEY);
}
async function read(u) {
  const r = await Filesystem.readFile(fileOf(u));
  return JSON.parse(typeof r.data === 'string' ? r.data : await r.data.text());
}

// What the next "Razveljavi" brings back: { at, about } or null.
export const undoInfo = () => list().pop() || null;

// Removes the images of data that is gone for good, unless something else still uses them.
async function removeLeftovers(gone) {
  const used = new Set(photoList(store.data).map(p => p.id));
  for (const u of list()) {
    try { for (const p of photoList(await read(u))) used.add(p.id); } catch (e) { return; } // unknown: keep them
  }
  await removePhotoFiles(photoList(gone).map(p => p.id).filter(id => !used.has(id)));
}

async function forget(u) {
  setList(list().filter(x => x.at !== u.at));
  try { await removeLeftovers(await read(u)); } catch (e) { /* the file is gone already */ }
  try { await Filesystem.deleteFile(fileOf(u)); } catch (e) { /* already gone */ }
}
export async function expireUndo(now = Date.now()) {
  for (const u of list()) if (now - u.at > KEEP_MS) await forget(u);
}
export async function forgetAllUndo() { for (const u of list()) await forget(u); }

// Writes the current data aside and checks that it can be read back.
async function keepCurrent(now) {
  const u = { at: now, about: aboutData(store.data) };
  try {
    await Filesystem.writeFile({ ...fileOf(u), data: JSON.stringify(store.data) });
    const back = await read(u);
    if (back.workouts.length !== store.data.workouts.length) throw new Error('kopija trenutnih podatkov ni popolna');
    setList([...list(), u]);
    return u;
  } catch (e) {
    try { await Filesystem.deleteFile(fileOf(u)); } catch (x) { /* nothing was written */ }
    throw e;
  }
}

// These describe this phone and the copies on it, not the data.
function keepDevice(data, from) {
  data.meta = data.meta || {};
  for (const k of ['autoBackups', 'autoBackupPlace', 'autoBackupError']) {
    if (from.meta && from.meta[k] !== undefined) data.meta[k] = from.meta[k]; else delete data.meta[k];
  }
  data.settings.lastAutoBackupAt = from.settings.lastAutoBackupAt || null;
  return data;
}

function replaceWith(data) {
  const old = store.data;
  store.data = keepDevice(data, old);
  if (store.persist(store.data)) return;
  // Too big for the storage: everything stays as it was.
  store.data = old;
  store.persist(old);
  throw new Error('V aplikaciji ni dovolj prostora za to kopijo. Podatki so ostali, kot so bili.');
}

// Replaces everything with the data of a backup. force: go on even when the
// current data cannot be kept. Returns { photos, photoError, undo }. Throws with
// nothing changed; e.code is 'undo' when only keeping the current data failed.
export async function restoreBackup(data, photoFiles, { force = false, now = Date.now(), onPhoto } = {}) {
  const before = store.data;
  let undo = null;
  if (!isPristine(before)) {
    try { undo = await keepCurrent(now); } catch (e) {
      if (!force) throw Object.assign(new Error((e && e.message) || String(e)), { code: 'undo' });
    }
  }
  try { replaceWith(migrate(data)); } catch (e) {
    if (undo) await forget(undo);
    throw e;
  }
  let photos = 0, photoError = null;
  try { if (photoFiles) photos = await restorePhotoFiles(photoFiles, onPhoto); } catch (e) { photoError = (e && e.message) || String(e); }
  if (!undo) await removeLeftovers(before);
  for (const u of list().slice(0, -KEEP)) await forget(u);
  store.save(); // draws the screens, now that the images are there too
  return { photos, photoError, undo: !!undo };
}

// Puts back what was there before the last restore.
export async function undoRestore() {
  const u = undoInfo();
  if (!u) return;
  const data = await read(u), gone = store.data;
  replaceWith(migrate(data));
  setList(list().filter(x => x.at !== u.at));
  await removeLeftovers(gone);
  try { await Filesystem.deleteFile(fileOf(u)); } catch (e) { /* already gone */ }
  store.save();
}

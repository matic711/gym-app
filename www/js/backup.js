// Backups and exports: a full copy (data + progress photos) shared by hand, a
// weekly automatic copy of the data in the phone's Documents folder, and CSV.
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { photoList, readPhotoB64 } from './photos.js';
import { isoDate, fromIso, fmtDate, plural } from './util.js';

const WEEK_MS = 7 * 86400000;
const AUTO_DIR = 'Gym aplikacija';
const KEEP = 4;

export function toCsv(data) {
  const rows = [['type', 'date', 'name', 'exercise', 'kg', 'reps', 'set_note', 'exercise_note', 'rpe', 'warmup']];
  const clean = t => String(t || '').replace(/[\r\n]+/g, ' ');
  for (const w of data.workouts) {
    for (const ex of w.exercises) {
      ex.sets.forEach((s, i) => rows.push(['workout', w.dateISO, w.name, ex.name, s.kg, s.reps, clean(s.note), i === 0 ? clean(ex.note) : '', s.rpe ?? '', s.warm ? 1 : '']));
    }
  }
  const wellRows = [['type', 'date', 'weight', 'bed', 'wake', 'quality', 'mood', 'energy', 'stress', 'note', 'waist_cm']];
  for (const [iso, e] of Object.entries(data.wellness)) {
    wellRows.push(['wellness', iso, e.weight, e.bed, e.wake, e.quality, e.mood, e.energy, e.stress, clean(e.note), e.waist ?? '']);
  }
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return rows.map(r => r.map(esc).join(',')).join('\n') + '\n\n' + wellRows.map(r => r.map(esc).join(',')).join('\n');
}

function downloadViaBrowser(filename, mime, content) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function warnMissing(missing, total) {
  if (!missing.length) return;
  const days = [...new Set(missing.map(p => p.dateISO))].sort();
  alert(`V kopiji ${missing.length === total ? 'ni nobene slike' : `manjka ${plural(missing.length, ['slika', 'sliki', 'slike', 'slik'])} od ${total}`} (${days.slice(0, 3).map(iso => fmtDate(fromIso(iso))).join(', ')}${days.length > 3 ? ' …' : ''}): datotek ni bilo mogoče prebrati. Vsi drugi podatki so v kopiji. Če imaš starejšo kopijo s temi slikami, je ne prepiši.`);
}

// Closing the share sheet without choosing anything is not an error.
const cancelled = err => (err && err.name === 'AbortError') || /cancell?ed/i.test(String((err && err.message) || err));

// A plain <a download> click on a blob: URL is a no-op in the Android
// WebView (there is no DownloadManager wired up for it) — the file must be
// written to disk via the native Filesystem plugin, then handed to the
// user through the native share sheet (save to Files/Drive, send by mail…).
// Full backup: the app data plus every progress photo (base64) in one JSON file,
// so a new phone gets everything back. Written piece by piece, so a backup with
// many photos never has to cross the native bridge in one go.
// Photos whose file cannot be read are counted and named before the copy is
// saved, so that an older, complete copy is not replaced by it unknowingly.
export async function exportBackup(data, onProgress) {
  const name = 'gym-aplikacija-kopija.json';
  const photos = photoList(data), missing = [];
  if (!Capacitor.isNativePlatform()) {
    const files = {};
    for (const p of photos) { try { files[p.id] = await readPhotoB64(p); } catch (e) { missing.push(p); } }
    warnMissing(missing, photos.length);
    downloadViaBrowser(name, 'application/json', JSON.stringify({ ...data, photoFiles: files }));
    return true;
  }
  try {
    const json = JSON.stringify(data);
    await Filesystem.writeFile({ path: name, data: json.slice(0, -1) + ',"photoFiles":{', directory: Directory.Cache, encoding: Encoding.UTF8 });
    let first = true, i = 0;
    for (const p of photos) {
      if (onProgress) onProgress(++i, photos.length);
      let b64;
      try { b64 = await readPhotoB64(p); } catch (e) { missing.push(p); continue; }
      await Filesystem.appendFile({ path: name, data: `${first ? '' : ','}${JSON.stringify(p.id)}:"${b64}"`, directory: Directory.Cache, encoding: Encoding.UTF8 });
      first = false;
    }
    await Filesystem.appendFile({ path: name, data: '}}', directory: Directory.Cache, encoding: Encoding.UTF8 });
    const { uri } = await Filesystem.getUri({ path: name, directory: Directory.Cache });
    warnMissing(missing, photos.length);
    await Share.share({ title: name, url: uri, dialogTitle: 'Shrani varnostno kopijo (Drive, Datoteke …)' });
    return true;
  } catch (err) {
    if (!cancelled(err)) alert('Kopija ni uspela: ' + (err && err.message ? err.message : err));
    return false;
  }
}

export async function exportFile(filename, mime, content) {
  if (!Capacitor.isNativePlatform()) {
    downloadViaBrowser(filename, mime, content);
    return;
  }
  try {
    const result = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });
    await Share.share({ title: filename, url: result.uri, dialogTitle: 'Deli ali shrani datoteko' });
  } catch (err) {
    if (!cancelled(err)) alert('Izvoz ni uspel: ' + (err && err.message ? err.message : err));
  }
}

export async function shareFiles(uris) {
  try { await Share.share({ files: uris, dialogTitle: 'Deli ali shrani slike' }); } catch (err) {
    if (!cancelled(err)) alert('Deljenje ni uspelo: ' + (err && err.message ? err.message : err));
  }
}

// Is the weekly copy due? Nothing to copy → no.
export function autoBackupDue(data, now = Date.now()) {
  const s = data.settings;
  if (!s.toggles || s.toggles.autoBackup === false) return false;
  if (!data.workouts.length && !Object.keys(data.wellness).length) return false;
  return !(s.lastAutoBackupAt > 0) || now - s.lastAutoBackupAt >= WEEK_MS;
}

// Writes this week's copy: Documents/Gym aplikacija (survives an uninstall and
// is visible in the Files app); a phone that refuses it (Android 10 and older)
// gets it in the app's own folder. Photos stay out: they are only in the copy
// made by hand. Keeps the last four copies and deletes only files it made.
export async function runAutoBackup(store, { fs = Filesystem, native = Capacitor.isNativePlatform(), now = new Date() } = {}) {
  if (!native || !autoBackupDue(store.data, now.getTime())) return null;
  const path = `${AUTO_DIR}/gym-kopija-${isoDate(now)}.json`;
  const json = JSON.stringify(store.data);
  let place = null, error = null;
  for (const [dir, label] of [[Directory.Documents, 'Dokumenti'], [Directory.External, 'mapa aplikacije']]) {
    try {
      await fs.writeFile({ path, data: json, directory: dir, encoding: Encoding.UTF8, recursive: true });
      place = { dir, label };
      break;
    } catch (e) { error = e; }
  }
  const meta = store.data.meta = store.data.meta || {};
  if (!place) {
    meta.autoBackupError = String((error && error.message) || error);
    store.persist(store.data);
    return null;
  }
  const files = [...(meta.autoBackups || []).filter(f => f.path !== path || f.dir !== place.dir), { path, dir: place.dir, at: now.getTime() }];
  while (files.length > KEEP) {
    const old = files.shift();
    try { await fs.deleteFile({ path: old.path, directory: old.dir }); } catch (e) { /* removed by hand */ }
  }
  meta.autoBackups = files;
  meta.autoBackupPlace = `${place.label}/${AUTO_DIR}`;
  delete meta.autoBackupError;
  store.data.settings.lastAutoBackupAt = now.getTime();
  store.persist(store.data);
  return { path, place: place.label };
}

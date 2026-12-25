// App-wide warnings about the data itself: saving failed (storage full), or the
// saved data could not be read at start.
import { store } from '../state.js';
import { exportBackup, exportFile } from '../backup.js';
import { ask } from './dialog.js';
import { fromIso, fmtDate } from '../util.js';

function showSaveError(error) {
  const old = document.getElementById('save-error');
  if (old) old.remove();
  if (!error) return;
  const bar = document.createElement('div');
  bar.id = 'save-error';
  bar.setAttribute('role', 'alert');
  bar.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; z-index: 230; background: var(--danger); color: var(--bg); padding: calc(env(safe-area-inset-top, 0px) + 10px) 16px 10px; display: flex; align-items: center; gap: 12px; font-size: 14px; font-weight: 600;';
  bar.innerHTML = `<span style="flex-grow: 1">Podatki se ne shranjujejo več: prostor aplikacije je poln. Shrani kopijo, preden jo zapreš.</span><button type="button" style="height: 36px; padding: 0 12px; border: 0; border-radius: 10px; background: var(--bg); color: var(--danger); font: inherit; font-weight: 700; cursor: pointer; flex-shrink: 0">Shrani kopijo</button>`;
  bar.querySelector('button').addEventListener('click', () => exportBackup(store.data));
  document.body.appendChild(bar);
}

async function showRecovery() {
  const r = store.recovery;
  if (!r) return;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(r.dateISO) ? fmtDate(fromIso(r.dateISO)) : '';
  const answer = await ask({
    title: r.missing ? 'Podatki so izginili' : 'Podatkov ni bilo mogoče prebrati',
    text: r.from === 'daily'
      ? `${r.missing ? 'Shranjenih podatkov ni več' : 'Shranjeni podatki so poškodovani'}, zato aplikacija uporablja zadnjo dnevno kopijo${day ? ` (${day})` : ''}. Preveri, ali manjka zadnji trening.`
      : 'Shranjeni podatki so poškodovani in dnevne kopije ni. Aplikacija je zato prazna. Podatke obnoviš iz varnostne kopije.',
    buttons: [
      ...(r.from === 'none' ? [{ key: 'restore', label: 'Obnovi iz kopije', kind: 'primary' }] : []),
      ...(!r.missing && store.brokenRaw() ? [{ key: 'raw', label: 'Shrani poškodovane podatke', kind: 'plain' }] : []),
      { key: 'ok', label: r.from === 'none' ? 'Nadaljuj s praznimi podatki' : 'V redu', kind: r.from === 'none' ? 'quiet' : 'primary' }
    ]
  });
  store.recovery = null;
  if (answer === 'raw') exportFile('gym-poskodovani-podatki.txt', 'text/plain', store.brokenRaw());
  if (answer === 'restore') location.hash = '#/nastavitve?kopija=1';
}

// The data still fits, a second copy of it doesn't. Told once a week and never
// in the middle of a workout.
const WEEK_MS = 7 * 86400000;
let telling = false;
async function showNoCopy() {
  const told = Date.now() - (Number((store.data.meta || {}).noCopyToldAt) || 0);
  if (telling || !store.noCopy || store.saveError || store.data.activeWorkout || (told >= 0 && told < WEEK_MS)) return;
  telling = true;
  const answer = await ask({
    title: 'Prostor aplikacije je skoraj poln',
    text: 'Podatki se shranjujejo naprej, za rezervno dnevno kopijo v aplikaciji pa ni več prostora. Shrani varnostno kopijo zunaj aplikacije, da se ob okvari nič ne izgubi.',
    buttons: [{ key: 'copy', label: 'Shrani kopijo', kind: 'primary' }, { key: 'later', label: 'Pozneje', kind: 'quiet' }]
  });
  telling = false;
  store.data.meta = { ...store.data.meta, noCopyToldAt: Date.now() };
  if (answer === 'copy' && await exportBackup(store.data)) store.data.settings.lastBackupAt = Date.now();
  store.save();
}

export function startNotices() {
  store.onSaveState = showSaveError;
  if (store.saveError) showSaveError(store.saveError);
  store.onNoCopy = () => setTimeout(showNoCopy, 1000);
  showRecovery().then(showNoCopy);
}

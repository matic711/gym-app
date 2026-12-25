// Restoring from a backup file and taking it back, with all the questions. Used
// by Nastavitve and by the intro of a new install.
import { store, isPristine } from '../state.js';
import { readBackup } from '../importData.js';
import { countMissing } from '../photos.js';
import { restoreBackup, undoRestore, undoInfo, aboutData } from '../restore.js';
import { ask, toast } from './dialog.js';
import { escapeHtml, plural } from '../util.js';

export const BACKUP_INPUT = '<input type="file" id="import-file-input" accept="application/json,.json,text/plain" style="display:none">';

// Connects every "Obnovi iz kopije" button under root with the file picker (BACKUP_INPUT).
export function wireBackupInput(root) {
  const input = root.querySelector('#import-file-input');
  root.querySelectorAll('[data-action="restoreBackup"]').forEach(btn => btn.addEventListener('click', () => input.click()));
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => restore(reader.result);
    reader.readAsText(file);
    input.value = '';
  });
}

// A backup file replaces everything: the question says what goes, and the
// current data can be brought back.
async function restore(text) {
  const { data, files, lost, error } = readBackup(text);
  if (error) { alert(error); return; }
  const noPhoto = await countMissing(data, files), empty = isPristine(store.data);
  const bad = (lost ? `<br><br><span style="color: var(--danger)">Poškodovano, bo izpuščeno: ${escapeHtml(lost)}.</span>` : '')
    + (noPhoto ? `<br><br>${noPhoto === data.photos.length ? 'Slik ni v tej kopiji, ohranijo se le njihovi datumi.' : `Brez slikovne datoteke: ${plural(noPhoto, ['slika', 'sliki', 'slike', 'slik'])}.`} Slike so le v kopiji, ki jo narediš z »Ustvari kopijo zdaj«.` : '');
  if (!empty || bad) {
    const yes = await ask({
      title: empty ? 'Obnovim iz kopije?' : 'Zamenjam vse podatke s kopijo?',
      text: `V kopiji: ${escapeHtml(aboutData(data))}.${bad}${empty ? '' : `<br><br>Zdaj v aplikaciji: ${escapeHtml(aboutData(store.data))}. Ti podatki bodo zamenjani, zamenjavo pa lahko 30 dni razveljaviš v Nastavitvah.`}`,
      buttons: [{ key: 'yes', label: 'Obnovi iz kopije', kind: 'primary' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
    });
    if (yes !== 'yes') return;
  }
  let r;
  try {
    try { r = await restoreBackup(data, files); } catch (e) {
      if (e.code !== 'undo') throw e;
      const go = await ask({
        title: 'Zamenjave ne bo mogoče razveljaviti',
        text: `Trenutnih podatkov ni bilo mogoče shraniti na stran (${escapeHtml(e.message)}). Najprej raje ustvari varnostno kopijo.`,
        buttons: [{ key: 'no', label: 'Prekliči', kind: 'primary' }, { key: 'yes', label: 'Vseeno obnovi', kind: 'plain' }]
      });
      if (go !== 'yes') return;
      r = await restoreBackup(data, files, { force: true });
    }
  } catch (e) {
    alert('Obnovitev ni uspela: ' + ((e && e.message) || e));
    return;
  }
  if (r.photoError) alert(`Podatki so obnovljeni, vseh slik pa ni bilo mogoče shraniti: ${r.photoError}`);
  toast(`Obnovljeno: ${aboutData(store.data)}.`, r.undo ? { action: 'Razveljavi', onAction: undoLastRestore, ms: 10000 } : {});
}

export async function undoLastRestore() {
  const u = undoInfo();
  if (!u) return;
  const yes = await ask({
    title: 'Razveljavim obnovitev?',
    text: `Vrnejo se podatki od prej: ${escapeHtml(u.about)}.<br><br>Zdaj v aplikaciji: ${escapeHtml(aboutData(store.data))}. Ti podatki se izbrišejo, tudi vpisi po obnovitvi.`,
    buttons: [{ key: 'yes', label: 'Vrni prejšnje podatke', kind: 'primary' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
  });
  if (yes !== 'yes') return;
  try { await undoRestore(); } catch (e) { alert('Prejšnjih podatkov ni bilo mogoče vrniti: ' + ((e && e.message) || e)); return; }
  toast(`Vrnjeno: ${aboutData(store.data)}.`);
}

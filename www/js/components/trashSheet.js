// Deleting a workout and bringing it back.
import { store } from '../state.js';
import { trashOf, deleteWorkout, restoreWorkout, emptyTrash, TRASH_DAYS } from '../trash.js';
import { ask, openSheet, sheetBtn, toast } from './dialog.js';
import { escapeHtml, fromIso, fmtDate, plural } from '../util.js';

function restore(id) {
  const w = restoreWorkout(store.data, id);
  store.save();
  if (w) toast(`Trening »${w.name}« je spet v zgodovini.`);
}

// Asks, deletes and offers to undo it. after() runs once it is deleted.
export async function askDeleteWorkout(w, after) {
  const a = await ask({
    title: `Izbrišem trening »${w.name}«?`,
    text: `${escapeHtml(fmtDate(fromIso(w.dateISO)))}, ${plural(w.exercises.length, ['vaja', 'vaji', 'vaje', 'vaj'])}. Še ${TRASH_DAYS} dni ga lahko obnoviš na dnu zaslona Trening.`,
    buttons: [{ key: 'yes', label: 'Izbriši trening', kind: 'danger' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
  });
  if (a !== 'yes' || !deleteWorkout(store.data, w.id)) return;
  if (after) after();
  store.save();
  toast('Trening je izbrisan.', { action: 'Razveljavi', onAction: () => restore(w.id), ms: 8000 });
}

export function openTrash() {
  openSheet({
    title: 'Izbrisani treningi',
    inner: () => `<div style="font-size: 14px; color: var(--text2); line-height: 1.4">Vsak ostane tu ${TRASH_DAYS} dni, potem se izbriše za vedno.</div>
<div style="background: var(--card); border-radius: 16px; overflow: hidden">${[...trashOf(store.data)].reverse().map((t, i) => `<div style="${i ? 'border-top: 1px solid var(--line); ' : ''}padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 15px; font-weight: 600; overflow-wrap: anywhere">${escapeHtml(t.workout.name)}</span><span style="font-size: 12px; color: var(--text2)">${fmtDate(fromIso(t.workout.dateISO))} · ${plural(t.workout.exercises.length, ['vaja', 'vaji', 'vaje', 'vaj'])}</span></div>
<button type="button" data-restore="${escapeHtml(t.workout.id)}" style="min-height: 44px; padding: 0 14px; border: 0; border-radius: 12px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; flex-shrink: 0">Obnovi</button></div>`).join('')}</div>
${sheetBtn('close', 'Zapri', 'plain')}${sheetBtn('empty', 'Izbriši vse za vedno', 'quiet').replace('color: var(--text2)', 'color: var(--danger)')}`,
    wire: (el, sheet) => {
      const next = () => { if (trashOf(store.data).length) sheet.draw(); else sheet.close(); };
      el.querySelectorAll('[data-restore]').forEach(b => b.addEventListener('click', () => { restore(b.dataset.restore); next(); }));
      el.querySelector('[data-key="close"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="empty"]').addEventListener('click', () => {
        if (!confirm(`Za vedno izbrišem ${plural(trashOf(store.data).length, ['trening', 'treninga', 'treninge', 'treningov'])}?`)) return;
        emptyTrash(store.data);
        store.save();
        next();
      });
    }
  });
}

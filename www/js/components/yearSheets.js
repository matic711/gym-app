// Sheets of the one-year program during a workout: why a set is there, and what
// to do when an exercise hurts.
import { openSheet, sheetBtn } from './dialog.js';
import { escapeHtml } from '../util.js';

const text = (t, color = 'var(--text2)', size = 13) => `<div style="font-size: ${size}px; line-height: 1.45; color: ${color}; overflow-wrap: anywhere">${t}</div>`;

// why: [{ what, share, type, from, why }] (yearExercise), notes: what to keep in
// mind; onPain: opens the choices for an exercise that hurts.
export function openWhy({ name, why, notes = '', onPain = null }) {
  // Sets that come from the same place are explained once.
  const groups = [];
  for (const w of why) {
    const g = groups.find(x => x.from === w.from && x.why === w.why);
    if (g) g.sets.push(w); else groups.push({ ...w, sets: [w] });
  }
  openSheet({
    title: 'Zakaj ta serija',
    inner: () => `${text(escapeHtml(name), 'var(--text)', 15)}
${groups.map(g => `<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
${g.sets.map(s => `<div style="display: flex; flex-direction: column; gap: 1px"><span style="font-size: 16px; font-weight: 700">${escapeHtml(s.what)}</span>${s.share ? text(escapeHtml(s.share), undefined, 12) : ''}</div>`).join('')}
${text(escapeHtml(g.why), 'var(--text)', 14)}
${text(`${g.from.toLowerCase() === g.type ? escapeHtml(g.from) : `Vir: ${escapeHtml(g.from)} (${escapeHtml(g.type)})`}`, undefined, 12)}
</div>`).join('')}
${notes ? text(escapeHtml(notes)) : ''}
${sheetBtn('ok', 'Zapri', 'primary')}${onPain ? sheetBtn('pain', 'Bolečina pri vaji', 'quiet') : ''}`,
    wire: (el, sheet) => {
      el.querySelector('[data-key="ok"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="pain"]')?.addEventListener('click', () => { sheet.close(); onPain(); });
    }
  });
}

// Pain is the user's to judge; the app only makes it easy to do less.
export function openPain({ name, lighter, skip }) {
  openSheet({
    title: name,
    inner: () => `${text('Če bolečina med serijo raste ali je po zadnjem treningu ostala še naslednji dan, danes naredi manj. Program zaradi tega ne obstane.', 'var(--text)', 15)}
${lighter ? sheetBtn('lighter', 'Preostale serije 10 % lažje', 'primary') : ''}${sheetBtn('skip', 'Preskoči vajo danes')}${sheetBtn('no', 'Nazaj na trening', 'quiet')}`,
    wire: (el, sheet) => {
      const on = (key, fn) => el.querySelector(`[data-key="${key}"]`)?.addEventListener('click', () => { sheet.close(); fn(); });
      on('lighter', lighter || (() => {})); on('skip', skip); on('no', () => {});
    }
  });
}

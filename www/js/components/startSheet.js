// The sheet that starts a program: the 1RMs its weights come from (edited in the
// 1RM sheet, like everywhere else), what it replaces, and its own questions.
import { store } from '../state.js';
import {
  LIFTS, CORE, getOneRm, estimateOneRm, readOneRm
} from '../programs.js';
import { openSheet, sheetBtn } from './dialog.js';
import { openOneRm, tooLightNote } from './oneRm.js';
import { openShareProgram } from './shareSheets.js';
import { openPreview } from './previewSheet.js';
import { escapeHtml, fmtKg } from '../util.js';

// The 1RM a program would start from: the one entered, else an estimate from the log.
export const startRm = l => readOneRm(getOneRm(store.data, l) || estimateOneRm(store.data, l));

const text = (t, color) => `<div style="font-size: 13px; line-height: 1.4; color: ${color}">${t}</div>`;

// lifts: the program needs their 1RM; optional: only its test at the end does.
// warn: what stops when it starts; info: other notes; extra(rm): more html;
// wire(el, sheet); onStart({ lift: kg }) returns false to keep the sheet open;
// preview(): what is chosen so far (programPreview.js), for "Predogled treningov".
export function openStartSheet({ title, origin = '', desc = '', kind, key, lifts, optional = [], warn = [], info = [], extra = () => '', wire, onStart, preview }) {
  const rm = startRm;
  const missing = () => lifts.filter(l => !rm(l));
  openSheet({
    title,
    inner: () => `${origin ? text(escapeHtml(origin), 'var(--text2)') : ''}
${text('Teže programa se izračunajo iz 1RM. Če ne drži, ga tapni.', 'var(--text2)')}
<div style="background: var(--card); border-radius: 16px; overflow: hidden">${CORE.filter(l => lifts.includes(l) || optional.includes(l)).map((l, i) => {
      const from = getOneRm(store.data, l) ? 'tvoj 1RM' : rm(l) ? 'ocena iz treningov' : lifts.includes(l) ? 'ni vpisan' : 'neobvezno, samo za test na koncu';
      return `<button type="button" data-rm="${l}" style="width: 100%; min-height: 52px; border: 0; ${i ? 'border-top: 1px solid var(--line);' : ''} background: transparent; padding: 8px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font: inherit; color: var(--text); text-align: left; cursor: pointer">
<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">${LIFTS[l].label}</span><span style="font-size: 12px; color: var(--text2)">${optional.includes(l) && rm(l) ? 'za test na koncu' : from}</span></span>
<span style="font-size: 16px; font-weight: 600; flex-shrink: 0; color: ${rm(l) ? 'var(--text)' : 'var(--accentText)'}">${rm(l) ? `${fmtKg(rm(l))} kg` : 'Vpiši'} ›</span></button>`;
    }).join('')}</div>
${lifts.map(l => tooLightNote(kind, key, l, rm(l))).filter(Boolean).map(t => text(t, 'var(--mood)')).join('')}
${extra(rm)}
${warn.map(t => text(t, 'var(--mood)')).join('')}${info.map(t => text(t, 'var(--text2)')).join('')}
${desc ? text(escapeHtml(desc), 'var(--text2)') : ''}
${sheetBtn('start', missing().length ? 'Vpiši 1RM' : 'Začni program', 'primary')}${preview ? sheetBtn('preview', 'Predogled treningov') : ''}${kind === 'bench' ? '' : sheetBtn('share', 'Deli s kodo QR')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => {
      const edit = focus => openOneRm({ focus, starting: lifts, onSave: () => sheet.draw() });
      el.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => edit(b.dataset.rm)));
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="preview"]')?.addEventListener('click', () => openPreview({ kind, key, options: preview, starting: lifts, onClose: () => sheet.draw() }));
      el.querySelector('[data-key="share"]')?.addEventListener('click', () => openShareProgram(kind, { key, name: title, origin }));
      el.querySelector('[data-key="start"]').addEventListener('click', () => {
        if (missing().length) { edit(missing()[0]); return; }
        const oneRm = Object.fromEntries([...lifts, ...optional].map(l => [l, rm(l)]).filter(([, kg]) => kg));
        if (onStart(oneRm) !== false) sheet.close();
      });
      if (wire) wire(el, sheet);
    }
  });
}

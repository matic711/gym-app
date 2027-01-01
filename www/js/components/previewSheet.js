// "Predogled": all workouts of a program, week by week, before it starts.
import { store } from '../state.js';
import { previewProgram } from '../programPreview.js';
import { DAY_SHORT } from '../weekPlan.js';
import { openSheet, sheetBtn } from './dialog.js';
import { openOneRm } from './oneRm.js';
import { rackText } from '../yearState.js';
import { dowMon, escapeHtml, fmtDateShort, fmtKg, fromIso, isoDate, plural } from '../util.js';

const small = (t, color = 'var(--text2)') => `<div style="font-size: 13px; line-height: 1.4; color: ${color}">${t}</div>`;
const day = iso => fmtDateShort(fromIso(iso));
const dayYear = iso => `${day(iso)} ${iso.slice(0, 4)}`;
const workouts = n => plural(n, ['trening', 'treninga', 'treningi', 'treningov']);
const list = names => names.join(', ');

function sessionHtml(p, s) {
  const line = (name, t) => `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; padding: 2px 0; font-size: 13px"><span style="font-weight: 600; flex-shrink: 0; max-width: 45%">${escapeHtml(name)}</span><span style="color: var(--text2); text-align: right; min-width: 0">${escapeHtml(t)}</span></div>`;
  return `<div data-session="${s.idx}" style="display: flex; flex-direction: column; gap: 2px; border-top: 1px solid var(--line); padding: 8px 0">
<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px"><span style="font-weight: 700; min-width: 0">${s.iso ? `${DAY_SHORT[dowMon(fromIso(s.iso))]}, ${day(s.iso)} · ` : ''}${escapeHtml(s.name)}</span><span style="font-size: 12px; flex-shrink: 0; color: ${s.test ? 'var(--accentText)' : 'var(--text2)'}">${s.test ? 'test' : s.optional ? 'po želji' : ''}</span></div>
${p.exercises(s.idx).map(e => line(e.name, e.title)).join('')}${s.resting.map(n => line(n, 'ta teden počiva')).join('')}
</div>`;
}

function weekHtml(p, w, open) {
  const from = w.sessions.find(s => s.iso), test = w.sessions.some(s => s.test);
  return `<div style="border-top: 1px solid var(--line)"><button type="button" data-week="${w.key}" aria-expanded="${open}" style="width: 100%; min-height: 44px; border: 0; background: transparent; padding: 6px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; font: inherit; font-size: 14px; color: var(--text); text-align: left; cursor: pointer"><span style="font-weight: 600">Teden ${w.week}${test ? '<span style="font-weight: 500; color: var(--accentText)"> · test</span>' : ''}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${from ? `od ${day(from.iso)} ` : ''}${open ? '▴' : '▾'}</span></button>
${open ? w.sessions.map(s => sessionHtml(p, s)).join('') : ''}</div>`;
}

function groupHtml(p, g, isOpen) {
  if (!g.name) return g.weeks.map(w => weekHtml(p, w, isOpen(w.key))).join('');
  const from = g.weeks.flatMap(w => w.sessions).find(s => s.iso), open = isOpen(g.key);
  return `<div style="border-top: 1px solid var(--line)"><button type="button" data-group="${g.key}" aria-expanded="${open}" style="width: 100%; min-height: 48px; border: 0; background: transparent; padding: 6px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; font: inherit; color: var(--text); text-align: left; cursor: pointer"><span style="font-size: 15px; font-weight: 700">${escapeHtml(g.name)}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${from ? `od ${day(from.iso)} ` : ''}${open ? '▴' : '▾'}</span></button>
${open ? `<div style="padding: 0 0 8px 10px">${g.weeks.map(w => weekHtml(p, w, isOpen(w.key))).join('')}</div>` : ''}</div>`;
}

function about(p, kind, { days, startISO, homeRack }, now) {
  const { prog } = p, weeks = plural(prog.weeks, ['teden', 'tedna', 'tedne', 'tednov']);
  const length = kind !== 'lift' ? `Program traja ${weeks}.` : prog.open ? 'Program nima konca, zato je prikazano leto naprej.' : `Program se ponavlja v ciklih po ${weeks}, prikazano je leto naprej.`;
  const start = startISO && startISO > isoDate(now) ? day(startISO) : 'danes';
  const dates = p.startISO ? `Začetek: ${start}, dnevi: ${list(days.map(d => DAY_SHORT[d]))}.` : 'Dnevi treninga niso izbrani, zato ni datumov.';
  const weights = p.maxes.length ? `Teže so iz zdajšnjih maksov (${list(p.maxes.map(m => `${m.label} ${fmtKg(m.kg)} kg`))}). Ko program teče, se po testih in opravljenih treningih preračunajo.${p.byResults ? ' Kjer teže ni, jo določijo tvoji prejšnji treningi.' : ''}` : '';
  return `${p.startISO ? small(`${workouts(p.sessions.length)} · ${dayYear(p.startISO)} – ${dayYear(p.endISO)}`, 'var(--text)') : small(workouts(p.sessions.length), 'var(--text)')}
${small(`${length} ${dates}`)}${weights ? small(weights) : ''}${prog.year && homeRack == null ? small(`Prikazano je z rackom doma. Brez njega: ${rackText(false).replace(/^./, c => c.toLowerCase())}`) : ''}`;
}

// kind, key: the program; options(): its choices so far (programPreview.js);
// starting: lifts whose 1RM may be typed here without correcting other programs;
// onStart: opens the start sheet (from the list); onClose: back to the start sheet.
export function openPreview({ kind, key, options, starting = [], onStart, onClose, now = new Date() }) {
  let o, p, all = false;
  const load = () => { o = options(); p = previewProgram(store.data, kind, key, o, now); };
  load();
  const open = new Set([p.groups[0].key, p.groups[0].weeks[0].key]), isOpen = k => all || open.has(k);
  openSheet({
    title: p.prog.name,
    onClose,
    inner: () => `${about(p, kind, o, now)}
${p.missing.length ? `${small(`Brez teže: ${list(p.missing.map(m => m.label))}. ${p.prog.year ? 'Max vpišeš ob začetku programa.' : '1RM še ni vpisan.'}`, 'var(--mood)')}${p.prog.year ? '' : sheetBtn('rm', 'Vpiši 1RM')}` : ''}
<div style="display: grid; grid-template-columns: ${onStart ? 'repeat(2, minmax(0, 1fr))' : '1fr'}; gap: 8px">${onStart ? sheetBtn('start', 'Začni', 'primary') : ''}${sheetBtn('close', onStart ? 'Zapri' : 'Nazaj')}</div>
<div style="background: var(--card); border-radius: 16px; padding: 4px 14px 8px">
<button type="button" data-key="all" style="width: 100%; min-height: 44px; border: 0; background: transparent; padding: 6px 0; color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer">${all ? 'Zapri tedne' : 'Odpri vse tedne'}</button>
${p.groups.map(g => groupHtml(p, g, isOpen)).join('')}
</div>`,
    wire: (el, sheet) => {
      const on = (k, fn) => el.querySelector(`[data-key="${k}"]`)?.addEventListener('click', fn);
      const toggle = k => {
        if (all) { all = false; for (const g of p.groups) { open.add(g.key); g.weeks.forEach(w => open.add(w.key)); } }
        if (open.has(k)) open.delete(k); else open.add(k);
        sheet.draw();
      };
      on('close', () => sheet.close());
      on('start', () => { sheet.close(); onStart(); });
      on('rm', () => openOneRm({ focus: p.missing[0].lift, starting, onSave: () => { load(); sheet.draw(); } }));
      on('all', () => { all = !all; open.clear(); sheet.draw(); });
      el.querySelectorAll('[data-week]').forEach(b => b.addEventListener('click', () => toggle(b.dataset.week)));
      el.querySelectorAll('[data-group]').forEach(b => b.addEventListener('click', () => toggle(Number(b.dataset.group))));
    }
  });
}

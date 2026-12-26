// "Dodaj trening programa": which session of a running program goes into the
// workout in progress. add(choice, item) puts it there.
import { openSheet, sheetBtn } from './dialog.js';
import { escapeHtml, fromIso, fmtDate, dowMon } from '../util.js';
import { DAY_NAMES } from '../weekPlan.js';

const small = (t, color = 'var(--text2)') => `<div style="font-size: 13px; line-height: 1.4; color: ${color}">${t}</div>`;
const dayStr = iso => { const d = fromIso(iso); return `${DAY_NAMES[dowMon(d)].toLowerCase()}, ${fmtDate(d)}`; };

export function openSessionSheet({ choices, add }) {
  let at = Math.max(0, choices.findIndex(c => c.held != null)), pick = null;
  const choose = c => { const i = c.items.findIndex(x => x.idx === c.held); pick = i >= 0 ? i : 0; };
  choose(choices[at]);
  openSheet({
    title: 'Dodaj trening programa',
    inner: () => {
      const c = choices[at], it = c.items[pick], held = it.idx === c.held;
      const before = c.items.filter(x => it.skips.includes(x.idx)).map(x => x.where);
      return `${choices.length > 1 ? `<div style="display: flex; flex-wrap: wrap; gap: 6px">${choices.map((x, i) => `<button type="button" data-prog="${i}" aria-pressed="${i === at}" style="min-height: 42px; padding: 6px 14px; border: 0; border-radius: 12px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${i === at ? 'background: var(--accent); color: var(--onAccent)' : 'background: var(--card); color: var(--text)'}">${escapeHtml(x.r.name)}</button>`).join('')}</div>` : `<div style="font-size: 15px; font-weight: 600">${escapeHtml(c.r.name)}</div>`}
${c.note ? small(`${escapeHtml(c.note)} Trening lahko vseeno dodaš.`) : ''}
<div role="radiogroup" aria-label="Trening" style="background: var(--card); border-radius: 16px; overflow: hidden; flex-shrink: 0">${c.items.map((x, i) => `<button type="button" role="radio" aria-checked="${i === pick}" data-item="${i}" style="width: 100%; min-height: 50px; box-sizing: border-box; border: 0; ${i ? 'border-top: 1px solid var(--line);' : ''} background: ${i === pick ? 'var(--accentSoft)' : 'transparent'}; padding: 10px 14px; display: flex; flex-direction: column; justify-content: center; gap: 4px; font: inherit; color: var(--text); text-align: left; cursor: pointer">
<span style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; width: 100%"><span style="font-size: 15px; font-weight: 600">${escapeHtml(x.where[0].toUpperCase() + x.where.slice(1))}</span><span style="font-size: 12px; color: var(--accentText); flex-shrink: 0">${x.idx === c.held ? 'v treningu' : i === 0 ? 'na vrsti' : ''}</span></span>
${i === pick ? x.exercises.map(e => `<span style="font-size: 13px; line-height: 1.35; color: var(--text2)">${escapeHtml(e.name)}${e.title ? ` · ${escapeHtml(e.title)}` : ''}</span>`).join('') : ''}</button>`).join('')}</div>
${c.held != null && held ? small('Ta je zdaj v treningu. Če želiš drugega, ga izberi na seznamu.') : ''}
${c.r.entry.firstDay > 1 ? small(`Teden se začne z ${c.r.entry.firstDay}. dnem, ker je tako nastavljeno v Programih (»Prvi v tednu«).`) : ''}
${before.length ? small(`Ko končaš, bo preskočeno: ${escapeHtml(before.join('; '))}.`, 'var(--mood)') : ''}
${it.next ? small(`Za tem pride ${escapeHtml(it.next.where)}: ${it.next.iso ? dayStr(it.next.iso) : 'nima dneva v planu'}. Dodaš ga lahko tudi prej, na katerikoli dan, z istim gumbom.`) : ''}
${sheetBtn('add', held ? 'Je že v treningu' : c.held != null ? 'Zamenjaj v treningu' : 'Dodaj na vrh treninga', 'primary').replace('<button', held ? '<button disabled' : '<button')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`;
    },
    wire: (el, sheet) => {
      el.querySelectorAll('[data-prog]').forEach(b => b.addEventListener('click', () => { at = Number(b.dataset.prog); choose(choices[at]); sheet.draw(); }));
      el.querySelectorAll('[data-item]').forEach(b => b.addEventListener('click', () => { pick = Number(b.dataset.item); sheet.draw(); }));
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="add"]').addEventListener('click', () => { sheet.close(); add(choices[at], choices[at].items[pick]); });
    }
  });
}

// Copying meals from another day: pick the day, leave out what is not wanted.
import { store } from '../state.js';
import { escapeHtml, fmtNum, fromIso, plural, relDay } from '../util.js';
import { MEALS, daysToCopy, dayTotals, dayEntries, copyMeals } from '../nutrition.js';
import { openSheet, sheetBtn, toast } from './dialog.js';

const foods = n => plural(n, ['živilo', 'živili', 'živila', 'živil']);
const small = t => `<div style="font-size: 13px; line-height: 1.4; color: var(--text2)">${t}</div>`;
const tickIcon = on => `<span style="width: 24px; height: 24px; box-sizing: border-box; flex-shrink: 0; border-radius: 7px; display: flex; align-items: center; justify-content: center; ${on ? 'background: var(--accent); color: var(--onAccent)' : 'border: 2px solid var(--text2)'}">${on ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>' : ''}</span>`;

export function openCopyDay(iso) {
  const data = store.data, days = daysToCopy(data, iso);
  let from = days.find(d => d < iso) || days[0], off = new Set();
  const filled = () => { const t = dayTotals(data, from); return MEALS.map(m => ({ ...m, ...t.byMeal[m.key] })).filter(m => m.entries.length); };
  const chosen = () => filled().filter(m => !off.has(m.key));
  openSheet({
    title: `Kopiraj v: ${relDay(fromIso(iso))}`,
    inner: () => {
      const has = dayEntries(data, iso).length, n = chosen().reduce((a, m) => a + m.entries.length, 0);
      return `<div role="radiogroup" aria-label="Dan" style="display: flex; gap: 8px; overflow-x: auto; flex-shrink: 0; margin: 0 -20px; padding: 2px 20px 6px">${days.map(d => `<button type="button" role="radio" aria-checked="${d === from}" data-day="${d}" style="flex-shrink: 0; min-height: 52px; padding: 6px 14px; border: 0; border-radius: 14px; font: inherit; text-align: left; cursor: pointer; display: flex; flex-direction: column; justify-content: center; gap: 2px; ${d === from ? 'background: var(--accent); color: var(--onAccent)' : 'background: var(--card); color: var(--text)'}"><span style="font-size: 14px; font-weight: 600; white-space: nowrap">${relDay(fromIso(d))}</span><span style="font-size: 12px; white-space: nowrap">${fmtNum(dayTotals(data, d).kcal)} kcal</span></button>`).join('')}</div>
<div style="background: var(--card); border-radius: 16px; overflow: hidden">${filled().map((m, i) => `<button type="button" role="checkbox" aria-checked="${!off.has(m.key)}" data-meal="${m.key}" style="width: 100%; min-height: 56px; border: 0; ${i ? 'border-top: 1px solid var(--line);' : ''} background: transparent; padding: 10px 14px; display: flex; align-items: center; gap: 12px; font: inherit; color: var(--text); text-align: left; cursor: pointer">${tickIcon(!off.has(m.key))}<span style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 15px; font-weight: 600">${m.label} · ${fmtNum(m.kcal)} kcal</span><span style="font-size: 13px; color: var(--text2); overflow-wrap: anywhere">${escapeHtml(m.entries.map(e => `${e.name} ${fmtNum(e.grams)} g`).join(', '))}</span></span></button>`).join('')}</div>
${has ? small(`Ta dan že ima ${foods(has)}. Kopirana se dodajo k njim.`) : ''}
${sheetBtn('copy', n ? `Kopiraj ${foods(n)}` : 'Izberi vsaj en obrok', n ? 'primary' : 'plain')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`;
    },
    wire: (el, sheet) => {
      const row = el.querySelector('[role="radiogroup"]'), on = row.querySelector('[aria-checked="true"]');
      row.scrollLeft = on.offsetLeft - row.offsetLeft - 20;
      el.querySelectorAll('[data-day]').forEach(b => b.addEventListener('click', () => { from = b.dataset.day; off = new Set(); sheet.draw(); }));
      el.querySelectorAll('[data-meal]').forEach(b => b.addEventListener('click', () => { const m = b.dataset.meal; if (!off.delete(m)) off.add(m); sheet.draw(); }));
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="copy"]').addEventListener('click', () => {
        const meals = chosen();
        if (!meals.length) return;
        const { count, undo } = copyMeals(data, from, iso, meals.map(m => m.key));
        store.save();
        sheet.close();
        toast(`Kopirano: ${foods(count)}.`, { action: 'Razveljavi', ms: 8000, onAction: () => { undo(); store.save(); } });
      });
    }
  });
}

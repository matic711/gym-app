// A program session on another day ("Prestavi trening"), or one already done
// that has to be written down afterwards ("Vpiši za nazaj").
import { store } from '../state.js';
import { openSheet, sheetBtn, toast } from './dialog.js';
import { escapeHtml, isoDate, fromIso, addDays, startOfWeek, dowMon, daysApart, fmtDate, dayStr, DOW_SHORT } from '../util.js';
import { DAY_NAMES, comingSessions, moveSession, liftDays, nextOrd } from '../weekPlan.js';
import { runningPrograms, sessionWhere } from '../programAdmin.js';
import { isYear, tooSoon, gapText } from '../yearState.js';
import { openSessions } from '../sessionPick.js';

const TO_DAY = ['ponedeljek', 'torek', 'sredo', 'četrtek', 'petek', 'soboto', 'nedeljo'];
const small = (t, color = 'var(--text2)') => `<div style="font-size: 13px; line-height: 1.4; color: ${color}">${t}</div>`;
const programAt = (slot, now) => runningPrograms(store.data, now).find(r => r.lift === slot) || null;

// ord: which of the coming sessions (as in comingSessions), the next one by default.
export function openMove(slot, ord) {
  const now = new Date(), today = isoDate(now), r = programAt(slot, now);
  if (!r) return;
  const from = startOfWeek(now), until = isoDate(addDays(from, 34));
  // What the plan would look like with this session on `iso`.
  const preview = iso => {
    const d = { ...store.data, weekPlan: JSON.parse(JSON.stringify(store.data.weekPlan || null)) };
    if (iso !== undefined) moveSession(d, slot, ord, iso, now);
    return comingSessions(d, slot, now, until);
  };
  const plan = preview();
  const doneToday = r.last === today;
  if (ord == null) ord = nextOrd(store.data, slot, now);
  const at = plan.findIndex(s => s.ord === ord), cur = at >= 0 ? plan[at] : null;
  const before = at > 0 ? plan[at - 1].iso : doneToday ? today : '';
  const first = before ? isoDate(addDays(fromIso(before), 1)) : today;
  const idx = cur ? cur.idx : r.idx;
  let pick = cur ? cur.iso : first;
  openSheet({
    title: 'Prestavi trening',
    inner: () => {
      const list = preview(pick === (cur && cur.iso) ? undefined : pick), i = list.findIndex(s => s.ord === ord), after = list.slice(i + 1, i + 4);
      const days = new Set(list.map(s => s.iso)), last = i > 0 ? list[i - 1].iso : r.last;
      // The one-year program says how many days off each session needs.
      const soon = isYear(r.entry) ? tooSoon(store.data, r.entry, idx, fromIso(pick), list.slice(0, Math.max(0, i))) : null;
      const note = soon ? `${escapeHtml(gapText(soon.from, soon.to, soon.days))} Trening lahko vseeno prestaviš.` : !isYear(r.entry) && last && daysApart(last, pick) === 1 ? 'To je dan po prejšnjem treningu tega programa.' : '';
      const cells = Array.from({ length: 28 }, (_, k) => {
        const d = addDays(from, k), iso = isoDate(d), on = iso === pick, off = iso < first;
        const look = on ? 'background: var(--accent); color: var(--onAccent)' : off ? 'background: transparent; color: var(--text2); opacity: 0.45' : 'background: var(--card); color: var(--text)';
        return `<button type="button" data-iso="${iso}" ${off ? 'disabled' : ''} aria-pressed="${on}" aria-label="${DAY_NAMES[dowMon(d)]}, ${fmtDate(d)}" style="min-width: 0; height: 44px; padding: 0; border: 0; border-radius: 11px; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; ${look}${iso === today && !on ? '; box-shadow: inset 0 0 0 2px var(--accent)' : ''}"><span style="line-height: 1">${d.getDate()}</span><span style="width: 5px; height: 5px; border-radius: 3px; background: ${days.has(iso) ? on ? 'var(--onAccent)' : 'var(--accent)' : 'transparent'}"></span></button>`;
      }).join('');
      return `<div style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px; font-weight: 600">${escapeHtml(r.name)}</span>${small(`${escapeHtml(sessionWhere(r, idx))} · ${cur ? `zdaj ${dayStr(cur.iso, now)}` : 'brez dneva v planu'}`)}</div>
<div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px">${DOW_SHORT.map(d => `<span aria-hidden="true" style="text-align: center; font-size: 12px; font-weight: 600; color: var(--text2)">${d}</span>`).join('')}${cells}</div>
${note ? small(note, 'var(--mood)') : ''}
${after.length ? `<div style="background: var(--card); border-radius: 14px; padding: 10px 14px; display: flex; flex-direction: column; gap: 6px"><span style="font-size: 12px; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: var(--text2)">Za tem</span>${after.map(s => `<span style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px"><span>${escapeHtml(sessionWhere(r, s.idx))}</span><span style="color: var(--text2); text-align: right">${dayStr(s.iso, now)}</span></span>`).join('')}</div>` : liftDays(store.data, slot).length ? '' : small('Program nima dni v tedenskem planu, zato naslednjih treningov ne razporedi sam.')}
${sheetBtn('save', cur && pick === cur.iso ? 'Izberi drug dan' : pick === today ? 'Prestavi na danes' : `Prestavi na ${TO_DAY[dowMon(fromIso(pick))]}, ${fmtDate(fromIso(pick))}`, 'primary').replace('<button', cur && pick === cur.iso ? '<button disabled' : '<button')}
${cur && cur.moved ? sheetBtn('plan', 'Vrni na dan iz plana') : ''}${at <= 0 ? sheetBtn('past', 'Ta trening je že opravljen') : ''}${sheetBtn('cancel', 'Prekliči', 'quiet')}`;
    },
    wire: (el, sheet) => {
      const on = (key, fn) => el.querySelector(`[data-key="${key}"]`)?.addEventListener('click', fn);
      const set = iso => {
        sheet.close();
        const old = JSON.stringify(store.data.weekPlan || null);
        moveSession(store.data, slot, ord, iso);
        store.save();
        const s = comingSessions(store.data, slot).find(x => x.ord === ord);
        toast(s ? `${sessionWhere(r, idx)}: ${dayStr(s.iso)}.`.replace(/^./, c => c.toUpperCase()) : 'Trening nima več dneva.', { action: 'Razveljavi', ms: 8000, onAction: () => { store.data.weekPlan = JSON.parse(old) || undefined; store.save(); } });
      };
      el.querySelectorAll('[data-iso]').forEach(b => b.addEventListener('click', () => { pick = b.dataset.iso; sheet.draw(); }));
      on('save', () => set(pick)); on('plan', () => set(null));
      on('past', () => { sheet.close(); openPast(slot); });
      on('cancel', () => sheet.close());
    }
  });
}

// Which session it was and when; the editor then opens with the planned sets.
export function openPast(slot) {
  const now = new Date(), r = programAt(slot, now);
  if (!r) return;
  const list = openSessions(store.data, r), yesterday = isoDate(addDays(now, -1));
  let idx = list[0].idx, date = yesterday >= r.entry.startISO ? yesterday : isoDate(now);
  const field = 'height: 46px; box-sizing: border-box; width: 100%; border: 0; border-radius: 12px; background: var(--card); color: var(--text); padding: 0 12px; font: inherit; font-size: 16px';
  openSheet({
    title: 'Vpiši opravljen trening',
    inner: () => `<div style="font-size: 16px; font-weight: 600">${escapeHtml(r.name)}</div>
<label style="display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 600">Kateri trening
<select data-idx style="${field}">${list.map(s => `<option value="${s.idx}" ${s.idx === idx ? 'selected' : ''}>${escapeHtml(s.where)}</option>`).join('')}</select></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 600">Kdaj
<input type="date" data-date min="${r.entry.startISO}" max="${isoDate(now)}" value="${date}" style="${field}"></label>
${small('Teže in ponovitve bodo izpolnjene po programu. Preden shraniš, jih popravi na to, kar je bilo v resnici. Česar ni bilo, pusti prazno.')}
${sheetBtn('next', 'Naprej', 'primary')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => {
      el.querySelector('[data-idx]').addEventListener('change', e => { idx = Number(e.target.value); });
      el.querySelector('[data-date]').addEventListener('change', e => { date = e.target.value; });
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="next"]').addEventListener('click', () => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > isoDate(new Date()) || date < r.entry.startISO) { alert('Izberi dan od začetka programa do danes.'); return; }
        sheet.close();
        location.hash = '#/uredi?' + new URLSearchParams({ program: slot, idx, date });
      });
    }
  });
}

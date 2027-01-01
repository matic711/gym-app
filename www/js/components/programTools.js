// Tools of a running program, the same on Programi, Bench eksperiment and Domov:
// skip the next session, correct the max, come back after a break.
import { store } from '../state.js';
import {
  LIFTS, RM_MIN, RM_MAX, getOneRm, fullProgramByKey
} from '../programs.js';
import { liftProgramByKey } from '../liftPrograms.js';
import { runningPrograms, runningProgram, maxInfo, correctMax, openEdit, undoEdit, skipNext, lastSkip, undoSkip, isLastSession, breakInfo, applyBreak, keepAfterBreak } from '../programAdmin.js';
import { ask, openSheet, sheetBtn, toast } from './dialog.js';
import { openShareProgram } from './shareSheets.js';
import { openMove, openPast } from './moveSheet.js';
import { openRepeat, openGoals, openTestNow } from './yearTest.js';
import { openRack, openWeekLength } from './yearWeek.js';
import { isYear } from '../yearState.js';
import { escapeHtml, fromIso, fmtDateShort, plural, toNum, fmtKg } from '../util.js';

const link = (tool, key, label, color = 'var(--accentText)') => `<button type="button" data-tool="${tool}" data-prog="${key}" style="border: 0; background: transparent; min-height: 40px; padding: 9px 0; color: ${color}; font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer">${label}</button>`;
const label = l => (l === 'ohp' ? 'OHP' : (LIFTS[l] || { label: 'Hack squat (8RM)' }).label);
const pctText = q => `${q < 1 ? '−' : '+'}${fmtKg(Math.abs(Math.round((q - 1) * 1000) / 10))} %`;

// Card "you are back after N days", or ''.
export function breakHtml(data, r) {
  const b = breakInfo(data, r);
  if (!b) return '';
  return `<div style="background: var(--accentSoft); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 15px; font-weight: 700">${escapeHtml(r.name)}: ${plural(b.days, ['dan', 'dneva', 'dni', 'dni'])} premora</div>
<div style="font-size: 13px">Po tolikšnem premoru začni ${b.pct} % lažje. Opravljeni treningi ostanejo, teže rastejo naprej po programu.</div>
<div style="display: flex; gap: 8px; flex-wrap: wrap">
<button type="button" data-tool="breakApply" data-prog="${r.key}" style="min-height: 40px; padding: 0 14px; border: 0; border-radius: 12px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Znižaj za ${b.pct} %</button>
<button type="button" data-tool="breakKeep" data-prog="${r.key}" style="min-height: 40px; padding: 0 14px; border: 0; border-radius: 12px; background: var(--card); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Pusti teže</button>
</div></div>`;
}
export const breaksHtml = data => runningPrograms(data).map(r => breakHtml(data, r)).join('');

// Everything under a running program's card.
export function toolsHtml(data, key) {
  const r = runningProgram(data, key);
  if (!r) return '';
  const edits = r.lifts.map(l => [l, openEdit(data, r, l)]).filter(([, e]) => e);
  const older = r.lifts.map(l => [l, (r.entry.edits || []).filter(e => e.lift === l && e !== openEdit(data, r, l)).pop()]).filter(([, e]) => e);
  const skip = lastSkip(r);
  const small = t => `<span style="font-size: 13px; color: var(--text2)">${t}</span>`;
  const text = ([l, e]) => { const m = maxInfo(data, r, l); return `${r.lifts.length > 1 ? label(l) + ': ' : ''}${m && m.pctOnly ? pctText(e.kg / e.old) : `max ${fmtKg(Math.round(e.old * 10) / 10)} → ${fmtKg(Math.round(e.kg * 10) / 10)} kg`}`; };
  return `${breakHtml(data, r)}
${edits.length ? `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">${small(`Popravljeno · ${edits.map(text).join(', ')}`)}${link('undoMax', key, 'Razveljavi')}</div>` : ''}
${!edits.length && older.length ? `<div>${small(`Zadnji popravek (${fmtDateShort(fromIso(older[older.length - 1][1].iso))}) · ${older.map(text).join(', ')}`)}</div>` : ''}
${skip ? `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">${small(`Preskočen trening (${fmtDateShort(fromIso(skip.iso))})`)}${link('undoSkip', key, 'Razveljavi')}</div>` : ''}
<div style="display: flex; gap: 4px 16px; flex-wrap: wrap">${link('move', key, 'Prestavi trening')}${link('past', key, 'Vpiši za nazaj')}${link('skip', key, 'Preskoči trening')}${isYear(r.entry) ? link('test', key, 'Vpiši test') + link('repeat', key, 'Ponovi teden') + link('goals', key, 'Letni cilji') + link('week', key, 'Manj treningov ta teden') + link('rack', key, 'Rack doma') : ''}${r.lifts.length ? link('max', key, 'Popravi teže') : ''}${r.kind === 'bench' ? '' : link('share', key, 'Deli s kodo QR')}</div>`;
}

function openMax(key) {
  const data = store.data, r = runningProgram(data, key);
  if (!r) return;
  const infos = r.lifts.map(l => ({ l, m: maxInfo(data, r, l) })).filter(x => x.m);
  const vals = {}, q = {};
  for (const { l } of infos) q[l] = 1;
  const show = l => { const m = infos.find(x => x.l === l).m; return l in vals ? vals[l] : fmtKg(Math.round(m.kg * q[l] * 10) / 10); };
  const quick = [[0.9, '−10 %'], [0.95, '−5 %'], [0.975, '−2,5 %'], [1.025, '+2,5 %'], [1.05, '+5 %']];
  openSheet({
    title: 'Popravi teže',
    inner: () => `<div style="font-size: 14px; color: var(--text2); line-height: 1.4">Za kadar je program ${escapeHtml(r.name)} pretežek ali prelahek. Iz maksa se računajo njegove teže; tvoj 1RM ostane, kot je. Popravek velja od naslednjega treninga.</div>
${infos.map(({ l, m }) => `<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px"><span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 16px; font-weight: 600">${label(l)}</span>${getOneRm(data, l) ? `<span style="font-size: 12px; color: var(--text2)">tvoj 1RM ${fmtKg(getOneRm(data, l))} kg</span>` : ''}</span>
${m.pctOnly ? `<span style="font-size: 16px; font-weight: 600">${q[l] === 1 ? 'brez spremembe' : pctText(q[l])}</span>` : `<label style="display: flex; align-items: center; gap: 6px; color: var(--text2)"><input type="text" inputmode="decimal" data-max="${l}" aria-label="Max za ${label(l)} v kg" value="${show(l)}" style="width: 88px; height: 44px; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 17px; font-weight: 600; color: var(--text)">kg</label>`}</div>
<div style="display: flex; gap: 6px; flex-wrap: wrap">${quick.map(([v, t]) => `<button type="button" data-q="${l}" data-v="${v}" aria-pressed="${q[l] === v}" style="min-height: 36px; padding: 0 11px; border: 0; border-radius: 18px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; ${q[l] === v ? 'background: var(--accent); color: var(--onAccent)' : 'background: var(--fill); color: var(--text)'}">${t}</button>`).join('')}</div>
${m.pctOnly ? '<div style="font-size: 12px; color: var(--text2)">Teže tu sledijo zadnjim treningom, zato jih popraviš v odstotkih.</div>' : ''}
</div>`).join('')}
${sheetBtn('save', 'Shrani', 'primary')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => {
      el.querySelectorAll('[data-max]').forEach(i => i.addEventListener('input', () => { vals[i.dataset.max] = i.value; q[i.dataset.max] = 1; }));
      el.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { const l = b.dataset.q, v = Number(b.dataset.v); q[l] = q[l] === v ? 1 : v; delete vals[l]; sheet.draw(); }));
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="save"]').addEventListener('click', () => {
        const next = [];
        for (const { l, m } of infos) {
          const kg = l in vals ? toNum(vals[l]) : m.kg * q[l];
          if (!(kg >= RM_MIN && kg <= RM_MAX)) { alert(`Vpiši max za ${label(l)} v kg (${RM_MIN}–${RM_MAX}).`); return; }
          // Shown rounded: an untouched field must not count as a correction.
          if (l in vals && Math.abs(kg - m.kg) < 0.06) continue;
          next.push([l, kg]);
        }
        for (const [l, kg] of next) correctMax(store.data, r, l, kg, 'manual');
        store.save();
        sheet.close();
      });
    }
  });
}

async function skip(key) {
  const r = runningProgram(store.data, key);
  if (!r) return;
  const last = isLastSession(r);
  const a = await ask({
    title: 'Preskočim ta trening?',
    text: `${escapeHtml(r.name)}, ${escapeHtml(r.where)}. Program se nadaljuje z naslednjim treningom.${last ? ' <b>To je zadnji trening, zato se program s tem konča.</b>' : ''} Če ga želiš samo narediti drug dan, izberi »Prestavi trening«.`,
    buttons: [{ key: 'yes', label: last ? 'Preskoči in končaj program' : 'Preskoči trening', kind: last ? 'danger' : 'primary' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
  });
  if (a !== 'yes') return;
  const w = store.data.activeWorkout;
  const res = skipNext(store.data, r);
  // A workout already open for the skipped session no longer belongs to it.
  if (w) {
    if (r.kind === 'lift') w.liftSessions = (w.liftSessions || []).filter(s => s.id !== r.entry.id);
    if (r.kind === 'full' && w.programSession && w.programSession.id === r.entry.id) delete w.programSession;
  }
  store.save();
  toast(res === 'closed' ? 'Program je končan.' : 'Trening preskočen.');
}

export function wireTools(root) {
  const on = (tool, fn) => root.querySelectorAll(`[data-tool="${tool}"]`).forEach(b => b.addEventListener('click', e => { e.preventDefault(); fn(b.dataset.prog); }));
  const withRun = fn => key => { const r = runningProgram(store.data, key); if (r) { fn(r); store.save(); } };
  on('skip', skip);
  const slotOf = key => (key.startsWith('lift:') ? key.slice(5) : key);
  on('move', key => openMove(slotOf(key)));
  on('past', key => openPast(slotOf(key)));
  on('max', openMax);
  on('test', () => openTestNow());
  on('repeat', openRepeat);
  on('goals', openGoals);
  on('week', openWeekLength);
  on('rack', openRack);
  on('share', key => { const r = runningProgram(store.data, key); if (r) openShareProgram(r.kind, r.kind === 'full' ? fullProgramByKey(r.entry.key) : liftProgramByKey(r.entry.key)); });
  on('undoMax', withRun(r => r.lifts.forEach(l => undoEdit(store.data, r, l))));
  on('undoSkip', withRun(undoSkip));
  on('breakKeep', withRun(keepAfterBreak));
  on('breakApply', withRun(r => { const b = breakInfo(store.data, r); if (b) applyBreak(store.data, r, b.pct); }));
}

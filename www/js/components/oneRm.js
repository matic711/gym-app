// The 1RM of the four lifts: one sheet to change them, opened from everywhere
// they are shown.
import { store } from '../state.js';
import { readOneRm, RM_MIN, RM_MAX, LIFTS, CORE, getOneRm, setOneRm, estimateOneRm, sessionsOf, sessionPrescription, fmtKg } from '../programs.js';
import { liftProgramByKey, liftPrescription } from '../liftPrograms.js';
import { sessionsFor, sessionPlan } from '../experiment.js';
import { BAR } from '../programTweaks.js';
import { same } from '../programEngine.js';
import { runningPrograms, maxInfo, correctMax, oneRmChanged } from '../programAdmin.js';
import { ask, openSheet, sheetBtn } from './dialog.js';
import { escapeHtml } from '../util.js';

const RM_HINT = 'Največja teža, ki jo dvigneš enkrat. Če je ne veš: teža, ki jo zmoreš petkrat, plus 15 %.';
const kgText = kg => `${fmtKg(Math.round(kg * 10) / 10)} kg`;

// focus: the lift to type first; starting: lifts whose program is being replaced
// just now, so it is not worth correcting; onSave runs after saving.
export function openOneRm({ focus = '', starting = [], onSave } = {}) {
  const data = store.data;
  const before = Object.fromEntries(CORE.map(l => [l, getOneRm(data, l) ? fmtKg(getOneRm(data, l)) : '']));
  const typed = { ...before };
  const used = l => runningPrograms(data).filter(r => r.lifts.includes(l)).map(r => ({ r, m: maxInfo(data, r, l) })).filter(x => x.m && !x.m.pctOnly);
  const row = (l, i) => {
    const est = before[l] ? null : readOneRm(estimateOneRm(data, l));
    const runs = used(l).map(({ r, m }) => `${escapeHtml(r.name)}: max ${kgText(m.kg)}`);
    return `<div style="${i ? 'border-top: 1px solid var(--line); ' : ''}padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><label for="rm-${l}" style="font-size: 16px; font-weight: 600">${LIFTS[l].label}</label>${runs.map(t => `<span style="font-size: 12px; color: var(--text2)">${t}</span>`).join('')}
${est ? `<button type="button" data-est="${l}" data-v="${fmtKg(est)}" style="border: 0; background: transparent; padding: 4px 0; color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer">Ocena iz treningov: ${kgText(est)}</button>` : ''}</div>
<div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; color: var(--text2)"><input id="rm-${l}" type="text" inputmode="decimal" autocomplete="off" data-one-rm="${l}" value="${escapeHtml(typed[l])}" placeholder="—" style="width: 84px; height: 44px; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 17px; font-weight: 600; color: var(--text)">kg</div>
</div>`;
  };
  openSheet({
    title: 'Tvoj 1RM',
    inner: () => `<div style="font-size: 14px; color: var(--text2); line-height: 1.4">${RM_HINT}</div>
<div style="background: var(--card); border-radius: 16px; overflow: hidden">${CORE.map(row).join('')}</div>
${sheetBtn('save', 'Shrani', 'primary')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => {
      el.querySelectorAll('[data-one-rm]').forEach(i => i.addEventListener('input', () => { typed[i.dataset.oneRm] = i.value; }));
      el.querySelectorAll('[data-est]').forEach(b => b.addEventListener('click', () => { typed[b.dataset.est] = b.dataset.v; sheet.draw(); }));
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="save"]').addEventListener('click', async () => {
        const next = [];
        for (const l of CORE) {
          if (typed[l].trim() === before[l]) continue;
          const kg = readOneRm(typed[l]);
          if (!kg) { alert(`${LIFTS[l].label}: vpiši 1RM od ${RM_MIN} do ${RM_MAX} kg.`); el.querySelector(`[data-one-rm="${l}"]`).focus(); return; }
          next.push([l, kg]);
        }
        const open = [];
        for (const [l, kg] of next) {
          setOneRm(store.data, l, kg);
          open.push(...oneRmChanged(store.data, l, kg).filter(() => !starting.includes(l)));
        }
        if (next.length) store.save();
        sheet.close();
        if (onSave) onSave();
        if (open.length) askPrograms(open);
      });
      if (focus) { const i = el.querySelector(`[data-one-rm="${focus}"]`); i.focus(); i.select(); focus = ''; }
    }
  });
}

// Programs under way keep their own max; the new 1RM is used only when wanted.
async function askPrograms(list) {
  const a = await ask({
    title: list.length > 1 ? 'Popravim tudi programe?' : 'Popravim tudi program?',
    text: `${list.map(x => `<div>${escapeHtml(x.r.name)}${x.r.lifts.length > 1 ? `, ${LIFTS[x.lift].label}` : ''}: max ${kgText(x.old)} → <b>${kgText(x.kg)}</b></div>`).join('')}<div style="margin-top: 8px">Velja od naslednjega treninga; opravljeni treningi se ne spremenijo.</div>`,
    buttons: [{ key: 'yes', label: list.length > 1 ? 'Popravi programe' : 'Popravi program', kind: 'primary' }, { key: 'no', label: 'Pusti, kot je', kind: 'quiet' }]
  });
  if (a !== 'yes') return;
  for (const x of list) {
    const r = runningPrograms(store.data).find(y => y.key === x.r.key && y.entry.id === x.r.entry.id);
    if (r) correctMax(store.data, r, x.lift, x.kg, 'manual');
  }
  store.save();
}

// Top set of the lift itself in the lightest and in the heaviest workout of the
// whole program, at this 1RM.
const nothing = { workouts: [], wellness: {}, settings: { progression: {} }, templates: [] };
export function weightRange(kind, key, lift, kg) {
  const entry = { id: 'preview', key, startISO: '2026-01-05' };
  const plans = kind === 'bench' ? sessionsFor({ key }).map((_, i) => ({ exercises: [{ name: LIFTS.bench.name, ...sessionPlan(nothing, { ...entry, basis: kg }, i) }] }))
    : kind === 'full' ? sessionsOf({ key }).map((_, i) => sessionPrescription(nothing, { ...entry, oneRm: { [lift]: kg } }, i))
      : liftProgramByKey(key).build().map((_, i) => liftPrescription(nothing, { ...entry, lift, oneRm: kg }, i));
  const tops = plans.map(p => Math.max(0, ...(p ? p.exercises : []).filter(e => same(e.name, LIFTS[lift].name)).flatMap(e => e.rows).filter(r => r.working).map(r => r.kg || 0))).filter(kg => kg > 0);
  return tops.length ? [Math.min(...tops), Math.max(...tops)] : null;
}

// Programs are written for people who lift more than the empty bar in every
// workout, and some add the same kilos for everybody. A hint when this 1RM is too
// low for that, '' when it is fine.
const TOO_MUCH = 1.25;
export function tooLightNote(kind, key, lift, kg) {
  if (!(kg > 0) || kg >= 100) return '';
  const range = weightRange(kind, key, lift, kg);
  const fits = (r, m) => !r || (r[0] >= BAR && r[1] <= m * TOO_MUCH);
  if (fits(range, kg)) return '';
  let from = Math.ceil(kg / 5) * 5;
  while (from < 100 && !fits(weightRange(kind, key, lift, from), from)) from += 5;
  const why = range[1] > kg * TOO_MUCH ? `bi najtežja serija prišla na ${fmtKg(range[1])} kg` : `so nekateri treningi lažji od prazne palice (${BAR} kg)`;
  return `${LIFTS[lift].label}: pri 1RM ${fmtKg(kg)} kg ${why}. Program je primeren od približno ${from} kg naprej.`;
}

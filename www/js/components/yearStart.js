// The sheet that starts the one-year program: the four maxes it begins from, the
// goals at the end of the year, the rack at home, the first week and the days, and
// what stops. With a first week still to come nothing changes until then.
import { store } from '../state.js';
import { LIFTS, RM_MIN, RM_MAX, getOneRm, estimateOneRm, fullProgramByKey } from '../programs.js';
import { DAY_SHORT, comingSessions } from '../weekPlan.js';
import { beginYear, replacedByYear, setWaiting, waitingYear } from '../yearWaiting.js';
import { YEAR, YEAR_LIFTS, YEAR_KEY, SUGGESTED_DAYS, DAYS_PER_WEEK, liftName, testReps, daysFit, missingGaps, bestRecent, plannedMost, goalMax, setText, rackText } from '../yearState.js';
import { openSheet, sheetBtn, toast } from './dialog.js';
import { openPreview } from './previewSheet.js';
import { addDays, dayStr, escapeHtml, fmtDate, fmtDateShort, fmtKg, fromIso, isoDate, startOfWeek, toNum } from '../util.js';

const text = (t, color = 'var(--text2)') => `<div style="font-size: 13px; line-height: 1.4; color: ${color}">${t}</div>`;
const input = (attr, l, v, label) => `<label style="display: flex; align-items: center; gap: 6px; color: var(--text2); font-size: 14px"><input type="text" inputmode="decimal" autocomplete="off" ${attr}="${l}" aria-label="${label}" value="${escapeHtml(v)}" placeholder="kg" style="width: 88px; height: 44px; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 17px; font-weight: 600; color: var(--text)">kg</label>`;
const line = (label, sub, right) => `<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px"><span style="display: flex; flex-direction: column; gap: 2px; min-width: 0"><span style="font-size: 14px; font-weight: 600">${label}</span>${sub ? `<span style="font-size: 12px; color: var(--text2)">${sub}</span>` : ''}</span>${right}</div>`;
const chip = (attr, v, label, on) => `<button type="button" ${attr}="${v}" aria-pressed="${on}" style="height: 40px; padding: 0 12px; border: 0; border-radius: 20px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--card); color: var(--text);'}">${label}</button>`;
const field = (label, inner) => `<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: var(--text2)">${label}</span>${inner}</div>`;
const repsWord = r => (r === 1 ? '1 ponovitev' : `${r} ${r < 5 ? 'ponovitve' : 'ponovitev'}`);

// What the sheet starts with, also used by the preview in the library.
export function yearDefaults(data, now = new Date()) {
  const known = Object.fromEntries(YEAR_LIFTS.map(l => [l, LIFTS[l] ? getOneRm(data, l) : null]));
  const best = Object.fromEntries(YEAR_LIFTS.map(l => [l, bestRecent(data, l, now)]));
  const first = l => known[l] || (LIFTS[l] ? estimateOneRm(data, l, now) : best[l] ? Math.floor(best[l].value / 2.5) * 2.5 : null);
  const monday = startOfWeek(now), weeks = [...new Set([0, 1, 2, 3, 4].map(i => isoDate(addDays(monday, 7 * i))).concat(YEAR.startISO > isoDate(addDays(monday, 28)) ? [YEAR.startISO] : []))];
  return { known, best, oneRm: Object.fromEntries(YEAR_LIFTS.map(l => [l, first(l)])), weeks, startISO: weeks.includes(YEAR.startISO) ? YEAR.startISO : weeks[now.getDay() === 1 ? 0 : 1], days: [...SUGGESTED_DAYS] };
}

export function openYearStart(now = new Date()) {
  const data = store.data, prog = fullProgramByKey(YEAR_KEY), { stop, keep } = replacedByYear(data), set = waitingYear(data), goal = data.settings.goalPerWeek;
  const { known, best, oneRm: first, weeks, ...suggested } = yearDefaults(data, now), typed = o => Object.fromEntries(YEAR_LIFTS.map(l => [l, o[l] ? fmtKg(o[l]) : '']));
  const maxes = typed(set ? set.maxes : first), goals = typed(set ? set.goalKg : {});
  let { startISO, days } = suggested, homeRack = set ? set.homeRack : null;
  if (set && weeks.includes(set.startISO)) startISO = set.startISO;
  if (set) days = [...set.days];
  const maxLabel = l => `${YEAR.lifts[l].baseReps}RM`, later = () => startISO > isoDate(now);

  const warn = () => {
    const up = Math.min(DAYS_PER_WEEK, days.length);
    return [
      later() ? `Do ${fmtDate(fromIso(startISO))} se nič ne spremeni: tedenski plan, 1RM in programi, ki tečejo, ostanejo, kot so.` : '',
      stop.length ? `${later() ? 'Tisti dan' : 'Takoj'} se ustavi: ${stop.map(s => s.name).join(', ')}. Opravljeni treningi ostanejo.` : '',
      goal > 0 && goal < up ? `Tedenski cilj se ${later() ? 'tisti dan' : 'takoj'} dvigne s ${goal} na ${up} treningov, opomniki sledijo dnevom programa.` : ''
    ].filter(Boolean);
  };

  // What is wrong with the numbers, by field; {} when the program can start.
  const problem = () => {
    for (const l of YEAR_LIFTS) {
      const m = toNum(maxes[l]), g = toNum(goals[l]);
      if (!(m >= RM_MIN && m <= RM_MAX)) return { l, f: 'max', t: `${liftName(l)}: vpiši začetni ${maxLabel(l)} (${RM_MIN}–${RM_MAX} kg).` };
      if (!(g >= RM_MIN && g <= RM_MAX)) return { l, f: 'goal', t: `${liftName(l)}: vpiši cilj ob koncu leta.` };
    }
    if (homeRack == null) return { f: 'rack', l: 'yes', t: 'Odgovori na vprašanje o racku.' };
    return days.length ? null : { t: 'Izberi dneve treninga.' };
  };
  const goalNote = l => {
    const m = toNum(maxes[l]), g = toNum(goals[l]), r = testReps[l];
    if (!(m > 0)) return '';
    const most = plannedMost(l, m);
    if (g > 0 && goalMax(l, g) <= m) return 'To že zmoreš. Program bo sproti predlagal višji cilj.';
    if (g > most) return `Program načrtuje v letu največ do ${setText(l, most)}. Cilj lahko vseeno ostane.`;
    return `program v letu načrtuje največ do ${fmtKg(most)} kg${r > 1 ? ` × ${r}` : ''}`;
  };
  const source = l => (known[l] ? 'tvoj 1RM v aplikaciji' : first[l] ? 'ocena iz treningov' : 'ni podatkov') + (best[l] ? ` · najboljša serija ${fmtKg(best[l].kg)} × ${best[l].reps}, ${fmtDateShort(fromIso(best[l].iso))}` : '');

  let bad = null;
  openSheet({
    title: prog.name,
    inner: () => `${text(escapeHtml(prog.origin), 'var(--accentText)')}
${text('Teže programa se računajo iz teh maksov, zato vpiši, kar zmoreš zdaj. Cilj vpiši za toliko ponovitev, kot jih ima test dviga.')}
${YEAR_LIFTS.map(l => `<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px">
<div style="font-size: 16px; font-weight: 700">${liftName(l)}</div>
${line(`Začetni ${maxLabel(l)}`, `<span data-source="${l}">${source(l)}</span>`, input('data-max', l, maxes[l], `${liftName(l)}, začetni ${maxLabel(l)} v kg`))}
${line(`Cilj ob koncu leta × ${testReps[l]}`, `<span data-goal-note="${l}">${goalNote(l)}</span>`, input('data-goal', l, goals[l], `${liftName(l)}, cilj za ${repsWord(testReps[l])} v kg`))}
${l === 'hack' ? text(YEAR.lifts.hack.variantNote) : ''}
</div>`).join('')}
${field('Je doma rack z varnostnimi prečkami?', `<div style="display: flex; gap: 6px; flex-wrap: wrap">${[['yes', 'Da', true], ['no', 'Ne', false]].map(([k, label, v]) => chip('data-rack', k, label, homeRack === v)).join('')}</div>${text(rackText(homeRack))}`)}
${field('Prvi teden programa', `<div style="display: flex; gap: 6px; flex-wrap: wrap">${weeks.map(w => chip('data-week', w, fmtDateShort(fromIso(w)), w === startISO)).join('')}</div>`)}
${field(`Dnevi treninga (${DAYS_PER_WEEK}× na teden)`, `<div style="display: flex; gap: 6px; flex-wrap: wrap">${DAY_SHORT.map((d, i) => chip('data-wd', i, d, days.includes(i))).join('')}</div>`)}
${days.length >= DAYS_PER_WEEK && !daysFit(days) ? text(`${missingGaps(days).map(escapeHtml).join(' ')} Pri teh dnevih ga ni. Začneš lahko vseeno.`, 'var(--mood)') : ''}
${days.length && days.length < DAYS_PER_WEEK ? text(`Izbrani dnevi: ${days.length}. Teden programa bo zato trajal dlje, noben trening ne odpade.`, 'var(--mood)') : ''}
${warn().map(t => text(escapeHtml(t), 'var(--mood)')).join('')}${keep.map(n => text(`${escapeHtml(n)} teče naprej poleg tega programa.`)).join('')}
${bad ? `<div role="alert" style="font-size: 14px; font-weight: 600; color: var(--danger)">${bad}</div>` : ''}
${sheetBtn('start', later() ? `Nastavi začetek ${fmtDate(fromIso(startISO))}` : 'Začni program', 'primary')}${sheetBtn('preview', 'Predogled treningov')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => {
      const redraw = fn => { fn(); bad = null; sheet.draw(); };
      const typing = (attr, to) => el.querySelectorAll(`[data-${attr}]`).forEach(i => i.addEventListener('input', () => {
        const l = i.dataset[attr];
        to[l] = i.value;
        el.querySelector(`[data-goal-note="${l}"]`).textContent = goalNote(l);
      }));
      typing('max', maxes); typing('goal', goals);
      el.querySelectorAll('[data-week]').forEach(b => b.addEventListener('click', () => redraw(() => { startISO = b.dataset.week; })));
      el.querySelectorAll('[data-wd]').forEach(b => b.addEventListener('click', () => redraw(() => { const i = Number(b.dataset.wd); days = days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort((a, z) => a - z); })));
      el.querySelectorAll('[data-rack]').forEach(b => b.addEventListener('click', () => redraw(() => { homeRack = b.dataset.rack === 'yes'; })));
      el.querySelector('[data-key="cancel"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="preview"]').addEventListener('click', () => {
        const kg = o => Object.fromEntries(YEAR_LIFTS.map(l => [l, toNum(o[l])]).filter(([, v]) => v >= RM_MIN && v <= RM_MAX));
        openPreview({ kind: 'full', key: YEAR_KEY, options: () => ({ oneRm: kg(maxes), goalKg: kg(goals), startISO, days, ...(homeRack == null ? {} : { homeRack }) }), now });
      });
      el.querySelector('[data-key="start"]').addEventListener('click', () => {
        const p = problem();
        if (p) {
          bad = p.t; sheet.draw();
          if (p.l) { const i = el.querySelector(`[data-${p.f}="${p.l}"]`); i.focus(); i.scrollIntoView({ block: 'center' }); }
          return;
        }
        const d = store.data, num = o => Object.fromEntries(YEAR_LIFTS.map(l => [l, toNum(o[l])]));
        const start = { maxes: num(maxes), goalKg: num(goals), startISO, days, homeRack };
        if (later()) setWaiting(d, start); else beginYear(d, start, now);
        store.save();
        sheet.close();
        if (later()) { toast(`Program se začne ${dayStr(startISO, now)}. Do takrat se nič ne spremeni.`); return; }
        const [next] = comingSessions(d, 'full', now);
        toast(`Program je pripravljen.${next ? ` Prvi trening: ${dayStr(next.iso, now)}.` : ''}`);
      });
    }
  });
}

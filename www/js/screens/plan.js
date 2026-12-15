import { store } from '../state.js';
import { escapeHtml } from '../util.js';
import { DAY_NAMES, weekPlanOf, plannableLifts, liftDays } from '../weekPlan.js';

function template(data) {
  const plan = weekPlanOf(data);
  const lifts = plannableLifts(data);
  const counts = lifts.map(l => {
    const n = liftDays(data, l.lift).length;
    return `<div style="font-size: 13px; color: ${n === l.perWeek ? 'var(--text2)' : 'var(--mood)'}">${escapeHtml(l.label)}: ${n} od ${l.perWeek} dni na teden${n === l.perWeek ? '' : n < l.perWeek ? ' — izberi še ' + (l.perWeek - n) : ' — preveč'}</div>`;
  }).join('');
  const days = plan.days.map((d, i) => `<section style="background: var(--card); border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
<span style="font-size: 16px; font-weight: 700">${DAY_NAMES[i]}</span>
<select data-day="${i}" aria-label="Trening za ${DAY_NAMES[i]}" style="max-width: 60%; height: 38px; border: 0; border-radius: 10px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; padding: 0 10px">
<option value="">Počitek / brez predloge</option>
${data.templates.map(t => `<option value="${t.id}" ${d.templateId === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
</select>
</div>
${lifts.length ? `<div style="display: flex; gap: 6px; flex-wrap: wrap">${lifts.map(l => {
    const on = d.lifts.includes(l.lift);
    return `<button type="button" data-lift="${l.lift}" data-dayi="${i}" aria-pressed="${on}" style="height: 32px; padding: 0 12px; border: 0; border-radius: 16px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">${escapeHtml(l.label)}</button>`;
  }).join('')}</div>` : ''}
</section>`).join('');
  return `
<header style="padding: 16px 12px 0 8px">
<a href="#" data-action="back" style="height: 44px; padding: 0 8px; display: inline-flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
Nazaj
</a>
</header>
<main style="padding: 4px 20px 24px; display: flex; flex-direction: column; gap: 12px">
<div style="display: flex; flex-direction: column; gap: 4px">
<h1 style="margin: 0; font-size: 30px; line-height: 1.15; font-weight: 700; letter-spacing: -0.02em">Tedenski plan</h1>
<div style="font-size: 14px; color: var(--text2)">Kaj treniraš kateri dan. Na Domov se pokaže, kaj je na vrsti danes, in trening se sestavi sam: najprej dvigi iz programov, nato vaje iz predloge.</div>
</div>
${counts ? `<div style="display: flex; flex-direction: column; gap: 2px">${counts}</div>` : '<div style="font-size: 13px; color: var(--text2)">Ko zaženeš program za dvig (Programi) ali bench eksperiment, ga tukaj razporediš po dnevih.</div>'}
${days}
</main>`;
}

export function mount(root, ctx) {
  function render() {
    root.innerHTML = template(store.data);
    root.querySelector('[data-action="back"]').addEventListener('click', (e) => {
      e.preventDefault();
      if (history.length > 1) history.back(); else ctx.navigate('trening');
    });
    root.querySelectorAll('select[data-day]').forEach(sel => sel.addEventListener('change', () => {
      weekPlanOf(store.data).days[Number(sel.dataset.day)].templateId = sel.value || null;
      store.save();
    }));
    root.querySelectorAll('[data-lift]').forEach(b => b.addEventListener('click', () => {
      const d = weekPlanOf(store.data).days[Number(b.dataset.dayi)];
      const l = b.dataset.lift;
      d.lifts = d.lifts.includes(l) ? d.lifts.filter(x => x !== l) : [...d.lifts, l];
      store.save();
    }));
  }
  render();
  return store.subscribe(render);
}

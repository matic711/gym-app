import { store } from '../state.js';
import { escapeHtml, isoDate, addDays, startOfWeek, fromIso, fmtDateShort } from '../util.js';
import { DAY_NAMES, weekPlanOf, plannableLifts, liftDays, planConfigured } from '../weekPlan.js';
import { scheduleAhead, waitingYear } from '../yearWaiting.js';
import { openMove } from '../components/moveSheet.js';

let tab = null;      // 'razpored' | 'dnevi' — kept while the app runs
let extraWeeks = 0;  // "Pokaži še 2 tedna"

const capsLabel = 'font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase';
const cardStyle = 'background: var(--card); border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; box-shadow: var(--shadow)';

function tabsHtml(current) {
  const b = (id, label) => `<button type="button" data-tab="${id}" aria-pressed="${current === id}" style="flex: 1; height: 36px; border: 0; border-radius: 10px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${current === id ? 'background: var(--card); color: var(--text); box-shadow: var(--shadow);' : 'background: transparent; color: var(--text2);'}">${label}</button>`;
  return `<div role="tablist" style="display: flex; gap: 4px; padding: 3px; border-radius: 12px; background: var(--fill)">${b('razpored', 'Razpored')}${b('dnevi', 'Dnevi v tednu')}</div>`;
}

// soon: of a program that has not begun yet, so nothing in it can be moved.
function itemHtml(it, soon) {
  const rows = it.exercises.map(e => `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; border-top: 1px solid var(--line); padding-top: 5px">
<span style="font-weight: 600; min-width: 0">${escapeHtml(e.name)}</span>
<span style="color: var(--text2); text-align: right">${escapeHtml(e.title)}</span>
</div>`).join('');
  return `<div style="display: flex; flex-direction: column; gap: 4px">
<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px"><span style="${capsLabel}; color: var(--accentText); min-width: 0">${escapeHtml(it.head)}${it.test ? ' · test' : ''}</span>${soon ? '' : `<button type="button" data-move="${it.lift}" data-ord="${it.ord}" style="min-height: 40px; margin: -8px -6px -8px 0; padding: 0 6px; border: 0; background: transparent; color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; flex-shrink: 0; cursor: pointer">Prestavi</button>`}</div>
<div style="font-size: 13px; color: var(--text2)">${escapeHtml(it.where)}${it.moved ? ' · prestavljeno' : ''}</div>
${rows}
</div>`;
}

function dayHtml(data, d, todayIso) {
  const date = fromIso(d.iso);
  const isToday = d.iso === todayIso, waiting = waitingYear(data), soon = !!waiting && waiting.startISO <= d.iso;
  const head = `<div style="display: flex; align-items: baseline; gap: 8px">
<span style="font-size: 16px; font-weight: 700">${DAY_NAMES[d.dayIndex]}</span>
<span style="font-size: 13px; color: var(--text2)">${fmtDateShort(date)}</span>
${isToday ? `<span style="margin-left: auto; font-size: 12px; font-weight: 600; color: var(--onAccent); background: var(--accent); border-radius: 10px; padding: 2px 8px">danes</span>` : ''}
</div>`;
  if (d.iso < todayIso) {
    const done = data.workouts.filter(w => w.dateISO === d.iso);
    return `<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 2px 4px; font-size: 14px; color: var(--text2)">
<span>${DAY_NAMES[d.dayIndex]} ${fmtDateShort(date)}</span>
<span style="text-align: right; ${done.length ? 'color: var(--good); font-weight: 600' : ''}">${done.length ? `✓ ${escapeHtml(done.map(w => w.name).join(', '))}` : 'brez treninga'}</span>
</div>`;
  }
  const doneToday = isToday ? data.workouts.filter(w => w.dateISO === d.iso) : [];
  if (!d.items.length && !d.tpl && !doneToday.length) {
    return `<div style="display: flex; justify-content: space-between; gap: 8px; padding: 2px 4px; font-size: 14px; color: var(--text2)"><span>${DAY_NAMES[d.dayIndex]} ${fmtDateShort(date)}</span><span>počitek</span></div>`;
  }
  const tpl = d.tpl ? `<div style="display: flex; flex-direction: column; gap: 2px">
<div style="${capsLabel}; color: var(--accentText)">Predloga · ${escapeHtml(d.tpl.name)}</div>
<div style="font-size: 13px; color: var(--text2)">${escapeHtml(d.tpl.exercises.map(e => e.name).join(', '))}</div>
</div>` : '';
  const done = doneToday.length ? `<div style="font-size: 13px; font-weight: 600; color: var(--good)">✓ Opravljeno: ${escapeHtml(doneToday.map(w => w.name).join(', '))}</div>` : '';
  return `<section style="${cardStyle}${isToday ? '; outline: 2px solid var(--accent); outline-offset: -2px' : ''}">
${head}
${done}
${d.items.map(it => itemHtml(it, soon)).join('')}
${tpl}
</section>`;
}

function scheduleHtml(data) {
  const now = new Date();
  const todayIso = isoDate(now);
  const weeks = 2 + extraWeeks;
  const until = isoDate(addDays(startOfWeek(now), weeks * 7 - 1));
  const days = scheduleAhead(data, now, until);
  const lifts = plannableLifts(data);
  const unplanned = lifts.filter(l => !liftDays(data, l.lift).length);
  const parts = [];
  for (let w = 0; w < weeks; w++) {
    const wd = days.slice(w * 7, w * 7 + 7);
    if (!wd.length) break;
    const from = fromIso(wd[0].iso), to = fromIso(wd[wd.length - 1].iso);
    const label = w === 0 ? 'Ta teden' : w === 1 ? 'Naslednji teden' : `Teden ${fmtDateShort(from)} – ${fmtDateShort(to)}`;
    parts.push(`<div style="${capsLabel}; color: var(--text2); padding-top: 6px">${label}</div>`);
    parts.push(...wd.map(d => dayHtml(data, d, todayIso)));
  }
  const anything = days.some(d => d.items.length || d.tpl);
  return `${unplanned.length ? `<div style="font-size: 13px; color: var(--mood)">${unplanned.map(l => escapeHtml(l.label)).join(', ')}: še ni razporejen po dnevih — izberi dneve v zavihku »Dnevi v tednu«.</div>` : ''}
${anything ? '<div style="font-size: 13px; color: var(--text2)">Serije, ponovitve in teže za vsak trening vnaprej. Teže za naprej so iz trenutnih maksov — po AMAP serijah in testih se lahko še spremenijo.</div>' : '<div style="font-size: 13px; color: var(--text2)">Ko v zavihku »Dnevi v tednu« razporediš programe in predloge, se tukaj pokaže, kaj točno treniraš kateri dan.</div>'}
${parts.join('\n')}
${extraWeeks < 10 ? `<button type="button" data-action="more" style="height: 40px; border: 0; border-radius: 12px; background: var(--fill); color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Pokaži še 2 tedna</button>` : ''}`;
}

function daysHtml(data) {
  const plan = weekPlanOf(data);
  const lifts = plannableLifts(data);
  const counts = lifts.map(l => {
    const n = liftDays(data, l.lift).length;
    return `<div style="font-size: 13px; color: ${n === l.perWeek ? 'var(--text2)' : 'var(--mood)'}">${escapeHtml(l.label)}: ${n} od ${l.perWeek} dni na teden${n === l.perWeek ? '' : n < l.perWeek ? ' — izberi še ' + (l.perWeek - n) : ' — preveč'}</div>`;
  }).join('');
  const days = plan.days.map((d, i) => `<section style="${cardStyle}; gap: 10px">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
<span style="font-size: 16px; font-weight: 700">${DAY_NAMES[i]}</span>
<select data-day="${i}" aria-label="Trening za ${DAY_NAMES[i]}" style="max-width: 60%; height: 38px; border: 0; border-radius: 10px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; padding: 0 10px">
<option value="">Počitek / brez predloge</option>
${data.templates.map(t => `<option value="${escapeHtml(t.id)}" ${d.templateId === t.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
</select>
</div>
${lifts.length ? `<div style="display: flex; gap: 6px; flex-wrap: wrap">${lifts.map(l => {
    const on = d.lifts.includes(l.lift);
    return `<button type="button" data-lift="${l.lift}" data-dayi="${i}" aria-pressed="${on}" style="height: 32px; padding: 0 12px; border: 0; border-radius: 16px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">${escapeHtml(l.label)}</button>`;
  }).join('')}</div>` : ''}
</section>`).join('');
  return `${counts ? `<div style="display: flex; flex-direction: column; gap: 2px">${counts}</div>` : '<div style="font-size: 13px; color: var(--text2)">Ko zaženeš program (Programi) ali bench eksperiment, ga tukaj razporediš po dnevih.</div>'}
${days}`;
}

function template(data) {
  if (!tab) tab = planConfigured(data) ? 'razpored' : 'dnevi';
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
<div style="font-size: 14px; color: var(--text2)">Kaj treniraš kateri dan. Na Domov se pokaže, kaj je na vrsti danes, in trening se sestavi sam: najprej dvigi iz programov, nato vaje iz predloge. Če kateri dan ne uspe, trening prestavi.</div>
</div>
${tabsHtml(tab)}
${tab === 'razpored' ? scheduleHtml(data) : daysHtml(data)}
</main>`;
}

export function mount(root, ctx) {
  function render() {
    root.innerHTML = template(store.data);
    root.querySelector('[data-action="back"]').addEventListener('click', (e) => {
      e.preventDefault();
      if (history.length > 1) history.back(); else ctx.navigate('trening');
    });
    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; render(); }));
    root.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => openMove(b.dataset.move, Number(b.dataset.ord))));
    root.querySelector('[data-action="more"]')?.addEventListener('click', () => { extraWeeks += 2; render(); });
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

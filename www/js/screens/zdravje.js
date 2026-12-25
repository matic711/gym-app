import { store } from '../state.js';
import { isoDate, addDays, fmtDate, fmtDateShort, fromIso, escapeHtml, toNum, daysApart } from '../util.js';
import { SKIP_REASONS, skipOf } from '../reminders.js';
import { sleepMinutes } from '../analysis.js';

const MOOD_MOUTHS = ['M8 17a4.5 4.5 0 0 1 8 0', 'M8.5 16.5c1.2-1.2 5.8-1.2 7 0', 'M8.5 15.5h7', 'M8.5 14.5a4 4 0 0 0 7 0', 'M7.5 13.5a4.5 4.5 0 0 0 9 0z'];
const MOOD_LABELS = ['Slabo', 'Meh', 'V redu', 'Dobro', 'Odlično'];

// What was not entered stays null: averages and correlations skip it.
const EMPTY = { weight: null, bed: null, wake: null, quality: null, mood: null, energy: null, stress: null, note: '' };
const isEmpty = d => !['weight', 'bed', 'wake', 'quality', 'mood', 'energy', 'stress', 'waist'].some(k => d[k] != null && d[k] !== '') && !String(d.note || '').trim();

// The latest entry before `iso` that has the field: { iso, e } or null.
function lastWith(data, iso, has) {
  let best = null;
  for (const [d, e] of Object.entries(data.wellness)) if (d < iso && has(e) && (!best || d > best.iso)) best = { iso: d, e };
  return best;
}

function relLabel(date, today) {
  const diff = daysApart(isoDate(today), isoDate(date));
  if (diff === 0) return `Danes, ${fmtDate(date)}`;
  if (diff === -1) return `Včeraj, ${fmtDate(date)}`;
  return fmtDate(date);
}

const num1 = w => (w == null ? '' : (Math.round(w * 10) / 10).toFixed(1).replace('.', ','));
const inRange = (v, lo, hi) => { const n = toNum(v); return n != null && n > lo && n < hi ? Math.round(n * 10) / 10 : null; };

export function mount(root, ctx) {
  // Morning check-in: the router shows this screen instead of any other until
  // today is logged. Nothing is saved until the user confirms.
  const gate = ctx.params.jutro === '1';
  let selectedDate = new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(ctx.params.date || '')) {
    const picked = fromIso(ctx.params.date);
    if (picked <= selectedDate) selectedDate = picked;
  }
  let draft = null;
  let skipOpen = false;
  let error = '';
  const toggles = store.data.settings.toggles || {};
  const on = key => toggles[key] !== false;
  // In the morning the weight has to be typed in (no pre-filled yesterday's value).
  const needWeight = gate && on('trackWeight');

  const load = () => { draft = { ...EMPTY, ...(store.data.wellness[isoDate(selectedDate)] || {}) }; error = ''; };
  const lastWeight = () => lastWith(store.data, isoDate(selectedDate), e => e.weight != null)?.e.weight ?? null;

  // Outside the morning check-in every change is saved at once.
  function persist(force) {
    if (gate && !force) return;
    const iso = isoDate(selectedDate);
    if (isEmpty(draft)) { if (!store.data.wellness[iso]) return; delete store.data.wellness[iso]; }
    else store.data.wellness[iso] = { ...draft };
    store.save();
  }

  const card = (id, color, icon, title, right, inner) => `
<section aria-labelledby="${id}" style="background: var(--card); border-radius: 22px; padding: 18px; display: flex; flex-direction: column; gap: 14px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
<h2 id="${id}" style="margin: 0; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; color: ${color}">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>${title}</h2>
${right}
</div>
${inner}
</section>`;
  const none = '<span style="font-weight: 500; color: var(--text2)">ni vpisano</span>';

  function weightCard(iso) {
    const last = lastWith(store.data, iso, e => e.weight != null);
    const dates = Object.keys(store.data.wellness).filter(d => store.data.wellness[d].weight != null).sort();
    const start = dates.length ? store.data.wellness[dates[0]].weight : null, goal = store.data.settings.goalWeightKg;
    const now = draft.weight ?? (last ? last.e.weight : null);
    const span = start != null && goal ? start - goal : 0;
    const pct = span && now != null ? Math.max(0, Math.min(100, Math.round((start - now) / span * 100))) : 0;
    const btn = (action, label, t) => `<button type="button" aria-label="${label}" data-action="${action}" style="width: 48px; height: 48px; border: 0; border-radius: 24px; background: var(--fill); color: var(--text); font-size: 24px; font-weight: 500; cursor: pointer; flex-shrink: 0">${t}</button>`;
    return card('h-teza', 'var(--accentText)', '<rect x="4" y="4" width="16" height="16" rx="4"></rect><path d="M8.5 10.5a3.5 3.5 0 0 1 7 0M12 10.5l1.5-2"></path>', 'Teža',
      `<div style="font-size: 13px; color: var(--text2)">${last ? `zadnjič ${num1(last.e.weight)} kg · ${fmtDateShort(fromIso(last.iso))}` : 'prvi vpis'}</div>`,
      `${needWeight ? '<span style="font-size: 13px; color: var(--text2)">Stehtaj se in vpiši današnjo težo (obvezno).</span>' : ''}
<div style="display: flex; align-items: center; gap: 10px">
${btn('wDown', 'Zmanjšaj težo', '−')}
<label style="flex-grow: 1; min-width: 0; display: flex; align-items: center; gap: 8px; background: var(--fill); border-radius: 14px; padding: 0 14px">
<input type="text" inputmode="decimal" data-num="weight" value="${num1(draft.weight)}" placeholder="npr. ${last ? num1(last.e.weight) : '80,0'}" aria-label="Teža v kg" style="flex-grow: 1; min-width: 0; width: 100%; height: 56px; border: 0; background: transparent; font: inherit; font-size: 28px; font-weight: 700; color: var(--text); outline: none; text-align: center">
<span style="font-size: 17px; font-weight: 500; color: var(--text2)">kg</span>
</label>
${btn('wUp', 'Povečaj težo', '+')}
</div>
<div data-err="weight" role="alert" style="display: none; font-size: 13px; font-weight: 600; color: var(--danger)"></div>
${goal && start != null ? `<div style="display: flex; flex-direction: column; gap: 6px">
<div style="height: 6px; border-radius: 3px; background: var(--fill); overflow: hidden"><div style="width: ${pct}%; height: 6px; border-radius: 3px; background: var(--accent)"></div></div>
<div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--text2)"><span>Začetek ${num1(start)} kg</span><span>Cilj ${num1(goal)} kg</span></div>
</div>` : ''}`);
  }

  function sleepCard(iso) {
    const last = lastWith(store.data, iso, e => e.bed && e.wake);
    const quality = [1, 2, 3, 4, 5].map(n => {
      const sel = n === draft.quality;
      return `<button type="button" role="radio" aria-checked="${sel}" aria-label="Kakovost ${n} od 5" data-pick="quality" data-v="${n}" style="width: 40px; height: 40px; border: 0; border-radius: 20px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${sel ? 'background: var(--sleep); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">${n}</button>`;
    }).join('');
    const time = (key, label) => `<label style="background: var(--fill); border-radius: 14px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; min-width: 0">
<span style="font-size: 12px; color: var(--text2)">${label}</span>
<input type="time" value="${escapeHtml(draft[key] || '')}" data-time="${key}" style="border: 0; background: transparent; padding: 0; font: inherit; font-size: 20px; font-weight: 600; color: var(--text); outline: none; width: 100%; min-height: 28px">
</label>`;
    return card('h-spanec', 'var(--sleep)', '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"></path>', 'Spanec', '<div data-sleep style="font-size: 20px; font-weight: 700"></div>',
      `<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px">${time('bed', 'Spat')}${time('wake', 'Vstal')}</div>
${last && !draft.bed && !draft.wake ? `<button type="button" data-action="sameSleep" style="align-self: flex-start; min-height: 40px; border: 0; border-radius: 12px; background: var(--fill); color: var(--sleep); font: inherit; font-size: 14px; font-weight: 600; padding: 0 14px; cursor: pointer">Enako kot zadnjič: ${escapeHtml(`${last.e.bed}–${last.e.wake}`)}</button>` : ''}
<div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px">
<span style="font-size: 14px; color: var(--text2)">Kakovost spanca</span>
<div role="radiogroup" aria-label="Kakovost spanca" style="display: flex; gap: 4px">${quality}</div>
</div>`);
  }

  function moodCard() {
    const mood = MOOD_LABELS.map((label, i) => {
      const sel = i === draft.mood;
      return `<button type="button" role="radio" aria-checked="${sel}" data-pick="mood" data-v="${i}" style="height: 72px; border-radius: 16px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font: inherit; cursor: pointer; box-sizing: border-box; ${sel ? 'border: 2px solid var(--mood); background: var(--fill); color: var(--mood);' : 'border: 2px solid transparent; background: var(--fill); color: var(--text2);'}">
<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M9 9.5h.01M15 9.5h.01"></path><path d="${MOOD_MOUTHS[i]}"></path></svg>
<span style="font-size: 11px; font-weight: 600">${label}</span>
</button>`;
    }).join('');
    const scale = (key, label) => `<div style="display: flex; flex-direction: column; gap: 8px">
<div style="display: flex; justify-content: space-between; font-size: 14px"><label for="r-${key}" style="color: var(--text2)">${label}</label><span data-scale="${key}" style="font-weight: 600"></span></div>
<input id="r-${key}" type="range" min="1" max="10" value="${Number(draft[key] ?? 5)}" data-range="${key}" style="width: 100%; height: 32px; margin: 0; accent-color: var(--accent); opacity: ${draft[key] == null ? 0.45 : 1}">
</div>`;
    const any = on('trackMood') || on('trackEnergy') || on('trackStress');
    return card('h-pocutje', 'var(--mood)', '<circle cx="12" cy="12" r="9"></circle><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"></path>', any ? 'Kako se počutiš?' : 'Opomba', '',
      `${on('trackMood') ? `<div role="radiogroup" aria-label="Počutje" style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px">${mood}</div>` : ''}
${on('trackEnergy') ? scale('energy', 'Energija') : ''}${on('trackStress') ? scale('stress', 'Stres') : ''}
<label style="display: flex; flex-direction: column; gap: 6px">
<span style="font-size: 14px; color: var(--text2)">${any ? 'Opomba' : 'Kaj posebnega?'}</span>
<textarea rows="2" placeholder="npr. bolelo rame, slaba noč, praznovanje" data-note style="border: 0; border-radius: 14px; background: var(--fill); padding: 12px 14px; font: inherit; font-size: 15px; color: var(--text); resize: none; outline: none">${escapeHtml(draft.note || '')}</textarea>
</label>`);
  }

  function waistCard(iso) {
    const last = lastWith(store.data, iso, e => e.waist != null);
    return card('h-pas', 'var(--good)', '<path d="M4 9h16v6H4z"></path><path d="M8 9v3M12 9v3M16 9v3"></path>', 'Obseg pasu',
      `<div style="font-size: 13px; color: var(--text2)">${last ? `zadnjič ${num1(last.e.waist)} cm · ${fmtDateShort(fromIso(last.iso))}` : 'enkrat na teden'}</div>`,
      `<label style="display: flex; align-items: center; gap: 8px; background: var(--fill); border-radius: 14px; padding: 0 14px">
<input type="text" inputmode="decimal" data-num="waist" value="${num1(draft.waist)}" placeholder="${last ? `npr. ${num1(last.e.waist)}` : 'v višini popka'}" aria-label="Obseg pasu v cm" style="flex-grow: 1; min-width: 0; height: 48px; border: 0; background: transparent; font: inherit; font-size: 20px; font-weight: 700; color: var(--text); outline: none">
<span style="font-size: 15px; color: var(--text2)">cm</span>
</label>
<div data-err="waist" role="alert" style="display: none; font-size: 13px; font-weight: 600; color: var(--danger)"></div>`);
  }

  function render() {
    const today = new Date(), iso = isoDate(selectedDate), isToday = iso === isoDate(today);
    const skip = skipOf(store.data, iso);
    const nav = (action, label, path, off) => `<button type="button" aria-label="${label}" data-action="${action}" ${off ? 'disabled' : ''} style="width: 44px; height: 44px; border: 0; background: transparent; color: ${off ? 'var(--text2)' : 'var(--accentText)'}; opacity: ${off ? 0.4 : 1}; display: flex; align-items: center; justify-content: center; cursor: ${off ? 'default' : 'pointer'}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"></path></svg></button>`;
    root.innerHTML = `
<main style="padding: 28px 20px 0; display: flex; flex-direction: column; gap: 16px">
<header style="display: flex; flex-direction: column; gap: 12px">
${gate ? `<div style="display: flex; flex-direction: column; gap: 4px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">${relLabel(selectedDate, today)}</div>
<h1 style="margin: 0; font-size: 34px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em">Dobro jutro</h1>
<div style="font-size: 15px; color: var(--text2)">${needWeight ? 'Teža je obvezna. Kar drugega pustiš prazno, ostane prazno.' : 'Vpiši vsaj eno stvar. Kar pustiš prazno, ostane prazno.'}</div>
</div>` : `<h1 style="margin: 0; font-size: 34px; line-height: 1.1; font-weight: 700; letter-spacing: -0.02em">Počutje</h1>
<div style="display: flex; align-items: center; justify-content: space-between; background: var(--card); border-radius: 14px; padding: 0 4px; box-shadow: var(--shadow)">
${nav('prevDay', 'Prejšnji dan', 'M15 5l-7 7 7 7', false)}
<div style="font-size: 15px; font-weight: 600">${relLabel(selectedDate, today)}</div>
${nav('nextDay', 'Naslednji dan', 'M9 5l7 7-7 7', isToday)}
</div>`}
</header>
${on('trackWeight') ? weightCard(iso) : ''}
${on('trackSleep') ? sleepCard(iso) : ''}
${moodCard()}
${toggles.trackWaist ? waistCard(iso) : ''}
<div data-err="form" role="alert" style="display: none; font-size: 14px; font-weight: 600; color: var(--danger); text-align: center"></div>
<button type="button" data-action="save" style="height: 54px; border: 0; border-radius: 16px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer">${gate ? 'Shrani in nadaljuj' : 'Končano'}</button>
${gate && on('morningSkip') ? (skipOpen ? `
<section style="background: var(--card); border-radius: 22px; padding: 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: var(--shadow)">
<div style="font-size: 15px; font-weight: 600">Zakaj danes ne moreš?</div>
<div style="font-size: 13px; color: var(--text2)">Dan se zabeleži kot preskočen, alarm za danes utihne. Niz vpisov se prekine.</div>
${SKIP_REASONS.map((r, i) => `<button type="button" data-skip="${i}" style="height: 46px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 15px; font-weight: 600; text-align: left; padding: 0 14px; cursor: pointer">${r}</button>`).join('')}
<button type="button" data-action="skipCancel" style="height: 44px; border: 0; background: transparent; color: var(--accentText); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Prekliči, bom vpisal</button>
</section>` : `<button type="button" data-action="skipOpen" style="height: 44px; border: 0; background: transparent; color: var(--text2); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Danes ne morem</button>`) : ''}
${!gate && skip ? `<div style="font-size: 13px; color: var(--text2); text-align: center">Jutranji vpis preskočen: ${escapeHtml(skip.reason)}</div>` : ''}
</main>`;
    labels();
    wire();
  }

  // The texts that follow a value, changed in place: a rebuild while the finger
  // is on its way to the next button would swallow the tap.
  function labels() {
    const q = s => root.querySelector(s);
    const min = sleepMinutes(draft), sl = q('[data-sleep]');
    if (sl) sl.innerHTML = min == null ? `<span style="font-size: 13px">${none}</span>` : `${Math.floor(min / 60)} <span style="font-size: 13px; font-weight: 500; color: var(--text2)">h</span> ${min % 60} <span style="font-size: 13px; font-weight: 500; color: var(--text2)">min</span>`;
    for (const key of ['energy', 'stress']) {
      const el = q(`[data-scale="${key}"]`), r = q(`[data-range="${key}"]`);
      if (el) { el.innerHTML = draft[key] == null ? none : `${Number(draft[key])}/10`; r.style.opacity = draft[key] == null ? 0.45 : 1; }
    }
  }
  function showError(key, text) {
    const el = root.querySelector(`[data-err="${key}"]`);
    if (el) { el.textContent = text; el.style.display = text ? 'block' : 'none'; }
  }

  const LIMITS = { weight: [20, 400, 'Teža je med 20 in 400 kg.'], waist: [40, 250, 'Obseg je med 40 in 250 cm.'] };
  // Reads a number field into the draft; false when it holds something unusable.
  function readNum(inp) {
    const key = inp.dataset.num, [lo, hi, text] = LIMITS[key], raw = inp.value.trim();
    const v = raw === '' ? null : inRange(raw, lo, hi);
    const bad = raw !== '' && v == null;
    if (!bad) { if (key === 'waist' && v == null) delete draft.waist; else draft[key] = v; }
    return bad ? text : '';
  }

  function move(days) { selectedDate = addDays(selectedDate, days); load(); render(); }

  function wire() {
    const click = (action, fn) => root.querySelector(`[data-action="${action}"]`)?.addEventListener('click', fn);
    click('prevDay', () => move(-1));
    click('nextDay', () => move(1));
    root.querySelectorAll('[data-num]').forEach(inp => {
      inp.addEventListener('input', () => { if (!readNum(inp)) { showError(inp.dataset.num, ''); persist(); } });
      inp.addEventListener('change', () => showError(inp.dataset.num, readNum(inp)));
      inp.addEventListener('focus', () => inp.select());
    });
    const bump = d => {
      const base = draft.weight ?? lastWeight();
      if (base == null) { root.querySelector('[data-num="weight"]').focus(); return; }
      draft.weight = Math.round((base + d) * 10) / 10;
      root.querySelector('[data-num="weight"]').value = num1(draft.weight);
      showError('weight', '');
      persist();
    };
    click('wDown', () => bump(-0.1));
    click('wUp', () => bump(0.1));
    root.querySelectorAll('[data-time]').forEach(inp => inp.addEventListener('input', () => { draft[inp.dataset.time] = inp.value || null; labels(); persist(); }));
    click('sameSleep', () => {
      const last = lastWith(store.data, isoDate(selectedDate), e => e.bed && e.wake);
      Object.assign(draft, { bed: last.e.bed, wake: last.e.wake });
      persist();
      render();
    });
    root.querySelectorAll('[data-pick]').forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.pick, v = Number(btn.dataset.v);
      draft[key] = draft[key] === v ? null : v; // a second tap clears it
      persist();
      render();
    }));
    root.querySelectorAll('[data-range]').forEach(r => {
      // A tap on the thumb where it already stands counts too (no input event then).
      for (const ev of ['input', 'click']) r.addEventListener(ev, () => { draft[r.dataset.range] = Number(r.value); labels(); });
      for (const ev of ['change', 'click']) r.addEventListener(ev, () => persist());
    });
    root.querySelector('[data-note]').addEventListener('input', (e) => { draft.note = e.target.value; persist(); });
    click('skipOpen', () => { skipOpen = true; render(); window.scrollTo(0, document.body.scrollHeight); });
    click('skipCancel', () => { skipOpen = false; render(); });
    root.querySelectorAll('[data-skip]').forEach(b => b.addEventListener('click', () => {
      let reason = SKIP_REASONS[Number(b.dataset.skip)];
      if (reason === 'Drugo') {
        const txt = prompt('Razlog (neobvezno):', '');
        if (txt === null) return;
        if (txt.trim()) reason = txt.trim().slice(0, 80);
      }
      store.data.wellnessSkips = store.data.wellnessSkips || {};
      store.data.wellnessSkips[isoDate(selectedDate)] = { reason, at: Date.now() };
      store.save();
      ctx.refresh();
    }));
    click('save', () => {
      for (const inp of root.querySelectorAll('[data-num]')) {
        const text = readNum(inp) || (inp.dataset.num === 'weight' && needWeight && draft.weight == null ? 'Najprej se stehtaj in vpiši težo.' : '');
        if (text) { showError(inp.dataset.num, text); inp.focus(); inp.scrollIntoView({ block: 'center' }); return; }
      }
      if (gate && isEmpty(draft)) { showError('form', 'Vpiši vsaj eno stvar.'); return; }
      if (store.data.wellnessSkips && !isEmpty(draft)) delete store.data.wellnessSkips[isoDate(selectedDate)];
      persist(true);
      if (gate) ctx.refresh();
      else if (ctx.params.from === 'koledar') ctx.navigate('koledar', { date: isoDate(selectedDate) });
      else ctx.navigate('home');
    });
  }

  load();
  render();
}

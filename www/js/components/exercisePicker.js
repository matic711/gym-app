import { searchExercises, SL_TO_EN, EXERCISE_LIBRARY, GROUP_NAMES, groupOfExercise } from '../exercises.js';
import { allExercises } from '../stats.js';
import { store } from '../state.js';
import { escapeHtml } from '../util.js';
import { openSheet } from './dialog.js';

const key = s => String(s || '').trim().toLowerCase();
const libraryKeys = new Set(EXERCISE_LIBRARY.flatMap(g => g.exercises.map(key)));

const rowHtml = (name, group, sub) => `
<button type="button" data-pick="${escapeHtml(name)}" data-group="${escapeHtml(group)}" style="width: 100%; text-align: left; min-height: 52px; border: 0; border-top: 1px solid var(--line); background: transparent; padding: 6px 4px; font: inherit; font-size: 16px; color: var(--text); cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px"><span style="min-width: 0; overflow-wrap: anywhere">${escapeHtml(name)}</span>${sub ? `<span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${escapeHtml(sub)}</span>` : ''}</button>`;
const headHtml = t => `<div style="padding: 14px 4px 6px; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">${escapeHtml(t)}</div>`;

// The user's own exercises: done or in a template, but not in the library.
function ownGroups() {
  const own = new Map();
  for (const e of allExercises(store.data)) if (!libraryKeys.has(key(e.name))) own.set(key(e.name), { name: e.name, muscle: e.muscle });
  for (const t of store.data.templates) for (const e of t.exercises) if (!libraryKeys.has(key(e.name)) && !own.has(key(e.name))) own.set(key(e.name), { name: e.name, muscle: e.muscle || '' });
  return [...own.values()];
}

function listHtml(query, group, own) {
  const q = query.trim();
  const groups = searchExercises(query);
  const mine = own.filter(e => !q || key(e.name).includes(key(q)));
  const parts = [];
  const known = SL_TO_EN[key(q)] || libraryKeys.has(key(q)) || own.some(e => key(e.name) === key(q));
  if (q && !known) parts.push(`<button type="button" data-custom style="width: 100%; text-align: left; min-height: 52px; border: 0; border-radius: 12px; background: var(--accentSoft); color: var(--accentText); padding: 0 14px; margin: 6px 0; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">+ Dodaj svojo vajo: »${escapeHtml(q)}«</button>`);
  if (!q) {
    const recent = allExercises(store.data).slice(0, 8);
    if (group) {
      const g = EXERCISE_LIBRARY.find(x => x.group === group);
      if (g) parts.push(headHtml(`Ista skupina · ${g.group}`), ...g.exercises.map(n => rowHtml(n, g.group)));
    } else if (recent.length) parts.push(headHtml('Nedavne'), ...recent.map(e => rowHtml(e.name, e.muscle || groupOfExercise(e.name))));
  }
  if (mine.length) parts.push(headHtml('Moje vaje'), ...mine.map(e => rowHtml(e.name, e.muscle, e.muscle)));
  for (const g of groups) if (q || g.group !== group) parts.push(headHtml(g.group), ...g.exercises.map(n => rowHtml(n, g.group)));
  return parts.join('') || '<div style="padding: 24px 4px; text-align: center; color: var(--text2); font-size: 14px">Ni zadetkov.</div>';
}

// A self-contained overlay appended directly to <body> — independent of
// whichever screen is mounted, so it doesn't need to hook into that
// screen's own render cycle. `group` puts one muscle group first (swapping).
export function openExercisePicker({ onPick, title = 'Dodaj vajo', group = '' }) {
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 200; display: flex; align-items: flex-end;';
  overlay.innerHTML = `
<div style="background: var(--bg); width: 100%; max-width: 560px; margin: 0 auto; height: calc(82vh / var(--text-scale)); border-radius: 20px 20px 0 0; box-shadow: 0 -4px 24px rgba(0,0,0,0.2); display: flex; flex-direction: column; overflow: hidden">
<div style="padding: 16px 20px 8px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0">
<h2 style="margin: 0; font-size: 19px; font-weight: 700; color: var(--text)">${escapeHtml(title)}</h2>
<button type="button" data-action="close" aria-label="Zapri" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: var(--fill); color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
</button>
</div>
<div style="padding: 4px 20px 12px; flex-shrink: 0">
<label style="height: 44px; border-radius: 12px; background: var(--card); display: flex; align-items: center; gap: 8px; padding: 0 14px; color: var(--text2); box-shadow: var(--shadow)">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4 4"></path></svg>
<input id="exercise-picker-search" type="search" placeholder="Išči vaje ali mišično skupino" style="flex-grow: 1; border: 0; outline: none; background: transparent; font: inherit; font-size: 15px; color: var(--text)">
</label>
</div>
<div id="exercise-picker-list" style="overflow-y: auto; padding: 0 20px 20px; flex-grow: 1"></div>
</div>`;

  document.body.appendChild(overlay);

  const listEl = overlay.querySelector('#exercise-picker-list');
  const searchEl = overlay.querySelector('#exercise-picker-search');
  const own = ownGroups();

  // A custom exercise needs its muscle group, otherwise it is missing in the
  // analysis by groups.
  function askGroup(name) {
    openSheet({
      title: name,
      inner: () => `<div style="font-size: 14px; color: var(--text2)">Katera mišična skupina?</div><div style="display: flex; flex-wrap: wrap; gap: 8px">${GROUP_NAMES.map(g => `<button type="button" data-g="${escapeHtml(g)}" style="height: 40px; padding: 0 14px; border: 0; border-radius: 20px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">${escapeHtml(g)}</button>`).join('')}</div>`,
      wire: (el, sheet) => el.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { sheet.close(); pick({ name, muscle: b.dataset.g }); }))
    });
  }
  function pick(ex) { close(); onPick(ex); }

  function renderList() {
    listEl.innerHTML = listHtml(searchEl.value, group, own);
    listEl.scrollTop = 0;
    listEl.querySelectorAll('[data-pick]').forEach(btn => btn.addEventListener('click', () => pick({ name: btn.getAttribute('data-pick'), muscle: btn.getAttribute('data-group') })));
    listEl.querySelector('[data-custom]')?.addEventListener('click', () => askGroup(searchEl.value.trim().slice(0, 80)));
  }

  function close() { overlay.remove(); }

  overlay.querySelector('[data-action="close"]').addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  searchEl.addEventListener('input', renderList);

  renderList();
  if (!group) searchEl.focus();
}

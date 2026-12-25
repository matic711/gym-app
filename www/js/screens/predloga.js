// Editing one template: name, exercises, their order and number of sets.
import { store, uid } from '../state.js';
import { escapeHtml, plural } from '../util.js';
import { openExercisePicker } from '../components/exercisePicker.js';
import { ask, toast } from '../components/dialog.js';
import { weekPlanOf } from '../weekPlan.js';
import { summaryOf } from '../templates.js';
import { openShareTemplates } from '../components/shareSheets.js';

const icon = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
const round = (action, i, label, d, o = {}) => `<button type="button" data-action="${action}" data-i="${i}" aria-label="${escapeHtml(label)}" ${o.off ? 'disabled' : ''} style="width: 40px; height: 44px; border: 0; border-radius: 20px; background: transparent; color: ${o.off ? 'var(--line)' : o.danger ? 'var(--danger)' : 'var(--text2)'}; display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0">${icon(d)}</button>`;
const step = (action, i, label, t) => `<button type="button" data-action="${action}" data-i="${i}" aria-label="${label}" style="width: 40px; height: 36px; border: 0; border-radius: 8px; background: var(--fill); color: var(--text); font: inherit; font-size: 18px; cursor: pointer">${t}</button>`;

function template(d, isNew) {
  return `
<header style="padding: 16px 12px 0 8px; display: flex; align-items: center; justify-content: space-between">
<a href="#" data-action="cancel" style="height: 44px; padding: 0 8px; display: flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">${icon('M15 5l-7 7 7 7')}Prekliči</a>
<div style="font-size: 15px; font-weight: 600; color: var(--text2)">${isNew ? 'Nova predloga' : 'Urejanje predloge'}</div>
<div style="width: 80px"></div>
</header>
<main style="padding: 8px 20px 0; display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; flex-direction: column; gap: 6px">
<label for="ime-predloge" style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Ime predloge</label>
<input id="ime-predloge" type="text" value="${escapeHtml(d.name)}" placeholder="npr. Push" style="border: 0; outline: none; background: transparent; padding: 0; font: inherit; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; color: var(--text); width: 100%">
</div>
${d.exercises.length ? `<section style="background: var(--card); border-radius: 22px; padding: 6px 8px 6px 16px; box-shadow: var(--shadow)">
${d.exercises.map((e, i) => `<div style="padding: 10px 0; ${i ? 'border-top: 1px solid var(--line);' : ''} display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; align-items: center; gap: 4px">
<div style="flex-grow: 1; min-width: 0"><div style="font-size: 16px; font-weight: 600; overflow-wrap: anywhere">${escapeHtml(e.name)}</div>${e.muscle ? `<div style="font-size: 12px; color: var(--text2)">${escapeHtml(e.muscle)}</div>` : ''}</div>
${round('up', i, `${e.name}: premakni gor`, 'M6 15l6-6 6 6', { off: i === 0 })}${round('down', i, `${e.name}: premakni dol`, 'M6 9l6 6 6-6', { off: i === d.exercises.length - 1 })}${round('remove', i, `${e.name}: odstrani`, 'M6 6l12 12M18 6L6 18', { danger: true })}
</div>
<div style="display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text2)">
<span>Delovne serije</span>${step('less', i, 'Manj serij', '−')}<span style="min-width: 62px; text-align: center; font-weight: 600; color: var(--text)">${e.sets ? e.sets : 'kot zadnjič'}</span>${step('more', i, 'Več serij', '+')}
<button type="button" data-action="swap" data-i="${i}" style="margin-left: auto; height: 32px; padding: 0 8px; border: 0; background: transparent; color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer">Zamenjaj</button>
</div>
</div>`).join('')}
</section>` : '<div style="font-size: 14px; color: var(--text2); text-align: center; padding: 12px">Dodaj vaje, ki jih delaš na tem treningu.</div>'}
<button type="button" data-action="add" style="height: 52px; border: 0; border-radius: 16px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px">${icon('M12 5v14M5 12h14')}Dodaj vajo</button>
${isNew ? '' : `${d.exercises.length ? '<button type="button" data-action="share" style="height: 44px; border: 0; border-radius: 16px; background: transparent; color: var(--accentText); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Deli s kodo QR</button>' : ''}
<button type="button" data-action="copy" style="height: 44px; border: 0; border-radius: 16px; background: transparent; color: var(--accentText); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Podvoji predlogo</button>
<button type="button" data-action="delete" style="height: 44px; border: 0; border-radius: 16px; background: transparent; color: var(--danger); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Izbriši predlogo</button>`}
</main>
<footer style="position: fixed; bottom: 0; box-sizing: border-box; width: 100%; padding: 12px 20px calc(env(safe-area-inset-bottom, 0px) + 20px); background: var(--bar); border-top: 1px solid var(--line); max-width: 560px; left: 50%; transform: translateX(-50%)">
<button type="button" data-action="save" style="width: 100%; height: 52px; border: 0; border-radius: 16px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer">Shrani predlogo</button>
</footer>`;
}

export function mount(root, ctx) {
  const original = store.data.templates.find(t => t.id === ctx.params.id) || null;
  const isNew = !original;
  if (ctx.params.id && !original) { ctx.navigate('predloge'); return; }
  const draft = original ? { name: original.name, exercises: original.exercises.map(e => ({ ...e })) } : { name: '', exercises: [] };
  let dirty = false;
  root.style.paddingBottom = 'calc(96px + env(safe-area-inset-bottom, 0px) + 20px)';

  ctx.unsaved(() => dirty);
  const leave = () => ctx.navigate('predloge');
  const change = fn => { fn(); dirty = true; render(); };

  function save(asCopy) {
    if (!draft.exercises.length) { alert('Predloga potrebuje vsaj eno vajo.'); return; }
    const t = { name: draft.name.trim() || 'Predloga', summary: summaryOf(draft.exercises), exercises: draft.exercises };
    if (asCopy) store.data.templates.push({ id: uid(), ...t, name: `${t.name} (kopija)`, exercises: t.exercises.map(e => ({ ...e })) });
    else if (isNew) store.data.templates.push({ id: uid(), ...t });
    else {
      // The summary written by hand (e.g. "prsa, rame") stays while the exercises are the same.
      const sameList = original.exercises.map(e => e.name).join('|') === t.exercises.map(e => e.name).join('|');
      Object.assign(original, t, sameList ? { summary: original.summary } : {});
    }
    dirty = false;
    store.save();
    leave();
  }

  function render() {
    root.innerHTML = template(draft, isNew);
    const on = (action, fn) => root.querySelectorAll(`[data-action="${action}"]`).forEach(b => b.addEventListener('click', e => { e.preventDefault(); fn(Number(b.dataset.i)); }));
    root.querySelector('#ime-predloge').addEventListener('input', e => { draft.name = e.target.value; dirty = true; });
    const move = (i, d) => change(() => { const [e] = draft.exercises.splice(i, 1); draft.exercises.splice(i + d, 0, e); });
    on('up', i => move(i, -1));
    on('down', i => move(i, 1));
    on('remove', i => change(() => draft.exercises.splice(i, 1)));
    on('more', i => change(() => { draft.exercises[i].sets = Math.min(12, (draft.exercises[i].sets || 2) + 1); }));
    on('less', i => change(() => { const e = draft.exercises[i]; if (e.sets > 1) e.sets--; else delete e.sets; }));
    on('add', () => openExercisePicker({ onPick: ({ name, muscle }) => change(() => draft.exercises.push({ name, muscle, sets: 3 })) }));
    on('swap', i => openExercisePicker({ title: 'Zamenjaj vajo', group: draft.exercises[i].muscle, onPick: ({ name, muscle }) => change(() => { Object.assign(draft.exercises[i], { name, muscle }); }) }));
    on('save', () => save(false));
    on('copy', () => save(true));
    on('share', () => openShareTemplates([{ name: draft.name, exercises: draft.exercises }]));
    on('cancel', leave);
    on('delete', async () => {
      const days = weekPlanOf(store.data).days.filter(d => d.templateId === original.id).length;
      const a = await ask({
        title: `Izbrišem predlogo »${original.name}«?`,
        text: `Opravljeni treningi ostanejo.${days ? ` Predloga je v tedenskem planu (${plural(days, ['dan', 'dneva', 'dnevi', 'dni'])}); tam ostane prazno mesto.` : ''}`,
        buttons: [{ key: 'yes', label: 'Izbriši predlogo', kind: 'danger' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
      });
      if (a !== 'yes') return;
      const at = store.data.templates.findIndex(t => t.id === original.id);
      const [gone] = store.data.templates.splice(at, 1);
      const planned = weekPlanOf(store.data).days.filter(d => d.templateId === original.id);
      for (const d of planned) d.templateId = null;
      dirty = false;
      store.save();
      leave();
      toast('Predloga je izbrisana.', { action: 'Razveljavi', ms: 8000, onAction: () => {
        store.data.templates.splice(at, 0, gone);
        for (const d of planned) if (!d.templateId) d.templateId = gone.id;
        store.save();
      } });
    });
  }
  render();
}

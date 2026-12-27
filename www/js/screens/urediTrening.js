import { store, uid } from '../state.js';
import { escapeHtml, toNum, validKg, validReps, isoDate, MAX_KG, MAX_REPS, plural, fmtKg } from '../util.js';
import { openExercisePicker } from '../components/exercisePicker.js';
import { openSetSheet } from '../components/workoutSheets.js';
import { askDeleteWorkout } from '../components/trashSheet.js';
import { bodyweightLike } from '../progression.js';
import { programLinks, linkWorkout, runningPrograms, sessionWhere } from '../programAdmin.js';
import { openSessions, pastWorkout, savePast } from '../sessionPick.js';
import { toast } from '../components/dialog.js';

function cloneWorkout(w) {
  return {
    ...w,
    exercises: w.exercises.map(ex => ({ ...ex, sets: ex.sets.map(s => ({ ...s, kg: String(s.kg).replace('.', ','), reps: String(s.reps) })) }))
  };
}

const noteFieldStyle = 'width: 100%; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); padding: 8px 10px; font: inherit; font-size: 14px; color: var(--text); outline: none; resize: none;';

// past: { r, idx } when a program session done earlier is being written down.
function template(d, open, links, past) {
  const inputStyle = 'height: 40px; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 15px; font-weight: 600; color: var(--text); outline: none;';
  const exercisesHtml = d.exercises.map((ex, ei) => `
<section style="background: var(--card); border-radius: 22px; padding: 16px 12px 12px; display: flex; flex-direction: column; gap: 8px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 4px">
<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="display: flex; flex-direction: column; gap: 2px; text-decoration: none; min-width: 0">
<h2 style="margin: 0; font-size: 17px; font-weight: 600; color: var(--accentText)">${escapeHtml(ex.name)}</h2>
<div style="font-size: 12px; color: var(--text2)">${escapeHtml(ex.muscle || '')}</div>
</a>
<button type="button" data-action="removeExercise" data-ei="${ei}" aria-label="Odstrani vajo ${escapeHtml(ex.name)}" style="width: 40px; height: 40px; border: 0; border-radius: 20px; background: transparent; color: var(--danger); display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m-9 0 1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"></path></svg>
</button>
</div>
${ex.note || open.has('e' + ei) ? `<div style="padding: 0 4px"><textarea rows="2" data-note-ex="${ei}" placeholder="Beležka za vajo" style="${noteFieldStyle}">${escapeHtml(ex.note || '')}</textarea></div>` : `<button type="button" data-action="noteEx" data-ei="${ei}" style="align-self: flex-start; border: 0; background: transparent; padding: 0 4px; color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer">+ Beležka za vajo</button>`}
<div style="display: grid; grid-template-columns: 40px minmax(0, 1fr) minmax(0, 1fr) 40px; gap: 8px; padding: 0 4px; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text2)">
<div style="text-align: center">Ser.</div><div style="text-align: center">kg</div><div style="text-align: center">Pon.</div><div></div>
</div>
${ex.sets.map((s, si) => `
<div style="display: grid; grid-template-columns: 40px minmax(0, 1fr) minmax(0, 1fr) 40px; gap: 8px; align-items: center; padding: 0 4px">
<button type="button" data-action="setMenu" data-ei="${ei}" data-si="${si}" aria-label="${escapeHtml(ex.name)}, serija ${si + 1}: možnosti" style="border: 0; background: var(--fill); border-radius: 10px; padding: 0; height: 40px; font: inherit; font-size: 15px; font-weight: 700; color: ${s.warm ? 'var(--mood)' : 'var(--text)'}; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1">${s.warm ? 'O' : ex.sets.slice(0, si + 1).filter(x => !x.warm).length}${s.note ? '<span style="width: 5px; height: 5px; border-radius: 3px; background: var(--accent); margin-top: 3px"></span>' : ''}</button>
<input type="text" inputmode="decimal" id="kg-${ei}-${si}" aria-label="${escapeHtml(ex.name)}, serija ${si + 1}, teža v kg" data-field="kg" data-ei="${ei}" data-si="${si}" value="${escapeHtml(s.kg)}" style="${inputStyle} width: 100%">
<input type="text" inputmode="numeric" id="reps-${ei}-${si}" aria-label="${escapeHtml(ex.name)}, serija ${si + 1}, ponovitve" data-field="reps" data-ei="${ei}" data-si="${si}" value="${escapeHtml(s.reps)}" style="${inputStyle} width: 100%">
<button type="button" data-action="removeSet" data-ei="${ei}" data-si="${si}" aria-label="Odstrani serijo ${si + 1}" style="width: 40px; height: 36px; border: 0; border-radius: 10px; background: transparent; color: var(--text2); display: flex; align-items: center; justify-content: center; cursor: pointer">
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
</button>
</div>
${s.note || s.rpe ? `<div style="padding: 0 52px 2px; font-size: 13px; color: var(--text2); overflow-wrap: anywhere">${[s.rpe ? `RPE ${escapeHtml(fmtKg(s.rpe))}` : '', escapeHtml(s.note || '')].filter(Boolean).join(' · ')}</div>` : ''}`).join('')}
<button type="button" data-action="addSet" data-ei="${ei}" style="height: 40px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; margin: 4px 4px 0">+ Dodaj serijo</button>
</section>`).join('');

  const fieldLabel = 'font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)';
  const fieldInput = 'height: 44px; box-sizing: border-box; border: 0; border-radius: 12px; background: var(--card); padding: 0 12px; font: inherit; font-size: 16px; font-weight: 600; color: var(--text); outline: none; box-shadow: var(--shadow); width: 100%';

  return `
<header style="padding: 16px 12px 0 8px; display: flex; align-items: center; justify-content: space-between">
<a href="#" data-action="cancel" style="height: 44px; padding: 0 8px; display: flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
Prekliči
</a>
<div style="font-size: 15px; font-weight: 600; color: var(--text2)">${past ? 'Opravljen trening' : 'Urejanje treninga'}</div>
<div style="width: 80px"></div>
</header>

<main style="padding: 8px 20px 0; display: flex; flex-direction: column; gap: 16px">
${past ? `<div style="background: var(--accentSoft); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 3px"><span style="font-size: 15px; font-weight: 600">${escapeHtml(past.r.name)} · ${escapeHtml(sessionWhere(past.r, past.idx))}</span><span style="font-size: 13px; line-height: 1.4">Številke so iz programa. Popravi jih na to, kar je bilo v resnici; vaje, ki jih ni bilo, pusti prazne ali odstrani.</span></div>` : ''}
<div style="display: flex; flex-direction: column; gap: 6px">
<label for="ime-treninga" style="${fieldLabel}">Ime treninga</label>
<input id="ime-treninga" type="text" value="${escapeHtml(d.name)}" style="border: 0; outline: none; background: transparent; padding: 0; font: inherit; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; color: var(--text); width: 100%">
</div>

<div style="display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 12px">
<div style="display: flex; flex-direction: column; gap: 6px">
<label for="datum-treninga" style="${fieldLabel}">Datum</label>
<input id="datum-treninga" type="date" max="${isoDate(new Date())}" value="${escapeHtml(d.dateISO)}" style="${fieldInput}">
</div>
<div style="display: flex; flex-direction: column; gap: 6px">
<label for="trajanje-treninga" style="${fieldLabel}">Trajanje (min)</label>
<input id="trajanje-treninga" type="text" inputmode="numeric" value="${escapeHtml(d.durationMin)}" style="${fieldInput}">
</div>
</div>

${exercisesHtml}

<button type="button" data-action="addExercise" style="height: 52px; border: 0; border-radius: 16px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>
Dodaj vajo
</button>

${links.length ? `<section style="background: var(--card); border-radius: 22px; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow)">
<div style="display: flex; flex-direction: column; gap: 3px"><h2 style="margin: 0; font-size: 15px; font-weight: 600">Program</h2><div style="font-size: 13px; color: var(--text2)">Kateri trening programa je bil to. Od tega je odvisno, kaj program ponudi naslednjič.</div></div>
${links.map(l => `<label style="display: flex; flex-direction: column; gap: 6px; font-size: 14px; font-weight: 600">${escapeHtml(l.r.name)}
<select data-link="${l.r.key}" style="height: 44px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 15px; padding: 0 12px; width: 100%">
<option value="">Ne šteje v program</option>${l.options.map(o => `<option value="${o.idx}" ${o.idx === l.pick ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
</select></label>`).join('')}
</section>` : ''}

${past ? '' : `<button type="button" data-action="delete" style="height: 48px; border: 0; border-radius: 16px; background: transparent; color: var(--danger); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Izbriši trening</button>`}
</main>

<footer style="position: fixed; bottom: 0; box-sizing: border-box; width: 100%; padding: 12px 20px calc(env(safe-area-inset-bottom, 0px) + 20px); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; background: var(--bar); border-top: 1px solid var(--line); max-width: 560px; left: 50%; transform: translateX(-50%)">
<button type="button" data-action="cancel" style="height: 52px; border: 0; border-radius: 16px; background: var(--fill); color: var(--text); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Prekliči</button>
<button type="button" data-action="save" style="height: 52px; border: 0; border-radius: 16px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Shrani</button>
</footer>`;
}

export function mount(root, ctx) {
  const { program, idx, date } = ctx.params;
  const r = program ? runningPrograms(store.data).find(x => x.lift === program) : null;
  const past = r && /^\d{4}-\d{2}-\d{2}$/.test(date) && openSessions(store.data, r).some(s => s.idx === Number(idx)) ? { r, idx: Number(idx) } : null;
  const original = past ? pastWorkout(store.data, r, past.idx, date, uid) : store.data.workouts.find(w => w.id === ctx.params.id);
  if (!original) { ctx.navigate('trening'); return; }
  const draft = cloneWorkout(original);
  const links = past ? [] : programLinks(store.data, original).map(l => ({ ...l, pick: l.idx }));
  let dirty = false;
  const openNotes = new Set();
  let focusNote = null;
  root.style.paddingBottom = 'calc(96px + env(safe-area-inset-bottom, 0px) + 20px)';

  ctx.unsaved(() => dirty);
  function leave() {
    if (history.length > 1) history.back(); else ctx.navigate('trening');
  }

  function render() {
    root.innerHTML = template(draft, openNotes, links, past);
    wire();
    if (focusNote) { root.querySelector(focusNote)?.focus(); focusNote = null; }
  }

  function structural(fn) {
    fn();
    dirty = true;
    render();
  }

  function save() {
    const blank = v => String(v ?? '').trim() === '';
    const durationMin = Math.round(toNum(draft.durationMin) || 0);
    const fail = (text, sel) => { alert(text); root.querySelector(sel)?.focus(); };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.dateISO) || draft.dateISO < '2000-01-01') return fail('Vnesi veljaven datum.', '#datum-treninga');
    if (draft.dateISO > isoDate(new Date())) return fail('Datum je v prihodnosti. Izberi današnji ali starejši dan.', '#datum-treninga');
    if (!(durationMin >= 1 && durationMin <= 1440)) return fail('Trajanje: od 1 do 1440 minut.', '#trajanje-treninga');
    // Everything else about an exercise or a set (program tag, RPE, warm-up, superset) stays as it was.
    const exercises = [];
    for (let ei = 0; ei < draft.exercises.length; ei++) {
      const { note, ...ex } = draft.exercises[ei];
      const sets = [];
      for (let si = 0; si < ex.sets.length; si++) {
        const { note: setNote, ...s } = ex.sets[si];
        if (blank(s.kg) && blank(s.reps)) continue;
        const kg = blank(s.kg) ? (bodyweightLike(ex.name) ? 0 : null) : toNum(s.kg), reps = toNum(s.reps);
        const which = `${ex.name}, ${si + 1}. serija: `;
        if (!validKg(kg)) return fail(`${which}${blank(s.kg) ? 'manjka teža (0 = lastna teža).' : `teža mora biti med 0 in ${MAX_KG} kg.`}`, `#kg-${ei}-${si}`);
        if (!validReps(reps) || !Number.isInteger(reps)) return fail(`${which}ponovitve so celo število od 1 do ${MAX_REPS}.`, `#reps-${ei}-${si}`);
        const t = String(setNote || '').trim();
        sets.push({ ...s, kg, reps, done: true, ...(t ? { note: t } : {}) });
      }
      const t = String(note || '').trim();
      if (sets.length) exercises.push({ ...ex, muscle: ex.muscle || '', ...(t ? { note: t } : {}), sets });
    }
    if (!exercises.length) return fail('Trening je prazen. Vpiši vsaj eno serijo ali ga izbriši.', '#kg-0-0');
    const dropped = draft.exercises.length - exercises.length;
    if (dropped > 0 && !confirm(`Brez izpolnjenih serij: ${plural(dropped, ['vaja', 'vaji', 'vaje', 'vaj'])}. Shranim brez ${dropped === 1 ? 'nje' : 'njih'}?`)) return;

    if (past) {
      const counts = savePast(store.data, { id: original.id, dateISO: draft.dateISO, name: draft.name.trim() || 'Trening', durationMin, exercises }, r, past.idx);
      dirty = false;
      store.save();
      toast(counts ? 'Trening je vpisan in šteje v program.' : 'Trening je vpisan, v program pa ne šteje, ker v njem ni vaj programa.');
      leave();
      return;
    }
    const target = store.data.workouts.find(w => w.id === original.id);
    if (!target) { dirty = false; leave(); return; }
    target.name = draft.name.trim() || 'Trening';
    target.dateISO = draft.dateISO;
    target.durationMin = durationMin > 0 ? durationMin : target.durationMin;
    target.exercises = exercises;
    // New exercises of a linked session get its tag too; a changed link moves it.
    for (const l of links) linkWorkout(store.data, target, l.r, l.pick);
    target.editedAt = Date.now();
    dirty = false;
    store.save();
    leave();
  }

  function wire() {
    root.querySelector('#ime-treninga').addEventListener('input', (e) => { draft.name = e.target.value; dirty = true; });
    root.querySelector('#datum-treninga').addEventListener('change', (e) => { draft.dateISO = e.target.value; dirty = true; });
    root.querySelector('#trajanje-treninga').addEventListener('input', (e) => { draft.durationMin = e.target.value; dirty = true; });
    root.querySelectorAll('input[data-field]').forEach(inp => inp.addEventListener('input', (e) => {
      const ei = Number(inp.dataset.ei), si = Number(inp.dataset.si);
      draft.exercises[ei].sets[si][inp.dataset.field] = e.target.value;
      dirty = true;
    }));
    root.querySelectorAll('[data-action="noteEx"]').forEach(btn => btn.addEventListener('click', () => {
      openNotes.add('e' + btn.dataset.ei);
      focusNote = `[data-note-ex="${btn.dataset.ei}"]`;
      render();
    }));
    root.querySelectorAll('[data-action="setMenu"]').forEach(btn => btn.addEventListener('click', () => {
      const ex = draft.exercises[Number(btn.dataset.ei)], si = Number(btn.dataset.si), set = ex.sets[si];
      const before = JSON.stringify(ex.sets);
      openSetSheet({ data: store.data, ex, set, si, kg: toNum(set.kg), change: fn => { fn(); if (JSON.stringify(ex.sets) !== before) dirty = true; render(); } });
    }));
    root.querySelectorAll('[data-link]').forEach(sel => sel.addEventListener('change', () => {
      links.find(l => l.r.key === sel.dataset.link).pick = sel.value === '' ? null : Number(sel.value);
      dirty = true;
    }));
    root.querySelectorAll('[data-note-ex]').forEach(el => el.addEventListener('input', () => { draft.exercises[Number(el.dataset.noteEx)].note = el.value; dirty = true; }));
    root.querySelectorAll('[data-action="removeSet"]').forEach(btn => btn.addEventListener('click', () => {
      structural(() => draft.exercises[Number(btn.dataset.ei)].sets.splice(Number(btn.dataset.si), 1));
    }));
    root.querySelectorAll('[data-action="addSet"]').forEach(btn => btn.addEventListener('click', () => {
      structural(() => {
        const sets = draft.exercises[Number(btn.dataset.ei)].sets;
        const last = sets[sets.length - 1];
        sets.push({ kg: last ? last.kg : '', reps: last ? last.reps : '', done: true });
      });
    }));
    root.querySelectorAll('[data-action="removeExercise"]').forEach(btn => btn.addEventListener('click', () => {
      const ex = draft.exercises[Number(btn.dataset.ei)];
      if (!confirm(`Odstranim vajo "${ex.name}" iz tega treninga?`)) return;
      structural(() => draft.exercises.splice(Number(btn.dataset.ei), 1));
    }));
    root.querySelector('[data-action="addExercise"]').addEventListener('click', () => {
      openExercisePicker({
        onPick: ({ name, muscle }) => structural(() => draft.exercises.push({ name, muscle, sets: [{ kg: '', reps: '' }] }))
      });
    });
    root.querySelectorAll('[data-action="cancel"]').forEach(el => el.addEventListener('click', (e) => {
      e.preventDefault();
      leave();
    }));
    root.querySelector('[data-action="save"]').addEventListener('click', save);
    root.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      askDeleteWorkout(original, () => { dirty = false; ctx.navigate('trening'); });
    });
  }

  render();
}

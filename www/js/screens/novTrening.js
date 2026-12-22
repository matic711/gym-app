import { store, uid, isoDate } from '../state.js';
import { fmtNum, escapeHtml, fromIso, fmtDateShort } from '../util.js';
import { openExercisePicker } from '../components/exercisePicker.js';
import { recommend, lockRanges, setDp, effectiveRule } from '../progression.js';
import { plateauFor } from '../plateau.js';
import { isBench, experimentRec, experimentOf, tagWorkout } from '../experiment.js';
import { programRec, tagFullWorkout } from '../programs.js';
import { liftRec, tagLiftWorkout } from '../liftPrograms.js';
import { buildTodayWorkout, missingToday, applyTodayProgram } from '../weekPlan.js';
import { LIFTS } from '../programs.js';

const REC_COLORS = { up: 'var(--good)', reps: 'var(--accentText)', hold: 'var(--mood)', deload: 'var(--danger)', calib: 'var(--accentText)', program: 'var(--accentText)' };
const REC_ICONS = { up: '↑', reps: '+1', hold: '=', deload: '↓', calib: '≈', program: '' };

// The suggestion for an exercise: the bench experiment's session while a
// program runs, otherwise double progression / the automatic suggestion.
function recFor(data, name) {
  const pr = programRec(data, data.activeWorkout, name);
  if (pr) return pr;
  const lr = liftRec(data, data.activeWorkout, name);
  if (lr) return lr;
  if (isBench(name) && experimentOf(data).active && !(data.activeWorkout && data.activeWorkout.programSession)) return experimentRec(data);
  return recommend(data, name);
}

// Untouched exercises get exactly as many rows as the prescription has
// (double progression or the bench program). Returns true if anything changed.
function fitRows(data) {
  const w = data.activeWorkout;
  if (!w) return false;
  let changed = false;
  for (const ex of w.exercises) {
    const untouched = ex.sets.every(st => !st.done && String(st.kg).trim() === '' && String(st.reps).trim() === '');
    if (!untouched) continue;
    const rec = recFor(data, ex.name);
    if (!rec || !rec.plan || !rec.plan.length || !(rec.program || (rec.rule && rec.rule.dp))) continue;
    if (ex.sets.length !== rec.plan.length) {
      ex.sets = rec.plan.map(() => ({ kg: '', reps: '', done: false }));
      changed = true;
    }
  }
  return changed;
}

function fmtKgInput(kg) { return kg == null || Number.isNaN(Number(kg)) ? '' : String(Math.round(kg * 100) / 100).replace('.', ','); }

// Suggested weight/reps for set row si: the planned row, or another working set past the plan.
function planRow(rec, si) {
  if (rec.plan && rec.plan[si]) return rec.plan[si];
  const work = rec.plan ? rec.plan.filter(r => r.working) : [];
  if (work.length) return { ...work[work.length - 1], label: '' };
  return { kg: rec.kg, reps: rec.reps[rec.reps.length - 1], working: true };
}

// Last note written for this exercise in an earlier workout: { dateISO, note }.
function lastNote(data, exerciseName) {
  const sorted = [...data.workouts].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  for (const w of sorted) {
    const ex = w.exercises.find(e => e.name.toLowerCase() === exerciseName.toLowerCase());
    if (!ex) continue;
    const setNotes = ex.sets.map((st, i) => (st.note ? `${i + 1}. serija: ${st.note}` : '')).filter(Boolean);
    const text = [ex.note, ...setNotes].filter(Boolean).join(' · ');
    if (text) return { dateISO: w.dateISO, note: text };
  }
  return null;
}

function findPrevSet(data, exerciseName, setIndex) {
  const sorted = [...data.workouts].sort((a, b) => b.dateISO.localeCompare(a.dateISO));
  for (const w of sorted) {
    const ex = w.exercises.find(e => e.name.toLowerCase() === exerciseName.toLowerCase());
    if (ex && ex.sets[setIndex]) {
      const s = ex.sets[setIndex];
      return `${fmtKgInput(Number(s.kg) || 0)} × ${s.reps}`;
    }
  }
  return '—';
}

function ensureActiveWorkout(ctx) {
  const data = store.data;
  if (data.activeWorkout) return;
  // A template, or blank — and on a program day the planned program sessions go first.
  const tplId = ctx.params.template;
  const tpl = tplId ? data.templates.find(t => t.id === tplId) || null : null;
  data.activeWorkout = buildTodayWorkout(data, new Date(), uid, { template: tpl, fallbackName: 'Nov trening' });
  store.save();
}

// "Danes je v planu …" for a workout in progress that does not hold today's program yet.
function missingHtml(data, w) {
  if (w.planDismissed) return '';
  const miss = missingToday(data, w);
  if (!miss.length) return '';
  const label = p => (p.kind === 'full' ? `${p.n.prog.name} · ${p.n.sess.name}` : p.kind === 'bench' ? `Bench · ${p.n.prog.name}` : `${LIFTS[p.lift].label} · ${p.n.prog.short} · ${p.n.where}`);
  return `<section style="background: var(--accentSoft); border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Danes je v planu</div>
${miss.map(p => `<div style="font-size: 15px; font-weight: 600">${escapeHtml(label(p))}</div>`).join('')}
<div style="display: flex; gap: 10px">
<button type="button" data-action="addToday" style="height: 40px; padding: 0 16px; border: 0; border-radius: 12px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Dodaj na vrh</button>
<button type="button" data-action="dismissToday" style="height: 40px; padding: 0 12px; border: 0; border-radius: 12px; background: transparent; color: var(--text2); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Ne danes</button>
</div>
</section>`;
}

function restSecToLabel(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatRestMs(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  return restSecToLabel(sec);
}

function computeVals(data) {
  const w = data.activeWorkout;
  let volume = 0, doneCount = 0, setCount = 0;
  const rowBase = 'display: grid; grid-template-columns: 40px minmax(0, 1fr) 64px 56px 44px; gap: 8px; align-items: center; padding: 4px; border-radius: 12px;';
  const checkBase = 'width: 44px; height: 36px; border: 0; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer;';

  const exercises = w.exercises.map((ex, ei) => {
    const rec0 = recFor(data, ex.name);
    const rec = rec0 && !rec0.blocked ? rec0 : null;
    const plateau = rec && !rec.program ? plateauFor(data, ex.name) : null;
    const rows = ex.sets.map((s, si) => {
      setCount++;
      const kgNum = parseFloat(String(s.kg).replace(',', '.')) || 0;
      const repsNum = parseFloat(String(s.reps).replace(',', '.')) || 0;
      if (s.done) { doneCount++; volume += kgNum * repsNum; }
      const prev = findPrevSet(data, ex.name, si);
      const hint = prev.split(' × ');
      const pr = rec ? planRow(rec, si) : null;
      return {
        s, si,
        n: si + 1,
        prev,
        label: pr && pr.label ? pr.label : '',
        kgHint: rec ? fmtKgInput(planRow(rec, si).kg) : hint[0] === '—' ? '0' : hint[0],
        repHint: rec ? String(planRow(rec, si).reps) : hint[1] || '0',
        rowStyle: rowBase + (s.done ? ' background: var(--accentSoft);' : ''),
        checkStyle: checkBase + (s.done ? ' background: var(--accent); color: var(--onAccent);' : ' background: var(--fill); color: var(--text2);'),
        restBefore: null
      };
    });
    for (let i = 1; i < rows.length; i++) {
      const prevSet = rows[i - 1].s, curSet = rows[i].s;
      if (prevSet.doneAt && curSet.doneAt) {
        rows[i].restBefore = formatRestMs(curSet.doneAt - prevSet.doneAt);
      }
    }
    const soft = !rec0 || (!rec0.program && !(rec0.rule && rec0.rule.dp));
    const dpOffer = soft ? effectiveRule(data, ex.name) : null;
    return { ex, ei, rows, rec: rec0, plateau, dpOffer: dpOffer && !dpOffer.off ? dpOffer : null, prevNote: lastNote(data, ex.name) };
  });

  return { exercises, volume: fmtNum(volume), doneCount, setCount };
}

const applyBtn = ei => `<button type="button" data-action="applyRec" data-ei="${ei}" style="height: 36px; padding: 0 12px; border: 0; border-radius: 10px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; flex-shrink: 0">Uporabi</button>`;

function recCardHtml(rec, ei, ex, plateau, dpOffer) {
  const box = (inner, side = '') => `<div style="margin: 0 4px; padding: 10px 10px 10px 12px; border-radius: 12px; background: var(--fill); display: flex; align-items: center; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 3px; flex-grow: 1; min-width: 0">${inner}</div>${side}</div>`;
  const small = (t, color = 'var(--text2)') => `<div style="font-size: 12px; color: ${color}">${t}</div>`;
  if (rec.program) {
    return box(`<a href="${rec.link || '#/eksperiment'}" style="font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--accentText); text-decoration: none">${rec.head ? rec.head : `Bench eksperiment · ${rec.last}`} ›</a>
<div style="font-size: 15px; font-weight: 700">${rec.title}</div>
${small(rec.reason)}${rec.note ? small(rec.note, 'var(--mood)') : ''}`, rec.blocked ? '' : applyBtn(ei));
  }
  if (rec.rule && rec.rule.dp) {
    const r = rec.rule;
    const step = String(r.step).replace('.', ',');
    const status = rec.type === 'up'
      ? `<div style="padding: 6px 10px; border-radius: 10px; background: var(--good); color: var(--onAccent); font-size: 13px; font-weight: 700">Dvigni težo: ${fmtKgInput(rec.kg)} kg (+${step})</div>`
      : rec.type === 'deload' ? small('Zmanjšaj težo in gradi nazaj.', 'var(--danger)')
        : rec.toGo > 0 && rec.type !== 'calib' ? small(`Do ${fmtKgInput(rec.nextKg)} kg manjka še ${rec.toGo} ${rec.toGo === 1 ? 'ponovitev' : rec.toGo === 2 ? 'ponovitvi' : rec.toGo <= 4 ? 'ponovitve' : 'ponovitev'}.`, 'var(--text)') : '';
    return box(`<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--accentText); text-decoration: none">Double progression · ${r.sets} × ${r.min}–${r.max} ›</a>
<div style="font-size: 16px; font-weight: 700; color: ${REC_COLORS[rec.type] || 'var(--text)'}">Danes: ${rec.title}</div>
${status}${small(rec.reason)}${small(`${rec.note ? 'Osnova' : 'Zadnjič'}: ${rec.last}`)}${rec.note ? small(rec.note, 'var(--mood)') : ''}
${plateau && !plateau.cut ? `<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="font-size: 12px; font-weight: 600; color: var(--mood); text-decoration: none">Plato ${plateau.weeks} t. — poglej predloge →</a>` : ''}`, applyBtn(ei));
  }
  return box(`<div style="font-size: 14px; font-weight: 700; color: ${REC_COLORS[rec.type]}">${REC_ICONS[rec.type]} Predlog: ${rec.title}</div>
${small(rec.reason)}${small(`${rec.note ? 'Osnova' : 'Zadnjič'}: ${rec.last}`)}${rec.note ? small(rec.note, 'var(--mood)') : ''}
${plateau && !plateau.cut ? `<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="font-size: 12px; font-weight: 600; color: var(--mood); text-decoration: none">Plato ${plateau.weeks} t. — poglej predloge →</a>` : ''}
${dpOffer ? `<button type="button" data-action="enableDp" data-ei="${ei}" style="align-self: flex-start; border: 0; background: transparent; padding: 2px 0; color: var(--accentText); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer">Vklopi double progression (${dpOffer.sets || 3} × ${dpOffer.min}–${dpOffer.max})</button>` : ''}`, applyBtn(ei));
}

const noteIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h10l4 4v12H5z"></path><path d="M9 11h6M9 15h4"></path></svg>';
const noteFieldStyle = 'width: 100%; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); padding: 8px 10px; font: inherit; font-size: 14px; color: var(--text); outline: none; resize: none;';

function template(w, vm, restLabel, open) {
  const exercisesHtml = vm.exercises.map(({ ex, ei, rows, rec, plateau, dpOffer, prevNote }) => `
<section style="background: var(--card); border-radius: 22px; padding: 16px 12px 12px; display: flex; flex-direction: column; gap: 8px; box-shadow: var(--shadow)">
<div style="display: flex; align-items: center; justify-content: space-between; padding: 0 4px">
<div style="display: flex; flex-direction: column; gap: 2px">
<h2 style="margin: 0; font-size: 17px; font-weight: 600; color: var(--accentText)">${ex.name}</h2>
<div style="font-size: 12px; color: var(--text2)">${ex.muscle || ''}</div>
</div>
<div style="display: flex; align-items: center">
<button type="button" data-action="noteEx" data-ei="${ei}" aria-label="Beležka za vajo" aria-pressed="${!!ex.note}" style="width: 44px; height: 44px; border: 0; border-radius: 22px; background: transparent; color: ${ex.note ? 'var(--accentText)' : 'var(--text2)'}; display: flex; align-items: center; justify-content: center; cursor: pointer">${noteIcon}</button>
<button type="button" data-action="removeExercise" data-ei="${ei}" aria-label="Odstrani vajo" style="width: 44px; height: 44px; border: 0; border-radius: 22px; background: transparent; color: var(--text2); display: flex; align-items: center; justify-content: center; cursor: pointer">
<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="19" cy="12" r="1.8"></circle></svg>
</button>
</div>
</div>
${prevNote ? `<div style="margin: 0 4px; font-size: 12px; color: var(--text2); display: flex; gap: 6px"><span style="flex-shrink: 0; font-weight: 600">Beležka ${fmtDateShort(fromIso(prevNote.dateISO))}:</span><span style="overflow-wrap: anywhere">${escapeHtml(prevNote.note)}</span></div>` : ''}
${ex.note || open.has('e' + ei) ? `<div style="margin: 0 4px"><textarea rows="2" data-note-ex="${ei}" placeholder="Beležka za vajo — občutek, tehnika, bolečina …" style="${noteFieldStyle}">${escapeHtml(ex.note || '')}</textarea></div>` : ''}
${rec ? recCardHtml(rec, ei, ex, plateau, dpOffer) : dpOffer ? `<div style="margin: 0 4px"><button type="button" data-action="enableDp" data-ei="${ei}" style="border: 0; background: transparent; padding: 2px 0; color: var(--accentText); font: inherit; font-size: 12px; font-weight: 600; cursor: pointer">Vklopi double progression (${dpOffer.sets || 3} × ${dpOffer.min}–${dpOffer.max})</button></div>` : ''}
<div style="display: grid; grid-template-columns: 40px minmax(0, 1fr) 64px 56px 44px; gap: 8px; padding: 0 4px; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text2)">
<div style="text-align: center">Ser.</div>
<div>Prejšnje</div>
<div style="text-align: center">kg</div>
<div style="text-align: center">Pon.</div>
<div style="text-align: center">✓</div>
</div>
${rows.map(r => `
${r.restBefore ? `
<div style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 2px 0; font-size: 12px; font-weight: 600; color: var(--text2)">
<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l2.5 2M10 2h4"></path></svg>
Počitek ${r.restBefore}
</div>` : ''}
<div style="${r.rowStyle}">
<button type="button" data-action="noteSet" data-ei="${ei}" data-si="${r.si}" aria-label="Serija ${r.n}, beležka" style="border: 0; background: transparent; padding: 0; height: 36px; font: inherit; font-size: 15px; font-weight: 700; color: var(--text); cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1">${r.n}${r.s.note ? '<span style="width: 5px; height: 5px; border-radius: 3px; background: var(--accent); margin-top: 3px"></span>' : ''}</button>
<div style="font-size: 14px; color: var(--text2); min-width: 0">${r.prev}${r.label ? `<div style="font-size: 11px; font-weight: 600; color: var(--accentText)">${r.label}</div>` : ''}</div>
<input type="text" inputmode="decimal" aria-label="Serija ${r.n}, teža v kg" data-field="kg" data-ei="${ei}" data-si="${r.si}" value="${r.s.kg}" placeholder="${r.kgHint}" style="height: 36px; width: 64px; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 15px; font-weight: 600; color: var(--text); outline: none">
<input type="text" inputmode="numeric" aria-label="Serija ${r.n}, ponovitve" data-field="reps" data-ei="${ei}" data-si="${r.si}" value="${r.s.reps}" placeholder="${r.repHint}" style="height: 36px; width: 56px; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 15px; font-weight: 600; color: var(--text); outline: none">
<button type="button" data-action="toggleSet" data-ei="${ei}" data-si="${r.si}" aria-label="Serija ${r.n}${r.s.done ? ' opravljena' : ' označi kot opravljeno'}" aria-pressed="${r.s.done}" style="${r.checkStyle}">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>
</button>
</div>
${r.s.note || open.has(`s${ei}:${r.si}`) ? `<div style="padding: 0 4px 2px 52px"><input type="text" data-note-set="${ei}:${r.si}" value="${escapeHtml(r.s.note || '')}" placeholder="Beležka za ${r.n}. serijo — npr. RPE 9, pas, pomoč" style="${noteFieldStyle} height: 34px; padding: 0 10px; font-size: 13px"></div>` : ''}`).join('')}
<button type="button" data-action="addSet" data-ei="${ei}" style="height: 40px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; margin: 4px 4px 0">+ Dodaj serijo</button>
</section>`).join('');

  return `
<header style="padding: 16px 12px 0 8px; display: flex; align-items: center; justify-content: space-between">
<a href="#/trening" style="height: 44px; padding: 0 8px; display: flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
Trening
</a>
<div id="workout-timer" style="height: 32px; padding: 0 12px; border-radius: 16px; background: var(--fill); display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600">
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l2.5 2M10 2h4"></path></svg>
<span data-timer-text>00:00</span>
</div>
</header>

<main style="padding: 8px 20px 0; display: flex; flex-direction: column; gap: 16px">
<div style="display: flex; flex-direction: column; gap: 6px">
<label for="ime-treninga" style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Ime treninga</label>
<input id="ime-treninga" type="text" value="${w.name}" data-field="title" style="border: 0; outline: none; background: transparent; padding: 0; font: inherit; font-size: 30px; font-weight: 700; letter-spacing: -0.02em; color: var(--text)">
</div>

<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; box-shadow: var(--shadow)">
<div style="font-size: 12px; color: var(--text2)">Volumen</div>
<div style="font-size: 18px; font-weight: 700">${vm.volume} <span style="font-size: 12px; font-weight: 500; color: var(--text2)">kg</span></div>
</div>
<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; box-shadow: var(--shadow)">
<div style="font-size: 12px; color: var(--text2)">Serije</div>
<div style="font-size: 18px; font-weight: 700">${vm.doneCount} <span style="font-size: 12px; font-weight: 500; color: var(--text2)">/ ${vm.setCount}</span></div>
</div>
<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; box-shadow: var(--shadow)">
<div style="font-size: 12px; color: var(--text2)">Počitek</div>
<div style="font-size: 18px; font-weight: 700; color: var(--accentText)">${restLabel}</div>
</div>
</div>

${missingHtml(store.data, w)}

${exercisesHtml}

<button type="button" data-action="addExercise" style="height: 52px; border: 0; border-radius: 16px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>
Dodaj vajo
</button>
</main>

<footer style="position: fixed; bottom: 0; width: 100%; box-sizing: border-box; padding: 12px 20px calc(env(safe-area-inset-bottom, 0px) + 20px); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; background: var(--bar); border-top: 1px solid var(--line); max-width: 560px; margin: 0 auto; left: 50%; transform: translateX(-50%)">
<button type="button" data-action="saveTemplate" style="height: 52px; border: 0; border-radius: 16px; background: var(--fill); color: var(--text); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Shrani kot predlogo</button>
<button type="button" data-action="finish" style="height: 52px; border: 0; border-radius: 16px; background: var(--accent); color: var(--onAccent); display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 15px; font-weight: 600; cursor: pointer">Končaj trening</button>
</footer>`;
}

export function mount(root, ctx) {
  ensureActiveWorkout(ctx);
  if (fitRows(store.data)) store.persist(store.data);
  root.style.paddingBottom = 'calc(96px + env(safe-area-inset-bottom, 0px) + 20px)';
  let timerInterval = null;
  // Note fields opened by tapping the note icon / set number (shown while empty).
  const openNotes = new Set();
  let focusNote = null;

  function updateTimerText() {
    const w = store.data.activeWorkout;
    if (!w) return;
    const el = root.querySelector('[data-timer-text]');
    if (!el) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - w.startedAt) / 1000));
    const m = Math.floor(elapsed / 60), s = elapsed % 60;
    el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function render() {
    const w = store.data.activeWorkout;
    if (!w) { ctx.navigate('trening'); return; }
    const vm = computeVals(store.data);
    const restLabel = restSecToLabel(store.data.settings.defaultRestSec || 90);
    root.innerHTML = template(w, vm, restLabel, openNotes);
    updateTimerText();
    wire();
    if (focusNote) { root.querySelector(focusNote)?.focus(); focusNote = null; }
  }

  function mutate(fn) {
    fn(store.data.activeWorkout);
    store.save();
  }

  function wire() {
    root.querySelector('[data-action="addToday"]')?.addEventListener('click', () => {
      mutate(w => { applyTodayProgram(store.data, w, new Date(), uid); });
      if (fitRows(store.data)) store.persist(store.data);
      render();
      window.scrollTo(0, 0);
    });
    root.querySelector('[data-action="dismissToday"]')?.addEventListener('click', () => mutate(w => { w.planDismissed = true; }));
    root.querySelector('#ime-treninga').addEventListener('change', (e) => {
      mutate(w => { w.name = e.target.value; });
    });
    root.querySelectorAll('input[data-field]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const ei = Number(e.target.getAttribute('data-ei'));
        const si = Number(e.target.getAttribute('data-si'));
        const field = e.target.getAttribute('data-field');
        mutate(w => { w.exercises[ei].sets[si][field] = e.target.value; });
      });
    });
    root.querySelectorAll('[data-action="toggleSet"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const ei = Number(btn.getAttribute('data-ei'));
        const si = Number(btn.getAttribute('data-si'));
        // Ticking an empty set accepts the suggested values shown as placeholders.
        const kgIn = root.querySelector(`input[data-field="kg"][data-ei="${ei}"][data-si="${si}"]`);
        const repIn = root.querySelector(`input[data-field="reps"][data-ei="${ei}"][data-si="${si}"]`);
        mutate(w => {
          const set = w.exercises[ei].sets[si];
          set.done = !set.done;
          set.doneAt = set.done ? Date.now() : undefined;
          if (set.done && Number(repIn?.placeholder) > 0) {
            if (String(set.kg).trim() === '') set.kg = kgIn.placeholder;
            if (String(set.reps).trim() === '') set.reps = repIn.placeholder;
          }
        });
      });
    });
    root.querySelectorAll('[data-action="applyRec"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ei = Number(btn.getAttribute('data-ei'));
        const rec = recFor(store.data, store.data.activeWorkout.exercises[ei].name);
        if (!rec || rec.blocked) return;
        const rows = rec.plan && rec.plan.length ? rec.plan : rec.reps.map(r => ({ kg: rec.kg, reps: r }));
        mutate(w => {
          const sets = w.exercises[ei].sets;
          while (sets.length < rows.length) sets.push({ kg: '', reps: '', done: false });
          rows.forEach((row, i) => {
            if (sets[i].done) return;
            sets[i].kg = fmtKgInput(row.kg);
            // Test attempts and sets to failure: the reps are what actually happened.
            sets[i].reps = row.confirm ? '' : String(row.reps);
          });
          // Prescribed exercises: drop leftover empty rows beyond the plan.
          if (rec.program || (rec.rule && rec.rule.dp)) {
            while (sets.length > rows.length && !sets[sets.length - 1].done && String(sets[sets.length - 1].reps).trim() === '') sets.pop();
          }
        });
      });
    });
    root.querySelectorAll('[data-action="noteEx"]').forEach(btn => btn.addEventListener('click', () => {
      const ei = btn.dataset.ei;
      openNotes.add('e' + ei);
      focusNote = `[data-note-ex="${ei}"]`;
      render();
    }));
    root.querySelectorAll('[data-action="noteSet"]').forEach(btn => btn.addEventListener('click', () => {
      const key = `${btn.dataset.ei}:${btn.dataset.si}`;
      openNotes.add('s' + key);
      focusNote = `[data-note-set="${key}"]`;
      render();
    }));
    // Notes are kept as you type and saved without re-rendering, so a tap on
    // another button (e.g. "Končaj trening") right after typing isn't lost.
    const setNote = (target, text) => { if (text) target.note = text; else delete target.note; };
    root.querySelectorAll('[data-note-ex]').forEach(el => {
      const ei = Number(el.dataset.noteEx);
      el.addEventListener('input', () => setNote(store.data.activeWorkout.exercises[ei], el.value.trim()));
      el.addEventListener('change', () => store.persist(store.data));
    });
    root.querySelectorAll('[data-note-set]').forEach(el => {
      const [ei, si] = el.dataset.noteSet.split(':').map(Number);
      el.addEventListener('input', () => setNote(store.data.activeWorkout.exercises[ei].sets[si], el.value.trim()));
      el.addEventListener('change', () => store.persist(store.data));
    });
    root.querySelectorAll('[data-action="addSet"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ei = Number(btn.getAttribute('data-ei'));
        mutate(w => {
          const sets = w.exercises[ei].sets;
          const last = sets[sets.length - 1];
          sets.push({ kg: last ? last.kg : '', reps: '', done: false });
        });
      });
    });
    root.querySelectorAll('[data-action="removeExercise"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ei = Number(btn.getAttribute('data-ei'));
        mutate(w => { w.exercises.splice(ei, 1); });
      });
    });
    root.querySelector('[data-action="addExercise"]').addEventListener('click', () => {
      openExercisePicker({
        onPick: ({ name, muscle }) => {
          mutate(w => {
            w.exercises.push({ name, muscle, sets: [{ kg: '', reps: '', done: false }] });
            fitRows(store.data);
          });
        }
      });
    });
    root.querySelectorAll('[data-action="enableDp"]').forEach(btn => btn.addEventListener('click', () => {
      const ex = store.data.activeWorkout.exercises[Number(btn.dataset.ei)];
      setDp(store.data, ex.name, true);
      fitRows(store.data);
      store.save();
    }));
    root.querySelector('[data-action="saveTemplate"]').addEventListener('click', () => {
      const w = store.data.activeWorkout;
      if (!w.exercises.length) return;
      const tplName = prompt('Ime predloge:', w.name) || w.name;
      store.data.templates.push({
        id: uid(),
        name: tplName,
        summary: w.exercises.slice(0, 3).map(e => e.muscle || e.name).join(', '),
        exercises: w.exercises.map(e => ({ name: e.name, muscle: e.muscle || '' }))
      });
      store.save();
      ctx.navigate('predloge');
    });
    root.querySelector('[data-action="finish"]').addEventListener('click', () => {
      const w = store.data.activeWorkout;
      if (!w.exercises.length) { if (!confirm('Trening nima vaj. Vseeno končaj?')) return; }
      const durationMin = Math.max(1, Math.round((Date.now() - w.startedAt) / 60000));
      const saved = {
        id: w.id, dateISO: isoDate(new Date()), name: w.name || 'Trening',
        durationMin,
        exercises: w.exercises.map(ex => ({
          name: ex.name, muscle: ex.muscle || '',
          ...(ex.note ? { note: ex.note } : {}),
          sets: ex.sets.filter(s => s.kg !== '' && s.reps !== '').map(s => ({ kg: parseFloat(String(s.kg).replace(',', '.')) || 0, reps: parseFloat(String(s.reps).replace(',', '.')) || 0, done: true, ...(s.note ? { note: s.note } : {}) }))
        })).filter(ex => ex.sets.length)
      };
      store.data.workouts.push(saved);
      // A full program and lift programs for other lifts can share a workout.
      if (w.programSession) tagFullWorkout(store.data, saved, w.programSession);
      else tagWorkout(store.data, saved);
      if (w.liftSessions && w.liftSessions.length) tagLiftWorkout(store.data, saved, w.liftSessions);
      store.data.activeWorkout = null;
      lockRanges(store.data);
      store.save();
      ctx.navigate('home');
    });
  }

  render();
  timerInterval = setInterval(updateTimerText, 1000);
  const unsub = store.subscribe(render);
  return () => { clearInterval(timerInterval); unsub(); };
}

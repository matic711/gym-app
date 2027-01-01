import { store, uid } from '../state.js';
import { fmtNum, escapeHtml, fromIso, fmtDateShort, toNum, plural, fmtKg } from '../util.js';
import { openExercisePicker } from '../components/exercisePicker.js';
import { openSetSheet, openExerciseSheet, openRestSheet } from '../components/workoutSheets.js';
import { ask, toast } from '../components/dialog.js';
import { lockRanges, setDp, effectiveRule, bodyweightLike } from '../progression.js';
import { plateauFor } from '../plateau.js';
import { exerciseHistory } from '../stats.js';
import { bestOf, workoutRecords, setText, recordsStr } from '../records.js';
import { buildTodayWorkout, missingToday, applyTodayProgram, todayPlan, untouched } from '../weekPlan.js';
import { mayStart } from '../components/yearWeek.js';
import { firstToDrop } from '../yearState.js';
import { sessionChoices, addSession } from '../sessionPick.js';
import { openSessionSheet } from '../components/sessionSheet.js';
import { runningPrograms } from '../programAdmin.js';
import { LIFTS, programsOf } from '../programs.js';
import { isYear, openTests } from '../yearState.js';
import { openWhy, openPain } from '../components/yearSheets.js';
import { openTest } from '../components/yearTest.js';
import {
  recFor, planRows, planFor, prevFor, fitRows, tick, untick, emptySet, isWarmRow, kgText, groupOf, nextSet, cleanGroups, restSecFor, lighten,
  finishState, savedWorkout, programShare, commitWorkout, lastNote, exKey, elapsedMs, repsText
} from '../activeWorkout.js';
import { startRest, adjustRest, stopRest, restOf, restLeftMs, unlockAudio, keepAwake, resumeRest } from '../restTimer.js';

const REC_COLORS = { up: 'var(--good)', reps: 'var(--accentText)', hold: 'var(--mood)', deload: 'var(--danger)', calib: 'var(--accentText)', program: 'var(--accentText)' };
const REC_ICONS = { up: '↑', reps: '+1', hold: '=', deload: '↓', calib: '≈', program: '' };
const RPE_QUICK = [6, 7, 8, 8.5, 9, 9.5, 10];

const yearWorkout = (data, w) => { const e = programsOf(data).active; return isYear(e) && !!w.programSession && w.programSession.id === e.id; };

// Returns whether it began one.
function ensureActiveWorkout(ctx) {
  const data = store.data;
  if (data.activeWorkout) return false;
  // A template, or blank — and on a program day the planned program sessions go first.
  const tplId = ctx.params.template;
  const tpl = tplId ? data.templates.find(t => t.id === tplId) || null : null;
  data.activeWorkout = buildTodayWorkout(data, new Date(), uid, { template: tpl, fallbackName: 'Nov trening' });
  store.save();
  return true;
}

// "Skrajšaj": which exercise would go, -1 when there is none.
const toDrop = (data, w) => (yearWorkout(data, w) && w.exercises.length > 1 ? firstToDrop(programsOf(data).active, w, untouched) : -1);

// "Danes je v planu …" for a workout in progress that does not hold today's program yet.
function missingHtml(data, w) {
  if (w.planDismissed) return '';
  const miss = missingToday(data, w);
  if (!miss.length) return '';
  const label = p => (p.kind === 'full' ? `${p.n.prog.name} · ${p.n.sess.name}` : p.kind === 'bench' ? `Bench · ${p.n.prog.name}` : `${LIFTS[p.lift].label} · ${p.n.prog.short} · ${p.n.where}`);
  return `<section style="background: var(--accentSoft); border-radius: 18px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Danes je v planu</div>
${miss.map(p => `<div style="font-size: 15px; font-weight: 600">${escapeHtml(label(p))}</div>`).join('')}
<div style="display: flex; flex-wrap: wrap; gap: 4px 10px">
<button type="button" data-action="addToday" style="height: 44px; padding: 0 16px; border: 0; border-radius: 12px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Dodaj na vrh</button>
${miss.some(p => p.kind !== 'bench') ? '<button type="button" data-action="addSession" style="height: 44px; padding: 0 12px; border: 0; border-radius: 12px; background: transparent; color: var(--accentText); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Izberi drugega</button>' : ''}
<button type="button" data-action="dismissToday" style="height: 44px; padding: 0 12px; border: 0; border-radius: 12px; background: transparent; color: var(--text2); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">Ne danes</button>
</div>
</section>`;
}

export const mmss = sec => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.round(sec % 60))).padStart(2, '0')}`;

// Suggestions, last results and notes per exercise. They depend on finished
// workouts, not on what is typed, so they are worked out once per visit.
let cache = new Map();
function infoOf(data, ex) {
  const key = exKey(ex.name);
  if (!cache.has(key)) {
    const rec = recFor(data, ex.name);
    const soft = !rec || (!rec.program && !(rec.rule && rec.rule.dp));
    const dp = soft ? effectiveRule(data, ex.name) : null;
    const hist = exerciseHistory(data, ex.name);
    cache.set(key, {
      rec, plateau: rec && !rec.blocked && !rec.program ? plateauFor(data, ex.name) : null,
      dpOffer: dp && !dp.off ? dp : null, prev: hist[hist.length - 1] || null, best: bestOf(hist), note: lastNote(data, ex.name)
    });
  }
  return cache.get(key);
}

function totalsOf(w) {
  let volume = 0, done = 0, all = 0;
  for (const ex of w.exercises) for (const s of ex.sets) {
    if (s.warm) continue;
    all++;
    if (s.done) { done++; volume += (toNum(s.kg) || 0) * (toNum(s.reps) || 0); }
  }
  return { volume, done, all };
}

const cupIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3.4 4M17 6h3a3 3 0 0 1-3.4 4M12 14v5M8 20h8"></path></svg>';

const applyBtn = ei => `<button type="button" data-action="applyRec" data-ei="${ei}" style="height: 40px; padding: 0 12px; border: 0; border-radius: 10px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; flex-shrink: 0">Uporabi</button>`;
const dpBtn = (ei, o) => `<button type="button" data-action="enableDp" data-ei="${ei}" style="align-self: flex-start; border: 0; background: transparent; padding: 6px 0; color: var(--accentText); font: inherit; font-size: 12px; font-weight: 600; text-align: left; cursor: pointer">Vklopi double progression (${o.sets || 3} × ${o.min}–${o.max})</button>`;

const whyBtn = ei => `<button type="button" data-action="why" data-ei="${ei}" style="align-self: flex-start; min-height: 36px; border: 0; background: transparent; padding: 4px 0; color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer">Zakaj ta serija</button>`;
function recCardHtml(rec, ei, ex, plateau, dpOffer) {
  const box = (inner, side = '') => `<div style="margin: 0 4px; padding: 10px 10px 10px 12px; border-radius: 12px; background: var(--fill); display: flex; align-items: center; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 3px; flex-grow: 1; min-width: 0">${inner}</div>${side}</div>`;
  const small = (t, color = 'var(--text2)') => `<div style="font-size: 12px; color: ${color}">${t}</div>`;
  if (rec.program) {
    return box(`<a href="${rec.link || '#/eksperiment'}" style="font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--accentText); text-decoration: none">${rec.head ? rec.head : `Bench eksperiment · ${rec.last}`} ›</a>
<div style="font-size: 15px; font-weight: 700">${rec.title}</div>
${small(rec.reason)}${rec.note ? small(rec.note, 'var(--mood)') : ''}${rec.why && !rec.blocked ? whyBtn(ei) : ''}`, rec.blocked ? '' : applyBtn(ei));
  }
  if (rec.rule && rec.rule.dp) {
    const r = rec.rule;
    const step = String(r.step).replace('.', ',');
    const status = rec.type === 'up'
      ? `<div style="padding: 6px 10px; border-radius: 10px; background: var(--good); color: var(--card); font-size: 13px; font-weight: 700">Dvigni težo: ${kgText(rec.kg)} kg (+${step})</div>`
      : rec.type === 'deload' ? small('Zmanjšaj težo in gradi nazaj.', 'var(--danger)')
        : rec.toGo > 0 && rec.type !== 'calib' ? small(`Do ${kgText(rec.nextKg)} kg manjka še ${plural(rec.toGo, ['ponovitev', 'ponovitvi', 'ponovitve', 'ponovitev'])}.`, 'var(--text)') : '';
    return box(`<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: var(--accentText); text-decoration: none">Double progression · ${r.sets} × ${r.min}–${r.max} ›</a>
<div style="font-size: 16px; font-weight: 700; color: ${REC_COLORS[rec.type] || 'var(--text)'}">Danes: ${rec.title}</div>
${status}${small(rec.reason)}${small(`${rec.note ? 'Osnova' : 'Zadnjič'}: ${rec.last}`)}${rec.note ? small(rec.note, 'var(--mood)') : ''}
${plateau && !plateau.cut ? `<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="font-size: 12px; font-weight: 600; color: var(--mood); text-decoration: none">Plato ${plateau.weeks} t. — poglej predloge →</a>` : ''}`, applyBtn(ei));
  }
  return box(`<div style="font-size: 14px; font-weight: 700; color: ${REC_COLORS[rec.type]}">${REC_ICONS[rec.type]} Predlog: ${rec.title}</div>
${small(rec.reason)}${small(`${rec.note ? 'Osnova' : 'Zadnjič'}: ${rec.last}`)}${rec.note ? small(rec.note, 'var(--mood)') : ''}
${plateau && !plateau.cut ? `<a href="#/vaja?name=${encodeURIComponent(ex.name)}" style="font-size: 12px; font-weight: 600; color: var(--mood); text-decoration: none">Plato ${plateau.weeks} t. — poglej predloge →</a>` : ''}
${dpOffer ? dpBtn(ei, dpOffer) : ''}`, applyBtn(ei));
}

const noteIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h10l4 4v12H5z"></path><path d="M9 11h6M9 15h4"></path></svg>';
const clockIcon = s => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"></circle><path d="M12 9v4l2.5 2M10 2h4"></path></svg>`;
const noteFieldStyle = 'width: 100%; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); padding: 8px 10px; font: inherit; font-size: 14px; color: var(--text); outline: none; resize: none;';
const COLS = '34px minmax(58px, 1fr) minmax(56px, 68px) minmax(44px, 58px) minmax(42px, 48px)';
const inputStyle = 'height: 42px; width: 100%; box-sizing: border-box; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 16px; font-weight: 600; color: var(--text); outline: none;';

function setRowHtml(data, w, ex, ei, si, info, ui) {
  const s = ex.sets[si];
  const rec = info.rec && !info.rec.blocked ? info.rec : null;
  const plan = planFor(rec, ex.sets, si), prev = prevFor(info.prev, ex.sets, si);
  const n = ex.sets.slice(0, si + 1).filter(x => !!x.warm === !!s.warm).length;
  const name = s.warm ? `${n}. ogrevalna serija` : `${n}. serija`;
  const showPrev = data.settings.toggles.prevValues !== false;
  const kgHint = plan ? kgText(plan.kg) : prev ? kgText(prev.kg) : bodyweightLike(ex.name) ? '0' : '';
  const repHint = plan ? (plan.confirm ? '' : String(plan.reps)) : prev ? String(prev.reps) : '';
  const label = plan && plan.label && !(s.warm && plan.label === 'ogrevanje') ? plan.label : '';
  const before = si > 0 ? ex.sets[si - 1] : null;
  const rested = before && before.doneAt && s.doneAt && s.doneAt > before.doneAt ? Math.round((s.doneAt - before.doneAt) / 1000) : 0;
  const err = ui.error && ui.error.ei === ei && ui.error.si === si ? ui.error : null;
  const askRpe = s.done && ui.rpe && ui.rpe.ei === ei && ui.rpe.si === si;
  const at = `data-ei="${ei}" data-si="${si}"`;
  const bad = f => (err && err.field === f ? ' box-shadow: inset 0 0 0 2px var(--danger);' : '');
  return `${rested > 0 && rested < 3600 ? `<div style="display: flex; align-items: center; justify-content: center; gap: 6px; padding: 1px 0; font-size: 12px; font-weight: 600; color: var(--text2)">${clockIcon(12)}Počitek ${mmss(rested)}</div>` : ''}
<div data-row="${ei}:${si}" style="display: grid; grid-template-columns: ${COLS}; gap: 7px; align-items: center; padding: 3px 4px; border-radius: 12px;${s.done ? ' background: var(--accentSoft);' : ''}">
<button type="button" data-action="setMenu" ${at} aria-label="${escapeHtml(ex.name)}, ${name}: možnosti" style="border: 0; background: ${s.done ? 'transparent' : 'var(--fill)'}; border-radius: 10px; padding: 0; height: 42px; font: inherit; font-size: 15px; font-weight: 700; color: ${s.warm ? 'var(--mood)' : 'var(--text)'}; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1">${s.warm ? 'O' : n}${s.note ? '<span style="width: 5px; height: 5px; border-radius: 3px; background: var(--accent); margin-top: 3px"></span>' : ''}</button>
<div style="font-size: 14px; color: var(--text2); min-width: 0; line-height: 1.25">${showPrev ? `<div style="white-space: nowrap">${prev ? `${kgText(prev.kg)}×${escapeHtml(prev.reps)}` : s.rpe ? '' : '—'}</div>` : ''}${s.rpe ? `<div style="font-size: 12px; color: var(--text); font-weight: 600; white-space: nowrap">RPE ${fmtKg(s.rpe)}</div>` : ''}${label ? `<div style="font-size: 11px; font-weight: 600; color: var(--accentText)">${label}</div>` : ''}</div>
<input type="text" inputmode="decimal" autocomplete="off" aria-label="${escapeHtml(ex.name)}, ${name}, teža v kg" data-field="kg" ${at} value="${escapeHtml(s.kg)}" placeholder="${kgHint || 'kg'}" style="${inputStyle}${bad('kg')}">
<input type="text" inputmode="numeric" autocomplete="off" aria-label="${escapeHtml(ex.name)}, ${name}, ponovitve" data-field="reps" ${at} value="${escapeHtml(s.reps)}" placeholder="${repHint || 'pon.'}" style="${inputStyle}${bad('reps')}">
<button type="button" data-action="toggleSet" ${at} aria-label="${escapeHtml(ex.name)}, ${name}${s.done ? ' opravljena' : ', označi kot opravljeno'}" aria-pressed="${!!s.done}" style="width: 100%; height: 42px; border: 0; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; ${s.done ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"></path></svg>
</button>
</div>
<div data-record="${ei}:${si}" role="status" style="display: none; align-items: center; gap: 6px; padding: 0 6px 2px 48px; font-size: 13px; font-weight: 600; color: var(--good)"></div>
${err ? `<div role="alert" style="padding: 0 6px 2px 48px; font-size: 13px; font-weight: 600; color: var(--danger)">${err.text}</div>` : ''}
${askRpe ? `<div style="display: flex; align-items: center; gap: 4px; padding: 2px 4px 4px" role="group" aria-label="RPE za ${name}"><span style="font-size: 12px; font-weight: 700; color: var(--text2); width: 32px; flex-shrink: 0">RPE</span>${RPE_QUICK.map(v => `<button type="button" data-action="rpe" ${at} data-v="${v}" aria-pressed="${s.rpe === v}" style="flex: 1 1 0; min-width: 0; height: 38px; padding: 0; border: 0; border-radius: 10px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${s.rpe === v ? 'background: var(--accent); color: var(--onAccent)' : 'background: var(--fill); color: var(--text)'}">${fmtKg(v)}</button>`).join('')}</div>` : ''}
${s.note ? `<div style="padding: 0 6px 2px 48px; font-size: 13px; color: var(--text2); overflow-wrap: anywhere">${escapeHtml(s.note)}</div>` : ''}`;
}

// Letters of the supersets in order: A, B, …
function groupLabels(w) {
  const out = new Map();
  let k = 0;
  w.exercises.forEach((ex, i) => {
    const g = groupOf(w, i);
    if (g.length > 1 && g[0] === i) { const letter = String.fromCharCode(65 + (k++ % 26)); g.forEach((j, n) => out.set(j, { text: `${letter}${n + 1}`, first: n === 0, last: n === g.length - 1 })); }
  });
  return out;
}

function exerciseHtml(data, w, ei, ui, groups) {
  const ex = w.exercises[ei], info = infoOf(data, ex), g = groups.get(ei);
  const rec = info.rec;
  return `
<section data-ex="${ei}" style="background: var(--card); border-radius: 22px; padding: 14px 10px 12px; display: flex; flex-direction: column; gap: 7px; box-shadow: var(--shadow);${g ? ' border-left: 4px solid var(--accent);' : ''}">
<div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 0 4px">
<div style="display: flex; flex-direction: column; gap: 2px; min-width: 0">
<h2 style="margin: 0; font-size: 17px; font-weight: 600; color: var(--accentText); overflow-wrap: anywhere">${g ? `<span style="font-size: 12px; font-weight: 700; padding: 2px 7px; border-radius: 8px; background: var(--accentSoft); margin-right: 6px; vertical-align: 2px">${g.text}</span>` : ''}${escapeHtml(ex.name)}</h2>
<div style="font-size: 12px; color: var(--text2)">${g && g.first ? 'Superset · počitek po zadnji vaji' : escapeHtml(ex.muscle || '')}</div>
</div>
<div style="display: flex; align-items: center; flex-shrink: 0">
<button type="button" data-action="noteEx" data-ei="${ei}" aria-label="${escapeHtml(ex.name)}: beležka" aria-pressed="${!!ex.note}" style="width: 44px; height: 44px; border: 0; border-radius: 22px; background: transparent; color: ${ex.note ? 'var(--accentText)' : 'var(--text2)'}; display: flex; align-items: center; justify-content: center; cursor: pointer">${noteIcon}</button>
<button type="button" data-action="exMenu" data-ei="${ei}" aria-label="${escapeHtml(ex.name)}: možnosti" style="width: 44px; height: 44px; border: 0; border-radius: 22px; background: transparent; color: var(--text2); display: flex; align-items: center; justify-content: center; cursor: pointer">
<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="19" cy="12" r="1.8"></circle></svg>
</button>
</div>
</div>
${info.note ? `<div style="margin: 0 4px; font-size: 12px; color: var(--text2); display: flex; gap: 6px"><span style="flex-shrink: 0; font-weight: 600">Beležka ${fmtDateShort(fromIso(info.note.dateISO))}:</span><span style="overflow-wrap: anywhere">${escapeHtml(info.note.note)}</span></div>` : ''}
${ex.note || ui.openNotes.has(ex) ? `<div style="margin: 0 4px"><textarea rows="2" data-note-ex="${ei}" aria-label="Beležka za ${escapeHtml(ex.name)}" placeholder="Beležka za vajo — občutek, tehnika, bolečina …" style="${noteFieldStyle}">${escapeHtml(ex.note || '')}</textarea></div>` : ''}
${rec ? recCardHtml(rec, ei, ex, info.plateau, info.dpOffer) : info.dpOffer ? `<div style="margin: 0 4px">${dpBtn(ei, info.dpOffer)}</div>` : ''}
<div style="display: grid; grid-template-columns: ${COLS}; gap: 7px; padding: 2px 4px 0; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text2)">
<div style="text-align: center">Ser.</div>
<div>${data.settings.toggles.prevValues !== false ? 'Prejšnje' : ''}</div>
<div style="text-align: center">kg</div>
<div style="text-align: center">Pon.</div>
<div style="text-align: center">✓</div>
</div>
${ex.sets.map((s, si) => setRowHtml(data, w, ex, ei, si, info, ui)).join('')}
<button type="button" data-action="addSet" data-ei="${ei}" style="height: 42px; border: 0; border-radius: 12px; background: var(--fill); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; margin: 3px 4px 0">+ Dodaj serijo</button>
</section>`;
}

function template(data, w, ui) {
  const groups = groupLabels(w);
  const tile = (label, value, attr = '') => `<${attr ? `button type="button" ${attr}` : 'div'} style="text-align: left; border: 0; font: inherit; color: var(--text); background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; box-shadow: var(--shadow)${attr ? '; cursor: pointer' : ''}"><span style="font-size: 12px; color: var(--text2)">${label}</span><span style="font-size: 18px; font-weight: 700">${value}</span></${attr ? 'button' : 'div'}>`;
  const quiet = (action, label, color) => `<button type="button" data-action="${action}" style="height: 48px; border: 0; background: transparent; color: ${color}; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">${label}</button>`;
  return `
<header style="padding: 16px 12px 0 8px; display: flex; align-items: center; justify-content: space-between">
<a href="#/trening" style="height: 44px; padding: 0 8px; display: flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
Trening
</a>
<div id="workout-timer" style="height: 32px; padding: 0 12px; border-radius: 16px; background: var(--fill); display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600">${clockIcon(14)}<span data-timer-text>00:00</span></div>
</header>

<main style="padding: 8px 16px 0; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; flex-direction: column; gap: 6px; padding: 0 4px">
<label for="ime-treninga" style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">Ime treninga</label>
<input id="ime-treninga" type="text" value="${escapeHtml(w.name)}" style="border: 0; outline: none; background: transparent; padding: 0; font: inherit; font-size: 28px; font-weight: 700; letter-spacing: -0.02em; color: var(--text); width: 100%">
</div>

<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px">
${tile('Volumen', '<span data-total="volume"></span> <span style="font-size: 12px; font-weight: 500; color: var(--text2)">kg</span>')}
${tile('Delovne serije', '<span data-total="done"></span> <span style="font-size: 12px; font-weight: 500; color: var(--text2)">/ <span data-total="all"></span></span>')}
${tile('Počitek ›', `<span style="color: var(--accentText)">${mmss(data.settings.defaultRestSec || 90)}</span>`, 'data-action="restMenu"')}
</div>

${missingHtml(data, w)}

${w.exercises.map((ex, ei) => exerciseHtml(data, w, ei, ui, groups)).join('')}

<button type="button" data-action="addExercise" style="height: 52px; border: 0; border-radius: 16px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>
Dodaj vajo
</button>
${toDrop(data, w) >= 0 ? `<div style="display: flex; flex-direction: column">${quiet('shorten', `Skrajšaj: brez vaje ${escapeHtml(w.exercises[toDrop(data, w)].name)}`, 'var(--accentText)')}<div style="font-size: 12px; text-align: center; color: var(--text2)">Če zmanjka časa, gredo vaje od zadnje proti prvi. Glavni dvig ostane.</div></div>` : ''}
${runningPrograms(data).some(r => r.kind !== 'bench') ? quiet('addSession', 'Dodaj trening programa', 'var(--accentText)') : ''}
<div style="display: grid; grid-template-columns: ${w.exercises.length ? '1fr 1fr' : '1fr'}; gap: 8px">
${w.exercises.length ? quiet('saveTemplate', 'Shrani kot predlogo', 'var(--accentText)') : ''}
${quiet('discard', 'Zavrzi trening', 'var(--danger)')}
</div>
</main>

<footer style="position: fixed; bottom: 0; width: 100%; box-sizing: border-box; padding: 10px 16px calc(env(safe-area-inset-bottom, 0px) + 16px); display: flex; flex-direction: column; gap: 10px; background: var(--bar); border-top: 1px solid var(--line); max-width: 560px; left: 50%; transform: translateX(-50%); z-index: 20">
<div data-rest-bar></div>
<button type="button" data-action="finish" style="height: 52px; border: 0; border-radius: 16px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer">Končaj trening</button>
</footer>`;
}

export function mount(root, ctx) {
  const began = ensureActiveWorkout(ctx);
  cache = new Map();
  if (fitRows(store.data)) store.persist(store.data);
  root.style.paddingBottom = 'calc(170px + env(safe-area-inset-bottom, 0px) + 20px)';
  const ui = { openNotes: new Set(), error: null, rpe: null };
  let focus = null, saveTimer = null, gone = false;
  keepAwake(true);
  resumeRest();

  const active = () => store.data.activeWorkout;
  // Typing is saved a moment later, without drawing the screen again.
  function persistSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 400); }
  function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; store.persist(store.data); } }
  function change(fn) { fn(active()); clearTimeout(saveTimer); saveTimer = null; store.persist(store.data); render(); }

  function paintTotals() {
    const w = active();
    if (!w) return;
    const t = totalsOf(w);
    for (const [k, v] of [['volume', fmtNum(t.volume)], ['done', t.done], ['all', t.all]]) { const el = root.querySelector(`[data-total="${k}"]`); if (el) el.textContent = v; }
  }
  // The best set of an exercise says so while it beats everything before it.
  const records = w => workoutRecords(w, ex => infoOf(store.data, ex).best);
  function paintRecords() {
    const w = active();
    if (!w) return;
    const at = new Map(records(w).map(r => [r.set, r]));
    root.querySelectorAll('[data-record]').forEach(el => {
      const [ei, si] = el.dataset.record.split(':'), r = at.get(w.exercises[ei]?.sets[si]);
      el.style.display = r ? 'flex' : 'none';
      el.innerHTML = r ? `${cupIcon}<span>Nov rekord · prej ${setText(r.before)}</span>` : '';
    });
  }
  function paintClock() {
    const w = active(), el = root.querySelector('[data-timer-text]');
    if (w && el) {
      const sec = Math.floor(elapsedMs(w) / 1000), h = Math.floor(sec / 3600);
      el.textContent = h ? `${h}:${mmss(sec % 3600).padStart(5, '0')}` : mmss(sec).padStart(5, '0');
    }
    const left = root.querySelector('[data-rest-left]');
    if (left && restOf()) {
      left.textContent = mmss(Math.ceil(restLeftMs() / 1000));
      const fill = root.querySelector('[data-rest-fill]');
      if (fill) fill.style.width = `${Math.max(0, Math.min(100, restLeftMs() / 10 / restOf().total))}%`;
    }
  }
  function paintRest() {
    const bar = root.querySelector('[data-rest-bar]');
    if (!bar) return;
    const r = restOf();
    bar.innerHTML = r ? `<div role="timer" aria-label="Počitek" style="position: relative; overflow: hidden; border-radius: 14px; background: var(--fill); display: flex; flex-direction: column; gap: 4px; padding: 6px 6px 8px 14px">
<div data-rest-fill style="position: absolute; left: 0; top: 0; bottom: 0; width: 100%; background: var(--accentSoft); transition: width 0.25s linear"></div>
<div style="position: relative; display: flex; align-items: center; gap: 8px"><div style="flex-grow: 1; min-width: 0; font-size: 24px; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.1" data-rest-left></div>
${[['restMinus', '−15'], ['restPlus', '+15'], ['restSkip', 'Preskoči']].map(([a, t]) => `<button type="button" data-action="${a}" aria-label="${a === 'restMinus' ? '15 sekund manj' : a === 'restPlus' ? '15 sekund več' : 'Preskoči počitek'}" style="position: relative; height: 44px; padding: 0 12px; border: 0; border-radius: 11px; background: var(--card); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; flex-shrink: 0">${t}</button>`).join('')}</div>
<div style="position: relative; font-size: 13px; color: var(--text2); overflow-wrap: anywhere">${escapeHtml(r.next || 'Počitek')}</div>
</div>` : '';
    bar.style.display = r ? '' : 'none';
    bar.querySelector('[data-action="restMinus"]')?.addEventListener('click', () => adjustRest(-15));
    bar.querySelector('[data-action="restPlus"]')?.addEventListener('click', () => adjustRest(15));
    bar.querySelector('[data-action="restSkip"]')?.addEventListener('click', stopRest);
    paintClock();
  }

  function render() {
    const w = active();
    if (gone) return;
    if (!w) { ctx.navigate('trening'); return; }
    root.innerHTML = template(store.data, w, ui);
    paintTotals(); paintRecords(); paintRest();
    wire();
    if (focus) { const el = root.querySelector(focus); focus = null; if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }
  }
  const reset = () => { cache = new Map(); };

  // What to say about the set that comes next, for the rest bar and the notification.
  function describe(n) {
    if (!n) return 'Zadnja serija opravljena.';
    const ex = active().exercises[n.ei], info = infoOf(store.data, ex), s = ex.sets[n.si];
    const plan = planFor(info.rec, ex.sets, n.si), prev = prevFor(info.prev, ex.sets, n.si);
    const kg = toNum(s.kg) ?? (plan ? plan.kg : prev ? prev.kg : null), reps = toNum(s.reps) ?? (plan ? repsText(plan) : null);
    const k = ex.sets.slice(0, n.si + 1).filter(x => !!x.warm === !!s.warm).length;
    return `Naprej: ${ex.name}, ${s.warm ? 'ogrevalna' : `${k}. serija`}${kg != null ? ` · ${kgText(kg)} kg` : ''}${reps ? ` × ${reps}` : ''}`;
  }

  function toggle(ei, si) {
    unlockAudio();
    const w = active(), ex = w.exercises[ei], set = ex.sets[si];
    ui.error = null;
    if (set.done) {
      if (Date.now() - (set.doneAt || 0) < 600) return; // the second half of a double tap
      if (ui.rpe && ui.rpe.ei === ei && ui.rpe.si === si) ui.rpe = null;
      change(() => untick(set));
      return;
    }
    const info = infoOf(store.data, ex);
    const plan = planFor(info.rec, ex.sets, si), err = tick(ex, si, plan, prevFor(info.prev, ex.sets, si));
    if (err) { ui.error = { ei, si, ...err }; focus = `input[data-field="${err.field}"][data-ei="${ei}"][data-si="${si}"]`; render(); return; }
    ui.rpe = !set.warm && store.data.settings.toggles.rpe !== false ? { ei, si } : null;
    const next = nextSet(w, ei);
    change(() => {});
    if (next && next.rest) startRest(restSecFor(store.data, ex, set, plan), describe(next));
    else {
      stopRest();
      // Inside a superset: straight on to the next exercise.
      if (next) { const el = root.querySelector(`[data-ex="${next.ei}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }
  }

  function applyRec(ei) {
    const ex = active().exercises[ei], rec = infoOf(store.data, ex).rec;
    if (!rec || rec.blocked) return;
    change(() => {
      const rows = planRows(rec);
      const strict = rec.program || (rec.rule && rec.rule.dp);
      for (const warm of [true, false]) {
        const want = rows.filter(r => isWarmRow(r) === warm);
        const have = ex.sets.filter(s => !!s.warm === warm);
        want.forEach((row, i) => {
          let s = have[i];
          if (!s) { s = emptySet(warm); if (warm) ex.sets.splice(ex.sets.filter(x => x.warm).length, 0, s); else ex.sets.push(s); }
          if (s.done) return;
          s.kg = kgText(row.kg);
          // Test attempts and sets to failure: the reps are what actually happened.
          s.reps = row.confirm ? '' : String(row.reps);
          s.auto = true;
        });
        // Prescribed exercises: drop leftover empty rows beyond the plan.
        if (strict) for (const s of have.slice(want.length)) if (!s.done && String(s.reps).trim() === '') ex.sets.splice(ex.sets.indexOf(s), 1);
      }
    });
  }

  function pickExercise(title, group, use) {
    openExercisePicker({ title, group, onPick: ({ name, muscle }) => { change(w => use(w, { name, muscle, sets: [emptySet(), emptySet(), emptySet()] })); reset(); if (fitRows(store.data)) store.persist(store.data); render(); } });
  }

  const actions = {
    apply: applyRec,
    addSet(ei) {
      change(w => {
        const sets = w.exercises[ei].sets, last = [...sets].reverse().find(s => !s.warm);
        // The weight just used is offered again (as a suggestion, not a typed value).
        sets.push({ kg: last ? last.kg : '', reps: '', done: false });
      });
    },
    exMenu(ei) {
      const ex = active().exercises[ei];
      openExerciseSheet({
        data: store.data, w: active(), ei, info: infoOf(store.data, ex),
        change: fn => { ui.rpe = ui.error = null; change(fn); },
        swap: () => pickExercise('Zamenjaj vajo', ex.muscle || '', (w, n) => {
          // Sets already done stay with the old exercise; the new one takes the rest.
          const done = ex.sets.filter(s => s.done), left = ex.sets.filter(s => !s.done && !s.warm).length;
          n.sets = Array.from({ length: Math.max(1, left || 3) }, () => emptySet());
          n.setsWanted = n.sets.length;
          if (ex.ss) n.ss = ex.ss;
          if (done.length) { ex.sets = done; w.exercises.splice(ei + 1, 0, n); } else w.exercises.splice(ei, 1, n);
        }),
        pain: yearWorkout(store.data, active()) ? () => actions.pain(ei) : null,
        note: () => { ui.openNotes.add(ex); focus = `[data-note-ex="${ei}"]`; render(); },
        remove: async () => {
          const done = ex.sets.filter(s => s.done).length, rec = infoOf(store.data, ex).rec;
          const program = rec && rec.program && !rec.blocked;
          if (done || program || ex.note) {
            const a = await ask({ title: `Odstranim ${ex.name}?`, text: [done ? `Izbrisane bodo tudi opravljene serije (${done}).` : '', program ? 'Vaja je del programa.' : ''].filter(Boolean).join(' '), buttons: [{ key: 'yes', label: 'Odstrani vajo', kind: 'danger' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }] });
            if (a !== 'yes') return;
          }
          const w = active(), i = w.exercises.indexOf(ex);
          if (i < 0) return;
          change(() => { w.exercises.splice(i, 1); cleanGroups(w); ui.rpe = ui.error = null; });
          toast(`${ex.name}: odstranjeno.`, { action: 'Razveljavi', ms: 6000, onAction: () => { if (active() !== w || gone) return; change(() => w.exercises.splice(Math.min(i, w.exercises.length), 0, ex)); } });
        }
      });
    },
    why(ei) {
      const ex = active().exercises[ei], { rec } = infoOf(store.data, ex);
      if (rec && rec.why) openWhy({ name: ex.name, why: rec.why, notes: rec.reason, onPain: () => actions.pain(ei) });
    },
    pain(ei) {
      const w = active(), ex = w.exercises[ei], { rec } = infoOf(store.data, ex);
      const left = ex.sets.some(s => !s.done && !s.warm);
      openPain({
        name: ex.name,
        lighter: left ? () => {
          const before = ex.sets.map(s => ({ ...s }));
          let n = 0;
          change(() => { n = lighten(ex, rec, 0.1, store.data.settings.loadStep || 2.5); });
          toast(n ? 'Preostale serije so 10 % lažje.' : 'Vpiši težo, potem jo lahko znižaš.', n ? { action: 'Razveljavi', onAction: () => { if (active() === w && !gone) change(() => { ex.sets = before; }); } } : {});
        } : null,
        skip: () => {
          const i = w.exercises.indexOf(ex), done = ex.sets.filter(s => s.done);
          if (i < 0 || active() !== w) return;
          const before = ex.sets;
          // What is already done stays in the workout.
          change(() => { if (done.length) ex.sets = done; else { w.exercises.splice(i, 1); cleanGroups(w); } });
          toast(`${ex.name}: preskočeno.`, { action: 'Razveljavi', ms: 6000, onAction: () => { if (active() !== w || gone) return; change(() => { ex.sets = before; if (!w.exercises.includes(ex)) w.exercises.splice(Math.min(i, w.exercises.length), 0, ex); }); } });
        }
      });
    },
    setMenu(ei, si) {
      const ex = active().exercises[ei], set = ex.sets[si], info = infoOf(store.data, ex);
      const plan = planFor(info.rec, ex.sets, si), prev = prevFor(info.prev, ex.sets, si);
      openSetSheet({ data: store.data, ex, set, si, kg: toNum(set.kg) ?? (plan ? plan.kg : prev ? Number(prev.kg) : null), change: fn => { ui.error = null; ui.rpe = null; change(fn); } });
    },
    noteEx(ei) { const ex = active().exercises[ei]; if (ui.openNotes.has(ex) && !ex.note) ui.openNotes.delete(ex); else { ui.openNotes.add(ex); focus = `[data-note-ex="${ei}"]`; } render(); },
    enableDp(ei) { const ex = active().exercises[ei]; setDp(store.data, ex.name, true); reset(); fitRows(store.data, ex); store.save(); }
  };

  async function finish() {
    flush();
    const w = active(), st = finishState(w);
    let extra = () => false;
    if (!st.done && !st.typed) {
      const a = await ask({
        title: st.auto ? 'Nobena serija ni odkljukana' : 'Trening je prazen',
        text: st.auto ? `Izpolnjene so predlagane serije (${st.auto}), ni pa jasno, ali so opravljene.` : 'Ni opravljenih serij, zato ni česa shraniti.',
        buttons: [...(st.auto ? [{ key: 'auto', label: 'Vse je opravljeno, shrani', kind: 'primary' }] : []), { key: 'back', label: 'Nazaj na trening', kind: st.auto ? 'plain' : 'primary' }, { key: 'discard', label: 'Zavrzi trening', kind: 'danger' }]
      });
      if (a === 'discard') { dropWorkout(); return; }
      if (a !== 'auto') return;
      extra = () => true;
    } else if (st.typed) {
      const a = await ask({
        title: st.done ? 'Nekaj serij ni odkljukanih' : 'Serije niso odkljukane',
        text: `Vpisane, a neodkljukane: ${st.typed}. Ali so opravljene?`,
        buttons: [{ key: 'all', label: 'Opravljene so, shrani tudi te', kind: 'primary' }, ...(st.done ? [{ key: 'done', label: 'Shrani samo odkljukane', kind: 'plain' }] : []), { key: 'back', label: 'Nazaj na trening', kind: 'quiet' }]
      });
      if (a !== 'all' && a !== 'done') return;
      if (a === 'all') extra = s => !s.auto;
    }
    if (active() !== w) return;
    const saved = savedWorkout(w, extra);
    const count = [], notCounted = [];
    for (const p of programShare(store.data, w, saved)) {
      if (!p.done) { notCounted.push(p.name); continue; }
      if (p.done * 2 < p.planned) {
        const a = await ask({
          title: 'Šteje kot opravljen trening programa?',
          text: `${escapeHtml(p.name)}: narejenih ${p.done} od ${p.planned} delovnih serij. Če ne šteje, ti program ta trening ponudi še enkrat. Serije se shranijo v vsakem primeru.`,
          buttons: [{ key: 'yes', label: 'Štej kot opravljen', kind: 'primary' }, { key: 'no', label: 'Ne štej, ponovil ga bom', kind: 'plain' }, { key: 'back', label: 'Nazaj na trening', kind: 'quiet' }]
        });
        if (a !== 'yes' && a !== 'no') return;
        if (a === 'yes') count.push(p.key);
      } else count.push(p.key);
    }
    const sets = saved.exercises.reduce((a, e) => a + e.sets.length, 0), recs = records(saved);
    stopRest();
    gone = true;
    commitWorkout(store.data, w, saved, count);
    lockRanges(store.data);
    store.save();
    keepAwake(false);
    ctx.navigate('home');
    const news = !recs.length ? '' : ` ${recordsStr(recs.length)}: ${recs.length === 1 ? `${recs[0].name} ${setText(recs[0].top).replace(/\.$/, '')}` : recs.map(r => r.name).join(', ')}.`;
    toast(`Shranjeno: ${plural(sets, ['serija', 'seriji', 'serije', 'serij'])}.${news}${notCounted.length ? ` Program (${notCounted.join(', ')}) čaka na ta trening.` : ''}`, { ms: notCounted.length || news ? 6000 : 3000 });
    // A test of the one-year program: straight on to its result, once home is drawn.
    const t = openTests(store.data).find(x => x.workoutId === saved.id);
    if (t) window.addEventListener('hashchange', () => openTest(t), { once: true });
  }

  function dropWorkout() {
    stopRest();
    gone = true;
    clearTimeout(saveTimer); saveTimer = null;
    const dropped = active();
    store.data.activeWorkout = null;
    store.save();
    keepAwake(false);
    ctx.navigate('trening');
    toast('Trening je zavržen.', { action: 'Razveljavi', ms: 8000, onAction: () => {
      if (store.data.activeWorkout) { toast('Drug trening že teče.'); return; }
      store.data.activeWorkout = dropped;
      store.save();
      ctx.navigate('nov');
    } });
  }

  function wire() {
    const on = (action, fn) => root.querySelectorAll(`[data-action="${action}"]`).forEach(b => b.addEventListener('click', () => fn(Number(b.dataset.ei), Number(b.dataset.si), b)));
    // Program exercises go on top; the suggestions have to be worked out again.
    const onTop = fn => { change(w => { fn(w); cleanGroups(w); }); reset(); if (fitRows(store.data)) store.persist(store.data); render(); window.scrollTo(0, 0); };
    on('shorten', () => {
      const w = active(), i = toDrop(store.data, w), ex = w.exercises[i];
      if (!ex) return;
      change(() => { w.exercises.splice(i, 1); cleanGroups(w); });
      toast(`${ex.name}: danes brez te vaje.`, { action: 'Razveljavi', ms: 6000, onAction: () => { if (active() === w && !gone) change(() => w.exercises.splice(Math.min(i, w.exercises.length), 0, ex)); } });
    });
    on('addToday', async () => {
      const full = todayPlan(store.data).parts.find(p => p.kind === 'full' && !p.blocked), w = active();
      if (!full || w.programSession || ((await mayStart(full.n.idx)) && active() === w && !gone)) onTop(x => applyTodayProgram(store.data, x, new Date(), uid));
    });
    on('addSession', () => openSessionSheet({
      choices: sessionChoices(store.data, active()),
      add: async (c, item) => {
        const was = active();
        if (c.r.kind === 'full' && (!(await mayStart(item.idx)) || gone || active() !== was)) return;
        const before = JSON.parse(JSON.stringify(active()));
        onTop(w => addSession(store.data, w, c.r, item.idx, item.skips, uid));
        toast(`${c.held != null ? 'V treningu je zdaj' : 'Dodano na vrh'}: ${item.where}.`, { action: 'Razveljavi', ms: 8000, onAction: () => {
          if (gone || !active() || active().id !== before.id) return;
          store.data.activeWorkout = before; store.persist(store.data); reset(); render();
        } });
      }
    }));
    on('dismissToday', () => change(w => { w.planDismissed = true; }));
    on('toggleSet', toggle);
    on('applyRec', actions.apply);
    on('addSet', actions.addSet);
    on('noteEx', actions.noteEx);
    on('setMenu', actions.setMenu);
    on('exMenu', actions.exMenu); on('why', actions.why);
    on('enableDp', actions.enableDp);
    on('rpe', (ei, si, b) => { const v = Number(b.dataset.v); change(w => { const s = w.exercises[ei].sets[si]; if (s.rpe === v) delete s.rpe; else { s.rpe = v; ui.rpe = null; } }); });
    on('restMenu', () => openRestSheet({ start: sec => { unlockAudio(); startRest(sec, 'Počitek'); }, changed: () => { store.persist(store.data); render(); } }));
    on('addExercise', () => pickExercise('Dodaj vajo', '', (w, n) => w.exercises.push(n)));
    on('finish', finish);
    on('discard', async () => {
      const st = finishState(active());
      const a = await ask({ title: 'Zavržem trening?', text: st.done ? `Opravljene serije (${st.done}) se ne shranijo.` : 'Trening se ne shrani.', buttons: [{ key: 'yes', label: 'Zavrzi trening', kind: 'danger' }, { key: 'no', label: 'Nadaljuj trening', kind: 'quiet' }] });
      if (a === 'yes') dropWorkout();
    });
    on('saveTemplate', () => {
      const w = active();
      const name = prompt('Ime predloge:', w.name);
      if (name == null) return;
      store.data.templates.push({
        id: uid(), name: name.trim() || w.name,
        summary: [...new Set(w.exercises.map(e => e.muscle || e.name))].slice(0, 3).join(', '),
        exercises: w.exercises.map(e => ({ name: e.name, muscle: e.muscle || '', sets: Math.max(1, e.sets.filter(s => !s.warm).length) }))
      });
      store.persist(store.data);
      toast('Predloga shranjena.');
    });

    root.querySelector('#ime-treninga').addEventListener('input', e => { active().name = e.target.value; persistSoon(); });
    root.querySelectorAll('input[data-field]').forEach(inp => {
      inp.addEventListener('focus', () => inp.select());
      inp.addEventListener('input', () => {
        const ei = Number(inp.dataset.ei), si = Number(inp.dataset.si), s = active().exercises[ei].sets[si];
        s[inp.dataset.field] = inp.value;
        delete s.auto;
        inp.style.boxShadow = '';
        persistSoon(); paintTotals(); paintRecords();
      });
      // A ticked set must hold real numbers: an emptied or impossible one is unticked.
      inp.addEventListener('change', () => {
        const ei = Number(inp.dataset.ei), si = Number(inp.dataset.si), ex = active() && active().exercises[ei], s = ex && ex.sets[si];
        if (!s || !s.done) return;
        const copy = { ...ex, sets: ex.sets.map(x => ({ ...x })) };
        const err = tick(copy, si, null, null);
        if (!err) return;
        untick(s);
        flush(); store.persist(store.data);
        const btn = root.querySelector(`[data-action="toggleSet"][data-ei="${ei}"][data-si="${si}"]`);
        if (btn) { btn.setAttribute('aria-pressed', 'false'); btn.style.background = 'var(--fill)'; btn.style.color = 'var(--text2)'; btn.closest('[data-row]').style.background = ''; }
        inp.style.boxShadow = 'inset 0 0 0 2px var(--danger)';
        paintTotals(); paintRecords();
        toast(err.text);
      });
      inp.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const reps = inp.dataset.field === 'kg' ? root.querySelector(`input[data-field="reps"][data-ei="${inp.dataset.ei}"][data-si="${inp.dataset.si}"]`) : null;
        if (reps) reps.focus(); else inp.blur();
      });
    });
    root.querySelectorAll('[data-note-ex]').forEach(el => el.addEventListener('input', () => {
      const ex = active().exercises[Number(el.dataset.noteEx)], t = el.value.trim();
      if (t) ex.note = t; else delete ex.note;
      persistSoon();
    }));
  }

  render();
  const clock = setInterval(paintClock, 250);
  const onRest = e => { paintRest(); if (e.detail && e.detail.done) toast('Počitek je končan.', { ms: 2500 }); };
  const onHide = () => { if (document.hidden) flush(); else paintRest(); };
  window.addEventListener('rest-changed', onRest);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flush);
  const unsub = store.subscribe(() => { reset(); render(); });
  // A new workout with a session the program wants more days off before.
  const own = active();
  if (began && yearWorkout(store.data, own)) mayStart(own.programSession.idx, () => {
    if (gone || active() !== own) return;
    store.data.activeWorkout = null;
    store.save();
  });
  return () => {
    gone = true;
    flush(); clearInterval(clock); unsub(); keepAwake(false);
    window.removeEventListener('rest-changed', onRest);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flush);
  };
}

import { store, uid, isoDate } from '../state.js';
import { fromIso, fmtDate, fmtDateShort, escapeHtml, plural } from '../util.js';
import { hm } from '../analysis.js';
import {
  LIFTS, CORE, FULL_PROGRAMS, GROUPS, fullProgramByKey, programsOf, getOneRm, setOneRm, estimateOneRm, readOneRm,
  nextFullSession, sessionPrescription, sessionsOf, sessionWeek, programWorkouts, workoutForSession, startFullProgram,
  stopFullProgram, resumeFullProgram, fullProgramLifts, programResult, correlation, fmtKg
} from '../programs.js';
import { experimentOf, stopProgram as stopBenchProgram } from '../experiment.js';
import { openPhotoAdd, openPhotoViewer } from '../components/photoSheets.js';
import { LIFT_PROGRAMS, PROGRAM_LIFTS, liftProgramsOf, liftProgramByKey, nextLiftSession, liftPrescription, liftResults, startLiftProgram, stopLiftProgram, resumeLiftProgram, liftNextWhere, liftDone, activeLiftPrograms, firstWeekDays } from '../liftPrograms.js';
import { toolsHtml, wireTools } from '../components/programTools.js';
import { promptOneRm, rmError, RM_HINT, tooLightNote } from '../components/oneRm.js';
import { DAY_SHORT, liftDays, setLiftDays, applyTodayProgram, partLabel } from '../weekPlan.js';

const card = inner => `<section style="background: var(--card); border-radius: 22px; padding: 16px 18px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow)">${inner}</section>`;
const h2 = t => `<h2 style="margin: 0; font-size: 15px; font-weight: 600">${t}</h2>`;
const small = (t, color = 'var(--text2)') => `<div style="font-size: 13px; color: ${color}">${t}</div>`;
const btn = (action, label, primary, extra = '') => `<button type="button" data-action="${action}" ${extra} style="height: 44px; padding: 0 16px; border: 0; border-radius: 12px; background: ${primary ? 'var(--accent)' : 'var(--fill)'}; color: ${primary ? 'var(--onAccent)' : 'var(--text)'}; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">${label}</button>`;
const link = (action, label, color = 'var(--accentText)') => `<button type="button" data-action="${action}" style="border: 0; background: transparent; padding: 6px 0; color: ${color}; font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer">${label}</button>`;
const signed = (v, unit = ' kg') => (v == null ? '—' : `${v >= 0 ? '+' : '−'}${fmtKg(Math.abs(Math.round(v * 10) / 10))}${unit}`);

function oneRmTiles(data) {
  return `<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px">
${CORE.map(l => `<button type="button" data-edit-rm="${l}" style="text-align: left; border: 0; background: var(--card); border-radius: 14px; padding: 10px; display: flex; flex-direction: column; gap: 2px; box-shadow: var(--shadow); font: inherit; color: var(--text); cursor: pointer; min-width: 0">
<span style="font-size: 11px; color: var(--text2)">${LIFTS[l].label}</span><span style="font-size: 15px; font-weight: 700">${getOneRm(data, l) ? fmtKg(getOneRm(data, l)) : '—'}</span></button>`).join('')}
</div>`;
}

function activeHtml(data, n, showAll) {
  const pr = sessionPrescription(data, n.active, n.idx);
  const done = programWorkouts(data, n.active.id);
  const pct = Math.round(n.done / n.total * 100);
  const res = programResult(data, n.active);
  const photoHint = !res.photosAtStart && n.done < n.prog.days
    ? `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--fill); border-radius: 12px; padding: 10px 12px"><span style="font-size: 13px">Naredi začetne slike (spredaj, s strani, zadaj) — na koncu jih primerjaš.</span>${btn('photoNow', 'Slike', false)}</div>`
    : n.test ? `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--fill); border-radius: 12px; padding: 10px 12px"><span style="font-size: 13px">Testni teden: naredi še končne slike za primerjavo.</span>${btn('photoNow', 'Slike', false)}</div>` : '';
  const all = sessionsOf(n.active);
  const list = all.map((s, i) => {
    const d = done.find(x => x.idx === i);
    return `<div style="display: flex; gap: 10px; align-items: baseline; padding: 6px 0; ${i ? 'border-top: 1px solid var(--line);' : ''} ${i === n.idx ? 'font-weight: 700;' : ''}">
<span style="width: 52px; flex-shrink: 0; font-size: 12px; color: var(--text2)">${s.test ? 'test' : `${sessionWeek(n.prog, all, i)}. teden`}</span>
<span style="flex-grow: 1; min-width: 0; font-size: 14px">${escapeHtml(s.name)}</span>
<span style="font-size: 12px; flex-shrink: 0; color: ${d ? 'var(--good)' : 'var(--text2)'}">${d ? fmtDateShort(fromIso(d.workout.dateISO)) : i === n.idx ? 'naslednji' : (n.active.skipped || []).some(x => x.idx === i) ? 'preskočen' : ''}</span>
</div>`;
  }).join('');
  return card(`<div style="display: flex; flex-direction: column; gap: 4px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Trenutni program</div>
<div style="font-size: 20px; font-weight: 700">${escapeHtml(n.prog.name)}</div>
${small(`${escapeHtml(n.prog.origin)} · ${n.prog.days}× na teden · začetek ${fmtDate(fromIso(n.active.startISO))}`)}
<div style="display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap">${small(`Dnevi: ${liftDays(data, 'full').map(i => DAY_SHORT[i]).join(', ') || 'še niso izbrani'}`, liftDays(data, 'full').length ? undefined : 'var(--mood)')}${link('liftDaysEdit', 'Razpored po dnevih ›')}</div>
</div>
<div style="display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; justify-content: space-between; font-size: 13px"><span>Trening ${n.idx + 1} od ${n.total}</span><span style="color: var(--text2)">teden ${n.week} od ${n.weeks} · ta teden ${n.thisWeek}/${n.prog.days}</span></div>
<div style="height: 6px; border-radius: 3px; background: var(--fill); overflow: hidden"><div style="width: ${pct}%; height: 6px; background: var(--accent)"></div></div>
</div>
${photoHint}
<div style="background: var(--fill); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 12px; color: var(--text2)">Naslednji trening${n.test ? ' · testni teden' : ''}</div>
<div style="font-size: 17px; font-weight: 700">${escapeHtml(n.sess.name)}</div>
${pr.exercises.map(e => `<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px; border-top: 1px solid var(--line); padding-top: 6px"><span style="font-weight: 600; min-width: 0">${escapeHtml(e.name)}</span><span style="color: var(--text2); text-align: right">${escapeHtml(e.title)}</span></div>`).join('')}
${n.blocked ? small(n.blocked, 'var(--mood)') : ''}
</div>
${n.blocked ? '' : btn('startSession', 'Začni trening', true)}
${link('toggleAll', showAll ? 'Skrij program' : 'Pokaži ves program')}
${showAll ? `<div>${list}</div>` : ''}
${toolsHtml(data, 'full')}
${link('stop', 'Prekini program', 'var(--danger)')}`);
}

function libraryHtml(data, showLib, hasActive) {
  const st = programsOf(data);
  const doneKeys = new Set(st.history.filter(h => !h.stopped).map(h => h.key));
  const body = GROUPS.map(([g, label]) => [label, FULL_PROGRAMS.filter(p => p.group === g)]).filter(([, list]) => list.length).map(([label, list]) => `<details style="border-top: 1px solid var(--line); padding-top: 10px">
<summary style="cursor: pointer; padding: 6px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">${label} (${list.length})</summary>
<div style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px">
${list.map(p => `<div style="border-top: 1px solid var(--line); padding-top: 12px; display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px">
<span style="font-size: 16px; font-weight: 700">${escapeHtml(p.name)}</span>
<span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${p.days}× na teden · ${p.weeks} t.${doneKeys.has(p.key) ? ' · opravljen' : ''}</span>
</div>
${small(escapeHtml(p.origin), 'var(--accentText)')}
${small(escapeHtml(p.desc))}
<div>${btn('start', 'Začni', false, `data-key="${p.key}"`)}</div>
</div>`).join('')}
</div>
</details>`).join('');
  if (hasActive) {
    return card(`${h2('Knjižnica programov')}
${small(`${FULL_PROGRAMS.length} programov. Naslednjega izbereš, ko končaš trenutnega.`)}
${link('toggleLib', showLib ? 'Skrij knjižnico' : 'Pokaži knjižnico')}
${showLib ? body : ''}`);
  }
  return card(`${h2('Izberi program')}
${small(`${FULL_PROGRAMS.length} programov. Vsak se konča s testom 1RM na glavnih dvigih, zato so rezultati primerljivi med programi — tudi čez leta.`)}
${body}`);
}

function resultsHtml(data) {
  const st = programsOf(data);
  const runs = st.history.filter(h => !h.stopped || programWorkouts(data, h.id).length);
  if (!runs.length) return card(`${h2('Rezultati programov')}${small('Ko končaš prvi program, se tukaj pokaže, koliko moči je prinesel, kako se je spremenila teža in primerjava slik.')}`);
  const results = runs.map(h => ({ h, r: programResult(data, h) }));
  const rows = [...results].reverse().map(({ h, r }, i) => `<div style="display: flex; flex-direction: column; gap: 4px; padding: 12px 0; ${i ? 'border-top: 1px solid var(--line);' : ''}">
<div style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px; font-weight: 700">${escapeHtml(r.prog ? r.prog.name : h.key)}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${fmtDateShort(fromIso(h.startISO))} – ${fmtDateShort(fromIso(h.endISO))}${h.stopped ? ' · prekinjen' : ''}</span></div>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px">
${CORE.map(l => { const x = r.lifts[l]; return `<div style="background: var(--fill); border-radius: 10px; padding: 6px 8px; min-width: 0"><div style="font-size: 11px; color: var(--text2)">${LIFTS[l].label}</div><div style="font-size: 13px; font-weight: 700; color: ${x.diff > 0 ? 'var(--good)' : x.diff < 0 ? 'var(--danger)' : 'var(--text)'}">${x.diff != null ? signed(x.diff, '') : '—'}</div><div style="font-size: 11px; color: var(--text2)">${x.after ? fmtKg(x.after) : fmtKg(x.before)}</div></div>`; }).join('')}
</div>
${small(`Skupaj ${signed(r.totalDiff)}${r.perWeek != null ? ` (${signed(r.perWeek, ' kg/teden')})` : ''} · teža ${signed(r.weight.diff)} · ${r.done}/${r.planned} treningov${r.sleep != null ? ` · spanec ${hm(r.sleep)}` : ''}`, 'var(--text)')}
<div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap">
<span style="font-size: 12px; color: var(--text2)">Ocena:</span>
${[1, 2, 3, 4, 5].map(v => `<button type="button" data-rate="${escapeHtml(h.id)}" data-v="${v}" aria-label="Ocena ${v}" style="width: 36px; height: 36px; border: 0; border-radius: 18px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; ${h.rating === v ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">${v}</button>`).join('')}
${h.stopped && r.prog ? `<button type="button" data-action="resumeFull" data-id="${escapeHtml(h.id)}" style="height: 30px; padding: 0 12px; border: 0; border-radius: 15px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer">Nadaljuj</button>` : ''}
${r.photoPair ? `<button type="button" data-photos="${escapeHtml(`${r.photoPair[0].id}:${r.photoPair[1].id}`)}" style="margin-left: auto; height: 30px; padding: 0 12px; border: 0; border-radius: 15px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer">Slike prej/potem</button>` : ''}
</div>
</div>`).join('');
  return card(`${h2('Rezultati programov')}<div>${rows}</div>`) + insightsHtml(results);
}

// What the finished programs say so far: best for strength and for bodyweight,
// and — once there are enough — what goes together with more strength.
function insightsHtml(results) {
  const full = results.filter(x => !x.h.stopped && x.r.perWeek != null);
  if (full.length < 2) {
    return card(`${h2('Kaj najbolj vpliva')}${small(`Primerjava se začne, ko imaš vsaj 2 končana programa s testi (zdaj ${full.length}). Povezave s spancem, stresom in težo se pokažejo pri 4 ali več.`)}`);
  }
  const best = [...full].sort((a, b) => b.r.perWeek - a.r.perWeek)[0];
  const withW = full.filter(x => x.r.weight.diff != null);
  const gain = withW.length ? [...withW].sort((a, b) => b.r.weight.diff - a.r.weight.diff)[0] : null;
  const rated = full.filter(x => x.h.rating);
  const fav = rated.length ? [...rated].sort((a, b) => b.h.rating - a.h.rating)[0] : null;
  const lines = [
    `<b>Največ moči:</b> ${escapeHtml(best.r.prog.name)} — ${signed(best.r.perWeek, ' kg/teden')} na skupnem 1RM (${signed(best.r.totalDiff)} v ${Math.round(best.r.weeks)} tednih).`,
    gain ? `<b>Največ telesne teže:</b> ${escapeHtml(gain.r.prog.name)} (${signed(gain.r.weight.diff)}).` : '',
    fav ? `<b>Najbolj ti je ustrezal:</b> ${escapeHtml(fav.r.prog.name)} (ocena ${fav.h.rating}/5).` : ''
  ].filter(Boolean);
  const per = full.map(x => x.r.perWeek);
  const facts = [
    ['spanec', full.map(x => x.r.sleep)],
    ['stres', full.map(x => x.r.stress)],
    ['sprememba teže', full.map(x => x.r.weight.diff)],
    ['opravljeni treningi', full.map(x => x.r.done / x.r.planned)]
  ].map(([label, xs]) => ({ label, c: correlation(xs, per) })).filter(f => f.c != null && Math.abs(f.c) >= 0.4);
  const corr = facts.map(f => `${f.c > 0 ? 'Več' : 'Manj'} ${f.label === 'opravljeni treningi' ? 'opravljenih treningov' : f.label === 'sprememba teže' ? 'pridobljene teže' : f.label + 'a'} → več moči (r = ${String(Math.round(f.c * 100) / 100).replace('.', ',')}).`);
  return card(`${h2('Kaj najbolj vpliva')}
${lines.map(l => `<div style="font-size: 14px">${l}</div>`).join('')}
${corr.length ? `<div style="font-size: 14px; display: flex; flex-direction: column; gap: 4px">${corr.map(c => `<div>${c}</div>`).join('')}</div>` : full.length >= 4 ? small('Med programi še ni jasne povezave s spancem, stresom ali težo.') : ''}
${small('Programi si sledijo, zato vsak gradi na prejšnjem; 2,5 kg razlike je v okviru dnevnega nihanja. Zanesljivejša slika pride z več programi.')}`);
}

const signedKg = v => `${v >= 0 ? '+' : '−'}${fmtKg(Math.abs(v))} kg`;

// Programs for single lifts: they run next to each other and next to the bench program.
function liftHtml(data) {
  const st = liftProgramsOf(data);
  const blocks = PROGRAM_LIFTS.map(lift => {
    const entry = st.active[lift];
    const progs = LIFT_PROGRAMS.filter(p => p.lift === lift);
    if (!entry && !progs.length) return '';
    if (!entry) {
      const benchExp = lift === 'bench' && experimentOf(data).active;
      const row = p => `<div style="display: flex; flex-direction: column; gap: 4px; padding: 8px 0; border-top: 1px solid var(--line)">
<div style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 14px; font-weight: 600">${escapeHtml(p.title || LEVEL_LABEL[p.level] || p.level)}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${p.open ? 'brez konca' : `${p.weeks} t.${p.title ? '' : ' cikel'}`}</span></div>
${p.title ? small(escapeHtml(p.origin), 'var(--accentText)') : ''}
${small(escapeHtml(p.desc))}
<div>${btn('startLift', 'Začni', false, `data-key="${p.key}"`)}</div>
</div>`;
      const byFreq = list => [...new Set(list.map(p => p.perWeek))].sort((a, b) => a - b)
        .map(f => `<div style="margin-top: 8px"><div style="font-size: 13px; font-weight: 700; color: var(--text2); text-transform: uppercase; letter-spacing: 0.04em">${f}× na teden</div>${list.filter(p => p.perWeek === f).map(row).join('')}</div>`).join('');
      const nuck = progs.filter(p => !p.source), vault = progs.filter(p => p.source === 'liftvault');
      const group = (title, list, sub) => list.length ? `<details style="margin-top: 8px">
<summary style="cursor: pointer; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; list-style: none; padding: 8px 0"><span style="font-size: 14px; font-weight: 700">${title}</span><span style="font-size: 13px; color: var(--accentText); font-weight: 600">${list.length} ›</span></summary>
${sub ? small(escapeHtml(sub), 'var(--accentText)') : ''}
${byFreq(list)}
</details>` : '';
      return `<details style="border-top: 1px solid var(--line); padding-top: 10px">
<summary style="cursor: pointer; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; list-style: none; padding: 8px 0"><span style="font-size: 15px; font-weight: 700">${lift === 'ohp' ? 'OHP · rame' : LIFTS[lift].label}</span><span style="font-size: 13px; color: var(--accentText); font-weight: 600">${progs.length} programov ›</span></summary>
${benchExp ? small('Bench trenutno teče v bench eksperimentu; program po dvigih bi ga prekinil.', 'var(--mood)') : ''}
${group('Greg Nuckols', nuck, nuck[0] && nuck[0].origin)}
${group('Zbirka LiftVault', vault, 'Znani programi s preglednic LiftVault (Candito, Sheiko, Russian, Gillingham …).')}
</details>`;
    }
    const prog = liftProgramByKey(entry.key);
    const n = nextLiftSession(data, lift);
    const pr = n && !n.blocked ? liftPrescription(data, entry, n.idx) : null;
    const res = liftResults(data, entry);
    const days = liftDays(data, lift);
    return `<div style="border-top: 1px solid var(--line); padding-top: 10px; display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; justify-content: space-between; gap: 8px"><span style="font-size: 15px; font-weight: 700">${LIFTS[lift].label} · ${escapeHtml(prog ? prog.name : entry.key)}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">od ${fmtDateShort(fromIso(entry.startISO))}</span></div>
${small(`${n ? n.where[0].toUpperCase() + n.where.slice(1) : '—'} · max ${fmtKg(Math.round((n ? liftPrescription(data, entry, n.idx).max : entry.oneRm) * 10) / 10)} kg · dnevi: ${days.length ? days.map(i => DAY_SHORT[i]).join(', ') : '<span style="color: var(--mood)">ni v planu</span>'}`, 'var(--text)')}
${n && n.blocked ? small(n.blocked, 'var(--mood)') : ''}
${pr ? `<div style="background: var(--fill); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px">${small(`Naslednji trening${n.test ? ' · test 1RM' : ''}`)}${pr.exercises.map(e => `<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px"><span style="font-weight: 600">${escapeHtml(e.name)}</span><span style="color: var(--text2); text-align: right">${escapeHtml(e.title)}</span></div>`).join('')}</div>` : ''}
${prog && prog.perWeek >= 2 ? `<div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap"><span style="font-size: 13px; color: var(--text2)">Prvi v tednu:</span>${firstWeekDays(prog).map(x => `<button type="button" data-action="firstDay" data-lift="${lift}" data-day="${x.day}" aria-pressed="${(entry.firstDay || 1) === x.day}" style="height: 36px; padding: 0 12px; border: 0; border-radius: 18px; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; ${(entry.firstDay || 1) === x.day ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text2);'}">${x.day}. dan</button>`).join('')}</div>` : ''}
${resultsLines(prog, res)}
${toolsHtml(data, 'lift:' + lift)}
<div style="display: flex; gap: 14px">${link('liftDaysEdit', 'Dnevi v planu', 'var(--accentText)').replace('data-action="liftDaysEdit"', 'data-action="liftDaysEdit" data-lift="' + lift + '"')}${link('stopLift', 'Ustavi program', 'var(--danger)').replace('data-action="stopLift"', 'data-action="stopLift" data-lift="' + lift + '"')}</div>
</div>`;
  }).join('');
  const hist = [...st.history].reverse().map(h => {
    const p = liftProgramByKey(h.key);
    const res = liftResults(data, h).filter(r => r.complete);
    const gain = res.length ? res[res.length - 1].after - res[0].before : null;
    const nDone = liftDone(data, h.id).length;
    return `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px">
<div style="display: flex; flex-direction: column; gap: 2px; min-width: 0">${small(`${LIFTS[h.lift].label} · ${escapeHtml(p ? p.name : h.key)} · ${fmtDateShort(fromIso(h.startISO))}–${fmtDateShort(fromIso(h.endISO))}: ${res.length ? `${res.length} ${res.length === 1 ? 'cikel' : 'ciklov'}${gain != null ? `, ${signedKg(gain)}` : ''}` : `${nDone} ${nDone === 1 ? 'trening' : nDone === 2 ? 'treninga' : nDone <= 4 ? 'treningi' : 'treningov'}`}`, 'var(--text)')}${p ? small(`Ustavljen; nadaljuje se pri: ${liftNextWhere(data, h)}`) : ''}</div>
${p ? `<button type="button" data-action="resumeLift" data-id="${escapeHtml(h.id)}" style="flex-shrink: 0; height: 32px; padding: 0 12px; border: 0; border-radius: 16px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer">Nadaljuj</button>` : ''}
</div>`;
  }).join('');
  return card(`${h2('Programi po dvigih')}
${small('Tečejo vzporedno: vsak dvig ima lahko svoj program, npr. bench, mrtvi dvig in OHP hkrati. Poleg celotnega programa tečejo programi za dvige, ki jih ta ne trenira. Razporediš jih v tedenski plan.')}
<div style="display: flex; gap: 14px"><a href="#/plan" style="font-size: 14px; font-weight: 600; color: var(--accentText); text-decoration: none">Tedenski plan ›</a><a href="#/eksperiment" style="font-size: 14px; font-weight: 600; color: var(--accentText); text-decoration: none">Bench eksperiment ›</a></div>
${blocks}
${hist ? `<div style="border-top: 1px solid var(--line); padding-top: 10px; display: flex; flex-direction: column; gap: 4px">${small('Končani in ustavljeni programi po dvigih')}${hist}</div>` : ''}`);
}

const LEVEL_LABEL = { beg: 'Začetnik', int: 'Srednji', adv: 'Napreden', 'int-med': 'Srednji · manj volumna', 'int-high': 'Srednji · več volumna', hard: 'Zahtevnejši (low bar, front, olimpijski)' };

// Results of a lift program per cycle; open-ended programs show the weight on day 1 instead.
function resultsLines(prog, res) {
  if (!res.length) return '';
  if (prog && prog.open) {
    const w = res.filter(r => r.firstKg);
    if (!w.length) return '';
    const a = w[0], b = w[w.length - 1];
    return small(`Dan 1: ${fmtKg(a.firstKg)} kg (teden ${a.cycle})${w.length > 1 ? ` → ${fmtKg(b.firstKg)} kg (teden ${b.cycle}), ${signedKg(b.firstKg - a.firstKg)}` : ''}`, w.length > 1 && b.firstKg > a.firstKg ? 'var(--good)' : 'var(--text2)');
  }
  return `<div style="display: flex; flex-direction: column; gap: 2px">${res.map(r => small(`Cikel ${r.cycle} (${fmtDateShort(fromIso(r.startISO))}–${fmtDateShort(fromIso(r.endISO))}): ${r.complete ? `${fmtKg(r.before)} → ${fmtKg(r.after)} kg (${signedKg(r.after - r.before)})` : `max ${fmtKg(r.before)} kg, ${r.sessions} od ${r.per} treningov`}`, r.complete && r.after > r.before ? 'var(--good)' : 'var(--text2)')).join('')}</div>`;
}

// Default weekdays (0 = Monday) by lift and sessions per week, following the usual split.
const DEFAULT_DAYS = {
  bench: { 1: [4], 2: [1, 4], 3: [0, 2, 4] },
  squat: { 1: [1], 2: [1, 4], 3: [0, 2, 4] },
  deadlift: { 1: [2], 2: [2, 5], 3: [0, 2, 4] },
  ohp: { 1: [6], 2: [4, 6], 3: [0, 2, 4] }
};
const MANY_DAYS = { 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
const FULL_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

// Start a lift program: its 1RM, stance (deadlift) and the days in the weekly plan.
function openLiftStart(prog) {
  const data = store.data;
  const known = getOneRm(data, prog.lift), est = known ? null : estimateOneRm(data, prog.lift);
  let stance = 'conv';
  let firstDay = 1;
  // Week 1 day by day (main exercise and its sets) to choose which day comes first.
  const week1 = prog.perWeek >= 2 ? firstWeekDays(prog).map(x => {
    const pr = liftPrescription(data, { id: 'preview', key: prog.key, lift: prog.lift, oneRm: known || est || 0, stance: 'conv' }, x.idx);
    const e = pr && pr.exercises[0];
    return { day: x.day, text: e ? `${e.name}: ${(known || est) ? e.title : e.title.replace(/ @ .*$/, '')}` : '' };
  }) : [];
  let days = liftDays(data, prog.lift);
  if (days.length !== prog.perWeek) days = [...((DEFAULT_DAYS[prog.lift] || {})[prog.perWeek] || MANY_DAYS[prog.perWeek] || [2])];
  const fullAct = programsOf(data).active;
  const full = fullAct && fullProgramLifts(fullAct.key).includes(prog.lift) ? fullAct : null;
  const benchExp = prog.lift === 'bench' && experimentOf(data).active;
  const running = liftProgramsOf(data).active[prog.lift];
  const runningProg = running && liftProgramByKey(running.key);
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 200; display: flex; align-items: flex-end;';
  const chip = (attr, v, label, on) => `<button type="button" ${attr}="${v}" aria-pressed="${on}" style="height: 36px; padding: 0 12px; border: 0; border-radius: 18px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--fill); color: var(--text);'}">${label}</button>`;
  function body() {
    return `<div style="background: var(--bg); width: 100%; max-width: 560px; margin: 0 auto; max-height: calc(88vh / var(--text-scale)); border-radius: 20px 20px 0 0; display: flex; flex-direction: column; overflow: hidden">
<div style="padding: 16px 20px 8px; font-size: 19px; font-weight: 700">${escapeHtml(prog.name)}${prog.title ? `<div style="font-size: 13px; font-weight: 500; color: var(--text2); margin-top: 2px">${escapeHtml(prog.origin)}</div>` : ''}</div>
<div style="overflow-y: auto; padding: 4px 20px calc(env(safe-area-inset-bottom, 0px) + 20px); display: flex; flex-direction: column; gap: 12px">
<label style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">1RM ${LIFTS[prog.lift].label}</span><span style="font-size: 12px; color: var(--text2)">${known ? 'zadnji 1RM' : est ? 'ocena iz treningov' : 'vpiši največjo težo za eno ponovitev'}</span></span>
<span style="display: flex; align-items: center; gap: 6px"><input type="text" inputmode="decimal" data-one-rm value="${known || est ? fmtKg(known || est) : ''}" placeholder="kg" style="width: 84px; height: 40px; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 16px; font-weight: 600; color: var(--text)"><span style="color: var(--text2)">kg</span></span>
</label>
<div data-light style="font-size: 13px; color: var(--mood)"></div>
${prog.stance ? `<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: var(--text2)">Glavna stoja (nasprotna je druga)</span><div style="display: flex; gap: 8px">${chip('data-stance', 'conv', 'Klasična', stance === 'conv')}${chip('data-stance', 'sumo', 'Sumo', stance === 'sumo')}</div></div>` : ''}
<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: var(--text2)">Dnevi v tednu (${prog.perWeek}× na teden${prog.perWeek <= 3 ? '; vsaj dan premora vmes' : ''})</span><div style="display: flex; gap: 6px; flex-wrap: wrap">${DAY_SHORT.map((d, i) => chip('data-wd', i, d, days.includes(i))).join('')}</div></div>
${week1.length >= 2 ? `<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: var(--text2)">Prvi trening v tednu</span><div style="display: flex; gap: 8px; flex-wrap: wrap">${week1.map(x => chip('data-first', x.day, `${x.day}. dan`, firstDay === x.day)).join('')}</div>${week1.map(x => `<div style="font-size: 12px; color: ${firstDay === x.day ? 'var(--text)' : 'var(--text2)'}">${x.day}. dan — ${escapeHtml(x.text)}</div>`).join('')}<div style="font-size: 12px; color: var(--text2)">Vrstni red velja za vse tedne razen testnega (tam je lažji dan pred testom).</div></div>` : ''}
${full ? `<div style="font-size: 13px; color: var(--mood)">${escapeHtml((fullProgramByKey(full.key) || {}).name || 'Celoten program')} trenira tudi ${LIFTS[prog.lift].label}, zato se bo prekinil (opravljeni treningi ostanejo, lahko ga kasneje nadaljuješ).</div>` : fullAct ? `<div style="font-size: 13px; color: var(--text2)">${escapeHtml((fullProgramByKey(fullAct.key) || {}).name || 'Celoten program')} teče naprej, ker ne trenira ${LIFTS[prog.lift].label}.</div>` : ''}
${benchExp ? '<div style="font-size: 13px; color: var(--mood)">Bench eksperiment se bo prekinil (opravljeni treningi ostanejo).</div>' : ''}
${runningProg ? `<div style="font-size: 13px; color: var(--mood)">${escapeHtml(runningProg.name)} se bo končal in shranil med končane.</div>` : ''}
${small(escapeHtml(prog.desc))}
<button type="button" data-go style="height: 50px; border: 0; border-radius: 14px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer">Začni program</button>
<button type="button" data-cancel style="height: 40px; border: 0; background: transparent; color: var(--text2); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Prekliči</button>
</div></div>`;
  }
  function wire() {
    const rmInput = overlay.querySelector('[data-one-rm]');
    const checkLight = () => { overlay.querySelector('[data-light]').textContent = tooLightNote('lift', prog.key, prog.lift, readOneRm(rmInput.value)); };
    rmInput.addEventListener('input', checkLight);
    checkLight();
    overlay.querySelectorAll('[data-stance]').forEach(b => b.onclick = () => { const v = rmInput.value; stance = b.dataset.stance; overlay.innerHTML = body(); overlay.querySelector('[data-one-rm]').value = v; wire(); });
    overlay.querySelectorAll('[data-first]').forEach(b => b.onclick = () => { const v = rmInput.value; firstDay = Number(b.dataset.first); overlay.innerHTML = body(); overlay.querySelector('[data-one-rm]').value = v; wire(); });
    overlay.querySelectorAll('[data-wd]').forEach(b => b.onclick = () => {
      const v = rmInput.value, i = Number(b.dataset.wd);
      days = days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort();
      overlay.innerHTML = body(); overlay.querySelector('[data-one-rm]').value = v; wire();
    });
    overlay.querySelector('[data-cancel]').onclick = () => overlay.remove();
    overlay.querySelector('[data-go]').onclick = () => {
      const kg = readOneRm(overlay.querySelector('[data-one-rm]').value);
      if (!kg) { alert(rmError(LIFTS[prog.lift].label)); return; }
      if (full) stopFullProgram(store.data);
      if (benchExp) stopBenchProgram(store.data);
      startLiftProgram(store.data, prog.key, kg, { ...(prog.stance ? { stance } : {}), firstDay });
      setLiftDays(store.data, prog.lift, days);
      store.save();
      overlay.remove();
    };
  }
  overlay.innerHTML = body();
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
  wire();
}

function template(data, showAll, showLib) {
  const n = nextFullSession(data);
  const st = programsOf(data);
  return `
<header style="padding: 16px 12px 0 8px">
<a href="#" data-action="back" style="height: 44px; padding: 0 8px; display: inline-flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
Nazaj
</a>
</header>
<main style="padding: 4px 20px 24px; display: flex; flex-direction: column; gap: 14px">
<div style="display: flex; flex-direction: column; gap: 4px">
<h1 style="margin: 0; font-size: 30px; line-height: 1.15; font-weight: 700; letter-spacing: -0.02em">Programi</h1>
<div style="font-size: 14px; color: var(--text2)">Celotni programi za vse skupine. Vsak se konča s testom — čez leta se vidi, kaj ti najbolj prinese moč in rast.</div>
</div>
<div style="display: flex; flex-direction: column; gap: 6px">${small('1RM (tapni za urejanje)')}${oneRmTiles(data)}</div>
${liftHtml(data)}
${n ? activeHtml(data, n, showAll) : ''}
${libraryHtml(data, showLib, !!st.active)}
${resultsHtml(data)}
</main>`;
}

// Start sheet: confirm the four 1RMs the program's weights and tests come from.
function openStart(prog, onDone) {
  const data = store.data;
  const values = {};
  const needed = fullProgramLifts(prog.key);
  const rowsHtml = CORE.map(l => {
    const known = getOneRm(data, l);
    const est = known ? null : estimateOneRm(data, l);
    values[l] = known || est || '';
    return `<label style="display: flex; align-items: center; justify-content: space-between; gap: 10px">
<span style="display: flex; flex-direction: column; gap: 2px"><span style="font-size: 15px; font-weight: 600">${LIFTS[l].label}</span><span style="font-size: 12px; color: var(--text2)">${known ? 'zadnji 1RM' : est ? 'ocena iz treningov' : needed.includes(l) ? 'ni podatka' : 'neobvezno, samo za test na koncu'}</span></span>
<span style="display: flex; align-items: center; gap: 6px"><input type="text" inputmode="decimal" data-rm="${l}" value="${values[l] ? fmtKg(values[l]) : ''}" placeholder="kg" style="width: 84px; height: 40px; border: 0; border-radius: 10px; background: var(--fill); text-align: center; font: inherit; font-size: 16px; font-weight: 600; color: var(--text)"><span style="color: var(--text2)">kg</span></span>
</label>`;
  }).join('');
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 200; display: flex; align-items: flex-end;';
  const uses = needed;
  const bench = uses.includes('bench') && experimentOf(data).active;
  const other = programsOf(data).active;
  const lifts = activeLiftPrograms(data).filter(e => uses.includes(e.lift));
  const keep = activeLiftPrograms(data).filter(e => !uses.includes(e.lift));
  overlay.innerHTML = `<div style="background: var(--bg); width: 100%; max-width: 560px; margin: 0 auto; max-height: calc(88vh / var(--text-scale)); border-radius: 20px 20px 0 0; display: flex; flex-direction: column; overflow: hidden">
<div style="padding: 16px 20px 8px; font-size: 19px; font-weight: 700">${escapeHtml(prog.name)}</div>
<div style="overflow-y: auto; padding: 4px 20px calc(env(safe-area-inset-bottom, 0px) + 20px); display: flex; flex-direction: column; gap: 12px">
<div style="font-size: 13px; color: var(--text2)">Teže programa in testi na koncu izhajajo iz 1RM. Popravi, če ne drži. ${RM_HINT}</div>
${rowsHtml}
<div data-light style="font-size: 13px; color: var(--mood); display: flex; flex-direction: column; gap: 6px"></div>
${bench ? '<div style="font-size: 13px; color: var(--mood)">Bench eksperiment se bo prekinil (opravljeni treningi ostanejo).</div>' : ''}
${other ? '<div style="font-size: 13px; color: var(--mood)">Trenutni program se bo prekinil (opravljeni treningi ostanejo).</div>' : ''}
${lifts.length ? `<div style="font-size: 13px; color: var(--mood)">Ustavili se bodo programi po dvigih za ${lifts.map(e => LIFTS[e.lift].label).join(', ')}, ker jih trenira tudi ta program (opravljeni treningi ostanejo, lahko jih kasneje nadaljuješ).</div>` : ''}
${keep.length ? `<div style="font-size: 13px; color: var(--text2)">${keep.map(e => LIFTS[e.lift].label).join(', ')} teče naprej poleg tega programa.</div>` : ''}
<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: var(--text2)" data-days-label>Dnevi treninga (${prog.days}× na teden) — iz njih nastane razpored v tedenskem planu</span><div style="display: flex; gap: 6px; flex-wrap: wrap">${DAY_SHORT.map((d, i) => `<button type="button" data-fwd="${i}" aria-pressed="false" style="height: 36px; padding: 0 12px; border: 0; border-radius: 18px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">${d}</button>`).join('')}</div></div>
<button type="button" data-go style="height: 50px; border: 0; border-radius: 14px; background: var(--accent); color: var(--onAccent); font: inherit; font-size: 16px; font-weight: 600; cursor: pointer">Začni program</button>
<button type="button" data-cancel style="height: 40px; border: 0; background: transparent; color: var(--text2); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">Prekliči</button>
</div></div>`;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  overlay.querySelector('[data-cancel]').onclick = close;
  const checkLight = () => {
    overlay.querySelector('[data-light]').innerHTML = needed.map(l => tooLightNote('full', prog.key, l, readOneRm(overlay.querySelector(`[data-rm="${l}"]`).value))).filter(Boolean).map(t => `<div>${t}</div>`).join('');
  };
  overlay.querySelectorAll('[data-rm]').forEach(i => i.addEventListener('input', checkLight));
  checkLight();
  let days = [...(FULL_DAYS[prog.days] || MANY_DAYS[prog.days] || [0, 2, 4])];
  const paintDays = () => overlay.querySelectorAll('[data-fwd]').forEach(b => {
    const on = days.includes(Number(b.dataset.fwd));
    b.setAttribute('aria-pressed', String(on));
    b.style.background = on ? 'var(--accent)' : 'var(--fill)';
    b.style.color = on ? 'var(--onAccent)' : 'var(--text)';
  });
  overlay.querySelectorAll('[data-fwd]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.fwd);
    days = days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort();
    paintDays();
  });
  paintDays();
  overlay.querySelector('[data-go]').onclick = () => {
    const oneRm = {};
    for (const l of CORE) {
      const typed = overlay.querySelector(`[data-rm="${l}"]`).value, kg = readOneRm(typed);
      if (!needed.includes(l) && !typed.trim()) continue; // the program doesn't train it
      if (!kg) { alert(rmError(LIFTS[l].label)); return; }
      oneRm[l] = kg;
    }
    if (!days.length) { alert('Izberi dneve treninga.'); return; }
    if (days.length !== prog.days && !confirm(`Program ima ${plural(prog.days, ['trening', 'treninga', 'treninge', 'treningov'])} na teden, izbrani dnevi: ${days.length}. Vseeno začnem?`)) return;
    if (bench) { stopBenchProgram(store.data); setLiftDays(store.data, 'bench', []); }
    if (other) stopFullProgram(store.data);
    for (const e of lifts) { stopLiftProgram(store.data, e.lift); setLiftDays(store.data, e.lift, []); }
    startFullProgram(store.data, prog.key, oneRm);
    setLiftDays(store.data, 'full', days);
    store.save();
    close();
    if (onDone) onDone();
  };
}

export function mount(root, ctx) {
  let showAll = false, showLib = false;
  function render() {
    const data = store.data;
    programsOf(data);
    root.innerHTML = template(data, showAll, showLib);
    root.querySelector('[data-action="back"]').addEventListener('click', (e) => {
      e.preventDefault();
      if (history.length > 1) history.back(); else ctx.navigate('trening');
    });
    root.querySelectorAll('[data-edit-rm]').forEach(b => b.addEventListener('click', () => {
      const l = b.dataset.editRm;
      const kg = promptOneRm(`1RM za ${LIFTS[l].label} (kg):`, LIFTS[l].label, getOneRm(store.data, l) || estimateOneRm(store.data, l));
      if (kg) { setOneRm(store.data, l, kg); store.save(); }
    }));
    wireTools(root);
    root.querySelectorAll('[data-action="start"]').forEach(b => b.addEventListener('click', () => openStart(fullProgramByKey(b.dataset.key))));
    root.querySelectorAll('[data-action="startLift"]').forEach(b => b.addEventListener('click', () => openLiftStart(liftProgramByKey(b.dataset.key))));
    root.querySelectorAll('[data-action="stopLift"]').forEach(b => b.addEventListener('click', () => {
      if (!confirm('Ustavim program? Opravljeni treningi in rezultati ostanejo.')) return;
      stopLiftProgram(store.data, b.dataset.lift);
      store.save();
    }));
    root.querySelectorAll('[data-action="resumeLift"]').forEach(b => b.addEventListener('click', () => {
      const d = store.data, st = liftProgramsOf(d);
      const h = st.history.find(x => x.id === b.dataset.id);
      const prog = h && liftProgramByKey(h.key);
      if (!prog) return;
      const cur = st.active[h.lift], curProg = cur && liftProgramByKey(cur.key);
      const fullAct = programsOf(d).active;
      const fullStops = fullAct && fullProgramLifts(fullAct.key).includes(h.lift);
      const exp = h.lift === 'bench' && experimentOf(d).active;
      const msg = [
        `Nadaljujem ${prog.name}? Nadaljuje se pri: ${liftNextWhere(d, h)}.`,
        cur ? `${curProg ? curProg.name : 'Trenutni program'} se bo ustavil (lahko ga kasneje nadaljuješ).` : '',
        fullStops ? `${(fullProgramByKey(fullAct.key) || {}).name || 'Celoten program'} se bo prekinil.` : '',
        exp ? 'Bench eksperiment se bo prekinil.' : ''
      ].filter(Boolean).join(' ');
      if (!confirm(msg)) return;
      if (fullStops) stopFullProgram(d);
      if (exp) stopBenchProgram(d);
      const r = resumeLiftProgram(d, h.id);
      if (r && !liftDays(d, h.lift).length) setLiftDays(d, h.lift, r.days.length ? r.days : [...((DEFAULT_DAYS[h.lift] || {})[prog.perWeek] || MANY_DAYS[prog.perWeek] || [2])]);
      store.save();
    }));
    root.querySelectorAll('[data-action="resumeFull"]').forEach(b => b.addEventListener('click', () => {
      const d = store.data, st = programsOf(d);
      const h = st.history.find(x => x.id === b.dataset.id);
      const prog = h && fullProgramByKey(h.key);
      if (!prog) return;
      const uses = fullProgramLifts(h.key);
      const stopLifts = activeLiftPrograms(d).filter(e => uses.includes(e.lift));
      const exp = uses.includes('bench') && experimentOf(d).active;
      const msg = [
        `Nadaljujem ${prog.name}? Nadaljuje se pri treningu ${Math.max(-1, ...programWorkouts(d, h.id).map(x => x.idx), ...(h.skipped || []).map(x => x.idx)) + 2} od ${sessionsOf(h).length}.`,
        st.active ? `${(fullProgramByKey(st.active.key) || {}).name || 'Trenutni program'} se bo prekinil.` : '',
        stopLifts.length ? `Ustavili se bodo programi po dvigih za ${stopLifts.map(e => LIFTS[e.lift].label).join(', ')}.` : '',
        exp ? 'Bench eksperiment se bo prekinil.' : ''
      ].filter(Boolean).join(' ');
      if (!confirm(msg)) return;
      if (exp) { stopBenchProgram(d); setLiftDays(d, 'bench', []); }
      for (const e of stopLifts) { stopLiftProgram(d, e.lift); setLiftDays(d, e.lift, []); }
      const r = resumeFullProgram(d, h.id);
      if (r) setLiftDays(d, 'full', r.days.length ? r.days : [...(FULL_DAYS[prog.days] || MANY_DAYS[prog.days] || [0, 2, 4])]);
      store.save();
    }));
    root.querySelectorAll('[data-action="liftDaysEdit"]').forEach(b => b.addEventListener('click', () => ctx.navigate('plan')));
    root.querySelectorAll('[data-action="firstDay"]').forEach(b => b.addEventListener('click', () => {
      const e = liftProgramsOf(store.data).active[b.dataset.lift];
      if (!e) return;
      const d = Number(b.dataset.day);
      if (d > 1) e.firstDay = d; else delete e.firstDay;
      store.save();
    }));
    root.querySelector('[data-action="toggleAll"]')?.addEventListener('click', () => { showAll = !showAll; render(); });
    root.querySelector('[data-action="toggleLib"]')?.addEventListener('click', () => { showLib = !showLib; render(); });
    root.querySelector('[data-action="stop"]')?.addEventListener('click', () => {
      if (!confirm('Prekinem program? Opravljeni treningi ostanejo, program se shrani kot prekinjen.')) return;
      stopFullProgram(store.data);
      store.save();
    });
    root.querySelector('[data-action="photoNow"]')?.addEventListener('click', () => openPhotoAdd({ dateISO: isoDate(new Date()) }));
    root.querySelector('[data-action="startSession"]')?.addEventListener('click', () => {
      const d = store.data;
      if (d.activeWorkout) {
        if (!confirm('Trening že teče. Ga zavržem in začnem trening programa?')) { ctx.navigate('nov'); return; }
      }
      const n = nextFullSession(d);
      if (!n || n.blocked) return;
      const w = workoutForSession(d, n, uid);
      const added = applyTodayProgram(d, w, new Date(), uid);
      if (added.length) w.name = [w.name, ...added.map(partLabel)].join(' + ');
      d.activeWorkout = w;
      store.save();
      ctx.navigate('nov');
    });
    root.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => {
      const h = programsOf(store.data).history.find(x => x.id === b.dataset.rate);
      if (h) { h.rating = Number(b.dataset.v); store.save(); }
    }));
    root.querySelectorAll('[data-photos]').forEach(b => b.addEventListener('click', () => {
      const [a, z] = b.dataset.photos.split(':');
      openPhotoViewer(z, { compare: true, baseId: a });
    }));
  }
  render();
  return store.subscribe(render);
}

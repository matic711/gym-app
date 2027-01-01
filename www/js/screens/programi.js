import { store, uid, isoDate } from '../state.js';
import { fromIso, fmtDate, fmtDateShort, escapeHtml, plural, fmtKg } from '../util.js';
import { hm } from '../analysis.js';
import {
  LIFTS, CORE, FULL_PROGRAMS, GROUPS, fullProgramByKey, programsOf, getOneRm, nextFullSession, sessionPrescription, sessionsOf, sessionWeek, programWorkouts, workoutForSession, startFullProgram, stopFullProgram, resumeFullProgram, fullProgramLifts, programResult, correlation
} from '../programs.js';
import { experimentOf, stopProgram as stopBenchProgram } from '../experiment.js';
import { openPhotoAdd, openPhotoViewer } from '../components/photoSheets.js';
import { LIFT_PROGRAMS, PROGRAM_LIFTS, liftProgramsOf, liftProgramByKey, nextLiftSession, liftPrescription, liftResults, startLiftProgram, stopLiftProgram, resumeLiftProgram, liftNextWhere, liftDone, activeLiftPrograms, firstWeekDays } from '../liftPrograms.js';
import { toolsHtml, wireTools } from '../components/programTools.js';
import { openOneRm } from '../components/oneRm.js';
import { openStartSheet, startRm } from '../components/startSheet.js';
import { openYearStart, yearDefaults } from '../components/yearStart.js';
import { openPreview } from '../components/previewSheet.js';
import { mayStart, weekCards, wireWeekCards } from '../components/yearWeek.js';
import { openReceive } from '../components/shareSheets.js';
import { SUGGESTED_DAYS } from '../yearState.js';
import { DAY_SHORT, liftDays, setLiftDays, applyTodayProgram, partLabel } from '../weekPlan.js';

const card = inner => `<section style="background: var(--card); border-radius: 22px; padding: 16px 18px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow)">${inner}</section>`;
const h2 = t => `<h2 style="margin: 0; font-size: 15px; font-weight: 600">${t}</h2>`;
const small = (t, color = 'var(--text2)') => `<div style="font-size: 13px; color: ${color}">${t}</div>`;
const btn = (action, label, primary, extra = '') => `<button type="button" data-action="${action}" ${extra} style="height: 44px; padding: 0 16px; border: 0; border-radius: 12px; background: ${primary ? 'var(--accent)' : 'var(--fill)'}; color: ${primary ? 'var(--onAccent)' : 'var(--text)'}; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer">${label}</button>`;
const startBtns = (kind, key) => `<div style="display: flex; gap: 8px; flex-wrap: wrap">${btn(kind === 'lift' ? 'startLift' : 'start', 'Začni', false, `data-key="${key}"`)}${btn('preview', 'Predogled', false, `data-kind="${kind}" data-key="${key}"`)}</div>`;
const link = (action, label, color = 'var(--accentText)') => `<button type="button" data-action="${action}" style="border: 0; background: transparent; min-height: 40px; padding: 6px 0; color: ${color}; font: inherit; font-size: 14px; font-weight: 600; text-align: left; cursor: pointer">${label}</button>`;
const cap = t => t[0].toUpperCase() + t.slice(1);
const kg1 = v => (v > 0 ? `${fmtKg(Math.round(v * 10) / 10)} kg` : '—');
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
  const pct = Math.round((n.prog.year ? n.idx : n.done) / n.total * 100);
  const res = programResult(data, n.active);
  const photoHint = !res.photosAtStart && n.done < n.prog.days
    ? `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--fill); border-radius: 12px; padding: 10px 12px"><span style="font-size: 13px">Naredi začetne slike (spredaj, s strani, zadaj) — na koncu jih primerjaš.</span>${btn('photoNow', 'Slike', false)}</div>`
    : n.test ? `<div style="display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--fill); border-radius: 12px; padding: 10px 12px"><span style="font-size: 13px">Testni teden: naredi še končne slike za primerjavo.</span>${btn('photoNow', 'Slike', false)}</div>` : '';
  const all = sessionsOf(n.active);
  const list = all.map((s, i) => {
    const d = done.find(x => x.idx === i);
    return `<div style="display: flex; gap: 10px; align-items: baseline; padding: 6px 0; ${i ? 'border-top: 1px solid var(--line);' : ''} ${i === n.idx ? 'font-weight: 700;' : ''}">
<span style="width: 52px; flex-shrink: 0; font-size: 12px; color: var(--text2)">${s.test ? 'test' : n.prog.year ? `F${s.phase} T${s.week}` : `${sessionWeek(n.prog, all, i)}. teden`}</span>
<span style="flex-grow: 1; min-width: 0; font-size: 14px">${escapeHtml(s.name)}</span>
<span style="font-size: 12px; flex-shrink: 0; color: ${d ? 'var(--good)' : 'var(--text2)'}">${d ? fmtDateShort(fromIso(d.workout.dateISO)) : i === n.idx ? 'naslednji' : (n.active.skipped || []).some(x => x.idx === i) ? 'preskočen' : s.optional ? 'po želji' : ''}</span>
</div>`;
  }).join('');
  return card(`<div style="display: flex; flex-direction: column; gap: 4px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Trenutni program</div>
<div style="font-size: 20px; font-weight: 700">${escapeHtml(n.prog.name)}</div>
${small(`${escapeHtml(n.prog.origin)} · ${n.prog.days}× na teden · začetek ${fmtDate(fromIso(n.active.startISO))}`)}
<div style="display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap">${small(`Dnevi: ${liftDays(data, 'full').map(i => DAY_SHORT[i]).join(', ') || 'še niso izbrani'}`, liftDays(data, 'full').length ? undefined : 'var(--mood)')}${link('liftDaysEdit', 'Razpored po dnevih ›')}</div>
</div>
<div style="display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; justify-content: space-between; font-size: 13px"><span>${n.prog.year ? cap(n.where) : `Trening ${n.idx + 1} od ${n.total}`}</span><span style="color: var(--text2)">${n.prog.year ? '' : `teden ${n.week} od ${n.weeks} · `}ta teden ${n.thisWeek}/${n.prog.days}</span></div>
<div style="height: 6px; border-radius: 3px; background: var(--fill); overflow: hidden"><div style="width: ${pct}%; height: 6px; background: var(--accent)"></div></div>
</div>
${photoHint}
<div style="background: var(--fill); border-radius: 14px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 12px; color: var(--text2)">Naslednji trening${n.test ? ' · testni teden' : ''}</div>
<div style="font-size: 17px; font-weight: 700">${escapeHtml(n.sess.name)}${n.sess.place ? ` · ${n.sess.place}` : ''}</div>
${pr.exercises.map(e => `<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px; border-top: 1px solid var(--line); padding-top: 6px"><span style="font-weight: 600; min-width: 0">${escapeHtml(e.name)}</span><span style="color: var(--text2); text-align: right">${escapeHtml(e.title)}</span></div>`).join('')}
${n.blocked ? small(n.blocked, 'var(--mood)') : ''}
</div>
${n.blocked ? '' : btn('startSession', 'Začni trening', true)}
${n.prog.year ? link('year', 'Pregled programa ›') : ''}
${link('toggleAll', showAll ? 'Skrij program' : 'Pokaži ves program')}
${showAll ? `<div>${list}</div>` : ''}
${toolsHtml(data, 'full')}
${link('stop', 'Prekini program', 'var(--danger)')}`);
}

function libraryHtml(data, showLib, hasActive) {
  const st = programsOf(data);
  const doneKeys = new Set(st.history.filter(h => !h.stopped).map(h => h.key));
  const body = GROUPS.map(([g, label]) => [label, FULL_PROGRAMS.filter(p => p.group === g)]).filter(([, list]) => list.length).map(([label, list]) => `<details style="border-top: 1px solid var(--line); padding-top: 10px">
<summary style="cursor: pointer; padding: 13px 0; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text2)">${label} (${list.length})</summary>
<div style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px">
${list.map(p => `<div style="border-top: 1px solid var(--line); padding-top: 12px; display: flex; flex-direction: column; gap: 6px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 8px">
<span style="font-size: 16px; font-weight: 700">${escapeHtml(p.name)}</span>
<span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${p.days}× na teden · ${p.weeks} t.${doneKeys.has(p.key) ? ' · opravljen' : ''}</span>
</div>
${small(escapeHtml(p.origin), 'var(--accentText)')}
${small(escapeHtml(p.desc))}
${startBtns('full', p.key)}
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
${CORE.map(l => { const x = r.lifts[l]; return `<div style="background: var(--fill); border-radius: 10px; padding: 6px 8px; min-width: 0"><div style="font-size: 11px; color: var(--text2)">${LIFTS[l].label}</div><div style="font-size: 13px; font-weight: 700; color: ${x.diff > 0 ? 'var(--good)' : x.diff < 0 ? 'var(--danger)' : 'var(--text)'}">${x.diff != null ? signed(x.diff, '') : '—'}</div><div style="font-size: 11px; color: var(--text2)">${kg1(x.after || x.before)}</div></div>`; }).join('')}
</div>
${small(`Skupaj ${signed(r.totalDiff)}${r.perWeek != null ? ` (${signed(r.perWeek, ' kg/teden')})` : ''} · teža ${signed(r.weight.diff)} · ${r.done}/${r.planned} treningov${r.extra ? ` in ${r.extra} po želji` : ''}${r.sleep != null ? ` · spanec ${hm(r.sleep)}` : ''}`, 'var(--text)')}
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
${startBtns('lift', p.key)}
</div>`;
      const byFreq = list => [...new Set(list.map(p => p.perWeek))].sort((a, b) => a - b)
        .map(f => `<div style="margin-top: 8px"><div style="font-size: 13px; font-weight: 700; color: var(--text2); text-transform: uppercase; letter-spacing: 0.04em">${f}× na teden</div>${list.filter(p => p.perWeek === f).map(row).join('')}</div>`).join('');
      const nuck = progs.filter(p => !p.source), vault = progs.filter(p => p.source === 'liftvault');
      const group = (title, list, sub) => list.length ? `<details style="margin-top: 8px">
<summary style="cursor: pointer; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; list-style: none; padding: 11px 0"><span style="font-size: 14px; font-weight: 700">${title}</span><span style="font-size: 13px; color: var(--accentText); font-weight: 600">${list.length} ›</span></summary>
${sub ? small(escapeHtml(sub), 'var(--accentText)') : ''}
${byFreq(list)}
</details>` : '';
      return `<details style="border-top: 1px solid var(--line); padding-top: 10px">
<summary style="cursor: pointer; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; list-style: none; padding: 11px 0"><span style="font-size: 15px; font-weight: 700">${lift === 'ohp' ? 'OHP · rame' : LIFTS[lift].label}</span><span style="font-size: 13px; color: var(--accentText); font-weight: 600">${progs.length} programov ›</span></summary>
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
<div style="display: flex; gap: 14px"><a href="#/plan" style="min-height: 40px; display: inline-flex; align-items: center; font-size: 14px; font-weight: 600; color: var(--accentText); text-decoration: none">Tedenski plan ›</a><a href="#/eksperiment" style="min-height: 40px; display: inline-flex; align-items: center; font-size: 14px; font-weight: 600; color: var(--accentText); text-decoration: none">Bench eksperiment ›</a></div>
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
const daysOf = prog => [...(prog.year ? SUGGESTED_DAYS : FULL_DAYS[prog.days] || MANY_DAYS[prog.days] || [0, 2, 4])];
const FULL_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

// Start a lift program: stance (deadlift), which day comes first and the days in the weekly plan.
const chip = (attr, v, label, on) => `<button type="button" ${attr}="${v}" aria-pressed="${on}" style="height: 40px; padding: 0 12px; border: 0; border-radius: 20px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent);' : 'background: var(--card); color: var(--text);'}">${label}</button>`;
const field = (label, inner) => `<div style="display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; color: var(--text2)">${label}</span>${inner}</div>`;
const dayChips = days => `<div style="display: flex; gap: 6px; flex-wrap: wrap">${DAY_SHORT.map((d, i) => chip('data-wd', i, d, days.includes(i))).join('')}</div>`;

function liftStartDays(data, prog) {
  const days = liftDays(data, prog.lift);
  return days.length === prog.perWeek ? days : [...((DEFAULT_DAYS[prog.lift] || {})[prog.perWeek] || MANY_DAYS[prog.perWeek] || [2])];
}

function openLiftStart(prog) {
  const data = store.data;
  let stance = 'conv', firstDay = 1;
  let days = liftStartDays(data, prog);
  const fullAct = programsOf(data).active;
  const full = fullAct && fullProgramLifts(fullAct.key).includes(prog.lift) ? fullAct : null;
  const benchExp = prog.lift === 'bench' && experimentOf(data).active;
  const running = liftProgramsOf(data).active[prog.lift];
  const runningProg = running && liftProgramByKey(running.key);
  const fullName = fullAct ? escapeHtml((fullProgramByKey(fullAct.key) || {}).name || 'Celoten program') : '';
  // Week 1 day by day (main exercise and its sets) to choose which day comes first.
  const week1 = rm => (prog.perWeek >= 2 ? firstWeekDays(prog) : []).map(x => {
    const pr = liftPrescription(data, { id: 'preview', key: prog.key, lift: prog.lift, oneRm: rm(prog.lift) || 0, stance: 'conv' }, x.idx);
    const e = pr && pr.exercises[0];
    return { day: x.day, text: e ? `${e.name}: ${rm(prog.lift) ? e.title : e.title.replace(/ @ .*$/, '')}` : '' };
  });
  openStartSheet({
    title: prog.name, origin: prog.title ? prog.origin : '', desc: prog.desc, kind: 'lift', key: prog.key, lifts: [prog.lift],
    warn: [
      full ? `${fullName} trenira tudi ${LIFTS[prog.lift].label}, zato se bo prekinil (opravljeni treningi ostanejo, lahko ga kasneje nadaljuješ).` : '',
      benchExp ? 'Bench eksperiment se bo prekinil (opravljeni treningi ostanejo).' : '',
      runningProg ? `${escapeHtml(runningProg.name)} se bo končal in shranil med končane.` : ''
    ].filter(Boolean),
    preview: () => ({ oneRm: { [prog.lift]: startRm(prog.lift) }, days, stance, firstDay }),
    info: fullAct && !full ? [`${fullName} teče naprej, ker ne trenira ${LIFTS[prog.lift].label}.`] : [],
    extra: rm => {
      const w1 = week1(rm);
      return `${prog.stance ? field('Glavna stoja (nasprotna je druga)', `<div style="display: flex; gap: 8px">${chip('data-stance', 'conv', 'Klasična', stance === 'conv')}${chip('data-stance', 'sumo', 'Sumo', stance === 'sumo')}</div>`) : ''}
${field(`Dnevi v tednu (${prog.perWeek}× na teden${prog.perWeek <= 3 ? '; vsaj dan premora vmes' : ''})`, dayChips(days))}
${w1.length >= 2 ? field('Prvi trening v tednu', `<div style="display: flex; gap: 8px; flex-wrap: wrap">${w1.map(x => chip('data-first', x.day, `${x.day}. dan`, firstDay === x.day)).join('')}</div>${w1.map(x => `<div style="font-size: 12px; color: ${firstDay === x.day ? 'var(--text)' : 'var(--text2)'}">${x.day}. dan — ${escapeHtml(x.text)}</div>`).join('')}<div style="font-size: 12px; color: var(--text2)">Vrstni red velja za vse tedne razen testnega (tam je lažji dan pred testom).</div>`) : ''}`;
    },
    wire: (el, sheet) => {
      const on = (attr, fn) => el.querySelectorAll(`[data-${attr}]`).forEach(b => b.addEventListener('click', () => { fn(b.dataset[attr]); sheet.draw(); }));
      on('stance', v => { stance = v; });
      on('first', v => { firstDay = Number(v); });
      on('wd', v => { days = toggleDay(days, Number(v)); });
    },
    onStart: rm => {
      if (full) stopFullProgram(store.data);
      if (benchExp) stopBenchProgram(store.data);
      startLiftProgram(store.data, prog.key, rm[prog.lift], { ...(prog.stance ? { stance } : {}), firstDay });
      setLiftDays(store.data, prog.lift, days);
      store.save();
    }
  });
}
const toggleDay = (days, i) => (days.includes(i) ? days.filter(x => x !== i) : [...days, i].sort());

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
${link('receive', 'Dodaj s kodo QR ›')}
</div>
<div style="display: flex; flex-direction: column; gap: 6px">${small('Tvoj 1RM v kg (tapni za urejanje)')}${oneRmTiles(data)}</div>
${weekCards(data)}
${liftHtml(data)}
${n ? activeHtml(data, n, showAll) : ''}
${libraryHtml(data, showLib, !!st.active)}
${resultsHtml(data)}
</main>`;
}

const allRm = () => Object.fromEntries(CORE.map(l => [l, startRm(l)]));

// The workouts of a program from the list, with what its start sheet suggests.
function previewFromList(kind, key) {
  const prog = kind === 'lift' ? liftProgramByKey(key) : fullProgramByKey(key), now = new Date();
  const options = () => (kind === 'lift' ? { oneRm: { [prog.lift]: startRm(prog.lift) }, days: liftStartDays(store.data, prog), stance: 'conv' }
    : prog.year ? yearDefaults(store.data, now) : { oneRm: allRm(), days: daysOf(prog) });
  openPreview({ kind, key, options, now, onStart: () => (kind === 'lift' ? openLiftStart(prog) : openStart(prog)) });
}

// Start a full program: its training days in the weekly plan.
function openStart(prog) {
  if (prog.year) { openYearStart(); return; }
  const data = store.data;
  const lifts = fullProgramLifts(prog.key);
  const bench = lifts.includes('bench') && experimentOf(data).active;
  const other = programsOf(data).active;
  const stop = activeLiftPrograms(data).filter(e => lifts.includes(e.lift));
  const keep = activeLiftPrograms(data).filter(e => !lifts.includes(e.lift));
  const names = list => list.map(e => LIFTS[e.lift].label).join(', ');
  let days = daysOf(prog);
  openStartSheet({
    title: prog.name, kind: 'full', key: prog.key, lifts, optional: CORE.filter(l => !lifts.includes(l)),
    warn: [
      bench ? 'Bench eksperiment se bo prekinil (opravljeni treningi ostanejo).' : '',
      other ? 'Trenutni program se bo prekinil (opravljeni treningi ostanejo).' : '',
      stop.length ? `Ustavili se bodo programi po dvigih za ${names(stop)}, ker jih trenira tudi ta program (opravljeni treningi ostanejo, lahko jih kasneje nadaljuješ).` : ''
    ].filter(Boolean),
    preview: () => ({ oneRm: allRm(), days }),
    info: keep.length ? [`${names(keep)} teče naprej poleg tega programa.`] : [],
    extra: () => field(`Dnevi treninga (${prog.days}× na teden) — iz njih nastane razpored v tedenskem planu`, dayChips(days)),
    wire: (el, sheet) => el.querySelectorAll('[data-wd]').forEach(b => b.addEventListener('click', () => { days = toggleDay(days, Number(b.dataset.wd)); sheet.draw(); })),
    onStart: rm => {
      if (!days.length) { alert('Izberi dneve treninga.'); return false; }
      if (days.length !== prog.days && !confirm(`Program ima ${plural(prog.days, ['trening', 'treninga', 'treninge', 'treningov'])} na teden, izbrani dnevi: ${days.length}. Vseeno začnem?`)) return false;
      if (bench) { stopBenchProgram(store.data); setLiftDays(store.data, 'bench', []); }
      if (other) stopFullProgram(store.data);
      for (const e of stop) { stopLiftProgram(store.data, e.lift); setLiftDays(store.data, e.lift, []); }
      startFullProgram(store.data, prog.key, rm);
      setLiftDays(store.data, 'full', days);
      store.save();
    }
  });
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
    root.querySelector('[data-action="receive"]').addEventListener('click', () => openReceive(ctx.navigate));
    root.querySelectorAll('[data-edit-rm]').forEach(b => b.addEventListener('click', () => openOneRm({ focus: b.dataset.editRm })));
    wireTools(root);
    wireWeekCards(root, { edit: openYearStart });
    root.querySelectorAll('[data-action="start"]').forEach(b => b.addEventListener('click', () => openStart(fullProgramByKey(b.dataset.key))));
    root.querySelectorAll('[data-action="startLift"]').forEach(b => b.addEventListener('click', () => openLiftStart(liftProgramByKey(b.dataset.key))));
    root.querySelectorAll('[data-action="preview"]').forEach(b => b.addEventListener('click', () => previewFromList(b.dataset.kind, b.dataset.key)));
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
      if (r) setLiftDays(d, 'full', r.days.length ? r.days : daysOf(prog));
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
    root.querySelector('[data-action="year"]')?.addEventListener('click', () => ctx.navigate('leto'));
    root.querySelector('[data-action="toggleAll"]')?.addEventListener('click', () => { showAll = !showAll; render(); });
    root.querySelector('[data-action="toggleLib"]')?.addEventListener('click', () => { showLib = !showLib; render(); });
    root.querySelector('[data-action="stop"]')?.addEventListener('click', () => {
      if (!confirm('Prekinem program? Opravljeni treningi ostanejo, program se shrani kot prekinjen.')) return;
      stopFullProgram(store.data);
      store.save();
    });
    root.querySelector('[data-action="photoNow"]')?.addEventListener('click', () => openPhotoAdd({ dateISO: isoDate(new Date()) }));
    root.querySelector('[data-action="startSession"]')?.addEventListener('click', async () => {
      const d = store.data;
      if (d.activeWorkout) {
        if (!confirm('Trening že teče. Ga zavržem in začnem trening programa?')) { ctx.navigate('nov'); return; }
      }
      const n = nextFullSession(d);
      if (!n || n.blocked || !(await mayStart(n.idx))) return;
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
  // Opened with a scanned program: its start sheet. It leaves the address a moment
  // later, because coming back from the scanner may draw this screen twice.
  const full = fullProgramByKey(ctx.params.full), lift = liftProgramByKey(ctx.params.lift), here = location.hash;
  if (full || lift) {
    if (full) openStart(full); else openLiftStart(lift);
    setTimeout(() => { if (location.hash === here) history.replaceState(history.state, '', '#/programi'); }, 1000);
  }
  return store.subscribe(render);
}

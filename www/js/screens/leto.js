// The one-year program at a glance: where it is, the maxes against the plan, how
// they went, and every week with its weights.
import { store } from '../state.js';
import { programsOf, programWorkouts } from '../programs.js';
import { YEAR, YEAR_LIFTS, YEAR_KEY, isYear, yearSessions, yearState, yearExercise, passedIdx, standing, asTest, setText, testReps, liftName, isTest, weekDates, weekText, repeatsText, weekNote, openNote, currentSeq, lastTest } from '../yearState.js';
import { phaseWeek } from '../yearEngine.js';
import { comingSessions } from '../weekPlan.js';
import { yearChartHtml, wireYearCharts, phaseName } from '../components/yearChart.js';
import { yearCards, wireYearCards, openTestNow, openLastTest } from '../components/yearTest.js';
import { toolsHtml, wireTools } from '../components/programTools.js';
import { openWhy } from '../components/yearSheets.js';
import { addDays, escapeHtml, fmtDateShort, fmtKg, fromIso, same } from '../util.js';

const card = inner => `<section style="background: var(--card); border-radius: 22px; padding: 16px 18px; display: flex; flex-direction: column; gap: 12px; box-shadow: var(--shadow)">${inner}</section>`;
const h2 = t => `<h2 style="margin: 0; font-size: 17px; font-weight: 700">${t}</h2>`;
const small = (t, color = 'var(--text2)', size = 13) => `<div style="font-size: ${size}px; line-height: 1.4; color: ${color}">${t}</div>`;
const kg1 = v => fmtKg(Math.round(v * 10) / 10);
const signed = v => `${v < 0 ? '−' : '+'}${kg1(Math.abs(v))}`;
const base = l => `${YEAR.lifts[l].baseReps}RM`;
const day = iso => fmtDateShort(fromIso(iso));
const act = (attr, l, label) => `<button type="button" ${attr}="${l}" style="min-height: 40px; padding: 4px 12px; border: 0; border-radius: 12px; background: var(--accentSoft); color: var(--accentText); font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; flex-shrink: 0">${label}</button>`;
const DAY_ORDER = Object.fromEntries(YEAR.days.map((d, i) => [d.id, i + 1]));

// "4 × 5 @ 80, 2 × 3 @ 85 kg" of what was really done.
function doneText(sets) {
  const g = [];
  for (const s of sets.filter(x => !x.warm)) { const l = g[g.length - 1]; if (l && l.kg === s.kg && l.reps === s.reps) l.n++; else g.push({ kg: s.kg, reps: s.reps, n: 1 }); }
  return g.map(x => `${x.n > 1 ? `${x.n} × ` : ''}${x.reps} @ ${fmtKg(Number(x.kg))}`).join(', ') + (g.length ? ' kg' : '');
}

function nowHtml(data, entry, seq, dates, coming) {
  const y = entry.year, pos = y.sequence[seq - 1], all = yearSessions(entry), done = new Map(programWorkouts(data, entry.id).map(d => [d.idx, d.workout.dateISO]));
  const skipped = new Set((entry.skipped || []).map(s => s.idx)), when = new Map(coming.map(s => [s.idx, s.iso])), repeats = y.sequence.filter(s => s.repeat).length;
  const from = dates(seq), last = Math.max(-1, ...passedIdx(data, entry));
  const rows = all.map((s, i) => [s, i]).filter(([s]) => s.seq === seq).map(([s, i]) => {
    const state = done.has(i) ? `<span style="color: var(--good)">✓ ${day(done.get(i))}</span>` : skipped.has(i) ? 'preskočen' : when.has(i) ? day(when.get(i)) : s.optional ? (i < last ? 'izpuščen' : 'po želji') : '';
    return `<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px; border-top: 1px solid var(--line); padding-top: 7px"><span style="font-weight: 600; min-width: 0">${DAY_ORDER[s.day]}. ${escapeHtml(s.name)}${s.test ? ' · test' : ''}</span><span style="flex-shrink: 0; color: var(--text2)">${state}</span></div>`;
  }).join('');
  const note = openNote(data, entry) ? '' : weekNote(entry, seq); // unread: its card is above
  const seg = y.sequence.reduce((a, s, i) => { a[s.phase - 1].n++; if (i < seq - 1) a[s.phase - 1].done++; return a; }, YEAR.phases.map(() => ({ n: 0, done: 0 })));
  return card(`<div style="display: flex; flex-direction: column; gap: 3px">
<div style="font-size: 20px; font-weight: 700">Faza ${pos.phase}: ${phaseName(pos.phase)}</div>
${small(`Teden ${pos.week} od ${YEAR.weeksPerPhase}${pos.repeat ? ' (ponovitev)' : ''} · ${day(from)}–${fmtDateShort(addDays(fromIso(from), 6))}${repeats ? ` · ${repeatsText(repeats)}` : ''}`)}</div>
<div role="img" aria-label="Opravljeno ${seq - 1} od ${y.sequence.length} tednov" style="display: flex; gap: 3px">${seg.map(s => `<div style="flex: ${s.n} 1 0; height: 8px; border-radius: 4px; background: var(--accentSoft); overflow: hidden"><div style="width: ${s.n ? s.done / s.n * 100 : 0}%; height: 8px; background: var(--accent)"></div></div>`).join('')}</div>
<div style="display: flex; flex-direction: column; gap: 7px">${rows}</div>
${note ? small(note, 'var(--text)') : ''}
${small('5. dan je po želji in ne zadrži naslednjega tedna.')}`);
}

const VERSUS = { ahead: 'pred načrtom', behind: 'za načrtom', 'on-plan': 'po načrtu' };
function goalsHtml(data, entry, idx, running) {
  const y = entry.year, rows = YEAR_LIFTS.map(l => {
    const t = standing(data, entry, l, idx), reps = testReps[l] > 1 ? ` × ${testReps[l]}` : '';
    const cell = (label, v, unit) => `<div style="background: var(--fill); border-radius: 12px; padding: 8px; min-width: 0"><div style="font-size: 11px; color: var(--text2)">${label}</div><div style="font-size: 15px; font-weight: 700">${v} <span style="font-size: 11px; font-weight: 500; color: var(--text2); white-space: nowrap">${unit}</span></div></div>`;
    return `<div style="display: flex; flex-direction: column; gap: 6px; border-top: 1px solid var(--line); padding-top: 10px">
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px"><span style="font-size: 16px; font-weight: 700">${liftName(l)}</span><span style="font-size: 13px; color: var(--text2)">${VERSUS[t.versus]}${t.diff ? ` (${signed(t.diff)} kg)` : ''}</span></div>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px">${cell(`Max ${base(l)}`, kg1(t.max), 'kg')}${t.aim == null ? cell('Začetek', kg1(t.start), 'kg') : cell('Cilj faze', fmtKg(asTest(l, t.aim)), `kg${reps}`)}${cell('Letni cilj', fmtKg(y.goalKg[l]), `kg${reps}`)}</div>
${t.status === 'goal-at-risk' ? small('Do letnega cilja je več, kot program načrtuje v preostalih fazah. Cilj faze je zato manjši korak.', undefined, 12) : t.status === 'goal-reached' ? small(`Letni cilj je dosežen.${t.aim == null ? '' : ' Višjega postaviš v »Letni cilji«.'}`, undefined, 12) : ''}
${running ? `<div>${act('data-test', l, 'Vpiši test')}</div>` : ''}
</div>`;
  }).join('');
  return card(`${h2('Maksi in cilji')}${small('Teže treningov se računajo iz maksa. Načrt je samo za primerjavo.')}${running ? small('Test lahko vpišeš v katerem koli tednu, nov max velja od naslednjega.') : ''}${rows}`);
}

const typed = m => `${fmtKg(m.weight)} × ${m.reps}${m.rpe != null ? ` @ ${fmtKg(m.rpe)}` : ''}`;
const kindText = (l, m) => (m.kind === 'start' ? 'začetek' : m.kind === 'set' ? { break: 'po premoru', raise: 'sprejet predlog', lower: 'znižan max' }[m.why] || 'popravek' : m.log ? 'ocena iz dnevnika' : isTest(l, m) ? 'test' : 'ocena iz serije');
function chartsHtml(data, entry, seq, dates, open) {
  return card(`${h2('Potek maksov')}${YEAR_LIFTS.map(l => {
    const list = [...entry.year.maxes[l]].sort((a, b) => a.fromSeq - b.fromSeq), last = lastTest(data, entry, l);
    return `<div style="display: flex; flex-direction: column; gap: 6px; border-top: 1px solid var(--line); padding-top: 12px">
<div style="font-size: 16px; font-weight: 700">${liftName(l)} <span style="font-size: 13px; font-weight: 500; color: var(--text2)">${base(l)}${testReps[l] === YEAR.lifts[l].baseReps ? '' : `, izračunan iz testa ${testReps[l]}RM`}, kg</span></div>
${yearChartHtml(entry, l, seq, setText(l, entry.year.goalKg[l]))}
<details data-log="${l}" ${open.has(l) ? 'open' : ''}><summary style="cursor: pointer; padding: 12px 0; font-size: 14px; font-weight: 600; color: var(--accentText)">Vsi vpisi (${list.length})</summary>
<div style="display: flex; flex-direction: column; gap: 6px">${[...list].reverse().map(m => `<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 13px"><span style="color: var(--text2); min-width: 0">${day(m.dateISO || dates(m.atSeq || m.fromSeq))} · ${kindText(l, m)}${m.weight ? ` ${typed(m)}` : ''}</span><span style="font-weight: 700; flex-shrink: 0">${kg1(m.value)} kg</span></div>`).join('')}
${last ? `<div>${act('data-fix', l, `Popravi zadnji test (${typed(entry.year.maxes[l].find(m => m.atSeq === last.seq))})`)}</div>` : ''}
${small(`Načrt na koncu faz: ${entry.year.planned[l].slice(1).map(kg1).join(' · ')} kg`)}</div></details>
</div>`;
  }).join('')}`);
}

// One week with the weights as they would be today; what is done, as it was done.
function weekHtml(data, entry, seq, state) {
  const all = yearSessions(entry), done = new Map(programWorkouts(data, entry.id).map(d => [d.idx, d.workout])), skipped = new Set((entry.skipped || []).map(s => s.idx));
  return all.map((s, i) => [s, i]).filter(([s]) => s.seq === seq).map(([s, i]) => {
    const w = done.get(i), line = (e, t, key) => `<${key ? `button type="button" data-why="${key}"` : 'div'} style="width: 100%; border: 0; background: transparent; padding: ${key ? 6 : 2}px 0;${key ? ' min-height: 40px;' : ''} display: flex; justify-content: space-between; align-items: ${key ? 'center' : 'baseline'}; gap: 10px; font: inherit; font-size: 13px; color: var(--text); text-align: left;${key ? ' cursor: pointer;' : ''}"><span style="font-weight: 600; flex-shrink: 0; max-width: 45%">${escapeHtml(e.name)}</span><span style="color: ${key ? 'var(--accentText)' : 'var(--text2)'}; text-align: right">${t}</span></${key ? 'button' : 'div'}>`;
    const main = s.ex.map((e, k) => {
      if (e.kind !== 'year') return '';
      const x = w && w.exercises.find(z => same(z.name, e.name));
      return line(e, w ? (x ? escapeHtml(doneText(x.sets)) : 'izpuščeno') : `${escapeHtml(yearExercise(data, entry, i, e, state).title)} ›`, w ? '' : `${i}:${k}`);
    }).join('');
    const rest = s.ex.filter(e => e.kind !== 'year');
    return `<div style="display: flex; flex-direction: column; gap: 2px; border-top: 1px solid var(--line); padding: 8px 0">
<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px"><span style="font-weight: 700">${DAY_ORDER[s.day]}. ${escapeHtml(s.name)}${s.test ? ' · test' : ''}</span><span style="font-size: 12px; flex-shrink: 0; color: ${w ? 'var(--good)' : 'var(--text2)'}">${w ? `✓ ${day(w.dateISO)}` : skipped.has(i) ? 'preskočen' : s.optional ? 'po želji' : ''}</span></div>
${main}${s.rest.map(r => line({ name: r.exercise }, 'ta teden počiva')).join('')}
${rest.length ? small(`Pomožne: ${rest.map(e => `${escapeHtml(e.name)} ${e.sets}${e.min == null ? ' s.' : ` × ${e.min === e.max ? e.min : `${e.min}–${e.max}`}`}`).join(', ')}`, undefined, 12) : ''}
</div>`;
  }).join('');
}

function weeksHtml(data, entry, seq, dates, ui) {
  const y = entry.year, state = yearState(data, entry);
  return card(`${h2('Program po tednih')}${small('Teže so izračunane iz zdajšnjih maksov, po vsakem testu se preračunajo. Tapni serije za razlago.')}
${YEAR.phases.map((p, pi) => {
    const weeks = y.sequence.map((s, i) => ({ ...s, seq: i + 1 })).filter(s => s.phase === pi + 1), open = ui.phase === pi + 1;
    return `<div style="border-top: 1px solid var(--line); padding-top: 4px">
<button type="button" data-phase="${pi + 1}" aria-expanded="${open}" style="width: 100%; min-height: 48px; border: 0; background: transparent; padding: 6px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; font: inherit; color: var(--text); text-align: left; cursor: pointer"><span style="font-size: 15px; font-weight: 700">Faza ${pi + 1}: ${p.name}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">od ${day(dates(weeks[0].seq))} ${open ? '▴' : '▾'}</span></button>
${open ? `<div style="padding: 0 0 10px">${small(YEAR_LIFTS.map(l => `${liftName(l)}: ${escapeHtml(p.programs[l])}`).join('<br>'), undefined, 12)}</div>
${weeks.map(w => {
      const on = ui.week === w.seq, tests = [...new Set(phaseWeek(YEAR, w).sessions.flatMap(s => s.items).filter(i => i.kind === 'test').map(i => liftName(i.lift)))];
      return `<div style="border-top: 1px solid var(--line)"><button type="button" data-week="${w.seq}" aria-expanded="${on}" style="width: 100%; min-height: 44px; border: 0; background: transparent; padding: 6px 0; display: flex; justify-content: space-between; align-items: center; gap: 10px; font: inherit; font-size: 14px; color: var(--text); text-align: left; cursor: pointer"><span style="font-weight: ${w.seq === seq ? 700 : 500}">Teden ${w.week}${w.repeat ? ' (ponovitev)' : ''}${w.seq === seq ? ' · zdaj' : ''}${tests.length ? `<span style="font-weight: 500; color: var(--accentText)"> · test: ${tests.join(', ')}</span>` : ''}</span><span style="font-size: 12px; color: var(--text2); flex-shrink: 0">${day(dates(w.seq))} ${on ? '▴' : '▾'}</span></button>${on ? weekHtml(data, entry, w.seq, state) : ''}</div>`;
    }).join('')}` : ''}</div>`;
  }).join('')}`);
}

function template(data, entry, running, ui) {
  const back = `<header style="padding: 16px 12px 0 8px">
<a href="#" data-action="back" style="height: 44px; padding: 0 8px; display: inline-flex; align-items: center; gap: 2px; color: var(--accentText); text-decoration: none; font-size: 16px; font-weight: 500">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"></path></svg>
Nazaj
</a>
</header>`;
  const main = inner => `${back}<main style="padding: 4px 20px 24px; display: flex; flex-direction: column; gap: 14px"><h1 style="margin: 0; font-size: 30px; line-height: 1.15; font-weight: 700; letter-spacing: -0.02em">Program moči 2027</h1>${inner}</main>`;
  if (!entry) return main(card(`${small('Program še ne teče. Začneš ga v knjižnici programov.', 'var(--text)', 15)}<a href="#/programi?full=${YEAR_KEY}" style="height: 48px; border-radius: 14px; background: var(--accent); color: var(--onAccent); display: flex; align-items: center; justify-content: center; text-decoration: none; font-size: 16px; font-weight: 600">Začni program</a>`));
  const all = yearSessions(entry), idx = Math.max(-1, ...passedIdx(data, entry)) + 1, seq = currentSeq(data, entry), dates = weekDates(data, entry);
  Object.assign(ui, { seq, dates });
  if (ui.phase === undefined) ui.phase = running ? entry.year.sequence[seq - 1].phase : 0;
  return main(`${yearCards(data)}
${running ? nowHtml(data, entry, seq, dates, comingSessions(data, 'full')) : card(small(`Program je ${entry.stopped ? 'prekinjen' : 'končan'} (${day(entry.startISO)} – ${day(entry.endISO)}, ${programWorkouts(data, entry.id).length} treningov).`, 'var(--text)', 15))}
${goalsHtml(data, entry, idx, running)}
${chartsHtml(data, entry, running ? seq : entry.stopped ? seq : entry.year.sequence.length, dates, ui.logs)}
${weeksHtml(data, entry, running ? seq : 0, dates, ui)}
${running ? card(`${h2('Orodja')}${toolsHtml(data, 'full')}`) : ''}`);
}

export function mount(root, ctx) {
  const ui = { logs: new Set(), phase: undefined, week: 0 };
  function render() {
    const data = store.data, st = programsOf(data), running = isYear(st.active);
    const entry = running ? st.active : [...st.history].reverse().find(isYear) || null;
    const y = window.scrollY;
    root.innerHTML = template(data, entry, running, ui);
    if (y) window.scrollTo(0, y);
    root.querySelector('[data-action="back"]').addEventListener('click', e => { e.preventDefault(); if (history.length > 1) history.back(); else ctx.navigate('trening'); });
    if (!entry) return;
    wireTools(root); wireYearCards(root);
    wireYearCharts(root, entry, ui.seq, s => `${weekText(yearSessions(entry).find(x => x.seq === s))}, ${day(ui.dates(s))}`);
    root.querySelectorAll('[data-test]').forEach(b => b.addEventListener('click', () => openTestNow(b.dataset.test)));
    root.querySelectorAll('[data-fix]').forEach(b => b.addEventListener('click', () => openLastTest(entry, b.dataset.fix)));
    root.querySelectorAll('[data-log]').forEach(d => d.addEventListener('toggle', () => { if (d.open) ui.logs.add(d.dataset.log); else ui.logs.delete(d.dataset.log); }));
    root.querySelectorAll('[data-phase]').forEach(b => b.addEventListener('click', () => { const p = Number(b.dataset.phase); ui.phase = ui.phase === p ? 0 : p; ui.week = 0; render(); }));
    root.querySelectorAll('[data-week]').forEach(b => b.addEventListener('click', () => { const w = Number(b.dataset.week); ui.week = ui.week === w ? 0 : w; render(); }));
    root.querySelectorAll('[data-why]').forEach(b => b.addEventListener('click', () => {
      const [i, k] = b.dataset.why.split(':').map(Number), e = yearSessions(entry)[i].ex[k], x = yearExercise(store.data, entry, i, e);
      openWhy({ name: e.name, why: x.why, notes: x.desc });
    }));
  }
  render();
  return store.subscribe(render);
}

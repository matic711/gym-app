// Tests of the one-year program: the form for a result, what an unusual one
// needs, the summary after it, and the cards with what waits for an answer.
import { store } from '../state.js';
import { programsOf, saveYearTest, dropYearTest } from '../programs.js';
import { liftName, liftExercise, testReps, isYear, yearById, openTests, testNow, lastTest, attempts, bestSet, readTest, keepResult, markTest, estimateWithoutTest, compareWeek, target, asTest, setText, setGoal, higherGoal, goalMax, suggestions, answered, setYearMax, repeatWeek, repeatable, askExperience, answerExperience, openNote, noteRead, yearSessions, passedIdx, weekText, YEAR, YEAR_LIFTS } from '../yearState.js';
import { activeMax } from '../yearEngine.js';
import { openSheet, sheetBtn, toast } from './dialog.js';
import { escapeHtml, fmtDate, fmtKg, fromIso, toNum, validKg } from '../util.js';

const text = (t, color = 'var(--text2)', size = 13) => `<div style="font-size: ${size}px; line-height: 1.45; color: ${color}">${t}</div>`;
const chip = (attr, v, label, on) => `<button type="button" ${attr}="${v}" aria-pressed="${on}" style="min-width: 44px; min-height: 40px; padding: 4px 12px; border: 0; border-radius: 12px; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; ${on ? 'background: var(--accent); color: var(--onAccent)' : 'background: var(--card); color: var(--text)'}">${label}</button>`;
const wrap = inner => `<div style="display: flex; flex-wrap: wrap; gap: 6px">${inner}</div>`;
const card = inner => `<div style="background: var(--card); border-radius: 16px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">${inner}</div>`;
const field = (key, label, value, mode, hint) => `<label style="display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 16px; font-weight: 600">${label}<input type="text" inputmode="${mode}" autocomplete="off" data-in="${key}" aria-label="${label}" value="${escapeHtml(value)}" placeholder="${hint}" style="width: 104px; height: 46px; border: 0; border-radius: 12px; background: var(--fill); text-align: center; font: inherit; font-size: 18px; font-weight: 700; color: var(--text)"></label>`;
const kg1 = v => fmtKg(Math.round(v * 10) / 10);
const signed = v => `${v < 0 ? '−' : '+'}${fmtKg(Math.abs(Math.round(v * 10) / 10))}`;
const baseText = l => `${YEAR.lifts[l].baseReps}RM`;
const RPES = [7, 7.5, 8, 8.5, 9, 9.5, 10];
const REFUSED = {
  'too-many-reps': 'Pri več kot 10 ponovitvah ocena maksa ni uporabna. Vpiši težjo serijo z manj ponovitvami.',
  'too-easy': 'Pri RPE pod 7 je serija prelahka, da bi iz nje ocenil max. Vpiši težjo serijo.',
  invalid: 'Vpiši težo in ponovitve od 1 do 10.'
};

// t: one of openTests(), testNow() (any: in a week of the user's choice) or
// lastTest() (edit: a result already saved).
export function openTest(t) {
  const { seq, lift, reps } = t, entry = yearById(store.data, t.entry.id);
  if (!entry) return;
  const running = programsOf(store.data).active === entry, before = activeMax(entry.year, lift, seq), aim = target(entry, lift, seq);
  const saved = t.edit ? entry.year.maxes[lift].find(m => m.atSeq === seq) : null, from = saved || (t.any ? null : bestSet(lift, t.sets)), v = { kg: from ? fmtKg(from.weight) : '', reps: from ? String(from.reps) : t.sets.length && !t.any ? '' : String(reps), rpe: from && from.rpe != null ? from.rpe : null };
  const est = estimateWithoutTest(store.data, entry, lift, seq);
  let view = 'form', error = '', result = null, higher = '';
  const typed = () => ({ lift, seq, weight: toNum(v.kg), reps: toNum(v.reps), rpe: v.rpe, dateISO: t.iso });
  const same = x => t.sets.some(s => s.kg === x.weight && s.reps === x.reps);

  const apply = (x, log) => {
    result = saveYearTest(store.data, entry, { ...x, log, any: !!t.any, ...(same(x) && t.workoutId ? { workoutId: t.workoutId } : {}) });
    store.save();
    view = 'done';
  };
  const step = attempts(entry, seq, lift);
  const views = {
    form: () => `${t.edit ? text(`Vpisano je <b>${resultText(entry, seq, lift)}</b>, ${weekText(yearSessions(entry).find(s => s.seq === seq))}. Popravek velja za teže naprej, opravljeni treningi ostanejo.`, 'var(--text)', 14) : ''}
${card(`${text(`${t.edit ? 'Max pred testom' : 'Trenutni max'}: <b>${kg1(before)} kg</b>${YEAR.lifts[lift].baseReps === reps ? '' : ` (${baseText(lift)}), za ${reps} ponovitve približno ${fmtKg(asTest(lift, before))} kg`}`, 'var(--text)', 14)}
${t.checkpoint === 'phase' ? text(`Cilj faze: <b>${setText(lift, asTest(lift, aim.value))}</b>. Letni cilj: ${setText(lift, entry.year.goalKg[lift])}.`, 'var(--text)', 14) : text(`Cilj: preseči ${setText(lift, asTest(lift, before))}.`, 'var(--text)', 14)}
${t.any && !t.edit ? text(`Test vpišeš v katerem koli tednu, nov max velja od naslednjega.${t.ahead ? ' Načrtovani test v tem tednu ostane.' : ''}`) : ''}
${text(`Predlagani poskusi: ${step.map(fmtKg).join(' → ')} kg × ${reps}.`)}
${lift === 'bench' ? text('Test bencha vedno s pomočnikom.') : lift === 'hack' ? text(YEAR.lifts.hack.variantNote) : ''}`)}
${t.sets.length ? `<div style="display: flex; flex-direction: column; gap: 6px">${text(t.any && !t.edit ? 'Iz zadnjih 7 dni' : `Iz treninga ${fmtDate(fromIso(t.iso))}`)}${wrap(t.sets.map((s, i) => chip('data-set', i, `${fmtKg(s.kg)} × ${s.reps}${s.rpe ? ` @ ${fmtKg(s.rpe)}` : ''}`, toNum(v.kg) === s.kg && toNum(v.reps) === s.reps)).join(''))}</div>` : ''}
${card(`${field('kg', 'Teža (kg)', v.kg, 'decimal', 'kg')}${field('reps', 'Ponovitve', v.reps, 'numeric', '1–10')}
<div style="display: flex; flex-direction: column; gap: 6px">${text('RPE po želji. Pusti prazno, če je bila serija do konca.')}${`<div style="display: flex; flex-wrap: wrap; gap: 6px">${RPES.map(r => chip('data-rpe', r, fmtKg(r), v.rpe === r).replace('var(--card)', 'var(--fill)')).join('')}</div>`}</div>`)}
${error ? `<div role="alert" style="font-size: 14px; font-weight: 600; color: var(--danger)">${error}</div>` : ''}
${sheetBtn('save', 'Shrani rezultat', 'primary')}${t.changed ? sheetBtn('leave', `Pusti ${resultText(entry, seq, lift)}`, 'plain') : t.any && !t.edit ? '' : sheetBtn('none', t.edit ? 'Izbriši rezultat' : 'Testa ni bilo')}${sheetBtn('close', t.any || t.edit ? 'Prekliči' : 'Pozneje', 'quiet')}`,

    ask: () => {
      const up = result.change > 0;
      return `${text(up ? `Nov max je <b>${kg1(result.value)} kg</b>, kar je ${kg1(result.change * 100)} % več od prejšnjega (${kg1(before)} kg). Je vnos ${typedText(typed())} pravilen?` : `Nov max bi bil <b>${kg1(result.value)} kg</b>, kar je ${kg1(-result.change * 100)} % manj od prejšnjega (${kg1(before)} kg). Kaj naj velja?`, 'var(--text)', 15)}
${text('Dokler ne izbereš, se nič ne spremeni.')}
${up ? sheetBtn('use', 'Da, uporabi ta rezultat', 'primary') : `${sheetBtn('use', `Uporabi ${kg1(result.value)} kg`, 'primary')}${sheetBtn('keep', `Obdrži ${kg1(before)} kg`)}${t.any || t.edit ? '' : sheetBtn('later', 'Ponovi test čez nekaj dni')}`}${sheetBtn('back', 'Popravi vnos', 'quiet')}`;
    },

    none: () => `${text(t.edit ? `Brez tega rezultata spet velja max pred testom.${isSingle(lift) ? ' Tudi tvoj 1RM se vrne na prejšnjega, če ga je nastavil ta test.' : ''}` : 'Brez testa ostane trenutni max. Program gre naprej z istimi osnovami.', 'var(--text)', 15)}
${sheetBtn('keep', `${t.edit ? 'Izbriši, velja' : 'Obdrži'} ${kg1(before)} kg`, 'primary')}
${t.any ? '' : est ? `${sheetBtn('log', `Uporabi oceno ${kg1(est.value)} kg`)}${text(`Ocena iz serije ${fmtKg(est.from.weight)} kg × ${est.from.reps} pri RPE ${fmtKg(est.from.rpe)}. V pregledu bo označena kot ocena.`, undefined, 12)}` : text('Ocene iz dnevnika ni: v zadnjih treh tednih ni težke serije z vpisanim RPE 8 ali več.', undefined, 12)}
${t.any || t.edit ? '' : sheetBtn('later', 'Test bo pozneje')}${sheetBtn('back', 'Nazaj', 'quiet')}`,

    done: () => {
      const y = entry.year, more = result.fromSeq <= y.sequence.length, diff = result.value - before;
      const rows = running && more && diff ? compareWeek(store.data, entry, lift, result.fromSeq, before, result.value).slice(0, 4) : [];
      const next = more ? target(entry, lift, result.fromSeq) : null, reached = asTest(lift, result.value) >= y.goalKg[lift];
      const m = y.maxes[lift].find(x => x.atSeq === seq);
      return `${card(`<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px"><span style="font-size: 22px; font-weight: 700">${diff ? `${kg1(before)} → ` : ''}${kg1(result.value)} kg</span><span style="font-size: 15px; font-weight: 600; color: ${diff > 0 ? 'var(--good)' : 'var(--text2)'}">${diff ? `${signed(diff)} kg (${signed((result.value / before - 1) * 100)} %)` : 'enako kot prej'}</span></div>
${text(`${baseText(lift)}${m && m.log ? ', ocena iz dnevnika' : result.exact ? ', test' : `, ${reps === m.reps && m.rpe == null ? 'izračunan iz testa' : 'ocena iz serije'} ${typedText(m)}`}${running && more ? `. Velja od: ${weekText(yearSessions(entry).find(s => s.seq === result.fromSeq))}.` : '.'}`)}`)}
${rows.length ? card(`${text('Teže v tistem tednu, prej in zdaj')}${rows.map(r => `<div style="display: flex; justify-content: space-between; gap: 10px; font-size: 14px"><span>${r.exercise !== liftExercise[lift] ? 'ozek prijem ' : ''}${r.sets} × ${r.reps}</span><span style="font-weight: 600">${fmtKg(r.before)} → ${fmtKg(r.after)} kg</span></div>`).join('')}`) : ''}
${reached ? card(`${text(`Letni cilj ${setText(lift, y.goalKg[lift])} je dosežen.`, 'var(--text)', 15)}${more ? `${text('Lahko postaviš višjega. Če ga ne, program gradi naprej po enem koraku.')}
<div style="display: flex; align-items: center; gap: 8px"><input type="text" inputmode="decimal" data-goal aria-label="Nov letni cilj v kg" value="${escapeHtml(higher || fmtKg(higherGoal(entry, lift, result.fromSeq)))}" style="width: 96px; height: 44px; border: 0; border-radius: 12px; background: var(--fill); text-align: center; font: inherit; font-size: 17px; font-weight: 700; color: var(--text)"><span style="flex-grow: 1; font-size: 14px; color: var(--text2)">kg × ${reps}</span>${sheetBtn('goal', 'Postavi cilj')}</div>` : ''}`)
        : next ? card(`${text(`Naslednji cilj faze: <b>${setText(lift, asTest(lift, next.value))}</b>`, 'var(--text)', 14)}${next.status === 'goal-at-risk' ? text(`Do letnega cilja ${setText(lift, y.goalKg[lift])} je več, kot program načrtuje v preostalih fazah. Letni cilj ostane, dokler ga ne spremeniš.`) : ''}`) : ''}
${error ? `<div role="alert" style="font-size: 14px; font-weight: 600; color: var(--danger)">${error}</div>` : ''}
${sheetBtn('close', 'V redu', 'primary')}${sheetBtn('back', 'Popravi vnos', 'quiet')}`;
    }
  };

  openSheet({
    title: `${t.edit ? 'Popravi test' : 'Test'}: ${liftName(lift)}, ${reps}RM`,
    inner: () => views[view](),
    wire: (el, sheet) => {
      const on = (key, fn) => el.querySelector(`[data-key="${key}"]`)?.addEventListener('click', fn);
      const go = to => () => { view = to; error = ''; sheet.draw(); };
      const finish = msg => { store.save(); sheet.close(); toast(msg); };
      el.querySelectorAll('[data-in]').forEach(i => i.addEventListener('input', () => { v[i.dataset.in] = i.value; }));
      el.querySelectorAll('[data-set]').forEach(b => b.addEventListener('click', () => { const s = t.sets[Number(b.dataset.set)]; Object.assign(v, { kg: fmtKg(s.kg), reps: String(s.reps), rpe: s.rpe ?? null }); error = ''; sheet.draw(); }));
      el.querySelectorAll('[data-rpe]').forEach(b => b.addEventListener('click', () => { const r = Number(b.dataset.rpe); v.rpe = v.rpe === r ? null : r; sheet.draw(); }));
      on('save', () => {
        const x = typed();
        const r = !validKg(x.weight) || !(x.weight > 0) || !Number.isInteger(x.reps) || x.reps < 1 ? { reason: 'invalid' } : readTest(entry, x);
        if (!r.ok) { error = REFUSED[r.reason] || REFUSED.invalid; sheet.draw(); return; }
        error = '';
        if (r.needsConfirm) { result = r; view = 'ask'; } else apply(x);
        sheet.draw();
      });
      on('use', () => { apply(typed()); sheet.draw(); });
      on('log', () => { apply({ ...typed(), ...est.from, seq }, true); sheet.draw(); });
      on('keep', () => { dropYearTest(store.data, entry, seq, lift, new Date(), !!t.any); finish(`Velja max ${kg1(before)} kg.`); });
      on('later', () => { markTest(entry, seq, lift, 'later'); finish('Ko test ponoviš, vpiši rezultat na Domov.'); });
      on('leave', () => { keepResult(entry, seq, lift); finish('Rezultat testa ostane.'); });
      on('none', go('none')); on('back', go('form'));
      on('goal', () => {
        const g = toNum(el.querySelector('[data-goal]').value);
        if (!validKg(g) || goalMax(lift, g) <= result.value) { higher = el.querySelector('[data-goal]').value; error = 'Nov cilj naj bo višji od zdajšnjega maksa.'; sheet.draw(); return; }
        setGoal(entry, lift, g); error = ''; store.save(); sheet.draw();
      });
      on('close', () => sheet.close());
    }
  });
}
const typedText = x => `${fmtKg(x.weight)} kg × ${x.reps}${x.rpe != null ? ` pri RPE ${fmtKg(x.rpe)}` : ''}`;
const resultText = (entry, seq, lift) => typedText(entry.year.maxes[lift].find(m => m.atSeq === seq));
const isSingle = l => YEAR.lifts[l].baseReps === 1 && testReps[l] === 1;

// A test in a week the program has none for: a lift, or the choice of one.
export function openTestNow(lift) {
  const entry = programsOf(store.data).active;
  if (!isYear(entry)) return;
  if (lift) { openTest(testNow(store.data, entry, lift)); return; }
  openSheet({
    title: 'Vpiši test',
    inner: () => `${text('Izberi vajo. Vpišeš lahko pravi test ali težko serijo z RPE, iz katere se max oceni.', 'var(--text)', 15)}
${YEAR_LIFTS.map(l => sheetBtn(l, `${liftName(l)}, ${testReps[l]}RM`, 'plain')).join('')}${sheetBtn('no', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => el.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => { sheet.close(); if (b.dataset.key !== 'no') openTestNow(b.dataset.key); }))
  });
}
// The last result of a lift, corrected later.
export function openLastTest(entry, lift) { const t = lastTest(store.data, entry, lift); if (t) openTest(t); }

// ---- cards ------------------------------------------------------------------------------

const box = (title, body, buttons) => `<section style="background: var(--accentSoft); border-radius: 22px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Program moči 2027</div>
<div style="font-size: 16px; font-weight: 700">${title}</div>${body ? text(body, 'var(--text)') : ''}
<div style="display: flex; flex-wrap: wrap; gap: 8px">${buttons}</div></section>`;
const btn = (act, key, label, primary) => `<button type="button" data-year="${act}" data-of="${key}" style="min-height: 44px; padding: 4px 14px; border: 0; border-radius: 12px; background: ${primary ? 'var(--accent)' : 'var(--card)'}; color: ${primary ? 'var(--onAccent)' : 'var(--text)'}; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">${label}</button>`;
const REASONS = {
  'missed-once': 'Manjkale so načrtovane ponovitve. Teden lahko ponoviš ali greš naprej.',
  'missed-twice': 'Načrtovane ponovitve so manjkale dva tedna zapored.',
  'stronger-than-max': 'Serije z vpisanim RPE so dva tedna zapored vsaj 4 % nad maksom.',
  'weaker-than-max': 'Serije z vpisanim RPE so dva tedna zapored vsaj 5 % pod maksom.'
};

// Everything in the program that waits for an answer, for Domov and the overview.
export function yearCards(data) {
  const entry = programsOf(data).active, out = [];
  for (const t of openTests(data)) {
    const k = `${t.seq}:${t.lift}`, name = `${liftName(t.lift)}, ${t.reps}RM`;
    if (t.changed) out.push(box(`Test je spremenjen: ${name}`, `Serija ${resultText(t.entry, t.seq, t.lift)} ni več v treningu. Popravi rezultat ali ga pusti.`, btn('test', k, 'Preglej rezultat', true)));
    else out.push(box(`${t.later ? 'Ponovi test' : 'Vpiši rezultat testa'}: ${name}`, t.later ? 'Ko test ponoviš, vpiši rezultat. Do takrat velja prejšnji max.' : 'Teže naslednjih tednov se izračunajo iz njega. Do takrat velja prejšnji max.', btn('test', k, 'Vpiši rezultat', true)));
  }
  if (!isYear(entry)) return out.join('');
  for (const s of suggestions(data, entry)) {
    const max = activeMax(entry.year, s.lift, s.seq), k = `${s.seq}:${s.lift}`;
    out.push(s.type === 'repeat-week'
      ? box(`${liftName(s.lift)}: ponovi teden?`, `${cap(weekText(yearSessions(entry).find(x => x.seq === s.seq)))}. ${REASONS[s.reason]}${s.held ? ` Dokler ne izbereš, teža ne gre čez ${fmtKg(s.held)} kg.` : ''}`, btn('repeat', k, 'Ponovi teden', true) + btn('no', k, 'Nadaljuj po načrtu'))
      : box(`${liftName(s.lift)}: max ${kg1(max)} → ${kg1(s.value)} kg?`, `${REASONS[s.reason]}${s.held ? ` Dokler ne izbereš, teža ne gre čez ${fmtKg(s.held)} kg.` : ''} To je predlog, teže se spremenijo šele, če ga sprejmeš.`, btn('accept', k, s.type === 'raise' ? 'Dvigni max' : 'Znižaj max', true) + btn('no', k, 'Pusti max')));
  }
  if (askExperience(data, entry)) out.push(box('Mrtvi dvig v 4. fazi', 'Program Coan-Phillipi je napisan za vsaj srednje izkušene. Je zate primeren?', btn('ready', 'yes', 'Da, nadaljujem', true) + btn('ready', 'no', 'Raje lažje')));
  const note = openNote(data, entry);
  if (note) out.push(box('Več ponovitev pri benchu', note, btn('note', 'read', 'V redu', true)));
  return out.join('');
}

export function wireYearCards(root) {
  const on = (act, fn) => root.querySelectorAll(`[data-year="${act}"]`).forEach(b => b.addEventListener('click', () => fn(b.dataset.of)));
  const entry = () => programsOf(store.data).active;
  const suggestion = k => suggestions(store.data, entry()).find(s => `${s.seq}:${s.lift}` === k);
  on('test', k => { const t = openTests(store.data).find(x => `${x.seq}:${x.lift}` === k); if (t) openTest(t); });
  on('no', k => { const s = suggestion(k); if (s) { answered(entry(), s); store.save(); } });
  on('accept', k => {
    const s = suggestion(k), e = entry();
    if (!s) return;
    setYearMax(store.data, e, s.lift, s.value, s.type, nextOf(e));
    answered(e, s); store.save();
    toast(`${liftName(s.lift)}: nov max ${kg1(s.value)} kg. Razveljaviš ga lahko v orodjih programa.`);
  });
  on('repeat', k => { const s = suggestion(k); if (s) answered(entry(), s); doRepeat(); });
  on('note', () => { noteRead(entry()); store.save(); });
  on('ready', v => {
    answerExperience(entry(), v); store.save();
    if (v === 'no') openEasier();
  });
}
const nextOf = e => Math.max(-1, ...passedIdx(store.data, e)) + 1;

// Does the week in progress (or the last one) again, with undo.
export function doRepeat() {
  const e = programsOf(store.data).active, undo = isYear(e) ? repeatWeek(store.data, e) : null;
  if (!undo) return;
  store.save();
  toast('Teden je dodan še enkrat. Vse za njim se zamakne za 7 dni.', { action: 'Razveljavi', ms: 8000, onAction: () => { if (programsOf(store.data).active === e) { undo(); store.save(); } } });
}
// Asked first when it is not a suggestion of the app.
export function openRepeat() {
  const e = programsOf(store.data).active, seq = isYear(e) ? repeatable(store.data, e) : null;
  if (seq == null) { toast('Ponoviš lahko teden, v katerem je že kakšen trening.'); return; }
  openSheet({
    title: 'Ponovi teden',
    inner: () => `${text(`${escapeHtml(cap(weekText(yearSessions(e).find(s => s.seq === seq))))} se doda še enkrat, vse za njim se zamakne za 7 dni. Treningi, ki v tem tednu še manjkajo, pridejo na vrsto prvi.`, 'var(--text)', 15)}${sheetBtn('yes', 'Ponovi teden', 'primary')}${sheetBtn('no', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => { el.querySelector('[data-key="yes"]').addEventListener('click', () => { sheet.close(); doRepeat(); }); el.querySelector('[data-key="no"]').addEventListener('click', () => sheet.close()); }
  });
}
const cap = t => t[0].toUpperCase() + t.slice(1);

// "Raje lažje" for phase 4: the program itself stays, its max may be lower.
function openEasier() {
  const e = programsOf(store.data).active, idx = nextOf(e), now = activeMax(e.year, 'deadlift', yearSessions(e)[Math.min(idx, yearSessions(e).length - 1)].seq);
  openSheet({
    title: 'Mrtvi dvig v 4. fazi',
    inner: () => `${text('Vaje in tedni ostanejo, lažje pa bo z nižjim maksom. Pozneje ga lahko spremeniš v »Popravi teže«.', 'var(--text)', 15)}
${[0.95, 0.9].map(q => sheetBtn(String(q), `Max ${kg1(now)} → ${kg1(now * q)} kg (−${kg1((1 - q) * 100)} %)`, q === 0.95 ? 'primary' : 'plain')).join('')}${sheetBtn('no', 'Pusti, kot je', 'quiet')}`,
    wire: (el, sheet) => el.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => {
      const q = Number(b.dataset.key);
      if (q > 0) { setYearMax(store.data, e, 'deadlift', now * q, 'lower', idx); store.save(); }
      sheet.close();
    }))
  });
}

// The goals at the end of the year, changed only here and only by the user.
export function openGoals() {
  const e = programsOf(store.data).active;
  if (!isYear(e)) return;
  const vals = Object.fromEntries(YEAR_LIFTS.map(l => [l, fmtKg(e.year.goalKg[l])]));
  let error = '';
  openSheet({
    title: 'Letni cilji',
    inner: () => `${text('Cilj vpliva na cilje faz in na načrtovane poskuse na testih, ne na teže treningov.')}
${card(YEAR_LIFTS.map(l => field(l, `${liftName(l)} × ${testReps[l]}`, vals[l], 'decimal', 'kg')).join(''))}
${error ? `<div role="alert" style="font-size: 14px; font-weight: 600; color: var(--danger)">${error}</div>` : ''}
${sheetBtn('save', 'Shrani', 'primary')}${sheetBtn('no', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => {
      el.querySelectorAll('[data-in]').forEach(i => i.addEventListener('input', () => { vals[i.dataset.in] = i.value; }));
      el.querySelector('[data-key="no"]').addEventListener('click', () => sheet.close());
      el.querySelector('[data-key="save"]').addEventListener('click', () => {
        const bad = YEAR_LIFTS.find(l => !validKg(toNum(vals[l])) || !(toNum(vals[l]) >= 10));
        if (bad) { error = `${liftName(bad)}: vpiši cilj v kg.`; sheet.draw(); return; }
        for (const l of YEAR_LIFTS) if (toNum(vals[l]) !== e.year.goalKg[l]) setGoal(e, l, toNum(vals[l]));
        store.save(); sheet.close();
      });
    }
  });
}

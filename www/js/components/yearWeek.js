// The one-year program around its weeks: the card while it waits for its first
// Monday, the rack at home, a week with fewer sessions and a session started too
// soon after another one. The app only says what it thinks, the user decides.
import { store } from '../state.js';
import { programsOf } from '../programs.js';
import { waitingYear, waitingMaxes, replacedByYear, dropWaiting } from '../yearWaiting.js';
import { YEAR, YEAR_LIFTS, isYear, yearSessions, setRack, rackText, weekLength, setWeekLength, tooSoon, gapText, liftName, weekText } from '../yearState.js';
import { lostDay } from '../weekPlan.js';
import { ask, openSheet, sheetBtn, toast } from './dialog.js';
import { openMove } from './moveSheet.js';
import { addDays, dayStr, escapeHtml, fmtKg, isoDate, plural } from '../util.js';

const text = (t, color = 'var(--text2)', size = 13) => `<div style="font-size: ${size}px; line-height: 1.45; color: ${color}">${t}</div>`;
export const box = (title, body, buttons) => `<section style="background: var(--accentSoft); border-radius: 22px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px">
<div style="font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--accentText)">Program moči 2027</div>
<div style="font-size: 16px; font-weight: 700">${title}</div>${body ? text(body, 'var(--text)') : ''}
<div style="display: flex; flex-wrap: wrap; gap: 8px">${buttons}</div></section>`;
export const btn = (act, key, label, primary) => `<button type="button" data-year="${act}" data-of="${key}" style="min-height: 44px; padding: 4px 14px; border: 0; border-radius: 12px; background: ${primary ? 'var(--accent)' : 'var(--card)'}; color: ${primary ? 'var(--onAccent)' : 'var(--text)'}; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">${label}</button>`;
const nameOf = id => YEAR.days.find(d => d.id === id).name;
const sessions = n => plural(n, ['trening', 'treninga', 'treningi', 'treningov']);

// On Domov (home) only from a week before, it has nothing to do there until then.
function waitingCard(data, home) {
  const w = waitingYear(data);
  if (!w || (home && w.startISO > isoDate(addDays(new Date(), 7)))) return '';
  const { stop } = replacedByYear(data), m = waitingMaxes(data), held = data.activeWorkout && w.startISO <= isoDate(new Date()); // only an open workout holds it then
  return box(held ? 'Začne se, ko končaš trening, ki teče' : `Začetek: ${dayStr(w.startISO)}`, `Do takrat se nič ne spremeni.${stop.length ? ` ${held ? 'Potem' : 'Tisti dan'} se ustavi: ${escapeHtml(stop.map(s => s.name).join(', '))}.` : ''}<br>Začetni maksi: ${YEAR_LIFTS.map(l => `${liftName(l)} ${fmtKg(m[l].kg)} kg${m[l].fresh ? ' (tvoj novi 1RM)' : ''}`).join(', ')}.`,
    btn('waitEdit', 'w', 'Uredi', true) + btn('waitDrop', 'w', 'Prekliči začetek'));
}

export function weekCards(data, home = false) {
  const entry = programsOf(data).active, out = [waitingCard(data, home)];
  if (!isYear(entry)) return out.join('');
  if (!entry.year.settings) out.push(box('Je doma rack z varnostnimi prečkami?', `Program ima nov razpored: deadlift in lažji bench sta doma, težek bench je v fitnesu. ${rackText(null)} Dokler ne odgovoriš, benča doma ni.`, btn('rack', 'yes', 'Da', true) + btn('rack', 'no', 'Ne')));
  const lost = lostDay(data), S = YEAR.schedule;
  if (lost) out.push(box('Ta teden ne bo šlo vse', `Če izpustiš »${nameOf(S.dropFirst)}«, ostali treningi še pridejo na vrsto do nedelje. ${insteadText()}`, btn('cut', lost.seq, `Izpusti »${nameOf(S.dropFirst)}«`, true) + btn('keep', lost.seq, 'Pusti vse')));
  return out.join('');
}
const insteadText = () => { const d = YEAR.schedule.ifDropped; return `Namesto njega dobi »${nameOf(d.addTo[d.addTo.length - 1])}« še ${d.exercise}, do ${d.sets} serije po ${d.repsMin}–${d.repsMax}.`; };

export function wireWeekCards(root, { edit }) {
  const on = (act, fn) => root.querySelectorAll(`[data-year="${act}"]`).forEach(b => b.addEventListener('click', () => fn(b.dataset.of)));
  on('waitEdit', () => edit());
  on('waitDrop', () => {
    const before = waitingYear(store.data);
    dropWaiting(store.data); store.save();
    toast('Začetek programa je preklican.', { action: 'Razveljavi', ms: 8000, onAction: () => { if (!isYear(programsOf(store.data).active)) { programsOf(store.data).waiting = before; store.save(); } } });
  });
  on('rack', v => changeRack(v === 'yes'));
  on('cut', () => changeWeek(4));
  on('keep', seq => { const y = programsOf(store.data).active.year; y.asked = { ...y.asked, lost: seq }; store.save(); });
}

// ---- rack -------------------------------------------------------------------------------

function changeRack(on) {
  const e = programsOf(store.data).active;
  if (!isYear(e)) return;
  const before = e.year.settings && JSON.parse(JSON.stringify(e.year.settings)), seq = setRack(store.data, e, on), s = yearSessions(e).find(x => x.seq === seq);
  store.save();
  toast(`Rack doma: ${on ? 'da' : 'ne'}.${s ? ` Velja od: ${weekText(s)}.` : ''}`, { action: 'Razveljavi', ms: 8000, onAction: () => { if (programsOf(store.data).active !== e) return; if (before) e.year.settings = before; else delete e.year.settings; store.save(); } });
}
export function openRack() {
  const e = programsOf(store.data).active;
  if (!isYear(e)) return;
  const now = (e.year.settings || {}).homeRack === true;
  openSheet({
    title: 'Rack doma',
    inner: () => `${text(`${rackText(null)} Zdaj je nastavljeno: <b>${now ? 'rack je doma' : 'racka doma ni'}</b>.`, 'var(--text)', 15)}
${[true, false].map(v => `${sheetBtn(v ? 'yes' : 'no', `${v ? 'Rack je doma' : 'Racka doma ni'}${v === now ? ' (zdaj)' : ''}`, 'plain').replace('<button', v === now ? '<button disabled' : '<button')}${text(rackText(v), undefined, 12)}`).join('')}
${text('Sprememba velja za tedne, ki se še niso začeli. Opravljeni treningi ostanejo.')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => el.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => { sheet.close(); if (b.dataset.key !== 'cancel') changeRack(b.dataset.key === 'yes'); }))
  });
}

// ---- a week with fewer sessions ------------------------------------------------------------

function changeWeek(n) {
  const e = programsOf(store.data).active, undo = isYear(e) ? setWeekLength(store.data, e, n) : null;
  if (!undo) return;
  store.save();
  toast(`Ta teden: ${sessions(n)}.`, { action: 'Razveljavi', ms: 8000, onAction: () => { if (programsOf(store.data).active === e) { undo(); store.save(); } } });
}
export function openWeekLength() {
  const e = programsOf(store.data).active, w = isYear(e) ? weekLength(store.data, e) : null, S = YEAR.schedule;
  if (!w) { toast('V tem tednu števila treningov ni več mogoče spremeniti.'); return; }
  const what = n => (n === w.full ? 'Po programu.' : n === 3 ? `${S.threeDayWeek.days.map(d => `»${nameOf(d)}«`).join(', ')}. ${liftName(S.threeDayWeek.moveLift.lift)} pride na konec treninga »${nameOf(S.threeDayWeek.moveLift.to)}«.` : `Brez dneva »${nameOf(S.dropFirst)}«. ${insteadText()}`);
  openSheet({
    title: 'Treningi ta teden',
    inner: () => `${text(`${escapeHtml(weekText(yearSessions(e).find(s => s.seq === w.seq)).replace(/^./, c => c.toUpperCase()))}. Dnevi z glavnim dvigom se premaknejo, ne izpustijo. Naslednji teden je spet po programu.`, 'var(--text)', 15)}
${w.options.map(n => `${sheetBtn(String(n), `${sessions(n)}${n === w.now ? ' (zdaj)' : ''}`, 'plain').replace('<button', n === w.now ? '<button disabled' : '<button')}${text(what(n), undefined, 12)}`).join('')}${sheetBtn('cancel', 'Prekliči', 'quiet')}`,
    wire: (el, sheet) => el.querySelectorAll('[data-key]').forEach(b => b.addEventListener('click', () => { sheet.close(); if (b.dataset.key !== 'cancel') changeWeek(Number(b.dataset.key)); }))
  });
}

// ---- too soon -----------------------------------------------------------------------------

// Session idx of the program is about to begin. True: go on. drop: takes back a
// workout that is already open; it leaves the screen, so the sheet comes after it.
export async function mayStart(idx, drop = null, now = new Date()) {
  const e = programsOf(store.data).active, t = isYear(e) ? tooSoon(store.data, e, idx, now) : null;
  if (!t) return true;
  const a = await ask({
    title: 'Premalo premora?', text: escapeHtml(`${gapText(t.from, t.to, t.days)} Zadnji »${t.from}«: ${dayStr(t.iso, now)}.`),
    buttons: [{ key: 'go', label: 'Vseeno začni', kind: 'primary' }, { key: 'move', label: 'Prestavi trening' }, { key: 'no', label: 'Prekliči', kind: 'quiet' }]
  });
  if (a !== 'go' && drop) {
    if (a === 'move') window.addEventListener('hashchange', () => openMove('full'), { once: true });
    drop();
  } else if (a === 'move') openMove('full');
  return a === 'go';
}

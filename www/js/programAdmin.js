// The same few actions for every kind of running program — a lift program, a
// full program and the bench experiment: skip a session, correct the max,
// return after a break, change the weight step.
import { isoDate, daysApart, same } from './util.js';
import { LIFTS, programsOf, fullProgramByKey, nextFullSession, programWorkouts, fullProgramLifts, fullMaxInfo, closeFullProgram, sessionsOf, sessionWeek, weekOf, sessionPrescription } from './programs.js';
import { liftProgramsOf, liftDone, nextLiftSession, liftPrescription, upcomingLiftIdx, liftWhere } from './liftPrograms.js';
import { experimentOf, programByKey, doneSessions, nextSession, benchMaxInfo, closeProgram, sessionsFor } from './experiment.js';
import { skippedIdx, stepAt } from './programTweaks.js';
import { isYear, YEAR_LIFTS, setYearMax, setStart, openChange, undoChange } from './yearState.js';

const lastDate = done => done.reduce((a, d) => (d.workout.dateISO > a ? d.workout.dateISO : a), '');

// Running programs: [{ key, kind, lift, entry, name, idx, where, done, last, lifts }].
// key: 'lift:bench' | 'full' | 'bench' (the experiment).
export function runningPrograms(data, now = new Date()) {
  const out = [];
  const fp = programsOf(data).active;
  if (fp && fullProgramByKey(fp.key)) {
    const n = nextFullSession(data, now), done = programWorkouts(data, fp.id);
    if (n) out.push({ key: 'full', kind: 'full', lift: 'full', entry: fp, name: n.prog.name, idx: n.idx, where: `${n.sess.name} · ${n.where}`, done, last: lastDate(done), lifts: isYear(fp) ? YEAR_LIFTS : fullProgramLifts(fp.key).filter(l => fp.oneRm[l] > 0) });
  }
  for (const entry of Object.values(liftProgramsOf(data).active)) {
    const n = entry && nextLiftSession(data, entry.lift, now);
    if (!n) continue;
    const done = liftDone(data, entry.id);
    out.push({ key: 'lift:' + entry.lift, kind: 'lift', lift: entry.lift, entry, name: `${LIFTS[entry.lift].label} · ${n.prog.short}`, idx: n.idx, where: n.where, done, last: lastDate(done), lifts: [entry.lift] });
  }
  const ex = experimentOf(data).active;
  if (ex && programByKey(ex.key)) {
    const n = nextSession(data, now), done = doneSessions(data, ex.id);
    if (n) out.push({ key: 'bench', kind: 'bench', lift: 'bench', entry: ex, name: `Bench · ${n.prog.name}`, idx: n.idx, where: `${n.sess.name || 'trening'} · teden ${n.week}/${n.weeks}`, done, last: lastDate(done), lifts: ['bench'] });
  }
  return out;
}
export const runningProgram = (data, key, now = new Date()) => runningPrograms(data, now).find(r => r.key === key) || null;

// Sessions that a change made now must not touch.
const passed = r => [...new Set([...r.done.map(d => d.idx), ...skippedIdx(r.entry)])].sort((a, b) => a - b);

// ---- the max -------------------------------------------------------------------

// { kg, pctOnly }: the 1RM the coming weights are calculated from. pctOnly: they
// follow the last workouts, so only a percentage makes sense.
export function maxInfo(data, r, lift) {
  if (r.kind === 'bench') return benchMaxInfo(r.entry, r.idx);
  if (r.kind === 'full') return fullMaxInfo(data, r.entry, lift, r.idx);
  const p = liftPrescription(data, r.entry, r.idx);
  return p ? { kg: p.max } : null;
}

export function correctMax(data, r, lift, kg, why = '', now = new Date()) {
  const cur = maxInfo(data, r, lift);
  if (!cur || !(kg > 0)) return false;
  kg = Math.round(kg * 100) / 100;
  if (isYear(r.entry)) { setYearMax(data, r.entry, lift, kg, why || 'manual', r.idx, now); return true; }
  const edits = r.entry.edits = r.entry.edits || [];
  const done = passed(r);
  const last = edits.filter(e => e.lift === lift).pop();
  // Corrected again before the next workout: one correction, not two.
  if (last && last.done.length === done.length) {
    if (Math.abs(kg - last.old) < 0.01) edits.splice(edits.indexOf(last), 1);
    else Object.assign(last, { kg, iso: isoDate(now), why });
  } else if (Math.abs(kg - cur.kg) >= 0.01) edits.push({ lift, kg, old: Math.round(cur.kg * 100) / 100, at: r.idx, done, iso: isoDate(now), why });
  if (!edits.length) delete r.entry.edits;
  return true;
}
// The 1RM of a lift was changed. A program with no session yet simply starts from
// the new one; for those under way returns [{ r, lift, old, kg }] to ask about.
export function oneRmChanged(data, lift, kg) {
  const ask = [];
  for (const r of runningPrograms(data).filter(x => x.lifts.includes(lift))) {
    if (!passed(r).length) {
      if (isYear(r.entry)) setStart(r.entry, lift, kg);
      if (r.kind === 'full') r.entry.oneRm[lift] = kg; else r.entry[r.kind === 'bench' ? 'basis' : 'oneRm'] = kg;
      const edits = (r.entry.edits || []).filter(e => e.lift !== lift);
      if (edits.length) r.entry.edits = edits; else delete r.entry.edits;
      continue;
    }
    const m = maxInfo(data, r, lift);
    if (m && !m.pctOnly && Math.abs(m.kg - kg) >= 0.5) ask.push({ r, lift, old: m.kg, kg });
  }
  return ask;
}
// The correction made since the last session, if any (it can still be undone).
export function openEdit(data, r, lift) {
  if (isYear(r.entry)) return openChange(data, r.entry, lift);
  const last = (r.entry.edits || []).filter(e => e.lift === lift).pop();
  return last && last.done.length === passed(r).length ? last : null;
}
export function undoEdit(data, r, lift) {
  const e = openEdit(data, r, lift);
  if (!e) return;
  if (isYear(r.entry)) { undoChange(data, r.entry, lift); return; }
  r.entry.edits = r.entry.edits.filter(x => x !== e);
  if (!r.entry.edits.length) delete r.entry.edits;
}

// ---- skipping -------------------------------------------------------------------

// Leaves out the next session. Returns 'closed' when that ended the program.
export function skipNext(data, r, now = new Date()) {
  (r.entry.skipped = r.entry.skipped || []).push({ idx: r.idx, iso: isoDate(now) });
  if (r.kind === 'full' && r.idx >= sessionsOf(r.entry).length - 1) { closeFullProgram(data, now); return 'closed'; }
  if (r.kind === 'bench' && r.idx >= sessionsFor(r.entry).length - 1) { closeProgram(data, now); return 'closed'; }
  return 'skipped';
}
export function isLastSession(r) {
  return r.kind === 'full' ? r.idx >= sessionsOf(r.entry).length - 1 : r.kind === 'bench' ? r.idx >= sessionsFor(r.entry).length - 1 : false;
}
// The last skip can be undone until a later session is done.
export function lastSkip(r) {
  const s = (r.entry.skipped || [])[(r.entry.skipped || []).length - 1];
  return s && !r.done.some(d => d.workout.dateISO > s.iso || (r.kind !== 'lift' && d.idx > s.idx)) ? s : null;
}
export function undoSkip(r) {
  if (!lastSkip(r)) return;
  const gone = r.entry.skipped.pop();
  if (!r.entry.skipped.length) delete r.entry.skipped;
  // Corrections made after the skip counted it as passed.
  for (const list of [r.entry.edits, r.entry.steps]) for (const e of list || []) e.done = e.done.filter(i => i !== gone.idx);
}

// ---- back after a break -------------------------------------------------------------

// Two weeks or more without the program: { days, pct } to lower the max by.
// Strength holds for 2–3 weeks; after that it goes down slowly.
export function breakInfo(data, r, now = new Date()) {
  if (!r.last) return null;
  const days = daysApart(r.last, isoDate(now));
  if (days < 14 || r.entry.breakOk === r.last) return null;
  if (r.lifts.length && r.lifts.every(l => { const e = openEdit(data, r, l); return e && e.why === 'break'; })) return null;
  return { days, pct: days >= 56 ? 20 : days >= 35 ? 15 : days >= 21 ? 10 : 5 };
}
export function applyBreak(data, r, pct, now = new Date()) {
  for (const l of r.lifts) {
    const m = maxInfo(data, r, l);
    if (m) correctMax(data, r, l, m.kg * (1 - pct / 100), 'break', now);
  }
  r.entry.breakOk = r.last;
}
export function keepAfterBreak(r) { r.entry.breakOk = r.last; }

// ---- weight step ----------------------------------------------------------------------

// The new step applies to sessions not done yet.
export function setLoadStep(data, step) {
  data.settings.loadStep = step;
  for (const r of runningPrograms(data)) {
    const done = passed(r);
    const steps = (r.entry.steps || []).filter(s => s.done.length !== done.length);
    if (stepAt({ steps }, r.idx) !== step) steps.push({ step, done });
    if (steps.length) r.entry.steps = steps; else delete r.entry.steps;
  }
}
export const STEPS = [2.5, 1.25, 1];

// ---- which session a finished workout belongs to ------------------------------------

const namesOf = (data, r, idx) => {
  if (r.kind === 'bench') return ['Bench Press'];
  const p = r.kind === 'full' ? sessionPrescription(data, r.entry, idx) : liftPrescription(data, r.entry, idx);
  return p ? p.exercises.map(e => e.name) : [];
};
export const sessionWhere = (r, idx) => {
  if (r.kind === 'lift') return liftWhere(r.entry, idx);
  if (r.kind === 'bench') return `trening ${idx + 1}: ${(sessionsFor(r.entry)[idx] || {}).name || ''}`;
  const all = sessionsOf(r.entry);
  const prog = fullProgramByKey(r.entry.key);
  return prog.year ? `${weekOf(prog, all, idx)}, ${all[idx].name}` : `${sessionWeek(prog, all, idx)}. teden, ${all[idx].name}`;
};
const tagOf = (w, r) => {
  if (r.kind === 'full') return w.program && w.program.id === r.entry.id ? w.program.idx : null;
  const key = r.kind === 'lift' ? 'liftProgram' : 'program';
  const ex = w.exercises.find(e => e[key] && e[key].id === r.entry.id);
  return ex ? ex[key].idx : null;
};

// Running programs this workout could belong to: [{ r, idx, options: [{ idx, label }] }],
// idx: the session it counts as now (null: none).
export function programLinks(data, w) {
  const out = [];
  for (const r of runningPrograms(data)) {
    const idx = tagOf(w, r);
    if (idx == null && w.dateISO < r.entry.startISO) continue;
    const done = new Set(r.done.map(d => d.idx));
    // Not the last session: finishing it closes the program, which only a new workout does.
    const total = r.kind === 'full' ? sessionsOf(r.entry).length - 1 : r.kind === 'bench' ? sessionsFor(r.entry).length - 1 : Infinity;
    const open = r.kind === 'lift' ? upcomingLiftIdx(data, r.entry, 8) : Array.from({ length: Math.min(total, r.idx + 6) }, (_, i) => i).filter(i => !done.has(i));
    // Worth asking when the workout holds the lift itself or the first exercise
    // of a session still open (a second day often starts with a variation).
    const main = [...(r.kind === 'lift' ? [LIFTS[r.lift].name] : []), ...open.map(i => namesOf(data, r, i)[0])].filter(Boolean);
    if (idx == null && !w.exercises.some(e => main.some(n => same(n, e.name)))) continue;
    const list = [...new Set([...(idx == null ? [] : [idx]), ...open])].sort((a, b) => a - b);
    out.push({ r, idx, options: list.map(i => ({ idx: i, label: sessionWhere(r, i) })) });
  }
  return out;
}
// Makes the workout count as session idx of a running program (null: as none).
export function linkWorkout(data, w, r, idx) {
  if (r.kind === 'full') { if (idx == null) delete w.program; else w.program = { id: r.entry.id, idx }; return; }
  const key = r.kind === 'lift' ? 'liftProgram' : 'program';
  for (const e of w.exercises) if (e[key] && e[key].id === r.entry.id && e[key].idx !== idx) delete e[key];
  if (idx == null) return;
  const names = namesOf(data, r, idx), worked = w.exercises.filter(e => e.sets.some(s => !s.warm));
  const mine = worked.filter(e => names.some(n => same(n, e.name)));
  // Done with another exercise than prescribed: the lift itself stands for the session.
  const stand = mine.length ? mine : worked.filter(e => r.kind === 'lift' && same(LIFTS[r.lift].name, e.name)).slice(0, 1);
  for (const e of stand) e[key] = { id: r.entry.id, idx };
}

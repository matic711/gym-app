// The one-year program set to begin on a later Monday. Until then nothing else
// changes: the running programs, the weekly plan, the maxes and the weekly goal stay.
//   programs.waiting = { maxes, goalKg: { lift: kg }, startISO, days: [0–6], homeRack,
//                        known: { lift: the user's 1RM when it was set } }
import { LIFTS, CORE, programsOf, fullProgramByKey, getOneRm, startYearProgram, stopFullProgram } from './programs.js';
import { experimentOf, planStatus, stopProgram as stopBenchProgram } from './experiment.js';
import { activeLiftPrograms, liftProgramByKey, stopLiftProgram } from './liftPrograms.js';
import { setLiftDays, planAhead } from './weekPlan.js';
import { trainingNeed } from './reminders.js';
import { YEAR_LIFTS, raiseWeekGoal } from './yearState.js';
import { addDays, fromIso, isoDate, startOfWeek } from './util.js';

export const waitingYear = data => (data.programs && data.programs.waiting) || null;

// What stops when the one-year program begins: [{ kind, name }], and the names of
// lift programs that go on beside it.
export function replacedByYear(data) {
  const other = programsOf(data).active, plan = planStatus(data), lifts = activeLiftPrograms(data), name = e => (liftProgramByKey(e.key) || {}).name || LIFTS[e.lift].label;
  return {
    stop: [
      ...(experimentOf(data).active ? [{ kind: 'bench', name: 'Bench eksperiment' }] : []),
      ...(plan ? [{ kind: 'plan', name: `načrtovani bench programi (${plan.items.map(i => i.prog.name).join(', ')})` }] : []),
      ...(other ? [{ kind: 'full', name: (fullProgramByKey(other.key) || { name: 'trenutni program' }).name }] : []),
      ...lifts.filter(e => YEAR_LIFTS.includes(e.lift)).map(e => ({ kind: 'lift', name: name(e) }))
    ],
    keep: lifts.filter(e => !YEAR_LIFTS.includes(e.lift)).map(name)
  };
}

// Begins it now: start = { maxes, goalKg, startISO, days, homeRack }.
export function beginYear(data, start, now = new Date()) {
  if (experimentOf(data).active) stopBenchProgram(data, now);
  if (programsOf(data).active) stopFullProgram(data, now);
  for (const e of activeLiftPrograms(data)) if (YEAR_LIFTS.includes(e.lift)) stopLiftProgram(data, e.lift, now);
  for (const l of YEAR_LIFTS) if (LIFTS[l]) setLiftDays(data, l, []);
  startYearProgram(data, start, now);
  setLiftDays(data, 'full', start.days);
  raiseWeekGoal(data, programsOf(data).active, start.days);
  delete programsOf(data).waiting;
}

export function setWaiting(data, start) {
  programsOf(data).waiting = { ...start, known: Object.fromEntries(CORE.map(l => [l, getOneRm(data, l)]).filter(([, kg]) => kg > 0)) };
}
export const dropWaiting = data => { delete programsOf(data).waiting; };

// The maxes it will begin from: a 1RM set since (a test at the end of the program
// that still runs) counts instead of the one typed then. { lift: { kg, fresh } }
export function waitingMaxes(data, w = waitingYear(data)) {
  return Object.fromEntries(YEAR_LIFTS.map(l => {
    const now = LIFTS[l] ? getOneRm(data, l) : null, fresh = now > 0 && now !== (w.known || {})[l] && now !== w.maxes[l];
    return [l, { kg: fresh ? now : w.maxes[l], fresh }];
  }));
}

// Its first Monday is here: begins, unless a workout is open. Returns whether it did.
export function beginWaiting(data, now = new Date()) {
  const w = waitingYear(data), monday = isoDate(startOfWeek(now));
  if (!w || data.activeWorkout || w.startISO > isoDate(now)) return false;
  const maxes = Object.fromEntries(Object.entries(waitingMaxes(data, w)).map(([l, m]) => [l, m.kg]));
  beginYear(data, { ...w, maxes, startISO: w.startISO > monday ? w.startISO : monday }, now);
  return true;
}

// ---- the days after it begins, before it has begun -----------------------------------

// The data as it will be on `date`: the same, or a copy in which the program runs.
export function dataOn(data, date) {
  const w = waitingYear(data);
  if (!w || w.startISO > isoDate(date)) return data;
  const copy = { ...data, activeWorkout: null };
  for (const k of ['programs', 'liftPrograms', 'experiment', 'weekPlan', 'settings']) if (data[k]) copy[k] = JSON.parse(JSON.stringify(data[k]));
  beginWaiting(copy, fromIso(w.startISO));
  return copy;
}
export const trainingNeedOn = (data, date) => trainingNeed(dataOn(data, date), date);
// planAhead (weekPlan.js) across its first day.
export function scheduleAhead(data, now, until) {
  const w = waitingYear(data), days = planAhead(data, now, until);
  if (!w || w.startISO > until) return days;
  const from = fromIso(w.startISO), later = dataOn(data, from > now ? from : now);
  const after = new Map(planAhead(later, from > now ? from : now, until).map(d => [d.iso, d]));
  return days.map(d => (d.iso >= w.startISO && after.get(d.iso)) || d);
}

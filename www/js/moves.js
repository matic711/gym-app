// Single program sessions put on another day than the weekly plan says
// ("Prestavi trening"): weekPlan.moves[slot] = { id, at: { [ord]: { iso, week } } }.
//   slot  as in the days of the plan: 'bench', 'deadlift', …, 'full'
//   id    of the running program, so that a new program starts without them
//   ord   how many sessions of the program were done or skipped before this one;
//         once it is done, its date no longer applies to anything
//   week  the Monday of the week the plan had it in: a session done late still
//         belongs to that week and does not use up the next one's
import { isoDate, startOfWeek, addDays, fromIso } from './util.js';
import { skippedIdx } from './programTweaks.js';

const atOf = (data, slot, id) => {
  const m = data.weekPlan && data.weekPlan.moves && data.weekPlan.moves[slot];
  return m && m.id === id && m.at ? m.at : {};
};

// What a program's next session needs to know about dates. done: [{ idx, workout, optional }]
// (an optional one does not use up a place in the week).
export function datesOf(data, slot, entry, done, now = new Date()) {
  const at = atOf(data, slot, entry.id), today = isoDate(now);
  const from = isoDate(startOfWeek(now)), to = isoDate(addDays(startOfWeek(now), 6));
  const count = new Set([...done.map(d => d.idx), ...skippedIdx(entry)]).size;
  const late = Object.values(at).filter(x => x.week && x.week < isoDate(startOfWeek(fromIso(x.iso)))).map(x => x.iso);
  const days = [...new Set(done.map(d => d.workout.dateISO))];
  return {
    count, late, fixed: Object.fromEntries(Object.entries(at).map(([ord, x]) => [ord, x.iso])),
    doneToday: days.includes(today), last: days.reduce((a, d) => (d > a ? d : a), ''),
    thisWeek: done.filter(d => !d.optional && d.workout.dateISO >= from && d.workout.dateISO <= to && !late.includes(d.workout.dateISO)).length,
    today: !!at[count] && at[count].iso === today
  };
}

// Puts session `ord` on the day iso (null: back to the plan). week: see above.
export function setMove(data, slot, id, ord, iso, week, now = new Date()) {
  const old = isoDate(addDays(now, -14)), at = {};
  for (const [o, x] of Object.entries(atOf(data, slot, id))) {
    if (Number(o) === ord || x.iso < old || (iso && Number(o) > ord && x.iso <= iso)) continue;
    at[o] = x;
  }
  if (iso) at[ord] = { iso, ...(week ? { week } : {}) };
  const moves = { ...(data.weekPlan.moves || {}) };
  if (Object.keys(at).length) moves[slot] = { id, at }; else delete moves[slot];
  if (Object.keys(moves).length) data.weekPlan.moves = moves; else delete data.weekPlan.moves;
}

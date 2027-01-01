// Any open session of a running program in the workout in progress, whatever the
// weekly plan says: on another day, or a later session than the next one.
// (The bench experiment needs none of this: it follows Bench Press by itself.)
import { nextFullSession, workoutForSession, sessionPrescription, sessionsOf } from './programs.js';
import { nextLiftSession, liftPrescription, liftWorkoutExercises, upcomingLiftIdx, leftOut } from './liftPrograms.js';
import { sessionPlan as benchSessionPlan, closeProgram } from './experiment.js';
import { runningPrograms, sessionWhere, linkWorkout, isLastSession } from './programAdmin.js';
import { commitWorkout } from './activeWorkout.js';
import { liftDays, placeFirst, placeSessions, untouched } from './weekPlan.js';
import { isYear, passedIdx } from './yearState.js';
import { addDays, isoDate, fromIso, same, fmtKg } from './util.js';

const COUNT = 6;

// The session of program r that workout w holds now, or null.
function heldIdx(w, r) {
  const s = r.kind === 'full' ? w.programSession : (w.liftSessions || []).find(x => x.id === r.entry.id);
  return s && s.id === r.entry.id ? s.idx : null;
}

function openIdx(data, r, count) {
  if (r.kind === 'lift') return upcomingLiftIdx(data, r.entry, count);
  const all = sessionsOf(r.entry), from = isYear(r.entry) ? Math.max(-1, ...passedIdx(data, r.entry)) + 1 : r.idx;
  return Array.from({ length: Math.min(count, all.length - from) }, (_, i) => from + i);
}

const planOf = (data, r, idx) => (r.kind === 'full' ? sessionPrescription(data, r.entry, idx) : r.kind === 'lift' ? liftPrescription(data, r.entry, idx) : null);

// Running programs with their next sessions:
// [{ r, held, note, items: [{ idx, where, exercises: [{ name, title }], skips, next: { where, iso } }] }].
// skips: the open sessions left out when this one is done (a full program goes
// strictly in order, a lift program keeps the other days of the same week);
// next: what comes after it and on which planned day (iso null: none planned).
export function sessionChoices(data, w, now = new Date()) {
  return runningPrograms(data, now).filter(r => r.kind !== 'bench').map(r => {
    const n = r.kind === 'full' ? nextFullSession(data, now) : nextLiftSession(data, r.lift, now);
    const list = openIdx(data, r, COUNT + 1);
    const days = liftDays(data, r.lift), until = isoDate(addDays(now, 20));
    const items = list.slice(0, COUNT).map((idx, i) => {
      const p = planOf(data, r, idx);
      // Leaving out a day by choice is not a skipped session.
      const skips = r.kind === 'lift' ? leftOut(r.entry, idx, list.slice(0, i)) : list.slice(0, i).filter(x => !(n.sessions && n.sessions[x].optional));
      const after = list.find(x => (r.kind === 'lift' ? x !== idx && !skips.includes(x) : x > idx && !(n.sessions && n.sessions[x].optional)));
      // As if this session was done today.
      const one = n.sessions && n.sessions[idx].optional ? 0 : 1;
      const [day] = after == null ? [] : placeSessions({ ...n, thisWeek: n.thisWeek + one, last: isoDate(now), ...(n.sessions ? { on: { ...n.on, [n.sessions[idx].day]: isoDate(now) } } : {}), count: n.count + 1 }, days, r.kind === 'full' ? n.prog.days : n.prog.perWeek, [after], now, until);
      return {
        idx, where: sessionWhere(r, idx), exercises: p ? p.exercises.map(e => ({ name: e.name, title: e.title || '' })) : [],
        skips, next: after == null ? null : { where: sessionWhere(r, after), iso: day ? day.iso : null }
      };
    });
    return { r, held: heldIdx(w, r), note: n.blocked || '', items };
  });
}

// Puts session idx of program r first in workout w. Another session of the same
// program that w held goes away, except for exercises already begun.
export function addSession(data, w, r, idx, skips = [], uid = () => String(Date.now())) {
  const held = heldIdx(w, r);
  if (held === idx) return false;
  if (held != null) {
    const p = planOf(data, r, held);
    const old = p ? p.exercises : [];
    w.exercises = w.exercises.filter(e => !untouched(e) || !old.some(o => same(o.name, e.name)));
  }
  if (r.kind === 'full') {
    const fw = workoutForSession(data, { prog: { name: r.name }, active: r.entry, idx, sess: sessionsOf(r.entry)[idx] }, uid);
    w.programSession = fw.programSession;
    placeFirst(w, fw.exercises);
    return true;
  }
  const s = { lift: r.lift, id: r.entry.id, idx, ...(skips.length ? { skips } : {}) };
  w.liftSessions = [...(w.liftSessions || []).filter(x => x.lift !== r.lift), s];
  placeFirst(w, liftWorkoutExercises(data, [s]));
  return true;
}

// ---- a session done earlier and not written down then ---------------------------------

// Which one it may have been: only a lift program lets the days change places.
export const openSessions = (data, r) => (r.kind === 'lift' ? openIdx(data, r, COUNT) : isYear(r.entry) ? [...new Set([r.idx, openIdx(data, r, 1)[0]])] : [r.idx]).map(idx => ({ idx, where: sessionWhere(r, idx) }));

// The workout for it as the editor wants it: the program's working sets with
// their numbers; what the program leaves open (reps of an AMAP set, weights of
// accessories) stays empty.
export function pastWorkout(data, r, idx, iso, uid) {
  const bench = r.kind === 'bench' ? benchSessionPlan(data, r.entry, idx) : null;
  const p = bench ? { exercises: [{ name: 'Bench Press', muscle: 'Chest', rows: bench.rows }] } : planOf(data, r, idx);
  return {
    id: uid(), dateISO: iso, name: r.kind === 'full' ? r.name : r.name.split(' · ')[0], durationMin: 60,
    exercises: (p ? p.exercises : []).map(e => ({
      name: e.name, muscle: e.muscle,
      sets: e.rows.filter(x => x.working).map(x => ({ kg: x.kg == null ? '' : fmtKg(x.kg), reps: x.kg == null || x.confirm || x.amrap || !(Number(x.reps) > 0) ? '' : String(Number(x.reps)), done: true }))
    }))
  };
}

// Saves it as session idx of program r; false when nothing in it is from the
// program. The workout in progress stays as it is.
export function savePast(data, saved, r, idx) {
  const running = data.activeWorkout;
  const w = r.kind === 'full' ? { programSession: { id: r.entry.id, idx } } : r.kind === 'lift' ? { liftSessions: [{ lift: r.lift, id: r.entry.id, idx }] } : {};
  commitWorkout(data, w, saved, [r.key]);
  data.activeWorkout = running;
  const counts = () => !!saved.program || saved.exercises.some(e => e.program || e.liftProgram);
  // The bench experiment counts nothing by itself in a week that is already full.
  if (r.kind === 'bench' && !counts()) {
    linkWorkout(data, saved, r, idx);
    if (counts() && isLastSession(r)) closeProgram(data, fromIso(saved.dateISO));
  }
  return counts();
}

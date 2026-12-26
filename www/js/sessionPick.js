// Any open session of a running program in the workout in progress, whatever the
// weekly plan says: on another day, or a later session than the next one.
// (The bench experiment needs none of this: it follows Bench Press by itself.)
import { nextFullSession, workoutForSession, sessionPrescription, sessionsOf } from './programs.js';
import { nextLiftSession, liftPrescription, liftWorkoutExercises, upcomingLiftIdx, leftOut } from './liftPrograms.js';
import { runningPrograms, sessionWhere } from './programAdmin.js';
import { liftDays, placeFirst, placeSessions, untouched } from './weekPlan.js';
import { addDays, isoDate, same } from './util.js';

const COUNT = 6;

// The session of program r that workout w holds now, or null.
function heldIdx(w, r) {
  const s = r.kind === 'full' ? w.programSession : (w.liftSessions || []).find(x => x.id === r.entry.id);
  return s && s.id === r.entry.id ? s.idx : null;
}

function openIdx(data, r, count) {
  if (r.kind === 'lift') return upcomingLiftIdx(data, r.entry, count);
  return Array.from({ length: Math.min(count, sessionsOf(r.entry).length - r.idx) }, (_, i) => r.idx + i);
}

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
      const p = r.kind === 'full' ? sessionPrescription(data, r.entry, idx, now) : liftPrescription(data, r.entry, idx);
      const skips = r.kind === 'lift' ? leftOut(r.entry, idx, list.slice(0, i)) : list.slice(0, i);
      const after = list.find(x => x !== idx && !skips.includes(x));
      // As if this session was done today.
      const [day] = after == null ? [] : placeSessions({ thisWeek: n.thisWeek + 1, blocked: 'Današnji' }, days, r.kind === 'full' ? n.prog.days : n.prog.perWeek, [after], now, until);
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
    const p = r.kind === 'full' ? sessionPrescription(data, r.entry, held) : liftPrescription(data, r.entry, held);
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

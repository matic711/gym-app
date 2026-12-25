// Deleted workouts are kept for a month (data.trash: [{ at, pos, workout }], oldest
// first), so that one can be brought back.
export const TRASH_DAYS = 30;
const KEEP_MS = TRASH_DAYS * 86400000;

export const trashOf = data => (Array.isArray(data.trash) ? data.trash : []);

function setTrash(data, list) {
  if (list.length) data.trash = list; else delete data.trash;
}

export function dropOldTrash(data, now = Date.now()) {
  if (data.trash) setTrash(data, trashOf(data).filter(t => now - t.at < KEEP_MS));
}

export function deleteWorkout(data, id, now = Date.now()) {
  const pos = data.workouts.findIndex(w => w.id === id);
  if (pos < 0) return false;
  const [workout] = data.workouts.splice(pos, 1);
  setTrash(data, [...trashOf(data), { at: now, pos, workout }]);
  return true;
}

export function restoreWorkout(data, id) {
  const t = trashOf(data).find(x => x.workout.id === id);
  if (!t) return null;
  setTrash(data, trashOf(data).filter(x => x !== t));
  const w = t.workout;
  if (data.workouts.some(x => x.id === w.id)) return w;
  // A program session done again in the meantime counts once: the later workout keeps it.
  const taken = (key, tag) => !!tag && data.workouts.some(x => (key === 'full' ? [x.program] : x.exercises.map(e => e[key])).some(y => y && y.id === tag.id && y.idx === tag.idx));
  if (taken('full', w.program)) delete w.program;
  for (const e of w.exercises) for (const key of ['program', 'liftProgram']) if (taken(key, e[key])) delete e[key];
  data.workouts.splice(Math.min(t.pos, data.workouts.length), 0, w);
  return w;
}

export function emptyTrash(data) { setTrash(data, []); }

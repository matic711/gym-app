// Made-up data of someone who trains by programs, made with the app's own
// functions: the workout of each day is built, filled in as suggested and saved.
import { uid, emptyData, defaultSettings, migrate } from '../../www/js/state.js';
import { addDays, isoDate, toNum } from '../../www/js/util.js';
import { LIFT_PROGRAMS, startLiftProgram, stopLiftProgram } from '../../www/js/liftPrograms.js';
import { startFullProgram, stopFullProgram, setOneRm } from '../../www/js/programs.js';
import { acceptPlan, startProgram, stopProgram } from '../../www/js/experiment.js';
import { setLiftDays, weekPlanOf, buildTodayWorkout } from '../../www/js/weekPlan.js';
import { commitWorkout, savedWorkout, programShare, fitRows, planRows, recFor } from '../../www/js/activeWorkout.js';

const keyFor = lift => LIFT_PROGRAMS.find(p => p.lift === lift).key;

export function trainOn(data, now) {
  const w = buildTodayWorkout(data, now, uid);
  if (!w.exercises.length) return null;
  w.startedAt = +now;
  data.activeWorkout = w;
  fitRows(data);
  w.exercises.forEach((ex, i) => {
    const rows = planRows(recFor(data, ex.name));
    ex.sets.forEach((s, k) => {
      const r = rows[k] || {};
      s.kg = String(r.kg ?? 40 + 5 * i);
      s.reps = String(toNum(r.reps) || 8);
      s.done = true;
      s.doneAt = +now + (i * 10 + k * 3 + 1) * 60000;
      if (k === 1) s.rpe = 8;
    });
  });
  if (w.exercises.length > 2) w.exercises[1].note = 'ožji prijem';
  const saved = savedWorkout(w, () => true, +now + 70 * 60000);
  commitWorkout(data, w, saved, programShare(data, w, saved).map(p => p.key));
  return saved;
}

// `weeks` of training that end on `end`.
export function person(weeks = 10, end = new Date(2026, 11, 20, 18)) {
  const data = { ...emptyData(), settings: defaultSettings(), meta: { englishExerciseNames: true } }; // an app in use, long past the intro
  data.templates = [
    { id: uid(), name: 'Zgornji del', summary: 'prsa, hrbet', exercises: [{ name: 'Incline Bench Press', muscle: 'Chest', sets: 3 }, { name: 'Barbell Row', muscle: 'Back', sets: 4 }, { name: 'Lateral Raise', muscle: 'Shoulders', sets: 3 }] },
    { id: uid(), name: 'Noge', summary: '', exercises: [{ name: 'Leg Press', muscle: 'Quads', sets: 3 }, { name: 'Standing Calf Raise', muscle: 'Calves' }] }
  ];
  const start = addDays(end, -weeks * 7);
  for (const [l, kg] of [['bench', 100], ['squat', 140], ['deadlift', 170], ['ohp', 62.5]]) setOneRm(data, l, kg);
  startLiftProgram(data, keyFor('deadlift'), 170, { stance: 'conv' }, start);
  startLiftProgram(data, keyFor('ohp'), 62.5, {}, start);
  acceptPlan(data, start);
  startProgram(data, 'sheiko', 100, start, { weeks: 6, planIdx: 0 });
  weekPlanOf(data).days[0].templateId = data.templates[0].id;
  weekPlanOf(data).days[2].templateId = data.templates[1].id;
  setLiftDays(data, 'deadlift', [2, 5]);
  setLiftDays(data, 'ohp', [0, 3]);
  setLiftDays(data, 'bench', [1, 4]);
  for (let i = 0; i <= weeks * 7; i++) {
    const day = addDays(start, i), iso = isoDate(day);
    data.wellness[iso] = { weight: 82 + (i % 5) / 10, bed: '23:15', wake: '07:05', quality: 1 + (i % 5), mood: i % 5, energy: 3 + (i % 6), stress: 2 + (i % 4), note: i % 9 ? '' : 'dobro spal(a)' };
    if (i % 11 === 4) { delete data.wellness[iso]; data.wellnessSkips = { ...data.wellnessSkips, [iso]: { reason: 'Ni časa', at: +day } }; }
    if (i === 21) stopLiftProgram(data, 'ohp', day);
    if (i === 22) startFullProgram(data, 'gzclp', { bench: 100, squat: 140, deadlift: 170, ohp: 62.5 }, day);
    if (i === 23) stopFullProgram(data, day);
    if (i === 50) stopProgram(data, day);
    if (i === 51) startProgram(data, 'gzclp', 102.5, day, { weeks: 6, planIdx: 1 });
    trainOn(data, day);
  }
  data.settings.userName = 'Test';
  data.settings.nutritionGoals = { kcal: 2800, protein: 160 };
  data.nutrition = {
    log: { [isoDate(end)]: [{ id: uid(), name: 'Skyr', brand: 'Primer', code: '123', per100: { kcal: 63, protein: 11, carbs: 4, fat: 0.2 }, servingG: 150, grams: 150, meal: 'breakfast', productKey: 'code:123' }] },
    products: { 'code:123': { key: 'code:123', name: 'Skyr', brand: 'Primer', code: '123', per100: { kcal: 63, protein: 11, carbs: 4, fat: 0.2 }, servingG: 150, source: 'off' } }
  };
  data.photos = [{ id: 'fa1', dateISO: isoDate(start), pose: 'front', w: 900, h: 1200, at: +start }, { id: 'fa2', dateISO: isoDate(end), pose: 'side', w: 900, h: 1200, at: +end }];
  return migrate(data);
}
export const copy = o => JSON.parse(JSON.stringify(o));

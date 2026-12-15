// Weekly plan: for every weekday a template (e.g. Pull) and the program
// sessions of single lifts (deadlift program, bench experiment). "Danes" on
// Domov builds today's workout from it: program lifts first, then the template.
import { dowMon } from './util.js';
import { LIFTS } from './programs.js';
import { liftProgramsOf, liftProgramByKey, nextLiftSession, liftWorkoutExercises } from './liftPrograms.js';
import { experimentOf, nextSession as nextBenchSession } from './experiment.js';

export const DAY_NAMES = ['Ponedeljek', 'Torek', 'Sreda', 'Četrtek', 'Petek', 'Sobota', 'Nedelja'];
export const DAY_SHORT = ['Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob', 'Ned'];
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

export function weekPlanOf(data) {
  if (!data.weekPlan || !Array.isArray(data.weekPlan.days) || data.weekPlan.days.length !== 7) {
    data.weekPlan = { days: Array.from({ length: 7 }, () => ({ templateId: null, lifts: [] })) };
  }
  return data.weekPlan;
}

export function planConfigured(data) {
  return weekPlanOf(data).days.some(d => d.templateId || d.lifts.length);
}

// Lifts that can be put on days: running lift programs and the bench experiment
// (bench has one slot: a bench lift program and the experiment never run together).
export function plannableLifts(data) {
  const out = [];
  for (const e of Object.values(liftProgramsOf(data).active)) {
    const p = e && liftProgramByKey(e.key);
    if (p) out.push({ lift: e.lift, label: `${LIFTS[e.lift].label} (${p.short})`, perWeek: p.perWeek });
  }
  if (experimentOf(data).active && !out.some(l => l.lift === 'bench')) out.unshift({ lift: 'bench', label: 'Bench (eksperiment)', perWeek: 2 });
  return out;
}

export function setLiftDays(data, lift, dayIdxs) {
  const plan = weekPlanOf(data);
  plan.days.forEach((d, i) => {
    d.lifts = d.lifts.filter(l => l !== lift);
    if (dayIdxs.includes(i)) d.lifts.push(lift);
  });
}

export function liftDays(data, lift) {
  return weekPlanOf(data).days.map((d, i) => (d.lifts.includes(lift) ? i : -1)).filter(i => i >= 0);
}

// What today holds: { dayName, tpl, parts: [{ lift, kind, n, blocked }], rest }.
export function todayPlan(data, now = new Date()) {
  const i = dowMon(now);
  const day = weekPlanOf(data).days[i];
  const tpl = day.templateId ? data.templates.find(t => t.id === day.templateId) || null : null;
  const parts = [];
  for (const lift of day.lifts) {
    if (lift === 'bench' && !liftProgramsOf(data).active.bench) {
      const n = experimentOf(data).active ? nextBenchSession(data, now) : null;
      if (n) parts.push({ lift, kind: 'bench', n, blocked: n.blocked });
      continue;
    }
    const n = nextLiftSession(data, lift, now);
    if (n) parts.push({ lift, kind: 'lift', n, blocked: n.blocked });
  }
  return { dayIndex: i, dayName: DAY_NAMES[i], tpl, parts, rest: !tpl && !parts.length };
}

// Today's workout: lift program exercises, bench (its program fills it in), then the template.
export function buildTodayWorkout(data, now, uid) {
  const tp = todayPlan(data, now);
  const liftSessions = tp.parts.filter(p => p.kind === 'lift' && !p.blocked).map(p => ({ lift: p.lift, id: p.n.entry.id, idx: p.n.idx }));
  const exercises = liftWorkoutExercises(data, liftSessions);
  if (tp.parts.some(p => p.kind === 'bench' && !p.blocked) && !exercises.some(e => same(e.name, 'Bench Press'))) {
    exercises.unshift({ name: 'Bench Press', muscle: 'Chest', sets: [{ kg: '', reps: '', done: false }] });
  }
  for (const ex of tp.tpl ? tp.tpl.exercises : []) {
    if (!exercises.some(e => same(e.name, ex.name))) exercises.push({ name: ex.name, muscle: ex.muscle, sets: [0, 1, 2].map(() => ({ kg: '', reps: '', done: false })) });
  }
  const names = [tp.tpl ? tp.tpl.name : null, ...tp.parts.filter(p => !p.blocked).map(p => (p.kind === 'bench' ? 'bench' : LIFTS[p.lift].label.toLowerCase()))].filter(Boolean);
  return { id: uid(), name: names.join(' + ') || 'Trening', startedAt: Date.now(), exercises, liftSessions };
}

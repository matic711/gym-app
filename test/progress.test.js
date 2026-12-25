import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { formReport, sessionPerformances, exerciseSessions } from '../www/js/analysis.js';
import { LIFT_PROGRAMS, startLiftProgram, nextLiftSession, liftPrescription, tagLiftWorkout, liftProgramsOf } from '../www/js/liftPrograms.js';
import { getOneRm } from '../www/js/programs.js';
import { statsChanged } from '../www/js/stats.js';
import { addDays, isoDate } from '../www/js/util.js';

const MON = new Date(2026, 0, 5, 18);
const fresh = (kg = () => 85) => {
  const d = migrate(emptyData());
  d.settings.goalPerWeek = 0;
  for (let i = 0; i < 300; i++) d.wellness[isoDate(addDays(MON, i))] = { weight: kg(i), bed: '23:00', wake: '07:00', quality: 4, mood: 3, energy: 7, stress: 3 };
  return d;
};
const add = (d, day, name, sets) => { const w = { id: 'w' + day + name, dateISO: isoDate(addDays(MON, day)), name: 'x', durationMin: 60, exercises: [{ name, muscle: '', sets: sets.map(([kg, reps]) => ({ kg, reps, done: true })) }] }; d.workouts.push(w); return w; };
const verdict = (d, day) => { statsChanged(); return formReport(d, addDays(MON, day)).items[0]; };

test('en lažji teden po stalnem napredku ni nazadovanje', () => {
  const d = fresh();
  for (let i = 0; i < 11; i++) add(d, i * 7, 'Deadlift', [[160 + i * 2.5, 5]]);
  add(d, 77, 'Deadlift', [[140, 5]]);
  assert.equal(verdict(d, 78).title, 'Napreduješ');
});

test('trening na dva tedna: lažji trening ni nazadovanje', () => {
  const d = fresh();
  for (let i = 0; i < 7; i++) add(d, i * 14, 'Deadlift', [[160 + i * 5, 5]]);
  add(d, 98, 'Deadlift', [[150, 5]]);
  assert.equal(verdict(d, 99).title, 'Napreduješ');
});

test('pravo nazadovanje, stagnacija in hujšanje se še vedno pokažejo', () => {
  const lifts = f => { const d = fresh(); for (let i = 0; i < 16; i++) for (const n of ['Squat', 'Bench Press']) add(d, i * 3.5 | 0, n, [[f(i), 5]]); return d; };
  assert.equal(verdict(lifts(i => (i < 8 ? 100 : 92.5)), 55).title, 'Nazaduješ');
  assert.equal(verdict(lifts(() => 100), 55).title, 'Stagnacija');
  const cut = lifts(i => (i < 8 ? 100 : 96));
  for (let i = 0; i < 60; i++) cut.wellness[isoDate(addDays(MON, i))].weight = i < 28 ? 90 : 86;
  assert.equal(verdict(cut, 55).title, 'Moč pada zaradi nižje teže');
});

test('premalo podatkov ali drugačno število ponovitev: brez sodbe', () => {
  const one = fresh();
  for (const day of [0, 7, 14, 21]) add(one, day, 'Squat', [[100, 5]]);
  add(one, 40, 'Squat', [[60, 5]]);
  assert.equal(verdict(one, 50).title, 'Premalo podatkov za trend');
  const block = fresh();
  for (const day of [0, 7, 14, 21]) add(block, day, 'Squat', [[140, 1]]);
  for (const day of [28, 35, 42, 49]) add(block, day, 'Squat', [[90, 10]]);
  assert.equal(verdict(block, 50).title, 'Premalo podatkov za trend');
});

test('nov stroj pri eni vaji ne odloči o vsem', () => {
  const d = fresh();
  for (let i = 0; i < 8; i++) {
    for (const [n, kg] of [['Squat', 100 + i], ['Bench Press', 80 + i], ['Barbell Row', 70 + i], ['Leg Press', i < 4 ? 200 : 100]]) add(d, i * 7, n, [[kg, 6]]);
  }
  assert.notEqual(verdict(d, 50).title, 'Nazaduješ');
});

// Everyone who does what the program says and gets a higher max from it.
const DAYS = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
test('programi, ki dvignejo 1RM: skoraj nikoli »Nazaduješ« ali »Stagnacija«', () => {
  const start = { bench: 110, squat: 140, deadlift: 170, ohp: 65 }, count = { weeks: 0, bad: 0, warn: 0, good: 0 };
  let planned = 0;
  for (const prog of LIFT_PROGRAMS) {
    const d = fresh();
    startLiftProgram(d, prog.key, start[prog.lift], prog.stance ? { stance: 'conv' } : {}, MON);
    const entry = liftProgramsOf(d).active[prog.lift], seen = { weeks: 0, bad: 0, warn: 0, good: 0, info: 0 };
    for (let week = 0; week < 16; week++) {
      for (const dd of DAYS[prog.perWeek]) {
        const day = addDays(MON, week * 7 + dd), n = nextLiftSession(d, prog.lift, day);
        if (!n || n.blocked) continue;
        const pr = liftPrescription(d, entry, n.idx);
        const w = { id: isoDate(day), dateISO: isoDate(day), name: 'x', durationMin: 60, liftSessions: [{ lift: prog.lift, id: entry.id, idx: n.idx }],
          exercises: pr.exercises.map(e => ({ name: e.name, muscle: '', sets: e.rows.filter(r => !(/poskus/.test(r.label || '') && r.kg > pr.max * 1.031)).map(r => ({ kg: r.kg ?? 50, reps: (Number(r.reps) || 5) + (r.confirm && r.label === 'AMAP' ? 1 : 0), done: true, ...(r.working ? {} : { warm: true }) })) })) };
        d.workouts.push(w); statsChanged(); tagLiftWorkout(d, w, w.liftSessions);
      }
      const it = verdict(d, week * 7 + 6);
      if (it.title.startsWith('Premalo')) continue;
      seen.weeks++; seen[it.level]++;
      if (it.title === 'Po programu') planned++;
    }
    if (getOneRm(d, prog.lift) > start[prog.lift]) for (const k in count) count[k] += seen[k];
  }
  assert.ok(count.weeks > 400, `${count.weeks}`);
  assert.ok(count.bad / count.weeks < 0.01 && count.warn / count.weeks < 0.04, JSON.stringify(count));
  assert.ok(count.good > count.warn * 5 && planned > 0, JSON.stringify(count));
});

test('trening s predpisano težo ne dobi ocene forme', () => {
  const d = fresh(), prog = LIFT_PROGRAMS.find(p => p.key === 'gillingham-dl' || p.key === 'lv-gillingham-dl');
  startLiftProgram(d, prog.key, 170, {}, MON);
  const entry = liftProgramsOf(d).active.deadlift;
  for (let i = 0; i < 8; i++) {
    const day = i * 7, n = nextLiftSession(d, 'deadlift', addDays(MON, day)), pr = liftPrescription(d, entry, n.idx);
    const w = { ...add(d, day, 'x', []), exercises: pr.exercises.map(e => ({ name: e.name, muscle: '', sets: e.rows.map(r => ({ kg: r.kg ?? 50, reps: Number(r.reps) || 5, done: true, ...(r.working ? {} : { warm: true }) })) })) };
    d.workouts[d.workouts.length - 1] = w;
    tagLiftWorkout(d, w, [{ lift: 'deadlift', id: entry.id, idx: n.idx }]);
  }
  statsChanged();
  assert.ok(exerciseSessions(d).get('deadlift').every(s => s.effort === 'planned'));
  assert.equal(sessionPerformances(d).filter(p => exerciseSessions(d).get('deadlift').some(s => s.dateISO === p.dateISO && p.perf !== 0)).length, 0);
});

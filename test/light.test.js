import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { LIFT_PROGRAMS, startLiftProgram, liftProgramsOf, liftPrescription } from '../www/js/liftPrograms.js';
import { FULL_PROGRAMS, CORE, startFullProgram, nextFullSession, sessionPrescription, sessionsOf, fullProgramLifts, programsOf, programResult, tagFullWorkout } from '../www/js/programs.js';
import { PROGRAMS, startProgram, experimentOf, sessionsFor, sessionPlan } from '../www/js/experiment.js';
import { tooLightNote } from '../www/js/components/oneRm.js';
import { statsChanged } from '../www/js/stats.js';
import { addDays, isoDate } from '../www/js/util.js';

const MON = new Date(2026, 0, 5, 18);
const fresh = () => migrate(emptyData());
const week1 = (key, kg) => { const d = fresh(); startLiftProgram(d, key, kg, {}, MON); return liftPrescription(d, liftProgramsOf(d).active.bench, 0).exercises[0].rows.find(r => r.working).kg; };

test('stalni odbitek: ne pod palico in nikoli negativno', () => {
  const warman = LIFT_PROGRAMS.find(p => p.key.endsWith('warman')).key;
  assert.equal(week1(warman, 25), 12.5);
  assert.equal(week1(warman, 40), 20);
  assert.equal(week1(warman, 50), 20);
  assert.equal(week1(warman, 110), 70); // as before
});

test('pri lahkih maksih noben program ne predpiše negativne teže', () => {
  const ok = (rows, max, what) => { for (const r of rows) if (r.kg != null) assert.ok(r.kg >= 0 && Number.isFinite(r.kg), `${what}: ${r.kg} kg pri ${max} kg`); };
  for (const kg of [10, 25, 40]) {
    for (const p of LIFT_PROGRAMS) {
      const d = fresh();
      startLiftProgram(d, p.key, kg, {}, MON);
      p.build().forEach((_, i) => liftPrescription(d, liftProgramsOf(d).active[p.lift], i).exercises.forEach(e => ok(e.rows, kg, `${p.key} ${i}`)));
    }
    for (const p of PROGRAMS) {
      const d = fresh();
      startProgram(d, p.key, kg, MON);
      const a = experimentOf(d).active;
      sessionsFor(a).forEach((_, i) => ok(sessionPlan(d, a, i).rows, kg, `${p.key} ${i}`));
    }
  }
});

test('opozorilo pri prelahkem 1RM', () => {
  const warman = LIFT_PROGRAMS.find(p => p.key.endsWith('warman')).key;
  assert.match(tooLightNote('lift', warman, 'bench', 25), /pri 1RM 25 kg .* prazne palice \(20 kg\).* od približno \d+ kg naprej/);
  assert.equal(tooLightNote('lift', warman, 'bench', 110), '');
  assert.equal(tooLightNote('lift', warman, 'bench', null), '');
  assert.match(tooLightNote('bench', 'sheiko', 'bench', 20), /primeren od približno \d+ kg/);
  assert.match(tooLightNote('lift', LIFT_PROGRAMS.find(p => p.key.endsWith('mag-ort')).key, 'deadlift', 40), /najtežja serija/);
  assert.equal(tooLightNote('bench', 'sheiko', 'bench', 100), '');
  for (const p of FULL_PROGRAMS) for (const l of fullProgramLifts(p.key)) assert.equal(typeof tooLightNote('full', p.key, l, 30), 'string');
});

test('celoten program teče z 1RM samo tistih dvigov, ki jih trenira', () => {
  for (const p of FULL_PROGRAMS.filter(p => fullProgramLifts(p.key).length < CORE.length)) {
    const d = fresh(), lifts = fullProgramLifts(p.key);
    startFullProgram(d, p.key, Object.fromEntries(lifts.map(l => [l, 30])), MON);
    const entry = programsOf(d).active, per = p.days;
    sessionsOf(entry).forEach((_, i) => {
      const day = addDays(MON, Math.floor(i / per) * 7 + (i % per)), pr = sessionPrescription(d, entry, i, day);
      const w = { id: 'w' + i, dateISO: isoDate(day), name: 'x', durationMin: 60, exercises: pr.exercises.map(e => ({ name: e.name, muscle: '', sets: e.rows.map(r => ({ kg: r.kg ?? 20, reps: Number(r.reps) || 5, done: true, ...(r.working ? {} : { warm: true }) })) })) };
      d.workouts.push(w); statsChanged(); tagFullWorkout(d, w, { id: entry.id, idx: i }, day);
    });
    assert.equal(nextFullSession(d), null, p.key);
    assert.doesNotThrow(() => programResult(d, programsOf(d).history[0]), p.key);
  }
});

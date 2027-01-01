// The preview of a program shows what the app would really plan after "Začni".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewProgram } from '../www/js/programPreview.js';
import { emptyData, migrate } from '../www/js/state.js';
import { FULL_PROGRAMS, CORE, startFullProgram, startYearProgram, fullProgramByKey, stopFullProgram } from '../www/js/programs.js';
import { LIFT_PROGRAMS, startLiftProgram, stopLiftProgram, activeLiftPrograms } from '../www/js/liftPrograms.js';
import { stopProgram } from '../www/js/experiment.js';
import { planAhead, setLiftDays, DAY_SHORT } from '../www/js/weekPlan.js';
import { YEAR_KEY, YEAR_LIFTS, SUGGESTED_DAYS } from '../www/js/yearState.js';
import { addDays, isoDate } from '../www/js/util.js';
import { person } from './support/person.js';

const now = new Date(2026, 11, 31, 18), rm = { bench: 100, squat: 140, deadlift: 170, ohp: 62.5 };
const DAYS = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
// Someone with a log, so that the accessories have a history, and no program running.
const free = (() => {
  const d = person(6, new Date(2026, 11, 30, 18));
  stopFullProgram(d, now); stopProgram(d, now);
  for (const e of activeLiftPrograms(d)) stopLiftProgram(d, e.lift, now);
  for (const l of ['full', ...CORE]) setLiftDays(d, l, []);
  return JSON.stringify(d);
})();
const planned = (d, slot, until) => planAhead(d, now, until).flatMap(x => x.items.filter(i => i.lift === slot).map(i => ({ iso: x.iso, test: i.test, exercises: i.exercises })));
const shown = p => p.sessions.filter(s => s.iso).map(s => ({ iso: s.iso, test: s.test, exercises: p.exercises(s.idx) }));

test('celotni programi: isti dnevi, vaje in teže kot po začetku', () => {
  for (const prog of FULL_PROGRAMS.filter(x => !x.year)) {
    const data = JSON.parse(free), real = JSON.parse(free), days = DAYS[prog.days];
    const p = previewProgram(data, 'full', prog.key, { oneRm: rm, days }, now);
    assert.equal(JSON.stringify(data), free, `${prog.key}: podatki so nespremenjeni`);
    startFullProgram(real, prog.key, rm, now); setLiftDays(real, 'full', days);
    const a = shown(p), b = planned(real, 'full', p.endISO);
    assert.equal(a.length, p.sessions.length, `${prog.key}: vsak trening ima datum`);
    assert.deepEqual(a.map(s => [s.iso, s.test, s.exercises.map(e => e.name)]), b.map(s => [s.iso, s.test, s.exercises.map(e => e.name)]), prog.key);
    const same = a.flatMap((s, i) => s.exercises.map((e, k) => e.title === b[i].exercises[k].title));
    if (!p.byResults) assert.ok(same.every(Boolean), prog.key);
    assert.ok(a[0].exercises.every((e, k) => e.title === b[0].exercises[k].title), `${prog.key}: prvi trening`);
    assert.ok(p.sessions.every(s => p.exercises(s.idx).every(e => e.title && !/NaN|undefined|null/.test(e.title))), prog.key);
  }
});

test('programi po dvigih: ponavljajo se eno leto', () => {
  for (const prog of LIFT_PROGRAMS) {
    const data = JSON.parse(free), real = JSON.parse(free), days = DAYS[prog.perWeek], opts = prog.stance ? { stance: 'sumo' } : {};
    const p = previewProgram(data, 'lift', prog.key, { oneRm: rm, days, firstDay: prog.perWeek > 1 ? 2 : 1, ...opts }, now);
    assert.equal(JSON.stringify(data), free);
    startLiftProgram(real, prog.key, rm[prog.lift], { firstDay: prog.perWeek > 1 ? 2 : 1, ...opts }, now); setLiftDays(real, prog.lift, days);
    const last = isoDate(addDays(now, 363)), a = shown(p), b = planned(real, prog.lift, last).slice(0, a.length);
    assert.ok(p.endISO > isoDate(addDays(now, 350)) && p.endISO <= last, `${prog.key}: ${p.endISO}`);
    assert.deepEqual(a.slice(0, b.length), b, prog.key);
    assert.ok(b.length >= Math.min(a.length, 100), prog.key);
  }
});

test('enoletni program: vseh 48 tednov po fazah', () => {
  const data = JSON.parse(free), real = JSON.parse(free), oneRm = { bench: 100, deadlift: 170, ohp: 62.5, hack: 120 }, goalKg = { bench: 115, deadlift: 200, ohp: 70, hack: 150 }, startISO = '2027-01-18', days = SUGGESTED_DAYS, homeRack = true;
  const p = previewProgram(data, 'full', YEAR_KEY, { oneRm, goalKg, startISO, days, homeRack }, now);
  assert.equal(JSON.stringify(data), free);
  assert.deepEqual(p.groups.map(g => g.weeks.length), [12, 12, 12, 12]);
  assert.equal(p.startISO, startISO);
  startYearProgram(real, { maxes: oneRm, goalKg, startISO, homeRack }, now); setLiftDays(real, 'full', days);
  const a = shown(p), b = planned(real, 'full', p.endISO);
  assert.deepEqual(a.map(s => [s.iso, s.test]), b.map(s => [s.iso, s.test]));
  assert.equal(a.length, 48 * 5 - 4, 'v 12. tednu dneva za hrbet ni');
  const main = s => s.exercises.filter(e => /bench press|deadlift|overhead press|hack/i.test(e.name) && !/romanian|incline|close/i.test(e.name)).map(e => `${e.name} ${e.title}`);
  assert.deepEqual(a.map(main), b.map(main));
  assert.ok(p.sessions.every(s => s.iso), 'vsak trening ima datum');
  assert.match(p.sessions[0].name, /· doma$/);
  // Brez racka je lažji bench v fitnesu; dokler ni odgovora, je prikazan program, kot je napisan.
  const names = o => { const x = previewProgram(data, 'full', YEAR_KEY, { oneRm, goalKg, startISO, days, ...o }, now); return [0, 4].map(i => x.exercises(i).some(e => /Close-grip Bench/.test(e.name))); };
  assert.deepEqual([names({ homeRack: true }), names({ homeRack: false }), names({})], [[true, false], [false, true], [true, false]]);
});

test('brez maksa ni izmišljenih tež', () => {
  const d = migrate(emptyData());
  for (const prog of FULL_PROGRAMS) {
    const p = previewProgram(d, 'full', prog.key, { oneRm: {}, days: DAYS[prog.days] }, now);
    assert.deepEqual(p.maxes, []);
    for (const s of p.sessions) for (const e of p.exercises(s.idx)) assert.ok(e.title && !/[1-9]\d* kg|NaN|undefined/.test(e.title), `${prog.key} ${s.idx} ${e.name}: ${e.title}`);
  }
  for (const prog of LIFT_PROGRAMS) {
    const p = previewProgram(d, 'lift', prog.key, { oneRm: {}, days: DAYS[prog.perWeek] }, now);
    assert.equal(p.missing[0].lift, prog.lift);
    for (const s of p.sessions.slice(0, 40)) for (const e of p.exercises(s.idx)) assert.ok(e.title && !/[1-9]\d* kg|NaN|undefined/.test(e.title), `${prog.key} ${s.idx} ${e.name}: ${e.title}`);
  }
});

test('brez izbranih dni so treningi brez datumov', () => {
  const d = migrate(emptyData());
  const full = previewProgram(d, 'full', 'bbb', { oneRm: rm, days: [] }, now), lift = previewProgram(d, 'lift', LIFT_PROGRAMS[0].key, { oneRm: rm, days: [] }, now);
  assert.ok(full.sessions.length && !full.startISO && lift.sessions.length === LIFT_PROGRAMS[0].perWeek * 52 && !lift.endISO);
  assert.equal(full.groups[0].weeks.length, fullProgramByKey('bbb').weeks);
});

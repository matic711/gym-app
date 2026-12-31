// Programs compared with their spreadsheets: rows that were copied wrong once,
// and what the app says where it follows another edition of a program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { FULL_PROGRAMS } from '../www/js/programs.js';
import { liftProgramByKey, startLiftProgram, liftProgramsOf, liftPrescription } from '../www/js/liftPrograms.js';
import { previewProgram } from '../www/js/programPreview.js';
import { FULL_VAULT } from '../www/js/fullProgramsVault.js';
import { parseLines } from '../www/js/liftDsl.js';
import { rowsTitle } from '../www/js/programEngine.js';
import { fmtKg } from '../www/js/util.js';

const now = new Date(2027, 0, 3, 18), oneRm = { bench: 100, squat: 140, deadlift: 170, ohp: 60 };
const vault = key => { const p = FULL_VAULT.find(x => x.key === key); return parseLines(p.text, p.notes); };
const lift = key => liftProgramByKey(key).build();
const day = (S, wd) => S.find(s => `${s.week}.${s.day}` === wd);
const ex = (S, wd, name = 'main') => day(S, wd).ex.find(e => e.n === name);
const row = r => {
  const w = r.w;
  const pct = typeof w === 'number' ? w : w && w.pct ? `${w.pct}${w.add ? `+${w.add}` : ''}${w.maxAdd ? `m${w.maxAdd}` : ''}` : typeof w === 'string' ? w : 'x';
  return `${pct}:${r.s}x${r.r}`;
};
const rows = (S, wd, name) => ex(S, wd, name).rows.map(row).join(' ');
// What the person sees: names and titles of one session of a program started today.
const shown = (kind, key, wd) => {
  const p = previewProgram(migrate(emptyData()), kind, key, { oneRm, days: [] }, now);
  const S = kind === 'full' ? FULL_PROGRAMS.find(x => x.key === key).build() : lift(key);
  return p.exercises(S.findIndex(s => `${s.week}.${s.day}` === wd));
};
// The first exercise of a session with its explanation.
const told = (key, wd) => {
  const d = migrate(emptyData()), p = liftProgramByKey(key);
  startLiftProgram(d, key, oneRm[p.lift], {}, now);
  return liftPrescription(d, liftProgramsOf(d).active[p.lift], lift(key).findIndex(s => `${s.week}.${s.day}` === wd)).exercises[0];
};
const title = (kind, key, wd, name) => shown(kind, key, wd).find(e => e.name === name)?.title;

test('10-tedenski powerbuilding: razbremenitev je 60 % na vseh štirih dvigih', () => {
  const S = vault('pb10');
  assert.equal(rows(S, '10.1', 'Squat'), '60:3x5');
  assert.equal(rows(S, '10.1', 'Bench Press'), '60:3x5');
  assert.equal(rows(S, '10.2', 'Deadlift'), '60:3x5');
  assert.equal(rows(S, '10.2', 'Overhead Press'), '60:3x5');
  assert.equal(title('full', 'pb10', '10.1', 'Squat'), '3 × 5 @ 75 kg'); // 60 % of 126 (90 % of the 1RM)
});

test('Benching the Monolith: pet serij pri vrhu, kot piše v opisu', () => {
  const S = lift('lv-monolith');
  assert.equal(rows(S, '1.1'), '70:1x5 80:1x5 90:5x5');
  assert.equal(rows(S, '2.1'), '65:1x5 75:1x5 85:5x5');
  assert.equal(rows(S, '3.1'), '75:1x5 85:1x5 95:5x5');
  for (const w of [4, 5, 6]) assert.equal(ex(S, `${w}.1`).rows.at(-1).s, 5);
});

test('Nyman: drugi dan je bench z ozkim prijemom, odstotki od maksa za bench', () => {
  const S = lift('lv-nyman');
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(w => rows(S, `${w}.2`, 'Close-grip Bench Press')), ['82:5x3', '85:5x3', '73:6x3', '82:5x3', '85:5x3', '73:5x3']);
  assert.deepEqual(shown('lift', 'lv-nyman', '1.1').slice(0, 1).map(e => e.name), ['Bench Press']);
  const e = told('lv-nyman', '1.2');
  assert.deepEqual([e.name, e.title], ['Close-grip Bench Press', '5 × 3 @ 80 kg']);
  assert.match(e.desc, /maksa 100 kg/);
});

test('Russian Squats Forever: front squat pri 72 %', () => {
  const S = lift('lv-rsf'), all = S.flatMap(s => s.ex.filter(e => e.n === 'Front Squat'));
  assert.equal(all.length, 9);
  assert.ok(all.every(e => e.rows.every(r => r.w === 72)));
  assert.match(all[0].note, /72 %/);
});

test('Pollack: 6. teden ena serija pri 80 % in dve pri 70 %', () => {
  assert.equal(rows(vault('pollack'), '6.1', 'Pin Squat'), '80:2x1 70:2x2');
});

test('Brogains: 8. teden tri trojke v mrtvem dvigu', () => {
  assert.equal(ex(vault('brogains'), '8.3', 'Deadlift').rows.slice(0, -1).reduce((n, r) => n + r.s * r.r, 0), 9);
  assert.equal(ex(vault('brogains'), '9.3', 'Deadlift').rows.slice(0, -1).reduce((n, r) => n + r.s * r.r, 0), 7);
});

test('6-tedenski power bench: 7. teden iz novega, višjega maksa', () => {
  const S = lift('lv-6wk-power'), m = 7.9; // 15 lb on 95 % of the max
  assert.equal(rows(S, '7.1').replace(/ x:.*/, ''), `45m${m}:1x10 65m${m}:1x5 75m${m}:1x3 85m${m}:1x2`);
  assert.equal(title('lift', 'lv-6wk-power', '7.1', 'Bench Press'), '10 @ 47,5, 5 @ 70, 3 @ 80, 2 @ 90, 1 @ 102,5, 1 @ 107,5 kg');
});

test('Coan-Phillipi: skomigi pri 60–75 % maksa', () => {
  const S = lift('lv-coan-phillipi');
  assert.deepEqual([5, 6, 7, 8, 9].map(w => rows(S, `${w}.1`, 'Shrugs')), ['60:3x8', '65:3x8', '70:3x8', '75:3x8', '75:3x8']);
  assert.equal(title('lift', 'lv-coan-phillipi', '5.1', 'Shrugs'), '3 × 8 @ 100 kg');
});

test('Gene Bell: teže so iz trenutnega maksa', () => {
  const S = lift('lv-gene-bell');
  assert.ok(S.every(s => !s.ex[0].mf || s.ex[0].mf === 1));
  // Doubles and triples before the test stay under the current max.
  for (const s of S) for (const r of s.ex[0].rows) if (typeof r.w === 'number') assert.ok(r.w < 100, `${s.week}: ${r.w}`);
  assert.match(title('lift', 'lv-gene-bell', '10.1', 'Squat'), /2 × 3 @ 135 kg$/); // 96.7 % of 140
  assert.match(title('lift', 'lv-gene-bell', '12.1', 'Squat'), /1 @ 120, 1 @ 132,5, 1 @ 142,5, 1 @ 150 kg$/); // 95.8, 102.5 and 106.7 %
});

test('RTS: triceps v 5. tednu je na dan mrtvega dviga', () => {
  const S = vault('rtsgi');
  assert.ok(!ex(S, '5.1', 'Dips'));
  assert.equal(rows(S, '5.2', 'Dips'), 'feel:3x3');
});

test('Nuckols 3× na teden: 4. teden ponudi tudi nov 1RM', () => {
  for (const k of ['nuckols-bench-3x-int-med', 'nuckols-ohp-3x-int-med']) assert.match(told(k, '4.3').desc, /nov 1RM/);
});

test('opis pove, kje program odstopa od znane izdaje', () => {
  const desc = Object.fromEntries(FULL_PROGRAMS.map(p => [p.key, p.desc]));
  assert.match(desc.bbb, /razbremenitev[^.]*brez 5 × 10/i);
  assert.match(desc.bbb, /60 %/);
  assert.match(desc.gzclp, /1,25 kg/);
  assert.match(desc.gzclp, /85 %/);
  assert.match(desc.texas, /power clean/i);
  assert.match(desc.cbb16, /pred tekmo/);
  assert.match(desc.madcow, /5RM[^.]*iz 1RM/);
  assert.match(desc.monolith, /izdaj/);
  assert.match(liftProgramByKey('lv-smolov-jr-b').desc, /izdaj/);
  assert.match(liftProgramByKey('lv-pyramid-4').desc, /3 × 12/);
});

test('naslov serij: lastna teža ni 0 kg', () => {
  const r = (kg, reps, label = '') => ({ kg, reps, label, working: true });
  assert.equal(rowsTitle([r(80, 5), r(80, 5), r(0, 8, 'AMAP'), r(0, 8, 'AMAP')]), '2 × 5 @ 80 kg, 2 × AMAP z lastno težo');
  assert.equal(rowsTitle([r(null, 5, '5RM'), r(0, 8, 'AMAP'), r(0, 8, 'AMAP')]), '5RM, 2 × AMAP z lastno težo');
  assert.equal(rowsTitle([r(100, 5), r(null, 5, '5RM')]), '5 @ 100 kg, 5RM');
  assert.equal(rowsTitle([r(100, 5), r(90, 5)]), `5 @ 100, 5 @ ${fmtKg(90)} kg`);
  assert.equal(rowsTitle([r(0, 8), r(0, 8)]), '2 × 8 · lastna teža');
  assert.equal(title('full', 'pollack', '1.3', 'Pull-ups'), '5RM, 2 × AMAP z lastno težo');
  for (const p of FULL_PROGRAMS.filter(x => !x.year)) {
    const v = previewProgram(migrate(emptyData()), 'full', p.key, { oneRm, days: [] }, now);
    for (const s of v.sessions) for (const e of v.exercises(s.idx)) assert.doesNotMatch(e.title, /@ 0/, `${p.key} ${s.idx} ${e.name}`);
  }
});

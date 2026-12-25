import { test } from 'node:test';
import assert from 'node:assert/strict';
import { person } from './support/person.js';
import { emptyData, migrate, isPristine } from '../www/js/state.js';
import { FULL_PROGRAMS } from '../www/js/programs.js';
import { LIFT_PROGRAMS } from '../www/js/liftPrograms.js';
import { templatesCode, programCode, readShared, planShared, addShared, qrSvg, QR_MAX } from '../www/js/share.js';

const push = { id: 'x1', name: 'Push – prsa & »rame«', summary: 'moje', note: 'skrivnost', exercises: [
  { name: 'Bench Press', muscle: 'Chest', sets: 4, kg: 110 }, { name: 'Čudni potisk ž', muscle: 'Shoulders', sets: 3 }, { name: 'Lateral Raise', muscle: 'Shoulders' }
] };
const read = templates => readShared(templatesCode(templates)).templates;
const code = o => `GYM1${JSON.stringify(o)}`;

test('predloga pride na drugi telefon z vajami in številom serij, brez česa drugega', () => {
  const text = templatesCode([push]);
  assert.match(text, /^GYM1[\x20-\x7e]+$/);
  assert.doesNotMatch(text, /x1|moje|skrivnost|110|Chest/);
  assert.deepEqual(read([push]), [{ name: 'Push – prsa & »rame«', summary: 'Chest, Shoulders', exercises: [{ name: 'Bench Press', muscle: 'Chest', sets: 4 }, { name: 'Čudni potisk ž', muscle: 'Shoulders', sets: 3 }, { name: 'Lateral Raise', muscle: 'Shoulders' }] }]);
  const messenger = `Živjo “GYM” 1!\n\n${text.replace(/"/g, '”').replace(/,/g, ',\n')}\nLp`;
  assert.deepEqual(readShared(messenger).templates, read([push]));
});

test('vse, kar se da deliti, se da tudi prebrati', () => {
  const data = person(4);
  assert.deepEqual(read(data.templates).map(t => t.exercises.length), data.templates.map(t => t.exercises.length));
  const odd = { name: '\u202e' + 'dolgo ime 💪 '.repeat(20), exercises: Array.from({ length: 60 }, (_, i) => ({ name: `Vaja\n${i} ${'x'.repeat(200)}`, muscle: 'Prsa', sets: [0, 3, 99, 2.4, null, 'a'][i % 6] })) };
  const [t] = read([odd]);
  assert.ok([...t.name].length <= 60 && !/[\u202e\n]/.test(t.name) && t.exercises.length === 40);
  assert.deepEqual(t.exercises.slice(0, 6).map(e => [e.sets, e.muscle]), [[undefined, ''], [3, ''], [20, ''], [2, ''], [undefined, ''], [undefined, '']]);
  assert.deepEqual(read(read([odd, push])), read([odd, push]));
  assert.equal(read(Array(30).fill(push)).length, 20);
  for (const [kind, list] of [['full', FULL_PROGRAMS], ['lift', LIFT_PROGRAMS]]) for (const prog of list) assert.equal(readShared(programCode(kind, prog.key)).program.prog, prog);
});

test('tuja, stara ali pokvarjena koda pove, kaj je narobe', () => {
  for (const raw of [null, undefined, '', '3830001234567', 'https://example.com/?GYM1', 'GYM1', 'GYM{"t":[]}', 5, `GYM1{"t":"${'a'.repeat(30000)}"}`]) assert.match(readShared(raw).error, /ni koda iz te aplikacije/, String(raw).slice(0, 40));
  assert.match(readShared('GYM2{"t":[]}').error, /novejše različice/);
  assert.match(readShared(programCode('lift', 'ga-ni')).error, /ta različica aplikacije nima/);
  for (const key of ['__proto__', 'constructor', 'toString']) assert.ok(readShared(programCode('full', key)).error);
  const ex = [['Bench Press', 3]];
  for (const o of [{}, { t: [] }, { t: {} }, { t: [null] }, { t: ['Push'] }, { t: [['Push']] }, { t: [['Push', []]] }, { t: [['Push', [['Bench Press', '3']]]] }, { t: [['Push', [['Bench Press', -1]]]] }, { t: [['Push', [['Bench Press', 1e9]]]] }, { t: [['Push', [['', 3]]]] }, { t: [['Push', [[{ a: 1 }, 3]]]] }, { t: [['Push', Array(41).fill(ex[0])]] }, { t: Array(21).fill(['Push', ex]) }, { p: ['bench', 'x'] }, { p: ['lift', {}] }, { p: 'lift' }]) assert.match(readShared(code(o)).error, /poškodovana/, JSON.stringify(o).slice(0, 60));
  assert.match(readShared(templatesCode([push]).slice(0, -20) + '}').error, /poškodovana/);
});

test('iz kode ne pride nič razen znanih polj', () => {
  const [t] = readShared(code({ t: [['<img src=x onerror=1>', [['Moja vaja', 3, '<b>'], ['bench press', 2, 'Back', { kg: 5 }]], { id: 'x' }]], __proto__: { a: 1 } })).templates;
  assert.deepEqual(t, { name: '<img src=x onerror=1>', summary: 'Chest', exercises: [{ name: 'Moja vaja', muscle: '', sets: 3 }, { name: 'bench press', muscle: 'Chest', sets: 2 }] });
  assert.deepEqual(readShared(code({ t: [[5, [['Dips', 0]]]] })).templates[0].name, 'Predloga');
});

test('dodajanje nič ne zamenja, dvakrat ista predloga se doda enkrat', () => {
  const data = migrate(emptyData());
  data.templates = [{ id: 'a', name: 'push', summary: '', exercises: [{ name: 'Dips', muscle: 'Chest', sets: 3 }] }];
  const before = JSON.stringify(data.templates), P = { name: 'Push', exercises: [{ name: 'Bench Press', muscle: 'Chest', sets: 3 }] }, got = read([P, { ...P, exercises: push.exercises }, P]);
  assert.deepEqual(planShared(data, got).map(p => [p.name, p.have]), [['Push (2)', false], ['Push (3)', false], ['Push', true]]);
  assert.equal(JSON.stringify(data.templates), before);
  const { count, undo } = addShared(data, got);
  assert.deepEqual([count, data.templates.map(t => t.name), new Set(data.templates.map(t => t.id)).size], [2, ['push', 'Push (2)', 'Push (3)'], 3]);
  assert.equal(addShared(data, got).count, 0, 'ista koda še enkrat');
  assert.equal(isPristine(data), false);
  undo();
  assert.equal(JSON.stringify(data.templates), before);
  const own = read(data.templates);
  assert.deepEqual([planShared(data, own)[0].have, addShared(data, own).count], [true, 0]);
});

test('koda QR: črno na belem, dovolj groba za branje z zaslona', () => {
  const svg = qrSvg(templatesCode([push]));
  assert.match(svg, /^<svg viewBox="0 0 (\d+) \1" [^>]*><rect width="\1" height="\1" fill="#fff"><\/rect><path d="[Mhvz\d -]+" fill="#000"><\/path><\/svg>$/);
  const size = text => Number(qrSvg(text).match(/viewBox="0 0 (\d+)/)[1]);
  assert.ok(size('x'.repeat(QR_MAX)) <= 110, String(size('x'.repeat(QR_MAX))));
});

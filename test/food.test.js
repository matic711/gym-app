import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import { addEntry, updateEntry, saveProduct, dayTotals, dayEntries, readAmount, MAX_GRAMS } from '../www/js/nutrition.js';

const ISO = '2026-05-04';
const rice = kcal => ({ key: 'own:riz', name: 'Riž', brand: '', code: '', source: 'own', per100: { kcal, protein: 7, carbs: 78, fat: 1 }, servingG: null });

test('popravek izdelka iz vnosa popravi tudi vnos', () => {
  const d = migrate(emptyData());
  const e = addEntry(d, ISO, saveProduct(d, rice(35)), 200, 'lunch');
  assert.equal(dayTotals(d, ISO).kcal, 70);
  updateEntry(d, ISO, e.id, saveProduct(d, { ...rice(350), name: 'Riž, suh' }), 200, 'dinner');
  assert.equal(dayTotals(d, ISO).kcal, 700);
  const [x] = dayEntries(d, ISO);
  assert.deepEqual([x.name, x.meal, x.grams, x.productKey], ['Riž, suh', 'dinner', 200, 'own:riz']);
});

test('vnos izdelka iz baze obdrži povezavo in hranilne vrednosti', () => {
  const d = migrate(emptyData());
  const e = addEntry(d, ISO, { code: '123', name: 'Jogurt', brand: 'X', source: 'off', per100: { kcal: 60, protein: 4, carbs: 5, fat: 3 }, servingG: 150 }, 150, 'snack');
  updateEntry(d, ISO, e.id, { name: 'Jogurt', brand: 'X', code: '123', per100: e.per100, servingG: 150 }, 300, 'snack');
  const [x] = dayEntries(d, ISO);
  assert.deepEqual([x.productKey, x.code, x.grams, x.per100.kcal, x.servingG], ['code:123', '123', 300, 60, 150]);
});

test('vpis količine', () => {
  const g = t => readAmount(t, 0.1, MAX_GRAMS);
  assert.equal(g('200'), 200);
  assert.equal(g(' 12,5 '), 12.5);
  assert.equal(g('12.5'), 12.5);
  assert.equal(g('5000'), 5000);
  for (const bad of ['', '0', '1.250,5', '1.250', '99999999', '5001', '-5', '12g', '1e3', null]) assert.equal(g(bad), null, String(bad));
});

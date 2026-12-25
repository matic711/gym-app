import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, migrate } from '../www/js/state.js';
import {
  addEntry, updateEntry, removeEntry, saveProduct, deleteProduct, dayTotals, dayEntries, readAmount, MAX_GRAMS,
  setFavorite, isFavorite, favoriteProducts, lastGrams, recentProducts, searchLocal, daysToCopy, copyMeals
} from '../www/js/nutrition.js';
import { readBackup } from '../www/js/importData.js';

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

const names = list => list.map(p => p.name);

test('priljubljena živila: vrstni red, količina, izbris in izdelki, ki niso shranjeni', () => {
  const d = migrate(emptyData());
  const riz = saveProduct(d, rice(350)), jogurt = { code: '123', name: 'Jogurt', source: 'off', per100: { kcal: 60 } };
  assert.deepEqual([favoriteProducts(d), isFavorite(d, riz), 'favorites' in d.nutrition], [[], false, false]);
  setFavorite(d, jogurt, true); // straight from the search, never logged
  setFavorite(d, riz, true);
  setFavorite(d, riz, true);
  assert.deepEqual([names(favoriteProducts(d)), d.nutrition.favorites], [['Jogurt', 'Riž'], ['code:123', 'own:riz']]);
  assert.equal(lastGrams(d, riz), null);
  addEntry(d, ISO, riz, 80, 'lunch');
  addEntry(d, ISO, riz, 120, 'dinner');
  addEntry(d, '2026-05-03', riz, 300, 'dinner');
  assert.equal(lastGrams(d, riz), 120);
  assert.deepEqual(names(searchLocal(d, 'r')), ['Riž', 'Jogurt']);
  setFavorite(d, riz, false);
  assert.deepEqual([names(favoriteProducts(d)), isFavorite(d, riz), names(searchLocal(d, 'r'))], [['Jogurt'], false, ['Jogurt', 'Riž']]);
  setFavorite(d, riz, true);
  deleteProduct(d, 'own:riz');
  assert.deepEqual(d.nutrition.favorites, ['code:123']);
  const [old] = recentProducts(d); // logged, its product deleted since
  setFavorite(d, old, true);
  assert.deepEqual([names(favoriteProducts(d)), lastGrams(d, old), isFavorite(d, recentProducts(d)[0])], [['Jogurt', 'Riž'], 120, true]);
});

test('kopiranje obrokov: nič se ne prepiše, razveljavitev vzame samo kopije', () => {
  const d = migrate(emptyData()), riz = saveProduct(d, rice(350)), FROM = '2026-05-02';
  addEntry(d, FROM, riz, 100, 'dinner'); addEntry(d, FROM, riz, 50, 'breakfast'); addEntry(d, FROM, riz, 70, 'lunch');
  const mine = addEntry(d, ISO, riz, 10, 'lunch'), before = JSON.stringify(d.nutrition);
  const { count, undo } = copyMeals(d, FROM, ISO, ['breakfast', 'dinner']);
  const now = dayEntries(d, ISO);
  assert.deepEqual([count, now.map(e => `${e.meal} ${e.grams}`)], [2, ['lunch 10', 'breakfast 50', 'dinner 100']]);
  assert.equal(new Set([...now, ...dayEntries(d, FROM)].map(e => e.id)).size, 6);
  now[1].per100.kcal = 1;
  assert.equal(dayEntries(d, FROM)[1].per100.kcal, 350, 'kopija je samostojna');
  removeEntry(d, ISO, now[1].id);
  undo();
  assert.equal(JSON.stringify(d.nutrition), before);
  assert.equal(dayEntries(d, ISO)[0], mine);
  copyMeals(d, FROM, '2026-05-09', ['lunch']).undo();
  assert.equal('2026-05-09' in d.nutrition.log, false);
  assert.deepEqual([copyMeals(d, '2026-01-01', '2026-05-09', ['lunch']).count, '2026-05-09' in d.nutrition.log], [0, false]);
});

test('dnevi za kopiranje: najprej prejšnji, od najbližjega nazaj', () => {
  const d = migrate(emptyData()), riz = saveProduct(d, rice(350));
  assert.deepEqual(daysToCopy(d, ISO), []);
  for (const iso of ['2026-05-01', '2026-05-03', ISO, '2026-05-06', '2026-05-05']) addEntry(d, iso, riz, 10, 'lunch');
  d.nutrition.log['2026-05-02'] = [];
  assert.deepEqual(daysToCopy(d, ISO), ['2026-05-03', '2026-05-01', '2026-05-05', '2026-05-06']);
});

test('priljubljena v kopiji podatkov: ostanejo, neveljavna se izpustijo', () => {
  const d = migrate(emptyData());
  setFavorite(d, saveProduct(d, rice(350)), true);
  addEntry(d, ISO, d.nutrition.products['own:riz'], 10, 'lunch');
  assert.deepEqual(readBackup(JSON.stringify(d)).data.nutrition, d.nutrition);
  for (const bad of [['own:riz', 'own:riz', 'ni ga', '__proto__', 'constructor', 5, null, {}], 'own:riz', { a: 1 }]) {
    const back = readBackup(JSON.stringify({ ...d, nutrition: { ...d.nutrition, favorites: bad } })).data;
    assert.deepEqual(back.nutrition.favorites, Array.isArray(bad) ? ['own:riz'] : []);
    assert.equal(favoriteProducts(back).length, Array.isArray(bad) ? 1 : 0);
  }
});

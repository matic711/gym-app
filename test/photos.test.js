import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { files } from './support/filesystem.js';
import { restorePhotoFiles, cameraOriginals, removeCameraOriginals, removeAllPhotoFiles } from '../www/js/photos.js';

beforeEach(() => files.clear());
const CAMERA = 'EXTERNAL/Pictures/JPEG_20261220_101500_123456789.jpg';
const workflow = readFileSync('.github/workflows/android.yml', 'utf8');

test('Googlova kopija: mapa s slikami in mapa v skupni shrambi sta izvzeti, podatki ne', async () => {
  await restorePhotoFiles({ a: 'AAAA' });
  const [photo] = [...files.keys()];
  for (const name of ['backup_rules', 'data_extraction_rules']) {
    const xml = readFileSync(`android-res/xml/${name}.xml`, 'utf8');
    const rules = [...xml.matchAll(/<(include|exclude) domain="(\w+)" path="([^"]+)"/g)].map(m => m.slice(1));
    const file = rules.find(r => r[1] === 'file');
    assert.ok(file[0] === 'exclude' && photo.startsWith(`DATA/${file[2]}`), `${photo} ni v ${file}`);
    assert.deepEqual(rules.filter(r => r !== file), [['exclude', 'external', '.']]);
    assert.ok(workflow.includes(`@xml/${name}`));
  }
});

test('izvirniki s fotoaparata: najdejo in izbrišejo se samo ti', async () => {
  assert.deepEqual(await cameraOriginals(), []);
  for (const f of [CAMERA, 'EXTERNAL/Pictures/moje.jpg', 'EXTERNAL/Gym aplikacija/gym-kopija-2026-12-20.json', 'DATA/slike/a.jpg']) files.set(f, 'x');
  const found = await cameraOriginals();
  assert.deepEqual(found.map(f => f.name), ['JPEG_20261220_101500_123456789.jpg']);
  await removeCameraOriginals(found);
  assert.equal(files.has(CAMERA), false);
  assert.equal(files.size, 3);
});

test('Izbriši vse vzame tudi izvirnike, samodejnih kopij pa ne', async () => {
  for (const f of [CAMERA, 'EXTERNAL/Gym aplikacija/gym-kopija-2026-12-20.json', 'DATA/slike/a.jpg']) files.set(f, 'x');
  await removeAllPhotoFiles();
  assert.deepEqual([...files.keys()], ['EXTERNAL/Gym aplikacija/gym-kopija-2026-12-20.json']);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lightDays } from '../www/js/stats.js';
import { lineChartHtml } from '../www/js/components/lineChart.js';
import { addDays, isoDate } from '../www/js/util.js';

const hist = list => list.map(([day, topKg]) => ({ dateISO: isoDate(addDays(new Date(2026, 0, 5), day)), topKg }));
const light = list => lightDays(hist(list)).map(Number).join('');

test('lažji dnevi', () => {
  assert.equal(light([[0, 160], [7, 165], [14, 140], [21, 170]]), '0010');
  assert.equal(light([[0, 160], [7, 165], [14, 140]]), '001'); // the latest one
  assert.equal(light([[0, 100], [3, 70], [7, 100], [10, 70], [14, 102.5]]), '01010'); // heavy and light days in turn
  assert.equal(light([[0, 100], [7, 85], [14, 85], [21, 87.5]]), '0000'); // a new level
  assert.equal(light([[0, 100], [60, 80], [63, 82.5]]), '000'); // after a long break
  assert.equal(light([[0, 100], [7, 97.5], [14, 95]]), '000');
  assert.equal(light([]), '');
  assert.equal(light([[0, 0], [3, 0]]), '00');
});

const xs = html => [...html.matchAll(/<path d="M([\d.]+) [\d.]+h0.01" style="stroke: var\(--accent\)"/g)].map(m => Number(m[1]));
const points = list => hist(list).map((h, i) => ({ v: h.topKg, label: String(i), iso: h.dateISO }));

test('točke grafa so razporejene po datumu', () => {
  const [a, b, c] = xs(lineChartHtml(points([[0, 100], [10, 105], [100, 110]])));
  assert.ok(Math.abs((b - a) / (c - a) - 0.1) < 0.01);
  const even = xs(lineChartHtml([{ v: 1, label: 'a' }, { v: 2, label: 'b' }, { v: 3, label: 'c' }]));
  assert.ok(Math.abs(even[1] - even[0] - (even[2] - even[1])) < 0.2);
  assert.match(lineChartHtml(points([[0, 100], [10, 105], [100, 110]])), /24\. feb/); // the middle date, not the middle workout
});

test('lažji dan ni na črti in ima svojo oznako', () => {
  const p = points([[0, 100], [7, 80], [14, 105]]);
  p[1].light = true;
  const html = lineChartHtml(p);
  assert.equal(xs(html).length, 2);
  assert.match(html, /lažji dan/);
  assert.equal((/<path d="(M[^"]+)" fill="none" style="stroke: var\(--accent\)/.exec(html))[1].split('L').length, 2);
  assert.doesNotMatch(lineChartHtml(points([[0, 100], [7, 105]])), /lažji dan/);
  assert.doesNotMatch(html, /width="2\d\d"/); // no fixed width: it fits the card
  for (const n of [0, 1, 2]) assert.doesNotMatch(lineChartHtml(p.slice(0, n)), /NaN|undefined/);
});

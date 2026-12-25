import test from 'node:test';
import assert from 'node:assert/strict';
import { palette, ACCENTS } from '../www/js/theme.js';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const over = (c, base) => {
  if (c[0] === '#') return hex(c);
  const [r, g, b, a] = c.match(/[\d.]+/g).map(Number);
  return [r, g, b].map((x, i) => x * a + hex(base)[i] * (1 - a));
};
const lum = c => {
  const [r, g, b] = c.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// WCAG AA: 4.5 for text, 3 for lines and icons.
for (const dark of [false, true]) for (const a of ACCENTS) test(`kontrast: ${dark ? 'temna' : 'svetla'} tema, ${a.name.toLowerCase()} poudarek`, () => {
  const p = palette(dark, a.key), low = [];
  const check = (what, x, y, min = 4.5) => { const c = contrast(x, y); if (c < min) low.push(`${what} ${c.toFixed(2)}`); };
  for (const base of ['card', 'bg']) {
    const under = { [base]: hex(p[base]), fill: hex(p.fill), soft: over(p.accentSoft, p[base]) };
    for (const [name, b] of Object.entries(under)) for (const t of ['text', 'text2', 'accentText', 'sleep', 'mood', 'good', 'danger']) check(`${t} na ${name}`, hex(p[t]), b);
    check(`črta na ${base}`, hex(p.accent), hex(p[base]), 3);
  }
  for (const [t, b] of [['onAccent', 'accent'], ['card', 'sleep'], ['card', 'good'], ['bg', 'danger'], ['bg', 'text']]) check(`${t} na ${b}`, hex(p[t]), hex(p[b]));
  assert.deepEqual(low, []);
});

test('neznan poudarek dobi modro', () => {
  assert.equal(palette(true, '#123456').accent, palette(true, '#1F63E8').accent);
  assert.equal(palette(false, undefined).accent, '#1F63E8');
});

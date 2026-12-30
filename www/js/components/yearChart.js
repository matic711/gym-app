// The maxes of one lift through the year: what was in force as a line, tests as
// full dots, estimates as rings, changes by hand as small grey dots, and the plan
// made at the start as a dashed line. x is the number of weeks behind, so a
// repeated week keeps its place.
import { CHART_W, plotHtml } from './lineChart.js';
import { YEAR, liftName, isTest } from '../yearState.js';
import { fmtKg } from '../util.js';

const H = 150, PAD = 10;
const kg1 = v => fmtKg(Math.round(v * 10) / 10);

// The max in force in week seq and the plan for it.
export function yearLine(entry, lift, nowSeq) {
  const { sequence, maxes, planned } = entry.year, N = sequence.length;
  const list = [...maxes[lift]].sort((a, b) => a.fromSeq - b.fromSeq), at = seq => list.filter(m => m.fromSeq <= seq).pop().value;
  const ends = planned[lift].map((v, p) => ({ x: p ? sequence.reduce((a, s, i) => (s.phase === p ? i + 1 : a), 0) : 0, v }));
  const plan = x => { const i = Math.max(1, ends.findIndex(e => e.x >= x)), a = ends[i - 1], b = ends[i] || ends[ends.length - 1]; return b.x > a.x ? a.v + (b.v - a.v) * (x - a.x) / (b.x - a.x) : b.v; };
  const marks = list.map(m => ({
    x: m.atSeq || m.fromSeq - 1, v: m.value, m,
    kind: m.kind === 'start' ? 'start' : m.kind === 'set' ? 'set' : isTest(lift, m) ? 'test' : 'estimate'
  }));
  return { N, now: Math.min(nowSeq, N), at, ends, plan, marks };
}

const DOT = { start: 'var(--accent)', test: 'var(--accent)', estimate: 'var(--accent)', set: 'var(--text2)' };
export function yearChartHtml(entry, lift, nowSeq, goalText) {
  const L = yearLine(entry, lift, nowSeq), vals = [...L.marks.map(m => m.v), ...L.ends.map(e => e.v)];
  let min = Math.floor(Math.min(...vals) / 5) * 5, max = Math.ceil(Math.max(...vals) / 5) * 5;
  if (max - min < 10) max = min + 10;
  const x = w => (PAD + w / L.N * (CHART_W - 2 * PAD)).toFixed(1), y = v => (PAD + (1 - (v - min) / (max - min)) * (H - 2 * PAD)).toFixed(1);
  const line = (d, color, w, extra = '') => `<path d="${d}" style="stroke: ${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"${extra}></path>`;
  // A step where a new max comes into force.
  let d = `M${x(0)} ${y(L.at(1))}`;
  for (let s = 1; s <= L.now; s++) d += `V${y(L.at(s))}H${x(s)}`;
  d += `V${y(L.at(L.now + 1))}`; // up to a test of this week, in force from the next
  const dot = (m, size, color) => line(`M${x(m.x)} ${y(m.v)}h0.01`, color, size);
  const marks = L.marks.map(m => dot(m, m.kind === 'set' ? 10 : 13, 'var(--card)') + dot(m, m.kind === 'set' ? 6 : 9, DOT[m.kind]) + (m.kind === 'estimate' ? dot(m, 5, 'var(--card)') : '')).join('');
  const kinds = new Set(L.marks.map(m => m.kind));
  const key = (svg, t) => `<span style="display: inline-flex; align-items: center; gap: 5px"><svg width="16" height="10" viewBox="0 0 16 10" aria-hidden="true">${svg}</svg>${t}</span>`;
  const circle = (r, fill, ring) => `<circle cx="8" cy="5" r="${r}" style="fill: ${fill};${ring ? ` stroke: ${ring}; stroke-width: 2` : ''}"></circle>`;
  const phases = L.ends.slice(1).map((e, i) => ({ from: L.ends[i].x, to: e.x, n: i + 1 }));
  return `<div data-chart="${lift}" style="display: flex; flex-direction: column; gap: 6px">
<div data-read style="font-size: 12px; color: var(--text2); min-height: 16px">Dotakni se grafa za posamezen teden.</div>
<div style="touch-action: pan-y; cursor: crosshair" data-plot>${plotHtml(`${line(phases.slice(1).map(p => `M${x(p.from)} 0V${H}`).join(''), 'var(--line)', 1)}
${line(L.ends.map((e, i) => `${i ? 'L' : 'M'}${x(e.x)} ${y(e.v)}`).join(''), 'var(--text2)', 1.5, ' stroke-dasharray="6 4"')}
${line(d, 'var(--accent)', 2)}${marks}<path data-cross d="" style="stroke: var(--text2)" stroke-width="1" vector-effect="non-scaling-stroke"></path>`, { height: H, label: `${liftName(lift)}: potek maksa in načrt`, yLabels: [fmtKg(max), fmtKg((max + min) / 2), fmtKg(min)], pad: 4 })}</div>
<div style="display: flex; padding: 0 42px 0 0; font-size: 11px; color: var(--text2)">${phases.map(p => `<span style="flex: ${p.to - p.from} 1 0; text-align: center">F${p.n}</span>`).join('')}</div>
<div style="display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; color: var(--text2)">${[
    kinds.has('test') || kinds.has('start') ? key(circle(4.5, 'var(--accent)'), kinds.has('test') ? 'test ali začetek' : 'začetek') : '',
    kinds.has('estimate') ? key(circle(3.5, 'var(--card)', 'var(--accent)'), 'ocena') : '',
    kinds.has('set') ? key(circle(3, 'var(--text2)'), 'popravek') : '',
    key('<path d="M0 5H16" style="stroke: var(--text2)" stroke-width="1.5" stroke-dasharray="5 3"></path>', `načrt do cilja ${goalText}`)
  ].filter(Boolean).join('')}</div>
</div>`;
}

// Touch or move along the chart: the week, the max in force and the plan.
export function wireYearCharts(root, entry, nowSeq, weekName) {
  root.querySelectorAll('[data-chart]').forEach(el => {
    const L = yearLine(entry, el.dataset.chart, nowSeq), svg = el.querySelector('[data-plot] svg'), read = el.querySelector('[data-read]'), cross = el.querySelector('[data-cross]');
    const show = e => {
      const r = svg.getBoundingClientRect(), w = ((e.clientX - r.left) / r.width * CHART_W - PAD) / (CHART_W - 2 * PAD) * L.N;
      const seq = Math.max(1, Math.min(L.N, Math.ceil(w))), mark = L.marks.filter(m => m.x === seq && m.kind !== 'set').pop();
      cross.setAttribute('d', `M${(PAD + seq / L.N * (CHART_W - 2 * PAD)).toFixed(1)} 0V${H}`);
      read.innerHTML = '';
      const strong = document.createElement('b');
      strong.style.color = 'var(--text)';
      strong.textContent = mark ? `${mark.kind === 'estimate' ? 'ocena' : 'test'} ${kg1(mark.v)} kg` : seq <= L.now ? `${kg1(L.at(seq))} kg` : `načrt ${kg1(L.plan(seq))} kg`;
      read.append(strong, ` · ${weekName(seq)}${mark || seq <= L.now ? ` · načrt ${kg1(L.plan(seq))} kg` : ''}`);
    };
    el.querySelector('[data-plot]').addEventListener('pointerdown', show);
    el.querySelector('[data-plot]').addEventListener('pointermove', show);
  });
}
export const phaseName = n => YEAR.phases[n - 1].name;

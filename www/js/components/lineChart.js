// Small SVG line chart with dots, three y-axis labels and first/mid/last x labels.
// points: [{ v: number, label: string, iso?: 'YYYY-MM-DD', light?: boolean }].
// With dates the points are spaced by time, so a break shows as a gap; light
// ones are grey dots beside the line.
import { fromIso, fmtDateShort } from '../util.js';

let chartSeq = 0;

export function lineChartHtml(points, { color = 'var(--accent)', fmt = v => String(Math.round(v)), height = 150, dateLabel = fmtDateShort } = {}) {
  if (!points.length) {
    return `<div style="height: ${height}px; display: flex; align-items: center; justify-content: center; color: var(--text2); font-size: 14px">Ni podatkov.</div>`;
  }
  const W = 318, H = height, PAD = 10;
  const vals = points.map(p => p.v);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const range = max - min;
  const n = points.length;
  const days = points.map(p => (p.iso ? fromIso(p.iso).getTime() / 86400000 : null)), span = days[n - 1] - days[0];
  const byDate = days.every(d => d != null) && span > 0;
  const x = i => n > 1 ? PAD + (byDate ? (days[i] - days[0]) / span : i / (n - 1)) * (W - PAD * 2) : W / 2;
  const y = v => PAD + (1 - (v - min) / range) * (H - PAD * 2);
  const on = points.map((p, i) => i).filter(i => !points[i].light), end = on[on.length - 1];
  const pts = on.map(i => `${x(i).toFixed(1)},${y(points[i].v).toFixed(1)}`);
  const line = 'M' + pts.join(' L');
  const area = `M${x(on[0]).toFixed(1)},${H} L` + pts.join(' L') + ` L${x(end).toFixed(1)},${H} Z`;
  const gid = 'lcgrad' + (++chartSeq);
  const dot = (i, r, fill, stroke) => `<circle cx="${x(i).toFixed(1)}" cy="${y(points[i].v).toFixed(1)}" r="${r}" style="fill: ${fill}; stroke: ${stroke}" stroke-width="2"></circle>`;
  const dots = points.map((p, i) => (p.light ? dot(i, 2.5, 'var(--card)', 'var(--text2)') : i === end ? dot(i, 4.5, color, color) : on.length <= 40 ? dot(i, 3, 'var(--card)', color) : '')).join('');
  const grid = [0.25, 0.5, 0.75].map(f => `M0 ${(PAD + f * (H - PAD * 2)).toFixed(1)}H${W}`).join('');
  const half = byDate ? days[0] + span / 2 : 0;
  let mid = byDate ? dateLabel(new Date(half * 86400000)) : points[Math.floor((n - 1) / 2)].label;
  // Monthly points: "okt, okt, dec" says less than the month of the nearest point.
  if (byDate && (mid === points[0].label || mid === points[n - 1].label)) mid = points[days.reduce((a, d, i) => (Math.abs(d - half) < Math.abs(days[a] - half) ? i : a), 0)].label;

  return `
<div style="display: flex; gap: 8px">
<svg width="286" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Graf napredka" style="flex-grow: 1; overflow: visible">
<defs>
<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" style="stop-color: ${color}; stop-opacity: 0.18"></stop>
<stop offset="1" style="stop-color: ${color}; stop-opacity: 0"></stop>
</linearGradient>
</defs>
<path d="${grid}" style="stroke: var(--line)" stroke-width="1" fill="none"></path>
${on.length > 1 ? `<path d="${area}" fill="url(#${gid})"></path>` : ''}
${on.length > 1 ? `<path d="${line}" fill="none" style="stroke: ${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>` : ''}
${dots}
</svg>
<div style="display: flex; flex-direction: column; justify-content: space-between; padding: 4px 0; font-size: 11px; color: var(--text2); height: ${H}px; box-sizing: border-box; min-width: 34px; text-align: right">
<span>${fmt(max)}</span><span>${fmt((max + min) / 2)}</span><span>${fmt(min)}</span>
</div>
</div>
<div style="display: flex; justify-content: space-between; font-size: 11px; color: var(--text2); padding-right: 42px">
<span>${points[0].label}</span>${n > 2 ? `<span>${mid}</span>` : ''}${n > 1 ? `<span>${points[n - 1].label}</span>` : ''}
</div>${on.length < n ? `
<div style="font-size: 11px; color: var(--text2); display: flex; align-items: center; gap: 6px; padding-top: 4px"><svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true"><circle cx="4.5" cy="4.5" r="3" style="fill: var(--card); stroke: var(--text2)" stroke-width="2"></circle></svg>lažji dan</div>` : ''}`;
}

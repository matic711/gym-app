// Which template comes next, and how long a workout from it takes.
import { recentFirst } from './util.js';

// The muscle groups of a template, for its card.
export function summaryOf(exercises) {
  return [...new Set(exercises.map(e => e.muscle).filter(Boolean))].slice(0, 3).join(', ');
}

const nameOf = ex => String(ex.name || '').trim().toLowerCase();
const DEFAULT_SETS = 3, SET_SEC = 45, DEFAULT_REST = 120;

// The template a finished workout was made from: the one it shares most
// exercises with, at least half of the template (exercises get swapped).
export function templateOf(templates, w) {
  const did = new Set((w.exercises || []).map(nameOf));
  let best = null, score = 0;
  for (const t of templates) {
    const names = [...new Set((t.exercises || []).map(nameOf))];
    if (!names.length) continue;
    const common = names.filter(n => did.has(n)).length, share = common / names.length;
    if (share < 0.5) continue;
    const s = share + common / Math.max(1, did.size) + (w.name && String(w.name).startsWith(t.name) ? 0.5 : 0);
    if (s > score) { best = t; score = s; }
  }
  return best;
}

// After the last workout made from a template comes the one below it, and
// after the last template the first one again.
export function nextTemplate(data) {
  const list = data.templates || [];
  if (list.length < 2) return list[0] || null;
  for (const w of recentFirst(data.workouts).slice(0, 30)) {
    const t = templateOf(list, w);
    if (t) return list[(list.indexOf(t) + 1) % list.length];
  }
  return list[0];
}

// Minutes, to the nearest 5: what the last workouts from this template took,
// otherwise its sets with the usual rest.
export function templateMinutes(data, tpl) {
  const five = min => Math.max(5, Math.round(min / 5) * 5);
  const took = recentFirst(data.workouts).slice(0, 60).filter(w => templateOf(data.templates, w) === tpl)
    .map(w => Number(w.durationMin)).filter(m => m >= 15 && m <= 240).slice(0, 5).sort((a, b) => a - b);
  if (took.length) return five(took[Math.floor((took.length - 1) / 2)]);
  const sets = (tpl.exercises || []).reduce((n, ex) => n + (Number(ex.sets) || DEFAULT_SETS), 0);
  const rest = Number(data.settings.defaultRestSec) || DEFAULT_REST;
  return five(sets * (SET_SEC + rest) / 60);
}

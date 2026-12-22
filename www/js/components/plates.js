// Which plates go on the bar for a weight.
import { fmtKg } from '../programs.js';

export const DEFAULT_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5, 0.25];

// { side: [20, 5, …], total, rest } — total is what these plates make with the
// bar, rest what is missing to the wanted weight.
export function platesFor(kg, barKg = 20, plates = DEFAULT_PLATES) {
  let left = Math.round((kg - barKg) / 2 * 1000) / 1000;
  const side = [];
  if (left < 0) return { side, total: barKg, rest: Math.round((kg - barKg) * 1000) / 1000 };
  for (const p of [...plates].sort((a, b) => b - a)) while (p > 0 && left >= p - 1e-6) { side.push(p); left = Math.round((left - p) * 1000) / 1000; }
  return { side, total: Math.round((kg - left * 2) * 1000) / 1000, rest: Math.round(left * 2 * 1000) / 1000 };
}

// "20 + 5 + 1,25 na stran"
export function platesText(kg, settings) {
  const bar = settings.barKg > 0 ? settings.barKg : 20;
  const r = platesFor(kg, bar, settings.plates && settings.plates.length ? settings.plates : DEFAULT_PLATES);
  if (kg < bar) return `manj kot palica (${fmtKg(bar)} kg)`;
  const side = r.side.length ? `${r.side.map(fmtKg).join(' + ')} na stran` : 'samo palica';
  return r.rest > 0.01 ? `${side} = ${fmtKg(r.total)} kg (manjka ${fmtKg(r.rest)} kg)` : side;
}

const NOT_BAR = /dumbbell|\bdb\b|machine|smith|cable|pulldown|pushdown|goblet|kettlebell|push-ups|pull-ups|chin-ups|dips|leg press|hack|pendulum|belt squat|sissy|split squat|lunge|step-ups|single-leg|one-arm|landmine|seated cable|chest-supported|seated row|meadows|inverted|pike/i;
const BAR = /bench|squat|deadlift|overhead press|seated overhead|push press|pin press|board press|floor press|spoto|larsen|jm press|z press|neck press|block pull|rack pull|barbell|ez-bar|pendlay|seal row|good morning|hip thrust|skullcrusher|snatch|clean|thruster|drag curl|shrugs|t-bar/i;
export const barbellLike = name => BAR.test(name) && !NOT_BAR.test(name);

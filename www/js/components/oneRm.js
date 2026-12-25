// Asking for a 1RM, the same way everywhere.
import { readOneRm, RM_MIN, RM_MAX, LIFTS, fullProgramByKey, sessionsOf, sessionPrescription, fmtKg } from '../programs.js';
import { liftProgramByKey, liftPrescription } from '../liftPrograms.js';
import { sessionsFor, sessionPlan } from '../experiment.js';
import { BAR } from '../programTweaks.js';
import { same } from '../programEngine.js';

export const RM_HINT = 'Če ga ne veš: teža, ki jo zmoreš petkrat, plus 15 %.';
export const rmError = label => `${label}: vpiši 1RM od ${RM_MIN} do ${RM_MAX} kg.`;

// Returns the 1RM in kg, or null when cancelled or not usable.
export function promptOneRm(title, label, current) {
  const val = prompt(`${title}\n${RM_HINT}`, current ? fmtKg(current) : '');
  if (val === null) return null;
  const kg = readOneRm(val);
  if (!kg) alert(rmError(label));
  return kg;
}

// Top set of the lift itself in the lightest and in the heaviest workout of the
// whole program, at this 1RM.
const nothing = { workouts: [], wellness: {}, settings: { progression: {} }, templates: [] };
export function weightRange(kind, key, lift, kg) {
  const entry = { id: 'preview', key, startISO: '2026-01-05' };
  const plans = kind === 'bench' ? sessionsFor({ key }).map((_, i) => ({ exercises: [{ name: LIFTS.bench.name, ...sessionPlan(nothing, { ...entry, basis: kg }, i) }] }))
    : kind === 'full' ? sessionsOf({ key }).map((_, i) => sessionPrescription(nothing, { ...entry, oneRm: { [lift]: kg } }, i))
      : liftProgramByKey(key).build().map((_, i) => liftPrescription(nothing, { ...entry, lift, oneRm: kg }, i));
  const tops = plans.map(p => Math.max(0, ...(p ? p.exercises : []).filter(e => same(e.name, LIFTS[lift].name)).flatMap(e => e.rows).filter(r => r.working).map(r => r.kg || 0))).filter(kg => kg > 0);
  return tops.length ? [Math.min(...tops), Math.max(...tops)] : null;
}

// Programs are written for people who lift more than the empty bar in every
// workout, and some add the same kilos for everybody. A hint when this 1RM is too
// low for that, '' when it is fine.
const TOO_MUCH = 1.25;
export function tooLightNote(kind, key, lift, kg) {
  if (!(kg > 0) || kg >= 100) return '';
  const range = weightRange(kind, key, lift, kg);
  const fits = (r, m) => !r || (r[0] >= BAR && r[1] <= m * TOO_MUCH);
  if (fits(range, kg)) return '';
  let from = Math.ceil(kg / 5) * 5;
  while (from < 100 && !fits(weightRange(kind, key, lift, from), from)) from += 5;
  const why = range[1] > kg * TOO_MUCH ? `bi najtežja serija prišla na ${fmtKg(range[1])} kg` : `so nekateri treningi lažji od prazne palice (${BAR} kg)`;
  return `${LIFTS[lift].label}: pri 1RM ${fmtKg(kg)} kg ${why}. Program je primeren od približno ${from} kg naprej.`;
}

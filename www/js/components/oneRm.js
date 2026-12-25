// Asking for a 1RM, the same way everywhere.
import { readOneRm, RM_MIN, RM_MAX, fmtKg } from '../programs.js';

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

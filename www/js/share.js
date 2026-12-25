// Templates and programs as a short text, for a QR code on one phone and the
// scanner on another. Only what is named here goes in: template names, exercises
// and numbers of sets, or the key of a built-in program. No weights, no logs.
//   GYM1{"t":[["Push",[["Bench Press",3],["My exercise",3,"Chest"]]]]}
//   GYM1{"p":["lift","<key>"]}
// What is read back came from somebody else, so nothing of it is trusted.
import { encode } from 'uqr';
import { EXERCISE_LIBRARY, groupOfExercise } from './exercises.js';
import { fullProgramByKey } from './programs.js';
import { liftProgramByKey } from './liftPrograms.js';
import { summaryOf } from './templates.js';
import { same } from './util.js';
import { uid } from './state.js';

const VERSION = 1, MAX_TEMPLATES = 20, MAX_EXERCISES = 40, MAX_SETS = 20, MAX_TEXT = 20000;
// Longer codes get too fine for a phone to read from another phone's screen.
export const QR_MAX = 900;

const isGroup = g => EXERCISE_LIBRARY.some(x => x.group === g);
// One line of visible characters; control and direction marks are dropped.
const line = (v, max) => (typeof v === 'string' ? [...v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim() : '');
const nameOf = v => line(v, 60), exerciseOf = v => line(v, 80);

// Plain ASCII, so that no scanner has to guess the encoding of č, š and ž.
const pack = o => `GYM${VERSION}${JSON.stringify(o).replace(/[^\x20-\x7e]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)}`;

export const programCode = (kind, key) => pack({ p: [kind, key] });

export function templatesCode(templates) {
  return pack({ t: templates.slice(0, MAX_TEMPLATES).map(t => [nameOf(t.name) || 'Predloga', t.exercises.filter(e => exerciseOf(e.name)).slice(0, MAX_EXERCISES).map(e => {
    const name = exerciseOf(e.name), sets = Math.min(MAX_SETS, Math.max(0, Math.round(e.sets) || 0));
    return groupOfExercise(name) || !isGroup(e.muscle) ? [name, sets] : [name, sets, e.muscle];
  })]) });
}

function readTemplate(t) {
  if (!Array.isArray(t) || !Array.isArray(t[1]) || !t[1].length || t[1].length > MAX_EXERCISES) return null;
  const exercises = t[1].map(e => {
    const name = Array.isArray(e) ? exerciseOf(e[0]) : '', sets = name && e[1];
    if (!name || !Number.isInteger(sets) || sets < 0 || sets > MAX_SETS) return null;
    return { name, muscle: groupOfExercise(name) || (isGroup(e[2]) ? e[2] : ''), ...(sets ? { sets } : {}) };
  });
  return exercises.includes(null) ? null : { name: nameOf(t[0]) || 'Predloga', summary: summaryOf(exercises), exercises };
}

// Text of a code, or a message with one in it → { templates } or
// { program: { kind, prog } }, otherwise { error }.
export function readShared(raw) {
  const text = String(raw ?? '');
  const m = text.length <= MAX_TEXT && text.match(/GYM(\d{1,3})(\{[^]*\})/);
  if (!m) return { error: 'To ni koda iz te aplikacije.' };
  if (Number(m[1]) !== VERSION) return { error: 'Koda je iz novejše različice aplikacije. Najprej posodobi aplikacijo.' };
  const broken = { error: 'Koda je poškodovana ali ni cela. Poskusi znova.' };
  let o = null;
  // Messengers like to replace the quotes and to break lines.
  try { o = JSON.parse(m[2].replace(/[“”„‟«»]/g, '"').replace(/[\r\n\t\u00a0]/g, ' ')); } catch (e) { return broken; }
  if (Array.isArray(o.t) && o.t.length && o.t.length <= MAX_TEMPLATES) {
    const templates = o.t.map(readTemplate);
    return templates.includes(null) ? broken : { templates };
  }
  if (Array.isArray(o.p) && ['lift', 'full'].includes(o.p[0]) && typeof o.p[1] === 'string') {
    const [kind, key] = o.p, prog = kind === 'full' ? fullProgramByKey(key) : liftProgramByKey(key);
    return prog ? { program: { kind, prog } } : { error: 'Tega programa ta različica aplikacije nima. Posodobi aplikacijo in poskusi znova.' };
  }
  return broken;
}

const isSame = (a, t) => [a.name, a.name.replace(/ \(\d+\)$/, '')].some(n => same(n, t.name)) && exercisesText(a) === exercisesText(t);
const exercisesText = t => t.exercises.map(e => `${e.name.trim().toLowerCase()}|${e.sets || 0}`).join('\n');

// What adding would do: [{ template, name, have }]. A template with other
// exercises under a name already taken gets a number, "Push (2)". have: the same
// one is already there, also when it got its number at an earlier scan.
export function planShared(data, templates) {
  const there = [...data.templates];
  return templates.map(t => {
    const named = x => there.some(y => same(y.name, x));
    if (there.some(y => isSame(y, t))) return { template: t, name: t.name, have: true };
    let name = t.name;
    for (let n = 2; named(name); n++) name = `${t.name} (${n})`;
    there.push({ ...t, name });
    return { template: t, name, have: false };
  });
}

// Adds them below the existing templates; nothing is replaced.
export function addShared(data, templates) {
  const added = planShared(data, templates).filter(p => !p.have).map(p => ({ id: uid(), name: p.name, summary: p.template.summary, exercises: p.template.exercises.map(e => ({ ...e })) }));
  data.templates.push(...added);
  const ids = new Set(added.map(t => t.id));
  return { count: added.length, undo: () => { data.templates = data.templates.filter(t => !ids.has(t.id)); } };
}

// Black on white in every theme, with the quiet edge that scanners need.
export function qrSvg(text) {
  const { data, size } = encode(text, { ecc: 'L', boostEcc: true, border: 4 });
  let path = '';
  data.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let n = 1;
      while (row[x + n]) n++;
      path += `M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
  });
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Koda QR" shape-rendering="crispEdges" style="display: block; width: 100%; height: auto"><rect width="${size}" height="${size}" fill="#fff"></rect><path d="${path}" fill="#000"></path></svg>`;
}

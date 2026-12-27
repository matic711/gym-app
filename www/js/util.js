export const DOW = ['Ponedeljek', 'Torek', 'Sreda', 'Četrtek', 'Petek', 'Sobota', 'Nedelja'];
export const DOW_SHORT = ['P', 'T', 'S', 'Č', 'P', 'S', 'N'];
export const MONTHS = ['januar', 'februar', 'marec', 'april', 'maj', 'junij', 'julij', 'avgust', 'september', 'oktober', 'november', 'december'];
export const MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'avg', 'sep', 'okt', 'nov', 'dec'];

export function dowMon(d) { return (d.getDay() + 6) % 7; }
export function isoDate(d) { const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0'); return `${y}-${m}-${day}`; }
export function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
export function fromIso(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
export function startOfWeek(d) { return addDays(d, -dowMon(d)); }

export function fmtWeekday(d) { return DOW[dowMon(d)]; }
export function fmtDate(d) { return `${d.getDate()}. ${MONTHS[d.getMonth()]}`; }
// "Danes, 25. december", "Včeraj, 24. december", otherwise the date.
export function relDay(d, today = new Date()) {
  const diff = daysApart(isoDate(today), isoDate(d));
  return `${diff === 0 ? 'Danes, ' : diff === -1 ? 'Včeraj, ' : ''}${fmtDate(d)}`;
}
// "danes", "jutri", "sreda, 30. december"
export function dayStr(iso, today = new Date()) {
  const d = fromIso(iso), diff = daysApart(isoDate(today), iso);
  return diff === 0 ? 'danes' : diff === 1 ? 'jutri' : `${fmtWeekday(d).toLowerCase()}, ${fmtDate(d)}`;
}
export function fmtDateShort(d) { return `${d.getDate()}. ${MONTHS_SHORT[d.getMonth()]}`; }
export function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
export function fmtNum1(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ','); }
// A weight as it was typed: 60 → "60", 61.25 → "61,25".
export const fmtKg = kg => (kg == null ? '—' : String(Math.round(kg * 100) / 100).replace('.', ','));
// Down to the nearest 2.5 kg.
export const f25 = kg => Math.floor(kg / 2.5 + 1e-9) * 2.5;
// The same exercise name, however it was typed.
export const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// Slovenian noun forms for 1 / 2 / 3–4 / 5+ (e.g. ['vaja', 'vaji', 'vaje', 'vaj']).
export function plural(n, forms) {
  const m = Math.abs(n) % 100;
  const f = m === 1 ? forms[0] : m === 2 ? forms[1] : m === 3 || m === 4 ? forms[2] : forms[3];
  return `${n} ${f}`;
}

// "Pred 2 dnevoma", "pred 5 dnevi".
export const daysAgo = n => `pred ${n} ${plural(n, ['dnevom', 'dnevoma', 'dnevi', 'dnevi']).split(' ')[1]}`;

// Workouts from the newest on; two on the same day in the order they were done.
export const recentFirst = workouts => workouts.map((w, i) => [w, i]).sort((a, b) => b[0].dateISO.localeCompare(a[0].dateISO) || b[1] - a[1]).map(x => x[0]);

// Typed numbers use a comma: "82,5" → 82.5. Null when there is no number in it.
export function toNum(v) {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(s)) return null;
  return parseFloat(s);
}
export const MAX_KG = 1000, MAX_REPS = 999;
export const validKg = n => n != null && n >= 0 && n <= MAX_KG;
export const validReps = n => n != null && n > 0 && n <= MAX_REPS;

// Warm-up sets carry warm: true; they are kept in the log, but count in no
// volume, set count or record.
export const workSets = ex => (ex.sets || []).filter(s => !s.warm && s.done !== false);

export function workoutVolume(w) {
  let v = 0;
  for (const ex of w.exercises) for (const s of workSets(ex)) v += (Number(s.kg) || 0) * (Number(s.reps) || 0);
  return v;
}
export function workoutSetCount(w) {
  let c = 0;
  for (const ex of w.exercises) c += workSets(ex).length;
  return c;
}

// Whole days between two ISO dates (b − a), without building Date objects each time.
const dayCache = new Map();
export function dayNum(iso) {
  let n = dayCache.get(iso);
  if (n === undefined) {
    const [y, m, d] = String(iso).split('-').map(Number);
    n = Math.round(Date.UTC(y, m - 1, d) / 86400000);
    dayCache.set(iso, n);
  }
  return n;
}
export const daysApart = (aIso, bIso) => dayNum(bIso) - dayNum(aIso);

export function rerenderPreservingFocus(root, renderFn) {
  const active = document.activeElement;
  const isInside = active && root.contains(active);
  const id = isInside ? active.id : null;
  const selStart = isInside && 'selectionStart' in active ? active.selectionStart : null;
  const selEnd = isInside && 'selectionEnd' in active ? active.selectionEnd : null;
  renderFn();
  if (id) {
    const el = root.querySelector('#' + CSS.escape(id));
    if (el) {
      el.focus();
      if (selStart != null && 'setSelectionRange' in el) {
        try { el.setSelectionRange(selStart, selEnd); } catch (e) { /* not a text-selectable input type */ }
      }
    }
  }
}

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Sets of one exercise: "60×5 ogr. · 100×5 (RPE 8) · 100×5"; without a weight
// only the reps.
export function setsHtml(sets) {
  const kg = v => (Number.isInteger(v) ? fmtNum(v) : String(v).replace('.', ','));
  return sets.map(s => `<span${s.warm ? ' style="opacity: 0.65"' : ''}>${Number(s.kg) ? `${kg(Number(s.kg))}×${Number(s.reps) || 0}` : plural(Number(s.reps) || 0, ['ponovitev', 'ponovitvi', 'ponovitve', 'ponovitev'])}${s.warm ? ' ogr.' : ''}${s.rpe ? ` <span style="font-size: 12px">(RPE ${kg(Number(s.rpe))})</span>` : ''}</span>`).join(' · ');
}

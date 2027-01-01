// A program before it starts: every workout with its date, exercises and weights.
// Weights come from today's maxes, exactly as they would after "Začni program";
// nothing is written to `data`. A program for one lift repeats until it is
// stopped, so it is shown for a year ahead; the others up to their end.
import { LIFTS, CORE, fullProgramByKey, fullProgramLifts, sessionsOf, sessionWeek, sessionPrescription } from './programs.js';
import { liftProgramByKey, liftPrescription, liftSessionAt, upcomingLiftIdx } from './liftPrograms.js';
import { placeSessions } from './weekPlan.js';
import { YEAR, YEAR_LIFTS, liftName, newYear, plannedMost } from './yearState.js';
import { startStep } from './programTweaks.js';
import { addDays, fromIso, isoDate, same } from './util.js';

const STAND_IN = 100; // kg, for a max that is not known; what follows from it is not shown
const YEAR_WEEKS = 52;

// Sets and reps without the weights: "4 × 3, 3+", "Test 1RM".
function scheme(rows) {
  const work = rows.filter(r => r.working), g = [];
  if (work.some(r => /poskus/.test(r.label || ''))) return `Test ${work[0].reps}RM`;
  for (const r of work) {
    const rep = r.range || (r.label && /AMAP|–|RM/.test(r.label) ? r.label : `${r.reps}${r.amrap ? '+' : ''}`), l = g[g.length - 1];
    if (l && l.rep === rep) l.n++; else g.push({ rep, n: 1 });
  }
  return g.map(x => `${x.n > 1 ? `${x.n} × ` : ''}${x.rep}`).join(', ');
}
const dpScheme = e => `${e.sets} × ${e.min === e.max ? e.min : `${e.min}–${e.max}`}`;

function fullPreview(data, prog, o, now) {
  const known = l => o.oneRm[l] > 0, max = l => (known(l) ? o.oneRm[l] : STAND_IN), startISO = o.startISO || isoDate(now);
  const entry = { id: 'preview', key: prog.key, startISO, oneRm: Object.fromEntries(CORE.map(l => [l, max(l)])), ...startStep(data) };
  if (prog.year) {
    const maxes = Object.fromEntries(YEAR_LIFTS.map(l => [l, max(l)])), goal = l => (o.goalKg && o.goalKg[l] > 0 ? o.goalKg[l] : plannedMost(l, maxes[l]));
    entry.year = newYear({ maxes, goalKg: Object.fromEntries(YEAR_LIFTS.map(l => [l, goal(l)])), homeRack: o.homeRack !== false });
  }
  const all = sessionsOf(entry), perWeek = Math.max(1, Math.min(o.days.length, prog.days));
  const n = { last: '', count: 0, thisWeek: 0, ...(prog.year ? { from: startISO, sessions: all } : {}) };
  const until = isoDate(addDays(fromIso(startISO), 14 * Math.ceil(all.length / perWeek) + 56));
  const when = new Map(placeSessions(n, o.days, prog.days, all.map((_, i) => i), now, until).map(s => [s.idx, s.iso]));

  // Exercises that go up with what was lifted the last time have a weight only
  // where they come first; later ones depend on the workouts in between.
  const byResults = e => (e.kind === 'dp' || e.kind === 'rule' ? [e.rule, e.name, e.lift, e.sets, e.min, e.max].join(':') : '');
  const first = new Map();
  all.forEach((s, i) => s.ex.forEach(e => { const k = byResults(e); if (k && !first.has(k)) first.set(k, i); }));
  const liftOf = e => (e.startFrom ? e.startFrom.lift : e.lift || (e.kind === 'dp' && CORE.find(l => same(LIFTS[l].name, e.name))) || null);
  return {
    lifts: prog.year ? YEAR_LIFTS : fullProgramLifts(prog.key), known, byResults: first.size > 0,
    sessions: all.map((s, i) => ({
      idx: i, iso: when.get(i) || null, name: s.place ? `${s.name} · ${s.place}` : s.name, test: !!s.test, optional: !!s.optional, resting: (s.rest || []).map(r => r.exercise),
      group: prog.year ? s.phase : 1, week: prog.year ? s.week : sessionWeek(prog, all, i)
    })),
    groupName: g => (prog.year ? `Faza ${g}: ${YEAR.phases[g - 1].name}` : ''),
    exercises: idx => sessionPrescription(data, entry, idx, now).exercises.map((x, k) => {
      const e = all[idx].ex[k], key = byResults(e), lift = liftOf(e);
      const hide = (lift && !known(lift)) || (key && first.get(key) !== idx);
      return { name: x.name, title: !hide ? x.title : e.kind === 'dp' ? dpScheme(e) : scheme(x.rows) };
    })
  };
}

function liftPreview(data, prog, o, now) {
  const lift = prog.lift, known = l => o.oneRm[l] > 0, startISO = isoDate(now);
  const entry = { id: 'preview', key: prog.key, lift, startISO, oneRm: known(lift) ? o.oneRm[lift] : STAND_IN, ...startStep(data), ...(prog.stance && o.stance ? { stance: o.stance } : {}), ...(o.firstDay > 1 ? { firstDay: o.firstDay } : {}) };
  const idxs = upcomingLiftIdx(data, entry, prog.perWeek * YEAR_WEEKS);
  const placed = o.days.length ? placeSessions({ last: '', count: 0, thisWeek: 0 }, o.days, prog.perWeek, idxs, now, isoDate(addDays(now, 7 * YEAR_WEEKS - 1))) : idxs.map(idx => ({ idx, iso: null }));
  return {
    lifts: [lift], known, byResults: false,
    sessions: placed.map(({ idx, iso }) => {
      const s = liftSessionAt(entry, idx);
      return { idx, iso, name: `${s.day}. dan`, test: s.test, optional: false, resting: [], group: prog.open ? 1 : s.cycle, week: prog.open ? s.cycle : s.week };
    }),
    groupName: g => (prog.open ? '' : `Cikel ${g}`),
    exercises: idx => liftPrescription(data, entry, idx).exercises.map(x => ({ name: x.name, title: known(lift) ? x.title : scheme(x.rows) }))
  };
}

// kind: 'full' or 'lift'; o: what the start sheet asks for: { oneRm: { lift: kg },
// days: [0–6], stance, firstDay }, for the one-year program also { goalKg, startISO,
// homeRack } (not answered yet: as the program is written, with a rack).
// Returns { prog, sessions, groups: [{ key, name, weeks: [{ key, week, sessions }] }],
// exercises(idx): [{ name, title }], maxes: [{ label, kg }], missing, startISO, endISO }.
export function previewProgram(data, kind, key, o, now = new Date()) {
  const prog = kind === 'lift' ? liftProgramByKey(key) : fullProgramByKey(key);
  const p = kind === 'lift' ? liftPreview(data, prog, o, now) : fullPreview(data, prog, o, now);
  const groups = [];
  for (const s of p.sessions) {
    let g = groups[groups.length - 1];
    if (!g || g.key !== s.group) groups.push(g = { key: s.group, name: p.groupName(s.group), weeks: [] });
    let w = g.weeks[g.weeks.length - 1];
    if (!w || w.week !== s.week) g.weeks.push(w = { key: `${s.group}:${s.week}`, week: s.week, sessions: [] });
    w.sessions.push(s);
  }
  const dates = p.sessions.map(s => s.iso).filter(Boolean), label = l => (prog.year ? `${liftName(l)}${YEAR.lifts[l].baseReps > 1 ? ` ${YEAR.lifts[l].baseReps}RM` : ''}` : LIFTS[l].label);
  return {
    prog, sessions: p.sessions, groups, exercises: p.exercises, byResults: p.byResults,
    maxes: p.lifts.filter(p.known).map(l => ({ lift: l, label: label(l), kg: o.oneRm[l] })), missing: p.lifts.filter(l => !p.known(l)).map(l => ({ lift: l, label: label(l) })),
    startISO: dates[0] || null, endISO: dates[dates.length - 1] || null
  };
}

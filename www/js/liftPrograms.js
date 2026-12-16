// Programs for a single lift (bench, squat, deadlift, overhead press) that run
// next to each other. A program is a cycle of a few weeks, usually ending with
// a new max; it repeats with that max until stopped. Results per cycle.
// Exercises of a lift session are tagged with ex.liftProgram = { id, idx }.
import { isoDate, addDays, startOfWeek } from './util.js';
import { exerciseHistory } from './stats.js';
import { LIFTS, getOneRm, setOneRm, muscleOf, fmtKg } from './programs.js';
import { NUCKOLS } from './liftProgramsData.js';
import { LIFTVAULT } from './liftProgramsVault.js';

const f25 = kg => Math.floor(kg / 2.5 + 1e-9) * 2.5;
const r25 = kg => Math.round(kg / 2.5) * 2.5;
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// RPE chart (RTS / Mike Tuchscherer): % of 1RM for 1–12 reps at an RPE.
const RPE_CHART = {
  10: [100, 95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68],
  9.5: [97.8, 93.9, 90.7, 87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7],
  9: [95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3],
  8.5: [93.9, 90.7, 87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64],
  8: [92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3, 62.6],
  7.5: [90.7, 87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64, 61.3],
  7: [89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3, 62.6, 59.9],
  6.5: [87.8, 85, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64, 61.3, 58.6],
  6: [86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68, 65.3, 62.6, 59.9, 57.2]
};
export function rpePct(reps, rpe) {
  const row = RPE_CHART[rpe] || RPE_CHART[8];
  return row[Math.min(12, Math.max(1, Math.round(reps))) - 1];
}
// Reps one can expect at pct % of the max (to pre-fill AMAP sets).
function repsAt(pct) {
  const row = RPE_CHART[10];
  let n = 1;
  while (n < 12 && row[n] >= pct) n++;
  return n;
}

export const LIFT_PROGRAMS = [...NUCKOLS, ...LIFTVAULT];
export function liftProgramByKey(key) { return LIFT_PROGRAMS.find(p => p.key === key) || null; }
export const PROGRAM_LIFTS = ['bench', 'squat', 'deadlift'];

// ---- state -----------------------------------------------------------------------

export function liftProgramsOf(data) {
  if (!data.liftPrograms) data.liftPrograms = { active: {}, history: [] };
  return data.liftPrograms;
}
export function activeLiftPrograms(data) { return Object.values(liftProgramsOf(data).active).filter(Boolean); }

const cache = new WeakMap();
function sessionsOf(entry) {
  const p = liftProgramByKey(entry.key);
  if (!p) return [];
  if (!cache.has(p)) cache.set(p, p.build());
  return cache.get(p);
}

// Sessions done: [{ idx, workout }] in order (a session tags several exercises).
export function liftDone(data, id) {
  const byIdx = new Map();
  for (const w of data.workouts) {
    for (const ex of w.exercises || []) {
      if (ex.liftProgram && ex.liftProgram.id === id && !byIdx.has(ex.liftProgram.idx)) byIdx.set(ex.liftProgram.idx, { idx: ex.liftProgram.idx, workout: w });
    }
  }
  return [...byIdx.values()].sort((a, b) => a.idx - b.idx);
}

function setsOf(ex) { return ex ? ex.sets.map(s => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) || 0 })).filter(s => s.reps > 0) : []; }
function exIn(workout, name) { return (workout.exercises || []).find(e => same(e.name, name)); }
function lastTop(data, name) {
  const h = exerciseHistory(data, name);
  return h.length ? h[h.length - 1].topKg || null : null;
}

// Names of the exercises a program uses; "opposite" is the other deadlift stance.
function exName(entry, n) {
  if (n === 'main') return LIFTS[entry.lift].name;
  if (n === 'opposite') return entry.stance === 'sumo' ? 'Deadlift (klasični)' : 'Sumo Deadlift';
  return n;
}

// ---- the engine ------------------------------------------------------------------
// One context per prescription: memoised maxes and weights of earlier sessions.
function engine(data, entry) {
  const S = sessionsOf(entry);
  const per = S.length;
  const prog = liftProgramByKey(entry.key);
  const done = new Map(liftDone(data, entry.id).map(d => [d.idx, d.workout]));
  const memo = new Map();
  const remember = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  const tier = (tiers, reps) => tiers.reduce((a, [min, add]) => (reps >= min ? add : a), 0);

  // Logged best weight of an exercise in a done session.
  const loggedTop = (idx, name) => {
    const w = done.get(idx);
    const s = w ? setsOf(exIn(w, name)) : [];
    return s.length ? Math.max(...s.map(x => x.kg)) : null;
  };
  // Reps of the AMAP set (most reps at the prescribed weight).
  const loggedAmap = (idx, name, kg) => {
    const w = done.get(idx);
    const s = w ? setsOf(exIn(w, name)).filter(x => Math.abs(x.kg - kg) < 0.01) : [];
    return s.length ? Math.max(...s.map(x => x.reps)) : null;
  };
  const bestE1rm = (idx, name) => {
    const w = done.get(idx);
    const s = w ? setsOf(exIn(w, name)).filter(x => x.kg > 0 && x.reps >= 1 && x.reps <= 12) : [];
    return s.length ? Math.max(...s.map(x => x.kg / (rpePct(x.reps, 10) / 100))) : null;
  };
  const idxOf = (c, week, day) => { const i = S.findIndex(s => s.week === week && s.day === day); return i < 0 ? -1 : c * per + i; };

  // The max a week runs on: the cycle's start, plus what AMAP sets earned.
  function weekMax(c, week) {
    return remember(`m${c}:${week}`, () => (week <= 1 ? startMax(c) : weekMax(c, week - 1) + weekAdds(c, week - 1)));
  }
  function weekAdds(c, week) {
    return remember(`a${c}:${week}`, () => {
      let add = 0;
      S.forEach((s, i) => {
        if (s.week !== week || !done.has(c * per + i)) return;
        s.ex.forEach((e, ei) => e.rows.forEach((r, ri) => {
          if (r.e1rm) {
            // The session's best estimated 1RM replaces the max from next week on.
            const est = bestE1rm(c * per + i, exName(entry, e.n));
            if (est) add = r25(est / (e.mf || 1)) - weekMax(c, week);
            return;
          }
          if (!r.rule) return;
          const kg = weights(c, i)[ei][ri];
          const reps = loggedAmap(c * per + i, exName(entry, e.n), kg);
          if (reps != null) add += tier(r.rule, reps);
        }));
      });
      return add;
    });
  }
  // The max a cycle starts from: the start, then each cycle's test, else what AMAP sets earned.
  function startMax(c) {
    return remember(`s${c}`, () => {
      if (c <= 0) return entry.oneRm;
      const t = testResult(c - 1);
      if (t) return t;
      const lastWeek = Math.max(...S.map(s => s.week));
      return weekMax(c - 1, lastWeek) + weekAdds(c - 1, lastWeek);
    });
  }
  function testResult(c) {
    for (let i = 0; i < per; i++) {
      const s = S[i];
      const tr = s.ex.find(e => e.n === 'main' && e.rows.some(r => r.w && (r.w.test || r.w.rmtest)));
      if (!tr || !done.has(c * per + i)) continue;
      const row = tr.rows.find(r => r.w && (r.w.test || r.w.rmtest));
      const sets = setsOf(exIn(done.get(c * per + i), exName(entry, 'main')));
      // Far below the max means only warm-ups were logged (failed attempts have no reps): no result.
      const floor = weekMax(c, s.week) * 0.9;
      if (row.w.rmtest) {
        const ok = sets.filter(x => x.reps >= row.w.rmtest);
        const est = ok.length ? r25(Math.max(...ok.map(x => x.kg)) / (rpePct(row.w.rmtest, 10) / 100)) : 0;
        if (est >= floor) return est;
      } else {
        const best = Math.max(0, ...sets.map(x => x.kg));
        if (best > 0 && best >= floor) return best;
      }
    }
    return null;
  }

  // Weight of every row of session i in cycle c: [exercise][row] → kg (or null).
  function weights(c, i) {
    return remember(`w${c}:${i}`, () => {
      const s = S[i];
      const max = weekMax(c, s.week);
      const idx = c * per + i;
      return s.ex.map(e => {
        const name = exName(entry, e.n);
        let prev = null;
        return e.rows.map(r => {
          const w = r.w;
          let kg = null;
          if (typeof w === 'number') kg = f25(max * (e.mf || 1) * w / 100);
          else if (w.pct != null) kg = f25((max + (w.maxAdd || 0)) * (e.mf || 1) * w.pct / 100 + (w.add || 0));
          else if (w === 'same') kg = prev;
          else if (w === 'feel') kg = lastTop(data, name);
          else if (w === 'bw') kg = 0;
          else if (w === 'w1') {
            const j = S.findIndex(x => x.week === 1 && x.ex.some(y => y.n === e.n));
            kg = (j >= 0 && loggedTop(c * per + j, name)) || (j >= 0 && j !== i ? (weights(c, j)[S[j].ex.findIndex(y => y.n === e.n)] || [])[0] : null) || lastTop(data, name);
          } else if (w === 'heavier') {
            const j = S.findIndex(x => x.week === s.week - 1 && x.day === s.day);
            const last = j >= 0 ? loggedTop(c * per + j, name) : null;
            kg = last != null ? last + 2.5 : lastTop(data, name);
          } else if (w.rm) {
            if (w.f) kg = f25(max * (e.mf || 1) * w.f * rpePct(w.rm, 10) / 100);
            else {
              // xRM by feel: last week's weight on this day; light high-rep work (20RM+) has no other guess.
              const j = S.findIndex(x => x.week === s.week - 1 && x.day === s.day);
              kg = (j >= 0 ? loggedTop(c * per + j, name) : null) ?? (w.rm < 20 ? lastTop(data, name) : null);
            }
          } else if (w.rpe) {
            kg = f25(max * (e.mf || 1) * (w.f || 1) * rpePct(typeof r.r === 'number' ? r.r : 6, w.rpe) / 100);
          } else if (w.top) {
            // Heavy set by feel: a bit more than the same session last cycle, else from the RPE chart.
            const last = c > 0 ? loggedTop((c - 1) * per + i, name) : null;
            kg = last ? last + 2.5 : f25(max * (e.mf || 1) * (w.f || 1) * rpePct(r.r, w.top) / 100);
          } else if (w.plus) {
            const j = S.findIndex(x => x.week === s.week - 1 && x.day === s.day);
            const last = j >= 0 ? loggedTop(c * per + j, name) : null;
            kg = last ? last + w.plus : (j >= 0 ? (weights(c, j)[0] || [])[0] + w.plus : null);
          } else if (w.lastweek) {
            const j = S.findIndex(x => x.week === s.week - 1 && x.ex.some(y => y.n === e.n));
            const last = j >= 0 ? (loggedTop(c * per + j, name) || (weights(c, j)[S[j].ex.findIndex(y => y.n === e.n)] || [])[0]) : null;
            kg = last ? f25(last * w.lastweek / 100) : null;
          } else if (w.lp) {
            // Linear progression per day: last week's weight, more after a good AMAP set.
            const prevIdx = idx - per;
            if (prevIdx >= 0) {
              const pc = Math.floor(prevIdx / per), pi = prevIdx - pc * per;
              const planned = weights(pc, pi)[0][0];
              if (done.has(prevIdx)) {
                const got = loggedTop(prevIdx, name) ?? planned;
                const reps = loggedAmap(prevIdx, name, got);
                kg = got + (reps != null ? tier(w.lp, reps) : 0);
              } else kg = planned;
            } else kg = f25(max * w.p / 100);
          } else if (w.test || w.rmtest) kg = null;
          prev = kg;
          return kg;
        });
      });
    });
  }
  return { S, per, prog, done, weekMax, startMax, weights, testResult, loggedTop };
}

// ---- prescription ----------------------------------------------------------------

function warmups(firstKg) {
  if (!(firstKg > 0)) return [];
  const out = [];
  if (firstKg >= 60) out.push({ kg: 20, reps: 8 });
  for (const [f, reps] of [[0.5, 5], [0.7, 3], [0.85, 1]]) {
    const kg = r25(firstKg * f);
    if (kg > 20 && kg < firstKg - 2.5 && !out.some(o => o.kg === kg)) out.push({ kg, reps });
  }
  return out.map(o => ({ ...o, working: false, label: 'ogrevanje' }));
}

const guessMuscle = name => muscleOf(name) || (/squat/i.test(name) ? 'Quads' : /pull|row/i.test(name) ? 'Back' : /triceps/i.test(name) ? 'Triceps' : /press|push|dip/i.test(name) ? 'Chest' : '');

const title = rows => {
  const work = rows.filter(r => r.working);
  if (!work.length) return '';
  const bw = work.every(r => r.kg === 0);
  if (bw || work.every(r => r.kg == null)) {
    const g = [];
    for (const r of work) { const l = g[g.length - 1]; if (l && l.reps === r.reps && l.label === r.label) l.n++; else g.push({ reps: r.reps, label: r.label, n: 1 }); }
    return g.map(x => `${x.n} × ${x.label && /AMAP|–/.test(x.label) ? x.label : x.reps}`).join(', ') + (bw ? ' · lastna teža' : ' · izberi težo');
  }
  const g = [];
  for (const r of work) {
    const l = g[g.length - 1];
    const rep = r.label && /AMAP|–|RM/.test(r.label) ? r.label : String(r.reps);
    if (l && l.kg === r.kg && l.rep === rep) l.n++;
    else g.push({ kg: r.kg, rep, n: 1 });
  }
  return g.map(x => `${x.n > 1 ? `${x.n} × ` : ''}${x.rep}${x.kg != null ? ` @ ${fmtKg(x.kg)}` : ''}`).join(', ') + ' kg';
};

const tierText = tiers => tiers.map(([min, add], k) => `${min}${tiers[k + 1] ? `–${tiers[k + 1][0] - 1}` : '+'} pon. → +${fmtKg(add)} kg`).join(', ');

// Exercises of session idx (absolute: cycle × sessions per cycle + session).
export function liftPrescription(data, entry, idx) {
  const E = engine(data, entry);
  if (!E.prog || !E.per) return null;
  const c = Math.floor(idx / E.per), i = idx % E.per, sess = E.S[i];
  const max = E.weekMax(c, sess.week);
  const ws = E.weights(c, i);
  const exercises = sess.ex.map((e, ei) => {
    const name = exName(entry, e.n);
    const rows = [];
    const notes = [];
    e.rows.forEach((r, ri) => {
      const kg = ws[ei][ri];
      if (r.w && (r.w.test || r.w.rmtest)) {
        if (r.w.rmtest) {
          const k = r25(max * rpePct(r.w.rmtest, 10) / 100);
          rows.push({ kg: k, reps: r.w.rmtest, working: true, label: `${r.w.rmtest}RM`, confirm: true });
          notes.push(`Poišči ${r.w.rmtest}RM — iz njega se izračuna nov max.`);
        } else {
          const at = r.w.attempts || [95, 100, 103];
          let last = 0;
          at.forEach((p, k) => { const kgA = Math.max(last + 2.5, r25(max * p / 100)); last = kgA; rows.push({ kg: kgA, reps: 1, working: true, label: `${k + 1}. poskus`, confirm: true }); });
          notes.push('Nov 1RM brez odstopanj v tehniki. Počitek 3–5 min; zadnji poskus samo, če je prejšnji šel gladko.');
        }
        return;
      }
      for (let k = 0; k < r.s; k++) {
        let reps = r.r, label = r.lbl || '', confirm = false;
        if (r.r === 'AMAP' || r.r === 'AMAP-2') {
          const onMax = e.n === 'main' || e.basedOnMax;
          const guess = r.target || (typeof r.w === 'number' ? repsAt(r.w) : onMax && kg > 0 && max > 0 ? repsAt(kg / max * 100) : 8);
          reps = r.r === 'AMAP' ? guess : Math.max(1, guess - 2);
          label = label || (r.r === 'AMAP' ? 'AMAP' : 'AMAP − 2');
          confirm = true;
        } else if (typeof r.r === 'string' && r.r.includes('-')) {
          const [a, b] = r.r.split('-').map(Number);
          reps = a; label = label || `${a}–${b}`;
        }
        if (r.emom && !label) label = 'EMOM';
        if (r.w && r.w.rm && !label) label = `${r.w.rm}RM`;
        rows.push({ kg, reps, working: true, label, confirm });
      }
      if (r.rule) notes.push(`AMAP: ${tierText(r.rule)} na max za naslednji teden.`);
      if (r.e1rm) notes.push('Ocena 1RM iz tega seta postane max za naprej.');
      if (r.w && r.w.lp) notes.push(`Naslednji teden: ${tierText(r.w.lp)} (glede na AMAP).`);
    });
    if (e.note) notes.unshift(e.note);
    if (ei === 0 && sess.note) notes.unshift(sess.note);
    const work = rows.filter(r => r.working);
    const pctRows = e.rows.filter(r => typeof r.w === 'number');
    if (pctRows.length && (e.n === 'main' || e.basedOnMax)) notes.push(e.mf && e.mf !== 1 ? `Od ${fmtKg(f25(max * e.mf))} kg (${Math.round(e.mf * 100)} % maksa ${fmtKg(max)} kg).` : `Od maksa ${fmtKg(max)} kg.`);
    const first = work[0];
    const needsWarm = (e.n === 'main' || e.n === 'opposite' || e.warm) && first && first.kg > 0 && !(typeof e.rows[0].w === 'number' && e.rows[0].w <= 55);
    const all = [...(needsWarm ? warmups(first.kg) : []), ...rows];
    return { name, muscle: guessMuscle(name), rows: all, title: title(all), desc: notes.join(' ') };
  });
  return { prog: E.prog, sess, cycle: c + 1, max, exercises };
}

// "cikel 2, teden 3, dan 1" — programs without a fixed cycle count weeks only.
export function whereText(prog, cycle, week, day) {
  return prog && prog.open ? `teden ${cycle}, dan ${day}` : `cikel ${cycle}, teden ${week}, dan ${day}`;
}

// Next session of a lift's program and whether it can be done today.
export function nextLiftSession(data, lift, now = new Date()) {
  const entry = liftProgramsOf(data).active[lift];
  if (!entry) return null;
  const prog = liftProgramByKey(entry.key);
  if (!prog) return null;
  const S = sessionsOf(entry), per = S.length;
  const done = liftDone(data, entry.id);
  const idx = done.length ? done[done.length - 1].idx + 1 : 0;
  const sess = S[idx % per];
  const from = isoDate(startOfWeek(now)), to = isoDate(addDays(startOfWeek(now), 6)), today = isoDate(now);
  const thisWeek = done.filter(d => d.workout.dateISO >= from && d.workout.dateISO <= to).length;
  let blocked = null;
  if (done.some(d => d.workout.dateISO === today)) blocked = 'Današnji trening programa je že opravljen.';
  else if (thisWeek >= prog.perWeek) blocked = `Ta teden opravljeno (${prog.perWeek}/${prog.perWeek}).`;
  const test = sess.ex.some(e => e.rows.some(r => r.w && (r.w.test || r.w.rmtest)));
  const cycle = Math.floor(idx / per) + 1;
  return { entry, prog, idx, cycle, week: sess.week, day: sess.day, where: whereText(prog, cycle, sess.week, sess.day), test, thisWeek, blocked };
}

// Per cycle: { cycle, before, after, ... } — after once the cycle is complete.
export function liftResults(data, entry) {
  const E = engine(data, entry);
  if (!E.per) return [];
  const done = liftDone(data, entry.id);
  const cycles = done.length ? Math.floor(done[done.length - 1].idx / E.per) + 1 : 0;
  const out = [];
  for (let c = 0; c < cycles; c++) {
    const inC = done.filter(d => Math.floor(d.idx / E.per) === c);
    const complete = inC.some(d => d.idx === c * E.per + E.per - 1);
    const firstKg = E.loggedTop(c * E.per, exName(entry, E.S[0].ex[0].n));
    out.push({
      cycle: c + 1, before: E.startMax(c), after: complete ? E.startMax(c + 1) : null, tested: !!E.testResult(c),
      startISO: inC[0].workout.dateISO, endISO: inC[inC.length - 1].workout.dateISO, sessions: inC.length, per: E.per, complete, firstKg
    });
  }
  return out;
}

// Suggestion card for an exercise that belongs to a lift session of this workout.
export function liftRec(data, workout, name) {
  for (const ls of (workout && workout.liftSessions) || []) {
    const entry = liftProgramsOf(data).active[ls.lift];
    if (!entry || entry.id !== ls.id) continue;
    const pr = liftPrescription(data, entry, ls.idx);
    const e = pr && pr.exercises.find(x => same(x.name, name));
    if (!e) continue;
    const work = e.rows.filter(r => r.working);
    return {
      type: 'program', program: true, title: e.title, reason: e.desc, link: '#/programi',
      head: `${pr.prog.short} · ${whereText(pr.prog, pr.cycle, pr.sess.week, pr.sess.day)}`, last: '',
      plan: e.rows, kg: work.length ? work[0].kg : null, reps: work.map(r => r.reps)
    };
  }
  return null;
}

// Exercises (empty rows) for the lift sessions planned in a workout.
export function liftWorkoutExercises(data, sessions) {
  const out = [];
  for (const ls of sessions) {
    const entry = liftProgramsOf(data).active[ls.lift];
    const pr = entry && liftPrescription(data, entry, ls.idx);
    if (!pr) continue;
    for (const e of pr.exercises) {
      if (out.some(o => same(o.name, e.name))) continue;
      out.push({ name: e.name, muscle: e.muscle, sets: e.rows.map(() => ({ kg: '', reps: '', done: false })) });
    }
  }
  return out;
}

// ---- start, stop, finish ---------------------------------------------------------

export function startLiftProgram(data, key, oneRm, opts = {}, now = new Date()) {
  const prog = liftProgramByKey(key);
  const st = liftProgramsOf(data);
  if (st.active[prog.lift]) stopLiftProgram(data, prog.lift, now);
  if (oneRm > 0) setOneRm(data, prog.lift, oneRm);
  st.active[prog.lift] = {
    id: 'lp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    key, lift: prog.lift, startISO: isoDate(now), oneRm: oneRm || getOneRm(data, prog.lift), ...(opts.stance ? { stance: opts.stance } : {})
  };
  return st.active[prog.lift];
}

export function stopLiftProgram(data, lift, now = new Date()) {
  const st = liftProgramsOf(data);
  const entry = st.active[lift];
  if (!entry) return;
  if (liftDone(data, entry.id).length) st.history.push({ ...entry, endISO: isoDate(now) });
  delete st.active[lift];
}

// Called when a workout is finished: tags the exercises of each lift session it
// contained; a finished test (or a new max from AMAP sets) becomes the lift's 1RM.
export function tagLiftWorkout(data, workout, sessions) {
  const st = liftProgramsOf(data);
  for (const ls of sessions || []) {
    const entry = st.active[ls.lift];
    if (!entry || entry.id !== ls.id) continue;
    const pr = liftPrescription(data, entry, ls.idx);
    if (!pr) continue;
    let tagged = false;
    for (const e of pr.exercises) {
      const ex = exIn(workout, e.name);
      if (ex && ex.sets.length) { ex.liftProgram = { id: entry.id, idx: ls.idx }; tagged = true; }
    }
    if (tagged) {
      const E = engine(data, entry);
      const c = Math.floor(ls.idx / E.per);
      const t = E.testResult(c);
      if (t) setOneRm(data, entry.lift, t);
    }
  }
}

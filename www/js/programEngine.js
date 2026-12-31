// Weights of text-notation programs (liftDsl.js): the lift programs and the
// full programs written in the same notation. A program is a list of sessions
// { week, day, ex: [{ n, rows, mf? }] }; every exercise belongs to a lift
// (its max) or to none (accessories by feel). Maxes start from the 1RMs, move
// with AMAP rules and estimated 1RMs week by week, and a test sets the next
// cycle's max.
import { fmtKg, same } from './util.js';
import { exerciseHistory } from './stats.js';
import { EXERCISE_LIBRARY } from './exercises.js';
import { editsAt, ratio, stepAt, floorStep, roundStep, BAR } from './programTweaks.js';

export const r25 = kg => Math.round(kg / 2.5) * 2.5;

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

export function setsOf(ex) { return ex ? ex.sets.filter(s => !s.warm).map(s => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) || 0 })).filter(s => s.reps > 0) : []; }
export function exIn(workout, name) { return (workout.exercises || []).find(e => same(e.name, name)); }
function lastTop(data, name) {
  const h = exerciseHistory(data, name);
  return h.length ? h[h.length - 1].topKg || null : null;
}
// Rows the engine reads: text-notation exercises only (full programs mix in other kinds).
const rowsOf = e => (e.kind && e.kind !== 'lv' ? [] : e.rows || []);

// ---- the engine ------------------------------------------------------------------
// One context per prescription: memoised maxes and weights of earlier sessions.
//   S        sessions;  done  Map(absolute idx → finished workout)
//   startOf  lift → max the program starts from
//   liftOf   exercise → lift whose max loads it (null: none)
//   nameOf   exercise → exercise name in the log
//   isMain   exercise → the lift itself (tests and estimated 1RMs read it)
//   entry    the running program, for corrections made on the way (programTweaks.js)
//   unit     what a corrected 1RM is worth in this program's max (training max: 0.9)
export function makeEngine({ data, S, done, startOf, liftOf, nameOf, isMain, maxWord = 'maksa', entry = {}, unit = 1 }) {
  const per = S.length;
  const memo = new Map();
  const remember = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
  const tier = (tiers, reps) => tiers.reduce((a, t) => (reps >= t[0] ? t : a), null);

  // Logged best weight of an exercise in a done session.
  const loggedTop = (idx, name) => {
    const w = done.get(idx);
    const s = w ? setsOf(exIn(w, name)) : [];
    return s.length ? Math.max(...s.map(x => x.kg)) : null;
  };
  // Reps of the AMAP set: most reps at the prescribed weight, or the last set
  // there when the AMAP closes the exercise (a failed AMAP after sets of 5).
  const loggedAmap = (idx, name, kg, last) => {
    const w = done.get(idx);
    const s = w ? setsOf(exIn(w, name)).filter(x => Math.abs(x.kg - kg) < 0.01) : [];
    return s.length ? (last ? s[s.length - 1].reps : Math.max(...s.map(x => x.reps))) : null;
  };
  const bestE1rm = (idx, name) => {
    const w = done.get(idx);
    const s = w ? setsOf(exIn(w, name)).filter(x => x.kg > 0 && x.reps >= 1 && x.reps <= 12) : [];
    return s.length ? Math.max(...s.map(x => x.kg / (rpePct(x.reps, 10) / 100))) : null;
  };

  // The max a week runs on: the cycle's start, plus what AMAP sets earned.
  function weekMax(c, week, lift) {
    if (!lift) return null;
    return remember(`m${c}:${week}:${lift}`, () => (week <= 1 ? startMax(c, lift) : weekMax(c, week - 1, lift) + weekAdds(c, week - 1, lift)));
  }
  // The max of one session: the week's, plus corrections made by hand since the
  // last test (a test replaces them).
  function maxFor(c, i, lift) {
    if (!lift) return null;
    return remember(`f${c}:${i}:${lift}`, () => {
      let m = weekMax(c, S[i].week, lift);
      for (const e of editsAt(entry, lift, c * per + i)) {
        let tested = false;
        for (let k = Math.floor(e.at / per); k < c && !tested; k++) tested = !!testResult(k, lift);
        if (!tested) m += (e.kg - e.old) * unit;
      }
      return m;
    });
  }
  function weekAdds(c, week, lift) {
    return remember(`a${c}:${week}:${lift}`, () => {
      let add = 0;
      S.forEach((s, i) => {
        if (s.week !== week || !done.has(c * per + i)) return;
        s.ex.forEach((e, ei) => {
          if (liftOf(e) !== lift) return;
          rowsOf(e).forEach((r, ri) => {
            if (r.e1rm) {
              // The session's best estimated 1RM replaces the max from next week on.
              const est = bestE1rm(c * per + i, nameOf(e));
              if (est) add = r25(est / (e.mf || 1)) - maxFor(c, i, lift);
              return;
            }
            if (!r.rule && !r.perRep) return;
            const kg = weights(c, i)[ei][ri];
            const reps = loggedAmap(c * per + i, nameOf(e), kg, ri === e.rows.length - 1);
            if (reps == null) return;
            if (r.perRep) { add += Math.max(0, reps - r.perRep[0]) * r.perRep[1]; return; }
            const t = tier(r.rule, reps);
            if (t) add += t[2] ? maxFor(c, i, lift) * t[1] / 100 : t[1];
          });
        });
      });
      return add;
    });
  }
  // The max a cycle starts from: the start, then each cycle's test, else what AMAP sets earned.
  function startMax(c, lift) {
    return remember(`s${c}:${lift}`, () => {
      if (c <= 0) return startOf(lift);
      const t = testResult(c - 1, lift);
      if (t) return t;
      const lastWeek = Math.max(...S.map(s => s.week));
      return weekMax(c - 1, lastWeek, lift) + weekAdds(c - 1, lastWeek, lift);
    });
  }
  function testResult(c, lift) {
    for (let i = 0; i < per; i++) {
      const s = S[i];
      const tr = s.ex.find(e => isMain(e) && liftOf(e) === lift && rowsOf(e).some(r => r.w && (r.w.test || r.w.rmtest)));
      if (!tr || !done.has(c * per + i)) continue;
      const row = tr.rows.find(r => r.w && (r.w.test || r.w.rmtest));
      const sets = setsOf(exIn(done.get(c * per + i), nameOf(tr)));
      // Far below the max means only warm-ups were logged (failed attempts have no reps): no result.
      const floor = maxFor(c, i, lift) * 0.9;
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
      const idx = c * per + i;
      const step = stepAt(entry, idx);
      const f25 = kg => floorStep(kg, step);
      return s.ex.map(e => {
        const name = nameOf(e);
        const max = maxFor(c, i, liftOf(e));
        // A weight taken over from session j, moved along when the max was corrected since.
        const from = (j, kg) => {
          const q = kg > 0 && liftOf(e) ? ratio(entry, liftOf(e), j, idx) : 1;
          return q === 1 ? kg : f25(kg * q);
        };
        // By feel: the weight of the last workout with this exercise.
        const byFeel = () => {
          const kg = lastTop(data, name);
          if (!(kg > 0) || !(entry.edits || []).length) return kg;
          return from(Math.max(...[...done.keys()].filter(k => k < idx && exIn(done.get(k), name)), -1), kg);
        };
        let prev = null;
        return rowsOf(e).map(r => {
          const w = r.w;
          let kg = null;
          if (typeof w === 'number') kg = max != null ? f25(max * (e.mf || 1) * w / 100) : null;
          else if (w.pct != null) {
            const top = max != null ? (max + (w.maxAdd || 0)) * (e.mf || 1) : null;
            kg = top != null ? f25(top * w.pct / 100 + (w.add || 0)) : null;
            // "minus 35 kg" suits a heavy bench; from a light one at most half comes off, and not below the bar.
            if (kg != null && w.add < 0) kg = Math.max(kg, f25(Math.min(BAR, top / 2)));
          }
          else if (w === 'same') kg = prev;
          else if (w === 'feel') kg = byFeel();
          else if (w === 'bw') kg = 0;
          else if (w.feelAdd) { const l = byFeel(); kg = l != null ? l + w.feelAdd : null; }
          else if (w.prevPct) kg = prev != null ? f25(prev * w.prevPct / 100) : null;
          else if (w.prevAdd) kg = prev != null ? prev + w.prevAdd : null;
          else if (w === 'w1') {
            const j = S.findIndex(x => x.week === 1 && x.ex.some(y => y.n === e.n));
            kg = (j >= 0 && from(c * per + j, loggedTop(c * per + j, name))) || (j >= 0 && j !== i ? (weights(c, j)[S[j].ex.findIndex(y => y.n === e.n)] || [])[0] : null) || byFeel();
          } else if (w === 'heavier') {
            const j = S.findIndex(x => x.week === s.week - 1 && x.day === s.day);
            const last = j >= 0 ? from(c * per + j, loggedTop(c * per + j, name)) : null;
            kg = last != null ? last + 2.5 : byFeel();
          } else if (w.rm) {
            if (w.f) kg = max != null ? f25(max * (e.mf || 1) * w.f * rpePct(w.rm, 10) / 100) : byFeel();
            else {
              // xRM by feel: last week's weight on this day; light high-rep work (20RM+) has no other guess.
              const j = S.findIndex(x => x.week === s.week - 1 && x.day === s.day);
              kg = (j >= 0 ? from(c * per + j, loggedTop(c * per + j, name)) : null) ?? (w.rm < 20 ? byFeel() : null);
            }
          } else if (w.rpe) {
            kg = max != null ? f25(max * (e.mf || 1) * (w.f || 1) * rpePct(typeof r.r === 'number' ? r.r : 6, w.rpe) / 100) : null;
          } else if (w.top) {
            // Heavy set by feel: a bit more than the same session last cycle, else from the RPE chart.
            const last = c > 0 ? from((c - 1) * per + i, loggedTop((c - 1) * per + i, name)) : null;
            kg = last ? last + 2.5 : max != null ? f25(max * (e.mf || 1) * (w.f || 1) * rpePct(r.r, w.top) / 100) : null;
          } else if (w.plus) {
            const j = S.findIndex(x => x.week === s.week - 1 && x.day === s.day);
            const last = j >= 0 ? from(c * per + j, loggedTop(c * per + j, name)) : null;
            kg = last ? last + w.plus : (j >= 0 ? from(c * per + j, (weights(c, j)[0] || [])[0]) + w.plus : null);
          } else if (w.lastweek) {
            const j = S.findIndex(x => x.week === s.week - 1 && x.ex.some(y => y.n === e.n));
            const last = j >= 0 ? from(c * per + j, loggedTop(c * per + j, name) || (weights(c, j)[S[j].ex.findIndex(y => y.n === e.n)] || [])[0]) : null;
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
                kg = from(prevIdx, got) + (reps != null ? (tier(w.lp, reps) || [0, 0])[1] : 0);
              } else kg = from(prevIdx, planned);
            } else kg = max != null ? f25(max * w.p / 100) : null;
          } else if (w.test || w.rmtest) kg = null;
          prev = kg;
          return kg;
        });
      });
    });
  }
  return { S, per, done, liftOf, nameOf, isMain, maxWord, weekMax, maxFor, startMax, weights, testResult, loggedTop, stepAt: idx => stepAt(entry, idx) };
}

// ---- prescription ----------------------------------------------------------------

export function warmups(firstKg) {
  if (!(firstKg > 0)) return [];
  const out = [];
  if (firstKg >= 60) out.push({ kg: 20, reps: 8 });
  for (const [f, reps] of [[0.5, 5], [0.7, 3], [0.85, 1]]) {
    const kg = r25(firstKg * f);
    if (kg > 20 && kg < firstKg - 2.5 && !out.some(o => o.kg === kg)) out.push({ kg, reps });
  }
  return out.map(o => ({ ...o, working: false, label: 'ogrevanje' }));
}

const muscleOf = name => {
  for (const g of EXERCISE_LIBRARY) if (g.exercises.some(e => same(e, name))) return g.group;
  return /deadlift/i.test(name) ? 'Hamstrings & Glutes' : '';
};
export const guessMuscle = name => muscleOf(name) || (/squat/i.test(name) ? 'Quads' : /pull|row/i.test(name) ? 'Back' : /triceps/i.test(name) ? 'Triceps' : /press|push|dip/i.test(name) ? 'Chest' : '');

export const rowsTitle = rows => {
  const work = rows.filter(r => r.working);
  if (!work.length) return '';
  const bw = work.every(r => r.kg === 0);
  if (bw || work.every(r => r.kg == null)) {
    const g = [];
    for (const r of work) { const l = g[g.length - 1]; if (l && l.reps === r.reps && l.label === r.label) l.n++; else g.push({ reps: r.reps, label: r.label, n: 1 }); }
    return g.map(x => (x.label && /RM/.test(x.label) ? (x.n > 1 ? `${x.n} × ${x.label}` : x.label) : `${x.n} × ${x.label && /AMAP|–/.test(x.label) ? x.label : x.reps}`)).join(', ') + (bw ? ' · lastna teža' : ' · izberi težo');
  }
  const g = [];
  for (const r of work) {
    const l = g[g.length - 1];
    const rep = r.label && /AMAP|–|RM/.test(r.label) ? r.label : String(r.reps);
    if (l && l.kg === r.kg && l.rep === rep) l.n++;
    else g.push({ kg: r.kg, rep, n: 1 });
  }
  // "kg" after the last of the weighted sets in a row, "z lastno težo" after bodyweight ones.
  const kind = x => (x && (x.kg > 0 ? 'kg' : x.kg === 0 ? 'z lastno težo' : ''));
  return g.map((x, i) => `${x.n > 1 ? `${x.n} × ` : ''}${x.rep}${x.kg > 0 ? ` @ ${fmtKg(x.kg)}` : ''}${kind(x) && kind(x) !== kind(g[i + 1]) ? ` ${kind(x)}` : ''}`).join(', ');
};

const tierText = tiers => tiers.map(([min, add, pct], k) => `${min}${tiers[k + 1] ? `–${tiers[k + 1][0] - 1}` : '+'} pon. → ${add === 0 && pct ? 'brez spremembe' : `${add < 0 ? '−' : '+'}${fmtKg(Math.abs(add))}${pct ? ' %' : ' kg'}`}`).join(', ');

// One exercise of session i in cycle c: { name, muscle, rows, title, desc }.
function prescribeExercise(E, c, i, ei) {
  const sess = E.S[i], e = sess.ex[ei];
  const lift = E.liftOf(e), main = E.isMain(e);
  const max = E.maxFor(c, i, lift);
  const step = E.stepAt(c * E.per + i);
  const ws = E.weights(c, i)[ei];
  const name = E.nameOf(e);
  const rows = [];
  const notes = [];
  e.rows.forEach((r, ri) => {
    const kg = ws[ri];
    if (r.w && (r.w.test || r.w.rmtest)) {
      if (r.w.rmtest) {
        const k = max != null ? roundStep(max * rpePct(r.w.rmtest, 10) / 100, step) : null;
        rows.push({ kg: k, reps: r.w.rmtest, working: true, label: `${r.w.rmtest}RM`, confirm: true });
        notes.push(`Poišči ${r.w.rmtest}RM — iz njega se izračuna nov max.`);
      } else {
        const at = r.w.attempts || [95, 100, 103];
        let last = 0;
        at.forEach((p, k) => {
          const kgA = max != null ? Math.max(last + 2.5, roundStep((max + (p.maxAdd || 0)) * (p.pct || p) / 100, step)) : null;
          last = kgA || 0;
          rows.push({ kg: kgA, reps: 1, working: true, label: `${k + 1}. poskus`, confirm: true });
        });
        notes.push('Nov 1RM brez odstopanj v tehniki. Počitek 3–5 min; zadnji poskus samo, če je prejšnji šel gladko.');
      }
      return;
    }
    for (let k = 0; k < r.s; k++) {
      let reps = r.r, label = r.lbl || '', confirm = false;
      if (r.r === 'AMAP' || r.r === 'AMAP-2') {
        const onMax = main || e.basedOnMax;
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
    if (r.perRep) notes.push(`AMAP: vsaka ponovitev nad ${r.perRep[0]} → +${fmtKg(r.perRep[1])} kg na max za naprej.`);
    if (r.w && r.w.lp) notes.push(`Naslednji teden: ${tierText(r.w.lp)} (glede na AMAP).`);
  });
  const rpe = [];
  e.rows.forEach((r, ri) => {
    const reps = typeof r.r === 'string' ? r.r.replace('-', '–') : r.r;
    const prev = e.rows[ri - 1];
    if (r.w && r.w.rpe) {
      rpe.push(r.w.drop
        ? `nato −${fmtKg(r.w.drop)} % po ${reps}, dokler spet ni RPE ${fmtKg(r.w.rpe)} (predvidoma ${r.s} ${r.s === 1 ? 'serija' : r.s === 2 ? 'seriji' : r.s < 5 ? 'serije' : 'serij'})`
        : `${r.s} × ${reps} @ RPE ${fmtKg(r.w.rpe)}`);
    } else if (r.atRpe) rpe.push(`${r.s} × ${reps} @ RPE ${r.atRpe.replace('-', '–')}`);
    else if (r.w === 'same' && prev && ((prev.w && prev.w.rpe) || prev.atRpe)) rpe.push(`z isto težo še ${r.s} × ${reps}`);
  });
  if (rpe.length) notes.push(`${rpe.join(', ')}. ${e.rows.some(r => r.w && r.w.rpe) ? 'Teža je ocena iz RPE tabele — prilagodi po občutku.' : 'Teža je izhodišče — prilagodi jo, da zadeneš RPE.'}`);
  if (e.note) notes.unshift(e.note);
  if (ei === 0 && sess.note) notes.unshift(sess.note);
  const work = rows.filter(r => r.working);
  const pctRows = e.rows.filter(r => typeof r.w === 'number');
  if (max != null && pctRows.length && (main || e.basedOnMax)) notes.push(e.mf && e.mf !== 1 ? `Od ${fmtKg(floorStep(max * e.mf, step))} kg (${Math.round(e.mf * 100)} % ${E.maxWord} ${fmtKg(Math.round(max * 2) / 2)} kg).` : `Od ${E.maxWord} ${fmtKg(Math.round(max * 2) / 2)} kg.`);
  const first = work[0];
  const needsWarm = !e.nowarm && (main || e.n === 'opposite' || e.warm) && first && first.kg > 0 && !(typeof e.rows[0].w === 'number' && e.rows[0].w <= 55);
  const all = [...(needsWarm ? warmups(first.kg) : []), ...rows];
  return { name, muscle: guessMuscle(name), rows: all, title: rowsTitle(all), desc: notes.join(' ') };
}

// Exercises of session idx (absolute: cycle × sessions per cycle + session);
// exercises of other kinds (full programs) come back as null.
export function prescribe(E, idx) {
  const c = Math.floor(idx / E.per), i = idx % E.per;
  return { c, i, sess: E.S[i], exercises: E.S[i].ex.map((e, ei) => (e.kind && e.kind !== 'lv' ? null : prescribeExercise(E, c, i, ei))) };
}

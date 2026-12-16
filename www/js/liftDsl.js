// Short text notation for lift programs, so long spreadsheets read like the
// original. One session per line:
//
//   W.D  rows  [| Name[@mf][!] : rows]…  [# note]
//
// The first part without "Name :" is the program's lift ("main"); "opp" is the
// other deadlift stance. "@0.8" loads % rows from 80 % of the lift's max (e.g. a
// front squat), "!" adds warm-up sets. Rows are separated by spaces:
//
//   80:2x6        2 sets of 6 at 80 %          80:3x8-10   a rep range
//   70+5kg:4x4    70 % plus 5 kg (95.5-35kg: minus)   85m2.5:3x3  85 % of (max + 2,5 kg)
//   80:1xA        AMAP (A8: aim for 8)         75:3xA-2    2 fewer than the AMAP
//   80:1xA[11:2.5;13:5]   AMAP reps → kg added to next week's max
//   85:1xA[e1rm]  the AMAP set's estimated 1RM becomes the max from next week on
//   60:6x3e       EMOM                         =:3x5       same weight as the row before
//   T  T95/100/105   new 1RM (attempts in %)  TR3  find a 3RM, the new max follows
//   F:3x8  by feel · H:3x8  heavier than last week · W1:3x8  week-1 weight · BW:3xA  bodyweight
//   RM10:1x10  find a 10RM (suggested from the max) · RMf10:1x10  10RM by feel
//   RPE8:3x6  load from the RPE chart · TOP9:1x10  heavy set by feel
//   +2.5:1x5  last week + kg · LW70:4x3  70 % of last week's top set
//   LP70/8:2x8  per-day linear progression from the AMAP set (tiers for 8, 6 or 4 reps)

const LP_TIERS = { 8: [[9, 2.5], [11, 5], [13, 7.5]], 6: [[7, 2.5], [9, 5], [11, 7.5]], 4: [[5, 2.5], [7, 5], [9, 7.5]] };

function weight(t) {
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  let a;
  if ((a = t.match(/^(\d+(\.\d+)?)([+-]\d+(\.\d+)?)kg$/))) return { pct: Number(a[1]), add: Number(a[3]) };
  if ((a = t.match(/^(\d+(\.\d+)?)m(\d+(\.\d+)?)$/))) return { pct: Number(a[1]), maxAdd: Number(a[3]) };
  if (t === '=') return 'same';
  if (t === 'F') return 'feel';
  if (t === 'H') return 'heavier';
  if (t === 'W1') return 'w1';
  if (t === 'BW') return 'bw';
  let m;
  if ((m = t.match(/^RM(f?)(\d+)$/))) return m[1] ? { rm: Number(m[2]) } : { rm: Number(m[2]), f: 1 };
  if ((m = t.match(/^RPE(\d+(\.\d+)?)$/))) return { rpe: Number(m[1]), f: 1 };
  if ((m = t.match(/^TOP(\d+(\.\d+)?)$/))) return { top: Number(m[1]) };
  if ((m = t.match(/^\+(\d+(\.\d+)?)$/))) return { plus: Number(m[1]) };
  if ((m = t.match(/^LW(\d+)$/))) return { lastweek: Number(m[1]) };
  if ((m = t.match(/^LP(\d+)\/(\d)$/))) return { lp: LP_TIERS[m[2]], p: Number(m[1]) };
  throw new Error('weight ' + t);
}

function row(tok) {
  let m;
  if ((m = tok.match(/^T((\d+(\.\d+)?)(\/\d+(\.\d+)?)*)?$/))) {
    return { w: m[1] ? { test: true, attempts: m[1].split('/').map(Number) } : { test: true }, s: 1, r: 1 };
  }
  if ((m = tok.match(/^TR(\d+)$/))) return { w: { rmtest: Number(m[1]) }, s: 1, r: Number(m[1]) };
  m = tok.match(/^([^:]+):(\d+)x([^e[]+)(e?)(\[(.+)\])?$/);
  if (!m) throw new Error('row ' + tok);
  const out = { w: weight(m[1]), s: Number(m[2]), r: null };
  const reps = m[3];
  let rm;
  if (/^\d+$/.test(reps)) out.r = Number(reps);
  else if (/^\d+-\d+$/.test(reps)) out.r = reps;
  else if ((rm = reps.match(/^A(\d+)?$/))) { out.r = 'AMAP'; if (rm[1]) out.target = Number(rm[1]); }
  else if (reps === 'A-2') out.r = 'AMAP-2';
  else throw new Error('reps ' + tok);
  if (m[4]) { out.emom = true; out.lbl = 'EMOM'; }
  if (m[6] === 'e1rm') out.e1rm = true;
  else if (m[6]) out.rule = m[6].split(';').map(x => x.split(':').map(Number));
  return out;
}

function exercise(seg, first) {
  let name = 'main', body = seg.trim(), o = {};
  const i = body.indexOf(' : ');
  if (i >= 0) { name = body.slice(0, i).trim(); body = body.slice(i + 3); } else if (!first) throw new Error('exercise ' + seg);
  let m;
  if ((m = name.match(/^(.*?)(@(\d+(\.\d+)?))?(!)?$/))) {
    name = m[1].trim();
    if (m[3]) { o.mf = Number(m[3]); o.basedOnMax = true; }
    if (m[5]) o.warm = true;
  }
  if (name === 'opp') name = 'opposite';
  return { n: name, rows: body.trim().split(/\s+/).map(row), ...o };
}

// "W.D …" lines → sessions; notes: { 'W.D': text } or per exercise name { name: text }.
export function parseLines(text, notes = {}) {
  const out = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    const [main, note] = line.split(' # ');
    const m = main.match(/^(\d+)\.(\d+)\s+(.*)$/);
    if (!m) throw new Error('line ' + line);
    const ex = m[3].split(' | ').map((seg, k) => exercise(seg, k === 0));
    for (const e of ex) if (notes[e.n] && !e.note) e.note = notes[e.n];
    out.push({ week: Number(m[1]), day: Number(m[2]), ex, ...(note || notes[`${m[1]}.${m[2]}`] ? { note: note || notes[`${m[1]}.${m[2]}`] } : {}) });
  }
  return out;
}

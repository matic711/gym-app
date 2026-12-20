// Greg Nuckols' "28 programs" (Strengtheory), transcribed from the sheet: bench,
// squat and deadlift, 1–3× per week, beginner to advanced. Loads are % of the
// lift's max, rounded down to 2,5 kg like the sheet; the sheet's pound
// increases are used as 5 lb → 2,5 kg, 10 lb → 5 kg, 15 lb → 7,5 kg.
//
// Row weights (w): a number = % of the week's max · 'same' = as the row above ·
// { rm: n, f } = find your n-rep max (suggested from the max × f) · { rpe, f } =
// by RPE · 'w1' = the weight used in week 1 · 'heavier' = a bit more than last
// week · 'feel' = by feel (last time's weight) · { top: rpe } = heavy set by feel ·
// { plus: kg } = last week + kg · { lastweek: % } = % of last week's top set ·
// { lp: tiers, p } = per-day progression from the AMAP set · { test } = new 1RM ·
// { rmtest: n } = find an n-rep max, the new max follows from it · 'bw' = bodyweight.
// Reps (r): a number, 'a-b', 'AMAP' or 'AMAP-2' (2 fewer than the AMAP set).
// rule: AMAP reps → kg added to next week's max, as [[min reps, kg], …].

const R = (w, s, r, o = {}) => ({ w, s, r, ...o });
const X = (n, rows, o = {}) => ({ n, rows, ...o });
const D = (week, day, ex) => ({ week, day, ex });
const TEST = { test: true };
const EMOM10 = { emom: true, lbl: 'EMOM' };

const N = {
  tri: 'Triceps Pushdown', fly: 'Dumbbell Fly', pull: 'Lat Pulldown', curl: 'Dumbbell Curl', hammer: 'Hammer Curl',
  dbpress: 'Dumbbell Bench Press', cgbp: 'Close-grip Bench Press', pin: 'Pin Press', dips: 'Dips', pushups: 'Push-ups',
  rolling: 'DB Rolling Triceps Extension', front: 'Front Squat', wide: 'Paused Wide Squat', oly: 'Paused Olympic Squat',
  quad: 'Leg Press', hip: 'Hip Thrust', rdl: 'Romanian Deadlift', row: 'Barbell Row', shrug: 'Shrugs', rack: 'Rack Pull',
  beltless: 'Deadlift (brez pasu)'
};
const NOTE = {
  tri: 'Iztegi za triceps po izbiri.', fly: 'Potisk z ročkami, razteznice, dipi ali pec deck — po izbiri.',
  pull: 'Pregibi, zgibi ali potegi — po izbiri.', curl: 'Pregibi po izbiri.', quad: 'Vaja za sprednje stegno po izbiri (leg press, hack squat, izpadni koraki, step-up).',
  hip: 'Hip thrust ali glute bridge.', row: 'Veslanje z drogom ali ročko.',
  bfr: 'Krog z omejitvijo pretoka krvi (BFR): teža za vsaj 20–30 ponovitev v prvi seriji, med serijami sprosti trakove.',
  nobfr: 'Krog BREZ omejitve pretoka: teža za 15–20 ponovitev v prvi seriji.',
  emom: 'EMOM: serija na začetku vsake minute, 10 minut ali dokler ne zgrešiš ponovitve; če po 10 minutah še gre, vsakih 30 s.',
  beltless: 'Brez pasu; če nisi vajen, raje 50–55 %.'
};
const acc = (n, s, r, w = 'feel') => X(N[n], [R(w, s, r)], { note: NOTE[n] });
const circuit = (rm, s, bfr = true) => {
  const row = () => [R({ rm }, s, 'AMAP', { target: rm })];
  return [X(N.curl, row(), { note: bfr ? NOTE.bfr : NOTE.nobfr }), X(N.rolling, row()), X(N.fly, row())];
};
const xrm = (rm, f, s, r) => [R({ rm, f }, 1, rm), R('same', s, r)];
const LP_TIERS = { 8: [[9, 2.5], [11, 5], [13, 7.5]], 6: [[7, 2.5], [9, 5], [11, 7.5]], 4: [[5, 2.5], [7, 5], [9, 7.5]] };
const lpDay = (n, p, reps) => X(n, [R({ lp: LP_TIERS[reps], p }, 2, reps), R('same', 1, 'AMAP')]);

// ---- bench ---------------------------------------------------------------------------
const bench1Beg = () => [
  D(1, 1, [X('main', [R(80, 1, 'AMAP'), R(80, 2, 5), R(70, 3, '8-10')]), acc('pull', 3, 8)]),
  D(2, 1, [X('main', [R(85, 1, 'AMAP'), R(85, 2, 3), R(75, 3, '6-8')]), acc('pull', 4, 8)]),
  D(3, 1, [X('main', [R(90, 1, 'AMAP'), R(90, 2, 1), R(80, 3, 5)]), acc('pull', 5, 8)]),
  D(4, 1, [X('main', [R(TEST, 1, 1)]), acc('pull', 2, 8)])
];
const bench1Int = () => [
  D(1, 1, [X('main', [R(80, 3, 5), R(70, 3, '8-10')]), acc('tri', 3, 8), acc('fly', 3, 12), acc('pull', 3, 8)]),
  D(2, 1, [X('main', [R(85, 3, 3), R(75, 3, '6-8')]), acc('tri', 4, 8), acc('fly', 4, 12), acc('pull', 4, 8)]),
  D(3, 1, [X('main', [R(90, 3, 1), R(80, 3, 5)]), acc('tri', 5, 8), acc('fly', 5, 12), acc('pull', 5, 8)]),
  D(4, 1, [X('main', [R(TEST, 1, 1)]), acc('tri', 2, 8), acc('fly', 2, 12), acc('pull', 2, 8)])
];
const pin = (rm, r) => X(N.pin, [R({ rm, f: 0.9 }, 1, rm), R('same', 10, r, EMOM10)], { note: `Pin press s prsi ali floor press. ${NOTE.emom}` });
const bench1Adv = () => [
  D(1, 1, [X('main', [R(80, 3, 5), R(70, 3, '8-10')]), pin(10, 4), acc('tri', 3, 8), acc('fly', 3, 12), acc('pull', 3, 8)]),
  D(2, 1, [X('main', [R(85, 3, 3), R(75, 3, '6-8')]), pin(8, 3), acc('tri', 4, 8), acc('fly', 4, 12), acc('pull', 4, 8)]),
  D(3, 1, [X('main', [R(90, 3, 1), R(80, 3, 5)]), pin(6, 2), acc('tri', 5, 8), acc('fly', 5, 12), acc('pull', 5, 8)]),
  D(4, 1, [X('main', [R(TEST, 1, 1)]), X(N.pin, [R({ rm: 3, f: 0.9 }, 1, 3)]), acc('tri', 2, 8), acc('fly', 2, 12), acc('curl', 2, 8)])
];
const cg = (rm, s, r) => X(N.cgbp, xrm(rm, 0.9, s, r), { warm: true });
const bench2Beg = () => [
  D(1, 1, [X('main', [R(80, 4, 5), R(85, 1, 3), R(85, 1, 'AMAP', { rule: [[6, 2.5]] })]), acc('hammer', 4, 10)]),
  D(1, 2, [cg(12, 3, '8-10'), X(N.pull, [R({ rm: 15 }, 2, '12-15')], { note: NOTE.pull })]),
  D(2, 1, [X('main', [R(80, 2, 5), R(85, 3, 3), R(85, 1, 'AMAP', { rule: [[6, 2.5]] })]), acc('hammer', 3, 10, 'heavier')]),
  D(2, 2, [cg(10, 4, '6-8'), X(N.pull, [R({ rm: 15 }, 2, '12-15')], { note: NOTE.pull })]),
  D(3, 1, [X('main', [R(85, 3, 3), R(90, 2, 1), R(90, 1, 'AMAP', { rule: [[4, 2.5]] })]), acc('hammer', 3, 8, 'heavier')]),
  D(3, 2, [cg(8, 5, '5-6'), X(N.pull, [R({ rm: 15 }, 2, '12-15')], { note: NOTE.pull })]),
  D(4, 1, [X('main', [R(70, 5, 3)]), acc('hammer', 3, 8, 'w1')]),
  D(4, 2, [X('main', [R(TEST, 1, 1)]), X(N.pull, [R({ rm: 15 }, 3, '12-15')], { note: NOTE.pull })])
];
const bench2Int = () => [
  D(1, 1, [X('main', [R(80, 4, 5), R(85, 2, 3)]), acc('tri', 4, 8), X(N.dbpress, [R('feel', 4, 8)]), acc('pull', 4, 10)]),
  D(1, 2, [cg(12, 3, '8-10'), ...circuit(30, 2)]),
  D(2, 1, [X('main', [R(80, 2, 5), R(85, 4, 3)]), acc('tri', 3, 8, 'heavier'), X(N.dbpress, [R('heavier', 3, 8)]), acc('pull', 3, 10, 'heavier')]),
  D(2, 2, [cg(10, 4, '6-8'), ...circuit(30, 3)]),
  D(3, 1, [X('main', [R(85, 3, 3), R(90, 3, 1)]), acc('tri', 3, 6, 'heavier'), X(N.dbpress, [R('heavier', 3, 6)]), acc('pull', 3, 8, 'heavier')]),
  D(3, 2, [cg(8, 5, '5-6'), ...circuit(30, 4)]),
  D(4, 1, [X('main', [R(70, 5, 3)]), acc('tri', 3, 6, 'w1'), X(N.dbpress, [R('w1', 3, 6)]), acc('pull', 3, 8, 'w1')]),
  D(4, 2, [X('main', [R(TEST, 1, 1)]), ...circuit(20, 3, false)])
];
const dips = (rm, s, r) => X(N.dips, [R({ rm }, 1, rm), R('same', s, r)], { note: 'Dipi z dodatno težo.' });
const pushups = s => X(N.pushups, [R('bw', s, 'AMAP')], { note: 'Sklece z lastno težo, do odpovedi.' });
const bench2Adv = () => [
  D(1, 1, [X('main', [R(80, 4, 5), R(85, 2, 3)]), dips(10, 3, 8), acc('tri', 4, 8), X(N.dbpress, [R('feel', 4, 8)]), acc('pull', 4, 10)]),
  D(1, 2, [cg(12, 3, '8-10'), pushups(2), ...circuit(30, 2)]),
  D(2, 1, [X('main', [R(80, 2, 5), R(85, 4, 3)]), dips(8, 3, 6), acc('tri', 3, 8, 'heavier'), X(N.dbpress, [R('heavier', 3, 8)]), acc('pull', 3, 10, 'heavier')]),
  D(2, 2, [cg(10, 4, '6-8'), pushups(3), ...circuit(30, 3)]),
  D(3, 1, [X('main', [R(85, 3, 3), R(90, 3, 1)]), dips(6, 3, '4-5'), acc('tri', 3, 6, 'heavier'), X(N.dbpress, [R('heavier', 3, 6)]), acc('pull', 3, 8, 'heavier')]),
  D(3, 2, [cg(8, 5, '5-6'), pushups(4), ...circuit(30, 4)]),
  D(4, 1, [X('main', [R(70, 5, 3)]), X(N.dips, [R({ rm: 6 }, 3, 3, { lbl: '3 (teža 6RM)' })], { note: 'Teža 6RM, 3 × 3.' }), acc('tri', 3, 6, 'w1'), X(N.dbpress, [R('w1', 3, 6)]), acc('pull', 3, 8, 'w1')]),
  D(4, 2, [X('main', [R(TEST, 1, 1)]), pushups(1), ...circuit(20, 3, false)])
];
const bench3Beg = () => [D(1, 1, [lpDay('main', 70, 8)]), D(1, 2, [lpDay('main', 75, 6)]), D(1, 3, [lpDay('main', 80, 4)])];
const AMAP_INT = [[9, 2.5], [12, 5]], AMAP_W4 = [[5, 2.5], [7, 5]];
const bench3IntMed = () => [
  D(1, 1, [X('main', [R(75, 5, 5)]), acc('curl', 4, '10-12')]),
  D(1, 2, [X('main', [R(50, 1, 8), R(60, 1, 6), R(70, 2, 4), R(80, 2, 3)])]),
  D(1, 3, [X('main', [R(80, 1, 'AMAP', { rule: AMAP_INT })]), acc('pull', 3, 8)]),
  D(2, 1, [X('main', [R(80, 4, 3), R(75, 3, 6)]), acc('curl', 4, '10-12')]),
  D(2, 2, [X('main', [R(50, 1, 8), R(60, 2, 6), R(70, 2, 5), R(75, 2, 4), R(80, 3, 3)])]),
  D(2, 3, [X('main', [R(80, 1, 'AMAP', { rule: AMAP_INT })]), acc('pull', 4, 8)]),
  D(3, 1, [X('main', [R(85, 4, 3), R(75, 3, 8)]), acc('curl', 4, '10-12')]),
  D(3, 2, [X('main', [R(50, 1, 8), R(60, 2, 6), R(70, 2, 5), R(80, 2, 3), R(90, 2, 1)])]),
  D(3, 3, [X('main', [R(80, 1, 'AMAP', { rule: AMAP_INT })]), acc('pull', 5, 8)]),
  D(4, 1, [X('main', [R(80, 3, 2), R(75, 3, 5)]), acc('curl', 4, '10-12')]),
  D(4, 2, [X('main', [R(50, 1, 5), R(60, 1, 4), R(70, 1, 3), R(75, 2, 3), R(80, 2, 2)])]),
  D(4, 3, [X('main', [R(85, 1, 'AMAP', { rule: AMAP_W4 })], { note: 'Ali pa nov 1RM.' }), acc('pull', 2, 8)])
];
const cgp = rows => X(N.cgbp, rows, { warm: true, basedOnMax: true, note: 'Ozek bench, % od maksa za bench.' });
const day3Acc = s => [acc('tri', s, 8), acc('fly', s, 12), acc('pull', s, 8)];
const bench3IntHigh = (adv = false) => [
  D(1, 1, [X('main', [R(75, 5, 5)]), cgp([R(60, 2, 8), R(60, 1, 'AMAP')]), acc('curl', 4, '10-12')]),
  D(1, 2, [X('main', [R(50, 1, 8), R(60, 1, 6), R(70, 1, 4), R(80, 1, 3), R(85, 2, 1), ...(adv ? [R(80, 1, 4), R(70, 1, 6), R(60, 1, 8), R(50, 1, 10)] : [])])]),
  D(1, 3, [X('main', [R(80, 2, 3)]), ...day3Acc(3)]),
  D(2, 1, [X('main', [R(80, 4, 3), R(75, 3, 6)]), cgp([R(65, 2, 6), R(65, 1, 'AMAP')]), acc('curl', 4, '10-12')]),
  D(2, 2, [X('main', [R(50, 1, 8), R(60, 1, 6), R(70, 1, 5), R(75, 1, 4), R(80, 1, 3), R(85, 2, 2), ...(adv ? [R(80, 1, 4), R(70, 1, 7), R(60, 1, 10), R(50, 1, 12)] : [])])]),
  D(2, 3, [X('main', [R(80, 3, 4)]), ...day3Acc(4)]),
  D(3, 1, [X('main', [R(85, 4, 3), R(70, 3, 8)]), cgp([R(70, 2, 4), R(70, 1, 'AMAP')]), acc('curl', 4, '10-12')]),
  D(3, 2, [X('main', [R(50, 1, 8), R(60, 1, 6), R(70, 1, 5), R(75, 1, 4), R(80, 1, 3), R(85, 2, 2), R(90, 2, 1)])]),
  D(3, 3, [X('main', [R(80, 5, 4)]), ...day3Acc(5)]),
  D(4, 1, [X('main', [R(80, 3, 2), R(70, 3, 5)]), cgp([R(75, 3, 3)]), acc('curl', 4, '10-12')]),
  D(4, 2, [X('main', [R(50, 1, 5), R(60, 1, 4), R(70, 1, 3), R(75, 2, 3), R(80, 2, 2), ...(adv ? [R(70, 1, 4), R(60, 1, 6), R(50, 1, 8)] : [])])]),
  D(4, 3, [X('main', [R(85, 1, 'AMAP', { rule: AMAP_W4 })]), ...day3Acc(2)])
];

// ---- overhead press ------------------------------------------------------------------
// Nuckols wrote no OHP programs. These are his bench programs with the same loads
// and rules; exercises that only make sense for bench are swapped for overhead ones.
const OHP_SWAP = {
  [N.cgbp]: e => ({ n: 'Seated Overhead Press', note: e.basedOnMax ? 'Sedeč potisk nad glavo z drogom, % od maksa za OHP.' : 'Sedeč potisk nad glavo z drogom (hrbet ob naslonjalu).' }),
  [N.pin]: e => ({ n: 'Overhead Pin Press', note: `Potisk nad glavo s klinov (drog v višini čela).${e.note ? ' ' + NOTE.emom : ''}` }),
  [N.dips]: e => ({ n: 'Push Press', rows: e.rows.map(r => (r.w && r.w.rm ? { ...r, w: { ...r.w, f: 1.15 } } : r)), note: `Potisk z odrivom nog, zaklep nad glavo.${e.note === 'Teža 6RM, 3 × 3.' ? ' ' + e.note : ''}` }),
  [N.pushups]: () => ({ n: 'Pike Push-ups', note: 'Sklece v piku (boki visoko, glava proti tlom), do odpovedi.' }),
  [N.dbpress]: () => ({ n: 'Dumbbell Shoulder Press' }),
  [N.fly]: () => ({ n: 'Lateral Raise', note: 'Odmiki v stran z ročkama ali na kablu.' })
};
const OHP_O = { origin: 'Greg Nuckols · bench programi iz »28 programov«, prilagojeni za OHP' };
const ohp = build => () => build().map(d => ({ ...d, ex: d.ex.map(e => (OHP_SWAP[e.n] ? { ...e, ...OHP_SWAP[e.n](e) } : e)) }));

// ---- squat ---------------------------------------------------------------------------
const sq1Beg = () => [
  D(1, 1, [X('main', [R(75, 1, 'AMAP', { rule: [[11, 2.5], [13, 5]], target: 10 }), R('same', 3, 'AMAP-2', { target: 10 })])]),
  D(2, 1, [X('main', [R(80, 1, 'AMAP', { rule: [[9, 2.5], [11, 5]], target: 8 }), R('same', 3, 'AMAP-2', { target: 8 })])]),
  D(3, 1, [X('main', [R(85, 1, 'AMAP', { rule: [[6, 2.5], [8, 5]], target: 5 }), R('same', 3, 'AMAP-2', { target: 5 })])]),
  D(4, 1, [X('main', [R(TEST, 1, 1), R(70, 3, 10)])])
];
const sqAcc = (s, r) => [acc('quad', s, r), acc('hip', s, r)];
const sq1Int = () => [
  D(1, 1, [X('main', [R(75, 1, 'AMAP', { target: 10 }), R('same', 5, 'AMAP-2', { target: 10 })], { note: 'AMAP: cilj 10+.' }), ...sqAcc(2, '10-12')]),
  D(2, 1, [X('main', [R(85, 1, 'AMAP', { rule: [[6, 2.5], [8, 5]], target: 5 }), R('same', 5, 'AMAP-2', { target: 5 })]), ...sqAcc(3, '10-12')]),
  D(3, 1, [X('main', [R(80, 1, 'AMAP', { target: 8 }), R('same', 5, 'AMAP-2', { target: 8 })], { note: 'AMAP: cilj 8+.' }), ...sqAcc(4, '10-12')]),
  D(4, 1, [X('main', [R(TEST, 1, 1), R(70, 3, 10)]), ...sqAcc(1, '15-20')])
];
const sq1Adv = () => [
  D(1, 1, [X('main', [R(75, 1, 'AMAP', { target: 10 }), R('same', 5, 'AMAP-2', { target: 10 })], { note: 'AMAP: cilj 10+. Nato serije z 2 manj, dokler ne dosežeš cilja; počitek 2–3 min.' }), ...sqAcc(3, '10-12')]),
  D(2, 1, [X('main', [R(80, 1, 'AMAP', { target: 8 }), R('same', 5, 'AMAP-2', { target: 8 })], { note: 'AMAP: cilj 8+. Nato serije z 2 manj, dokler gre.' }), ...sqAcc(4, '10-12')]),
  D(3, 1, [X('main', [R(85, 1, 'AMAP', { target: 5 }), R('same', 5, 'AMAP-2', { target: 5 })], { note: 'AMAP: cilj 5+. Nato serije z 2 manj, dokler gre.' }), ...sqAcc(5, '10-12')]),
  D(4, 1, [X('main', [R(TEST, 1, 1), R(70, 3, 10)]), ...sqAcc(2, '15-20')])
];
const sq2Beg = () => [
  D(1, 1, [X('main', [R(75, 6, 6)])]), D(1, 2, [X('main', xrm(8, 1, 3, '5-6'))]),
  D(2, 1, [X('main', [R(80, 5, 5)])]), D(2, 2, [X('main', xrm(5, 1, 3, '3-4'))]),
  D(3, 1, [X('main', [R(85, 3, 1)])]), D(3, 2, [X('main', xrm(3, 1, 3, '1-2'))]),
  D(4, 1, [X('main', [R(70, 3, 3)])]), D(4, 2, [X('main', [R(TEST, 1, 1)])])
];
const fs = (rm, s, r) => X(N.front, xrm(rm, 0.8, s, r), { warm: true });
const wide = (rm, s, r) => X(N.wide, xrm(rm, 0.8, s, r), { note: 'Široka stoja, s pavzo.' });
const sq2Int = (adv = false) => [
  D(1, 1, [X('main', [R(80, 5, 5)]), ...(adv ? sqAcc(3, '10-12') : [])]), D(1, 2, [fs(8, 3, '5-6'), ...(adv ? [wide(10, 3, '7-8')] : [])]),
  D(2, 1, [X('main', [R(85, 4, 3)]), ...(adv ? sqAcc(4, '10-12') : [])]), D(2, 2, [fs(5, 3, '3-4'), ...(adv ? [wide(8, 3, '5-6')] : [])]),
  D(3, 1, [X('main', [R(90, 3, 1)]), ...(adv ? sqAcc(5, '10-12') : [])]), D(3, 2, [fs(3, 3, '1-2'), ...(adv ? [wide(5, 3, '3-4')] : [])]),
  D(4, 1, [X('main', [R(TEST, 1, 1)]), ...(adv ? sqAcc(2, '15-20') : [])]),
  D(4, 2, [X(N.front, [R({ rm: 1, f: 0.8 }, 1, 1, { lbl: 'nov 1RM' })], { warm: true }), ...(adv ? [X(N.wide, [R({ rm: 10, f: 0.8 }, 4, 5, { lbl: '5 (teža 10RM)' })], { note: 'Teža 10RM, 4 × 5.' })] : [])])
];
const sq3Beg = () => [D(1, 1, [lpDay('main', 70, 8)]), D(1, 2, [lpDay('main', 75, 6)]), D(1, 3, [lpDay('main', 80, 4)])];
const frontRpe = (reps) => X(N.front, [R({ top: 8, f: 0.8 }, 1, reps, { lbl: `${reps} @ RPE 8` }), R('same', 3, reps, { lbl: 'do RPE 9' })], { warm: true, note: `Težka serija ${reps} pri RPE 8, nato serije po ${reps}, dokler ne dosežejo RPE 9.` });
const oly = (p, s, r) => X(N.oly, [R(p, s, r)], { basedOnMax: true, note: 'Olimpijski počep s pavzo, brez pasu; % od maksa (low bar s pasom).' });
const sq3Hard = () => [
  D(1, 1, [X('main', xrm(10, 1, 3, '7-8'), { note: 'Low bar počep.' })]), D(1, 2, [frontRpe(6)]), D(1, 3, [oly(50, 6, 5)]),
  D(2, 1, [X('main', xrm(8, 1, 3, '5-6'), { note: 'Low bar počep.' })]), D(2, 2, [frontRpe(4)]), D(2, 3, [oly(55, 6, 4)]),
  D(3, 1, [X('main', xrm(5, 1, 3, 3), { note: 'Low bar počep.' })]), D(3, 2, [frontRpe(2)]), D(3, 3, [oly(60, 6, 3)]),
  D(4, 1, [X('main', [R({ rmtest: 3 }, 1, 3)], { note: 'Low bar 3RM — iz njega nov max za naslednji mesec.' })]),
  D(4, 2, [X(N.front, [R({ lastweek: 75 }, 4, 3)], { note: '75 % lanskotedenskega 2RM.' })]),
  D(4, 3, [oly(65, 6, 2)])
];

// ---- deadlift ------------------------------------------------------------------------
const heavy = (reps, back) => X('main', [R({ top: 9 }, 1, reps, { lbl: `težka ${reps}` }), R('same', 3, back)], { note: `Postopno do težke serije ${reps} brez razpada tehnike (nekaj utrujenosti je OK), nato 3 × ${back} z isto težo. Naslednji cikel poskusi več.` });
const dl1Beg = () => [D(1, 1, [heavy(10, 5)]), D(2, 1, [heavy(8, 4)]), D(3, 1, [heavy(5, 2)]), D(4, 1, [heavy(3, 1)])];
const dlEmom = p => R(p, 6, 3, EMOM10);
const dl1Int = () => [
  D(1, 1, [X('main', [R(80, 4, 5), dlEmom(60)]), acc('row', 3, 10)]),
  D(2, 1, [X('main', [R(90, 2, 1), R(85, 3, 3), dlEmom(65)]), acc('row', 4, 10)]),
  D(3, 1, [X('main', [dlEmom(70)]), acc('row', 3, 8)]),
  D(4, 1, [X('main', [R(TEST, 1, 1)])])
];
const opp = (s, r, w = { rpe: 8.5, f: 0.9 }, note = 'Nasprotna stoja; zadnja serija RPE 8–9.') => X('opposite', [R(w, s, r)], { note });
const dl1Adv = () => [
  D(1, 1, [X('main', [R(80, 4, 5), dlEmom(60)]), opp(3, 8), acc('row', 3, 10), X(N.shrug, [R('feel', 3, 10)]), acc('hip', 3, 10)]),
  D(2, 1, [X('main', [R(90, 2, 1), R(85, 3, 3), dlEmom(65)]), opp(3, 6), acc('row', 4, 10), X(N.shrug, [R('feel', 4, 10)]), acc('hip', 4, 10)]),
  D(3, 1, [X('main', [dlEmom(70)]), opp(3, 4), acc('row', 3, 8), X(N.shrug, [R('feel', 3, 8)]), acc('hip', 3, 8)]),
  D(4, 1, [X('main', [R(TEST, 1, 1)])])
];
const dl2Beg = () => [
  D(1, 1, [X('main', [R({ top: 8.5 }, 1, 5, { lbl: 'težka 5' }), R('same', 2, 3)], { note: 'Težka, a ne maksimalna serija 5, nato 2 × 3 z isto težo (2–3 ponovitve v rezervi).' })]),
  D(1, 2, [opp(2, 6, { rpe: 7.5, f: 0.9 }, 'Nasprotna stoja; ob koncu serije 2–3 ponovitve v rezervi.')]),
  D(2, 1, [X('main', [R({ plus: 2.5 }, 1, 5), R('same', 3, 3)], { note: '2,5–5 kg težje kot prejšnji teden.' })]),
  D(2, 2, [opp(3, 6, 'w1', 'Prva serija s težo iz 1. tedna; naslednje +2,5 kg, če je ostalo več kot 2 ponovitvi v rezervi.')]),
  D(3, 1, [X('main', [R({ plus: 2.5 }, 1, 5), R('same', 4, 3)], { note: '2,5–5 kg težje kot prejšnji teden.' })]),
  D(3, 2, [opp(5, 5, 'w1', 'Prva serija s težo iz 1. tedna; naslednje +2,5 kg, če je ostalo več kot 2 ponovitvi v rezervi.')]),
  D(4, 1, [X('main', [R({ lastweek: 70 }, 4, 3)], { note: '30 % lažje kot težka serija 5 prejšnji teden.' })]),
  D(4, 2, [X('main', [R(TEST, 1, 1)])])
];
const dl2Day1 = (p, s, r, rdl, rowS, rowR) => [X('main', [R(p, s, r)]), X(N.rdl, [R('feel', rdl, 8)]), acc('row', rowS, rowR)];
const dl2Int = (adv = false) => [
  D(1, 1, dl2Day1(75, 8, 3, 3, 4, 8)),
  D(1, 2, [opp(adv ? 2 : 3, 6, { rpe: 8, f: 0.9 }, 'Nasprotna stoja; prva serija RPE 8, ostale z isto težo.'), ...(adv ? [X(N.rack, [R(85, 5, 5)], { basedOnMax: true, warm: true, note: 'Rack pull: drog 8–12 cm od tal; % od maksa.' })] : [])]),
  D(2, 1, dl2Day1(80, 6, 3, 4, 4, 10)),
  D(2, 2, [opp(adv ? 3 : 4, 6, 'w1', 'Nasprotna stoja, ista teža kot 1. teden.'), ...(adv ? [X(N.rack, [R(90, 4, 3)], { basedOnMax: true, warm: true })] : [])]),
  D(3, 1, dl2Day1(85, 4, 3, 5, 4, 12)),
  D(3, 2, [opp(5, adv ? 5 : 6, 'w1', 'Nasprotna stoja, ista teža kot 1. teden.'), ...(adv ? [X(N.rack, [R(95, 3, 2)], { basedOnMax: true, warm: true })] : [])]),
  D(4, 1, dl2Day1(65, 4, 3, 2, 2, 8)),
  D(4, 2, [X('main', [R(TEST, 1, 1)])])
];
const dl3Beg = () => [
  D(1, 1, [X('main', [R(60, 15, 1)])]), D(1, 2, [X('main', [R(70, 10, 1)])]), D(1, 3, [X('main', [R(80, 5, 1)])]),
  D(2, 1, [X('main', [R(65, 15, 1)])]), D(2, 2, [X('main', [R(75, 10, 1)])]), D(2, 3, [X('main', [R(85, 5, 1)])]),
  D(3, 1, [X('main', [R(55, 15, 1)])]), D(3, 2, [X('main', [R(65, 10, 1)])]),
  D(3, 3, [X('main', [R(90, 1, 1), R(95, 1, 1), R({ test: true, attempts: [100, 103] }, 1, 1)], { note: 'Nadaljuj do novega maksa; ustavi se ob prvem odstopanju v tehniki.' })])
];
const belt = (s) => X(N.beltless, [R(60, s, 1, { emom: true, lbl: 'EMOM' })], { basedOnMax: true, note: `${NOTE.beltless} Enojke EMOM.` });
const d3 = (rowS, rowR, hipS, hipR) => [acc('row', rowS, rowR), acc('hip', hipS, hipR)];
const dl3IntA = () => [
  D(1, 1, [X('main', [R(80, 4, 4)])]), D(1, 2, [belt(10)]), D(1, 3, d3(3, 8, 3, 10)),
  D(2, 1, [X('main', [R(85, 3, 3)])]), D(2, 2, [belt(15)]), D(2, 3, d3(4, 8, 4, 10)),
  D(3, 1, [X('main', [R(90, 2, 1)])]), D(3, 2, [belt(10)]), D(3, 3, d3(4, 10, 4, 12)),
  D(4, 1, [X('main', [R(TEST, 1, 1)])]), D(4, 2, [belt(20)]), D(4, 3, d3(5, 10, 5, 12))
];
const oppFeel = (s, w = 'w1') => opp(s, 6, w, 'Nasprotna stoja.');
const dl3IntB = (adv = false) => {
  const v = adv ? { s1: 6, s2: 5, s3: 4, b: [20, 25, 15, 30], o: [3, 4, 5] } : { s1: 5, s2: 4, s3: 3, b: [15, 20, 10, 25], o: [2, 3, 4] };
  return [
    D(1, 1, [X('main', [R(80, v.s1, 4)])]), D(1, 2, [belt(v.b[0])]), D(1, 3, [oppFeel(v.o[0], { rpe: 8, f: 0.9 }), ...d3(3, 8, 3, 10)]),
    D(2, 1, [X('main', [R(85, v.s2, 3)])]), D(2, 2, [belt(v.b[1])]), D(2, 3, [oppFeel(v.o[1]), ...d3(4, 8, 4, 10)]),
    D(3, 1, [X('main', [R(90, v.s3, 1)])]), D(3, 2, [belt(v.b[2])]), D(3, 3, d3(4, 10, 4, 12)),
    D(4, 1, [X('main', [R(TEST, 1, 1)])]), D(4, 2, [belt(v.b[3])]), D(4, 3, [oppFeel(v.o[2]), ...d3(5, 10, 5, 12)])
  ];
};

// ---- the list ------------------------------------------------------------------------
const LVL = { beg: 'začetnik', int: 'srednji', adv: 'napreden', 'int-med': 'srednji (manj volumna)', 'int-high': 'srednji (več volumna)', hard: 'zahtevnejši' };
const LIFT_LABEL = { bench: 'bench', squat: 'počep', deadlift: 'mrtvi dvig', ohp: 'OHP' };
const P = (lift, freq, lvl, build, desc, extra = {}) => ({
  key: `nuckols-${lift === 'deadlift' ? 'dl' : lift}-${freq}x-${lvl}`, lift, freq, level: lvl, perWeek: extra.perWeek || freq,
  weeks: extra.weeks || 4, build, desc, stance: !!extra.stance, open: !!extra.open,
  short: `Nuckols ${freq}×`,
  name: `Nuckols · ${LIFT_LABEL[lift]} ${freq}× · ${LVL[lvl]}`,
  origin: extra.origin || 'Greg Nuckols · Strengtheory »28 programov«'
});

export const NUCKOLS = [
  P('bench', 1, 'beg', bench1Beg, 'Enkrat na teden: AMAP + serije pri 80/85/90 %, nato lažje serije; 4. teden nov 1RM.'),
  P('bench', 1, 'int', bench1Int, 'Enkrat na teden: 3 × 5/3/1 pri 80/85/90 % in lažje serije, plus triceps, prsi in hrbet; 4. teden nov 1RM.'),
  P('bench', 1, 'adv', bench1Adv, 'Kot srednji, plus pin press (xRM in EMOM serije); 4. teden nov 1RM in 3RM pin press.'),
  P('bench', 2, 'beg', bench2Beg, 'Dan 1 bench z AMAP serijo, ki dviguje max; dan 2 ozek bench (12/10/8RM). 4. teden nov 1RM.'),
  P('bench', 2, 'int', bench2Int, 'Dan 1 bench pri 80–90 % + pomožne; dan 2 ozek bench xRM in krog z omejitvijo pretoka krvi (BFR). 4. teden nov 1RM.'),
  P('bench', 2, 'adv', bench2Adv, 'Kot srednji, plus dipi z dodatno težo (xRM) in sklece. 4. teden nov 1RM.'),
  P('bench', 3, 'beg', bench3Beg, 'Trikrat na teden 2 serije + AMAP (8/6/4 ponovitve); teža vsakega dne raste glede na AMAP. Teče, dokler napreduješ.', { weeks: 1, open: true }),
  P('bench', 3, 'int-med', bench3IntMed, 'Dan 1 volumen, dan 2 piramida, dan 3 AMAP pri 80 %, ki tedensko dviguje max.'),
  P('bench', 3, 'int-high', () => bench3IntHigh(false), 'Kot »manj volumna«, plus ozek bench z AMAP in več pomožnih; dan 3 4. tedna AMAP pri 85 % za nov max.'),
  P('bench', 3, 'adv', () => bench3IntHigh(true), 'Kot »več volumna«, plus padajoča piramida na dan 2 (do 50 % × 10–12).'),

  P('ohp', 1, 'beg', ohp(bench1Beg), 'Enkrat na teden: AMAP + serije pri 80/85/90 %, nato lažje serije; 4. teden nov 1RM.', OHP_O),
  P('ohp', 1, 'int', ohp(bench1Int), 'Enkrat na teden: 3 × 5/3/1 pri 80/85/90 % in lažje serije, plus triceps, odmiki v stran in hrbet; 4. teden nov 1RM.', OHP_O),
  P('ohp', 1, 'adv', ohp(bench1Adv), 'Kot srednji, plus potisk s klinov (xRM in EMOM serije); 4. teden nov 1RM in 3RM potisk s klinov.', OHP_O),
  P('ohp', 2, 'beg', ohp(bench2Beg), 'Dan 1 OHP z AMAP serijo, ki dviguje max; dan 2 sedeč potisk z drogom (12/10/8RM). 4. teden nov 1RM.', OHP_O),
  P('ohp', 2, 'int', ohp(bench2Int), 'Dan 1 OHP pri 80–90 % + pomožne; dan 2 sedeč potisk xRM in krog z omejitvijo pretoka krvi (BFR). 4. teden nov 1RM.', OHP_O),
  P('ohp', 2, 'adv', ohp(bench2Adv), 'Kot srednji, plus push press (xRM) in sklece v piku. 4. teden nov 1RM.', OHP_O),
  P('ohp', 3, 'beg', ohp(bench3Beg), 'Trikrat na teden 2 serije + AMAP (8/6/4 ponovitve); teža vsakega dne raste glede na AMAP. Teče, dokler napreduješ.', { ...OHP_O, weeks: 1, open: true }),
  P('ohp', 3, 'int-med', ohp(bench3IntMed), 'Dan 1 volumen, dan 2 piramida, dan 3 AMAP pri 80 %, ki tedensko dviguje max.', OHP_O),
  P('ohp', 3, 'int-high', ohp(() => bench3IntHigh(false)), 'Kot »manj volumna«, plus sedeč potisk z AMAP in več pomožnih; dan 3 4. tedna AMAP pri 85 % za nov max.', OHP_O),
  P('ohp', 3, 'adv', ohp(() => bench3IntHigh(true)), 'Kot »več volumna«, plus padajoča piramida na dan 2 (do 50 % × 10–12).', OHP_O),

  P('squat', 1, 'beg', sq1Beg, 'Enkrat na teden: AMAP pri 75/80/85 %, nato 3 serije z 2 ponovitvama manj; AMAP dviguje max. 4. teden nov 1RM + 3 × 10.'),
  P('squat', 1, 'int', sq1Int, 'Kot začetnik s 5 serijami »AMAP − 2« in pomožnimi za noge (sprednje stegno, zadnjica).'),
  P('squat', 1, 'adv', sq1Adv, 'AMAP pri 75/80/85 %, nato serije z 2 manj, dokler gre; več pomožnih. 4. teden nov 1RM.'),
  P('squat', 2, 'beg', sq2Beg, 'Dan 1 serije pri 75–85 %, dan 2 xRM (8/5/3RM). 4. teden nov 1RM.'),
  P('squat', 2, 'int', () => sq2Int(false), 'Dan 1 počep 80/85/90 %, dan 2 front squat xRM (8/5/3RM). 4. teden nov max za oba.'),
  P('squat', 2, 'adv', () => sq2Int(true), 'Kot srednji, plus pomožne za noge in počep s pavzo v široki stoji (xRM).'),
  P('squat', 3, 'beg', sq3Beg, 'Trikrat na teden 2 serije + AMAP (8/6/4); teža vsakega dne raste glede na AMAP. Teče, dokler napreduješ.', { weeks: 1, open: true }),
  P('squat', 3, 'hard', sq3Hard, 'Low bar xRM, front squat po RPE in olimpijski počep s pavzo brez pasu; 4. teden 3RM, iz katerega se izračuna nov max.'),

  P('deadlift', 1, 'beg', dl1Beg, 'Enkrat na teden težka serija 10/8/5/3 po občutku in serije z isto težo; nato znova, z več teže.'),
  P('deadlift', 1, 'int', dl1Int, 'Serije pri 80–90 % in EMOM trojke pri 60–70 %, plus veslanje. 4. teden nov 1RM.'),
  P('deadlift', 1, 'adv', dl1Adv, 'Kot srednji, plus nasprotna stoja (RPE 8–9), skomigi in hip thrust. 4. teden nov 1RM.', { stance: true }),
  P('deadlift', 2, 'beg', dl2Beg, 'Dan 1 težka 5 in trojke (vsak teden malo težje), dan 2 nasprotna stoja. 4. teden nov 1RM.', { stance: true }),
  P('deadlift', 2, 'int', () => dl2Int(false), 'Dan 1 8 × 3 → 6 × 3 → 4 × 3 pri 75–85 % + RDL in veslanje; dan 2 nasprotna stoja 3–5 × 6 (prva serija RPE 8). 4. teden nov 1RM.', { stance: true }),
  P('deadlift', 2, 'adv', () => dl2Int(true), 'Kot srednji, plus rack pull pri 85/90/95 % na dan 2. 4. teden nov 1RM.', { stance: true }),
  P('deadlift', 3, 'beg', dl3Beg, 'Trikrat na teden enojke (15/10/5) pri 55–90 %; 3. teden nov 1RM.', { weeks: 3 }),
  P('deadlift', 3, 'int-med', dl3IntA, 'Dan 1 težke serije, dan 2 EMOM enojke brez pasu (60 %), dan 3 veslanje in hip thrust. 4. teden nov 1RM.'),
  P('deadlift', 3, 'int-high', () => dl3IntB(false), 'Kot »manj volumna«, z več serijami, več enojkami in nasprotno stojo na dan 3.', { stance: true }),
  P('deadlift', 3, 'adv', () => dl3IntB(true), 'Največ volumna: 6 × 4 → 5 × 3 → 4 × 1, do 30 EMOM enojk, nasprotna stoja.', { stance: true })
];

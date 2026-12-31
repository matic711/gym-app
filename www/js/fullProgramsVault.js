// Full programs from LiftVault spreadsheets, in the text notation of liftDsl.js
// (see lvSessions in programs.js). Weights come from the 1RMs entered at the
// start; exercises named after a lift load from its max, "D:" rows run on
// double progression, "F:" rows start from the last weight used. Programs
// without a test of their own end with the usual test week.

const P = (key, group, name, days, weeks, origin, desc, text, o = {}) => ({ key, group, name, days, weeks, tm: o.tm || 1, origin, desc, text, notes: o.notes || {}, warm: o.warm !== false, source: 'liftvault' });

const CANDITO = P('candito6', 'power', 'Candito 6 tednov', 5, 6, 'Jonnie Candito · Candito 6 Week Strength Program',
  'Zgoraj/spodaj, 3–5 treningov na teden: tedna mišične vzdržljivosti z MR10 serijami, nato linearna faza, privajanje na težke teže, 1–4 ponovitve pri 97,5 % in test 1RM v 6. tednu.', `
1.1 {Spodaj · vzdržljivost} Squat : 80:4x6 | Deadlift : 80:2x6
1.2 {Zgoraj} Bench Press : 50:1x10 67.5:1x10 75:1x8 77.5:1x6 | Barbell Row : F:2x10 F:1x8 F:1x6 | Overhead Press : F:2x12 F:1x10 F:1x8 | Pull-ups : F:2x12 F:1x10 F:1x8
1.3 {Zgoraj} Bench Press : 50:1x10 67.5:1x10 75:1x8 77.5:1x6 | Barbell Row : F:2x10 F:1x8 F:1x6 | Overhead Press : F:2x12 F:1x10 F:1x8 | Pull-ups : F:2x12 F:1x10 F:1x8
1.4 {Spodaj · vzdržljivost} Squat : 70:4x8 | Deadlift : 70:2x8
1.5 {Zgoraj · MR bench} Bench Press : 80:1xA | Barbell Row : F:2x10 F:1x8 F:1x6 | Overhead Press : F:2x12 F:1x10 F:1x8 | Pull-ups : F:2x12 F:1x10 F:1x8
2.1 {Spodaj · MR10} Squat : 80:1xA10[1:-2.5;8:0] 80+2.5kg:5x3 | Romanian Deadlift : D:3x8 # Po MR10 serijo +2,5 kg in 5 × 3 s 60 s počitka (tudi če MR10 ni šel do 8).
2.2 {Zgoraj} Bench Press : 72.5:1x10 77.5:1x8 80+2.5kg:1x6-8 | Barbell Row : F:1x10 F:2x8 | Overhead Press : F:1x10 F:1x8 F:1x6 | Pull-ups : F:1x10 F:1x8 F:1x6
2.3 {Spodaj · MR10} Squat : 80+2.5kg:1xA10[1:-2.5;8:0] 80-2.5kg:8x3 | Romanian Deadlift : D:3x8 # Nazaj na 5 kg manj: 10 ponovitev v MR10 → 10 × 3, 8–9 → 8 × 3, 7 → 5 × 3, manj kot 7 → brez dodatnih serij. 60 s počitka.
2.4 {Zgoraj} Bench Press : 72.5:1x10 77.5:1x8 80+2.5kg:1x6-8 | Barbell Row : F:1x10 F:2x8 | Overhead Press : F:1x10 F:1x8 F:1x6 | Pull-ups : F:1x10 F:1x8 F:1x6
2.5 {Zgoraj · MR bench} Bench Press : 80-2.5kg:1xA | Barbell Row : F:1x10 F:2x8 | Overhead Press : F:1x10 F:1x8 F:1x6 | Pull-ups : F:1x10 F:1x8 F:1x6
3.1 {Spodaj · linearna faza} Squat : 85+2.5kg:3x4-6 | Deadlift : 87.5:2x3-6 # Brez pomožnih vaj.
3.2 {Zgoraj · linearna faza} Bench Press : 85:3x4-6 | Barbell Row : F:3x6 | Overhead Press : F:3x6 | Pull-ups : F:3x6
3.3 {Spodaj · linearna faza} Squat : 85+5kg:1x4-6 | Romanian Deadlift : D:1x8
3.4 {Zgoraj · linearna faza} Bench Press : 85+2.5kg:3x4-6 | Barbell Row : F:3x6 | Overhead Press : F:3x6 | Pull-ups : F:3x6
4.1 {Spodaj · težke teže} Squat : 90-2.5kg:1x3 90:1x3 90+2.5kg:1x3 | Romanian Deadlift : D:2x6
4.2 {Zgoraj · težke teže} Bench Press : 87.5-5kg:1x3 90-5kg:1x3 90:1x3 | Barbell Row : F:2x10 F:1x8 F:1x6 | Overhead Press : F:2x12 F:1x10 F:1x8 | Pull-ups : F:2x12 F:1x10 F:1x8
4.3 {Spodaj · težke teže} Squat : 90+2.5kg:1x3 95:1x1-2 | Deadlift : 90+2.5kg:1x3 95:1x1-2
4.4 {Zgoraj · težke teže} Bench Press : 87.5:1x3 90:1x2-4 95:1x1-2 | Barbell Row : F:2x10 F:1x8 F:1x6 | Overhead Press : F:2x12 F:1x10 F:1x8 | Pull-ups : F:2x12 F:1x10 F:1x8
5.1 {Spodaj · visoka intenzivnost} Squat : 97.5:1x1-4 | Deadlift : 67.5:1x4 70:1x4 72.5:1x2 # 97,5 % za 1–4 ponovitve: pokaže, kje je nov max.
5.2 {Zgoraj · visoka intenzivnost} Bench Press : 97.5:1x1-4 | Barbell Row : F:1x8 F:2x6 | Overhead Press : F:1x8 F:2x6 | Pull-ups : F:1x8 F:2x6
5.3 {Mrtvi · visoka intenzivnost} Deadlift : 97.5:1x1-4
6.1 {Test: počep + bench} Squat : T | Bench Press : T
6.2 {Test: mrtvi dvig} Deadlift : T
`);

// Calgary Barbell 16 Week (revised LiftVault sheet): % of a training max (95 % of
// 1RM); RPE sets load from it with the RPE chart; "1+2F" = a top set and two
// fatigue sets a step lighter, "1+2R" = the top weight repeated. The taper week
// is a test week here.
const CBB = P('cbb16', 'power', 'Calgary Barbell 16 tednov', 4, 16, 'Calgary Barbell · 16 Week Program (revidirana preglednica)',
  'Štirje dnevi: tekmovalni počep, bench s pavzo in mrtvi + različice (pavze, pin, spoto, ozek bench). Odstotki trening maksa (95 % 1RM) in RPE, v zadnjih tednih zgornja serija in nazaj serije. Na koncu test 1RM. Teden pred tekmo je zamenjan s tednom testa.', `
1.1 {Počep + bench} Squat : 67:4x7 | Bench Press : 67:4x7 | Overhead Press : D:3x8 | Barbell Row : D:3x12
1.2 {Mrtvi + bench s pavzo} Deadlift : 67:4x7 | Pause Bench Press@bench : 60:3x5 | Safety Bar Squat@squat0.85 : RPE8:3x5 | Chest-supported Row : D:5x8
1.3 {Pin počep + spoto} Pin Squat@squat! : 65:3x6 | Spoto Press@bench : RPE8:3x6 | One-arm Dumbbell Row : D:5x10
1.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : 63:3x6 | Touch and Go Bench@bench : 63:4x10 | Romanian Deadlift@deadlift : 40:3x8 | Chin-ups : D:4x10 | Dips : D:4x10
2.1 {Počep + bench} Squat : 70:4x6 | Bench Press : 70:4x6 | Overhead Press : D:3x8 | Barbell Row : D:3x12
2.2 {Mrtvi + bench s pavzo} Deadlift : 70:4x6 | Pause Bench Press@bench : 60:3x6 | Safety Bar Squat@squat0.85 : RPE8:3x6 | Chest-supported Row : D:5x8
2.3 {Pin počep + spoto} Pin Squat@squat! : 70:3x5 | Spoto Press@bench : RPE8:3x5 | One-arm Dumbbell Row : D:5x10
2.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : 65:3x5 | Touch and Go Bench@bench : 65:4x10 | Romanian Deadlift@deadlift : 43:3x8 | Chin-ups : D:4x10 | Dips : D:4x10
3.1 {Počep + bench} Squat : 73:4x6 | Bench Press : 73:4x6 | Overhead Press : D:3x7 | Barbell Row : D:3x8
3.2 {Mrtvi + bench s pavzo} Deadlift : 73:4x6 | Pause Bench Press@bench : 65:3x4 | Safety Bar Squat@squat0.85 : RPE8:3x4 | Chest-supported Row : D:5x8
3.3 {Pin počep + spoto} Pin Squat@squat! : 68:3x6 | Spoto Press@bench : RPE8:3x4 | One-arm Dumbbell Row : D:5x8
3.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : 68:3x6 | Touch and Go Bench@bench : 68:4x10 | Romanian Deadlift@deadlift : 45:3x6 | Chin-ups : D:4x8 | Dips : D:4x8
4.1 {Počep + bench} Squat : 75:5x5 | Bench Press : 75:5x5 | Overhead Press : D:3x7 | Barbell Row : D:3x8
4.2 {Mrtvi + bench s pavzo} Deadlift : 75:5x5 | Pause Bench Press@bench : 70:3x3 | Safety Bar Squat@squat0.85 : RPE8:3x5 | Chest-supported Row : D:4x8
4.3 {Pin počep + spoto} Pin Squat@squat! : 73:3x5 | Spoto Press@bench : RPE8:3x6 | One-arm Dumbbell Row : D:5x8
4.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : 73:3x5 | Touch and Go Bench@bench : 70:4x8 | Romanian Deadlift@deadlift : 48:3x6 | Chin-ups : D:4x8 | Dips : D:4x8
5.1 {Počep + bench} Squat : 80:3x3 68:2x5 | Bench Press : 80:4x3 68:2x5 | Romanian Deadlift@deadlift : RPE8:4x9
5.2 {Mrtvi + bench s pavzo} Deadlift : 80:3x3 68:2x5 | Pause Bench Press@bench : RPE8:3x4 | Squat : 65:2x5 | Chest-supported Row : D:4x10
5.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE8:4x4 | Bench Press : 70:6x5 | Spoto Press@bench : RPE8:4x5 | Deadlift : 65:2x5 | Chin-ups : D:4x10
5.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:4x4 | Touch and Go Bench@bench : RPE9:3x6 | Incline Bench Press : D:4x8 | One-arm Dumbbell Row : D:6x10
6.1 {Počep + bench} Squat : 82:4x3 70:2x5 | Bench Press : 82:5x3 70:3x5 | Romanian Deadlift@deadlift : RPE8:4x8
6.2 {Mrtvi + bench s pavzo} Deadlift : 82:4x3 70:2x5 | Pause Bench Press@bench : RPE8:4x3 | Squat : 68:3x5 | Chest-supported Row : D:4x10
6.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE8:5x3 | Bench Press : 73:6x4 | Spoto Press@bench : RPE8:3x4 | Deadlift : 68:3x5 | Chin-ups : D:4x10
6.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:5x3 | Touch and Go Bench@bench : RPE10:3x12 | Incline Bench Press : D:4x7 | One-arm Dumbbell Row : D:6x10
7.1 {Počep + bench} Squat : 86:5x2 72:2x4 | Bench Press : 86:5x2 72:2x4 | Romanian Deadlift@deadlift : RPE8:4x8
7.2 {Mrtvi + bench s pavzo} Deadlift : 86:5x2 72:2x4 | Pause Bench Press@bench : RPE8:3x3 | Squat : 71:2x5 | Chest-supported Row : D:4x8
7.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE9:4x5 | Bench Press : 75:6x3 | Spoto Press@bench : RPE8:4x3 | Deadlift : 71:2x5 | Chin-ups : D:4x8
7.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:4x5 | Touch and Go Bench@bench : RPE8:4x7 | Incline Bench Press : D:5x6 | One-arm Dumbbell Row : D:6x8
8.1 {Počep + bench} Squat : 85:4x3 75:3x4 | Bench Press : 85:5x3 75:3x4 | Romanian Deadlift@deadlift : RPE8:4x7
8.2 {Mrtvi + bench s pavzo} Deadlift : 85:4x3 75:3x4 | Pause Bench Press@bench : RPE8:4x4 | Squat : 74:2x4 | Chest-supported Row : D:4x8
8.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE9:4x2 | Bench Press : 68:6x5 | Spoto Press@bench : RPE8:4x4 | Deadlift : 74:2x4 | Chin-ups : D:4x8
8.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE9:4x2 | Touch and Go Bench@bench : RPE8:4x5 | Incline Bench Press : D:4x10 | One-arm Dumbbell Row : D:6x8
9.1 {Počep + bench} Squat : 82:5x4 71:2x4 | Bench Press : 82:6x4 71:2x4 | Barbell Row : D:4x8
9.2 {Mrtvi + pin press} Deadlift : 82:4x4 71:2x4 | Pin Press@bench : RPE8:4x4 | Squat : 68:3x5 | Chest-supported Row : D:4x8
9.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE9:1x4 RPE8:2x4 | Bench Press : 72:6x5 | Close-grip Bench Press@bench : RPE8:1x4 =:2x4 | Deadlift : 68:2x5 | Chin-ups : D:4x8
9.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE9:1x4 RPE8:2x4 | Banded Bench Press@bench0.9 : RPE9:1x8 RPE8:1x8 | Overhead Press : RPE8:1x7 =:3x7 | One-arm Dumbbell Row : D:5x8
10.1 {Počep + bench} Squat : 85:6x3 74:2x4 | Bench Press : 85:7x4 74:2x4 | Barbell Row : D:4x6
10.2 {Mrtvi + pin press} Deadlift : 85:5x3 74:2x4 | Pin Press@bench : RPE8:4x5 | Squat : 71:3x5 | Chest-supported Row : D:4x8
10.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE9:1x2 RPE8:3x2 | Bench Press : 75:6x4 | Close-grip Bench Press@bench : RPE9:1x3 RPE8:1x3 | Deadlift : 71:3x5 | Chin-ups : D:4x8
10.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE9:1x2 RPE8:3x2 | Banded Bench Press@bench0.9 : RPE9:1x7 RPE8:1x7 | Overhead Press : RPE8:1x8 =:2x8 | One-arm Dumbbell Row : D:5x8
11.1 {Počep + bench} Squat : 83:3x3 76:2x4 | Bench Press : 83:3x3 76:2x4 | Barbell Row : D:4x5
11.2 {Mrtvi + pin press} Deadlift : 83:3x3 76:2x4 | Pin Press@bench : RPE8:4x3 | Squat : 74:3x4 | Chest-supported Row : D:4x8
11.3 {Počep s pavzo + bench} Pause Squat@squat! : RPE8:1x3 =:1x3 | Bench Press : 78:5x3 | Close-grip Bench Press@bench : RPE8:1x2 =:1x2 | Deadlift : 74:3x4 | Chin-ups : D:4x8
11.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:1x3 =:1x3 | Banded Bench Press@bench0.9 : RPE9:1x6 RPE8:1x6 | Overhead Press : RPE8:1x5 =:1x5 | One-arm Dumbbell Row : D:5x8
12.1 {Počep + bench: zgornja serija} Squat : 90.5:1x3 68.5:6x5 | Bench Press : 90.5:1x3 68.5:7x5 | Overhead Press : RPE9:1x6 RPE8:2x6
12.2 {Mrtvi + bench s pavzo} Deadlift : 90.5:1x3 68.5:6x5 | Pause Bench Press@bench : RPE9:1x4 RPE8:2x4 | Safety Bar Squat@squat0.85 : RPE8:1x4 =:2x4
12.3 {Pin počep + ozek bench} Pin Squat@squat! : RPE8:1x3 RPE9:1x4 RPE8:1x4 | Close-grip Bench Press@bench : RPE9:1x3 RPE8:2x3 | Spoto Press@bench : RPE9:1x5 RPE8:1x5
12.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:1x3 RPE9:1x5 RPE8:2x5 | Touch and Go Bench@bench : RPE8:1x5 =:3x5
13.1 {Počep + bench: zgornja serija} Squat : 94:1x2 71.5:6x5 | Bench Press : 94:1x2 71.5:7x5 | Overhead Press : RPE9:1x7 RPE8:1x7
13.2 {Mrtvi + bench s pavzo} Deadlift : 94:1x2 71.5:6x5 | Pause Bench Press@bench : RPE8:1x5 =:2x5 | Safety Bar Squat@squat0.85 : RPE9:1x3 RPE8:1x3
13.3 {Pin počep + ozek bench} Pin Squat@squat! : RPE8:1x2 RPE9:1x5 RPE8:1x5 | Close-grip Bench Press@bench : RPE9:1x2 RPE8:1x2 | Spoto Press@bench : RPE9:1x6 RPE8:1x6
13.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:1x2 RPE8:3x4 | Touch and Go Bench@bench : RPE8:1x4 =:3x4
14.1 {Počep + bench: zgornja serija} Squat : 97:1x1 76:4x4 | Bench Press : 101:1x1 76:5x4 | Overhead Press : RPE8:1x6 =:2x6
14.2 {Mrtvi + bench s pavzo} Deadlift : 97:1x1 76:4x4 | Pause Bench Press@bench : RPE9:1x2 RPE8:2x2 | Safety Bar Squat@squat0.85 : RPE9:1x4 RPE8:2x4
14.3 {Pin počep + ozek bench} Pin Squat@squat! : RPE8:1x1 RPE9:1x2 RPE8:1x2 | Close-grip Bench Press@bench : RPE8:1x3 =:2x3 | Spoto Press@bench : RPE9:1x3 RPE8:1x3
14.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:1x1 RPE9:1x2 RPE8:2x2 | Touch and Go Bench@bench : RPE9:1x3 RPE8:1x3
15.1 {Počep + bench: zgornja serija} Squat : 97:1x1 80:3x3 | Bench Press : 101:1x1 80:4x3 | Overhead Press : RPE9:1x5 RPE8:1x5
15.2 {Mrtvi + bench s pavzo} Deadlift : 97:1x1 80:3x3 | Pause Bench Press@bench : RPE8:1x4 =:2x4 | Safety Bar Squat@squat0.85 : RPE8:1x2 =:1x2
15.3 {Pin počep + ozek bench} Pin Squat@squat! : RPE8:1x1 RPE8:2x4 RPE7:1x4 | Close-grip Bench Press@bench : RPE9:1x4 RPE8:1x4 | Spoto Press@bench : RPE9:1x4 RPE8:1x4
15.4 {Mrtvi s pavzo + bench} Pause Deadlift@deadlift! : RPE8:1x1 RPE9:1x4 RPE8:2x4 | Touch and Go Bench@bench : RPE9:1x3 RPE8:2x3
16.1 {Test: počep + bench} Squat : T100/105/108 | Bench Press : T100/105/108
16.2 {Test: mrtvi dvig} Deadlift : T100/105/108
`, { tm: 0.95, notes: {
  'Bench Press': 'Tekmovalni bench s pavzo na prsih.',
  'Pause Bench Press': 'Pavza 2–3 s na prsih.',
  'Pause Squat': 'Pavza 2 s v dnu.',
  'Pause Deadlift': 'Pavza 2 s tik nad tlemi.',
  'Pin Squat': 'Iz zatičev na globini počepa.',
  'Spoto Press': 'Ustavi 2–3 cm nad prsmi, brez dotika.',
  '12.1': 'Zgornja serija ~RPE 8; nazaj serije so ~65–76 % ocenjenega 1RM iz nje — prilagodi, če je zgornja šla lažje ali težje.'
} });

// Norwegian Powerlifting Federation (Dietmar Wolf), 3 days: every exercise loads
// from its own max — a share of the competition lift's (85 % for a high bar
// squat, 110 % for a block pull …); the competition lifts from 95 % of 1RM.
const NOR_DESC = 'Tri dnevi, vsak dan počep in bench, mrtvi 2× na teden; veliko serij po 2–6 ponovitev pri 60–90 %. Vsaka različica ima svoj delež tekmovalnega maksa (high bar 85 %, deficit 80 %, block pull 110 %).';
const NOR_NOTES = {
  'Slingshot Bench Press': 'Sling Shot ali elastika (osmica), do nizkega bloka s pavzo.',
  'Board Press': 'Do nizkega bloka (2–3 cm) s pavzo.',
  'Feet-up Bench Press': 'Noge na klopi, pavza.',
  'Pause High Bar Squat': 'Počasi dol, 2 s pavza v dnu, eksplozivno gor.',
  'Close-grip Bench Press': 'Dolga pavza, noge na klopi, počasi dol.',
  'Deficit Deadlift': 'S 4–5 cm podlage, 4–5 s spust.',
  'Block Pull': 'Palica 3–4 cm pod koleni (ali z elastikami).',
  'Stiff-leg Deadlift': 'Z bloka, srednji prijem.',
  'Overhead Squat': 'Snatch prijem; za mobilnost in hrbet.',
  'Hanging Band Squat': 'High bar, na vsaki strani 10–15 kg na elastiki.'
};
const NOR8 = P('nor3vol', 'power', 'Norveški 3 dni · volumen (8 t.)', 3, 9, 'Norveška zveza za powerlifting · 3 Day Raw Volume Program',
  NOR_DESC + ' Faza volumna; na koncu test 1RM.', `
1.1 Squat : 60:1x5 70:1x4 75:3x4 | Pause High Bar Squat@squat0.8 : 60:1x5 70:1x4 75:1x4 80:2x4 | Slingshot Bench Press@bench1.1 : 60:1x5 70:1x4 75:3x4 80:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 75:1x4 80:2x4 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:2x6 | Overhead Press : 60:1x8 70:1x6 75:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
1.2 Overhead Squat@squat0.4 : 60:1x6 70:3x5 | High Bar Squat@squat0.85 : 60:1x6 72.5:1x5 80:4x5 | Board Press@bench1.1 : 60:1x5 70:1x3 75:3x4 | Feet-up Bench Press@bench : 60:1x5 70:1x3 75:3x4 | Deficit Deadlift@deadlift0.8 : 60:1x5 70:1x4 75:3x4 | Overhead Press : 60:1x8 67.5:1x6 72.5:3x5 | Shrugs : D:4x8
1.3 Squat : 60:1x5 70:1x4 75:4x6 | Bench Press : 60:1x5 70:1x4 75:3x6 | Deadlift : 60:1x4 70:1x3 75:4x6 | Block Pull@deadlift1.1 : 72.5:1x4 70:1x3 75:3x6 | One-arm Dumbbell Row : D:5x6 | Triceps Pushdown : D:5x7
2.1 Squat : 60:1x5 72.5:1x4 80:4x3 | Pause High Bar Squat@squat0.8 : 60:1x5 72.5:1x4 80:4x3 | Slingshot Bench Press@bench1.1 : 60:1x5 72.5:1x4 80:4x3 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:4x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 72.5:1x6 80:2x5 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
2.2 Overhead Squat@squat0.4 : 60:1x6 70:3x5 | High Bar Squat@squat0.85 : 60:1x5 72.5:1x4 80:1x3 85:3x4 | Board Press@bench1.1 : 60:1x5 72.5:1x4 80:3x3 | Feet-up Bench Press@bench : 60:1x5 72.5:1x4 80:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 72.5:1x3 80:4x4 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8
2.3 Squat : 60:1x5 72.5:1x4 80:3x5 80:1x3 | Bench Press : 60:1x5 72.5:1x4 80:4x5 | Deadlift : 60:1x5 72.5:1x4 80:4x5 | Block Pull@deadlift1.1 : 60:1x5 72.5:1x3 80:3x4 | One-arm Dumbbell Row : D:5x5 | Triceps Pushdown : D:5x7
3.1 Squat : 60:1x5 72.5:1x4 80:1x3 85:3x2 | Pause High Bar Squat@squat0.8 : 60:1x5 72.5:1x4 80:1x3 85:3x2 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:1x3 85:3x3 90:2x2 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x5 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 72.5:1x5 80:1x4 85:1x3 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
3.2 Overhead Squat@squat0.4 : 60:1x6 70:1x5 80:2x4 | High Bar Squat@squat0.85 : 60:1x5 70:1x4 75:4x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:3x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8
3.3 Squat : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Deadlift : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Block Pull@deadlift1.1 : 72.5:1x3 80:1x4 85:3x2 | One-arm Dumbbell Row : D:5x5 | Triceps Pushdown : D:5x7
4.1 Squat : 60:1x5 72.5:1x4 80:3x3 | Pause High Bar Squat@squat0.8 : 60:1x5 72.5:1x4 80:3x3 | Slingshot Bench Press@bench1.1 : 60:1x5 72.5:1x4 80:3x3 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:1x3 85:2x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x4 72.5:1x3 80:2x5 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
4.2 Overhead Squat@squat0.4 : 60:1x6 70:1x5 80:2x4 | High Bar Squat@squat0.85 : 60:1x4 72.5:1x3 80:3x5 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:3x3 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 72.5:1x3 80:3x4 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Shrugs : D:4x8
4.3 Squat : 60:1x5 72.5:1x4 80:3x5 | Bench Press : 60:1x5 72.5:1x4 80:3x5 | Deadlift : 60:1x4 72.5:1x3 80:3x4 | Block Pull@deadlift1.1 : 60:1x4 72.5:1x3 80:3x4 | One-arm Dumbbell Row : D:5x4 | Triceps Pushdown : D:5x7
5.1 Squat : 60:1x6 72.5:1x5 80:1x3 85:1x3 85:1x2 85:1x3 | Pause High Bar Squat@squat0.8 : 60:1x6 72.5:1x5 80:1x4 85:1x2 85:1x3 85:1x2 | Slingshot Bench Press@bench1.1 : 60:1x6 72.5:1x5 80:1x3 85:3x2 90:2x2 | Close-grip Bench Press@bench0.8 : 60:1x6 72.5:1x5 80:1x3 85:3x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 72.5:1x5 80:1x4 85:2x4 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
5.2 Overhead Squat@squat0.4 : 60:1x6 70:1x5 80:1x4 90:1x3 | High Bar Squat@squat0.85 : 60:1x6 72.5:1x5 80:4x5 | Board Press@bench1.1 : 60:1x6 72.5:1x5 80:1x3 85:1x2 85:1x3 | Feet-up Bench Press@bench : 60:1x6 72.5:1x5 80:1x3 85:1x3 85:1x2 | Deficit Deadlift@deadlift0.8 : 60:1x4 72.5:1x3 80:3x4 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Shrugs : D:4x8
5.3 Squat : 60:1x6 72.5:1x5 80:1x4 85:2x4 85:1x3 | Bench Press : 60:1x6 72.5:1x5 80:1x4 85:3x4 | Deadlift : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Block Pull@deadlift1.1 : 60:1x5 72.5:1x4 80:1x3 85:3x3 | One-arm Dumbbell Row : D:5x4 | Triceps Pushdown : D:5x7
6.1 Squat : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:3x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:2x2 | Close-grip Bench Press@bench0.8 : 60:1x7 70:1x6 75:4x5 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:2x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x5
6.2 Overhead Squat@squat0.4 : 60:1x6 70:1x5 80:2x4 | High Bar Squat@squat0.85 : 60:1x4 70:1x3 75:4x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:4x5 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8 | Triceps Pushdown : D:5x5
6.3 Squat : 60:1x4 75:1x3 80:1x3 85:1x2 90:3x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:3x2 | Deadlift : 60:1x3 72.5:1x3 80:1x3 85:1x3 90:3x2 | One-arm Dumbbell Row : D:5x6
7.1 Squat : 60:1x6 72.5:1x5 80:3x4 80:1x3 | Pause High Bar Squat@squat0.8 : 60:1x6 72.5:1x5 80:1x3 85:1x3 90:1x2 85:1x3 | Slingshot Bench Press@bench1.1 : 60:1x6 72.5:1x5 80:4x5 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:2x2 | Stiff-leg Deadlift@deadlift0.65 : 60:1x5 72.5:1x5 80:3x5 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:1x4 90:1x3 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
7.2 Overhead Squat@squat0.4 : 60:1x6 70:1x5 80:1x4 90:1x3 | High Bar Squat@squat0.85 : 60:1x6 72.5:1x5 80:1x4 85:1x3 90:3x3 77:1x7 | Board Press@bench1.1 : 60:1x5 72.5:1x4 80:1x3 85:1x2 90:1x2 | Feet-up Bench Press@bench : 60:1x5 72.5:1x4 80:1x3 85:1x2 90:1x2 | Deficit Deadlift@deadlift0.8 : 60:1x5 72.5:1x3 80:4x4 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:1x4 90:1x3 | Shrugs : D:4x8
7.3 Squat : 60:1x6 72.5:1x5 80:4x4 80:1x3 | Bench Press : 60:1x6 72.5:1x5 80:4x5 77:1x7 | Deadlift : 60:1x5 72.5:1x3 80:4x4 | Block Pull@deadlift1.1 : 60:1x4 72.5:1x3 80:3x4 | One-arm Dumbbell Row : D:5x6 | Triceps Pushdown : D:5x7
8.1 Squat : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:2x3 70:1x7 | Bench Press : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 95:1x2 | Close-grip Bench Press@bench0.8 : 60:1x8 70:1x7 75:4x6 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:3x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x5
8.2 Overhead Squat@squat0.4 : 60:1x6 67.5:3x5 | High Bar Squat@squat0.85 : 60:1x6 70:1x4 75:4x6 | Board Press@bench1.1 : 60:1x5 70:1x4 75:3x3 | Feet-up Bench Press@bench : 60:1x5 70:1x4 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x7 70:1x6 75:4x5 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8 | Triceps Pushdown : D:5x5
8.3 Squat : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 85:1x3 90:1x2 | Bench Press : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:3x3 | Deadlift : 60:1x5 72.5:1x4 80:1x3 85:1x2 90:3x2 | One-arm Dumbbell Row : D:5x6
`, { tm: 0.95, warm: false, notes: NOR_NOTES });
const NOR15 = P('nor3peak', 'power', 'Norveški 3 dni · peaking (15 t.)', 3, 15, 'Norveška zveza za powerlifting · 3 Day Raw Peaking Program',
  NOR_DESC + ' Postopno težje proti 90–100 %, v zadnjem tednu lahko in test 1RM namesto tekmovanja.', `
1.1 Squat : 60:1x5 70:1x4 75:3x4 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:3x3 | Slingshot Bench Press@bench1.1 : 60:1x4 70:1x3 75:3x6 80:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:3x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:2x6 | Overhead Press : 60:1x8 67.5:1x6 72.5:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
1.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:4x4 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:3x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:3x2 | Deficit Deadlift@deadlift0.8 : 60:1x5 72.5:1x4 80:3x4 | Overhead Press : 60:1x8 67.5:1x6 72.5:3x5 | Shrugs : D:4x8
1.3 Squat : 60:1x5 70:1x4 75:4x6 | Bench Press : 60:1x5 70:1x4 75:3x6 | Deadlift : 60:1x4 70:1x3 75:4x6 | Block Pull@deadlift1.1 : 72.5:1x4 70:1x3 75:3x6 | One-arm Dumbbell Row : D:5x6 | Triceps Pushdown : D:5x7
2.1 Squat : 60:1x5 72.5:1x4 80:4x3 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:4x4 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x3 80:1x4 85:3x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x5 72.5:1x5 80:2x4 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
2.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:1x2 85:2x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:1x2 85:2x2 | Deficit Deadlift@deadlift0.8 : 60:1x4 72.5:1x3 80:4x4 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8
2.3 Squat : 60:1x5 72.5:1x4 80:3x4 80:1x3 | Bench Press : 60:1x5 72.5:1x4 80:4x4 | Deadlift : 60:1x5 72.5:1x4 80:4x4 | Block Pull@deadlift1.1 : 72.5:1x3 80:4x3 | One-arm Dumbbell Row : D:5x5 | Triceps Pushdown : D:5x7
3.1 Squat : 60:1x5 72.5:1x4 80:1x3 85:3x2 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:3x2 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:1x3 85:3x3 90:2x2 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x5 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 72.5:1x5 80:1x4 85:1x3 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
3.2 Hanging Band Squat@squat0.75 : 60:1x5 70:1x4 75:4x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:3x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8
3.3 Squat : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Deadlift : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Block Pull@deadlift1.1 : 72.5:1x3 80:1x4 85:3x2 | One-arm Dumbbell Row : D:5x5 | Triceps Pushdown : D:5x7
4.1 Squat : 60:1x5 72.5:1x4 80:3x5 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:2x3 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:3x5 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:1x3 85:2x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x4 72.5:1x3 80:2x5 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
4.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:1x2 85:2x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:1x2 85:2x2 | Deficit Deadlift@deadlift0.8 : 60:1x4 72.5:1x3 80:3x5 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Shrugs : D:4x8
4.3 Squat : 60:1x5 72.5:1x4 80:3x5 | Bench Press : 60:1x5 72.5:1x4 80:4x4 | Deadlift : 60:1x4 72.5:1x3 80:3x5 | Block Pull@deadlift1.1 : 72.5:1x3 80:3x4 | One-arm Dumbbell Row : D:5x4 | Triceps Pushdown : D:5x7
5.1 Squat : 60:1x5 72.5:1x4 80:1x3 85:1x2 85:1x3 85:1x2 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x2 85:1x3 85:1x2 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:1x3 85:3x3 90:2x2 | Close-grip Bench Press@bench0.8 : 60:1x4 72.5:1x3 80:4x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 72.5:1x5 80:1x4 85:1x3 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
5.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:4x4 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:3x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:3x2 | Deficit Deadlift@deadlift0.8 : 60:1x5 72.5:1x4 80:3x4 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:2x4 | Shrugs : D:4x8
5.3 Squat : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 85:1x4 85:1x3 | Deadlift : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Block Pull@deadlift1.1 : 72.5:1x4 80:1x3 85:3x2 | One-arm Dumbbell Row : D:5x4 | Triceps Pushdown : D:5x7
6.1 Squat : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:3x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:2x2 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x5 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:2x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x5
6.2 Hanging Band Squat@squat0.75 : 60:1x4 70:1x3 75:4x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:4x5 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8 | Triceps Pushdown : D:5x5
6.3 Squat : 60:1x4 75:1x3 80:1x3 85:1x2 90:1x2 85:1x2 90:1x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:3x2 | Deadlift : 60:1x3 72.5:1x3 80:1x3 85:1x3 90:3x2 | One-arm Dumbbell Row : D:5x6
7.1 Squat : 60:1x5 72.5:1x4 80:2x3 80:1x4 80:1x3 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 85:1x3 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:4x3 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 85:1x3 | Stiff-leg Deadlift@deadlift0.65 : 60:1x5 72.5:1x5 80:2x5 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:1x4 90:1x3 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
7.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 85:1x3 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:1x2 85:1x2 90:1x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:1x2 85:1x2 90:1x2 | Deficit Deadlift@deadlift0.8 : 60:1x5 72.5:1x4 80:4x3 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:1x4 90:1x3 | Shrugs : D:4x8
7.3 Squat : 60:1x5 72.5:1x4 80:3x4 80:1x3 | Bench Press : 60:1x5 72.5:1x4 80:4x4 | Deadlift : 60:1x5 72.5:1x4 80:4x3 | Block Pull@deadlift1.1 : 72.5:1x4 80:4x3 | One-arm Dumbbell Row : D:5x6 | Triceps Pushdown : D:5x7
8.1 Squat : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:1x2 95:1x2 90:1x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:1x2 95:1x2 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x6 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:2x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x5
8.2 Hanging Band Squat@squat0.75 : 60:1x4 70:1x3 75:4x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:4x5 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8 | Triceps Pushdown : D:5x5
8.3 Squat : 60:1x4 75:1x3 80:1x3 85:1x3 90:1x2 85:1x3 90:1x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:2x2 95:1x2 | Deadlift : 60:1x3 72.5:1x3 80:1x3 85:1x2 90:1x2 95:1x1 90:1x2 | One-arm Dumbbell Row : D:5x6
9.1 Squat : 60:1x5 72.5:1x4 80:4x3 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 95:1x2 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:3x5 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 95:1x2 | Stiff-leg Deadlift@deadlift0.65 : 60:1x5 72.5:1x5 80:2x5 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:1x4 90:1x3 | Chin-ups : D:5x7 | Skullcrusher : D:5x7
9.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:1x2 95:1x2 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:1x2 85:1x2 90:1x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:1x2 85:1x2 90:1x2 | Deficit Deadlift@deadlift0.8 : 60:1x5 72.5:1x4 80:4x3 | Overhead Press : 60:1x7 70:1x6 80:1x5 85:1x4 90:1x3 | Shrugs : D:4x8
9.3 Squat : 60:1x5 72.5:1x4 80:3x5 | Bench Press : 60:1x5 72.5:1x4 80:4x3 | Deadlift : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Block Pull@deadlift1.1 : 72.5:1x4 80:1x3 85:3x2 | One-arm Dumbbell Row : D:5x4 | Triceps Pushdown : D:5x7
10.1 Squat : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:1x2 95:2x2 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:1x2 95:1x2 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x5 | Stiff-leg Deadlift@deadlift0.65 : 60:1x6 70:1x6 75:2x6 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Chin-ups : D:5x7 | Skullcrusher : D:5x5
10.2 Hanging Band Squat@squat0.75 : 60:1x4 70:1x3 75:4x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:4x5 | Overhead Press : 60:1x7 70:1x6 80:3x5 | Shrugs : D:4x8 | Triceps Pushdown : D:5x5
10.3 Squat : 60:1x4 72.5:1x3 80:1x3 85:3x3 | Bench Press : 60:1x4 72.5:1x3 80:1x3 85:1x3 90:1x2 95:2x2 | Deadlift : 60:1x3 72.5:1x3 80:1x3 85:1x2 90:1x2 95:1x1 97.5:1x1 | One-arm Dumbbell Row : D:5x6
11.1 Squat : 60:1x5 72.5:1x4 80:4x3 | Pause High Bar Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:2x2 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:4x4 85:2x3 | Close-grip Bench Press@bench0.8 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:2x2 | Stiff-leg Deadlift@deadlift0.65 : 60:1x5 72.5:1x4 80:2x3 | Overhead Press : 60:1x6 70:1x5 80:1x4 90:1x3 95:1x2 | Chin-ups : D:5x7 | Skullcrusher : D:5x6
11.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:1x3 90:2x2 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:1x2 85:2x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:1x2 85:2x2 | Deficit Deadlift@deadlift0.8 : 60:1x5 72.5:1x4 80:4x3 | Overhead Press : 60:1x6 70:1x5 80:1x4 90:1x3 95:1x2 | Shrugs : D:4x8
11.3 Squat : 60:1x5 72.5:1x4 80:4x4 | Bench Press : 60:1x5 72.5:1x4 80:1x4 80:1x3 80:1x4 80:1x3 | Deadlift : 60:1x4 72.5:1x3 80:1x3 85:1x2 80:1x3 85:1x2 | Block Pull@deadlift1.1 : 72.5:1x4 80:1x3 85:1x2 80:1x3 85:1x2 | One-arm Dumbbell Row : D:5x6 | Triceps Pushdown : D:5x6
12.1 Squat : 60:1x4 72.5:1x3 82.5:1x3 87.5:1x2 92.5:1x2 97.5:1x2 100:1x1 | Bench Press : 60:1x4 72.5:1x3 82.5:1x3 87.5:1x2 92.5:1x2 97.5:1x2 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x4 | Stiff-leg Deadlift@deadlift0.65 : 60:1x5 70:1x5 75:2x5 | Overhead Press : 60:1x6 70:1x5 80:3x4 | Chin-ups : D:5x7 | Skullcrusher : D:4x5
12.2 Hanging Band Squat@squat0.75 : 60:1x4 70:1x3 75:3x6 | Board Press@bench1.1 : 60:1x4 70:1x3 75:3x3 | Feet-up Bench Press@bench : 60:1x4 70:1x3 75:3x3 | Deficit Deadlift@deadlift0.8 : 60:1x4 70:1x3 75:4x5 | Overhead Press : 60:1x6 70:1x5 80:3x4 | Shrugs : D:4x8 | Triceps Pushdown : D:4x5
12.3 Squat : 60:1x4 72.5:1x3 80:4x3 | Bench Press : 60:1x4 72.5:1x3 82.5:1x3 87.5:1x2 92.5:1x2 97.5:1x2 | Deadlift : 60:1x3 72.5:1x3 80:1x2 85:1x2 90:2x2 | One-arm Dumbbell Row : D:5x5
13.1 Squat : 60:1x5 72.5:1x4 80:4x3 | Pause High Bar Squat@squat0.75 : 60:1x5 70:1x4 75:4x4 | Board Press@bench1.1 : 60:1x4 72.5:1x3 80:3x2 | Feet-up Bench Press@bench : 60:1x4 72.5:1x3 80:3x2 | Overhead Press : 60:1x6 70:1x5 80:1x4 85:1x3 90:1x2 | Chin-ups : D:5x7 | Skullcrusher : D:3x6
13.2 Hanging Band Squat@squat0.75 : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Slingshot Bench Press@bench1.1 : 60:1x4 72.5:1x3 80:4x3 85:1x3 | Close-grip Bench Press@bench0.8 : 60:1x4 70:1x3 75:4x5 | Deficit Deadlift@deadlift0.8 : 60:1x4 72.5:1x4 80:4x3 | Overhead Press : 60:1x6 70:1x5 80:1x4 85:1x3 90:1x2 | Shrugs : D:4x8
13.3 Squat : 60:1x5 72.5:1x4 80:1x3 85:3x3 | Bench Press : 60:1x5 72.5:1x4 80:1x3 85:2x3 | Deadlift : 60:1x4 72.5:1x3 80:1x3 85:2x2 | Block Pull@deadlift1.1 : 72.5:1x3 80:1x3 85:3x2 | One-arm Dumbbell Row : D:5x6 | Triceps Pushdown : D:3x6
14.1 Squat : 60:1x5 70:1x4 75:1x3 80:1x2 85:1x1 87.5:1x1 | Bench Press : 65:1x5 70:1x4 75:1x3 80:1x2 85:1x1 87.5:1x1 | Deadlift : 60:1x3 70:1x3 75:1x2 80:1x1 | Barbell Row : D:5x2
14.2 Squat : 60:1x4 72.5:1x3 80:1x2 85:1x2 87.5:1x2 90:1x1 | Deadlift : 60:1x3 75:1x2 80:1x1 85:1x1 90:1x1 | Slingshot Bench Press@bench1.1 : 60:1x5 65:1x4 72.5:1x3 77.5:1x3 82.5:1x2 87.5:1x1 | Overhead Press : 60:1x5 70:1x4 75:1x3 80:2x2
14.3 Squat : 60:1x4 70:1x3 75:1x3 80:1x2 85:1x1 | Bench Press : 60:1x5 70:1x4 75:1x3 80:1x2 85:1x1 | Deficit Deadlift@deadlift0.8 : 60:1x5 70:1x4 75:1x3 80:1x2 85:1x1 | One-arm Dumbbell Row : D:5x3
15.1 {Lahko pred testom} Squat : 60:1x3 67.5:1x3 72.5:1x3 77.5:1x2 82.5:1x1 | Bench Press : 60:1x3 67.5:1x3 72.5:1x3 77.5:1x2 82.5:1x1 | Deadlift : 60:1x3 65:1x3 70:1x3 75:1x2 80:1x1
15.2 {Test: počep + bench} Squat : T100/105/108 | Bench Press : T100/105/108
15.3 {Test: mrtvi dvig} Deadlift : T100/105/108
`, { tm: 0.95, warm: false, notes: NOR_NOTES });

// Juggernaut Method 2.0 (Chad Wesley Smith): four waves (10s, 8s, 5s, 3s) of
// accumulation, intensification, realization and deload; the realization AMAP
// raises the training max for the next wave.
const JUGG = P('juggernaut', 'power', 'Juggernaut Method', 4, 17, 'Chad Wesley Smith · Juggernaut Method 2.0',
  'Štirje dnevi, en glavni dvig na dan (bench, počep, OHP, mrtvi). Štirje valovi po 4 tedne — 10, 8, 5 in 3 ponovitve; AMAP v realizaciji dvigne trening maks (90 % 1RM) za naslednji val. Pomožne vaje po izbiri. Na koncu test 1RM.', `
1.1 {Bench · 10s · akumulacija} Bench Press : 60:4x10 60:1xA
1.2 {Počep · 10s · akumulacija} Squat : 60:4x10 60:1xA
1.3 {OHP · 10s · akumulacija} Overhead Press : 60:4x10 60:1xA
1.4 {Mrtvi dvig · 10s · akumulacija} Deadlift : 60:4x10 60:1xA
2.1 {Bench · 10s · intenzifikacija} Bench Press : 55:1x5 62.5:1x5 67.5:1x10 67.5:1xA
2.2 {Počep · 10s · intenzifikacija} Squat : 55:1x5 62.5:1x5 67.5:1x10 67.5:1xA
2.3 {OHP · 10s · intenzifikacija} Overhead Press : 55:1x5 62.5:1x5 67.5:1x10 67.5:1xA
2.4 {Mrtvi dvig · 10s · intenzifikacija} Deadlift : 55:1x5 62.5:1x5 67.5:1x10 67.5:1xA
3.1 {Bench · 10s · realizacija} Bench Press : 50:1x5 60:1x3 70:1x1 75:1xA[+10:1.25]
3.2 {Počep · 10s · realizacija} Squat : 50:1x5 60:1x3 70:1x1 75:1xA[+10:2.5]
3.3 {OHP · 10s · realizacija} Overhead Press : 50:1x5 60:1x3 70:1x1 75:1xA[+10:1.25]
3.4 {Mrtvi dvig · 10s · realizacija} Deadlift : 50:1x5 60:1x3 70:1x1 75:1xA[+10:2.5]
4.1 {Bench · 10s · razbremenitev} Bench Press : 40:1x5 50:1x5 60:1x5
4.2 {Počep · 10s · razbremenitev} Squat : 40:1x5 50:1x5 60:1x5
4.3 {OHP · 10s · razbremenitev} Overhead Press : 40:1x5 50:1x5 60:1x5
4.4 {Mrtvi dvig · 10s · razbremenitev} Deadlift : 40:1x5 50:1x5 60:1x5
5.1 {Bench · 8s · akumulacija} Bench Press : 65:4x8 65:1xA
5.2 {Počep · 8s · akumulacija} Squat : 65:4x8 65:1xA
5.3 {OHP · 8s · akumulacija} Overhead Press : 65:4x8 65:1xA
5.4 {Mrtvi dvig · 8s · akumulacija} Deadlift : 65:4x8 65:1xA
6.1 {Bench · 8s · intenzifikacija} Bench Press : 60:1x3 67.5:1x3 72.5:1x8 72.5:1xA
6.2 {Počep · 8s · intenzifikacija} Squat : 60:1x3 67.5:1x3 72.5:1x8 72.5:1xA
6.3 {OHP · 8s · intenzifikacija} Overhead Press : 60:1x3 67.5:1x3 72.5:1x8 72.5:1xA
6.4 {Mrtvi dvig · 8s · intenzifikacija} Deadlift : 60:1x3 67.5:1x3 72.5:1x8 72.5:1xA
7.1 {Bench · 8s · realizacija} Bench Press : 50:1x5 60:1x3 70:1x2 75:1x1 80:1xA[+8:1.25]
7.2 {Počep · 8s · realizacija} Squat : 50:1x5 60:1x3 70:1x2 75:1x1 80:1xA[+8:2.5]
7.3 {OHP · 8s · realizacija} Overhead Press : 50:1x5 60:1x3 70:1x2 75:1x1 80:1xA[+8:1.25]
7.4 {Mrtvi dvig · 8s · realizacija} Deadlift : 50:1x5 60:1x3 70:1x2 75:1x1 80:1xA[+8:2.5]
8.1 {Bench · 8s · razbremenitev} Bench Press : 40:1x5 50:1x5 60:1x5
8.2 {Počep · 8s · razbremenitev} Squat : 40:1x5 50:1x5 60:1x5
8.3 {OHP · 8s · razbremenitev} Overhead Press : 40:1x5 50:1x5 60:1x5
8.4 {Mrtvi dvig · 8s · razbremenitev} Deadlift : 40:1x5 50:1x5 60:1x5
9.1 {Bench · 5s · akumulacija} Bench Press : 70:5x5 70:1xA
9.2 {Počep · 5s · akumulacija} Squat : 70:5x5 70:1xA
9.3 {OHP · 5s · akumulacija} Overhead Press : 70:5x5 70:1xA
9.4 {Mrtvi dvig · 5s · akumulacija} Deadlift : 70:5x5 70:1xA
10.1 {Bench · 5s · intenzifikacija} Bench Press : 65:1x2 72.5:1x2 77.5:1x5 77.5:1xA
10.2 {Počep · 5s · intenzifikacija} Squat : 65:1x2 72.5:1x2 77.5:1x5 77.5:1xA
10.3 {OHP · 5s · intenzifikacija} Overhead Press : 65:1x2 72.5:1x2 77.5:1x5 77.5:1xA
10.4 {Mrtvi dvig · 5s · intenzifikacija} Deadlift : 65:1x2 72.5:1x2 77.5:1x5 77.5:1xA
11.1 {Bench · 5s · realizacija} Bench Press : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1xA[+5:1.25]
11.2 {Počep · 5s · realizacija} Squat : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1xA[+5:2.5]
11.3 {OHP · 5s · realizacija} Overhead Press : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1xA[+5:1.25]
11.4 {Mrtvi dvig · 5s · realizacija} Deadlift : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1xA[+5:2.5]
12.1 {Bench · 5s · razbremenitev} Bench Press : 40:1x5 50:1x5 60:1x5
12.2 {Počep · 5s · razbremenitev} Squat : 40:1x5 50:1x5 60:1x5
12.3 {OHP · 5s · razbremenitev} Overhead Press : 40:1x5 50:1x5 60:1x5
12.4 {Mrtvi dvig · 5s · razbremenitev} Deadlift : 40:1x5 50:1x5 60:1x5
13.1 {Bench · 3s · akumulacija} Bench Press : 75:6x3 75:1xA
13.2 {Počep · 3s · akumulacija} Squat : 75:6x3 75:1xA
13.3 {OHP · 3s · akumulacija} Overhead Press : 75:6x3 75:1xA
13.4 {Mrtvi dvig · 3s · akumulacija} Deadlift : 75:6x3 75:1xA
14.1 {Bench · 3s · intenzifikacija} Bench Press : 70:1x1 77.5:1x1 82.5:2x3 82.5:1xA
14.2 {Počep · 3s · intenzifikacija} Squat : 70:1x1 77.5:1x1 82.5:2x3 82.5:1xA
14.3 {OHP · 3s · intenzifikacija} Overhead Press : 70:1x1 77.5:1x1 82.5:2x3 82.5:1xA
14.4 {Mrtvi dvig · 3s · intenzifikacija} Deadlift : 70:1x1 77.5:1x1 82.5:2x3 82.5:1xA
15.1 {Bench · 3s · realizacija} Bench Press : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1x1 90:1xA[+3:1.25]
15.2 {Počep · 3s · realizacija} Squat : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1x1 90:1xA[+3:2.5]
15.3 {OHP · 3s · realizacija} Overhead Press : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1x1 90:1xA[+3:1.25]
15.4 {Mrtvi dvig · 3s · realizacija} Deadlift : 50:1x5 60:1x3 70:1x2 75:1x1 80:1x1 85:1x1 90:1xA[+3:2.5]
16.1 {Bench · 3s · razbremenitev} Bench Press : 40:1x5 50:1x5 60:1x5
16.2 {Počep · 3s · razbremenitev} Squat : 40:1x5 50:1x5 60:1x5
16.3 {OHP · 3s · razbremenitev} Overhead Press : 40:1x5 50:1x5 60:1x5
16.4 {Mrtvi dvig · 3s · razbremenitev} Deadlift : 40:1x5 50:1x5 60:1x5
`, { tm: 0.9, notes: { '1.1': 'Serije 1–3 ponovitve pred odpovedjo; zadnja (AMAP) do tehnične odpovedi.' } });

// 5/3/1 Building the Monolith (Jim Wendler): 6 weeks, training max 85 %, raised
// after week 3 (+2,5 kg bench/OHP, +5 kg squat/deadlift).
const MONOLITH = P('monolith', 'full', '5/3/1 Building the Monolith', 3, 7, 'Jim Wendler · 5/3/1 Building the Monolith',
  'Šest tednov za maso in moč: počep 2× na teden (v petek še serija 20 ponovitev), veliko serij po 5, OHP 10–15 × 5, 100–200 dipov, zgibi, face pull, veslanje. Trening maks 85 %, po 3. tednu višji. Kardio dnevi po želji. Na koncu test 1RM. Sledi izdaji v kg; druge izdaje imajo v 2. in 5. tednu ob petkih počep pri 65/75/85 % in drugačno zadnjo serijo pri OHP.', `
1.1 {Počep + OHP} Squat : 70:1x5 80:1x5 90:5x5 | Overhead Press : 70:1x5 80:1x5 90:1x5 70:1xA | Chin-ups : BW:10x10 | Face Pull : F:4x25 | Dips : BW:5x20
1.2 {Mrtvi + bench} Deadlift : 70:1x5 80:1x5 90:3x5 | Bench Press : 70:1x5 80:1x5 90:5x5 | One-arm Dumbbell Row : D:5x10-20 | Dumbbell Curl : F:5x20
1.3 {OHP + počep} Overhead Press : 70:10x5 | Chin-ups : D:5x5 | Face Pull : F:4x25 | Shrugs : F:4x25 | Squat : 70:1x5 80:1x5 90:1x5 45:1x20
2.1 {Počep + OHP} Squat : 65:1x5 75:1x5 85:5x5 | Overhead Press : 65:1x5 75:1x5 85:1x5 70:1xA | Chin-ups : BW:10x10 | Face Pull : F:4x25 | Dips : BW:6x20
2.2 {Mrtvi + bench} Deadlift : 65:1x5 75:1x5 85:3x5 | Bench Press : 65:1x5 75:1x5 85:5x5 | One-arm Dumbbell Row : D:5x10-20 | Dumbbell Curl : F:5x20
2.3 {OHP + počep} Overhead Press : 50:10x5 | Chin-ups : D:5x5 | Face Pull : F:4x25 | Shrugs : F:4x25 | Squat : 70:1x5 80:1x5 90:1x5 55:1x20
3.1 {Počep + OHP} Squat : 75:1x5 85:1x5 95:5x5 | Overhead Press : 75:1x5 85:1x5 95:1x5 70:1xA | Chin-ups : BW:10x10 | Face Pull : F:4x25 | Dips : BW:7x20
3.2 {Mrtvi + bench} Deadlift : 75:1x5 85:1x5 95:3x5 | Bench Press : 75:1x5 85:1x5 95:5x5 | One-arm Dumbbell Row : D:5x10-20 | Dumbbell Curl : F:5x20
3.3 {OHP + počep} Overhead Press : 75:10x5 | Chin-ups : D:5x5 | Face Pull : F:4x25 | Shrugs : F:4x25 | Squat : 75:1x5 85:1x5 95:1x5 55:1x20
4.1 {Počep + OHP} Squat : 70m5:1x5 80m5:1x5 90m5:5x5 | Overhead Press : 70m2.5:1x5 80m2.5:1x5 90m2.5:1x5 70m2.5:1xA | Chin-ups : BW:10x10 | Face Pull : F:4x25 | Dips : BW:8x20
4.2 {Mrtvi + bench} Deadlift : 70m5:1x5 80m5:1x5 90m5:3x5 | Bench Press : 70m2.5:1x5 80m2.5:1x5 90m2.5:5x5 | One-arm Dumbbell Row : D:5x10-20 | Dumbbell Curl : F:5x20
4.3 {OHP + počep} Overhead Press : 60m2.5:12x5 | Chin-ups : D:5x5 | Face Pull : F:4x25 | Shrugs : F:4x25 | Squat : 70m5:1x5 80m5:1x5 90m5:1x5 50m5:1x20
5.1 {Počep + OHP} Squat : 65m5:1x5 75m5:1x5 85m5:5x5 | Overhead Press : 65m2.5:1x5 75m2.5:1x5 85m2.5:1x5 70m2.5:1xA | Chin-ups : BW:10x10 | Face Pull : F:4x25 | Dips : BW:9x20
5.2 {Mrtvi + bench} Deadlift : 65m5:1x5 75m5:1x5 85m5:3x5 | Bench Press : 65m2.5:1x5 75m2.5:1x5 85m2.5:5x5 | One-arm Dumbbell Row : D:5x10-20 | Dumbbell Curl : F:5x20
5.3 {OHP + počep} Overhead Press : 65m2.5:15x5 | Chin-ups : D:5x5 | Face Pull : F:4x25 | Shrugs : F:4x25 | Squat : 70m5:1x5 80m5:1x5 90m5:1x5 65m5:1x20
6.1 {Počep + OHP} Squat : 75m5:1x5 85m5:1x5 95m5:5x5 | Overhead Press : 75m2.5:1x5 85m2.5:1x5 95m2.5:1x5 70m2.5:1xA | Chin-ups : BW:10x10 | Face Pull : F:4x25 | Dips : BW:10x20
6.2 {Mrtvi + bench} Deadlift : 75m5:1x5 85m5:1x5 95m5:3x5 | Bench Press : 75m2.5:1x5 85m2.5:1x5 95m2.5:5x5 | One-arm Dumbbell Row : D:5x10-20 | Dumbbell Curl : F:5x20
6.3 {OHP + počep} Overhead Press : 75m2.5:12x5 | Chin-ups : D:5x5 | Face Pull : F:4x25 | Shrugs : F:4x25 | Squat : 75m5:1x5 85m5:1x5 95m5:1x5 70m5:1x20
`, { tm: 0.85, notes: {
  'Chin-ups': 'Skupaj 100 ponovitev v poljubno serijah (5.3: 5 × 5 z utežjo, če gre).',
  'Dips': 'Skupno število ponovitev v poljubno serijah — vsak teden +20.',
  'Face Pull': 'Skupaj 100 ponovitev.', 'Shrugs': 'Skupaj 100 ponovitev.', 'Dumbbell Curl': 'Skupaj 100 ponovitev.',
  '1.3': 'Zadnja serija počepa: 20 ponovitev brez odlaganja (widowmaker).'
} });

// Madcow 5×5 (intermediate): ramped 5×5 on Monday, light Wednesday, Friday 1×3
// above Monday's top set and a back-off 8; +2,5 % a week. Week 1's top set of 5
// is ~93 % of the 5RM, so the old best comes back in week 4 and new ones follow.
const MADCOW = P('madcow', 'full', 'Madcow 5×5', 3, 9, 'Bill Starr / Madcow · 5x5 Intermediate',
  'Trije dnevi, počep vsak dan: ponedeljek 5 serij po 5 s stopnjevanjem do zgornje serije, sreda lahko (OHP, mrtvi), petek 1 × 3 nad ponedeljkom in 1 × 8. Vsak teden +2,5 %. Ko dvakrat zapored ne gre, 5–10 % nazaj. Na koncu test 1RM. Izhodiščni 5RM je preračunan iz 1RM, zato je začetek lažji kot s pravim 5RM.', `
1.1 {Pon · volumen 5×5} Squat : 39.6:1x5 49.6:1x5 59.5:1x5 69.4:1x5 79.3:1x5 | Bench Press : 39.6:1x5 49.6:1x5 59.5:1x5 69.4:1x5 79.3:1x5 | Barbell Row@bench0.9 : 39.6:1x5 49.6:1x5 59.5:1x5 69.4:1x5 79.3:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
1.2 {Sre · lahko} Squat : 39.6:1x5 49.5:1x5 59.5:1x5 69.4:1x5 | Overhead Press : 39.6:1x5 52.9:1x5 66.1:1x5 79.3:1x5 | Deadlift : 39.6:1x5 52.9:1x5 66.1:1x5 79.3:1x5 | Crunch : D:3x10
1.3 {Pet · intenzivnost 1×3} Squat : 39.6:1x5 49.6:1x5 59.5:1x5 69.4:1x5 81.3:1x3 61.5:1x8 | Bench Press : 39.6:1x5 49.6:1x5 59.5:1x5 69.4:1x5 81.3:1x3 61.5:1x8 | Barbell Row@bench0.9 : 39.6:1x5 49.6:1x5 59.5:1x5 69.4:1x5 81.3:1x3 61.5:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
2.1 {Pon · volumen 5×5} Squat : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 81.3:1x5 | Bench Press : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 81.3:1x5 | Barbell Row@bench0.9 : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 81.3:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
2.2 {Sre · lahko} Squat : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 | Overhead Press : 40.6:1x5 54.2:1x5 67.7:1x5 81.3:1x5 | Deadlift : 40.6:1x5 54.2:1x5 67.7:1x5 81.3:1x5 | Crunch : D:3x10
2.3 {Pet · intenzivnost 1×3} Squat : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 83.3:1x3 63:1x8 | Bench Press : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 83.3:1x3 63:1x8 | Barbell Row@bench0.9 : 40.6:1x5 50.8:1x5 61:1x5 71.1:1x5 83.3:1x3 63:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
3.1 {Pon · volumen 5×5} Squat : 41.7:1x5 52.1:1x5 62.5:1x5 72.9:1x5 83.3:1x5 | Bench Press : 41.7:1x5 52.1:1x5 62.5:1x5 72.9:1x5 83.3:1x5 | Barbell Row@bench0.9 : 41.7:1x5 52.1:1x5 62.5:1x5 72.9:1x5 83.3:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
3.2 {Sre · lahko} Squat : 41.6:1x5 52.1:1x5 62.5:1x5 72.9:1x5 | Overhead Press : 41.7:1x5 55.6:1x5 69.4:1x5 83.3:1x5 | Deadlift : 41.7:1x5 55.6:1x5 69.4:1x5 83.3:1x5 | Crunch : D:3x10
3.3 {Pet · intenzivnost 1×3} Squat : 41.7:1x5 52.1:1x5 62.5:1x5 72.9:1x5 85.4:1x3 64.6:1x8 | Bench Press : 41.7:1x5 52.1:1x5 62.5:1x5 72.9:1x5 85.4:1x3 64.6:1x8 | Barbell Row@bench0.9 : 41.7:1x5 52.1:1x5 62.5:1x5 72.9:1x5 85.4:1x3 64.6:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
4.1 {Pon · volumen 5×5} Squat : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 85.4:1x5 | Bench Press : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 85.4:1x5 | Barbell Row@bench0.9 : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 85.4:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
4.2 {Sre · lahko} Squat : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 | Overhead Press : 42.7:1x5 57:1x5 71.1:1x5 85.4:1x5 | Deadlift : 42.7:1x5 57:1x5 71.1:1x5 85.4:1x5 | Crunch : D:3x10
4.3 {Pet · intenzivnost 1×3} Squat : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 87.5:1x3 66.2:1x8 | Bench Press : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 87.5:1x3 66.2:1x8 | Barbell Row@bench0.9 : 42.7:1x5 53.4:1x5 64:1x5 74.7:1x5 87.5:1x3 66.2:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
5.1 {Pon · volumen 5×5} Squat : 43.8:1x5 54.7:1x5 65.6:1x5 76.6:1x5 87.5:1x5 | Bench Press : 43.8:1x5 54.7:1x5 65.6:1x5 76.6:1x5 87.5:1x5 | Barbell Row@bench0.9 : 43.8:1x5 54.7:1x5 65.6:1x5 76.6:1x5 87.5:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
5.2 {Sre · lahko} Squat : 43.7:1x5 54.7:1x5 65.6:1x5 76.6:1x5 | Overhead Press : 43.8:1x5 58.4:1x5 72.9:1x5 87.5:1x5 | Deadlift : 43.8:1x5 58.4:1x5 72.9:1x5 87.5:1x5 | Crunch : D:3x10
5.3 {Pet · intenzivnost 1×3} Squat : 43.8:1x5 54.7:1x5 65.6:1x5 76.6:1x5 89.7:1x3 67.8:1x8 | Bench Press : 43.8:1x5 54.7:1x5 65.6:1x5 76.6:1x5 89.7:1x3 67.8:1x8 | Barbell Row@bench0.9 : 43.8:1x5 54.7:1x5 65.6:1x5 76.6:1x5 89.7:1x3 67.8:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
6.1 {Pon · volumen 5×5} Squat : 44.9:1x5 56.1:1x5 67.3:1x5 78.5:1x5 89.7:1x5 | Bench Press : 44.9:1x5 56.1:1x5 67.3:1x5 78.5:1x5 89.7:1x5 | Barbell Row@bench0.9 : 44.9:1x5 56.1:1x5 67.3:1x5 78.5:1x5 89.7:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
6.2 {Sre · lahko} Squat : 44.8:1x5 56.1:1x5 67.3:1x5 78.5:1x5 | Overhead Press : 44.9:1x5 59.8:1x5 74.7:1x5 89.7:1x5 | Deadlift : 44.9:1x5 59.8:1x5 74.7:1x5 89.7:1x5 | Crunch : D:3x10
6.3 {Pet · intenzivnost 1×3} Squat : 44.9:1x5 56.1:1x5 67.3:1x5 78.5:1x5 92:1x3 69.5:1x8 | Bench Press : 44.9:1x5 56.1:1x5 67.3:1x5 78.5:1x5 92:1x3 69.5:1x8 | Barbell Row@bench0.9 : 44.9:1x5 56.1:1x5 67.3:1x5 78.5:1x5 92:1x3 69.5:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
7.1 {Pon · volumen 5×5} Squat : 46:1x5 57.5:1x5 69:1x5 80.5:1x5 92:1x5 | Bench Press : 46:1x5 57.5:1x5 69:1x5 80.5:1x5 92:1x5 | Barbell Row@bench0.9 : 46:1x5 57.5:1x5 69:1x5 80.5:1x5 92:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
7.2 {Sre · lahko} Squat : 45.9:1x5 57.5:1x5 69:1x5 80.5:1x5 | Overhead Press : 46:1x5 61.3:1x5 76.6:1x5 92:1x5 | Deadlift : 46:1x5 61.3:1x5 76.6:1x5 92:1x5 | Crunch : D:3x10
7.3 {Pet · intenzivnost 1×3} Squat : 46:1x5 57.5:1x5 69:1x5 80.5:1x5 94.3:1x3 71.3:1x8 | Bench Press : 46:1x5 57.5:1x5 69:1x5 80.5:1x5 94.3:1x3 71.3:1x8 | Barbell Row@bench0.9 : 46:1x5 57.5:1x5 69:1x5 80.5:1x5 94.3:1x3 71.3:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
8.1 {Pon · volumen 5×5} Squat : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 94.3:1x5 | Bench Press : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 94.3:1x5 | Barbell Row@bench0.9 : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 94.3:1x5 | Back Extension : D:2x10 | Crunch : D:4x10
8.2 {Sre · lahko} Squat : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 | Overhead Press : 47.1:1x5 62.9:1x5 78.5:1x5 94.3:1x5 | Deadlift : 47.1:1x5 62.9:1x5 78.5:1x5 94.3:1x5 | Crunch : D:3x10
8.3 {Pet · intenzivnost 1×3} Squat : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 96.6:1x3 73.1:1x8 | Bench Press : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 96.6:1x3 73.1:1x8 | Barbell Row@bench0.9 : 47.1:1x5 58.9:1x5 70.7:1x5 82.5:1x5 96.6:1x3 73.1:1x8 | Dips : D:3x5-8 | Barbell Curl : D:3x8 | Skullcrusher : D:3x8
`, { notes: { '1.1': 'Teže stopnjujejo do zgornje serije; vsak teden +2,5 %. Ko dvakrat zapored ne gre, nadaljuj 5–10 % lažje.' } });

// RTS Generalized Intermediate (Mike Tuchscherer): RPE top set, then a load drop
// (fatigue %) or repeats of the same weight until the RPE climbs back. Variants
// load from the lift's max by the spreadsheet's example 1RMs.
const RTS = P('rtsgi', 'power', 'RTS General Intermediate', 4, 9, 'Reactive Training Systems · Generalized Intermediate Program',
  'Štirje dnevi (zadnji štirje tedni trije), veliko različic počepa, bencha in mrtvega. Vsaka vaja ima zgornjo serijo na RPE, nato padec teže (load drop) ali ponovitve iste teže, dokler ni spet ciljni RPE. Teže iz RPE tabele so ocena. Na koncu singli in test 1RM.', `
1.1 Squat : RPE9:1x4 | Bench Press : RPE9:1x4 | 3-count Pause Bench Press@bench0.9 : RPE9:1x5
1.2 Deadlift : RPE9:1x4 | Close-grip Bench Press@bench0.88! : RPE9:1x4 | Front Squat@squat0.67 : RPE9:1x6
1.3 Squat : RPE9:1x4 | Touch and Go Bench@bench1.05! : RPE10:1x6 | Push Press@ohp1.28 : RPE9:1x6
1.4 Opposite-stance Deadlift@deadlift0.86! : RPE9:1x5 | Close-grip Bench Press@bench0.88! : RPE9:1x6 | Snatch-grip Stiff-leg Deadlift@deadlift0.62 : RPE9:1x6
2.1 Squat : RPE9:1x5 | Bench Press : RPE9:1x5 RPE9-5:2x5 | Pause Bench Press@bench0.96 : RPE9:1x4
2.2 Deadlift : RPE9:1x5 RPE9-5:2x5 | Floor Press@bench0.92! : RPE9:1x3 | Tempo Squat@squat0.62 : RPE9:1x7
2.3 Squat : RPE9:1x4 | Touch and Go Bench@bench1.05! : RPE9:1x5 RPE9-5:2x5 | Overhead Press : RPE9:1x7
2.4 Tempo Deadlift@deadlift0.74! : RPE9:1x4 RPE9-5:2x4 | JM Press@bench0.35 : RPE9:1x7 RPE9-5:2x7 | One-arm Dumbbell Row : F:3x7
3.1 Squat : RPE9:1x3 RPE9-7.5:3x3 | Overhead Press : RPE9:1x3 RPE9-7:3x3 | Dumbbell Shoulder Press : F:4x8
3.2 Deadlift : RPE9:1x3 RPE9-7:3x3 | Overhead Press : RPE9:1x4 RPE9-7:3x4 | Front Squat@squat0.67 : RPE9:1x5 RPE9-7:3x5
3.3 Pin Squat@squat0.7! : RPE9:1x5 RPE9-7:3x5 | Touch and Go Bench@bench1.05! : RPE10:1x8 RPE10-7:3x8 | Push Press@ohp1.28 : RPE9:1x5 RPE9-7:3x5
3.4 Opposite-stance Deadlift@deadlift0.86! : RPE9:1x5 RPE9-7:3x5 | Close-grip Bench Press@bench0.88! : RPE9:1x5 RPE9-7:3x5 | Snatch-grip Stiff-leg Deadlift@deadlift0.62 : RPE9:1x5 RPE9-7:3x5
4.1 Squat : RPE9.5:1x4 RPE9.5-5:2x4 | Bench Press : RPE9:1x4 RPE9-5:2x4 | Pause Overhead Press@ohp0.94 : RPE9:1x3 RPE9-5:2x3
4.2 Deadlift : RPE9:1x4 RPE9-5:2x4 | Pin Press@bench0.96! : RPE9:1x2 RPE9-5:2x2 | Tempo Squat@squat0.62 : RPE9:1x6 RPE9-5:2x6
4.3 Squat : RPE9.5:1x3 RPE9.5-5:2x3 | Touch and Go Bench@bench1.05! : RPE9:1x4 RPE9-5:2x4 | Overhead Press : RPE9:1x6 RPE9-5:2x6
4.4 Tempo Deadlift@deadlift0.74! : RPE9:1x5 RPE9-5:2x5 | JM Press@bench0.35 : RPE9:1x6 RPE9-5:2x6 | One-arm Dumbbell Row : F:3x6
5.1 Squat : RPE9:1x3 RPE9-5:2x3 | Touch and Go Bench@bench1.05! : RPE10:1x7 RPE10-5:2x7 | Close-grip Bench Press@bench0.88 : RPE8:1x5 =:2x5
5.2 Deadlift : RPE9:1x3 RPE9-5:2x3 | Dips : F:3x3 | Overhead Press : RPE8:1x5 =:2x5 | Lat Pulldown : F:3x5
5.3 Bench Press : RPE9:1x3 RPE9-5:2x3 | Close-grip Floor Press@bench0.95 : RPE8:1x8 =:2x8 | Pendlay Row : F:3x10 | Power Clean : F:3x3
5.4 Pause Squat@squat0.86! : RPE9:1x4 RPE9-7:3x4 | Close-grip Floor Press@bench0.95! : RPE9:1x5 RPE9-7:3x5 | Snatch-grip Stiff-leg Deadlift@deadlift0.62 : RPE8:1x5 =:3x5
6.1 Squat : RPE9:1x4 RPE9-5:2x4 | Push-ups : F:3x3 | Close-grip Floor Press@bench0.95! : RPE8:1x6 =:2x6 | Pendlay Row : F:3x10
6.2 Bench Press : RPE9:1x4 RPE9-7:3x4 | Deadlift : RPE9:1x4 RPE9-7:3x4 | Overhead Press : RPE8:1x6 =:3x6 | Tempo Squat@squat0.62! : RPE8:1x6 =:3x6
6.3 Squat : RPE9:1x2 RPE9-7:3x2 | Pause Bench Press@bench0.96! : RPE9:1x2 RPE9-7:3x2 | Pendlay Row : F:3x6
7.1 Squat : RPE9:1x2 RPE9-5:2x2 | Touch and Go Bench@bench1.05! : RPE10:1x6 RPE10-5:2x6 | Close-grip Floor Press@bench0.95 : RPE8:1x4 =:2x4
7.2 Bench Press : RPE9:1x2 RPE9-5:2x2 | Deadlift : RPE9:1x2 RPE9-5:2x2 | Overhead Press : RPE8:1x4 =:2x4 | Front Squat@squat0.67! : RPE8:1x4 =:2x4
7.3 Pause Squat@squat0.86! : RPE9:1x3 RPE9-5:2x3 | Chest Pin Press@bench0.93! : RPE9:1x3 RPE9-5:2x3 | Good Morning : F:2x10
8.1 Squat : RPE9:1x3 RPE9-5:2x3 | Touch and Go Bench@bench1.05! : RPE9:1x2 RPE9-5:2x2 | Close-grip Floor Press@bench0.95 : RPE8:1x5 =:2x5
8.2 Bench Press : RPE9.5:1x3 RPE9.5-5:2x3 | Deadlift : RPE9:1x3 RPE9-5:2x3 | Dumbbell Shoulder Press : F:3x5 | Leg Press : F:3x5
8.3 Squat : RPE9:1x2 RPE9-5:2x2 | Pause Bench Press@bench0.96! : RPE9:1x2 RPE9-5:2x2 | Lat Pulldown : F:3x5
9.1 {Singli RPE 9} Squat : RPE9:1x1 | Bench Press : RPE9:1x1 | Deadlift : RPE9:1x1
9.2 {Singli RPE 7} Squat : RPE7:1x1 | Bench Press : RPE7:1x1 | Deadlift : RPE7:1x1
9.3 {Test 1RM} Squat : T | Bench Press : T | Deadlift : T
`, { notes: {
  '1.1': 'Prvi teden: samo zgornja serija na RPE (pred njo ogrevanje do približno −10 % in −5 %), da se privadiš na RPE.',
  '2.1': 'Load drop: po zgornji seriji zmanjšaj težo za predpisani % in delaj serije z istimi ponovitvami, dokler spet ne dosežeš ciljnega RPE.',
  '5.1': 'Repeat: po zgornji seriji ponavljaj isto težo in ponovitve, dokler RPE ne zraste za približno 1.',
  'Opposite-stance Deadlift': 'Mrtvi v drugi drži kot tekmovalni (sumo ↔ klasični).',
  'Tempo Squat': 'Tempo 3-0-3: 3 s dol, brez pavze, 3 s gor.',
  'Tempo Deadlift': 'Tempo 3-0-0: 3 s spuščanja.',
  '3-count Pause Bench Press': 'Pavza 3 s na prsih.',
  'Pause Bench Press': 'Pavza 2 s na prsih.',
  'Pause Squat': 'Pavza 2 s spodaj.',
  'Pin Press': 'Iz zatičev na sredini giba.',
  'Chest Pin Press': 'Iz zatičev tik nad prsmi.',
  'Push-ups': 'Z dodatno težo (npr. ploščo na hrbtu), 3 ponovitve na RPE 9.',
  'Dips': 'Z dodatno težo, 3 ponovitve na RPE 9.'
} });

// PRs 15 Week (2022, 3× bench, conventional): RPE top sets with a starting %
// of the training max (the sheet's guide range / 1.03), back-offs ~6 % lower;
// three 5-week blocks, every fifth week lighter.
const PRS = P('prs15', 'power', 'PRs 15 tednov (3× bench)', 5, 16, 'PRs 15 Week Program 2022 · 3× bench, klasični mrtvi',
  'Pet dni: počep 2×, bench 3× (tekmovalni, ozek, Larsen), mrtvi 2× (klastri singlov in težki dan). Zgornje serije na RPE z začetno težo iz trening maksa, nato nazaj serije približno 6 % lažje. Trije bloki po 5 tednov, vsak peti teden lažji. Pomožne vaje z dvojno progresijo, na koncu test.', `
1.1 Squat : 75.1@5-6:1x5 70.6:1x5 66.4:3x5 | Larsen Press@bench : 55.4:1x8 58.9:1x8 62.7:1x8 | Cluster Deadlift@deadlift : 70.2:5x1 66:5x1 | Leg Press : D:3x12
1.2 Close-grip Bench Press@bench : 72.8@5:1x4 76.2@6:1x4 64.5:3x6 | Incline Dumbbell Press : D:3x12 | Barbell Row : D:4x8 | Lat Pulldown : D:4x12 | Lateral Raise : D:3x12 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
1.3 Pause Squat@squat : 66.5@3-4:1x4 70.6@4-5:1x4 | Squat : 58.8:2x7 | Reverse Lunge : D:2x12 | Barbell Row : D:4x12
1.4 Deadlift : 73.9@5:1x5 85@5-6:1x1 66.5:1x5 | Pause Deadlift@deadlift : 61.3:2x5 | Leg Curl : D:3x10-12 | Dumbbell Curl : D:3x12 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
1.5 Bench Press : 77.4@6.5:1x5 86.3@6:1x1 72.8:1x5 68.4:3x5 | Machine Chest Press : D:3x10 | Triceps Pushdown : D:3x12 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
2.1 Squat : 77.4@6-7:1x5 72.8:1x5 68.4:3x5 | Larsen Press@bench : 56.5:1x8 60.1:1x8 63.9:1x8 | Cluster Deadlift@deadlift : 72.2:5x1 67.9:5x1 | Leg Press : D:3x12
2.2 Close-grip Bench Press@bench : 73.9@5-6:1x4 77.5@6-7:1x4 65.6:3x6 | Incline Dumbbell Press : D:3x12 | Barbell Row : D:4x8 | Lat Pulldown : D:4x12 | Lateral Raise : D:3x12 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
2.3 Pause Squat@squat : 69.5@4-5:1x4 72.8@5-6:1x4 | Squat : 61.2:2x7 | Reverse Lunge : D:2x12 | Barbell Row : D:4x12
2.4 Deadlift : 76.2@6:1x5 86.3@6:1x1 68.6:1x5 | Pause Deadlift@deadlift : 63.2:2x5 | Leg Curl : D:3x10-12 | Dumbbell Curl : D:3x12 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
2.5 Bench Press : 78.6@7:1x5 86.3@6:1x1 73.9:1x5 69.5:3x5 | Machine Chest Press : D:3x10 | Triceps Pushdown : D:3x12 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
3.1 Squat : 79.9@7-8:1x5 75.1:1x5 70.6:3x5 | Larsen Press@bench : 57.6:1x8 61.3:1x8 65.2:1x8 | Cluster Deadlift@deadlift : 74.2:5x1 69.7:5x1 | Leg Press : D:3x12
3.2 Close-grip Bench Press@bench : 75.1@6:1x4 78.7@7:1x4 66.6:3x6 | Incline Dumbbell Press : D:3x12 | Barbell Row : D:4x8 | Lat Pulldown : D:4x12 | Lateral Raise : D:3x12 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
3.3 Pause Squat@squat : 71.6@5-6:1x4 75.1@6-7:1x4 | Squat : 63.6:2x7 | Reverse Lunge : D:2x12 | Barbell Row : D:4x12
3.4 Deadlift : 78.6@7:1x5 87.8@6.5:1x1 70.7:1x5 | Pause Deadlift@deadlift : 65.2:2x5 | Leg Curl : D:3x10-12 | Dumbbell Curl : D:3x12 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
3.5 Bench Press : 79.9@7.5:1x5 89.2@7:1x1 75.1:1x5 70.6:3x5 | Machine Chest Press : D:3x10 | Triceps Pushdown : D:3x12 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
4.1 Squat : 82.4@8-9:1x5 77.5:1x5 72.8:3x5 | Larsen Press@bench : 58.7:1x8 62.5:1x8 66.5:1x8 | Cluster Deadlift@deadlift : 76.2:5x1 71.6:5x1 | Leg Press : D:3x12
4.2 Close-grip Bench Press@bench : 76.2@6-7:1x4 79.9@7-8:1x4 67.6:3x6 | Incline Dumbbell Press : D:3x12 | Barbell Row : D:4x8 | Lat Pulldown : D:4x12 | Lateral Raise : D:3x12 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
4.3 Pause Squat@squat : 73.9@6-7:1x4 77.5@7-8:1x4 | Squat : 66.5:2x7 | Reverse Lunge : D:2x12 | Barbell Row : D:4x12
4.4 Deadlift : 81.1@8:1x5 89.2@7:1x1 73:1x5 | Pause Deadlift@deadlift : 67.2:2x5 | Leg Curl : D:3x10-12 | Dumbbell Curl : D:3x12 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
4.5 Bench Press : 81.1@8:1x5 89.2@7:1x1 76.2:1x5 71.7:3x5 | Machine Chest Press : D:3x10 | Triceps Pushdown : D:3x12 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
5.1 Squat : 74.2:1x4 69.7:1x4 63.7:3x4 | Larsen Press@bench : 55.2:1x7 58.7:1x7 62.5:1x7 | Cluster Deadlift@deadlift : 66.7:3x1 62.7:3x1 | Leg Press : D:2x12
5.2 Close-grip Bench Press@bench : 71.7:1x3 75.1:1x3 63.6:3x5 | Incline Dumbbell Press : D:2x12 | Barbell Row : D:3x8 | Lat Pulldown : D:3x12 | Lateral Raise : D:2x12
5.3 Pause Squat@squat : 66.5:1x3 69.7:1x3 | Squat : 59.9:2x6 | Reverse Lunge : D:1x12 | Barbell Row : D:3x12
5.4 Deadlift : 71:1x4 78:1x1 63.9:1x4 | Pause Deadlift@deadlift : 58.8:1x4 | Leg Curl : D:2x10-12 | Dumbbell Curl : D:2x12
5.5 Bench Press : 76.2:1x4 83.8:1x1 71.7:1x4 67.4:3x4 | Machine Chest Press : D:2x10 | Triceps Pushdown : D:2x12
6.1 Squat : 77.4@5-6:1x4 85@5-6:1x1 67.1:4x4 | Close-grip Larsen Press@bench : 55.9:1x7 59.5:1x7 63.3:1x7 | Cluster Deadlift@deadlift : 72.6:5x1 68.2:5x1 | Leg Press : D:3x10
6.2 Bench Press : 77.4@5:1x3 81.1@6:1x3 68.6:3x5 | Incline Dumbbell Press : D:3x10 | Barbell Row : D:4x7 | Lat Pulldown : D:4x10 | Lateral Raise : D:3x10 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
6.3 Squat : 73.9@3-4:1x3 77.4@4-5:1x3 | Pause Squat@squat : 59.6:2x6 | Reverse Lunge : D:2x10 | Barbell Row : D:4x10
6.4 Deadlift : 86.3@6:1x1 75.1@4-5:1x4 67.6:1x4 | Pause Deadlift@deadlift : 62.3:2x4 | Leg Curl : D:3x8-10 | Dumbbell Curl : D:3x10 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
6.5 Bench Press : 87.8@6-7:1x1 79.9@6.5:1x4 75.1:1x4 70.6:3x4 | Machine Chest Press : D:3x8 | Triceps Pushdown : D:3x10 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
7.1 Squat : 79.9@6-7:1x4 86.3@6:1x1 69.3:4x4 | Close-grip Larsen Press@bench : 57:1x7 60.6:1x7 64.5:1x7 | Cluster Deadlift@deadlift : 74.6:5x1 70.1:5x1 | Leg Press : D:3x10
7.2 Bench Press : 78.6@5-6:1x3 82.4@6-7:1x3 69.7:3x5 | Incline Dumbbell Press : D:3x10 | Barbell Row : D:4x7 | Lat Pulldown : D:4x10 | Lateral Raise : D:3x10 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
7.3 Squat : 76.2@4-5:1x3 79.9@5-6:1x3 | Pause Squat@squat : 61.5:2x6 | Reverse Lunge : D:2x10 | Barbell Row : D:4x10
7.4 Deadlift : 87.8@6.5:1x1 77.4@5-6:1x4 69.7:1x4 | Pause Deadlift@deadlift : 64.2:2x4 | Leg Curl : D:3x8-10 | Dumbbell Curl : D:3x10 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
7.5 Bench Press : 89.2@7:1x1 81.1@7:1x4 76.2:1x4 71.7:3x4 | Machine Chest Press : D:3x8 | Triceps Pushdown : D:3x10 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
8.1 Squat : 82.4@7-8:1x4 87.8@6.5:1x1 71.4:4x4 | Close-grip Larsen Press@bench : 58.2:1x7 62:1x7 65.9:1x7 | Cluster Deadlift@deadlift : 76.6:5x1 72:5x1 | Leg Press : D:3x10
8.2 Bench Press : 79.9@6:1x3 83.7@7:1x3 70.8:3x5 | Incline Dumbbell Press : D:3x10 | Barbell Row : D:4x7 | Lat Pulldown : D:4x10 | Lateral Raise : D:3x10 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
8.3 Squat : 78.6@5-6:1x3 82.4@6-7:1x3 | Pause Squat@squat : 63.4:2x6 | Reverse Lunge : D:2x10 | Barbell Row : D:4x10
8.4 Deadlift : 89.2@7:1x1 79.9@6-7:1x4 71.9:1x4 | Pause Deadlift@deadlift : 66.2:2x4 | Leg Curl : D:3x8-10 | Dumbbell Curl : D:3x10 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
8.5 Bench Press : 90.7@7.5:1x1 82.4@7.5:1x4 77.5:1x4 72.8:3x4 | Machine Chest Press : D:3x8 | Triceps Pushdown : D:3x10 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
9.1 Squat : 85@8-9:1x4 89.2@7:1x1 73.7:4x4 | Close-grip Larsen Press@bench : 59.5:1x7 63.3:1x7 67.4:1x7 | Cluster Deadlift@deadlift : 78.6:5x1 73.9:5x1 | Leg Press : D:3x10
9.2 Bench Press : 81.1@6-7:1x3 85@7-8:1x3 71.9:3x5 | Incline Dumbbell Press : D:3x10 | Barbell Row : D:4x7 | Lat Pulldown : D:4x10 | Lateral Raise : D:3x10 # Drop-set + rest-pause na zadnji seriji: Lateral Raise.
9.3 Squat : 81.1@6-7:1x3 85@7-8:1x3 | Pause Squat@squat : 65.4:2x6 | Reverse Lunge : D:2x10 | Barbell Row : D:4x10
9.4 Deadlift : 92.2@8:1x1 82.4@7-8:1x4 74.2:1x4 | Pause Deadlift@deadlift : 68.3:2x4 | Leg Curl : D:3x8-10 | Dumbbell Curl : D:3x10 # Drop-set + rest-pause na zadnji seriji: Dumbbell Curl.
9.5 Bench Press : 92.2@8:1x1 83.7@8:1x4 78.7:1x4 74:3x4 | Machine Chest Press : D:3x8 | Triceps Pushdown : D:3x10 # Drop-set + rest-pause na zadnji seriji: Machine Chest Press, Triceps Pushdown.
10.1 Squat : 76.5:1x3 80.3:1x1 64.5:3x3 | Close-grip Larsen Press@bench : 56:1x6 59.5:1x6 63.3:1x6 | Cluster Deadlift@deadlift : 68.8:3x1 64.6:3x1 | Leg Press : D:2x10
10.2 Bench Press : 76.2:1x2 79.9:1x2 67.6:3x4 | Incline Dumbbell Press : D:2x10 | Barbell Row : D:4x7 | Lat Pulldown : D:3x10 | Lateral Raise : D:2x10
10.3 Squat : 73:1x2 76.5:1x2 | Pause Squat@squat : 58.9:2x5 | Reverse Lunge : D:1x10 | Barbell Row : D:3x10
10.4 Deadlift : 80.7:1x1 72.1:1x3 64.9:1x3 | Pause Deadlift@deadlift : 59.8:1x3 | Leg Curl : D:2x8-10 | Dumbbell Curl : D:2x10
10.5 Bench Press : 86.7:1x1 78.7:1x3 74:1x3 69.5:3x3 | Machine Chest Press : D:2x8 | Triceps Pushdown : D:2x10
11.1 Squat : 89.2@7:1x1 77.4@4-5:1x3 69.7:2x3 64:2x5 | Larsen Press@bench : 60.1:1x6 63.9:1x6 68:1x6 | Cluster Deadlift@deadlift : 72.1:5x1 67.8:5x1 | Leg Press : D:3x8
11.2 Bench Press : 83.7@6:1x2 74.7:1x4 70.8:3x4 | Incline Dumbbell Press : D:3x8 | Barbell Row : D:4x6 | Lat Pulldown : D:4x8 | Lateral Raise : D:3x8
11.3 Squat : 79.9@4-5:1x2 71.9:1x2 | Pause Squat@squat : 61.5:2x5 | Reverse Lunge : D:2x8 | Barbell Row : D:4x8
11.4 Deadlift : 86.3@6:1x1 77.4@4-5:1x3 69.7:1x3 | Pause Deadlift@deadlift : 60.3:2x5 | Leg Curl : D:3x6-8 | Dumbbell Curl : D:3x8
11.5 Bench Press : 89.2@7:1x1 82.4@6.5:1x3 77.5:1x3 72.8:3x3 | Machine Chest Press : D:3x6 | Triceps Pushdown : D:3x8
12.1 Squat : 90.7@7.5:1x1 79.9@5-6:1x3 71.9:2x3 66.1:2x5 | Larsen Press@bench : 61.4:1x6 65.3:1x6 69.5:1x6 | Cluster Deadlift@deadlift : 75.1:5x1 70.6:5x1 | Leg Press : D:3x8
12.2 Bench Press : 85@6-7:1x2 75.9:1x4 71.9:3x4 | Incline Dumbbell Press : D:3x8 | Barbell Row : D:4x6 | Lat Pulldown : D:4x8 | Lateral Raise : D:3x8
12.3 Squat : 82.4@5-6:1x2 74.2:1x2 | Pause Squat@squat : 63.4:2x5 | Reverse Lunge : D:2x8 | Barbell Row : D:4x8
12.4 Deadlift : 89.2@7:1x1 79.9@5-6:1x3 71.9:1x3 | Pause Deadlift@deadlift : 62.3:2x5 | Leg Curl : D:3x6-8 | Dumbbell Curl : D:3x8
12.5 Bench Press : 90.7@7.5:1x1 83.7@7:1x3 78.7:1x3 74:3x3 | Machine Chest Press : D:3x6 | Triceps Pushdown : D:3x8
13.1 Squat : 92.2@8:1x1 82.4@6-7:1x3 74.2:2x3 68.2:2x5 | Larsen Press@bench : 62.4:1x6 66.4:1x6 70.6:1x6 | Cluster Deadlift@deadlift : 78.1:5x1 73.4:5x1 | Leg Press : D:3x8
13.2 Bench Press : 86.3@7:1x2 77.1:1x4 73:3x4 | Incline Dumbbell Press : D:3x8 | Barbell Row : D:4x6 | Lat Pulldown : D:4x8 | Lateral Raise : D:3x8
13.3 Squat : 85@6-7:1x2 76.5:1x2 | Pause Squat@squat : 65.4:2x5 | Reverse Lunge : D:2x8 | Barbell Row : D:4x8
13.4 Deadlift : 92.2@8:1x1 82.4@6-7:1x3 74.2:1x3 | Pause Deadlift@deadlift : 64.2:2x5 | Leg Curl : D:3x6-8 | Dumbbell Curl : D:3x8
13.5 Bench Press : 92.2@8:1x1 85@7.5:1x3 79.9:1x3 75.1:3x3 | Machine Chest Press : D:3x6 | Triceps Pushdown : D:3x8
14.1 Squat : 93.9@8-9:1x1 85@7-8:1x3 76.5:2x3 70.3:2x5 | Larsen Press@bench : 63.3:1x6 67.3:1x6 71.6:1x6 | Cluster Deadlift@deadlift : 81.1:5x1 76.2:5x1 | Leg Press : D:3x8
14.2 Bench Press : 87.8@7-8:1x2 78.4:1x4 74.3:3x4 | Incline Dumbbell Press : D:3x8 | Barbell Row : D:4x6 | Lat Pulldown : D:4x8 | Lateral Raise : D:3x8
14.3 Squat : 87.8@7-8:1x2 79:1x2 | Pause Squat@squat : 67.6:2x5 | Reverse Lunge : D:2x8 | Barbell Row : D:4x8
14.4 Deadlift : 93.7@8-9:1x1 85@7-8:1x3 76.5:1x3 | Pause Deadlift@deadlift : 66.2:2x5 | Leg Curl : D:3x6-8 | Dumbbell Curl : D:3x8
14.5 Bench Press : 93.9@8-9:1x1 86.3@8:1x3 81.1:1x3 76.3:3x3 | Machine Chest Press : D:3x6 | Triceps Pushdown : D:3x8
15.1 Squat : 82.2:1x1 76.5:1x2 68.9:1x2 63.3:2x4 | Larsen Press@bench : 59.5:1x5 63.3:1x5 67.3:1x5 | Cluster Deadlift@deadlift : 71:3x1 66.7:3x1 | Leg Press : D:2x8
15.2 Bench Press : 82.5:1x1 73.7:1x3 69.8:3x3 | Incline Dumbbell Press : D:2x8 | Barbell Row : D:3x6 | Lat Pulldown : D:3x8 | Lateral Raise : D:2x8
15.3 Squat : 79:1x1 71.1:1x2 | Pause Squat@squat : 60.8:2x4 | Reverse Lunge : D:1x8 | Barbell Row : D:3x8
15.4 Deadlift : 79.6:1x1 74.4:1x2 66.9:1x2 | Pause Deadlift@deadlift : 58:1x4 | Leg Curl : D:2x6-8 | Dumbbell Curl : D:2x8
15.5 Bench Press : 86.9:1x1 81.1:1x2 76.3:1x2 71.7:3x2 | Machine Chest Press : D:2x6 | Triceps Pushdown : D:2x8
`, { notes: {
  'Larsen Press': 'Bench z nogami v zraku (brez potiska nog), pavza 1 s na prsih.',
  'Close-grip Larsen Press': 'Ozek prijem (2–3 prste ožje), noge v zraku, pavza 1 s.',
  'Cluster Deadlift': 'Singli s 45 s počitka med njimi.',
  'Pause Squat': 'Pavza 1 s spodaj.',
  'Pause Deadlift': 'Pavza 1 s med dvigom (tik pod koleni).',
  'Close-grip Bench Press': 'Prijem 2–3 prste ožje od tekmovalnega, pavza 1 s na prsih.'
} });

// Kizen Infinite Off Season (Silent Mike Farr): 3×5 + AMAP at 70→80 %; the AMAP
// moves next week's % (8+ up 2,5 %, 5–7 hold, ≤4 down 2,5 %), i.e. the max is
// lowered by ~3,3 % (hold) or ~6,5 % (down) against the planned path.
const KIZEN = P('kizenoff', 'power', 'Kizen Infinite Off Season', 4, 6, 'Michael "Silent Mike" Farr · Kizen Infinite Off Season',
  'Štirje dnevi, vsak dan en glavni dvig (mrtvi, bench, počep, OHP): serije po 5 in AMAP pri 70–80 %. AMAP določa naslednji teden: 8+ ponovitev → +2,5 %, 5–7 → ista teža, do 4 → −2,5 %. Submaksimalno, z veliko pomožnega dela za mišice. Na koncu test.', `
1.1 Deadlift : 70:3x5 70:1xA[1:-6.5%;5:-3.3%;8:0%] | Pause Squat@squat0.85 : RPE8:3x10 | Stiff-leg Deadlift@deadlift0.65 : RPE8:3x10 | Barbell Row : D:3x10 | Plank : BW:3x30
1.2 Face Pull : F:3x30 | Bench Press : 70:3x5 70:1xA[1:-6.5%;5:-3.3%;8:0%] | Incline Dumbbell Press : D:3x10 | Lat Pulldown : D:3x10 | Skullcrusher : D:3x10 | Hammer Curl : D:3x10
1.3 Squat : 70:3x5 70:1xA[1:-6.5%;5:-3.3%;8:0%] | Block Pull : D:3x15 | Barbell Row : D:3x15 | Plank : BW:3x60
1.4 Face Pull : F:3x30 | Spoto Press@bench : 60:3x10 | Overhead Press : 70:3x5 70:1xA[1:-6.5%;5:-3.3%;8:0%] | Lat Pulldown : D:3x15 | Triceps Pushdown : D:3x15 | Dumbbell Curl : D:3x15
2.1 Deadlift : 72.5:4x5 72.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Pause Squat@squat0.85 : RPE8:4x10 | Stiff-leg Deadlift@deadlift0.65 : RPE8:3x10 | Barbell Row : D:3x10 | Plank : BW:3x30
2.2 Face Pull : F:3x30 | Bench Press : 72.5:4x5 72.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Incline Dumbbell Press : D:4x10 | Lat Pulldown : D:3x10 | Skullcrusher : D:3x10 | Hammer Curl : D:3x10
2.3 Squat : 72.5:4x5 72.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Block Pull : D:4x15 | Barbell Row : D:3x15 | Plank : BW:3x60
2.4 Face Pull : F:3x30 | Spoto Press@bench : 60:4x10 | Overhead Press : 72.5:4x5 72.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Lat Pulldown : D:3x15 | Triceps Pushdown : D:3x15 | Dumbbell Curl : D:3x15
3.1 Deadlift : 75:5x5 75:1xA[1:-6.5%;5:-3.3%;8:0%] | Pause Squat@squat0.85 : RPE8:5x10 | Stiff-leg Deadlift@deadlift0.65 : RPE8:3x10 | Barbell Row : D:3x10 | Plank : BW:3x30
3.2 Face Pull : F:3x30 | Bench Press : 75:5x5 75:1xA[1:-6.5%;5:-3.3%;8:0%] | Incline Dumbbell Press : D:5x10 | Lat Pulldown : D:3x10 | Skullcrusher : D:3x10 | Hammer Curl : D:3x10
3.3 Squat : 75:5x5 75:1xA[1:-6.5%;5:-3.3%;8:0%] | Block Pull : D:5x15 | Barbell Row : D:3x15 | Plank : BW:3x60
3.4 Face Pull : F:3x30 | Spoto Press@bench : 60:5x10 | Overhead Press : 75:5x5 75:1xA[1:-6.5%;5:-3.3%;8:0%] | Lat Pulldown : D:3x15 | Triceps Pushdown : D:3x15 | Dumbbell Curl : D:3x15
4.1 Deadlift : 77.5:3x5 77.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Pause Squat@squat0.85 : RPE8:3x10 | Stiff-leg Deadlift@deadlift0.65 : RPE8:3x10 | Barbell Row : D:3x10 | Plank : BW:3x30
4.2 Face Pull : F:3x30 | Bench Press : 77.5:3x5 77.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Incline Dumbbell Press : D:3x10 | Lat Pulldown : D:3x10 | Skullcrusher : D:3x10 | Hammer Curl : D:3x10
4.3 Squat : 77.5:3x5 77.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Block Pull : D:3x15 | Barbell Row : D:3x15 | Plank : BW:3x60
4.4 Face Pull : F:3x30 | Spoto Press@bench : 60:3x10 | Overhead Press : 77.5:3x5 77.5:1xA[1:-6.5%;5:-3.3%;8:0%] | Lat Pulldown : D:3x15 | Triceps Pushdown : D:3x15 | Dumbbell Curl : D:3x15
5.1 Deadlift : 80:3x5 80:1xA[1:-6.5%;5:-3.3%;8:0%] | Pause Squat@squat0.85 : RPE8:3x10 | Stiff-leg Deadlift@deadlift0.65 : RPE8:3x10 | Barbell Row : D:3x10 | Plank : BW:3x30
5.2 Face Pull : F:3x30 | Bench Press : 80:3x5 80:1xA[1:-6.5%;5:-3.3%;8:0%] | Incline Dumbbell Press : D:3x10 | Lat Pulldown : D:3x10 | Skullcrusher : D:3x10 | Hammer Curl : D:3x10
5.3 Squat : 80:3x5 80:1xA[1:-6.5%;5:-3.3%;8:0%] | Block Pull : D:3x15 | Barbell Row : D:3x15 | Plank : BW:3x60
5.4 Face Pull : F:3x30 | Spoto Press@bench : 60:3x10 | Overhead Press : 80:3x5 80:1xA[1:-6.5%;5:-3.3%;8:0%] | Lat Pulldown : D:3x15 | Triceps Pushdown : D:3x15 | Dumbbell Curl : D:3x15
`, { notes: {
  '1.1': 'Zadnja serija je AMAP (1–2 ponovitvi v rezervi): 8+ ponovitev → naslednji teden +2,5 % po načrtu, 5–7 → ista teža, do 4 → 2,5 % manj.',
  'Plank': 'Ponovitve = sekunde.',
  'Pause Squat': 'Pavza 2 s spodaj (ali tempo počep).',
  'Block Pull': 'Mrtvi z blokov (plošče tik pod koleni).',
  'Spoto Press': 'Bench s pavzo 2–3 cm nad prsmi.'
} });

// Extended Russian Power Routine: 80 % with growing reps (6×3 → 6×6), then
// 85-100 % with falling volume; light 6×2 on the other day; week 9 new maxes.
const RPR = P('russianpower', 'power', 'Ruska rutina za moč', 3, 9, 'Russian Power Routine (Extended)',
  'Trije dnevi: počep in bench 2× na teden, mrtvi 1×. En dan težek (pri 80 % ponovitve rastejo od 6 × 3 do 6 × 6, nato 85 → 100 % z manj ponovitvami), drugi lahek 6 × 2 @ 80 %. 9. teden nov max. Sumo vlečenje: do 4. tedna klasični mrtvi, od 5. tedna sumo.', `
1.1 Squat : 80:6x2 | Bench Press : 80:6x3
1.2 Deadlift : 80:6x3
1.3 Squat : 80:6x3 | Bench Press : 80:6x2
2.1 Squat : 80:6x2 | Bench Press : 80:6x4
2.2 Deadlift : 80:6x4
2.3 Squat : 80:6x4 | Bench Press : 80:6x2
3.1 Squat : 80:6x2 | Bench Press : 80:6x5
3.2 Deadlift : 80:6x5
3.3 Squat : 80:6x5 | Bench Press : 80:6x2
4.1 Squat : 80:6x2 | Bench Press : 80:6x6
4.2 Deadlift : 80:6x6
4.3 Squat : 80:6x6 | Bench Press : 80:6x2
5.1 Squat : 80:6x2 | Bench Press : 85:5x5
5.2 Deadlift : 85:5x5
5.3 Squat : 85:5x5 | Bench Press : 80:6x2
6.1 Squat : 80:6x2 | Bench Press : 90:4x4
6.2 Deadlift : 90:4x4
6.3 Squat : 90:4x4 | Bench Press : 80:6x2
7.1 Squat : 80:6x2 | Bench Press : 95:3x3
7.2 Deadlift : 95:3x3
7.3 Squat : 95:3x3 | Bench Press : 80:6x2
8.1 Squat : 80:6x2 | Bench Press : 100:2x2
8.2 Deadlift : 100:2x2
8.3 Squat : 100:2x2 | Bench Press : 80:6x2
9.1 {Bench test} Squat : 80:6x2 | Bench Press : T100/105
9.2 {Mrtvi test} Deadlift : T100/105
9.3 {Počep test} Squat : T100/105 | Bench Press : 80:6x2
`, { notes: { '1.1': 'Pomožnih vaj skoraj ni — po želji dodaj hrbet, dipe ali potiske nad glavo.' } });

// Connor Lutz Intermediate (2015): bench 4× a week in many forms, squat 2× +
// front squat, deadlift 2× (deficit, pauses); % of each max, week 7 tests.
const LUTZ = P('lutzint', 'power', 'Connor Lutz Intermediate', 4, 7, 'Connor Lutz · Intermediate CLUTZ (2015)',
  'Štirje dnevi: bench 4× na teden (tekmovalni, ozek, s pavzo 3 s, touch and go, hitri singli, nad maksom), počep 2× in front squat, mrtvi 2× (deficit, s pavzo). Odstotki maksa, 6 tednov + teden testa. Vsak dan razpore z ročkami in zgornji hrbet.', `
1.1 Squat : 70:5x6 | Bench Press : 67.5:5x7 | Close-grip Bench Press@bench0.92 : 72.5:3x6 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
1.2 Deficit Deadlift@deadlift0.9 : 67.5:4x5 | Bench Press : 75:5x5 | 3-count Pause Bench Press@bench : 75:2x2 | Pause Deadlift@deadlift : 65:8x3 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
1.3 Squat : 80:6x2 | Bench Press : 82.5:5x3 | Touch and Go Bench@bench : 82.5:1xA3 | Front Squat@squat0.8 : 67.5:4x5 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
1.4 Deadlift : 70:1x4 75:2x3 80:3x3 | Speed Bench@bench : 75:5x1 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
2.1 Squat : 73:6x5 | Bench Press : 72.5:5x6 | Close-grip Bench Press@bench0.92 : 75:3x5 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
2.2 Deficit Deadlift@deadlift0.9 : 70:3x5 | Bench Press : 80:5x4 | 3-count Pause Bench Press@bench : 75:3x2 | Pause Deadlift@deadlift : 70:7x3 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
2.3 Squat : 80:4x3 | Bench Press : 87.5:5x2 | Touch and Go Bench@bench : 87.5:1xA2 | Front Squat@squat0.8 : 70:3x5 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
2.4 Deadlift : 72.5:1x4 77.5:2x3 82.5:2x3 | Speed Bench@bench : 77.5:5x1 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
3.1 Squat : 76:6x4 | Bench Press : 70:5x7 | Close-grip Bench Press@bench0.92 : 77.5:4x4 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
3.2 Deficit Deadlift@deadlift0.9 : 72.5:4x4 | Bench Press : 77.5:5x5 | 3-count Pause Bench Press@bench : 75:3x3 | Pause Deadlift@deadlift : 75:6x3 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
3.3 Squat : 80:3x4 | Bench Press : 85:5x3 | Touch and Go Bench@bench : 85:1xA3 | Front Squat@squat0.8 : 72.5:4x4 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
3.4 Deadlift : 70:1x3 80:3x2 85:2x2 | Speed Bench@bench : 80:5x1 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
4.1 Squat : 73:4x6 | Bench Press : 75:5x6 | Close-grip Bench Press@bench0.92 : 80:5x3 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
4.2 Deficit Deadlift@deadlift0.9 : 75:3x4 | Bench Press : 82.5:5x4 | 3-count Pause Bench Press@bench : 80:2x2 | Pause Deadlift@deadlift : 80:8x2 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
4.3 Squat : 80:2x3 85:2x2 75:2x5 | Bench Press : 90:5x2 | Touch and Go Bench@bench : 90:1xA2 | Front Squat@squat0.8 : 75:3x4 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
4.4 Deadlift : 80:1x3 85:3x2 90:2x1-2 | Speed Bench@bench : 82.5:5x1 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
5.1 Squat : 76:5x5 | Bench Press : 85:1x3 90:1x3 80:2x5 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
5.2 Deficit Deadlift@deadlift0.9 : 77.5:4x3 | Bench Press : 82.5:1x3 90:1x2 95:2x1 80:2x4 | Pause Deadlift@deadlift : 85:6x2 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
5.3 Squat : 82.5:2x3 90:2x2 77.5:2x5 | Bench Press : 82.5:1x3 87.5:1x3 80:2x6 | Front Squat@squat0.8 : 77.5:4x3 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
5.4 Deadlift : 87.5:1x2 92.5:2x1 | Overload Bench@bench : 102.5:4x1 | 3-count Pause Bench Press@bench : 80:3x2 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
6.1 Squat : 80:6x4 | Bench Press : 85:1x3 90:1x2 82.5:2x4 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
6.2 Deficit Deadlift@deadlift0.9 : 80:5x2 | Bench Press : 85:1x3 90:1x1 97.5:1x1 82.5:2x3 | Deadlift : 90:4x2 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
6.3 Squat : 80:1x3 87.5:1x3 95:2x1-2 80:2x4 | Bench Press : 85:1x3 90:1x3 82.5:2x5 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
6.4 Deadlift : 75:3x1 | Overload Bench@bench : 105:4x1 | 3-count Pause Bench Press@bench : 80:3x3 | Dumbbell Fly : D:5x10 | Chest-supported Row : D:5x10
7.1 Squat : 70:3x3 | Bench Press : 70:3x3 | Deadlift : 70:3x1
7.2 Squat : 60:3x1 | Bench Press : 60:3x1
7.3 Squat : T | Bench Press : T | Deadlift : T
`, { notes: {
  'Speed Bench': 'Eksplozivno, singli s kratkim počitkom.',
  'Overload Bench': 'Nad maksom: delni gib (z deske ali zatičev).',
  'Chest-supported Row': '50 ponovitev skupaj, poljubna vaja za zgornji hrbet.',
  'Deficit Deadlift': 'Stoj na plošči 2–5 cm.',
  'Touch and Go Bench': 'Brez pavze na prsih; AMAP (vsaj predpisano število).',
  '3-count Pause Bench Press': 'Pavza 3 s na prsih.',
  'Pause Deadlift': 'Pavza tik pod koleni.'
} });

// PHAT (Layne Norton): 2 power days (bench/squat 3×3-5 at 70→80 %) and 3
// hypertrophy days that open with speed work at 65-70 % of the power weight.
const PHAT = P('phat', 'pb', 'PHAT', 5, 5, 'Layne Norton · Power Hypertrophy Adaptive Training',
  'Pet dni: dva dneva moči (bench in počep 3 × 3–5 pri 70 → 80 %, težke vrste, pomožne 6–10) in trije dnevi hipertrofije po mišičnih skupinah, vsak se začne s hitrimi serijami 6 × 3. Veliko volumna za mišice ob napredku v moči. Na koncu test.', `
1.1 {Zgornji del · moč} Bench Press : 70:3x3-5 | Pull-ups : D:2x6-10 | Barbell Row : D:2x6-10 | Dips : D:2x6-10 | Pendlay Row : D:3x3-5 | Dumbbell Shoulder Press : D:3x6-10 | EZ-Bar Curl : D:3x6-10 | Dumbbell Skullcrusher : D:3x6-10
1.2 {Spodnji del · moč} Squat : 70:3x3-5 | Hack Squat : D:2x6-10 | Leg Extension : D:2x6-10 | Stiff-leg Deadlift : D:3x5-8 | Leg Curl : D:2x6-10 | Standing Calf Raise : D:3x6-10 | Seated Calf Raise : D:2x6-10
1.3 {Hrbet + ramena · hipertrofija} Pendlay Row : F:6x3 | Chest-supported Row : D:3x8-12 | Seated Cable Row : D:3x8-12 | One-arm Dumbbell Row : D:2x12-15 | Close-grip Lat Pulldown : D:2x15-20 | Dumbbell Shoulder Press : D:3x8-12 | Upright Row : D:2x12-15 | Lateral Raise : D:3x12-20
1.4 {Spodnji del · hipertrofija} Squat : 45.5:6x3 | Hack Squat : D:3x8-12 | Leg Press : D:2x12-15 | Leg Extension : D:3x15-20 | Romanian Deadlift : D:3x8-12 | Leg Curl : D:2x12-15 | Seated Leg Curl : D:2x15-20 | Donkey Calf Raise : D:4x10-15 | Seated Calf Raise : D:3x15-20
1.5 {Prsi + roke · hipertrofija} Dumbbell Bench Press : F:6x3 | Incline Dumbbell Press : D:3x8-12 | Incline Machine Press : D:3x12-15 | Incline Cable Fly : D:2x15-20 | Preacher Curl : D:3x8-12 | Concentration Curl : D:2x12-15 | Spider Curl : D:2x15-20 | Overhead Triceps Extension : D:3x8-12 | Triceps Pushdown : D:2x12-15 | Cable Kickback : D:2x15-20
2.1 {Zgornji del · moč} Bench Press : 72.5:3x3-5 | Pull-ups : D:2x6-10 | Barbell Row : D:2x6-10 | Dips : D:2x6-10 | Pendlay Row : D:3x3-5 | Dumbbell Shoulder Press : D:3x6-10 | EZ-Bar Curl : D:3x6-10 | Dumbbell Skullcrusher : D:3x6-10
2.2 {Spodnji del · moč} Squat : 72.5:3x3-5 | Hack Squat : D:2x6-10 | Leg Extension : D:2x6-10 | Stiff-leg Deadlift : D:3x5-8 | Leg Curl : D:2x6-10 | Standing Calf Raise : D:3x6-10 | Seated Calf Raise : D:2x6-10
2.3 {Hrbet + ramena · hipertrofija} Pendlay Row : F:6x3 | Chest-supported Row : D:3x8-12 | Seated Cable Row : D:3x8-12 | One-arm Dumbbell Row : D:2x12-15 | Close-grip Lat Pulldown : D:2x15-20 | Dumbbell Shoulder Press : D:3x8-12 | Upright Row : D:2x12-15 | Lateral Raise : D:3x12-20
2.4 {Spodnji del · hipertrofija} Squat : 47.1:6x3 | Hack Squat : D:3x8-12 | Leg Press : D:2x12-15 | Leg Extension : D:3x15-20 | Romanian Deadlift : D:3x8-12 | Leg Curl : D:2x12-15 | Seated Leg Curl : D:2x15-20 | Donkey Calf Raise : D:4x10-15 | Seated Calf Raise : D:3x15-20
2.5 {Prsi + roke · hipertrofija} Dumbbell Bench Press : F:6x3 | Incline Dumbbell Press : D:3x8-12 | Incline Machine Press : D:3x12-15 | Incline Cable Fly : D:2x15-20 | Preacher Curl : D:3x8-12 | Concentration Curl : D:2x12-15 | Spider Curl : D:2x15-20 | Overhead Triceps Extension : D:3x8-12 | Triceps Pushdown : D:2x12-15 | Cable Kickback : D:2x15-20
3.1 {Zgornji del · moč} Bench Press : 77.5:3x3-5 | Pull-ups : D:2x6-10 | Barbell Row : D:2x6-10 | Dips : D:2x6-10 | Pendlay Row : D:3x3-5 | Dumbbell Shoulder Press : D:3x6-10 | EZ-Bar Curl : D:3x6-10 | Dumbbell Skullcrusher : D:3x6-10
3.2 {Spodnji del · moč} Squat : 77.5:3x3-5 | Hack Squat : D:2x6-10 | Leg Extension : D:2x6-10 | Stiff-leg Deadlift : D:3x5-8 | Leg Curl : D:2x6-10 | Standing Calf Raise : D:3x6-10 | Seated Calf Raise : D:2x6-10
3.3 {Hrbet + ramena · hipertrofija} Pendlay Row : F:6x3 | Chest-supported Row : D:3x8-12 | Seated Cable Row : D:3x8-12 | One-arm Dumbbell Row : D:2x12-15 | Close-grip Lat Pulldown : D:2x15-20 | Dumbbell Shoulder Press : D:3x8-12 | Upright Row : D:2x12-15 | Lateral Raise : D:3x12-20
3.4 {Spodnji del · hipertrofija} Squat : 52.3:6x3 | Hack Squat : D:3x8-12 | Leg Press : D:2x12-15 | Leg Extension : D:3x15-20 | Romanian Deadlift : D:3x8-12 | Leg Curl : D:2x12-15 | Seated Leg Curl : D:2x15-20 | Donkey Calf Raise : D:4x10-15 | Seated Calf Raise : D:3x15-20
3.5 {Prsi + roke · hipertrofija} Dumbbell Bench Press : F:6x3 | Incline Dumbbell Press : D:3x8-12 | Incline Machine Press : D:3x12-15 | Incline Cable Fly : D:2x15-20 | Preacher Curl : D:3x8-12 | Concentration Curl : D:2x12-15 | Spider Curl : D:2x15-20 | Overhead Triceps Extension : D:3x8-12 | Triceps Pushdown : D:2x12-15 | Cable Kickback : D:2x15-20
4.1 {Zgornji del · moč} Bench Press : 80:3x3-5 | Pull-ups : D:2x6-10 | Barbell Row : D:2x6-10 | Dips : D:2x6-10 | Pendlay Row : D:3x3-5 | Dumbbell Shoulder Press : D:3x6-10 | EZ-Bar Curl : D:3x6-10 | Dumbbell Skullcrusher : D:3x6-10
4.2 {Spodnji del · moč} Squat : 80:3x3-5 | Hack Squat : D:2x6-10 | Leg Extension : D:2x6-10 | Stiff-leg Deadlift : D:3x5-8 | Leg Curl : D:2x6-10 | Standing Calf Raise : D:3x6-10 | Seated Calf Raise : D:2x6-10
4.3 {Hrbet + ramena · hipertrofija} Pendlay Row : F:6x3 | Chest-supported Row : D:3x8-12 | Seated Cable Row : D:3x8-12 | One-arm Dumbbell Row : D:2x12-15 | Close-grip Lat Pulldown : D:2x15-20 | Dumbbell Shoulder Press : D:3x8-12 | Upright Row : D:2x12-15 | Lateral Raise : D:3x12-20
4.4 {Spodnji del · hipertrofija} Squat : 56:6x3 | Hack Squat : D:3x8-12 | Leg Press : D:2x12-15 | Leg Extension : D:3x15-20 | Romanian Deadlift : D:3x8-12 | Leg Curl : D:2x12-15 | Seated Leg Curl : D:2x15-20 | Donkey Calf Raise : D:4x10-15 | Seated Calf Raise : D:3x15-20
4.5 {Prsi + roke · hipertrofija} Dumbbell Bench Press : F:6x3 | Incline Dumbbell Press : D:3x8-12 | Incline Machine Press : D:3x12-15 | Incline Cable Fly : D:2x15-20 | Preacher Curl : D:3x8-12 | Concentration Curl : D:2x12-15 | Spider Curl : D:2x15-20 | Overhead Triceps Extension : D:3x8-12 | Triceps Pushdown : D:2x12-15 | Cable Kickback : D:2x15-20
`, { notes: {
  'Pendlay Row': 'Na dnevu hipertrofije: 6 × 3 eksplozivno s 65–70 % teže z dneva moči.',
  'Dumbbell Bench Press': 'Hitre serije: teža, ki jo potisneš eksplozivno z 2–3 ponovitvami v rezervi.',
  '1.4': 'Hitri počepi: 6 × 3 eksplozivno, kratek počitek.'
} });

// Ben Pollack free powerbuilding (PHDeadlift): odd weeks push/pull/legs, even
// weeks two full-body days with pin squats, pin presses and rack pulls. Rep
// maxes and AMAPs are by feel; percentage work loads from the maxes.
const POLLACK = P('pollack', 'pb', 'Ben Pollack powerbuilding', 3, 8, 'Ben Pollack (PHDeadlift) · Free Powerbuilding Program',
  'Trije dnevi, 7 tednov: lihi tedni noge / potisk / poteg, sodi tedni dva dneva celega telesa (počep in bench z zatičev, rack pull). Odstotki za glavne dvige, ostalo po občutku: 10RM, RPE 9, AMAP, myo serije, 20 ponovitev počepa. Na koncu test.', `
1.1 {Noge} Squat : 72.5:2x5 | High-bar Squat@squat : 55:1x20 | Leg Press : RMf10:1x10 | Seated Leg Curl : D:3x15 | Standing Calf Raise : D:2x12-15
1.2 {Potisk} Bench Press : RPE9:1x5 | Close-grip Bench Press@bench : 65:3x8 | Lateral Raise : D:3x12 | Dips : RMf10:1x10 =80%:1x10
1.3 {Poteg} Deadlift : 70:1x10 =:1xA | Pull-ups : RMf5:1x5 BW:2xA | One-arm Dumbbell Row : D:3x12 | Barbell Curl : RMf10:1x10 =80%:1x10
2.1 {Celo telo A} Pin Squat@squat! : RPE9:1x5 | Pin Press@bench : 85:1x1 80:1x3 70:1xA | Arnold Press : D:3x8-12 | Dumbbell Curl : F:3xA
2.2 {Celo telo B} Rack Pull@deadlift! : 80:5x5 | Close-grip Pin Press@bench : 75:5x5 | Lat Pulldown : D:3x8-12 | Leg Curl : F:1xA =:1xA | Standing Calf Raise : D:2x12-15
3.1 {Noge} Squat : 80:3x3 | High-bar Squat@squat : F+2.5:1x20 | Leg Press : F:2xA | Seated Leg Curl : D:3x15 | Standing Calf Raise : D:2x12-15
3.2 {Potisk} Bench Press : F:4x5 | Close-grip Bench Press@bench : F+2.5:4x8 | Lateral Raise : D:3x12 | Dips : F:2xA
3.3 {Poteg} Deadlift : 75:1x12 | Pull-ups : F:4x5 | One-arm Dumbbell Row : F:3xA | Barbell Curl : F:6x6
4.1 {Celo telo A} Pin Squat@squat! : RPE9:1x3 | Pin Press@bench : 80:1x3 75:1x5 70:1xA | Arnold Press : F:1xA | Dumbbell Shoulder Press : F:1xA | Dumbbell Curl : RMf10:1x10 =+5:1xA =+5:1xA
4.2 {Celo telo B} Rack Pull@deadlift! : 85:5x3 | Close-grip Pin Press@bench : 80:5x3 | Lat Pulldown : F:3xA | Leg Curl : F:2xA | Standing Calf Raise : D:2x12-15
5.1 {Noge} Squat : 75:1x5 80:1x3 85:1x1 | High-bar Squat@squat : F+2.5:1x20 | Leg Press : RMf10:1x10 | Seated Leg Curl : F:2xA | Standing Calf Raise : D:2x12-15
5.2 {Potisk} Bench Press : RPE9:1x3 | Close-grip Bench Press@bench : F:3x10 | Lateral Raise : F:3xA | Dips : RMf10:1x10
5.3 {Poteg} Deadlift : 80:1x6 =:1xA | Pull-ups : F:2x5 =:1xA | One-arm Dumbbell Row : F:2xA | Barbell Curl : F+2.5:6x6
6.1 {Celo telo A} Pin Squat@squat! : 80:2x1 70:2x2 | Pin Press@bench : 85:1x2 80:1x4 75:1xA | Dumbbell Shoulder Press : D:3x12 | Dumbbell Curl : F:3xA
6.2 {Celo telo B} Rack Pull@deadlift! : 80:1x5 85:1x3 90:3x1 | Close-grip Pin Press@bench : RPE9:1x5 | Lat Pulldown : D:3x12 | Leg Curl : F:1x8 =:2xA | Standing Calf Raise : D:2x12-15
7.1 {Noge} Squat : 85:1xA | High-bar Squat@squat : F+2.5:1x20 | Seated Leg Curl : F:1x15 =:1xA | Standing Calf Raise : D:2x12-15
7.2 {Potisk} Bench Press : F:1xA | Close-grip Bench Press@bench : 70:1xA | Lateral Raise : F:1xA | Dips : F:2xA
7.3 {Poteg} Deadlift : 85:1x8 | Pull-ups : RMf5:1x5 BW:2xA | One-arm Dumbbell Row : F:1x12 =:1xA | Barbell Curl : RMf10:1x10 =80%:1xA
`, { notes: {
  'High-bar Squat': '20 ponovitev v eni seriji brez odlaganja (dihaj med ponovitvami); vsak cikel +2,5 kg.',
  'Deadlift': 'Vsako ponovitev odloži (dead-stop); AMAP serija z isto težo brez odlaganja (touch and go).',
  'Standing Calf Raise': 'Tempo 5/5/x: 5 s dol, 5 s raztega spodaj, nato gor.',
  'Pin Squat': 'Počep z zatičev; delaj do najtežje serije.',
  'Pin Press': 'Bench z zatičev tik nad prsmi.',
  'Close-grip Pin Press': 'Ozek bench z zatičev.',
  'Rack Pull': 'Mrtvi iz stojala (tik pod koleni).',
  'Leg Curl': 'Prvi set polovični gib (nightmare), nato poln gib z isto težo; ali myo serije.',
  'Seated Leg Curl': 'Naraščajoče serije ali myo: en težek set, 15–20 s pavze, nato mini serije.',
  'Dips': 'Z dodatno težo; druga serija z 80 % teže 10RM.',
  'Barbell Curl': 'Strogi pregib; pri 6 × 6 le 20 s počitka.',
  '3.2': 'Bench: čim več serij po 5 s težo iz 1. tedna.',
  '4.1': 'Pregibi: po 10RM še dve AMAP seriji, vsaka +5 kg.'
} });

// Brogains Powerbuilding: volume, climbing and intensity phases (4 weeks each);
// the heavy-day AMAP moves the training max each week (1-4 reps −3 % … 11+ +4,5 %).
const BROGAINS = P('brogains', 'pb', 'Brogains Powerbuilding', 4, 12, 'Brogains · Powerbuilding (12 tednov)',
  'Štirje dnevi: težek bench, težek počep, težek mrtvi + volumen bencha, volumen počepa + hitri mrtvi; vsak dan hipertrofija. Trije bloki po 4 tedne (volumen, vzpon, intenzivnost) in na koncu testi. AMAP serija vsak teden prilagodi trening max: 1–4 ponovitve −3 %, 5–6 isto, 7–8 +1,5 %, 9–10 +3 %, 11+ +4,5 %.', `
1.1 {Bench težko + hipertrofija} Bench Press : 73:2x5 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Pull : D:2x5-7 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
1.2 {Počep težko + noge} Squat : 73:2x5 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
1.3 {Mrtvi težko + bench volumen} Deadlift : 73:1x5 =:1x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 60:3x8 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
1.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 60:3x8 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
2.1 {Bench težko + hipertrofija} Bench Press : 73:2x5 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Hold : F:1x90 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
2.2 {Počep težko + noge} Squat : 73:2x5 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
2.3 {Mrtvi težko + bench volumen} Deadlift : 73:1x5 =:1x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 60:3x8 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
2.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 60:3x8 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
3.1 {Bench težko + hipertrofija} Bench Press : 73:2x5 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Pull : D:2x5-7 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
3.2 {Počep težko + noge} Squat : 73:2x5 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
3.3 {Mrtvi težko + bench volumen} Deadlift : 73:1x5 =:1x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 60:3x8 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
3.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 60:3x8 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
4.1 {Bench težko + hipertrofija} Bench Press : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Hold : F:1x90 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
4.2 {Počep težko + noge} Squat : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
4.3 {Mrtvi težko + bench volumen} Deadlift : 78:2x3 =:1x1 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 62:3x7 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
4.4 {Počep volumen + hitri mrtvi} Squat : 62:3x7 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
5.1 {Bench težko + hipertrofija} Bench Press : 75.3:2x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Pull : D:2x5-7 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Overhead Press : D:2x6-8 | Hammer Curl : D:2x8-10
5.2 {Počep težko + noge} Squat : 75.3:2x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
5.3 {Mrtvi težko + bench volumen} Deadlift : 75.3:1x4 =:1x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 62:3x7 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
5.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 62:3x7 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
6.1 {Bench težko + hipertrofija} Bench Press : 75.3:2x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Hold : F:1x90 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Overhead Press : D:2x6-8 | Hammer Curl : D:2x8-10
6.2 {Počep težko + noge} Squat : 75.3:2x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
6.3 {Mrtvi težko + bench volumen} Deadlift : 75.3:1x4 =:1x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 62:3x7 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
6.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 62:3x7 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
7.1 {Bench težko + hipertrofija} Bench Press : 75.3:2x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Pull : D:2x5-7 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
7.2 {Počep težko + noge} Squat : 75.3:2x4 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
7.3 {Mrtvi težko + bench volumen} Deadlift : 75.3:1x4 =:1x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 62:3x7 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
7.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 62:3x7 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
8.1 {Bench težko + hipertrofija} Bench Press : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Hold : F:1x90 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
8.2 {Počep težko + noge} Squat : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
8.3 {Mrtvi težko + bench volumen} Deadlift : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 68:3x6 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
8.4 {Počep volumen + hitri mrtvi} Squat : 68:3x6 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
9.1 {Bench težko + hipertrofija} Bench Press : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Pull : D:2x5-7 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
9.2 {Počep težko + noge} Squat : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
9.3 {Mrtvi težko + bench volumen} Deadlift : 78:2x3 =:1x1 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 68:3x6 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
9.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 68:3x6 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
10.1 {Bench težko + hipertrofija} Bench Press : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Bench@bench : 60:2x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Hold : F:1x90 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
10.2 {Počep težko + noge} Squat : 78:3x3 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Speed Squat@squat : 60:2x3 | Pause Squat : D:2x10-12 | Front Squat : D:2x10-12
10.3 {Mrtvi težko + bench volumen} Deadlift : 78:2x3 =:1x1 74:1xA[1:-3%;5:0%;7:1.5%;9:3%;11:4.5%] | Bench Press : 86:1x1 68:3x6 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
10.4 {Počep volumen + hitri mrtvi} Squat : 86:1x1 68:3x6 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:2x3
11.1 {Bench težko + hipertrofija} Bench Press : 80:1x3 78:2x3 | Speed Bench@bench : 60:1x3 | Dips : D:2x6-8 | Incline Bench Press : D:2x6-8 | Rack Pull : D:2x5-7 | Wide-grip Seated Row : D:2x10-12 | Wide-grip Pull-ups : D:2x10-12 | Dumbbell Shoulder Press : D:2x6-8 | Hammer Curl : D:2x8-10
11.2 {Počep težko + noge} Squat : 80:1x3 78:2x3 | Speed Squat@squat : 60:1x3 | Pause Squat : D:1x10-12 | Front Squat : D:1x10-12
11.3 {Mrtvi težko + bench volumen} Deadlift : 80:1x3 78:1x3 | Bench Press : 68:3x6 | Pause Bench Press@bench : 76:2x3 | Close-grip Bench Press : D:3x5 | Chin-ups : D:2x6-8 | Spider Curl : D:2x8-10 | Rear Delt Fly : D:2x15-20
11.4 {Počep volumen + hitri mrtvi} Squat : 68:3x6 | Pause Squat : D:2x6-8 | Front Squat : D:2x6-8 | Speed Deadlift@deadlift : 60:1x3
12.1 {Singli} Squat : 80:2x1 | Bench Press : 80:2x1 | Deadlift : 80:2x1
12.2 {Test počepa} Squat : T
12.3 {Test bencha} Bench Press : T
12.4 {Test mrtvega} Deadlift : T
`, { notes: {
  'Speed Bench': 'Eksplozivno, čim hitreje.',
  'Speed Squat': 'Eksplozivno, čim hitreje.',
  'Speed Deadlift': 'Eksplozivno, čim hitreje.',
  'Rack Hold': 'Zadrži težko palico v stojalu 90 s (ponovitve = sekunde).',
  'Pause Bench Press': 'Pavza 3 s na prsih.',
  'Pause Squat': 'Pavza spodaj; izbira glede na šibko točko (lahko tudi box squat ali drugo).',
  '1.1': 'Dneva 3 in 7 v izvirniku sta kondicija (HIIT kolo, prowler) in mobilnost — dodaj po želji.'
} });

// 10 Week Powerbuilding (/u/smallof2pieces): 5/3/1-style AMAP top set of a comp
// lift (85/90/95 % of a 90 % training max), tier-2 waves 3×8/6/4 at RPE 8 and
// high-volume tier-3 supersets; +5 kg lower / +2,5 kg upper every 3 weeks.
const PB10 = P('pb10', 'pb', '10-tedenski powerbuilding', 4, 11, '/u/smallof2pieces · 10 Week Powerbuilding Routine',
  'Štirje dnevi (zgornji/spodnji del): ena AMAP serija glavnega dviga pri 85 / 90 / 95 % trening maksa, nato podobna vaja 3 × 8 → 6 → 4 pri RPE 8 in veliko izolacije v supersetih. Vsake 3 tedne trening max +5 kg (noge) / +2,5 kg (zgoraj); 10. teden razbremenitev, nato test.', `
1.1 {Počep + zadnja loža} Squat : 85:1xA | Romanian Deadlift@deadlift0.7 : RPE8:3x8 | Leg Curl : D:5x10 | Sit-ups : BW:5x10
1.2 {Bench + ramena, roke} Bench Press : 85:1xA | Dumbbell Shoulder Press : D:3x8 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:3x12 | Skullcrusher : D:3x12
1.3 {Mrtvi + počep s pavzo} Deadlift : 85:1xA | Pause Squat@squat0.85 : RPE8:3x8 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x10
1.4 {OHP + prsi, hrbet} Overhead Press : 85:1xA | Dumbbell Bench Press : D:3x8 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:3x12 | Overhead Triceps Extension : D:3x12
2.1 {Počep + zadnja loža} Squat : 90:1xA | Romanian Deadlift@deadlift0.7 : RPE8:3x6 | Leg Curl : D:5x10 | Sit-ups : BW:5x12
2.2 {Bench + ramena, roke} Bench Press : 90:1xA | Dumbbell Shoulder Press : D:3x6 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:3x10 | Skullcrusher : D:3x10
2.3 {Mrtvi + počep s pavzo} Deadlift : 90:1xA | Pause Squat@squat0.85 : RPE8:3x6 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x12
2.4 {OHP + prsi, hrbet} Overhead Press : 90:1xA | Dumbbell Bench Press : D:3x6 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:3x10 | Overhead Triceps Extension : D:3x10
3.1 {Počep + zadnja loža} Squat : 95:1xA[1:5] | Romanian Deadlift@deadlift0.7 : RPE8:3x4 | Leg Curl : D:5x10 | Sit-ups : BW:5x14
3.2 {Bench + ramena, roke} Bench Press : 95:1xA[1:2.5] | Dumbbell Shoulder Press : D:3x4 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:4x8 | Skullcrusher : D:4x8
3.3 {Mrtvi + počep s pavzo} Deadlift : 95:1xA[1:5] | Pause Squat@squat0.85 : RPE8:3x4 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x14
3.4 {OHP + prsi, hrbet} Overhead Press : 95:1xA[1:2.5] | Dumbbell Bench Press : D:3x4 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:4x8 | Overhead Triceps Extension : D:4x8
4.1 {Počep + zadnja loža} Squat : 85:1xA | Romanian Deadlift@deadlift0.7 : RPE8:3x8 | Leg Curl : D:5x10 | Sit-ups : BW:5x10
4.2 {Bench + ramena, roke} Bench Press : 85:1xA | Dumbbell Shoulder Press : D:3x8 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:3x12 | Skullcrusher : D:3x12
4.3 {Mrtvi + počep s pavzo} Deadlift : 85:1xA | Pause Squat@squat0.85 : RPE8:3x8 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x10
4.4 {OHP + prsi, hrbet} Overhead Press : 85:1xA | Dumbbell Bench Press : D:3x8 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:3x12 | Overhead Triceps Extension : D:3x12
5.1 {Počep + zadnja loža} Squat : 90:1xA | Romanian Deadlift@deadlift0.7 : RPE8:3x6 | Leg Curl : D:5x10 | Sit-ups : BW:5x12
5.2 {Bench + ramena, roke} Bench Press : 90:1xA | Dumbbell Shoulder Press : D:3x6 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:3x10 | Skullcrusher : D:3x10
5.3 {Mrtvi + počep s pavzo} Deadlift : 90:1xA | Pause Squat@squat0.85 : RPE8:3x6 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x12
5.4 {OHP + prsi, hrbet} Overhead Press : 90:1xA | Dumbbell Bench Press : D:3x6 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:3x10 | Overhead Triceps Extension : D:3x10
6.1 {Počep + zadnja loža} Squat : 95:1xA[1:5] | Romanian Deadlift@deadlift0.7 : RPE8:3x4 | Leg Curl : D:5x10 | Sit-ups : BW:5x14
6.2 {Bench + ramena, roke} Bench Press : 95:1xA[1:2.5] | Dumbbell Shoulder Press : D:3x4 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:4x8 | Skullcrusher : D:4x8
6.3 {Mrtvi + počep s pavzo} Deadlift : 95:1xA[1:5] | Pause Squat@squat0.85 : RPE8:3x4 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x14
6.4 {OHP + prsi, hrbet} Overhead Press : 95:1xA[1:2.5] | Dumbbell Bench Press : D:3x4 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:4x8 | Overhead Triceps Extension : D:4x8
7.1 {Počep + zadnja loža} Squat : 85:1xA | Romanian Deadlift@deadlift0.7 : RPE8:3x8 | Leg Curl : D:5x10 | Sit-ups : BW:5x10
7.2 {Bench + ramena, roke} Bench Press : 85:1xA | Dumbbell Shoulder Press : D:3x8 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:3x12 | Skullcrusher : D:3x12
7.3 {Mrtvi + počep s pavzo} Deadlift : 85:1xA | Pause Squat@squat0.85 : RPE8:3x8 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x10
7.4 {OHP + prsi, hrbet} Overhead Press : 85:1xA | Dumbbell Bench Press : D:3x8 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:3x12 | Overhead Triceps Extension : D:3x12
8.1 {Počep + zadnja loža} Squat : 90:1xA | Romanian Deadlift@deadlift0.7 : RPE8:3x6 | Leg Curl : D:5x10 | Sit-ups : BW:5x12
8.2 {Bench + ramena, roke} Bench Press : 90:1xA | Dumbbell Shoulder Press : D:3x6 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:3x10 | Skullcrusher : D:3x10
8.3 {Mrtvi + počep s pavzo} Deadlift : 90:1xA | Pause Squat@squat0.85 : RPE8:3x6 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x12
8.4 {OHP + prsi, hrbet} Overhead Press : 90:1xA | Dumbbell Bench Press : D:3x6 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:3x10 | Overhead Triceps Extension : D:3x10
9.1 {Počep + zadnja loža} Squat : 95:1xA[1:5] | Romanian Deadlift@deadlift0.7 : RPE8:3x4 | Leg Curl : D:5x10 | Sit-ups : BW:5x14
9.2 {Bench + ramena, roke} Bench Press : 95:1xA[1:2.5] | Dumbbell Shoulder Press : D:3x4 | Lateral Raise : D:5x10 | Lat Pulldown : D:5x10 | Dumbbell Curl : D:4x8 | Skullcrusher : D:4x8
9.3 {Mrtvi + počep s pavzo} Deadlift : 95:1xA[1:5] | Pause Squat@squat0.85 : RPE8:3x4 | Hip Thrust : D:5x10 | Jackknife Sit-up : BW:5x14
9.4 {OHP + prsi, hrbet} Overhead Press : 95:1xA[1:2.5] | Dumbbell Bench Press : D:3x4 | Dumbbell Fly : D:5x10 | One-arm Dumbbell Row : D:5x10 | Hammer Curl : D:4x8 | Overhead Triceps Extension : D:4x8
10.1 {Razbremenitev} Squat : 60:3x5 | Bench Press : 60:3x5
10.2 {Razbremenitev} Deadlift : 60:3x5 | Overhead Press : 60:3x5
`, { tm: 0.9, notes: {
  '1.1': 'AMAP z 1–2 ponovitvama v rezervi; po glavnem dvigu pomožne vaje v supersetih.',
  'Jackknife Sit-up': 'V supersetu s prejšnjo vajo.',
  'Sit-ups': 'V supersetu s prejšnjo vajo.'
} });

export const FULL_VAULT = [CANDITO, CBB, NOR8, NOR15, JUGG, MONOLITH, MADCOW, RTS, PRS, KIZEN, RPR, LUTZ, PHAT, POLLACK, BROGAINS, PB10];

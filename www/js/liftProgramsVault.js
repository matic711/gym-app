// Programs for one lift from the LiftVault collection (bench, squat, deadlift
// folders), transcribed from the spreadsheets' formulas. Notation: liftDsl.js.
// Weights are % of the lift's 1RM. Programs that load from a "projected" max
// use @factor on the lift (e.g. main@1.1 = % of 110 % of today's max); pound
// increments are turned into kilos (5 lb → 2,5 kg, 10 lb → 5 kg).
import { parseLines } from './liftDsl.js';

const V = (key, lift, perWeek, weeks, title, origin, desc, lines, o = {}) => ({
  key: 'lv-' + key, lift, perWeek, weeks, title, desc, origin, source: 'liftvault',
  short: o.short || title.split(' · ')[0], name: title,
  stance: !!o.stance, open: !!o.open,
  build: () => parseLines(lines, o.notes || {})
});

const WARM_OWN = 'Ogrevanje po občutku.';

// ---- squat ---------------------------------------------------------------------------
const SQUAT = [
  V('rsr', 'squat', 3, 6, 'Ruska rutina za počep', 'Sovjetska rutina (USSR Yearbook 1976)',
    '6 tednov, 3× na teden: 80 % z vedno več ponovitvami (6 × 2 → 6 × 6), nato vedno težje (85 → 100 %) in na koncu nov max.', `
1.1 80:6x2
1.2 80:6x3
1.3 80:6x2
2.1 80:6x4
2.2 80:6x2
2.3 80:6x5
3.1 80:6x2
3.2 80:6x6
3.3 80:6x2
4.1 85:5x5
4.2 80:6x2
4.3 90:4x4
5.1 80:6x2
5.2 95:3x3
5.3 80:6x2
6.1 100:2x2
6.2 80:6x2
6.3 T105/110 # Nov max: 105 %, če gre gladko še 110 %.`),
  V('rsr-masters', 'squat', 2, 8, 'Ruska rutina · masters (2× na teden)', 'Russian Squat Routine Spreadsheet · različica »Masters«',
    '8 tednov, 2× na teden: lažji dan 80 % 6 × 2, težji dan z vedno več ponovitvami in nato vedno težje; na koncu nov max.', `
1.1 60:1x3 70:1x2 80:6x2
1.2 60:1x3 70:1x2 80:6x3
2.1 60:1x3 70:1x2 80:6x2
2.2 60:1x3 70:1x2 80:6x4
3.1 60:1x3 70:1x2 80:6x2
3.2 60:1x3 70:1x2 80:6x5
4.1 60:1x3 70:1x2 80:6x2
4.2 60:1x3 70:1x2 80:6x6
5.1 60:1x3 70:1x2 80:6x2
5.2 60:1x3 70:1x2 85:5x5
6.1 60:1x3 70:1x2 80:6x2
6.2 60:1x3 70:1x2 90:4x4
7.1 60:1x3 70:1x2 80:6x2
7.2 60:1x3 70:1x2 95:3x3
8.1 60:1x3 70:1x2 80:6x2
8.2 60:1x3 70:1x2 T100/105/110 # 105 in 110 % samo, če je bil prejšnji poskus očitno lahek.`),
  V('ussr74', 'squat', 3, 3, 'USSR 1974', 'Sovjetska rutina (USSR Yearbook 1974, 1. možnost)',
    '3 tedni, 3× na teden: ponedeljek 75–80 %, sreda težka (85 %), petek lahek (60 %). Ponavljaš ga, brez testa.', `
1.1 75:4x5
1.2 85:5x5
1.3 60:4x3
2.1 80:3x5
2.2 85:6x5
2.3 60:4x3
3.1 75:4x3
3.2 85:3x3
3.3 60:4x3`),
  V('gene-bell', 'squat', 1, 12, 'Gene Bell Jr · peaking', 'The WeighTrainer · Gene Bell Jr.',
    '12 tednov, 1× na teden. Teže so iz trenutnega maksa; vsak trening ima svoje stopnjevanje in težko serijo, ki do 10. tedna zraste na 97 %. Na koncu nov max (cilj +6,7 %).', `
1.1 22.5:2x8 37.5:1x8 52.5:4x6 60:1x4
2.1 22.5:2x10 37.5:1x8 52.5:1x8 60:4x4
3.1 22.5:1x8 37.5:1x8 52.5:1x6 60:1x8 65:1x4
4.1 22.5:1x8 37.5:1x8 52.5:1x6 65:1x4 70:4x6
5.1 22.5:1x8 37.5:1x8 52.5:1x6 66.25:1x4 75:2x4
6.1 22.5:1x8 37.5:1x8 52.5:1x6 67.5:1x2 80:4x4
7.1 22.5:1x8 37.5:1x8 52.5:1x4 70:1x4 80:1x2 85.8:2x2
8.1 22.5:1x6 37.5:1x6 52.5:1x6 70:1x4 83.3:1x1 90.8:3x3
9.1 22.5:1x6 37.5:1x5 52.5:1x5 70:1x3 83.3:1x1 92.5:2x3
10.1 22.5:1x6 37.5:1x5 52.5:1x3 71.7:1x3 86.7:1x1 96.7:2x3
11.1 22.5:1x5 41.7:1x3 60:1x2 75:1x1 86.7:1x1
12.1 22.5:1x5 41.7:1x3 60:1x2 75:1x1 86.7:1x1 95.8:1x1 T102.5/106.7 # Nov max: 102,5 %, nato cilj 106,7 %.`),
  V('everett', 'squat', 6, 10, 'Everett · volumen in frekvenca', 'Greg Everett · 10-tedenski cikel za počep',
    'Počep 6× na teden: ponedeljek glavni volumen, sreda front squat, ostali dnevi lahke dvojke pri 60–70 %. Volumen raste do 4. tedna, nato teža do 95 %; 10. teden nov max.', `
1.1 65:4x6
1.2 60:3x2
1.3 Front Squat@0.8 : 65:4x5
1.4 60:3x2
1.5 Front Squat@0.8 : 60:3x2
1.6 65:3x2
2.1 70:6x6
2.2 60:3x2
2.3 Front Squat@0.8 : 70:6x5
2.4 60:3x2
2.5 Front Squat@0.8 : 60:3x2
2.6 70:3x2
3.1 70:8x6
3.2 60:3x2
3.3 Front Squat@0.8 : 70:8x5
3.4 60:3x2
3.5 Front Squat@0.8 : 60:3x2
3.6 70:3x2
4.1 70:10x6
4.2 60:3x2
4.3 Front Squat@0.8 : 70:10x5
4.4 60:3x2
4.5 Front Squat@0.8 : 60:3x2
4.6 70:3x2
5.1 75:8x6
5.2 60:3x2
5.3 Front Squat@0.8 : 75:8x4
5.4 60:3x2
5.5 Front Squat@0.8 : 60:3x2
5.6 70:3x2
6.1 80:6x5
6.2 60:3x2
6.3 Front Squat@0.8 : 78:6x4
6.4 60:3x2
6.5 Front Squat@0.8 : 60:3x2
6.6 70:3x2
7.1 85:4x4
7.2 60:3x2
7.3 Front Squat@0.8 : 81:4x4
7.4 60:3x2
7.5 Front Squat@0.8 : 60:3x2
7.6 70:3x2
8.1 90:3x3
8.2 60:3x2
8.3 Front Squat@0.8 : 84:3x3
8.4 60:3x2
8.5 Front Squat@0.8 : 60:3x2
8.6 70:3x2
9.1 95:2x2
9.2 60:3x2
9.3 Front Squat@0.8 : 87:2x2
9.4 60:3x2
9.5 Front Squat@0.8 : 60:3x2
9.6 70:3x2
10.1 T`, { notes: { 'Front Squat': 'Front squat: % od ocenjenega maksa za front squat (80 % maksa za počep).' } }),
  V('tim-swords', 'squat', 3, 7, 'Tim Swords · poudarek na front squatu', 'Tim Swords · 7-tedenski program za počep v2.1',
    '7 tednov, 3× na teden, večinoma front squat (od maksa za front squat), en dan klasični počep. Na koncu nov max.', `
1.1 Front Squat@0.8 : 60:1x6 65:1x6 70:2x6
1.2 Front Squat@0.8 : 70:1x2 75:1x2 80:3x6
1.3 60:1x2 65:1x2 70:2x6
2.1 Front Squat@0.8 : 70:1x2 75:1x2 80:4x6
2.2 75:1x2 80:1x2 85:2x3
2.3 Front Squat@0.8 : 70:1x2 75:1x2 80:5x3
3.1 Front Squat@0.8 : 60:1x3 65:1x3 70:3x6
3.2 Front Squat@0.8 : 70:1x6 75:1x6 80:6x3
3.3 60:1x3 65:1x3 70:3x6
4.1 Front Squat@0.8 : 70:1x5 75:1x5 85:5x3
4.2 65:1x4 70:1x4 75:4x3
4.3 Front Squat@0.8 : 75:1x4 85:1x4 90:4x3
5.1 Front Squat@0.8 : 60:1x2 70:1x2 75:2x6
5.2 Front Squat@0.8 : 75:1x3 85:1x3 95:3x2
5.3 75:1x3 85:1x3 95:2x2
6.1 Front Squat@0.8 : 80:1x5 90:1x2 100:2x1
6.2 Front Squat@0.8 : 60:1x5 70:1x3 75:3x3
6.3 Front Squat@0.8 : 75:1x5 85:1x3 95:1x1 105:1xA # Zadnja serija: nov max za front squat (105 %), kolikor ponovitev gre.
7.1 70:1x3 80:1x3 85:3x2
7.2 Front Squat@0.8 : 60:1x5 65:1x5 70:2x6
7.3 70:1x2 80:1x2 T`, { notes: { 'Front Squat': 'Front squat: % od ocenjenega maksa za front squat (80 % maksa za počep).' } }),
  V('rsf', 'squat', 3, 6, 'Russian Squats Forever', 'u/IA_EGG · različica ruske rutine',
    'Ruska rutina s 3 dnevi: počep pri 72 % (80 % trening maksa), od 4. tedna težje po 2,5 kg; ob tem front squat, zgibi in hiperekstenzije. Zadnji dan AMAP pri +15 kg.', `
1.1 72:6x2 | Front Squat@0.8 : 72:1x6 | Back Extension : BW:6x8
1.2 72:6x3 | Pull-ups : F:6x2 | Back Extension : BW:1x20
1.3 72:6x2 | Front Squat@0.8 : 72:1x6 | Back Extension : BW:6x8
2.1 72:6x4 | Pull-ups : F:5x2 F:1x3 | Back Extension : BW:1x20
2.2 72:6x2 | Front Squat@0.8 : 72:2x6 | Back Extension : BW:6x8
2.3 72:6x5 | Pull-ups : F:5x2 F:1x3 | Back Extension : BW:1x20
3.1 72:6x2 | Front Squat@0.8 : 72:3x6 | Back Extension : BW:6x8
3.2 72:6x6 | Pull-ups : F:4x2 F:2x3 | Back Extension : BW:1x20
3.3 72:6x2 | Front Squat@0.8 : 72:3x6 | Back Extension : BW:6x8
4.1 72+2.5kg:5x5 | Pull-ups : F:3x2 F:3x3 | Back Extension : BW:1x20
4.2 72+5kg:6x2 | Front Squat@0.8 : 72:4x6 | Back Extension : BW:6x8
4.3 72+7.5kg:4x4 | Pull-ups : F:2x2 F:4x5 | Back Extension : BW:1x20
5.1 72+5kg:6x2 | Front Squat@0.8 : 72:5x6 | Back Extension : BW:6x8
5.2 72+10kg:3x3 | Pull-ups : F:1x2 F:5x5 | Back Extension : BW:1x20
5.3 72+5kg:6x2 | Front Squat@0.8 : 72:5x6 | Back Extension : BW:6x8
6.1 72+12.5kg:2x2 | Pull-ups : F:6x3 | Back Extension : BW:1x20
6.2 72+5kg:6x2 | Front Squat@0.8 : 72:6x6 | Back Extension : BW:6x8
6.3 72+15kg:1xA1 | Pull-ups : F:6x3 | Back Extension : BW:1x20`, { notes: { 'Front Squat': 'Front squat pri 72 % maksa za front squat (ocena: 80 % maksa za počep).', 'Pull-ups': 'Zgibi z dodatno težo.' } }),
  V('cowboy', 'squat', 3, 13, 'Cowboy metoda', 'LiftVault · Cowboy Method (samo počep), po Texas metodi',
    '13 tednov, 3× na teden: ponedeljek volumen (10 × 5 → 5 × 3), sreda front squat, petek do xRM (10RM → 2RM). Vsak 4. teden razbremenitev, 13. teden nov max.', `
1.1 60:10x5
1.2 Front Squat@0.8 : 55:1x5 60:1x5 65:1x5 70:1x5 75:1x5
1.3 RM10:1x10
2.1 68:10x4
2.2 Front Squat@0.8 : 60:1x3 65:1x3 70:1x3 75:1x3 80:1x3
2.3 RM8:1x8
3.1 75:10x3
3.2 Front Squat@0.8 : 65:1x5 70:1x4 75:1x3 80:1x2 85:1xA1
3.3 RM5:1x5
4.1 60:3x5 # Razbremenitev.
4.2 Front Squat@0.8 : 60:3x3
4.3 Squat Walkout@1 : 95:1x1 # Izstop z drogom in 10 s drže pri 95 % ciljne teže.
5.1 65:8x5
5.2 Front Squat@0.8 : 60:1x4 68:1x4 75:1x4 83:1x4
5.3 RM8:1x8
6.1 73:8x3
6.2 Front Squat@0.8 : 65:1x3 73:1x3 80:1x2 88:1x2
6.3 RM5:1x5
7.1 80:8x3
7.2 Front Squat@0.8 : 70:1x4 78:1x3 85:1x2 93:1xA1
7.3 RM3:1x3
8.1 65:3x5 # Razbremenitev.
8.2 Front Squat@0.8 : 65:3x3
8.3 Squat Walkout@1 : 100:1x1 # Izstop z drogom in 10 s drže pri 100 % ciljne teže.
9.1 70:5x5
9.2 Front Squat@0.8 : 65:1x3 75:1x3 85:1x3
9.3 RM5:1x5
10.1 78:5x4
10.2 Front Squat@0.8 : 70:1x2 80:1x2 90:1x2
10.3 RM3:1x3
11.1 85:5x3
11.2 Front Squat@0.8 : 75:1x3 85:1x2 95:1xA1
11.3 RM2:1x2
12.1 70:3x5 # Razbremenitev.
12.2 Front Squat@0.8 : 70:3x3
12.3 Squat Walkout@1 : 105:1x1 # Izstop z drogom in 10 s drže pri 105 % ciljne teže.
13.1 Front Squat@0.8 : 70:1x3 80:1x2 90:1x1 100:1xA1 # Front squat: do novega maksa.
13.2 T`, { notes: { 'Front Squat': 'Front squat: % od maksa za front squat (ocena: 80 % maksa za počep).' } }),
  V('gillingham-squat', 'squat', 1, 16, 'Brad Gillingham · počep', 'Brad Gillingham · program za počep in mrtvi dvig',
    'Počep 1× na teden brez pasu: 5 × 5 pri 52,5–77,5 % ciljnega maksa, izmenično s 8 × 2 pri 60 % (high bar, ozka stoja). 15. teden težke enojke.', `
1.1 52.5:5x5
2.1 57.5:5x5
3.1 62.5:5x5
4.1 60:8x2
5.1 65:5x5
6.1 70:5x5
7.1 60:8x2
8.1 75:5x5
9.1 60:8x2
10.1 67.5:5x5
11.1 72.5:5x5
12.1 60:8x2
13.1 77.5:5x5
14.1 60:8x2
15.1 T95/100/103
16.1 60:8x2`, { notes: { '1.1': '5 × 5 v 20–30 minutah, 8 × 2 (high bar, ozka stoja) v 10–15 minutah.' } }),
  V('candito-squat', 'squat', 5, 9, 'Candito · napredni počep', 'Jonnie Candito · 9 Week Advanced Squat Program',
    '9 tednov: 1.–3. teden 5× na teden (veliko frekvence), 4.–6. teden 2× (veliko volumna, 5RM), 7.–9. teden 3× (maksimalna moč) do novega maksa. Od 4. tedna odstotki od ciljnega maksa (+3,5 %); 5RM v 6. tednu ga popravi. Od 4. tedna v tedenskem planu zmanjšaj število dni.', `
1.1 75:3x3 | Pin Squat : F:1x8
1.2 75:3x3 | Pause Squat : F:1x8
1.3 75:3x3 | Pin Squat : F:1x6
1.4 75:3x3 | Pin Squat : F:1x3
1.5 75:3x3 | Pause Squat : F:1x3 # Trojka s pavzo naj bo 80–87,5 % maksa; če je precej več ali manj, popravi max.
2.1 90:3x1 75:3x3 | Front Squat : F:1x20 # Lahko tudi 80 % za 3 × 3.
2.2 75:3x3 | Pause Squat : F:5x1 | Good Morning : F:1x20
2.3 75:3x3 | Pin Squat : F:5x1 | Front Squat : F:1x15
2.4 75:3x3 | Pause Squat : F:5x1 | Good Morning : F:1x15
2.5 75:3x3 | Pin Squat : F:5x1
3.1 90:1x3
3.2 80:3x3 # Lahko tudi 85 %.
3.3 80:3x3 # Lahko tudi 85 %.
3.4 80:3x3 # Lahko tudi 85 %.
3.5 80:3x3 # Lahko tudi 85 %.
4.1 main@1.035 : 80:10x3 | Pin Squat : F:1x20
4.2 main@1.035 : 80+2.5kg:5x3 70:5x3 | Pin Squat : F:1x15 # 5–10 setov, 2,5–7,5 kg več kot 1. dan; zadnjih 5 × 3 pri 70 % (brez pasu) le, če si dosegel težo in število setov.
5.1 main@1.035 : 87.5:1x1 80:5x3 77.5:5x3 | Pin Squat : H:1x20 # Enojka 87,5–90 %.
5.2 main@1.035 : 80+2.5kg:5x3 80:5x3 70:5x3 | Pin Squat : H:1x15 # Prvih 5 × 3 do 87,5 %; zadnjih 5 × 3 (70 %, brez pasu) le, če je vse šlo.
6.1 main@1.035 : RM5:1x5[e1rm] # Nov 5RM; iz njega se popravi ciljni max.
6.2 main@1.035 : 75:12x1
7.1 main@1.035 : 90:1x3
7.2 main@1.035 : 75:12x1
7.3 main@1.035 : 90:3x1
8.1 main@1.035 : 90:1x3 # Trojka 90–92,5 %.
8.2 main@1.035 : 75:12x1
8.3 main@1.035 : 90:3x1 | Pin Squat : F:1x3 # Enojke do 92,5 %, a le, če je šla trojka v 1. treningu tega tedna.
9.1 main@1.035 : 70:6x3
9.2 main@1.035 : 75:9x1
9.3 T`, { notes: {
      'Pin Squat': 'Počep s pinov (iz mrtve točke); težki set po občutku.',
      'Pause Squat': 'Počep s pavzo na dnu.'
    } }),
  V('hatch', 'squat', 2, 12, 'Gayle Hatch · počep in front squat', 'Gayle Hatch · 12 Week Squat Program (HatchSquat.com)',
    '12 tednov, 2× na teden: vsak trening padajoča piramida počepa (10 → 1 ponovitev) izmenično s seti front squata. Težki enojki v 7. (100 %) in 11. tednu (102,5 %, nov max).', `
1.1 60:1x10 70:1x8 75:1x6 80:1x4 | Front Squat@0.78 : 60:1x5 70:3x5
1.2 60:1x10 65:1x8 70:1x8 75:1x8 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
2.1 60:1x10 65:1x8 70:1x6 75:1x6 80:1x6 | Front Squat@0.78 : 60:1x5 70:1x5 75:2x5
2.2 60:1x10 70:1x8 75:1x8 80:1x8 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
3.1 65:1x8 70:1x8 80:1x6 85:1x6 | Front Squat@0.78 : 60:1x5 70:1x5 75:1x5 80:1x5
3.2 60:1x10 65:1x10 70:1x8 75:1x8 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
4.1 65:1x8 70:1x8 80:1x6 85:1x6 | Front Squat@0.78 : 70:1x5 75:1x5 80:1x5 85:1x5
4.2 65:1x8 70:1x8 75:1x8 80:1x8 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
5.1 65:1x8 75:1x6 85:1x4 90:1x4 | Front Squat@0.78 : 70:1x5 80:1x4 85:1x3 90:1x3
5.2 65:1x6 75:1x6 80:2x6 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
6.1 70:1x6 80:1x6 90:1x3 95:1x2 | Front Squat@0.78 : 65:1x5 75:1x4 80:2x4
6.2 75:1x4 80:3x4 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
7.1 70:1x5 80:1x5 85:1x2 90:1x3 100:1x1 | Front Squat@0.78 : 65:1x5 75:1x4 80:1x4 85:1x4
7.2 70:1x4 75:1x4 80:1x4 85:1x4 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
8.1 65:1x5 70:1x5 75:1x5 80:1x5 | Front Squat@0.78 : 60:1x5 65:3x5
8.2 65:2x5 70:3x5 | Front Squat@0.78 : 60:4x5
9.1 60:1x5 70:1x3 80:1x2 90:1x2 95:1x1 | Front Squat@0.78 : 65:1x5 75:1x4 80:1x4 85:1x4
9.2 65:1x5 75:3x5 | Front Squat@0.78 : 65:4x5
10.1 60:1x5 65:1x5 70:1x5 75:1x5 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
10.2 60:1x5 65:1x5 70:1x5 75:1x5 | Front Squat@0.78 : 60:1x5 65:1x5 70:2x5
11.1 60:1x5 70:1x3 80:1x2 90:1x2 95:1x1 T102.5 | Front Squat@0.78 : 60:1x5 70:1x5 75:2x5
11.2 60:1x5 65:1x5 70:2x5 | Front Squat@0.78 : 60:1x5 70:1x5 75:1x5 80:1x5
12.1 60:1x5 70:1x5 75:2x5 | Front Squat@0.78 : 65:1x5 70:1x5 75:1x5
12.2 60:1x5 70:1x5 75:2x5 | Front Squat@0.78 : 60:1x5 70:1x5 75:1x5`, { notes: {
      '1.1': 'Izmenjuj: set počepa, nato set front squata.',
      'Front Squat': 'Odstotki od front squat maksa (privzeto 78 % maksa počepa).'
    } }),
  V('coan-peak-sq', 'squat', 1, 12, 'Ed Coan peaking', 'Ed Coan · Peaking Program #1 (12 tednov)',
    '12 tednov, 1× na teden: dve seriji, ponovitve padajo od 10 do 2, teža raste od 70 do 104 % trenutnega maksa. 12. teden nov max (cilj okoli +11 %).', `
1.1 70.4:2x10
2.1 70.4:2x10
3.1 74.1:2x8
4.1 77.7:2x8
5.1 81.5:2x5
6.1 85.2:2x5
7.1 88.9:2x5
8.1 92.6:2x3
9.1 96.3:2x3
10.1 100:2x2
11.1 103.7:2x2
12.1 T100/105/111`, { notes: { '1.1': WARM_OWN } }),
  V('smolov-jr-sq', 'squat', 4, 4, 'Smolov Jr', 'Sergey Smolov · Smolov Jr (3 tedni)',
    '3 tedni, 4× na teden: 6 × 6 @ 70 %, 7 × 5 @ 75 %, 8 × 4 @ 80 %, 10 × 3 @ 85 %; 2. teden +2,5 kg, 3. teden +5 kg na vse dni. Zelo zahtevno: ob njem le malo pomožnega dela. 4. teden nov max.', `
1.1 70:6x6
1.2 75:7x5
1.3 80:8x4
1.4 85:10x3
2.1 70+2.5kg:6x6
2.2 75+2.5kg:7x5
2.3 80+2.5kg:8x4
2.4 85+2.5kg:10x3
3.1 70+5kg:6x6
3.2 75+5kg:7x5
3.3 80+5kg:8x4
3.4 85+5kg:10x3
4.1 T100/104/107`, { notes: { '1.1': 'Počitek 2–5 min med serijami. Če ponovitve niso več čiste, malo zmanjšaj težo.', '2.1': 'Teden 2: +2,5 kg glede na 1. teden.', '3.1': 'Teden 3: +5 kg glede na 1. teden.', '4.1': 'Test po 3–5 dneh počitka.' } }),
];

// ---- bench ---------------------------------------------------------------------------
const BENCH = [
  V('russian-bench', 'bench', 3, 6, 'Ruska rutina za bench', 'LiftVault · 6-tedenski ruski program za bench',
    '6 tednov, 3× na teden po vzoru ruske rutine: 80 % z vedno več ponovitvami, nato do 100 % in na koncu nov max.', `
1.1 80:6x2
1.2 80:6x3
1.3 80:6x2
2.1 80:6x4
2.2 80:6x2
2.3 80:6x5
3.1 80:6x2
3.2 80:6x6
3.3 80:6x2
4.1 85:5x5
4.2 80:6x2
4.3 90:4x4
5.1 80:6x2
5.2 90:3x3
5.3 80:6x2
6.1 100:2x2
6.2 80:6x2
6.3 T100/105`),
  V('warman', 'bench', 1, 10, 'Scott Warman · peaking (2RM)', 'The WeighTrainer · Scott Warman',
    '10 tednov, 1× na teden: 2 seriji, vsak teden 5 kg težje in ponovitev manj (11 → 2), izhodišče je 2RM (≈ 95,5 % maksa). Na koncu nov 2RM.', `
1.1 95.5-35kg:2x11
2.1 95.5-32.5kg:2x10
3.1 95.5-27.5kg:2x9
4.1 95.5-22.5kg:2x8
5.1 95.5-17.5kg:2x7
6.1 95.5-12.5kg:2x6
7.1 95.5-10kg:2x5
8.1 95.5-5kg:2x4
9.1 95.5:2x3
10.1 TR2 # Nov 2RM (cilj: 5 kg nad starim).`, { notes: { '1.1': WARM_OWN } }),
  V('12wk-peak', 'bench', 1, 12, '12-tedenski peaking za bench', 'The WeighTrainer · 12 Week Bench Press Peaking',
    '12 tednov, 1× na teden: iz ciljnega maksa (+10 %) od 55 % × 3 × 6 do 95 % × 3 × 2; 12. teden nov max.', `
1.1 main@1.1 : 55:3x6
2.1 main@1.1 : 55:4x8
3.1 main@1.1 : 60:5x8
4.1 main@1.1 : 65:5x7
5.1 main@1.1 : 70:5x6
6.1 main@1.1 : 75:5x5-6
7.1 main@1.1 : 60:4x4
8.1 main@1.1 : 80:5x5
9.1 main@1.1 : 85:4x4
10.1 main@1.1 : 90:4x3
11.1 main@1.1 : 95:3x2
12.1 T100/105/110`),
  V('weightrainer-1', 'bench', 1, 12, 'WeighTrainer peaking #1', 'The WeighTrainer · Bench Press Peaking Program #1',
    '12 tednov, 1× na teden: 3 × 7 → 2 × 5 → 2 × 3 → 2 × 2, vsak teden ~2 % težje (78 → 104 %); 12. teden nov max (cilj +8,7 %).', `
1.1 78.3:3x7
2.1 80.4:3x7
3.1 82.6:3x7
4.1 84.8:3x7
5.1 87:2x5
6.1 89.1:2x5
7.1 91.3:2x5
8.1 93.5:2x5
9.1 95.7:2x3
10.1 100:2x3
11.1 104:2x2
12.1 T100/104/108.5`),
  V('matrix', 'bench', 2, 10, 'Matrix (Ken Lain)', 'The WeighTrainer · Ken Lain »Matrix«',
    '10 tednov, težek in lahek dan: težka enojka (98 → 105 %) in serije 3 × 10 → 2 × 3, lahek dan 3 × 10 → 2 × 3 pri 44–76 %. 10. teden nov max (cilj +10 %).', `
1.1 98:1x1 55:3x10
1.2 44:3x10
2.1 99:1x1 60:3x9
2.2 48:3x9
3.1 100:1x1 65:3x8
3.2 52:3x8
4.1 101:1x1 70:3x7
4.2 56:3x7
5.1 102:1x1 75:3x6
5.2 60:3x6
6.1 103:1x1 80:3x5
6.2 64:3x5
7.1 104:1x1 85:2x4
7.2 68:2x4
8.1 105:1x1 90:2x3
8.2 72:2x3
9.1 95:1x2
9.2 76:1x2
10.1 T100/106/110`),
  V('mod-matrix', 'bench', 2, 10, 'Modificiran Matrix', 'The WeighTrainer · Modified »Matrix«',
    'Blažja različica Matrixa: enojka 90 → 104 %, nato 2 × 10 → 2 × 3 pri 75–92,5 %; lahek dan 3 × 3 pri 60 %. 10. teden nov max (cilj +8 %).', `
1.1 90:1x1 75:2x10
1.2 60:3x3
2.1 92:1x1 77.5:2x9
2.2 60:3x3
3.1 94:1x1 80:2x8
3.2 60:3x3
4.1 96:1x1 82.5:2x7
4.2 60:3x3
5.1 98:1x1 85:2x6
5.2 60:3x3
6.1 100:1x1 87.5:2x5
6.2 60:3x3
7.1 102:1x1 90:2x4
7.2 60:3x3
8.1 104:1x1 92.5:2x3
8.2 60:3x3
9.1 95:1x2
10.1 T100/104/108`),
  V('6wk-power', 'bench', 2, 7, '6-tedenski power bench', 'The WeighTrainer · 6 Week Power Bench Press',
    '6 tednov, dan A in B: stopnjevanje do 4 × 1 pri 95 %, 3 × 3 pri 85 % ali 3 × 5 pri 75 %; max za izračun vsak drugi trening +2,5 kg. 7. teden nov max (cilj okoli +8 kg).', `
1.1 45:1x10 65:1x5 75:1x3 85:1x2 95:4x1
1.2 45:1x10 65:1x5 75:1x3 85:3x3
2.1 45:1x10 65:1x5 75:3x5
2.2 45m2.5:1x10 65m2.5:1x5 75m2.5:1x3 85m2.5:1x2 95m2.5:4x1
3.1 45m2.5:1x10 65m2.5:1x5 75m2.5:1x3 85m2.5:3x3
3.2 45m2.5:1x10 65m2.5:1x5 75m2.5:3x5
4.1 45m5:1x10 65m5:1x5 75m5:1x3 85m5:1x2 95m5:4x1
4.2 45m5:1x10 65m5:1x5 75m5:1x3 85m5:3x3
5.1 45m5:1x10 65m5:1x5 75m5:3x5
5.2 45m7.5:1x10 65m7.5:1x5 75m7.5:1x3 85m7.5:1x2 95m7.5:4x1
6.1 45m7.5:1x10 65m7.5:1x5 75m7.5:1x3 85m7.5:3x3
6.2 45m7.5:1x10 65m7.5:1x5 75m7.5:3x5
7.1 45m7.9:1x10 65m7.9:1x5 75m7.9:1x3 85m7.9:1x2 T95m7.9/100m7.9`),
  V('gillingham-bench', 'bench', 2, 12, 'Brad Gillingham · raw bench', 'Brad Gillingham · 12-tedenski raw bench',
    'Težek dan: enojka 90 → 102,5 % in 3 × 5 ali 5 × 3 pri 80–90 %; lahek dan izmenično 2 × 8 (65 → 77,5 %) in 8 × 3 pri 60 %. 12 tednov.', `
1.1 90:1x1 80:3x5
1.2 65:2x8
2.1 92.5:1x1 82.5:5x3
2.2 60:8x3
3.1 95:1x1 85:5x3
3.2 67.5:2x8
4.1 97.5:1x1 87.5:5x3
4.2 60:8x3
5.1 92.5:1x1 82.5:3x5
5.2 70:2x8
6.1 95:1x1 85:5x3
6.2 60:8x3
7.1 97.5:1x1 87.5:5x3
7.2 72.5:2x8
8.1 100:1x1 90:5x3
8.2 60:8x3
9.1 95:1x1 82.5:3x5
9.2 75:2x8
10.1 97.5:1x1 85:5x3
10.2 60:8x3
11.1 100:1x1 87.5:5x3
11.2 77.5:2x8
12.1 T100/102.5 90:5x3
12.2 60:8x3`),
  V('kizen-6wk', 'bench', 2, 7, 'Kizen · 6-tedenski bench', 'Kizen · 6 Week Bench Program',
    'Dan 1 težke trojke (77,5 → 90 %) in superserija poševni potisk + face pull, dan 2 volumen pri 65–77,5 %, potisk nad glavo in veslanje. 7. teden nov max.', `
1.1 77.5:8x3 | Incline Dumbbell Press : F:3x10 | Face Pull : F:3x30
1.2 65:4x6-8 | Overhead Press : F:3x5 | Barbell Row : F:3x8-10
2.1 80:6x3 | Incline Dumbbell Press : F:3x10 | Face Pull : F:3x30
2.2 70:3x5 | Overhead Press : F:4x5 | Barbell Row : F:3x8-10
3.1 82.5:5x3 | Incline Dumbbell Press : F:3x10 | Face Pull : F:3x30
3.2 72.5:4x6-8 | Overhead Press : F:5x5 | Barbell Row : F:3x8-10
4.1 85:5x3 | Incline Dumbbell Press : F:3x10 | Face Pull : F:3x30
4.2 75:4x5 | Overhead Press : F:3x5 | Barbell Row : F:3x8-10
5.1 87.5:5x2 | Incline Dumbbell Press : F:3x10 | Face Pull : F:3x30
5.2 77.5:3x3-5 | Overhead Press : F:4x5 | Barbell Row : F:3x8-10
6.1 90:1x2 95:1x1 | Incline Dumbbell Press : F:3x10 | Face Pull : F:3x30
6.2 60:3x5 | Barbell Row : F:3x8-10
7.1 90:1x1 T95/100/103`, { notes: { 'Incline Dumbbell Press': 'Superserija s face pull, RPE 7–9.', 'Overhead Press': 'Potisk nad glavo pri ~70 % svojega maksa.' } }),
  V('nyman', 'bench', 2, 6, 'Patrik Nyman · Prilepin', 'Patrik Nyman · 6-tedenski bench po Prilepinu',
    '6 tednov, 2× na teden: serije po Prilepinovi tabeli pri 73–90 % maksa za bench, 1. dan običajen prijem, 2. dan ozek. Vse ponovitve s pavzo na prsih, eno ponovitev pred odpovedjo. Pomožne za triceps, hrbet in rame.', `
1.1 89:3x2 | JM Press : F:3x8 | Lat Pulldown : F:4x6-10 | Overhead Press : F:3x12 | Tate Press : F:2x16
1.2 Close-grip Bench Press@1! : 82:5x3 | Overhead Triceps Extension : F:3x12 | Face Pull : F:3x8-12 | Lateral Raise : F:3x12-16 | Hammer Curl : F:3x12-16
2.1 80:5x3 | JM Press : F:3x8 | Lat Pulldown : F:4x6-10 | Overhead Press : F:3x12 | Tate Press : F:2x16
2.2 Close-grip Bench Press@1! : 85:5x3 | Overhead Triceps Extension : F:3x12 | Face Pull : F:3x8-12 | Lateral Raise : F:3x12-16 | Hammer Curl : F:3x12-16
3.1 85:5x3 | JM Press : F:3x8 | Lat Pulldown : F:4x6-10 | Overhead Press : F:3x12 | Tate Press : F:2x16
3.2 Close-grip Bench Press@1! : 73:6x3 | Overhead Triceps Extension : F:3x12 | Face Pull : F:3x8-12 | Lateral Raise : F:3x12-16 | Hammer Curl : F:3x12-16
4.1 90:3x2 | JM Press : F:3x8 | Lat Pulldown : F:4x6-10 | Overhead Press : F:3x12 | Tate Press : F:2x16
4.2 Close-grip Bench Press@1! : 82:5x3 | Overhead Triceps Extension : F:3x12 | Face Pull : F:3x8-12 | Lateral Raise : F:3x12-16 | Hammer Curl : F:3x12-16
5.1 80:5x3 | JM Press : F:3x8 | Lat Pulldown : F:4x6-10 | Overhead Press : F:3x12 | Tate Press : F:2x16
5.2 Close-grip Bench Press@1! : 85:5x3 | Overhead Triceps Extension : F:3x12 | Face Pull : F:3x8-12 | Lateral Raise : F:3x12-16 | Hammer Curl : F:3x12-16
6.1 86:5x3 | JM Press : F:3x8 | Lat Pulldown : F:4x6-10 | Overhead Press : F:3x12 | Tate Press : F:2x16
6.2 Close-grip Bench Press@1! : 73:5x3 | Overhead Triceps Extension : F:3x12 | Face Pull : F:3x8-12 | Lateral Raise : F:3x12-16 | Hammer Curl : F:3x12-16`, { notes: { '1.1': 'Vse ponovitve s pavzo na prsih, eksplozivno; serija naj se konča eno ponovitev pred odpovedjo.' } }),
  V('monolith', 'bench', 2, 6, 'Benching the Monolith (5/3/1)', 'Jim Wendler · 5/3/1 Benching the Monolith (različica u/benchpolkov)',
    '6 tednov, 2× na teden po 5/3/1 z delovnim maksom 85 %: ponedeljek 5/3/1 valovi s 5 seti po 5 pri vrhu, petek veliko setov po 5 pri 50–75 %. Po 3 tednih +2,5 kg na delovni max. Zgibi in face pulli po 100 ponovitev.', `
1.1 main@0.85 : 70:1x5 80:1x5 90:5x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
1.2 main@0.85 : 70:10x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
2.1 main@0.85 : 65:1x5 75:1x5 85:5x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
2.2 main@0.85 : 50:10x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
3.1 main@0.85 : 75:1x5 85:1x5 95:5x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
3.2 main@0.85 : 75:10x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
4.1 main@0.85 : 70+2.5kg:1x5 80+2.5kg:1x5 90+2.5kg:5x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
4.2 main@0.85 : 60+2.5kg:12x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
5.1 main@0.85 : 65+2.5kg:1x5 75+2.5kg:1x5 85+2.5kg:5x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
5.2 main@0.85 : 55+2.5kg:15x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
6.1 main@0.85 : 75+2.5kg:1x5 85+2.5kg:1x5 95+2.5kg:5x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20
6.2 main@0.85 : 75+2.5kg:12x5 | Chin-ups : BW:5x20 | Face Pull : F:5x20`, { notes: {
      'Chin-ups': 'Skupaj 100 ponovitev v poljubnem številu setov.',
      'Face Pull': 'Skupaj 100 ponovitev v poljubnem številu setov.'
    } }),
  V('pyramid-4', 'bench', 5, 4, 'Piramida za bench · 4 tednov', 'Fitness Volt · 4 Week Bench Press Pyramid',
    '4 tedne, 5× na teden: vsak dan 3 × 3 (70 → 85 %), ob ponedeljkih težke enojke, poleg pa bench z ozkim prijemom, pin press ali OHP. Zadnji teden 10 × 3 pri 85 %, 5RM in nov max. Pin press nad maksom v 3. tednu je 3 × 3 kot v daljših različicah (v tej preglednici piše 3 × 12).', `
1.1 70:3x3 | Slingshot Bench Press : F:3x8
1.2 70:3x3 | Overhead Press : F:3x6
1.3 75:3x3 | Slingshot Bench Press : F:3x6
1.4 75:3x3 | Overhead Press : F:3x3
1.5 75:3x3 | Slingshot Bench Press : F:3x3
2.1 87.5:3x1 75:3x3
2.2 75:3x3 | Low Pin Press : F:3x6
2.3 75:3x3 | High Pin Press : F:3x6
2.4 80:3x3 | Low Pin Press : F:3x3
2.5 80:3x3 | High Pin Press : F:3x3
3.1 90:3x1 80:3x3
3.2 80:3x3 | Slingshot Bench Press : F:3x12
3.3 80:3x3 | Overhead Press : F:3x12
3.4 85:3x3 | Slingshot Bench Press : F:3x10
3.5 High Pin Press@1 : 105:3x3
4.1 85:10x3 | Slingshot Bench Press : F:1xA
4.2 RM5:1x5 | Overhead Press : F:1xA
4.3 T`, { notes: {
      'Slingshot Bench Press': 'Bench z ozkim prijemom in Slingshotom (brez njega navaden bench z ozkim prijemom).',
      'Low Pin Press': 'Bench s pinov tik nad prsmi (iz mrtve točke).',
      'High Pin Press': 'Bench s pinov nekaj cm pod zaklepom komolcev (zadnji del giba).'
    } }),
  V('pyramid-6', 'bench', 5, 6, 'Piramida za bench · 6 tednov', 'Fitness Volt · 6 Week Bench Press Pyramid',
    '6 tednov, 5× na teden (zadnja 3 tedne 2×): vsak dan 3 × 3 (70 → 80 %), ob ponedeljkih težke enojke; nato 10 × 3 pri 85 %, 5RM, nadmaksimalni pin press in nov max.', `
1.1 70:3x3 | Slingshot Bench Press : F:3x8
1.2 70:3x3 | Overhead Press : F:3x6
1.3 70:3x3 | Slingshot Bench Press : F:3x6
1.4 70:3x3 | Overhead Press : F:3x3
1.5 70:3x3 | Slingshot Bench Press : F:3x3
2.1 87.5:3x1 75:3x3
2.2 75:3x3 | Low Pin Press : F:3x6
2.3 75:3x3 | High Pin Press : F:3x6
2.4 75:3x3 | Low Pin Press : F:3x3
2.5 75:3x3 | High Pin Press : F:3x3
3.1 90:3x1 80:3x3
3.2 80:3x3 | Slingshot Bench Press : F:3x12
3.3 80:3x3 | Overhead Press : F:3x12
3.4 80:3x3 | Slingshot Bench Press : F:3x10
3.5 80:3x3 | Overhead Press : F:3x10
4.1 85:10x3 | Slingshot Bench Press : F:1xA
4.2 85:10x3 | Overhead Press : F:1xA
5.1 90:3x3
5.2 RM5:1x5 85:4x3 85:1xA
6.1 High Pin Press@1 : 105:3x3
6.2 RM5:1x5 85:4x3 85:1xA
6.3 T`, { notes: {
      'Slingshot Bench Press': 'Bench z ozkim prijemom in Slingshotom (brez njega navaden bench z ozkim prijemom).',
      'Low Pin Press': 'Bench s pinov tik nad prsmi (iz mrtve točke).',
      'High Pin Press': 'Bench s pinov nekaj cm pod zaklepom komolcev (zadnji del giba).'
    } }),
  V('pyramid-8', 'bench', 5, 8, 'Piramida za bench · 8 tednov', 'Fitness Volt · 8 Week Bench Press Pyramid',
    '8 tednov, 5× na teden (pozneje 2–4×): vsak dan 3 × 3 (70 → 82,5 %), ob ponedeljkih težke enojke in 5 × 3 pri 87,5 %; nato taper s 5RM in nadmaksimalnim pin pressom do novega maksa.', `
1.1 70:3x3 | Slingshot Bench Press : F:3x8
1.2 70:3x3 | Overhead Press : F:3x6
1.3 70:3x3 | Slingshot Bench Press : F:3x6
1.4 70:3x3 | Overhead Press : F:3x3
1.5 70:3x3 | Slingshot Bench Press : F:3x3
2.1 87.5:3x1 75:3x3
2.2 75:3x3 | Low Pin Press : F:3x6
2.3 75:3x3 | High Pin Press : F:3x6
2.4 75:3x3 | Low Pin Press : F:3x3
2.5 75:3x3 | High Pin Press : F:3x3
3.1 90:3x1 80:3x3
3.2 80:3x3 | Slingshot Bench Press : F:3x12
3.3 80:3x3 | Overhead Press : F:3x12
3.4 80:3x3 | Slingshot Bench Press : F:3x10
3.5 80:3x3 | Overhead Press : F:3x10
4.1 85:10x3 | Slingshot Bench Press : F:1xA
4.2 85:10x3 | Overhead Press : F:1xA
5.1 90:3x1 87.5:5x3
5.2 80:3x3 | Slingshot Bench Press : F:3x8
5.3 High Pin Press@1 : 100:3x3
5.4 80:3x3 | Overhead Press : F:3x8
6.1 92.5:3x1 87.5:5x1
6.2 82.5:3x3 | Slingshot Bench Press : F:3x6
6.3 82.5:3x3 | Slingshot Bench Press : F:3x6
6.4 82.5:3x3 | Overhead Press : F:3x6
7.1 90:3x3
7.2 RM5:1x5 85:5x3
8.1 High Pin Press@1 : 105:3x3
8.2 T`, { notes: {
      'Slingshot Bench Press': 'Bench z ozkim prijemom in Slingshotom (brez njega navaden bench z ozkim prijemom).',
      'Low Pin Press': 'Bench s pinov tik nad prsmi (iz mrtve točke).',
      'High Pin Press': 'Bench s pinov nekaj cm pod zaklepom komolcev (zadnji del giba).'
    } }),
  V('pyramid-10', 'bench', 5, 10, 'Piramida za bench · 10 tednov', 'Fitness Volt · 10 Week Bench Press Pyramid',
    '10 tednov, 5× na teden (pozneje 2–4×): najprej 5 × 3 in 3 × 3 (70 → 80 %), ob ponedeljkih težke enojke; nato 10 × 3 pri 85 %, enojke 92,5 %, 5RM in nov max.', `
1.1 70:3x3 | Slingshot Bench Press : F:3x8
1.2 70:3x3 | Overhead Press : F:3x6
1.3 70:3x3 | Slingshot Bench Press : F:3x6
1.4 70:3x3 | Overhead Press : F:3x3
1.5 70:3x3 | Slingshot Bench Press : F:3x3
2.1 70:5x3 | Slingshot Bench Press : F:3x8
2.2 70:5x3 | Overhead Press : F:3x6
2.3 70:5x3 | Slingshot Bench Press : F:3x6
2.4 70:5x3 | Overhead Press : F:3x3
2.5 70:5x3 | Slingshot Bench Press : F:3x3
3.1 87.5:3x1 75:3x3
3.2 75:3x3 | Low Pin Press : F:3x6
3.3 75:3x3 | High Pin Press : F:3x6
3.4 75:3x3 | Low Pin Press : F:3x3
3.5 75:3x3 | High Pin Press : F:3x3
4.1 75:5x3 | Slingshot Bench Press : F:3x8
4.2 75:5x3 | Overhead Press : F:3x6
4.3 75:5x3 | Slingshot Bench Press : F:3x6
4.4 70:3x3 | Overhead Press : F:3x3
4.5 70:3x3 | Slingshot Bench Press : F:3x3
5.1 90:3x1 80:3x3
5.2 80:3x3 | Slingshot Bench Press : F:3x12
5.3 80:3x3 | Overhead Press : F:3x12
5.4 80:3x3 | Slingshot Bench Press : F:3x10
5.5 80:3x3 | Overhead Press : F:3x10
6.1 85:10x3 | Slingshot Bench Press : F:1xA
6.2 85:10x3 | Overhead Press : F:1xA
7.1 92.5:3x1
7.2 85:3x3
7.3 85:3x3
7.4 85:3x3
8.1 85:10x3 | Slingshot Bench Press : F:1xA
8.2 85:10x3 | Overhead Press : F:1xA
9.1 90:3x3
9.2 RM5:1x5 85:5x3
10.1 High Pin Press@1 : 105:3x3
10.2 T`, { notes: {
      'Slingshot Bench Press': 'Bench z ozkim prijemom in Slingshotom (brez njega navaden bench z ozkim prijemom).',
      'Low Pin Press': 'Bench s pinov tik nad prsmi (iz mrtve točke).',
      'High Pin Press': 'Bench s pinov nekaj cm pod zaklepom komolcev (zadnji del giba).'
    } }),
  V('slingshot-5wk', 'bench', 1, 5, 'Mark Bell · Slingshot (30 dni)', 'Mark Bell · Sling Shot 5 Week Bench Program »Stronger in 30 Days«',
    '5 tednov, 1× na teden: bench s pavzo (4 × 6 → 6 × 4 pri 75 %, nato 3 × 2 pri 85 %) in nadmaksimalni bench s Slingshotom, poleg supersetov za prsi, hrbet in triceps. 5. teden nov max (cilj +2,5–10 %).', `
1.1 75:4x6 | Slingshot Bench Press@1 : 80:3x3 | Incline Dumbbell Press : F:4x10 | Barbell Row : F:4x10 | Overhead Triceps Extension : F:4x10 | Lat Pulldown : F:4x10 | Push-ups : BW:4x25 | Face Pull : F:4x25
2.1 75:5x5 | Slingshot Bench Press@1 : 80:3x3 | Incline Dumbbell Press : F:4x10 | Barbell Row : F:4x10 | Overhead Triceps Extension : F:4x10 | Lat Pulldown : F:4x10 | Push-ups : BW:4x25 | Face Pull : F:4x25
3.1 75:6x4 | Slingshot Bench Press@1 : 85:3x3 | Incline Dumbbell Press : F:4x10 | Barbell Row : F:4x10 | Overhead Triceps Extension : F:4x10 | Lat Pulldown : F:4x10 | Push-ups : BW:4x25 | Face Pull : F:4x25
4.1 85:3x2 | Slingshot Bench Press@1 : 90:3x1 | Incline Dumbbell Press : F:4x10 | Barbell Row : F:4x10
5.1 30:1x10 45:1x10 60:1x5 70:1x3 85:1x1 95:1x1 T102.5/105/107.5/110`, { notes: {
      '1.1': 'Vse ponovitve bencha s pavzo na prsih. Pomožne vaje v supersetih po dve, 4 krogi, 90 s počitka.',
      'Slingshot Bench Press': 'S Slingshotom (3–4 seti); brez njega board press z 2 deskama.'
    } }),
  V('deathbench', 'bench', 2, 11, 'Disbrow · Deathbench (10 × 3)', 'M. Disbrow · Deathbench 10x3',
    '10 tednov, 2× na teden: 1. dan 10 težkih setov (5 × 3, 3 × 3, 2 × 2) od 80 % in vsak teden +1,5 %, 2. dan 5 × 5 pri 75 % (od 6. tedna s pavzo) in veliko pomožnih vaj za prsi in triceps.', `
1.1 80:5x3 81.5:3x3 83:2x2 | Floor Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
1.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
2.1 81.5:5x3 83:3x3 84.5:2x2 | Slingshot Bench Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
2.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
3.1 83:5x3 84.5:3x3 86:2x2 | Close-grip Bench Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
3.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
4.1 84.5:5x3 86:3x3 87.5:2x2 | Floor Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
4.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
5.1 86:5x3 87.5:3x3 89:2x2 | Slingshot Bench Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
5.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
6.1 87.5:5x3 89:3x3 90.5:2x2 | Close-grip Bench Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
6.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
7.1 89:5x3 90.5:3x3 92:2x2 | Floor Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
7.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
8.1 90.5:5x3 92:3x3 93.5:2x2 | Slingshot Bench Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
8.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
9.1 92:5x3 93.5:3x3 95:2x2 | Floor Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
9.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
10.1 93.5:5x3 95:3x3 96.5:2x2 | Close-grip Bench Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
10.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
11.1 T # Izvirnik se tu konča; preveri nov max.`, { notes: {
      '1.1': 'Pomožne vaje pri RPE 8. Treninga razmakni (npr. nedelja/sreda).',
      'Floor Press': 'Bench s tal (brez nog).',
      'Slingshot Bench Press': 'S Slingshotom; brez njega board press.'
    } }),
  V('deathbench-taper', 'bench', 2, 10, 'Disbrow · Deathbench (taper)', 'M. Disbrow · Deathbench 10x3, različica s taperjem',
    'Kot Deathbench, a od 6. tedna manj setov in višji odstotki (do 96,5 %), lažja 2. dneva v 4. in 8. tednu; 10. teden dvojke do odpovedi za nov max.', `
1.1 80:5x3 81.5:3x3 83:2x2 | Floor Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
1.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
2.1 81.5:5x3 83:3x3 84.5:2x2 | Slingshot Bench Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
2.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
3.1 83:5x3 84.5:3x3 86:2x2 | Close-grip Bench Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
3.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
4.1 84.5:5x3 86:3x3 87.5:2x2 | Floor Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
4.2 55:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
5.1 86:5x3 87.5:3x3 89:2x2 | Slingshot Bench Press : F:5x5 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
5.2 75:5x5 | Incline Bench Press : F:5x8 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
6.1 87.5:5x3 90.5:3x2 | Close-grip Bench Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
6.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
7.1 90.5:5x3 93.5:3x2 | Floor Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
7.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
8.1 93.5:5x2 96.5:3x2 | Slingshot Bench Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
8.2 55:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
9.1 96.5:5x2 | Floor Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25
9.2 75:5x5 | Incline Bench Press : F:5x5 | Dumbbell Bench Press : F:5x15 | Incline Dumbbell Press : F:5x10 | Close-grip Bench Press : F:3x8 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Bench s pavzo na prsih.
10.1 98:1x2 99.5:1x2 TR2 | Close-grip Bench Press : F:5x3 | Skullcrusher : F:5x12 | Triceps Pushdown : F:5x20 | Ab Wheel Rollout : BW:5x25 # Dvojke do odpovedi: vsak set malo težje, nov max iz najtežje dvojke.`, { notes: {
      '1.1': 'Pomožne vaje pri RPE 8. Treninga razmakni (npr. nedelja/sreda).',
      'Floor Press': 'Bench s tal (brez nog).',
      'Slingshot Bench Press': 'S Slingshotom; brez njega board press.'
    } }),
  V('candito-bench', 'bench', 5, 6, 'Candito · napredni bench', 'Jonnie Candito · Advanced Bench Program (2020)',
    '6 tednov: 1.–3. teden 5× na teden (3 × 3 pri 70–80 %, ob ponedeljkih težke enojke, poleg bench z ozkim prijemom, OHP ali pin press), 4.–6. teden 2× od ciljnega maksa (+3 %): 10 × 3, 5RM, nadmaksimalni pin press in nov max.', `
1.1 70:3x3 | Close-grip Bench Press : F:3x8
1.2 70:3x3 | Overhead Press : F:3x6
1.3 70:3x3 | Close-grip Bench Press : F:3x6
1.4 70:3x3 | Overhead Press : F:3x3
1.5 70:3x3 | Close-grip Bench Press : F:3x3 # Po 5 zaporednih dneh 2 dneva počitka.
2.1 87.5:3x1 75:3x3
2.2 75:3x3 | Low Pin Press : F:3x6
2.3 75:3x3 | High Pin Press : F:3x6
2.4 75:3x3 | Low Pin Press : F:3x3
2.5 75:3x3 | High Pin Press : F:3x3
3.1 90:3x1 75:3x3 # 3 × 3 pri 75–80 %.
3.2 75:3x3 | Close-grip Bench Press : F:3x12 # 3 × 3 pri 75–80 %.
3.3 75:3x3 | Overhead Press : F:3x12
3.4 75:3x3 | Close-grip Bench Press : F:3x10
3.5 75:3x3 | Overhead Press : F:3x10
4.1 main@1.03 : 80:10x3 | Close-grip Bench Press : F:1x15-20 # 80–82,5 % ciljnega maksa. Pomožna: en set do (skoraj) 20 ponovitev.
4.2 main@1.03 : 80+2.5kg:5x3 | Overhead Press : F:1x15-20 # 5–10 setov; raje težje in 5 setov kot lažje in 10. Če gre vseh 10 brez bolečin, še 5 × 3 pri 80 % s 3 s pavze.
5.1 main@1.03 : 87.5:3x3 # 87,5–90 % ciljnega maksa.
5.2 main@1.03 : RM5:1x5 85:5x3
6.1 High Pin Press@1.03 : 107.5:3x3
6.2 T # Cilj: vsaj ciljni max.`, { notes: {
      '1.1': 'Pomožne vaje pri RPE ~9.',
      'Low Pin Press': 'Bench s pinov tik nad prsmi (iz mrtve točke).',
      'High Pin Press': 'Bench s pinov nekaj cm pod zaklepom komolcev (zadnji del giba).'
    } }),
  V('tiger-shark', 'bench', 3, 6, 'Tiger Shark (Nik D)', 'Niklas Damb · Tiger Shark Bench Press Program',
    '6 tednov, 3× na teden: veliko setov bencha pri 82,5 %, poleg incline bench (od 3RM) ali sede OHP (od 5RM) in pomožne vaje z ročkami pri RPE 9. 4. teden kontrolna trojka, 6. teden nov max. Za srednje in napredne.', `
1.1 82.5:6x3 | Incline Bench Press@0.75 : 82.5:4x8 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
1.2 82.5:6x4 | Overhead Press@0.53 : 85:4x8 | Floor Press : F:3x5 | Incline Dumbbell Press : F:3x10 | Dumbbell Fly : F:3x15
1.3 82.5:6x3 | Incline Bench Press@0.75 : 82.5:4x8 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
2.1 82.5:6x5 | Incline Bench Press@0.75 : 85:4x8 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
2.2 82.5:6x3 | Overhead Press@0.53 : 87.5:4x8 | Floor Press : F:3x5 | Incline Dumbbell Press : F:3x10 | Dumbbell Fly : F:3x15
2.3 82.5:6x6 | Incline Bench Press@0.75 : 85:4x8 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
3.1 82.5:6x3 | Incline Bench Press@0.75 : 92.5:4x6 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
3.2 82.5:6x6 | Overhead Press@0.53 : 95:4x6 | Floor Press : F:3x5 | Incline Dumbbell Press : F:3x10 | Dumbbell Fly : F:3x15
3.3 82.5:6x3 | Incline Bench Press@0.75 : 92.5:4x6 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
4.1 85.5:5x5 | Incline Bench Press@0.75 : 95:4x6 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
4.2 82.5:6x3 | Overhead Press@0.53 : 95:4x6 | Floor Press : F:3x5 | Incline Dumbbell Press : F:3x10 | Dumbbell Fly : F:3x15
4.3 93:1x3 87.5:4x4 | Incline Bench Press@0.75 : 95:4x8 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15 # Kontrolni dan: trojka pri 93 %. Če gredo le 2 ponovitvi, program začni znova.
5.1 82.5:6x3 | Incline Bench Press@0.75 : 95:4x5 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
5.2 92.5:3x3 | Overhead Press@0.53 : 100:3x5 | Floor Press : F:3x5 | Incline Dumbbell Press : F:3x10 | Dumbbell Fly : F:3x15
5.3 82.5:6x3 | Incline Bench Press@0.75 : 95:4x5 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15 | Skullcrusher : F:3x15
6.1 100:2x2 | Incline Bench Press@0.75 : 100:3x5 | Dumbbell Shoulder Press : F:3x10 | Dumbbell Fly : F:4x15
6.2 82.5:6x2 | Dumbbell Fly : F:3x15
6.3 T`, { notes: {
      '1.1': 'Pomožne vaje pri RPE 9; med treningi za potiske vsaj dan premora.',
      'Incline Bench Press': 'Odstotki od 3RM na poševni klopi (privzeto ~75 % maksa bencha).',
      'Overhead Press': 'Sede; odstotki od 5RM (privzeto ~53 % maksa bencha).'
    } }),
  V('cube-predator', 'bench', 2, 6, 'Cube Predator (Brandon Lilly)', 'Brandon Lilly · Cube Predator Bench Cycle (Juggernaut, 2014)',
    '6 tednov, 2× na teden: lahki dan (5 × 3 od 70 % in AMAP seti, bench z ozkim prijemom) in težki dan v soboto (do 5 × 3 pri 80 %, dvojke, enojke, incline bench); veliko pomožnih vaj z ročkami. 6. teden nov rekord.', `
1.1 50:1x8 60:1x5 70:5x3 60:2xA | Close-grip Bench Press@0.93 : 70:3xA | Incline Dumbbell Press : F:1x12 F:1x10 F:1x8 F:1x5-6 | Skullcrusher : F:1x12 F:1x10 F:1x8 F:1x6 F:1x5 | Arnold Press : F:4x12 | Dumbbell Fly : F:4x10 | Barbell Row : F:4x10
1.2 50:1x8 60:1x6 70:1x5 80:5x3 70:2xA | Neutral Grip Dumbbell Press : F:1x10 F:1x8 F:1x6 F:1x5 | Incline Bench Press@0.8 : 70:3x5 | Overhead Triceps Extension : F:4x15 | Lat Pulldown : F:4x12 | Overhead Press : F:4x12
2.1 55:1x8 65:1x5 75:5x3 65:2xA | Close-grip Bench Press@0.93 : 75:3xA | Incline Dumbbell Press : F:1x12 F:1x10 F:1x8 F:1x5-6 | Skullcrusher : F:1x12 F:1x10 F:1x8 F:1x6 F:1x5 | Arnold Press : F:4x12 | Dumbbell Fly : F:4x10 | Barbell Row : F:4x10
2.2 50:1x8 60:1x6 70:1x5 80:1x3 85:4x2 65:2xA | Neutral Grip Dumbbell Press : F:1x10 F:1x8 F:1x6 F:1x5 | Incline Bench Press@0.8 : 75:3x4 | Overhead Triceps Extension : F:4x15 | Lat Pulldown : F:4x12 | Overhead Press : F:4x12
3.1 50:1x8 60:1x8 70:1x5 80:5x3 55:2xA | Close-grip Bench Press@0.93 : 70:2xA | Incline Dumbbell Press : F:1x12 F:1x10 F:1x8 F:1x5-6 | Skullcrusher : F:1x12 F:1x10 F:1x8 F:1x6 F:1x5 | Arnold Press : F:4x12 | Dumbbell Fly : F:4x10 | Barbell Row : F:4x10
3.2 50:1x8 60:1x6 70:1x5 80:5x3 70:2xA | Neutral Grip Dumbbell Press : F:1x10 F:1x8 F:1x6 F:1x5 | Incline Bench Press@0.8 : 80:3x3 | Overhead Triceps Extension : F:4x15 | Lat Pulldown : F:4x12 | Overhead Press : F:4x12
4.1 50:1x8 60:1x8 70:1x5 80:1x3 85:4x3 60:2xA | Close-grip Bench Press@0.93 : 75:2xA | Incline Dumbbell Press : F:1x12 F:1x10 F:1x8 F:1x5-6 | Skullcrusher : F:1x12 F:1x10 F:1x8 F:1x6 F:1x5 | Arnold Press : F:4x12 | Dumbbell Fly : F:4x10 | Barbell Row : F:4x10
4.2 50:1x8 60:1x6 70:1x5 80:1x3 90:3x1 80:2xA | Neutral Grip Dumbbell Press : F:1x10 F:1x8 F:1x6 F:1x5 | Incline Bench Press@0.8 : 75:3x3 | Overhead Triceps Extension : F:4x15 | Lat Pulldown : F:4x12 | Overhead Press : F:4x12
5.1 50:1x8 60:1x8 70:1x5 80:1x3 85:1x2 90:1x1 | Close-grip Bench Press@0.93 : 75:2xA | Incline Dumbbell Press : F:1x12 F:1x10 F:1x8 F:1x5-6 | Skullcrusher : F:1x12 F:1x10 F:1x8 F:1x6 F:1x5 | Arnold Press : F:4x12 | Dumbbell Fly : F:4x10 | Barbell Row : F:4x10
5.2 50:1x8 60:1x6 70:1x5 80:1x3 90:1x1 92.5:1x1 95:1x1 | Neutral Grip Dumbbell Press : F:1x10 F:1x8 F:1x6 F:1x5 | Incline Bench Press@0.8 : 70:5x3 | Overhead Triceps Extension : F:4x15 | Lat Pulldown : F:4x12 | Overhead Press : F:4x12
6.1 50:1x8 60:1x8 70:3x5 | Close-grip Bench Press@0.93 : 65:2xA | Incline Dumbbell Press : F:1x12 F:1x10 F:1x8 F:1x5-6
6.2 50:1x5 60:1x3 70:1x3 80:1x2 90:1x1 95:1x1 T100 # Ko je rekord postavljen, je trening končan.`, { notes: {
      '1.1': 'Prvi seti so ogrevalni (50–70 %). AMAP seti: čim več čistih ponovitev.',
      'Close-grip Bench Press': 'Odstotki od maksa z ozkim prijemom (privzeto 93 % maksa bencha).',
      'Incline Bench Press': 'Odstotki od maksa na poševni klopi (privzeto 80 % maksa bencha).',
      'Incline Dumbbell Press': 'Vsak set težje.',
      'Skullcrusher': 'Z EZ drogom, vsak set težje.',
      'Neutral Grip Dumbbell Press': 'Dlani obrnjene druga proti drugi, spuščaj proti pazduham; vsak set težje.'
    } }),
  V('empire-5x', 'bench', 5, 5, 'Empire Barbell · visoka frekvenca', 'Empire Barbell · High Frequency Bench Press Program (5x)',
    '5 tednov, 3–5× na teden: izmenjujejo se težki seti (do 95 %), AMAP seti, rest-pause in lahki seti po 15 ponovitev; vsak dan veliko dela za hrbet, rame in roke. 5. teden nov max.', `
1.1 70:2x5 70:1xA | External Rotation : F:3x12-15 | Barbell Row : F:5x8-10 | Hammer Curl : F:5x8
1.2 80:10x3 | Dumbbell Clean : F:3x12-15 | Rear Delt Fly : F:5x15 | Lat Pulldown : F:4x10-12 | Reverse Curl : F:5x10-12
1.3 55:5x15 | External Rotation : F:3x12-15 | Upright Row : F:3x8-10 | One-arm Dumbbell Row : F:2x20 | Incline Dumbbell Curl : F:5x12-15
2.1 85:1x3 75:5x3 | Dumbbell Clean : F:3x12-15 | Rear Delt Fly : F:5x10 | Barbell Row : F:5x8-10 | Hammer Curl : F:5x8
2.2 55:3xA | External Rotation : F:3x12-15 | Rear Delt Fly : F:5x15 | Lat Pulldown : F:4x10-12 | Reverse Curl : F:5x10-12 # Rest-pause: serija do skoraj odpovedi, 10–15 s počitka, nadaljuj; ponavljaj.
2.3 75:4x5 75:1xA | Dumbbell Clean : F:3x12-15 | Upright Row : F:3x8-10 | One-arm Dumbbell Row : F:3x12-15 | Incline Dumbbell Curl : F:5x12-15
2.4 60:5x15 | External Rotation : F:3x12-15 | Rear Delt Fly : F:5x10 | Barbell Row : F:5x8-10 | Hammer Curl : F:5x8
2.5 85:8x2 | Dumbbell Clean : F:3x12-15 | Rear Delt Fly : F:5x15 | Lat Pulldown : F:4x10-12 | Reverse Curl : F:5x10-12
3.1 60:3xA | Dumbbell Clean : F:3x12-15 | Upright Row : F:3x8-10 | One-arm Dumbbell Row : F:3x12-15 | Incline Dumbbell Curl : F:5x12-15 # Rest-pause: serija do skoraj odpovedi, 10–15 s počitka, nadaljuj; ponavljaj.
3.2 90:1x2 80:5x2 | External Rotation : F:3x12-15 | Rear Delt Fly : F:5x15 | Barbell Row : F:5x8-10 | Reverse Curl : F:5x10-12
3.3 80:2x4 80:1xA | External Rotation : F:3x12-15 | Rear Delt Fly : F:5x10 | Lat Pulldown : F:4x10-12 | Hammer Curl : F:5x8
3.4 90:6x1 | Dumbbell Clean : F:3x12-15 | Upright Row : F:3x8-10 | One-arm Dumbbell Row : F:3x12-15 | Incline Dumbbell Curl : F:5x12-15
4.1 65:5x15 | External Rotation : F:3x12-15 | Rear Delt Fly : F:5x10 | Barbell Row : F:5x8-10 | Hammer Curl : F:5x8
4.2 95:1x1 85:5x1 | Dumbbell Clean : F:3x12-15 | Upright Row : F:3x8-10 | Lat Pulldown : F:4x10-12 | Reverse Curl : F:5x10-12
4.3 85:2x3 85:1xA | External Rotation : F:3x12-15 | Rear Delt Fly : F:5x15 | One-arm Dumbbell Row : F:3x12-15 | Incline Dumbbell Curl : F:5x12-15
5.1 65:5x15 | Dumbbell Clean : F:3x12-15 | Rear Delt Fly : F:5x10 | Barbell Row : F:5x8-10 | Hammer Curl : F:5x8
5.2 T`, { notes: {
      'External Rotation': 'Zunanja rotacija ramen (elastika ali kabel).',
      'Dumbbell Clean': 'Lahki nadlahtni »clean« z ročkami za ramena.'
    } }),
  V('sheiko-bench', 'bench', 3, 14, 'Sheiko · samo bench', 'Boris Sheiko · Bench Press Only (power35.ru)',
    '14 tednov, 3× na teden: veliko setov pri 50–85 % (pogosto dva bloka bencha v enem treningu), sredi tedna piramida gor in dol, board press, širok in ozek prijem; postopno do enojk pri 90–100 % in tekme/testa. Počep iz izvirnika je izpuščen.', `
1.1 50:1x5 60:1x4 70:2x3 75:5x3 50:1x5 60:1x5 70:4x4 | Incline Bench Press : F:5x5 | Dumbbell Fly : F:5x8 | Lat Pulldown : F:5x8 # Drugi blok bencha (v izvirniku po počepu).
1.2 50:1x5 60:1x5 70:2x4 75:2x3 80:2x2 75:2x3 70:1x4 60:1x5 50:1x6 | Back Extension : F:5x10 | Board Press : F:10x3 | Dips : F:6x6 | Triceps Pushdown : F:5x8 | Good Morning : F:8x8
1.3 50:1x5 60:1x4 70:2x3 80:5x2 | Close-grip Bench Press@1 : 50:1x5 60:2x4 65:5x3 | Dumbbell Fly : F:5x8 | Lat Pulldown : F:5x8 | Crunch : F:5x15
2.1 50:1x5 60:1x4 70:2x3 80:5x2 55:1x5 65:1x4 75:5x3 | Dumbbell Fly : F:5x8 | Lat Pulldown : F:5x10 | Crunch : F:5x15 # Drugi blok bencha (v izvirniku po počepu).
2.2 50:1x6 60:1x5 70:2x4 75:2x3 80:2x2 85:2x1 80:2x2 75:2x3 65:1x5 55:1x7 | Back Extension : F:5x8 | Board Press : F:8x3 | Triceps Pushdown : F:5x10 | Dumbbell Curl : F:5x10 | Good Morning : F:4x8
2.3 50:1x5 60:1x4 70:2x3 80:5x3 50:1x6 60:1x6 65:4x6 | Wide Grip Bench Press@1 : 35:2x8 45:6x6 | Lat Pulldown : F:5x8 | Dips : F:6x6 | Crunch : F:5x15 # Drugi blok bencha (v izvirniku po počepu).
3.1 55:1x5 65:1x4 75:2x3 85:4x2 50:1x5 60:1x4 70:1x3 80:4x3 | Incline Bench Press : F:6x6 | Dumbbell Fly : F:5x10 | Triceps Pushdown : F:5x10 | Crunch : F:5x15 # Drugi blok bencha (v izvirniku po počepu).
3.2 50:1x6 60:1x5 70:1x4 75:2x3 80:2x2 85:2x1 80:2x2 75:1x3 70:1x4 60:1x6 50:1x8 | Back Extension : F:5x10 | Board Press : F:8x3 | Wide Grip Bench Press : F:5x8 | Good Morning : F:5x8
3.3 50:1x5 60:1x4 70:2x3 80:8x3 | Dumbbell Fly : F:5x8 | Triceps Pushdown : F:5x8 | Dumbbell Curl : F:5x8 | Crunch : F:4x15
4.1 50:1x5 60:1x4 70:2x3 80:5x3 50:1x5 60:1x5 70:5x4 | Incline Bench Press : F:6x6 | Dumbbell Fly : F:5x10 | Triceps Pushdown : F:5x10 | Crunch : F:5x15 # Drugi blok bencha (v izvirniku po počepu).
4.2 50:1x5 60:1x5 70:2x5 75:2x4 80:2x3 85:2x2 80:2x3 75:1x4 70:1x6 60:1x8 50:1x10 | Board Press : F:5x2 | Dumbbell Fly : F:5x10 | Triceps Pushdown : F:5x8 | Dumbbell Curl : F:5x8 | Crunch : F:4x15
4.3 50:1x5 60:1x4 70:2x3 80:5x3 50:1x5 60:1x5 70:5x4 50:1x6 60:1x6 65:5x6 | Back Extension : F:5x8 | Lat Pulldown : F:5x8 | Good Morning : F:5x8 # Drugi blok bencha (v izvirniku po počepu).
5.1 55:1x5 65:1x4 75:2x3 85:4x2 50:1x5 60:1x4 70:1x3 80:4x2 | Overhead Press : F:5x5 | Dumbbell Fly : F:4x8 | Lat Pulldown : F:5x8 # Drugi blok bencha (v izvirniku po počepu).
5.2 50:1x5 60:1x5 70:2x4 80:2x3 85:2x2 90:2x1 85:2x2 80:2x3 75:1x4 70:1x5 60:1x6 50:1x7 | Back Extension : F:5x8 | Board Press : F:10x2 | Triceps Pushdown : F:7x10 | Good Morning : F:6x6
5.3 50:1x5 60:1x4 70:2x3 80:5x2 | Close-grip Bench Press@1 : 50:1x4 60:1x3 70:5x2 | Dumbbell Fly : F:4x8 | Lat Pulldown : F:5x8 | Crunch : F:3x15
6.1 50:1x5 60:1x4 70:2x3 80:5x3 55:1x5 65:1x5 75:4x4 | Back Extension : F:5x10 | Dumbbell Fly : F:4x8 | Lat Pulldown : F:5x8 | Crunch : F:3x15 # Drugi blok bencha (v izvirniku po počepu).
6.2 50:1x6 60:1x5 70:1x5 75:2x4 80:2x3 85:2x2 80:2x3 75:1x4 70:1x5 60:1x6 50:1x7 | Board Press : F:10x2 | Dumbbell Curl : F:5x8 | Triceps Pushdown : F:5x8 | Good Morning : F:5x8
6.3 50:1x5 60:1x4 70:2x3 80:5x2 50:1x5 60:1x5 70:5x5 | Back Extension : F:5x8 | Wide Grip Bench Press@1 : 40:2x8 50:4x6 | Lat Pulldown : F:5x8 | Dips : F:6x6 # Drugi blok bencha (v izvirniku po počepu).
7.1 50:1x5 60:1x4 70:2x3 80:5x2 55:1x5 65:1x4 75:4x3 | Back Extension : F:5x8 | Incline Bench Press : F:5x3 | Dumbbell Fly : F:4x8 | Triceps Pushdown : F:4x8 | Crunch : F:3x15 # Drugi blok bencha (v izvirniku po počepu).
7.2 50:1x5 60:1x4 70:2x3 80:2x2 90:3x1 80:2x2 | Board Press : F:3x10 | Lat Pulldown : F:5x8 | Good Morning : F:6x6
7.3 55:1x5 65:1x4 75:2x3 85:5x2 50:1x5 60:1x4 70:1x3 80:5x2 | Back Extension : F:5x10 | Dumbbell Fly : F:5x8 | Crunch : F:3x15 # Drugi blok bencha (v izvirniku po počepu).
8.1 55:1x5 65:1x4 75:2x3 85:5x2 50:1x5 60:1x5 70:1x5 75:4x4 | Lat Pulldown : F:4x8 | Good Morning : F:3x8 # Drugi blok bencha (v izvirniku po počepu).
8.2 50:1x5 60:1x4 70:2x3 80:8x3 | Board Press : F:5x3 | Dumbbell Fly : F:5x10 | Dumbbell Curl : F:4x8 | Triceps Pushdown : F:4x8 | Crunch : F:3x15
8.3 50:1x5 60:1x4 70:2x3 80:2x3 90:3x2 80:2x3 50:1x5 60:1x5 70:4x5 65:5x6 60:1x6 50:1x6 | Lat Pulldown : F:4x8 | Good Morning : F:5x5 # Drugi blok bencha (v izvirniku po počepu).
9.1 55:1x3 65:1x3 75:2x3 85:5x2 50:1x3 60:1x3 70:1x3 80:5x3 | Incline Bench Press : F:5x3 | Lat Pulldown : F:4x8 | Crunch : F:4x15 # Drugi blok bencha (v izvirniku po počepu).
9.2 50:1x3 60:1x3 70:2x3 80:7x3 | Board Press : F:7x2 | Dumbbell Fly : F:5x8 | Good Morning : F:4x6
9.3 50:1x3 60:1x3 70:2x3 80:2x2 90:4x1 55:1x4 65:1x4 75:4x4 | Lat Pulldown : F:4x8 | Dips : F:5x5 | Crunch : F:3x15 # Drugi blok bencha (v izvirniku po počepu).
10.1 55:1x3 65:1x3 75:2x3 85:4x2 50:1x3 60:1x3 70:1x3 80:4x3 | Dumbbell Fly : F:4x8 | Crunch : F:3x15 # Drugi blok bencha (v izvirniku po počepu).
10.2 50:1x3 60:1x3 70:2x3 80:5x2 | Board Press : F:7x2 | Lat Pulldown : F:5x8 | Good Morning : F:4x6
10.3 50:1x3 60:1x3 70:2x3 80:2x2 85:3x1 80:2x2 50:1x4 60:1x4 70:4x4 75:4x2 65:2x3 55:1x3 # Drugi blok bencha (v izvirniku po počepu).
11.1 50:1x3 60:1x3 70:2x3 75:4x2 | Crunch : F:3x15
11.2 50:1x3 60:1x3 70:2x2 80:2x1 90:1x1 95:1x1 100:3x1 | Dumbbell Fly : F:4x8 | Lat Pulldown : F:4x8 | Good Morning : F:4x6
11.3 50:1x3 60:1x3 70:2x3 80:5x2 55:1x3 65:1x3 75:3x3 | Close-grip Bench Press@1 : 50:1x3 60:2x3 70:3x3 | Crunch : F:3x15 # Drugi blok bencha (v izvirniku po počepu).
12.1 50:1x3 60:1x3 70:2x3 80:2x2 90:2x1 80:3x2 | Lat Pulldown : F:4x8 | Crunch : F:3x15
12.2 55:1x3 65:1x3 75:2x2 85:3x1 50:1x3 60:1x3 70:2x3 80:4x2 | Dumbbell Fly : F:4x8 # Drugi blok bencha (v izvirniku po počepu).
12.3 50:1x3 60:1x3 70:2x3 80:5x3 | Incline Bench Press : F:5x3 | Board Press : F:5x2 | Good Morning : F:4x6
13.1 50:1x3 60:1x3 70:2x3 80:4x2 | Lat Pulldown : F:4x6
13.2 50:1x3 60:1x3 70:2x2 80:3x1 | Board Press : F:5x2 | Crunch : F:3x8
13.3 50:1x3 60:1x3 70:2x3 75:4x2 | Dumbbell Fly : F:3x6 | Good Morning : F:3x5
14.1 50:1x3 60:1x3 70:2x2 75:2x1
14.2 50:1x3 60:2x3 70:3x1
14.3 T # Tekma ali test maksa.`, { notes: {
      '1.1': 'Sheiko: vsi odstotki od maksa bencha, tehnično čiste ponovitve, nič do odpovedi.',
      'Board Press': 'Bench na deski (2–3 deske na prsih).',
      'Wide Grip Bench Press': 'Čim širši prijem.'
    } }),
  V('coan-peak-b', 'bench', 1, 12, 'Ed Coan peaking', 'Ed Coan · Peaking Program #1 (12 tednov)',
    '12 tednov, 1× na teden: dve seriji, ponovitve padajo od 10 do 2, teža raste od 70 do 104 % trenutnega maksa. 12. teden nov max (cilj okoli +11 %).', `
1.1 70.4:2x10
2.1 70.4:2x10
3.1 74.1:2x8
4.1 77.7:2x8
5.1 81.5:2x5
6.1 85.2:2x5
7.1 88.9:2x5
8.1 92.6:2x3
9.1 96.3:2x3
10.1 100:2x2
11.1 103.7:2x2
12.1 T100/105/111`, { notes: { '1.1': WARM_OWN } }),
  V('smolov-jr-b', 'bench', 4, 4, 'Smolov Jr', 'Sergey Smolov · Smolov Jr (3 tedni)',
    '3 tedni, 4× na teden: 6 × 6 @ 70 %, 7 × 5 @ 75 %, 8 × 4 @ 80 %, 10 × 3 @ 85 %; 2. teden +2,5 kg, 3. teden +5 kg na vse dni. Zelo zahtevno: ob njem le malo pomožnega dela. 4. teden nov max. Sheme so iz izdaje Smolov Jr Spreadsheet; izdaja Mesocycle ima 9 × 4, 7 × 5, 5 × 7 in 3 × 10.', `
1.1 70:6x6
1.2 75:7x5
1.3 80:8x4
1.4 85:10x3
2.1 70+2.5kg:6x6
2.2 75+2.5kg:7x5
2.3 80+2.5kg:8x4
2.4 85+2.5kg:10x3
3.1 70+5kg:6x6
3.2 75+5kg:7x5
3.3 80+5kg:8x4
3.4 85+5kg:10x3
4.1 T100/104/107`, { notes: { '1.1': 'Počitek 2–5 min med serijami. Če ponovitve niso več čiste, malo zmanjšaj težo.', '2.1': 'Teden 2: +2,5 kg glede na 1. teden.', '3.1': 'Teden 3: +5 kg glede na 1. teden.', '4.1': 'Test po 3–5 dneh počitka.' } }),
];

// ---- deadlift ------------------------------------------------------------------------
const DEADLIFT = [
  V('classic-dl-peak', 'deadlift', 1, 11, 'Klasični peaking za mrtvi dvig', 'The WeighTrainer · Classic Deadlift Peaking',
    '11 tednov, 1× na teden: 2 seriji, od 2 × 10 pri 63 % do 2 × 3 pri 97,5 %; 11. teden nov max (cilj +10 %).', `
1.1 62.7:2x10
2.1 68.7:2x10
3.1 71.1:2x10
4.1 73.5:2x8
5.1 78.3:2x8
6.1 84.3:2x6
7.1 86.7:2x5
8.1 89.2:2x5
9.1 94:2x3
10.1 97.6:2x3
11.1 T100/105/110`),
  V('ancient-god', 'deadlift', 1, 10, 'Ancient God', 'u/Djinn_OW · Ancient God Deadlift Routine',
    '10 tednov, 1× na teden: težka dvojka ali trojka (82,5 → 97,5 %) in 4–5 × 4 lažje serije; 10. teden nov max (105 %).', `
1.1 82.5:1x2 62.5:5x4
2.1 85:1x2 65:5x4
3.1 87.5:1x2 67.5:5x4
4.1 90:1x2 70:5x4
5.1 97.5:1x1 60:5x4
6.1 87.5:1x3 67.5:4x4
7.1 90:1x3 70:4x4
8.1 92.5:1x3 72.5:4x4
9.1 97.5:1x2 75:4x4
10.1 T100/105 77.5:4x4`),
  V('empire-offseason', 'deadlift', 1, 10, 'Empire Barbell · osnova', 'Empire Barbell · Off Season Base Building',
    '10 tednov, 1× na teden 5 × 5: izmenično težji (71 → 80 %) in lažji teden (57 → 64 %); 9. teden enojka pri 89 %, 10. teden 5 × 3 pri 82 %.', `
1.1 71:5x5
2.1 57:5x5
3.1 74:5x5
4.1 59:5x5
5.1 77:5x5
6.1 61:5x5
7.1 80:5x5
8.1 64:5x5
9.1 89:1x1
10.1 82:5x3`),
  V('coan-phillipi', 'deadlift', 1, 10, 'Coan-Phillipi', 'Ed Coan / Phillipi · Deadlift Routine',
    '10 tednov, 1× na teden: težka dvojka (75 → 97,5 % ciljnega maksa, cilj +5 %) in hitre trojke s kratkim počitkom; od 5. tedna še skomigi pri 60–75 % maksa. 10. teden nov max.', `
1.1 main@1.05 : 75:1x2 60:8x3
2.1 main@1.05 : 80:1x2 65:8x3
3.1 main@1.05 : 85:1x2 70:6x3
4.1 main@1.05 : 90:1x2 75:5x3
5.1 main@1.05 : 80:3x3 65:3x3 | Shrugs@1 : 60:3x8
6.1 main@1.05 : 85:1x2 70:3x3 | Shrugs@1 : 65:3x8
7.1 main@1.05 : 90:1x2 75:3x3 | Shrugs@1 : 70:3x8
8.1 main@1.05 : 95:1x2 70:3x3 | Shrugs@1 : 75:3x8
9.1 main@1.05 : 97.5:1x1 70:2x3 | Shrugs@1 : 75:3x8
10.1 T100/105 63:2x3`, { notes: { '1.1': 'Po težki dvojki hitre trojke: 90–120 s počitka.' } }),
  V('vince-anello', 'deadlift', 1, 13, 'Vince Anello', 'Vince Anello · program za mrtvi dvig',
    '13 tednov, 1× na teden: stopnjevanje 10-5-3-2-1 do težke enojke in vsak drugi teden delni dvig od kolen; vsaka 2 tedna ~2 % težje. 13. teden nov max.', `
1.1 43.3:1x10 50:1x5 68.3:1x2 75:1x1 85.6:1x1 | Partial Deadlift (od kolen)@1 : 75:1x5 85.6:1x3 93.3:1x2
2.1 43.3:1x10 50:1x5 60.6:1x3 68.3:1x2 75:5x1
3.1 45.2:1x10 51.9:1x5 62.5:1x3 70.2:1x2 76.9:1x1 87.5:1x1 | Partial Deadlift (od kolen)@1 : 76.9:1x5 87.5:1x3 95.2:1x2
4.1 45.2:1x10 51.9:1x5 62.5:1x3 70.2:1x2 76.9:5x1
5.1 47.1:1x10 53.8:1x5 64.4:1x3 72.1:1x2 78.8:1x1 89.4:1x1 | Partial Deadlift (od kolen)@1 : 78.8:1x5
6.1 47.1:1x10 53.8:1x5 64.4:1x3 72.1:1x2 78.8:5x1
7.1 49:1x10 55.8:1x5 66.3:1x3 74:1x2 91.3:1x1 | Partial Deadlift (od kolen)@1 : 80.8:1x5 91.3:1x3 99:1x2
8.1 49:1x10 55.8:1x5 66.3:1x3 74:1x2 80.8:5x1
9.1 51:1x10 57.7:1x5 68.3:1x3 76:1x2 82.7:1x1 93.3:1x1 | Partial Deadlift (od kolen)@1 : 82.7:1x5 93.3:1x3 101:1x2
10.1 51:1x10 57.7:1x5 68.3:1x3 76:1x2 82.7:5x1
11.1 51:1x10 59.6:1x5 70.2:1x3 77.9:1x2 84.6:1x1 95.2:1x1 102.9:1x1 | Partial Deadlift (od kolen)@1 : 84.6:1x1 95.2:1x1 102.9:1x1
12.1 51:1x10 59.6:1x5 70.2:1x3 77.9:1x2 84.6:5x1
13.1 51:1x10 59.6:1x5 70.2:1x1 78.8:1x1 84.6:1x1 T100/103`, { notes: { 'Partial Deadlift (od kolen)': 'Delni mrtvi dvig: drog na stojalu v višini kolen.' } }),
  V('mag-ort', 'deadlift', 1, 12, 'Mag/Ort', 'Magnusson-Ortmayer · program za mrtvi dvig (popravljena različica 2020)',
    '12 tednov, 1× na teden: 4 × 4 pri 70 %, težki dvojki in 70 % za 8+; vsak uspešen teden ~5 kg več. Če 8 ponovitev ne gre, ponovi teden. 4. in 8. teden počitek, 12. teden nov max.', `
1.1 70:4x4 80:2x2 70:1xA8
2.1 70:4x4 80:1x2 90:1x2 70:1xA8
3.1 70+5kg:4x4 80+5kg:1x2 90+5kg:1x2 70+5kg:1xA8 # Naslednji teden počitek od mrtvega dviga.
5.1 70+5kg:4x4 80+5kg:1x2 90+5kg:1x2 70+5kg:1xA8
6.1 70+10kg:4x4 80+10kg:1x2 90+10kg:1x2 70+10kg:1xA8
7.1 70+15kg:4x4 80+15kg:1x2 90+15kg:1x2 70+15kg:1xA8 # Naslednji teden počitek od mrtvega dviga.
9.1 70+15kg:4x4 80+15kg:1x2 90+15kg:1x2 70+15kg:1xA8
10.1 70+20kg:4x4 80+20kg:1x2 90+20kg:1x2 70+20kg:1xA8
11.1 70+25kg:4x4 80+25kg:1x2 90+25kg:1x2 70+25kg:1xA8
12.1 T`),
  V('gillingham-dl', 'deadlift', 1, 16, 'Brad Gillingham · mrtvi dvig', 'Brad Gillingham · program za počep in mrtvi dvig',
    'Izmenično: rack pull do težke enojke (od nad kolenom vse nižje) in 6 enojk pri 60–82,5 % ciljnega maksa. Pred mrtvim dvigom front squat, po njem RDL.', `
1.1 Rack Pull : RMf1:1x1 # Rack pull, drog tik nad kolenom: do težke enojke (zapiši rekord).
2.1 60:6x1
3.1 Rack Pull : RMf1:1x1 # Rack pull, drog tik pod kolenom: do težke enojke.
4.1 67.5:6x1
5.1 Rack Pull : RMf1:1x1 # Rack pull, drog 8 cm pod kolenom: do težke enojke.
6.1 75:6x1
7.1 Rack Pull : RMf1:1x1 # Rack pull, drog 13 cm pod kolenom: do težke enojke.
8.1 82.5:6x1
9.1 Rack Pull : RMf1:1x1 # Rack pull, drog tik nad kolenom: poskusi izboljšati rekord.
10.1 60:6x1
11.1 Rack Pull : RMf1:1x1 # Rack pull, drog tik pod kolenom: poskusi izboljšati rekord.
12.1 67.5:6x1
13.1 Rack Pull : RMf1:1x1 # Rack pull, drog 8 cm pod kolenom: poskusi izboljšati rekord.
14.1 75:6x1
15.1 Rack Pull : RMf1:1x1 # Rack pull, drog 13 cm pod kolenom: poskusi izboljšati rekord.
16.1 82.5:6x1`),
  V('gcpt', 'deadlift', 2, 9, 'GCPT · block pulli in clustri', 'GC Performance Training · 8 Week Deadlift Program v1.1',
    '8 tednov, 2× na teden: 1. dan pull z blokov (najprej visoki, nato nižji), 2. dan tekmovalni mrtvi dvig; 4. teden AMAP pri 85 % popravi max, od 5. tedna cluster seti. 9. teden nov max.', `
1.1 High Block Pull@1 : 85:2x4
1.2 72.5:3x8
2.1 High Block Pull@1 : 85:3x4
2.2 72.5:4x8
3.1 High Block Pull@1 : 87.5:3x5
3.2 80:5x5
4.1 High Block Pull@1 : 87.5:3x3
4.2 80:3x5 85:1xA[e1rm]
5.1 Low Block Pull@1 : 87.5:3x2
5.2 85:3x5 # Cluster: 3 ponovitve, 30 s počitka, še 2.
6.1 Low Block Pull@1 : 90:2x2
6.2 87.5:3x4 # Cluster: 2 + 2 ponovitvi s 30 s počitka vmes.
7.1 Low Block Pull@1 : 92.5:2x2
7.2 92.5:2x3 # Cluster: 2 + 1 ponovitev s 45 s počitka vmes.
8.1 Low Block Pull@1 : 95:2x1
8.2 97.5:2x2 # Cluster: 1 + 1 ponovitev s 45 s počitka vmes.
9.1 T`, { notes: {
      'High Block Pull': 'Visoki bloki: drog 2–5 cm pod pogačico.',
      'Low Block Pull': 'Nizki bloki: še 2–5 cm nižje kot visoki.'
    } }),
  V('sspt-11-1x', 'deadlift', 1, 11, 'SSPT · enojke 11 tednov (1×)', 'Matt Gary (SSPT) · 11-tedenski cikel enojk, 1× na teden',
    '11 tednov, 1× na teden, samo enojke: od 15 × 1 pri 65 % do 4 × 1 pri 92,5 %, 10. teden lahka generalka, 11. teden nov max. Po enojkah zgornji hrbet, zadnja veriga in trebuh.', `
1.1 65:15x1 # Enojke, počitek 15–45 s.
2.1 70:15x1 # Enojke, počitek 45–60 s.
3.1 75:12x1 # Enojke, počitek 45–60 s.
4.1 80:10x1 # Enojke, počitek 60–90 s.
5.1 82.5:8x1 # Enojke, počitek 60–90 s.
6.1 85:6x1 # Enojke, počitek 60–90 s.
7.1 87.5:6x1 # Enojke, počitek 60–90 s.
8.1 90:5x1 # Enojke, počitek po potrebi.
9.1 92.5:4x1 # Enojke, počitek po potrebi.
10.1 90:1x1 95:1x1 90:1x1
11.1 T`),
  V('sspt-11-2x', 'deadlift', 2, 11, 'SSPT · enojke 11 tednov (2×)', 'Matt Gary (SSPT) · 11-tedenski cikel enojk, 2× na teden',
    '11 tednov, 2× na teden, samo enojke: težji in lažji dan, od 12 × 1 pri 70 % do 2 × 1 pri 95 %; zadnja tedna 1× na teden, 11. teden nov max.', `
1.1 70:12x1 # Enojke, počitek 45–60 s.
1.2 70:12x1 # Enojke, počitek 45–60 s.
2.1 75:10x1 # Enojke, počitek 45–60 s.
2.2 75:10x1 # Enojke, počitek 45–60 s.
3.1 80:10x1 # Enojke, počitek 60–90 s.
3.2 70:10x1 # Enojke, počitek 45–60 s.
4.1 80:10x1 # Enojke, počitek 60–90 s.
4.2 72.5:8x1 # Enojke, počitek 45–60 s.
5.1 85:6x1 # Enojke, počitek 60–90 s.
5.2 75:8x1 # Enojke, počitek 45–60 s.
6.1 85:8x1 # Enojke, počitek 60–90 s.
6.2 75:6x1 # Enojke, počitek 45–60 s.
7.1 90:5x1 # Enojke, počitek po potrebi.
7.2 80:6x1 # Enojke, počitek 60–90 s.
8.1 90:6x1 # Enojke, počitek po potrebi.
8.2 80:5x1 # Enojke, počitek 60–90 s.
9.1 92.5:4x1 # Enojke, počitek po potrebi.
10.1 95:2x1 # Enojke, počitek po potrebi.
11.1 T`),
  V('sspt-11-3x', 'deadlift', 3, 11, 'SSPT · enojke 11 tednov (3×)', 'Matt Gary (SSPT) · 11-tedenski cikel enojk, 3× na teden',
    '11 tednov, 3× na teden, samo enojke: težki, srednji in lahki dan (80/75/70 % → 92,5/82,5/77,5 %); 9. teden 2×, 10. teden 1×, 11. teden nov max.', `
1.1 80:6x1 # Enojke, počitek 60–90 s.
1.2 75:8x1 # Enojke, počitek 45–60 s.
1.3 70:10x1 # Enojke, počitek 45–60 s.
2.1 80:8x1 # Enojke, počitek 60–90 s.
2.2 75:8x1 # Enojke, počitek 45–60 s.
2.3 70:8x1 # Enojke, počitek 45–60 s.
3.1 80:10x1 # Enojke, počitek 60–90 s.
3.2 75:8x1 # Enojke, počitek 45–60 s.
3.3 70:6x1 # Enojke, počitek 45–60 s.
4.1 80:12x1 # Enojke, počitek 60–90 s.
4.2 75:6x1 # Enojke, počitek 45–60 s.
4.3 70:6x1 # Enojke, počitek 45–60 s.
5.1 85:6x1 # Enojke, počitek 60–90 s.
5.2 80:7x1 # Enojke, počitek 60–90 s.
5.3 75:8x1 # Enojke, počitek 45–60 s.
6.1 85:8x1 # Enojke, počitek 60–90 s.
6.2 80:7x1 # Enojke, počitek 60–90 s.
6.3 75:6x1 # Enojke, počitek 45–60 s.
7.1 90:5x1 # Enojke, počitek po potrebi.
7.2 82.5:5x1 # Enojke, počitek 60–90 s.
7.3 77.5:8x1 # Enojke, počitek 45–60 s.
8.1 92.5:3x1 # Enojke, počitek po potrebi.
8.2 82.5:6x1 # Enojke, počitek 60–90 s.
8.3 77.5:9x1 # Enojke, počitek 45–60 s.
9.1 92.5:5x1 # Enojke, počitek po potrebi.
9.2 82.5:7x1 # Enojke, počitek 60–90 s.
10.1 95:3x1 # Enojke, počitek po potrebi.
11.1 T`),
  V('sspt-6-1x', 'deadlift', 1, 6, 'SSPT · enojke 6 tednov (1×)', 'Matt Gary (SSPT) · 6-tedenski cikel enojk, 1× na teden',
    'Kratka različica: 6 tednov, 1× na teden, enojke od 15 × 1 pri 65 % do 6 × 1 pri 85 %, 6. teden nov max.', `
1.1 65:15x1 # Enojke, počitek 15–45 s.
2.1 70:12x1 # Enojke, počitek 45–60 s.
3.1 75:10x1 # Enojke, počitek 45–60 s.
4.1 80:8x1 # Enojke, počitek 60–90 s.
5.1 85:6x1 # Enojke, počitek 60–90 s.
6.1 T`),
  V('candito-dl', 'deadlift', 2, 10, 'Candito · mrtvi dvig', 'Jonnie Candito · Deadlift Program',
    '10 tednov, 2× na teden v treh fazah: varianta s pavzo (3 tedne), oddaljena varianta s 5 × 5 tekmovalnim (3 tedne) in peaking za tekmovalni dvig (4 tedne) do novega maksa. Neobvezna faza volumna je izpuščena.', `
1.1 Paused Deadlift@0.88 : RPE8:1x1 70:3x6 | Stiff Leg Deadlift : F:2x8 # Enojka s ~8 % v rezervi (RPE 8), iz nje oceni max variante.
1.2 Paused Deadlift@0.88 : 77.5:4x3 | Stiff Leg Deadlift : W1:2x12
2.1 Paused Deadlift@0.88 : RPE9.5:1x1 80:3x5 | Stiff Leg Deadlift : F:2x6 # Enojka ~6 % težja kot prejšnji teden.
2.2 Paused Deadlift@0.88 : 82.5:4x2 | Stiff Leg Deadlift : =:1x12
3.1 Paused Deadlift@0.88 : 87.5:3x1
3.2 Paused Deadlift@0.88 : 102.5:1x1 # Rekord variante; če gre dobro, še ena enojka 2,5–10 kg težje.
4.1 Snatch Grip Deadlift@0.7 : 65:3x5 | main@0.7 : 65:2x5
4.2 Snatch Grip Deadlift@0.7 : 75:3x5 | main@0.7 : 75:2x5
5.1 Snatch Grip Deadlift@0.7 : 82.5:3x5 | main@0.7 : 82.5:2x5
5.2 Snatch Grip Deadlift@0.7 : 90:3x5 | main@0.7 : 90:2x5
6.1 Snatch Grip Deadlift@0.7 : 95:2x5 | main@0.7 : 95:1x5
6.2 Snatch Grip Deadlift@0.7 : 100:1x5 # Cilj: novi 5RM variante.
7.1 main@1.025 : 75:4x4 | Stiff Leg Deadlift : F:2x8
7.2 main@1.025 : 87.5:1x1 72.5:2x9 | Stiff Leg Deadlift : W1:2x12 # Če zmoreš volumen, 3 × 9.
8.1 main@1.025 : 82.5:4x2 81.5-2.5kg:1x6 | Stiff Leg Deadlift : F:2x6
8.2 main@1.025 : 91:1x1 80:3x5 | Stiff Leg Deadlift : F:1x3 F:1x12
9.1 main@1.025 : 82.5:3x4 | Stiff Leg Deadlift : F:1x6-8 # Trojice 82,5–85 %.
9.2 main@1.025 : 94:1x1 85:2x4 # Prvi set 4 ponovitev največ RPE 8; klasični mrtvi dvig 85–86,5 %, sumo do 90 %.
10.1 main@1.025 : 86.5:3x1 # Mirno, brez nabijanja adrenalina.
10.2 T`, { notes: {
      'Paused Deadlift': 'Mrtvi dvig s pavzo (brez pasu): bližnja varianta tekmovalnega.',
      'Snatch Grip Deadlift': 'Oddaljena varianta: široka stoja in širok (snatch) prijem. Odstotki so od cilja za 5RM; tekmovalni dvig z isto težo.',
      'Stiff Leg Deadlift': 'Teža za ~15 ponovitev (1. dan) oz. ~12 (2. teden); v zadnji fazi sumo stoja.'
    } }),
  V('coan-peak-dl', 'deadlift', 1, 12, 'Ed Coan peaking', 'Ed Coan · Peaking Program #1 (12 tednov)',
    '12 tednov, 1× na teden: dve seriji, ponovitve padajo od 10 do 2, teža raste od 70 do 104 % trenutnega maksa. 12. teden nov max (cilj okoli +11 %).', `
1.1 70.4:2x10
2.1 70.4:2x10
3.1 74.1:2x8
4.1 77.7:2x8
5.1 81.5:2x5
6.1 85.2:2x5
7.1 88.9:2x5
8.1 92.6:2x3
9.1 96.3:2x3
10.1 100:2x2
11.1 103.7:2x2
12.1 T100/105/111`, { notes: { '1.1': WARM_OWN } }),
];

// Short names for the weekly plan and the "Danes" card.
const SHORT = {
  'russian-bench': 'Ruska rutina', warman: 'Warman', '12wk-peak': '12-ted. peaking', 'weightrainer-1': 'WeighTrainer #1',
  matrix: 'Matrix', 'mod-matrix': 'Mod. Matrix', '6wk-power': 'Power bench', 'gillingham-bench': 'Gillingham', 'kizen-6wk': 'Kizen',
  nyman: 'Nyman', monolith: 'Monolith 5/3/1', 'pyramid-4': 'Piramida 4 t.', 'pyramid-6': 'Piramida 6 t.', 'pyramid-8': 'Piramida 8 t.',
  'pyramid-10': 'Piramida 10 t.', 'slingshot-5wk': 'Slingshot', deathbench: 'Deathbench', 'deathbench-taper': 'Deathbench taper',
  'candito-bench': 'Candito', 'tiger-shark': 'Tiger Shark', 'cube-predator': 'Cube Predator', 'empire-5x': 'Empire 5×',
  'sheiko-bench': 'Sheiko bench', rsr: 'Ruska rutina', 'rsr-masters': 'Ruska rutina 2×', 'gene-bell': 'Gene Bell',
  'tim-swords': 'Tim Swords', rsf: 'RSF', cowboy: 'Cowboy', 'gillingham-squat': 'Gillingham', 'candito-squat': 'Candito',
  hatch: 'Hatch', 'classic-dl-peak': 'Klasični peaking', 'empire-offseason': 'Empire osnova', 'gillingham-dl': 'Gillingham',
  'sspt-11-1x': 'SSPT 11 t. 1×', 'sspt-11-2x': 'SSPT 11 t. 2×', 'sspt-11-3x': 'SSPT 11 t. 3×', 'sspt-6-1x': 'SSPT 6 t.',
  'candito-dl': 'Candito'
};

export const LIFTVAULT = [...BENCH, ...SQUAT, ...DEADLIFT].map(p => (SHORT[p.key.slice(3)] ? { ...p, short: SHORT[p.key.slice(3)] } : p));

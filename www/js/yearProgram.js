// Program moči 2027: the plan of a whole year for bench, deadlift, overhead press
// and hack squat. Only the general program is here; the maxes and goals of the
// person who trains by it stay in the app's data on the phone.
//
// One line per week: "4x5 @0.8" is 4 sets of 5 with 80 % of the max in force,
// "1x8+" as many reps as possible, "optional" by choice, "test1" a test of 1 rep
// ("mid" within a phase, "phase" at its end), "stepN" the planned step of Mag/Ort,
// "pause" the rest between sets in seconds, "sN" the source below. Sessions are
// named by their day (DAYS); d4 has accessories only, so no week lists it.

const PHASES = [
  { id: 'p1', name: 'Osnova moči', programs: { bench: 'Nuckols bench 2× srednji, 3 krogi', deadlift: 'Empire Barbell Off Season Base Building', ohp: 'Nuckols 1× srednji (prenesen z bencha), 3 krogi', hack: 'Lastni 4-tedenski val' }, text: `
1  d1: deadlift 5x5 @0.71 s2 + close 1x12 @0.62 s4 + close 3x8-10 @0.62 s4  / d2: bench 4x5 @0.8 s1 + bench 2x3 @0.85 s1  / d3: hack 3x10 @0.85 s3  / d5: ohp 3x5 @0.8 s5 + ohp 3x8-10 @0.7 s6
2  d1: deadlift 5x5 @0.57 note0 s8 + close 1x10 @0.665 s10 + close 4x6-8 @0.665 s10  / d2: bench 2x5 @0.8 s7 + bench 4x3 @0.85 s7  / d3: hack 3x8 @0.9 s9  / d5: ohp 3x3 @0.85 s11 + ohp 3x6-8 @0.75 s12
3  d1: deadlift 5x5 @0.74 s14 + close 1x8 @0.705 s16 + close 5x5-6 @0.705 s16  / d2: bench 3x3 @0.85 s13 + bench 3x1 @0.9 s13  / d3: hack 3x6 @0.975 s15  / d5: ohp 3x1 @0.9 s17 + ohp 3x5 @0.8 s18
4  d1: deadlift 5x5 @0.59 note0 s20 + bench 5x3 @0.7 s19  / d2: bench test1 mid note1 s22  / d3: hack 3x8 @0.75 s21  / d5: ohp test3 mid s23
5  d1: deadlift 5x5 @0.77 s24 + close 1x12 @0.62 s4 + close 3x8-10 @0.62 s4  / d2: bench 4x5 @0.8 s1 + bench 2x3 @0.85 s1  / d3: hack 4x10 @0.8712 s25  / d5: ohp 3x5 @0.8 s5 + ohp 3x8-10 @0.7 s6
6  d1: deadlift 5x5 @0.61 note0 s26 + close 1x10 @0.665 s10 + close 4x6-8 @0.665 s10  / d2: bench 2x5 @0.8 s7 + bench 4x3 @0.85 s7  / d3: hack 4x8 @0.9225 s27  / d5: ohp 3x3 @0.85 s11 + ohp 3x6-8 @0.75 s12
7  d1: deadlift 5x5 @0.8 s28 + close 1x8 @0.705 s16 + close 5x5-6 @0.705 s16  / d2: bench 3x3 @0.85 s13 + bench 3x1 @0.9 s13  / d3: hack 3x6 @0.9994 s15  / d5: ohp 3x1 @0.9 s17 + ohp 3x5 @0.8 s18
8  d1: deadlift 5x5 @0.64 note0 s29 + bench 5x3 @0.7 s19  / d2: bench test1 mid note1 s22  / d3: hack 3x8 @0.75 s21  / d5: ohp test3 mid s23
9  d1: deadlift 1x1 @0.89 s30 + close 1x12 @0.62 s4 + close 3x8-10 @0.62 s4  / d2: bench 4x5 @0.8 s1 + bench 2x3 @0.85 s1  / d3: hack 4x10 @0.8925 s25  / d5: ohp 3x5 @0.8 s5 + ohp 3x8-10 @0.7 s6
10  d1: deadlift 5x3 @0.82 s31 + close 1x10 @0.665 s10 + close 4x6-8 @0.665 s10  / d2: bench 2x5 @0.8 s7 + bench 4x3 @0.85 s7  / d3: hack 4x8 @0.945 s27  / d5: ohp 3x3 @0.85 s11 + ohp 3x6-8 @0.75 s12
11  d1: deadlift 4x3 @0.65 s32 + close 1x8 @0.705 s16 + close 5x5-6 @0.705 s16  / d2: bench 3x3 @0.85 s13 + bench 3x1 @0.9 s13  / d3: hack 3x6 @1.0237 s15  / d5: ohp 3x1 @0.9 s17 + ohp 3x5 @0.8 s18
12  d1: deadlift test1 phase note2 s33 + bench 5x3 @0.7 s19  / d2: bench test1 phase note1 s22  / d3: hack test8 phase note3 s34  / d5: ohp test3 phase s35` },
  { id: 'p2', name: 'Moč', programs: { bench: 'Brad Gillingham raw bench', deadlift: 'Mag/Ort', ohp: 'Nuckols 1× srednji (prenesen z bencha), 3 krogi', hack: 'Lastni 4-tedenski val' }, text: `
1  d1: deadlift 4x4 @0.7 step0 s38 + deadlift 2x2 @0.8 step0 s38 + deadlift 1x8+ @0.7 step0 note4 s38 + bench 2x8 @0.6175 s39  / d2: bench 1x1 @0.855 s36 + bench 3x5 @0.76 s37 + ohp 4x6 @0.6 optional s42  / d3: hack 4x10 @0.85 s25  / d5: ohp 3x5 @0.78 s40 + ohp 3x8-10 @0.6825 s41
2  d1: deadlift 4x4 @0.7 step0 s45 + deadlift 1x2 @0.8 step0 s45 + deadlift 1x2 @0.9 step0 s45 + deadlift 1x8+ @0.7 step0 note4 s45 + bench 8x3 @0.57 s46  / d2: bench 1x1 @0.8788 s43 + bench 5x3 @0.7837 s44 + ohp 4x6 @0.6 optional s42  / d3: hack 4x8 @0.9 s27  / d5: ohp 3x3 @0.8287 s47 + ohp 3x6-8 @0.7312 s48
3  d1: deadlift 4x4 @0.7 step1 s51 + deadlift 1x2 @0.8 step1 s51 + deadlift 1x2 @0.9 step1 s51 + deadlift 1x8+ @0.7 step1 note4 s51 + bench 2x8 @0.6412 s52  / d2: bench 1x1 @0.9025 s49 + bench 5x3 @0.8075 s50 + ohp 4x6 @0.6 optional s42  / d3: hack 3x6 @0.975 s15  / d5: ohp 3x1 @0.8775 s53 + ohp 3x5 @0.78 s54
4  d1: deadlift rest s57 + bench 8x3 @0.57 s58  / d2: bench 1x1 @0.9262 s55 + bench 5x3 @0.8312 s56  / d3: hack 3x8 @0.75 s21  / d5: ohp 3x5 @0.65 s59
5  d1: deadlift 4x4 @0.7 step1 s62 + deadlift 1x2 @0.8 step1 s62 + deadlift 1x2 @0.9 step1 s62 + deadlift 1x8+ @0.7 step1 note4 s62 + bench 2x8 @0.665 s63  / d2: bench 1x1 @0.8788 s60 + bench 3x5 @0.7837 s61 + ohp 4x6 @0.625 optional s42  / d3: hack 4x10 @0.8712 s25  / d5: ohp 3x5 @0.8 s64 + ohp 3x8-10 @0.7 s65
6  d1: deadlift 4x4 @0.7 step2 s68 + deadlift 1x2 @0.8 step2 s68 + deadlift 1x2 @0.9 step2 s68 + deadlift 1x8+ @0.7 step2 note4 s68 + bench 8x3 @0.57 s69  / d2: bench 1x1 @0.9025 s66 + bench 5x3 @0.8075 s67 + ohp 4x6 @0.625 optional s42  / d3: hack 4x8 @0.9225 s27  / d5: ohp 3x3 @0.85 s70 + ohp 3x6-8 @0.75 s71
7  d1: deadlift 4x4 @0.7 step3 s74 + deadlift 1x2 @0.8 step3 s74 + deadlift 1x2 @0.9 step3 s74 + deadlift 1x8+ @0.7 step3 note4 s74 + bench 2x8 @0.6887 s75  / d2: bench 1x1 @0.9262 s72 + bench 5x3 @0.8312 s73 + ohp 4x6 @0.625 optional s42  / d3: hack 3x6 @0.9994 s15  / d5: ohp 3x1 @0.9 s76 + ohp 3x5 @0.8 s77
8  d1: deadlift rest s80 + bench 8x3 @0.57 s81  / d2: bench 1x1 @0.95 s78 + bench 5x3 @0.855 s79  / d3: hack 3x8 @0.75 s21  / d5: ohp 3x5 @0.65 s59
9  d1: deadlift 4x4 @0.7 step3 s84 + deadlift 1x2 @0.8 step3 s84 + deadlift 1x2 @0.9 step3 s84 + deadlift 1x8+ @0.7 step3 note4 s84 + bench 2x8 @0.7125 s85  / d2: bench 1x1 @0.9025 s82 + bench 3x5 @0.7837 s83 + ohp 4x6 @0.65 optional s42  / d3: hack 4x10 @0.8925 s25  / d5: ohp 3x5 @0.82 s86 + ohp 3x8-10 @0.7175 s87
10  d1: deadlift 4x4 @0.7 step4 s90 + deadlift 1x2 @0.8 step4 s90 + deadlift 1x2 @0.9 step4 s90 + deadlift 1x8+ @0.7 step4 note4 s90 + bench 8x3 @0.57 s91  / d2: bench 1x1 @0.9262 s88 + bench 5x3 @0.8075 s89 + ohp 4x6 @0.65 optional s42  / d3: hack 4x8 @0.945 s27  / d5: ohp 3x3 @0.8712 s92 + ohp 3x6-8 @0.7687 s93
11  d1: deadlift 4x4 @0.7 step5 s96 + deadlift 1x2 @0.8 step5 s96 + deadlift 1x2 @0.9 step5 s96 + deadlift 1x8+ @0.7 step5 note4 s96 + bench 2x8 @0.7362 s97  / d2: bench 1x1 @0.95 s94 + bench 5x3 @0.8312 s95 + ohp 4x6 @0.65 optional s42  / d3: hack 3x6 @1.0237 s15  / d5: ohp 3x1 @0.9225 s98 + ohp 3x5 @0.82 s99
12  d1: deadlift test1 phase note2 s101 + bench 3x2 @0.8 s100  / d2: bench test1 phase note1 s102  / d3: hack test8 phase note3 s34  / d5: ohp test3 phase s103` },
  { id: 'p3', name: 'Volumen in tehnika', programs: { bench: 'Sheiko 2× (8 t.), Nuckols bench 2× srednji (4 t.)', deadlift: 'SSPT enojke 1×', ohp: 'Nuckols 1× srednji (prenesen z bencha), 3 krogi', hack: 'Lastni 4-tedenski val' }, text: `
1  d1: deadlift 4x3 @0.65 s105 + bench 4x6 @0.7 s106  / d2: bench 2x3 @0.7 s104 + bench 5x3 @0.75 s104 + ohp 4x6 @0.6 optional s42  / d3: hack 4x10 @0.85 s25  / d5: ohp 3x5 @0.78 s40 + ohp 3x8-10 @0.6825 s41
2  d1: deadlift 15x1 @0.65 pause15-45 s108 + bench 5x4 @0.7 s109  / d2: bench 1x3 @0.7 s107 + bench 5x2 @0.8 s107 + ohp 4x6 @0.6 optional s42  / d3: hack 4x8 @0.9 s27  / d5: ohp 3x3 @0.8287 s47 + ohp 3x6-8 @0.7312 s48
3  d1: deadlift 15x1 @0.7 pause45-60 s111 + bench 1x5 @0.65 s112 + bench 4x4 @0.75 s112  / d2: bench 1x3 @0.7 s110 + bench 2x3 @0.8 s110 + bench 3x2 @0.85 s110 + bench 2x3 @0.8 s110 + ohp 4x6 @0.6 optional s42  / d3: hack 3x6 @0.975 s15  / d5: ohp 3x1 @0.8775 s53 + ohp 3x5 @0.78 s54
4  d1: deadlift 12x1 @0.75 pause45-60 s114 + bench 3x6 @0.65 s115  / d2: bench 2x3 @0.7 s113 + bench 4x3 @0.75 s113  / d3: hack 3x8 @0.75 s21  / d5: ohp 3x5 @0.65 s59
5  d1: deadlift 10x1 @0.8 pause60-90 s117 + bench 2x3 @0.7 s118 + bench 4x3 @0.75 s118  / d2: bench 1x3 @0.7 s116 + bench 1x2 @0.8 s116 + bench 4x2 @0.85 s116 + ohp 4x6 @0.625 optional s42  / d3: hack 4x10 @0.8712 s25  / d5: ohp 3x5 @0.8 s64 + ohp 3x8-10 @0.7 s65
6  d1: deadlift 8x1 @0.825 pause60-90 s120 + bench 4x4 @0.7 s121  / d2: bench 1x3 @0.7 s119 + bench 1x2 @0.8 s119 + bench 3x1 @0.9 s119 + bench 2x2 @0.85 s119 + ohp 4x6 @0.625 optional s42  / d3: hack 4x8 @0.9225 s27  / d5: ohp 3x3 @0.85 s70 + ohp 3x6-8 @0.75 s71
7  d1: deadlift 6x1 @0.85 pause60-90 s123 + bench 3x3 @0.7 s124  / d2: bench 1x3 @0.7 s122 + bench 2x2 @0.8 s122 + bench 3x2 @0.85 s122 + ohp 4x6 @0.625 optional s42  / d3: hack 3x6 @0.9994 s15  / d5: ohp 3x1 @0.9 s76 + ohp 3x5 @0.8 s77
8  d1: deadlift 6x1 @0.875 pause60-90 s126 + bench 3x3 @0.7 s127  / d2: bench 2x3 @0.7 s125 + bench 3x2 @0.75 s125  / d3: hack 3x8 @0.75 s21  / d5: ohp 3x5 @0.65 s59
9  d1: deadlift 5x1 @0.9 s128 + close 1x12 @0.62 s4 + close 3x8-10 @0.62 s4  / d2: bench 4x5 @0.8 s1 + bench 2x3 @0.85 s1 + ohp 4x6 @0.65 optional s42  / d3: hack 4x10 @0.8925 s25  / d5: ohp 3x5 @0.82 s86 + ohp 3x8-10 @0.7175 s87
10  d1: deadlift 4x1 @0.925 s129 + close 1x10 @0.665 s10 + close 4x6-8 @0.665 s10  / d2: bench 2x5 @0.8 s7 + bench 4x3 @0.85 s7 + ohp 4x6 @0.65 optional s42  / d3: hack 4x8 @0.945 s27  / d5: ohp 3x3 @0.8712 s92 + ohp 3x6-8 @0.7687 s93
11  d1: deadlift 1x1 @0.9 s130 + deadlift 1x1 @0.95 s130 + deadlift 1x1 @0.9 s130 + close 1x8 @0.705 s16 + close 5x5-6 @0.705 s16  / d2: bench 3x3 @0.85 s13 + bench 3x1 @0.9 s13 + ohp 4x6 @0.65 optional s42  / d3: hack 3x6 @1.0237 s15  / d5: ohp 3x1 @0.9225 s98 + ohp 3x5 @0.82 s99
12  d1: deadlift test1 phase note2 s131 + bench 5x3 @0.7 s19  / d2: bench test1 phase note1 s22  / d3: hack test8 phase note3 s34  / d5: ohp test3 phase s103` },
  { id: 'p4', name: 'Vrh in končni test', programs: { bench: 'Lahek teden, Nuckols bench 2× srednji (4 t.), Kizen (7 t.)', deadlift: 'Coan-Phillipi', ohp: 'Nuckols 1× srednji (prenesen z bencha), 3 krogi', hack: 'Lastni 4-tedenski val' }, text: `
1  d1: deadlift 4x3 @0.65 s133 + bench 3x5 @0.65 s132  / d2: bench 5x3 @0.7 s132 + ohp 4x6 @0.6 optional s42  / d3: hack 4x10 @0.85 s25  / d5: ohp 3x5 @0.78 s40 + ohp 3x8-10 @0.6825 s41
2  d1: deadlift 5x3 @0.7 s133 + close 1x12 @0.62 s4 + close 3x8-10 @0.62 s4  / d2: bench 4x5 @0.8 s1 + bench 2x3 @0.85 s1 + ohp 4x6 @0.6 optional s42  / d3: hack 4x8 @0.9 s27  / d5: ohp 3x3 @0.8287 s47 + ohp 3x6-8 @0.7312 s48
3  d1: deadlift 1x2 @0.7875 s134 + deadlift 8x3 @0.63 pause90-90 s135 + close 1x10 @0.665 s10 + close 4x6-8 @0.665 s10  / d2: bench 2x5 @0.8 s7 + bench 4x3 @0.85 s7 + ohp 4x6 @0.6 optional s42  / d3: hack 3x6 @0.975 s15  / d5: ohp 3x1 @0.8775 s53 + ohp 3x5 @0.78 s54
4  d1: deadlift 1x2 @0.84 s136 + deadlift 8x3 @0.6825 pause90-90 s137 + close 1x8 @0.705 s16 + close 5x5-6 @0.705 s16  / d2: bench 3x3 @0.85 s13 + bench 3x1 @0.9 s13  / d3: hack 3x8 @0.75 s21  / d5: ohp 3x5 @0.65 s59
5  d1: deadlift 1x2 @0.8925 s138 + deadlift 6x3 @0.735 pause90-120 s139 + bench 5x3 @0.7 s19  / d2: bench test1 mid note1 s22 + ohp 4x6 @0.625 optional s42  / d3: hack 4x10 @0.8712 s25  / d5: ohp 3x5 @0.8 s64 + ohp 3x8-10 @0.7 s65
6  d1: deadlift 1x2 @0.945 s141 + deadlift 5x3 @0.7875 pause90-120 s142 + bench 4x6-8 @0.65 s143  / d2: bench 8x3 @0.775 s140 + ohp 4x6 @0.625 optional s42  / d3: hack 4x8 @0.9225 s27  / d5: ohp 3x3 @0.85 s70 + ohp 3x6-8 @0.75 s71
7  d1: deadlift 3x3 @0.84 s145 + deadlift 3x3 @0.6825 pause120-120 s146 + bench 3x5 @0.7 s147  / d2: bench 6x3 @0.8 s144 + ohp 4x6 @0.625 optional s42  / d3: hack 3x6 @0.9994 s15  / d5: ohp 3x1 @0.9 s76 + ohp 3x5 @0.8 s77
8  d1: deadlift 1x2 @0.8925 s149 + deadlift 3x3 @0.735 pause120-120 s150 + bench 4x6-8 @0.725 s151  / d2: bench 5x3 @0.825 s148  / d3: hack 3x8 @0.75 s21  / d5: ohp 3x5 @0.65 s59
9  d1: deadlift 1x2 @0.945 s153 + deadlift 3x3 @0.7875 pause120-120 s154 + bench 4x5 @0.75 s155  / d2: bench 5x3 @0.85 s152 + ohp 4x6 @0.65 optional s42  / d3: hack 4x10 @0.8925 s25  / d5: ohp 3x5 @0.82 s86 + ohp 3x8-10 @0.7175 s87
10  d1: deadlift 1x2 @0.9975 s157 + deadlift 3x3 @0.735 pause120-120 s158 + bench 3x3-5 @0.775 s159  / d2: bench 5x2 @0.875 s156 + ohp 4x6 @0.65 optional s42  / d3: hack 4x8 @0.945 s27  / d5: ohp 3x3 @0.8712 s92 + ohp 3x6-8 @0.7687 s93
11  d1: deadlift 1x1 @1.0237 s161 + deadlift 2x3 @0.735 s162 + bench 3x5 @0.6 s163  / d2: bench 1x2 @0.9 s160 + bench 1x1 @0.95 s160 + ohp 4x6 @0.65 optional s42  / d3: hack 3x6 @1.0237 s15  / d5: ohp 3x1 @0.9225 s98 + ohp 3x5 @0.82 s99
12  d1: deadlift test1 phase note2 s165 + bench 3x2 @0.8 s164  / d2: bench test1 phase note1 s166  / d3: hack test8 phase note3 s34  / d5: ohp test3 phase s103` }
];

const NOTES = [
  'Tehnika: vse ponovitve enake, vsaka iz mirovanja na tleh.',
  'Delaj s pomočnikom.',
  'Nadaljuj le, če je zadnja enojka čista.',
  'Ista naprava in ista globina kot vedno.',
  'Pusti 1 ponovitev v rezervi.'
];

// Repeated parts of the explanations.
const PARTS = {
  G: ' Računa se iz 95 % maksa, ker izvirnik v 8. tednu zahteva 100 % za enojko in nato 5×3 pri 90 %, kar je po RTS tabeli skoraj do odpovedi. Teh 95 % je prilagoditev.',
  N: ' Nuckols za OHP ni napisal programa, zbirka je njegovega za bench prenesla na OHP.',
  S: 'Serije, ponovitve in odstotki so iz zbirke. Tam je Šejkov bench že skrajšan s 3× na 2× na teden. Izpuščene so še ogrevalne serije pri 50 do 60 %.',
  P: 'Prepisano. Gary enojke zagovarja, ker je vsaka ponovitev svoj začetek s tal, brez odboja in z manj utrujenosti.',
  C: ' Ciljni max si v izvirniku izbereš sam, tu je 105 % trenutnega.',
  K: 'Prepisano, serije, ponovitve in odstotek so enaki. Kizenove pomožne vaje niso prenesene.',
  E: 'Prepisano, odstotek zaokrožen na celo število. Težji in lažji tedni se izmenjujejo že v izvirniku.',
  H: ' V zbirki ni programa za hack squat. Odstotki so od 8RM, izbrani so po RTS tabeli tako, da ostane rezerva.',
  M: ' Skok je razpolovljen, ker bi bila sicer dvojka v 11. tednu težja od maksa.'
};

// id | kind (program: copied, adapted, own) | where it comes from | why
const SOURCES = `
s1|program|Nuckols bench 2× srednji, teden 1, 1. dan|Prepisano, serije, ponovitve in odstotek so enaki. PDF vsebuje samo tabele, brez avtorjeve razlage.
s2|program|Empire Barbell Off Season Base Building, teden 1|{E}
s3|own|Lastna zasnova|Največ ponovitev in najlažja teža v valu.{H} Prva dva tedna sta po 3 serije, da se količina dviguje postopno.
s4|adapted|Nuckols bench 2× srednji, teden 1, 2. dan|Serije in ponovitve so prepisane. V izvirniku 12RM poiščeš na treningu. Tu je teža ocenjena vnaprej: 62 % je zaokrožena ocena, ker RTS tabela v programu sega samo do 10 ponovitev.
s5|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×5 pri 80 %.{N} Serije, ponovitve in odstotki so enaki, računajo se iz maksa tekočega kroga.
s6|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×8-10 pri 70 %.{N} Serije, ponovitve in odstotki so enaki, računajo se iz maksa tekočega kroga.
s7|program|Nuckols bench 2× srednji, teden 2, 1. dan|Prepisano, serije, ponovitve in odstotek so enaki. PDF vsebuje samo tabele, brez avtorjeve razlage.
s8|program|Empire Barbell Off Season Base Building, teden 2|{E}
s9|own|Lastna zasnova|Srednji teden vala.{H} Prva dva tedna sta po 3 serije, da se količina dviguje postopno.
s10|adapted|Nuckols bench 2× srednji, teden 2, 2. dan|Serije in ponovitve so prepisane. V izvirniku 10RM poiščeš na treningu. Tu je teža ocenjena vnaprej iz RTS tabele in 90 % maksa.
s11|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×3 pri 85 %.{N} Serije, ponovitve in odstotki so enaki, računajo se iz maksa tekočega kroga.
s12|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×6-8 pri 75 %.{N} Serije, ponovitve in odstotki so enaki, računajo se iz maksa tekočega kroga.
s13|program|Nuckols bench 2× srednji, teden 3, 1. dan|Prepisano, serije, ponovitve in odstotek so enaki. PDF vsebuje samo tabele, brez avtorjeve razlage.
s14|program|Empire Barbell Off Season Base Building, teden 3|{E}
s15|own|Lastna zasnova|Najtežji teden vala.{H}
s16|adapted|Nuckols bench 2× srednji, teden 3, 2. dan|Serije in ponovitve so prepisane. V izvirniku 8RM poiščeš na treningu. Tu je teža ocenjena vnaprej iz RTS tabele in 90 % maksa.
s17|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×1 pri 90 %.{N} Serije, ponovitve in odstotki so enaki, računajo se iz maksa tekočega kroga.
s18|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×5 pri 80 %.{N} Serije, ponovitve in odstotki so enaki, računajo se iz maksa tekočega kroga.
s19|program|Nuckols bench 2× srednji, teden 4, 1. dan|Prepisano. Lahek dan pred testom, tako je v izvirniku.
s20|program|Empire Barbell Off Season Base Building, teden 4|{E}
s21|own|Lastna zasnova|Lažji teden po treh težjih. Val je lastna zasnova.
s22|program|Nuckols bench 2× srednji, teden 4, 2. dan|Prepisano: v izvirniku je tu nov 1RM.
s23|own|Nuckols bench 1× srednji, teden 4|Izvirnik ima tu nov 1RM. Izbran je test 3RM, iz njega se izračuna max za naslednji krog.
s24|program|Empire Barbell Off Season Base Building, teden 5|{E}
s25|own|Lastna zasnova|Največ ponovitev in najlažja teža v valu.{H}
s26|program|Empire Barbell Off Season Base Building, teden 6|{E}
s27|own|Lastna zasnova|Srednji teden vala.{H}
s28|program|Empire Barbell Off Season Base Building, teden 7|{E}
s29|program|Empire Barbell Off Season Base Building, teden 8|{E}
s30|program|Empire Barbell Off Season Base Building, teden 9|{E}
s31|program|Empire Barbell Off Season Base Building, teden 10|{E}
s32|own|Številke iz Nuckols mrtvi 2× srednji, teden 4|Izvirnik traja 10 tednov. Lahek teden pred testom je dodan.
s33|own|Lastna zasnova|Empire Barbell testa nima. Dodan je, ker je potreben max za fazo 2.
s34|own|Lastna zasnova|8RM, ker je cilj zapisan v 8 ponovitvah.
s35|own|Nuckols bench 1× srednji, teden 4|Izvirnik ima tu nov 1RM. Izbran je test 3RM, iz njega se izračuna max za fazo 2.
s36|adapted|Gillingham raw bench, teden 1, težki dan|Izvirnik: 1×1 pri 90 % maksa.{G}
s37|adapted|Gillingham raw bench, teden 1, težki dan|Izvirnik: 3×5 pri 80 % maksa.{G}
s38|program|Mag/Ort, teden 1|Prepisano.
s39|adapted|Gillingham raw bench, teden 1, lahki dan|Izvirnik: 2×8 pri 65 % maksa.{G}
s40|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×5 pri 80 %.{N} Ta krog se računa iz 97,5 % maksa, kar je prilagoditev.
s41|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×8-10 pri 70 %.{N} Ta krog se računa iz 97,5 % maksa, kar je prilagoditev.
s42|own|Lastna zasnova|Drugi, lahek OHP na teden za več vaje. Točne številke nimajo vira.
s43|adapted|Gillingham raw bench, teden 2, težki dan|Izvirnik: 1×1 pri 92,5 % maksa.{G}
s44|adapted|Gillingham raw bench, teden 2, težki dan|Izvirnik: 5×3 pri 82,5 % maksa.{G}
s45|program|Mag/Ort, teden 2|Prepisano.
s46|adapted|Gillingham raw bench, teden 2, lahki dan|Izvirnik: 8×3 pri 60 % maksa.{G}
s47|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×3 pri 85 %.{N} Ta krog se računa iz 97,5 % maksa, kar je prilagoditev.
s48|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×6-8 pri 75 %.{N} Ta krog se računa iz 97,5 % maksa, kar je prilagoditev.
s49|adapted|Gillingham raw bench, teden 3, težki dan|Izvirnik: 1×1 pri 95 % maksa.{G}
s50|adapted|Gillingham raw bench, teden 3, težki dan|Izvirnik: 5×3 pri 85 % maksa.{G}
s51|adapted|Mag/Ort, teden 3|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 10 lb (približno 5 kg), tu + 2,5 kg.{M}
s52|adapted|Gillingham raw bench, teden 3, lahki dan|Izvirnik: 2×8 pri 67,5 % maksa.{G}
s53|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×1 pri 90 %.{N} Ta krog se računa iz 97,5 % maksa, kar je prilagoditev.
s54|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×5 pri 80 %.{N} Ta krog se računa iz 97,5 % maksa, kar je prilagoditev.
s55|adapted|Gillingham raw bench, teden 4, težki dan|Izvirnik: 1×1 pri 97,5 % maksa.{G}
s56|adapted|Gillingham raw bench, teden 4, težki dan|Izvirnik: 5×3 pri 87,5 % maksa.{G}
s57|program|Mag/Ort, teden 4|Prepisano: izvirnik ima tu teden brez mrtvega dviga.
s58|adapted|Gillingham raw bench, teden 4, lahki dan|Izvirnik: 8×3 pri 60 % maksa.{G}
s59|own|Lastna zasnova|Izvirnik ima vsak 4. teden test 1RM. Zamenjan je z lahkim tednom, da testov ni 12 na leto.
s60|adapted|Gillingham raw bench, teden 5, težki dan|Izvirnik: 1×1 pri 92,5 % maksa.{G}
s61|adapted|Gillingham raw bench, teden 5, težki dan|Izvirnik: 3×5 pri 82,5 % maksa.{G}
s62|adapted|Mag/Ort, teden 5|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 10 lb (približno 5 kg), tu + 2,5 kg.{M}
s63|adapted|Gillingham raw bench, teden 5, lahki dan|Izvirnik: 2×8 pri 70 % maksa.{G}
s64|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×5 pri 80 %.{N}
s65|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×8-10 pri 70 %.{N}
s66|adapted|Gillingham raw bench, teden 6, težki dan|Izvirnik: 1×1 pri 95 % maksa.{G}
s67|adapted|Gillingham raw bench, teden 6, težki dan|Izvirnik: 5×3 pri 85 % maksa.{G}
s68|adapted|Mag/Ort, teden 6|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 20 lb (približno 10 kg), tu + 5 kg.{M}
s69|adapted|Gillingham raw bench, teden 6, lahki dan|Izvirnik: 8×3 pri 60 % maksa.{G}
s70|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×3 pri 85 %.{N}
s71|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×6-8 pri 75 %.{N}
s72|adapted|Gillingham raw bench, teden 7, težki dan|Izvirnik: 1×1 pri 97,5 % maksa.{G}
s73|adapted|Gillingham raw bench, teden 7, težki dan|Izvirnik: 5×3 pri 87,5 % maksa.{G}
s74|adapted|Mag/Ort, teden 7|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 30 lb (približno 15 kg), tu + 7,5 kg.{M}
s75|adapted|Gillingham raw bench, teden 7, lahki dan|Izvirnik: 2×8 pri 72,5 % maksa.{G}
s76|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×1 pri 90 %.{N}
s77|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×5 pri 80 %.{N}
s78|adapted|Gillingham raw bench, teden 8, težki dan|Izvirnik: 1×1 pri 100 % maksa.{G}
s79|adapted|Gillingham raw bench, teden 8, težki dan|Izvirnik: 5×3 pri 90 % maksa.{G}
s80|program|Mag/Ort, teden 8|Prepisano: izvirnik ima tu teden brez mrtvega dviga.
s81|adapted|Gillingham raw bench, teden 8, lahki dan|Izvirnik: 8×3 pri 60 % maksa.{G}
s82|adapted|Gillingham raw bench, teden 9, težki dan|Izvirnik: 1×1 pri 95 % maksa.{G}
s83|adapted|Gillingham raw bench, teden 9, težki dan|Izvirnik: 3×5 pri 82,5 % maksa.{G}
s84|adapted|Mag/Ort, teden 9|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 30 lb (približno 15 kg), tu + 7,5 kg.{M}
s85|adapted|Gillingham raw bench, teden 9, lahki dan|Izvirnik: 2×8 pri 75 % maksa.{G}
s86|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×5 pri 80 %.{N} Ta krog se računa iz 102,5 % maksa, kar je prilagoditev.
s87|adapted|Nuckols bench 1× srednji, teden 1|Izvirnik je bench: 3×8-10 pri 70 %.{N} Ta krog se računa iz 102,5 % maksa, kar je prilagoditev.
s88|adapted|Gillingham raw bench, teden 10, težki dan|Izvirnik: 1×1 pri 97,5 % maksa.{G}
s89|adapted|Gillingham raw bench, teden 10, težki dan|Izvirnik: 5×3 pri 85 % maksa.{G}
s90|adapted|Mag/Ort, teden 10|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 40 lb (približno 20 kg), tu + 10 kg.{M}
s91|adapted|Gillingham raw bench, teden 10, lahki dan|Izvirnik: 8×3 pri 60 % maksa.{G}
s92|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×3 pri 85 %.{N} Ta krog se računa iz 102,5 % maksa, kar je prilagoditev.
s93|adapted|Nuckols bench 1× srednji, teden 2|Izvirnik je bench: 3×6-8 pri 75 %.{N} Ta krog se računa iz 102,5 % maksa, kar je prilagoditev.
s94|adapted|Gillingham raw bench, teden 11, težki dan|Izvirnik: 1×1 pri 100 % maksa.{G}
s95|adapted|Gillingham raw bench, teden 11, težki dan|Izvirnik: 5×3 pri 87,5 % maksa.{G}
s96|adapted|Mag/Ort, teden 11|Serije, ponovitve in odstotki so prepisani. Izvirnik ima tu + 50 lb (približno 25 kg), tu + 12,5 kg.{M}
s97|adapted|Gillingham raw bench, teden 11, lahki dan|Izvirnik: 2×8 pri 77,5 % maksa.{G}
s98|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×1 pri 90 %.{N} Ta krog se računa iz 102,5 % maksa, kar je prilagoditev.
s99|adapted|Nuckols bench 1× srednji, teden 3|Izvirnik je bench: 3×5 pri 80 %.{N} Ta krog se računa iz 102,5 % maksa, kar je prilagoditev.
s100|own|Lastna zasnova|Izvirnik ima tu test in 5×3 pri 90 %. Test je prestavljen na 2. dan v fitnes, kjer je pomočnik, zato je ta dan lahek.
s101|program|Mag/Ort, teden 12|Prepisano: izvirnik pravi počitek ali test.
s102|adapted|Gillingham raw bench, teden 12|Test je iz izvirnika (cilj 100 do 102,5 %), prestavljen s težkega na lahki dan.
s103|own|Lastna zasnova|Izvirnik testira 1RM. Tu je 3RM, ker je cilj zapisan v ponovitvah.
s104|adapted|Sheiko bench 2×, teden 1, 1. dan|{S}
s105|own|Lastna zasnova|SSPT traja 11 tednov, faza 12. Prvi teden po testu je zato lahek.
s106|adapted|Sheiko bench 2×, teden 1, 2. dan|{S}
s107|adapted|Sheiko bench 2×, teden 2, 1. dan|{S}
s108|program|SSPT enojke 1×, teden 1|{P}
s109|adapted|Sheiko bench 2×, teden 2, 2. dan|{S}
s110|adapted|Sheiko bench 2×, teden 3, 1. dan|{S}
s111|program|SSPT enojke 1×, teden 2|{P}
s112|adapted|Sheiko bench 2×, teden 3, 2. dan|{S}
s113|adapted|Sheiko bench 2×, teden 4, 1. dan|{S}
s114|program|SSPT enojke 1×, teden 3|{P}
s115|adapted|Sheiko bench 2×, teden 4, 2. dan|{S}
s116|adapted|Sheiko bench 2×, teden 5, 1. dan|{S}
s117|program|SSPT enojke 1×, teden 4|{P}
s118|adapted|Sheiko bench 2×, teden 5, 2. dan|{S}
s119|adapted|Sheiko bench 2×, teden 6, 1. dan|{S}
s120|program|SSPT enojke 1×, teden 5|{P}
s121|adapted|Sheiko bench 2×, teden 6, 2. dan|{S}
s122|adapted|Sheiko bench 2×, teden 7, 1. dan|{S}
s123|program|SSPT enojke 1×, teden 6|{P}
s124|adapted|Sheiko bench 2×, teden 7, 2. dan|{S}
s125|adapted|Sheiko bench 2×, teden 8, 1. dan|{S}
s126|program|SSPT enojke 1×, teden 7|{P}
s127|own|Lastna zasnova|Predloga ima tu test 1RM. Zamenjan je z lahkim dnevom, ker pride test v 12. tednu.
s128|program|SSPT enojke 1×, teden 8|{P}
s129|program|SSPT enojke 1×, teden 9|{P}
s130|program|SSPT enojke 1×, teden 10|{P}
s131|program|SSPT enojke 1×, teden 11|Prepisano: test 1RM.
s132|own|Lastna zasnova|Lahek teden po testih na koncu faze 3. Potreben je bil tudi, da se 4 + 7 tednov izide v 12.
s133|own|Lastna zasnova|Coan-Phillipi traja 10 tednov, faza 12. Prva dva tedna sta uvod po testu.
s134|program|Coan-Phillipi, teden 1|Prepisano: 1×2 pri 75 % ciljnega maksa.{C}
s135|program|Coan-Phillipi, teden 1|Prepisano: 8×3 pri 60 % ciljnega maksa.{C}
s136|program|Coan-Phillipi, teden 2|Prepisano: 1×2 pri 80 % ciljnega maksa.{C}
s137|program|Coan-Phillipi, teden 2|Prepisano: 8×3 pri 65 % ciljnega maksa.{C}
s138|program|Coan-Phillipi, teden 3|Prepisano: 1×2 pri 85 % ciljnega maksa.{C}
s139|program|Coan-Phillipi, teden 3|Prepisano: 6×3 pri 70 % ciljnega maksa.{C}
s140|program|Kizen 6 Week Bench, teden 1, 1. dan|{K}
s141|program|Coan-Phillipi, teden 4|Prepisano: 1×2 pri 90 % ciljnega maksa.{C}
s142|program|Coan-Phillipi, teden 4|Prepisano: 5×3 pri 75 % ciljnega maksa.{C}
s143|program|Kizen 6 Week Bench, teden 1, 2. dan|{K}
s144|program|Kizen 6 Week Bench, teden 2, 1. dan|{K}
s145|program|Coan-Phillipi, teden 5|Prepisano: 3×3 pri 80 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s146|program|Coan-Phillipi, teden 5|Prepisano: 3×3 pri 65 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s147|program|Kizen 6 Week Bench, teden 2, 2. dan|{K}
s148|program|Kizen 6 Week Bench, teden 3, 1. dan|{K}
s149|program|Coan-Phillipi, teden 6|Prepisano: 1×2 pri 85 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s150|program|Coan-Phillipi, teden 6|Prepisano: 3×3 pri 70 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s151|program|Kizen 6 Week Bench, teden 3, 2. dan|{K}
s152|program|Kizen 6 Week Bench, teden 4, 1. dan|{K}
s153|program|Coan-Phillipi, teden 7|Prepisano: 1×2 pri 90 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s154|program|Coan-Phillipi, teden 7|Prepisano: 3×3 pri 75 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s155|program|Kizen 6 Week Bench, teden 4, 2. dan|{K}
s156|program|Kizen 6 Week Bench, teden 5, 1. dan|{K}
s157|program|Coan-Phillipi, teden 8|Prepisano: 1×2 pri 95 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s158|program|Coan-Phillipi, teden 8|Prepisano: 3×3 pri 70 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s159|program|Kizen 6 Week Bench, teden 5, 2. dan|{K}
s160|program|Kizen 6 Week Bench, teden 6, 1. dan|{K}
s161|program|Coan-Phillipi, teden 9|Prepisano: 1×1 pri 97,5 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s162|program|Coan-Phillipi, teden 9|Prepisano: 2×3 pri 70 % ciljnega maksa.{C} Skomigov iz izvirnika ni v programu.
s163|program|Kizen 6 Week Bench, teden 6, 2. dan|{K}
s164|own|Lastna zasnova|Kizen ima na ta dan test. Prestavljen je na 2. dan v fitnes, kjer je pomočnik, zato je ta dan lahek.
s165|adapted|Coan-Phillipi, teden 10|Test ciljnega maksa je iz izvirnika. Izpuščeno je 2×3 pri 60 % po testu.
s166|adapted|Kizen 6 Week Bench, teden 7|Test je iz izvirnika, prestavljen na drugi bench dan v tednu.`;

const LIFTS = {
  bench: { name: 'Bench', baseReps: 1, stepKg: 2.5, maxGainPerPhase: 5 },
  deadlift: { name: 'Deadlift', baseReps: 1, stepKg: 2.5, maxGainPerPhase: 10 },
  ohp: { name: 'OHP', baseReps: 1, stepKg: 2.5, maxGainPerPhase: 4 },
  hack: { name: 'Hack squat', baseReps: 8, stepKg: 2.5, maxGainPerPhase: 10, variantNote: 'Vedno ista naprava, ista elastika na isti višini in ista globina. Max velja samo za to različico.' }
};

// weekday: 0 = Monday, the suggested one
const DAYS = [
  { id: 'd1', name: 'Deadlift in lažji bench', place: 'doma', weekday: 0 },
  { id: 'd2', name: 'Težek bench', place: 'fitnes', weekday: 2 },
  { id: 'd3', name: 'Noge', place: 'fitnes', weekday: 3 },
  { id: 'd4', name: 'Hrbet in biceps', place: 'fitnes', weekday: 4 },
  { id: 'd5', name: 'OHP, rame in triceps', place: 'fitnes', weekday: 5 }
];

// day, exercise, sets x reps in phases 1 and 3, in phases 2 and 4, note. The most
// important one of a day comes first: short of time, they are left out from the last.
const ACCESSORIES = [
  ['d1', 'Pull-ups', '3x6-10', '2x6-8', 'Dodatno težo daj šele, ko narediš vse serije po 10'],
  ['d1', 'Plank', '3x', '2x'],
  ['d2', 'Incline Dumbbell Press', '3x8-12', '2x8-10'],
  ['d2', 'Lateral Raise', '3x15', '2x15'],
  ['d2', 'Overhead Triceps Extension', '3x10-15', '2x10-15'],
  ['d3', 'Romanian Deadlift', '3x8', '2x6', 'Začni pri 55 % deadlift maksa, 3 ponovitve v rezervi'],
  ['d3', 'Leg Curl', '4x10-12', '3x8-10'],
  ['d3', 'Leg Extension', '3x12-15', '2x12-15', '2 do 3 ponovitve v rezervi'],
  ['d3', 'Leg Press Calf Raise', '4x10-15', '3x10-15'],
  ['d4', 'Close-grip Lat Pulldown', '4x8-10', '4x6-8'],
  ['d4', 'T-Bar Row', '3x8-10', '3x6-8', 'Najraje z oporo za prsi. Če je ni, veslaj na kablu, ker je dan prej RDL'],
  ['d4', 'Seated Cable Row', '3x10-12', '3x8-10'],
  ['d4', 'Face Pull', '3x15-20', '3x15-20'],
  ['d4', 'Dumbbell Curl', '4x8-12', '3x8-10'],
  ['d4', 'Rear Delt Fly', '3x15-20', '2x15-20'],
  ['d4', 'Hammer Curl Cable', '3x10-15', '2x10-15'],
  ['d5', 'Lateral Raise', '4x12-15', '3x12-15'],
  ['d5', 'Triceps Pushdown', '4x8-12', '3x8-10']
];

// Light weeks: half the sets, rounded up, and no weight more than the last time.
// The first weeks of the year: no more than 2 sets of each. Week 12: no
// accessories on the days before the tests that are still to come.
const ACCESSORY_RULES = { introWeeks: { phase: 1, weeks: [1, 2, 3], maxSets: 2 }, lightWeeks: [4, 8, 12], lightSetsFactor: 0.5, testWeek: 12, skipInTestWeek: ['d1', 'd2', 'd3', 'd4'], repsInReserve: [1, 3] };

// Free days between two sessions; which day goes first when one is lost, and what
// stands in for it; a week with three sessions; the lighter bench without a rack
// with safety bars at home. The app only suggests.
const SCHEDULE = {
  minFreeDaysBetween: [
    { from: 'd1', to: 'd2', days: 1 }, { from: 'd2', to: 'd5', days: 1 }, { from: 'd3', to: 'd1', days: 2 },
    { from: 'd4', to: 'd1', days: 1 }, { from: 'd5', to: 'd1', days: 1 }
  ],
  dropFirst: 'd4',
  ifDropped: { day: 'd4', addTo: ['d2', 'd5'], exercise: 'Close-grip Lat Pulldown', sets: 4, repsMin: 8, repsMax: 10 },
  threeDayWeek: { days: ['d1', 'd2', 'd5'], moveLift: { lift: 'hack', to: 'd2' } },
  withoutHomeRack: { moveLightBenchTo: 'd5', dropLightBenchInBenchTestWeek: true }
};

const ADAPTATION = {
  confirmIfGainOver: 0.075, confirmIfDropOver: 0.05, minTestRpe: 7, maxTestReps: 10,
  estimateDiscount: { base1: [{ repsTo: 3, factor: 1 }, { repsTo: 6, factor: 0.975 }, { repsTo: 10, factor: 0.95 }], base8: [{ repsTo: 5, factor: 0.975 }, { repsTo: 10, factor: 1 }] },
  early: { gainRatio: 1.04, dropRatio: 0.95, raiseBy: 0.025, lowerBy: 0.05, weeksInRow: 2, cooldownWeeks: 3, minRpe: 8, maxReps: { base1: 6, base8: 10 } },
  magOrt: { kgPerStep: 2.5, amrapTarget: 8 },
  testAttempts: [0.9, 0.95, 1]
};

// Share of the 1RM by RPE and reps (1 to 10).
const RPE_TABLE = {
  '10': [1, 0.955, 0.922, 0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739],
  '9.5': [0.978, 0.939, 0.907, 0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723],
  '9': [0.955, 0.922, 0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739, 0.707],
  '8.5': [0.939, 0.907, 0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723, 0.694],
  '8': [0.922, 0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739, 0.707, 0.68],
  '7.5': [0.907, 0.878, 0.85, 0.824, 0.799, 0.774, 0.751, 0.723, 0.694, 0.667],
  '7': [0.892, 0.863, 0.837, 0.811, 0.786, 0.762, 0.739, 0.707, 0.68, 0.653]
};

const EXERCISES = { bench: ['bench', 'Bench Press'], close: ['bench', 'Close-grip Bench Press'], deadlift: ['deadlift', 'Deadlift'], ohp: ['ohp', 'Overhead Press'], hack: ['hack', 'Hack Squat'] };

function readItem(text, id) {
  const [what, form, ...rest] = text.trim().split(' '), [lift, exercise] = EXERCISES[what];
  const src = rest.pop() ?? null, it = { id, lift, exercise };
  const test = /^test(\d+)$/.exec(form), work = /^(\d+)x(\d+)(\+|-(\d+))?$/.exec(form);
  if (test) Object.assign(it, { kind: 'test', testReps: Number(test[1]), checkpoint: rest.shift() });
  else if (work) {
    const min = Number(work[2]);
    Object.assign(it, { kind: 'work', sets: Number(work[1]), repsMin: min, repsMax: work[3] === '+' ? null : Number(work[4] || min), pct: Number(rest.shift().slice(1)) });
    if (work[3] === '+') it.amrap = true;
  } else it.kind = 'rest';
  for (const w of rest) {
    if (w.startsWith('step')) it.progressStep = Number(w.slice(4));
    else if (w.startsWith('pause')) it.restSec = w.slice(5).split('-').map(Number);
    else if (w === 'optional') it.optional = true;
    else if (w.startsWith('note')) it.note = NOTES[Number(w.slice(4))];
    else throw new Error(`Neznan zapis: ${w}`);
  }
  it.src = src;
  return it;
}

function readWeek(line, phaseId) {
  const [, n, body] = /^(\d+) +(.*)$/.exec(line), week = Number(n);
  const lines = new Map(body.split(' / ').map(s => /^\s*(d\d): (.*)$/.exec(s).slice(1)));
  // Every day is there, also one without a main lift.
  return { week, sessions: DAYS.map(({ id }) => ({ day: id, items: lines.has(id) ? lines.get(id).split(' + ').map((t, i) => readItem(t, `${phaseId}w${week}${id}-${i + 1}`)) : [] })) };
}

const readSets = t => { const [, sets, min, max] = /^(\d+)x(\d+)?(?:-(\d+))?$/.exec(t); return { sets: Number(sets), repsMin: min ? Number(min) : null, repsMax: min ? Number(max || min) : null }; };

export const readAccessory = ([day, exercise, odd, even, note]) => ({ day, exercise, odd: readSets(odd), even: readSets(even), note: note || '' });

export const YEAR_PROGRAM = {
  id: 'moc-2027', revision: 3, name: 'Program moči 2027', weeksPerPhase: 12, startISO: '2027-01-18',
  days: DAYS, lifts: LIFTS, adaptation: ADAPTATION, rpeTable: RPE_TABLE,
  phases: PHASES.map(p => ({ id: p.id, name: p.name, programs: p.programs, weeks: p.text.trim().split('\n').map(l => readWeek(l, p.id)) })),
  accessories: ACCESSORIES.map(readAccessory),
  accessoryRules: ACCESSORY_RULES, schedule: SCHEDULE,
  sources: Object.fromEntries(SOURCES.trim().split('\n').map(l => {
    const [id, type, from, why] = l.split('|');
    return [id, { type, from, why: why.replace(/\{(\w)\}/g, (m, k) => PARTS[k]) }];
  }))
};

# Program moči 2027: potek dela

Enoletni program za bench, mrtvi dvig, OHP in hack squat, ki teže računa iz zadnjega testa. Osnova je paket `program-2027` (navodila, podatki, referenčni izračun, 13 testov).

Repozitorij je javen: sem ne sodijo osebni podatki (maksi, cilji, opombe iz dnevnika).

## Faze

- [x] 1. Raziskava: prava kopija, arhitektura, shramba, obstoječi programi
- [x] 2. Podatki in izračun: `yearProgram.js`, `yearEngine.js`. Vseh 13 izvirnih testov uspe (tečejo lokalno, ker imajo osebne številke), v projektu so enakovredni z izmišljenimi maksi.
- [x] 3. Stanje: `yearState.js` poveže izračun s podatki, `yearStart.js` je obrazec za začetek. Uvoz kopije od prej in z novim programom ne izgubi nobenega treninga (`test/year.test.js`).
- [x] 4. Trening: računane serije, pomožne vaje, opombe, počitek, »Zakaj ta serija« in izbira ob bolečini (`yearSheets.js`)
- [x] 5. Testi in prilagajanje: obrazec, potrditve, cilji, predlogi in ponovitev tedna (`yearTest.js`). Vseh 6 ročnih preizkusov iz navodil deluje v aplikaciji.
- [x] 6. Pregled: zaslon `leto` (teden, maksi, cilji, odstopanje, teže po tednih) in graf maksov (`yearChart.js`). Preverjeno pri 320, 360 in 390 px, v temni temi in s povečano pisavo.
- [ ] Preizkus na pravem telefonu

Vmesne faze imajo v sporočilu commita `[skip ci]`, sicer bi vsak push izdal nedokončano različico. Izda se šele celota.

## Kaj aplikacija že ima (1.1.47)

- Capacitor, čisti moduli JS brez ogrodja, `esbuild` v en sveženj, testi z `node:test` (`npm test`).
- Vsi podatki so en objekt v `localStorage` (`gymapp:v1`, `www/js/state.js`), z dnevno kopijo. Varnostna kopija je ta objekt kot JSON, zato je novo polje samodejno v njej. `migrate()` dopolni stare podatke.
- Programi: `liftPrograms.active[dvig]` (en dvig), `programs.active` (celoten program), `experiment.active` (bench). Vsi se vidijo skozi `runningPrograms()` v `programAdmin.js`.
- Celoten program že zna: en aktiven naenkrat, trening na Domov, tedenski plan, prestavljanje na drug dan, vpis za nazaj, preskok, ustavitev in nadaljevanje. Trening dobi oznako `program: { id, idx }`.
- Pomožne vaje z dvojno progresijo so že vrsta vaje (`kind: 'dp'`), ogrevanje že računa `warmups()`.
- RPE tabela v paketu je enaka tisti v `programEngine.js`.

## Kako se vključi

- Program postane nova vrsta celotnega programa v `programs.active`, ne četrti mehanizem zraven. `state` iz izračuna (`sequence`, `maxes`, `goals`, `amrap`) se shrani na ta zapis.
- `program-engine.js` ostane čist in ločen. Teže se računajo sproti, opravljeni treningi hranijo svoje.
- Serije iste vaje v istem dnevu se združijo v eno vajo z več vrsticami.
- Hack squat ni med štirimi dvigi aplikacije (`LIFTS`) in ima osnovo 8RM, zato svoj max hrani program.
- Test: poskusi se vpišejo kot običajne serije, obrazec iz njih predlaga rezultat, uporabnik ga potrdi. Tako ni dvojnega vnosa.
- Obrazec za začetne makse pokaže ob vsakem polju oceno iz dnevnika.

## Odprto, na kar je treba paziti

- Mag/Ort: referenčni izračun nevpisano serijo 8+ šteje za uspešno tudi v preteklih tednih. Preskočen trening bi tako dvignil težo. Ob preskoku se zapiše 0 ponovitev.
- Ponovitev tedna premakne številke poznejših treningov, zato je dovoljena samo za tekoči teden.
- Popravek testnega treninga v zgodovini mora ponuditi popravek maksa.
- Razmik med dnevi v tedenskem planu je zdaj enak za cel program. Tu velja samo za d1/d2, d3/d4 in d4/d1.
- OHP se testira s 3RM, izračun ga označi kot oceno. Na grafu naj se vidi kot načrtovan test.

## Potrjeno

1. Načrta GZCLP in Texas v eksperimentu se odstranita ob začetku programa. Sta samo načrta, nič ne teče.
2. Zaokroževanje: skupna nastavitev koraka, da je vnos na enem mestu.
3. Neuspešna serija 8+ pri Mag/Ort zadrži dodatek, zraven je gumb za ponovitev tedna.
4. Izpuščeni dnevi: trening počaka do izvedbe, datumi se zamaknejo sami. Preskok samo na zahtevo.
5. Pomožne vaje: One-arm Dumbbell Row, Plank, Romanian Deadlift, Incline Dumbbell Press, Face Pull, Triceps Pushdown, Dumbbell Curl.
6. Osebni podatki ostanejo na telefonu, vnesejo se ob začetku.
7. Pomožne vaje v tednih 4, 8 in 12 imajo 2 seriji.
8. Dan d5 je na voljo po želji in nikoli ne zadrži naslednjega tedna.

## ČAKA NA POTRDITEV

- Coan-Phillipi v 4. fazi: če odgovor na vprašanje ni »da«, aplikacija ponudi samo nižji max (−5 % ali −10 %). Ali naj ponudi drug program?
- Poskusi pri testih 3RM in 8RM so po paketu trije (90, 95 in 100 %) in na koncu faze še cilj, vsak s 3 oziroma 8 ponovitvami. Ali naj bo pri 8RM hack squata poskusov manj?

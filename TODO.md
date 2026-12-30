# Program moči 2027: potek dela

Enoletni program za bench, mrtvi dvig, OHP in hack squat, ki teže računa iz zadnjega testa. Osnova je paket `program-2027` (navodila, podatki, referenčni izračun, 13 testov).

Repozitorij je javen: sem ne sodijo osebni podatki (maksi, cilji, opombe iz dnevnika).

## Faze

- [x] 1. Raziskava: prava kopija, arhitektura, shramba, obstoječi programi
- [ ] 2. Podatki in izračun: vseh 13 testov uspe v projektu
- [ ] 3. Stanje: shramba, varnostna kopija, uvoz stare kopije, en aktiven program na dvig
- [ ] 4. Trening: današnji trening, vnos, pomožne vaje
- [ ] 5. Testi in prilagajanje: obrazec, potrditve, premični cilji, predlogi, ponovitev tedna
- [ ] 6. Pregled: program, graf maksov, razlage, ozek zaslon in telefon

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

## ČAKA NA POTRDITEV

1. Načrta GZCLP in Texas v eksperimentu: odstraniti ob vklopu programa? Predlog: da. Sta samo načrta, nič ne teče.
2. Zaokroževanje: skupna nastavitev koraka ali ločena za vsak dvig? Predlog: skupna, da je vnos na enem mestu.
3. Neuspešna serija 8+ pri Mag/Ort: zadrži dodatek ali ponovi teden? Predlog: zadrži, zraven gumb za ponovitev tedna.
4. Izpuščeni dnevi: samodejni zamik ali po potrditvi? Predlog: samodejno, trening počaka do izvedbe. Preskok samo na zahtevo.
5. Imena pomožnih vaj. Predlog, vse so že v seznamu vaj: One-arm Dumbbell Row, Plank, Romanian Deadlift, Incline Dumbbell Press, Face Pull, Triceps Pushdown, Dumbbell Curl.
6. Osebni podatki iz paketa (začetni maksi, cilji, opombe): v javno kodo ali samo na telefon? Predlog: samo na telefon, vnesejo se ob začetku.
7. Pomožne vaje v lahkih in testnih tednih (4, 8, 12) v paketu niso določene. Predlog: 2 seriji namesto polnega števila.
8. Dan d5 v fazi 1 ima samo pomožne vaje. Predlog: na voljo po želji, nikoli ne zadrži naslednjega tedna.

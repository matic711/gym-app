# Gym aplikacija

Mobilna aplikacija za sledenje treningom (Capacitor + čisti JavaScript, brez ogrodja).
Koda je bila obnovljena iz nameščenega APK-ja (`com.gymapp.mobile`).

## Zasloni (`www/js/screens/`)
- **uvod** – prvi zagon nove namestitve (in po „Izbriši vse podatke“): obnovitev iz kopije, tedenski cilj,
  kaj spremljaš in kateri opomniki naj bodo vklopljeni
- **domov** – tedenski cilj, naslednji trening, današnji vnosi (teža, spanec, počutje), volumen
- **trening / novTrening** – seznam treningov in vnos novega treninga
- **predloge** – predloge treningov (Push, Pull, Noge …)
- **zdravje** – teža, spanec, počutje, energija
- **analitika** – grafi in statistika
- **nastavitve** – tema, velikost pisave, opomniki, izvoz/uvoz podatkov (JSON)
- **urediTrening** – urejanje že končanega treninga (klik na trening v zgodovini)
- **vaja** – statistika posamezne vaje z grafi (najtežji dvig, volumen, ponovitve)
- **leto** – pregled enoletnega programa: teden, maksi in cilji, graf maksov, teže po tednih
- **koledar** – mesečni pregled (treningi, vpisi počutja); klik na dan pokaže počutje in treninge tistega dne
- **forma** – analiza: kako spanec, stres, energija in teža vplivajo na lifte; opozorilo, ko nazaduješ

Imena vaj so v angleščini (knjižnica v `exercises.js`). Starejši podatki s slovenskimi imeni se ob
prvem zagonu enkrat preimenujejo (`SL_TO_EN`), iskanje vaj pa razume tudi slovenske besede.

## Predlogi teže – double progression (`www/js/progression.js`)
Za vsako vajo pogleda zadnji trening te vaje. Delovne serije = serije z najvišjo težo; ogrevalne in
back-off serije se ohranijo in premaknejo sorazmerno z delovno težo.
- Razpon ponovitev: privzeto compound 6–8 (noge +5 kg, ostalo +2,5 kg), izolacija 10–15, lastna teža 6–12.
  Če nekdo vajo dela izven tega (npr. squat 3×5 ali bench 3×10), se razpon določi iz njegovih prvih
  treningov (4–6, 10–12 …) in se po 3 treningih zaklene; na zaslonu vaje ga lahko spremeniš.
- Vse delovne serije na vrhu razpona (zadnja sme biti ponovitev krajša) → +korak teže, cilj spodnja meja.
- Sicer ista teža in +1 ponovitev. Če je naslednji korak teže prevelik za to težo (npr. 10 → 12,5 kg),
  najprej predlaga več ponovitev, da skok ne pade pod razpon.
- Dvakrat zapored pod razponom (prva serija ali povprečje) pri isti teži brez napredka → ~−10 %
  (vedno vsaj en korak).
- Slab jutranji vpis (spanec < 6 h, kakovost 1/5 ali stres ≥ 8) → namesto dviga „drži težo“.
- Lažji trening (delovna teža ≥ 5 % pod prejšnjim) se preskoči; dvakrat zapored lažje je nova raven.
Med treningom ✓ na prazni seriji prevzame predlog za to vrstico, „Uporabi“ izpolni vse vrstice.

## Rekordi (`www/js/records.js`)
Rekord je delovna serija, težja od vseh do zdaj, ali več ponovitev z najtežjo težo do zdaj; pri vajah z lastno
težo štejejo ponovitve. Prvi trening vaje ni rekord. Isto pravilo velja povsod: med treningom se pod
odkljukano serijo pokaže „Nov rekord · prej …“ (ena oznaka na vajo, na najboljši seriji; izgine, če kljukico
odstraniš ali številko popraviš), ob koncu jih našteje sporočilo, nato so v Analitiki in poročilih.

## Analitika (zaslon `analitika`)
Obdobje velja za ves zaslon: Teden in Mesec sta koledarska (kot poročila), 3 mes./Leto/Vse se končajo danes.
Obdobje v teku se primerja z enakim številom dni prejšnjega. Kartice: Moč (sprememba glede na prej
in glede na telesno težo, graf, najtežji dvigi), Trening (volumen po dnevih/tednih/mesecih), Rekordi v obdobju,
Teža, Spanec (4–10 h, cilj 7 h), Počutje (lestvica 1–5, energija, stres), Statistika po vajah.

## Poročila (`www/js/reports.js`, zaslon `porocilo`)
Kratek pregled z besedami (ne ponavlja grafov): treningi glede na cilj, uvrstitev po volumnu, novi rekordi
ali najtežji dvig, napredek, povprečen spanec/stres/teža, rednost vpisov, platoji in fokus za naprej.
Gumb Deli (besedilo), „Podrobno“ odpre Analitiko. Obvestilo v nedeljo 19:00 in zadnji dan v mesecu 19:00,
na Domov kartica, dokler ga ne odpreš; arhiv za nazaj s puščicami.

## Platoji (`www/js/plateau.js`)
Vaja je na platoju, če se je v zadnjih 21 dneh še delala, a od zadnjega napredka (večja delovna teža
ali več ponovitev pri najboljši teži) minejo vsaj N tednov (privzeto 4) in vsaj 4 treningi.
Če je telesna teža v tem času padla za 2 % ali več, je označeno kot cut (moč drži). Predlogi: spanec/stres,
deload, sprememba razpona, dodatna serija, varianta vaje.

## Trening programa na katerikoli dan

Med treningom „Dodaj trening programa“ pokaže naslednjih šest treningov tekočih programov (za en dvig ali celoten
program), ne glede na tedenski plan. Izbrani trening gre na vrh, že narejene serije ostanejo in dodajo se samo
manjkajoče. Pri programih za en dvig drugi dnevi istega tedna ostanejo na vrsti; izpuščeni prejšnji tedni se označijo
kot preskočeni šele, ko trening končaš
(`sessionPick.js`, `components/sessionSheet.js`).

## Premik treninga in vpis za nazaj
„Prestavi“ (Domov, Tedenski plan, kartica programa) da en trening programa na drug dan; dnevi v planu ostanejo. Okno
sproti pokaže, kdaj pridejo naslednji treningi. Pravila (`moves.js`, `placeSessions` v `weekPlan.js`):
- vrstni red treningov se s premikom ne spremeni in nič se ne preskoči;
- na izbrani dan trening gre vedno, tudi ko je teden že poln; pred njim program nima drugega treninga;
- naslednji trening ne pride dan za prejšnjim, razen če ima program v planu dva zaporedna dneva;
- trening, zamaknjen čez nedeljo, šteje v svoj prvotni teden;
- če izbrani dan mine brez treninga, trening počaka na naslednji dan iz plana.

„Vpiši za nazaj“ (kartica programa) ali „Ta trening je že opravljen“ (okno za premik) odpre urejevalnik s serijami iz
programa in izbranim datumom; shrani se šele s „Shrani“ in šteje v program (`sessionPick.js`, `components/moveSheet.js`).

## Predogled programa (`www/js/programPreview.js`, `components/previewSheet.js`)
„Predogled“ ob „Začni“ (in v začetnem listu) pokaže vse treninge programa po tednih, z datumi, vajami in težami, še
preden se začne. Program za en dvig se ponavlja, zato je prikazan za leto naprej, ostali do konca.
- Računa isti izračun kot pri tekočem programu, v podatke ne zapiše ničesar (`test/preview.test.js` primerja oba).
- Teže so iz zdajšnjih maksov. Kjer jih določijo prejšnji treningi, je teža samo pri prvem, brez maksa pa je ni.

## Program moči 2027 (`www/js/yearProgram.js`, `yearEngine.js`, `yearState.js`)
Enoletni program za bench, mrtvi dvig, OHP in hack squat (4 faze po 12 tednov, 5 dni na teden, prvi doma).
V knjižnici programov je med celotnimi programi, zaslon `leto` je njegov pregled.
- Teže prihodnjih treningov se vedno računajo iz maksa, ki velja za tisti teden. Opravljeni treningi obdržijo svoje.
- Test velja od naslednjega tedna. Rezultat, ki je več kot 7,5 % višji ali 5 % nižji, je treba najprej potrditi.
- Brez testa ostane prejšnji max ali se uporabi ocena iz dnevnika, ki je v pregledu in na grafu vedno označena.
- Med testi aplikacija samo predlaga (dvig, znižanje, ponovitev tedna), sama ne spremeni ničesar.
- Izpuščen trening počaka, datumi se zamaknejo sami. Kjer je med dnevi potreben premor, ga plan upošteva; če začneš
  prej, aplikacija to samo pove.
- „Rack doma“: brez racka z varnostnimi prečkami lažjega benča doma ni, pride v fitnes. Sprememba velja od naslednjega
  tedna. Teden ima lahko tudi 4 ali 3 treninge, glavni dvigi se premaknejo in ne odpadejo.
- Začetek je lahko kasnejši ponedeljek (`yearWaiting.js`). Do takrat ostanejo programi, plan, 1RM in cilj nespremenjeni.
- Treningi programa so v podatkih zapisani z zaporedno številko, zato se seznam že začetih tednov ne sme spremeniti:
  tedni, ki so bili trenirani po starem razporedu dni, ga obdržijo (`yearOld.js`, `adoptLayout`).
- `yearProgram.js` so podatki, `yearEngine.js` čist izračun, `yearState.js` povezava s podatki aplikacije.
  Začetni maksi in cilji so samo na telefonu.

## Deljenje s kodo QR (`www/js/share.js`, `components/shareSheets.js`)
Predloge (Trening → Predloge → Deli predloge ali v urejanju predloge) in vgrajeni programi (začetni list ali
kartica programa v teku) se pokažejo kot koda QR, brez strežnika in računa; isto gre tudi kot besedilo v sporočilu.
V kodi so samo imena predlog, vaje in število serij oziroma ključ programa – nikoli teže, 1RM ali treningi.
Drugi telefon: „Dodaj s kodo QR“, pregled, potrditev; predloge se dodajo k obstoječim, program se odpre v svojem
začetnem listu. Prebrano besedilo je tuje: `readShared` sprejme samo znana polja v mejah, vse drugo zavrne.
Kodo nariše knjižnica [uqr](https://github.com/unjs/uqr) (MIT), prebere pa Googlov skener brez dovoljenja za kamero.

## Prehrana (neobvezno, `www/js/nutrition.js`, zaslon `prehrana`)
Vklopi se v Nastavitve → Prehrana; izklopljena je povsod skrita (podatki ostanejo). Dnevni vnos po obrokih,
kalorije in makrohranila glede na cilje (ročno ali „Predlagaj cilje“ iz telesne teže). Izdelki:
iskanje v bazi Open Food Facts, skeniranje črtne kode (Google ML Kit skener, `www/js/scanner.js`,
brez dovoljenja za kamero), lastni izdelki s črtno kodo, ki jih skener potem najde. Uporabljeni izdelki
iz baze se shranijo lokalno za uporabo brez povezave. Povzetek na Domov, v koledarju in poročilih.
Zvezdica pri količini doda živilo med priljubljena (`nutrition.favorites`, ključi izdelkov): v „Dodaj“ so na vrhu
in predlagajo zadnjo vpisano količino. „Kopiraj iz drugega dne“ (`components/copyDay.js`) doda izbrane obroke
k že vpisanim, ničesar ne prepiše in se da razveljaviti.

## Jutranji vpis
Pri novem uporabniku so opomniki, alarm in zaklep izklopljeni, dokler jih ne vklopi v uvodu ali v
Nastavitvah (`QUIET` v `state.js`), zato telefon prej tudi ne vpraša za dovoljenje za obvestila. Manjkajoče
nastavitve v starejših podatkih in kopijah se dopolnijo z dosedanjimi vrednostmi (`defaultSettings`).

Z vklopljenim zaklepom aplikacija pokaže samo zaslon „Dobro jutro“, dokler današnji dan ni vpisan (od 4:00
naprej; Nastavitve → Opomniki → Zakleni aplikacijo do vpisa). Obvestilo pride ob nastavljeni uri
in se ponavlja (+1 h, +2 h, +3 h, +5 h, +9 h, 21:00), dokler dan ni vpisan.

## Analiza forme (`www/js/analysis.js`)
- Vsako vajo na treningu primerja z mediano zadnjih (do 6) treningov iste vaje → forma v %.
  Serije z različnim številom ponovitev preračuna na primerljivo moč (Epley), prikaže pa samo %.
- Trend: zadnji 4 tedni proti prejšnjim 4 — moč, moč na kg telesne teže, teža, volumen,
  treningi na teden, rednost vpisov. „Nazaduješ“ pomeni padec moči glede na telesno težo za 3 % ali več;
  če moč pada samo sorazmerno s težo (cut), je to označeno kot pričakovano.
- Vplivi: treningi se razdelijo na polovico z višjo in nižjo vrednostjo dejavnika (spanec, stres …)
  in primerja se povprečna forma. Potrebnih je vsaj 8 treningov z vpisom tistega dne.

## Opomniki (`www/js/reminders.js`, `www/js/notifications.js`)
- Domov prikaže kartico **Za vpisati**: manjkajoč dnevni vpis, manjkajoč včerajšnji vpis,
  trening, ki še teče, in trening, ko zaostajaš za tedenskim ciljem.
- Trening je „nujen“, ko je preostalih treningov do tedenskega cilja toliko kot preostalih dni
  (ali več), sicer pa opomni, ko je od zadnjega treninga minilo preveč dni (cilj 4 → 3 dni).
- Na telefonu se za 7 dni vnaprej načrtujejo obvestila (jutranji vpis s ponavljanjem, 18:00 trening).
  Ob vsakem vpisu se načrt preračuna, zato že vpisani dnevi ne zvonijo.

Podatki se hranijo lokalno (`localStorage`, ključ `gymapp:v1`), glej `www/js/state.js`.

Slike napredka so datoteke v zasebni mapi aplikacije (`www/js/photos.js`). V Googlovo varnostno kopijo telefona
gredo podatki, slike pa ne (`android-res/xml`, v manifest jih vpiše GitHub Actions). Pri neposrednem prenosu
s telefona na telefon (Android 12 in novejši) Android prenese tudi slike. Izvirnik, ki ga ob fotografiranju iz
aplikacije pusti fotoaparat, se po shranjevanju izbriše; starejše pokaže zaslon Slike napredka.

## Obnovitev iz kopije (`www/js/importData.js`, `www/js/restore.js`)
Datoteka se najprej preveri: popravljivi zapisi se popravijo, neberljivi se izpustijo in preštejejo, izračuni
se preizkusijo na kopiji. Šele po potrditvi se podatki zamenjajo. Prejšnji se prej shranijo v datoteko v
aplikaciji (zadnji trije, 30 dni), zato zamenjavo lahko razveljaviš v Nastavitvah.
Če glavni zapis manjka ali je poškodovan, aplikacija ob zagonu uporabi zadnjo dnevno kopijo in to pove.

## Razvoj
```
npm install
npm run serve      # zgradi bundle in zažene v brskalniku
npm test           # testi (Node, brez telefona); `npm test import` zažene samo test/import.test.js
```

Testi (`test/`) preverijo selitev starih podatkov, varnostno kopijo, obnovitev in razveljavitev, predloge
teže ter teže vseh treningov vseh programov. Podatki v njih so izmišljeni (`test/support/person.js`).
GitHub Actions jih zažene pred gradnjo: če kateri ne uspe, se nova različica ne objavi.

## Namestitev na telefon (GitHub Actions)
Ob vsakem pushu na `main` ali `claude/fitness-app-dev-foj4jp` GitHub Actions zgradi APK in ga objavi
kot Release. Na telefonu odpri
https://github.com/matic711/gym-app/releases/latest/download/gym-app.apk in namesti čez obstoječo aplikacijo
(ali v aplikaciji: Nastavitve → Posodobitve → Preveri). Podatki ostanejo, ker je vsak APK podpisan
z istim ključem iz secreta `ANDROID_KEYSTORE_BASE64` (base64 datoteke keystore, alias `androiddebugkey`,
gesli `android`). Ključ hrani na varnem — brez njega posodobitev brez izgube podatkov ni mogoča.

Objavljena je različica release: računalnik z USB razhroščevanjem nima neposrednega dostopa do njenih podatkov.
Pred objavo se preverijo podpis, ime paketa, številka različice in da APK ni razhroščevalni.

## Android (lokalno)
```
npm install
npx cap add android   # samo prvič
npm run android       # build + sync + odpre Android Studio
npm run phone         # zadnjo objavljeno različico prenese in namesti na priklopljen telefon
```

`adb install -r` ohrani podatke. APK, zgrajen na računalniku, ima nižjo številko različice in morda drug
ključ, zato ga telefon čez nameščeno aplikacijo ne sprejme (`INSTALL_FAILED_UPDATE_INCOMPATIBLE` ali
`INSTALL_FAILED_VERSION_DOWNGRADE`) in ničesar ne spremeni. Aplikacije zaradi tega ne odstranjuj: z njo bi
odstranil tudi podatke.

# Vanskelighetsanalyse av hele brettbanken

21. desember 2026. Ren analyse, ingen endring i spillet. Data og skript ligger i `tools/difficulty/`.

## Konklusjon

Alle 2 873 brett i spillet er løst med samme metode: menneskelige teknikker, de enkleste først, uten gjetting og uten å se på den lagrede løsningen. Tre funn er viktige for progresjonsmodellen:

1. **I Ett lys er den deduktive vanskeligheten nesten lik på tvers av familiene.** Snittet ligger mellom 2,6 og 3,3 på skalaen under, for alle tolv familier. Det som gjør Möbius tyngre enn Klassisk, er altså geometrien, ikke logikken. Det bekrefter at vi trenger både en geometrigruppe og en klasse innenfor familien.
2. **De store familiene står stille i mange kapitler.** I Lanterner, Kantkoblede lanterner, Delte farger og Kuber stiger vanskeligheten de første 2–3 kapitlene og ligger så omtrent flatt i 10–15 kapitler. Det er her gjentakelsen vil skinne gjennom.
3. **To lys er en annen type spill.** Nesten alle To lys-brett krever at spilleren prøver en antakelse og ser at den fører til en motsigelse. Ett lys-brett krever aldri det. 11 To lys-brett løses ikke engang med det. To lys bør derfor ha sin egen vanskelighetsskala.

Analysen stemmer godt med vanskelighetsmålet som allerede er lagret for brettene (korrelasjon 0,64–0,92 per familie). Metoden måler altså det samme som spillet allerede målte, men nå for alle brett og alle familier på samme måte.

## Metode

Hvert brett gjøres om til samme abstrakte form:
- Ruter.
- Grupper som skal ha et bestemt antall lys: rader, kolonner, farger, ringer og sektorer.
- For Bikube: tredje retning, der det kan være høyst så mange lys.
- Hvilke ruter som ikke kan lyse samtidig: berøring og kanter som møtes rundt.

Brettet løses så med denne stigen, og den enkleste teknikken som virker brukes hver gang:

| Nivå | Teknikk | Hva det betyr |
| --- | --- | --- |
| 1 | Enkeltplass | En gruppe har akkurat så mange mulige ruter som lys den mangler |
| 2 | Reservasjon | Alle mulige ruter i én gruppe ligger i en annen gruppe, så resten av den andre gruppen er utelukket (aksereservasjon) |
| 3 | Utelukkelse | Et lys i en rute ville gjort en annen gruppe umulig |
| 4 | Par | En rute utelukkes av alle mulige par i to små grupper, eller to grupper er låst til to andre |
| 5 | Forsøk | En antakelse fører til motsigelse med nivå 1–3 |
| 6 | Dypere | Ikke løst med nivå 1–5 |

Vanskeligheten (D) er det høyeste nivået brettet krevde, pluss et tillegg for hvor mange ganger de tyngre teknikkene trengtes per lys. D = 3,5 betyr altså «krever utelukkelse, og ofte».

Kilder i spillet: `GL27_DATA` med hintmodellene (2 313 brett) og geometribanken i `117.js` (560 brett: Rosett, Bikube, Möbius, Torus). Av dem ligger 2 010 i kampanjens kapitler.

## Ett lys per familie

| Familie | Brett | Høyeste nivå 1 / 2 / 3 / 4 | Snitt D | Enkeltruter mot D | Størrelse mot D |
| --- | --- | --- | --- | --- | --- |
| Klassisk | 185 | 14 / 39 / 110 / 22 | 2,97 | −0,41 | −0,10 |
| Formbrett | 130 | 13 / 42 / 72 / 3 | 2,63 | −0,36 | 0,01 |
| Lanterner | 231 | 9 / 70 / 134 / 18 | 2,74 | −0,32 | −0,03 |
| Sylindre | 197 | 16 / 79 / 79 / 23 | 2,75 | −0,40 | 0,16 |
| Kantkoblede lanterner | 331 | 15 / 97 / 191 / 28 | 2,79 | −0,29 | 0,11 |
| Delte farger | 285 | 16 / 87 / 166 / 16 | 2,71 | −0,20 | 0,19 |
| Kuber | 279 | 15 / 81 / 149 / 34 | 2,82 | −0,14 | 0,39 |
| Sfærer | 195 | 12 / 50 / 76 / 57 | 3,27 | −0,20 | 0,73 |
| Rosett | 80 | 1 / 20 / 50 / 9 | 3,04 | −0,39 | 0,76 |
| Bikube | 80 | 1 / 21 / 34 / 24 | 3,27 | −0,34 | 0,88 |
| Möbius | 80 | 1 / 22 / 46 / 11 | 3,05 | −0,37 | 0,79 |
| Torus | 80 | 1 / 21 / 49 / 9 | 2,99 | −0,39 | 0,76 |

Ingen Ett lys-brett krever forsøk (nivå 5).

**Enkeltruter mot D** er rangkorrelasjonen mellom andelen farger med én rute og vanskeligheten. Den er negativ i alle familier: flere enkeltruter gir lettere brett. Men den er middels, ikke sterk (−0,14 til −0,41). Det bekrefter at enkeltruter er et signal, mens samspillet mellom regionene, særlig reservasjon, avgjør mer.

**Størrelse mot D** er nær null i de flate familiene og i lanternene: et stort brett er ikke vanskeligere. I Sfærer og de fire nye familiene henger størrelse og vanskelighet tett sammen, fordi brettene der vokser kapittel for kapittel.

## Vanskelighet gjennom kapitlene (Ett lys)

Snitt D per kapittel:

| Familie | Kapittel 1 → siste |
| --- | --- |
| Klassisk | 1,9 → 2,6 → 3,5 → 3,5 → 3,9 → 3,5 → 3,6 |
| Formbrett | 1,6 → 2,8 → 3,1 → 3,0 → 3,0 → 3,0 → 3,1 → 3,1 → 3,1 |
| Lanterner | 1,7 → 2,4 → 2,8 → 3,0 → 3,1, deretter rundt 2,9 i kapittel 6–20 |
| Sylindre | 1,7 → 2,4 → 3,9 → 3,5 → 3,3 → 3,5 → 3,4 → 3,3 |
| Kantkoblede lanterner | 1,8 → 2,5, deretter mellom 2,5 og 3,2 i kapittel 3–18 |
| Delte farger | 1,8, deretter 2,5–2,8 i kapittel 2–8, og 2,8–3,4 i kapittel 9–16 |
| Kuber | 1,9 → 2,2, deretter 2,6–2,9 i kapittel 3–16, og 3,2 → 3,3 → 3,8 til slutt |
| Sfærer | 1,8 → 2,8 → 3,0 → 3,2 → 2,9 → 4,1 → 3,6 → 4,1 → 4,1 → 4,3 → 4,3 → 4,5 → 4,5 |
| Rosett | 1,9 → 2,3 → 2,8 → 3,2 → 3,1 → 3,5 → 3,9 → 3,7 |
| Bikube | 2,0 → 2,3 → 2,6 → 3,0 → 3,5 → 3,9 → 4,2 → 4,7 |
| Möbius | 1,9 → 2,2 → 3,0 → 3,0 → 3,1 → 3,5 → 3,9 → 3,9 |
| Torus | 1,9 → 2,1 → 2,8 → 3,1 → 3,2 → 3,3 → 3,8 → 3,8 |

- **De nye familiene og Sfærer har en jevn stigning.**
- **Klassisk topper i kapittel 5 og faller litt etterpå.**
- **Formbrett er flatt fra kapittel 3.**
- **De fire store familiene (Lanterner, Kantkoblede, Delte farger, Kuber) står stille i 10–15 kapitler.** Det er 100–150 brett av samme vanskelighet i hver familie.
- **Sylindre er tyngst i kapittel 3**, så en topp tidlig.

## To lys

| Familie | Brett | Krever forsøk | Ikke løst | Snitt D |
| --- | --- | --- | --- | --- |
| Klassisk | 135 | 123 | 4 | 5,85 |
| Formbrett | 125 | 108 | 3 | 5,71 |
| Sylindre | 80 | 77 | 0 | 5,90 |
| Kuber | 60 | 44 | 2 | 5,39 |
| Sfærer | 80 | 72 | 1 | 5,74 |
| Rosett | 60 | 41 | 0 | 5,18 |
| Bikube | 60 | 39 | 0 | 4,94 |
| Möbius | 60 | 44 | 1 | 5,34 |
| Torus | 60 | 44 | 0 | 5,28 |

To lys løses nesten alltid først når spilleren prøver en antakelse. Stigen over er laget for Ett lys og skiller derfor dårlig mellom To lys-brett: de havner nesten alle på samme nivå. To lys trenger sin egen stige med de mønstrene som er typiske der, for eksempel farger med nøyaktig to ruter og par av lys i samme rad. Korrelasjonen med enkeltruter er også motsatt og uforklart i To lys, og bør undersøkes før den brukes.

## Hva det betyr for progresjonsmodellen

- **Klassen innenfor familien** (lett, middels, vanskelig) kan settes automatisk fra D, ved å dele brettene i hver familie i tre. Den er godt nok begrunnet for Ett lys.
- **Geometrigruppen** må fortsatt settes av oss. Logikken er like vanskelig overalt, så det er geometrien som skiller familiene.
- **Kapitlene i de store familiene bør bygges om** før noe annet, slik at vanskeligheten stiger hele veien eller familiene blir kortere. Ellers vil spillerne merke gjentakelsen akkurat der.
- **To lys trenger egen analyse** før det kan få stjerner etter vanskelighet.

## Begrensninger

- **Måler logikk, ikke opplevelse.** Analysen sier ikke hvor vanskelig det er å orientere seg på en kule eller vridd ring.
- **Stigen er én modell av menneskelig tenkning.** Rekkefølgen og vektene i D kan diskuteres. Resultatene stemmer likevel godt med vanskeligheten som allerede var lagret i spillet.
- **Lanterner med flere sider** analyseres som ett brett. Arbeidsmengden per side er ikke en del av D.

## To lys med egen stige (22. desember)

`tools/difficulty/analyze2.py` løser de 720 To lys-brettene med teknikker laget for to lys:

| Nivå | Teknikk | Hva det betyr |
| --- | --- | --- |
| 1 | Enkeltplass | Som i Ett lys |
| 2 | Form | Alle måter en gruppe kan romme lysene sine på uten berøring. Ruter i alle måter lyser, ruter i ingen er ute |
| 3 | Reservasjon | Som i Ett lys |
| 4 | Telling | To grupper ligger inni to andre med samme antall lys |
| 5 | Utelukkelse | Et lys ville gitt en gruppe ingen gyldig form |
| 6 | Kort forsøk | En antakelse gir motsigelse med nivå 1–3 |
| 7 | Langt forsøk | En antakelse gir motsigelse med nivå 1–5 |

Alle 720 brett løses. Korrelasjonen med den lagrede vanskeligheten er 0,49–0,93.

| Familie | Brett | Bare form | Telling/utelukkelse | 1–2 forsøk | 3–6 forsøk | 7+ forsøk |
| --- | --- | --- | --- | --- | --- | --- |
| Klassisk | 135 | 33 | 13 | 20 | 34 | 35 |
| Formbrett | 125 | 23 | 10 | 15 | 44 | 33 |
| Sylindre | 80 | 11 | 18 | 10 | 19 | 22 |
| Kuber | 60 | 11 | 20 | 3 | 7 | 19 |
| Sfærer | 80 | 10 | 19 | 11 | 17 | 23 |
| Rosett | 60 | 31 | 29 | 0 | 0 | 0 |
| Bikube | 60 | 35 | 25 | 0 | 0 | 0 |
| Möbius | 60 | 36 | 24 | 0 | 0 | 0 |
| Torus | 60 | 40 | 19 | 1 | 0 | 0 |

- **De gamle familiene har et stup etter første kapittel.** Kapittel 1 løses med form. Deretter krever de fleste brett flere antakelser, og mellomtrinnene er nesten tomme (10–20 brett per familie).
- **De nye geometriene krever aldri antakelser i To lys.** De løses med form, reservasjon og telling, og stiger jevnt og slakt. Logisk er de de letteste To lys-brettene, selv om geometrien er krevende.
- **Små regioner sier lite om vanskeligheten i To lys** (korrelasjon −0,18 til 0,39). Den positive korrelasjonen fra første analyse var et utslag av feil stige.
- **Kontroll:** telling over tre grupper ble prøvd på 30 tilfeldige Klassisk- og Formbrett-brett. 23 av 30 krevde fortsatt forsøk, så funnet står. Telling med 2×2-blokker er ikke modellert.

## To lys med blokkteknikk (22. desember, kveld)

`tools/difficulty/analyze3.py` legger til blokkteknikken som To lys-spillere bruker: to grupper som trenger N lys, og som kan dekkes av N blokker av ruter som alle berører hverandre (2×2 på flate brett). Hver blokk har da nøyaktig ett lys. Resultat i `boards3.json`.

- Teknikken gjør 19 kampanjebrett lettere og senker antall forsøk på mange andre. Hovedbildet står.
- **Korrigering:** «stup etter kapittel 1» var for grovt. Med bånd (lett: form/reservasjon, midt: telling, blokker, utelukkelse eller 1–2 korte forsøk, tung: 3–6 forsøk, svært tung: 7+) er hoppet størst senere: Klassisk 5→6, Kuber 3→4, Formbrett 4→5. Siste kapittel i Sylindre og Sfærer er nesten bare svært tunge brett.
- **Omsortering alene fjerner ikke hoppet.** Sortert etter målt vanskelighet blir største hopp mellom kapitler 2,0 i Klassisk og Kuber (før 3,3 og 3,2). Det mangler brett i tung-båndet: Klassisk har 6, Kuber 8.
- **Ledige brett:** 120 To lys-brett ligger utenfor kapitlene. 90 er Dagens To lys. De 30 andre er lette 8×8-brett.
- **Nye brett:** en enkel generator (tilfeldige regioner rundt en løsning) ga 0 entydige brett av 20. Nye brett krever en ordentlig generator som justerer regionene til løsningen er entydig.

## Klassisk To lys som slak trapp (22. desember)

- `tools/difficulty/gen2.c` lager flate To lys-brett: tilfeldige sammenhengende regioner som justeres celle for celle til brettet har nøyaktig én løsning. `score_specs.py` måler dem med samme stige som `analyze3.py`. 600 genererte 9×9- og 10×10-brett hadde samme regionstørrelser, kantlengde og kompakthet som de eksisterende.
- 8 genererte brett fyller hullet mellom 3,0 og 5,3. De tar nøklene til 8 av de 23 letteste brettene, så alle tabeller i spillet forblir komplette. Belønning, tid og gradering kopieres fra det eksisterende brettet analysen gir samme vanskelighet.
- Kapitlene sorteres stigende. Kapittel 3–7 starter med et lettere brett, og kapittel 5–7 har også et lettere brett i midten (omtrent 1,5 under kapitlets median).
- Median per kapittel: 1,0 2,0 3,0 4,6 5,3 6,2 7,0. Største hopp 1,6 (før 3,3). Hoppet 3→4 skyldes at stigen ikke har trinn mellom utelukkelse og ett forsøk.
- Trinn 12 i `scripts/legacy/optimize.mjs` legger dette inn fra `scripts/legacy/two-light-klassisk.json`. `tests/browser/twoLightBoards.spec.ts` sjekker at alle 8 lastes med ny form og fullføres med løsningen.

## Kuber To lys som slak trapp (22. desember)

- `tools/difficulty/gen2g.c` lager brett for en vilkårlig brettgraf. `graph.py cube` henter terningens 12 ringer, berøringer og kantnaboer fra spillets egne data. Regionene bygges som i de eksisterende Kuber-brettene: én stor region (minst 52 ruter) og fem små (3–16).
- 10 genererte brett erstatter 10 av de 20 letteste. Median per kapittel: 1,5 3,0 4,6 6,0 7,1 7,8. Største hopp 1,6 (før 3,2).
- Samme trinn 12 i `optimize.mjs`, nå for begge familiene, med planen i `scripts/legacy/two-light-kuber.json`.

## Sylindre og Sfærer To lys som slak trapp (22. desember)

- `tools/difficulty/staircase.py` planlegger en familie automatisk: for hver brettstørrelse sammenlignes brettene med en jevn stigning, og trinn uten et brett innen 0,45 får et generert brett. Overskuddsbrett (mest lette) gir nøklene sine. En større størrelse starter 1,5 under der den mindre sluttet, så en ny størrelse er et lite steg tilbake og ikke en ny start.
- `graph.py <nøkkel>` henter grafen til et eksisterende brett (ringer, kolonnepar, berøringer). Regionene bygges som i de eksisterende brettene for samme størrelse.
- Sylindre: 16 nye brett. Median 1,5 3,0 4,0 5,0 6,0 5,8 6,3 7,1, største hopp 1,5 (før 1,8). Kapittel 6 er overgangen til 98 ruter.
- Sfærer: 19 nye brett. Median 1,5 3,0 4,0 5,6 6,5 6,5 7,0 7,7, største hopp 1,6 (før 2,1).
- Før var rekkefølgen inne i kapitlene tilfeldig: Sylindre kapittel 1 sluttet med 5,3 og 6,0, kapittel 2 med 7,7. Nå stiger hvert kapittel.

## Ett lys: stigende rekkefølge i kapitlene (22. desember)

- Valgt vei: Ett lys er den rolige modusen. Logikken flater ut etter kapittel 3–4 (median D rundt 3,0 i Lanterner 4–20, Kantkoblede 5–18, Kuber 4–18, Delte farger 2–16), og progresjonen kommer fra størrelse og form. Vanskeligere Ett lys-brett for toppen av hver familie kommer senere, når generatoren takler Ett lys-regioner og lanterner over 128 ruter (første forsøk ga 0 brett på 12 minutter).
- Kapitlene beholder brettene sine. Inne i hvert kapittel kommer mindre brett først, og innen samme størrelse de lettere. Fra midten av familien flyttes det letteste av de senere brettene til plass 6 som pusterom.
- Andel steg til et klart lettere brett av samme størrelse (fall over 0,5): før 3–13 % per familie, nå 0 %.
- `tools/difficulty/onelight_order.py` lager `scripts/legacy/one-light-order.json`, og trinn 13 i `optimize.mjs` legger det inn.

## Formbrett To lys (23. desember)

- Formbrett To lys var ikke med i omgangen 22. desember. Nå er det gjort: 12 nye brett, hvert generert på formen (masken) til brettet det erstatter, så formen blir den samme og bare regionene endres. `graph.py masked:<nøkkel>` gir grafen over de spillbare rutene.
- `staircase.py` gir ikke lenger bort nøkler fra den tyngre halvdelen av en størrelse: et tungt brett er innhold, ikke overskudd.
- Median per kapittel: 1,5 2,8 4,3 5,0 5,6 6,3 6,9 (før 1,0 2,0 3,5 4,8 6,0 6,0 6,4, men med tilfeldig rekkefølge inne i kapitlene: kapittel 4 begynte med 4,6 og 6,2 og hadde 1,5 som tredje brett).

## Dagens To lys: et år (23. desember)

- Listen hadde 90 brett og begynte på nytt etter 90 dager (fra 11. mars 2027). Nå har den 365: 275 genererte brett er lagt til etter de gamle, så alle dager som allerede er spilt, beholder brettet sitt.
- Klassiske og formede brett veksler som før. Dag i får omtrent vanskeligheten til dag i mod 90, så ukerytmen er den samme (median 5,0 mot 4,6 i de gamle). Formede brett er generert på formene til de formede dagens brett.
- Hvert nytt brett er en kopi av et eksisterende dagens brett med samme vanskelighet i alle tabellene, med egen layout, egne hintregioner og egen signatur (trinn 14 i `optimize.mjs`, plan i `scripts/legacy/daily-two-extra.json`, laget av `tools/difficulty/daily_two.py`).
- Tester: alle 275 lastes med egen form og fullføres med løsningen, og et nytt brett spilles gjennom den vanlige dagens-flyten og betaler.

## Geometrifamiliene åpnes trinnvis

Rosett, Bikube, Möbius og Torus følger nå samme regler som de andre familiene (src/menu/geoAccess.ts):

- Ett lys kapittel 1 er åpent. Et kapittel åpnes når kapitlet før er løst, har 20 av 30 stjerner, eller kjøpes for lumen (samme pakkepris som ellers, regnet fra brettenes gullbelønning).
- Inne i et kapittel åpnes brettene etter hverandre.
- To lys åpnes når kapittel 3 med ett lys er løst, eller for lumen (samme pris som To lys i de andre familiene).
- Det spilleren allerede har tjent, stenger aldri: et kapittel med en medalje, et brett med medalje eller lagrede lys, og To lys med en medalje forblir åpne.
- Kjøp lagres i hovedboken som geo_chapter:<familie>:<modus>:<kapittel> og geo_two:<familie>.
- Geometriskjermen laster ikke et låst brett. Den viser kapitlet med grunnen i stedet, og forslag peker aldri på et låst brett.

# Spilleregler slik koden er nå (referanse, T0.5)

**Kommit:** 458f213, gren receipt, 27.12.2026
**Formål:** fasit for hvordan spillet faktisk oppfører seg før fase 1. Ingen fiks i senere faser skal endre en regel her uten at endringen står i kravspesifikasjonen og er godkjent av eier.
**Status:** godkjent og frosset 27.12.2026. Tabellene under endres ikke. Senere regelendringer føres i endringsloggen nederst, med fase, krav-ID og dato.

Hver regel har en kilde. «Kode» betyr kontrollert i koden. «Tekst» betyr hentet fra spillets egne tekster og ikke kontrollert linje for linje.

## 0. Grunnregler per familie

Alle familier: ett lys per gruppe (rad, kolonne eller tilsvarende) og per farge. Kilde: spillets regeltekster. At regelmotoren faktisk følger tekstene for alle kanter og naboskap, kontrolleres automatisk i fase 4 (T4.4).

| Familie | Regel |
|---|---|
| Klassisk | Ett lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre, heller ikke diagonalt |
| Formet | Som klassisk, men bare eksisterende ruter kan ha lys |
| Lanterne, uavhengige sider | Hver side er et eget brett |
| Sylinder, ringer og kolonner | Ett lys per ring, kolonne og farge. Ingen berøring over skjøten |
| Sylinder, motstående kolonnepar | Ett lys per ring, motstående kolonnepar og farge. Ingen berøring |
| Lanterne, kantkoblede sider | Ingen berøring over kanten, heller ikke diagonalt |
| Lanterne, delte farger | En farge kan gå over flere sider, men har bare ett lys |
| Kube, uavhengige sider | Hver av de seks sidene er et eget brett |
| Kube, kantkoblede sider | Hver side har egne rader, kolonner og farger. Ingen berøring over kantene |
| Kube, delte farger | En farge kan gå over flere flater, men har bare ett lys |
| Kube, lukkede sløyfer | Hver rad rundt kuben er en sløyfe. Ett lys per sløyfe og farge |
| Sfære, ringer og kolonnepar | Ett lys per ring, par motstående kolonner og farge. Ingen berøring |
| Sfære, separate flater | Klassiske regler på hver flate |
| Rosett | Ett lys per ring, sektor og farge. Ingen berøring, heller ikke diagonalt |
| Bikube | Ett lys per farge. Ingen to lys på samme rette linje i noen av de tre retningene |
| Möbius | Ett lys per rad, kolonne og farge. Ingen berøring, heller ikke diagonalt. Sidekantene møtes ved like tall, i motsatt rekkefølge |
| Torus | Ett lys per rad, kolonne og farge. Ingen berøring, heller ikke diagonalt. Topp møter bunn og venstre møter høyre, også i hjørnene |
| To lys (alle familier) | Som Ett lys, men to lys per gruppe og farge |

Rosett: sektorene går rundt, så den siste sektoren berører den første, også diagonalt. Regelmotoren (function blocked i 117.js) gjør dette, og begge tekstene sier nå «heller ikke diagonalt rundt sirkelen» (fase 4, steg 27).

## 1. Medaljer

| Regel | Verdi | Kilde |
|---|---|---|
| Tellende trykk | Plassere lys, fjerne lys, angre en lysendring og ugyldig lysplassering teller 1 hver | Kode: commit, undo og reject i 063.js |
| Ikke tellende | Sette eller fjerne kryss, angre kryss, rotasjon, zoom, bytte side | Kode: bare endring i lys teller (pressIdsDiffer) |
| Gull | Høyst N + ⌊N/10⌋ tellende trykk, der N er antall lys i løsningen | Kode: pressLimits i 063.js, grade i 117.js |
| Sølv | Høyst N + maks(2, ⌈N × 0,25⌉) tellende trykk | Kode: samme |
| Bronse | Fullført brett | Kode: samme |
| Restart | Nullstiller ikke tellende trykk, hint, feil eller tid | Kode: gl19Restart og replay i 063.js |
| Medaljeforbedring | Bare differansen til tidligere medalje utbetales | Kode: G13.settle og gl35award |

Kjent avvik: formelen finnes to steder (063.js og 117.js). Skal samles i fase 3 (T3.7).

## 2. Avslør lys

| Regel | Verdi | Kilde |
|---|---|---|
| Pris | 20 lumen | Kode: config.json reveal |
| Virkning | Ett riktig lys plasseres og låses | Tekst og kode |
| Medaljetak | Maks sølv i forsøket | Kode: reveals teller i s45Grade |
| Restart | Fjerner de avslørte lysene, men sølvtaket gjelder til brettet er løst (revealSpent) | Kode: trinn 18 i optimize.mjs |
| Mesterprøve | Ikke tilgjengelig | Kode: glRevealPurchase returnerer når modus er master |

Kjent avvik: saldosjekken i glRevealPurchase sier «under 10», prisen er 20. Rettes i fase 3 (T3.4).

## 3. Dagens og arkiv

| Regel | Verdi | Kilde |
|---|---|---|
| Dagens dato | Kan maks gå én dag fram per oppstart | Kode: day(old, now) i 063.js. Kjent feil, rettes i fase 1 (E05) |
| Belønning | Én gang per dato. Ny runde samme dato gir 0 | Kode: G13.settle (record23) |
| Ett lys og To lys | Hver sin daglige oppgave og belønning (daily og daily2) | Kode: G13.settle |
| Rekkebonus | 3 lumen per dag på rad, maks 30 | Kode: config.json streakStep og streakCap |
| Rekkefrys | 100 lumen, maks 2 lagret | Kode: config.json freeze og validering (freeze ≤ 2) |
| Frys i bruk | Brukes automatisk for hver dag som er hoppet over | Kode: G13.streak |
| Arkiv, hvilke dager | Bare dager før dagens dato, og bare dager som ikke allerede er spilt som Dagens | Kode: G13.settle (archive) |
| Arkiv, pris | 90 % av gullbelønningen for dagens brett, betalt én gang per dato | Kode: archivePrice og G13.spend |
| Arkiv, belønning | Brettbelønning etter medalje, ingen rekkebonus, utbetales bare én gang per dato. Ny runde gir 0 | Kode: G13.settle sjekker tidligere utbetaling |
| Arkiv, pakker | Flere dager samlet fra de siste 30 dagene til pakkepris | Kode: archivePackQuote |
| Dagens To lys | 365 brett i rotasjon fra 08.12.2026 | Kode: dailyTwoKey |

### Vedtatt for fase 1 (B1, B1b)
Ikke innført i koden ennå. Gjelder fra fase 1 er godkjent.
- Ett offisielt forsøk per dag og modus. Ett lys og To lys hver for seg.
- Avbrutt forsøk kan gjenopptas. Omstart nullstiller ikke trykk eller forsøkshistorikk.
- Fullføring låser dagens resultat, medalje og lumen. Senere runder samme dag er trening uten belønning og kan ikke forbedre resultatet.
- Arkivet beholdes som i dag (B1b alternativ A), med én utbetaling per dato.

## 4. Mesterprøve

| Regel | Verdi | Kilde |
|---|---|---|
| Åpnes | Når kapittel 5 i én familie er fullført | Tekst: master.locked |
| Liv | 3. Ett liv går ved ugyldig lysplassering | Kode: gl27-wrapper rundt reject. Tekst: master.description |
| Hint og avsløring | Ingen | Tekst og kode |
| Belønning | Dobbel brettbelønning | Tekst: master.description. Ikke kontrollert i kode |
| Fortsett | 40 lumen | Kode: gl27Death. Hardkodet, flyttes til config i fase 3 (T3.2) |
| Omstart | Gratis | Tekst |

## 5. Geometri (Utforsk)

| Regel | Verdi | Kilde |
|---|---|---|
| Medaljegrenser | Samme formel som over | Kode: grade i 117.js |
| Belønningsandeler | 65 %, 85 % og 100 % av gull | Kode: gl35award. Hardkodet, flyttes til config i fase 3 (T3.1) |
| Kapitler | Åpne når forrige er fullført eller har minst 20 av 30 stjerner, eller er kjøpt | Kode: src/menu/geoAccess.ts |
| Brett | Åpnes i rekkefølge. Påbegynte brett forblir åpne | Kode: geoAccess.ts |
| To lys | Åpnes når Ett lys kapittel 3 er fullført, en To lys-medalje finnes, eller ved kjøp (600) | Kode: geoAccess.ts og config.json toLights |
| Lagring | Egen nøkkel Glasslight.Geo36, ikke i hovedprofilen | Kode. Kjent risiko, rettes i fase 2 (T2.1) |

## 6. Økonomi ellers

| Regel | Verdi | Kilde |
|---|---|---|
| Brettbelønning | 35 lumen per minutt estimert tid, ganger medaljeandel | Kode: config.json rate og ratios |
| Tidlige milepæler | 20, 30 og 40 lumen ved 1, 5 og 15 brett | Kode: config.json early |
| Butikkpriser | Materialer og fullføringseffekter 1000, bakgrunner og paletter 750, musikk og seiersmusikk 500, sidelyder 250 | Kode: config.json (E1.3) |

## 6b. Medaljeforbedring og utbetaling

| Regel | Verdi | Kilde |
|---|---|---|
| Første fullføring | Full belønning for medaljen | Kode: G13.settle |
| Bedre medalje senere | Bare differansen mellom ny og tidligere medalje | Kode: G13.settle, gl35award (geometri) |
| Samme eller dårligere medalje | 0 lumen | Kode: samme |
| Hver utbetaling | Har en unik ID, så samme belønning kan ikke bokføres to ganger | Kode: G13.book avviser kjente ID-er |

## 7. Åpne spørsmål som ikke er avklart i koden

- Om dobbel belønning i Mesterprøve gjelder grunnbeløp eller også bonuser.
- Hvordan restart oppfører seg i geometri sammenlignet med de vanlige familiene. Kontrolleres i fase 3 (T3.6).

Disse står som verifikasjonspunkter i fasene som er nevnt, og skal ikke glemmes.

## Endringslogg
| Dato | Fase | Krav | Endring |
|---|---|---|---|
| 27.12.2026 | 0 | T0.5 | Dokumentet godkjent og frosset |
| 27.12.2026 | 1 | T1.1–T1.8 | Dagens hopper rett til telefonens dato (bare framover). Et daglig forsøk tilhører startdatoen og kan fullføres etter midnatt. Daglige forsøk lagres per dato. Gårsdagens uferdige forsøk kan fullføres etter omstart. Dagsskifte ved retur fra bakgrunn og ved midnatt. |
| 27.12.2026 | 2 | T2.1–T2.13 | Geometri i hovedlagringen. Sikrere kopi på telefonen. De 65 utskiftede To lys-brettene har ny ID (nøkkel@2) og gir egne belønninger, gamle medaljer ligger i historikken. Er spillets dato etter telefonens, kan spilleren velge «Bruk telefonens dato» på Daglig-skjermen. |
| 27.12.2026 | 4 | T4.1–T4.8 | Kvalitetskontroll av alle 3148 brett i CI (tools/validate/boards.py, rapport i docs/quality/boards.md). Spillets regler og kontrollens regler sammenlignes for alle familier. Rosett har én regeltekst: «heller ikke diagonalt rundt sirkelen». Byggestegene krever nøyaktig ett treff, og genererte filer har fingeravtrykk. |
| 27.12.2026 | 4 | B3, T4.5, T4.6 | Kube To lys 6:10 og ett brett i Dagens To lys er byttet ut (B3). De nye brettene betaler under nøkkel@3, og gamle medaljer flyttes til historikken (lagringsrevisjon 4). Symmetrikontrollen sammenligner nå løsningsmønstre etter transformasjoner spillets egne regler tillater for hver form. Omfanget av regelen venter på beslutning. |
| 27.12.2026 | 4 | T4.5, T4.6 | Symmetriregel: maks(2, ⌈brett i kapittelet / mulige mønstre⌉) brett per løsningsmønster, og ingen like mønstre på rad når det kan unngås. Mulige mønstre telles per form og størrelse. Rekkefølgen er endret i 42 kapitler (ingen brett flyttet mer enn to plasser, ingen mellom kapitler). bank41_sphere_012 (Dagens) var samme oppgave som bank41_sphere_002 rotert og er byttet ut (nøkkel@3, lagringsrevisjon 5). |
| 28.12.2026 | 4 | T4.5, T4.6 | Mulige mønstre telles over hele kapittelet (alle mønstre minst ett av brettenes former tillater). 16 brett i Klassisk 2, 4, 5, Formet 1, 2, Sylinder To lys 6 og Sfære To lys 8 har fått nye løsningsmønstre med samme form, antall lys og samme eller lavere toppteknikk (nøkkel@4, lagringsrevisjon 6). Alle kvalitetskontroller er obligatoriske i CI, uten unntak. |
| 28.12.2026 | 5 | T5.3, T5.4, T5.10 | Vanskelighetsmodell v1 brukt i kapitlene: ny rekkefølge (brett flyttes høyst til nabokapittel), 46 nye brett (18 Ett lys i familiene 0–7 med id @5 og lagringsrevisjon 7, 27 geometribrett med nye faste ID-er fra 1000). Geometribrett har faste ID-er, og utbetalinger heter geometry36:<id>:<medalje>. To lys i Rosett, Bikube, Möbius og Torus har fire kapitler. 20 brett per familie ligger utenfor kampanjen, og kjøpte kapittel 5–6 refunderes. Målt spilletid i målevisningen. |

# Spilleregler slik koden er nå (referanse, T0.5)

**Kommit:** 458f213, gren receipt, 27.12.2026
**Formål:** fasit for hvordan spillet faktisk oppfører seg før fase 1. Ingen fiks i senere faser skal endre en regel her uten at endringen står i kravspesifikasjonen og er godkjent av eier.

Hver regel har en kilde. «Kode» betyr kontrollert i koden. «Tekst» betyr hentet fra spillets egne tekster og ikke kontrollert linje for linje.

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
| Arkiv | Pris 90 % av gullbelønningen, ingen rekkebonus | Kode: config.json archive. Tekst: daily.archiveDesc |
| Dagens To lys | 365 brett i rotasjon fra 08.12.2026 | Kode: dailyTwoKey |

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

## 7. Åpne spørsmål som ikke er avklart i koden

- Om dobbel belønning i Mesterprøve gjelder grunnbeløp eller også bonuser.
- Hvordan restart oppfører seg i geometri sammenlignet med de vanlige familiene. Kontrolleres i fase 3 (T3.6).

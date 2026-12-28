# Analyse av arbeidsmetodikken

28.12.2026. Grunnlaget er det som faktisk har skjedd fra bygg 230 til nå: commits, CI-kjøringer og verktøyene i repoet.

## 1. Sammendrag

Tiden går ikke først og fremst til å skrive kode. Den går med til fire ting:

- **Tunge beregninger i Python.** En kjøring over hele brettbanken tar 5–8 minutter, og den kjøres om og om igjen.
- **Brett som lages tilfeldig og testes etterpå.** For geometrifamiliene med To lys holdt omtrent 4 % av kandidatene mål.
- **Feil som oppstår på nytt** i lappelaget rundt den gamle koden.
- **Ventetid** mellom hvert steg og hver beslutning.

Alle fire kan reduseres kraftig uten å svekke en eneste kvalitetskontroll. Kontrollene beholdes. Det som endres, er hvor raskt de kjører, hvor ofte de må kjøres, og hvor mye arbeid som kastes.

## 2. Dagens metodikk

1. Du eller GPT gir en beslutning.
2. Jeg gjentar hva jeg skal gjøre, implementerer, kjører tester lokalt, pusher og venter på CI.
3. Ved milepæler bygges APK, du tester på S24, og GPT vurderer resultatet.
4. Beslutningen for neste steg tas, og runden starter på nytt.

Brettarbeidet har sin egen syklus. Et Python-verktøy leser hele banken, regner alt på nytt, foreslår endringer og kontrolleres av den fullstendige brettkontrollen. Den kjører i CI ved hver push.

## 3. Hvorfor det tar lang tid

### 3.1 Beregninger i Python

| Operasjon | Tid i dag | Hvor ofte |
|---|---|---|
| Full brettkontroll (fase 4) | 7–8 min | Hver endring i brett eller kontroll, lokalt og i CI |
| Måling for vanskelighetsmodellen (5A) | 5–9 min | Hver endring i måleverktøyet |
| Løsningsmønstre for hele banken | ca. 3 min | **Ved oppstart av hvert eneste verktøy** |
| Vurdering av én kandidat (To lys, 100 ruter) | sekunder per kandidat | Tusenvis av ganger ved generering |

Løseren, teknikkstigen og målingen er skrevet i Python. Generatoren er skrevet i C og er rask, men hver kandidat den lager, må vurderes av Python-koden. Det er den største enkeltårsaken til ventetiden.

### 3.2 Tilfeldig generering

Nye brett lages i dag ved å generere tilfeldige brett og forkaste de som ikke holder mål. Kravene er mange samtidig:

- nøyaktig én løsning
- løsbart innenfor B3
- riktig vanskelighetsbånd
- ikke trivielt
- ingen ny teknikk for tidlig
- passer symmetriregelen
- ikke en kopi av et annet brett

For Rosett To lys holdt 3–4 av 80 kandidater mål. De eksisterende geometribrettene med To lys er trivielle nettopp fordi generatoren lager lette brett. Å lete tilfeldig etter vanskeligere brett er derfor en dårlig strategi.

### 3.3 Feil som oppstår på nytt i lappelaget

Den gamle koden endres gjennom 28 strengbaserte steg i `optimize.mjs`. Hvert steg skal virke likt om det kjøres én eller flere ganger. Når et senere steg endrer teksten et tidligere steg leter etter, kjører det tidligere steget på nytt. Det har skjedd to ganger og gitt duplisert kode. Den ene gangen ga det en syntaksfeil som stoppet spillet.

I tillegg har lokale nettlesertester kjørt mot et gammelt bygg, fordi testene leser `dist` og bygget ikke var oppdatert.

Hver av disse feilene kostet 20–40 minutter å finne. Ingen automatisk kontroll fanger dem i dag.

### 3.4 Første forsøk som måtte gjøres om

- Symmetrikontrollen ble bygget tre ganger før den var riktig. Berøring ble først utledet fra data, ikke hentet fra spillet.
- Vanskelighetsmodellen ble målt to ganger, fordi seks svakheter først ble funnet i gjennomgangen.
- Planen for rekkefølgen i 5B ble kjørt tre ganger før den fant en metode som flyttet få brett.

Dette er delvis uunngåelig i analysearbeid. Men det forsterkes av punkt 3.1: hver omkjøring koster minutter, ikke sekunder.

### 3.5 Ventetid og runder

- **Beslutninger tas i mange små runder.** Fra fase 4 til 5B har det vært omtrent 15 runder mellom deg, GPT og meg. Flere av dem stoppet arbeidet helt mens svaret ble ventet på.
- **Jeg har ventet på lange kjøringer** i stedet for å jobbe parallelt med noe annet.
- **Mange APK-er:** CI har tatt 10–17 minutter per push, og det er bygget 12 APK-er (230–242). Planen er nå tre til produksjon, så dette er allerede rettet fremover.

## 4. Hva som gjenstår før produksjon

| Leveranse | Arbeid | Største risiko for tid |
|---|---|---|
| 1, fase 5 | 5B: 108 nye brett, ny rekkefølge og lagringsrevisjon 7. 5C: økonomi langs spillerreisen (T5.9), målt spilletid (T5.10), E1.3 mot E3. 5D: første økt, introduksjon og flyttester (T5.6–T5.8). | Brettgenereringen i 5B |
| 2, fase 6 og 7 | 6A: kjøpsjournal og avstemming (T6.1–T6.11). 6B: reklameforslag, så AdMob med UMP i Android-laget. 7A: ytelse, WebGL og lyttere (T7.2–T7.5, T7.13). 7B: navn i konfigurasjon, feillogg, tilgjengelighet, språk, navigasjon, innhold i Dagens To lys etter 365 dager (T7.6, T7.8–T7.12, T7.14) og visuell kontroll (T7.15). | Reklame og betaling, som bare kan testes ordentlig på telefon og i Play |
| 3, utgivelseskandidat | Full ny kontroll av alt, fysisk test og gjennomgang av alle krav i fase 0–7 | Feil som blir funnet sent |
| Fase 8–9 | Navn, app-ID, signering (B6: nøkkelen er ikke satt som hemmelighet, og det krever ditt ja), butikkmateriell, personvern og datasikkerhetsskjema, Play-produkter, ekte kjøp og reklame, lukket testing | Play-gjennomgang og ventetid hos Google |

Brettarbeidet i 5B er det eneste store, beregningstunge arbeidet som gjenstår. Resten er vanlig utvikling, der flaskehalsen er beslutninger og fysisk testing, ikke maskinkraft.

## 5. Forslag til effektivisert metodikk

### 5.1 Verktøy: raskere uten å endre resultatet

1. **Mellomlager for banken (B).** Løsninger, mønstre, målinger og oppsettsklasser regnes ut én gang og lagres under et fingeravtrykk av brettdata og verktøy. Verktøyene starter på sekunder i stedet for minutter. Bare endrede brett regnes på nytt. Den fullstendige kontrollen i CI kjøres fortsatt fra bunnen ved utgivelseskandidaten.
2. **Bygge om eksisterende brett i stedet for å lete tilfeldig (C).** Jeg starter fra et eksisterende brett av riktig form, flytter én regiongrense om gangen og beholder steget bare hvis brettet fortsatt har én løsning. Målingen styrer mot riktig vanskelighetsbånd. Nesten hvert forsøk blir brukbart, og brettene beholder familiens preg. Alle kravene fra fase 4 sjekkes på det ferdige brettet, akkurat som nå.
3. **Kjernen i C (A), bare hvis 1 og 2 ikke er nok.** Løseren, teknikkstigen og målingen skrives om til C. Før den tas i bruk, må den gi nøyaktig samme svar som Python-versjonen for alle 3 148 brett. Den største gevinsten, men også en engangsjobb.

### 5.2 Feilforebygging: stoppe gjentakende feil

4. **Ny kontroll i CI for lappelaget.** `optimize.mjs` kjøres to ganger etter hverandre. Andre kjøring skal ikke endre noe, ingen funksjon skal være definert to ganger, og alle filer skal være gyldig JavaScript. Det fanger hele feiltypen fra 3.3 før den når et bygg.
5. **Én lokal testkommando** som alltid bygger før den tester. Da kan lokale tester aldri kjøre mot et gammelt bygg.

### 5.3 Arbeidsflyt: mindre venting

6. **Én beslutningsrunde per leveranse.** Ved starten av hver leveranse samler jeg alle åpne spørsmål i ett dokument, med anbefaling for hvert. Etter det jobber jeg uten å stoppe innenfor det som er godkjent, og rapporterer ved milepælene. GPT vurderer én gang per leveranse, ikke per deloppgave.
7. **Gjentakelse og oppstart i samme melding.** Regelen om å gjenta hva jeg skal gjøre, beholdes. Jeg starter arbeidet i samme melding og venter ikke på svar, med mindre noe er nytt og ikke godkjent.
8. **Parallelt arbeid.** Mens tunge beregninger går, jobber jeg med noe som ikke avhenger av dem. Mens brettene i 5B genereres, kan for eksempel økonomianalysen i 5C kjøres.
9. **Status bare ved milepæler eller ved problemer.** Ikke underveis.

### 5.4 Omfang: produktvalg for deg

10. **Geometrifamiliene med To lys.** 77 av de 108 nye brettene går hit. Et alternativ er å redusere disse fire familiene fra 6 til 4 kapitler og beholde de beste brettene. Det gir mindre innhold i familier som uansett er de letteste, men langt færre nye brett. Det påvirker ikke kvalitetskravene, bare mengden innhold.

## 6. Anbefalt rekkefølge

1. Punkt 4 og 5 først (feilforebygging). De er små og stopper feil som ellers koster tid i hver leveranse.
2. Punkt 1 og 2 (mellomlager og ombygging av brett), deretter resten av 5B i én kjøring uten tilsyn.
3. Punkt 6–9 fra nå av.
4. Punkt 3 bare hvis 5B fortsatt går for tregt etter punkt 1 og 2.
5. Punkt 10 avgjør du før 5B fortsetter.

## 7. Det som trengs fra deg

1. Godkjenning av forslagene 1, 2, 4, 5 og 6–9, eller justeringer.
2. Valg for omfanget i geometrifamiliene med To lys (punkt 10): 6 kapitler med 77 nye brett, eller 4 kapitler med færre.
3. B9, målgruppen, når det passer. Det hindrer ikke 5B.

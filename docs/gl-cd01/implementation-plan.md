# GL-CD01 – Samlet implementeringsklart underlag (teknisk konsolidering, v1.0)

Status: **underlag til godkjenning av implementeringsomfang – ingen produksjonskode er endret.** Produkteier har godkjent GL-CD01 og de forberedende gjennomgangene (2. desember); omfanget under er ikke godkjent for produksjon ennå. Grunnlag: `baseline-selective` / `ba7da65` / PR #8 (CI grønn). Dette dokumentet er kun docs på grenen `gl-cd01-plan`.

**Hva som er verifisert og hva som ikke er det.** Alt under merket *Verifisert* er kjørt mot koden i `ba7da65` (se `docs/gl-cd01/analysis-output.txt`, reproduserbart med `analyze-intro-sequence.mjs`). Alt merket *Forslag* er design som ikke er bygget. Kreative seksjoner er teknisk grensesnitt og krav til kreativt underlag; **kreativt og teknisk medansvarlig sine underlag foreligger ikke for meg i denne sesjonen**, så de er ikke gjengitt her og må føyes inn før godkjenning.


## 0. Beslutningsgrunnlag og standardvalg for kjøringen

Produkteiers bindende presiseringer er innarbeidet: navnet **Glasslight** overalt i den ordinære opplevelsen; ba7da65/PR #8 er fundamentet; lanterne, glass og dynamisk bakgrunn bevares eller forbedres; deduktiv hintmotor videreføres og konflikter forklares uten fasitoppslag; pilot med minst tre løste lanterner; økonomi beholdes og første verdensendring kommer i tillegg; romlig deduksjon tidlig og med kontinuitet; fysisk mobiltest er obligatorisk port; ingen kostnader, tjenester eller monetisering.

For at kjøringen ikke skal stoppe på åpne punkter er hvert punkt gitt et **standardvalg** (gjelder med mindre du endrer det ved godkjenning). Valg som endrer regler eller innhold du ikke har sagt noe om leveres **avslått bak et flagg**, slik at de kan slås på uten ny utvikling.

| ID | Standardvalg i kjøringen | Status |
|---|---|---|
| D-1 | Hintmotor uten fasitoppslag beholdes (dekket av presiseringen). Intro I01–I08: ubegrenset gratis hjelp via egen teller; ordinært: H1/H2 gratis, H3 som i dag (1 hint). Dagens hintrelaterte restaureringsfordeler uendret. | gjelder |
| D-2 | Variantlisten i §1 brukes. Byggetest feiler hvis tallene endres. | gjelder |
| D-3 | Gave av ett eksisterende valg ved I08 bygges, men **flagg av** (endrer opplåsingsregler, krever din godkjenning). | flagg av |
| D-4 | Måling samtykkebasert: spørsmål etter I03, standard av, kan endres i innstillinger, lokal eksport. | gjelder |
| D-5 | Lanternebilde via 3D-fangst fra den faktiske lanternen (liten PNG). Fall tilbake til 2D-miniatyr hvis fysisk test viser ytelsesproblem. | gjelder |
| D-6 | Kontinuitet: tolv forhåndsberegnede, verifiserte sømvarianter (offline-generert, sendes som data) blandes inn i daglig utfordring hver tredje dag for spillere som har fullført I05. Kampanjen er uendret; streak og belønning uendret. | gjelder, flagg på |
| D-7 | Ny spiller starter direkte i I01; eksisterende forside nås etter første brett. | gjelder |
| D-8 | Mobilporten utføres på din Android-telefon med Chrome (samme som i spilltesten) etter protokoll i §8. Port står åpen til den er utført. | åpen |
| D-9 | Daglig vises etter I08. | gjelder |
| D-10 | Kreativt eier utseendet på første verdensendring; teknisk leverer krok og data. Frem til kreativt underlag foreligger brukes ett enkelt lyst vindu i baselines egen glass- og lysstil. | avventer kreativt |

---

## 1. Konkret matematisk verifisert brettrekkefølge (GL-CD01-02)

Metode (verifisert): hvert brett kjøres gjennom motoren – nøyaktig én løsning, løsbart kun ved deduksjon, og antall steg der en deduksjon *må* bruke nabosiden (søm) når lokale deduksjoner er brukt først. «Steg» er motorens deduksjonssteg, ikke tid.

| Pos. | Brett | Form | Startlys | Steg | Sømsteg (første) | Merknad |
|---|---|---|---|---|---|---|
| I01 | l001 (kampanjebrett) | 1×4 åpen | 2 | 4 | 0 | første korrekte plassering |
| I02 | l002 (kampanjebrett) | 1×4 åpen | 1 | 6 | 0 | eliminering/frost |
| I03 | l003 (kampanjebrett) | 1×4 åpen | 0 | 7 | 0 | selvstendig grunnlogikk |
| I04 | **variant** av l013 | 3×5 åpen | 12 | 15 | 0 | flersidig, navigasjon. Originalen l013 har 4 startlys/21 steg (for lang her) |
| I05 | **variant** av l101 | 3×5 sammenføyd | 9 | 27 | 1 (steg 14) | *nødvendig sømdeduksjon*, veiledet |
| I06 | **variant** av l106 | 3×5 sammenføyd | 9 | 24 | 1 (steg 21) | selvstendig anvendelse, uten veiledning |
| I07 | **variant** av l105 (seed 374, startlys 3,14,15,22,28,31,39,42,45) | 3×5 sammenføyd | 9 | 24 | 2 (steg 12) | konsolidering, to søm-steg |
| I08 | **variant** av l107 (seed 278, startlys 27,34,36,43,45,52,61,68,70) | 3×5 sammenføyd | 9 | 25 | 2 (steg 16) | ny romlig utfordring |
| I09–I10 | ordinær kampanje fra l004 | – | – | – | – | l001–l003 er allerede fullført som ordinære brett |

*Verifisert for alle rader:* entydig (1 løsning), deduktivt løsbart, motorens vanskelighetsnivå 2–3, og for I05–I08 gir fjerning av sømregelen mer enn én løsning (sømmen er faktisk nødvendig). Startlysene for I04–I06 er P3-listene fra PR #7; I07/I08 er generert og verifisert i denne analysen (seed i tabellen). Kampanjens 300 brett er uendret.

Viktige funn som styrer planen:
1. **Ingen av l001–l100 krever søm** (verifisert: første sømnødvendige kampanjebrett er l101). Uten egne varianter ville spilleren møte første søm etter ~100 brett. Derfor trengs varianter i introduksjonen.
2. Uendret l101 har sømsteget først i steg 29 av 42 og 0 startlys – for langt for «6–10 minutter». Variant med 9 startlys gir steg 14 av 27.
3. **Kontinuitet etter I08:** mellom l004 og l100 finnes ingen sømbrett. Dette er et reelt hull mot kravet «kontinuitet i romlig mekanikk». Se åpen beslutning D-6.
4. l102–l104 er sammenføyde men *ikke* sømavhengige (løses lokalt) og må ikke brukes som «søm-læring».

**Identitet (krav):** varianter får egne stabile ID-er (`gl-i04` … `gl-i08`), egen fullføringsstatus under `progress.journey`, og skriver aldri til kampanjens `done`/`saves`/opplåsing. l001–l003 er ordinære kampanjebrett og teller som kampanjefullføring (ingen duplikat). `first_lantern` i målingen (brett 13) skal fortsatt bety kampanjebrett 13, ikke I04.

---

## 2. Onboarding og hint (GL-CD01-01, -03)

*Nåsituasjon (lest fra koden):* en kortserie (`Ou` i `ui/tutorials.js`) legges foran første brett når `seenHow` ikke er satt; hint-knappen viser ett steg og trekker ett hint (spilleren starter med 3).

*Forslag:*
- Ny spiller starter direkte i I01 på interaktiv flate. Ingen obligatoriske kort. Regelen står i den eksisterende regellinjen (`live-rules.js`) og forklares når den er relevant: «tap a pane to place a light» først, rad/kolonne/region etter første lys, nabo-/diagonalregel *før* første mulige konflikt (I03), frost før første forbudte rute (I02), flatevalg i I04, sømregelen i I05.
- Erfarne/tilbakevendende: «Skip guidance» (én knapp i regellinjen) og automatisk av når `journey` er fullført eller kampanje > l003 er spilt. Aldri tvunget på nytt.
- Hint H1/H2/H3 via eksisterende `hint-engine.js` (`getHint(level)` har allerede tre nivåer og `reason`-tekst; kun `nextHintTarget` er koblet i dag): H1 fremhev informasjon, H2 forklar resonnementet (plassering, eliminering, motstridende antakelser, romlig logikk), H3 vis neste handling. Tre trykk på samme pære stiger nivået.
- **Økonomi:** I01–I08: ubegrenset og gratis hjelp (egen teller, trekker ikke fra `hints`). Ordinær kampanje: H1/H2 gratis, H3 koster ett hint som i dag; dagens restaureringsfordeler knyttet til hint uendret. (Forslag, krever D-1.)
- Konflikter forklares pedagogisk i regellinjen med motorens `clear`-årsak («these two lights touch» osv.) – ingen ny panelflate.
- Sømveiledning I05: årsakslys, sømhjørne og påvirket rute vises med eksisterende hint-fremheving + kamera snur til flaten som viser begge (logikk fra `p3-seam.js`, ren funksjon, flyttes uendret). Veiledningen toner ut etter første handling på den påvirkede ruten. I06 er uten veiledning og uten automatisk løsning.
- **Synlige prototypetekster (verifisert i koden) som fjernes:** sidetittel «Glasslys – The Living Harbour», overskrift «GLASSLYS», knapp «Restart prototype», delingsteksten «Glasslys · Master lantern …». Alle blir «Glasslight». Interne lagringsnøkler `glasslys-*` beholdes uendret (kompatibilitet).

## 3. Game feel (GL-CD01-04) – kreativt underlag kreves
Teknisk grensesnitt (forslag): én hendelsesbuss `feel(level, detail)` med seks nivåer (handling, delmestring, region, flate, lanterne, verdensmilepæl) som eksisterende effekter (`effects/particles.js`, `audio/sound.js`, materialglød i `rendering/glass-craft.js`) abonnerer på; ingen ny motor. Krav jeg stiller til kreativt underlag: per nivå én intensitetsverdi, lyd-ID fra eksisterende bank (ingen nye eksterne ressurser), og en regel om at effekt aldri dekker informasjon. Tekniske krav: «Next» tilgjengelig ≤ 600 ms etter validert fullføring mens feiring fortsetter; foreløpig fremgang (før valideringspunktet) er reversibel og vises ikke som «riktig». Respekterer redusert bevegelse og lydvalg (finnes i dag). **Åpent:** nåværende tid fra fullføring til tilgjengelig «Next» er ikke målt; måles først i M1 (se 8).

## 4. Permanent verdensendring og ressurser (GL-CD01-05, -07)
*Nåsituasjon:* første restaurering koster 60 skår (glassverk nivå 2), og et lyst brett gir 20 skår, dvs. ca. tre lyste brett (`city.ts`).
*Forslag:* ny additiv tilstand `progress.journey.worldFirst` = `{glassworks:'first-window'}` settes ved **første gyldige fullføring (I01)**, gir en identifiserbar permanent endring i eksisterende havn (`worlds/harbour.js`, ett nytt lyspunkt/vindu på det ruinerte glassverket – utseende fra kreativt underlag), og endrer ikke skår, kostnader eller bygningsfordeler. Ingen duplikat ved gjenspilling (idempotent flagg), ingen tvungen havnevisning (varsel + frivillig «Look»). Assisterte spillere får samme endring. Neste mål vises på havnen og i seiersvisningen (eksisterende `CityUI.rewardHTML`): «X shards to restore the Workshop». Ressursforståelse måles: tid og antall hint til første oppgradering.

## 5. Individuelle lanterner (GL-CD01-06)
*Forslag (lav risiko):* «lanternebilde» – når I03, I04 og I06 fullføres, fanger spillet ett lite bilde (PNG ca. 160×200, liten datastørrelse) fra den faktiske løste 3D-lanternen med baselines glass/materialer, og lagrer det som `progress.journey.keepsakes[{id,boardId,image,at}]`. Visning i samlingsfanen («Lanterns you lit») og som lyst vindu i havnen. Tre visuelt forskjellige (ett panel, tre sider åpen, sammenføyd), knyttet til konkrete fullføringer, ingen 300 modeller, intet inventarsystem (kun lesing av tre poster). Alternativ (D-5): Canvas-2D-miniatyr fra lagrede celler – lavere risiko, dårligere likhet med baseline.

## 6. Personalisering, restaurering og daglig (GL-CD01-08, -09)
- **Personalisering:** verifisert i `collection.ts`: gratis i dag er bare «Chapter metal», «Classic» og flammen «Amber»; neste valg krever kapitler, bygninger, mestring, skår (120–400) eller 3+ netters streak. **Det finnes derfor ikke et egnet, tidlig, meningsfullt valg i dag.** Kravet sier at jeg skal foreslå og ikke endre opplåsingsregler: *Forslag D-3:* ved I08 kan spilleren velge én av to **eksisterende** ting (f.eks. «Verdigris»-ramme eller «Amber»-glass) som gave i tillegg til ordinær opptjening; ingenting fjernes, ingen pris endres, gaven legges i `bought[]` og utstyres på faktisk lanterne. Krever din godkjenning.
- **Daglig:** eksisterende daglig utfordring (`daily.ts`, streak, flammer) vises som frivillig kort etter I08. Stabil identitet ved restart finnes (datoseed). Krav: ukjente regler forklares kontekstuelt (samme veiledningsmotor som §2), og delingsteksten gjøres spoilerfri og får navnet Glasslight (i dag viser den antall sider/mekanikk, ikke løsning – bekreftes i test).
- Ingen ny live-service-arkitektur.

## 7. Arkitektur, persistens, målinger (GL-CD01-11)
Nye moduler (additive; `main.js` endres bare for kall): `src/journey/journey.ts` (rekkefølge, varianter, tilstand), `src/journey/variants.ts` (verifiserte startlys), `src/ui/journey-guide.js` (kontekstuell veiledning, søm-fremheving), `src/progression/keepsakes.ts`, utvidelse av `metrics.ts`. **Persistens:** tilstand i `progress.journey` i eksisterende versjonerte lagring (F0), additiv migrering med sikkerhetskopi før skriving; eksisterende fullføringer, opplåsinger, samling og by uberørt; test med eksisterende fixtures (`tests/fixtures/saves`) pluss ny fixture fra ba7da65.
**Målinger (lokale, samtykkebaserte):** tid til interaktiv flate; første handling og type; brettstart/-fullføring/-avbrudd/aktiv tid; veiledning vist/hoppet over; hintnivå og antall; selvstendig anvendelse (I06 uten H2/H3); romlig mestring; første verdensendring/restaurering; frivillig samlingsvisning/personalisering; frivillig neste brett; daglig eksponering/fullføring; eksakte kohortdager D1/D7/D30 (beregnet fra `firstDay`). Eksporteres som lokal fil; ingen nettverk. Utelukkes: Master, `?test`, automatiserte kjøringer, utviklermodus. Samtykke: se D-4.

## 8. Tester, regresjon og mobil (GL-CD01-10)
- **Matematikk:** `tests/board-analysis.test.js` utvides til å kreve entydighet, deduktiv løsbarhet, sømnødvendighet og stegtall for alle åtte I-posisjoner; bygget feiler om en variants verdier endres.
- **Hint:** eksisterende kjøring over 300 brett + nye tester for H1/H2/H3 og at intro-hjelp aldri kan brukes opp.
- **Persistens/kamp.:** migrering, ingen duplikat verdensendring, ingen skriving til kampanje fra varianter, nyere lagringsversjon blokkeres fortsatt.
- **Måling:** utelukkelser, kohortdager, eksport.
- **Visuell regresjon:** eksisterende port (`scripts/visual-regression.mjs`) utvides med scener for hver I-posisjon, seiersvisning, havn før/etter første verdensendring og samling med lanternebilder; bestått krever uendret lanterne/bakgrunn/forside.
- **Mobil (obligatorisk port):** A/B mot ba7da65 på *samme fysiske enhet*. Jeg har ikke tilgang til fysisk enhet; testen må utføres av deg/testperson etter protokoll (oppgaver, innstillinger, målinger: bildefrekvens, feiltrykk, navigasjonsfriksjon, ytelsesmeter finnes i `tools/perf-meter.ts`). Uten den står Port A åpen, ikke bestått.
- Full CI (audit, syntaks, typecheck, enhetstester, bygg, nettleser), ordinær + Master, byggpakke og verifiseringspakke slik som i forrige leveranse.

## 9. Gjennomføring i én utviklingskjøring
Interne milepæler med automatiske porter (ingen manuell godkjenning mellom dem; kjøringen stopper kun ved feilet port):
M1 baseline-måling og testrigg (tid til «Next», første handling) → M2 innhold og pedagogikk (varianter, veiledning, hint-nivå, navnerydding) → M3 spilleropplevelse (feel-hendelser, søm-fremheving) → M4 permanent verdi (verdensendring, lanternebilder, personalisering, daglig) → M5 måling, regresjon, bygg, pakker. Hver milepæl krever grønne tester + visuell regresjon før neste. Én gren (`gl-cd01`) og ett PR; ingen merge. Relativ størrelse: M1 liten, M2 stor, M3 middels (avhenger av kreativt underlag), M4 stor, M5 middels.

## 10. Ansvar
Produkt: krav, avvik, Port B-kriterier. Kreativt: visuell veiledning, belønningshierarki, verdensendringens utseende, lanternebilders komposisjon, personaliseringsvalg. Teknisk (jeg): integrasjon, brett, hint, persistens, daglig identitet, måling, tester. Teknisk medansvarlig: kvalitetssikring av denne planen (avventes).

## 11. Avhengigheter
Kreativt underlag for §3, første verdensendring og lanternebilder; fysisk enhet og testperson for mobilporten; 12–20 nye spillere for Port B (ikke en teknisk leveranse); din avgjørelse på D-1…D-10.

## 12. Risiko
| Risiko | Konsekvens | Tiltak |
|---|---|---|
| `main.js` er kompakt (lang, minifisert stil) | utilsiktet visuell regresjon | nye moduler, kall i stedet for omskriving, regresjonsport per milepæl |
| Verdensendring i `harbour.js` (1151 linjer) | havnen forringes | minimal additiv endring, før/etter-skjermbilder, flagg |
| Lanternebilde via WebGL-fangst | ytelse/minne på mobil | liten oppløsning, én fangst ved fullføring, målt på fysisk enhet |
| Sømhull l004–l100 | mekanikken glemmes | D-6 |
| Fysisk mobiltest mangler | Port A kan ikke bestås | planlagt protokoll; åpen port |
| Samtykke/personvern ved lokal måling | feiltolkning | D-4; ingen nettverk |
| Hint-endring (nøytral mot feil markering) | liten spillforskjell, fortsatt ubesluttet fra PR #8 | D-1 |

## 13. Åpne beslutninger (trenger deg)
- **D-1** Hintøkonomi: forslaget i §2 (fri hjelp I01–I08; H1/H2 gratis, H3 som i dag) – godkjenn eller velg «som i dag». Samtidig: bekreft nøytral hint ved feil markering (PR #8).
- **D-2** Godkjenn variantlisten i §1 (ID-er og startlys) som matematisk grunnlag.
- **D-3** Gave av ett eksisterende personaliseringsvalg ved I08 (§6).
- **D-4** Samtykke for lokal måling: forslag – spørsmål etter I03, standard av, kan endres i innstillinger.
- **D-5** Lanternebilde: 3D-fangst (anbefalt) eller 2D-miniatyr.
- **D-6** Sømkontinuitet l004–l100: alternativer (a) søm-varianter i daglig/ukentlig utvalg, (b) 2–3 nye varianter som valgfrie «workshop»-brett, (c) la det stå til l101. Anbefaling (a), siden det ikke endrer kampanjen.
- **D-7** Inngang: direkte inn i I01 (anbefalt) eller kort forside først.
- **D-8** Hvilken fysisk enhet/testperson brukes for mobilporten.
- **D-9** Når daglig vises (forslag etter I08).
- **D-10** Utseendet på første verdensendring (kreativt avgjør; teknisk leverer kun krok og data).

*Ingen nye tjenester, kostnader, annonser, kjøp eller monetiseringsintegrasjoner inngår. G1/Port A/Port B er ikke bestått.*

---

## 14. Arbeidspakker (én kjøring, fem milepæler)

| WP | Innhold | Hovedfiler (nye merket *) | Milepæl |
|---|---|---|---|
| WP1 | Navneopprydding: sidetittel, overskrift, «Restart prototype» → «Reset progress» (med bekreftelse), deling, README; lagringsnøkler `glasslys-*` urørt | `index.html`, `main.js` (tekst), `progression/daily.ts` (deling) | M2 |
| WP2 | Introduksjonsrekkefølge og varianter med egne ID-er, journey-tilstand, hopp/skip | `journey/journey.ts*`, `journey/variants.ts*` | M2 |
| WP3 | Kontekstuell veiledning uten kortserie, «Skip guidance», nabo-regel før første konflikt | `ui/journey-guide.js*`, `ui/live-rules.js`, `ui/tutorials.js` | M2 |
| WP4 | Hint H1/H2/H3 og pedagogiske konfliktforklaringer | `gameplay/hint-engine.js`, `main.js` (hint-kall) | M2 |
| WP5 | Søm-fremheving (årsakslys, hjørne, påvirket rute), kamera til flaten som viser begge | `gameplay/seam-relation.js*` (fra `p3-seam.js`), `main.js` (kall) | M3 |
| WP6 | Game feel: seks-nivå hendelsesbuss, regionstatus (se §15), 600 ms-grense for «Next» | `effects/feel.js*`, `effects/particles.js`, `audio/sound.js` | M3 |
| WP7 | Første permanente verdensendring | `progression/city.ts`, `worlds/harbour.js` | M4 |
| WP8 | Lanternebilder (≥3) | `progression/keepsakes.ts*`, `ui/collection-ui.js` | M4 |
| WP9 | Gave ved I08 (flagg av) og tidlig personalisering | `progression/collection.ts` | M4 |
| WP10 | Daglig etter I08, sømvarianter i daglig (D-6), spoilerfri deling | `progression/daily.ts`, `journey/reprise.ts*` | M4 |
| WP11 | Måling, samtykke, kohortdager, lokal eksport | `progression/metrics.ts`, `ui/stats-ui.js` | M5 |
| WP12 | Tester, visuell regresjon, bygg, pakker, rapport | `tests/*`, `scripts/visual-regression.mjs` | M5 |

Porter per milepæl (automatiske): typecheck, syntaks, alle enhetstester, relevante nettlesertester, visuell regresjon (uendret lanterne/bakgrunn/forside). Kjøringen stopper kun hvis en port feiler; feil rettes i samme milepæl.

## 15. Spilltest fra produkteier (konseptpakken) – hva som er innarbeidet

Konseptpakken inneholder produkteiers siste spilltest (ensformig etter 5–10 minutter; mange flate brett tidlig; glasset trenger optisk dybde; lysmarkeringer må vise hvilke regioner som har lys). *Observasjon:* spilltesten er gjort på et eldre referansebygg («A/B/C/D»-varianter), ikke ba7da65, så den er ikke den obligatoriske mobilporten. *Det som tas inn i GL-CD01 uten ny konseptfase:*
- **Regionstatus (WP6):** en region som inneholder et lys får en tydelig, ikke-fargebasert markering (f.eks. varm kant/glød i regionens eget glass) beregnet av en ren funksjon fra cellene; omfattes av GL-CD01-04 nivå «region» og GL-CD01-10 «informasjon ikke bare farge». Utseende leveres av kreativt.
- **Flate brett tidlig:** I04–I08 gir flersidige og sømbrett innen første ca. 15 minutter. Dette løser *ikke* den dypere mekaniske ensformigheten på lang sikt; det er et konseptspørsmål (se under).
- **Optisk dybde i glasset:** er et kreativt kvalitetskrav (GL-CD01-04/-10) og ikke besluttet teknisk her.

*Ikke utført:* selve konseptsparringen i pakken (5–10 nye mekanikker, Radiant Quests, eksperimenter). Den er et eget, ikke-implementerende oppdrag, og den motsier «ikke start en ny konseptfase» i godkjenningen. Si fra om du vil ha den, og i så fall hvordan den skal prioriteres mot GL-CD01.

## 16. Sporbarhet: krav → arbeidspakke → bevis

| Krav | WP | Bevis |
|---|---|---|
| 01 Onboarding | 3, 2 | nettlesertest første handling uten kort; skip; tilbakevendende ikke tvunget; måling av tid til første handling |
| 02 Romlig deduksjon | 2, 5 | `board-analysis`-test på I05–I08 (entydig, deduktiv, sømnødvendig); søm-fremheving i nettlesertest; I06 uten veiledning |
| 03 Hint | 4 | test over 300 + I01–I08; intro-hjelp kan ikke brukes opp; ingen fasit-argument (signaturtest) |
| 04 Game feel | 6 | hendelsestest per nivå; redusert bevegelse/lyd; «Next» ≤ 600 ms målt; visuell regresjon |
| 05 Verdensendring | 7 | idempotent flagg, persistens etter restart, ingen duplikat, uendret skår/kostnad |
| 06 Lanterner | 8 | tre ulike bilder knyttet til fullføringer; persistens; havn uforringet |
| 07 Ressurser | 7 | tid/hint til første oppgradering måles; satser uendret (snapshot-test) |
| 08 Personalisering | 9 | valg synlig på lanterne; ingenting fjernes; flagg av som standard |
| 09 Daglig | 10 | stabil identitet ved restart; spoilerfri deling; streak uendret |
| 10 Mobil/regresjon | 12 | visuell regresjon + fysisk A/B (åpen port) |
| 11 Måling | 11 | utelukkelser (Master/test/dev), kohortdager, eksport; ingen nettverk |

## 17. Avvik fra GL-CD01 og ting som ikke kan bevises teknisk
- Målet «Next ≤ 600 ms» er ikke målt i dag; porten settes først i M1.
- Fysisk mobiltest og Port B (12–20 spillere) kan ikke utføres av meg; Port A/B forblir åpne.
- D-3 endrer opplåsingsregler og leveres derfor avslått.
- I04–I08 er varianter, ikke originale kampanjebrett; kampanjens 300 brett og fullføringer er uendret.

# Glasslight – kravspesifikasjon og plan

**Grunnlag:** revisjon av commit 538db0a, Claudes reviderte rapport og GPTs andregranskning
**Dato:** 27.12.2026
**Versjon:** 2.1, låst 27.12.2026 som styrende kravspesifikasjon. Faglig godkjent av GPT. Endringer krever eiers godkjenning.
**Arbeidsnavn:** Glasslight (endelig navn velges i fase 8)

## 1. Rammer

Gjelder alle krav i dokumentet.

- **R1 Ingen ekstra kostnader.** Ingen server, ingen betalt tjeneste, bare standard GitHub-runnere i offentlig repo.
- **R2 Alt bygges og testes i CI.** Eier jobber bare fra telefon. Hvert krav verifiseres med automatisk test i CI, med kontroll på S24 via test-APK, eller med begge.
- **R3 Ingen omskriving.** Kode som fungerer, erstattes bare når endringen gir en konkret og dokumentert forbedring. Godkjente menyer, grafikk og lyd gjenoppfinnes ikke. Legacy-kode røres bare der et krav i dette dokumentet krever det.
- **R4 Én sannhetskilde for økonomi.** Priser og belønninger finnes bare i src/economy/config.json. Genererte filer redigeres aldri direkte.
- **R5 Norsk først, engelsk deretter.** All ny tekst finnes på begge språk.
- **R6 Utkast før implementering.** Hver fase starter med et utkast som eier godkjenner.
- **R7 Samlede leveranser** (revidert 28.12.2026, se kapittel 7). Kode, tester og dokumentasjon leveres fortløpende i logisk avgrensede commits, men APK bygges bare ved de avtalte milepælene. Fysisk test på telefon skjer per leveranse, ikke per deloppgave.
- **R8 Regresjon i hver fase.** Ytelse og eksisterende funksjon testes i hver fase mot referansemålingene fra fase 0, ikke bare til slutt.
- **R9 Visuell regresjon.** Ved hver endring som berører rendering eller fullføring tas seks skjermbilder på S24: flatt brett og flersidet lanterne, hver under aktivt spill, på fullføringseffektens høyeste punkt og med resultatarket åpent. Kontroll: glasset beholder dybde, refleksjon og glans, regionfargene er tydelig adskilt, ingen hvitklipping, hele objektet er synlig, kameraet flyttes ikke, fullføringseffekten gjør ikke brettet flatt, og den godkjente CP06-grafikken er bevart. Nye geometrifamilier tas med når de berøres.

### Arbeidsprinsipper

Dokumentet er felles sannhetskilde for GPT og Claude.
- Ingen utvidelse av omfang uten eiers godkjenning.
- Ingen endring i godkjent funksjonalitet uten dokumentert behov.
- Ingen merge til main uten eiers uttrykkelige godkjenning.
- Ingen fase er ferdig før akseptansekriteriene er verifisert.
- Detaljer som avklares underveis, føres inn som presiseringer med dato, ikke som ny revisjon.

## 2. Definisjon av «teknisk ferdig»

Spillet er teknisk ferdig når fase 0–7 er godkjent. Da gjelder:
- Alle krav i fase 0–7 er bestått.
- CI er grønn på referansecommit.
- Ingen kjente feil med datatap, kjøp, låsing eller krasj er åpne.
- Spillnavn, valutanavn og app-ID kan byttes uten kodeendring utover én konfigurasjonsfil og tekstfilene (krav T7.6).
- Betalingskoden er ferdig og testet med simulert Google Play. Det eneste som gjenstår er verifisering mot ekte Play i fase 9.

Fase 8 og 9 inneholder bare navn og Play-butikk. Feil som eventuelt dukker opp i ekte Play-test i fase 9, rettes som egne feilrettinger, uten nye funksjoner.

## 3. Eierbeslutninger og når de trengs

| Nr | Beslutning | Må være tatt før |
|---|---|---|
| B1 | Dagens: ett offisielt forsøk per dag og modus (Ett lys og To lys hver for seg). Avbrutt forsøk kan gjenopptas. Omstart nullstiller ikke trykk eller forsøkshistorikk. Fullføring låser dagens resultat, medalje og lumen. Senere runder samme dag er trening uten belønning og kan ikke forbedre resultatet. Avklart 27.12.2026. | Fase 1 |
| B1b | Arkiv: beholdes som i dag. En tidligere dag kjøpes for 90 % av gull og gir brettbelønning uten rekkebonus, én utbetaling per dato. Avklart 27.12.2026. | Fase 1 |
| B2 | Skal dagens økonomimodell E1.3 beholdes, eller erstattes av E3? | Fase 3 |
| B3 | Kan To lys-brett kreve motsigelsesbevis (prøve et lys og se at det fører til en umulighet)? | Fase 4 |
| B4 | Egne løsetider brukes som sekundær kontroll av vanskelighetsmodellen. De er ikke grunnlag for vanskelighetsscoren, påvirker ikke medaljer, regnes ikke som representative for nye spillere og overstyrer ikke den matematiske analysen uten begrunnelse. Avklart 28.12.2026. | Fase 5 |
| B5 | Spillnavn, og om valutanavnet lumen skal byttes | Fase 8 |
| B6 | Ja til at opplastingsnøkkelen (keystore) settes som GitHub-hemmelighet | Fase 9 |
| B7 | Hvordan håndteres et forbrukt Play-kjøp hvis både telefonens lagring og sikkerhetskopien er tapt? (manuell kompensasjon, eller ingen) | Fase 6 |
| B8 | Reklame, retning avklart 28.12.2026: format B, altså frivillig reklame mot lumen og begrenset reklame mellom brett. Ingen banner, ingen reklame under løsning, ved oppstart eller i introduksjonen. Reklamefjerning er et permanent engangskjøp som fjerner all tvungen reklame. Frivillig reklame er fortsatt tilgjengelig, og prisen settes senere. AdMob med UMP-samtykke. Belønningsmengder og endelig frekvens fastsettes i det samlede 6B-forslaget. | Fase 6 |
| B9 | Besluttet 28.12.2026 av eier: målgruppen er primært voksne, sekundært eldre ungdom, ikke barn. Spillet meldes ikke inn i Families-programmet. I Play Console oppgis målalder 16 år og eldre (endelig aldersgruppe velges ved innsending). | Fase 6 |

GPTs anbefalte utgangspunkt, til eiers vurdering: B1 én belønningsgivende sjanse, senere runder er øving uten belønning. B2 behold E1.3 til E3 er simulert og vist bedre. B3 tillat indirekte deduksjoner som kan gjøres i hodet uten vilkårlig gjetting. B4 ja, som sekundær kontroll, aldri i medaljeberegning. B5 avgjøres i fase 8, lumen kan beholdes inntil videre. B6 avgjøres i fase 9.

## 4. Teknisk utvikling

### Fase 0 – Referansebygg og måleverktøy

**Mål:** Et målt utgangspunkt før første kodeendring, slik at regresjoner kan oppdages.

| ID | Krav | Akseptanse |
|---|---|---|
| T0.1 | Commit-SHA og versjon vises i innstillinger. (Flyttet fra T7.7.) | Synlig i test-APK. |
| T0.2 | Skjult diagnosevisning som måler FPS, median og p95 bildetid, tid fra start til meny, tid fra valg av brett til spillbart, og aktiv grafikkprofil. Resultatet kan eksporteres. (Flyttet fra T7.1.) | Visningen finnes og eksporterer. |
| T0.3 | Referansemålinger på S24 for flatt brett, flersidet lanterne og en geometri. | Målinger lagret i docs, knyttet til commit-SHA. |
| T0.4 | De seks referanseskjermbildene etter R9 tas og lagres. | Bildene ligger i docs, knyttet til commit-SHA. |
| T0.5 | Gjeldende spilleregler dokumenteres som referanse: medaljeregler (T3.7), avsløring, restart, Dagens, arkiv og Mesterprøve. | Dokument godkjent av eier. |
| T0.6 | Fast regresjonssjekkliste for S24 og testernes telefoner. | Sjekkliste godkjent av eier. |

**Godkjenning:** referansemålinger og skjermbilder fra S24 er dokumentert før fase 1 starter.

### Fase 1 – Dagens dato

**Mål:** Dagens viser alltid riktig dag. Fravær påvirker aldri permanent fremgang, tidligere opptjente belønninger eller tilgang til dagens oppgave. Det eneste fravær kan koste er en aktiv rekke, og frysing beskytter den.

| ID | Krav | Akseptanse |
|---|---|---|
| T1.1 | Dagens bruker ekte lokal dato. Dagens hopper fram til riktig dag uansett hvor lenge spilleren har vært borte. | Borte 1, 7 og 30 dager gir dagens dato ved neste åpning. |
| T1.2 | Dagens går bare framover, men hopper til telefonens dato uansett hvor lenge spilleren har vært borte. Klokke stilt tilbake gir verken ny Dagens eller ny belønning, for Ett lys og To lys. Tidligere belønninger, medaljer, arkivkjøp og historikk bevares alltid. Revidert 27.12.2026 (alternativ A), fordi lagringens kontrollregler forutsetter at datoen aldri går bakover. | Borte 7 og 30 dager gir dagens dato. Klokke stilt tilbake gir samme dato som før og gyldig lagring. |
| T1.3 | Dagsskifte sjekkes ved oppstart, ved retur fra bakgrunn og ved midnatt mens appen er åpen. | Appen åpen over midnatt viser ny Dagens etter midnatt. |
| T1.4 | Et påbegynt Dagens-forsøk tilhører datoen det ble startet på. | Startet 23.58 og løst 00.03 gir full belønning for gårsdagen. |
| T1.5 | Samme dato kan bare gi belønning én gang. | Ny runde på samme dato gir ikke ny belønning. Gjelder etter B1. |
| T1.8 | Fravær fjerner aldri medaljer, lumen, kjøpte rettigheter eller tilgang til dagens oppgave. | Test med 1, 7 og 30 dager borte. |
| T1.6 | Rekken (streak) regnes fra faktiske datoer, og frysing brukes riktig. | 1 dag borte holder rekken, 2 dager borte bruker én frysing, flere dager uten frysing nullstiller. |
| T1.7 | Arkivet bruker samme datoregel. | Arkivdager vises med riktige datoer etter fravær. |

**Verifisering:** CI-tester for alle rader, inkludert sommertid, tidssoneskifte og dato stilt fram og så tilbake. S24: åpne appen etter at datoen er endret på telefonen.

### Fase 2 – Lagring og gjenoppretting

**Mål:** All fremgang lagres ett sted og overlever avbrudd, eksport og gjenoppretting.

| ID | Krav | Akseptanse |
|---|---|---|
| T2.1 | Geometrifremgang (medaljer, forsøk, åpne kapitler, historikk) ligger i hovedprofilen save35. | Ingen fremgang lagres bare i Glasslight.Geo36. |
| T2.2 | Geometrifeltet tas eksplisitt med i validering (validSave35), normalisering, eksport, import, gjenoppretting og speil. | Eksport og import på tom installasjon gir identisk geometrifremgang. |
| T2.3 | Eksisterende Geo36-data migreres én gang. Saldo endres ikke. Gammel nøkkel beholdes til migreringen er bekreftet. | Profil med gammel Geo36 gir samme medaljer og saldo etter oppgradering. |
| T2.4 | Medalje, forsøk og utbetaling for geometri lagres i samme skriving. Resultatet vises først når lagringen er bekreftet. | Simulert lagringsfeil gir enten full før-tilstand eller full etter-tilstand, aldri medalje uten lumen. |
| T2.5 | Mislykket utbetaling prøves på nytt automatisk uten at brettet må løses igjen, og uten dobbel utbetaling. | Feil ved første forsøk gir riktig lumen ved neste oppstart, én gang. |
| T2.6 | Lagringsspeilet skriver én gang om gangen (kø), med stigende revisjonsnummer, via midlertidig fil og navnebytte. | Parallelle lagringer gir aldri eldre revisjon på disk. |
| T2.7 | Speilet tar også med profiler uten transaksjoner. | En ny spiller som har spilt uten å tjene eller bruke lumen, gjenopprettes. |
| T2.8 | Når speil og hovedprofil er uenige, velges nyeste gyldige revisjon etter en fast regel. Er de i konflikt, tilbys gjenoppretting, ingen stille overskriving. | Test med eldre hovedprofil og nyere speil gir riktig valg. |
| T2.9 | Oppstart har fast rekkefølge: gjenopprett, valider, migrer, start betaling, vis meny. | Forsinket fillesing i test gir ingen tap av profil eller kjøp. |
| T2.10 | De 65 To lys-brettene med ny layout under gamle nøkler får nye ID-er etter T2.11. Gamle forsøk med lys som ikke passer ny layout, nullstilles. Gamle medaljer og opptjente lumen beholdes i historikken etter T2.12. Når en gammel profil ikke viser hvilken brettversjon medaljen ble tatt på, regnes medaljen som tatt på den gamle versjonen. Ingen historiske data konstrueres, og ingen opptjente lumen trekkes. | Testprofil med lys og medaljer på alle 65 nøkler oppgraderes uten feil. |
| T2.11 | Hvert unike puslespill har en uforanderlig ID og et innholdsfingeravtrykk (regioner og løsningsbetingelser). Kapittelplass lagres separat. Flytting til annet kapittel eller kosmetisk fargeendring beholder ID. Endret regioninndeling eller endrede betingelser gir ny ID. Eksisterende nøkler beholdes som ID for brett som ikke er endret. | CI avviser et brett med endret fingeravtrykk under gammel ID. |
| T2.13 | Klokke stilt langt fram ved et uhell (begrensning ved T1.2): appen oppdager at telefonens dato ligger før lagret spilledato, forklarer det for spilleren, og det utredes en trygg måte å komme tilbake på uten tap av fremgang eller dobbel belønning. Ingen server. | Utredning godkjent av eier. Ingen lagring avvises. |
| T2.12 | Fjernede eller erstattede brett beholder sin historikk. Gamle medaljer og opptjente lumen beholdes i historikken, men et nytt brett registreres aldri som løst på grunn av en gammel medalje. Kjøpte rettigheter forsvinner aldri. | Test med fjernet og erstattet brett. |

**Verifisering:** CI-tester for alle rader. S24: eksporter fra én installasjon, importer på ny.

### Fase 3 – Økonomi

**Mål:** Samme økonomiregler overalt, alle tall fra config.json.

| ID | Krav | Akseptanse |
|---|---|---|
| T3.1 | Geometribelønning bruker samme andeler (bronse, sølv, gull) og samme avrunding som de andre familiene, hentet fra config og økonomimotoren. | Test sammenligner utbetaling for alle familier og medaljer mot config. |
| T3.2 | Fortsett-prisen i Mesterprøve (40) flyttes til config.json uten å endre beløpet. | Ingen tallet 40 som pris i 063.js. |
| T3.3 | Reserveprisen 320 for To lys i geoAccess.ts fjernes. | Pris vises fra config, eller kjøpet er skjult hvis config mangler. |
| T3.4 | Saldosjekken «under 10» i avslør-kjøpet erstattes med faktisk pris fra config. | Avslør kan ikke startes med saldo under prisen. |
| T3.5 | Alle kjøpsflater viser priser fra én produktkatalog. Utgåtte produkter fjernes. | Test sammenligner hver synlig pris i appen med config. |
| T3.6 | Et kjøpt avslørt lys begrenser medaljen til maks sølv i det aktuelle forsøket, i alle familier og i modusene normal, Dagens, arkiv og geometri. Restart nullstiller avslørte lys, men taket beholdes. Mesterprøve har fortsatt ingen avsløring (sperret i dag, skal ikke innføres). | Matrisetest over alle familier og moduser. Avslør er utilgjengelig i Mesterprøve. |
| T3.7 | Medaljeregelen er lik i alle familier. Tellende trykk: plassere lys 1, fjerne lys 1, angre lyshandling 1, ugyldig lysplassering 1. Sette eller fjerne kryss 0, angre kryss 0, rotasjon 0, zoom 0, bytte side 0. Med N lys i løsningen: gull ved høyst N + ⌊N/10⌋ tellende trykk, sølv ved høyst N + maks(2, ⌈N × 0,25⌉), bronse ved fullført brett. Restart nullstiller ikke antall tellende trykk. Formelen finnes i dag som pressLimits i 063.js og grade i 117.js, og skal ligge ett sted. | Matrisetest over alle familier. Én felles funksjon for grensene. |
| T3.8 | Kvitteringen viser grunnbeløp, tidligere medalje, oppgradering, bonus, total og saldoendring. Ved forbedring står «oppgradering fra sølv til gull». | Sum i kvittering er lik bokført endring, også for geometri og feiltilstand. |
| T3.9 | Simulering av bronse-, sølv- og gullspiller med 5–10 minutter per dag viser at hele kampanjen kan fullføres uten kjøp, og at det ikke oppstår stopp i opptjening. | Simuleringsrapport i CI. Gjelder etter B2. |
| T3.10 | Opptjent og kjøpt valuta skilles i journalen. | Hver transaksjon har type opptjent eller kjøpt. |

### Fase 4 – Brettkvalitet

**Mål:** Hvert aktive brett er riktig, unikt og oppfyller symmetrikravene. Kontrolleres automatisk.

| ID | Krav | Akseptanse |
|---|---|---|
| T4.1 | Egen valideringsjobb i CI kjører på hele aktive brettbank ved hver endring. | Jobben finnes og blokkerer publisering ved feil. |
| T4.2 | Hvert brett har nøyaktig én løsning, kontrollert av en løser som teller opp til to løsninger. | 100 % av aktive brett. |
| T4.3 | Hvert brett kan løses deduktivt med godkjente teknikker, uten tilgang til fasit. Høyeste teknikk lagres per brett. | 100 % av aktive brett. Grensen settes etter B3. |
| T4.4 | Regelmotoren i spillet og løseren er enige om naboskap for alle familier (kanter, wrap, hull, Bikube og 3D-flater). | Test sammenligner naboskap for alle familier. |
| T4.5 | Ingen identiske brett, heller ikke forkledd med andre farger, rotasjon eller speiling. | Fingeravtrykk gir 0 duplikater. |
| T4.6 | Maks to brett i samme symmetriklasse per kapittel, og aldri to fra samme klasse på rad. | Kontroll i CI for alle rotasjonsfamilier. |
| T4.7 | Ingen ugyldige regionsett. | Kontroll i CI. |
| T4.8 | Steg i optimize.mjs sjekker forventet antall treff, også økonomisteget. CI lagrer hash av genererte data og avviser avvik. | To rene bygg gir identisk hash. |

### Fase 5 – Vanskelighet og første økt

**Mål:** En slak trapp med små pusterom, og en første økt som lærer regelen uten hjelp.

| ID | Krav | Akseptanse |
|---|---|---|
| T5.1 | Vanskelighetsmodellen beregner disse målene for hvert brett (se tabell under T5.8). Målene beregnes dynamisk gjennom hele løsningen, ikke bare ved start, fordi en region endrer logisk verdi når kandidater fjernes. | Modellen rangerer et brett med regioner på én akse som lettere enn et like stort brett med regioner over flere akser, når øvrige faktorer er like. |
| T5.1b | Ingen vekter fastsettes før målene er beregnet for hele brettbanken og fordelingen er analysert. | Fordelingsrapport for hele banken godkjent av eier før vekter settes. |
| T5.1c | Vanskelighetsmodell v1 er godkjent 28.12.2026 (modell B i docs/vanskelighet/analyse-5A.md). Logikk, Ett lys: regionstruktur og akselåsing 30 %, avanserte steg per lys 25 %, høyeste teknikk 15 %, flaskehalser 15 %, 1 − enkel løsningsandel 15 %. Logikk, To lys: regionstruktur med kandidatkonfigurasjoner 25 %, avanserte steg per lys 20 %, motsigelsesbevis og resonnementslengde 20 %, høyeste teknikk 15 %, flaskehalser 10 %, 1 − enkel løsningsandel 10 %. Arbeidsmengde: steg 40 %, ruter 30 %, kandidater per lys 30 %. Orientering: topologi 50 %, sider 30 %, aksespenn 20 %. Skalaen er frosset i tools/difficulty/scale-v1.json. Endring krever ny kalibrering og godkjenning. Modellen skal valideres mot faktiske spillerdata senere. | tools/difficulty/model_v1.py er eneste kilde. |
| T5.2 | Vanskelighet lagres på tre akser: logikk, arbeidsmengde og orientering. | Alle aktive brett har tre verdier i katalogen. |
| T5.3 | Kapitler sorteres etter logikk, ikke bare størrelse. Etter analysen i T5.1b fastsetter eier tallgrenser for: største økning mellom kapitler, minste økning over flere kapitler, største andel trivielle brett, største andel svært krevende brett, antall planlagte pusterom og tillatt variasjon i et kapittel. | Rapport per familie med median, p10 og p90 per kapittel. Alle kapitler innenfor grensene. |
| T5.3b | Grenser godkjent 28.12.2026: økning høyst 20 logikkpoeng mellom kapitler (krav). Minst 10 over tre kapitler (veiledende, ikke krav i lange familier). Høyst 30 % trivielle brett etter introduksjonskapitlet (krav). Trivielt betyr ingen avanserte steg og logikk under 20. Høyst 30 % svært krevende brett (utgangspunkt). Ett pusterom etter midten. p90 − p10 høyst 45 (foreløpig). Modellen skal støtte spilldesignet, ikke diktere det. | docs/vanskelighet/plan-5B.md |
| T5.4 | Flate kapitler fylles eller erstattes med brett som gir ny logikk. | Andel trivielle regionsett per kapittel under en grense eier godkjenner. |
| T5.5 | Eiers egne løsetider, trykk og feil (lagret i historikken) brukes til å fange åpenbare feilrangeringer, aldri som fasit. | Gjelder etter B4. |
| T5.6 | (28.12.2026: rekkefølge, forklaringstekster og introduksjonsbrett kan endres uten godkjenning av hver enkelt endring, innenfor dagens visuelle design, spillmekanikk og navigasjonsprinsipper.) Første økt på ny installasjon: velkomst, første 4x4, markert lys, regel for rader og farger, første selvstendige brett, første lumen og første nyttige bruk. Én ny regel om gangen. | Automatisk flyttest fra installasjon til første kjøp. S24-test på ny installasjon. |
| T5.7 | Hjem viser én tydelig anbefalt neste handling. Hver familie forklarer sin unike regel i én setning. | Fra Hjem til riktig brett med få trykk, aldri til feil familie. |
| T5.8 | Teknikker introduseres med øvingsbrett før de blir nødvendige. | Ingen brett krever en teknikk som ikke er introdusert. |

| T5.9 | Økonomien balanseres etter kjøpekraften underveis, ikke etter overskuddet når alt innhold er løst (lagt til 27.12.2026). Simuleringen fra T3.9 utvides med kjøpekraft etter 3, 10, 25, 50, 100, 200 og 500 løste brett per profil, i den rekkefølgen anbefalt reise faktisk gir: hva spilleren har råd til i Atelier, når det første kosmetiske kjøpet blir mulig, hvor mange varer som gjenstår, og hva en frivillig reklame og en lumenpakke er verdt i forhold. Spilletid kobles på først når den er målt (T5.10), aldri fra estimater per brett. E1.3 beholdes uendret til eier har et bedre beslutningsgrunnlag. | Rapport per profil og brettintervall i docs/economy. Eier godkjenner designmålene under. |
| T5.10 | Målt spilletid: appen registrerer lokalt aktiv spilletid, fullførte brett og opptjent og brukt lumen, og kan dele det som tekst (samme kanal som målevisningen T0.2). Ingen skjult innsamling. Etter lansering brukes median og gjennomsnitt fra frivillig delte data, slik at noen få svært aktive spillere ikke forvrenger bildet. | Eksporten finnes. Personvernsiden beskriver den. |

**Foreløpige designmål for økonomien (T5.9, kalibreres):**

| Samlet spilletid | Ønsket opplevelse |
|---|---|
| 5 min | Setter pris på de første belønningene |
| 15–30 min | Nærmer seg eller har råd til første interessante vare |
| 1 time | Kan gjøre flere meningsfulle valg |
| 3 timer | Bygger en personlig visuell stil |
| 10 timer | Har fortsatt attraktive varer å jobbe mot |
| 25 timer | Merker tydelig verdi av å spille lenge |

Prioritet: kjøpekraft de første 30–60 minuttene er kritisk. Balansen mellom familiene, verdien av reklame og kjøp og progresjonen de første 10 timene er høy. Overskuddet etter hele kampanjen er lavere.

**Målemodell for T5.1 (utgangspunkt):**

| Mål | Definisjon |
|---|---|
| Enkeltruteandel | Regioner med én rute delt på antall regioner (Ett lys) |
| Direkte løselige regioner | Andel regioner der kvoten tvinger alle gjenværende kandidater |
| Akselåsingsandel | Andel regioner der gjenværende kandidater ligger på én akse med tilsvarende kvote |
| Flerakseandel | Andel regioner som ikke er akselåst |
| Gjennomsnittlig aksespenn | Antall akser regionene dekker |
| Enkel løsningsandel | Andel lys som kan utledes med de enkleste teknikkene |
| Flaskehalser | Antall ganger enkle teknikker er uttømt før neste avanserte slutning |
| Deduksjonsdybde | Lengste kjede av avhengige slutninger |
| Avanserte slutninger | Antall avanserte slutninger per lys |
| Kandidatkonfigurasjoner | Antall gyldige kombinasjoner av lys per gruppe (særlig To lys) |
| Høyeste teknikknivå | Mest avanserte teknikk som trengs |

### Fase 6 – Betaling (kode)

**Mål:** Kjøp med ekte penger gir nøyaktig én tildeling, også ved avbrudd. Alt bygges og testes her med simulert Google Play. Verifisering mot ekte Play skjer i fase 9.

| ID | Krav | Akseptanse |
|---|---|---|
| T6.1 | Varig kjøpsjournal på telefonen, i native fil. Skrivingen kan være asynkron, men kjøpet forbrukes i Play først når journalen er bekreftet lagret. | Prosessdød etter journal, før forbruk, gir riktig tildeling ved neste oppstart. |
| T6.2 | Full purchaseToken brukes som nøkkel, ikke de første 48 tegnene. | Kode og test. |
| T6.3 | Én felles vei for kjøpssvar og lytter, slik at samme kjøp aldri krediteres to ganger. | Duplikat-hendelse i test gir én tildeling. |
| T6.4 | Tilstander: henter, venter, betalt men ikke kreditert, kreditert, forbruker, fullført, kan prøves igjen, kansellert. | Hver tilstand har test. |
| T6.5 | Avstemming mot Play ved oppstart og ved retur fra bakgrunn. | Simulert kjøp fullført mens appen var i bakgrunnen, krediteres ved retur. |
| T6.6 | Teksten «Kontrollerer kjøpet» vises når status er ukjent, i stedet for «Ingenting er trukket». | Tekst på norsk og engelsk. |
| T6.7 | Butikken vises ikke før profilen er gjenopprettet (se T2.9). | Test med forsinket profil. |
| T6.8 | Feil ved henting av produkter skjuler ikke alt stille. Spilleren ser at butikken ikke er tilgjengelig. | Test med feilende produktliste. |
| T6.9 | Refusjon endrer aldri opptjente lumen eller spillfremgang. | Policy i kode og dokument. |
| T6.10 | Gjelder bare hvis B7 velger manuell kompensasjon. Supportrutine: en kode knyttet til ett bestemt kjøp, for manuell kompensasjon. Aldri en generell kode. Begrensning: uten server kan det ikke garanteres at koden bare brukes én gang på tvers av flere telefoner eller reinstallasjoner. Dette dokumenteres. | Koden gjelder bare for det kjøpet, og kan bare løses inn én gang per profil. |
| T6.11 | Innholdet avhenger av B7. Kjent begrensning dokumenteres: hvis både telefonens lagring og sikkerhetskopien går tapt etter forbruk, kan kjøpet ikke gjenopprettes automatisk. Om det tilbys manuell kompensasjon (T6.10), bestemmes av B7. Dokumentet lover ikke kompensasjon før B7 er tatt. | Tekst i personvern- og supportside. |

**Verifisering:** CI med simulert billing for avbrutt, ventende, kansellert, allerede eid, offline, duplikat og prosessdød.

**6B Reklame (lagt til 28.12.2026, retning etter B8).** Startverdier for tvungen reklame, alle konfigurerbare og med en bryter som slår den helt av: ingen de første ti aktive spilleminuttene, minst fem minutter og minst fem fullførte brett mellom visninger (begge må være oppfylt), og bare ved en naturlig overgang etter fullføring og resultatark. Verdiene er designforslag som valideres. Samtykke: ingen reklameforespørsel før samtykket er avklart, spilleren kan endre valget, ingen skjult innsamling av spilleratferd fra vår side, ingen egen server. Spillet blokkeres aldri når reklame mangler, reklame-SDK-en skal ikke påvirke stabiliteten, belønninger utbetales aldri dobbelt, og personvernsiden og Plays datasikkerhetsskjema beskriver det SDK-en faktisk behandler.
**6B Reklame (lagt til 28.12.2026).** Glasslight lanseres med reklame. Kravene skrives inn her først når eier har godkjent et samlet forslag (B8) som dekker plassering, frekvens, frivillig belønningsreklame, eventuell reklamefjerning, belønningsmengder, manglende nettverk og utilgjengelig reklame, personvern og samtykke, beskyttelse mot dobbeltutbetaling og virkningen på lumen-økonomien. Faste rammer: kjernespillet fungerer uten nett, og reklame er aldri nødvendig for progresjon. Ingen leverandør, frekvens eller belønningsmodell velges uten godkjenning.

### Fase 7 – Produksjonskvalitet

**Mål:** Stabilt, raskt og lesbart på telefon, og klart for navnebytte uten kodeendring.

| ID | Krav | Akseptanse |
|---|---|---|
| T7.2 | Ytelsesmål målt med T0.2 på S24 og testernes telefoner, og ikke dårligere enn referansen fra T0.3: p95 bildetid under 33 ms under spill, ingen synlig forsinkelse på trykk, ingen flimring. | Målt og godkjent av eier. |
| T7.3 | WebGL-tap håndteres på alle canvas (hoved, geometri og forhåndsvisning). Fremgang lagres før gjenoppbygging. Gjentatt tap gir redusert grafikkprofil, ikke svart skjerm. | Test med tvunget tap. S24 og testerne bekrefter at flimmerproblemet er borte. |
| T7.4 | Bildeplanleggeren respekterer kansellering og stopper all tegning når appen er skjult. | Ingen tegning i bakgrunnen. |
| T7.5 | Hintdata som ikke brukes, fjernes. Data som trengs, lastes uten synkron forespørsel. | Ingen synkron XMLHttpRequest i bygget. |
| T7.6 | Spillnavn, valutanavn og app-ID ligger bare i app.config.json og tekstfilene. Skriptet android:identity som app.config.json viser til, lages. | Søk i kildekoden finner ikke navnet hardkodet. Navnebytte i test-gren bygges uten andre endringer. |
| T7.8 | Lokal feillogg som spilleren selv kan dele. Ingen kjøpstoken eller personopplysninger. | Logg kan eksporteres. |
| T7.9 | Tilgjengelighet: alternativ markering av regioner for fargesvake, store tekster fungerer, trykkflater minst 44 dp, redusert bevegelse respekteres, haptikk uavhengig av lyd. | S24-test med stor skrift og fargefilter. |
| T7.10 | Den dempede Original-paletten (minste fargeavstand 18,6) vurderes og godkjennes av eier. | Eier godkjenner på telefon. |
| T7.11 | Full norsk og engelsk gjennomgang. Ingen tekst blandes, klippes eller splittes på en måte som bryter funksjon (dailyLook splitAction erstattes). | Flyttest på begge språk. |
| T7.12 | Tilbakeknapp, Hjem og dialoger oppfører seg likt i alle familier. | Test over alle familier. |
| T7.13 | Ingen vekst i lyttere, tidtakere eller observere etter 100 skjermbytter. lumenBalance-polling hvert 250 ms erstattes med hendelser. | Test i CI. |
| T7.14 | Dagens To lys har innhold planlagt før rotasjonen på 365 dager går rundt. | Plan for dag 366 og videre er godkjent. |

| T7.15 | Visuell gate etter R9 bestått mot referansebildene fra T0.4. | Eier godkjenner de seks bildene. |

**Godkjenning av teknisk ferdig:** alle krav i fase 0–7 bestått, og eier godkjenner etter en full runde på S24.

## 5. Navn og Play-butikk

Starter først når spillet er teknisk ferdig.

### Fase 8 – Navn

| ID | Krav | Akseptanse |
|---|---|---|
| N8.1 | Kandidatliste med navn på ett til tre ord som ikke bygger på glass og lys som hovedidé. | Liste godkjent av eier. |
| N8.2 | Hver kandidat sjekkes i Google Play, App Store, Steam, itch.io og GitHub. Eier søker selv i Play-butikken, fordi den ikke kan søkes automatisk. | Ingen spill med samme eller forvekslbart navn. |
| N8.3 | Varemerkesjekk i Patentstyret og EUIPO. | Ingen kollisjon i klasse 9 og 41. |
| N8.4 | Domene sjekket. | Ledig eller bevisst valgt alternativ. |
| N8.5 | Navnet fungerer på norsk og engelsk og er lett å uttale. | Eier godkjenner. |
| N8.6 | Eventuelt nytt valutanavn velges samtidig (B5). | Eier godkjenner. |
| N8.7 | Navnet settes i app.config.json og tekstfilene (T7.6). | Bygget viser nytt navn overalt. Ingen andre kodeendringer. |

### Fase 9 – Play-butikk

| ID | Krav | Akseptanse |
|---|---|---|
| P9.1 | Endelig app-ID settes. Den kan aldri endres etter første opplasting. | Ikke com.example. |
| P9.2 | Opplastingsnøkkel settes som GitHub-hemmelighet etter eiers uttrykkelige ja (B6). Signering skjer i beskyttet miljø, adskilt fra testbygg. | Signert AAB fra tagget commit. |
| P9.3 | Ekte kontaktadresse i appen og personvernsiden. | Ingen example-adresser. |
| P9.4 | Personvernside og datasikkerhetsskjema i Play stemmer med faktisk datamodell (offline, ingen sporing, lokal kjøpsjournal). | Eier godkjenner teksten. |
| P9.5 | Butikkside på norsk og engelsk: kort og lang beskrivelse, ikon, skjermbilder og eventuelt video, tatt fra ekte mobilbygg. | Eier godkjenner. |
| P9.6 | Produkter (lumenpakkene) opprettes i Play Console med samme produkt-ID som config. config.json bestemmer produkt-ID og antall lumen. Pengeprisen som vises til spilleren, kommer alltid fra Google Play, i lokal valuta. | Appen viser Play-prisen, og riktig antall lumen per pakke. |
| P9.7 | Intern test med ekte kjøp. Forventet tildeling: bekreftet kjøp én, kansellert ingen, betaling venter ingen før bekreftelse, samme kjøp rapportert på nytt ingen ekstra, bekreftet kjøp etter gjenoppretting én totalt, feilet betaling ingen. Refusjon endrer ikke opptjente lumen (T6.9). | Alle tilfeller gir forventet tildeling. Feil rettes som feilrettinger. |
| P9.8 | Lukket test med de som allerede har prøvd spillet, med diagnoseeksport (T0.2). | Ingen kritiske feil åpne. Ytelsesmål oppfylt. |
| P9.9 | Produksjonsutgivelse. | Eiers endelige godkjenning. |

## 6. Utenfor denne planen

Tas bare når et konkret behov oppstår, etter R3:
- Uttrekk av større legacy-domener og felles spillmotor for alle familier.
- Én felles Three.js i stedet for to kopier.
- Typesikkerhet rundt legacy-grensen.
- Nye familier, nye brett utover T5.4 og nye kosmetiske varer.
- Navngivning av lydfiler (tas helt til slutt, etter eiers ønske).

## 7. Leveranseplan (revidert 28.12.2026)

Gjelder fase 5–9. Alle tidligere krav og beslutninger står ved lag. Bare leveransefrekvensen er endret.

**Mål:** tre planlagte APK-leveranser og én reserve frem til teknisk produksjonsgodkjenning. Et planleggingsmål, ikke et tak hvis kritiske feil dukker opp. Bygg 242 er fysisk referanse til fase 5 er ferdig, forutsatt at regresjonstesten består.

**Arbeidsmåte**
- Ingen APK etter hver deloppgave. Kode, målrettede tester og dokumentasjon fortløpende, relaterte endringer samles.
- Produktavklaringer og analyser før implementering. Arbeidet stopper ikke for mindre avklaringer innenfor allerede godkjente beslutninger.
- Ikke-kritiske feilrettinger samles til neste planlagte APK.
- Fullstendige testkjøringer som CI gjør, gjentas ikke lokalt.
- Eksisterende kvalitetskontroller svekkes, fjernes eller omgås aldri.

**CI-kjøretyper** (docs/ci.md): utvikling (kode, typesjekk, enhetstester, bygg), full validering (alle obligatoriske tester og brettkontrollen, ingen Android-pakke) og APK (full validering og APK fra samme commit, publiseres bare når alt er grønt). Brettkontrollen kan gjenbrukes når fingeravtrykket av alle inndata er uendret. En utgivelseskandidat verifiserer alltid hele banken på nytt.

| Leveranse | Innhold | Godkjenningspunkt |
|---|---|---|
| 1 | Fase 5 komplett: 5A analyse (ingen vekter før eier har godkjent modellen), 5B progresjon, 5C økonomi (ingen prisendring uten egen godkjenning), 5D første spilløkt | Full CI, dokumenterte resultater, én APK, målrettet S24-test |
| 2 | Fase 6 og 7 som separate arbeidsområder, én fysisk leveranse: 6A betaling, 6B reklame (etter B8), 7A ytelse og stabilitet, 7B brukeropplevelse og tilgjengelighet | Én APK, full fysisk regresjon, betaling og reklame med testmekanismer, ytelsesmåling, seks referansebilder mot fase 0, én samlet avviksliste |
| 3 | Teknisk utgivelseskandidat med funksjonsfrys: ingen nye familier, kosmetiske produkter, mekanikker, arkitekturprosjekter eller større designendringer | Kriteriene under |
| 4 | Reserve, bare hvis leveranse 3 avdekker feil som må rettes. Behov for flere APK-er begrunnes konkret | Som leveranse 3 |

**Teknisk produksjonsgodkjenning (leveranse 3):** ingen åpne kritiske feil, ingen kjente feil med datatap, dobbeltutbetaling eller progresjonslås. Alle brett har nøyaktig én løsning og tilfredsstiller B3, uten duplikater, symmetribrudd eller ulovlige unntak. Ytelse, visuell kvalitet og fysisk regresjon er godkjent, og alle obligatoriske krav i fase 0–7 er oppfylt. Rapporteres som teknisk utgivelseskandidat, ikke som ferdig kommersiell utgivelse.

**Fase 8 og 9** gjennomføres etter teknisk godkjenning og kommer i tillegg til de tre APK-leveransene. AAB lages bare når Play-testing og utgivelse krever det. Ingen merge til main eller produksjonspublisering uten uttrykkelig godkjenning.

**Omfangskontroll.** Nye forslag klassifiseres: P0 kritisk, rettes umiddelbart. P1 produksjonsblokkerende, rettes før lansering. P2 viktig forbedring, samles der det passer, ellers utsatt. P3 videreutvikling, til veikartet etter lansering.

## 8. Produksjonsfrys (28.12.2026)

Eier har vedtatt funksjonsfrys og en samlet produksjonskandidat. Det betyr ingen nye brett, familier, mekanikker, kosmetiske produkter, modeller, designkonsepter eller utviklingsverktøy. Leveranseplanen i kapittel 7 erstattes av denne:

- Leveranse 1 er samlet produksjonskandidat med fase 5, betaling, reklame og nødvendige rettinger. Den får full CI og én APK.
- Leveranse 2 lages bare hvis produksjonsblokkerende feil må reverifiseres fysisk.
- Signert AAB og intern test i Play kommer deretter.

Eier har organisasjonskonto i Play Console, så kravet om lukket test med 12 testere gjelder ikke.

**Gjennomført under frysen**
- T6.1–T6.8: native kjøpsjournal før forbruk, full kjøpstoken som nøkkel (eldre nøkler godtas, så ingenting betales to ganger), én kø for alle kjøpssvar, tilstander, avstemming ved oppstart og ved retur, teksten «Kontrollerer kjøpet» og synlig feil når butikken ikke kan hentes. T6.7 er dekket av den faste oppstartsrekkefølgen fra T2.9.
- 6B: AdMob og UMP. Frivillig reklame gir dobbel lumen, et gratis hint eller nye liv i Mester. Reklame mellom brett vises bare etter resultatarket og aldri i Dagens, Arkiv eller Mester. Grensene ligger i config.json under ads: ingen reklame før 10 aktive minutter i økten, minst 5 minutter og 5 brett mellom visninger, og en bryter som slår den av. Reklamefjerning er et engangskjøp (remove_ads) som bekreftes, ikke forbrukes, og som gjenopprettes fra Play. Samtykkeskjema og første reklameforespørsel kommer først etter tre løste brett, så introduksjonen er fri for begge. Personvernvalg ligger i Innstillinger. Personvernsiden er oppdatert.
- T5.8: teknikkrekkefølgen er sjekket mot brettmålingene. Ingen teknikk står i veien for progresjon. Seks steder hopper over et nivå i rekkefølgen, men alle er løsbare med teknikker spilleren har møtt i andre familier.
- T7.5: ingen synkrone forespørsler i bygget (verifisert).

**Rettet etter gjennomgang 28.12.2026**
- Et kjøp som er bokført under en nøkkel fra før T6.2, journalføres nå under samme nøkkel. Gjenopprettingen kan dermed aldri kreditere det på nytt.
- Samtykke (UMP) avklares før AdMob startes. Trekker spilleren samtykket i personvernvalgene, tilbys ingen reklame lenger.
- Kjøpsjournalen skrives av den native pluginen med AtomicFile. Den skriver en ny fil, synker den til disk (fsync) og bytter først da ut den gamle.

**Produktbeslutninger 28.12.2026**
- Reklamefjerning har foreløpig norsk pris 99 kr, som settes i Play Console.
- Dobbel lumen mot reklame beholdes med dagens grenser.
- Gratis hint mot reklame har samme medaljekonsekvens som et kjøpt hint, fordi det går gjennom samme hintfunksjon.
- Ekstra liv mot reklame i Mesterprøve er slått av ved lansering (ads.rewarded.masterLives = false).
- Manuell kompensasjon utsettes. Kontaktmuligheten beholdes.

**Utsatt til versjon 1.1 eller senere**
- T5.3 veiledende grenser (minste økning over tre kapitler, spredning) og de seks hoppene i T5.8.
- T5.9 justering av økonomien. E1.3 beholdes til reelle spillerdata finnes.
- T6.10 supportkode for manuell kompensasjon. T6.11 dokumenteres som kjent begrensning uten løfte om kompensasjon.
- T7.9 nye tilgjengelighetsfunksjoner (alternativ regionmarkering). Bare problemer som hindrer grunnleggende bruk, rettes nå.
- T7.11 full språkgjennomgang. Bare feil som påvirker forståelse eller funksjon, rettes nå.
- T7.13 polling hvert 250 ms i to legacy-moduler (ingen målt praktisk konsekvens).
- T7.14 innhold for Dagens To lys etter dag 365. Rotasjonen varer til desember 2027.
- Generell opprydding, arkitekturharmonisering og kosmetisk finsliping.

**Gjenstår før leveranse 1:** full CI og én APK.

**Gjenstår før Play:**
- Navn og app-ID (B5).
- Opplastingsnøkkel (B6).
- Ekte AdMob-ID-er (app.config.json) og kontaktadresse.
- Produktene lumen_small, lumen_medium, lumen_large og remove_ads i Play Console.
- Butikktekster og datasikkerhetsskjema.
- Intern test med ekte kjøp og reklame.

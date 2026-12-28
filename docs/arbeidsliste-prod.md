# Arbeidsliste til produksjon

Status 28.12.2026, etter fase 5B. Grunnlaget er kravspesifikasjonen (fase 5–9), koden slik den står i dag, og Google Plays krav til nye utviklerkontoer.

Tidsanslagene gjelder min arbeidstid, inkludert tester og CI. De er anslag, ikke løfter. Jeg melder fra med en gang hvis et punkt går mer enn 50 % over.

## Det viktigste funnet: Play krever 14 dager lukket test

En personlig Play-utviklerkonto opprettet etter 13.11.2023 må kjøre en lukket test før appen kan publiseres. Testen krever minst 12 testere, og de må ha vært påmeldt sammenhengende i 14 dager. Dette er den lengste enkeltposten frem mot lansering, og den kan ikke kortes ned med arbeid.

Det får tre følger for planen:

1. **Den lukkede testen må starte så tidlig som mulig.** Det betyr ved leveranse 2, ikke etter at alt annet er ferdig. Resten av arbeidet gjøres mens testen pågår.
2. **Navn og app-ID må bestemmes før første opplasting.** App-ID kan aldri endres etterpå. Fase 8 (navn) må derfor flyttes frem og gjøres parallelt med fase 6–7, ikke etter.
3. **Du trenger 12 testere.** Alternativene er venner og familie, en testerbørs (gjensidig testing), eller en betalt testtjeneste. En organisasjonskonto er unntatt kravet, men krever D-U-N-S-nummer og verifisering.

Hvis kontoen din er en organisasjonskonto, eller en personlig konto fra før 13.11.2023, faller kravet bort.

## Samlet arbeidsliste

### A. Fullfør fase 5 (leveranse 1)

| # | Oppgave | Hvordan | Anslag |
|---|---|---|---|
| A1 | 5C kjøpekraft (T5.9) | Simuleringen er ferdig (docs/economy/kjopekraft-T59.md). Rapporten legges inn med en vurdering mot designmålene. Ingen prisendring. | 10 min |
| A2 | 5D teknikkintroduksjon (T5.8) | Modell v1 viser høyeste teknikk per brett. Jeg kjører et skript som sjekker at ingen teknikk kreves før et brett har introdusert den. Avvik rettes ved å bytte rekkefølge innenfor 5D-fullmakten. | 30 min |
| A3 | APK leveranse 1 | `[apk]` i CI | 15 min |

### B. Beslutninger du må ta (samlet, helst nå)

| # | Beslutning | Hvorfor nå |
|---|---|---|
| B5 | Spillnavn (og eventuelt valutanavn) | App-ID låses ved første opplasting |
| B6 | Ja til opplastingsnøkkel som GitHub-hemmelighet | Nødvendig for signert AAB til lukket test |
| B7 | Tapt kjøp når både telefon og sikkerhetskopi er tapt: manuell kompensasjon eller ingen | Avgjør T6.10 og T6.11 |
| B8b | Pris på reklamefjerning og antall lumen per frivillig reklame | Kan settes i config senere, men økonomisimuleringen trenger et utgangspunkt |
| K1 | Kontotype i Play Console (personlig eller organisasjon, og opprettelsesdato) | Avgjør om kravet om 14 dagers test gjelder |
| K2 | AdMob-konto | Ekte reklame-ID-er. Til da brukes Googles test-ID-er |
| K3 | Ekte kontaktadresse (P9.3) | Personvernside og butikkside |

### C. Fase 6A betaling

Grunnlaget finnes: native Play-plugin, kjøp bokføres før forbruk, og en duplikatnøkkel.

| # | Oppgave | Hvordan | Anslag |
|---|---|---|---|
| C1 | T6.1 native kjøpsjournal | Plugin skriver journalen til en fil og kaller fsync før consume | 45 min |
| C2 | T6.2 full purchaseToken | Fjern `slice(0,48)`, og migrer eksisterende nøkler | 15 min |
| C3 | T6.3 én vei for kjøpssvar | Kjøpssvar og lytter går gjennom én kø | 20 min |
| C4 | T6.4 tilstander | Tilstandsmaskin med én test per tilstand | 45 min |
| C5 | T6.5 avstemming | Ved oppstart og ved `resume` | 20 min |
| C6 | T6.6–T6.8 tekster, lås og feilvisning | Tekst og tester | 30 min |
| C7 | T6.9–T6.11 policy og supporttekst | Avhenger av B7 | 15 min |

Sum C: ca. 3 timer.

### D. Fase 6B reklame

| # | Oppgave | Hvordan | Anslag |
|---|---|---|---|
| D1 | Samlet 6B-forslag til godkjenning | Ett dokument som dekker plassering, frekvens, belønning, offline, samtykke og dobbeltbetaling | 30 min |
| D2 | AdMob og UMP | Capacitor-plugin. Test-ID-er i testbygg | 1,5 t |
| D3 | Frekvensregler og belønning | Konfigurerbart. Belønning bokføres med én nøkkel per visning. Tester | 1,5 t |
| D4 | Personvernside og datasikkerhetsskjema | Tekst | 20 min |

Sum D: ca. 4 timer, og D2–D4 starter etter godkjent D1.

### E. Fase 7A ytelse og stabilitet

| # | Oppgave | Hvordan | Anslag |
|---|---|---|---|
| E1 | T7.3 WebGL-tap | contextLoss.ts finnes. Sjekk at alle tre canvas er dekket, og test med tvunget tap | 30 min |
| E2 | T7.4 og T7.13 | Ingen tegning i bakgrunnen. Lyttertest over 100 skjermbytter. Polling av lumenBalance erstattes med hendelser | 1,5 t |
| E3 | T7.5 synkron forespørsel | Verifiser og lag en CI-sjekk | 10 min |
| E4 | T7.8 feillogg | Utvid diagnoseeksporten | 30 min |
| E5 | T7.2 ytelse | Du måler på S24 med diagnoseskjermen | din tid |

Sum E: ca. 3 timer.

### F. Fase 7B brukeropplevelse

| # | Oppgave | Hvordan | Anslag |
|---|---|---|---|
| F1 | T7.6 identitet | Skriptet android:identity, og søk som bekrefter at navnet ikke er hardkodet (16 kildefiler må sjekkes) | 45 min |
| F2 | T7.9 tilgjengelighet | Mønster for fargesvake, stor skrift, 44 dp, redusert bevegelse | 2 t |
| F3 | T7.11 språk | Gjennomgang av norsk og engelsk, og splitAction erstattes | 1,5 t |
| F4 | T7.12 tilbake og dialoger | Test over alle familier | 1 t |
| F5 | T7.14 Dagens To lys etter dag 365 | Plan og eventuelt rotasjonsregel | 30 min |
| F6 | T7.10 og T7.15 | Du godkjenner palett og seks bilder på telefonen | din tid |

Sum F: ca. 6 timer.

### G. Fase 8 navn (parallelt med C–F)

| # | Oppgave | Anslag |
|---|---|---|
| G1 | Kandidatliste og sjekk i butikker, varemerkeregistre og domener | 1,5 t |
| G2 | Navnet settes i app.config.json | 10 min |

Du må selv søke i Play-butikken.

### H. Fase 9 Play

| # | Oppgave | Anslag |
|---|---|---|
| H1 | App-ID, signering og AAB (etter B5 og B6) | 45 min |
| H2 | Butikktekster på norsk og engelsk, og skjermbilder fra ekte bygg | 1,5 t |
| H3 | Produkter i Play Console, intern test med ekte kjøp, lukket test i 14 dager | din tid, pluss 14 dager kalender |

## Leveranser

| Leveranse | Innhold | APK-er |
|---|---|---|
| 1 | Fase 5 (A1–A3) | 1 |
| 2 | Fase 6, fase 7, navn og signering. **Den lukkede testen starter her** | 1 AAB og 1 APK fra samme commit |
| 3 | Rettinger fra lukket test, utgivelseskandidat | 1 |

## Samlet anslag

Min arbeidstid: **ca. 20–25 timer** over leveranse 1–3, fordelt omtrent slik:

| Del | Anslag |
|---|---|
| A (fase 5) | under 1 time |
| C og D (fase 6) | 7 timer |
| E og F (fase 7) | 9 timer |
| G og H (navn og Play) | 4 timer |
| CI, APK og rettinger | 2–3 timer |

Kalendertid: bestemmes av den lukkede testen (14 dager) og av når du tar beslutningene i B.

## Effektivisering uten tap av kvalitet

1. **Hurtigfil i CI.** Endringer som ikke rører brett, lagring eller betaling, kjører bare sjekker og APK-bygg, ca. 8 minutter. Full validering kjøres når slike filer endres, og alltid for utgivelseskandidaten. CI avgjør dette selv ut fra hvilke filer som er endret, ikke ut fra commit-meldingen. Da kan ingen hoppe over valideringen ved en feil.
2. **Sjekk der feilen oppstår.** Nye brett valideres enkeltvis i det øyeblikket de lages. Lagrings- og betalingskode får enhetstest før noe annet kjøres. Det var dette som kostet tid i 5B.
3. **Beslutninger samles.** Alt i B besvares i én runde, så arbeidet ikke stopper underveis.
4. **Parallelle spor.** Navn og Play-oppsett går mens jeg koder fase 6–7. Den lukkede testen går mens leveranse 3 gjøres.
5. **Ingen APK uten innhold du skal teste.** Fortsatt tre leveranser.

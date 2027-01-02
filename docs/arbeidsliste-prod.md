# Arbeidsliste til produksjon

Status 28.12.2026, etter fase 5B. Grunnlaget er kravspesifikasjonen (fase 5–9), koden slik den står i dag, og Google Plays krav til nye utviklerkontoer.

Tidsanslagene gjelder min arbeidstid, inkludert tester og CI. De er anslag, ikke løfter. Jeg melder fra med en gang hvis et punkt går mer enn 50 % over.

## Play-krav

Eier har organisasjonskonto (bekreftet 28.12.2026). Kravet om lukket test med 12 testere i 14 dager gjelder derfor ikke. Intern test med ekte kjøp (P9.7) kjøres fortsatt før produksjon. Navn og app-ID må være bestemt før første opplasting, fordi app-ID aldri kan endres etterpå.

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
| B6 | Ja til opplastingsnøkkel som GitHub-hemmelighet | Nødvendig for signert AAB til intern test |
| B7 | Tapt kjøp når både telefon og sikkerhetskopi er tapt: manuell kompensasjon eller ingen | Avgjør T6.10 og T6.11 |
| B8b | Pris på reklamefjerning og antall lumen per frivillig reklame | Kan settes i config senere, men økonomisimuleringen trenger et utgangspunkt |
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

#### F7. Trykkrespons: glassbølge og vibrasjon (visuelt godkjent 29.12.2026, venter på sluttverifisering)

Låst: nåværende optiske profil, fargeskjær, demping og eksisterende glassmaterialer. Styrke og varighet justert 29.12.2026 etter test på S24: 75 % av 15 % løft (med lysbøyning og farge i samme forhold) og 350 ms i stedet for 450. Begge kan stilles i målevisningen (50/75/100 %, 300/350/450 ms). Kode: `src/game/glassWave.ts`, steg 31 og 32 i `scripts/legacy/optimize.mjs`. Inngår i neste samlede APK, ikke i et eget bygg.

Kontrolleres i Android-appen på S24:

- [ ] De fem vibrasjonsprofilene (`src/game/tactile.ts`) kjennes presise og forskjellige, og ikke som varsler: tenning, slokking, ugyldig, fullført side, fullført brett. Kalibreres på S24
- [ ] Én handling gir én vibrasjon (fullført brett slår side, side slår ugyldig, ugyldig slår tenning)
- [ ] Raske trykk gir ingen overlappende vibrasjon
- [ ] Vibrasjonen virker med lyden av, og følger telefonens innstilling for berøringsvibrasjon
- [ ] Bølgen virker på alle geometrifamilier (flate, form, sylinder, kube, kule, lanterne)
- [ ] Den svarte trekanten kommer ikke igjen
- [ ] Raske trykk gir ingen grafiske feil
- [ ] Ytelsen er ikke merkbart lavere enn i fase 0
- [ ] Bølge og vibrasjon kan slås av hver for seg i Innstillinger: «Vibrasjon» og «Glassbølge» (bølgen er også av med «Reduser bevegelse»)
- [ ] Kalibrering i den skjulte målevisningen (langt trykk på versjonslinjen under Profil, Om og kontakt): rytme og styrke per profil, «Prøv», lagres på telefonen
- [ ] Hele testsuiten er grønn i CI

#### F8. Strøm og varme (ferdig 29.12.2026, steg 34–36)

Faste produksjonsverdier: høyst 60 bilder/s, 0 nye bilder av et stillestående brett, atmosfære høyst 15 bilder/s under spilling og 30 i menyer, ingen selvrotasjon under spilling, dagens automatiske oppløsning, glassbølge 75 % / 350 ms, alle fem vibrasjonsprofiler. Målevisningen kan fortsatt endre dem på telefonen.

Verifisert automatisk i `tests/browser/power.spec.ts`, med alle WebGL-tegnekall talt per lerret (brett, atmosfære, geometrimotoren og dens himmel):

- [x] Stillestående brett tegnes ikke på nytt, i alle brettfamilier, og rosett og torus
- [x] Et trykk tegner til animasjonene er ferdige, og så hviler brettet
- [x] En avbrutt glassbølge (nytt brett midt i bølgen) etterlater ingenting som kjører
- [x] En fullført side holder ikke brettet aktivt etter overgangen
- [x] Brettbytter samler ikke opp geometri, teksturer eller bildeløkker
- [x] Ingenting tegnes når appen er skjult, og et trykk tegner igjen etterpå
- [x] Atmosfæren bak geometribrettene hviler; deres egen himmel høyst 15 bilder/s

Utenfor omfang (vedtatt): temperatur- og batterimåling som krav, temperaturstyrt kvalitet, manuelle A/B-tester, ombygging av platesystemet.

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
| H3 | Produkter i Play Console og intern test med ekte kjøp | din tid |

## Leveranser

| Leveranse | Innhold | APK-er |
|---|---|---|
| 1 | Fase 5 (A1–A3) | 1 |
| 2 | Fase 6, fase 7, navn og signering | 1 APK, og AAB til intern test fra samme commit |
| 3 | Rettinger fra intern test, utgivelseskandidat og produksjon | 1 |

## Samlet anslag

Min arbeidstid: **ca. 20–25 timer** over leveranse 1–3, fordelt omtrent slik:

| Del | Anslag |
|---|---|
| A (fase 5) | under 1 time |
| C og D (fase 6) | 7 timer |
| E og F (fase 7) | 9 timer |
| G og H (navn og Play) | 4 timer |
| CI, APK og rettinger | 2–3 timer |

Kalendertid: bestemmes av arbeidet og av når du tar beslutningene i B. Det er ingen ventetid fra Play utover vanlig gjennomgang av appen.

## Effektivisering uten tap av kvalitet

1. **Hurtigfil i CI.** Endringer som ikke rører brett, lagring eller betaling, kjører bare sjekker og APK-bygg, ca. 8 minutter. Full validering kjøres når slike filer endres, og alltid for utgivelseskandidaten. CI avgjør dette selv ut fra hvilke filer som er endret, ikke ut fra commit-meldingen. Da kan ingen hoppe over valideringen ved en feil.
2. **Sjekk der feilen oppstår.** Nye brett valideres enkeltvis i det øyeblikket de lages. Lagrings- og betalingskode får enhetstest før noe annet kjøres. Det var dette som kostet tid i 5B.
3. **Beslutninger samles.** Alt i B besvares i én runde, så arbeidet ikke stopper underveis.
4. **Parallelle spor.** Navn og Play-oppsett går mens jeg koder fase 6–7.
5. **Ingen APK uten innhold du skal teste.** Fortsatt tre leveranser.

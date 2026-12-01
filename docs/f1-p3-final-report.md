# Glasslight F1/P3 – Teknisk sluttrapport etter korrigeringsrunde R01–R10

Referansepunkt: commit `a593ff551cb40d269363c69cf9445f8175dd718e` på `f1/p3-foundation` (PR #7, kladd). Én samlet verifiseringskjøring er gjort på akkurat denne committen. Senere commits endrer kun dokumentasjon.

## Verifiseringskjøring (alle steg exit 0)
verify:creative · npm audit (0 sårbarheter) · syntaks (58 filer) · typecheck · 451 enhetstester (23 filer) · bygg (hovedspill + 4 P3-varianter) · budsjetter · 18 nettlesertester (programvare-GL/SwiftShader, `--forbid-only`). CI på a593ff5: grønn. Nettlesertestene ble kjørt lokalt med midlertidig Playwright-konfig (annen Chromium-sti), mot dev- og preview-server.

## Status per R01–R10
| Krav | Status |
|---|---|
| R01 3D-lanterne som primær flate, kompakt UI, uten vertikal scroll, tastatur/alternativ visning | Implementert og testet (scrollHeight = innerHeight, touch-mål ≥ 44 px, tastaturspill, rutenettskuff). Ikke testet på fysisk enhet. |
| R02 Forankring i verdensrom, dybde, parallakse, én WebGL-kontekst | Implementert (lag på ulik dybde, kamerasvai). Ikke vurdert av menneske. |
| R03 Differensierte Discover/Focus/Celebrate | Delvis: kamerahøyder og Celebrate-ramme finnes; ikke separat verifisert utover skjermbilder. |
| R04 Glass/metall/frost/refleksjon/regionkanter/lokale projeksjoner, permanent gjenreisning i miljøet | Implementert prosedyralt (miljøkart, bump, glød). Kunstnerisk kvalitet ikke godkjent. |
| R05 Kontekstuell første handling, Q05 relasjon som én kobling med avtagende veiledning, Q06 uten veiledning | Implementert og enhetstestet; nettlesertest viser relasjonsbue i Q05 og ingen i Q06. Spillerforståelse er ikke målt. |
| R06 Ingen løsningsoppslag, løste Q01–Q03-flater på monteringen | Implementert (flater tegnes fra spillerens egne lagrede celler; ingen lagret løsning i hint). |
| R07 Fem differensierte belønningsnivåer, Q03/Q06 som milepæler | ÅPEN. Milepælsatferd (dreining, utzoom) er lagt inn, men ikke egen verifisert. |
| R08 WebAudio-kontroll (respons, miks, variasjon, samtidighet, loop, pause, innstillinger) | ÅPEN. Eksisterende automatiske lydtester er grønne; ingen auditiv kvalitetskontroll. |
| R09 Q06 avsluttes naturlig med synlig neste mål | ÅPEN. Tekst og utzoom finnes; ikke godkjent kreativt. |
| R10 `board_ready` = faktisk tilgjengelig flate; G1-hendelser, Master isolert, raycast, touch-mål, redusert bevegelse, lagring, alle varianter | Delvis verifisert: `board_ready` etter tegnet scene, Master isolert, raycast, touch-mål, alle fire varianter, offline. Aktiv tid/avbrudd/frivillig fortsettelse er ikke målt med ekte spillere. |

## Leveranser
- Ordinær utgave: `build/Glasslight-P3-ordinary-ogg.html` (4,00 MB) og `-aac.html` (4,14 MB).
- Master Edition: `build/Glasslight-P3-Master-ogg.html` og `-aac.html` (isolert, ingen spillerlagring/metrikk).
- Sjekksummer: `SHA256SUMS.txt`. Skjermbilder: `screenshots/` (Q01–Q06 390×844, Q05 360×800, Q05 hint 3, gjenreist gate; tatt i programvare-GL).
- Verifiseringslogger: `verification/` (én logg per steg + `summary.txt`).

## Gjenværende avhengigheter
Tekniske: fysisk enhetsvalidering (K-22) og ytelsesmåling; auditiv kvalitetskontroll; R07–R09 uverifisert; spillerdata for G1 (12 nye spillere). Kreative: endelig kunstnerisk retning (prosedyralt glass og miljø er teknisk plassholder og skal ikke regnes som representativ kunst), kreativ godkjenning av Q06-avslutning og milepæler, endelig lydretning. Ingen ytterligere ressursproduksjon er gjort eller planlagt før retningen er godkjent.

G1 er ikke bestått. Ingen merge til main. Ingen F2.

# Veien til Play Store

Det som er gjort i repoet, og det som gjenstår for deg. Det meste kan gjøres fra telefonen i nettleseren (Play Console og GitHub fungerer i mobilnettleseren, gjerne i «skrivebordsvisning»).

## Ferdig i repoet

- Android-app (Capacitor 9, mål-API 37) med tilbakeknapp, stående format, lagring når appen lukkes, delingsmeny for sikkerhetskopi og resultatbilder
- Google Play Billing for lumenpakkene (`lumen_small`, `lumen_medium`, `lumen_large`)
- CI bygger AAB (til Play) og en test-APK ved hver pull request
- Personvernside i `site/privacy/`, publiseres med GitHub Pages
- Butikktekster, svar på appinnhold og forslag til produkter i `docs/play/`
- Midlertidig ikon, funksjonsgrafikk og skjermbildeutkast i `docs/play/graphics/`

## Gjenstår, i denne rekkefølgen

### 1. Bestem navn og app-ID (telefon)
App-ID-en kan aldri endres etter første opplasting. Sett `appId`, `appName`, `developer` og `contactEmail` i `app.config.json` (kan redigeres direkte på github.com). Byt også e-postadressen i `site/privacy/index.html`. Så lenge app-ID-en begynner med `com.example`, avviser Play opplastingen, så ingenting kan gå ut ved et uhell.

### 2. Opplastingsnøkkel i GitHub (telefon)
Nøkkelen som signerer opplastingene. Legg den inn som fire hemmeligheter under **Settings > Secrets and variables > Actions**: `GL_KEYSTORE_B64`, `GL_KEYSTORE_PASSWORD`, `GL_KEY_ALIAS`, `GL_KEY_PASSWORD`. Ta vare på nøkkelfila et trygt sted i tillegg. Mister du den, kan Google tilbakestille opplastingsnøkkelen, men det tar noen dager.

### 3. Slå på GitHub Pages (telefon)
**Settings > Pages > Source: GitHub Actions.** Da publiseres personvernsiden på `https://martibal.github.io/glasslight/privacy/` neste gang `main` endres.

### 4. Opprett appen i Play Console (telefon)
Opprett app, velg Spill, Gratis. Fyll ut **Appinnhold** etter `docs/play/app-content.md`, og butikksiden etter `docs/play/store-listing.md`. Last opp ikon, funksjonsgrafikk og minst to skjermbilder.

### 5. Første opplasting (telefon)
Last ned `glasslight-aab-<nr>` fra siste CI-kjøring (Actions > kjøringen > Artifacts), pakk ut, og last opp AAB-fila til **Test og publisering > Intern testing**. Ved første opplasting velger du **Play App Signing** (Google holder signeringsnøkkelen).

### 6. Produkter (telefon)
Når en AAB med Billing er lastet opp, kan du opprette de tre produktene under **Monetarisering > Produkter > Appprodukter** (se tabellen i `app-content.md`). Legg til deg selv som lisenstester under **Innstillinger > Lisenstesting**, så blir testkjøp gratis.

### 7. Test på S24 (telefon)
Installer fra intern testing-lenken. Sjekk: oppstartstid, lyd, haptikk, tilbakegest, kjøp av en lumenpakke, eksport av sikkerhetskopi, at fremgangen er der etter at appen er lukket. Ta skjermbilder rett fra telefonen til butikksiden.

### 8. Produksjon (telefon)
Fremhev bygget fra intern testing til produksjon og send til gjennomgang.

## Krever PC

Ingenting av det over krever PC. PC trengs bare hvis du vil:

- feilsøke appen med Android Studio eller `chrome://inspect` (krever et debug-bygg med `webContentsDebuggingEnabled`)
- bygge AAB lokalt i stedet for i CI (`npm run android`, så `cd android && ./gradlew bundleRelease`)
- lage endelig ikon og grafikk i et tegneprogram

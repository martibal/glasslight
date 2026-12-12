# P3-8 – Sjekkpunkt 01: ARBEIDSKOPI – IKKE GODKJENT

Baseline: størrelsesprogresjon R2, produksjons-HTML. SHA256 2687d08dfe3d91a31743f7db3680bc1f15f5737fa5f9c383eb84cfa32ffa28d1. Kandidaten må fremdeles godkjennes av produkteier/QA før Android-release.

## Faktisk utført
- Reproduserbar lokal ressursgenerator. Bilder, fonter, SVG, JS og Opus skilles ut; JSON-språkdata i DOM beholdes som data (ikke binær base64).
- 91 binære data-URI-er, 32 Ogg/Opus-payloads, én SVG-data-URI og 15 JS-skript. 139 ressursforekomster; 140 filer inkl. index.html.
- 2 tekniske PNG-bilder konvertert til lossless WebP og verifisert identisk i dekodet RGBA.
- Audio bruker lokal URL, sampledekoding via lokal fetch; fjerner eksplisitt oppstartsvarming av samplebanken. Ingen påstand om full lazy loading av alle bilder eller brettdata.
- 15/15 JavaScript-syntakskontroller; 32/32 Ogg-filer identifisert som Opus med ffprobe.
- Generert webtre 75 972 425 byte. Største fil 31 019 500 byte. Ingen fil >= 50 MB.
- Capacitor 8 prosjektkonfigurasjon og avhengighetsutkast. Versjoner ikke låst eller installert; appId com.glasslight.game er foreløpig og skal ikke brukes ved registrering/signering uten godkjenning.

## Ikke verifisert / ikke ferdig
- Ingen faktisk Android-plattform generert, ikke bygget APK/AAB. Android SDK, sdkmanager og Gradle mangler i miljøet; npm-tilgang ikke bekreftet. Ingen nettleser-/WebView-kjøring av den utskilte versjonen.
- Native plugins er oppført, men ikke integrert. Ikke validert manifest (INTERNET skal fjernes fra endelig sammenslått manifest), portrett, Auto Backup, mørk statusbar/insets, logo/splash, appikon, lydløs, bakgrunn/forgrunn, import via filvelger.
- Oppstart <2 s og visuell regresjon ikke målt. Eksisterende store JS- og brettdatasett er fortsatt eager ved oppstart.
- Preferences krever særskilt design: nåværende P3-6-lagringskjerne er synkron og transaksjonell, mens Preferences er asynkron. Ikke bytt til en ubekreftet asynkron speilkopi. Migrer same-origin localStorage til verifisert native lagring uten å endre revisjon/kontrollsum; tidligere content://-profiler må importeres fra sikkerhetskopi dersom origin ikke kan leses. Test avbrutt commit, gjenoppretting og atomisk import før godkjenning.
- THIRD_PARTY_NOTICES må kompletteres med faktiske lisenser for biblioteker, skrifter, bilder og lyd. Ingen oppdiktede lisensopplysninger.
- Ingen signeringsnøkkel er generert. Signerings-ID, nøkkelbackup og tilgangsmodell må avklares før release.

## Sjekkpunktets avgrensning
Generator, konfigurasjon, manifest og rålogger er inkludert. Generert www-tre er ikke distribuert her; det rekonstrueres fra brukerens egne baselinefiler. Dette inkluderer brukerens eksisterende skrifter, som ikke distribueres som separate fontfiler. Begge HTML-baselinene er levert i det separate størrelsesprogresjonssjekkpunktet.

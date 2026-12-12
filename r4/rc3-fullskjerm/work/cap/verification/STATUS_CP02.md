# P3-8 — Sjekkpunkt 02
**ARBEIDSKOPI – Ikke godkjent Android-release**

Størrelsesprogresjon R2 er godkjent av produkteier og ekstern QA. Sistebrettjustering: alle 8 familier ender i de to største trinnene. 2 ekstra småbrett flyttet til eksisterende Daglig/Arkiv, 1 382 kapittelbrett/141 kapitler, 358 arkiv-eksklusive + 60 pakkebrett, totalt 1 800. Ingen ny A4-avvik; de fem godkjente består. 330 migrerings-/økonomikomponenttester, 32 400 belønningssammenligninger. Standalone HTML-produksjon/test leveres separat med kontrollsum i `verification/progression/progression_final.json`. Begge opprinnelige R2 HTML-filer er bevart uendret.

## Implementert i kildekoden
- www generert fra justert produksjons-HTML: 138 filer, 76 073 031 byte, 440 969 byte index.html, 31 062 870 byte største JS. 15 eksterne JS-skript, 32 Opus-lyder og lokale bilder. Innebygde fonter beholdt (ingen standalone fontfiler). Lyd-URL-er laster lokalt, oppstartsvarming delvis fjernet. Store brettdatasett og enkelte sample-warmups er fortsatt eager; full lazy loading og <2 s er åpne.
- Capacitor 8.0.0 direkte avhengigheter (Node 22/JDK 21/API 36). Android-plattform genereres av CLI i CI; reproduserbart overlay med manifest, offline, portrett, backup av, mørk statuslinje/insets og foreløpig appikon/splash.
- Native synkron lagringsadapter: egne AtomicFile-slots i Android no-backup, seed fra samme origin med verifikasjon, ingen browser-fallback. Valgt i stedet for async Capacitor Preferences for å bevare P3-6s synkrone commit-grense. Ikke påstått native durabilitetstest. Native export SAF, HTML-file-picker import, hardware Back via App, haptikk via Haptics, native ringer/lydlivssyklus.
- Manuell GitHub Actions med usignert build-jobb og separat sign-jobb; fire GitHub Secrets bare i signeringssteget. APK og AAB, fingeravtrykk og SHA256-verifikasjon; ingen auto-upload til Play. AppID `com.glasslight.game` er foreløpig; må bekreftes før signering/registrering. Actions bruker major-versjoner (ikke immutable SHA).

## Verifisert her
- Begge standalone HTML: alle inline-script-syntakskontroller; reverserbare endringer mot R2. Alle fem tidligere aksepterte A4-unntak identiske. 330/330 migration/engine tests (Node, simulert lagring). Native store JS-adapter: 6/6 med simulert bro, inkludert avbrutt seed/konflikt og manglende bridge. www: alle 137 manifestressurser, lokale referanser og 15 script-syntakser. Overlay: dry-run på syntetisk Capacitor-mappestruktur med faktiske www-filer, manifest/stiler og native JS-syntaks. Workflow YAML-struktur og shell-syntaks. Se rålogger.

## Ikke verifisert / blokkere
- Npm-register feilet `EAI_AGAIN registry.npmjs.org`; Android SDK/Gradle mangler lokalt. Ingen faktisk cap add/sync, Java/Android-kompilering eller installert APK/AAB her. Ingen package-lock før første skybygg; ta den inn i repoet etterpå. CI genererer den offisielle Android-plattformen, ikke en forhåndsgenerert android/.
- Ingen faktisk browser/WebView-regresjon av oppdelt www, native filvelger/lagring, manifest-merging, signing av Android-binær, FPS, oppstart, minne eller ringer-/back-integrasjon. Testporter i QA.md.
- Foreløpig appikon valgt uten eiergodkjenning; kontaktadresse avventes. Ikke ferdig lisensrevisjon; THIRD_PARTY_NOTICES er foreløpig, faktiske upstream-lisenser samles av CI. Signeringsnøkkel ikke opprettet. Ingen ekte secrets i pakken.

Tillegg: 32/32 faktiske Opus-kodekkontroller bestått. JDK21 `jarsigner` og sertifikatparser er testet på en midlertidig, kunstig ZIP med en kortlivet testnøkkel, ikke på Android-binær. Testnøkkelen er slettet. Native eksport stage-filer ligger privat; kun filnavn overlever Androids aktivitetsstatus, og midlertidige filer slettes etter resultat eller ved senere opprydding. Java-koden er fortsatt ikke kompilert mot SDK.

# Glasslight RC3 – Signaturer (arbeidskopi)

Status: visuell kandidat, ikke godkjent for publisering. Baseline: vedlagte RC3-FX Samlet, ikke RC2. Versjon 1.0.0-rc3 / versionCode 4 som mandatet. Ingen skybygg.

## Endringer
Seks forskjellige romlige tetthetsfelt i felles dybde-, volum-, radial-, glow-, FXAA- og ditheringbane. Ingen felles sfærisk tåke i det nye tetthetsfeltet.
- Original: faktiske regioner samlet i grupper med lik bølgeforsinkelse; lokale regions-ID-er skilt per uavhengig side, delt region samlet globalt, global kube bruker spec.regions. Fra effektstart går sveipet over ca. 1,2 s (1020 ms forsinkelsesspenn + 180 ms ramp), deretter kompakt puls. Preview har referanselanterne med syntetisk fargemønster.
- J01 Lyskatedral: fire vertikale, utvidende søyler og en sentral søyle. Fargede lysflekker fra referansepanelets transmisjonsfarge i preview. I spill er gulvfeltet farget med fire retningsvektede fargegjennomsnitt hentet fra faktisk glass. Det er en tilnærmet projeksjon, ikke presis raytracet kaustikk fra hver rute.
- J02 Safirekko: tre radielt ekspanderende felt i horisontalplanet, forskjøvet i tid. Glimt på referansepaneler og dybdeavhengig glimt på faktisk overflate. Svak bølgende deformasjon av ringfeltet; ingen faktisk brytningsforvrengning av scene/glass eller mekanisk vibrasjon av glasset.
- J03 Prismeblomst: seks roterende, spektralfargede felt og små kaustikknuter. Seks blader er matematisk definert, men ikke alle seks kan skilles visuelt i referansevinkelen. Fortsatt kunstnerisk arbeidsgrunnlag.
- J04 Nordlysslør: avgrenset, hengende gardin over brettet, sideveis bølger. Preview har svake stjerner; separat stjernefelt ikke implementert i spill.
- J07 Solkrone: rask, radiell korona, oppadgående buer, smal horisontal lyskomponent. Referansebildet viser lyskrans og buer; linsestripe og individuelle stråler er fortsatt svake.

## Tidslinjer
Effektstart 250 ms etter siste trekk. Tidsverdier under er aktive effektvinduer, ikke tid før resultatkort. Original, J01, J02, J03, J04, J07 har henholdsvis 1850, 2350, 2200, 2050, 2350, 1400 ms. Valgt topp i stillark: .68,.64,.58,.62,.60,.31 av respektive vindu. Dette er kunstnerisk valgte referansepunkter, ikke målt maksimum i lysstyrke. Redusert bevegelse: statisk signatur ved valgt topp med myk 850 ms inn/uttoning; eksisterende redusert regionbølge beholdt. Resultatkortets eksisterende tidslinje (2600/3800 ms) uendret. Hopp over og frigjøring av renderressurser beholdt.

## Geometri og kvalitet
Spillfeltet forankres til verdensposisjoner for glassrutene; normalisering fra fysiske yttergrenser og gulv/topp. Preview bruker fortsatt referanselanterne, ikke faktisk spillmesh. Samme feltfunksjoner, palettprinsipper og tidsvinduer i begge renderbaner, men ikke dokumentert pikselidentitet. 70–130 % lysstyrke, eksisterende safe-glass/materialkode, postprosessering, DPR maks 2 (lav maks 1), lav/høy stegtall beholdt. I lav profil beholdes feltfunksjonene med færre samples. Faktiske 3D-spillbilder, alle geometrier, fysisk berøring, fargebånd/striper under animasjon, sikker glassmodus i ekte WebView, redusert bevegelse og 60 fps på telefon må kontrolleres av ekstern QA. Ikke fysisk godkjent.

## Teststatus
- Endelig statisk port mot RC3-FX, ingen fjernet global referert.
- Endelig Node oppstart 6/6: produksjon, test og www på nb-NO/en-GB, med faktiske skript og stubber for DOM/GL/lyd. Atelier og seks effektvalg, begge renderprofiler, adaptiv kvalitetslogikk, skip/fallback og uendret lagring verifisert i simulert API.
- Signaturtest: 6 normale og 6 reduserte tidslinjer; flate, delte og uavhengige regionsgrupper (syntetiske fixtures).
- 52/52 Neste/feiring, byggeport begge HTML, 11 innholds-/økonomistrukturer identiske med RC3-FX, 360 kampanje + 90 daglige to-lys, 1833 ett-lys.
- 38/38 JS-syntaks HTML; 21/21 www; 90/90 manifest; byteidentisk rundtur.
- Faktisk shaderkompilering og direkte Mesa llvmpipe-rendering. 6 effekter x 2 profiler, isolert volumshader og analytisk preview med glow/FXAA. Disse målingene er programvarerendering, IKKE telefon eller hele spillscenen. Testene ble kjørt samtidig med filpakking; variasjon i last. Original preview lav var tregere i akkurat denne målingen, men halvert stegtall. Ingen FPS-godkjenning.
- Ingen nettleser-/Android-kompilering eller fysisk telefontest gjennomført i denne kjøringen. Node er ikke WebGL. Sammenligningsarkene er direkte GLSL-renderinger, ikke skjermbilder fra enheten.

## Reproduksjon
Pakk verifikasjon til work/. Plasser RC3-FX-produksjon/test fra original vedleggsarkiv i ../01_Leveranse/ (originalnavn), kopier ../02_Arbeidsgrunnlag/rc2work/cp26/cp24/ med build_gate.py, cube_geometry.py, solution_diversity.py fra original samlet pakke. Kjør `python build_signatur.py` og pakk baseline Capacitor til cap/. Fjern cap/www før pakking. `python run_checks.py` kjører pakking, parser, oppstart, innholds- og manifestkontroll. `node --max-old-space-size=2048 signature_gate.cjs boot_prod nb-NO --signatures`. `python egl_probe.py` krever Mesa EGL/libGL, NumPy og Pillow. Renderbilder i preview_stills/. Målinger i egl_results.json. Testene er ikke en full Android-build.

## Ekstern QA
Ta backup. Test først Original, Lyskatedral, Safirekko i Atelier og gjennom ekte siste trekk i begge kvoter. Kontroller at farge ikke er nødvendig for å identifisere effekten. Kontroller de tre øvrige som foreløpige kandidater; ikke godkjenn dem dersom seks blader, gardin, korona og signaturdetaljer ikke fremstår tydelig. Kontroller regionbølger i delt farge og kube, ringens plassering på sylindre/sfærer, lysstyrke 70/100/130, redusert bevegelse, hopp over, resultatkort og fysisk 60 fps. Fast visuell regresjon med Classic og multi-sided lantern og øvrige familier. Ingen Android-skybygg før eksplisitt godkjenning.

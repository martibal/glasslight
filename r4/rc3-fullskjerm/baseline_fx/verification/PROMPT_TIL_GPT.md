# RC2 – EKSTERN QA GODKJENT · NY RUNDE: KVALITET PÅ FULLFØRINGSEFFEKTER (RC3)

## Pakken inneholder
- Glasslight_R4_RC2_Capacitor.zip: RC2 (godkjent). Produksjons-HTML kan rekonstrueres byte for byte fra www via roundtrip.json.
- Glasslight_R4_Sjekkpunkt_26_DEL_A2_ARBEIDSKOPI.zip: CP26 med kildekode, tester og byggeport.
- Telefon_opptak_Nordlysslor.mp4 + to utsnitt: produkteiers telefon (Samsung, Xclipse 940), Atelier → Fullføring → «Nordlysslør».

## Ekstern QA av RC2 – bestått
www servert over HTTP i Chrome, 360 px, ekte berøring: oppstart 8–9 s uten feil, ingen test-UI, ett-lys-brett løst (gull, +16), to-lys Sylindre kjøpt (320) og løst (gull, +20), Neste, tilbake-kjede, lysstyrke 70–130, Daglig, backup-parse OK. Beskyttede Android-filer 13/13 byteidentiske med CP03.
RC2 er godkjent som teknisk release-kandidat.

## Produkteiers tilbakemelding
«Effekten ser litt billig ut … kornete og mer som noen har satt sammen flater for å late som 3D-effekt, og det føles ikke som en faktisk dyp og volumiøs 3D-effekt.»

## Ekstern QAs analyse av opptaket
1. Lysslør/stråler er bygd av flate, gjennomsiktige plater med additiv blanding. Sett på skrå kommer platekantene frem som striper («persienne») og trappetrinn.
2. Forhåndsvisningen (og trolig selve feiringen) rendres i lav oppløsning uten kantutjevning: hakkete ramme og rutenett, og fargebånd i mørke gradienter (8-bit uten dithering).
3. Ingen dybde: strålene skjærer gjennom gulv og lantern med harde linjer (ingen myk dybdeovergang), og ingen glød rundt lyskilden.

## Oppgave – RC3: alle fullføringseffekter skal føles som ekte, volumiøst lys
Gjelder alle fullføringseffekter (original + alle kjøpbare i Atelier → Fullføring) både i spillets feiring og i Atelier-forhåndsvisningen, i ett og to lys, på alle familier.

1. Kartlegg først alle effekter: hvordan de er bygd (plater, partikler, shader), oppløsning/pixelRatio, kantutjevning og blending. Lever tabellen.
2. Teknisk løft (velg det som gir best resultat innen mobilbudsjett, begrunn valgene):
   - Erstatt stablede flate plater med kurvede bånd/ribbon-mesh med shader-basert, animert støy (fbm) og myk alfa-utfasing mot kantene, eller partikler med myke kanter. Ingen synlige platekanter fra noen vinkel.
   - Myk dybdeovergang (soft particles / depth fade) der lys møter gulv, glass og lantern.
   - Volumlys: skjermrom-«god rays» (radial blur fra lyskilden) i halv oppløsning, og bloom/glød rundt lyskilden og tente ruter (halv oppløsning, myk terskel).
   - Dithering i gradienter for å fjerne fargebånd.
   - Forhåndsvisning og feiring rendres i full devicePixelRatio (maks 2) med kantutjevning (MSAA der tilgjengelig, ellers FXAA/SMAA). Adaptiv grafikk kan senke dette bare ved målt lav FPS.
3. Sikker glassmodus (CP07) og godkjent glassutseende skal være uendret. Lysstyrkeinnstillingen 70–130 % skal fortsatt virke, uten hvit utbrenning.
4. Ytelse: feiringen skal holde 60 fps på mellomklasse-telefon. Mål og rapporter kostnad per effekt (ms/bilde) i nettleser. Lag en «lav»-variant som brukes automatisk ved lav FPS, og som fortsatt ser bedre ut enn i dag.
5. Lever før/etter-stillbilder for hver effekt (samme vinkel og tidspunkt i animasjonen), både Atelier-forhåndsvisning og feiring på et brett.

## Krav og tester
- Ingen endringer i brett, økonomi, navigasjon eller lagring.
- Oppstartsport (statisk + Node), 52 neste/feiring, byggeport, www-manifest, rundtur, JS-syntaks.
- versionName 1.0.0-rc3, versionCode 4. Lever produksjons-HTML, test-HTML, Capacitor-zip og www.

Sjekkpunktregelen gjelder. Ikke start Android-skybygg.

# Glasslight — The Living Diorama · P3 creative production candidate
**Version 1.0.0-gpt · 2026-12-01 · Creative Co-Director & Game Experience Director**

Dette er en faktisk, selvstendig kunstnerisk produksjonspakke, ikke et nytt produktforslag. Omfanget er Q01–Q06, The Quay, E1. Ingen eksterne kunst-/lydressurser, ingen nye kostnader, ingen endringer i produksjonsrepo. Kandidaten følger overleveringens papir-, glass-, nordisk vinter- og D-dorisk lydidentitet. Den utgjør en erstatningsleveranse fordi Opus-pakken ikke var tilgjengelig. Ikke erklært kunstnerisk godkjent eller G1-bestått.

## Åpne og bruk
1. Pakk ut ZIP. Åpne `preview/Glasslight_P3.html` i Chrome, Edge eller Safari. Den er én selvstendig fil med alle nødvendige SVG-er og to lydformater innbakt, uten server eller nettverk. Lyd starter ved første brukerinteraksjon når nettleseren tillater det.
2. Spill Q01–Q06 fra start: Light/Frost velger verktøy, trykk på rute, Undo reverserer; Hint går gjennom tre nivåer av den avgrensede demo-deduksjonen; Discover/Focus; View street; velg Face A/B/C eller trykk på sidekant. Gjennomfør gyldige brett for å vekke steder. Continue er tilgjengelig i samme render som fullføring. Det finnes ingen valuta.
3. Tannhjul åpner uavhengige lyd-, musikk-, haptikk- og bevegelsesbrytere. Gråtoner er inspeksjonsmodus. Der kan også Q01–Q06 og opplyst gate inspiseres uten å skrive ordinær spilltilstand; Return to player session gjenoppretter økten. Demoen har egen localStorage-nøkkel, men reload kunne ikke testes i sandkassen.
4. Lytt til `preview/demo_the_quay.mp3` (52 s), eller enkeltfiler i `assets/audio`. Ogg og AAC er separate integrasjonsressurser. Lytting må utføres av et menneske; lydmålinger er ikke kunstnerisk godkjenning.
5. Teknisk ansvarlig starter med `docs/INTEGRATION.md`, `source/visual_mapping.json`, `source/audio_mapping.json`, `source/motion.json`, `assets/geometry/anchors.json` og `manifest.json`.

## Struktur
- `assets/world`: åtte lag, seks varige stedsoverlegg og seks masker; hver som SVG og 512×1024 transparent PNG (sky er opak). Alle lag deler koordinatrom 480×960.
- `assets/glass`: åtte glassfamilier, fire frostvarianter, lys/gitt lys, konflikt/hint, projeksjon, papirkorn og blymateriale, tak/sokkel. SVG-kilder og PNG for materialteksturer. Tak og sokkel har egne viewBox og er også representert i modellene.
- `assets/geometry`: 2 GLB-er (trekantet lanternehus og stolpe) og mål/ankre.
- `assets/audio`: 21 korte variasjoner, 2 originale 48 s lydlag, ett 52 s lytteeksempel, alle i Ogg/AAC.
- `source`: reproducerbare generatorer, brettuttrekk, demo-kilde, verifiseringsskript og mapping.
- `preview`: selvstendig HTML, skjermbilder fra tre mobile viewport-størrelser, MP3-lytteeksempel.
- `docs`: integrasjon, akseptanse, overlevering og faktiske målelogger.
- `manifest.json`: ressursmanifest med SHA-256, opprinnelse, rolle, format, størrelse og kilde.

## Reproduksjon
Python 3 med numpy, scipy, cairosvg, trimesh; FFmpeg med libvorbis/AAC/libmp3lame. Playwright + Chromium for inspeksjon. Ingen av disse er nye kjøretidsavhengigheter for spillet. Ingen nettverkskall i generatorene. Kjør fra pakkens rot:

```sh
python source/generate_visuals.py
python source/generate_geometry.py
python source/generate_audio.py
python source/build_preview.py
python source/verify_audio.py
python source/verify_preview.py
ffmpeg -y -i assets/audio/demo_the_quay.ogg -c:a libmp3lame -q:a 2 preview/demo_the_quay.mp3
python source/build_manifest.py
```

Generatorer har faste seeds, men tilfeldig variasjon ved faktisk lydavspilling har ikke fast seed. Ulike programvareversjoner kan gi litt ulike kodede bytes. Browser-verifikasjonen bruker direkte dokumentinnlasting (sandkassens policy blokkerte URL-navigasjon); testet ikke reload eller fysisk nettleser/enhet. Pakken er ikke Three.js-integrert; den er et selvstendig produksjonsgrunnlag og en 2.5D art study med GLB-er til teknisk integrasjon. Faktisk produksjonsversjon må bruke motorens sannhet, ikke demoens lille validator/hintadapter.

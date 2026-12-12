# RC3-FX – Effektkartlegging og faktiske målinger

## Aktiv katalog før endring
RC2 har Original + J01, J02, J03, J04, J07. De andre J-id-ene i historisk VISUAL67 er ikke kjøpbare i den aktive GL10_FINALE-katalogen og skal ikke reaktiveres. Katalog, priser, lagring og valg-id-er er uendret.

| Effekt | Spill før | Atelier før | Ny tetthetsprofil |
|---|---|---|---|
| Original | Canvas2D-streker, gnister, skyggeglød og eksisterende bølge | Preview deaktivert | Myk sfærisk kaskade med kjølig/varm gradient |
| Lyskatedral J01 | Boksproxy, 24 raymarch-steg, additive emission | 48 steg, gylne periodiske vifter | Bredere gylne volumvifter |
| Safirekko J02 | Samme proxy, tre ekspanderende felt | Samme preview, blå bølger | Tre myke, konsentriske bølger |
| Prismeblomst J03 | Samme proxy, periodiske lober | Samme preview, gyllent felt | Flerfargede, ujevne volumlober |
| Nordlysslør J04 | Samme proxy, sinusmodulerte vifter | Samme preview, grønnblå striper | To tykke, bøyde 3D-bånd med to-oktavs støy |
| Solkrone J07 | Samme proxy, smale vifter | Samme preview, gylne striper | Bredere, støydeformerte solflammer |

Kildekoden i RC2 bruker ikke stablede plater i disse fem kjøpbare effektene. Den bruker kontinuerlig volumfunksjon med skarpe periodiske tetthetsmodulasjoner og en boks som avgrenser volumet. I Atelier er også lysgjennomgang gjennom et analytisk rutenett beregnet for hvert volumsteg; de skarpe ribbeskyggene gir synlige striper. Atelier var fast 300×360, uten AA, med maks omtrent 25 fps (40 ms renderintervall). Spillet har antialias:true på hovedrenderer, adaptiv DPR opptil 2 i spill, eksisterende selektiv bloom i 0.35 av CSS-dimensjonene (0.20 lav). Gammel game-proxy hadde additiv blending, ingen dybdesampling; backface depthTest ble satt true i updateCelebration. Original bruker Canvas2D source-over, DPR maks 1.8.

## Ny pipeline
- Kontinuerlige volumfelt, to oktaver value noise (fBm-tilnærming), myk radial/vertikal utfasing, ikke nye flate mesh-plater. J04 er to kurvede volumfelt, ikke transparente polygonbånd.
- Spill: opprinnelig safe-scoped scene tegnes uendret, så selektiv LED/kjerne-bloom, separat dybdetekstur med samme kamera og faktiske materialer, halvoppløst volum med rekonstruksjon av lokal posisjon og smoothstep før nærmeste dybde, radial utglatting i eget halvoppløst mål, premultiplisert kompositt i full oppløsning. Lav: 32% av framebuffer, 12 mot 24 volumsteg, tre mot seks radiale samples; eksisterende bloom 25% mot 50%. Renderer-state gjenopprettes. Redusert bevegelse, tidslinje, hopp over og resultatark uendret. Ved fanget renderer-feil går spillet til gammel partikkelbane i resten av feiringen. Dybdepass gjengir scenen ekstra; denne kostnaden må måles på telefon.
- Atelier: eksisterende analytiske referanselanterne (ikke samme mesh/materialrenderer som spillet) beholdt, men mykere transmisjonsskygger og dybdeutfasing, ny felles volumfunksjon, 36 mot 18 volumsteg, halvoppløst highlight-bloom/radial blur (1/3 lav), FXAA og dithering. Høy DPR=min(devicePixelRatio,2), lav maks 1 etter målt <50 fps. Ikke MSAA for fullscreen-shaderen; FXAA er faktisk kantutjevning. Ingen endring i spillets CP07-materialer. Original kan nå forhåndsvises. Lav kvalitet er låst for den aktuelle animasjonen for å hindre oscillasjon.
- Lysstyrke 70–130 leses fra eksisterende innstilling; overlayalpha begrenses, men faktisk pikselclipping/regionfarger på telefon er ikke verifisert. Ingen endring av opptjent valuta eller glassmaterialer. Originalens gamle Canvas2D-utseende er tilsiktet endret til volum, ikke bølgen/medaljeforløpet.

## Faktiske shader-målinger
Mesa llvmpipe OpenGL ES 3.2 i surfaceless EGL (programvarerendering). Median av tre oppvarmede draw+finish-målinger. IKKE nettleser, IKKE GPU på telefon, IKKE hele spillframen. Preview: 300×360 både høy og lav, inklusive glow og FXAA, samme halvoppløste glow-mål i benchmark. Faktisk lav preview reduserer også DPR og glow-mål. Spillvolum: høy 360×768, lav 230×500, syntetisk dybde; kun volumshader (uten dybdepass, bloom, kompositt eller board-render). Enkeltkjøring, ikke stabilt estimat på maskinvare.

| Effekt | Preview høy ms | Preview lav ms | Spillvolum høy ms | Spillvolum lav ms |
|---|---:|---:|---:|---:|
| Original | 24.19 | 13.79 | 20.98 | 4.85 |
| Lyskatedral | 26.01 | 14.30 | 24.07 | 4.61 |
| Safirekko | 20.21 | 11.39 | 19.88 | 4.88 |
| Prismeblomst | 24.22 | 15.48 | 25.57 | 6.05 |
| Nordlysslør | 29.97 | 14.50 | 26.73 | 5.52 |
| Solkrone | 25.05 | 12.68 | 18.63 | 4.73 |

## Visuelle bevis og begrensninger
`preview_stills/` og `preview_comparison.jpg` er faktiske shaderbilder, ved identisk 36° yaw, 13° pitch, 52% fremdrift og 300×360. Før-bilder for fem kjøpbare effekter, etter-bilder høy/lav for alle seks. Original var ikke forhåndsvisbar i RC2. `game_depth_probe.png` er en syntetisk dybdeavgrensning, ikke et spillbilde. Browserprobe blokkeres av ERR_BLOCKED_BY_ADMINISTRATOR. Fysiske spillbilder før/etter, telefonens 60 fps, full grafisk regresjon, faktisk safe-glass i alle familier, 70/130-pikselkontroll og faktisk WebView er ikke godkjent. Leveres som arbeidskopi under sjekkpunktregelen. Ingen skybygg.

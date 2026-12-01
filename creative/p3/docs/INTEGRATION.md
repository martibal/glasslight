# Integrasjonsinstruksjoner til Technical Co-Director
Versjon 1.0.0-gpt · 2026-12-01

## 1. Faktisk inspisert grensesnitt
GitHub, lest via connector, snapshot `9fe8e81e0e604c2bf6951df5e162a8aa244f0124` på `f1/p3-foundation`. Main `d710d37275bc4bc00e054c7e00e7ff58b4a86e8e`. Direkte git clone/ls-remote var blokkert av DNS; ingen repo-write.
- [P3 presentation contract](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/src/rendering/p3-contract.ts)
- [P3 manifest](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/src/levels/p3-manifest.js)
- [WorldScene](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/src/rendering/p3-world.js)
- [Engine metadata and seam witnesses](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/src/levels/p3-analysis.js)
- [Metadata tests](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/tests/p3-metadata.test.js)
- [Asset formats](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/docs/asset-formats.md)
- [Technical handover](https://github.com/martibal/glasslight/blob/9fe8e81e0e604c2bf6951df5e162a8aa244f0124/docs/f1-p3-handover.md)

Dette er en tilpasning til eksisterende semantiske slots, ikke en ny API. Ingen antakelse om at senere endringer i teknisk gren er identiske. Teknisk eier velger adapter, atlasformat, innlasting, caching, feilstrategi, build og test. Ikke erstatt motor eller les lagret fasit fra kunstlaget. Ingen nye regler.

## 2. Ressursmapping mot P3CreativeSlots
| Slot i eksisterende kontrakt | Fil/mapping | Bruk |
|---|---|---|
| environment.sky | 00_sky.png | opak bakgrunn |
| environment.background | 01_fjord.png + 02_harbour.png | bakgrunnsplan, synlig fremtidig klokketårn |
| environment.buildings | 03_street.png + 04_far_houses.png + 05_near_houses.png + 06_windows.png | dybde, gaterom og hus |
| environment.foreground | 07_foreground.png | snø, pullerter, tau, fotspor |
| glass.empty, glass.regionPattern | glass_0…7.png | tildel deterministisk per region og behold sterk blygrense ved forskjellig region |
| glass.lit | light.png | dråpe/flammeform + lokalt lys |
| glass.given | given.png | permanent ikon/lås; input fra `board.given` |
| glass.frost | frost_0…3.png | markering uavhengig av riktig løsning; variant etter indeks |
| glass.conflict | conflict.png | form og kontrast, ikke farge alene |
| glass.hint | hint.png | L1 avgrensede celler, L2 motorens forklaring, L3 stiplet handlingsramme/handlingssymbol |
| projection.reversible | projection.png | lokalt plan, alfa etter gjeldende tilstand; aldri permanent før `done` |
| projection.permanent, worldChanges | seks overlay/mask-par i visual_mapping.json | avledes 1:1 fra snapshot.world nøklene |
| camera/movement | motion.json | Discover/Focus/Celebrate, normal/reduced |
| sound.action/region/face/completion/world | audio_mapping.json | rolle og variasjonsgruppe |
| music | quay_bowed_resonator + winter_air | to originale stereo-looplag, musikktoggle |
| haptics | motion.json | kort, ikke nødvendig for informasjon |

Seks `worldChanges`-nøkler matcher `P3.site`: `first-window`, `first-pane`, `first-entrance`, `opposite-lantern`, `corner-window`, `joined-street`. PNG-er med straight alpha; RGB i sRGB. Bruk transparent materiale med premultipliedAlpha=false for PNG; depthWrite=false for papirplan; renderer styrer renderOrder. Bakgrunn sky opak, øvrige planer har alfa. Ikke legg fullskjerms additiv snøglød over. Overlegg og baseplan samme 480×960-kart; sett samme plane-UV, crop og offset på tilknyttede mask/overlegg. `first-pane` er lokal lysrefleks/monteringssignal, ikke egen bygning. Overlegg vises kun av committed world state. Alle seks overlay-filer er kunst, ikke lagring.

## 3. Fysisk scene og innpassing
`assets/geometry/lantern_housing.glb` er trekantet tre-sidet hus med 24 mesh-noder, 732 trekanter. `lantern_post.glb` er 3 mesh-noder, 36 trekanter. Parse-test utført med trimesh, ikke visuelt inspisert i Three.js. +Y opp, frontnormal +Z, panelet 1.7×1.7 m, radial avstand 0.49075 m, tre flater 0°/120°/240°. Ankere i anchors.json. Bruk én GLB per lanterne med eksisterende `Group` og roter hele objektet. Q01–03 viser manglende/monterte flater i rammen som visuelt resultat, ikke ny logisk oppgave. For Q04–Q06 har eksisterende `board.k=3`, `n=5`; samme hus kan gjenbrukes. Den aktive flaten er en separat tappbar geometri, ikke baked GLB. Behold cellenes `userData.cell` og `face`. Legg cap/base over/under den eksisterende 1.7 m-flaten og dropp de generiske bokstakene når GLB er integrert. Modellene er materialklare men trenger scene-lys eller tilpasset MeshBasicMaterial i eksisterende renderer, som bruker MeshBasicMaterial uten lys. Teknisk må velge belysning og kontrollere visuell effekt; ingen ny renderer eller kontekst.

Paper planes i world-scenen: plasser mot eksisterende kamera med ulik dybde/parallakse. Behold relative ankerpunkter [240,558] lantern center, [240,730] reversible projection, [243,333] klokketårn. Tall er art space, ikke ferdige scene-world meterposisjoner. Kameraets fysiske layout tilpasses device. Renderer må unngå skjev sideforskyvning på andre aspect ratios. PNG 512×1024 er lave integrasjonskostnader; SVG-kilder kan rasteriseres 1024×2048 ved behov, men kvalitet/ytelse på ekte telefon bestemmer. Prioriter brettlesbarhet, vis husdetaljene ved Celebrate/Discover. Lyktefokus er 2.5D i demo; faktisk 3D-kamera og tverrflateinput eies av teknisk.

## 4. Faktiske Q-data og søm
`source/boards.json` er et kunst-inspeksjonsuttrekk fra manifest + PATH på samme commit. Ikke innfør det som ny produksjonsbrettbank. Q01 l001, Q02 l002, Q03 l003; Q04 l013 med 12 gitte lys; Q05 l101 med 9 gitte lys; Q06 l106 med 9 gitte lys. Alle er uendrede i denne leveransen. For Q04: open=true (ingen sømkobling), synlig hel ramme og direkte flatevalg. Q05/Q06: open er ikke true, lukket topologi med nabokant og diagonal. Kildekoden `createTopology` knytter høyre side til neste face og venstre side til forrige, samme rad og ±1 rad for diagonal; ikke speil rad ved presentasjon.

Q05 dokumentert motorvitne: kilde global celle 34 = face B, r2 c5 (1-basert), gitt lys. Mål celle 50 = face C, r1 c1. Lukkede kanter og radlinjer skal avleses som én fysisk sammenheng. Vis de to cellene samtidig; ikke bare to farger. Demo viser B stor, C sin første kolonne fullt synlig og radjustert. Q05-instruksen er «A light on one face can rule out panes on another.» Ved H3 frost på 50, ingen automatisk markering i Q06. Motorens analysefil tester at mål fortsatt er mulig i lokal topologi, men ikke globalt. Denne pakken har inspisert beviskoden og testassertionene, ikke kjørt motorens analyse selv. Q06 vitne kilde 65 (face C, r4 c1), mål 39 (face B, r3 c5). Ikke eksponer dette vitnet automatisk i Q06. Produksjon må bruke `P3HintPresentation.focus`, `reason`, `action.type` og `action.cells` fra motor. Demoens avgrensede deduksjonsadapter har ingen fasit men er ikke komplett og skal ikke kopieres til produksjonsmotor.

## 5. Tilstand og belønning
`P3SceneSnapshot.board/cells/face/faces/regions/conflicts/hint/world/position/focus/motion` er kilde til sannhet. `cells`: 0 tom, 1 frost, 3 lys. Respekter gitte lys og behold visuelle konfliktsignaler. 1–3 er reversible; signaliser oppfylt begrensning, ikke korrekt løsning. Nivå 4/5 skal kun trigges av gyldig completion + vellykket permanent commit. Ikke la syntetisk Master rewardLevel skrive spillerstate. E1 har ingen mynt, belønningsbillett, kjøp eller videre mekanikk. Ved replay: ingen ny permanent progresjon; lokale effekter kan vises. Bruk snapshot-diff for visuell respons, ikke separat varig art state. For lyd: kall P3AudioPort.feedback ved autoritativ hendelse, ikke på hver render, og begrens til 3 samtidige effekter. Ved deduktivt steg er region/face-lyd nøytral; ikke spill completion. For Q01–03 illustreres montering som flateinnsetting: demo viser sidefelt etter forrige oppgave, integrert scene skal animere fysisk sete (170–350 ms), ikke kreve nye trekk. Uansett ingen sperring av input. `motion.json` er konkrete parametere, ikke fysisk verifiserte tider. Redusert bevegelse setter kamera/overgang øyeblikkelig uten å fjerne tilstandsinformasjonen.

## 6. Lydformat og budsjett
44.1 kHz, Ogg Vorbis primær, AAC/M4A fallback, mono effekter/stereo musikk. 3 variasjoner per rolle med unngåelse av samme umiddelbare variant. 48 s original loopkilde; Ogg musikk dekoder nøyaktig 2 116 800 samples; AAC padding må håndteres i buffer/loop-punkter, og HTMLAudio loop er ikke bevist gapless. Bruk WebAudio AudioBuffer med `loopStart=0`, `loopEnd=48`, og trim/valider dekodet buffer for respektive codec. Frys avspilling når hidden, separate `sound`, `music`, `haptics`, `motion` (demo bruker reduced invers). Ingen eksterne opptak eller samples. Bruk gain staging med `motion.json` (demo sample-peak bound i audio-results.json). Innholdets målt LUFS varierer med rolle; kort lydklipp gir ikke alltid meningsfull integrert loudness. Ikke normaliser de nøytrale signalene til samme styrke som fullføring. Kontroll av klangbalanse, loop-søm, hørbarhet på liten høyttaler og subjektiv irritasjon krever reell lytting.

## 7. Ytelse, innlasting, leveransegrense
Rasterstørrelse per miljølag 512×1024; 8 baseplan + 6 overlay + 6 masker gir ca. 40 MiB RGBA hvis alt resident; 17+ små teksturer legger til rundt 5 MiB (se manifest for eksakt beregning). Hold bare nødvendige masker i GPU, og slå sammen statiske lag dersom fyllrate krever det. Ikke last demo-HTML, MP3 eller begge codec-varianter i produksjon. Velg én codec og last sound bank ved behov. Bruk eksisterende 1.5 DPR-cap inntil K-22. Forslag <150 draw calls, <150k triangler, <64 MiB lav GPU-budsjett, p95 ≤20 ms og input ≤100 ms er mål, ikke målinger. GLB alene 768 triangler, 27 mesh-noder; rendererens totalsum, GPU/VRAM, termikk, p95, input, iOS og Android er uverifisert. Samordning med teknisk ansvarlig skjer gjennom dette kontraktbundne handoff, ikke en påstått sanntidssamtale.

**Anbefalt integrasjonsordre**: (1) hent asset-manifest og importer miljø/overlegg i ett scenegrensesnitt, (2) GLB og glass-/frostmaterialer, (3) dynamisk seam/hint overlay fra snapshot, (4) motion, audioport og brytere, (5) bekreft faktiske Q01–Q06, lagring, replay, master og build, (6) fysisk Android/iOS og felles produkt/kunst-review før G1. Ingen merge uten produkteierens beslutning.

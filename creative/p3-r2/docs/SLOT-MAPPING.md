# P3CreativeSlots → r2

Kontrakt: `src/rendering/p3-contract.ts` @ 6722659. Ingen nye slots og ingen ny API. Kolonnen «Regel» er kunstnerisk spesifikasjon. Teknisk velger implementasjon (shader, canvas eller atlas) så lenge det visuelle resultatet matcher `preview/ref_*.png`.

## environment
Alt er i verdensrom. Ingen plan er festet til kameraet (`camera.add` erstattes). Parallakse oppstår fordi kameraet faktisk beveger seg mellom Discover, Focus og Celebrate.

| Slot | Fil | Regel |
|---|---|---|
| sky | `assets/diorama/quay-street/L0-sky.svg`; referansen maler gradient og stjerner på et himmelkort (z −30) | opak, fog off |
| background | `L1-far-mountains.svg` (z −22), `L2-near-mountains.svg` (z −17), `L3-fjord.svg` (z −12) | tåke via `diorama.json.fog`; vinduer på fjerne strand tennes i milepælen |
| buildings | `L5-street.svg`, husene i `diorama.json.houses` (vinduer i tenningsrekkefølge, transom, piper) | ark ekstruderes til `data-depth` med lys papirkant; `data-tier`-elementer har hengsel (`data-hinge`) og animasjon (`data-anim`) |
| foreground | `L4-quay-edge.svg`, `L6-street-props.svg`, `L7-foreground.svg`, `data-plane="ground"` for sti og fotspor | L4-lykta (Q04) står i forgrunnen og gir dybde i Discover |

## glass
| Slot | Fil | Regel |
|---|---|---|
| empty / regionPattern | `assets/glass/<sett>/albedo,normal,thickness.png` og `glass.json` (rav, rubin, kobolt, smaragd, ametyst, fjordgrønn, sølvgul, rosenkvarts) | Regionfarge fargelegges som graf: naboregioner får aldri samme sett. Utsnittet forskyves per celle, så samme farge ikke gjentar mønster. Blyramme 11 px på 512 mellom regioner, 2 px skygge innad i en region. |
| (ny regel, ingen ny slot) **glass som våkner** | — | Uopplyst glass er dypt: multiply `#bdb19c` og deretter mørk `rgba(9,13,22,a)`. Verdien a er 0.44 for tom, 0.26 for oppfylt region, 0.16 for lysets nabo og 0 for lys. Restaureringen syns i selve glasset før den syns i verden. |
| lit | prosedyre: radial kjerne `#fffaf0 → #ffe6b8 → 0`, vekst via `motion.curves.lift` over 180 ms | nabocellene får varm spill (`rgba(255,214,150,.13)`), så berøringsregelen er synlig fra Q01 før den forklares i Q03 |
| frost | `assets/frost/frost_0..3_alpha.png` + `_growth.png` | 8 vekststeg over 280 ms; variant = celleindeks mod 4 |
| given | prosedyre: messingkrage `#c9a15a`, radius 0.36 celle, 4 nagler | betyr «satt av lyktemakeren», kan ikke endres |
| conflict | prosedyre: kald tone og diagonal sprekklinje `#dfe8f5` | form, ikke bare farge |
| hint | L1: dempet utenfor `focus` (0.55). L2: `reason` på papirlapp. L3: stiplet ramme rundt `action.cells` | bare fra `getP3Hint`, aldri fra lagret fasit |

**Søm (Q05/Q06).** Der en region fortsetter rundt hjørnet, er blyet tynt (4 px) med to messingnagler. Ellers er det helt bly (16 px). I Focus på en sammenføyd lykt svinger naboflatene opp på det felles hengslet, til de ligger i samme plan (vinkel = 2π/k).

**Q05-relasjonen.** Kilden er produksjonens `onboardingFor` (focus `[34, 50]`), vist som én relasjon:
- varm ring på årsaken
- prikket stråle til felles kant
- hjørnebly og hengsel lyser
- stiplet kald ramme på det berørte feltet

Relasjonen forsvinner når felt 50 markeres. Q06 vises uten hjelp.

## projection
| Slot | Regel |
|---|---|
| reversible | Per flate-kart (`pmap`) via SpotLight. Intensitet 0.25 når en flate på en sammenføyd lykt har oppfylt regel. Lyset faller bort når regelen brytes. Verden endres aldri av reversible handlinger. |
| permanent | Samme SpotLight med 0.55 etter gyldig fullføring (`L.permanent`), og 1.0 under Celebrate. Lyktas glassmønster faller på snøen. |

## worldChanges (`P3.site` → hendelse)
| site | Q | Verdensendring |
|---|---|---|
| first-window | Q01 | stjernen i Lyktemakerens vindu (`h3-q01`) og første vindu tennes |
| first-pane | Q02 | skodder svinger opp på hengsler (`h3-q02`) og 4 vinduer tennes |
| first-entrance | Q03 | **milepæl 1**: L1 er hel (snur én gang og projiserer), huset våkner (alle vinduer, transom, røyk) og `h3-q03` vises |
| opposite-lantern | Q04 | kailykta L4 blir permanent og projiserer glasset på kaisnøen |
| corner-window | Q05 | bakeriet våkner (`h4`, `h4-q05`) og bakeriklokka ringer |
| joined-street | Q06 | **milepæl 2**: `h2`, `h2-q06`, nordlys, lys på fjerne strand, `h1` og `h6` våkner. `h5` blir stående mørk med et kaldt, pulserende vindu, som er neste synlige mål (bare presentasjon, intet innhold). |

## camera / movement
`assets/motion/motion.json` inneholder:
- kurvene paper (0.65,0,0.35,1), lift (0.22,1,0.36,1) og popup (0.34,1.56,0.64,1)
- fjæren `1-exp(-6k)cos(9k)`
- kameratidene `discover_to_focus`, `focus_to_discover` og `celebrate_pullback`
- modenivåer (gatelys, glass, snø, bloom, ambience og drone i dB)

Kameraankre:
- **Discover:** portrett `[0.2, 2.15, 10.2] → [0.15, 2.05, −2.5]`, med lean mot aktiv lykt.
- **Focus:** avstanden beregnes slik at flaten fyller 84 % av bredden (enkeltflate) eller 58 % (sammenføyd, med naboene synlige). FOV er 48° i portrett.
- **Celebrate:** trekker ut mot huset som våkner. Q03 og Q06 trekker lenger ut og høyere.

Redusert bevegelse gir maks 250 ms, ingen spinn og ingen svai, men samme tilstandsinformasjon.

## sound / music / haptics
`assets/audio/cues.json` (p3-2):

| Rolle | Cues |
|---|---|
| action | `glass_<62..81>_rr0/rr1` (D dorisk, tone per region), `glass_remove`, `frost_mark`, `frost_clear` |
| konflikt | `glass_conflict` (nivå 0) |
| region | `level2_region` |
| face | `level3_face`, `pane_seat` |
| completion | `level4_lantern` |
| world | `level5_small`, `level5_house`, `level6_milestone`, `bell_bakery` |
| papir/UI | `paper_tap`, `paper_turn` |

Musikk: `drone` + `arps` (fra Q03) + `pad` (fra Q05), og `ambience`. Alle looper på 48 s.
- 450 ms stillhet før hver verdensendring.
- Duck når fingeren er nede, `focus.finger_down_duck_db`.
- Haptikk per nivå står i motion.json og i referansen (`vibrate`). Den bærer aldri informasjon alene.

## Erstatter v1.0.0-gpt
r2 erstatter environment (kamerafestede papirplan → verdensrom-diorama), glass, frost, given, conflict, hint, projection, worldChanges, camera, movement, sound og music.

v1-GLB-huset (`lantern_housing.glb`, tresidig, radial 0.49075 m for 1.7 m flate) har samme proporsjon som r2-rammen (apotem = W/(2·tan(π/3))). Teknisk kan bruke det eller r2s prosedyreramme. Det visuelle målet er r2-rammen i `ref_Q0*_focus.png`: åpen pyramidekappe, ring, messingfinial og tynne hjørnestolper. Velg én løsning, ikke begge.

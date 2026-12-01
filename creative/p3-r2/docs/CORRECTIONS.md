# Korreksjonsrunden: kreativ status per punkt

Statusnøkler:
- **Observert**: sett i referansen (headless Chromium/SwiftShader, 390×844) eller testet funksjonelt.
- **Integrasjon**: teknisk ansvarlig må gjøre det i produksjon.
- **Åpen**: ingen av oss kan lukke det uten fysisk test eller menneskelig lytting.

## Funksjonelle kontroller (14/14 PASS, referansebygg, 2026-12-01)
- Enter fra gata åpner Focus.
- Q01: første handling setter lys (frost finnes ikke før Q02).
- Gitt lys kan ikke fjernes.
- Hint L1 kommer fra `getP3Hint`, og L3 gir en handling. Ingen fasit brukes.
- Q02: første trykk gir frost.
- Q04: piltastene snur lykta på tvers av flater.
- Q05 åpner på flate 2 med årsak 34 og mål 50. Relasjonen og teksten forsvinner når 50 markeres.
- Q06 har ingen veiledning.
- Ingen eksterne forespørsler og ingen sidefeil.

## R01 – én spilleflate (K01, K02, CR kompakt UI)
- **Observert:**
  - 3D-lykta er eneste spilleflate. Trykk treffer cellen via raycast på flatens UV.
  - UI-et: øverst Street, Q-merkelapp og innstillinger. Nederst Undo, flatemerker og Hint. Én papirlapp for veiledning.
  - Ingen scrolling ved 390×844 (se `ref_Q0*_focus.png`). Berøringsmål: 4×4 ≈ 80 px, 5×5 enkeltflate ≈ 65 px, sammenføyd ≈ 45 px.
- **Observert, tastatur:** piler (krysser flater og snur lykta), Space/Enter, F (frost), L (lys), Q/E (snu), Esc, H, Z/Backspace. `aria-live` leser «Face 2, row 3, column 1: frost».
- **Integrasjon:** DOM-brettet blir et tilgjengelighetsalternativ bak en innstilling og er aldri synlig som standard. Det er tekniske valg.

## R02–R04 – diorama, modi, materialer (CR-01..CR-06)
- **Observert:**
  - Verdensrom-diorama med 424 ekstruderte ark i 8 dybdelag (z −22 → forgrunn).
  - Ekte parallakse mellom modi. Én WebGL-kontekst.
- **Observert, modiene:**
  - Discover: gate, tittel og «Tap the lantern».
  - Focus: lykt, Q-merkelapp og verktøy.
  - Celebrate: uttrekk, stillhet og verdensendring. Q03 og Q06 trekker lenger ut.
- **Observert, materialer:** glass med normalkart, miljøkart (bare glass og jern), emissivt baklys og «glass som våkner». Bly blir varmt når en region er oppfylt. Frost vokser. Projeksjon via SpotLight med flatekart på snø og vegger. Jern og messing er metalliske.
- **Bevisst avvik fra CR («ingen transmission»):** fysisk `transmission` krever en ekstra renderpass. Lys gjennom glass simuleres i stedet som baklys, nabospill og projeksjon. På mobil anbefaler jeg ikke transmission. Produkteier kan overprøve dette.
- **Observert, permanent og reversibel:** verden endres bare etter gyldig fullføring. Reversible handlinger syns bare i glasset (våkning, spill og reversibel projeksjon på sammenføyd lykt).
- **Integrasjon:** erstatt `paper()`/`camera.add` og den horisontale projeksjonsflaten i `p3-world.js` med diorama og SpotLight-projeksjon. Følg SLOT-MAPPING.

## R05–R06 – første handling og regelinnføring (K03, K04)
- **Observert:**
  - Q01: trykk = lys. Q02 innfører frost med produksjonstekst og en stiplet målrute.
  - Berøringsregelen er synlig som varm nabospill fra Q01, før Q03 sier den.
  - Q05-relasjonen er årsak, lysende hjørne og berørt felt (se `ref_q05zoom.png`). Den forsvinner etter handlingen. Q06 har ingen hjelp.
  - Ingen fasitoppslag.
- **Observert, montering:** Q01–Q03s faktiske løste ruter er de tre flatene i L1. Det er samme celledata, ikke en kopi.
- **Kreativ anbefaling, produkteiers valg:** produksjonsteksten i Q05 sier «face 2 / face 3», men flatemerkene har ingen tall. Enten får merkene tall, eller teksten skrives om til «this face / the next face».

## R07–R09 – belønning, lyd, slutt (K05, K06, CR lyd)
- **Observert, nivåene:**
  - L0 konflikt: kald lyd og sprekk.
  - L1 handling: glasstone per region og lyktepust.
  - L2 region: akkord og varmt bly.
  - L3 flate: rute settes på plass.
  - L4 lykt: spinn og projeksjon.
  - L5 verden: hus våkner.
  - Milepæl: nordlys og fjern strand.
  - Q03 og Q06 er størst. Input blokkeres aldri.
- **Observert, lyd:**
  - To busser (sfx og music) og fire lag som legges på etter fase.
  - 450 ms stillhet før hver verdensendring, og duck når fingeren er nede.
  - Brytere for lyd, musikk, haptikk og redusert bevegelse lagres lokalt.
- **Integrasjon:**
  - Veksle `rr0`/`rr1` (referansen bruker bare `rr0`).
  - Maks 3 samtidige effekter.
  - Pause når siden er skjult.
  - WebAudio-loop med `loopEnd` = 48 s, og én codec per plattform.
- **Observert, slutt:** Q06 ender i gjenopprettet gate. `h5` står igjen mørk med et kaldt, pulserende vindu, og teksten er «The Quay is lit. One window is still dark.» Målet er synlig, men har intet innhold: F2 bestemmes av produkteier.

## R10 – måling (K07, K08)
- **Observert (SwiftShader, ikke telefon):**

| Tilstand | Draw calls | Trekanter | Teksturer |
|---|---|---|---|
| Focus Q06 | 150 | 9.6k | 51 |
| Celebrate milepæl | **320** | 13.1k | 62 |

  Lastetid 3.4 s for enkeltfil på 7.0 MB (4.7 MB gzip).
- **Avvik:** milepælen er over draw-call-budsjettet (≤150). Tiltak, estimert −170:
  - slå sammen tier-elementer etter avsløring (statiske)
  - vinduer i én InstancedMesh med per-instans emissive
  - røyk som én InstancedMesh
  - ingen skyggekast fra SpotLights i milepælen
- **Åpen:** K-22 (p95 ≤ 20 ms på mellomklasse 2021), termikk, iOS-lyddekoding av Ogg (MP3-fallback følger med) og menneskelig lytting. `board_ready`-måling er teknisk.

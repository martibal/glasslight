# Menyene: regler og plan

Godkjent retning 26. desember 2026. Felles stiler: `src/style/ui.css`. Skissene ligger i samtalen, ikke i repoet. Skissene (Daglig, Lyd, Utseende, Utforsk og Regler) bygger på Atelier-menyen slik den er i dag: samme bakgrunn, samme skrift (Nunito i titler, Inter i tekst), samme gullfarge og de samme tynne linjeikonene.

## 1. Knappehierarki

| Nivå | Utseende | Bruk |
|---|---|---|
| 1. Primær | Flat sand #D9C398, mørk tekst #24190C, 52 px høy, hjørner 12 px, full bredde minus sidemarg | Høyst én per skjerm. Bare det viktigste neste steget, som Spill nå eller Lås opp |
| 2. Sekundær | Ingen fyll, 1 px omriss i 26 prosent hvit, 44 px høy, hjørner 12 px | Valg som hører til det du ser på, som Vis på brett |
| 3. Lenke | Gull tekst #F4CD83, ingen ramme, minst 44 px trykkflate | Små tilleggsvalg, som Kjøp rekkefrys |
| 4. Status og pris | Bare tekst til høyre i en rad: I bruk i gull, Eid i grått, pris i lys grå med dråpe | Aldri som knapp. Hele raden er trykkflaten |

Regler:
- Er noe allerede i bruk, vises ingen knapp, bare I bruk.
- I lister med mange kjøp viser hver rad bare prisen. Primærknappen kommer først når spilleren har valgt en rad, og nevner da navnet: «Lås opp Skumring for 500».
- Ingen tankestrek i knappetekst. «De siste 7 dagene — Lås opp for 110» blir en rad med navn til venstre og pris til høyre.

## 2. Luft og oppsett

- Rutenett på 8 px.
- Sidemarg 24 px.
- Rader minst 64 px høye, 12 px over og under teksten.
- 40 px mellom seksjoner, 24 px mellom en seksjonstittel og innholdet.
- Seksjoner skilles med luft og typografi. Trengs mer, får seksjonen en svak bakgrunnstone (2,5 prosent hvit), aldri ramme eller kort.
- Skillelinjer 1 px i 8 prosent hvit, bare mellom rader i lister.
- Trykkflater minst 44 × 44 px.

## 3. Skjermene

### Daglig
- Dagens brett øverst: lanternen til venstre, tittel, form og lumen til høyre. Én primærknapp: Spill nå.
- Rekke: flammen erstattes med en tynn lanterne i samme strek som Atelier-ikonene (1,5 px, gull). Uka vises som sju små prikker med dagnavn over. Spilte dager er fylte gullprikker, de andre har en tynn ring.
- Rekkefrys: forklaringen står som brødtekst. Kjøp er en lenke, ikke en knapp.
- Arkiv står på en svak bakgrunnstone i stedet for i kort.
- Kalenderhodet er tre kolonner: pil (44 px), månedsnavn i midten, pil (44 px). Pilen kan dermed ikke dekke månedsnavnet.
- Kalenderdager er tall uten ruter. Løst har en tynn gullring, påbegynt har en gullprikk under, i dag har en fylt sandsirkel, fremtidige dager er dempet. Forklaringen står under.
- Pakker av flere dager er vanlige rader med pris til høyre.

### Lyd
- Glidebryterne for musikk og lydeffekter står rett på bakgrunnen uten boks.
- Musikk, Side fullført og Brett fullført blir faner, som i Utseende, i stedet for tre undermenyer.
- Hver rad: avspillingsikon, navn, og status eller pris til høyre. Trykk på raden spiller av lyden og velger den.
- Én primærknapp nederst, bare når en låst lyd er valgt.

### Utseende
- Vis på brett flyttes ut av forhåndsvisningen. Den står fast i en verktøylinje rett under bildet, på samme høyre marg (24 px) som resten av skjermen, med zoom (minus og pluss) til venstre. Det gjelder alle fire faner, også Atmosfære.
- Teksten «Dra for å rotere · klyp for zoom» tas bort. Den kan vises én gang første gang menyen åpnes.
- Under linjen står navnet, status (I bruk, Eid eller pris) og beskrivelsen. Primærknappen vises bare når valget ikke er eid.
- Velgeren nederst får navn og status under hvert bilde. Valgt får en kort gullstrek.
- Farger-fanen med Havglass, Ørkenopal og Botanisk beholdes som den er.

### Utforsk
- Nordlyset dempes. I skissen er metningen satt til 55 prosent og lysstyrken til 62 prosent av dagens. I spillet gjøres det med de samme to verdiene på nordlyslaget, så modellene ikke endres.
- Oversikten er uendret ellers: tre kolonner, modell, navn og antall brett. Skissen viser bare de åtte første familiene.

### Hjem (låst 2. januar 2027)

Hjemskjermen er referansen for resten av LumiLit: Utforsk, kapittelvalg, Atelier, Profil og Innstillinger skal få samme typografi, fargehierarki, luft, skillelinjer og sparsomme gull. Ikke mer dekorasjon og ikke flere effekter. Kode: `src/menu/homeLook.ts` og `homeLook.css`, brettet i `069-gl-E-module.js` (optimize-steg 38).

- Alt på én skjerm, uten å bla. To formål: Fortsett reisen (langsiktig fremgang) og Dagens brett (daglig tilbakekomst). Mesterprøve og brettpakker ligger under Utforsk.
- Øverst: ordmerket LumiLit til venstre (Jost 300, bokstavavstand 0,072 em, de to gylne prikkene tennes), lumen med dråpen til høyre. Ingen dato.
- Brettet spilleren skal videre til, tegnet av spillets egen rendermotor i atmosfæren spilleren har valgt. Det dreier seg sakte og lite én gang når skjermen kommer frem, faller til ro, og tegnes ikke igjen før noe endres.
- Under brettet: familien (Inter 500, 20 px), kapittel og brett (Inter 400, 15 px), en tynn fremgangslinje i dempet champagne, og «Fortsett reisen» i gull med pilen helt til høyre. Brettet, tekstene og linjen er én trykkflate.
- Dagens brett er én rad over hele bredden: navnet og rekken, så størrelsen og belønningen i gull. Hele raden er trykkflaten, med en svak lys flate ved trykk.
- Bunnmenyen: Hjem, Utforsk, Daglig, Atelier og Profil. Ikonene blir, valgt fane er gull, ingen lysprikk eller strek.
- Gull bare for handlinger, belønninger, lumendråpen og valgt fane. Vanlig setningsform, ingen store bokstaver, ingen midtpunkt.
- Kontrast: en myk skygge over og under teksten på alle atmosfærer, dypere på de lyse.
- Proporsjonene følger skjermhøyden: brettet krymper på lave skjermer, og ledig høyde går mest over brettet.

## 4. Original-paletten, dempet

| Plass | I dag | Ny | Navn |
|---|---|---|---|
| 1 | #00A847 | #3A9A68 | Jade |
| 2 | #1976F5 | #4A7FD0 | Fjord |
| 3 | #E9A000 | #DDA640 | Rav |
| 4 | #B24DE0 | #A673D6 | Lyng |
| 5 | #EF2848 | #D4545F | Rips |
| 6 | #00A0A1 | #3F8F98 | Tang |
| 7 | #EF6918 | #DC7A45 | Kobber |
| 8 | #A4B91B | #A2B24F | Mose |
| 9 | #ED91C7 | #E6A6C6 | Rosa |
| 10 | #76DCFF | #A6D3EE | Is |
| 11 | #7544C4 | #4E4FA3 | Blekk |

Målt med CIEDE2000:
- Snittmetningen går ned fra 66 til 45.
- Den minste forskjellen mellom to farger går opp fra 12,4 til 18,6. I dag ligger lilla og fiolett nærmest hverandre. Med ny palett skilles alle par bedre.
- For rød-grønn fargeblindhet går den minste forskjellen opp fra 2,3 til 4,3. Det er fortsatt lavt. Hvis vi vil løse det helt, trenger regionene et mønster i tillegg til farge.

Fargene alene gjør ikke glasset mykere. I spillet må materialet også bli mer gjennomskinnelig og mindre blankt. Retningen står allerede i Visual V2-mandatet: transmission 0,55 for tomme ruter, 0,75 for tente ruter og 0,2 for utelukkede ruter. Disse verdiene må testes på telefonen før de låses.

## 5. Nye navn i Lyd

Navnene beholder det konkrete i det gamle navnet, som instrument, sted eller stoff. Før de bygges inn må hvert navn sjekkes mot lyden. Et navn som sier Piano må være piano.

### Musikk

| Kode | I dag | Nytt |
|---|---|---|
| MU06 | Sakura-pust | Sakura |
| MU01 | Eterisk hage I | Hagen |
| MU02 | Eterisk hage II | Drivhuset |
| MU03 | Fløyelshimmel | Skumring |
| MU04 | Månehav I | Fjære |
| MU05 | Månehav II | Flo |
| MU07 | Nordlig slør | Vinter |
| MU08 | Ravstrøm I | Rav |
| MU09 | Ravstrøm II | Peis |
| MU10 | Nordlys I | Lyngen |
| MU11 | Nordlys II | Senja |

### Brett fullført

| Kode | I dag | Nytt |
|---|---|---|
| V01 | Lyskrone | Lysekrone |
| V02 | Måneskinnspiano | Piano |
| V03 | Stjernesmie | Smia |
| V04 | Klokkehage | Klokker |
| V05 | Den siste lanternen | Lykta |
| V06 | Fjellfest | Seter |
| V07 | Glassymfoni | Orkester |
| V08 | Stjernehav | Vidde |
| V09 | Urverksjubileum | Spilledåse |
| V10 | Silke og gull | Silke |
| V11 | Soloppgangstempel | Gong |
| V12 | Første lys | Morgen |

### Side fullført

| Kode | I dag | Nytt |
|---|---|---|
| F01 | Morgenmessing | Messing |
| F02 | Sølvfoss | Foss |
| F03 | Steinhjerte | Stein |
| F04 | Krystallkatedral | Katedral |
| F05 | Bambusport | Bambus |
| F06 | Lyskor | Kor |
| F07 | Neonoppstigning | Synth |
| F08 | Silkehorisont | Horisont |
| F09 | Havbølge | Bølge |
| F10 | Urverkstriumf | Urverk |
| F11 | Tempelprosesjon | Tempel |
| F12 | Vind over fjell | Vind |

Ingen av de nye navnene er like hverandre eller like navnene på materialer, paletter og atmosfærer.

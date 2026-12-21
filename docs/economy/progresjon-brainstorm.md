# Progresjon og belønning: oppsummering av brainstorm

Status 21. desember 2026: idéfase. Ingenting er bestemt i detalj, og ingenting er bygget. Dette erstatter tallene i E3 som grunnlag. Prinsippene i `belonningsmotoren-E3.md` om rytmer, raus rekke og kvittering gjelder fortsatt.

## Utgangspunkt

- **Realistisk levetid.** Ingen spiller dette daglig i mange måneder. Innhold og belønninger kan ikke låses bak mange timers spilletid.
- **Samme logikk hele veien.** Hele spillet hviler på samme grunnprinsipp. Bare To lys gir en ny dimensjon. Vi skal derfor ikke kreve for mange brett for ofte, ellers skinner gjentakelsen gjennom for tidlig.
- **To typer spillere skal begge få noe de liker:**
  - Puslespilleren liker selve logikken, som Queens-spillere.
  - Den reisende vil ha progresjon, fremgang og endring.
- **Ingen beregnet løsetid.** Den er forkastet som grunnlag.
- **Ingen nye figurative illustrasjoner som belønning.** De ser KI-laget ut. Vi holder oss til det abstrakte: lys, glass, stjerner, medaljer og det som allerede finnes i Atelier.

## Struktur i spillet

- **Navigasjon:** Familie, så Kapittel, så Brett. Spilleren blar gjennom familiene som i dag.
- **Ingen betegnelser på vanskelighetsgrad** i menyene. Vi holder oss til kapitler og stjerner.
- **Rekkefølgen på familiene følger vanskeligheten:** Klassisk, Formbrett, Lanterner, Sylindre, Kantkoblede lanterner, Delte farger, Kuber, Sfærer. Av de nye: Bikube, Rosett, Torus, Möbius.

## Åpning av innhold

- **Fra start:** første brett i første kapittel i alle familier er åpent.
- **Inne i et kapittel** åpnes brettene ett for ett.
- **Neste kapittel** åpnes med stjerner fra kapittelet før. Kravet bør være en andel av kapittelets maksimum, omtrent en tredjedel. Det tilsvarer bronse på alle brett eller gull på noen få. Den flinke kan dermed hoppe over brett, og den som sliter kommer alltid videre ved å løse alt.
- **Tilgang med lumen:** man kan kjøpe tilgang til enkeltbrett eller hele kapitler. Prisen skal alltid være høyere enn det innholdet kan gi i lumen, inkludert bonuser det kan utløse. Man kjøper bare tilgang, aldri resultater eller belønninger. Stjerner og belønninger får man bare ved å løse brettene selv. Poenget er frihet i hvordan man spiller.
- **Full tilgang for ekte penger:** alle brett kan kjøpes. Det åpner bare tilgang. Prestisje, som gull i hele familier, må fortsatt fortjenes.

## To lys

- **Synlig, men grået ut fra start.** Trykker man på det, får man beskjed om at man må fullføre en familie for å åpne det. Meldingen bør vise hvor nær man er, for eksempel «Nærmest: Klassisk, 4 av 7 kapitler».
- **Åpnes når man har fullført én familie.** Da åpnes første brett i første kapittel i alle To lys-familiene. Deretter fungerer det likt som Ett lys.
- **Eget spor:** egne stjerner, egne kapittelkrav, egen prestisje og egen utregning av vanskelighet. To lys sammenlignes ikke med Ett lys, fordi det krever en annen måte å tenke på. Det er langt mer komplisert enn det skulle tilsi.

## Vanskelighet og stjerner

**Hva som gjør et brett vanskelig:**
- **Synlighet:** sider som henger sammen er vanskeligere enn uavhengige sider, fordi man må tenke over flater man ikke ser. Derfor er Sylindre, Sfærer og Möbius vanskeligere enn de andre.
- **Aksene:** linjer som ikke går rett fram er vanskeligere. Rosett er vanskeligere enn Bikube fordi man må tenke langs en akse som ikke er rett.
- **Fargeområdene:** sterkest av alt. Farger som bare dekker én rute gir svaret av seg selv. Jo færre enruteregioner og jo større fargeområder, jo vanskeligere.

Det vanskeligste brettet er dermed for eksempel en stor Möbius uten enruteregioner.

**Vanskeligheten er relativ til familien.** Et lett Möbius-brett oppleves omtrent som et vanskelig flatt brett.

**Geometrien i tre grupper:**

| Gruppe | Familier |
| --- | --- |
| Lett | Klassisk, Formbrett, Lanterner med uavhengige flater, Bikube |
| Middels | Sylindre, Sfærer, Kuber, Kantkoblede lanterner, Rosett |
| Vanskelig | Möbius, Torus, Lanterner med delte farger |

**Stjerner etter vanskelighet.** I en ideell versjon gir gull på et vanskelig brett flere stjerner enn gull på et lett. Det gir en progresjonsløype for alle, uansett hvor flinke de er. Trappen overlapper, med bronse, sølv og gull:

| | Lett brett | Middels brett | Vanskelig brett |
| --- | --- | --- | --- |
| Lett geometri | 1, 2, 3 | 3, 4, 5 | 5, 6, 7 |
| Middels geometri | 3, 4, 5 | 5, 6, 7 | 7, 8, 9 |
| Vanskelig geometri | 5, 6, 7 | 7, 8, 9 | 9, 10, 11 |

- **Overlappen belønner å prøve noe tyngre.** Bronse på middels gir det samme som gull på lett.
- **Klassen innenfor familien** (lett, middels, vanskelig) kan regnes ut automatisk av koden fra fargeområdene, ved å sammenligne brettene i familien med hverandre. Det krever ingen manuell vurdering av 2 000 brett. Det lagrede målet for deduksjonsteknikk kan brukes til å sjekke at klassene treffer.
- **Stjernene vises for spilleren,** for eksempel «5–7 stjerner», selv om ordene lett, middels og vanskelig ikke brukes.
- **To lys** får sin egen trapp på samme måte.

## Belønningsøyeblikk

Fokuset er hvordan og når belønningen oppleves, ikke de konkrete størrelsene.

**Hvert brett**
- Medalje og stjerner.
- Et eget øyeblikk for perfekt løsning.
- Første brett i en ny familie.

**Hver dag**
- Dagsmål i stjerner, for eksempel «20 stjerner i dag». Det er rettferdig fordi stjernene følger vanskeligheten. I To lys telles egne stjerner, og spilleren kan nå målet i hvilket som helst av sporene.
- Dagens brett.
- Dagens vanskelige brett med ekstra belønning.

**Over flere dager**
- Rekke med merkedager og opptjent frysing.
- Ukemål som drar mot variasjon.

**Progresjonen**
- Neste kapittel åpnet.
- Alle brett i kapittelet løst.
- Alle gull i kapittelet.
- Hele familien fullført, som åpner To lys.

**Synlig underveis**
- «3 stjerner til dagsmålet», «2 stjerner til neste kapittel», «1 kapittel til To lys».

**Lumen** følger stjernene, slik at én trapp styrer både progresjon og valuta. To lys trenger bare ett ekstra tall: lumen per To lys-stjerne.

## Åpent problem: menyen føles ensformig

Å bla gjennom kapittel etter kapittel i en meny som ser lik ut gir ingen følelse av progresjon, fremgang eller endring. Idéer som bruker spillets egne virkemidler (lys og glass), ikke illustrasjoner:

1. **Brettene selv som bildet:** kapitlene viser sine ekte brett i 3D. Uløste er mørkt glass, løste lyser i medaljefargen.
2. **Familien som en vegg av glass som fylles med lys:** én rute per brett, tent i gull, sølv eller bronse etter hvert. Hele fremgangen vises med ett blikk.
3. **Stemningen endrer seg jo lenger inn man kommer:** kapitlene ligger i ulike atmosfærer som allerede finnes i spillet (daggry, natt, nordlys, solnedgang).
4. **Glassfargene endrer seg:** hvert kapittel bruker en egen palett fra spillet.
5. **En vei i stedet for en liste:** det man har tent ligger bak, det mørke ligger foran.
6. **Tall som vokser:** «1 240 lys tent», «38 gull i Klassisk».

Foreløpig vurdering: 2 og 3 sammen gir mest følelse av fremgang for minst risiko.

## Ikke avklart ennå

- Hva de store øyeblikkene (kapittel ferdig, familie ferdig) skal gi, og hvilken rolle lumen og Atelier skal ha i denne modellen.
- Om lanterner med fire uavhengige sider skal gi flere stjerner fordi de er mer arbeid, selv om de ikke er vanskeligere.
- Hvordan brettene i en familie fordeles på kapitler når vanskeligheten regnes ut fra fargeområdene, og hva som skjer med brett som ikke får plass.
- Hvilken idé for menyen som velges.

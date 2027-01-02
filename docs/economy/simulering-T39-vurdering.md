# Vurdering av økonomisimuleringen T3.9 (E1.3)

**Grunnlag:** docs/economy/simulering-T39.md, generert 27.12.2026 av tests/browser/economySim.spec.ts med spillets egen økonomimotor og prisfil. Ingen priser er endret. Forslagene under krever eiers godkjenning.

## Akseptansekriterier

| Kriterium | Resultat | Status |
|---|---|---|
| Alle ordinære familier kan nås uten ekte penger | 0 låste kapitler i alle profiler | Bestått |
| Bronse-spiller havner ikke i progresjonslås | 0 låste kapitler, 0 tvungne kjøp | Bestått |
| Ingen obligatoriske kjøp over det spilleren har | Ingen obligatoriske kjøp finnes. Laveste saldo er 0 ved start | Bestått |
| Gull gir merkbar økonomisk fordel | Gull 93 865 mot bronse 60 088 lumen (+56 %) | Bestått |
| Atelier er oppnåelig, men ikke for billig | Oppnåelig for alle. Se funn 1 om «for billig» | Delvis |
| Samme prestasjon gir ikke ubegrenset lumen | Ny runde med samme medalje gir 0. Arkiv gir negativt netto for alle unntatt gull | Bestått |
| Simuleringen bruker produksjonens motor og prisfil | G13.settle, GLEconomy og geometribanken direkte | Bestått |

De automatiske kriteriene kjøres i CI ved hvert bygg.

## Funn

**1. Valutaoverskudd (vesentlig).** Selv en spiller som bare tar bronse, tjener 60 088 lumen på kampanjen. Det er 160 % av hele Atelier (37 500). Gullspilleren tjener 250 %. I tillegg kommer Dagens med 49–61 lumen per dag. Etter at Atelier er kjøpt, har lumen få bruksområder. Det svekker verdien av belønningene, og det gjør kjøpte lumenpakker lite attraktive.

**2. Ubalanse mellom familiene (vesentlig).** Belønningen per brett følger brettets estimerte tid, altså størrelsen, og ikke den logiske vanskeligheten. For Middels erfaren-profilen gir Formet 10 lumen per brett og Klassisk 12, mens Kube gir 92 og Lanterne med delte farger 61. Det er en forskjell på opptil 9 ganger. Kube står alene for 17 404 lumen, nesten en tredjedel av opptjeningen i de vanlige familiene. Dette henger sammen med E3, belønning etter logikk i stedet for tid, og med D03, vanskelighet på tre akser.

**3. Ingen økonomiske flaskehalser.** Kapitler åpnes når forrige er fullført, så ingen profil trenger lumen for å komme videre. Det er aldri mer enn 10 brett mellom hver opplåsing. Lumen er dermed bare en belønningsvaluta, ikke en progresjonsvaluta. Det er i tråd med kravet om at monetisering ikke skal være nødvendig, men det betyr at lumen ikke har noen rolle i progresjonen.

**4. Avslør er overkommelig.** En spiller som kjøper Avslør på hvert femte brett, bruker 5 780 lumen, og tapte gullmedaljer koster omtrent 1 000 lumen til. Til sammen er det rundt 9 % av opptjeningen. Ingen blir stående fast.

**5. Arkivet er et forbruk, ikke en kilde.** Netto per dag er −7 for bronse, −2 for sølv og +2 for gull. Arkivet kan ikke brukes til å tjene lumen. For bronse- og sølvspillere er det et tap, så det er lite attraktivt for dem.

**6. Geometri gir 14 139–21 751 lumen.** Det tilsvarer 24–30 % av totalen, og To lys gir omtrent dobbelt så mye som Ett lys.

## Forslag til prisjusteringer (ikke innført)

1. **Mot overskuddet (funn 1), velg én retning:**
   - a) Flere ting å bruke lumen på. Nye brettpakker er det mest naturlige, og det passer planen om brettutvidelse som lumenforbruk.
   - b) Lavere opptjening. For eksempel å senke `rate` i config.json. Simuleringen kan kjøres på nytt med en ny verdi før noe besluttes.
   - c) Høyere priser i Atelier. Dette anbefales ikke, siden du nettopp har gjort prisene flate fordi varene har lik kvalitet.
2. **Mot ubalansen (funn 2):** Vurder E3, belønning etter logisk vanskelighet, når vanskelighetsmodellen i fase 5 er på plass. Da kan vektene kalibreres mot de målte logikkverdiene i stedet for størrelse.
3. **Arkivet (funn 5):** Vurder en lavere arkivpris for bronse- og sølvspillere, eller en fast pris. Dette er bare aktuelt hvis arkivet skal være mer enn et lumenforbruk.

## Begrensninger

- Fordelingen av medaljer i profilene er antatt, ikke målt.
- Spilleren løser brettene i fast rekkefølge, familie for familie.
- Kjøp av geometrikapitler er ikke simulert, fordi gratisveien alltid er åpen.
- Reklame og kjøpt lumen er ikke med. De kan simuleres separat.
- Dagens og arkivet er regnet for 30 dager.

# Appinnhold i Play Console

Svar for skjemaene under **Policy > Appinnhold**. Grunnlaget er det koden faktisk gjør: spillet bruker ikke nett, har ingen analyse, ingen reklame og ingen konto. Alt lagres på enheten.

Jeg er ikke advokat. Svarene under er et utkast ut fra hvordan koden virker. Du er selv ansvarlig for det som sendes inn.

## Personvernerklæring

URL: `https://martibal.github.io/glasslight/privacy/`

## Annonser

Inneholder appen annonser? **Nei.**

## Apptilgang

Er hele appen tilgjengelig uten spesiell tilgang? **Ja, all funksjonalitet er tilgjengelig uten innlogging.**

## Innholdsvurdering (IARC-spørreskjema)

- Kategori: **Spill**
- Vold, blod, skremmende innhold: **Nei**
- Seksuelt innhold, nakenhet: **Nei**
- Banning, grovt språk: **Nei**
- Narkotika, alkohol, tobakk: **Nei**
- Gambling eller simulert gambling: **Nei** (lumen kjøpes for faste beløp og gir faste varer, det finnes ingen tilfeldige premier eller loot-bokser)
- Brukere kan kommunisere eller dele innhold med hverandre: **Nei** (deling av resultatbilde går via Androids delingsmeny, ikke via spillet)
- Deler brukerens posisjon: **Nei**
- Digitale kjøp: **Ja** (lumen i appen)

Forventet resultat: PEGI 3 / alle aldre, med merknaden «Kjøp i appen».

## Målgruppe og innhold

- Målgruppe: **13 år og eldre** anbefales. Velger du også under 13, havner appen under Families-reglene, som krever mer (bl.a. godkjente SDK-er og ekstra gjennomgang). Spillet samler ikke inn data, så det er mulig, men det er enklest å starte med 13+.
- Appen er ikke rettet spesielt mot barn.

## Datasikkerhet

- Samler eller deler appen noen av de nødvendige brukerdatatypene? **Nei.**

Begrunnelse: «samle inn» betyr i Googles definisjon å overføre data fra enheten. Glasslight overfører ingenting. Kjøpsreferansen fra Google Play lagres bare lokalt for å hindre dobbel tildeling. Betalingen behandles av Google Play selv.

Androids egen sikkerhetskopi (allowBackup) kan ta med spilldata til brukerens Google-konto. Den styres av brukeren og systemet, ikke av appen. Om du vil være helt sikker, kan sikkerhetskopi slås av i `AndroidManifest.xml`, men da mister spillerne fremgangen ved bytte av telefon.

## Offentlige myndigheter, finans, helse, nyheter

Ikke aktuelt. Svar **Nei** på alle.

## Kjøp i appen (Monetarisering > Produkter > Appprodukter)

Opprett tre engangsprodukter (forbruksvarer). Produkt-ID-ene må være nøyaktig disse, de ligger i koden:

| Produkt-ID | Navn | Beskrivelse | Pris (forslag) |
| --- | --- | --- | --- |
| `lumen_small` | 1 000 lumen | 1 000 lumen til atelier, tilgang og arkiv | 29 kr |
| `lumen_medium` | 3 000 lumen | 3 000 lumen til atelier, tilgang og arkiv | 79 kr |
| `lumen_large` | 7 500 lumen | 7 500 lumen til atelier, tilgang og arkiv | 179 kr |

Mengden lumen kommer fra `src/economy/config.json`. Endres den der, må navnet i Play Console endres også.

Startpakken (`starter`) er ikke med i første versjon. Den vises bare i testbygg i dag.

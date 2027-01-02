# Fase 5B: plan for brettrekkefølge og utskifting

Generert av tools/difficulty/plan5b.py med vanskelighetsmodell v1, 28.12.2026. Ingenting er endret i spillet ennå. Dette er planen som skal godkjennes.

## Fremgangsmåte

- Størrelsestrappen i hver familie står: plassen som har et 6×6-brett i dag, får et 6×6-brett.
- Et brett bytter kapittel bare når det rydder opp i et brudd på T5.3, og da bare med et brett av samme størrelse i kapittelet før eller etter. Det letteste av de to havner først.
- Begge kapitlene må fortsatt følge symmetriregelen fra fase 4.
- Bare kapitler som får nye brett, ordnes på nytt inni. Der stiger vanskeligheten, og har kapittelet minst seks brett av samme størrelse, settes det nest letteste etter midten som pusterom. Alle andre kapitler beholder rekkefølgen sin.
- Bare brett innenfor samme familie flyttes. ID-er, medaljer og lumen beholdes, og åpne kapitler forblir åpne.

## Resultat av ny rekkefølge

| Familie | Hopp over 20, før → etter | Trivielle kapitler, før → etter | Overskytende trivielle etter | Stor spredning, før → etter | Logikkmedian per kapittel etter |
|---|---|---|---:|---|---|
| Klassisk | 1 → 1 | 1 → 0 | 0 | 3 → 2 | 6 46 63 60 62 78 80 |
| Formet | 1 → 1 | 3 → 3 | 4 | 2 → 1 | 10 27 17 44 55 51 49 56 61 |
| Lanterne | 0 → 0 | 3 → 1 | 1 | 1 → 1 | 22 25 26 22 34 32 45 48 47 46 51 52 49 51 56 55 55 55 69 68 |
| Sylinder | 2 → 0 | 3 → 3 | 4 | 3 → 2 | 8 20 34 31 50 69 86 88 |
| Kantkoblet lanterne | 0 → 0 | 4 → 3 | 4 | 1 → 0 | 15 21 21 31 35 26 44 36 46 47 48 52 53 49 48 68 69 71 |
| Lanterne delte farger | 0 → 0 | 1 → 1 | 1 | 2 → 1 | 27 28 35 29 46 47 35 54 55 46 61 59 48 67 69 77 |
| Kube | 0 → 0 | 2 → 1 | 1 | 0 → 0 | 12 23 25 21 33 27 44 41 50 56 60 58 56 60 62 63 65 75 74 |
| Sfære | 1 → 0 | 1 → 1 | 3 | 2 → 0 | 6 12 30 44 40 50 56 66 84 84 85 85 85 |
| Klassisk To lys | 1 → 0 | 0 → 0 | 0 | 0 → 0 | 10 27 44 56 67 78 84 |
| Formet To lys | 1 → 1 | 0 → 0 | 0 | 0 → 0 | 11 41 60 62 75 75 79 |
| Sylinder To lys | 1 → 0 | 0 → 0 | 0 | 0 → 0 | 19 36 56 74 80 73 78 87 |
| Kube To lys | 2 → 1 | 0 → 0 | 0 | 0 → 0 | 11 42 57 74 84 89 |
| Sfære To lys | 1 → 1 | 0 → 0 | 0 | 0 → 0 | 9 41 61 71 81 78 83 90 |
| Rosett | 1 → 1 | 1 → 1 | 3 | 1 → 0 | 10 18 44 52 54 72 70 60 |
| Rosett To lys | 0 → 0 | 3 → 3 | 16 | 0 → 0 | 8 13 16 14 32 32 |
| Bikube | 1 → 1 | 0 → 0 | 0 | 1 → 1 | 19 25 49 64 75 71 81 86 |
| Bikube To lys | 0 → 0 | 3 → 3 | 15 | 0 → 0 | 7 6 12 10 29 31 |
| Möbius | 1 → 1 | 1 → 1 | 3 | 1 → 1 | 10 18 52 54 60 68 71 80 |
| Möbius To lys | 0 → 0 | 4 → 4 | 21 | 0 → 0 | 7 7 8 14 16 28 |
| Torus | 1 → 1 | 1 → 0 | 0 | 0 → 0 | 10 25 45 56 59 58 74 60 |
| Torus To lys | 0 → 0 | 5 → 5 | 25 | 0 → 0 | 10 12 12 13 13 30 |

**Samlet:** hopp 15 → 9, trivielle kapitler 36 → 30, overskytende trivielle brett 125 → 101, kapitler med stor spredning 17 → 9. 346 brett får ny plass. Av dem bytter 109 kapittel, resten får bare ny plass i sitt eget kapittel.

## Ubrukte brett

30 brett finnes i dataene uten å brukes i kapitler, Dagens, Mesterprøve eller pakker. Alle består kontrollene fra fase 4. 6 av dem er ikke trivielle og kan erstatte trivielle brett i sin familie (Klassisk To lys og Formet To lys).

## Det som gjenstår etter ny rekkefølge

| Familie | Overskytende trivielle | Hopp som gjenstår | Ubrukte brett som kan brukes | Nye brett som trengs |
|---|---:|---|---:|---:|
| Klassisk | 0 | kap. 2 (6→46) | 0 | 3 |
| Formet | 4 | kap. 4 (17→44) | 0 | 7 |
| Lanterne | 1 | – | 0 | 1 |
| Sylinder | 4 | – | 0 | 4 |
| Kantkoblet lanterne | 4 | – | 0 | 4 |
| Lanterne delte farger | 1 | – | 0 | 1 |
| Kube | 1 | – | 0 | 1 |
| Sfære | 3 | – | 0 | 3 |
| Formet To lys | 0 | kap. 2 (11→41) | 0 | 3 |
| Kube To lys | 0 | kap. 2 (11→42) | 0 | 3 |
| Sfære To lys | 0 | kap. 2 (9→41) | 0 | 3 |
| Rosett | 3 | kap. 3 (18→44) | 0 | 6 |
| Rosett To lys | 16 | – | 0 | 16 |
| Bikube | 0 | kap. 3 (25→49) | 0 | 3 |
| Bikube To lys | 15 | – | 0 | 15 |
| Möbius | 3 | kap. 3 (18→52) | 0 | 6 |
| Möbius To lys | 21 | – | 0 | 21 |
| Torus | 0 | kap. 3 (25→45) | 0 | 3 |
| Torus To lys | 25 | – | 0 | 25 |

Et hopp som gjenstår, betyr at familien mangler brett i vanskelighetsintervallet mellom de to kapitlene. Tre brett per hopp er nok til å flytte medianen i et kapittel med ti brett over midtpunktet av hoppet.

Tre brett per hopp er et anslag. Det faktiske antallet måles når de nye brettene finnes, og blir aldri høyere enn planen uten ny godkjenning.

**Minste antall nye brett: 128.** Hvert nytt brett får samme form og størrelse som brettet det erstatter, skal bestå alle krav fra fase 4, og velges i det manglende intervallet. Brettene som tas ut, er de trivielle eller de som ligger lengst fra kapittelets ønskede nivå.

**Valg for eier: hoppet ut av introduksjonskapitlet.** 12 av de nye brettene skyldes hopp fra kapittel 1 til 2, der kapittel 1 er en bevisst lett introduksjon. Grensen for trivielle brett gjelder allerede først etter introduksjonskapitlet. Gjelder samme unntak for hopp, trengs 116 nye brett.

## Til godkjenning

1. Ny rekkefølge som over, med lagringsrevisjon 7: åpne kapitler forblir åpne, medaljer følger brettet, og lumen er urørt.
2. Utskiftingsplanen: 128 nye brett, eller 116 med unntak for hoppet ut av introduksjonen, generert og lagt inn i én operasjon.

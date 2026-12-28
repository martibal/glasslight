# Fase 5A: vanskelighetsanalyse

Generert av tools/difficulty/model5a.py og report5a.py, 28.12.2026. Alle 3 148 brett er målt. Ingen vekter er tatt i bruk i spillet. Modellen nederst er et forslag til godkjenning (T5.1b).

## Hva som er målt

Hvert brett løses steg for steg med samme teknikkstige som kvalitetskontrollen i fase 4. Etter hvert steg leses tilstanden på nytt, fordi en region endrer logisk verdi når kandidater forsvinner (T5.1). Det som måles:

- **Tvungne regioner:** gjenværende kandidater er nøyaktig det regionen trenger.
- **Akselåste regioner:** kandidatene ligger på én rad, kolonne eller ring.
- **Flerakseregioner:** resten.
- **Kandidater per lys:** hvor mange ruter som fortsatt er mulige per lys som gjenstår.
- **Avanserte steg per lys:** steg som ikke er enkeltplass, form eller reservasjon.
- **Flaskehalser:** ganger de enkle stegene var oppbrukt før neste avanserte slutning.
- **Prøver og dybde:** antall motsigelsesbevis og lengste kjede inni ett.
- **Enkel løsningsandel:** andel lys funnet før første avanserte steg.

## Fordeling i hele banken

| Mål | Ett lys p10 / median / p90 | To lys p10 / median / p90 |
|---|---|---|
| Steg | 9 / 24 / 48 | 17 / 32 / 45 |
| Avanserte steg per lys | 0 / 0.08 / 0.88 | 0 / 0.25 / 1.1 |
| Flaskehalser | 0 / 1 / 3 | 0 / 2 / 6 |
| Prøver (motsigelsesbevis) | 0 / 0 / 0 | 0 / 1 / 12 |
| Lengste kjede i en prøve | 0 / 0 / 0 | 0 / 3 / 13 |
| Enkel løsningsandel | 0.12 / 0.8 / 1 | 0.05 / 0.25 / 1 |
| Tvungne regioner, snitt gjennom løsningen | 0.11 / 0.21 / 0.39 | 0.06 / 0.1 / 0.17 |
| Akselåste regioner, snitt | 0.22 / 0.41 / 0.58 | 0.09 / 0.21 / 0.36 |
| Flerakseregioner, snitt | 0.21 / 0.36 / 0.51 | 0.52 / 0.68 / 0.81 |
| Kandidater per lys, snitt | 3.09 / 3.91 / 6.73 | 2.76 / 3.34 / 4.33 |

Ett lys trenger aldri prøving: banken løses med enkeltplass, reservasjon, «ser hele gruppen» og par. To lys trenger minst én prøve i 552 av 995 brett (55 %).

## Kontroll av T5.1: akselåste regioner gjør brettet lettere

Innenfor samme form, størrelse og antall lys henger flere flerakseregioner sammen med flere avanserte steg per lys i 33 av 40 grupper med minst 30 brett (korrelasjon over 0,1). Median korrelasjon: 0.29. Unntakene er først og fremst de vanlige lanternene, der sammenhengen er svak eller negativ. Modellen under rangerer derfor et brett med regioner på én akse som lettere når øvrige forhold er like, slik T5.1 krever.

## Forslag til modell (til godkjenning)

Tre akser, hver 0–100. Hvert mål gjøres om til persentil blant brett med samme antall lys, slik at Ett lys og To lys har hver sin skala. Høyeste teknikk og topologi er allerede på en fast skala. Aksen er et vektet gjennomsnitt.

| Akse | Mål og foreslått vekt |
|---|---|
| Logikk | Høyeste teknikk 30 %, avanserte steg per lys 25 %, flaskehalser 15 %, prøver 10 %, dybde 10 %, 1 − enkel løsningsandel 10 % |
| Arbeidsmengde | Steg 40 %, ruter 30 %, kandidater per lys 30 % |
| Orientering | Topologi 40 %, antall sider 20 %, flerakseandel 25 %, aksespenn 15 % |

Topologiverdier (orientering): flat 0, Formet 0,15, sylinder 0,4, lanterne 0,5, Rosett 0,5, sfære 0,6, Bikube 0,6, kantkoblet lanterne 0,7, Möbius og Torus 0,8, delte farger 0,8, kube 0,9.

Kapitler sorteres etter logikk (T5.3). Arbeidsmengde og orientering brukes til pusterom og for å unngå at et kapittel blir tungt på alle tre aksene samtidig.

## Hva fordelingen viser per kapittel

Full tabell per familie og kapittel står i kapitler-5A.md. Med de foreslåtte vektene:

- **Store hopp** (logikkmedianen stiger mer enn 20 fra forrige kapittel): 13 kapitler. Formet 4 (26→53), Formet To lys 2 (19→45), Formet To lys 3 (45→65), Klassisk 3 (26→59), Klassisk To lys 2 (15→36), Kube 7 (26→46), Kube To lys 2 (19→54), Möbius 3 (26→58), Rosett 3 (26→54), Sfære 3 (26→53), Sfære To lys 2 (19→46), Sylinder To lys 2 (19→46).
- **Fall** (logikkmedianen synker mer enn 10): 0 kapitler. 
- **Mange trivielle brett** (over halvparten uten avansert steg, etter kapittel 1): 30 kapitler. Bikube 2 (7 av 10), Bikube To lys 2 (10 av 10), Bikube To lys 4 (6 av 10), Formet 2 (8 av 10), Formet 3 (6 av 10), Kantkoblet lanterne 2 (10 av 10), Kantkoblet lanterne 3 (8 av 10), Klassisk 2 (6 av 10), Kube 2 (10 av 10), Kube 3 (9 av 10), Kube 4 (7 av 10), Kube 6 (6 av 10).

Et fall kan være et planlagt pusterom. Det er derfor ikke automatisk en feil.

## Teknikkene kommer i riktig rekkefølge (T5.8)

Kapittelet der hver teknikk først trengs, per familie:

| Familie | Første kapittel per teknikk |
|---|---|
| Bikube | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 5 |
| Bikube To lys | form 1, enkeltplass 1, reservasjon 3, telling 3 |
| Formet | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 9 |
| Formet To lys | form 1, enkeltplass 1, telling 1, reservasjon 1, blokker 2, ser hele gruppen 2, kort prøve 3 |
| Kantkoblet lanterne | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 16 |
| Klassisk | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 5 |
| Klassisk To lys | form 1, enkeltplass 1, reservasjon 2, telling 2, blokker 2, ser hele gruppen 3, kort prøve 3 |
| Kube | enkeltplass 1, reservasjon 1, ser hele gruppen 3, par 12 |
| Kube To lys | form 1, enkeltplass 1, reservasjon 1, telling 2, ser hele gruppen 2, blokker 2, kort prøve 3 |
| Lanterne | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 17 |
| Lanterne delte farger | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 14 |
| Möbius | enkeltplass 1, reservasjon 1, ser hele gruppen 2, par 6 |
| Möbius To lys | form 1, enkeltplass 1, reservasjon 2, ser hele gruppen 4, telling 4 |
| Rosett | enkeltplass 1, reservasjon 1, ser hele gruppen 2, par 6 |
| Rosett To lys | form 1, enkeltplass 1, reservasjon 1, telling 3 |
| Sfære | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 6 |
| Sfære To lys | form 1, enkeltplass 1, reservasjon 1, telling 1, ser hele gruppen 2, blokker 2, kort prøve 3 |
| Sylinder | enkeltplass 1, reservasjon 1, ser hele gruppen 1, par 5 |
| Sylinder To lys | form 1, enkeltplass 1, telling 1, reservasjon 1, ser hele gruppen 2, blokker 2, kort prøve 3 |
| Torus | enkeltplass 1, reservasjon 1, ser hele gruppen 2, par 6 |
| Torus To lys | form 1, enkeltplass 1, reservasjon 1, telling 5, blokker 5, ser hele gruppen 5, kort prøve 5 |

## Forslag til grenser for T5.3 (til godkjenning)

Observerte endringer i logikkmedian mellom kapitler: p10 -1, median 3, p90 16.

| Grense | Forslag |
|---|---|
| Største økning mellom to kapitler | 20 logikkpoeng |
| Minste økning over tre kapitler | 10 logikkpoeng |
| Største andel trivielle brett per kapittel etter kapittel 1 | 30 % |
| Største andel svært krevende brett (logikk over familiens p90) per kapittel | 30 %, unntatt siste kapittel |
| Pusterom | ett lettere brett per kapittel, plassert etter midten |
| Tillatt variasjon i et kapittel (p90 − p10 i logikk) | høyst 45 |

## Det som trengs fra eier

1. Godkjenne, eller justere, de tre aksene og vektene.
2. Godkjenne, eller justere, grensene for T5.3.
3. Da kan 5B starte: kapitlene sorteres innenfor grensene, og eventuelle brettutskiftinger samles.

Egne løsetider (B4) brukes etterpå som sekundær kontroll. Da trenger jeg en eksport fra telefonen din, via målevisningen.

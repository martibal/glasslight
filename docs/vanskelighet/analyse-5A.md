# Fase 5A: vanskelighetsanalyse (revidert)

Generert av tools/difficulty/model5a.py og report5a.py, 28.12.2026. Alle 3 148 brett er målt på nytt med rettet måleverktøy. To modeller sammenlignes: A er det første forslaget, og B er revisjonen der regionstruktur og akselåsing inngår i logikken. Ingen vekter er tatt i bruk i spillet.

## Rettelser i måleverktøyet

- **Akselåsing tar hensyn til aksens lyskvote.** Regionens behov måles mot linjens gjenværende behov. En region som tar hele kvoten, låser linjen fullt.
- **Resonnementslengde** er nytt mål: lengste rekke steg uten nytt lys, også utenfor prøver.
- **Kandidatkonfigurasjoner** er nytt mål: antall gyldige plasseringer av regionens gjenværende lys, uten berøring, i log2 og som snitt gjennom løsningen.
- **Enkel løsningsandel** leses nå av før steget.
- **Null gir persentil 0.** I første versjon fikk en indikator som var null for alle brett 0,5, noe som ga Ett lys en fast pluss på 10 poeng.
- **Skalaen er frosset i tools/difficulty/scale-v1.json.** Nye brett flytter ikke scoren til eksisterende brett. En ny kalibrering gir scale-v2.
- **Høyeste teknikk er den laveste som er nok.** For hvert brett er det kontrollert at løseren blir stående når alle teknikker under den høyeste brukes: 3148 av 3148 brett.

## Fordeling i hele banken

| Mål | Ett lys p10 / median / p90 | To lys p10 / median / p90 |
|---|---|---|
| Steg | 9 / 24 / 48 | 17 / 32 / 45 |
| Avanserte steg per lys | 0 / 0.08 / 0.88 | 0 / 0.25 / 1.1 |
| Flaskehalser | 0 / 1 / 3 | 0 / 2 / 6 |
| Resonnementslengde (steg uten nytt lys) | 1 / 3 / 14 | 3 / 7 / 16 |
| Motsigelsesbevis | 0 / 0 / 0 | 0 / 1 / 12 |
| Lengste kjede i et motsigelsesbevis | 0 / 0 / 0 | 0 / 3 / 13 |
| Enkel løsningsandel | 0.12 / 0.8 / 1 | 0.05 / 0.25 / 1 |
| Tvungne regioner, snitt | 0.11 / 0.21 / 0.39 | 0.06 / 0.1 / 0.17 |
| Låsestyrke, snitt | 0.22 / 0.4 / 0.57 | 0.07 / 0.17 / 0.31 |
| Ulåste regioner, snitt | 0.21 / 0.36 / 0.51 | 0.57 / 0.72 / 0.84 |
| Kandidatkonfigurasjoner per region (log2), snitt | 1.18 / 1.41 / 1.65 | 1.97 / 2.44 / 2.91 |
| Kandidater per lys, snitt | 3.09 / 3.91 / 6.73 | 2.76 / 3.34 / 4.33 |

Ett lys trenger aldri motsigelsesbevis. To lys trenger minst ett i 552 av 995 brett (55 %).

**T5.1, akselåsing gjør brettet lettere.** Innenfor samme form, størrelse og antall lys gir flere ulåste regioner flere avanserte steg per lys i 33 av 40 grupper med minst 30 brett (korrelasjon over 0,1, median 0.30).

## Modell A og modell B

| Logikk | A (første forslag) | B Ett lys | B To lys |
|---|---|---|---|
| Regionstruktur og akselåsing (ulåste regioner) | – | 30 % | 25 %, sammen med kandidatkonfigurasjoner |
| Avanserte steg per lys | 25 % | 25 % | 20 % |
| Motsigelsesbevis og resonnementslengde | 20 % (prøver 10, dybde 10) | – | 20 % (prøver, dybde og lengde, likt) |
| Høyeste teknikk | 30 % | 15 % | 15 % |
| Flaskehalser | 15 % | 15 % | 10 % |
| 1 − enkel løsningsandel | 10 % | 15 % | 10 % |

Arbeidsmengden er lik i begge modellene: steg 40 %, ruter 30 %, kandidater per lys 30 %. I B flyttes akselåsingen fra orientering til logikk, og orientering blir topologi 50 %, sider 30 % og aksespenn 20 %. Et stort kubebrett får dermed ikke høyere logikk av størrelsen alene.

- **Ett lys:** rangeringen av logikk i A og B samsvarer med Spearman 0.92.
- **To lys:** rangeringen av logikk i A og B samsvarer med Spearman 0.97.
- **Familiene der B rangerer mest annerledes enn A:** Torus To lys (0.54), Bikube To lys (0.81), Möbius To lys (0.82), Rosett To lys (0.84), Möbius (0.87), Formet (0.90).
- **Kube mot små flate brett, Ett lys:** logikkmedianen er 39 mot 49 i A, og 52 mot 54 i B.

## Kapittelprogresjon mot T5.3

Trivielt i B: ingen avanserte steg, og logikk under 20. Det betyr lite regionstruktur. Et brett uten avanserte steg men med mange ulåste regioner er altså ikke trivielt.

| Grense (godkjent 28.12.2026) | Kapitler utenfor, A | Kapitler utenfor, B |
|---|---:|---:|
| Økning over 20 mellom to kapitler (krav) | 20 | 15 |
| Over 30 % trivielle etter introduksjonskapitlet (krav) | 52 | 36 |
| Over 30 % svært krevende før siste kapittel (utgangspunkt) | 6 | 5 |
| p90 − p10 over 45 i et kapittel (foreløpig) | 10 | 17 |
| Under 10 i økning over tre kapitler (veiledende) | 57 | 54 |

**Hopp i B:** Klassisk 3 (21→63), Formet 4 (17→45), Sylinder 3 (13→34), Sylinder 7 (54→86), Sfære 3 (5→42), Klassisk To lys 2 (10→32), Formet To lys 2 (11→45), Sylinder To lys 2 (19→44), Sfære To lys 2 (9→42), Kube To lys 2 (11→52), Kube To lys 4 (56→79), Rosett 3 (12→44), Bikube 4 (37→64), Möbius 3 (16→52), Torus 3 (14→54).

**Trivielle kapitler i B:** Klassisk 2 (5 av 10), Formet 2 (6 av 10), Formet 3 (5 av 10), Formet 4 (4 av 10), Lanterne 2 (4 av 10), Lanterne 4 (4 av 10), Lanterne 6 (4 av 10), Sylinder 2 (7 av 10), Sylinder 3 (4 av 10), Sylinder 4 (4 av 10), Kantkoblet lanterne 2 (8 av 10), Kantkoblet lanterne 3 (4 av 10), Kantkoblet lanterne 4 (5 av 10), Kantkoblet lanterne 6 (4 av 10), Lanterne delte farger 3 (4 av 10), Kube 4 (4 av 10), Kube 6 (4 av 10), Sfære 2 (9 av 10), Rosett 2 (7 av 10), Rosett To lys 2 (10 av 10), Rosett To lys 3 (9 av 10), Rosett To lys 4 (6 av 10), Bikube To lys 2 (10 av 10), Bikube To lys 3 (7 av 10), Bikube To lys 4 (7 av 10), Möbius 2 (7 av 10), Möbius To lys 2 (10 av 10), Möbius To lys 3 (10 av 10), Möbius To lys 4 (7 av 10), Möbius To lys 5 (6 av 10), Torus 2 (8 av 10), Torus To lys 2 (9 av 10), Torus To lys 3 (9 av 10), Torus To lys 4 (10 av 10), Torus To lys 5 (8 av 10), Torus To lys 6 (4 av 10).

Full tabell per kapittel med A og B side om side står i kapitler-5A.md.

## Det som trengs fra eier

1. Godkjenne modell B, eller justere vektene. Endelige vekter godkjennes samlet før 5B.
2. B9, målgruppen: bekreftes av eier.

Etter godkjenningen er planen for 5B: kapitlene sorteres innenfor grensene, med pusterom etter midten. Brettutskiftinger samles i én runde, og ID-ene til brett som ikke endres, beholdes.

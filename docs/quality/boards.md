# Brettkvalitet (fase 4)

Generert av tools/validate/boards.py, som kjøres i CI ved hver endring. Tallene under gjelder hele banken.

| Kontroll | Resultat |
|---|---|
| Brett kontrollert | 3148 |
| Nøyaktig én løsning (T4.2) | 3148 av 3148 |
| Løst med teknikkstigen (T4.3) | 3148 av 3148 |
| Like oppgaver (T4.5) | 0 |
| Brudd på symmetriregelen (T4.6) | 17 |
| Ugyldige regioner (T4.7) | 0 |
| Blokksøk inni en antakelse (B3, til vurdering) | 0 |

## Høyeste nødvendige teknikk, Ett lys

| Familie | Brett | enkeltplass | reservasjon | ser hele gruppen | par | prøve |
|---|---:|---:|---:|---:|---:|---:|
| Klassisk | 185 | 14 | 39 | 110 | 22 | 0 |
| Formet | 130 | 13 | 42 | 72 | 3 | 0 |
| Lanterne | 231 | 9 | 70 | 134 | 18 | 0 |
| Sylinder | 197 | 16 | 79 | 79 | 23 | 0 |
| Kantkoblet lanterne | 331 | 15 | 97 | 191 | 28 | 0 |
| Lanterne delte farger | 285 | 16 | 87 | 166 | 16 | 0 |
| Kube | 279 | 15 | 81 | 149 | 34 | 0 |
| Sfære | 195 | 12 | 50 | 76 | 57 | 0 |
| Rosett | 80 | 1 | 20 | 50 | 9 | 0 |
| Bikube | 80 | 1 | 21 | 34 | 24 | 0 |
| Möbius | 80 | 1 | 22 | 46 | 11 | 0 |
| Torus | 80 | 1 | 21 | 49 | 9 | 0 |

## Høyeste nødvendige teknikk, To lys

| Familie | Brett | enkeltplass | form | reservasjon | telling | blokker | ser hele gruppen | kort prøve | lang prøve |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Klassisk | 273 | 0 | 25 | 5 | 10 | 15 | 27 | 191 | 0 |
| Formet | 262 | 0 | 13 | 4 | 3 | 10 | 23 | 209 | 0 |
| Sylinder | 80 | 0 | 3 | 3 | 6 | 2 | 10 | 56 | 0 |
| Kube | 60 | 0 | 1 | 9 | 2 | 1 | 10 | 37 | 0 |
| Sfære | 80 | 0 | 3 | 4 | 3 | 4 | 8 | 58 | 0 |
| Rosett | 60 | 0 | 31 | 6 | 23 | 0 | 0 | 0 | 0 |
| Bikube | 60 | 0 | 35 | 4 | 21 | 0 | 0 | 0 | 0 |
| Möbius | 60 | 0 | 36 | 8 | 15 | 0 | 1 | 0 | 0 |
| Torus | 60 | 0 | 40 | 12 | 7 | 0 | 0 | 1 | 0 |

## For mange brett med samme løsningsmønster (venter på beslutning)

Kan bare rettes med nye brett. Rapporteres, men stopper ikke bygget før eier har godkjent utskiftingen (ENFORCE_CAP i tools/validate/boards.py).

- Klassisk, kapittel 2: A2_small, R4gen_0_9319b479c55ba3ada99b, bank43_classic_011, R4gen_0_a33bdebaceada3862446, small_p01, small_p02, cal38_classic_003: 7 brett med samme løsningsmønster, grensen er 4 (3 mulige mønstre)
- Klassisk, kapittel 4: quality48_classic_004, R4gen_0_823228824a627a602378, R4gen_0_e2ff8f8e1653970d6498: 3 brett med samme løsningsmønster, grensen er 2 (10 mulige mønstre)
- Klassisk, kapittel 5: R4gen_0_7815f66aa0530f869eb7, R4gen_0_e484acb319cc04e60273, R4gen_0_ac81121b9e82a06f1e06: 3 brett med samme løsningsmønster, grensen er 2 (10 mulige mønstre)
- Formet, kapittel 1: bank43_shaped_001, bank43_shaped_015, bank43_shaped_025, cal38_shaped_004, cal38_shaped_024, cal39_shaped_024, bank42_shaped_002: 7 brett med samme løsningsmønster, grensen er 2 (8 mulige mønstre)
- Formet, kapittel 1: bank43_shaped_001, bank43_shaped_015: samme løsningsmønster to brett på rad
- Formet, kapittel 1: bank43_shaped_015, bank43_shaped_025: samme løsningsmønster to brett på rad
- Formet, kapittel 1: bank43_shaped_025, cal38_shaped_004: samme løsningsmønster to brett på rad
- Formet, kapittel 1: cal38_shaped_004, cal38_shaped_024: samme løsningsmønster to brett på rad
- Formet, kapittel 1: cal38_shaped_024, cal39_shaped_024: samme løsningsmønster to brett på rad
- Formet, kapittel 1: cal39_shaped_024, bank42_shaped_002: samme løsningsmønster to brett på rad
- Formet, kapittel 2: bank42_shaped_010, bank42_shaped_019, bank43_shaped_021, cal38_shaped_012, bank42_shaped_024: 5 brett med samme løsningsmønster, grensen er 2 (8 mulige mønstre)
- Formet, kapittel 2: bank42_shaped_010, bank42_shaped_019: samme løsningsmønster to brett på rad
- Formet, kapittel 2: bank42_shaped_019, bank43_shaped_021: samme løsningsmønster to brett på rad
- Formet, kapittel 2: bank43_shaped_021, cal38_shaped_012: samme løsningsmønster to brett på rad
- Formet, kapittel 2: cal38_shaped_012, bank42_shaped_024: samme løsningsmønster to brett på rad
- Sylinder To lys, kapittel 6: R4k2_cyl_7_fa1570da807743a6_s4, R4k2_cyl_7_4652689e809d35ff_s3, R4k2_cyl_7_abaebf5b7b25fb8a_s2, R4k2_cyl_7_f8f79ce7ce42d5d4: 4 brett med samme løsningsmønster, grensen er 2 (10 mulige mønstre)
- Sfære To lys, kapittel 8: R4k2_sphere_7_030509f6a8195806, R4k2_sphere_7_d83d2fe24ad910cc, R4k2_sphere_7_0f9d3c276efd58b5: 3 brett med samme løsningsmønster, grensen er 2 (10 mulige mønstre)

Kjøretid: 415 s.

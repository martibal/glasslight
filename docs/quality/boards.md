# Brettkvalitet (fase 4)

Generert av tools/validate/boards.py, som kjøres i CI ved hver endring. Tallene under gjelder hele banken.

| Kontroll | Resultat |
|---|---|
| Brett kontrollert | 3148 |
| Nøyaktig én løsning (T4.2) | 3148 av 3148 |
| Løst med teknikkstigen (T4.3) | 3147 av 3148 |
| Like oppgaver (T4.5) | 0 |
| Brudd på symmetriregelen (T4.6) | 0 |
| Ugyldige regioner (T4.7) | 0 |
| Blokksøk inni en antakelse (B3, til vurdering) | 2 |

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
| Klassisk | 273 | 0 | 25 | 5 | 10 | 15 | 27 | 190 | 1 |
| Formet | 262 | 0 | 13 | 4 | 3 | 10 | 23 | 209 | 0 |
| Sylinder | 80 | 0 | 3 | 3 | 6 | 2 | 10 | 56 | 0 |
| Kube | 60 | 0 | 1 | 9 | 2 | 1 | 10 | 36 | 1 |
| Sfære | 80 | 0 | 3 | 4 | 3 | 4 | 8 | 58 | 0 |
| Rosett | 60 | 0 | 31 | 6 | 23 | 0 | 0 | 0 | 0 |
| Bikube | 60 | 0 | 35 | 4 | 21 | 0 | 0 | 0 | 0 |
| Möbius | 60 | 0 | 36 | 8 | 15 | 0 | 1 | 0 | 0 |
| Torus | 60 | 0 | 40 | 12 | 7 | 0 | 0 | 1 | 0 |

## Venter på beslutning

Disse brettene bryter en regel, men stopper ikke bygget før eier har bestemt seg (tools/validate/exceptions.json).

- R4k2_cube_4_621f2318eb957fd2: Kube To lys, kapittel 6, brett 10. Teknikkstigen med ett antakelsesnivå blir ikke ferdig. Byttes ut, eller en dypere teknikk godtas.
- R4daily2_classic_10_a1c6d4d0243395c8: Dagens To lys (Klassisk). Trenger den lange prøven, der blokksøket brukes inni antakelsen. Godtas eller byttes ut.

Kjøretid: 326 s.

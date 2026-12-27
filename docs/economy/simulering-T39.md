# Økonomisimulering T3.9 (E1.3)

Generert av tests/browser/economySim.spec.ts med spillets egen økonomimotor, prisfil og oppgjør (G13.settle, GLEconomy, geometribanken). Kjør på nytt med `GL_WRITE_SIM=1 npx playwright test tests/browser/economySim.spec.ts`.

**Forutsetninger:** spilleren løser hvert brett i hver familie i rekkefølge, kapittel for kapittel, og får medaljen profilen gir. Ingen tidsestimater, ingen reklame, ingen kjøp for ekte penger. Profilene er testforutsetninger, ikke målte spillerdata. Dagens og arkivet er regnet for 30 dager.

## Sammendrag per profil

| Profil | Brett | Opptjent (vanlige familier) | Bonuser | Geometri | Samlet opptjent | Saldo til slutt | Laveste saldo | Låste kapitler | Tvungne kjøp | Flest brett mellom opplåsinger | Avslør brukt |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Nybegynner (bronse 100 %) | 1 450 | 45 949 | 1 550 | 14 139 | 60 088 | 60 088 | 0 | 0 | 0 | 10 | – |
| Middels erfaren (30/50/20) | 1 450 | 57 572 | 1 680 | 17 819 | 75 391 | 75 391 | 0 | 0 | 0 | 10 | – |
| Erfaren (10/30/60) | 1 450 | 64 349 | 1 680 | 20 000 | 84 349 | 84 349 | 0 | 0 | 0 | 10 | – |
| Ekspert (gull 100 %) | 1 450 | 72 114 | 3 870 | 21 751 | 93 865 | 93 865 | 0 | 0 | 0 | 10 | – |
| Referanse sølv (sølv 100 %) | 1 450 | 59 585 | 1 550 | 18 505 | 78 090 | 78 090 | 0 | 0 | 0 | 10 | – |
| Stresstest: middels, Avslør på hvert femte brett | 1 450 | 56 570 | 1 680 | 17 819 | 74 389 | 68 609 | 0 | 0 | 0 | 10 | 289 (5 780 lumen) |

## Atelier

Hele Atelier koster 37 500 lumen for 56 varer.

| Kategori | Antall | Pris per vare | Samlet |
|---|---:|---:|---:|
| sea | 1 | 1 000 | 1 000 |
| washi | 1 | 1 000 | 1 000 |
| enamel | 1 | 1 000 | 1 000 |
| gem | 1 | 1 000 | 1 000 |
| P | 5 | 750 | 3 750 |
| J | 9 | 1 000 | 9 000 |
| F | 5 | 250 | 1 250 |
| BG | 12 | 750 | 9 000 |
| MU | 10 | 500 | 5 000 |
| V | 11 | 500 | 5 500 |

| Profil | Andel av Atelier med alt innhold løst | Brett per vare til 1000 lumen |
|---|---:|---:|
| Nybegynner (bronse 100 %) | 160 % | 33 |
| Middels erfaren (30/50/20) | 201 % | 27 |
| Erfaren (10/30/60) | 225 % | 24 |
| Ekspert (gull 100 %) | 250 % | 21 |
| Referanse sølv (sølv 100 %) | 208 % | 26 |
| Stresstest: middels, Avslør på hvert femte brett | 198 % | 27 |

## Dagens og arkiv (30 dager)

| Profil | Dagens per dag | Rekkebonus dag 30 | Arkiv: pris per dag | Arkiv: betaling | Arkiv: netto per dag |
|---|---:|---:|---:|---:|---:|
| Nybegynner (bronse 100 %) | 49 | 30 | 22 | 15 | −7 |
| Middels erfaren (30/50/20) | 55 | 30 | 22 | 19 | −2 |
| Erfaren (10/30/60) | 59 | 30 | 22 | 21 | −0 |
| Ekspert (gull 100 %) | 61 | 30 | 22 | 23 | 2 |
| Referanse sølv (sølv 100 %) | 56 | 30 | 22 | 20 | −2 |
| Stresstest: middels, Avslør på hvert femte brett | 55 | 30 | 22 | 19 | −2 |

## Opptjening per familie (Middels erfaren)

| Familie | Kapitler | Brett | Opptjent | Per brett |
|---|---:|---:|---:|---:|
| Klassisk | 7 | 70 | 821 | 12 |
| Formet | 9 | 90 | 935 | 10 |
| Lanterne | 20 | 195 | 6 470 | 33 |
| Sylinder | 8 | 80 | 1 124 | 14 |
| Kantkoblet lanterne | 18 | 180 | 5 009 | 28 |
| Lanterne delte farger | 16 | 160 | 9 697 | 61 |
| Kube | 19 | 190 | 17 404 | 92 |
| Sfære | 13 | 125 | 2 462 | 20 |
| Klassisk To lys | 7 | 70 | 1 830 | 26 |
| Formet To lys | 7 | 70 | 1 951 | 28 |
| Sylinder To lys | 8 | 80 | 2 417 | 30 |
| Kube To lys | 6 | 60 | 4 600 | 77 |
| Sfære To lys | 8 | 80 | 2 852 | 36 |
| Rosett Ett lys | | | 1 454 | |
| Rosett To lys | | | 3 137 | |
| Bikube Ett lys | | | 1 285 | |
| Bikube To lys | | | 2 309 | |
| Möbius Ett lys | | | 1 421 | |
| Möbius To lys | | | 3 087 | |
| Torus Ett lys | | | 1 652 | |
| Torus To lys | | | 3 474 | |

## Saldo per kapittel (Nybegynner, bronse)

| Familie | Kapittel | Brett | Opptjent | Saldo etter |
|---|---:|---:|---:|---:|
| Klassisk | 1 | 10 | 96 | 96 |
| Klassisk | 2 | 10 | 106 | 202 |
| Klassisk | 3 | 10 | 81 | 283 |
| Klassisk | 4 | 10 | 86 | 369 |
| Klassisk | 5 | 10 | 86 | 455 |
| Klassisk | 6 | 10 | 101 | 556 |
| Klassisk | 7 | 10 | 118 | 674 |
| Formet | 1 | 10 | 48 | 722 |
| Formet | 2 | 10 | 65 | 787 |
| Formet | 3 | 10 | 78 | 865 |
| Formet | 4 | 10 | 74 | 939 |
| Formet | 5 | 10 | 78 | 1 017 |
| Formet | 6 | 10 | 88 | 1 105 |
| Formet | 7 | 10 | 99 | 1 204 |
| Formet | 8 | 10 | 102 | 1 306 |
| Formet | 9 | 10 | 117 | 1 423 |
| Lanterne | 1 | 10 | 158 | 1 581 |
| Lanterne | 2 | 10 | 166 | 1 747 |
| Lanterne | 3 | 10 | 250 | 1 997 |
| Lanterne | 4 | 10 | 260 | 2 257 |
| Lanterne | 5 | 10 | 258 | 2 515 |
| Lanterne | 6 | 10 | 254 | 2 769 |
| Lanterne | 7 | 10 | 268 | 3 037 |
| Lanterne | 8 | 10 | 308 | 3 345 |
| Lanterne | 9 | 10 | 265 | 3 610 |
| Lanterne | 10 | 10 | 262 | 3 872 |
| Lanterne | 11 | 10 | 258 | 4 130 |
| Lanterne | 12 | 10 | 266 | 4 396 |
| Lanterne | 13 | 10 | 284 | 4 680 |
| Lanterne | 14 | 10 | 293 | 4 973 |
| Lanterne | 15 | 10 | 277 | 5 250 |
| Lanterne | 16 | 10 | 309 | 5 559 |
| Lanterne | 17 | 10 | 313 | 5 872 |
| Lanterne | 18 | 10 | 305 | 6 177 |
| Lanterne | 19 | 10 | 291 | 6 468 |
| Lanterne | 20 | 5 | 151 | 6 619 |
| Sylinder | 1 | 10 | 78 | 6 697 |
| Sylinder | 2 | 10 | 85 | 6 782 |
| Sylinder | 3 | 10 | 92 | 6 874 |
| Sylinder | 4 | 10 | 107 | 6 981 |
| Sylinder | 5 | 10 | 114 | 7 095 |
| Sylinder | 6 | 10 | 137 | 7 232 |
| Sylinder | 7 | 10 | 138 | 7 370 |
| Sylinder | 8 | 10 | 146 | 7 516 |
| Kantkoblet lanterne | 1 | 10 | 134 | 7 650 |
| Kantkoblet lanterne | 2 | 10 | 138 | 7 788 |
| Kantkoblet lanterne | 3 | 10 | 210 | 7 998 |
| Kantkoblet lanterne | 4 | 10 | 226 | 8 224 |
| Kantkoblet lanterne | 5 | 10 | 215 | 8 439 |
| Kantkoblet lanterne | 6 | 10 | 224 | 8 663 |
| Kantkoblet lanterne | 7 | 10 | 233 | 8 896 |
| Kantkoblet lanterne | 8 | 10 | 228 | 9 124 |
| Kantkoblet lanterne | 9 | 10 | 241 | 9 365 |
| Kantkoblet lanterne | 10 | 10 | 237 | 9 602 |
| Kantkoblet lanterne | 11 | 10 | 239 | 9 841 |
| Kantkoblet lanterne | 12 | 10 | 251 | 10 092 |
| Kantkoblet lanterne | 13 | 10 | 249 | 10 341 |
| Kantkoblet lanterne | 14 | 10 | 243 | 10 584 |
| Kantkoblet lanterne | 15 | 10 | 235 | 10 819 |
| Kantkoblet lanterne | 16 | 10 | 228 | 11 047 |
| Kantkoblet lanterne | 17 | 10 | 237 | 11 284 |
| Kantkoblet lanterne | 18 | 10 | 232 | 11 516 |
| Lanterne delte farger | 1 | 10 | 304 | 11 820 |
| Lanterne delte farger | 2 | 10 | 303 | 12 123 |
| Lanterne delte farger | 3 | 10 | 502 | 12 625 |
| Lanterne delte farger | 4 | 10 | 511 | 13 136 |
| Lanterne delte farger | 5 | 10 | 514 | 13 650 |
| Lanterne delte farger | 6 | 10 | 523 | 14 173 |
| Lanterne delte farger | 7 | 10 | 518 | 14 691 |
| Lanterne delte farger | 8 | 10 | 512 | 15 203 |
| Lanterne delte farger | 9 | 10 | 513 | 15 716 |
| Lanterne delte farger | 10 | 10 | 493 | 16 209 |
| Lanterne delte farger | 11 | 10 | 505 | 16 714 |
| Lanterne delte farger | 12 | 10 | 500 | 17 214 |
| Lanterne delte farger | 13 | 10 | 532 | 17 746 |
| Lanterne delte farger | 14 | 10 | 512 | 18 258 |
| Lanterne delte farger | 15 | 10 | 498 | 18 756 |
| Lanterne delte farger | 16 | 10 | 505 | 19 261 |
| Kube | 1 | 10 | 666 | 19 927 |
| Kube | 2 | 10 | 679 | 20 606 |
| Kube | 3 | 10 | 695 | 21 301 |
| Kube | 4 | 10 | 707 | 22 008 |
| Kube | 5 | 10 | 714 | 22 722 |
| Kube | 6 | 10 | 674 | 23 396 |
| Kube | 7 | 10 | 715 | 24 111 |
| Kube | 8 | 10 | 702 | 24 813 |
| Kube | 9 | 10 | 728 | 25 541 |
| Kube | 10 | 10 | 733 | 26 274 |
| Kube | 11 | 10 | 741 | 27 015 |
| Kube | 12 | 10 | 698 | 27 713 |
| Kube | 13 | 10 | 731 | 28 444 |
| Kube | 14 | 10 | 724 | 29 168 |
| Kube | 15 | 10 | 734 | 29 902 |
| Kube | 16 | 10 | 748 | 30 650 |
| Kube | 17 | 10 | 734 | 31 384 |
| Kube | 18 | 10 | 811 | 32 195 |
| Kube | 19 | 10 | 901 | 33 096 |
| Sfære | 1 | 10 | 95 | 33 191 |
| Sfære | 2 | 10 | 131 | 33 322 |
| Sfære | 3 | 10 | 117 | 33 439 |
| Sfære | 4 | 10 | 125 | 33 564 |
| Sfære | 5 | 10 | 134 | 33 698 |
| Sfære | 6 | 10 | 143 | 33 841 |
| Sfære | 7 | 10 | 164 | 34 005 |
| Sfære | 8 | 10 | 178 | 34 183 |
| Sfære | 9 | 10 | 194 | 34 377 |
| Sfære | 10 | 10 | 197 | 34 574 |
| Sfære | 11 | 10 | 192 | 34 766 |
| Sfære | 12 | 10 | 204 | 34 970 |
| Sfære | 13 | 5 | 108 | 35 078 |
| Klassisk To lys | 1 | 10 | 158 | 35 236 |
| Klassisk To lys | 2 | 10 | 190 | 35 426 |
| Klassisk To lys | 3 | 10 | 205 | 35 631 |
| Klassisk To lys | 4 | 10 | 205 | 35 836 |
| Klassisk To lys | 5 | 10 | 226 | 36 062 |
| Klassisk To lys | 6 | 10 | 238 | 36 300 |
| Klassisk To lys | 7 | 10 | 236 | 36 536 |
| Formet To lys | 1 | 10 | 172 | 36 708 |
| Formet To lys | 2 | 10 | 216 | 36 924 |
| Formet To lys | 3 | 10 | 211 | 37 135 |
| Formet To lys | 4 | 10 | 224 | 37 359 |
| Formet To lys | 5 | 10 | 246 | 37 605 |
| Formet To lys | 6 | 10 | 243 | 37 848 |
| Formet To lys | 7 | 10 | 249 | 38 097 |
| Sylinder To lys | 1 | 10 | 192 | 38 289 |
| Sylinder To lys | 2 | 10 | 226 | 38 515 |
| Sylinder To lys | 3 | 10 | 228 | 38 743 |
| Sylinder To lys | 4 | 10 | 229 | 38 972 |
| Sylinder To lys | 5 | 10 | 251 | 39 223 |
| Sylinder To lys | 6 | 10 | 251 | 39 474 |
| Sylinder To lys | 7 | 10 | 264 | 39 738 |
| Sylinder To lys | 8 | 10 | 286 | 40 024 |
| Kube To lys | 1 | 10 | 550 | 40 574 |
| Kube To lys | 2 | 10 | 605 | 41 179 |
| Kube To lys | 3 | 10 | 613 | 41 792 |
| Kube To lys | 4 | 10 | 611 | 42 403 |
| Kube To lys | 5 | 10 | 628 | 43 031 |
| Kube To lys | 6 | 10 | 641 | 43 672 |
| Sfære To lys | 1 | 10 | 238 | 43 910 |
| Sfære To lys | 2 | 10 | 266 | 44 176 |
| Sfære To lys | 3 | 10 | 273 | 44 449 |
| Sfære To lys | 4 | 10 | 280 | 44 729 |
| Sfære To lys | 5 | 10 | 290 | 45 019 |
| Sfære To lys | 6 | 10 | 305 | 45 324 |
| Sfære To lys | 7 | 10 | 310 | 45 634 |
| Sfære To lys | 8 | 10 | 315 | 45 949 |

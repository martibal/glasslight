# Brettkvalitet (fase 4)

Generert av tools/validate/boards.py, som kjøres i CI ved hver endring. Tallene under gjelder hele banken.

| Kontroll | Resultat |
|---|---|
| Brett kontrollert | 3148 |
| Nøyaktig én løsning (T4.2) | 3148 av 3148 |
| Løst med teknikkstigen (T4.3) | 3147 av 3148 |
| Like oppgaver (T4.5) | 1 |
| Brudd på symmetriregelen (T4.6) | 85 |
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

## Feil som stopper bygget

- bank41_sphere_002, bank41_sphere_012: the same puzzle
- Klassisk, kapittel 1: bank43_classic_001, panel4_p01, panel4_p03: 3 brett med samme løsningsmønster
- Klassisk, kapittel 1: bank42_classic_005, bank43_classic_008, R4gen_0_56a02cce798181d98c05: 3 brett med samme løsningsmønster
- Klassisk, kapittel 1: bank41_classic_004, A2_bank43_classic_024, bank43_classic_025: 3 brett med samme løsningsmønster
- Klassisk, kapittel 1: bank43_classic_001, panel4_p01: samme løsningsmønster to brett på rad
- Klassisk, kapittel 1: panel4_p01, panel4_p03: samme løsningsmønster to brett på rad
- Klassisk, kapittel 1: bank42_classic_005, bank43_classic_008: samme løsningsmønster to brett på rad
- Klassisk, kapittel 1: bank41_classic_004, A2_bank43_classic_024: samme løsningsmønster to brett på rad
- Klassisk, kapittel 2: A2_bank41_classic_010, R4gen_0_99cfec0a5dbf6230771e, bank41_classic_009: 3 brett med samme løsningsmønster
- Klassisk, kapittel 2: A2_small, R4gen_0_9319b479c55ba3ada99b, bank43_classic_011, R4gen_0_a33bdebaceada3862446, small_p01, small_p02, cal38_classic_003: 7 brett med samme løsningsmønster
- Klassisk, kapittel 2: A2_small, R4gen_0_9319b479c55ba3ada99b: samme løsningsmønster to brett på rad
- Klassisk, kapittel 2: bank43_classic_011, R4gen_0_a33bdebaceada3862446: samme løsningsmønster to brett på rad
- Klassisk, kapittel 2: small_p01, small_p02: samme løsningsmønster to brett på rad
- Klassisk, kapittel 2: small_p02, cal38_classic_003: samme løsningsmønster to brett på rad
- Klassisk, kapittel 3: A2_classic, R4gen_0_b35c1c2620c111fba97a: samme løsningsmønster to brett på rad
- Klassisk, kapittel 3: R4gen_0_7ffe78a36272cc6d1f6d, R4gen_0_bc69d5b212391b6dbdb0: samme løsningsmønster to brett på rad
- Klassisk, kapittel 4: quality48_classic_004, R4gen_0_823228824a627a602378, R4gen_0_e2ff8f8e1653970d6498: 3 brett med samme løsningsmønster
- Klassisk, kapittel 4: quality48_classic_004, R4gen_0_823228824a627a602378: samme løsningsmønster to brett på rad
- Klassisk, kapittel 5: R4gen_0_7815f66aa0530f869eb7, R4gen_0_e484acb319cc04e60273, R4gen_0_ac81121b9e82a06f1e06: 3 brett med samme løsningsmønster
- Klassisk, kapittel 5: R4gen_0_7815f66aa0530f869eb7, R4gen_0_e484acb319cc04e60273: samme løsningsmønster to brett på rad
- Klassisk, kapittel 5: R4gen_0_e484acb319cc04e60273, R4gen_0_ac81121b9e82a06f1e06: samme løsningsmønster to brett på rad
- Klassisk, kapittel 6: A2_final51_easy_classic_8_1_5216_017, quality48_classic_8_1_x02: samme løsningsmønster to brett på rad
- Klassisk, kapittel 7: R4gen_0_e78d1d448a6a28434888, R4gen_0_d0f872ca189a20a350d8: samme løsningsmønster to brett på rad
- Formet, kapittel 1: bank43_shaped_001, bank43_shaped_015, bank43_shaped_025, cal38_shaped_004, cal38_shaped_024, cal39_shaped_024, bank42_shaped_002: 7 brett med samme løsningsmønster
- Formet, kapittel 1: bank43_shaped_001, bank43_shaped_015: samme løsningsmønster to brett på rad
- Formet, kapittel 1: bank43_shaped_015, bank43_shaped_025: samme løsningsmønster to brett på rad
- Formet, kapittel 1: bank43_shaped_025, cal38_shaped_004: samme løsningsmønster to brett på rad
- Formet, kapittel 1: cal38_shaped_004, cal38_shaped_024: samme løsningsmønster to brett på rad
- Formet, kapittel 1: cal38_shaped_024, cal39_shaped_024: samme løsningsmønster to brett på rad
- Formet, kapittel 1: cal39_shaped_024, bank42_shaped_002: samme løsningsmønster to brett på rad
- Formet, kapittel 2: bank42_shaped_010, bank42_shaped_019, bank43_shaped_021, cal38_shaped_012, bank42_shaped_024: 5 brett med samme løsningsmønster
- Formet, kapittel 2: bank42_shaped_010, bank42_shaped_019: samme løsningsmønster to brett på rad
- Formet, kapittel 2: bank42_shaped_019, bank43_shaped_021: samme løsningsmønster to brett på rad
- Formet, kapittel 2: bank43_shaped_021, cal38_shaped_012: samme løsningsmønster to brett på rad
- Formet, kapittel 2: cal38_shaped_012, bank42_shaped_024: samme løsningsmønster to brett på rad
- Formet, kapittel 3: bank42_shaped_018, bank42_shaped_004: samme løsningsmønster to brett på rad
- Formet, kapittel 4: A2_bank43_shaped_009, bank43_shaped_023: samme løsningsmønster to brett på rad
- Formet, kapittel 8: cal39_shaped_001, bank42_shaped_021: samme løsningsmønster to brett på rad
- Sylinder, kapittel 1: bank41_cylinder_003, bank41_cylinder_006: samme løsningsmønster to brett på rad
- Sylinder, kapittel 1: bank42_cylinder_011, bank43_cylinder_022: samme løsningsmønster to brett på rad
- Sylinder, kapittel 2: A2_cal38_cylinder_012, A2_cal38_cylinder_022: samme løsningsmønster to brett på rad
- Sylinder, kapittel 2: bank43_cylinder_002, bank42_cylinder_016: samme løsningsmønster to brett på rad
- Sylinder, kapittel 2: bank42_cylinder_003, bank42_cylinder_002: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 2: bank41_linked_017, bank42_linked_028: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 10: bank41_linked_026, bank43_linked_039: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 13: bank42_linked_014, bank42_linked_008: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 13: bank42_linked_024, bank42_linked_033: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 14: bank42_linked_054, bank43_linked_016: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 14: bank42_linked_009, bank42_linked_049: samme løsningsmønster to brett på rad
- Kantkoblet lanterne, kapittel 15: bank43_linked_022, bank42_linked_048: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 2: cal38_shared_022, cal38_shared_005: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 2: bank41_shared_013, bank42_shared_049: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 7: bank41_shared_015, bank42_shared_015: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 11: bank42_shared_013, bank42_shared_045: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 12: bank42_shared_053, bank42_shared_050: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 14: bank42_shared_041, bank42_shared_056: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 15: bank42_shared_016, bank43_shared_017: samme løsningsmønster to brett på rad
- Lanterne delte farger, kapittel 16: bank42_shared_058, A2_bank41_shared_024: samme løsningsmønster to brett på rad
- Kube, kapittel 1: connectedcube_p01, bank42_cube_026: samme løsningsmønster to brett på rad
- Kube, kapittel 2: A2_bank43_cube_022, bank41_cube_017: samme løsningsmønster to brett på rad
- Kube, kapittel 2: bank42_cube_040, bank43_cube_060: samme løsningsmønster to brett på rad
- Kube, kapittel 14: bank41_cube_005, bank43_cube_033: samme løsningsmønster to brett på rad
- Sfære, kapittel 1: bank42_sphere_031, bank42_sphere_034: samme løsningsmønster to brett på rad
- Sfære, kapittel 2: A2_bank41_sphere_006, bank42_sphere_013: samme løsningsmønster to brett på rad
- Sfære, kapittel 2: bank43_sphere_028, bank43_sphere_031: samme løsningsmønster to brett på rad
- Sfære, kapittel 3: A2_bank43_sphere_033, bank42_sphere_017: samme løsningsmønster to brett på rad
- Sfære, kapittel 3: A2_orbital6, bank42_sphere_032: samme løsningsmønster to brett på rad
- Sfære, kapittel 3: bank43_sphere_002, bank43_sphere_019: samme løsningsmønster to brett på rad
- Sfære, kapittel 4: A2_bank41_sphere_001, bank43_sphere_007: samme løsningsmønster to brett på rad
- Sfære, kapittel 4: bank43_sphere_034, bank42_sphere_027: samme løsningsmønster to brett på rad
- Sfære, kapittel 4: bank42_sphere_036, bank43_sphere_018: samme løsningsmønster to brett på rad
- Sfære, kapittel 5: bank42_sphere_001, bank43_sphere_022: samme løsningsmønster to brett på rad
- Sfære, kapittel 6: bank42_sphere_020, bank41_sphere_008: samme løsningsmønster to brett på rad
- Sfære, kapittel 6: A2_bank43_sphere_035, bank43_sphere_010: samme løsningsmønster to brett på rad
- Sfære, kapittel 7: bank43_sphere_014, bank42_sphere_002: samme løsningsmønster to brett på rad
- Sfære, kapittel 8: A2_cal38_sphere_013, bank41_sphere_005: samme løsningsmønster to brett på rad
- Klassisk To lys, kapittel 1: R4k2_classic_8_579a16fdc6f0558f, R4k2_classic_8_0a92b1086aba65f6: samme løsningsmønster to brett på rad
- Klassisk To lys, kapittel 4: R4k2_classic_9_fec352819f3a10ff, R4k2_classic_9_15c923649bec1f14: samme løsningsmønster to brett på rad
- Sylinder To lys, kapittel 6: R4k2_cyl_7_fa1570da807743a6_s4, R4k2_cyl_7_4652689e809d35ff_s3, R4k2_cyl_7_abaebf5b7b25fb8a_s2, R4k2_cyl_7_f8f79ce7ce42d5d4: 4 brett med samme løsningsmønster
- Sylinder To lys, kapittel 6: R4k2_cyl_7_4652689e809d35ff_s3, R4k2_cyl_7_abaebf5b7b25fb8a_s2: samme løsningsmønster to brett på rad
- Sylinder To lys, kapittel 6: R4k2_cyl_7_abaebf5b7b25fb8a_s2, R4k2_cyl_7_f8f79ce7ce42d5d4: samme løsningsmønster to brett på rad
- Sylinder To lys, kapittel 7: R4k2_cyl_8_4034ef7cc73c1e0c_s9, R4k2_cyl_8_9bea9f0b22ca6b3c: samme løsningsmønster to brett på rad
- Sylinder To lys, kapittel 8: R4k2_cyl_8_49572b9b42868c5a_s1, R4k2_cyl_8_ea7026c6813a16d9: samme løsningsmønster to brett på rad
- Sfære To lys, kapittel 3: R4k2_sphere_6_5869efc50920d0ee, R4k2_sphere_6_24fc3e4028f7fdb3: samme løsningsmønster to brett på rad
- Sfære To lys, kapittel 8: R4k2_sphere_7_030509f6a8195806, R4k2_sphere_7_d83d2fe24ad910cc, R4k2_sphere_7_0f9d3c276efd58b5: 3 brett med samme løsningsmønster
- Sfære To lys, kapittel 8: R4k2_sphere_8_99d1ff57735dbdc8, R4k2_sphere_8_f1e95ae7390a3f5c: samme løsningsmønster to brett på rad

## Venter på beslutning

Disse brettene bryter en regel, men stopper ikke bygget før eier har bestemt seg (tools/validate/exceptions.json).

- R4k2_cube_4_621f2318eb957fd2: Kube To lys, kapittel 6, brett 10. Teknikkstigen med ett antakelsesnivå blir ikke ferdig. Byttes ut, eller en dypere teknikk godtas.
- R4daily2_classic_10_a1c6d4d0243395c8: Dagens To lys (Klassisk). Trenger den lange prøven, der blokksøket brukes inni antakelsen. Godtas eller byttes ut.

Kjøretid: 478 s.

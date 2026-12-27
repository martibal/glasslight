# Referanse fase 0 (T0.3, T0.4)

**Bygg:** 230, commit a82bd91, 27.12.2026
**Telefon:** Samsung S24 (Xclipse 940, Vulkan 1.3), skjerm 384×832 CSS-piksler @2,8125, 120 Hz
**Tatt av:** eier. Ingen flimring, treghet eller feil farger observert.

Alle senere faser sammenlignes mot tallene og bildene her (R8, R9).

## Målinger

| Segment | Klar etter trykk | FPS | Bildetid median / p95 | Arbeid median / p95 | Lengste stopp |
|---|---|---|---|---|---|
| Start til meny | 3340 ms | | | | |
| Klassisk 4×4 (bank43_classic_001), første | 483 ms | 73 | 8,4 / 16,8 ms | 2,7 / 5,3 ms | 145 ms |
| Klassisk 4×4, andre gang | 267 ms | 55 | 8,4 / 25,1 ms | 2,5 / 5,5 ms | 126 ms |
| Lanterne 5×5, 4 sider (bank41_independent_022) | 698 ms | 60 | 8,4 / 25,1 ms | 4,0 / 8,7 ms | 277 ms |
| Sfære 6×12 (A2_bank42_sphere_014) | 492 ms | 119 | 8,3 / 8,4 ms | 3,3 / 5,0 ms | ingen |
| Lanterne med delte farger 5×5 (cal38_shared_015) | 841 ms | 56 | 8,4 / 33,2 ms | 5,4 / 10,7 ms | 1122 ms |
| Menyer (fem segmenter) | | 83–111 | 8,3 / 8,4–8,5 ms | 0,3–0,8 / 2,9–5,1 ms | 181–629 ms |

Full rapport fra appen ligger i maaling.txt.

### Lesning
- Median bildetid er 8,3–8,4 ms overalt, altså full 120 Hz det meste av tiden.
- p95 i brett er 16,8–33,2 ms: noen bilder tar to til fire skjermoppdateringer. Lanterne med delte farger ligger på grensen til målet i T7.2 (p95 under 33 ms).
- Spillets eget arbeid per bilde er lavt (median 2,5–5,4 ms), så de lange bildene skyldes trolig tegning eller grafikkdriver, ikke spillogikk.
- Lange stopp: ett på 1122 ms i lanterne med delte farger og opptil 629 ms i menyene. Hvilket øyeblikk de skjer i, er ikke målt ennå. Følges opp i fase 7 (T7.2, T7.5).
- Enhetsfeltet viser «Android 10; K» fordi Chrome skjuler modellnavnet. Telefonmodellen noteres derfor her.

## Referansebilder (R9)

| Bilde | Innhold |
|---|---|
| bilde1.jpg | Flatt brett, klassisk kapittel 1 brett 1, under spill |
| bilde2.jpg | Flatt brett, fullføringseffekt |
| bilde3.jpg | Flatt brett, resultatark (Gull, 4 trykk) |
| bilde4.jpg | Lanterne kapittel 1 brett 1, under spill |
| bilde5.jpg | Lanterne, fullføringseffekt |
| bilde6.jpg | Lanterne, resultatark (Gull, 22 trykk) |

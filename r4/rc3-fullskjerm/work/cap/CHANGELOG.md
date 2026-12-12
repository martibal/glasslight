# RC2 – 1.0.0-rc2

- Fjernet foreldreløs shapeQA-eksportreferanse og ubrukt GLPlayfeelQA-fallback i produksjon. Ingen øvrige spillendringer.
- Obligatorisk statisk og Node-vm-oppstartsport, med negativ RC1-kontroll.
- versionCode 3; uendret webpakkealgoritme og native overlay.

# Glasslight – fra CP07 til 1.0.0-rc1

**12. desember 2026 · Utgivelseskandidat**

- **Mer å spille:** 2 283 aktive logikkbrett. 1 833 ett-lys-brett, 360 to-lys-kampanjebrett og 90 nye daglige to-lys-brett. To lys finnes i Klassisk, Formbrett, Sylindre, Sfærer og Kuber; Lanterner, Kantkoblede og Delte farger beholder sin opprinnelige spillform.
- **Bedre progresjon:** Oppgavene er valgt for gradvis mer krevende logikk. De nye kampanjebrettene har entydige løsninger og deduktive løsningsbevis. Løsningsmangfoldet er kontrollert, også på roterbare brett.
- **Mer naturlig 3D-logikk:** Sylindre og sfærer følger sammenhengende ringer over sømmen; kubens sløyfer og fargeregioner kan gå over flere sider. Hint peker ut relevante ruter og grupper.
- **En enklere vei inn i spillet:** Fire hovedområder, tydelig skille mellom Ett lys og To lys, direkte vei hjem, forutsigbar tilbakeknapp og en samlet profil. Kort viser låsing og relevant fremdrift. Første åpning av To lys har en egen introduksjon.
- **Daglige utfordringer:** Ett lys og To lys deler én daglig rekke. Begge brettene kan løses, uten dobbelt rekketillegg. Tidligere utfordringer finnes i arkivet.
- **Rettferdig belønning og trygg fremdrift:** Korrigerte belønningsverdier for Klassisk og Formbrett. Tidligere opptjente medaljer og lumen beholdes. Sikkerhetskopien omfatter de nye variantene og meny- og dagsfeltene.
- **Klarere hjelp:** Regler og hjelp på norsk og engelsk, både fra Profil og under spill. Utgivelseskandidaten har ikke de ordinære test- og måleflatene fra utviklingsbyggene.

**Status:** CP26 er eksternt godkjent. RC1 er en ny kandidat som må kontrolleres på telefon og som faktisk Android-bygg før publisering. Ingen skybygging eller publisering er utført.

## Historikk CP03
# CP02 → CP03
- Aktiver Android systembackup med eksplisitte fremdriftsslots for både eldre og nye Android-versjoner.
- Flytt native AtomicFile-katalog til filesDir, med konservativ legacy-migrering og JVM-tester.
- Bruk GL34 for native eksportfeil (nb/en).
- Legg til lokal favicon fra eksisterende foreløpige ikon; reproduserbar generator.
- Erstatt foreløpig app-ID med eierens obligatoriske plassholder; valider før byggejobb og generer Java-pakker fra valgt app-ID.
- Utvid manifestverifisering i CI, QA-protokoll og loggføring. Ingen endring av spillinnhold, signeringshemmeligheter eller økonomi.

## RC3
Utseende åpner egen undermeny med fire eksisterende kategorier. Toppflate kant til kant på mobil, ingen innholds- eller økonomiendringer. RC3 avventer fysisk QA.


## RC3-FX (arbeidskopi)
Seks volumprofiler, dybdefade, half-res rays/bloom, DPR/FXAA/dithering i Atelier, adaptiv lav kvalitet. RC3-menyrettelser beholdt. Ikke visuelt godkjent; ingen Android-skybygg.

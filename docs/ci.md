# CI (revidert 28.12.2026)

Alle jobber kjører på standard GitHub-runnere i et offentlig repo, gratis (R1).

## Kjøretyper

| Type | Hvordan | Innhold | APK |
|---|---|---|---|
| quick | `[quick]` i commit-meldingen | Kodekontroll, typesjekk, enhetstester, bygg | Nei |
| full | Standard ved hver push | quick, brettkontrollen og alle nettlesertester | Nei |
| apk | `[apk]` i commit-meldingen, eller «Run workflow» med mode apk | full, og test-APK fra samme commit | Ja, bare når alle kontroller i samme kjøring er grønne |
| apkfast | `[apk-fast]` i commit-meldingen, eller «Run workflow» med mode apkfast | bare bygg og test-APK, ingen tester | Ja, når Android-bygget lykkes. Bare når eieren ber om et hurtigbygg |

`[aab]` bygger i tillegg Play-pakken (bare for Play-testing og utgivelse). En ny push avbryter kjøringen som pågår på samme gren.

## Gjenbruk

- **Brettkontrollen** gjenbrukes når fingeravtrykket av alle inndata er likt et tidligere bestått resultat: brettdata og regelmotor (public/legacy), kontrollen med løser, teknikkstige og symmetrikontroll (tools/validate, tools/difficulty/analyze*.py), spillets geometri (tools/validate/geometry.json), unntakslisten og Python-versjonen. Endres noe av dette, kjøres kontrollen på nytt. En APK-kjøring kjører alltid hele kontrollen.
- **Nettleser:** Playwrights Chromium lagres mellom kjøringer. Chrome fra runneren ble prøvd, men den tegner bilder i et annet tempo, og målingstesten (T0.2) feilet. Det ble derfor ikke tatt i bruk.
- **Webbygget** lages fortsatt i hver jobb. Det tar under 2 sekunder, så det sparer ingenting å laste det opp og ned.
- npm og Gradle bruker hurtigbuffer fra før.

## Fordeling av nettlesertestene

Gruppene står i scripts/ci/test-groups.json, fordelt etter målt kjøretid. Gruppen `rest` tar alle testfiler som ingen annen gruppe nevner, så en ny test blir aldri utelatt. Den lange dagsfilen deles test for test over to grupper.

## Kjøretid

| | Før (kjøring 52185786452, bygg 242) | Etter, første fordeling (52190852723) | Etter, justert fordeling |
|---|---|---|---|
| Lengste nettlesergruppe | 16,8 min (del 1) | 12,4 min | 10,2 min (52193399090) |
| Korteste nettlesergruppe | 4,5 min (del 2) | 7,9 min | 4,0 min, den langsomme økonomisimuleringen flyttes dit |
| Brettkontroll | 7,3 min hver gang | 8,3 min (nytt fingeravtrykk) | under 1 min når ingenting den leser er endret |
| Android og APK | 1,8 min ved hver push | bare i APK-kjøringer | |
| Hele kjøringen | 17,2 min | 12,7 min | 10,6 min |

Eliminert dobbeltarbeid: Android-bygg og AAB ved hver push (nå bare ved APK, AAB bare med [aab]), brettkontroll uten endringer (gjenbrukes), og en publisering per push (nå bare ved milepæler).

## Kvalitetsgaranti

Ingen kontroll er fjernet. Full validering kjører alle obligatoriske tester ved hver push. En APK publiseres bare når alle jobbene i samme kjøring for samme commit er grønne. Brettkontrollen gjenbrukes bare når ingenting den leser er endret, og bare fra et bestått resultat.

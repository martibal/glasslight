# RC3 SIGNATURER – PRODUKTEIERS TILBAKEMELDING: FOR SMÅ OG FOR KORTE

## Pakken inneholder
- Glasslight_R4_RC3_FX_Samlet.zip: RC3-FX med arbeidsgrunnlag.
- Glasslight_R4_RC3_Signatur_Verifikasjon.zip: din siste signaturkjøring (kilde, shadere, build_signatur.py, tester). Gjenoppbygg signaturbygget etter din egen reproduksjonsinstruks i START_HER.
- Telefon_Signaturer_Atelier.mp4 + sekvensbilde: produkteiers telefon, Atelier → Fullføring.

## Tilbakemelding
«Dette var et langt, langt steg tilbake. Effektene er så små at de såvidt går ut av lanternen. Feiringen skal fylle nesten hele skjermen før infoboksen om at brettet er fullført dukker opp.»

Ekstern QA: signaturene er nå tydelig ulike i form (søyler, gulvringer, prismeblader, gardin, korona), og det skal beholdes. Men alle holder seg tett rundt lanternen, er korte (aktive vinduer 1,4–2,35 s, Solkrone topp ved 0,43 s) og svake. Forrige prompts «riktig skala i forhold til brettet» var for upresist. Her er det presise kravet.

## Skala – feiringen skal fylle skjermen
- Lanternen/brettet er LYSKILDEN. Effekten skal ut i hele rommet rundt.
- På topp skal effekten dekke minst 85 % av synlig spillvisning (viewport minus topp-/bunnmeny), og nå alle fire skjermkanter. I Atelier-forhåndsvisningen skal den fylle hele forhåndsvisningsrammen og gå helt ut til kantene.
- Effekten kan bruke et eget skjermrom-lag i tillegg til 3D-feltet rundt brettet, slik at den kan nå kantene uansett kameraavstand og brettstørrelse (8×8 til 8×16 og kube).
- Bakgrunnen dempes lett (vignett) mens effekten bygger seg opp, så lyset får kontrast. Ingen hvit utbrenning. Lysstyrke 70–130 % skal fortsatt virke.

## Tid – feiringen er et øyeblikk, ikke et glimt
- Total feiring før resultatkortet: 3,0–4,0 s fra siste trekk.
- Oppbygging 0,8–1,4 s → topp holdes minst 1,0 s → resultatkortet glir inn mens effekten tones ut mykt bak det (ca. 1 s).
- Resultatkortets tidslinje justeres til dette. Kortet skal ALDRI komme før toppen er nådd.
- Trykk hopper over som i dag (rett til resultatkort).
- Redusert bevegelse: kortere og roligere, men fortsatt stor (dekker skjermen), uten raske bevegelser.

## Signaturene i full skala (behold formen, skaler opp)
| Effekt | Hvordan den fyller skjermen |
|---|---|
| Original | Rutene tennes i bølge over lanternen, deretter en lysbølge som sprer seg ut fra lanternen til alle skjermkanter og fyller rommet med varmt, mykt lys. |
| Lyskatedral | Lyssøylene er så høye at de går ut av toppen av skjermen og vifter ut over hele bredden. Fargede glassmaleri-flekker sprer seg over hele gulvet ut til skjermkantene. |
| Safirekko | Tre ringer brer seg ut langs gulvet til langt utenfor skjermkantene. Hver ring løfter en svak blå lysvegg som skimrer forbi. |
| Prismeblomst | Seks store blader som til sammen dekker nesten hele skjermbredden, roterer sakte. Prismegnister drysser over hele skjermen. Alle seks bladene skal være synlige og atskilte. |
| Nordlysslør | En stor nordlysgardin over hele den øvre halvdelen/bredden av skjermen, bølger sideveis. Stjernefelt over hele bakgrunnen, også i spillet. |
| Solkrone | En korona som eksploderer ut til skjermkantene, buer som stiger høyt, og en tydelig horisontal linsestripe over hele skjermbredden. Varighet som de andre, ikke 0,4 s. |

## Akseptkriterier
1. Stillbildeark på topp: farge og gråtoner, alle seks, i (a) Atelier-forhåndsvisning og (b) feiring på et faktisk brett (klassisk 9×9 og en lanterne). Oppgi målt dekningsgrad per effekt (andel piksler der effektens bidrag overstiger en terskel du dokumenterer). Krav: ≥ 85 % i spillvisning, ≥ 95 % av forhåndsvisningsrammen.
2. Tidslinjeark (start, oppbygging, topp, utfasing) for hver effekt, med tidspunkt for resultatkortet markert.
3. Distinkthet i gråtoner beholdes.
4. Kvalitetsløftet beholdes: ingen platekanter, korn, trappetrinn eller fargebånd. DPR inntil 2, FXAA, dithering.
5. Ytelse: større dekning betyr mer fyll. Behold volumet i halv oppløsning og bruk skjermromslaget for bredden. Mål og rapporter. Lav-variant beholder skala og form.
6. Sikker glassmodus, CP07-materialer, navigasjon, økonomi og lagring uendret.

## Tester
Oppstartsport (statisk + Node), 52 neste/feiring (oppdater forventet tidslinje bevisst og dokumenter det), byggeport, www-manifest, rundtur, JS-syntaks. Lever produksjons-HTML, test-HTML, Capacitor-zip, www, stillbilde- og tidslinjeark. Lever den komplette signaturbygg-pakken (ikke bare verifikasjon) neste gang.

Sjekkpunktregelen gjelder: lever etter Original, Lyskatedral og Safirekko hvis tiden ikke strekker til. Ikke start Android-skybygg.

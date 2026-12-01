# Glasslight P3 – kreativ pakke r2 (kvalitetsreferanse og integrasjonsgrunnlag)

Versjon `2.0.0-r2-opus`. Bygger på `f1/p3-foundation` @ `6722659`. Kreativ ansvarlig: Opus. Dato: 2026-12-01.

Pakken er korreksjonsrundens kreative grunnlag for R01–R10, K01–K08 og CR-01..CR-12. Den inneholder ingen produksjonskode: `src/`, `scripts/` og CI er urørt. Teknisk ansvarlig integrerer, og produkteier beslutter.

## Hva pakken er
- **Referanseprototype** (`reference/`, bygget som `preview/Glasslight_P3_r2.html`).
  - Spiller de faktiske Q01–Q06 fra produksjonens P3-manifest: l001, l002, l003, l013, l101 og l106, med produksjonens gitte lys.
  - Bruker produksjonens `onboardingFor` og `getP3Hint` read-only. Spilleren får aldri fasitoppslag.
  - Den tresidige 3D-lykta er eneste spilleflate. Det finnes ikke noe DOM-brett.
- **Ressurser** (`assets/`), alle egenproduserte:
  - verdensrom-diorama: 8 SVG-lag og 424 ekstruderte ark
  - 8 glassett (albedo, normal, tykkelse) og blyrammer
  - 4 frostvarianter med vekstsekvens
  - papirfiber, ikoner og `motion.json`
  - lyd: 43 cues og 4 musikklag, Ogg pluss MP3-fallback
- **Generatorer** (`tools/`): all kunst og lyd kan regenereres fra kode og parametere.
- **Referansebilder** (`preview/ref_*.png`): 390×844 for hvert Q, Q05-sømmen og den gjenopprettede gata.

## Dokumenter
| Fil | Innhold |
|---|---|
| `docs/QUALITY-REFERENCE.md` | Hva «ferdig» skal se ut og høres ut som. Bildereferanser og målbare krav. |
| `docs/SLOT-MAPPING.md` | `P3CreativeSlots` → fil, regel og parameter. Hva som erstatter v1.0.0-gpt. |
| `docs/CORRECTIONS.md` | R01–R10 / K / CR: hva som er observert i referansen, hva som er teknisk integrasjon, og hva som er åpent. |

## Bygg referansen
Krever `vite-plugin-singlefile` som devDependency. Den er ikke lagt til i `package.json`, fordi det er teknisk eiers valg.

```
npx vite build --config creative/p3-r2/reference/vite.config.js   # → dist-creative-r2/ (ikke commit)
```

## Forhold til `creative/p3` (v1.0.0-gpt)
- r2 erstatter v1 slot for slot (se SLOT-MAPPING). Det er ikke en parallell implementasjon.
- v1 er bevart i Git, og CI-verifikatoren peker fortsatt på v1.
- Å bytte verifikatoren til r2 er teknisk ansvarligs avgjørelse. Det berører én fil (`scripts/verify-p3-creative.mjs`: rot, versjon og filtall).
- r2 har sitt eget manifest (`manifest.json`, SHA-256 per fil), som `tools/build_manifest.py` lager på nytt.

## Grenser
- Ingen nye brett, mekanikker, valuta, kostnader, eksterne ressurser (heller ikke CC0), F2 eller merge.
- K-22 (fysisk mobil) og menneskelig lytting er åpne. Alle ytelsestall er fra headless Chromium med SwiftShader, ikke telefon.

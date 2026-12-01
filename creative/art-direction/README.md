# Glasslight – kunstnerisk retning

- `locked/M1_design_sheet_locked.png`: designarket som er låst som **kunstnerisk** kvalitetsgrunnlag. Det styrer materialer, glass, frost, messing, hengsler, håndverk og lysrespons. Godkjent av produkteier 2026-12-01. Arket er generert av GPT og brukes som kildemateriale. Det er **ikke** en konstruksjonstegning.
- `construction/`: parametrisk konstruksjonstegning av den tresidige lanternen (Opus). Den styrer geometri, rutenett, bly og hengsler. Regenerer med `python3 gen_construction.py <board.json>`. Mål og avledede verdier står i `lantern_construction.json`. Den venter på teknisk verifikasjon (Sonnet).
- Teknisk forenkling som svekker kvaliteten i designarket krever særskilt godkjenning fra produkteier.

## Obligatorisk godkjenningskriterium (produkteier, 2026-12-01)
Glasslight skal ikke ha et gjenkjennelig KI-generert visuelt preg. Dette gjelder alle visuelle leveranser. En leveranse som har det, godkjennes ikke.

Retningen er S2: en håndlaget, stilisert miniatyrverden av malt tre, papir, messing og glass, med selektiv detaljering og visuell ro. Lyset er kontrollert, og varme kommer bare fra det som er gjenopprettet. Grensesnittet er en del av verden. Stilisering betyr bearbeidet form, ikke primitive polygoner (jf. r2).

Formspråket, KI-sjekklisten og godkjenningsprosedyren (sjekkliste, formspråk, blindtest der minst 4 av 5 svarer nei på «Ser dette KI-generert ut?», og deretter produkteier) står i briefen «Glasslight – konseptkunst: brief til GPT …». Ett enkelt KI-bilde brukes aldri direkte som ferdig ressurs.

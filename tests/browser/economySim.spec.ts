import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

// T3.9: the economy simulated with the shipped engine, price file and settlement (G13, GLEconomy,
// the geometry bank), not a copy of the rules. No time estimates: a player plays every board of
// every family in order, chapter by chapter, and earns what the medal of their profile pays. No
// ads, no real money. The acceptance criteria are checked here on every build; with
// GL_WRITE_SIM=1 the full report is written to docs/economy/simulering-T39.md.
test.use({ locale: 'nb-NO' });

const PROFILES: Record<string, [number, number, number]> = {
  'Nybegynner (bronse 100 %)': [100, 0, 0],
  'Middels erfaren (30/50/20)': [30, 50, 20],
  'Erfaren (10/30/60)': [10, 30, 60],
  'Ekspert (gull 100 %)': [0, 0, 100],
  'Referanse sølv (sølv 100 %)': [0, 100, 0],
};

interface Chapter {
  family: number;
  chapter: number;
  boards: number;
  earned: number;
  balance: number;
  locked: boolean;
  bought: number;
}
interface Run {
  name: string;
  mix: [number, number, number];
  revealEvery: number;
  chapters: Chapter[];
  geo: { family: number; mode: number; earned: number }[];
  totals: { boards: number; earned: number; bonus: number; geo: number; spentReveal: number; reveals: number; lowest: number; final: number; locks: number; forced: number; maxGap: number };
  replayPays: number;
  daily: { perDay: number; streakDay30: number };
  archive: { avgNet: number; avgPrice: number; avgPay: number };
}

async function simulate(page: Page, name: string, mix: [number, number, number], revealEvery = 0): Promise<Run> {
  return page.evaluate(
    ([name, mix, revealEvery]) => {
      const g = (n: string) => new Function('return ' + n)();
      const G = g('G13'), DATA = g('GL27_DATA'), E = g('GLEconomy'), geo = (window as any).geo36;
      const day0 = '2027-01-04';
      const e = G.fresh(day0);
      // the medal for the j-th board: the profile's shares, spread evenly over every ten boards
      const order = [0, 7, 4, 1, 8, 5, 2, 9, 6, 3];
      const medal = (j: number) => {
        const slot = order[j % 10]!;
        return slot < mix[2] / 10 ? 3 : slot < (mix[2] + mix[1]) / 10 ? 2 : 1;
      };
      let j = 0, lowest = 0, spentReveal = 0, reveals = 0, locks = 0, forced = 0, gap = 0, maxGap = 0, bonus = 0, boards = 0;
      const chapters: any[] = [];
      for (let f = 0; f < 16; f++) {
        const list = DATA.chapters.filter((c: any) => c.family === f).sort((a: any, b: any) => a.chapter - b.chapter);
        for (const c of list) {
          const start = e.balance;
          let locked = false, bought = 0;
          if (!G.open(e, c)) {
            // not open by stars or a finished chapter: the only way on is lumen
            if (G.canUnlock(e, c) && e.balance >= G.unlockPrice(c)) {
              bought = G.unlockPrice(c);
              G.unlock(e, c);
              forced++;
            } else {
              locked = true;
              locks++;
            }
          }
          if (locked) {
            chapters.push({ family: f, chapter: c.chapter, boards: 0, earned: 0, balance: e.balance, locked, bought });
            continue;
          }
          for (const k of c.keys) {
            let r = medal(j++);
            // the reveal lands on a board the profile would have solved with its best medal: the cost shows
            if (revealEvery && j % revealEvery === 1 && e.balance >= E.reveal) {
              G.spend(e, E.reveal, 'reveal', k);
              spentReveal += E.reveal;
              reveals++;
              r = Math.min(r, 2);
            }
            const x = G.settle(e, k, r, 'normal', e.lastDay);
            bonus += x.bonus || 0;
            boards++;
            gap++;
            lowest = Math.min(lowest, e.balance);
          }
          if (c.chapter > 1) {
            maxGap = Math.max(maxGap, gap);
          }
          gap = 0;
          chapters.push({ family: f, chapter: c.chapter, boards: c.keys.length, earned: e.balance - start + bought, balance: e.balance, locked, bought });
        }
      }
      // geometry: every board of the bank in order, paid by the engine's shares of its gold reward
      const geoRows: any[] = [];
      let geoTotal = 0;
      for (let i = 0; ; i++) {
        const b = geo.entry(i);
        if (!b) break;
        const r = medal(j++);
        const n = E.engine.rewardsFromGold(b.pay)[r];
        geoTotal += n;
        const key = b.f * 10 + b.k;
        let row = geoRows.find((x) => x.key === key);
        if (!row) geoRows.push((row = { key, family: b.f, mode: b.k, earned: 0 }));
        row.earned += n;
      }
      // replay: the same medal again pays nothing
      const first = DATA.chapters.find((c: any) => c.family === 0 && c.chapter === 1).keys[0];
      const replayPays = G.settle(e, first, e.ranks[first] || 1, 'normal', e.lastDay).earned;
      // Dagens: thirty days in a row on a fresh ledger, the profile's medals
      const d = G.fresh(day0);
      let dailyTotal = 0, streakDay30 = 0;
      const dailyKey = (day: string) => DATA.daily[((G.dayNumber(day) - G.dayNumber('2026-12-08')) % DATA.daily.length + DATA.daily.length) % DATA.daily.length];
      for (let i = 0; i < 30; i++) {
        const day = G.date(day0, i);
        G.dayState(d, day);
        const x = G.settle(d, dailyKey(day), medal(i), 'daily', day);
        dailyTotal += x.earned;
        if (i === 29) streakDay30 = (x.awards || []).filter((a: any) => a.kind === 'streak').reduce((s: number, a: any) => s + a.n, 0);
      }
      // Arkiv: the thirty days before, what a day costs and what it pays for this profile's medal
      let net = 0, price = 0, pay = 0;
      for (let i = 1; i <= 30; i++) {
        const day = G.date(day0, -i), k = dailyKey(day), r = medal(i);
        const p = G.archivePrice(k), q = E.engine.payout([0, G.reward(k, 1), G.reward(k, 2), G.reward(k, 3)], r, 'archive');
        price += p;
        pay += q;
        net += q - p;
      }
      return {
        name,
        mix,
        revealEvery,
        chapters,
        geo: geoRows.map(({ family, mode, earned }) => ({ family, mode, earned })),
        totals: { boards, earned: e.balance + spentReveal, bonus, geo: geoTotal, spentReveal, reveals, lowest, final: e.balance + geoTotal, locks, forced, maxGap },
        replayPays,
        daily: { perDay: Math.round(dailyTotal / 30), streakDay30 },
        archive: { avgNet: Math.round(net / 30), avgPrice: Math.round(price / 30), avgPay: Math.round(pay / 30) },
      };
    },
    [name, mix, revealEvery] as const,
  ) as Promise<Run>;
}

test('the economy works for every profile, without ads or real money', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glCP14VariantOpen==='function'&&!!window.geo36?.entry&&!!window.GLEconomy", null, { timeout: 90_000 });
  await page.waitForTimeout(1000);
  const runs: Run[] = [];
  for (const [name, mix] of Object.entries(PROFILES)) runs.push(await simulate(page, name, mix));
  runs.push(await simulate(page, 'Stresstest: middels, Avslør på hvert femte brett', [30, 50, 20], 5));
  const shop = await page.evaluate(() => {
    const p = (window as any).GLEconomy.prices as Record<string, number>;
    const groups: Record<string, { n: number; total: number; price: number }> = {};
    for (const [id, n] of Object.entries(p)) {
      const k = id.replace(/\d+$/, '');
      groups[k] ??= { n: 0, total: 0, price: n };
      groups[k].n++;
      groups[k].total += n;
    }
    return { total: Object.values(p).reduce((a, b) => a + b, 0), items: Object.keys(p).length, groups };
  });

  const by = Object.fromEntries(runs.map((r) => [r.name, r]));
  const bronze = by['Nybegynner (bronse 100 %)']!, gold = by['Ekspert (gull 100 %)']!, silver = by['Referanse sølv (sølv 100 %)']!;
  for (const r of runs) {
    // every ordinary family can be reached without real money, and nobody is stuck
    expect(r.totals.locks, r.name + ': chapters that stay locked').toBe(0);
    // no purchase is needed to move on
    expect(r.totals.forced, r.name + ': chapters that had to be bought').toBe(0);
    expect(r.totals.lowest, r.name + ': the balance never goes below zero').toBeGreaterThanOrEqual(0);
    // a reward already paid is not paid again
    expect(r.replayPays, r.name + ': a replay pays').toBe(0);
  }
  // gold is worth noticeably more than bronze, and silver lies between
  expect(gold.totals.final).toBeGreaterThan(bronze.totals.final * 1.3);
  expect(silver.totals.final).toBeGreaterThan(bronze.totals.final);
  expect(gold.totals.final).toBeGreaterThan(silver.totals.final);
  // the whole Atelier is within reach of a player who completes the game, but not of a few chapters
  expect(shop.total).toBeLessThanOrEqual(gold.totals.final);
  expect(shop.total).toBeGreaterThan(gold.totals.final * 0.2);

  if (process.env.GL_WRITE_SIM) {
    mkdirSync('docs/economy', { recursive: true });
    writeFileSync('docs/economy/simulering-T39.md', report(runs, shop));
    writeFileSync('docs/economy/simulering-T39.json', JSON.stringify({ runs, shop }, null, 1) + '\n');
  }
});

const FAM = ['Klassisk', 'Formet', 'Lanterne', 'Sylinder', 'Kantkoblet lanterne', 'Lanterne delte farger', 'Kube', 'Sfære'];
const famName = (f: number) => (f < 8 ? FAM[f]! : FAM[f - 8]! + ' To lys');
const GEO = ['Rosett', 'Bikube', 'Möbius', 'Torus'];
const n = (x: number) => Math.round(x).toLocaleString('nb-NO').replace(/\u00a0/g, ' ');

function report(runs: Run[], shop: { total: number; items: number; groups: Record<string, { n: number; total: number; price: number }> }): string {
  const L: string[] = [];
  L.push('# Økonomisimulering T3.9 (E1.3)', '');
  L.push('Generert av tests/browser/economySim.spec.ts med spillets egen økonomimotor, prisfil og oppgjør (G13.settle, GLEconomy, geometribanken). Kjør på nytt med `GL_WRITE_SIM=1 npx playwright test tests/browser/economySim.spec.ts`.', '');
  L.push('**Forutsetninger:** spilleren løser hvert brett i hver familie i rekkefølge, kapittel for kapittel, og får medaljen profilen gir. Ingen tidsestimater, ingen reklame, ingen kjøp for ekte penger. Profilene er testforutsetninger, ikke målte spillerdata. Dagens og arkivet er regnet for 30 dager.', '');
  L.push('## Sammendrag per profil', '');
  L.push('| Profil | Brett | Opptjent (vanlige familier) | Bonuser | Geometri | Samlet opptjent | Saldo til slutt | Laveste saldo | Låste kapitler | Tvungne kjøp | Flest brett mellom opplåsinger | Avslør brukt |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const r of runs) {
    const t = r.totals;
    L.push(`| ${r.name} | ${n(t.boards)} | ${n(t.earned)} | ${n(t.bonus)} | ${n(t.geo)} | ${n(t.final + t.spentReveal)} | ${n(t.final)} | ${n(t.lowest)} | ${t.locks} | ${t.forced} | ${t.maxGap} | ${t.reveals ? t.reveals + ' (' + n(t.spentReveal) + ' lumen)' : '–'} |`);
  }
  L.push('');
  L.push('## Atelier', '');
  L.push(`Hele Atelier koster ${n(shop.total)} lumen for ${shop.items} varer.`, '');
  L.push('| Kategori | Antall | Pris per vare | Samlet |', '|---|---:|---:|---:|');
  for (const [k, g] of Object.entries(shop.groups)) L.push(`| ${k} | ${g.n} | ${n(g.price)} | ${n(g.total)} |`);
  L.push('', '| Profil | Andel av Atelier med alt innhold løst | Brett per vare til 1000 lumen |', '|---|---:|---:|');
  for (const r of runs) {
    const tot = r.totals.final + r.totals.spentReveal;
    L.push(`| ${r.name} | ${Math.round((tot / shop.total) * 100)} % | ${n(1000 / (tot / (r.totals.boards + 560)))} |`);
  }
  L.push('', '## Dagens og arkiv (30 dager)', '');
  L.push('| Profil | Dagens per dag | Rekkebonus dag 30 | Arkiv: pris per dag | Arkiv: betaling | Arkiv: netto per dag |', '|---|---:|---:|---:|---:|---:|');
  for (const r of runs) L.push(`| ${r.name} | ${n(r.daily.perDay)} | ${n(r.daily.streakDay30)} | ${n(r.archive.avgPrice)} | ${n(r.archive.avgPay)} | ${n(r.archive.avgNet)} |`);
  L.push('', '## Opptjening per familie (Middels erfaren)', '');
  const mid = runs.find((r) => r.name.startsWith('Middels erfaren'))!;
  L.push('| Familie | Kapitler | Brett | Opptjent | Per brett |', '|---|---:|---:|---:|---:|');
  for (let f = 0; f < 16; f++) {
    const cs = mid.chapters.filter((c) => c.family === f);
    if (!cs.length) continue;
    const b = cs.reduce((s, c) => s + c.boards, 0), earned = cs.reduce((s, c) => s + c.earned, 0);
    L.push(`| ${famName(f)} | ${cs.length} | ${b} | ${n(earned)} | ${b ? n(earned / b) : '–'} |`);
  }
  for (const gr of mid.geo) L.push(`| ${GEO[gr.family]} ${gr.mode === 2 ? 'To lys' : 'Ett lys'} | | | ${n(gr.earned)} | |`);
  L.push('', '## Saldo per kapittel (Nybegynner, bronse)', '');
  const br = runs[0]!;
  L.push('| Familie | Kapittel | Brett | Opptjent | Saldo etter |', '|---|---:|---:|---:|---:|');
  for (const c of br.chapters) L.push(`| ${famName(c.family)} | ${c.chapter} | ${c.boards} | ${n(c.earned)} | ${n(c.balance)} |`);
  L.push('');
  return L.join('\n');
}

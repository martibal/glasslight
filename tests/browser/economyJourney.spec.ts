import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

// T5.9: purchasing power along the recommended journey. A fresh profile follows Home's next board
// (getJourneyState().nextKey, the "Continue your journey" button) and plays Dagens every day it
// plays, with the game's own engine (G13.settle). After 3, 10, 25, 50, 100, 200 and 500 boards the
// balance is compared with the Atelier price list: how many items it buys, and when the first one
// can be bought. E3 (docs/economy/belonningsmotoren-E3.md) is computed on the very same boards,
// medals and days, so the two can be compared. Nothing here changes a price.
// GL_WRITE_SIM=1 writes docs/economy/kjopekraft-T59.md.

const js = <T>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;
const CHECK = [3, 10, 25, 50, 100, 200, 500];
const PROFILES: { name: string; perDay: number; playEvery: number; mix: [number, number, number] }[] = [
  { name: 'Hver dag, 5 brett', perDay: 5, playEvery: 1, mix: [10, 30, 60] },
  { name: 'Hver dag, 10 brett', perDay: 10, playEvery: 1, mix: [10, 30, 60] },
  { name: 'Annenhver dag, 4 brett', perDay: 4, playEvery: 2, mix: [20, 40, 40] },
];

test('purchasing power along the recommended journey (T5.9)', async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof getJourneyState==='function'&&typeof GLEconomy!=='undefined'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const runs: any[] = [];
  for (const p of PROFILES) {
    const r = await js<any>(
      page,
      `const P=a,G=G13,E=GLEconomy,CHECK=${JSON.stringify(CHECK)};
       const day0='2027-01-04';
       save35.g13=G.fresh(day0);const e=gl27E();
       const prices=Object.values(E.prices||{}).filter(v=>typeof v==='number').sort((x,y)=>x-y);
       const order=[0,7,4,1,8,5,2,9,6,3];
       const medal=j=>{const s=order[j%10];return s<P.mix[2]/10?3:s<(P.mix[2]+P.mix[1])/10?2:1};
       // E3 on the same boards: board 4/7/10, first board +30, Dagens 15/22/30, three boards in a day +15
       const E3B={1:4,2:7,3:10},E3D={1:15,2:22,3:30};let e3=0,first=true,stop=null,primaryEnd=null;
       // after the primary path: the chapters in campaign order, the first open one with an unplayed board
       const after=()=>{for(const c of [...G13.D.chapters].sort((x,y)=>x.family-y.family||x.chapter-y.chapter)){if(!G.open(e,c))continue;const k=c.keys.find(k=>!e.ranks[k]);if(k)return k}return null};
       const rows=[];let boards=0,j=0,day=0,firstItem=null,firstItem3=null,dailyKeys=0;
       const dailyKey=d=>G13.D.daily[((G.dayNumber(d)-G.dayNumber('2026-12-08'))%G13.D.daily.length+G13.D.daily.length)%G13.D.daily.length];
       while(boards<CHECK.at(-1)&&day<2000){
         const d=G.date(day0,day);day++;
         if((day-1)%P.playEvery)continue;
         G.dayState(e,d);
         const dm=medal(j++);G.settle(e,dailyKey(d),dm,'daily',d);e3+=E3D[dm];dailyKeys++;
         let today=0;
         for(let i=0;i<P.perDay&&boards<CHECK.at(-1);i++){
           let k=getJourneyState().nextKey;if(k)boardKey=k;else{if(primaryEnd===null)primaryEnd=boards;k=after();if(!k){stop='end at '+boards;break}}
           const m=medal(j++);G.settle(e,k,m,'normal',d);boards++;today++;
           e3+=E3B[m]+(first?30:0);first=false;
           if(firstItem===null&&e.balance>=prices[0])firstItem=boards;
           if(firstItem3===null&&e3>=prices[0])firstItem3=boards;
           if(CHECK.includes(boards)){
             const buy=(bal)=>{let n=0,s=0;for(const x of prices){if(s+x>bal)break;s+=x;n++}return n};
             rows.push({boards,days:day,balance:e.balance,items:buy(e.balance),e3,items3:buy(e3)});
           }
         }
         if(today>=3)e3+=15;
       }
       return {stop,primaryEnd,rows,firstItem,firstItem3,cheapest:prices[0],shop:prices.length,shopTotal:prices.reduce((s,x)=>s+x,0)};`,
      p,
    );
    runs.push({ ...p, ...r });
  }
  for (const r of runs) {
    expect(r.rows.length, r.name+' '+r.stop).toBe(CHECK.length);
    expect(r.firstItem, r.name + ': the first Atelier item can be bought along the journey').not.toBeNull();
  }
  if (process.env.GL_WRITE_SIM) {
    mkdirSync('docs/economy', { recursive: true });
    writeFileSync('docs/economy/kjopekraft-T59.md', report(runs));
    writeFileSync('docs/economy/kjopekraft-T59.json', JSON.stringify(runs, null, 1) + '\n');
  }
});

function report(runs: any[]): string {
  const L: string[] = ['# Kjøpekraft langs anbefalt reise (T5.9)', ''];
  L.push('Generert av tests/browser/economyJourney.spec.ts med spillets egen motor (G13.settle, GLEconomy) og prisliste. Spilleren følger «Fortsett reisen» på Hjem og spiller Dagens hver spilledag. E3 er regnet på nøyaktig de samme brettene, medaljene og dagene. Ingen priser er endret.', '');
  L.push('Medaljefordelingen er gull/sølv/bronse 60/30/10 for daglige spillere og 40/40/20 for annenhver dag. Spilletid er ikke brukt (T5.10 måler den først fra nå).', '');
  const r0 = runs[0];
  L.push(`Atelier har ${r0.shop} varer for til sammen ${r0.shopTotal} lumen. Den billigste koster ${r0.cheapest}.`, '');
  for (const r of runs) {
    L.push('## ' + r.name, '');
    L.push(`Hovedreisen har ${r.primaryEnd} brett. Deretter følger spilleren åpne kapitler i kampanjerekkefølge.`, '');
    L.push(`Første vare i Atelier er råd etter **${r.firstItem} brett** med E1.3, og etter ${r.firstItem3 ?? '–'} brett med E3.`, '');
    L.push('| Løste brett | Dager | Lumen E1.3 | Varer E1.3 | Lumen E3 | Varer E3 |', '|---:|---:|---:|---:|---:|---:|');
    for (const x of r.rows) L.push(`| ${x.boards} | ${x.days} | ${x.balance} | ${x.items} | ${x.e3} | ${x.items3} |`);
    L.push('');
  }
  L.push('«Varer» betyr hvor mange varer saldoen kjøper hvis spilleren tar de billigste først.', '');
  return L.join('\n') + '\n';
}

import {test,expect} from 'vitest';
import {defaults,loadProgress} from '../src/storage/progress';
import {cityOf,restore,canRestore,nextCost,rewardCompletion,BUILDINGS,WORKSHOP,workshopUnlocked,hintsPerNewLantern,cityLife,MAX_TIER} from '../src/progression/city';
import {recordCompletion} from '../src/progression/campaign';
import {de} from '../src/levels/campaign.js';
import {generatePuzzle,hashSeed,createTopology,solutionCells} from '../src/engine/index.js';

const win=(p:any,level:any,conf=0,hints=0)=>{recordCompletion(p,de,level,[],conf,hints);return rewardCompletion(p,de,level,conf,hints);};

test('old saves without a city start with an empty wallet and ruined buildings',()=>{
  const p=loadProgress({getItem:()=>JSON.stringify({unlocked:5}),setItem:()=>{}});
  expect(cityOf(p)).toMatchObject({wallet:{shards:0,blueprints:0},tiers:{glassworks:1,inn:1,belltower:1}});
});
test('damaged city data is repaired, not trusted',()=>{
  const p:any=defaults();p.city={wallet:{shards:-50,blueprints:'x'},tiers:{glassworks:99,inn:null},paid:[]};
  const c=cityOf(p);expect(c.wallet).toEqual({shards:0,blueprints:0});expect(c.tiers).toEqual({glassworks:4,inn:1,belltower:1});
});
test('each star pays once; replays pay a little; flawless pays a blueprint',()=>{
  const p=defaults();const ember=de.find((l:any)=>!l.open&&l.k===3&&l.n===5);
  expect(win(p,ember,1,1).shards).toBe(20);
  const second=win(p,ember,0,0);expect(second.shards).toBe(5+10+10);expect(second.blueprints).toBe(1);
  const third=win(p,ember,0,0);expect(third).toMatchObject({shards:5,blueprints:0});
  expect(cityOf(p).wallet).toEqual({shards:50,blueprints:1});
});
test('finishing every Quay lantern pays a district blueprint exactly once',()=>{
  const p=defaults();const quay=de.filter((l:any)=>l.ch===0);
  let bp=0;for(const l of quay)bp+=win(p,l,1,1).blueprints;
  expect(bp).toBe(1);expect(win(p,quay[0],1,1).blueprints).toBe(0);
});
test('restoring spends the cost, climbs one tier and stops at the top',()=>{
  const p=defaults();const c=cityOf(p);
  expect(canRestore(p,'glassworks')).toBe(false);expect(restore(p,'glassworks')).toBeNull();
  c.wallet={shards:1000,blueprints:10};
  for(let t=2;t<=MAX_TIER;t++)expect(restore(p,'glassworks')).toBe(t);
  expect(nextCost(p,'glassworks')).toBeNull();expect(restore(p,'glassworks')).toBeNull();
  c.wallet={shards:2000,blueprints:10};for(let t=2;t<=MAX_TIER;t++)restore(p,'inn');expect(c.wallet).toEqual({shards:2000-40-200-400,blueprints:7});
});
test('costs rise with each tier and later tiers need blueprints',()=>{
  for(const b of BUILDINGS){expect(b.tiers).toHaveLength(4);for(let t=2;t<4;t++){expect(b.costs[t].shards).toBeGreaterThan(b.costs[t-1].shards);expect(b.costs[t].blueprints).toBeGreaterThan(0);}expect(b.costs[1].blueprints).toBe(0);}
});
test('small panes pay a fraction and no blueprints; the first restoration comes within the opening panes',()=>{
  const p=defaults();const quay=de.filter((l:any)=>l.ch===0);
  const pane=win(p,quay[0],0,0);expect(pane.shards).toBeLessThan(12);expect(pane.blueprints).toBe(0);
  for(let i=1;i<6;i++)win(p,quay[i],0,0);
  const cheapest=Math.min(...BUILDINGS.map(b=>b.costs[1].shards));
  expect(cityOf(p).wallet.shards).toBeGreaterThanOrEqual(cheapest);
});
test('the Quay alone cannot finish every building: the economy reaches into later districts',()=>{
  const p=defaults();const quay=de.filter((l:any)=>l.ch===0);for(const l of quay)win(p,l,0,0);
  const need=BUILDINGS.reduce((s,b)=>s+b.costs.reduce((a,c)=>a+c.shards,0),0);
  expect(cityOf(p).wallet.shards).toBeLessThan(need);
});
test('building effects: inn hints and bonuses, glassworks unlocks workshop series',()=>{
  const p=defaults();const c=cityOf(p);
  expect(hintsPerNewLantern(p)).toBe(1);expect(workshopUnlocked(p)).toHaveLength(0);
  c.tiers.inn=2;c.tiers.glassworks=2;expect(hintsPerNewLantern(p)).toBe(2);expect(workshopUnlocked(p).map(r=>r.id)).toEqual(['ws-1','ws-2','ws-3']);
  c.tiers.glassworks=4;expect(workshopUnlocked(p)).toHaveLength(7);
  c.tiers.inn=3;expect(rewardCompletion(p,de,{id:'daily-x',ch:-1,daily:true},1,1)).toMatchObject({shards:80,blueprints:1});
  c.tiers.inn=4;expect(rewardCompletion(p,de,{id:'ws-1',ch:-1,workshop:true},1,1).shards).toBe(Math.round(25*1.5));
});
test('city life grows from 0 to 1 with lanterns and restorations',()=>{
  const p=defaults();expect(cityLife(p,de)).toBe(0);
  for(const l of de.filter((l:any)=>l.ch===0))p.done[l.id]={clear:true};
  expect(cityLife(p,de)).toBeCloseTo(.5);
  Object.assign(cityOf(p).tiers,{glassworks:4,inn:4,belltower:4});expect(cityLife(p,de)).toBe(1);
});
test('every workshop recipe generates a solvable lantern quickly and deterministically',()=>{
  for(const r of WORKSHOP){
    const t0=performance.now();let a:any=null;
    for(let n=0;n<60&&!a;n++)a=generatePuzzle(r.k,r.n,hashSeed(r.seed+'|'+n),{wrap:true,minL:3,maxL:5,crystals:r.crystals,pairs:r.pairs,prisms:r.prisms,stars:r.stars});
    expect(a,r.id).toBeTruthy();expect(performance.now()-t0,r.id).toBeLessThan(8000);
    const topo=createTopology(r.k,r.n);expect(solutionCells(topo,a.sol)).toHaveLength(r.k*r.n);
  }
},120000);

import {test,expect} from 'vitest';
import {defaults} from '../src/storage/progress';
import {weekOf,goalsOf,track,weekState,eventOf,eventProgress,claimEvent,eventLanternId,eventRecipe,nextUp,EVENTS,CHEST,daysLeftInWeek} from '../src/progression/weekly';
import {cityOf} from '../src/progression/city';
import {owns,ITEMS} from '../src/progression/collection';
import {knownMechanics} from '../src/progression/daily';
import {de} from '../src/levels/campaign.js';
import {generatePuzzle,hashSeed} from '../src/engine/index.js';
const L=de as any;

test('weeks start on Monday and goals rotate by week',()=>{
  expect(weekOf('2026-11-30')).toBe(weekOf('2026-12-06'));expect(weekOf('2026-12-07')).toBe(weekOf('2026-11-30')+1);
  expect(daysLeftInWeek('2026-11-30')).toBe(7);expect(daysLeftInWeek('2026-12-06')).toBe(1);
  const a=goalsOf(100),b=goalsOf(101);expect(a).toHaveLength(3);expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
});
test('goals pay out once as they complete and the chest opens with all three',()=>{
  const p=defaults(),today='2026-12-02',goals=goalsOf(weekOf(today));
  let shards=0,chest=false;
  for(let i=0;i<30;i++){const r=track(p,today,{lit:1,flawless:1,master:1,event:1,restore:1});shards+=r.shards;chest=chest||r.chest;}
  expect(chest).toBe(true);
  expect(shards).toBe(goals.reduce((s,g)=>s+g.shards,0)+CHEST.shards);
  expect(cityOf(p).wallet.blueprints).toBe(CHEST.blueprints);
  expect(track(p,today,{lit:5}).shards).toBe(0);
});
test('a new week resets the counters',()=>{
  const p=defaults();track(p,'2026-12-02',{lit:7});
  expect(weekState(p,'2026-12-08').counts.lit).toBe(0);
});
test('the event look is granted once when all seven event lanterns are lit, and only then',()=>{
  const p=defaults(),today='2026-12-02',ep=eventProgress(p,today),item=ITEMS.find(i=>i.id===ep.event.item)!;
  for(let i=0;i<6;i++)p.done[eventLanternId(ep.week,i)]={clear:true,noHint:true};
  expect(claimEvent(p,today)).toBe(false);expect(owns(p,L,item)).toBe(false);
  p.done[eventLanternId(ep.week,6)]={clear:true,noHint:true};
  expect(claimEvent(p,today)).toBe(true);expect(owns(p,L,item)).toBe(true);expect(claimEvent(p,today)).toBe(false);
  expect(EVENTS.every(e=>ITEMS.some(i=>i.id===e.item))).toBe(true);
});
test('event lanterns ramp up through the week and generate',()=>{
  for(const stage of [20,150,300]){const known=knownMechanics(L,stage);
    for(let i=0;i<7;i++){const r=eventRecipe(i,known);let a=null;
      for(let n=0;n<40&&!a;n++)a=generatePuzzle(r.k,r.n,hashSeed('event|t|'+stage+'|'+i+'|0|'+n),{open:r.open,wrap:r.wrap,minL:1,maxL:r.maxL,crystals:r.crystals,prisms:r.prisms,stars:r.stars});
      expect(a,stage+':'+i).toBeTruthy();}
  }
},120000);
test('next up offers something close: a restoration, a new mechanic or the chapter end',()=>{
  const p=defaults();p.unlocked=1;
  const ups=nextUp(p,L,'2026-12-02');expect(ups.length).toBeGreaterThan(0);expect(ups.length).toBeLessThanOrEqual(2);
  cityOf(p).wallet.shards=40;expect(nextUp(p,L,'2026-12-02')[0].text).toContain('Restore');
});

import {test,expect} from 'vitest';
import {defaults} from '../src/storage/progress';
import {recordDaily,currentStreak,streakOf,unlockedFlames,nextFlame,masterRecipe,knownMechanics,shareText,FLAMES} from '../src/progression/daily';
import {de} from '../src/levels/campaign.js';
import {generatePuzzle,hashSeed} from '../src/engine/index.js';

test('streak grows night by night and counts a replay only once',()=>{
  const p=defaults();
  expect(recordDaily(p,'2026-12-01').count).toBe(1);
  expect(recordDaily(p,'2026-12-01')).toMatchObject({count:1,first:false});
  expect(recordDaily(p,'2026-12-02').count).toBe(2);
  expect(recordDaily(p,'2026-12-03').count).toBe(3);
  expect(currentStreak(p,'2026-12-04')).toMatchObject({count:3,atRisk:false,litToday:false});
});
test('one missed night is forgiven by a freeze; the freeze refills on Monday',()=>{
  const p=defaults();
  recordDaily(p,'2026-11-30');recordDaily(p,'2026-12-01'); // Mon, Tue
  expect(currentStreak(p,'2026-12-03')).toMatchObject({count:2,atRisk:true});
  const r=recordDaily(p,'2026-12-03'); // missed Wednesday... the 2nd
  expect(r).toMatchObject({count:3,usedFreeze:true});
  expect(streakOf(p).freezes).toBe(0);
  // a second gap in the same week breaks the streak
  expect(recordDaily(p,'2026-12-05').count).toBe(1);
  // next Monday the freeze is back
  recordDaily(p,'2026-12-06');
  expect(currentStreak(p,'2026-12-08')).toMatchObject({atRisk:true});
  expect(streakOf(p).freezes).toBe(1);
});
test('two missed nights break the streak',()=>{
  const p=defaults();recordDaily(p,'2026-12-01');
  expect(currentStreak(p,'2026-12-04').count).toBe(0);
  expect(recordDaily(p,'2026-12-04').count).toBe(1);
});
test('flames unlock at 3, 7, 14 and 30 nights and stay unlocked',()=>{
  const p=defaults();
  expect(unlockedFlames(p).map(f=>f.id)).toEqual(['amber']);
  const start=new Date('2026-12-01T12:00:00');let fresh:string[]=[];
  for(let d=0;d<7;d++){const t=new Date(start.getTime()+d*864e5);const key=t.toISOString().slice(0,10);fresh.push(...recordDaily(p,key).newFlames.map(f=>f.id));}
  expect(fresh).toEqual(['rose','aurora']);
  expect(nextFlame(p)?.id).toBe('violet');
  recordDaily(p,'2026-12-20');expect(unlockedFlames(p)).toHaveLength(3);
  expect(FLAMES.map(f=>f.nights)).toEqual([0,3,7,14,30]);
});
test('damaged streak data is repaired',()=>{
  const p:any=defaults();p.streak={count:-3,best:'x',last:5,freezes:9,frozen:'no'};
  expect(streakOf(p)).toMatchObject({count:0,best:0,last:null,freezes:1,frozen:[]});
});
test('the master lantern uses only mechanics the player has met, and is harder than the path around it',()=>{
  const early=knownMechanics(de as any,25),late=knownMechanics(de as any,300);
  const a=masterRecipe('2026-12-01',early),b=masterRecipe('2026-12-01',late);
  expect(a.open).toBe(true);expect(a.crystals+a.pairs+a.prisms+a.stars).toBe(0);
  expect(b.open).toBe(false);expect(b.maxL).toBe(5);expect(b.crystals+b.pairs+b.prisms+b.stars).toBeGreaterThan(0);
});
test('a week of master lanterns generate in reasonable time',()=>{
  for(const [stage,dates] of [[25,['2026-12-01','2026-12-02']],[300,['2026-12-03','2026-12-04','2026-12-05']]] as const){
    for(const d of dates){const r=masterRecipe(d,knownMechanics(de as any,stage));const t0=performance.now();let a=null;
      for(let n=0;n<40&&!a;n++)a=generatePuzzle(r.k,r.n,hashSeed('master|'+d+'|0|'+n),{open:r.open,wrap:r.wrap,minL:3,maxL:r.maxL,crystals:r.crystals,pairs:r.pairs,prisms:r.prisms,stars:r.stars});
      expect(a,d).toBeTruthy();expect(performance.now()-t0,d).toBeLessThan(15000);}
  }
},120000);
test('share text has no spoilers and shows the streak',()=>{
  const t=shareText({date:'2026-12-01',sides:6,n:5,mechanics:['Crystals'],seconds:252,hints:0,conflicts:1,streak:5});
  expect(t).toContain('Master lantern 2026-12-01');expect(t).toContain('4:12');expect(t).toContain('★☆★');expect(t).toContain('5 nights');
});

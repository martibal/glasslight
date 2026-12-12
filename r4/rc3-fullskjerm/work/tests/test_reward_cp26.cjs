'use strict';const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');const read=f=>fs.readFileSync(f,'utf8'),clone=x=>JSON.parse(JSON.stringify(x));let n=0;
function context(data,engine){const c=vm.createContext({D:JSON.parse(read(data)),console,PRODUCTION:true,GLP36_PLAYER:true});vm.runInContext(`const GL27_DATA=D;${read('quota_actual.js')}\n${read(engine)}\n${read('purchase.js')}\nthis.api={G:G13,A:glCP14Access()}`,c);return c.api;}
const prior=context('cp25_data.json','cp25_engine.js'),now=context('data.json','production_engine.js'),{G,A}=now;const old=prior.G,day='2026-12-12',active=G.D.chapters.filter(c=>[8,9].includes(c.family)).flatMap(c=>c.keys);assert.equal(active.length,140);
for(const k of active){const b=G.B.get(k);const w={8:.5,9:.75,10:1}[b.rows];assert.equal(b.score,w);assert.deepEqual([1,2,3].map(r=>G.reward(k,r)),b.rows===8?[6,9,12]:[7,11,14]);}
console.log('PASS',++n,'140 new campaign score/rewards');
for(const k of G.D.dailyTwo)for(const r of [1,2,3])assert.equal(G.reward(k,r,'daily2'),old.reward(k,r,'daily2'));
console.log('PASS',++n,'90 daily boards retain CP25 rewards');
for(const fam of [0,1])for(const rank of [1,2,3]){const e=old.fresh(day,2000);prior.A.buy(e,fam,()=>true,()=>true);const key=active.find(k=>G.B.get(k).family===fam&&G.B.get(k).rows===9);old.settle(e,key,rank,'normal');const before=clone(e),after=G.normalize(clone(e));for(const field of ['balance','opening','tx','results','ranks','streak','milestones','entitlements'])assert.deepEqual(clone(after[field]),before[field],field);const replay=G.settle(after,key,rank,'normal');assert.equal(replay.earned,0);assert.equal(after.balance,before.balance);}
console.log('PASS',++n,'6 CP25 medal/ledger profiles preserve earned lumens and no replay payout');
console.log('TOTAL',n,'PASS');

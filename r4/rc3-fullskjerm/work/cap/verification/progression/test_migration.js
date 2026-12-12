'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const data=JSON.parse(fs.readFileSync('data.json')),cp1=JSON.parse(fs.readFileSync('previous_chapters.json')),cp2=JSON.parse(fs.readFileSync('new_chapters.json')),moved=JSON.parse(fs.readFileSync('moved.json'));
const engine=fs.readFileSync('engine.js','utf8'),migration=fs.readFileSync('migration.js','utf8'),storage=fs.readFileSync('storage.js','utf8'),backup=fs.readFileSync('backup.js','utf8');
const canonical=x=>JSON.parse(JSON.stringify(x));let n=0;function test(name,fn){fn();console.log('PASS',++n,name);}
for(const production of [true,false]){
 const make=(chapters,extra='')=>{const c=vm.createContext({PRODUCTION:production,GLP36_PLAYER:production});vm.runInContext('const GL27_DATA='+JSON.stringify({...data,chapters})+';\n'+engine+'\n'+storage+'\n'+backup+'\nlet save35={},storageOK35=true;let validSave35=v=>({...v,g13:G13.normalize(v.g13)}),read35=()=>{},write35=()=>true;\n'+extra+'\nthis.api={G13,GLP36Storage,GLP36Backup,validSave35,snapshot:typeof glSizeSnapshot===\'function\'?glSizeSnapshot:null}',c);return c.api;};
 const newAPI=make(cp2,migration),H=newAPI.G13,tag=production?'production':'test';
 test(tag+' partition: 1740 free boards, 60 pack boards, unchanged daily/master and geometry metadata',()=>{const old=make(cp1).G13;for(const field of ['boards','packs','daily','master','prices','products','catalog','freeCount'])assert.deepEqual(canonical(old.D[field]),canonical(H.D[field]),field);assert.equal(old.at.size,1740);assert.equal(H.B.size,1800);const mv=Object.values(moved).flat();assert.equal(new Set(mv).size,mv.length);assert.equal(H.at.size+mv.length,1740);assert.equal(new Set(H.D.daily).size,1740);for(const k of mv){assert(H.B.has(k));assert(H.D.daily.includes(k));assert(!H.at.has(k));assert(!H.packFor(k));}for(const k of H.at.keys())assert(old.at.has(k));});
 test(tag+' 16200 reward comparisons unchanged',()=>{const old=make(cp1).G13;for(const k of old.B.keys())for(const r of [1,2,3])for(const m of ['normal','daily','master'])assert.equal(old.reward(k,r,m),H.reward(k,r,m));});
 test(tag+' star gate / max for every new chapter',()=>{for(const c of H.D.chapters){assert.equal(H.maxStars(c),3*c.keys.length);assert.equal(H.gate(c),2*c.keys.length);}});
 test(tag+' same date cycle for 1740 days plus past archive dates',()=>{const old=make(cp1).G13;const pick=(G,d)=>G.D.daily[((G.dayNumber(d)-G.dayNumber('2026-12-08'))%G.D.daily.length+G.D.daily.length)%G.D.daily.length];const seen=new Set();for(let i=-30;i<1740;i++){const d=H.date('2026-12-08',i);assert.equal(pick(H,d),pick(old,d));seen.add(pick(H,d));}for(const k of Object.values(moved).flat())assert(seen.has(k));});
 for(const [rev,chs] of [[0,data.chapters],[1,cp1],[2,JSON.parse(fs.readFileSync('R2_chapters.json'))]]){
  const oldAPI=make(chs),G=oldAPI.G13;
  for(let f=0;f<8;f++)for(const profile of ['stars','purchase','mixed','all-in-one','fully-purchased','fully-completed']){
   test(`${tag} rev${rev} family ${f} ${profile}: snapshot, backup round-trip and storage`,()=>{
    const e=G.fresh('2026-12-10',100000);e.variantOrderRevision=1;if(rev)e.sizeOrderRevision=rev;
    const cs=G.D.chapters.filter(c=>c.family===f),newcs=H.D.chapters.filter(c=>c.family===f);
    if(profile==='stars'||profile==='mixed'){for(const k of cs[0].keys.slice(0,7))G.settle(e,k,3);assert(G.open(e,cs[1]));}
    if(profile==='purchase'||profile==='mixed'){const c=G.firstLocked(e,f);assert(G.unlock(e,c));}
    if(profile==='mixed'){for(const k of cs[1].keys.slice(0,3))G.settle(e,k,2);e.played[cs[1].keys[4]]=true;}
    if(profile==='all-in-one')e.entitlements.all_in_one=true;
    if(profile==='fully-purchased')while(G.firstLocked(e,f))assert(G.unlock(e,G.firstLocked(e,f)));
    if(profile==='fully-completed')for(const c of cs)for(const k of c.keys)G.settle(e,k,3);
    const before=canonical(e),oldOpen=G.D.chapters.filter(c=>G.open(e,c)).map(c=>[c.family,c.chapter]);
    const state=newAPI.validSave35({version:1,g13:e}).g13;
    for(const [family,ch] of oldOpen){const max=H.D.chapters.filter(c=>c.family===family).length;if(ch<=max)assert(H.open(state,H.C.get(family+':'+ch)),family+':'+ch);}
    for(const [k,v] of Object.entries(before))if(!['unlocked','milestones','sizeOrderRevision'].includes(k))assert.deepEqual(canonical(state[k]),v,k);
    for(const [k,v] of Object.entries(before.unlocked))assert.equal(state.unlocked[k],v,k);
    for(const [k,v] of Object.entries(before.milestones))assert.equal(state.milestones[k],v,k);
    assert.equal(state.sizeOrderRevision,3);const snapshot=canonical(state);newAPI.snapshot(state);assert.deepEqual(canonical(state),snapshot);
    if(profile==='fully-purchased'||profile==='fully-completed')for(const c of newcs)assert(H.open(state,c));
    const file={version:1,last:cs[0].keys[0],attempts:{},g13:before};const boardFor=k=>H.B.has(k)?[[0]]:null;
    const raw=oldAPI.GLP36Storage.encode(JSON.stringify(file),138),parsed=newAPI.GLP36Backup.parse(raw,newAPI.GLP36Storage.decode,newAPI.validSave35,boardFor);assert.deepEqual(canonical(parsed.g13),snapshot);
    const raw2=newAPI.GLP36Storage.encode(JSON.stringify(parsed),139),p2=newAPI.GLP36Backup.parse(raw2,newAPI.GLP36Storage.decode,newAPI.validSave35,boardFor);assert.deepEqual(canonical(p2),canonical(parsed));newAPI.GLP36Backup.protect(parsed,p2,(a,b)=>H.D.chapters.every(c=>!H.open(a,c)||H.open(b,c)));
    const mem=new Map(),store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};oldAPI.GLP36Storage.commit(store,'save',file,null);const loaded=newAPI.GLP36Storage.read(store,'save',newAPI.validSave35);assert.deepEqual(canonical(loaded.state.g13),snapshot);const saved=newAPI.GLP36Storage.commit(store,'save',loaded.state,loaded);assert.equal(saved.revision,2);assert.deepEqual(canonical(newAPI.GLP36Storage.read(store,'save',newAPI.validSave35).state.g13),snapshot);
    const k=Object.keys(state.ranks)[0];if(k){const bal=state.balance,tx=canonical(state.tx);assert.equal(H.settle(state,k,state.ranks[k]).earned,0);assert.equal(state.balance,bal);assert.deepEqual(canonical(state.tx),tx);}
   });
  }
 }
 for(let f=0;f<8;f++)test(tag+' family '+f+' no regrouped milestone payout',()=>{const G=make(cp1).G13,e=G.fresh('2026-12-10',0);e.sizeOrderRevision=1;const c=H.C.get(f+':2');for(const k of c.keys)G.settle(e,k,3);const balance=e.balance,tx=canonical(e.tx);newAPI.snapshot(e);assert(e.milestones['chapter:'+f+':2']);assert(e.milestones['perfect:'+f+':2']);assert.equal(H.settle(e,c.keys[0],3).earned,0);assert.equal(e.balance,balance);assert.deepEqual(canonical(e.tx),tx);});
 for(let f=0;f<8;f++)if(moved[f].length)test(tag+' family '+f+' moved medals excluded from chapter stars, daily + archive retained',()=>{const G=make(cp1).G13,e=G.fresh('2026-12-10',1000);e.sizeOrderRevision=1;e.variantOrderRevision=1;const k=moved[f][0],day=e.lastDay;G.settle(e,k,3,'daily',day);e.archive[day]=k;e.modeAttempts['archive:'+day+':'+k]={started:true};const before=canonical(e),v=newAPI.validSave35({g13:e}).g13;assert.equal(v.ranks[k],3);assert.equal(v.daily[day].key,k);assert.equal(v.archive[day],k);assert.deepEqual(canonical(v.modeAttempts),before.modeAttempts);assert(H.D.chapters.filter(c=>c.family===f).every(c=>H.stars(v,c)===0));assert.equal(v.balance,before.balance);assert.deepEqual(canonical(v.tx),before.tx);assert.equal(H.settle(v,k,3,'daily',day).earned,0);assert.equal(H.settle(v,k,3,'archive',day).earned,0);assert.equal(v.balance,before.balance);assert.deepEqual(canonical(v.tx),before.tx);});
 test(tag+' fresh profile no payment / no extra opens',()=>{const e=H.fresh('2026-12-10');newAPI.snapshot(e);assert.equal(e.balance,0);assert.equal(e.tx.length,0);assert.equal(Object.keys(e.unlocked).length,0);assert.equal(Object.keys(e.milestones).length,0);});
}
console.log('TOTAL',n,'PASS');

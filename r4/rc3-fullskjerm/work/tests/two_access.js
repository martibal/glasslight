/* Staged adapter; no DOM or storage side effects. Wire only once a family is playable. */
(function(root){'use strict';
function create(G13, purchase, config){
 const price=config.chapterPrice*2;
 if(!Number.isSafeInteger(price)||price<=0)throw Error('price');
 const family=f=>Number.isInteger(f)&&f>=0&&f<8;
 const id=f=>'two_variant:'+f;
 const flag=f=>'two:'+f;
 const chapter=f=>G13.C.get(f+':3');
 const natural=(e,f)=>family(f)&&!!chapter(f)&&G13.done(e,chapter(f));
 function paid(e,f){return family(f)&&e.entitlements[flag(f)]===true&&e.tx.some(t=>t.id===id(f)&&t.kind==='two_variant'&&t.detail===String(f)&&t.amount===-price);}
 function access(e,f){return !!(family(f)&&(natural(e,f)||paid(e,f)));}
 function progress(e,f){const keys=chapter(f)?.keys||[];return {completed:keys.filter(k=>e.ranks[k]>0).length,total:keys.length};}
 function valid(e){
  for(const [key,value] of Object.entries(e.entitlements||{}))if(key.startsWith('two:')){const f=Number(key.slice(4));if(!family(f)||key!==flag(f)||value!==true||!paid(e,f))return false;}
  const seen=new Set();for(const t of e.tx){if(t.kind==='two_variant'||t.id.startsWith('two_variant:')){const f=Number(t.detail);if(!family(f)||t.detail!==String(f)||t.id!==id(f)||t.kind!=='two_variant'||t.amount!==-price||e.entitlements[flag(f)]!==true||seen.has(f))return false;seen.add(f);}}
  return true;
 }
 // Ready predicate is supplied by the actual registered board bank, never by a client button.
 function buy(e,f,commit,ready){if(!family(f)||!ready(f)||!valid(e)||access(e,f))return 'unchanged';return purchase.run(e,()=>{if(access(e,f)||!G13.spend(e,price,'two_variant',String(f),id(f)))return false;e.entitlements[flag(f)]=true;return true;},commit);}
 // Natural access is derived from chapter membership/ranks, with no ledger write on migration.
 // A CP07 Classic completion is checked separately during migration from its historical chapter list.
 // Historical access must be proven from preserved ranks, not an unverified boolean.
 function historical(e,f){return f===0&&config.historicalClassicChapter3?.length>0&&config.historicalClassicChapter3.every(k=>e.ranks[k]>0);}
 function migratedAccess(e,f){return access(e,f)||historical(e,f);}
 function buyMigrated(e,f,commit,ready){if(migratedAccess(e,f))return 'unchanged';return buy(e,f,commit,ready);}
 return Object.freeze({price,access:migratedAccess,paid,progress,valid,buy:buyMigrated});
}
if(typeof module!=='undefined')module.exports={create};else root.GLTwoAccess={create};
})(globalThis);

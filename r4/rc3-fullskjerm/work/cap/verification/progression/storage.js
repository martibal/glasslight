const GLP36Storage=(()=>{
 const tag='glasslight.save.v2';
 function checksum(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h=Math.imul(h^(s.charCodeAt(i)&255),0x01000193);h=Math.imul(h^(s.charCodeAt(i)>>>8),0x01000193);}return (h>>>0).toString(16).padStart(8,'0');}
 function encode(payload,revision){if(typeof payload!=='string'||!Number.isSafeInteger(revision)||revision<1)throw Error('Invalid storage revision');return JSON.stringify({format:tag,revision,payload,checksum:checksum(revision+'\n'+payload)});}
 function decode(raw){if(typeof raw!=='string')throw Error('Missing save');const obj=JSON.parse(raw);if(obj&&obj.format===tag){if(!Number.isSafeInteger(obj.revision)||obj.revision<1||typeof obj.payload!=='string'||obj.checksum!==checksum(obj.revision+'\n'+obj.payload))throw Error('Save checksum or revision invalid');return {state:JSON.parse(obj.payload),payload:obj.payload,revision:obj.revision,raw};}if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.hasOwn(obj,'format'))throw Error('Unknown save format');return {state:obj,payload:raw,revision:0,raw};}
 function candidate(store,k,validate){const raw=store.getItem(k);if(raw===null)return null;try{const d=decode(raw);return {...d,state:validate(d.state),source:k};}catch{return null;}}
 function put(store,key,raw){store.setItem(key,raw);if(store.getItem(key)!==raw)throw Error('Storage verification failed: '+key);}
 function read(store,key,validate,legacyKeys=[]){const keys=[key,key+'.mirror',key+'.previous'];let found=keys.some(k=>store.getItem(k)!==null);const main=candidate(store,key,validate);if(main)return {...main,found:true};const recover=keys.slice(1).map(k=>candidate(store,k,validate)).filter(Boolean).sort((a,b)=>b.revision-a.revision);if(recover.length)return {...recover[0],found:true};if(!found&&store.getItem(key+'.new')===null){for(const source of legacyKeys){if(store.getItem(source)===null)continue;found=true;const c=candidate(store,source,validate);if(c)return {...c,found:true};}}return {state:null,payload:null,raw:null,revision:0,source:null,found};}
 function commit(store,key,state,last){const payload=JSON.stringify(state);const unchanged=last?.revision>0&&last.payload===payload&&last.source===key&&store.getItem(key)===last.raw;let revision=last?.revision||0,raw=last?.raw;
   if(!unchanged){revision++;raw=encode(payload,revision);if(last?.raw&&last.source!==key+'.previous')put(store,key+'.previous',last.raw);put(store,key,raw);}
   // At this point commit succeeded. A mirror failure is degraded redundancy, not a failed transaction.
   let redundancy=true;try{if(store.getItem(key+'.mirror')!==raw)put(store,key+'.mirror',raw);const p=store.getItem(key+'.previous');let valid=false;try{valid=decode(p).revision<=revision;}catch{}if(!valid)put(store,key+'.previous',raw);}catch{redundancy=false;}
   return {state:JSON.parse(payload),payload,revision,raw,source:key,found:true,redundancy};
 }
 return Object.freeze({encode,decode,read,commit,checksum});
})();
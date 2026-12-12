/* Android only: keep the existing synchronous P3-6 storage contract. */
const GLNativeStore=(()=>{
 const base='glasslight.phase13.test.v1';
 const keys=[base,base+'.mirror',base+'.previous',base+'.new',base+'.reset-stage','glasslight.master.lab115.v1','glasslight.master.lab115.v1.previous','glasslight.experience.v1','glasslight.phase13.test.daily.v1'];
 let initialized=false;
 const native=()=>window.GlasslightNativeSlots;
 function init(){
  const n=native();if(!n)throw Error('Native storage bridge missing');
  if(!initialized){if(!n.isReady()){const data={};for(const k of keys)data[k]=localStorage.getItem(k);if(n.seed(JSON.stringify(data))!==true)throw Error('Native seed failed');}if(n.isReady()!==true)throw Error('Native storage unavailable');initialized=true;}
  return n;
 }
 const store={getItem(k){return init().getItem(k);},setItem(k,v){if(init().setItem(k,String(v))!==true)throw Error('Native write failed');},removeItem(k){if(init().removeItem(k)!==true)throw Error('Native removal failed');}};
 return Object.freeze(store);
})();

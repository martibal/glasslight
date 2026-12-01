import {creativeSlots,creativeAvailable} from '../rendering/p3-creative.js';
// P3AudioPort. The offline distribution ships a single codec; dev supports both.
export function createP3Audio({onError=()=>{},onStatus=()=>{}}={}){
 let ctx=null,sfx,music,settings={sound:true,music:true,haptics:true,motion:true},hidden=false,disposed=false,starting=false,ready=null,epoch=0,suspension=Promise.resolve();
 const cache=new Map(),last=new Map(),voices=new Map(),loops=[];
 const choose=(key,items)=>{const previous=last.get(key);const choices=items.map((_,i)=>i).filter(i=>i!==previous);const i=choices[Math.floor(Math.random()*choices.length)];last.set(key,i);return items[i];};
 async function buffer(asset){
  if(!asset)throw Error('Missing audio slot');
  const probe=document.createElement('audio'),order=(probe.canPlayType('audio/ogg; codecs="vorbis"')?[asset.ogg,asset.aac]:[asset.aac,asset.ogg]).filter(Boolean),key=order.join('|');
  if(!cache.has(key))cache.set(key,(async()=>{
   for(const url of order){try{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return await ctx.decodeAudioData(await r.arrayBuffer());}catch{}}
   throw Error('No packaged audio codec decoded');
  })().catch(e=>{cache.delete(key);throw e;}));
  return cache.get(key);
 }
 function updateGain(){if(!ctx)return;sfx.gain.setTargetAtTime(settings.sound?1:0,ctx.currentTime,.025);music.gain.setTargetAtTime(settings.music?1:0,ctx.currentTime,.05);}
 async function startMusic(){
  if(starting||loops.length||!ctx||!settings.music||hidden||disposed)return;starting=true;
  try{const buffers=await Promise.all(creativeSlots.music.map(buffer));if(disposed||!settings.music||hidden||ctx.state!=='running')return;
   if(buffers.some(b=>b.duration<47.975))throw Error('Invalid music loop length');
   const at=ctx.currentTime+.025;buffers.forEach((b,i)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.loopStart=0;s.loopEnd=Math.min(48,b.duration);g.gain.value=i===0?.24:.10;s.connect(g).connect(music);s.start(at);loops.push(s);});onStatus('playing');
  }catch(e){onError(String(e));}finally{starting=false;}
 }
 async function unlock(){
  if(!creativeAvailable||disposed||hidden)return false;
  if(!settings.sound&&!settings.music)return false;
  if(ctx?.state==='running'&&!ready){void startMusic();return true;}
  if(!ready)ready=(async()=>{try{if(!ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('WebAudio unavailable');ctx=new C();sfx=ctx.createGain();music=ctx.createGain();sfx.connect(ctx.destination);music.connect(ctx.destination);updateGain();}
   await suspension;if(hidden||disposed)return false;if(ctx.state!=='running')await ctx.resume();onStatus(ctx.state);return ctx.state==='running';
  }catch(e){onError(String(e));return false;}})().finally(()=>{ready=null;});
  const ok=await ready;if(ok)void startMusic();return ok;
 }
 async function play(key,bank,level){
  if(!settings.sound||hidden||disposed||!bank)return;
  const generation=epoch;if(!await unlock())return;
  try{const b=await buffer(choose(key,bank));if(disposed||hidden||!settings.sound||ctx.state!=='running'||generation!==epoch)return;
   if(voices.size>=3){const ordered=[...voices].sort((a,b)=>a[1]-b[1]),[old,priority]=ordered[0];if(priority>level)return;voices.delete(old);try{old.stop();}catch{}}
   const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;gain.gain.value=.224;source.connect(gain).connect(sfx);voices.set(source,level);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};source.start();onStatus('playing');
  }catch(e){onError(String(e));}
 }
 function stopEffects(){epoch++;for(const s of voices.keys()){try{s.stop();}catch{}}voices.clear();}
 function configure(next){const was=settings.sound;settings={...next};updateGain();if(was&&!settings.sound)stopEffects();if(ctx&&settings.music&&!hidden)void unlock();}
 function feedback(level,action='light'){
  if(level===1){if(settings.haptics)navigator.vibrate?.(creativeSlots.haptics.action);void play(action,creativeSlots.sound.action[action],level);}
  else if(level===2)void play('region',creativeSlots.sound.region,level);
  else if(level===3)void play('face',creativeSlots.sound.face,level);
  else if(level===4){if(settings.haptics)navigator.vibrate?.(creativeSlots.haptics.completion);void play('completion',creativeSlots.sound.completion,level);}
  else if(level===5)void play('world',creativeSlots.sound.world,level);
 }
 function pause(value){hidden=value;if(!ctx)return;if(value){stopEffects();suspension=ctx.suspend().catch(()=>{});onStatus('paused');}else void unlock();}
 function dispose(){disposed=true;stopEffects();for(const s of loops){try{s.stop();}catch{}}if(ctx)void ctx.close().catch(()=>{});cache.clear();}
 return {configure,feedback,pause,dispose,unlock};
}

import {creativeSlots,creativeAvailable} from '../rendering/p3-creative.js';
// P3AudioPort: sample buffers are fetched on demand, independently of scene rendering.
export function createP3Audio({onError=()=>{}}={}){
 let ctx=null,sfx,music,settings={sound:true,music:true,haptics:true,motion:true},hidden=false,disposed=false,starting=false;
 const cache=new Map(),last=new Map(),voices=new Set(),loops=[];
 const choose=(key,items)=>{const previous=last.get(key);const choices=items.map((_,i)=>i).filter(i=>i!==previous);const i=choices[Math.floor(Math.random()*choices.length)];last.set(key,i);return items[i];};
 async function buffer(asset){
  if(!asset)throw Error('Missing audio slot');
  if(!cache.has(asset.ogg))cache.set(asset.ogg,(async()=>{
   const probe=document.createElement('audio');const order=probe.canPlayType('audio/ogg; codecs="vorbis"')?[asset.ogg,asset.aac]:[asset.aac,asset.ogg];
   for(const url of order){try{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return await ctx.decodeAudioData(await r.arrayBuffer());}catch{}}
   throw Error('Both audio codecs failed');
  })().catch(e=>{cache.delete(asset.ogg);throw e;}));
  return cache.get(asset.ogg);
 }
 function updateGain(){if(!ctx)return;sfx.gain.setTargetAtTime(settings.sound?1:0,ctx.currentTime,.025);music.gain.setTargetAtTime(settings.music?1:0,ctx.currentTime,.05);}
 async function startMusic(){
  if(starting||loops.length||!ctx||!settings.music||hidden||disposed)return;starting=true;
  try{const buffers=await Promise.all(creativeSlots.music.map(buffer));if(disposed||!settings.music||hidden)return;
   const at=ctx.currentTime+.025;buffers.forEach((b,i)=>{const duration=48;if(b.duration<duration-.025)throw Error('Invalid music loop length');
    const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.loopStart=0;s.loopEnd=Math.min(duration,b.duration);g.gain.value=i===0?.24:.10;s.connect(g).connect(music);s.start(at);loops.push(s);});
  }catch(e){onError(String(e));}finally{starting=false;}
 }
 async function unlock(){
  if(!creativeAvailable||disposed||hidden)return;
  try{if(!ctx){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('WebAudio unavailable');ctx=new C();sfx=ctx.createGain();music=ctx.createGain();sfx.connect(ctx.destination);music.connect(ctx.destination);updateGain();}
   if(ctx.state==='suspended')await ctx.resume();await startMusic();
  }catch(e){onError(String(e));}
 }
 async function play(key,bank){
  if(!ctx||!settings.sound||hidden||disposed||!bank)return;
  try{const b=await buffer(choose(key,bank));if(disposed||hidden||!settings.sound||ctx.state!=='running')return;
   if(voices.size>=3){const old=voices.values().next().value;voices.delete(old);try{old.stop();}catch{}}
   const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;gain.gain.value=.224;source.connect(gain).connect(sfx);voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();};source.start();
  }catch(e){onError(String(e));}
 }
 function configure(next){settings={...next};updateGain();if(!settings.sound)for(const s of voices){try{s.stop();}catch{}}if(ctx&&settings.music)void startMusic();}
 function feedback(level,action='light'){
  if(level===1){if(settings.haptics)navigator.vibrate?.(creativeSlots.haptics.action);void play(action,creativeSlots.sound.action[action]);}
  else if(level===2)void play('region',creativeSlots.sound.region);
  else if(level===3)void play('face',creativeSlots.sound.face);
  else if(level===4){if(settings.haptics)navigator.vibrate?.(creativeSlots.haptics.completion);void play('completion',creativeSlots.sound.completion);}
  else if(level===5)void play('world',creativeSlots.sound.world);
 }
 function pause(value){hidden=value;if(!ctx)return;if(value){for(const s of voices){try{s.stop();}catch{}}void ctx.suspend().catch(()=>{});}else void unlock();}
 function dispose(){disposed=true;for(const s of [...voices,...loops]){try{s.stop();}catch{}}if(ctx)void ctx.close().catch(()=>{});cache.clear();}
 return {configure,feedback,pause,dispose,unlock};
}

import {test,expect,vi} from 'vitest';
import {createMusic,notesForChord,MUSIC_VOLUME} from '../src/audio/music.js';
import {defaults,loadProgress} from '../src/storage/progress';

// Minimal stand-in for an AudioContext that records what the music schedules.
function fakeContext(){
  const log={oscillators:[],started:0};
  const param=v=>({value:v,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn(),cancelScheduledValues:vi.fn()});
  const node=extra=>({connect:vi.fn(),disconnect:vi.fn(),...extra});
  const ac={state:'running',currentTime:0,sampleRate:8000,destination:node(),
    createGain:()=>node({gain:param(1)}),
    createConvolver:()=>node({buffer:null}),
    createBiquadFilter:()=>node({type:'',frequency:param(0),Q:param(0)}),
    createOscillator:()=>{const o=node({type:'',frequency:param(0),detune:param(0),start:vi.fn(()=>log.started++),stop:vi.fn()});log.oscillators.push(o);return o},
    createBuffer:(ch,len)=>{const data=Array.from({length:ch},()=>new Float32Array(len));return {getChannelData:c=>data[c]}}};
  return {ac,log};
}
const timers=()=>({setInterval:vi.fn(()=>1),clearInterval:vi.fn(),setTimeout:vi.fn()});

test('bell notes always fit the chord underneath',()=>{
  for(const chord of [[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,59,64]]){
    const notes=notesForChord(chord);expect(notes.length).toBeGreaterThan(0);
    for(const n of notes)expect(chord.some(c=>(n-c)%12===0)).toBe(true);
  }
});
test('music does nothing without an audio context',()=>{
  const music=createMusic(()=>null,timers());
  expect(music.start()).toBe(false);expect(music.isPlaying()).toBe(false);
});
test('start schedules a pad, fades in, and is idempotent',()=>{
  const {ac,log}=fakeContext(),t=timers(),music=createMusic(()=>ac,{...t,random:()=>.5});
  expect(music.start()).toBe(true);expect(music.start()).toBe(false);
  expect(music.isPlaying()).toBe(true);expect(t.setInterval).toHaveBeenCalledTimes(1);
  // LFO plus 4 chord notes x 2 detuned voices for the first bar.
  expect(log.oscillators.filter(o=>o.type==='triangle')).toHaveLength(8);
});
test('scheduling waits while the context is suspended',()=>{
  const {ac,log}=fakeContext();ac.state='suspended';
  createMusic(()=>ac,timers()).start();
  expect(log.oscillators.filter(o=>o.type==='triangle')).toHaveLength(0);
});
test('stop fades out and clears the timer; duck dips then restores',()=>{
  const {ac}=fakeContext(),t=timers(),music=createMusic(()=>ac,t);
  const out=[];const g=ac.createGain;ac.createGain=()=>{const n=g();out.push(n);return n};
  music.start();const master=out[0].gain;
  music.duck();expect(master.linearRampToValueAtTime).toHaveBeenCalledWith(MUSIC_VOLUME*.3,.3);
  music.stop();expect(music.isPlaying()).toBe(false);expect(t.clearInterval).toHaveBeenCalledWith(1);
  expect(master.linearRampToValueAtTime).toHaveBeenLastCalledWith(0,.8);
  music.duck();music.stop();// harmless when stopped
});
test('music is on by default, and old saves without the setting get it',()=>{
  expect(defaults().music).toBe(true);
  expect(loadProgress({getItem:()=>JSON.stringify({unlocked:4,sound:false}),setItem:()=>{}}).music).toBe(true);
  expect(loadProgress({getItem:()=>JSON.stringify({music:false}),setItem:()=>{}}).music).toBe(false);
});

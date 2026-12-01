import {createMusic} from './music.js';
// isEnabled: sound effects on; isMusicEnabled: background music on. Both share one AudioContext.
export function createSound(isEnabled,isMusicEnabled=()=>false){
var xe=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51,1567.98,1760,2093,2349.3,2637],bn=null;const music=createMusic(()=>bn);
function wn(){if(!bn&&(isEnabled()||isMusicEnabled()))try{bn=new(window.AudioContext||window.webkitAudioContext)}catch{bn=null}if(!bn)return;if(bn.state==="suspended"&&!document.hidden)bn.resume().catch(()=>{});if(isMusicEnabled())music.start()}
function setMusic(on){on?wn():music.stop()}
function onVisibility(hidden){if(!bn)return;(hidden?bn.suspend():bn.resume()).catch(()=>{})}
function musicState(){return {playing:music.isPlaying(),ctx:bn?bn.state:"none",on:isMusicEnabled()}}function ye(i,t=1,e=.1,n=0){if(!(!bn||!isEnabled()))try{let s=bn.currentTime+n,r=bn.createGain(),o=bn.createOscillator(),a=bn.createOscillator(),l=bn.createGain();o.type="sine",a.type="triangle",o.frequency.value=i,a.frequency.value=i*2.002,l.gain.value=.18,o.connect(r),a.connect(l),l.connect(r),r.connect(bn.destination),r.gain.setValueAtTime(0,s),r.gain.linearRampToValueAtTime(e,s+.012),r.gain.exponentialRampToValueAtTime(1e-4,s+t),o.start(s),a.start(s),o.stop(s+t+.05),a.stop(s+t+.05)}catch{}}function Ye(i,t=.07,e=0){ye(i,1.8,t,e),ye(i*2.76,.5,t*.18,e)}function W1(){ye(98,.4,.12),ye(104,.4,.08)}function ur(i){try{navigator.vibrate&&navigator.vibrate(i)}catch{}}
return {xe,wn,ye,Ye,W1,ur,setMusicLayers:music.setLayers,setMusic,duckMusic:music.duck,onVisibility,musicState};
}

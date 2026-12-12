/* Loaded after the original navigation module; only packaged into Android. */
(()=>{
 const plugins=window.Capacitor?.Plugins;if(!plugins)throw Error('Capacitor bridge missing');
 let active=true,allowed=false,exitPending=false;
 const nativeAllowed=()=>active&&allowed;
 const effectBase=gl20Enabled;gl20Enabled=function(){return nativeAllowed()&&effectBase();};
 const syncBase=syncMusic107;syncMusic107=function(){if(!nativeAllowed()){glMusicPending=null;musicSource107?.pause();return;}return syncBase();};
 const playBase=playMusic107;playMusic107=function(...a){if(!nativeAllowed())return Promise.resolve(false);return playBase(...a);};
 function setAudio(v){allowed=v===true;if(!nativeAllowed()){gl20Stop();glMusicPause();}else syncMusic107();}
 const refresh=()=>plugins.GlasslightAudio.getState().then(v=>setAudio(v.allowed)).catch(()=>setAudio(false));
 plugins.GlasslightAudio.addListener('ringer',v=>setAudio(v.allowed));void refresh();
 const hapticBase=haptic;
 haptic=function(ms){if(!s4Restoring&&!document.hidden&&active&&(glP36HapticScope>0||glP36TrustedHaptic())&&$('#haptic').checked){if(plugins.Haptics)void plugins.Haptics.vibrate({duration:Math.max(1,Math.min(100,Math.round(ms||10)))}).catch(()=>{});else hapticBase(ms);}};
 plugins.App.addListener('appStateChange',({isActive})=>{active=isActive;if(!active){gl19CancelBuy();GLP36Lifecycle.cancelPending(gl27PendingBuy);gl27PendingBuy=null;gl20Stop();glMusicPause();if(ready35){pause35();persist35();}}else{void refresh();if(screen35==='game'&&!document.hidden&&!celebration)resume35();}});
 function nativeBack(){
  if(gl19PendingDialog){gl19CloseDialog(false);return;}
  if(gl11Dialog){gl11CloseIntro();return;}
  if(gl27GateOverlay){gl27CloseGate();return;}
  if(!p4Sheet.hidden){p4Close();return;}
  const dialog=[...document.querySelectorAll('dialog[open]')].pop();if(dialog){dialog.close();return;}
  if(screen35==='game'){
   if(celebration&&!celebration.gl33Settled)return; // do not interrupt settlement
   const b=document.getElementById('homeBtn35');if(b){b.click();return;}
  }
  if(screen35==='browse'){document.getElementById('browseBack35')?.click();return;}
  if(screen35!=='home'||exitPending)return;
  exitPending=true;const nb=document.documentElement.lang==='nb';void (async()=>{try{if(await gl19Dialog({title:nb?'Avslutte Glasslight?':'Exit Glasslight?',text:nb?'Fremdriften din lagres.':'Your progress is saved.',primary:nb?'Avslutt':'Exit'})){persist35();await plugins.App.exitApp();}}finally{exitPending=false;}})();
 }
 plugins.App.addListener('backButton',nativeBack);
})();

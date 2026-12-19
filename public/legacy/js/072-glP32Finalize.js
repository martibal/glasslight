if(GLP36_PLAYER){
 const oldDev=gl27Dev;gl27Dev=function(){return settings35();};
 gl8OpenDev=function(){return settings35();};
 const oldPreview=gl8OpenPreview;gl8OpenPreview=function(...a){const r=oldPreview(...a);const c=$('#browseContent35');for(const b of c.querySelectorAll('button'))if(/(?:mål FPS|measure FPS|Eksporter FPS|Export FPS|materialtest|material and FPS test|Kombinasjonstest|målinger)/i.test(b.textContent))b.hidden=true;return r;};
 const oldCatalog=glR8Catalog;glR8Catalog=function(...a){const r=oldCatalog(...a);for(const b of $('#browseContent35').querySelectorAll('button'))if(/materialtest|FPS/i.test(b.textContent))b.hidden=true;return r;};
 document.documentElement.dataset.production='true';
 for(const id of ['gl30Bench','gl30Hud','glD6Slider','a5hintAd']){const el=document.getElementById(id);if(el)el.hidden=true;}
}
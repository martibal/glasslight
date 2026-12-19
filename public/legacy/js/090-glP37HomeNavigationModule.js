
(()=>{'use strict';
 // Direct Home uses the existing save/pause/cleanup path, never the Back callback.
 function home(){
  gl19CloseDialog(false);if(gl11Dialog)gl11CloseIntro();if(!p4Sheet.hidden)p4Close();
  gl19CancelBuy();GLP36Lifecycle.cancelPending(gl27PendingBuy);gl27PendingBuy=null;
  glA4MenuReturn=null;glA4GameReturn=null;return openHome35();
 }
 // Mount in both shared top bars. Original back IDs and handlers remain untouched.
 for(const [backId,homeId] of [['homeBtn35','glP37GameHome'],['browseBack35','glP37BrowseHome']]){
  const back=document.getElementById(backId),pair=document.createElement('span'),button=document.createElement('button');
  pair.className='glP37NavPair';button.id=homeId;button.type='button';button.className='p4btn';button.dataset.gl34Aria='common.home';button.dataset.gl34Title='common.home';button.innerHTML=gl12Icon('home');button.onclick=home;
  back.before(pair);pair.append(back,button);GL34.apply(pair);
 }
})();

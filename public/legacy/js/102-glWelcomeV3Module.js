(()=>{'use strict';
const tr=(n,e)=>GL34.language==='en'?e:n,el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
// Intro-only classification: use the same immutable board records as the engine.
function glIntroVariant(f,k){
 const a=(typeof BOARD_LIBRARY!=='undefined'&&BOARD_LIBRARY[k])||(typeof LANTERN_LIBRARY!=='undefined'&&LANTERN_LIBRARY[k])||{};
 const spec=typeof GLCP13_SPECS!=='undefined'?GLCP13_SPECS[k]:null;
 let kind;
 if(a.globalCube||spec?.topology==='globalCube')kind='globalCube';
 else if(a.orbital||a.shape==='orbital'||spec?.topology==='orbital')kind='orbital';
 else if(a.pairedCylinder||spec?.topology==='pairedCylinder')kind='pairedCylinder';
 else if(a.faces)kind=a.shared?'shared':a.linked?'linked':'independent';
 else if(a.masked||a.map?.some(x=>x<0))kind='masked';
 else if(a.wrap)kind='wrap';
 else kind=({0:'flat',1:'masked',2:'independent',3:'wrap',4:'linked',5:'shared',6:'linked',7:'orbital',8:'flat',9:'masked',11:'pairedCylinder',14:'globalCube',15:'orbital'})[f]||'flat';
 return f+':'+kind;
}
const glIntroBaseVariant={0:'flat',1:'masked',2:'independent',3:'wrap',4:'linked',5:'shared',6:'linked',7:'orbital',8:'flat',9:'masked',11:'pairedCylinder',14:'globalCube',15:'orbital'};
const glIntroVariantText={
 '3:pairedCylinder':['Nå deler motstående kolonner ett lys. Hver ring og hver farge skal fortsatt ha ett lys, og lys kan ikke berøre hverandre over skjøten.','Opposite columns now share one light. Each ring and each colour still needs one light, and lights cannot touch, even across the seam.'],
 '6:shared':['Nå deler en sammenhengende farge ett lys på tvers av sidene. Hver rad og kolonne på hver side skal fortsatt ha ett lys, og lys kan ikke berøre hverandre, heller ikke på skrå over kantene.','A connected colour now shares one light across faces. Each row and column on each face still needs one light, and lights cannot touch, even diagonally across edges.'],
 '6:globalCube':['Nå går radene rundt kuben i lukkede ringer, og hvert lys hører til to ringer. Hver ring og hver farge skal ha ett lys, og lys kan ikke berøre hverandre, heller ikke over kantene.','Rows now run around the cube in closed rings, and each light belongs to two rings. Each ring and each colour needs one light, and lights cannot touch, even across edges.'],
 '6:independent':['Hver side er et eget brett med ett lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre på samme side, heller ikke på skrå.','Each face is a separate puzzle with one light in each row, column and colour. Lights cannot touch on the same face, even diagonally.']
};

const order=[0,1,3,7,2,4,5,6],key='panel4_p03',solution=[8,14,1,7],map='AAABAABBCABBAADB',color={A:['grønn','green'],B:['blå','blue'],C:['oransje','orange'],D:['lilla','purple']};
const overviewArt=["media/f41ec44ed3dc.png","media/7f8e6cffaca2.png","media/94170e8a45dd.png","media/63460f93c971.png","media/cf43ac873d65.png","media/846b2a7bb875.png","media/c3db181df9a2.png","media/b96ada706a0b.png"];
const short=[['Klassiske','Classic'],['Formede','Shaped'],['Lanterner','Lanterns'],['Sylindre','Cylinders'],['Kantkoblede','Edge-linked'],['Delte farger','Shared colours'],['Kuber','Cubes'],['Sfærer','Spheres']];
const rules=[
['Ett lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre, heller ikke på skrå.','One light in each row, column and colour. Lights cannot touch, even diagonally.'],
['Ett lys i hver rad, kolonne og farge. Plater som mangler kan ikke brukes. Lys kan ikke berøre hverandre, heller ikke på skrå.','One light in each row, column and colour. Missing tiles cannot be used. Lights cannot touch, even diagonally.'],
['Hver side er et eget brett med ett lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre på samme side, heller ikke på skrå.','Each face is a separate puzzle with one light in each row, column and colour. Lights cannot touch on the same face, even diagonally.'],
['Hver ring rundt sylinderen, hver kolonne og hver farge skal ha ett lys. Lys kan ikke berøre hverandre, heller ikke over skjøten.','Each ring around the cylinder, each column and each colour needs one light. Lights cannot touch, even across the seam.'],
['Hver side har ett lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre, heller ikke på skrå over kantene.','Each face has one light in each row, column and colour. Lights cannot touch, even diagonally across edges.'],
['Hver rad og kolonne på hver side skal ha ett lys, og en sammenhengende farge trenger bare ett lys totalt, også over flere sider. Lys kan ikke berøre hverandre, heller ikke på skrå over kantene.','Each row and column on each face needs one light, and each connected colour needs only one light in total, even across faces. Lights cannot touch, even diagonally across edges.'],
['Hver side har ett lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre, heller ikke på skrå over kantene.','Each face has one light in each row, column and colour. Lights cannot touch, even diagonally across edges.'],
['Hver ring rundt kulen, hvert par motstående kolonner og hver farge skal ha ett lys. Lys kan ikke berøre hverandre, heller ikke over skjøten.','Each ring around the sphere, each pair of opposite columns and each colour needs one light. Lights cannot touch, even across the seam.']];
const two={
0:['To lys i hver rad, kolonne og farge. Lys kan ikke berøre hverandre, heller ikke på skrå.','Two lights in each row, column and colour. Lights cannot touch, even diagonally.'],
1:['To lys i hver rad, kolonne og farge. Plater som mangler kan ikke brukes. Lys kan ikke berøre hverandre, heller ikke på skrå.','Two lights in each row, column and colour. Missing tiles cannot be used. Lights cannot touch, even diagonally.'],
3:['Hver ring rundt sylinderen, hvert par motstående kolonner og hver farge skal ha to lys. Lys kan ikke berøre hverandre, heller ikke over skjøten.','Each ring around the cylinder, each pair of opposite columns and each colour needs two lights. Lights cannot touch, even across the seam.'],
6:['Radene går rundt kuben i lukkede ringer, og hvert lys hører til to ringer. Hver ring og hver farge skal ha to lys. Lys kan ikke berøre hverandre, heller ikke over kantene.','Rows run around the cube in closed rings, and each light belongs to two rings. Each ring and each colour needs two lights. Lights cannot touch, even across edges.'],
7:['Hver ring rundt kulen, hvert par motstående kolonner og hver farge skal ha to lys. Lys kan ikke berøre hverandre, heller ikke over skjøten.','Each ring around the sphere, each pair of opposite columns and each colour needs two lights. Lights cannot touch, even across the seam.']};
let dialog=null,wrap=null,lights=[],bypass=false,paused=false,tipTimer=0,phase='',epoch=0,returnTo=null,firstLaunch=false,lastFrame=null,animationTimer=0;
const quiet=()=>!!(reduced||GLA11y.motion.matches);
const flags=()=>glIntroFlags(save35);
const art=Array.from(GLP3_FAMILY_IMAGES),artLoaded=new Set(),pendingArt=new Set(),frameCache=new Map();window.glIntroArt=art;let artQueue=[],artBusy=false;
function familyKey(f){return G13.D.chapters.find(c=>c.family===f)?.keys[0]||gl12FamilyKey(f%8);}
function image(f){const im=el('img','wvOverviewArt');im.alt='';im.src=overviewArt[f%8];im.dataset.wvArt=String(f%8);return im;}
function refreshArt(f){for(const im of document.querySelectorAll('[data-wv-art="'+f+'"],.gl12FamilyArt[data-family="'+f+'"] img'))if(!im.classList.contains('wvOverviewArt')&&im.src!==art[f])im.src=art[f];}
function warmArt(f){if(artLoaded.has(f)||pendingArt.has(f))return;pendingArt.add(f);artQueue.push(f);if(!artBusy){artBusy=true;setTimeout(drainArt,50);}}
function drainArt(){const f=artQueue.shift();if(f===undefined){artBusy=false;return;}pendingArt.delete(f);if(screen35==='game'&&!dialog){artQueue.length=0;pendingArt.clear();artBusy=false;return;}if(ready35&&!artLoaded.has(f)&&renderer){try{const url=window.glIntroCleanArt(f,familyKey(f));art[f]=url;artLoaded.add(f);refreshArt(f);}catch(e){console.warn('Intro family image fallback',f,e);}}setTimeout(drainArt,80);}
function updateMenuArt(){for(const im of document.querySelectorAll('.gl12FamilyArt[data-family] img')){const f=Number(im.closest('.gl12FamilyArt').dataset.family);if(f>=0&&f<8){im.dataset.wvArt=String(f);if(im.src!==art[f])im.src=art[f];warmArt(f);}}const slides=document.querySelectorAll('#u2-rail [data-u2-slide]');for(const [i,s] of [...slides].entries()){const dock=document.querySelector('#u2-dock [data-u2-index="'+i+'"]');const f=Number(s.dataset.u2Slide);if(!Number.isInteger(f)||f<0||f>7)continue;for(const im of [s.querySelector('.hero img'),dock?.querySelector('img')])if(im){im.dataset.wvArt=String(f);if(!im.classList.contains('wvOverviewArt')&&im.src!==art[f])im.src=art[f];}if(s.getAttribute('aria-hidden')==='false')warmArt(f);}}
const baseArt=glR4ArtRenderer;glR4ArtRenderer=function(f,k,kind=''){if(kind==='familyHD'||kind==='familyHDAsync'||!k){if(artLoaded.has(f)&&kind!=='familyHDAsync')return art[f];try{const cv=window.glIntroCleanArt(f,familyKey(f),true);art[f]=cv.toDataURL('image/png');artLoaded.add(f);refreshArt(f);return kind==='familyHDAsync'?cv:art[f];}catch(e){console.warn('Clean family render fallback',e);return kind==='familyHDAsync'?null:art[f];}}return baseArt(f,k,kind);};
function close(){epoch++;clearTimeout(tipTimer);clearTimeout(animationTimer);if(dialog){dialog.close();dialog.remove();dialog=null;}phase='';returnTo=null;if(paused){paused=false;if(screen35==='game')resume35();}}
function open(family=false){close();if(screen35==='game'){pause35();paused=true;}dialog=el('dialog',family?'family':'');dialog.id='glWelcomeV3';dialog.classList.toggle('quiet',quiet());dialog.setAttribute('aria-label',tr('Introduksjon','Introduction'));wrap=el('div','wvWrap');dialog.append(wrap);document.body.append(dialog);dialog.addEventListener('cancel',e=>{e.preventDefault();back()});dialog.showModal();gl12Hist();}
function button(label,fn,cls='wvGold'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
function reset(cls){epoch++;clearTimeout(tipTimer);clearTimeout(animationTimer);wrap.className='wvWrap '+cls;wrap.replaceChildren();dialog.querySelector('.wvBubble')?.remove();dialog.classList.toggle('quiet',quiet());}
function finish(){flags().tutorialDone=true;write35();close();}
function back(){if(!dialog)return false;if(phase==='family'){const f=returnTo;close();f?.();return true;}if(phase==='tutorial'){if(lights.length){lights.pop();draw(false);}else welcome(false);return true;}if(phase==='overview'){welcome(false);return true;}if(phase==='welcome'){if(!firstLaunch)close();return true;}return true;}
function overview(){phase='overview';reset('wvOverview');wrap.append(el('h1','',tr('Åtte familier, nye vrier','Eight families, new twists')),el('p','',tr('Hver familie gir reglene en ny vri, og brettene blir vanskeligere etter hvert.','Each family adds a twist to the rules, and the boards grow harder as you go.')));const grid=el('div','wvFamilies');for(const f of order){const a=el('div');a.append(image(f),el('div','',tr(...short[f])));grid.append(a);}wrap.append(grid);const c=el('div','wvTwo'),dots=el('div','wvDots'),copy=el('div');dots.append(el('i'),el('i'));const title=el('div','wvTwoTitle');title.append(dots,el('b','',tr('To lys','Two lights')));copy.append(title,el('p','',tr('For de ekstra motiverte: to lys i hver rad, kolonne og farge. Låses opp underveis.','For the extra keen: two lights in every row, column and colour. Unlocks along the way.')));c.append(copy);wrap.append(c,button(tr('Start reisen','Start playing'),finish));for(const f of order)warmArt(f);}
function welcome(newDialog=true){if(newDialog)open();phase='welcome';lights=[];lastFrame=null;reset('wvWelcome');const orn=el('div','wvOrn');orn.setAttribute('aria-hidden','true');orn.append(el('i'),el('b'),el('i'));wrap.append(el('div','wvKicker',tr('Velkommen til','Welcome to')),el('h1','wvLogo','Glasslight'),el('p','wvLead',tr('Tenn lys i glassbrett. Hver rad, hver kolonne og hver farge skal ha nøyaktig ett lys.','Light up glass boards. Every row, every column and every colour holds exactly one light.')),button(tr('Vis meg hvordan','Show me how'),()=>{lights=[];draw(false)}),button(tr('Jeg kan spillet fra før','I already know how to play'),overview,'wvSkip'));}
function why(id){for(const q of lights){if(q===id)continue;const r=id>>2,c=id%4,rr=q>>2,cc=q%4;if(r===rr)return tr('Samme rad som et lys','Same row as a light');if(c===cc)return tr('Samme kolonne som et lys','Same column as a light');if(Math.abs(r-rr)<=1&&Math.abs(c-cc)<=1)return tr('Rett ved siden av et lys','Touching a light');if(map[id]===map[q])return tr('Samme farge som et lys','Same colour as a light');}return '';}
function bubble(b,t){
 dialog.querySelector('.wvBubble')?.remove();clearTimeout(tipTimer);
 const x=el('div','wvBubble',t);x.setAttribute('role','status');x.setAttribute('aria-live','polite');dialog.append(x);
 const r=b.getBoundingClientRect(),d=dialog.getBoundingClientRect(),w=x.offsetWidth,h=x.offsetHeight;
 const width=d.width||innerWidth,height=d.height||innerHeight;
 const left=Math.max(8,Math.min(width-w-8,r.left-d.left+r.width/2-w/2));
 const top=Math.max(8,Math.min(height-h-8,r.top-d.top-h-8));
 x.style.left=left+'px';x.style.top=top+'px';tipTimer=setTimeout(()=>x.remove(),1800);
}
function draw(animate=true){phase='tutorial';reset('wvTutorial');const n=lights.length,target=n<2?solution[n]:-1,steps=el('div','wvSteps');steps.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)steps.append(el('i',i<=n?'on':''));const stage=el('div','wvStage'),board=el('div','wvBoard'),hint=el('div','wvHint'),card=el('section','wvCard');card.setAttribute('aria-live','polite');stage.append(board,hint);wrap.append(steps,stage,card);
let heading,copy,goal='';if(n===0){heading=tr('Tenn ditt første lys','Light your first tile');copy=tr('Oransje har bare én plate. Hver farge skal ha ett lys, så lyset må stå der.','Orange has only one tile. Every colour needs one light, so it goes there.');}else if(n===1){heading=tr('Lyset er tent.','The light is on.');copy=tr('Kryssene viser hvor det ikke kan stå lys: samme rad, samme kolonne og rett rundt lyset, også på skrå. Lilla har også bare én plate. Trykk på den.','Crosses mark where no light can go: the same row, the same column and every tile touching the light, even diagonally. Purple has only one tile too. Tap it.');goal=tr('Målet: ett lys i hver rad, kolonne og farge.','The goal: one light in every row, column and colour.');}else if(n===2){heading=tr('Klarer du resten?','Can you finish it?');copy=tr('To lys gjenstår, ett i grønt og ett i blått.','Two lights left, one in green and one in blue.');}else if(n===3){heading=tr('Ett igjen.','One more.');copy=tr('Bare én plate er ledig nå.','Only one tile is free now.');}else{heading=tr('Alle fire lys er tent.','All four lights are on.');copy=tr('Ett i hver rad, kolonne og farge. Du er klar.','One in every row, column and colour. You\'re ready.');}
card.append(el('h2','',heading));if(copy)card.append(el('p','',copy));if(goal)card.append(el('p','wvGoal',goal));if(n===4)card.append(button(tr('Videre','Continue'),overview));else if(n>=1)hint.textContent=tr('Trykk på et kryss for å se hvorfor','Tap a cross to see why');
const excluded=Array.from({length:16},(_,i)=>i).filter(i=>!lights.includes(i)&&why(i)),old=lastFrame,token=epoch;
if(n===4&&animate&&!quiet())card.style.visibility='hidden';
requestAnimationFrame(()=>{if(!board.isConnected||token!==epoch)return;try{const cacheKey=lights.join(',')+(quiet()||!animate?':static':':animated');let frame=frameCache.get(cacheKey);if(!frame){frame=window.glActualIntroCapture(0,key,lights,target>=0?target:solution[3],lights.at(-1),{excluded,target,wave:n===4,quiet:quiet()||!animate,crossAnimate:animate&&n>0&&n<4,previousLights:lights.slice(0,-1)});frameCache.set(cacheKey,frame);}lastFrame=frame;const im=el('img');im.src=frame.url;im.alt=tr('Glasslight-brett','Glasslight puzzle');board.append(im);
if(animate&&old&&!quiet()&&n>0&&n<4){if(frame.crossFrames?.length){im.src=frame.crossFrames[0];const begin=performance.now();const run=now=>{if(token!==epoch||!im.isConnected)return;const t=Math.min(1,(now-begin)/200);if(t<1){im.src=frame.crossFrames[Math.min(frame.crossFrames.length-1,Math.floor(t*frame.crossFrames.length))];requestAnimationFrame(run);}else im.src=frame.url;};requestAnimationFrame(run);}else{const prev=el('img');prev.src=old.url;board.append(prev);prev.animate([{opacity:1},{opacity:0}],{duration:200,easing:'cubic-bezier(.42,0,.58,1)',fill:'forwards'}).finished.then(()=>prev.remove()).catch(()=>prev.remove());}}
if(n===4){if(animate&&!quiet()&&frame.frames?.length){let i=0;im.src=frame.frames[0];const begin=performance.now();const tick=now=>{if(token!==epoch||!im.isConnected)return;const t=Math.min(1,(now-begin)/1200);const j=Math.min(frame.frames.length-1,Math.floor(t*frame.frames.length));if(j!==i){i=j;im.src=frame.frames[i];}if(t<1)requestAnimationFrame(tick);else{im.src=frame.url;card.style.visibility='';}};requestAnimationFrame(tick);}else card.style.visibility='';return;}
for(const p of frame.points){if(!p.visible)continue;const b=button('',()=>{},'wvHit');b.style.left=p.x*100+'%';b.style.top=p.y*100+'%';b.style.width=Math.max(12,p.r*200)+'%';b.style.height=Math.max(12,p.r*200)+'%';b.dataset.cell=String(p.id);if(excluded.includes(p.id))b.dataset.cross='true';b.setAttribute('aria-label',tr(`Rad ${(p.id>>2)+1}, kolonne ${p.id%4+1}, ${color[map[p.id]][0]}`,`Row ${(p.id>>2)+1}, column ${p.id%4+1}, ${color[map[p.id]][1]}`));if(p.id===target)b.classList.add('target');else if(target>=0&&!lights.includes(p.id))b.classList.add('dim');if(lights.includes(p.id))b.dataset.lit='true';
b.onclick=e=>{e?.stopPropagation();if(lights.includes(p.id))return;const w=why(p.id);if(w){bubble(b,w);return;}if(target>=0&&target!==p.id){if(!quiet()){card.classList.remove('wvNudge');void card.offsetWidth;card.classList.add('wvNudge');}return;}if(!solution.includes(p.id)){bubble(b,tr('Da står rad 2 uten ledige plater','That leaves row 2 with no free tile'));if(!quiet()){card.classList.remove('wvNudge');void card.offsetWidth;card.classList.add('wvNudge');}return;}lights.push(p.id);draw();};board.append(b);}
}catch(e){console.error('Tutorial board',e);card.style.visibility='';hint.textContent=tr('Brettet kunne ikke vises.','The board could not be displayed.');card.append(button(tr('Jeg kan spillet fra før','I already know how to play'),overview,'wvSkip'));}});}
function family(f,after,force=false,k=null,onBack=null,variant=null){
 const base=f%8,isTwo=f>=8,seen=flags()[isTwo?'twoLightIntroSeen':'familyIntroSeen'];
 if(!Number.isInteger(base)||base<0||base>7){after?.();return;}
 if(!force&&!variant&&((base===0&&!isTwo)||seen[base])){after?.();return;}
 const baseline=f+':'+glIntroBaseVariant[f];
 const actual=variant||((force&&k)?glIntroVariant(f,k):baseline);
 const rule=glIntroVariantText[actual]||((isTwo?two[base]:rules[base])||rules[base]);
 open(true);phase='family';returnTo=onBack;reset('wvFamily');
 const background=el('div','wvFamilyBoard'),bg=el('img');bg.alt='';bg.src=art[base];background.append(bg);
 const c=el('section','wvCard wvFamilyPanel');
 c.append(el('h2','',variant?tr('Ny regel','New rule'):Array.from(gl27Names)[base]+(isTwo?' — '+tr('To lys','Two lights'):'')),el('p','',tr(...rule)));
 const done=()=>{if(!force){if(!variant)seen[base]=true;flags().ruleVariantSeen[actual]=true;write35();}close();after?.();};
 const start=button('Start',done);start.disabled=true;c.append(start);wrap.append(background,c);
 const token=epoch;if(screen35==='game'&&!after){wrap.classList.add('wvLive');background.hidden=true;start.disabled=false;return;}
 requestAnimationFrame(()=>{if(token!==epoch)return;try{bg.src=window.glIntroCleanArt(base,k||familyKey(f),false,true);}catch(e){console.warn('Family board preview',e);bg.src=art[base];}
 const ready=()=>{if(token===epoch)start.disabled=false;};bg.decode?.().then(ready,ready);if(!bg.decode)ready();warmArt(base);});
}
function startBoardIntro(f,k,after){
 const go=()=>{bypass=true;try{return after()}finally{bypass=false}};
 const v=glIntroVariant(f,k),baseline=f+':'+glIntroBaseVariant[f];
 const next=()=>{if(v!==baseline&&glIntroVariantText[v]&&!flags().ruleVariantSeen[v])return family(f,go,false,k,null,v);return go();};
 return family(f,next,false,v===baseline?k:familyKey(f));
}
function actualFamily(k){return G13.at.get(k)?.c.family??(G13.B.get(k)?.family!==undefined?G13.B.get(k).family+(glCP13IsTwo(k)?8:0):undefined);}
function introAccessible(k,m='normal',day=null){const e=gl27E();return m==='normal'?G13.accessible(e,k):m==='pack'?G13.packAccess(e,k):m==='master'?G13.masterOpen(e)&&GL27_DATA.master.includes(k):m==='daily'?k===gl27DailyKey(e.lastDay):m==='archive'?e.archive[day]===k:m==='daily2'?G13.dailyOpen(e)&&day===e.lastDay&&k===G13.dailyTwoKey(day):m==='archive2'?G13.dailyOpen(e)&&day<e.lastDay&&k===G13.dailyTwoKey(day)&&(e.archive2[day]===k||e.daily2[day]?.key===k):false;}
const oldEnter=gl27Enter;gl27Enter=function(k,...a){const f=actualFamily(k);if(!bypass&&f!==undefined&&!dialog&&introAccessible(k,a[0],a[1]))return startBoardIntro(f,k,()=>oldEnter(k,...a));return oldEnter(k,...a);};
const oldOpenGame=openGame35;openGame35=function(k=boardKey,...a){const f=actualFamily(k);if(!bypass&&!dialog&&f!==undefined&&!gl27Requested&&!gl10FinaleAuditActive&&G13.accessible(gl27E(),k))return startBoardIntro(f,k,()=>oldOpenGame(k,...a));return oldOpenGame(k,...a);};
const oldLevels=levels35;levels35=function(f,...a){if(!bypass&&!dialog&&Number.isInteger(f)&&f>=0&&f<16){const isTwo=f>=8;if(!isTwo||G13.D.chapters.some(c=>c.family===f)&&G13.accessible(gl27E(),familyKey(f)))return family(f,()=>{bypass=true;try{return oldLevels(f,...a)}finally{bypass=false}},false,familyKey(f));}return oldLevels(f,...a);};
gl11Intro=function(f,first=false){if(first||dialog||bypass)return;const id=screen35==='game'?(actualFamily(boardKey)??f):f;family(id,null,true,screen35==='game'?boardKey:null);};
const oldBack=gl12BackAction;gl12BackAction=function(...a){if(back())return;return oldBack(...a);};
window.addEventListener('glasslight-native-back',e=>{if(dialog){e.stopImmediatePropagation();back();}},{capture:true});
window.addEventListener('popstate',e=>{if(dialog){e.stopImmediatePropagation();gl12Sentinel=false;back();if(dialog||screen35==='browse'||screen35==='game')gl12Hist();}},{capture:true});
function help(){const bar=document.querySelector('#u2-main .bar');if(bar&&!bar.querySelector('[data-wv-help]')){const b=button('?',()=>{const f=window.glIntroFamilySelection?.();if(Number.isInteger(f)&&f>=0&&f<16)family(f,null,true,familyKey(f));},'');b.dataset.wvHelp='1';b.style.cssText='width:44px;height:44px;min-width:44px;padding:0;background:transparent;border:0;color:#f3ddb1;font-size:20px';b.setAttribute('aria-label',tr('Familieregler','Family rules'));bar.append(b);}updateMenuArt();}
const oldRules=p4ShowRules;p4ShowRules=function(){if(screen35!=='game')return oldRules();p4Close();const f=G13.at.get(boardKey)?.c.family??(G13.B.get(boardKey)?.family??gl11Meta(boardKey).family)+(glCP13IsTwo()?8:0);family(f,null,true,boardKey);};
new MutationObserver(help).observe(document.body,{childList:true,subtree:true});help();
window.glIntroRulesForHelp=f=>({one:tr(...rules[f]),two:two[f]?tr(...two[f]):null,variants:Object.entries(glIntroVariantText).filter(([v])=>v.startsWith(f+':')&&v!==f+':independent').map(([v,r])=>({text:tr(...r).split('. ')[0].replace(/\.$/,'')+'.',chapter:G13.D.chapters.filter(c=>c.family===f).findIndex(c=>c.keys.some(k=>glIntroVariant(f,k)===v))+1})),image:overviewArt[f]});
window.glIntroReplay=()=>{firstLaunch=false;welcome();};
let resetTimer=0;
window.glIntroReset=(status)=>{flags().familyIntroSeen={};flags().twoLightIntroSeen={};flags().ruleVariantSeen={};write35();clearTimeout(resetTimer);if(status){status.style.top=(document.querySelector('#browse35 .nav35')?.getBoundingClientRect().bottom||64)+8+'px';status.textContent=tr('Familieintroene vises igjen neste gang du starter en familie.','Family introductions will show again the next time you start a family.');resetTimer=setTimeout(()=>{status.textContent='';},2000);}};
function startup(){const splash=document.getElementById('glIntroSplash');if(!ready35){splash.append(el('p','wvSplashError',tr('Grafikken kunne ikke startes.','Graphics could not start.')));return;}firstLaunch=!flags().tutorialDone;if(firstLaunch){welcome();}else if(screen35!=='home')openHome35();requestAnimationFrame(()=>{if(window.glSplash)window.glSplash.finish();else splash.hidden=true;});}
startup();
})();

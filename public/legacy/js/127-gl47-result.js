(()=> {
'use strict';
const t=(k,v)=>GL34.t('result47.'+k,v),num=n=>GL34.number(n);
const rankKey=['','bronze','silver','gold'];
const normalize=d=>{
 const rank=Number.isInteger(d.rank)?d.rank:Math.max(0,rankKey.indexOf(String(d.rank||'').toLowerCase()));
 const presses=Math.max(0,Math.round(d.presses||0)),seconds=Math.max(0,Math.round((d.ms||0)/1000)),hints=Math.max(0,d.hints||0),reveals=Math.max(0,d.reveals||0);
 const f=Number.isInteger(d.family)?d.family:0, familyId=f>=16?f:f%8;
 const family=t('family'+familyId),variant=t(d.two?'two':'one'),title=rank?GL34.t('common.'+rankKey[rank]):t('solved');
 const subtitle=d.chapter&&d.board?t('subtitle',{family,variant,chapter:num(d.chapter),board:num(d.board)}):t('shortSubtitle',{family,variant});
 const count=t(presses===1?'press':'presses',{n:num(presses)}),time=t(seconds===1?'second':'seconds',{n:num(seconds)});
 const limit=n=>Number.isSafeInteger(n)&&n>0?n:null,perfect=limit(d.perfect),gold=limit(d.gold),silver=limit(d.silver);
 const exact=rank===3&&perfect!==null&&presses===perfect&&!hints&&!reveals;
 let reason=count,assistance='',goal='';
 if(exact)reason=t('reasonPerfect',{count});
 else if(hints){const would=gold!==null&&presses<=gold&&!reveals?'gold':silver!==null&&presses<=silver?'silver':'';reason=would?t('reasonHintWould',{count,medal:GL34.t('common.'+would).toLocaleLowerCase()}):t('reasonHint');}
 else if(reveals&&rank===2&&gold!==null&&presses<=gold)reason=t('reasonReveal',{count});
 else if(rank===3)reason=perfect!==null&&presses>perfect?t('reasonGold',{count,n:num(perfect)}):count;
 else if(rank===2&&gold!==null)reason=t('reasonSilver',{count,n:num(gold)});
 else if(rank===1&&silver!==null)reason=t('reasonBronze',{count,n:num(silver)});
 if(hints)assistance=t(hints===1?'noteHint':'noteHints',{n:num(hints)});
 if(reveals){
   const reveal=t(reveals===1?'noteReveal':'noteReveals',{n:num(reveals)});
   assistance=assistance?t('noteBoth',{hint:assistance,reveal}):reveal;
 }
 if(!d.noUpgrade&&!exact){
   if(rank===3&&perfect!==null&&presses>perfect)goal=t('goalPerfect',{n:num(perfect)});
   else if(rank===1||rank===2){
     const next=rank===1?'silver':'gold',max=rank===1?silver:gold;
     if(max!==null){const vars={medal:GL34.t('common.'+next),n:num(max)};goal=hints||reveals&&rank===2?t('goalClean',vars):t('goal',vars);}
   }
 }
 // The scale remains useful even after a very long attempt: the exact count is always in the heading,
 // and points beyond the displayed scale are explicitly counted, never silently lost.
 const scale=silver!==null?Math.max(silver+2,Math.min(presses,silver+6)):null;
 const markers=[];
 if(scale!==null){
  if(perfect!==null&&perfect===gold)markers.push({at:perfect,label:t('markPerfectGold',{n:num(perfect)}),kind:'gold'});
  else{
    if(perfect!==null)markers.push({at:perfect,label:t('markPerfect',{n:num(perfect)}),kind:'perfect'});
    if(gold!==null)markers.push({at:gold,label:t('markGold',{n:num(gold)}),kind:'gold'});
  }
  markers.push({at:silver,label:t('markSilver',{n:num(silver)}),kind:'silver'});
 }
 return {rank,familyId,title,subtitle,reason,time,assistance,goal,exact,presses,perfect,gold,silver,scale,markers,overflow:scale===null?0:Math.max(0,presses-scale),earned:Math.max(0,Math.round(d.earned||0))};
};
const el=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!=null)n.textContent=txt;return n};
let active=null;
function clear(owner){
 if(!active||owner&&active.owner!==owner)return;
 const a=active;active=null;a.observer?.disconnect();cancelAnimationFrame(a.raf);a.timers?.forEach(clearTimeout);a.panel.remove();
 a.owner.classList.remove('gl47-open','gl47-collapsed');a.owner.style.removeProperty('--gl47-space');
}
const TONE49={3:'#f0a62a',2:'#c9d6ea',1:'#c7744a',0:'#9fb6d8'};
const REG49=['#4f7fe6','#b75fe0','#e85a64','#3fb07c','#e9bf3d','#ee9148'];
const hex49=r=>[...Array(6)].map((_,k)=>{const a=Math.PI/180*(60*k-30);return (r*Math.cos(a)).toFixed(2)+','+(r*Math.sin(a)).toFixed(2)}).join(' ');
const mix49=(c,w,t)=>{const n=parseInt(c.slice(1),16),r=n>>16,g=n>>8&255,b=n&255,m=w?255:0;return `rgb(${Math.round(r+(m-r)*t)},${Math.round(g+(m-g)*t)},${Math.round(b+(m-b)*t)})`};
let uid49=0;
// A lantern-glass tile: coloured body, darker rim, top-left gloss and an inner bevel line, like the board tiles.
function tile49(c,o={}){const u='gl49g'+(uid49++),lit=o.lit!==false;
 const sh=o.rect?(a)=>`<rect x="${-o.w/2}" y="${-o.h/2}" width="${o.w}" height="${o.h}" rx="${o.rx}" ${a}/>`:(a,r=o.r)=>`<polygon points="${hex49(r)}" ${a}/>`;
 const inner=o.rect?`<rect x="${-o.w/2+3}" y="${-o.h/2+3}" width="${o.w-6}" height="${o.h-6}" rx="${o.rx-3}" fill="none" stroke="#fff" stroke-opacity="${lit?.35:.14}" stroke-width="1"/>`:sh(`fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"`,o.r*.82);
 const body=lit?[mix49(c,1,.35),c,mix49(c,0,.3)]:['rgba(255,255,255,.10)','rgba(255,255,255,.05)','rgba(255,255,255,.03)'];
 return `<defs><linearGradient id="${u}b" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="${body[0]}"/><stop offset=".5" stop-color="${body[1]}"/><stop offset="1" stop-color="${body[2]}"/></linearGradient>
 <radialGradient id="${u}s" cx=".32" cy=".22" r=".55"><stop offset="0" stop-color="#fff" stop-opacity="${lit?(o.rect?.45:.8):.10}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <radialGradient id="${u}h"><stop offset="0" stop-color="${c}" stop-opacity=".7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
 ${lit&&o.glow?`<circle r="${(o.rect?o.w/2:o.r)*1.6}" fill="url(#${u}h)"/>`:''}
 <g transform="translate(0,${o.rect?2:o.r*.06})" opacity=".55">${sh(`fill="${lit?mix49(c,0,.6):'rgba(0,0,0,.35)'}"`)}</g>
 ${sh(`fill="url(#${u}b)" stroke="${lit?mix49(c,0,.45):'rgba(255,255,255,.18)'}" stroke-width="1.2"`)}${sh(`fill="url(#${u}s)"`)}${inner}`;}
const svg49=(vb,inner,stretch)=>`<svg viewBox="${vb}" aria-hidden="true"${stretch?' preserveAspectRatio="none"':''}>${inner}</svg>`;
const buzz49=p=>{try{if(document.getElementById('haptic')?.checked&&!document.hidden)navigator.vibrate?.(p)}catch{}};
function create(owner,parent,data,acts){
 clear();
 const d=normalize(data),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches||!!(typeof reduced!=='undefined'&&reduced);
 const p=el('div','gl47sheet gl49');p.setAttribute('role','region');p.setAttribute('aria-label',d.title);
 const tone=TONE49[d.rank]??TONE49[0];p.style.setProperty('--mc',tone);if(quiet)p.classList.add('quiet');
 const handle=el('button','gl47handle');handle.type='button';handle.setAttribute('aria-expanded','true');handle.setAttribute('aria-label',GL34.t('result.hideSheet'));
 const medal=el('div','gl49medal');medal.setAttribute('aria-hidden','true');
 const core=el('div','gl49core');core.innerHTML=d.familyId===17?svg49('-50 -50 100 100',tile49(tone,{r:40,glow:true})):svg49('-50 -50 100 100',tile49(tone,{rect:1,w:70,h:70,rx:16,glow:true}));
 const burst=el('div','gl49burst');
 if(!quiet&&d.rank){const N=[0,12,16,22][d.rank];let fr='';for(let k=0;k<N;k++){const a=k/N*6.283+Math.random()*.3,r=70+Math.random()*90,col=k%3===0?tone:REG49[k%REG49.length],s=8+Math.random()*8|0;
  fr+=`<i style="background:linear-gradient(135deg,#fff,${col} 45%,${col});--x:${(Math.cos(a)*r).toFixed(0)}px;--y:${(Math.sin(a)*r*.8-20).toFixed(0)}px;--r:${(Math.random()*360-180).toFixed(0)}deg;--w:${(.32+Math.random()*.12).toFixed(2)}s;--d:${(.8+Math.random()*.5).toFixed(2)}s;width:${s}px;height:${s}px"></i>`}burst.innerHTML=fr;}
 medal.append(el('i','gl49ring'),el('i','gl49ring r2'),core,burst);
 const content=el('div','gl47content');
 const ctx=el('div','gl49where gl49rise',d.subtitle),name=el('div','gl49name gl49rise d1',d.title),why=el('div','gl49why gl49rise d1',d.reason);
 content.append(ctx,name,why);
 let you=null,hit=-1;
 if(d.scale!==null){
  const lo=d.perfect??d.gold??1,gold=d.gold??lo,silver=d.silver,top=silver+3;
  const segs=[[lo,gold,3,'segGold'],[gold+1,silver,2,'segSilver'],[silver+1,top,1,'segBronze']].filter(z=>z[1]>=z[0]);
  hit=segs.findIndex(z=>z[2]===d.rank);
  const sc=el('div','gl49scale gl49rise d2');sc.setAttribute('role','img');sc.setAttribute('aria-label',t('scaleAria',{count:num(d.presses),perfect:num(d.perfect??0),gold:num(gold),silver:num(silver)}));
  const bars=el('div','gl49segs'),lbl=el('div','gl49lbls');
  segs.forEach((z,k)=>{const w=z[1]-z[0]+1,c=TONE49[z[2]];const s=el('i','gl49seg'+(k===hit?' hit':''));s.style.cssText=`flex:${w};--c:${c};background:${c}`;bars.append(s);
   const range=z[2]===1?num(z[0])+'+':z[0]===z[1]?num(z[0]):num(z[0])+'–'+num(z[1]);const L=el('span',k===hit?'hit':'',t(z[3],{r:range}));L.style.flex=String(w);lbl.append(L);});
  const youKey=d.hints?'youHint':d.reveals?'youReveal':'you';
  you=el('div','gl49you');you.append(el('b','',t(youKey,{n:num(d.presses)})),el('i'));
  you.dataset.at=String((Math.min(top,Math.max(lo,d.presses))-lo+.5)/(top-lo+1));
  sc.append(you,bars,lbl);content.append(sc);
 }
 let counter=null;
 const receipt=window.GLReceipt?.build?.(data,d);if(receipt)content.append(receipt.el);
 else if(d.earned){const lum=el('div','gl49lum gl49rise d3');counter=el('b','',t('awardN',{n:num(0)}));lum.append(counter,el('span','',t('lumenWord')));content.append(lum);}
 const actions=el('div','gl49acts gl49rise d4');
 const key=(label,main)=>{const b=el('button','gl49key'+(main?' main':''));b.type='button';b.append(el('span','gl49keylbl',label));return b};
 const primary=key(t('next'),true),again=key(t('again')),home=key(t('home'));actions.append(primary,again,home);content.append(actions);
 content.append(el('div','gl49time gl49rise d4',t('solvedIn',{time:d.time})));
 p.append(medal,handle,content);parent.append(p);
 const a=active={owner,panel:p,collapsed:false,raf:0,observer:null,timers:[]};
 const later=(fn,ms)=>a.timers.push(setTimeout(()=>{if(active===a)fn()},quiet?0:ms));
 const size=()=>{if(active!==a)return;const top=a.collapsed?innerHeight-40:p.getBoundingClientRect().height+60;const space=a.collapsed?innerHeight-40:innerHeight-top;owner.style.setProperty('--gl47-space',Math.max(100,space)+'px');acts.resize?.();};
 const apply=on=>{if(active!==a)return;a.collapsed=on;p.classList.toggle('collapsed',on);owner.classList.toggle('gl47-collapsed',on);content.inert=on;handle.setAttribute('aria-expanded',String(!on));handle.setAttribute('aria-label',GL34.t(on?'result.showSheet':'result.hideSheet'));acts.collapse?.(on);size();};
 let drag;
 handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.stopPropagation();drag={id:e.pointerId,y:e.clientY,delta:0};try{handle.setPointerCapture(e.pointerId)}catch{}});
 handle.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;drag.delta=e.clientY-drag.y;const h=p.offsetHeight-36;const y=Math.max(0,Math.min(h,(a.collapsed?h:0)+drag.delta));p.style.setProperty('--gl47-drag',y+'px');p.classList.add('dragging');});
 const end=e=>{if(drag?.id!==e.pointerId)return;const dy=drag.delta;drag=null;p.classList.remove('dragging');p.style.removeProperty('--gl47-drag');if(e.type==='pointerup'){if(Math.abs(dy)<8)apply(!a.collapsed);else if(dy>30)apply(true);else if(dy<-30)apply(false);}};
 handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);handle.addEventListener('lostpointercapture',end);handle.addEventListener('click',e=>{e.stopPropagation();if(e.detail===0)apply(!a.collapsed);});
 for(const [button,fn] of [[primary,acts.next],[again,acts.again],[home,acts.home]])button.addEventListener('click',e=>{e.stopPropagation();if(active===a)fn();});
 p.addEventListener('click',e=>e.stopPropagation());
 owner.classList.add('gl47-open');size();
 if(window.ResizeObserver){a.observer=new ResizeObserver(size);a.observer.observe(p);}
 requestAnimationFrame(()=>{if(active!==a)return;p.classList.add('shown');size();if(d.rank)buzz49([10,40,22]);});
 if(you)later(()=>{const sc=you.parentNode,w=sc.clientWidth;you.style.left=Math.max(30,Math.min(w-30,+you.dataset.at*w))+'px';you.classList.add('in');},620);
 if(hit>=0)later(()=>p.querySelector('.gl49seg.hit')?.classList.add('glow'),1350);
 if(counter){const go=()=>{const start=performance.now();const tick=now=>{if(active!==a)return;const x=quiet?1:Math.min(1,Math.max(0,(now-start)/500));counter.textContent=t('awardN',{n:num(Math.round(d.earned*x))});if(x<1)a.raf=requestAnimationFrame(tick);else{counter.classList.add('pop');buzz49(18);}};tick(start);};quiet?go():later(go,1000);}
 if(receipt)later(()=>receipt.play(quiet,buzz49),1000);
 return a;
}
window.addEventListener('resize',()=>{if(active){const a=active;const space=a.collapsed?innerHeight-40:innerHeight-a.panel.offsetHeight;a.owner.style.setProperty('--gl47-space',Math.max(100,space)+'px');dirty=true;}});
window.GL47Result={create,clear,normalize,active:()=>active};
// Existing game: preserve all legacy completion logic and callbacks; render the common sheet only after settlement.
const oldShow=gl33Show,oldSettle=gl33Settle,oldReset=gl33Reset;
gl33Show=function(v,...args){if(!resultSnapshot?.preview)popup.classList.add('gl47legacy');return oldShow(v,...args);};
gl33Settle=function(v,...args){
 const already=v.gl33Settled;oldSettle(v,...args);
 const s=resultSnapshot;if(already||!s||s.preview||screen35!=='game')return;
 const x=s.economy45||{},ctx=G13.at.get(boardKey),meta=G13.B.get(boardKey),table=table51(boardKey,save35.medals45?.[boardKey]);
 const f=ctx?.c.family??meta?.family??0,rank=x.attemptMedal||x.record?.medal||(table?s45Grade(table,s):'');
 const earned=s.replayed45?0:(x.earned||0);
 try{create(popup,popup,{family:f,two:f>=8&&f<16||!!glCP13IsTwo(),chapter:ctx?.c.chapter,board:ctx?ctx.i+1:0,rank,ms:s.time,presses:s.presses,hints:s.hints,reveals:s.reveals,perfect:table?.[5],gold:table?.[0],silver:table?.[4],noUpgrade:['daily','daily2','archive','archive2'].includes(x.mode),earned,base:s.replayed45?0:(x.baseEarned??earned),previous:x.previous||0,awards:s.replayed45?[]:(x.awards||[]),mode:x.mode},{
 next:()=>$('#nextBoard26').onclick(),again:()=>$('#playAgain').onclick(),home:()=>openHome35(),
 collapse:on=>gl33Collapse(on),resize:()=>{dirty=true;}
 });}catch(e){clear(popup);popup.classList.remove('gl47legacy');console.warn('Result fallback',e);}
};
gl33Reset=function(...args){clear(popup);popup.classList.remove('gl47legacy');return oldReset(...args);};
// Reframe only after the celebration: transform projection into available area above the panel.
const oldCamera=window.glCP07.camera;
window.glCP07.camera=function(rc,full,now){
 rc=oldCamera(rc,full,now);
 if(active?.owner!==popup||active.collapsed||!celebration?.gl33Settled)return rc;
 const avail=Math.max(100,Math.min(full.height,innerHeight-active.panel.offsetHeight-full.top-8));
 const k=Math.min(1,avail/full.height),shift=1-k,m=rc.projectionMatrix.elements;
 for(let i=0;i<4;i++){const j=4*i;m[j]*=k;m[j+1]=m[j+1]*k+shift*m[j+3];}
 rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();return rc;
};
})();

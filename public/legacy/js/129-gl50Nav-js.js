(()=>{'use strict';
const en=()=>{try{return GL34.language==='en'}catch{return !/^(nb|nn|no)/i.test(navigator.language||'')}};
const nav=document.createElement('div');nav.id='gl50Nav';nav.hidden=true;
const mk=(k,d)=>{const b=document.createElement('button');b.type='button';b.dataset.k=k;b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;nav.append(b);return b};
const back=mk('back','M15 5l-7 7 7 7'),home=mk('home','M4 10.5 12 4l8 6.5V20h-5.2v-5.6H9.2V20H4z');
const BACK=/^(back|tilbake)\b/i,HOME=/^(home|hjem)$/i,CLOSE=/\b(close|lukk)\b/i;
const lab=b=>(b.getAttribute('aria-label')||b.title||'').trim();
const shown=e=>{if(!e.isConnected)return false;if(e.checkVisibility&&!e.checkVisibility({checkOpacity:true,checkVisibilityCSS:false}))return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
let cur={back:null,home:null,hide:[]};
function scope(){const ds=[...document.querySelectorAll('dialog[open]')].filter(d=>d.id!=='glWelcomeV3'&&shown(d)||d.matches(':modal'));return ds.length?ds[ds.length-1]:document}
function scan(){
 const sc=scope();
 // a full-screen welcome or boot overlay: no navigation
 const wel=document.getElementById('glWelcomeV3');if(wel&&wel.open||(typeof screen35!=='undefined'&&screen35==='boot')){nav.hidden=true;return}
 const host=sc===document?document.body:sc;if(nav.parentNode!==host)host.append(nav);
 const all=[...(sc===document?document:sc).querySelectorAll('button,[role=button]')].filter(b=>!nav.contains(b));
 const inScope=b=>sc!==document||!b.closest('dialog[open]');
 for(const e of cur.hide)e.classList.remove('gl50navHidden');const nd=nav.style.display;nav.style.display='none';
 const hit=e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)return false;const h=document.elementFromPoint(x,y);return !!h&&(h===e||e.contains(h))};
 const small=b=>{const r=b.getBoundingClientRect();return r.width<=72&&r.height<=72&&r.bottom<innerHeight-110&&!b.closest('nav,[role=tablist],.a4-tabs,#a4Tabs')};
 const vis=all.filter(b=>inScope(b)&&shown(b)&&small(b)),cand=vis.filter(hit);
 nav.style.display=nd;
 const pick=re=>cand.filter(b=>re.test(lab(b))||(re===BACK&&(b.id==='homeBtn35'||b.id==='browseBack35')));
 let bs=pick(BACK);const hs=pick(HOME);if(!bs.length)bs=pick(CLOSE).filter(b=>b.getBoundingClientRect().top<120);
 const top=a=>a.sort((x,y)=>x.getBoundingClientRect().top-y.getBoundingClientRect().top)[0]||null;
 const b0=top(bs),h0=top(hs);
 const onHome=sc===document&&typeof screen35!=='undefined'&&screen35==='home';
 
 const isNav=e=>BACK.test(lab(e))||HOME.test(lab(e))||e.id==='homeBtn35'||e.id==='browseBack35'||e===b0;cur={back:b0,home:h0,hide:vis.filter(isNav)};
 if(b0&&!h0&&!(b0.nextElementSibling?.classList.contains('gl50spacer'))){document.querySelectorAll('.gl50spacer').forEach(x=>x.remove());const sp=document.createElement('span');sp.className='gl50spacer';b0.after(sp);} else if(h0)document.querySelectorAll('.gl50spacer').forEach(x=>x.remove());
 for(const e of cur.hide)if(!e.classList.contains('gl50navHidden'))e.classList.add('gl50navHidden');
 if(!nav.hidden){const nr=nav.getBoundingClientRect(),root=sc===document?document.body:sc;
  // 1) floating panels (popups, sheets) that reach up under the nav are lowered and shortened to fit
  for(const e of [...(sc===document?[]:[sc]),...root.querySelectorAll('dialog,[role=dialog],div,section,aside')]){if(nav.contains(e)||e.contains(nav)&&e!==sc)continue;const c=getComputedStyle(e);if(c.position!=='fixed'&&c.position!=='absolute'&&e.tagName!=='DIALOG')continue;if(!e.checkVisibility?.())continue;
   const r=e.getBoundingClientRect();if(r.width<160||r.height<120)continue;const full=r.left<3&&r.width>innerWidth-6;if(full)continue;if(e.closest('#gl50Nav'))continue;
   if(r.top>=nr.bottom+6||r.bottom<nr.top||r.left>=nr.right||r.right<nr.left)continue;const pad=Math.ceil(nr.bottom+8-r.top);if(pad<=0)continue;
   const t0=parseFloat(c.top);e.style.setProperty('top',((isNaN(t0)?0:t0)+pad)+'px','important');e.style.setProperty('height',Math.max(120,r.height-pad)+'px','important');e.style.setProperty('max-height',Math.max(120,r.height-pad)+'px','important');e.dataset.gl50push='1';}
  // 2) the header row that held the old buttons is lined up with the shared nav
  if(b0&&!b0.closest('[data-gl50push]')){let row=b0.parentElement;while(row&&row!==root&&row.getBoundingClientRect().width<innerWidth*.6)row=row.parentElement;
   if(row&&row!==root&&row!==document.body){const old=+row.dataset.gl50dy||0,br=b0.getBoundingClientRect(),c0=br.top+br.height/2-old,nc=nr.top+nr.height/2;let dy=Math.round(nc-c0);if(Math.abs(dy)>30||br.top-old>160)dy=0;if(dy!==old){row.dataset.gl50dy=dy;row.style.translate=dy?'0 '+dy+'px':'';}}}
 }
 // headings that would sit under the shared nav are nudged right, never covered
 if(!nav.hidden){const nr=nav.getBoundingClientRect();for(const h of (sc===document?document:sc).querySelectorAll('h1,h2,h3,.title,[class*=title]')){if(nav.contains(h)||!h.checkVisibility?.())continue;const old=+h.dataset.gl50dx||0;const r=h.getBoundingClientRect(),left=r.left-old;if(r.top>nr.bottom||r.bottom<nr.top||r.width>innerWidth*.8)continue;const need=Math.max(0,Math.ceil(nr.right+10-left));if(need!==old&&(need>0||old)){h.dataset.gl50dx=need;h.style.translate=need?need+'px 0':''}}}
 const hid=onHome&&!b0;if(nav.hidden!==hid)nav.hidden=hid;
 const L=en()?['Back','Home']:['Tilbake','Hjem'];if(back.title!==L[0]){back.setAttribute('aria-label',L[0]);back.title=L[0];home.setAttribute('aria-label',L[1]);home.title=L[1];}
}
const fire=e=>{if(!e)return false;e.classList.remove('gl50navHidden');try{e.click()}finally{queueMicrotask(scan)}return true};
const goHome=()=>{const all=[...document.querySelectorAll('dialog[open]')].reverse();for(const d of all){if(d.id==='glWelcomeV3')continue;try{const c=d.querySelector('[data-gl-direct-home]');if(c){c.click();continue}d.close()}catch{}}
 if(typeof screen35==='undefined'||screen35!=='home')try{openHome35()}catch(e){console.warn('gl50 home',e)}setTimeout(scan,60)};
back.addEventListener('click',e=>{e.stopPropagation();scan();if(!fire(cur.back))goHome()});
home.addEventListener('click',e=>{e.stopPropagation();scan();if(cur.home&&scope()===document)fire(cur.home);else goHome()});
for(const b of [back,home])b.addEventListener('pointerdown',e=>e.stopPropagation(),true);
let q=0,last=0;const kick=()=>{if(q)return;const wait=Math.max(0,140-(performance.now()-last));q=setTimeout(()=>{q=0;last=performance.now();try{scan()}catch(e){console.warn('gl50 nav',e)}},wait)};
new MutationObserver(kick).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']});
addEventListener('resize',kick);setInterval(kick,700);document.addEventListener('gl34language',kick);
document.body.append(nav);kick();
})();
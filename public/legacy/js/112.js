(()=>{
const version='CP38',key='Glasslight.measure.'+version,now=()=>performance.now(),T=(n,e)=>GL34.language==='en'?e:n;
let rows=[],enabled=true,failed=false,a=null,zero=0,base=0,seq=0,dirtyLog=false,hiddenAt=null,txAt=gl27E().tx.length;
try{const d=JSON.parse(localStorage.getItem(key)||'{}');if(Array.isArray(d.rows))rows=d.rows;enabled=d.enabled!==false}catch{failed=true}
seq=rows.at(-1)?.seq||0;
function save(){try{localStorage.setItem(key,JSON.stringify({rows,enabled}));failed=false;dirtyLog=false}catch{failed=true}}
function push(o){if(!enabled)return;rows.push(Object.assign(o,{seq:++seq}));if(rows.length>1200)rows.shift();dirtyLog=true}
function time(){return Math.max(0,Math.round((hiddenAt??now())-zero))}
function tick(){
 const e=gl27E();
 if(txAt>e.tx.length)txAt=e.tx.length;
 while(txAt<e.tx.length){const x=e.tx[txAt++];push({type:'ledger',kind:x.kind,amount:x.amount,product:['cosmetic','single21','bundle21','chapter','two_variant'].includes(x.kind)?x.detail:'',visit:a?.seq})}
 if(!a)return;
 if(screen35!=='game'||a.board!==boardKey){end();return}
 if(a.status==='playing'){
 a.activeMs=Math.max(0,Math.round(elapsed35()-base));a.totalMs=Math.round(elapsed35());a.errors=Math.max(0,errors-a.err0);a.hints=Math.max(0,hints-a.h0);a.presses=Math.max(0,lightPresses-a.p0)
 if(a.face!==activeFace){a.face=activeFace;a.faceChanges++}
 }else if(a.status==='solved'){
 if(!popup.hidden&&a.sheetMs==null)a.sheetMs=time();
 a.plannedMs=celebration?.glFXSchedule?.end;a.celebrationMs=(a.sheetMs??time())-a.finishMs;a.resultMs=a.sheetMs==null?0:time()-a.sheetMs
 }
 a.wallMs=time();dirtyLog=true
}
function end(){if(!a)return;if(a.status==='playing')a.status='left';a=null;save()}
function begin(){
 if(!enabled||screen35!=='game'||gl10FinaleAuditActive||gl13ThumbMode||finishLatched)return;
 end();zero=now();hiddenAt=document.hidden?zero:null;base=elapsed35();const x=G13.at.get(boardKey),b=G13.B.get(boardKey);
 a={type:'board',board:boardKey,mode:gl27Mode,family:x?.c.family??b?.family,chapter:x?.c.chapter,level:x?x.i+1:null,lights:b?.lights,started:new Date().toISOString(),priorMs:Math.round(base),seen:rows.some(r=>r.board===boardKey)||base>500||!!gl27E().ranks[boardKey],status:'playing',p0:lightPresses,h0:hints,err0:errors,face:activeFace,faceChanges:0,marks:0,unmarks:0,undo:0,restarts:0,rotations:0,skipped:false};
 push(a);tick();save()
}
function first(k){if(a?.status==='playing'&&a[k]==null)a[k]=time()}
function wrap(fn,after){return function(...args){const out=fn.apply(this,args);try{after(out,args)}catch(err){console.warn('Test log',err)}return out}}
window.gl22Begin=()=>{try{tick();begin()}catch(err){console.warn("Test log",err)}}
s4Render=wrap(s4Render,()=>{if(!gl13ThumbMode&&screen35==='game')first('frameSubmittedMs')})
const put=commit;commit=function(c,...args){const fresh=c&&!selectedIds().includes(c.id),stamp=time(),row=a;const r=put(c,...args);if(r&&fresh&&row&&row.firstLightMs==null&&selectedIds().includes(c.id))row.firstLightMs=stamp;return r}
toggleManual=wrap(toggleManual,(ok,[c])=>{if(ok&&a)a[manual.has(c.id)?'marks':'unmarks']++})
settleRanked51=wrap(settleRanked51,(x,[k])=>{if(a&&k===a.board&&a.status==='playing'){tick();Object.assign(a,{status:'solved',finishMs:time(),medal:x.attemptMedal,earned:x.earned,bonus:x.bonus});dirtyLog=true}})
gl33Skip=wrap(gl33Skip,ok=>{if(ok&&a)a.skipped=true})
let drag=null;
canvas.addEventListener('pointerdown',e=>{first('firstTouchMs');drag={id:e.pointerId,x:e.clientX,y:e.clientY}},{capture:true})
canvas.addEventListener('pointermove',e=>{if(a&&drag?.id===e.pointerId&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10){if(lantern||board?.wrap||board?.orbital)a.rotations++;drag=null}},{capture:true})
for(const ev of ['pointerup','pointercancel'])canvas.addEventListener(ev,()=>drag=null)
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=now();tick();save()}else if(hiddenAt!==null){zero+=now()-hiddenAt;hiddenAt=null}})
window.addEventListener('pagehide',()=>{tick();save()})
setInterval(tick,250);setInterval(()=>{if(dirtyLog)save()},2000)
window.gl22Event=(kind,id)=>{if(!enabled)return;if(kind==='view'){push({type:'view',product:id});return}if(kind==='restart'&&!a){begin();return}if(kind==='restart'&&a?.status==='solved'){end();begin();return}if(a&&kind==='restart')a.restarts++;if(a&&kind==='undo')a.undo++}
function download(csv){
 tick();const cols=[...new Set(rows.flatMap(Object.keys))],q=x=>'"'+String(x??'').replaceAll('"','""')+'"'
 const data=csv?'\ufeff'+[cols,...rows.map(r=>cols.map(k=>r[k]))].map(l=>l.map(q).join(';')).join('\r\n'):JSON.stringify({version,rows},null,2)
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:csv?'text/csv;charset=utf-8':'application/json'}));link.download='Glasslight_'+version+'_'+Date.now()+(csv?'.csv':'.json');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
window.r31log=o=>{push(o);save()};window.gl22Panel=c=>{
 tick();save()
 const list=rows.filter(r=>r.type==='board'),done=list.filter(r=>r.status==='solved'),p=node35('section','gl15fSettings glDGrouped')
 p.append(node35('h3','',version+' · '+T('Testlogg','Test log')),node35('p','',failed?T('Lagring feilet. Eksporter nå.','Save failed. Export now.'):T('Kun lokalt · siste 1 200 poster','Local only · latest 1,200 entries')),node35('p','',done.length+' / '+list.length+T(' besøk fullført',' visits solved')))
 const refresh=()=>{p.remove();window.gl22Panel(c)}
 for(const [label,fn] of [['JSON',()=>download(false)],['CSV',()=>download(true)],[enabled?T('Stopp måling','Stop recording'):T('Start måling','Start recording'),()=>{enabled=!enabled;save();refresh()}],[T('Tøm testlogg','Clear test log'),async()=>{if(await gl19Dialog({title:T('Tøm testlogg?','Clear test log?'),text:T('Spillfremdriften beholdes.','Game progress is preserved.')})){rows=[];a=null;save();refresh()}}]])p.append(gl27Button(label,fn))
 for(const r of list.slice(-15).reverse())p.append(node35('p','',(gl27Names[r.family]||r.mode)+' '+(r.chapter??'-')+' · '+(r.level??'-')+'   '+(r.totalMs/1000).toFixed(1)+' s   '+(r.medal||r.status)))
 c.prepend(p)
}
})();

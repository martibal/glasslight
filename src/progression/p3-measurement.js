// Local P3 validation events: bounded, session/attempt scoped, no personal identifiers or network.
export const P3_METRICS_KEY='glasslight-p3-metrics-v1';
export function createP3Measurement(store,{now=()=>performance.now(),enabled=true,startedAt=now(),build='p3-technical'}={}){
 let ready=null,last=null,events=[];
 if(enabled)try{const raw=JSON.parse(store.getItem(P3_METRICS_KEY)||'[]');if(Array.isArray(raw))events=raw.slice(-600);}catch{}
 const session=(events.at(-1)?.session||0)+1;
 function record(e){
  if(!enabled)return;
  const time=Math.max(0,Math.round(now()-startedAt));
  if(e.type==='board_started')ready=null;
  if(e.type==='board_ready')ready=time;
  const extra=e.type==='board_ready'?{sinceStartMs:time}:e.type==='first_action'?{sinceReadyMs:ready===null?null:time-ready,sinceStartMs:time}:{};
  const inactive=last!==null&&time-last>120000;last=time;
  events.push({...e,...extra,session,timeMs:time,...(inactive?{inactivityObserved:true}:{})});
  if(events.length>600)events=events.slice(-600);
  try{store.setItem(P3_METRICS_KEY,JSON.stringify(events));}catch{}
 }
 record({type:'app_started',variant:'E1',build});
 return {record,export:()=>JSON.stringify({version:2,variant:'E1',events},null,2)};
}

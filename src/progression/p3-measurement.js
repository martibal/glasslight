// Local, bounded P3 validation data. No identifiers, network or Master events.
export const P3_METRICS_KEY='glasslight-p3-metrics-v1';
export function createP3Measurement(store,{now=()=>performance.now(),enabled=true}={}){
 const t0=now();let ready=null,attempt=0,last=null;
 let events=[];
 if(enabled)try{const raw=JSON.parse(store.getItem(P3_METRICS_KEY)||'[]');if(Array.isArray(raw))events=raw.slice(-600);}catch{}
 function record(e){
  if(!enabled)return;
  const time=Math.max(0,Math.round(now()-t0));
  if(e.type==='board_started'||e.type==='board_resumed'){attempt++;ready=null;}
  if(e.type==='board_ready')ready=time;
  const extra=e.type==='first_action'?{sinceReadyMs:ready===null?null:time-ready,sinceStartMs:time}:{};
  const inactive=last!==null&&time-last>120000;last=time;
  events.push({...e,...extra,attempt,timeMs:time,...(inactive?{inactivityObserved:true}:{})});
  if(events.length>600)events=events.slice(-600);
  try{store.setItem(P3_METRICS_KEY,JSON.stringify(events));}catch{}
 }
 record({type:'app_started',variant:'E1',build:'p3-technical'});
 return {record,export:()=>JSON.stringify({version:1,variant:'E1',events},null,2)};
}

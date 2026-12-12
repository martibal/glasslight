const GLP36Purchase=(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x));
 function restore(target,prior){for(const k of Object.keys(target))if(!Object.hasOwn(prior,k))delete target[k];for(const [k,v] of Object.entries(prior)){const a=target[k];if(v&&typeof v==='object'&&a&&typeof a==='object'&&Array.isArray(v)===Array.isArray(a)){restore(a,v);if(Array.isArray(a))a.length=v.length;}else target[k]=copy(v);}return target;}
 function run(e,mutate,commit){const prior=copy(e);let changed=false;try{changed=!!mutate();if(!changed){restore(e,prior);return 'unchanged';}if(commit())return 'committed';}catch{}restore(e,prior);return 'failed';}
 return Object.freeze({copy,restore,run});
})();
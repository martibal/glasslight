// Offline product-economy baseline for the checked-in campaign. No gameplay state is changed.
// Run: node scripts/product-economy-audit.mjs
import { PATH } from '../src/levels/path.js';
const targets = [1,3,5,10,12,13,20,25,30,50,100,300];
const thresholds = [40,50,60,150,400,1070,2170];
const factor = l => Math.min(1.6,l.k*l.n*l.n/75);
const scenarios = [['assisted',false,false],['mixed',true,false],['perfect',true,true]];
const result = {boardCount:PATH.length, chapters:{}, firstMechanic:{}, scenarios:{}, prototype:[]};
for(const l of PATH){
  result.chapters[l.ch]=(result.chapters[l.ch]||0)+1;
  for(const name of [...(l.k>1?['multi']:[]),...(l.k>1&&!l.open?['joined']:[]),...(l.wrap?['wrap']:[]),...l.cons.map(c=>c.type)]) result.firstMechanic[name]??=l.id;
}
for(const [name,clear,noHint] of scenarios){
  let shards=0,blueprints=0;
  const milestones=[], reached={};
  PATH.forEach((l,i)=>{
    const f=factor(l), reward=x=>Math.max(1,Math.round(x*f));
    shards+=reward(20)+(clear?reward(10):0)+(noHint?reward(10):0);
    if(clear&&noHint&&f>=.9)blueprints++;
    if(i===PATH.length-1||PATH[i+1].ch!==l.ch)blueprints++;
    for(const t of thresholds) if(shards>=t&&!reached[t])reached[t]=i+1;
    if(targets.includes(i+1))milestones.push({boards:i+1,shards,blueprints});
  });
  result.scenarios[name]={milestones,reached};
}
let shards=0;
for(const [i,l] of PATH.slice(0,50).entries()){
  shards+=Math.max(14,Math.round(20*factor(l)));
  result.prototype.push({boards:i+1,shards,blueprints:Math.max(0,Math.floor((i+1)/5)-1)});
}
const last=result.prototype.at(-1);
if(PATH.length===300){
  if(result.prototype[2].shards!==42||last.shards!==1072||last.blueprints!==9)throw Error('Prototype fixture changed; review balance against campaign data');
}
console.log(JSON.stringify(result,null,2));

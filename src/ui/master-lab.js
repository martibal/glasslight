const names={classic:'Classic',wrap:'Wrapping regions',crystal:'Crystals',pair:'Eclipse pairs',prism:'Prisms',stars:'Constellations',mixed:'Combined mechanics'};
export function mechanics(level){
 const kinds=[...new Set(level.cons.map(c=>c.type))];
 const seen=new Map();let wrapping=false;
 level.reg.forEach((region,index)=>{if(region<0)return;const face=Math.floor(index/(level.n*level.n));if(seen.has(region)&&seen.get(region)!==face)wrapping=true;seen.set(region,face);});
 return [...(kinds.length?[]:['classic']),...(wrapping?['wrap']:[]),...kinds,...(kinds.length>1?['mixed']:[])];
}
export function createMasterLab({levels,chapters,openLevel,showWorld,solve,resetBoard,help,previewWorld}){
 const panel=document.getElementById('masterLab'),list=document.getElementById('masterLevels'),filter=document.getElementById('masterFilter');
 filter.replaceChildren(new Option('All mechanics','all'),...Object.entries(names).map(([value,label])=>new Option(label,value)));
 function render(){
  const selected=filter.value;list.replaceChildren();
  for(let i=0;i<chapters.length;i++){
   const items=levels.map((level,index)=>({level,index})).filter(x=>x.level.ch===i&&(selected==='all'||mechanics(x.level).includes(selected)));
   if(!items.length)continue;
   const section=document.createElement('section'),title=document.createElement('h3');title.textContent=chapters[i].district;section.append(title);
   for(const {level,index} of items){
    const button=document.createElement('button');button.className='master-level';button.dataset.masterLevel=String(index);
    const heading=document.createElement('strong');heading.textContent=String(index+1).padStart(2,'0')+' · '+level.name;
    const detail=document.createElement('small');detail.textContent=level.k+' faces · '+level.n+' × '+level.n+' · '+mechanics(level).map(key=>names[key]||key).join(' · ');
    button.append(heading,detail);button.onclick=()=>{panel.hidden=true;openLevel(index);};section.append(button);
   }
   list.append(section);
  }
 }
 filter.onchange=render;
 document.getElementById('masterClose').onclick=()=>{panel.hidden=true;showWorld();};
 document.getElementById('masterOpen').onclick=()=>{render();panel.hidden=false;};
 document.getElementById('masterBoards').onclick=()=>{showWorld();render();panel.hidden=false;};
 document.getElementById('masterSolve').onclick=solve;
 document.getElementById('masterFresh').onclick=resetBoard;
 document.getElementById('masterHelp').onclick=help;
 document.getElementById('masterWorld').onchange=e=>previewWorld(e.target.value);
 function show(){render();panel.hidden=false;}
 return {show};
}

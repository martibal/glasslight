import {constraintStatus} from '../gameplay/board-state.ts';
import {mechanics} from './master-lab.js';
export const palettes={pair:['#d9e8ff','#ffc2dc','#b8ffd9'],prism:['#ff9ec7','#9ec7ff','#ffd59e','#c79eff'],stars:['#b8ffd9','#fff0a8','#a8e6ff','#ffb8e0']};
export const ruleText={
 crystal:{symbol:'◆',name:'Crystal',rule:'Light exactly the indicated number of its neighbouring cells, including diagonals and across corners. The crystal itself cannot be lit.'},
 pair:{symbol:'◐',name:'Eclipse',rule:'Exactly one of the two cells with matching half-moons must be lit.'},
 prism:{symbol:'▲',name:'Prism',rule:'Exactly one of the three cells with matching triangles must be lit.'},
 stars:{symbol:'✦',name:'Constellation',rule:'Exactly two of the four cells with matching stars must be lit.'}
};
export function groupLabel(c){return (c.type==='crystal'?'C':c.type==='pair'?'E':c.type==='prism'?'P':'S')+(c.pi+1);}
export function ruleRows(constraints,cells,topology){
 return constraints.map(c=>{const state=constraintStatus(c,cells);return {id:groupLabel(c),...ruleText[c.type],color:palettes[c.type]?.[c.pi%palettes[c.type].length]||'#8ff0ff',lit:state.lit,count:c.count,state:state.full?'complete':state.over?'conflict':'pending',faces:[...new Set((c.type==='crystal'?[c.at,...c.cells]:c.cells).map(i=>topology.face(i)))].sort((a,b)=>a-b)};});
}
export function createLiveRules(panel,onFocus){
 const summary=panel.querySelector('#ruleSummary'),details=panel.querySelector('#ruleDetails'),toggle=panel.querySelector('#ruleToggle'),groups=panel.querySelector('#ruleGroups'),wrap=panel.querySelector('#ruleWrap'),notice=panel.querySelector('#ruleNotice');
 toggle.onclick=()=>{details.hidden=!details.hidden;toggle.setAttribute('aria-expanded',String(!details.hidden));toggle.textContent=details.hidden?'Rules ▾':'Rules ▴';};
 let levelId=null,previous='';
 function update(level,constraints,cells,topology,conflicts){
  if(levelId!==level.id){levelId=level.id;previous='';details.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.textContent='Rules ▾';}
  const rows=ruleRows(constraints,cells,topology),done=rows.filter(r=>r.state==='complete').length;
  const types=[...new Set(rows.map(r=>r.name))];
  summary.textContent=types.length?types.join(' · ')+' — '+done+'/'+rows.length+' satisfied':'One light per row, column and region';
  wrap.hidden=!mechanics(level).includes('wrap');
  const bad=rows.filter(r=>r.state==='conflict');
  notice.textContent=conflicts.length?'Lights conflict: check rows, columns, regions and touching cells.':bad.length?bad.map(r=>r.id+' '+r.name+': '+r.lit+'/'+r.count).join(' · ')+' — check these groups.':'';
  notice.hidden=!notice.textContent;
  const key=JSON.stringify(rows);if(key===previous)return;previous=key;groups.replaceChildren();
  for(const row of rows){
   const button=document.createElement('button');button.type='button';button.className='rule-group '+row.state;button.dataset.ruleGroup=row.id;
   const symbol=document.createElement('span');symbol.className='rule-symbol';symbol.style.color=row.color;symbol.textContent=row.symbol+' '+row.id;
   const body=document.createElement('span'),title=document.createElement('strong'),desc=document.createElement('small');title.textContent=row.name+' · '+row.lit+'/'+row.count+' lights';desc.textContent=row.rule;body.append(title,desc);
   const state=document.createElement('span');state.className='rule-state';state.textContent=row.state==='complete'?'✓':row.state==='conflict'?'!':'›';button.append(symbol,body,state);button.onclick=()=>{onFocus(row.id);details.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.textContent='Rules ▾';};groups.append(button);
  }
 }
 return {update};
}

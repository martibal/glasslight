// Guidance is optional and position-specific, not a blocking tutorial.
// Q02's marked pane shares a row with the given light; Q05's witness is proven by p3-analysis.
export function onboardingFor(position,cells,enabled=true){
 if(!enabled||!position)return {text:'',focus:[]};
 const {id,onboarding}=position;
 if(id==='Q02')return cells[0]===1
  ?{text:'Frost is your own note. You can remove it at any time.',focus:[]}
  :{text:onboarding,focus:[0,1]};
 if(id==='Q01'){
  // The first action is named where it happens; the rule follows once the first light is placed.
  const own=cells.filter((v,i)=>v===3&&!(position.board?.given??[]).includes(i)).length;
  return {text:own?'Good. Every row, column and region needs exactly one light.':'Tap a pane to place a light. Bring back the light in each row, column and region.',focus:[]};
 }
 if(id==='Q05'){
  // The relation is shown until the player acts on the affected pane, then the guidance fades.
  if(cells[50]===1)return {text:'That pane could not hold a light: the neighbouring face already has one.',focus:[]};
  if(cells[50]===3)return {text:'Look again: the light on face 2 touches this pane across the corner.',focus:[34,50]};
  return {text:'A light on one face can rule out panes on another. The light on face 2 rules out the highlighted pane on face 3.',focus:[34,50]};
 }
 return {text:onboarding,focus:[]};
}

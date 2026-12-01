// Guidance is optional and position-specific, not a blocking tutorial.
// Q02's marked pane shares a row with the given light; Q05's witness is proven by p3-analysis.
export function onboardingFor(position,cells,enabled=true){
 if(!enabled||!position)return {text:'',focus:[]};
 const {id,onboarding}=position;
 if(id==='Q02')return cells[0]===1
  ?{text:'Frost is your own note. You can remove it at any time.',focus:[]}
  :{text:onboarding,focus:[0,1]};
 if(id==='Q05')return {text:'A light on one face can rule out panes on another. The light on face 2 rules out the highlighted pane on face 3.',focus:[34,50]};
 return {text:onboarding,focus:[]};
}

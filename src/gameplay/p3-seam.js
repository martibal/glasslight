import {createTopology} from '../engine/index.js';

// The visible relation for a seam deduction: a lit "cause" cell, the "affected" pane on a
// neighbouring face that touches it across a seam, and the two faces involved. Derived only from
// the rules (topology adjacency) and the cells a hint or guide already points at; no solution is read.
export function seamRelation(board,cells,focus){
 if(!board||board.k<2||board.open||!focus?.length)return null;
 const t=createTopology(board.k,board.n,false);
 for(const cause of focus){
  if(cells[cause]!==3)continue;
  for(const target of focus){
   if(target===cause||cells[target]===3||t.face(target)===t.face(cause))continue;
   if(t.nb[cause].includes(target))return {cause,target,from:t.face(cause),to:t.face(target)};
  }
 }
 return null;
}

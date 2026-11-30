export interface Topology {
 k:number; n:number; N:number; nb:number[][]; face(cell:number):number; row(cell:number):number; col(cell:number):number;
}
export interface Constraint {cells:number[];count:number}
export type Conflict=[number,number,'region'|'row'|'column'|'touch'];
export function litCells(cells:number[]):number[]{return cells.flatMap((value,index)=>value===3?[index]:[]);}
export function conflicts(topology:Topology,regions:number[],cells:number[]):Conflict[]{
 const lit=litCells(cells), result:Conflict[]=[];
 for(let a=0;a<lit.length;a++)for(let b=a+1;b<lit.length;b++){
  const x=lit[a],y=lit[b],sameFace=topology.face(x)===topology.face(y);
  const kind=regions[x]===regions[y]?'region':sameFace&&topology.row(x)===topology.row(y)?'row':sameFace&&topology.col(x)===topology.col(y)?'column':topology.nb[x].includes(y)?'touch':null;
  if(kind)result.push([x,y,kind]);
 }return result;
}
export function constraintStatus(constraint:Constraint,cells:number[]){
 const lit=constraint.cells.filter(i=>cells[i]===3).length, open=constraint.cells.filter(i=>cells[i]===0).length;
 return {lit,over:lit>constraint.count||lit+open<constraint.count,full:lit===constraint.count};
}
export function isSolved(topology:Topology,regions:number[],cells:number[],constraints:Constraint[]):boolean{
 const lit=litCells(cells);
 return lit.length===topology.k*topology.n&&lit.every(i=>regions[i]>=0)&&!conflicts(topology,regions,cells).length&&new Set(lit.map(i=>regions[i])).size===lit.length&&constraints.every(c=>constraintStatus(c,cells).full);
}
export function completedRegions(topology:Topology,regions:number[],cells:number[]):Set<number>{
 const blocked=new Set(conflicts(topology,regions,cells).flatMap(([a,b])=>[a,b]));
 return new Set(litCells(cells).filter(i=>!blocked.has(i)).map(i=>regions[i]));
}
export function completedFace(topology:Topology,regions:number[],cells:number[],face:number):boolean{
 const lit=litCells(cells).filter(i=>topology.face(i)===face),blocked=new Set(conflicts(topology,regions,cells).flatMap(([a,b])=>[a,b]));
 return lit.length===topology.n&&lit.every(i=>!blocked.has(i));
}

/* Pure bridge for render/input integration. Does not award, store, or render anything. */
(function(root){'use strict';
function create(Q,spec){
 const m=Q.model(spec),bit=i=>1n<<BigInt(i);
 const within=i=>Number.isInteger(i)&&i>=0&&i<m.n&&!!(m.full&bit(i));
 function snapshot(lights,marks){if(!Array.isArray(lights)||!Array.isArray(marks)||!lights.every(within)||!marks.every(within))return null;return Q.state(m,lights,marks);}
 function placement(lights,marks,id){if(!within(id))return 'missing';const s=snapshot(lights,marks);if(!s)return 'invalidState';if(lights.includes(id))return null;if(marks.includes(id))return 'marked';if(m.adj[id]&s.p)return 'neighbor';for(const g of m.memberships[id])if(Q.pop(g.m&s.p)>=m.k)return g.kind;return null;}
 function presentation(lights,marks){const s=snapshot(lights,[]);if(!s||!snapshot(lights,marks))return null;const manual=Q.mask(marks),excluded=m.full&~(s.p|s.a);let complete=0n;for(const g of m.G)if(g.kind==='region'&&Q.pop(g.m&s.p)===m.k)complete|=g.m;return {selected:s.p,manualMask:manual,excludedMask:excluded,automaticMask:excluded&~manual,completedRegionMask:complete,lights:lights.length,regions:m.G.filter(g=>g.kind==='region'&&Q.pop(g.m&s.p)===m.k).length,solved:Q.solved(m,s)};}
 function hint(lights,marks){const s=snapshot(lights,marks);if(!s||Q.contradiction(m,s)||Q.solved(m,s))return null;try{const st=Q.next(m,s,{n:100000});return st&&Q.verifyStep(m,s,st)?st:null;}catch{return null;}}
 return Object.freeze({model:m,placement,presentation,hint,snapshot});
}
if(typeof module!=='undefined')module.exports={create};else root.GLTwoBoard={create};
})(globalThis);

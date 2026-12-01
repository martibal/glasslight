// P3 positions are deliberately separate save IDs; the legacy bank remains immutable.
import {PATH} from './path.js';
const entries = [
 ['Q01','l001','First Light','first-window','Bring back the light. Place one light in each row, column and region.'],
 ['Q02','l002','Frosted Glass','first-pane','This pane cannot hold a light. Mark it with frost.'],
 ['Q03','l003','The Last Pane','first-entrance','Lights cannot touch, even diagonally. Finish the lantern.'],
 ['Q04','l013','Turn the Lantern','opposite-lantern','Choose another face. Each face needs its own lights.',[2,5,14,16,26,34,37,40,54,56,63,65]],
 ['Q05','l101','Across the Corner','corner-window','A light on one face can rule out panes on another.',[1,9,12,15,23,27,34,36,43]],
 ['Q06','l106','The Joined Lantern','joined-street','',[1,9,12,15,23,51,59,62,73]],
];
export const P3 = Object.freeze(entries.map(([id,source,title,site,onboarding,given],i)=>{
 const board=PATH.find(b=>b.id===source);
 if(!board)throw new Error('Missing P3 board '+source);
 return Object.freeze({id,source,title,site,onboarding,requires:i?[entries[i-1][0]]:[],stop:[0,2,5].includes(i),
 board:Object.freeze({...board,id:'p3-'+id.toLowerCase(),name:title,given:[...(given??board.given??[])]})});
}));
export const P3_FLAGS=Object.freeze({economy:'E1',weekly:false,events:false,daily:false});
export function availablePositions(done){return P3.filter(p=>p.requires.every(id=>!!done['p3-'+id.toLowerCase()]));}
export function nextPosition(done){return availablePositions(done).find(p=>!done[p.board.id])??null;}
export function worldState(done){return Object.fromEntries(P3.map(p=>[p.site,!!done[p.board.id]]));}

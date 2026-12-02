import {test,expect,vi} from 'vitest';
import {de} from '../src/levels/campaign.js';
import {createTopology,solutionCells} from '../src/engine/index.js';
import {isSolved,conflicts} from '../src/gameplay/board-state';
import {recordCompletion,continueIndex} from '../src/progression/campaign';
import {defaults} from '../src/storage/progress';
import {SessionTimers} from '../src/effects/session-timers';
import {disposeTree} from '../src/rendering/dispose';
import {Group,Mesh,BoxGeometry,MeshBasicMaterial,Texture} from 'three';
test('runtime validator accepts all stored solutions and rejects incomplete boards',()=>{for(const p of de){const topology=createTopology(p.k,p.n,!!(p as any).open);const cells=Array(topology.N).fill(0);for(const i of solutionCells(topology,p.sol))cells[i]=3;const constraints=p.cons.map((c:any)=>c.type==='crystal'?{...c,cells:topology.nb[c.at].filter((i:number)=>p.reg[i]>=0)}:c);expect(conflicts(topology,p.reg,cells)).toEqual([]);expect(isSolved(topology,p.reg,cells,constraints)).toBe(true);cells[solutionCells(topology,p.sol)[0]]=0;expect(isSolved(topology,p.reg,cells,constraints)).toBe(false);}});
test('progress unlocks next board, retains stars and does not reward replay',()=>{const state=defaults();state.hints=0;const first=recordCompletion(state,de,de[0],[3],0,1);expect(first.next).toBe(1);expect(state.done[de[0].id].clear).toBe(true);expect(state.done[de[0].id].noHint).toBe(false);expect(continueIndex(de,state)).toBe(1);recordCompletion(state,de,de[0],[3],2,0);expect(state.hints).toBe(1);expect(state.done[de[0].id]).toEqual({clear:true,noHint:true});});
test('navigation cancels pending session effects',()=>{vi.useFakeTimers();try{const t=new SessionTimers(),action=vi.fn();t.schedule(action,100);t.cancelAll();vi.advanceTimersByTime(200);expect(action).not.toHaveBeenCalled();t.schedule(action,100);vi.advanceTimersByTime(100);expect(action).toHaveBeenCalledTimes(1);}finally{vi.useRealTimers();}});
test('GPU cleanup releases owned resources but preserves shared textures',()=>{const root=new Group(),parent=new Group(),geometry=new BoxGeometry(),map=new Texture(),material=new MeshBasicMaterial({map});parent.add(root);root.add(new Mesh(geometry,material),new Mesh(geometry,material));const g=vi.spyOn(geometry,'dispose'),m=vi.spyOn(material,'dispose'),t=vi.spyOn(map,'dispose');disposeTree(root,new Set([map]));expect(parent.children).toHaveLength(0);expect(g).toHaveBeenCalledTimes(1);expect(m).toHaveBeenCalledTimes(1);expect(t).not.toHaveBeenCalled();});

// Layering: domain code (engine, gameplay, progression, storage) must not depend on rendering, UI,
// worlds, audio or effects, so it can be tested without a browser and reused by every front end.
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
test('domain layers never import presentation layers',()=>{
  const root=resolve(__dirname,'../src');
  const domain=['engine','gameplay','progression','storage','levels','rq/logic'];
  const presentation=['rendering','ui','worlds','audio','effects','main.js'];
  const walk=(d:string):string[]=>readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?walk(p):[p];});
  const bad:string[]=[];
  for(const layer of domain)for(const file of walk(join(root,layer))){
    const re=/(?:from\s+|import\s*\(\s*|import\s+)['"](\.[^'"]+)['"]/g;const src=readFileSync(file,'utf8');let m;
    while((m=re.exec(src))){const target=resolve(dirname(file),m[1]).slice(root.length+1);if(presentation.some(x=>target===x||target.startsWith(x+'/')||target.startsWith(x+'.')))bad.push(file.slice(root.length+1)+' -> '+m[1]);}
    if(/from\s+['"]three['"]/.test(src))bad.push(file.slice(root.length+1)+' -> three');
  }
  expect(bad).toEqual([]);
});

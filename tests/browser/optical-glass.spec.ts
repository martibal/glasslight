import {test,expect} from '@playwright/test';
import {PATH} from '../../src/levels/path.js';
import {writeFileSync} from 'node:fs';
const seed={unlocked:300,cv:4,hints:3,sound:false,music:false,intro:true,seenHow:true,seen:{corners:true,wrap:true,crystal:true,pair:true,prism:true,stars:true,turn:true,frames:true},daily:{},openCh:null,saves:{},done:{}};
const toggle='#opticalCompare';
test('optical material is reversible in actual game; gameplay, markers, hint, undo and completion remain intact',async({page},info)=>{
 test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text())});
 await page.addInitScript(s=>{if(!localStorage.getItem('glasslys-save-v2'))localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s));},seed);
 await page.goto('/?test');await page.locator('[data-play="3"]').evaluate(el=>(el as HTMLElement).click());
 await expect(page.locator(toggle)).toBeVisible();
 const state=()=>page.evaluate(()=>(window as any).__t.state()), art=()=>page.evaluate(()=>(window as any).__t.optical());
 const save=()=>page.evaluate(()=>localStorage.getItem('glasslys-save-v2'));
 const original=await art();expect(original).toMatchObject({enabled:false,original:true,panes:25});
 const before=await state(),stored=await save();
 await page.locator(toggle).click();expect(await art()).toMatchObject({enabled:true,physical:true,metalness:0,ior:1.5,panes:25});
 expect((await state()).cells).toEqual(before.cells);expect(await save()).toEqual(stored);
 await page.locator(toggle).click();expect(await art()).toEqual(original);
 await page.locator(toggle).click();
 await page.evaluate(()=>{const t=(window as any).__t;t.mark(1);t.tap(2);});
 expect((await state()).cells[1]).toBe(1);expect((await state()).cells[2]).toBe(3);expect((await state()).conf).toBeGreaterThan(0);
 await page.screenshot({path:info.outputPath('mixed-optical.png')});
 await page.locator('#bUndo').click();expect((await state()).cells[2]).toBe(0);
 await page.locator('#hint').click();await page.screenshot({path:info.outputPath('hint-optical.png')});
 await page.locator('#bReset').click();
 await page.evaluate(()=>{const t=(window as any).__t;for(const i of t.sol())if(t.state().cells[i]!==3)t.tap(i);});
 await expect(page.locator('#wStay')).toBeVisible({timeout:20000});expect((await state()).solved).toBe(true);
 await page.locator('#wStay').click();await page.screenshot({path:info.outputPath('completed-B.png')});
 await page.locator(toggle).click();await page.screenshot({path:info.outputPath('completed-A.png')});
 await page.locator('#bBack').click();await page.reload();await page.locator('[data-play="3"]').evaluate(el=>(el as HTMLElement).click());
 expect((await state()).solved).toBe(true);expect(await art()).toMatchObject({enabled:false,original:true});
 await page.locator('#bBack').click();await page.locator('[data-play="12"]').evaluate(el=>(el as HTMLElement).click());
 await expect(page.locator(toggle)).toBeVisible();await page.waitForTimeout(700);
 const measures:Record<string,unknown>={};
 for(const mode of ['A','B','A-return']){
  if(mode!=='A')await page.locator(toggle).click();
  await page.waitForTimeout(500);
  const frames=await page.evaluate(()=> (window as any).__t.measureOptical(21)) as {interval:number;submit:number;calls:number;triangles:number;textures:number;geometries:number}[];
  function median(xs:number[]){const s=[...xs].sort((a,b)=>a-b);return s[Math.floor(s.length/2)];}
  measures[mode]={count:frames.length,medianFrameMs:median(frames.map(x=>x.interval)),medianSubmitMs:median(frames.map(x=>x.submit)),maxCalls:Math.max(...frames.map(x=>x.calls)),maxTriangles:Math.max(...frames.map(x=>x.triangles)),textures:Math.max(...frames.map(x=>x.textures)),geometries:Math.max(...frames.map(x=>x.geometries))};
 }
 writeFileSync(info.outputPath('performance.json'),JSON.stringify(measures,null,2));console.log('Optical performance software GL',JSON.stringify(measures));
 await page.locator(toggle).click();await page.locator('[data-face="1"]').click();await expect.poll(async()=>Math.abs((await state()).yaw),{timeout:10000}).toBeGreaterThan(1);
 await page.locator('#bBack').click();await page.locator('#tabColl').click();
 for(const finish of ['classic','satin','cut']){
  await page.locator('[data-item="glass-'+finish+'"]').click();
  expect((await art()).finish).toBe(finish);
  const enabled=(await art()).enabled;await page.locator('#opticalPreview').click();expect((await art()).enabled).toBe(!enabled);
  await page.locator('#opticalPreview').click();await page.locator('[data-preview-close]').click();
 }
 expect(errors).toEqual([]);
});
test('standalone A/B front and oblique screenshots with identical board state and camera',async({page},info)=>{
 test.setTimeout(180000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text())});
 const sample=[3,12,64];const saves:Record<string,number[]>={};
 for(const index of sample){const b=PATH[index],cells=b.reg.map((r,i)=>r<0?1:b.given?.includes(i)?3:0);const open=cells.map((x,i)=>x===0?i:-1).filter(x=>x>=0);if(open.length>4){cells[open[0]]=3;cells[open[3]]=1;}saves[b.id]=cells;}
 await page.addInitScript(s=>{if(!localStorage.getItem('glasslys-save-v2'))localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s));},{...seed,saves});
 const requests:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4173/'))requests.push(r.url());});
 await page.goto('http://127.0.0.1:4173/');
 for(const index of sample){
  await page.locator('[data-play="'+index+'"]').evaluate(el=>(el as HTMLElement).click());await expect(page.locator(toggle)).toBeVisible();await page.waitForTimeout(600);
  for(const angle of ['front','oblique']){
   if(angle==='oblique'){await page.mouse.move(195,420);await page.mouse.down();await page.mouse.move(255,420,{steps:6});await page.waitForTimeout(250);}
   await page.evaluate(()=>{const t=performance.now();Object.defineProperty(performance,'now',{configurable:true,value:()=>t});});
   const a=await page.screenshot({path:info.outputPath('board-'+(index+1)+'-'+angle+'-A.png')});
   const stored=await page.evaluate(()=>localStorage.getItem('glasslys-save-v2'));
   await page.locator(toggle).evaluate(el=>(el as HTMLElement).click());await expect(page.locator(toggle)).toHaveAttribute('aria-pressed','true');
   const b=await page.screenshot({path:info.outputPath('board-'+(index+1)+'-'+angle+'-B.png')});
   await page.locator(toggle).evaluate(el=>(el as HTMLElement).click());await expect(page.locator(toggle)).toHaveAttribute('aria-pressed','false');
   await page.screenshot({path:info.outputPath('board-'+(index+1)+'-'+angle+'-A-return.png')});
   const diff=await page.evaluate(async ([a,b])=>{async function pixels(base64:string){const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0);return ctx.getImageData(0,Math.floor(img.height*.29),img.width,Math.floor(img.height*.42)).data;}const [x,y]=await Promise.all([pixels(a),pixels(b)]);let d=0;for(let i=0;i<x.length;i+=4)for(let j=0;j<3;j++)d+=Math.abs(x[i+j]-y[i+j]);return d/(x.length/4*3);},[a.toString('base64'),b.toString('base64')]);
   console.log('Optical A/B',index+1,angle,diff);expect(diff).toBeGreaterThan(.05);
   expect(await page.evaluate(()=>localStorage.getItem('glasslys-save-v2'))).toEqual(stored);
   await page.evaluate(()=>{delete (performance as any).now;});if(angle==='oblique')await page.mouse.up();
  }
  await page.locator('#bBack').click();
 }
 expect(errors).toEqual([]);expect(requests).toEqual([]);
});

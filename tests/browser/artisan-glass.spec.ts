import {test,expect} from '@playwright/test';
import {PATH} from '../../src/levels/path.js';

const seed={unlocked:300,cv:4,hints:3,sound:false,music:false,intro:true,seenHow:true,seen:{corners:true,wrap:true,crystal:true,pair:true,prism:true,stars:true,turn:true,frames:true},daily:{},openCh:null,saves:{},done:{}};
const toggle='#artisanCompare';
test('Artisan A/B retains geometry, gameplay, saves, completion and cosmetic choices',async({page})=>{
 test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl|artisan/i.test(m.text()))errors.push(m.text())});
 await page.addInitScript(s=>{if(!localStorage.getItem('glasslys-save-v2'))localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s));},seed);
 await page.goto('/?test');await page.locator('[data-play="3"]').evaluate(el=>(el as HTMLElement).click());
 await expect(page.locator(toggle)).toBeEnabled();
 const state=()=>page.evaluate(()=>(window as any).__t.state());
 const art=()=>page.evaluate(()=>(window as any).__t.artisan());
 const save=()=>page.evaluate(()=>localStorage.getItem('glasslys-save-v2'));
 const original=await art();expect(original.original).toBe(true);expect(original.panes).toBe(25);
 const before=await state(),stored=await save();
 await page.locator(toggle).click();expect(await art()).toMatchObject({enabled:true,normalMap:1,roughnessMap:1,panes:25,materials:1,original:false});
 expect((await state()).cells).toEqual(before.cells);expect(await save()).toEqual(stored);
 await page.locator(toggle).click();expect(await art()).toEqual(original);
 await page.locator(toggle).click();
 await page.evaluate(()=>{const t=(window as any).__t;t.mark(1);t.tap(2);});
 expect((await state()).cells[1]).toBe(1);expect((await state()).cells[2]).toBe(3);expect((await state()).conf).toBeGreaterThan(0);
 const mixed=await state(),mixedSave=await save();
 await page.locator(toggle).click();expect((await state()).cells).toEqual(mixed.cells);expect(await save()).toEqual(mixedSave);
 await page.locator(toggle).click();
 await page.locator('#bReset').click();
 await page.evaluate(()=>{const t=(window as any).__t;for(const i of t.sol())if(t.state().cells[i]!==3)t.tap(i);});
 await expect(page.locator('#wStay')).toBeVisible({timeout:15000});expect((await state()).solved).toBe(true);
 await page.locator('#wStay').click();await page.locator('#bBack').click();
 await page.reload();await page.locator('[data-play="3"]').evaluate(el=>(el as HTMLElement).click());
 await expect(page.locator(toggle)).toBeEnabled();expect((await state()).solved).toBe(true);expect(await art()).toMatchObject({enabled:false,original:true});
 await page.locator('#bBack').click();await page.locator('[data-play="64"]').evaluate(el=>(el as HTMLElement).click());
 await page.locator(toggle).click();expect(await art()).toMatchObject({enabled:true,panes:108,materials:3});
 await page.locator('[data-face="1"]').click();await expect.poll(async()=>Math.abs((await state()).yaw),{timeout:10000}).toBeGreaterThan(1);
 await page.locator('#bBack').click();await page.locator('#tabColl').click();
 for(const [id,finish] of [['glass-classic','classic'],['glass-satin','satin'],['glass-cut','cut']]){
  await page.locator('[data-item="'+id+'"]').click();await expect(page.locator('#artisanPreview')).toBeVisible();
  const starting=await art();expect(starting.finish).toBe(finish);
  await page.locator('#artisanPreview').click();expect((await art()).enabled).toBe(!starting.enabled);
  await page.locator('[data-preview-turn]').click();
  await page.locator('#artisanPreview').click();expect((await art()).enabled).toBe(starting.enabled);
  await page.locator('[data-preview-close]').click();
 }
 expect(errors).toEqual([]);
});

test('standalone A/B screenshots on identical mixed-state boards with frozen presentation time',async({page},info)=>{
 test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|webgl|artisan/i.test(m.text()))errors.push(m.text())});
 await page.emulateMedia({reducedMotion:'reduce'});
 // All assets must be local to the HTML. Pre-seed several actual board sizes and colours.
 const sample=[3,12,64,240];
 const saves:Record<string,number[]>={};
 for(const index of sample){const b=PATH[index],cells=b.reg.map((r,i)=>r<0?1:b.given?.includes(i)?3:0);const open=cells.map((x,i)=>x===0?i:-1).filter(x=>x>=0);if(open.length>4){cells[open[0]]=3;cells[open[1]]=3;cells[open[3]]=1;}saves[b.id]=cells;}
 await page.addInitScript(s=>{if(!localStorage.getItem('glasslys-save-v2'))localStorage.setItem('glasslys-lanterns-v1',JSON.stringify(s));},{...seed,saves});
 const requests:string[]=[];page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4173/'))requests.push(r.url());});
 await page.goto('http://127.0.0.1:4173/');
 for(const index of sample){
  await page.locator('[data-play="'+index+'"]').evaluate(el=>(el as HTMLElement).click());await expect(page.locator(toggle)).toBeEnabled();
  await page.waitForTimeout(800);
  await page.evaluate(()=>{const t=performance.now();Object.defineProperty(performance,'now',{configurable:true,value:()=>t});});
  const a=await page.screenshot({path:info.outputPath('board-'+(index+1)+'-A.png')});
  const stored=await page.evaluate(()=>localStorage.getItem('glasslys-save-v2'));
  await page.locator(toggle).evaluate(el=>(el as HTMLElement).click());await expect(page.locator(toggle)).toHaveAttribute('aria-pressed','true');
  const b=await page.screenshot({path:info.outputPath('board-'+(index+1)+'-B.png')});
  await page.locator(toggle).evaluate(el=>(el as HTMLElement).click());await expect(page.locator(toggle)).toHaveAttribute('aria-pressed','false');
  const again=await page.screenshot({path:info.outputPath('board-'+(index+1)+'-A-return.png')});
  const diffs=await page.evaluate(async ([a,b,c])=>{
   async function pixels(base64:string){const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;const ctx=canvas.getContext('2d')!;ctx.drawImage(img,0,0);return ctx.getImageData(0,Math.floor(img.height*.29),img.width,Math.floor(img.height*.42)).data;}
   const [x,y,z]=await Promise.all([pixels(a),pixels(b),pixels(c)]);let ab=0,aa=0;for(let i=0;i<x.length;i+=4)for(let j=0;j<3;j++){ab+=Math.abs(x[i+j]-y[i+j]);aa+=Math.abs(x[i+j]-z[i+j]);}return {ab:ab/(x.length/4*3),aa:aa/(x.length/4*3)};
  },[a.toString('base64'),b.toString('base64'),again.toString('base64')]);
  console.log('Artisan screenshot board',index+1,diffs);expect(diffs.ab).toBeGreaterThan(.1);expect(diffs.aa).toBeLessThanOrEqual(.15);
  expect(await page.evaluate(()=>localStorage.getItem('glasslys-save-v2'))).toEqual(stored);
  await page.evaluate(()=>{delete (performance as any).now;});await page.locator('#bBack').click();
 }
 expect(errors).toEqual([]);expect(requests).toEqual([]);
});

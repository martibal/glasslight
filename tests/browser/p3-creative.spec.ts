import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';
// Menu, grid and Master inspection are drawers over the primary 3D surface.
const menu=(page:Page)=>page.locator('.menu-sheet');
async function openMenu(page:Page){if(!(await menu(page).isVisible()))await page.getByRole('button',{name:'Menu',exact:true}).click();}
async function openGrid(page:Page){if(!(await page.locator('.grid-sheet').isVisible()))await page.getByRole('button',{name:'Grid',exact:true}).click();}
async function closeSheets(page:Page){const c=page.locator('.sheet:visible .close');if(await c.count())await c.first().click();}
test('creative package actually loads in the shared scene at mobile sizes',async({page})=>{
 test.setTimeout(120000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [360,390,430]){
  await page.setViewportSize({width,height:width===360?800:width===390?844:932});
  await page.goto('/p3.html?inspect');
  await expect(page.locator('canvas')).toHaveAttribute('data-creative','ready',{timeout:30000});
  await expect(page.locator('canvas')).toHaveAttribute('data-models','2');
  await openMenu(page);
  await page.locator('select').selectOption('Q05');
  await page.getByRole('button',{name:'World after'}).click();
  await expect(page.locator('.sites .on')).toHaveCount(6);
  await page.getByLabel('Motion',{exact:true}).uncheck();
  await page.getByLabel('Sound',{exact:true}).uncheck();
  await page.getByLabel('Music',{exact:true}).uncheck();
  await page.getByLabel('Haptics',{exact:true}).uncheck();
  await closeSheets(page);
  await openGrid(page);
  await expect(page.locator('.seam-column')).toHaveCount(2);
  await expect(page.getByRole('button',{name:/Right face 3, row 1/})).toHaveClass(/hinted/);
  await page.locator('.grid-sheet').getByRole('button',{name:'Hint 3',exact:true}).click();
  await closeSheets(page);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight)).toBe(true);
  expect(await page.locator('canvas').evaluate(c=>c.getBoundingClientRect().width)).toBeGreaterThan(250);
 }
 expect(errors).toEqual([]);
});

import {P3} from '../../src/levels/p3-manifest.js';
import {readFileSync} from 'node:fs';
test('Master inspects all six authored scenes, actual raycast and every reward level',async({page},info)=>{
 test.setTimeout(180000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/p3.html?inspect');
 const canvas=page.locator('canvas');
 await expect(canvas).toHaveAttribute('data-creative','ready',{timeout:30000});
 const before=await page.evaluate(()=>({save:localStorage.getItem('glasslys-save-v2'),metrics:localStorage.getItem('glasslight-p3-metrics-v1')}));
 for(const position of P3){
  await openMenu(page);
  await page.locator('select').selectOption(String(position.id));
  await closeSheets(page);
  await expect(page.getByRole('heading',{name:String(position.title),exact:true})).toBeVisible();
  await expect(canvas).toHaveAttribute('data-creative','ready',{timeout:30000});
  if(position.id==='Q02')await expect(canvas).toHaveAttribute('data-hint-cells','[0,1]');
  if(position.id==='Q05')await expect(canvas).toHaveAttribute('data-hint-cells','[34,50]');
  if(position.id==='Q06')await expect(canvas).toHaveAttribute('data-hint-cells','[]');
  await page.getByRole('button',{name:'Focus view',exact:true}).click();
  // The primary surface fills the viewport; every dock control is a real touch target.
  expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight)).toBe(true);
  for(const b of await page.locator('.dock button').all()){const box=await b.boundingBox();expect(box?.height).toBeGreaterThanOrEqual(44);expect(box?.width).toBeGreaterThanOrEqual(44);}
  await openGrid(page);
  const box=await page.locator('.cell').first().boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);expect(box?.height).toBeGreaterThanOrEqual(44);
  await closeSheets(page);
  expect(Number(await canvas.getAttribute('data-draw-calls'))).toBeLessThanOrEqual(150);
  expect(Number(await canvas.getAttribute('data-triangles'))).toBeLessThanOrEqual(150000);
  await canvas.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath(position.id+'-focus.png'),fullPage:true});
 }
 await openMenu(page);
 await page.locator('select').selectOption('Q05');
 await closeSheets(page);
 if(await page.getByRole('button',{name:'Focus view',exact:true}).count())await page.getByRole('button',{name:'Focus view',exact:true}).click();
 const board=P3.find(p=>p.id==='Q05')!.board;
 const targets=JSON.parse((await canvas.getAttribute('data-hit-targets'))||'[]') as {cell:number;x:number;y:number}[];
 const t=targets.find(t=>!board.given.includes(t.cell)&&t.x>.15&&t.x<.85&&t.y>.15&&t.y<.85);
 expect(t).toBeTruthy();
 const rect=await canvas.boundingBox();expect(rect).toBeTruthy();
 if(!t||!rect)throw Error('No visible editable pane');
 const n=board.n,face=Math.floor(t.cell/(n*n)),row=Math.floor(t.cell%(n*n)/n),col=t.cell%n;
 await page.touchscreen.tap(rect.x+t.x*rect.width,rect.y+t.y*rect.height);
 await openGrid(page);
 await expect(page.getByRole('button',{name:new RegExp('^Face '+(face+1)+', row '+(row+1)+', column '+(col+1)+', region.*light$')})).toBeVisible();
 await closeSheets(page);
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await openMenu(page);
 for(const label of ['Frost material','Light material','Empty material','Live material'])await page.getByRole('button',{name:label,exact:true}).click();
 for(let i=1;i<=5;i++)await page.getByRole('button',{name:'Feedback '+i,exact:true}).click();
 await page.getByRole('button',{name:'World after',exact:true}).click();
 await expect(page.locator('.sites .on')).toHaveCount(6);
 await closeSheets(page);
 await page.screenshot({path:info.outputPath('restored-world.png'),fullPage:true});
 expect(await page.evaluate(()=>({save:localStorage.getItem('glasslys-save-v2'),metrics:localStorage.getItem('glasslight-p3-metrics-v1')}))).toEqual(before);
});
test('actual standalone player and Master HTML load with no network media and no player inspection leakage',async({page})=>{
 test.setTimeout(120000);
 for(const folder of ['dist-p3','dist-p3-master','dist-p3-aac','dist-p3-master-aac']){
  await page.route('**/p3-offline.html',r=>r.fulfill({contentType:'text/html',body:readFileSync(folder+'/p3.html')}));
  const requests:string[]=[];const record=(r:import('@playwright/test').Request)=>{if(/^https?:/.test(r.url())&&!r.url().endsWith('/p3-offline.html')&&!r.url().endsWith('/favicon.ico'))requests.push(r.url());};
  page.on('request',record);
  await page.goto('/p3-offline.html');
  await expect(page.locator('canvas')).toHaveAttribute('data-creative','ready',{timeout:30000});
  await openMenu(page);
  await expect(page.getByText('Master inspection — no player storage or metrics')).toHaveCount(folder.includes('master')?1:0);
  expect(requests).toEqual([]);page.off('request',record);
  await page.unroute('**/p3-offline.html');
 }
});
test('original WebAudio starts real 48-second loops and effect buffers; independent settings and pause',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  const g=window as unknown as {p3AudioStarts:{loop:boolean;duration:number;end:number}[]};
  g.p3AudioStarts=[];
  const original=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(this:AudioBufferSourceNode,...args:Parameters<AudioBufferSourceNode['start']>){
   g.p3AudioStarts.push({loop:this.loop,duration:this.buffer?.duration??0,end:this.loopEnd});return original.apply(this,args);
  };
 });
 await page.goto('/p3.html?inspect');
 const get=()=>page.evaluate(()=>(window as unknown as {p3AudioStarts:{loop:boolean;duration:number;end:number}[]}).p3AudioStarts);
 await openMenu(page);
 await page.getByRole('button',{name:'Audition frost',exact:true}).click();
 await expect.poll(async()=> (await get()).filter(x=>x.loop).length,{timeout:30000}).toBe(2);
 await expect.poll(async()=> (await get()).filter(x=>!x.loop).length,{timeout:30000}).toBeGreaterThan(0);
 for(const s of (await get()).filter(x=>x.loop)){expect(s.duration).toBeGreaterThanOrEqual(47.975);expect(s.end).toBeCloseTo(48,1);}
 await page.getByLabel('Music',{exact:true}).uncheck();
 let count=(await get()).filter(x=>!x.loop).length;
 await page.getByRole('button',{name:'Audition clear',exact:true}).click();
 await expect.poll(async()=> (await get()).filter(x=>!x.loop).length).toBeGreaterThan(count);
 await page.getByLabel('Sound',{exact:true}).uncheck();
 count=(await get()).filter(x=>!x.loop).length;
 await page.getByRole('button',{name:'Audition frost',exact:true}).click();
 await page.waitForTimeout(250);
 expect((await get()).filter(x=>!x.loop).length).toBe(count);
 await page.getByLabel('Music',{exact:true}).check();
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(page.locator('#p3-root')).toHaveAttribute('data-audio','paused');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(page.locator('#p3-root')).toHaveAttribute('data-audio','running',{timeout:10000});
 expect((await get()).filter(x=>x.loop)).toHaveLength(2);
});

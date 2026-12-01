import {test,expect} from '@playwright/test';
import type {Page} from '@playwright/test';
// The DOM grid is the accessibility/precision alternative; it lives in a drawer.
async function grid(page:Page){if(!(await page.locator('.grid-sheet').isVisible()))await page.getByRole('button',{name:'Grid',exact:true}).click();}
async function closeSheet(page:Page){const c=page.locator('.sheet:visible .close');if(await c.count())await c.first().click();}
test('P3 starts directly, persists real progress, and makes next board available',async({page})=>{
 await page.goto('/p3.html');
 await expect(page.getByRole('heading',{name:'First Light'})).toBeVisible();
 await grid(page);
 await page.getByRole('button',{name:/Face 1, row 2, column 1, region/}).click();
 await page.reload();
 await grid(page);
 await expect(page.getByRole('button',{name:/Face 1, row 2, column 1, region.*light$/})).toBeVisible();
 await page.getByRole('button',{name:/Face 1, row 3, column 4, region/}).click();
 await expect(page.getByText('Lantern restored. Its light stays in the street.')).toBeVisible();
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Frosted Glass'})).toBeVisible();
 await expect(page.getByLabel('Restored places').getByText('✓ first window')).toBeVisible();
});
test('P3 inspection does not change player saves or local measurements',async({page})=>{
 await page.goto('/p3.html');
 const before=await page.evaluate(()=>({save:localStorage.getItem('glasslys-save-v2'),metrics:localStorage.getItem('glasslight-p3-metrics-v1')}));
 await page.goto('/p3.html?inspect');
 // Normal pagehide can add a final metric; take the snapshot after navigation.
 const snapshot=await page.evaluate(()=>({save:localStorage.getItem('glasslys-save-v2'),metrics:localStorage.getItem('glasslight-p3-metrics-v1')}));
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.locator('select').selectOption('Q05');
 await closeSheet(page);
 await page.getByRole('button',{name:'Hint 3',exact:true}).click();
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.getByRole('button',{name:'World after'}).click();
 expect(await page.evaluate(()=>({save:localStorage.getItem('glasslys-save-v2'),metrics:localStorage.getItem('glasslight-p3-metrics-v1')}))).toEqual(snapshot);
 expect(before.save).not.toBeNull();
});

import {P3} from '../../src/levels/p3-manifest.js';
test('complete Q01–Q06 with real user input, seam navigation, frost, hints and persistent world',async({page})=>{
 test.setTimeout(120000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/p3.html');
 const positions=P3 as unknown as {id:string;title:string;board:{k:number;n:number;sol:number[];given:number[]}}[];
 for(const p of positions){
  const b=p.board;
  await expect(page.getByRole('heading',{name:p.title,exact:true})).toBeVisible();
  if(p.id==='Q02'){
   await grid(page);await page.locator('.grid-sheet').getByRole('button',{name:/Mark frost/}).click();
   await page.getByRole('button',{name:/Face 1, row 1, column 1, region/}).click();
   await expect(page.getByRole('button',{name:/Face 1, row 1, column 1, region.*frost$/})).toBeVisible();
   await page.locator('.grid-sheet').getByRole('button',{name:'Undo',exact:true}).click();
   await page.locator('.grid-sheet').getByRole('button',{name:/Place light/}).click();
  }
  if(p.id==='Q04'){
   await grid(page);
   const size=await page.locator('.cell').first().boundingBox();
   expect(size?.width).toBeGreaterThanOrEqual(44);
  }
  if(p.id==='Q05'){
   await grid(page);
   await page.locator('.grid-sheet').getByRole('button',{name:'Hint 1',exact:true}).click();
   await page.locator('.grid-sheet').getByRole('button',{name:'Hint 2',exact:true}).click();
   await expect(page.getByRole('status')).not.toBeEmpty();
   await page.locator('.grid-sheet').getByRole('button',{name:'Hint 3',exact:true}).click();
   await expect(page.getByRole('status')).not.toBeEmpty();
  }
  await grid(page);
  for(let face=0;face<b.k;face++){
   if(b.k>1)await page.locator('.grid-sheet').getByRole('button',{name:new RegExp('^Face '+(face+1)+'(?:$| ·| ✓| ◆)')}).click();
   for(let row=0;row<b.n;row++){
    const col=b.sol[face*b.n+row],cell=face*b.n*b.n+row*b.n+col;
    if(b.given.includes(cell))continue;
    await page.getByRole('button',{name:new RegExp('^Face '+(face+1)+', row '+(row+1)+', column '+(col+1)+', region')}).click();
   }
  }
  await expect(page.getByText(p.id==='Q06'?'The Quay is awake.':'Lantern restored. Its light stays in the street.')).toBeVisible();
  if(p.id!=='Q06')await page.getByRole('button',{name:'Continue',exact:true}).click();
 }
 await expect(page.locator('.sites .on')).toHaveCount(6);
 await page.reload();
 await expect(page.locator('.sites .on')).toHaveCount(6);
 await expect(page.getByRole('heading',{name:'The Joined Lantern'})).toBeVisible();
});

test('primary 3D surface: keyboard play, board_ready only after the surface is drawn, no vertical scroll, relation arc in Q05',async({page})=>{
 await page.goto('/p3.html');
 const canvas=page.locator('canvas');
 await expect(canvas).toHaveAttribute('data-creative','ready',{timeout:30000});
 await expect.poll(()=>page.evaluate(()=>Number(document.querySelector('canvas')!.dataset.drawCalls||0))).toBeGreaterThan(0);
 const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('glasslight-p3-metrics-v1')||'[]'));
 const log=Array.isArray(events)?events:(events.events??[]);
 const types=log.map((e:{type?:string;name?:string})=>e.type??e.name);
 expect(types).toContain('board_ready');
 expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await canvas.focus();
 await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
 await page.getByRole('button',{name:'Grid',exact:true}).click();
 await expect(page.locator('.grid-sheet .cell.lit')).not.toHaveCount(0);
 await page.keyboard.press('Escape');
 await page.keyboard.press('u');
 // A touch-sized Mark frost control is always reachable and shows its pressed state.
 await page.getByRole('button',{name:/Mark frost/}).click();
 await expect(page.getByRole('button',{name:/Mark frost/})).toHaveAttribute('aria-pressed','true');
 await page.goto('/p3.html?inspect');
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.locator('select').selectOption('Q05');
 await page.locator('.sheet:visible .close').first().click();
 await expect(canvas).toHaveAttribute('data-relation','1');
 await page.locator('select').count();
 await page.getByRole('button',{name:'Menu',exact:true}).click();
 await page.locator('select').selectOption('Q06');
 await page.locator('.sheet:visible .close').first().click();
 await expect(canvas).toHaveAttribute('data-relation','0');
});

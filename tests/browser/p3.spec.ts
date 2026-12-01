import {test,expect} from '@playwright/test';
test('P3 starts directly, persists real progress, and makes next board available',async({page})=>{
 await page.goto('/p3.html');
 await expect(page.getByRole('heading',{name:'First Light'})).toBeVisible();
 await expect(page.getByRole('button',{name:/Face 1, row 2, column 1, region/})).toBeVisible();
 await page.getByRole('button',{name:/Face 1, row 2, column 1, region/}).click();
 await page.reload();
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
 await page.locator('select').selectOption('Q05');
 await page.getByRole('button',{name:'Hint 3',exact:true}).click();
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
   await page.getByRole('button',{name:'Mark frost',exact:true}).click();
   await page.getByRole('button',{name:/Face 1, row 1, column 1, region/}).click();
   await expect(page.getByRole('button',{name:/Face 1, row 1, column 1, region.*frost$/})).toBeVisible();
   await page.getByRole('button',{name:'Undo',exact:true}).click();
   await page.getByRole('button',{name:'Place light',exact:true}).click();
  }
  if(p.id==='Q04'){
   await page.getByRole('button',{name:'Focus view',exact:true}).click();
   const size=await page.locator('.cell').first().boundingBox();
   expect(size?.width).toBeGreaterThanOrEqual(44);
  }
  if(p.id==='Q05'){
   await page.getByRole('button',{name:'Hint 1',exact:true}).click();
   await page.getByRole('button',{name:'Hint 2',exact:true}).click();
   await expect(page.getByRole('status')).not.toBeEmpty();
   await page.getByRole('button',{name:'Hint 3',exact:true}).click();
   await expect(page.getByRole('status')).not.toBeEmpty();
  }
  for(let face=0;face<b.k;face++){
   if(b.k>1)await page.getByRole('button',{name:new RegExp('^Face '+(face+1)+'(?:$| ·| ✓)')}).click();
   for(let row=0;row<b.n;row++){
    const col=b.sol[face*b.n+row],cell=face*b.n*b.n+row*b.n+col;
    if(b.given.includes(cell))continue;
    await page.getByRole('button',{name:new RegExp('^Face '+(face+1)+', row '+(row+1)+', column '+(col+1)+', region')}).click();
   }
  }
  await expect(page.getByText('Lantern restored. Its light stays in the street.')).toBeVisible();
  if(p.id!=='Q06')await page.getByRole('button',{name:'Continue',exact:true}).click();
 }
 await expect(page.locator('.sites .on')).toHaveCount(6);
 await page.reload();
 await expect(page.locator('.sites .on')).toHaveCount(6);
 await expect(page.getByRole('heading',{name:'The Joined Lantern'})).toBeVisible();
});

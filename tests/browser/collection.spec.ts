import {test,expect} from '@playwright/test';
test('live cosmetic preview, cancellation, purchase, equip and reload on mobile',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?test');
 await page.locator('#tabColl').click();
 const get=()=>page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('glasslys-save-v2')!).data));
 const before=await get();
 await page.locator('[data-item="frame-seaglass"]').click();
 await expect(page.locator('#cosmeticPreview')).toBeVisible();
 await expect(page.locator('[data-preview-accept]')).toBeDisabled();
 await page.locator('[data-preview-turn]').click();
 await page.locator('[data-preview-close]').click();
 const after=await get();
 expect(after.collection.bought).toEqual(before.collection.bought);
 expect(after.collection.equipped).toEqual(before.collection.equipped);
 expect(after.saves).toEqual(before.saves);
 expect(after.done).toEqual(before.done);
 await page.evaluate(()=>(window as any).__t.give(60));
 await page.locator('#tabPath').click();await page.locator('#tabColl').click();
 for(const id of ['frame-seaglass','glass-satin','flame-tide','backdrop-mist']){
  await page.locator('[data-item="'+id+'"]').click();
  await expect(page.locator('[data-preview-accept]')).toBeEnabled();
  await page.locator('[data-preview-accept]').click();
  await expect(page.locator('#cosmeticPreview')).toBeHidden();
  await expect(page.locator('[data-item="'+id+'"]')).toHaveClass(/\bon\b/);
 }
 const purchased=await get();
 expect(purchased.city.wallet.shards).toBe(12);
 await page.reload();await page.locator('#tabColl').click();
 for(const id of ['frame-seaglass','glass-satin','flame-tide','backdrop-mist'])await expect(page.locator('[data-item="'+id+'"]')).toHaveClass(/\bon\b/);
 await page.locator('[data-item="frame-chapter"]').click();await page.locator('[data-preview-accept]').click();
 expect((await get()).city.wallet.shards).toBe(12);
 await page.locator('#tabPath').click();await page.locator('#bContinue').click();
 await expect(page.locator('#bBack')).toBeVisible();
 expect(errors).toEqual([]);
});

test('first cosmetic earned by solving real early boards, then persisted and equipped',async({page})=>{
 await page.addInitScript(()=>{if(!localStorage.getItem('glasslys-save-v2'))localStorage.setItem('glasslys-lanterns-v1',JSON.stringify({unlocked:1,cv:4,hints:3,sound:false,music:false,intro:true,seenHow:true,seen:{corners:true,wrap:true,crystal:true,pair:true,prism:true,stars:true,turn:true,frames:true},daily:{},openCh:null,saves:{},done:{}}))});
 await page.goto('/?test');
 for(let i=0;i<2;i++){
   await page.locator('#bContinue').click();
   await expect(page.locator('#bBack')).toBeVisible();
   await page.evaluate(()=>{const t=(window as any).__t;for(const c of t.sol())if(t.state().cells[c]!==3)t.tap(c)});
   await expect(page.locator('#wCollection')).toBeVisible({timeout:15000});
   await page.locator('#wCollection').click();
 }
 const get=()=>page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('glasslys-save-v2')!).data));
 const earned=await get();expect(earned.city.wallet.shards).toBeGreaterThanOrEqual(12);
 expect(Object.keys(earned.done)).toEqual(['l001','l002']);
 await page.locator('[data-item="glass-satin"]').click();
 await expect(page.locator('[data-preview-accept]')).toBeEnabled();
 await page.locator('[data-preview-close]').click();
 expect((await get()).city.wallet.shards).toBe(earned.city.wallet.shards);
 await page.locator('[data-item="glass-satin"]').click();await page.locator('[data-preview-accept]').click();
 expect((await get()).city.wallet.shards).toBe(earned.city.wallet.shards-12);
 await page.reload();await page.locator('#tabColl').click();
 await expect(page.locator('[data-item="glass-satin"]')).toHaveClass(/\bon\b/);
 expect((await get()).done).toEqual(earned.done);
});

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
 await expect(page.locator('#game')).toBeVisible();
 expect(errors).toEqual([]);
});

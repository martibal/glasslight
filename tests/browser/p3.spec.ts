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
 expect(snapshot.save).toEqual(before.save);
});

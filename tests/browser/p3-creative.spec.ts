import {test,expect} from '@playwright/test';
test('creative package actually loads in the shared scene at mobile sizes',async({page})=>{
 test.setTimeout(120000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const width of [360,390,430]){
  await page.setViewportSize({width,height:width===360?800:width===390?844:932});
  await page.goto('/p3.html?inspect');
  await expect(page.locator('canvas')).toHaveAttribute('data-creative','ready',{timeout:30000});
  await expect(page.locator('canvas')).toHaveAttribute('data-models','2');
  await page.locator('select').selectOption('Q05');
  await expect(page.locator('.seam-column')).toHaveCount(2);
  await expect(page.getByRole('button',{name:/Right face 3, row 1/})).toHaveClass(/hinted/);
  await page.getByRole('button',{name:'Hint 3',exact:true}).click();
  await page.getByRole('button',{name:'World after'}).click();
  await expect(page.locator('.sites .on')).toHaveCount(6);
  await page.getByLabel('Motion',{exact:true}).uncheck();
  await page.getByLabel('Sound',{exact:true}).uncheck();
  await page.getByLabel('Music',{exact:true}).uncheck();
  await page.getByLabel('Haptics',{exact:true}).uncheck();
  expect(await page.locator('canvas').evaluate(c=>c.getBoundingClientRect().width)).toBeGreaterThan(250);
 }
 expect(errors).toEqual([]);
});

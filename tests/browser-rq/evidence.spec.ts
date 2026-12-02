import {test} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {boot, choose, solveWithHints} from './helpers';

// Screenshot evidence for the playtest package (written only when RQ_EVIDENCE_DIR is set).
const DIR = process.env.RQ_EVIDENCE_DIR;
test.skip(!DIR, 'set RQ_EVIDENCE_DIR to collect screenshots');
for (const id of ['X01-02', 'X02-02', 'X03-02', 'X04-02', 'X05-02', 'X06-02']) {
  test(`evidence ${id}`, async ({page}) => {
    test.setTimeout(300000);
    mkdirSync(DIR!, {recursive: true});
    await boot(page);
    await page.screenshot({path: `${DIR}/home.png`});
    await page.locator(`[data-task="${id}"]`).click();
    await page.waitForTimeout(500); await page.screenshot({path: `${DIR}/${id}-intro.png`});
    await page.locator('#rqGo').click(); await page.waitForTimeout(1200);
    await page.screenshot({path: `${DIR}/${id}-1-start.png`});
    for (let l = 0; l < 3; l++) await page.locator('#hint').click();
    await page.waitForTimeout(700); await page.screenshot({path: `${DIR}/${id}-2-hint3.png`});
    await solveWithHints(page, id.slice(0, 3));
    await page.waitForTimeout(600); await page.screenshot({path: `${DIR}/${id}-3-solved.png`});
    await page.waitForTimeout(2800); await page.screenshot({path: `${DIR}/${id}-4-win.png`});
  });
}

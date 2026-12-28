import { expect, test, type Page } from '@playwright/test';

// T2.10–T2.12: the 65 two-light boards with a new puzzle under an old key. A save from before
// moves over once: the old medal goes to history and no longer counts as stars, chapters that
// were open stay open, lumen is untouched, the started attempt is cleared, other boards are left
// alone. The new puzzle then pays like a new board, once. An old backup imports the same way, and
// a daily paid after midnight (fase 1) passes the backup check.
test.use({ locale: 'nb-NO' });

const js = <T>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;

test('a save from before moves the 65 boards over once, and the new puzzles pay', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glBoardId==='function'&&typeof GLP36Backup!=='undefined'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);

  const r = await js<any>(
    page,
    `const G=G13,rev=[...glBoardRev3()];
     const k=rev.find(x=>G.at.get(x));const other=G.D.chapters.find(c=>c.family===0&&c.chapter===1).keys[0];
     // an old save: the old puzzle solved with gold and paid, an unrelated board too, an attempt in progress
     const v=JSON.parse(JSON.stringify(save35));const e=v.g13;e.boardRevision=2;
     const pay=(id,key,n)=>{G.book(e,id,n,'board','normal');e.results[id]={amount:n,day:e.lastDay,doubled:false};};
     pay('board:'+k+':3',k,G.reward(k,3,'normal'));e.ranks[k]=3;e.played[k]=true;
     pay('board:'+other+':3',other,G.reward(other,3,'normal'));e.ranks[other]=3;
     const clean=JSON.parse(JSON.stringify(v));
     const att=JSON.parse(JSON.stringify(Object.values(v.attempts)[0]));v.attempts[k]=att;
     const openBefore=G.D.chapters.filter(c=>G.open(e,c)).map(c=>c.family+':'+c.chapter);
     const balance=e.balance;
     const once=validSave35(v),twice=validSave35(once);
     const o=once.g13,rank=o.ranks[k]??null,balanceAfter=o.balance;
     const F=['ranks','retired3','unlocked','tx','balance','played','modeAttempts','boardRevision'],pick=x=>JSON.stringify([F.map(f=>x.g13[f]),x.attempts]),same=pick(twice)===pick(once);
     const openAfter=G.D.chapters.filter(c=>G.open(o,c)).map(c=>c.family+':'+c.chapter);
     // the backup check reads the same old record
     let imported='ok';try{GLP36Backup.parse(GLP36Storage.encode(JSON.stringify(clean),7),GLP36Storage.decode,validSave35,glP36BoardFor)}catch(x){imported=String(x.message||x)}
     // the new puzzle pays as a new board, once
     const n1=G.settle(o,k,3,'normal',o.lastDay).earned,n2=G.settle(o,k,3,'normal',o.lastDay).earned;
     return {k,rank,retired:o.retired3?.[k]??null,other:o.ranks[other],balance:balanceAfter,before:balance,
       attempt:k in once.attempts,rev:o.boardRevision,same,openBefore,openAfter,imported,
       n1,n2,paidNew:o.tx.some(t=>t.id==='board:'+k+'@2:3'),paidOld:o.tx.some(t=>t.id==='board:'+k+':3')};`
  );
  expect(r.rank).toBeNull();
  expect(r.retired).toBe(3);
  expect(r.other).toBe(3);
  expect(r.balance).toBe(r.before);
  expect(r.attempt).toBe(false);
  expect(r.rev).toBe(7);
  expect(r.same).toBe(true);
  for (const c of r.openBefore) expect(r.openAfter, 'chapter ' + c + ' stays open').toContain(c);
  expect(r.imported).toBe('ok');
  expect(r.n1).toBeGreaterThan(0);
  expect(r.n2).toBe(0);
  expect(r.paidNew).toBe(true);
  expect(r.paidOld).toBe(true);

  // a daily paid after midnight passes the backup check
  const late = await js<string>(
    page,
    `const v=JSON.parse(JSON.stringify(save35)),e=v.g13;e.lastDay='2026-12-22';
     const k=d=>GL27_DATA.daily[((G13.dayNumber(d)-G13.dayNumber('2026-12-08'))%GL27_DATA.daily.length+GL27_DATA.daily.length)%GL27_DATA.daily.length];
     G13.dayState(e,'2026-12-23');G13.settle(e,k('2026-12-22'),3,'daily','2026-12-22');
     try{GLP36Backup.parse(GLP36Storage.encode(JSON.stringify(v),9),GLP36Storage.decode,validSave35,glP36BoardFor);return 'ok'}catch(x){return String(x.message||x)}`
  );
  expect(late).toBe('ok');
  expect(errors).toEqual([]);
});

// Fase 4: the two boards replaced for B3 (Kube To lys 6:10 and one Dagens To lys board) move over
// the same way, from a save of revision 3, and their new puzzles pay under <key>@3.
test('a save of revision 3 moves the two fase 4 boards over once, and the new puzzles pay', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glBoardRev4==='function'&&typeof GLP36Backup!=='undefined'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const r = await js<any>(
    page,
    `const G=G13,rev=[...glBoardRev4()],k=rev.find(x=>G.at.get(x)),other=G.D.chapters.find(c=>c.family===0&&c.chapter===1).keys[0];
     const v=JSON.parse(JSON.stringify(save35));const e=v.g13;e.boardRevision=3;
     const pay=(id,n)=>{G.book(e,id,n,'board','normal');e.results[id]={amount:n,day:e.lastDay,doubled:false};};
     pay('board:'+k+':3',G.reward(k,3,'normal'));e.ranks[k]=3;e.played[k]=true;
     pay('board:'+other+':3',G.reward(other,3,'normal'));e.ranks[other]=3;
     const clean=JSON.parse(JSON.stringify(v));
     v.attempts[k]=JSON.parse(JSON.stringify(Object.values(v.attempts)[0]));
     const openBefore=G.D.chapters.filter(c=>G.open(e,c)).map(c=>c.family+':'+c.chapter),balance=e.balance;
     const once=validSave35(v),twice=validSave35(once),o=once.g13;
     const F=['ranks','retired4','unlocked','tx','balance','played','modeAttempts','boardRevision'],pick=x=>JSON.stringify([F.map(f=>x.g13[f]),x.attempts]);
     const openAfter=G.D.chapters.filter(c=>G.open(o,c)).map(c=>c.family+':'+c.chapter);
     let imported='ok';try{GLP36Backup.parse(GLP36Storage.encode(JSON.stringify(clean),7),GLP36Storage.decode,validSave35,glP36BoardFor)}catch(x){imported=String(x.message||x)}
     const rank=o.ranks[k]??null,retired=o.retired4?.[k]??null,balanceAfter=o.balance,same=pick(twice)===pick(once);
     const n1=G.settle(o,k,3,'normal',o.lastDay).earned,n2=G.settle(o,k,3,'normal',o.lastDay).earned;
     return {rev,k,rank,retired,other:o.ranks[other],balance:balanceAfter,before:balance,
       attempt:k in once.attempts,revision:o.boardRevision,same,openBefore,openAfter,imported,n1,n2,
       id:glBoardId(k),paidNew:o.tx.some(t=>t.id==='board:'+k+'@3:3'),paidOld:o.tx.some(t=>t.id==='board:'+k+':3')};`
  );
  expect(r.rev).toEqual(['R4k2_cube_4_621f2318eb957fd2', 'R4daily2_classic_10_a1c6d4d0243395c8']);
  expect(r.k).toBe('R4k2_cube_4_621f2318eb957fd2');
  expect(r.id).toBe(r.k + '@3');
  expect(r.rank).toBeNull();
  expect(r.retired).toBe(3);
  expect(r.other).toBe(3);
  expect(r.balance).toBe(r.before);
  expect(r.attempt).toBe(false);
  expect(r.revision).toBe(7);
  expect(r.same).toBe(true);
  for (const c of r.openBefore) expect(r.openAfter, 'chapter ' + c + ' stays open').toContain(c);
  expect(r.imported).toBe('ok');
  expect(r.n1).toBeGreaterThan(0);
  expect(r.n2).toBe(0);
  expect(r.paidNew).toBe(true);
  expect(r.paidOld).toBe(true);
  expect(errors).toEqual([]);
});

// Fase 4: bank41_sphere_012 (Dagens) was the same puzzle as bank41_sphere_002 turned round. It has a
// new layout, id @3, and a save of revision 4 moves it over the same way (revision 5).
test('a save of revision 4 moves the replaced sphere over once', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glBoardRev5==='function'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const r = await js<any>(
    page,
    `const G=G13,k='bank41_sphere_012';
     const v=JSON.parse(JSON.stringify(save35));const e=v.g13;e.boardRevision=4;
     G.book(e,'board:'+k+':3',G.reward(k,3,'normal'),'board','normal');e.results['board:'+k+':3']={amount:1,day:e.lastDay,doubled:false};e.ranks[k]=3;
     const balance=e.balance,once=validSave35(v),o=once.g13;
     return {rev:[...glBoardRev5()],id:glBoardId(k),rank:o.ranks[k]??null,retired:o.retired5?.[k]??null,revision:o.boardRevision,balance:o.balance,before:balance};`
  );
  expect(r.rev).toEqual(['bank41_sphere_012']);
  expect(r.id).toBe('bank41_sphere_012@3');
  expect(r.rank).toBeNull();
  expect(r.retired).toBe(3);
  expect(r.revision).toBe(7);
  expect(r.balance).toBe(r.before);
  expect(errors).toEqual([]);
});

// Fase 4: 16 boards that repeated a solution pattern too often in their chapter have new layouts,
// id @4 (some were @2 already), and a save of revision 5 moves them over (revision 6).
test('a save of revision 5 moves the 16 pattern boards over once', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glBoardRev6==='function'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const r = await js<any>(
    page,
    `const G=G13,rev=[...glBoardRev6()],k='bank43_shaped_015',two='R4k2_cyl_7_f8f79ce7ce42d5d4';
     const v=JSON.parse(JSON.stringify(save35));const e=v.g13;e.boardRevision=5;
     G.book(e,'board:'+k+':3',G.reward(k,3,'normal'),'board','normal');e.results['board:'+k+':3']={amount:1,day:e.lastDay,doubled:false};e.ranks[k]=3;
     const balance=e.balance,once=validSave35(v),o=once.g13,rank=o.ranks[k]??null,retired=o.retired6?.[k]??null,after=o.balance;
     const n1=G.settle(o,k,3,'normal',o.lastDay).earned;
     return {n:rev.length,id:glBoardId(k),two:glBoardId(two),rank,retired,revision:o.boardRevision,balance:after,before:balance,n1,
       paid:o.tx.some(t=>t.id==='board:'+k+'@4:3')};`
  );
  expect(r.n).toBe(16);
  expect(r.id).toBe('bank43_shaped_015@4');
  expect(r.two).toBe('R4k2_cyl_7_f8f79ce7ce42d5d4@4');
  expect(r.rank).toBeNull();
  expect(r.retired).toBe(3);
  expect(r.revision).toBe(7);
  expect(r.balance).toBe(r.before);
  expect(r.n1).toBeGreaterThan(0);
  expect(r.paid).toBe(true);
  expect(errors).toEqual([]);
});

// Fase 5B: one-light boards replaced for difficulty model v1 (revision 7, id @5). Boards also moved
// between chapters; which chapters were open is worked out with the chapters as they were.
test('a save of revision 6 moves the fase 5B boards over once and keeps open chapters open', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glBoardRev7==='function'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const r = await js<any>(
    page,
    `const G=G13,k="A2_bank41_shaped_008";
     const v=JSON.parse(JSON.stringify(save35));const e=v.g13;e.boardRevision=6;
     G.book(e,'board:'+k+':3',G.reward(k,3,'normal'),'board','normal');e.results['board:'+k+':3']={amount:1,day:e.lastDay,doubled:false};e.ranks[k]=3;
     const balance=e.balance,once=validSave35(v),o=once.g13,rank=o.ranks[k]??null,retired=o.retired7?.[k]??null,after=o.balance;
     const twice=validSave35(once);
     return {n:glBoardRev7().size,id:glBoardId(k),rank,retired,revision:o.boardRevision,balance:after,before:balance,same:JSON.stringify(twice.g13.unlocked)===JSON.stringify(o.unlocked)};`
  );
  expect(r.n).toBe(18);
  expect(r.id).toBe('A2_bank41_shaped_008' + '@5');
  expect(r.rank).toBeNull();
  expect(r.retired).toBe(3);
  expect(r.revision).toBe(7);
  expect(r.balance).toBe(r.before);
  expect(r.same).toBe(true);
  expect(errors).toEqual([]);
});

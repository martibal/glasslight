import { expect, test } from '@playwright/test';

test('open lantern reuses the back walls and updates light without touching exterior', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => { if (msg.type() === 'error' && /shader error/i.test(msg.text())) errors.push(msg.text()); });
  await page.goto('./');
  await page.waitForFunction(() => !!(window as any).GLBuild);
  const state = await page.evaluate(() => new Function(`
    const entry=Object.entries(LANTERN_LIBRARY).find(([k,v])=>PATH26.includes(k)&&!v.solid&&!v.shared&&!v.linked&&v.faces.length===4);
    if(!entry)throw Error('no lantern');
    if(!switchBoard(entry[0]))throw Error('lantern switch failed');
    const f=lantern.faces[0], back=f.root.children.find(q=>q.userData.a6Back);
    const attribute=back.geometry.getAttribute('glPanelGlow');
    if(!attribute)throw Error('missing combined interior');
    back.geometry.computeBoundingBox();
    const depth=back.geometry.boundingBox.max.z-back.geometry.boundingBox.min.z;
    const hasFacets=Array.from(back.geometry.getAttribute('normal').array).some((n,i)=>i%3!==2&&Math.abs(n)>.1);
    const before=attribute.version;
    const noLight=Array.from(attribute.array).every(x=>x===0);
    // Use the same restore path as saved games, ensuring the selection is valid.
    restore([f.board.solution[0]]);
    syncLanternCoreVisuals();
    const changed=Array.from(attribute.array).some(x=>x>0);
    const after=attribute.version; syncLanternCoreVisuals();
    const idle=attribute.version===after;
    for(const face of lantern.faces)face.root.children.find(q=>q.userData.a6Back).visible=true; renderer.compile(scene,cam);
    const fullIds=f.board.solutionIds || f.board.solution.map((c,r)=>r*f.board.n+c);
    restore(fullIds);syncLanternCoreVisuals();
    // All glass panels on a completed side now emit (the first six vertices are the dark seams).
    const completeGlow=Array.from(attribute.array.slice(18)).every(x=>x>0);
    const unlitFace=lantern.faces[1].root.children.find(q=>q.userData.a6Back).geometry.getAttribute('glPanelGlow');
    restore([]);syncLanternCoreVisuals();
    const reversed=Array.from(attribute.array).every(x=>x===0)&&Array.from(unlitFace.array).every(x=>x===0);
    const faceCount=lantern.faces.every(face=>face.root.children.filter(q=>q.userData.a6Back).length===1);
    const floor=lantern.a6.children.find(q=>q.material?.color?.getHexString()==='0c141f');
    return {depth:depth>.25,hasFacets,noLight,changed,idle,completeGlow,reversed,faceCount,floor:!!floor,version:after>before,knob:lantern.a6.userData.p5Knob.visible};
  `)());
  expect(state).toEqual({depth:true,hasFacets:true,noLight:true,changed:true,idle:true,completeGlow:true,reversed:true,faceCount:true,floor:true,version:true,knob:false});
  expect(errors).toEqual([]);
});

from pathlib import Path
import json, time
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parents[1]; P=R/'preview'; results=[]; errors=[]
solutions=[[2,0,3,1],[1,3,0,2],[1,3,0,2],[2,0,4,1,3,1,4,2,0,3,4,1,3,0,2],[1,4,2,0,3,2,4,1,3,0,1,4,2,0,3],[1,4,2,0,3,4,1,3,0,2,1,4,2,0,3]]
B=json.loads((R/'source/boards.json').read_text());url='http://localhost:8765/Glasslight_P3.html'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 for w,h in [(360,800),(390,844),(430,932)]:
  page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=True,is_mobile=True);page.on('pageerror',lambda e: errors.append(str(e)));page.set_content((P/'Glasslight_P3.html').read_text(),wait_until='load');page.wait_for_timeout(180);page.screenshot(path=str(P/f'Q01_{w}x{h}.png'));cell=page.locator('#grid .cell').first.bounding_box();grid=page.locator('#grid').bounding_box();dock=page.locator('#dock, .dock').bounding_box();results.append({'viewport':[w,h],'Q01_cell':cell,'grid_bottom':grid['y']+grid['height'],'dock_top':dock['y']});
  page.locator('#settings').click();page.get_by_role('checkbox',name='Grayscale inspection').check();page.get_by_role('button',name='Q05',exact=True).click();page.wait_for_timeout(200);page.screenshot(path=str(P/f'Q05_gray_{w}x{h}.png'));cell=page.locator('#grid .cell').first.bounding_box();grid=page.locator('#grid').bounding_box();dock=page.locator('.dock').bounding_box();results[-1].update(Q05_cell=cell,Q05_grid_bottom=grid['y']+grid['height'],Q05_dock_top=dock['y']);page.close()
 page=browser.new_page(viewport={'width':390,'height':844});page.on('pageerror',lambda e:errors.append(str(e)));page.set_content((P/'Glasslight_P3.html').read_text(),wait_until='load');page.locator('#settings').click();page.locator('#music').uncheck();page.locator('#sound').uncheck();page.locator('#haptics').uncheck();page.locator('#reduced').check();page.locator('#close').click();
 # verify frost, undo, false light -> conflict, no permanent change
 page.locator('#frost').click();page.locator('#grid [data-cell="0"]').click();assert page.locator('#grid [data-cell="0"]').evaluate("e=>e.classList.contains('frost')");page.locator('#undo').click();assert not page.locator('#grid [data-cell="0"]').evaluate("e=>e.classList.contains('frost')");page.locator('#light').click();page.locator('#grid [data-cell="0"]').click();assert page.locator('#grid .bad').count()>0;assert page.locator('.change.on').count()==0;page.locator('#undo').click();results.append({'frost_undo_conflict':'PASS'});
 for q,b in enumerate(B):
  n=b['n'];
  if q==4:
   assert page.locator('[data-cell="34"].hintmark').count()==1;assert page.locator('[data-cell="50"].hintmark').count()==1;page.screenshot(path=str(P/'Q05_seam_color.png'))
   page.locator('#hint').click();page.locator('#hint').click();page.locator('#hint').click();assert page.locator('[data-cell="50"].actionmark').count()==1
  if q==5:assert page.locator('.hintmark').count()==0
  for row,col in enumerate(solutions[q]):
   i=row*n+col
   if i in b['given']:continue
   f=i//(n*n)
   if b['k']>1:page.get_by_role('button',name='Face '+chr(65+f),exact=True).click()
   page.locator(f'#grid [data-cell="{i}"]').click()
  assert page.locator('#continue').is_visible(),q
  assert page.locator('.change.on').count()==q+1
  if q==0:
   assert page.locator('#continue').is_visible();assert page.locator('.change.on').count()==1
  results.append({'position':b['id'],'valid_completion_and_world':'PASS','next_visible':page.locator('#continue').is_visible()})
  page.locator('#continue').click()
 page.wait_for_timeout(800);page.screenshot(path=str(P/'restored_street.png'));assert page.locator('#landmark').is_visible();page.locator('#settings').click();page.get_by_role('button',name='Q01',exact=True).click();assert page.locator('.change.on').count()==0;page.locator('#settings').click();page.locator('#exitinspect').click();assert page.locator('.change.on').count()==6;results.append({'inspection_isolated':'PASS','landmark':'PASS','reload':'NOT RUN — navigation blocked by browser policy'});browser.close()
(R/'docs/browser-results.json').write_text(json.dumps({'results':results,'pageErrors':errors},indent=2));print(json.dumps({'results':results,'pageErrors':errors},indent=2));assert not errors

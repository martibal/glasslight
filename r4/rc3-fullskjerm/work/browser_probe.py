from playwright.sync_api import sync_playwright
from pathlib import Path
import json
P=Path(__file__).resolve().parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 try:
  page=b.new_page(viewport={'width':360,'height':780},device_scale_factor=1,has_touch=True,is_mobile=True)
  errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append('console: '+m.text) if m.type=='error' else None)
  page.goto((P/'release/Glasslight_R4_RC3_Fullskjerm_test.html').as_uri(),wait_until='domcontentloaded',timeout=30000)
  page.wait_for_function("typeof ready35!=='undefined' && ready35 && screen35==='home'",timeout=10000)
  print('BROWSER_READY',page.evaluate('JSON.stringify({ready35,screen35})'),errs,flush=True)
  page.screenshot(path=str(P/'browser_home.png'))
 finally:b.close()

from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
p=Path(__file__).resolve().parent
h=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(p/'cap/www')));Thread(target=h.serve_forever,daemon=True).start()
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'],timeout=8000)
 try:
  pg=b.new_page(viewport={'width':360,'height':780},is_mobile=True,has_touch=True);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.goto(f'http://127.0.0.1:{h.server_port}/index.html',wait_until='load',timeout=12000)
  pg.locator('#atelier54').tap(timeout=4000)
  pg.locator('#browseContent35 button.customTile115').filter(has_text='Utseende').tap(timeout=4000)
  pg.locator('#browseTitle35').filter(has_text='Utseende').wait_for(timeout=4000)
  assert not errs,errs
  pg.screenshot(path=str(p/'appearance_360.png'));print('PASS real browser appearance route')
 finally:b.close();h.shutdown()

"""Parser-order DOM fixture: HTMLParser emits markup and script steps, actual source bytes executed in Node."""
import sys,re,json
from pathlib import Path
from html.parser import HTMLParser
source=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
class P(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.events=[];self.i=0;self.raw=None;self.attrs=None;self.buf=[]
 def handle_starttag(self,t,a):
  self.events.append(['start',t,dict(a)]); 
  if t in ('script','style'):self.raw=t;self.attrs=dict(a);self.buf=[]
 def handle_endtag(self,t):
  if self.raw==t:
   text=''.join(self.buf);a=self.attrs
   if t=='script':
    if a.get('type')=='application/json':self.events.append(['text',text]);
    else:
     if 'src' in a:
      f=(source.parent/a['src']).resolve();assert f.is_relative_to(source.parent.resolve());assert f.is_file();code=f.read_bytes();label=a['src']
     else:code=text.encode();label=a.get('id') or f'inline-{self.i}'
     assert not any(k in a for k in ('async','defer')) and a.get('type','')!='module';name=f'{self.i:03}.js';(out/name).write_bytes(code);self.events.append(['script',name,label]);self.i+=1
   self.raw=None;self.buf=[]
  self.events.append(['end',t])
 def handle_data(self,d):
  if self.raw:self.buf.append(d)
  elif d.strip():self.events.append(['text',d])
 def handle_startendtag(self,t,a):self.handle_starttag(t,a);self.handle_endtag(t)
p=P();p.feed(source.read_text());(out/'events.json').write_text(json.dumps(p.events,ensure_ascii=False));print(source.name,p.i,'executable scripts',len(p.events),'DOM events')

#!/usr/bin/env python3
"""Lossless deterministic web pack. No image/audio decoding or font extraction.
Keep parser-ordered classic scripts and data assignments synchronous; retain DOM JSON and fonts.
Use verify_web.py --source RC1.html to prove full byte-exact reconstruction.
"""
from pathlib import Path
import re,json,hashlib,csv,sys,argparse,shutil
P=Path(__file__).resolve().parents[1]
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return p.read_bytes().decode('utf-8')
def write(p,s):p.write_bytes(s.encode('utf-8'))
TAG=re.compile(r'<(script|style)\b([^>]*)>(.*?)</\1>',re.S|re.I)
ICON='<link rel="icon" href="favicon.ico" type="image/x-icon">'
NAMES=('HINT_MODELS32','DREAM98','MUSIC107')
def pack(source,root):
 s=read(source);w=root/'www';assert not w.exists(),'Use fresh output root';(w/'assets').mkdir(parents=True)
 records=[];entries=[]
 def store(name,content,mime):
  path='assets/'+name;b=content.encode('utf-8');assert len(b)<50_000_000,(path,len(b));assert not (w/path).exists();(w/path).write_bytes(b);return path
 def sub(m):
  tag,attrs,body=m.groups();i=len(entries)
  if (tag=='script' and 'application/json' in attrs) or (tag=='style' and 'id="gl12Fonts"' in attrs):return m[0]
  assert 'src=' not in attrs and 'type="module"' not in attrs
  entry={'tag':tag,'attrs':attrs,'sha256':sha(body.encode()),'data':[]}
  if tag=='script':
   if len(body.encode())>=50_000_000:
    for name in NAMES:
     anchor='const '+name+'=';assert body.count(anchor)==1;start=body.index(anchor)+len(anchor);_,end=json.JSONDecoder().raw_decode(body,start);assert body[end]==';',(name,body[end:end+20]);literal=body[start:end];var='GLRC1Data_'+name;assert var not in body
     p=store(f'data-{name}.js',f'const {var}={literal};\n','application/javascript');entry['data'].append({'name':name,'path':p,'variable':var,'sha256':sha(literal.encode())});body=body[:start]+var+body[end:]
   p=store(f'script-{i:03d}.js',body,'application/javascript');entry['path']=p
   rendered=''.join('<script src="'+d['path']+'"></script>' for d in entry['data'])+'<script'+attrs+' src="'+p+'"></script>'
  else:
   p=store(f'style-{i:03d}.css',body,'text/css');entry['path']=p;rendered='<link'+attrs+' rel="stylesheet" href="'+p+'">'
  entry['rendered']=rendered;entries.append(entry);return rendered
 h=TAG.sub(sub,s);assert h.count('<head>')==1 and ICON not in h;h=h.replace('<head>','<head>'+ICON,1);write(w/'index.html',h);shutil.copyfile(P/'scripts/rc1_favicon.ico',w/'favicon.ico')
 for f in sorted(w.rglob('*')):
  if f.is_file():
   b=f.read_bytes();assert len(b)<50_000_000;mime={'.js':'application/javascript','.css':'text/css','.html':'text/html','.ico':'image/x-icon'}[f.suffix];records.append([mime,f.relative_to(w).as_posix(),len(b),sha(b),sha(b)])
 with (root/'asset_manifest.csv').open('w',newline='') as f:
  wr=csv.writer(f);wr.writerow(['source_mime','path','bytes','sha256','source_sha256']);wr.writerows(records)
 meta={'source_sha256':sha(source.read_bytes()),'source_bytes':source.stat().st_size,'entries':entries,'index_sha256':sha((w/'index.html').read_bytes()),'retained':['glP34Resources','gl12Fonts'],'favicon_sha256':sha((w/'favicon.ico').read_bytes())}
 write(root/'roundtrip.json',json.dumps(meta,indent=2,ensure_ascii=False)+'\n')
 with (root/'files_over_5MB.csv').open('w',newline='') as f:
  wr=csv.writer(f);wr.writerow(['path','bytes']);wr.writerows((r[1],r[2]) for r in records if r[2]>5_000_000)
 print(f'PACK {len(records)} resources; {sum(r[2] for r in records)} bytes; max {max(r[2] for r in records)} bytes')
def reconstruct(root):
 w=root/'www';meta=json.loads(read(root/'roundtrip.json'));h=read(w/'index.html');assert sha(h.encode())==meta['index_sha256'];assert h.count(ICON)==1;h=h.replace(ICON,'',1)
 for e in meta['entries']:
  assert h.count(e['rendered'])==1,e['path'];b=read(w/e['path'])
  for d in e['data']:
   text=read(w/d['path']);start='const '+d['variable']+'=';assert text.startswith(start) and text.endswith(';\n');literal=text[len(start):-2];assert sha(literal.encode())==d['sha256'];assert b.count('const '+d['name']+'='+d['variable']+';')==1;b=b.replace('const '+d['name']+'='+d['variable']+';','const '+d['name']+'='+literal+';',1)
  assert sha(b.encode())==e['sha256'],e['path'];h=h.replace(e['rendered'],'<'+e['tag']+e['attrs']+'>'+b+'</'+e['tag']+'>',1)
 b=h.encode();assert len(b)==meta['source_bytes'] and sha(b)==meta['source_sha256'];return b
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('--root',type=Path,default=P);a=ap.parse_args();pack(a.source,a.root);assert reconstruct(a.root)==a.source.read_bytes();print('PASS exact roundtrip')

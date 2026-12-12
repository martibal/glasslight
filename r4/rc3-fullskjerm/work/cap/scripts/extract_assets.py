#!/usr/bin/env python3
"""Generate local Capacitor web assets from the user's original self-contained HTML."""
import argparse,base64,csv,hashlib,io,json,re,urllib.parse
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('baseline',type=Path);p.add_argument('--out',type=Path,default=Path('www'));a=p.parse_args()
assert not a.out.exists(), 'Use an empty destination'
a.out.mkdir(parents=True); assets=a.out/'assets';assets.mkdir(); records=[]
def sha(b):return hashlib.sha256(b).hexdigest()
def store(b,mime,ext,source=None):
    path='assets/'+sha(b)+'.'+ext; dst=a.out/path
    if not dst.exists():dst.write_bytes(b)
    records.append([mime,path,len(b),sha(b),sha(source if source is not None else b)])
    return path
s=a.baseline.read_text(encoding='utf-8'); baseline_hash=sha(a.baseline.read_bytes())
def uri(m):
    mime=m[1];raw=base64.b64decode(m[2],validate=True);b=raw
    ext={'image/webp':'webp','image/png':'png','font/woff2':'woff2','application/font-woff2':'woff2','application/octet-stream':'woff2'}.get(mime)
    if not ext:raise ValueError(mime)
    # Retain existing embedded typefaces; do not distribute standalone font files.
    if ext=='woff2':
        assert raw.startswith(b'wOF2');return m[0]
    if mime=='image/png':
        im=Image.open(io.BytesIO(raw)).convert('RGBA');out=io.BytesIO();im.save(out,format='WEBP',lossless=True,exact=True);b=out.getvalue();assert Image.open(io.BytesIO(b)).convert('RGBA').tobytes()==im.tobytes();ext='webp'
    return store(b,mime,ext,raw)
s=re.sub(r'data:([\w.+/-]+);base64,([A-Za-z0-9+/=]+)',uri,s)
s=re.sub(r'data:image/svg\+xml,[^"\n]+',lambda m:store(urllib.parse.unquote_to_bytes(m[0].split(',',1)[1]),'image/svg+xml','svg'),s)
# Only Ogg container payloads: verify magic and Opus header before extraction.
def ogg(m):
    b=base64.b64decode(m[0],validate=True);assert b.startswith(b'OggS') and b'OpusHead' in b[:256];return store(b,'audio/ogg; codecs=opus','ogg')
s=re.sub(r'T2dnUw[A-Za-z0-9+/=]{100,}',ogg,s)
def replace(old,new):
    global s
    assert s.count(old)==1,(old[:80],s.count(old));s=s.replace(old,new,1)
replace("const parts=[];for(let i=0;i<a.opus.length;i+=65536){const raw=atob(a.opus.slice(i,i+65536)),bytes=new Uint8Array(raw.length);for(let j=0;j<raw.length;j++)bytes[j]=raw.charCodeAt(j);parts.push(bytes);}musicURL116=URL.createObjectURL(new Blob(parts,{type:'audio/ogg; codecs=opus'}));",'musicURL116=null;')
replace('audio.src=musicURL116;','audio.src=a.opus;')
replace('const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));const p=ctx.decodeAudioData(bytes.buffer)',"const p=fetch(data).then(r=>{if(!r.ok)throw Error('Local audio '+r.status);return r.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes))")
replace("if(!$('#sound').checked)gl20Stop();else gl20Warm();","if(!$('#sound').checked)gl20Stop();")
replace('try{setup();init35();gl20Warm()}','try{setup();init35()}')
s=s.replace('URL.revokeObjectURL(glMusicParked.url);','if(glMusicParked.url)URL.revokeObjectURL(glMusicParked.url);')
# Keep JSON resource scripts in DOM. Preserve classic script order and attributes.
def script(m):
    attrs,code=m[1],m[2]
    if 'application/json' in attrs:return m[0]
    assert 'src=' not in attrs and 'type="module"' not in attrs
    path=store(code.encode(),'text/javascript','js')
    return '<script'+attrs+' src="'+path+'"></script>'
s=re.sub(r'<script\b([^>]*)>(.*?)</script>',script,s,flags=re.S|re.I)
(a.out/'index.html').write_text(s,encoding='utf-8')
for f in a.out.rglob('*'):
    if f.is_file():
        assert f.stat().st_size<50_000_000,f
        if f.suffix in ('.html','.js'):
            assert not re.search(rb'data:(?!font/woff2;|application/font-woff2;|application/octet-stream;)[\w.+/-]+;base64,[A-Za-z0-9+/=]{32,}',f.read_bytes()),f
with (a.out.parent/'asset_manifest.csv').open('w',newline='') as f:
    w=csv.writer(f);w.writerow(['source_mime','path','bytes','sha256','source_sha256']);w.writerows(records)
from patch_cp03_web import apply
apply(a.out,a.out.parent/'asset_manifest.csv')
files=[f for f in a.out.rglob('*') if f.is_file()]
with (a.out.parent/'files_over_5MB.csv').open('w',newline='') as f:
    w=csv.writer(f);w.writerow(['path','bytes']);w.writerows((str(x.relative_to(a.out)),x.stat().st_size) for x in files if x.stat().st_size>5_000_000)
print(json.dumps({'baseline_sha256':baseline_hash,'occurrences':len(records),'files':len(files),'total_bytes':sum(f.stat().st_size for f in files),'max_bytes':max(f.stat().st_size for f in files),'html_bytes':(a.out/'index.html').stat().st_size},indent=2))

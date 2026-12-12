#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,subprocess,re,csv,argparse
from pack_rc1 import reconstruct,sha
p=Path(__file__).resolve().parents[1];w=p/'www';ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path);ap.add_argument('--root',type=Path,default=p);a=ap.parse_args();p=a.root;w=p/'www';records=list(csv.DictReader((p/'asset_manifest.csv').open()));refs=set()
for r in records:
 f=w/r['path'];assert r['path'] not in refs and f.is_file() and f.resolve().is_relative_to(w.resolve()),f;assert f.stat().st_size==int(r['bytes']) and sha(f.read_bytes())==r['sha256'],f;refs.add(r['path'])
actual={f.relative_to(w).as_posix() for f in w.rglob('*') if f.is_file()};assert actual==refs,(actual-refs,refs-actual)
for f in w.rglob('*'):
 if f.is_file():
  assert f.stat().st_size<50_000_000 and f.suffix.lower() not in ('.woff','.woff2','.ttf','.otf'),f
  if f.suffix=='.js':subprocess.run(['node','--check',str(f)],check=True)
  if f.suffix in ('.js','.html','.css'):
   for ref in set(re.findall(r'assets/[a-f0-9]{64}\.[a-z0-9]+',f.read_text())):assert (w/ref).is_file(),ref
h=(w/'index.html').read_text();scripts=re.findall(r'<script\b[^>]*\bsrc="([^"]+)"',h);styles=re.findall(r'<link\b[^>]*\bhref="([^"]+)"',h);assert scripts and all(x in refs for x in scripts+styles)
assert '<link rel="icon" href="favicon.ico" type="image/x-icon">' in h and (w/'favicon.ico').read_bytes()[:4]==b'\x00\x00\x01\x00'
assert {x for x in refs if x.endswith(('.js','.css'))}==set(scripts+styles)-{'favicon.ico'}
b=reconstruct(p)
if a.source:assert b==a.source.read_bytes()
print(f'PASS {len(refs)} manifest resources, {len(scripts)} ordered scripts, {len(styles)-1} stylesheet links, all JS syntax, max {max(int(r["bytes"]) for r in records)} bytes. Exact reconstruction {sha(b)}')

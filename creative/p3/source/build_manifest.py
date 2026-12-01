from pathlib import Path
import hashlib,json,collections,zipfile
from PIL import Image
R=Path(__file__).resolve().parents[1]; rows=[]; raw=0
for p in sorted(R.rglob('*')):
 if not p.is_file() or p.name=='manifest.json' or '__pycache__' in p.parts:continue
 rel=p.relative_to(R).as_posix(); parts=rel.split('/'); ext=p.suffix.lstrip('.');gen=None;origin='original authored in this GPT production';role=parts[0];
 if rel.startswith('assets/world/'):
  role='world.layer' if p.name[:2].isdigit() else 'world.mask' if '_mask' in p.stem else 'world.change';gen='source/generate_visuals.py'
 elif rel.startswith('assets/glass/'):
  role='glass.material_or_icon';gen='source/generate_visuals.py'
 elif rel.startswith('assets/geometry/'):
  role='lantern.geometry_or_anchor';gen='source/generate_geometry.py'
 elif rel.startswith('assets/audio/'):
  role='audio.original';gen='source/generate_audio.py'
 elif rel=='source/boards.json':origin='read-only selected P3 metadata from repository 9fe8e81 (existing Glasslight project data)';role='preview.board_fixture'
 elif rel.startswith('preview/'):
  role='preview.interactive' if ext=='html' else 'preview.audio_audition' if ext=='mp3' else 'preview.browser_screenshot';gen='source/build_preview.py' if ext=='html' else 'FFmpeg MP3 conversion of generated demo Ogg' if ext=='mp3' else 'source/verify_preview.py'
 elif rel.startswith('docs/'):role='verification_or_handover'
 row=dict(file=rel,role=role,format=ext,bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest(),origin=origin,generator=gen)
 if ext=='png' and rel.startswith('assets/'):
  with Image.open(p) as im: row['dimensions']=list(im.size);row['rgbaDecodedBytes']=im.width*im.height*4;raw+=row['rgbaDecodedBytes']
 rows.append(row)
counts=collections.Counter(x['role'] for x in rows);assets=[x for x in rows if x['file'].startswith('assets/')]
manifest={'package':'Glasslight P3 creative production candidate','version':'1.0.0-gpt','date':'2026-12-01','repoSnapshot':'9fe8e81e0e604c2bf6951df5e162a8aa244f0124','files':rows,'fileCountExcludingManifest':len(rows),'assetCount':len(assets),'assetBytes':sum(x['bytes'] for x in assets),'allRasterDecodedRGBABytes':raw,'roleCounts':dict(counts),'externalVisualOrAudioAssets':0,'notes':'Manifest does not hash itself. Sources and project board data included. GLB and PNG original; system fonts used by preview, no bundled external font. No production repo modification.'}
(R/'manifest.json').write_text(json.dumps(manifest,indent=2));print({k:v for k,v in manifest.items() if k not in ('files',)})

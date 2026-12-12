from pathlib import Path
import zipfile, hashlib, shutil, json
P=Path(__file__).parent.resolve();O=Path('/mnt/data');prefix='Glasslight_R4_RC3_Fullskjerm'; C=P/'cap'
def sha(f):
 h=hashlib.sha256()
 with f.open('rb') as r:
  while b:=r.read(1024*1024):h.update(b)
 return h.hexdigest()
def checksum_lines(pairs):return ''.join(f'{sha(f)}  {n}\n' for n,f in pairs)
def makezip(path,pairs):
 pairs=list(pairs);names=[n for n,_ in pairs];assert len(set(names))==len(names);assert all(f.is_file() for _,f in pairs)
 manifest=checksum_lines(pairs)
 with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=4,allowZip64=True) as z:
  for n,f in pairs:z.write(f,n)
  z.writestr('SHA256SUMS.txt',manifest)
 with zipfile.ZipFile(path) as z:
  assert z.testzip() is None
  assert len(z.namelist())==len(pairs)+1
  for line in z.read('SHA256SUMS.txt').decode().splitlines():
   h,n=line.split('  ',1);g=hashlib.sha256()
   with z.open(n) as r:
    while b:=r.read(1024*1024):g.update(b)
   assert g.hexdigest()==h,n
 print(path.name, path.stat().st_size,len(pairs)+1,'PASS ZIP/SHA',flush=True)
for mode in ['production','test']:shutil.copyfile(P/'release'/f'{prefix}_{mode}.html',O/f'{prefix}_{mode}.html')
for name in ['START_HER_FULLSKJERM.md','Atelier_topp_farge.jpg','Atelier_topp_gratoner.jpg','Tidsforlop_Atelier.jpg','Klassisk9x9_topp_farge.jpg','Klassisk9x9_topp_gratoner.jpg','Lanterne_topp_farge.jpg','Lanterne_topp_gratoner.jpg','Klassisk9x9_Tidsforlop.jpg','Lanterne_Tidsforlop.jpg','coverage.csv','board_probe_coverage.csv','fullscreen_metrics.json']:
 shutil.copyfile(P/name,O/f'{prefix}_{name}')
# Full app project, all current actual www resources; no generated node_modules, native build or cache.
capfiles=[(f.relative_to(C).as_posix(),f) for f in sorted(C.rglob('*')) if f.is_file() and f!=C/'SHA256SUMS.txt' and '__pycache__' not in f.parts]
(C/'SHA256SUMS.txt').write_text(checksum_lines(capfiles))
makezip(O/f'{prefix}_Capacitor.zip',capfiles)
wwwfiles=[(f.relative_to(C).as_posix(),f) for f in sorted((C/'www').rglob('*')) if f.is_file()]
for n in ['asset_manifest.csv','files_over_5MB.csv','roundtrip.json','scripts/pack_rc1.py','scripts/verify_web.py','scripts/rc1_favicon.ico']:wwwfiles.append((n,C/n))
makezip(O/f'{prefix}_www.zip',wwwfiles)
# Self-contained source/test/method package (reproduction needs original FX HTML). Avoid obsolete prior artifacts and massive extracted boot JS duplicates.
base_names=['build_signatur.py','patch_fullscreen.py','make_fullscreen_shaders.py','room.glsl','present_full.glsl','fxaa_full.glsl','egl_helpers.py','measure_fullscreen.py','render_board_probe.py','board_probe_gate.cjs','export_board_probe_snippet.txt','board_probe_geometry.json','run_fullscreen_checks.py','verify_game_fullscreen.py','extract_startup.py','signature_gate.cjs','static_gate.cjs','browser_probe.py','FRAG116.glsl','field.glsl','game_after.glsl','preview_after.glsl','preview_runtime.js','game_runtime.js','compose.glsl','present.glsl','fxaa.glsl','preview_glow.glsl','START_HER_FULLSKJERM.md','PROMPT_FULLSKJERM_TIL_GPT.md','coverage.csv','board_probe_coverage.csv','fullscreen_metrics.json','Atelier_topp_farge.jpg','Atelier_topp_gratoner.jpg','Tidsforlop_Atelier.jpg','Klassisk9x9_topp_farge.jpg','Klassisk9x9_topp_gratoner.jpg','Lanterne_topp_farge.jpg','Lanterne_topp_gratoner.jpg','Klassisk9x9_Tidsforlop.jpg','Lanterne_Tidsforlop.jpg','Romlag_spill_farge.jpg','Romlag_spill_gratoner.jpg','package_fullscreen.py']
pairs=[(n,P/n) for n in base_names];pairs.append(('Telefon_Signaturer_sekvens.jpg',P.parent/'Telefon_Signaturer_sekvens.jpg'))
for d in ['logs','build_gate_reference','tests','full_stills','board_stills']:
 pairs += [(f.relative_to(P).as_posix(),f) for f in sorted((P/d).rglob('*')) if f.is_file() and '__pycache__' not in f.parts and not f.name.endswith('.pid')]
makezip(O/f'{prefix}_Verifikasjon.zip',pairs)
# Full checkpoint: both exact HTML builds plus all other current release artifacts.
names=[f'{prefix}_{m}.html' for m in ['production','test']]+[f'{prefix}_{n}.zip' for n in ['Capacitor','www','Verifikasjon']]+[f'{prefix}_{n}' for n in ['START_HER_FULLSKJERM.md','Atelier_topp_farge.jpg','Atelier_topp_gratoner.jpg','Tidsforlop_Atelier.jpg','Klassisk9x9_topp_farge.jpg','Klassisk9x9_topp_gratoner.jpg','Lanterne_topp_farge.jpg','Lanterne_topp_gratoner.jpg','Klassisk9x9_Tidsforlop.jpg','Lanterne_Tidsforlop.jpg','coverage.csv','board_probe_coverage.csv','fullscreen_metrics.json']]
(O/f'{prefix}_SHA256SUMS.txt').write_text(checksum_lines([(n,O/n) for n in names]))
makezip(O/f'{prefix}_Samlet.zip',[(n,O/n) for n in names]+[(f'{prefix}_SHA256SUMS.txt',O/f'{prefix}_SHA256SUMS.txt')])

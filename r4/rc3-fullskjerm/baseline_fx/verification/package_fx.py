from pathlib import Path
import zipfile,hashlib,shutil
P=Path(__file__).parent;OUT=P.parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def zipmake(out,files):
 files=sorted(files,key=lambda x:x[1]);names=[n for f,n in files];assert len(names)==len(set(names)) and 'SHA256SUMS.txt' not in names
 manifest=''.join(f'{sha(f)}  {n}\n' for f,n in files)
 with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
  for f,n in files:z.write(f,n)
  z.writestr('SHA256SUMS.txt',manifest)
 with zipfile.ZipFile(out) as z:
  assert z.testzip() is None
  for line in z.read('SHA256SUMS.txt').decode().splitlines():
   h,n=line.split('  ',1);assert hashlib.sha256(z.read(n)).hexdigest()==h,n
 print(out.name,out.stat().st_size,len(files)+1,'verified',flush=True)
 return out
files=[]
for m in ('production','test'):
 f=P/'release'/f'Glasslight_R4_RC3_FX_{m}.html';dest=OUT/f.name;shutil.copyfile(f,dest);files.append(dest)
cap=P/'cap';files.append(zipmake(OUT/'Glasslight_R4_RC3_FX_Capacitor.zip',[(f,f.relative_to(cap).as_posix()) for f in cap.rglob('*') if f.is_file() and '__pycache__' not in f.parts and f.name!='SHA256SUMS.txt']))
files.append(zipmake(OUT/'Glasslight_R4_RC3_FX_www.zip',[(f,f.relative_to(cap).as_posix()) for f in (cap/'www').rglob('*') if f.is_file()]+[(cap/n,n) for n in ('asset_manifest.csv','roundtrip.json','files_over_5MB.csv')]+[(cap/'scripts'/'pack_rc1.py','scripts/pack_rc1.py'),(cap/'scripts'/'verify_web.py','scripts/verify_web.py')]))
roots=['field.glsl','FRAG116.glsl','GAMEFRAG116.glsl','preview_after.glsl','game_after.glsl','compose.glsl','present.glsl','fxaa.glsl','preview_glow.glsl','preview_runtime.js','game_runtime.js','make_shaders.py','build_fx.py','egl_probe.py','egl_results.json','startup_gate.cjs','static_gate.cjs','extract_startup.py','verify_game_fx.py','browser_probe.py','package_fx.py','preview_comparison.jpg','START_HER_RC3_FX.md','KARTLEGGING_OG_MAALING.md','PROMPT_TIL_GPT.md']
items=[(P/n,n) for n in roots]
for d in ['logs','tests','preview_stills']:
 items.extend((f,f.relative_to(P).as_posix()) for f in (P/d).rglob('*') if f.is_file() and '__pycache__' not in f.parts)
files.append(zipmake(OUT/'Glasslight_R4_RC3_FX_Verifikasjon.zip',items))
for n in ('START_HER_RC3_FX.md','KARTLEGGING_OG_MAALING.md','preview_comparison.jpg'):
 dest=OUT/('Glasslight_R4_RC3_FX_'+n if n!='START_HER_RC3_FX.md' else 'Glasslight_R4_RC3_FX_START_HER.md');shutil.copyfile(P/n,dest);files.append(dest)
(OUT/'Glasslight_R4_RC3_FX_SHA256SUMS.txt').write_text(''.join(f'{sha(f)}  {f.name}\n' for f in files));print('All deliverables checked')

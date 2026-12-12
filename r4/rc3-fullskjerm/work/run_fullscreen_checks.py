import subprocess,sys,json
from pathlib import Path
P=Path(__file__).parent; L=P/'logs'; C=P/'cap'; B=P.parent/'reproduced'; R=P/'release'; prod=R/'Glasslight_R4_RC3_Fullskjerm_production.html'; test=R/'Glasslight_R4_RC3_Fullskjerm_test.html'
commands=[
 ('pack',[sys.executable,'-S',str(C/'scripts/pack_rc1.py'),str(prod),'--root',str(C)]),
 ('extract_test',[sys.executable,'-S',str(P/'extract_startup.py'),str(test),str(P/'boot_test')]),
 ('extract_prod',[sys.executable,'-S',str(P/'extract_startup.py'),str(prod),str(P/'boot_prod')]),
 ('extract_www',[sys.executable,'-S',str(P/'extract_startup.py'),str(C/'www/index.html'),str(P/'boot_www')]),
 ('static_gate',['node','--max-old-space-size=2048',str(P/'static_gate.cjs'),str(B/'Glasslight_R4_RC3_Signatur_production.html'),str(prod)]),
 ('game_gate',[sys.executable,'-S',str(P/'verify_game_fullscreen.py')]),
 ('verify_web',[sys.executable,'-S',str(C/'scripts/verify_web.py'),'--source',str(prod),'--root',str(C)]),
]
for name in ['prod','test','www']:
 for lang in ['nb-NO','en-GB']:
  commands.append((f'startup_{name}_{lang}',['node','--max-old-space-size=2048',str(P/'signature_gate.cjs'),str(P/f'boot_{name}'),lang,'--atelier','--fx','--signatures']))
results={}
for name,cmd in commands:
 print('START',name,flush=True)
 with (L/(name+'.log')).open('w') as f:
  try: results[name]=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,timeout=120).returncode
  except subprocess.TimeoutExpired:results[name]='timeout'
 print('DONE',name,results[name],flush=True)
 (L/'results.json').write_text(json.dumps(results,indent=2))

from pathlib import Path
import re,json,hashlib,sys,subprocess
P=Path(__file__).resolve().parent; B=P.parent/'reproduced';T=P/'tests';L=P/'logs';sys.path.insert(0,str(P/'build_gate_reference'));from build_gate import check_catalog
D=json.JSONDecoder();keys=['GL27_DATA','BOARD_LIBRARY','LANTERN_LIBRARY','HINT_MODELS32','PRESS_REWARDS','REWARDS45','REWARDS_LEGACY51','CALIBRATION38','PROGRESSION31','GLCP13_SPECS','GL11_DATA']
def get(s,k):
 a=s.index(k+'=')+len(k)+1;a+=14 if s.startswith('Object.freeze(',a) else 0;return D.raw_decode(s,a)[0]
for mode in ('production','test'):
 f=P/'release'/f'Glasslight_R4_RC3_Fullskjerm_{mode}.html';s=f.read_text();baseline=(B/f'Glasslight_R4_RC3_Signatur_{mode}.html').read_text()
 data={k:get(s,k) for k in keys};assert all(v==get(baseline,k) for k,v in data.items());d=data['GL27_DATA'];g=check_catalog(d,{**data['BOARD_LIBRARY'],**data['LANTERN_LIBRARY']},data['GLCP13_SPECS'],True);assert g['activeBoards']==360 and len(d['dailyTwo'])==90;g.update(dailyTwo=90,SignatureStructuresEqual=keys,sourceSHA256=hashlib.sha256(f.read_bytes()).hexdigest());(L/f'gate_{mode}.json').write_text(json.dumps(g,indent=2));print(mode,'PASS 360 campaign, 90 daily, 11 identical Signature structures',flush=True)
 a=s.index('const G13=(()=>');z=s.index('/* Phase 13 test build.',a);(T/f'{mode}_engine.js').write_text(s[a:z].strip());
 for name in ['journey','next','tap']:assert (T/f'{mode}_{name}.js').read_text().strip() in s,name
 # Actual parser-extracted JS, including every script, not JSON resource.
 fixture=P/f'boot_{"prod" if mode=="production" else "test"}';scripts=sorted(fixture.glob('*.js'));assert len(scripts)==(18 if mode=='production' else 20)
 for x in scripts:subprocess.run(['node','--check',str(x)],check=True)
 print(mode,'PASS',len(scripts),'JS syntax',flush=True)
 if mode=='test':(T/'data.json').write_text(json.dumps(d,separators=(',',':')))
subprocess.run(['node','test_fixes.cjs'],cwd=T,check=True)

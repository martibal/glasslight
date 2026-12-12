from pathlib import Path
import json,re,sys
P=Path(__file__).resolve().parent
baseline=Path(sys.argv[1]) if len(sys.argv)>1 else P.parent/'01_Leveranse'
dest=Path(sys.argv[2]) if len(sys.argv)>2 else P/'release'
dest.mkdir(parents=True,exist_ok=True)
def rep(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b,1)
def literal(s,k,path):
 pat=r'\b'+k+r'=("(?:[^"\\]|\\.)*")';m=re.search(pat,s);assert m;return s[:m.start(1)]+json.dumps(path.read_text())+s[m.end(1):]
for mode in ['production','test']:
 s=(baseline/f'Glasslight_R4_RC3_FX_{mode}.html').read_text()
 s=literal(s,'FRAG116',P/'preview_after.glsl');s=literal(s,'GAMEFRAG116',P/'game_after.glsl')
 a=s.index('function stopFinalePreview116(){');b=s.index('function openFinaleVisual116(){',a);s=s[:a]+(P/'preview_runtime.js').read_text()+s[b:]
 a=s.index('function glFXRate(){');b=s.index('try{setup();init35();gl20Warm()}catch(e)',a);s=s[:a]+(P/'game_runtime.js').read_text()+'\n'+s[b:]
 # Order actual regions together, with independent faces distinct, global cube mapped by spec.
 a=s.index('function s4rOrder(){')+len('function s4rOrder(){')
 s=s[:a]+"""if(glFXSelectedMode()===12){const v=celebration,groups=new Map(),fs=lantern?lantern.faces.map(f=>f.cells):[cells],spec=GLCP13_SPECS[boardKey],global=spec?.topology==='globalCube';for(let fi=0;fi<fs.length;fi++)for(const c of fs[fi]){if(c.missing||!c.winWave)continue;const key=global?String(spec.regions[fi*N*N+c.id]):lantern?.shared?String(c.region):String(fi)+':'+String(c.region);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(c);}const order=[],delays=[];let i=0;for(const list of groups.values()){for(const c of list){order.push(c);delays.push(i*(reduced?420:1020)/Math.max(1,groups.size-1));}i++;}v.gl33Delays=delays;return order;}"""+s[a:]
 s=rep(s,'if(elapsed>=250&&elapsed<2600&&!reduced){glFXUpdate(v,elapsed,now);if(v.glFXParticlesFallback)drawCelebrationParticles(Math.min(4.12,(elapsed-250)/2350*4.12),now,v.profile);}else if(elapsed>=2600&&!v.gl33ParticlesCleared)', 'if(elapsed>=250&&elapsed<250+(reduced?850:glFXDuration(glFXSelectedMode()))){glFXUpdate(v,elapsed,now);if(v.glFXParticlesFallback&&!reduced)drawCelebrationParticles(Math.min(4.12,(elapsed-250)/2350*4.12),now,v.profile);}else if(elapsed>=250+(reduced?850:glFXDuration(glFXSelectedMode()))&&!v.gl33ParticlesCleared)')
 old=['Gylne lysvifter åpner seg over alle sidene.','Tre blå lysbølger følger hverandre.','Seks lysblader folder seg ut fra midten.','Grønnblå lysslør beveger seg over sidene.','Gylne lysvifter stråler ut fra midten.','Golden fans of light open across every side.','Three blue waves of light follow one another.','Six petals of light unfold from the centre.','Blue-green veils of light move across the sides.','Golden fans of light spread from the centre.']
 new=['Gylne lyssøyler reiser seg og vifter utover.','Tre blå ekkoringer brer seg langs gulvet.','Seks spektralfargede lysblader folder seg ut og roterer.','Et hengende nordlysslør bølger over brettet.','En gyllen korona bryter utover med buede lysflammer.','Golden pillars rise and fan outward.','Three blue echo rings ripple across the floor.','Six spectral petals unfold and rotate.','A suspended aurora curtain sways above the board.','A golden corona bursts outward with curved flares.']
 for x,y in zip(old,new):s=rep(s,x,y)
 out=dest/f'Glasslight_R4_RC3_Signatur_{mode}.html';out.write_text(s);print(out, out.stat().st_size)

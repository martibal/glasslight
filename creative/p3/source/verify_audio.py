"""Decode and measure every delivered audio file, including compressed fallback.
Peak and LUFS measured from file; no subjective listening or physical-device claims.
"""
from pathlib import Path
import subprocess, json, re, concurrent.futures, numpy as np
R=Path(__file__).resolve().parents[1]; A=R/'assets/audio';mapping=json.loads((R/'source/audio_mapping.json').read_text());role={x['id']:x for x in mapping['files']}
def measure(p):
 x=role[p.stem]; data=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-acodec','pcm_f32le','-']);a=np.frombuffer(data,dtype=np.float32).reshape(-1,x['channels']); peak=float(np.abs(a).max());report=subprocess.run(['ffmpeg','-hide_banner','-i',str(p),'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr; l=re.findall(r'I:\s*(-?\d+(?:\.\d+)?) LUFS',report);tp=re.findall(r'Peak:\s*(-?\d+(?:\.\d+)?) dBFS',report)
 return dict(file=p.relative_to(R).as_posix(),role=x['role'],decode='PASS',channels=x['channels'],decodedSamples=len(a),duration=len(a)/44100,peak=round(peak,5),peakDBFS=round(20*np.log10(max(1e-10,peak)),2),truePeakDBFS=float(tp[-1]) if tp else None,LUFS=float(l[-1]) if l else None,clippedSamples=int(np.sum(np.abs(a)>=1)),loopBoundaryJump=round(float(np.abs(a[0]-a[-1]).max()),6) if x['loopSamples'] else None)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex: rows=list(ex.map(measure,sorted(A.glob('*.ogg'))+sorted(A.glob('*.m4a'))))
fx=max(x['peak'] for x in rows if x['role'].startswith(('action','region','face','valid','permanent')));music=max(x['peak'] for x in rows if x['role'].startswith('music'));air=max(x['peak'] for x in rows if x['role'].startswith('ambient'));bound=3*.224*fx+.24*music+.10*air
out={'audioFiles':rows,'previewWorstCaseLinearSamplePeakBound':round(bound,5),'previewWorstCaseBoundDBFS':round(20*np.log10(bound),2),'method':'Decoded FFmpeg float PCM; EBU R128 summary. Bound for 3 effects at max 0.224 + music 0.24 + air 0.10, not a device mixer measurement. Short clips may return -70 LUFS due to gate/window.','listening':'NOT PERFORMED'}
(R/'docs/audio-results.json').write_text(json.dumps(out,indent=2));print('files',len(rows),'clipped',sum(x['clippedSamples'] for x in rows),'max peak',max(x['peakDBFS'] for x in rows),'worst mix bound',bound,'music',[(x['file'],x['LUFS'],x['truePeakDBFS'],x['decodedSamples']) for x in rows if 'music' in x['role']]);assert all(x['clippedSamples']==0 for x in rows)

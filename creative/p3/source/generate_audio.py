"""Original deterministic Glasslight sound production. No recordings, no sound libraries.
Dependencies: Python numpy scipy, ffmpeg. 44.1kHz. D Dorian original score.
"""
from pathlib import Path
import numpy as np, scipy.signal as sig, subprocess, json, tempfile
from scipy.io import wavfile
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'assets/audio'; OUT.mkdir(exist_ok=True)
SR=44100; SEED=20261201
rng=np.random.default_rng(SEED)
def time(d):return np.arange(int(d*SR))/SR
def fade(x,ms=18):
 n=min(len(x)//2,int(SR*ms/1000)); a=np.sin(np.linspace(0,np.pi/2,n))**2;a=a[:,None] if x.ndim==2 else a;x[:n]*=a;x[-n:]*=a[::-1];return x
def noise(t,lo,hi):return sig.sosfilt(sig.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),rng.normal(0,1,len(t)))
def modal(f,d,kind='glass',velocity=1):
 t=time(d); y=np.zeros(len(t)); ratios=([1,2.01,2.76,4.13,5.41,7.2] if kind=='glass' else [1,2,3.003,4.02,5.03,6.05]); amps=[1,.37,.20,.12,.07,.035]
 for j,(r,a) in enumerate(zip(ratios,amps)):
  decay=(.9 if kind=='glass' else 1.45)/(1+j*.53); phase=2*np.pi*f*r*t+.17*np.sin(2*np.pi*(.65+j*.07)*t)+rng.uniform(-.3,.3)
  y+=a*np.sin(phase)*np.exp(-t/decay)*(1-np.exp(-t/(.002+j*.0008)))
 y+=.11*noise(t,1800,7500)*np.exp(-t/.014); return fade(y*velocity,8)
def bowed(f,d):
 t=time(d); vib=2*np.pi*f*t+.24*np.sin(2*np.pi*4.4*t)+.065*np.sin(2*np.pi*1.3*t); env=np.minimum(1,t/.3)*np.minimum(1,(d-t)/.6);y=np.zeros(len(t))
 for h in range(1,12):
  form=.25+.75*np.exp(-((h*f-820)/650)**2);y+=np.sin(h*vib+rng.uniform(-.6,.6))*form/(h**1.35)
 y+=.12*noise(t,250,3500);return fade(y*env*(.91+.09*np.sin(2*np.pi*.43*t)),40)
def room(x):
 # original sparse early reflections and exponentially decaying diffuse tail
 n=len(x);out=x.copy();
 for ms,g in [(19,.16),(37,-.09),(61,.11),(93,.07),(127,-.055),(191,.035),(259,.018)]:
  k=int(ms*SR/1000);out[k:]+=x[:-k]*g
 return out
notes=[293.6648,329.6276,349.2282,391.9954,440.,493.8833,523.2511]
rows=[]
def encode(name,x,role,target,loop=False):
 x=np.asarray(x);p=np.max(np.abs(x));x=x*min(.83/max(p,1e-10),.83) if p else x
 # fixed peak, approximate level calibrated after LUFS analysis; no hard clipping.
 with tempfile.TemporaryDirectory() as td:
  f=Path(td)/'raw.wav';wavfile.write(f,SR,np.float32(x));cmd=['ffmpeg','-hide_banner','-i',str(f),'-af','ebur128=peak=true','-f','null','-'];r=subprocess.run(cmd,capture_output=True,text=True).stderr
  import re
  vals=re.findall(r'I:\s*(-?\d+(?:\.\d+)?) LUFS',r);lufs=float(vals[-1]) if vals else None
  if lufs is not None and lufs>-65:
   gain=min(10**((target-lufs)/20),.82/max(np.max(np.abs(x)),1e-10));x*=gain
  wavfile.write(f,SR,np.int16(np.clip(x,-1,1)*32767))
  for ext,codec,args in [('ogg','libvorbis',['-q:a','5']),('m4a','aac',['-b:a','128k' if x.ndim==2 else '96k'])]:
   subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(f),'-c:a',codec,*args,str(OUT/(name+'.'+ext))],check=True)
  rows.append(dict(id=name,role=role,seconds=len(x)/SR,channels=1 if x.ndim==1 else x.shape[1],sampleRate=SR,peakDBFS=round(20*np.log10(max(np.max(np.abs(x)),1e-10)),2),loopSamples=[0,len(x)] if loop else None,ogg=f'assets/audio/{name}.ogg',fallback=f'assets/audio/{name}.m4a'))
def mixnotes(d,events):
 x=np.zeros(len(time(d))); 
 for start,f,amp,kind in events:
  i=int(start*SR);a=modal(f,d-start,kind,amp);x[i:i+len(a)]+=a[:len(x)-i]
 return fade(room(x),35)
for v in range(3):
 f=notes[v+2]*2
 encode(f'light_{v}',room(modal(f,.58,'glass',.8)), 'action.light',-20)
 t=time(.42);x=(noise(t,1000,6700)*(.35+.25*np.sin(2*np.pi*18*t))*np.exp(-t/ .11)+.15*modal(f*.5,.42,'wood'))*(1-np.exp(-t/.011));encode(f'frost_{v}',fade(room(x),12),'action.frost',-23)
 t=time(.25);x=.5*noise(t,550,2600)*np.exp(-t/.05)+.3*modal(f*.5,.25,'wood');encode(f'clear_{v}',fade(x,10),'action.clear',-23)
 encode(f'region_{v}',mixnotes(.78,[(0,notes[v]*1.5,.35,'glass'),(.075,notes[v+2]*1.5,.19,'glass')]),'region.neutral',-24)
 encode(f'face_{v}',mixnotes(.95,[(0,notes[v],.38,'wood'),(.10,notes[v+2],.27,'glass')]),'face.neutral',-23)
 encode(f'completion_{v}',mixnotes(2.5,[(0,293.6648,.55,'wood'),(.10,440,.42,'glass'),(.24,587.3296,.32,'glass'),(.42,659.2552,.23,'glass')]),'valid.completion',-19)
 encode(f'world_{v}',mixnotes(3.4,[(0,146.8324,.55,'wood'),(.16,293.6648,.42,'glass'),(.39,440,.35,'glass'),(.70,587.3296,.25,'glass'),(1.1,493.8833,.15,'wood')]),'permanent.world',-20)
# Original 48s cyclic score: no static drone. Sparse plucked/modal melody and bowed resonator swells.
D=48;N=int(D*SR); stereo=np.zeros((N,2));
def place(y,sec,pan,amp):
 i=int(sec*SR);idx=(np.arange(len(y))+i)%N
 np.add.at(stereo[:,0],idx,y*amp*np.cos((pan+1)*np.pi/4));np.add.at(stereo[:,1],idx,y*amp*np.sin((pan+1)*np.pi/4))
chords=[(146.8324,220,329.6276),(130.8128,195.9977,293.6648),(174.6141,261.6256,349.2282),(146.8324,220,369.9944),(146.8324,220,329.6276),(195.9977,293.6648,391.9954),(130.8128,195.9977,329.6276),(146.8324,220,293.6648)]
# D dorian uses F natural, not F sharp: replace 369.99 with F4
chords[3]=(146.8324,220,349.2282)
for i,ch in enumerate(chords):
 s=i*6
 for j,f in enumerate(ch):place(room(bowed(f,6.8)),s+.13*j,[-.6,.4,.1][j],.052 if j==0 else .037)
 for j,k in enumerate([0,2,1]):place(room(modal(ch[k]*2,3.3,'wood')),s+.45+j*1.65,[-.42,.36,.03][j],.12 if j==0 else .085)
for sec,f in [(1.1,440),(4.2,493.8833),(8,349.2282),(12.6,391.9954),(17,329.6276),(20.7,293.6648),(25.4,440),(28.6,587.3296),(32.2,523.2511),(37.6,493.8833),(42.2,349.2282),(45.4,329.6276)]:place(room(modal(f,3.1,'glass')),sec,.24,.075)
# Continuous periodic ambience; filtered air rather than sustained oscillator.
t=time(D); air=[]
for i in range(2):
 n=rng.normal(0,1,N);spec=np.fft.rfft(n);freq=np.fft.rfftfreq(N,1/SR);band=(freq/(freq+85))*np.exp(-freq/900);y=np.fft.irfft(spec*band,n=N);env=.63+.21*np.sin(2*np.pi*t/12+i)+.11*np.sin(2*np.pi*t/8);air.append(y*env*.055)
amb=np.column_stack(air);encode('winter_air',amb,'ambient.original',-33,True)
encode('quay_bowed_resonator',stereo,'music.original_bowed_and_glass',-17,True)
# Audition in a continuous score, with level-specific effects. 52 seconds.
# use original arrays and decoded effect Oggs; actual file, no external materials.
a=np.zeros((52*SR,2));a[:N]=stereo*.7+amb*.5;a[N:]=stereo[:4*SR]*.7+amb[:4*SR]*.5
for at,name in [(3,'light_0'),(5,'frost_1'),(8,'clear_0'),(12,'region_1'),(16,'face_2'),(22,'completion_0'),(33,'world_1'),(41,'light_2'),(47,'world_2')]:
 raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(OUT/(name+'.ogg')),'-f','f32le','-ac','1','-ar',str(SR),'-']);y=np.frombuffer(raw,dtype=np.float32);i=int(at*SR);n=min(len(y),len(a)-i);a[i:i+n]+=y[:n,None]*.25
encode('demo_the_quay',fade(a,1000),'audition',-18)
(ROOT/'source/audio_mapping.json').write_text(json.dumps({'seed':SEED,'sampleRate':SR,'key':'D Dorian','files':rows},indent=2))

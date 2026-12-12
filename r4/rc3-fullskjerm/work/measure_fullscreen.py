from egl_helpers import *
import csv
from PIL import ImageDraw,ImageFont,ImageOps
# Use the actual shaders from the generated source, with deterministic phase values.
new=prog((P/'preview_after.glsl').read_text());aa=prog((P/'fxaa_full.glsl').read_text());game=prog(es3((P/'game_after.glsl').read_text()));comp=prog(es3((P/'compose.glsl').read_text()));present=prog(es3((P/'present_full.glsl').read_text()));glow=prog((P/'preview_glow.glsl').read_text());print('PASS all six GLSL programs compile/link',flush=True)
# Separate emitted RGB from attenuation/vignette using zero volume texture and
# exact same final-pass shader. No base pixels, vignette or bloom counted as light.
W,H=360,432;GW,GH=360,640
modes=[(12,'Original'),(0,'Lyskatedral'),(1,'Safirekko'),(2,'Prismeblomst'),(3,'Nordlysslor'),(6,'Solkrone')]
peaks={12:.67,0:.64,1:.58,2:.62,3:.60,6:.31};colors=[(.95,.55,.18),(.22,.78,.63),(.42,.34,.91),(.85,.27,.43)]
images=P/'full_stills';images.mkdir(exist_ok=True)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
def target(w,h):
 tex=make_tex(w,h);fb=U();genfb(1,C.byref(fb));bindfb(0x8D40,fb.value);attachtex(0x8D40,0x8CE0,0x0DE1,tex,0);assert fbstatus(0x8D40)==0x8CD5;bindfb(0x8D40,0);return tex,fb.value
tex,fb=target(W,H);gt,gf=target(W//2,H//2);gtl,gfl=target(W//3,H//3)
clearcolor=bind(G,'glClearColor',None,F,F,F,F);clear=bind(G,'glClear',None,U)
empty,ef=target(1,1);bindfb(0x8D40,ef);clearcolor(0.,0.,0.,0.);clear(0x4000);bindfb(0x8D40,0)
def smooth(x):x=min(1,max(0,x));return x*x*(3-2*x)
def phase(ms,m,quiet=False):
 start,peak,sheet,end=(250,700,1500,2200) if quiet else (250,1350,3400,4400)
 r=smooth((ms-start)/(peak-start));fade=1-smooth((ms-sheet)/(end-sheet));hold=min(1,max(0,(ms-peak)/(sheet-peak)))
 return (peaks[m] if quiet else peaks[m]*r+hold*.035, .54 if quiet else ms/4400, r*fade*(.85 if quiet else 1))
def roomvals(m,ms,bright=1.,origin=(.5,.48),quiet=False):
 local,t,g=phase(ms,m,quiet);return {'sourceUv':origin,'roomMode':float(m),'roomTime':float(t),'roomGain':float(g),'roomBrightness':float(bright),**{'roomColor'+str(i):v for i,v in enumerate(colors)}}
def preview(m,ms,low=False,bright=1.,room=True):
 local,t,g=phase(ms,m);vals={'res':(W,H),'yaw':math.radians(36),'pitch':math.radians(13),'progress':float(local),'mode':float(m),'layoutMode':0.,'quality':float(low),'fill':.84,'brightness':float(bright),'motion':float(g)}
 bindfb(0x8D40,fb);uniforms(new,vals);paint(W,H)
 tgt,fbo,ww,hh=(gtl,gfl,W//3,H//3) if low else (gt,gf,W//2,H//2)
 bindfb(0x8D40,fbo);active(0x84C0);bindtex(0x0DE1,tex);uniforms(glow,{'source':0,'res':(ww,hh),'quality':float(low)});paint(ww,hh)
 bindfb(0x8D40,0);active(0x84C1);bindtex(0x0DE1,tgt);rv=roomvals(m,ms,bright)
 if not room:rv['roomGain']=0.
 uniforms(aa,{'source':0,'glow':1,'res':(W,H),**rv});paint(W,H);active(0x84C0)
 return frame(W,H)
def emission(m,ms,w,h,bright=1.,origin=(.5,.48),quiet=False):
 bindfb(0x8D40,0);active(0x84C0);bindtex(0x0DE1,empty);uniforms(present,{'volume':0,**roomvals(m,ms,bright,origin,quiet)});paint(w,h);return frame(w,h)
def metrics(im):
 x=np.asarray(im)[:,:,:3]/255.;lum=x@np.array([.2126,.7152,.0722]);mask=lum>=8/255;return {'coverage_8_255':round(float(mask.mean()*100),3),'coverage_16_255':round(float((lum>=16/255).mean()*100),3),'edge_min_pct':round(min(float(mask[0].mean()),float(mask[-1].mean()),float(mask[:,0].mean()),float(mask[:,-1].mean()))*100,3),'mean_luma':round(float(lum.mean()),4),'white_clip_pct':round(float(np.all(x>=.98,axis=2).mean()*100),3)}
rows=[];times=[]
for m,name in modes:
 for ms,tag in [(0,'start'),(800,'build'),(2350,'peak'),(3900,'fade'),(4400,'end')]:
  im=preview(m,ms);im.convert('RGB').save(images/f'{name}_{tag}.jpg',quality=95)
  if tag=='peak':
   e=emission(m,ms,W,H);e.save(images/f'{name}_preview_emission.png')
   base=preview(m,ms,room=False);base.save(images/f'{name}_preview_base.png')
   a=np.asarray(im)[:,:,:3].astype(float);b=np.asarray(base)[:,:,:3].astype(float);delta=np.max(np.abs(a-b),axis=2);print(name,'actual preview final delta coverage >=8/255',round(float((delta>=8).mean()*100),2),flush=True)
   rows.append({'effect':name,'scene':'preview','brightness':100,'ms':ms,**metrics(e),'final_rgb_delta_8':round(float((delta>=8).mean()*100),3)})
 for brightness in [.7,1.,1.3]:
  for ox,oy,label in [(.5,.48,'center'),(.5,.62,'high_board'),(.30,.35,'offset_board')]:
   for ms in [1350,2350,3400]:
    e=emission(m,ms,GW,GH,brightness,(ox,oy));rows.append({'effect':name,'scene':'game_room_pass_'+label,'brightness':int(brightness*100),'ms':ms,**metrics(e)})
    if brightness==1. and label=='center' and ms==2350:e.save(images/f'{name}_game_emission.png')
  for label in ['preview']:
   e=emission(m,2350,W,H,brightness);rows.append({'effect':name,'scene':label+'_room_pass','brightness':int(brightness*100),'ms':2350,**metrics(e)})
  e=emission(m,900,GW,GH,brightness,quiet=True);rows.append({'effect':name,'scene':'game_room_pass_reduced','brightness':int(brightness*100),'ms':900,**metrics(e)})
 for low in [False,True]:
  # Match actual preview DPR reduction using actual render path and sample count.
  # This isolated benchmark fixes output pixel size to compare shader workload;
  # lower DPR benefit is measured separately in live device QA.
  tt=[]
  for j in range(5):
   t0=time.perf_counter();preview(m,2350,low);tt.append((time.perf_counter()-t0)*1000)
  ee=[]
  for j in range(5):
   t0=time.perf_counter();emission(m,2350,GW,GH);ee.append((time.perf_counter()-t0)*1000)
  times.append({'effect':name,'low':low,'preview_360x432_ms':round(float(np.median(tt[1:])),2),'room_pass_360x640_ms':round(float(np.median(ee[1:])),2)})
 print(name,'room at peak',metrics(emission(m,2350,GW,GH)),flush=True)
# Actual game volume + compose + room pass using synthetic depth; board is NOT a real WebGL play scene.
# Half-resolution and low-resolution source with full-resolution final pass.
game_times=[]
for m,name in modes:
 for low in [False,True]:
  w,h=(round(GW*.32),round(GH*.32)) if low else (GW//2,GH//2)
  near,far=.1,100.;f=1/math.tan(math.radians(40)/2);proj=np.array([[f/(GW/GH),0,0,0],[0,f,0,0],[0,0,(far+near)/(near-far),2*far*near/(near-far)],[0,0,-1,0]],np.float32);cam=np.eye(4,dtype=np.float32);cam[2,3]=8.;inv=cam@np.linalg.inv(proj);depth_val=((proj@np.array([0,0,-8,1]))[2]/8+1)*.5
  arr=np.ones((h,w),np.float32);arr[h//3:2*h//3,w//4:3*w//4]=depth_val;active(0x84C0);depth=make_tex(w,h,arr,True);vtex,vfb=target(w,h);rtex,rfb=target(w,h);local,t,g=phase(2350,m);tt=[]
  for j in range(5):
   t0=time.perf_counter();bindfb(0x8D40,vfb);active(0x84C0);bindtex(0x0DE1,depth);uniforms(game,{'sceneDepth':0,'clipToLocal':inv,'eyeLocal':(0.,0.,8.),'mode':float(m),'progress':float(local),'quality':float(low),'brightness':1.,'motion':float(g),'sigFloor':-1.10,'sigTop':1.22,**{'sigColor'+str(i):v for i,v in enumerate(colors)}});paint(w,h)
   bindfb(0x8D40,rfb);bindtex(0x0DE1,vtex);uniforms(comp,{'volume':0,'sourceUv':(.5,.48),'quality':float(low)});paint(w,h)
   bindfb(0x8D40,0);bindtex(0x0DE1,rtex);uniforms(present,{'volume':0,**roomvals(m,2350)});paint(GW,GH);tt.append((time.perf_counter()-t0)*1000)
  game_times.append({'effect':name,'low':low,'volume_resolution':f'{w}x{h}','output_resolution':f'{GW}x{GH}','volume_compose_room_ms':round(float(np.median(tt[1:])),2)})
  if not low:frame(GW,GH).save(images/f'{name}_game_synthetic_depth.png')
# Assemble sheets from actual direct shader frames, no mock game screenshots.
def sheet(file,paths,labels,cols,width=216,grey=False,title=''):
 thumbs=[]
 for p in paths:
  im=Image.open(p).convert('RGB');im=ImageOps.grayscale(im).convert('RGB') if grey else im;im.thumbnail((width,420));thumbs.append(im)
 hh=max(i.height for i in thumbs);rr=math.ceil(len(thumbs)/cols);out=Image.new('RGB',(cols*(width+14)+14,rr*(hh+34)+56),(13,19,33));d=ImageDraw.Draw(out);d.text((14,14),title,font=font,fill='white')
 for i,(im,l) in enumerate(zip(thumbs,labels)):
  x=14+(i%cols)*(width+14);y=44+(i//cols)*(hh+34);out.paste(im,(x+(width-im.width)//2,y));d.text((x,y+hh+5),l,font=small,fill='white')
 out.save(P/file,quality=94)
for grey in [False,True]:
 suffix='gratoner' if grey else 'farge'
 sheet(f'Atelier_topp_{suffix}.jpg',[images/f'{n}_peak.jpg' for _,n in modes],[n for _,n in modes],3,grey=grey,title='Atelier – faktisk GLSL-forhandsvisning, t = 2.35 s')
 sheet(f'Romlag_spill_{suffix}.jpg',[images/f'{n}_game_synthetic_depth.png' for _,n in modes],[n for _,n in modes],3,grey=grey,title='Spillshader med syntetisk dybde – IKKE faktisk spillbilde')
sheet('Tidsforlop_Atelier.jpg',[images/f'{n}_{t}.jpg' for _,n in modes for t in ['start','build','peak','fade','end']],[f'{n}: {label}' for _,n in modes for label in ['0.0 s','0.8 s','2.35 s','3.9 s','4.4 s']],5,176,title='Resultatkort i spill: 3.40 s – uttoning til 4.40 s')
fields=sorted({k for row in rows for k in row});fout=(P/'coverage.csv').open('w',newline='');wr=csv.DictWriter(fout,fieldnames=fields);wr.writeheader();wr.writerows(rows);fout.close()
(P/'fullscreen_metrics.json').write_text(json.dumps({'renderer':getstr(0x1F01).decode(),'threshold':'emitted Rec.709 luma >= 8/255; excludes vignette and base scene; 16/255 also reported','preview':times,'game_shader_only':game_times,'coverage':rows},indent=2))
print('PASS metrics and still sheets',flush=True)

import numpy as np, cv2, math
rng=np.random.default_rng(3)
W,H=2400,1800
y=np.linspace(0,1,H)[:,None]; x=np.linspace(0,1,W)[None,:]
# base gradient: deep navy at top to teal-blue near horizon (bottom)
top=np.array([0.018,0.022,0.06]); mid=np.array([0.03,0.06,0.13]); hor=np.array([0.07,0.16,0.22])
t=y**1.6
sky=(top*(1-t)[...,None]+mid*t[...,None])*np.ones((1,W,1))
sky+= (hor-mid)*np.clip((y-0.75)/0.25,0,1)[...,None]**2
# stars
st=np.zeros((H,W),np.float32)
n=4200;xs=rng.integers(0,W,n);ys=(rng.random(n)**1.3*H*0.92).astype(int);b=rng.random(n)**6
for xx,yy,bb in zip(xs,ys,b):
    st[yy,xx]+=0.25+2.5*bb
big=rng.choice(n,60,replace=False)
glow=cv2.GaussianBlur(st,(0,0),1.0)*1.8+cv2.GaussianBlur(st*(st>1.2),(0,0),4)*3
stars=np.repeat(glow[...,None],3,2)*np.array([0.9,0.95,1.0])
# milky band
mb=np.exp(-((y-0.18-0.25*x)/0.10)**2)*(0.5+0.5*cv2.GaussianBlur(rng.random((H,W)).astype(np.float32),(0,0),25)*2)
sky+=mb[...,None]*np.array([0.03,0.035,0.06])
# aurora curtains: bright green lower edge, rays rising with variable length, violet tops
def lowfreq(n,sig):
    v=cv2.GaussianBlur(rng.random((1,n)).astype(np.float32),(0,0),sig)[0];return (v-v.min())/(np.ptp(v)+1e-6)
def curtain(amp,freq,phase,yc,col_lo,col_hi,inten,ray_len):
    yy=np.arange(H)[:,None]/H; xx=np.arange(W)[None,:]/W
    path=yc+amp*np.sin(2*math.pi*(freq*xx+phase))+0.4*amp*np.sin(2*math.pi*(2.3*freq*xx+phase*1.9))
    d=yy-path
    L=ray_len*(0.45+1.1*lowfreq(W,40)**1.2)[None,:]
    up=np.clip(-d,0,None)
    ray=np.exp(-up/L)*(d<=0)
    edge=np.exp(-(d/0.012)**2)
    stri=(0.35+1.0*lowfreq(W,1.6)**2)[None,:]*(0.6+0.4*lowfreq(W,6))[None,:]
    patch=(0.25+0.95*lowfreq(W,90)**1.4)[None,:]
    m=(ray*stri*0.9+edge*1.2)*patch
    h=np.clip(up/(L*1.6),0,1)  # 0 at edge, 1 high up
    col=np.array(col_lo)[None,None,:]*(1-h)[...,None]+np.array(col_hi)[None,None,:]*h[...,None]
    m=cv2.GaussianBlur(m.astype(np.float32),(0,0),2.2)
    return m[...,None]*col*inten
aur=curtain(0.07,0.9,0.15,0.50,[0.2,1.0,0.55],[0.55,0.25,0.9],0.62,0.16)
aur+=curtain(0.05,1.3,0.6,0.40,[0.25,0.95,0.7],[0.45,0.3,1.0],0.30,0.12)
glowA=cv2.GaussianBlur(aur.astype(np.float32),(0,0),35)
aur=aur+glowA*0.9
import sys
if len(sys.argv)>1: aur=aur*0
img=sky+stars*(1-np.clip(aur.mean(2,keepdims=True)*2,0,0.7))+aur
img=np.clip(img,0,1)
# to sRGB 8-bit (already in display-ish space)
cv2.imwrite(sys.argv[1] if len(sys.argv)>1 else 'sky.png',(img[...,::-1]**(1/1.0)*255).astype(np.uint8))
0 and cv2.imwrite('sky_s.png',cv2.resize((img[...,::-1]*255).astype(np.uint8),(600,450)))
# mountains: two silhouettes as RGBA
def ridge(seed,base,amp,rough):
    r=np.random.default_rng(seed);xs=np.linspace(0,1,W)
    h=np.zeros(W)
    for k,a in enumerate([1,0.5,0.25,0.12,0.06]):
        f=2**k*rough; ph=r.random()*10
        h+=a*np.abs(np.sin(xs*f*math.pi+ph))**1.3
    h=base-amp*h/h.max()
    return h
for name,seed,base,amp,col,soft in [('far',5,0.86,0.16,(0.10,0.14,0.22),3),('near',9,0.95,0.13,(0.03,0.04,0.07),1.2)]:
    hh=ridge(seed,base,amp,3.0)
    yy=np.arange(H)[:,None]/H
    a=(yy>hh[None,:]).astype(np.float32)
    a=cv2.GaussianBlur(a,(0,0),soft)
    rgb=np.ones((H,W,3))*np.array(col)
    # rim light on top edge (aurora lit)
    edge=np.exp(-((yy-hh[None,:])/0.004)**2)*(yy>hh[None,:])
    rgb+=edge[...,None]*np.array([0.1,0.35,0.3])*0.6
    out=np.dstack([rgb[...,::-1]*255,a*255]).astype(np.uint8)
    cv2.imwrite(f'mtn_{name}.png',out)

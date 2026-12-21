import cv2,numpy as np
S=1024
L=cv2.imread('lantern.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255
a=L[...,3:4];rgb=L[...,:3]
# bloom from the lantern's bright parts
bright=np.clip((rgb-0.55)/0.45,0,1)**1.4*rgb*a
small=cv2.resize(bright,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA)
g=cv2.GaussianBlur(small,(0,0),14)*1.1+cv2.GaussianBlur(small,(0,0),4)*0.5
g=cv2.resize(g,(S,S))
# fit lantern into the adaptive-icon safe zone
ys,xs=np.where(a[...,0]>0.05);x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
cx,cy=(x0+x1)/2,(y0+y1)/2;scale=0.68*S/max(x1-x0,y1-y0)
M=np.float32([[scale,0,S/2-cx*scale],[0,scale,S/2-cy*scale+10]])
warp=lambda im:cv2.warpAffine(im,M,(S,S),flags=cv2.INTER_AREA if scale<1 else cv2.INTER_CUBIC)
rgbw,aw,gw=warp(rgb*a),warp(a),warp(g)
if aw.ndim==2: aw=aw[...,None]
# background: deep night with aurora and a few stars
yy,xx=np.mgrid[0:S,0:S]/S
bg=np.zeros((S,S,3),np.float32)
top=np.array([0.10,0.05,0.035]);bot=np.array([0.035,0.02,0.012])  # BGR
bg+=top*(1-yy[...,None])+bot*yy[...,None]
sky=cv2.imread('/home/claude/lantern4/sky.png').astype(np.float32)/255
band=sky[int(0.22*sky.shape[0]):int(0.62*sky.shape[0]), int(0.25*sky.shape[1]):int(0.75*sky.shape[1])]
band=cv2.resize(band,(S,int(S*0.62)))
mask=np.clip(1-((np.arange(band.shape[0])/band.shape[0]-0.45)/0.55)**2,0,1)[:,None,None]
bg[0:band.shape[0]]+=band*mask*0.9
glow=np.exp(-(((xx-0.5)/0.32)**2+((yy-0.62)/0.22)**2))[...,None]*np.array([0.10,0.20,0.35])
bg+=glow
vign=1-0.45*(((xx-0.5)/0.7)**2+((yy-0.5)/0.7)**2);bg*=vign[...,None]
bg=np.clip(bg,0,1)
# foreground layer: lantern plus its glow (glow kept as soft alpha)
ga=np.clip(gw.max(2,keepdims=True)*1.4,0,1)
fg_rgb=rgbw+gw*(1-aw)            # premultiplied
fg_a=np.clip(aw+ga*(1-aw),0,1)
fg_straight=np.where(fg_a>1e-4,fg_rgb/np.maximum(fg_a,1e-4),0)
fg=np.dstack([np.clip(fg_straight,0,1),fg_a])
cv2.imwrite('icon-foreground.png',(fg*255).astype(np.uint8))
cv2.imwrite('icon-background.png',(bg*255).astype(np.uint8))
full=bg*(1-fg_a)+fg_rgb
full=1-(1-full)*(1-np.clip(gw*0.4,0,1))
cv2.imwrite('icon.png',(np.clip(full,0,1)*255).astype(np.uint8))
# previews: circle and squircle at several sizes
def mask_circle(im,s):
    im=cv2.resize(im,(s,s),interpolation=cv2.INTER_AREA);m=np.zeros((s,s),np.float32);cv2.circle(m,(s//2,s//2),s//2,1,-1,cv2.LINE_AA);return im*m[...,None]+(1-m[...,None])*np.array([0.25,0.22,0.2])
full8=np.clip(full,0,1)
# adaptive icons show the middle 66.7%: crop like the launcher does
crop=full8
row=[mask_circle(crop,s) for s in (384,192,96,48)]
H=384;canvas=np.ones((H,384+192+96+48+50,3))*np.array([0.25,0.22,0.2]);x=0
for r in row: canvas[0:r.shape[0],x:x+r.shape[1]]=r;x+=r.shape[1]+16
cv2.imwrite('preview.png',(canvas*255).astype(np.uint8))

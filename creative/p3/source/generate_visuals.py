"""Original Glasslight P3 paper-cut production generator. Python 3; PNG export via CairoSVG.
All geometry and textures created here; no imported art. 480x960 coordinate space.
"""
from pathlib import Path
import random, math, json
import cairosvg
ROOT=Path(__file__).resolve().parents[1]; W=ROOT/'assets/world'; G=ROOT/'assets/glass'; W.mkdir(parents=True,exist_ok=True); G.mkdir(parents=True,exist_ok=True)
R=random.Random(120126)
V='0 0 480 960'
def svg(body,view=V):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">{body}</svg>'
def path(d,f,s='none',sw=1,extra=''):return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-linejoin="round" {extra}/>'
def rect(x,y,w,h,f,extra=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{f}" {extra}/>'
def circle(x,y,r,f,extra=''):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {extra}/>'
def write(p,b,view=V,png=False):
 p.write_text(svg(b,view));
 if png:cairosvg.svg2png(url=str(p),write_to=str(p.with_suffix('.png')),output_width=512 if view==V else 256,output_height=1024 if view==V else 256)
def grain(x,y,w,h,count,colors,op=.18):
 return ''.join(path(f'M{a:.1f} {b:.1f}l{R.uniform(1,4):.1f} {R.uniform(-.8,.8):.1f}','none',R.choice(colors),R.uniform(.25,.65),f'opacity="{op}"') for a,b in [(R.uniform(x,x+w),R.uniform(y,y+h)) for _ in range(count)])
def shadow(d):return path(d,'#101b25',extra='transform="translate(5 9)" opacity=".65"')+path(d,'#1a2632',extra='transform="translate(2 3)" opacity=".5"')
# Eight separable depth planes, no filter/shadow runtime requirement.
layers=[]
def layer(name,body,depth):
 write(W/(name+'.svg'),body,png=True); layers.append({'id':name,'depth':depth,'svg':f'assets/world/{name}.svg','texture':f'assets/world/{name}.png'})
sky=rect(0,0,480,960,'#243542')+path('M0 0H480V175Q350 201 250 169T0 194Z','#293d49')+path('M0 194Q120 161 250 182T480 175V300H0Z','#304651')+circle(415,174,25,'#c6c5b1')+circle(423,169,25,'#293d49')+grain(0,0,480,330,780,['#a8b3b1','#10252e'],.13)
layer('00_sky',sky,-8)
mountains=path('M0 293L42 235 85 257 141 163 197 239 238 207 282 254 350 174 407 242 480 206V490H0Z','#364e5a')+path('M0 349L74 272 113 292 186 227 255 296 303 249 366 309 428 237 480 278V490H0Z','#425c67')+path('M105 210L141 163 197 239 154 209 142 223 132 205Z','#71818a')+path('M326 205L350 174 407 242 365 213 351 223Z','#74828a')+path('M0 390Q160 350 280 383T480 363V515H0Z','#283f4b')
layer('01_fjord',mountains,-7)
water=path('M0 378Q130 356 247 381T480 364V643H0Z','#314b55')
for _ in range(160):
 x=R.uniform(-20,480);y=R.uniform(390,605);water+=path(f'M{x:.1f} {y:.1f}h{R.uniform(4,38):.1f}','none',R.choice(['#526872','#243d49','#6b7b79']),R.uniform(.5,1.6), 'opacity=".55"')
# distant bell house visible from start, deliberately unlit
water+=path('M205 399V314H222V288L243 266 265 288V314H280V399Z','#1c303a')+path('M218 314L243 291 268 314Z','#89928c')+rect(238,319,10,29,'#11232c')+path('M233 333Q243 317 253 333V343H233Z','#6d7876')+path('M198 399H289L296 405H190Z','#172d36')
layer('02_harbour',water,-6)
# Street base is cool gray paper, intentionally not pure white even after completion.
street=shadow('M0 506L179 391 287 393 480 514V960H0Z')+path('M0 506L179 391 287 393 480 514V960H0Z','#7c8988')+path('M0 574L184 412 284 412 480 588V960H0Z','#687b80')+path('M0 605L190 425 276 425 480 605V960H0Z','#728389')
for j in range(19):
 y=442+(j/18)**1.7*518; left=190-(y-425)*.48;right=276+(y-425)*.48;street+=path(f'M{left:.1f} {y:.1f}Q240 {y-9:.1f} {right:.1f} {y:.1f}','none','#53676e',1.2)
 for k in range(5):
  x=left+(right-left)*(k+.5+(j%2)*.2)/5;street+=path(f'M{x:.1f} {y:.1f}l{(x-240)*.035:.1f} {5+(y-425)*.05:.1f}','none','#53676e',.8)
street+=grain(0,540,480,420,1100,['#d3d5c7','#253d47'],.19)
layer('03_street',street,-4)
# Building geometry: independent paper silhouettes, cut siding and window recesses.
# Each facade is a custom silhouette, not cloned blocks.
def house(x,y,w,h,wall,roof,kind=0):
 # front plane; slight extruded right-hand return plane
 edge=y+h; peak=x+w*(.43 if kind%2 else .53); rise=w*(.44 if kind%3==0 else .32)
 silhouette=f'M{x} {edge}V{y}L{peak} {y-rise} {x+w} {y}V{edge}Z'
 b=shadow(silhouette)+path(silhouette,wall)+path(f'M{x+w} {y}l{w*.16} {-w*.09}v{h}l{-w*.16} {w*.09}Z','#34444c')
 # thick cut-paper eave and shadow
 b+=path(f'M{x-7} {y+5}L{peak} {y-rise-7} {x+w+7} {y+4}l-4 8L{peak} {y-rise+8} {x-4} {y+13}Z',roof)
 b+=path(f'M{x-7} {y+2}L{peak} {y-rise-9} {x+w+7} {y+2}l-10 1L{peak} {y-rise+1} {x+1} {y+7}Z','#a0a9a2')
 # clapboard strips, cut-edge irregularity
 for yy in range(int(y+18),int(edge-5),11):
  b+=path(f'M{x+3} {yy}H{x+w-3}','none','#253743',.8, 'opacity=".65"')+path(f'M{x+3} {yy+1.5}H{x+w-3}','none','#9b9b8c',.55,'opacity=".22"')
 b+=rect(x+4,y+7,4,h-8,'#293d45')+rect(x+w-7,y+8,4,h-8,'#2d3e44')
 # chimney and small gable vent
 b+=path(f'M{x+w*.76} {y-rise*.75}v-28h13v35Z','#394b51')+rect(x+w*.76-2,y-rise*.75-30,17,4,'#939b95')
 b+=path(f'M{peak-7} {y-rise*.45}h14v19h-14Z','#243741')+path(f'M{peak-7} {y-rise*.45+4}h14m-14 5h14','none','#71807e',1)
 b+=path(f'M{x-5} {edge-2}H{x+w+5}v7H{x-5}Z','#41545b')
 return b
# facade locations intentionally stagger around street opening.
far=house(132,300,68,162,'#536a70','#344d55',1)+house(296,317,72,164,'#59696b','#394c56',2)+house(65,336,84,192,'#455e68','#2c414b',0)+house(357,350,95,194,'#52646b','#293f49',3)
layer('04_far_houses',far,-3)
near=house(-28,287,154,360,'#55656a','#2a414a',1)+house(366,298,142,354,'#626b69','#34474f',0)
# workshop sign carved paper, shutters, steps; foreground-scale details
near+=path('M10 335h83v28H10Z','#263a43','#84938e',1)+path('M17 340h69v18H17Z','none','#677b7d',.8)+ '<text x="51" y="352" fill="#bdc0a9" font-size="9" font-family="serif" text-anchor="middle" letter-spacing="1">LYKTEMAKER</text>'
near+=path('M20 643h92l12 13H4Z','#4b5c62')+path('M4 656h120l12 8H-5Z','#65777a')+path('M376 650h82l16 12H363Z','#475b61')
layer('05_near_houses',near,-2)
# Window geometry and exact matching warm overlays; individual cutout masks by site.
win_specs=[('first-window',14,380,47,69),('first-entrance',74,383,35,52),('first-entrance',51,528,44,112),('opposite-lantern',391,387,50,70),('opposite-lantern',455,386,33,51),('corner-window',373,513,43,62),('corner-window',421,519,43,62),('joined-street',148,348,31,46),('joined-street',310,360,31,45),('joined-street',93,411,23,32),('joined-street',377,433,22,32)]
def window(x,y,w,h,lit=False,door=False):
 f='#d0ab6d' if lit else '#172c38'; outline='#b8a787' if lit else '#84908b'; b=rect(x-3,y-3,w+6,h+7,'#22353c')+rect(x,y,w,h,f)+rect(x+2,y+2,w-4,h-4,'#b78050' if lit else '#243944')
 if door:
  b+=rect(x+5,y+6,w-10,h*.39,'#edcf91' if lit else '#213640')+path(f'M{x+5} {y+h*.53}H{x+w-5}V{y+h-7}H{x+5}Z','#705a46' if lit else '#34434a','#3e4747',1)+circle(x+w-9,y+h*.57,1.6,'#c5ac76')
 else:
  b+=path(f'M{x+3} {y+3}H{x+w-3}V{y+h-3}H{x+3}Z', '#e6c68b' if lit else '#243944')
  if lit:
   b+=path(f'M{x+3} {y+3}Q{x+w*.35} {y+h*.3} {x+7} {y+h-3}H{x+3}Z','#9b6955')+path(f'M{x+w-3} {y+3}Q{x+w*.65} {y+h*.3} {x+w-7} {y+h-3}H{x+w-3}Z','#9b6955')
   if w>40:b+=circle(x+w*.55,y+h*.60,4,'#73533f')+path(f'M{x+w*.55-7} {y+h-4}q1 {-h*.35} 7 {-h*.35}t7 {h*.35}Z','#73533f')
  b+=path(f'M{x+w/2} {y+1}V{y+h-1}M{x+1} {y+h*.48}H{x+w-1}','none','#4a443d' if lit else '#65777a',2)
 b+=path(f'M{x-4} {y+h+2}H{x+w+4}v3H{x-4}Z',outline)
 return b
windows=''.join(window(x,y,w,h,False,site=='first-entrance' and h>90) for site,x,y,w,h in win_specs)
layer('06_windows',windows,-1)
# Foreground: rail, snowbanks, rope bollards, tactile footprints. Main lantern in separate hero layer.
fg=path('M0 671Q60 643 123 680L83 762 0 790Z','#9ba6a0')+path('M480 675Q420 652 364 684L390 779 480 811Z','#929e9a')+path('M0 776Q43 751 88 765L47 869 0 884Z','#879795')+path('M480 798L397 772 430 900 480 917Z','#899995')
for x,y in [(25,710),(72,690),(425,693),(467,729)]:
 fg+=path(f'M{x-6} {y+70}v-62l6 -7 7 7v62Z','#394950')+path(f'M{x-5} {y+7}l5 -5 5 5Z','#b0b5a9')+path(f'M{x-9} {y+22}h18','none','#88765c',3)
fg+=path('M25 735Q47 756 72 715M425 718Q448 754 467 754','none','#554e43',3)+path('M25 733Q47 754 72 713M425 716Q448 752 467 752','none','#95856b',1)
for i in range(11):
 x=150+(-1)**i*11+i*6;y=910-i*15;fg+=f'<ellipse cx="{x}" cy="{y}" rx="4.5" ry="9" fill="#4d656c" opacity=".48" transform="rotate({-17 if i%2 else 15} {x} {y})"/>'
fg+=grain(0,675,95,250,280,['#c4c8bc','#435b63'],.2)+grain(387,675,93,250,280,['#c4c8bc','#435b63'],.2)
layer('07_foreground',fg,0)
# authored localized overlays and alpha masks (matching geometry). No full-screen additive wash.
world={}
for site in ['first-window','first-pane','first-entrance','opposite-lantern','corner-window','joined-street']:
 b=''; mask='';
 for ss,x,y,w,h in win_specs:
  if ss!=site:continue
  # small warm paper reflection immediately below each window; no clipped snow whites
  b+=path(f'M{x} {y+h}H{x+w}l{w*.38} 24h{-w*1.76}Z','#bda06f',extra='opacity=".17"')+window(x,y,w,h,True,site=='first-entrance' and h>90)
  mask+=rect(x,y,w,h,'#ffffff')
 if site=='first-window':
  b+=path('M15 456q22 7 43 0','none','#b6a17e',2)+path('M32 365q5 -10 10 0','none','#aa966e',1)
 if site=='first-pane':
  # new mounted face represented by lantern resource, plus a tiny pool on snow
  b+=path('M127 710L183 673 243 681 204 728Z','#b79c69',extra='opacity=".18"');mask+=path('M127 710L183 673 243 681 204 728Z','#ffffff')
 if site=='first-entrance':
  b+=circle(73,513,11,'none',extra='stroke="#839176" stroke-width="5"')+circle(73,524,3,'#ad6650')+path('M82 257q-15 -16 2 -30q16 -13 1 -31q12 7 14 24t-10 36Z','#b0b8ad',extra='opacity=".26"')+path('M24 650L104 649 143 706 10 697Z','#c2a674',extra='opacity=".23"')
 if site=='opposite-lantern':b+=path('M381 651L448 649 480 710 347 712Z','#c4a570',extra='opacity=".22"')
 if site=='corner-window':b+=path('M373 580L461 581 480 619 353 623Z','#be9c65',extra='opacity=".22"')
 if site=='joined-street':b+=path('M112 590L173 522 310 524 374 590 294 569 238 549 184 565Z','#c3a575',extra='opacity=".18"')
 write(W/(site+'.svg'),b,png=True);write(W/(site+'_mask.svg'),mask,png=True);world[site]={'overlay':f'assets/world/{site}.png','svg':f'assets/world/{site}.svg','mask':f'assets/world/{site}_mask.png'}
# Paper grain tile, 8 glass families with shape signatures and different luminance.
pal=['#9d805a','#63817b','#977276','#78849e','#b0a078','#56717c','#a78772','#777f64']
for i,col in enumerate(pal):
 rr=random.Random(511+i); b=rect(0,0,128,128,col)
 # glass: optical waviness in bent strokes and irregular facets, no uniform generic noise.
 for k in range(28):
  x=rr.uniform(-25,128);y=rr.uniform(-10,128);length=rr.uniform(14,70)
  if i%4==0:d=f'M{x:.1f} {y:.1f}q{length*.5:.1f} -8 {length:.1f} 1'
  elif i%4==1:d=f'M{x:.1f} {y:.1f}q-8 {length*.5:.1f} 1 {length:.1f}'
  elif i%4==2:d=f'M{x:.1f} {y:.1f}q{length*.5:.1f} {length*.1:.1f} {length:.1f} {length*.65:.1f}'
  else:d=f'M{x:.1f} {y:.1f}q{length*.45:.1f} {-length*.25:.1f} {length*.65:.1f} {-length:.1f}'
  b+=path(d,'none', '#f5e5bd' if k%2 else '#172c36',rr.uniform(.5,2.4),f'opacity="{rr.uniform(.16,.39):.2f}"')
 if i>=4:
  for x in range(10,128,23):
   for y in range(10,128,23):b+=circle(x,y,1.4,'#ece3c9',extra='opacity=".45"')
 b+=path('M1 126V1H126','none','#e7d8ae',2,'opacity=".45"')+path('M2 127H127V2','none','#192a31',2,'opacity=".65"')
 write(G/f'glass_{i}.svg',b,'0 0 128 128',True)
paper=rect(0,0,128,128,'#8a9690')+grain(0,0,128,128,900,['#c5c9b9','#425963'],.31)
write(G/'paper_grain.svg',paper,'0 0 128 128',True)
lead=rect(0,0,128,128,'#4b4841')+grain(0,0,128,128,520,['#b6aa88','#202b2e'],.38)+path('M1 127V1H127','none','#aa9570',2)+path('M2 127H127V2','none','#252f31',3)
write(G/'lead_material.svg',lead,'0 0 128 128',True)
# Frost crystals, edge rooted, 4 variants; separate from light/correctness.
for v in range(4):
 rr=random.Random(900+v);b=rect(0,0,128,128,'#c9d6d1','opacity=".18"')
 for j in range(23):
  edge=j%4; a=rr.uniform(0,128);x,y,angle=[(a,0,math.pi/2),(128,a,math.pi),(a,128,-math.pi/2),(0,a,0)][edge];angle+=rr.uniform(-.6,.6);L=rr.uniform(12,46)
  ex=x+math.cos(angle)*L;ey=y+math.sin(angle)*L;b+=path(f'M{x:.1f} {y:.1f}L{ex:.1f} {ey:.1f}','none','#e2eae3',1.2,'opacity=".85"')
  for frac in [.37,.66,.87]:
   bx=x+(ex-x)*frac;by=y+(ey-y)*frac
   for s in [-1,1]:
    aa=angle+s*.8;ll=L*(1-frac)*.52;b+=path(f'M{bx:.1f} {by:.1f}l{math.cos(aa)*ll:.1f} {math.sin(aa)*ll:.1f}','none','#e5eee9',.8)
 b+=path('M44 44L84 84M84 44L44 84','none','#f4f3e7',2.7,'opacity=".85"')
 write(G/f'frost_{v}.svg',b,'0 0 128 128',True)
# glass light icon and given-light lock, contrast independent of color.
light=path('M64 20Q77 47 88 62Q101 88 80 104Q64 115 48 104Q26 89 40 62Z','#f2dba1','#fff1cd',2)+path('M64 56Q72 72 76 82Q78 94 64 99Q50 94 52 82Z','#fff5d8')+path('M34 112H94','none','#ad8050',3)
write(G/'light.svg',light,'0 0 128 128',True);write(G/'given.svg',light+rect(91,92,21,19,'#35494e', 'rx="2"')+path('M96 92v-6q5 -9 11 0v6','none','#e8e0c9',3),'0 0 128 128',True)
write(G/'conflict.svg',path('M7 7H121V121H7Z','none','#ffcfad',5)+path('M10 24L24 10M104 10l14 14M10 104l14 14M104 118l14 -14','none','#752f2f',5),'0 0 128 128',True)
write(G/'hint.svg',path('M5 28V5H28M100 5H123V28M123 100V123H100M28 123H5V100','none','#fff1c9',5),'0 0 128 128',True)
# Projection geometry, reusable bounded ellipses/polygon with gradient authored in SVG.
projection='<defs><radialGradient id="p"><stop stop-color="#dab97e" stop-opacity=".48"/><stop offset=".62" stop-color="#c69c68" stop-opacity=".21"/><stop offset="1" stop-color="#b69264" stop-opacity="0"/></radialGradient></defs><ellipse cx="64" cy="64" rx="62" ry="36" fill="url(#p)"/>'+path('M35 58L61 46 93 57 70 69Z','#e6bd85',extra='opacity=".18"')
write(G/'projection.svg',projection,'0 0 128 128',True)
# hero lantern cap and base, hand-authored metal folds, rivets, hook. Focus cap intentionally shallow.
cap=path('M6 67L32 40 69 24H187L224 40 250 67 239 76H17Z','#342f2c','#191f25',2)+path('M32 40L69 24H187L224 40 208 48H47Z','#a58963')+path('M17 69H239V77H17Z','#ac916c')+path('M32 40L47 48 17 69H6Z','#655545')+path('M224 40L208 48 239 69H250Z','#5b5144')+path('M106 25V15Q128 -5 150 15V25','none','#b09a77',5)
for x in [26,75,181,230]:cap+=circle(x,70,2.5,'#e1c7a1')
write(G/'lantern_cap.svg',cap,'0 0 256 80')
base=path('M10 3H246L237 20 216 29H40L19 20Z','#4e4439','#21282b',2)+path('M10 3H246L240 12H16Z','#b19a72')+path('M40 29H216V34H40Z','#232e32')+path('M104 34H152V45H104Z','#5b5144')
for x in [32,224]:base+=circle(x,15,2.6,'#c1a980')
write(G/'lantern_base.svg',base,'0 0 256 46')
(ROOT/'source/visual_mapping.json').write_text(json.dumps({'viewBox':[0,0,480,960],'layers':layers,'worldChanges':world,'anchors':{'lantern':[240,558],'projection':[240,730],'nextLandmark':[243,333]},'glassPalette':pal,'seed':120126,'textureEstimateRGBABytes':(8+12)*512*1024*4+(8+4+5)*256*256*4},indent=2))

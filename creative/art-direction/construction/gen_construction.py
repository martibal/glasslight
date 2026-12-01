"""Glasslight: construction drawing of the three-sided lantern (parametric). All measures in mm.
Run: python3 gen_construction.py board.json  ->  lantern_construction.svg"""
import json, math, sys
B = json.load(open(sys.argv[1]))
# ---- parameters (the single source of truth; see table on the sheet)
P = dict(W=700, n=5, strap=30, thin=8, thick=24, band=50, base_t=40, base_over=45, eave_over=90, fascia=30,
         pitch=35, ring_d=140, ring_w=16, finial_d=50, post_d=70, collar_d=110, post_top=1100, bracket_drop=250, icicle_max=120)
W, n, h = P['W'], P['n'], P['strap']
L = W + 2 * h                       # triangle edge at the glass plane
a = L / (2 * math.sqrt(3))          # apothem: centre -> glass plane
R = L / math.sqrt(3)                # circumradius: centre -> corner (hinge axis)
ae = a + P['eave_over']; cap_h = ae * math.tan(math.radians(P['pitch']))
z_base = P['post_top']; z_glass0 = z_base + P['base_t'] + P['band']; z_glass1 = z_glass0 + W
z_eave = z_glass1 + P['band']; z_apex = z_eave + P['fascia'] + cap_h
D = dict(L=L, a=a, R=R, cap_h=cap_h, z_glass0=z_glass0, z_glass1=z_glass1, z_centre=(z_glass0 + z_glass1) / 2, z_apex=z_apex,
         total=z_apex + P['finial_d'] + P['ring_d'], pitch_cell=W / n, gap_unfolded=2 * h)
out = []; A = out.append
INK, MID, LIGHT, BRASS, PAPER = '#1d2330', '#5b6577', '#a9b2c2', '#b08a3e', '#f5f2ea'
def T(x, y, s, size=13, anchor='start', w=400, col=INK): A(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="{w}" text-anchor="{anchor}" fill="{col}">{s}</text>')
def Lw(x1, y1, x2, y2, col=INK, w=1.2, dash=None): A(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def poly(pts, fill='none', col=INK, w=1.2, dash=None): A('<polygon points="' + ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts) + f'" fill="{fill}" stroke="{col}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')
def dim(x1, y1, x2, y2, label, off=14, size=11):
    dx, dy = x2 - x1, y2 - y1; l = math.hypot(dx, dy); nx, ny = -dy / l * off, dx / l * off
    Lw(x1, y1, x1 + nx, y1 + ny, MID, .6); Lw(x2, y2, x2 + nx, y2 + ny, MID, .6); Lw(x1 + nx * .8, y1 + ny * .8, x2 + nx * .8, y2 + ny * .8, MID, .8)
    for (px, py) in [(x1 + nx * .8, y1 + ny * .8), (x2 + nx * .8, y2 + ny * .8)]: A(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="1.8" fill="{MID}"/>')
    ang = math.degrees(math.atan2(dy, dx)); ang = ang - 180 if ang > 90 else ang + 180 if ang < -90 else ang
    cx, cy = (x1 + x2) / 2 + nx * 1.25, (y1 + y2) / 2 + ny * 1.25
    A(f'<text x="{cx:.1f}" y="{cy:.1f}" font-size="{size}" fill="{MID}" text-anchor="middle" transform="rotate({ang:.1f} {cx:.1f} {cy:.1f})">{label}</text>')
SW, SH = 1700, 1180
A(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SW} {SH}" font-family="DejaVu Sans, sans-serif"><rect width="{SW}" height="{SH}" fill="{PAPER}"/>')
T(40, 48, 'Glasslight · Tresidig lanterne · konstruksjonstegning', 22, w=700)
T(40, 72, 'Parametrisk (gen_construction.py). Mål i mm. Styrer geometri, rutenett og hengsler; designarket styrer materialer og håndverk.', 12.5, col=MID)

# ---- A: front elevation (face 0 straight on), scale s
s, ox, gy = 0.34, 205, 1120                   # ox = centre line, gy = ground
Y = lambda z: gy - z * s
T(40, 110, 'A  Oppriss, flate 0 rett forfra  1:~3', 14, w=700)
Lw(60, gy, 350, gy, MID, 1)
# post, collar, brackets
pr = P['post_d'] / 2 * s; A(f'<rect x="{ox-pr:.1f}" y="{Y(z_base):.1f}" width="{2*pr:.1f}" height="{z_base*s:.1f}" fill="#d9dce2" stroke="{INK}"/>')
cr = P['collar_d'] / 2 * s; zc = z_base - P['bracket_drop']; A(f'<rect x="{ox-cr:.1f}" y="{Y(zc)-6:.1f}" width="{2*cr:.1f}" height="12" fill="#d9dce2" stroke="{INK}"/>')
for sg in (-1, 1):   # corners seen front-on sit at ±L/2
    x2 = ox + sg * (L / 2) * s * .92
    A(f'<path d="M{ox+sg*cr:.1f},{Y(zc):.1f} C{ox+sg*cr*2.2:.1f},{Y(zc)-20:.1f} {x2:.1f},{Y(z_base)+40:.1f} {x2:.1f},{Y(z_base):.1f}" fill="none" stroke="{INK}" stroke-width="2"/>')
    A(f'<circle cx="{ox+sg*cr*2.3:.1f}" cy="{Y(zc)-14:.1f}" r="5" fill="none" stroke="{INK}" stroke-width="2"/>')
# base plate, bands, glass, cap (front silhouette: width = edge length + overhangs)
bw = (a + P['base_over']) * math.sqrt(3) * s   # front edge half-length of the offset base triangle
A(f'<rect x="{ox-bw:.1f}" y="{Y(z_base+P["base_t"]):.1f}" width="{2*bw:.1f}" height="{P["base_t"]*s:.1f}" fill="#cfd3da" stroke="{INK}"/>')
fw = L / 2 * s
for z0 in (z_base + P['base_t'], z_glass1):
    A(f'<rect x="{ox-fw:.1f}" y="{Y(z0+P["band"]):.1f}" width="{2*fw:.1f}" height="{P["band"]*s:.1f}" fill="#d6d0c2" stroke="{INK}"/>')
    Lw(ox - fw, Y(z0 + P['band']) + 2, ox + fw, Y(z0 + P['band']) + 2, BRASS, 1.6)
# glass grid of face 0 from the board
gx0, gw = ox - W / 2 * s, W * s; cp = gw / n
reg = B['reg']; N2 = n * n
def drawface(x0, y0, size, f, lw=1.0):
    c = size / n
    for r in range(n):
        for col in range(n):
            i = f * N2 + r * n + col; g = 40 + (reg[i] * 47) % 140
            A(f'<rect x="{x0+col*c:.1f}" y="{y0+r*c:.1f}" width="{c:.1f}" height="{c:.1f}" fill="hsl({(reg[i]*67)%360},28%,{78-(reg[i]%3)*6}%)"/>')
    for r in range(n):
        for col in range(n):
            i = f * N2 + r * n + col
            if col < n - 1:
                thick = reg[i] != reg[i + 1]; Lw(x0 + (col + 1) * c, y0 + r * c, x0 + (col + 1) * c, y0 + (r + 1) * c, INK, (P['thick'] if thick else P['thin']) * size / W * lw)
            if r < n - 1:
                thick = reg[i] != reg[i + n]; Lw(x0 + col * c, y0 + (r + 1) * c, x0 + (col + 1) * c, y0 + (r + 1) * c, INK, (P['thick'] if thick else P['thin']) * size / W * lw)
    for i in B['given']:
        if i // N2 == f:
            r, col = (i % N2) // n, i % n; cx, cy = x0 + (col + .5) * c, y0 + (r + .5) * c
            A(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{c*.36:.1f}" fill="#fff3d6" stroke="{BRASS}" stroke-width="{max(1.5,c*.06):.1f}"/>')
    A(f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{size:.1f}" height="{size:.1f}" fill="none" stroke="{INK}" stroke-width="{P["thick"]*size/W:.1f}"/>')
drawface(gx0, Y(z_glass1), gw, 0)
# corner straps visible at the face edges
for sg in (-1, 1):
    x = ox + sg * (W / 2 + h / 2) * s; A(f'<rect x="{x-h/2*s:.1f}" y="{Y(z_glass1):.1f}" width="{h*s:.1f}" height="{W*s:.1f}" fill="#e3cf9b" stroke="{INK}" stroke-width=".8"/>')
    for k in range(3): A(f'<rect x="{x-h/2*s-1:.1f}" y="{Y(z_glass1)+ (k*0.4+0.08)*W*s:.1f}" width="{h*s+2:.1f}" height="{0.12*W*s:.1f}" fill="#c9a85d" stroke="{INK}" stroke-width=".6"/>')
# cap: eave fascia + pyramid (front silhouette)
ew = ae * math.sqrt(3) * s   # front edge half-length of the eave triangle
A(f'<rect x="{ox-ew:.1f}" y="{Y(z_eave+P["fascia"]):.1f}" width="{2*ew:.1f}" height="{P["fascia"]*s:.1f}" fill="#cfd3da" stroke="{INK}"/>')
poly([(ox - ew, Y(z_eave + P['fascia'])), (ox + ew, Y(z_eave + P['fascia'])), (ox, Y(z_apex))], '#c3c8d1')
A(f'<circle cx="{ox:.1f}" cy="{Y(z_apex)-P["finial_d"]/2*s:.1f}" r="{P["finial_d"]/2*s:.1f}" fill="#e3cf9b" stroke="{INK}"/>')
A(f'<circle cx="{ox:.1f}" cy="{Y(z_apex)-(P["finial_d"]+P["ring_d"]/2)*s:.1f}" r="{(P["ring_d"]-P["ring_w"])/2*s:.1f}" fill="none" stroke="{INK}" stroke-width="{P["ring_w"]*s:.1f}"/>')
# icicle zones (corners only)
for sg in (-1, 1): poly([(ox + sg * ew - 2, Y(z_eave)), (ox + sg * ew - 8, Y(z_eave)), (ox + sg * ew - 5, Y(z_eave - P['icicle_max']))], '#ffffff', MID, .8)
# dims
dx_ = 30
dim(dx_, Y(z_base), dx_, Y(0), f'{z_base:.0f}', 10)
dim(dx_, Y(z_glass1), dx_, Y(z_glass0), f'glass {W}', 10)
dim(dx_, Y(z_apex), dx_, Y(z_glass1), f'{z_apex-z_glass1:.0f}', 10)
dim(gx0, Y(z_glass0) + 18, gx0 + gw, Y(z_glass0) + 18, f'W = {W}  (5 × {W/n:.0f})', -6)
dim(ox - fw, Y(z_glass0) + 44, ox + fw, Y(z_glass0) + 44, f'L = {L:.0f} (glass + 2 × bånd)', -6)
T(ox, Y(z_apex) - (P['finial_d'] + P['ring_d']) * s - 12, f'total {D["total"]:.0f}', 11, 'middle', col=MID)
T(400, 1170, 'Kamera i Focus: høyde mellom glassmidt −70 og glassmidt. Kappe og istapper skjuler aldri øverste rad.', 10.5, col=MID)

# ---- B: plan
px, py, ps = 560, 330, 0.36
T(400, 110, 'B  Plan ovenfra, hengselakser og utbretting  1:~3', 14, w=700)
cor = [(px + R * ps * math.sin(math.radians(60 + 120 * k)), py + R * ps * math.cos(math.radians(60 + 120 * k))) for k in range(3)]
# face f normal angle f*120 deg (face 0 toward viewer = +y on paper)
def pt(ang, rad): return (px + rad * ps * math.sin(math.radians(ang)), py + rad * ps * math.cos(math.radians(ang)))
eav = [pt(60 + 120 * k, (a + P['eave_over']) * 2) for k in range(3)]
poly(eav, 'none', LIGHT, 1, '6 4'); poly([pt(60 + 120 * k, R + P['base_over'] * 2) for k in range(3)], 'none', MID, .8, '2 3')
poly(cor, '#e9edf3', INK, 2)
for f in range(3):
    c1, c2 = cor[(f + 2) % 3], cor[f % 3]
    # glass span inside straps
    ux, uy = (c2[0] - c1[0]) / (L * ps), (c2[1] - c1[1]) / (L * ps)
    g1 = (c1[0] + ux * h * ps, c1[1] + uy * h * ps); g2 = (c2[0] - ux * h * ps, c2[1] - uy * h * ps)
    Lw(*g1, *g2, '#3a7ca5', 4)
    mx, my = pt(f * 120, a + 70); T(mx, my + 4, f'flate {f}', 11, 'middle', w=700)
for k, c in enumerate(cor): A(f'<circle cx="{c[0]:.1f}" cy="{c[1]:.1f}" r="6" fill="#e3cf9b" stroke="{INK}" stroke-width="1.5"/>')
Lw(px, py, *pt(0, a), MID, 1, '4 3'); T(px + 6, py + a * ps / 2 + 4, f'a = {a:.1f}', 11, col=MID)
Lw(px, py, *cor[1], MID, 1, '4 3'); T((px + cor[1][0]) / 2 - 64, (py + cor[1][1]) / 2, f'R = {R:.1f}', 11, col=MID)
A(f'<circle cx="{px}" cy="{py}" r="3" fill="{INK}"/>')
# unfold of face 1 about the corner between face 0 and face 1 (cor[0]): rotate 120° to become coplanar with face 0
hx, hy = cor[0]; f1a, f1b = cor[0], cor[1]
ang0 = math.atan2(f1b[1] - hy, f1b[0] - hx); ang1 = math.atan2(cor[2][1] - hy, cor[2][0] - hx) + math.pi   # direction continuing face 0 beyond the corner
endp = (hx + L * ps * math.cos(ang1), hy + L * ps * math.sin(ang1)); Lw(hx, hy, *endp, '#3a7ca5', 2, '7 4')
rr = L * ps * .55; A(f'<path d="M{hx+rr*math.cos(ang0):.1f},{hy+rr*math.sin(ang0):.1f} A{rr:.1f},{rr:.1f} 0 0 0 {hx+rr*math.cos(ang1):.1f},{hy+rr*math.sin(ang1):.1f}" fill="none" stroke="{BRASS}" stroke-width="1.5" marker-end="url(#ar)"/>')
T(hx + 30, hy - 120, '120° om hjørneaksen →', 11, col=BRASS, w=700); T(hx + 30, hy - 104, 'flate 1 i samme plan som flate 0', 11, col=MID)
T(400, 520, f'Hjørnevinkel 60° · hengselakse = hjørnelinjen i glassplanet · utbrettet gap mellom glassflater = 2 × {h} = {2*h} mm', 11, col=MID)
T(400, 537, 'Stiplet grå: kappe-takfot (overheng 90).  Prikket: fotplate.  Blå: glass (W).  Messing: hengsel/hjørnestolpe.', 11, col=MID)

# ---- D: details
dx0 = 1110; T(dx0, 110, 'D  Detaljer  1:1 (skjematisk)', 14, w=700)
# came section
T(dx0, 140, 'Bly (sett forfra, glassplanet)', 12, w=700)
yy = 160
for i, (lab, wv) in enumerate([('tynt bly i region · 8', P['thin']), ('tykt bly · 24 (≥ 3 × tynt), messingkant 3', P['thick'])]):
    y = yy + i * 70
    A(f'<rect x="{dx0}" y="{y}" width="120" height="48" fill="hsl(190,28%,72%)"/><rect x="{dx0+120+wv*2}" y="{y}" width="120" height="48" fill="hsl({190 if i==0 else 30},28%,72%)"/>')
    A(f'<rect x="{dx0+120}" y="{y}" width="{wv*2}" height="48" fill="{INK}"/>')
    if i: A(f'<rect x="{dx0+120}" y="{y}" width="6" height="48" fill="{BRASS}"/><rect x="{dx0+120+wv*2-6}" y="{y}" width="6" height="48" fill="{BRASS}"/>')
    T(dx0 + 300, y + 28, lab, 11)
# hinge
T(dx0, 330, 'Hjørne / hengsel (plan, 2:1)', 12, w=700)
hx0, hy0 = dx0 + 120, 420
for sgn in (-1, 1):
    ang = math.radians(90 + sgn * 30)   # faces leave the corner at ±30° from the corner bisector (60° interior)
    ex, ey = hx0 + 150 * math.cos(ang) * -1, hy0 + 150 * math.sin(ang)
    Lw(hx0, hy0, hx0 - 90 * math.cos(ang), hy0 + 90 * math.sin(ang), '#3a7ca5', 6)
A(f'<circle cx="{hx0}" cy="{hy0}" r="11" fill="#e3cf9b" stroke="{INK}" stroke-width="1.5"/><circle cx="{hx0}" cy="{hy0}" r="2.5" fill="{INK}"/>')
T(hx0 + 170, hy0 - 10, 'knokens akse = hjørnelinjen', 11); T(hx0 + 170, hy0 + 6, f'synlig bånd per flate ≤ {h} (≤ 1,5 × tykt bly)', 11)
T(hx0 + 170, hy0 + 22, 'båndet ligger utenfor glassflaten W: kantceller fri', 11)
# states
T(dx0, 530, 'Celletilstander (form, ikke bare farge)', 12, w=700)
st = [('utent', None), ('lys', 'light'), ('frost', 'frost'), ('gitt lys', 'given'), ('konflikt', 'conflict')]
for k, (lab, kind) in enumerate(st):
    x, y, c = dx0 + k * 100, 550, 72
    A(f'<rect x="{x}" y="{y}" width="{c}" height="{c}" fill="hsl(190,30%,{38 if kind is None else 60}%)" stroke="{INK}" stroke-width="3"/>')
    if kind in ('light', 'given', 'conflict'): A(f'<circle cx="{x+c/2}" cy="{y+c/2}" r="16" fill="#fff6dc"/><circle cx="{x+c/2}" cy="{y+c/2}" r="26" fill="#ffd98a" opacity=".35"/>')
    if kind == 'given': A(f'<circle cx="{x+c/2}" cy="{y+c/2}" r="{c*.36}" fill="none" stroke="{BRASS}" stroke-width="4"/>')
    if kind == 'frost':
        for q in range(6): Lw(x + c/2, y + c/2, x + c/2 + 28 * math.cos(q * math.pi / 3), y + c/2 + 28 * math.sin(q * math.pi / 3), '#ffffff', 2)
    if kind == 'conflict': Lw(x + 12, y + c - 12, x + c - 12, y + 12, '#e8eef8', 3); Lw(x + 30, y + 40, x + 46, y + 30, '#e8eef8', 2)
    T(x + c / 2, y + c + 18, lab, 11, 'middle')
T(dx0, 690, 'Lys varmer de 8 naboene (berøringsregelen). Utent ≈ 35–45 % av tent luminans.', 10.5, col=MID)

# ---- C: development of a real joined board (Q05 / l101)
cy0 = 868; cs = 0.36; fs = W * cs; gap = 2 * h * cs; cx0 = 440
T(400, cy0 - 30, 'C  Utbrettet: de tre flatene i samme plan (faktisk brett Q05 · l101), radene ligger på linje over hjørnene', 14, w=700)
for f in range(3):
    x = cx0 + f * (fs + gap); drawface(x, cy0, fs, f)
    T(x + fs / 2, cy0 + fs + 20, f'flate {f}', 12, 'middle', w=700)
    if f < 2:
        A(f'<rect x="{x+fs:.1f}" y="{cy0:.1f}" width="{gap:.1f}" height="{fs:.1f}" fill="#e3cf9b" stroke="{INK}" stroke-width=".8"/>')
        for r in range(n):   # a region that continues round the corner: rivets on the strap
            i, j = f * N2 + r * n + n - 1, (f + 1) * N2 + r * n
            if reg[i] == reg[j]:
                for yy2 in (.3, .7): A(f'<circle cx="{x+fs+gap/2:.1f}" cy="{cy0+(r+yy2)*fs/n:.1f}" r="3" fill="{BRASS}" stroke="{INK}" stroke-width=".6"/>')
# wrap: face 2 -> face 0
x = cx0 + 3 * (fs + gap) - gap
T(x + 8, cy0 + 20, '→ flate 0', 11, col=MID); T(cx0 - 8, cy0 + 20, 'flate 2 ←', 11, 'end', col=MID)
T(400, cy0 + fs + 30, 'Nagler på hjørnebåndet = regionen fortsetter rundt hjørnet (tynt bly). Messingkrage = gitt lys. Regionfarger her er skjematiske.', 11, col=MID)
# ---- table
tx, ty = 40, 1150 - 18
rows = [f'W {W}', f'n 5 (Q04–Q06) / 4 (Q01–Q03)', f'celle {W/5:.0f} / {W/4:.0f}', f'L {L:.0f}', f'a {a:.1f}', f'R {R:.1f}', f'bånd {h}', f'tynt/tykt bly {P["thin"]}/{P["thick"]}',
        f'takfot +{P["eave_over"]}, fall {P["pitch"]}°', f'glass {z_glass0:.0f}–{z_glass1:.0f} over bakken', f'midt {D["z_centre"]:.0f}']
A('<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#b08a3e"/></marker></defs>')
T(1110, 712, 'Nøkkelmål', 12, w=700)
for k, rw in enumerate(rows): T(1110 + (k % 2) * 270, 732 + (k // 2) * 17, rw, 11)
A('</svg>')
open('lantern_construction.svg', 'w').write('\n'.join(out))
json.dump({'parameters': P, 'derived': D}, open('lantern_construction.json', 'w'), indent=1)
print(json.dumps({k: round(v, 1) for k, v in D.items()}))

"""Glasslys P3 - cut-paper UI icons. 48 x 48, one colour (currentColor), drawn as filled shapes
so they read like paper cut-outs; the tag they sit on supplies the hard offset shadow.
Output: icons/<name>.svg and icons/sprite.svg (symbols)."""
import os, math

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'icons')
os.makedirs(OUT, exist_ok=True)


def arc_band(cx, cy, r0, r1, a0, a1, n=24):
    a = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
    outer = [(cx + r1 * math.cos(t), cy + r1 * math.sin(t)) for t in a]
    inner = [(cx + r0 * math.cos(t), cy + r0 * math.sin(t)) for t in a[::-1]]
    return outer + inner


def d(pts):
    return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + ' Z'


def star(cx, cy, r, k=6, inner=0.45):
    return [(cx + math.cos(i * math.pi / k - math.pi / 2) * (r if i % 2 == 0 else r * inner), cy + math.sin(i * math.pi / k - math.pi / 2) * (r if i % 2 == 0 else r * inner)) for i in range(2 * k)]


ICONS = {
    # the street: a gabled house with a lit window, and a chevron back
    'street': [d([(20, 40), (20, 22), (31, 12), (42, 22), (42, 40)]), d([(28, 28), (34, 28), (34, 34), (28, 34)])[:-1] + 'Z', d([(13, 16), (5, 24), (13, 32), (15, 30), (9, 24), (15, 18)])],
    # undo: a three-quarter ring with an arrow head
    'undo': [d(arc_band(26, 26, 10, 15, math.radians(-200), math.radians(60))), d([(4, 23), (16, 16), (16, 30)])],
    # hint: a small lantern with three rays
    'hint': [d([(19, 18), (29, 18), (31, 36), (17, 36)]), d([(17, 18), (24, 11), (31, 18)]), d([(21, 38), (27, 38), (27, 42), (21, 42)]),
             d([(8, 14), (14, 19), (12, 21), (6, 16)]), d([(40, 14), (42, 16), (36, 21), (34, 19)]), d([(23, 3), (25, 3), (25, 9), (23, 9)])],
    # settings: three slider rails with knobs at different positions
    'settings': [d([(6, 12), (42, 12), (42, 14), (6, 14)]), d([(6, 23), (42, 23), (42, 25), (6, 25)]), d([(6, 34), (42, 34), (42, 36), (6, 36)]),
                 d([(14, 8), (20, 8), (20, 18), (14, 18)]), d([(30, 19), (36, 19), (36, 29), (30, 29)]), d([(20, 30), (26, 30), (26, 40), (20, 40)])],
    # sound effects: a struck glass with two rings
    'sound': [d([(14, 8), (30, 8), (27, 24), (23, 26), (23, 36), (29, 40), (15, 40), (21, 36), (21, 26), (17, 24)]),
              d(arc_band(26, 16, 10, 12, math.radians(-50), math.radians(50))), d(arc_band(26, 16, 15, 17, math.radians(-45), math.radians(45)))],
    # music: two joined notes
    'music': [d([(16, 34)] + [(13 + 4 * math.cos(t), 36 + 3.2 * math.sin(t)) for t in [i / 12 * 2 * math.pi for i in range(12)]]),
              d([(32, 30)] + [(29 + 4 * math.cos(t), 32 + 3.2 * math.sin(t)) for t in [i / 12 * 2 * math.pi for i in range(12)]]),
              d([(16, 36), (16, 10), (33, 6), (33, 32), (31, 32), (31, 10), (18, 13), (18, 36)])],
    # haptics: a phone with two pulse arcs
    'haptics': [d([(17, 6), (31, 6), (31, 42), (17, 42)]) + ' ' + d([(20, 10), (28, 10), (28, 36), (20, 36)]),
                d(arc_band(24, 24, 12, 14, math.radians(150), math.radians(210))), d(arc_band(24, 24, 12, 14, math.radians(-30), math.radians(30))),
                d(arc_band(24, 24, 17, 19, math.radians(155), math.radians(205))), d(arc_band(24, 24, 17, 19, math.radians(-25), math.radians(25)))],
    # motion: a snowflake (when off, the UI shows it with a strike, not this file)
    'motion': [d(star(24, 24, 18, 6, 0.28))],
}

sprite = ['<svg xmlns="http://www.w3.org/2000/svg" style="display:none">']
for name, paths in ICONS.items():
    body = ''.join(f'<path d="{p}" fill-rule="evenodd"/>' for p in paths)
    with open(os.path.join(OUT, f'{name}.svg'), 'w') as fh:
        fh.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="currentColor">{body}</svg>\n')
    sprite.append(f'<symbol id="i-{name}" viewBox="0 0 48 48">{body}</symbol>')
sprite.append('</svg>')
with open(os.path.join(OUT, 'sprite.svg'), 'w') as fh:
    fh.write('\n'.join(sprite) + '\n')
print(len(ICONS), 'icons')

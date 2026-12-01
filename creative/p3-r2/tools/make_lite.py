"""Mobile-weight JPEG copies of the glass and paper textures used by the reference (assets/lite)."""
import os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', 'assets')
for root, sub, q, size in [('glass', True, 82, 512), ('paper', False, 80, 512)]:
    base = os.path.join(A, root)
    for dirpath, _, files in os.walk(base):
        for f in files:
            if not f.endswith('.png') or (root == 'glass' and f not in ('albedo.png', 'normal.png')):
                continue
            src = os.path.join(dirpath, f); rel = os.path.relpath(src, A)
            dst = os.path.join(A, 'lite', rel[:-4] + '.jpg'); os.makedirs(os.path.dirname(dst), exist_ok=True)
            Image.open(src).convert('RGB').resize((size, size), Image.LANCZOS).save(dst, quality=q)
print('lite textures written')

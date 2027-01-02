"""Soft glow around the lit glass: python3 tools/menu/bloom.py in.png out.png"""
import sys
from PIL import Image, ImageFilter, ImageChops
im = Image.open(sys.argv[1]).convert('RGB')
w, h = im.size
hi = im.point(lambda v: max(0, v - 120) * 2)
small = hi.resize((w // 4, h // 4), Image.BILINEAR)
g1 = small.filter(ImageFilter.GaussianBlur(6)).resize((w, h), Image.BILINEAR)
g2 = small.filter(ImageFilter.GaussianBlur(22)).resize((w, h), Image.BILINEAR)
glow = ImageChops.add(g1.point(lambda v: v * 0.5), g2.point(lambda v: v * 0.7))
ImageChops.screen(im, glow).save(sys.argv[2])

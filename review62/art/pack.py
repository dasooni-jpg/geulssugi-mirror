# 렌더한 PNG → 웹용 WebP.  python pack.py <PNG 폴더> <img 폴더>
import sys, os; from PIL import Image
src, dst = sys.argv[1:3]
for f in sorted(os.listdir(src)):
    im = Image.open(f'{src}/{f}').convert('RGBA'); n = f[:-4]
    if n.startswith('p_'): im = im.crop(im.getbbox()); im.thumbnail((400, 420), Image.LANCZOS); im.save(f'{dst}/{n}.webp', quality=90, method=6)
    else: im = im.convert('RGB'); im.save(f'{dst}/{n}.webp', quality=90, method=6)

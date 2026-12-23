# 렌더한 PNG 를 webp 로 줄여 ../art 에 넣음. 사용: python pack.py <png 폴더> ../art
import sys, os, glob
from PIL import Image
src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True); tot = 0
for f in sorted(glob.glob(src + '/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f)
    if n[0] == 's': im = im.resize((520, 520), Image.LANCZOS)
    if n[0] == 's':   # 그림자 가장자리가 네모로 보이지 않게 흐려 줌
        import numpy as np
        a = np.asarray(im).astype(float); H, W = a.shape[:2]; X = np.minimum(np.arange(W), W - 1 - np.arange(W)) / 60; Y = (H - 1 - np.arange(H)) / 60; k = np.clip(X, 0, 1)[None, :] * np.clip(Y, 0, 1)[:, None]
        al = a[..., 3]; a[..., 3] = np.where(al < 200, np.clip(al - 14, 0, 255) * 1.05 * k, al).clip(0, 255); im = Image.fromarray(a.astype('uint8'))
    if n[0] == 'r': im = im.resize((960, 880), Image.LANCZOS)
    if im.mode == 'RGBA' and n[0] in 'sr' and im.getextrema()[3][0] == 255: im = im.convert('RGB')
    o = f'{dst}/{n}.webp'; im.save(o, quality=84 if n == 'village' else 82, method=6); tot += os.path.getsize(o); print(n, im.size, os.path.getsize(o) // 1024, 'KB')
print('모두', tot // 1024, 'KB')

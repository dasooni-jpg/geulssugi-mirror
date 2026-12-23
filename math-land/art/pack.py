# 렌더한 그림을 앱에 넣을 크기로 묶음: python pack.py <렌더 폴더> <public 폴더>
import sys, os, math
import numpy as np
from PIL import Image, ImageFilter, ImageChops
src, out = sys.argv[1:3]
def im(n): return Image.open('%s/%s.png' % (src, n)).convert('RGBA')
def small(a, w): # 투명한 가장자리에 검은 테가 생기지 않게 알파를 곱해서 줄임
    h = round(a.height * w / a.width); p = np.asarray(a).astype(float); p[..., :3] *= p[..., 3:] / 255
    ch = [np.asarray(Image.fromarray(p[..., i].astype('float32')).resize((w, h), Image.LANCZOS)) for i in range(4)]; al = np.clip(ch[3], 0, 255)
    return Image.fromarray(np.dstack([np.clip(c * 255 / np.maximum(al, 1), 0, 255) for c in ch[:3]] + [al]).astype('uint8'), 'RGBA')
def save(a, n, q): p = '%s/%s.webp' % (out, n); a.save(p, 'WEBP', quality=q, method=6, alpha_quality=90); print(n, a.size, os.path.getsize(p) // 1024, 'KB')
# 칸: 가로 6 × 세로 5 (빈 땅 / 모둠 땅 / 별 땅 / 본부 / 별 칸)
rows = [['n%d' % i for i in range(6)], ['o%d' % i for i in range(6)], ['g%d' % i for i in range(6)], ['h%d' % i for i in range(6)], ['s']]
a = Image.new('RGBA', (168 * 6, 224 * 5))
for y, r in enumerate(rows):
    for x, n in enumerate(r): a.paste(small(im(n), 168), (x * 168, y * 224))
save(a, 'tiles', 84)
a = Image.new('RGBA', (6 * 256, 320))
for i in range(6): a.paste(small(im('c%d' % i), 256), (i * 256, 0))
save(a, 'castles', 84)
a = Image.new('RGBA', (6 * 220, 260))
for i in range(6): a.paste(small(im('a%d' % i), 220), (i * 220, 0))
save(a, 'animals', 84); save(small(im('a_ship'), 180), 'boat', 84)
a = Image.new('RGBA', (6 * 320, 466)) # 시상식에서 크게 보일 동물
for i in range(6): a.paste(im('a%d' % i).crop((60, 30, 380, 496)), (i * 320, 0))
save(a, 'dance', 84)
a = Image.new('RGBA', (3 * 220, 220))
for i in range(3): a.paste(small(im('m%d' % i), 220), (i * 220, 0))
save(a, 'medals', 84)
for n in (1, 2, 3): save(small(im('p%d' % n), 560), 'podium%d' % n, 82)
# 섬: 둘레에 얕은 물과 흰 물결을 두름
a = im('island'); pad = 60; b = Image.new('RGBA', (a.width + pad * 2, a.height + pad * 2)); b.paste(a, (pad, pad)); al = b.getchannel('A').point(lambda v: 255 if v > 200 else 0)
def grow(k): return al.filter(ImageFilter.GaussianBlur(k)).point(lambda v: 255 if v > 14 else 0).filter(ImageFilter.GaussianBlur(2))
base = Image.new('RGBA', b.size, (130, 232, 232, 0)); glow = grow(26).filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .75)); base.putalpha(glow)
for k, o in ((9, .85), (19, .4)):
    g = grow(k); ring = ImageChops.subtract(g, g.filter(ImageFilter.MinFilter(9))); f = Image.new('RGBA', b.size, (255, 255, 255, 0)); f.putalpha(ring.point(lambda v: int(v * o))); base.alpha_composite(f)
base.alpha_composite(b); save(base, 'island', 80)
# 제목: 흰 테두리와 짙은 그림자
def title(n, name):
    a = im(n); b = Image.new('RGBA', (a.width + 60, a.height + 60)); b.paste(a, (30, 30)); al = b.getchannel('A')
    fat = lambda k: al.filter(ImageFilter.GaussianBlur(k)).point(lambda v: max(0, min(255, (v - 22) * 12))).filter(ImageFilter.GaussianBlur(1))
    c = Image.new('RGBA', b.size)
    for dy, col, k in ((14, (20, 48, 74, 255), 15), (0, (20, 48, 74, 255), 15), (0, (255, 255, 255, 255), 11)):
        l = Image.new('RGBA', b.size, col); l.putalpha(fat(k)); c.alpha_composite(l, (0, dy)) if dy else c.alpha_composite(l)
    c.alpha_composite(b); c = c.crop(c.getbbox()); save(small(c, 900), name, 86)
title('logo', 'logo'); title('logo_en', 'logo-en')
h = Image.open(src + '/hero.png').convert('RGB'); save(h.crop((0, 64, 1920, 1080)), 'hero', 80)   # 수평선 위 빈 띠는 잘라 냄
# 바다: 이어 붙여도 티가 나지 않는 잔물결
n = 384; R = np.random.default_rng(7); pts = R.random((26, 2)) * n; yy, xx = np.mgrid[0:n, 0:n].astype(float); u = 2 * np.pi / n; xx, yy = xx + 11 * np.sin(yy * u * 3) + 5 * np.sin(xx * u * 5 + yy * u * 2), yy + 9 * np.sin(xx * u * 3 + 1) + 5 * np.sin(yy * u * 6 + xx * u); xx %= n; yy %= n; d = []
for px, py in pts: dx = np.abs(xx - px); dx = np.minimum(dx, n - dx); dy = np.abs(yy - py); dy = np.minimum(dy, n - dy); d.append(np.hypot(dx, dy * 1.5))
d = np.sort(np.array(d), 0); e = np.exp(-((d[1] - d[0]) / 8) ** 2); k = np.clip(d[0] / 90, 0, 1)[..., None]
col = np.array([58, 186, 214]) * (1 - k) + np.array([48, 172, 206]) * k; col = col + (np.array([205, 246, 250]) - col) * (e * .15)[..., None]
save(Image.fromarray(col.astype('uint8')), 'sea', 70)

# -*- coding: utf-8 -*-
"""
다람노트 Worker 빌드:  python3 build.py
  app.html + seed.json + icon.png  →  daramnote-worker.js (Cloudflare 에 올리는 파일 하나)
seed.json 이 없으면 seed.py 를 먼저 실행함. icon.png 가 없으면 새로 그림(Pillow 필요).
"""
import base64, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)

if not os.path.exists("seed.json"):
    subprocess.check_call([sys.executable, "seed.py"])

if not os.path.exists("icon.png"):
    from PIL import Image, ImageDraw
    S = 180
    img = Image.new("RGB", (S, S))
    d = ImageDraw.Draw(img)
    for y in range(S):  # 위→아래 남색 그라데이션
        t = y / S
        d.line([(0, y), (S, y)], fill=(int(18 + 30 * t), int(32 + 60 * t), int(78 + 90 * t)))
    # 도토리 몸통
    d.ellipse([52, 70, 128, 160], fill=(214, 140, 62))
    d.ellipse([60, 78, 90, 120], fill=(236, 172, 96))
    # 도토리 모자
    d.pieslice([42, 44, 138, 112], 180, 360, fill=(110, 68, 36))
    d.rectangle([42, 76, 138, 90], fill=(110, 68, 36))
    for x in range(50, 134, 12):
        d.line([(x, 56), (x + 8, 88)], fill=(140, 92, 52), width=3)
    d.rounded_rectangle([86, 26, 96, 50], radius=4, fill=(90, 54, 28))
    img.save("icon.png", optimize=True)

html = open("app.html", encoding="utf-8").read()
seed = json.load(open("seed.json", encoding="utf-8"))
icon = base64.b64encode(open("icon.png", "rb").read()).decode()
tpl = open("worker.template.js", encoding="utf-8").read()
icons = {}
for fn in sorted(os.listdir("icons")) if os.path.isdir("icons") else []:
    if fn.endswith(".webp"):
        icons[fn[:-5]] = base64.b64encode(open(os.path.join("icons", fn), "rb").read()).decode()

html = html.replace("__ICON_IDS__", json.dumps(sorted(icons)))
out = (tpl.replace("__APP_HTML__", json.dumps(html, ensure_ascii=False))
          .replace("__SEED__", json.dumps(seed, ensure_ascii=False))
          .replace("__ICON_PNG__", json.dumps(icon))
          .replace("__ICONS__", json.dumps(icons)))
open("daramnote-worker.js", "w", encoding="utf-8").write(out)
print("daramnote-worker.js", len(out.encode()), "bytes,", len(icons), "icons")

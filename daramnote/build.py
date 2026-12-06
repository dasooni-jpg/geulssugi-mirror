# -*- coding: utf-8 -*-
"""
다람노트 Worker 빌드:  python3 build.py
  app.html + seed.json + favicon/ + icons/ + try/  →  daramnote-worker.js (Cloudflare 에 올리는 파일 하나)
seed.json 이 없으면 seed.py 를 먼저 실행함.
"""
import base64, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)

if not os.path.exists("seed.json"):
    subprocess.check_call([sys.executable, "seed.py"])

b64 = lambda path: base64.b64encode(open(path, "rb").read()).decode()

# 파비콘·홈 화면 아이콘 (favicon 폴더)
FILES = {
    "/favicon.ico": ["image/x-icon", b64("favicon/favicon.ico")],
    "/favicon-32x32.png": ["image/png", b64("favicon/favicon-32x32.png")],
    "/apple-touch-icon.png": ["image/png", b64("favicon/apple-touch-icon.png")],
    "/icon-512.png": ["image/png", b64("favicon/icon-512.png")],
}
FILES["/icon.png"] = FILES["/icon-512.png"]

# 앱별 캐릭터 아이콘 (icons/*.webp)
icons = {}
for fn in sorted(os.listdir("icons")):
    if fn.endswith(".webp"):
        icons[fn[:-5]] = b64(os.path.join("icons", fn))

# 체험판 앱 (try/*.html → /try/<이름>)
TRY = {}
promo = open(os.path.join("try", "_promo.part"), encoding="utf-8").read()
for fn in sorted(os.listdir("try")):
    if fn.endswith(".html") and not fn.startswith("_"):
        TRY[fn[:-5]] = open(os.path.join("try", fn), encoding="utf-8").read().replace("<!--PROMO-->", promo)

html = open("app.html", encoding="utf-8").read()
html = html.replace("__ICON_IDS__", json.dumps(sorted(icons)))
seed = json.load(open("seed.json", encoding="utf-8"))
tpl = open("worker.template.js", encoding="utf-8").read()

out = (tpl.replace("__APP_HTML__", json.dumps(html, ensure_ascii=False))
          .replace("__SEED__", json.dumps(seed, ensure_ascii=False))
          .replace("__FILES__", json.dumps(FILES))
          .replace("__ICONS__", json.dumps(icons))
          .replace("__TRY__", json.dumps(TRY, ensure_ascii=False)))
open("daramnote-worker.js", "w", encoding="utf-8").write(out)
print("daramnote-worker.js", len(out.encode()), "bytes,", len(icons), "icons,", len(TRY), "trial apps")

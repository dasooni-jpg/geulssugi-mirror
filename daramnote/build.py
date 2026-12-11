# -*- coding: utf-8 -*-
"""
다람노트 Worker 빌드:  python3 build.py
  worker.template.js + app.html + seed.json + ko-apps.json + favicon/ + icons/ + try/
  → daramnote-worker.js (Cloudflare 워커 daramnote 에 올리는 파일 하나)

이 폴더는 2026-12-10 배포본을 거꾸로 풀어 복원한 원본임.
check_same.py 로 Cloudflare 배포본과 같은지 확인할 수 있음.
"""
import base64, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)

b64 = lambda path: base64.b64encode(open(path, "rb").read()).decode()

# 파비콘·홈 화면 아이콘 (favicon 폴더)
FILES = {
    "/favicon.ico": ["image/x-icon", b64("favicon/favicon.ico")],
    "/favicon-32x32.png": ["image/png", b64("favicon/favicon-32x32.png")],
    "/apple-touch-icon.png": ["image/png", b64("favicon/apple-touch-icon.png")],
    "/icon-512.png": ["image/png", b64("favicon/icon-512.png")],
}
FILES["/icon.png"] = FILES["/icon-512.png"]

# 앱별 캐릭터 아이콘 (icons/*.webp → /icon/<이름>.webp)
icons = {fn[:-5]: b64(os.path.join("icons", fn)) for fn in sorted(os.listdir("icons")) if fn.endswith(".webp")}

# 실제 화면 둘러보기 (try/*.html → /try/<이름>, 그림은 KV 의 shot:*)
TRY = {fn[:-5]: open(os.path.join("try", fn), encoding="utf-8").read()
       for fn in sorted(os.listdir("try")) if fn.endswith(".html") and not fn.startswith("_")}

html = open("app.html", encoding="utf-8").read().replace("__ICON_IDS__", json.dumps(sorted(icons)))
seed = json.load(open("seed.json", encoding="utf-8"))
ko_apps = json.load(open("ko-apps.json", encoding="utf-8"))  # 한국어 앱 소개 글 (/apps/*)
tpl = open("worker.template.js", encoding="utf-8").read()

out = tpl
for key, val in (
    ("__APP_HTML__", json.dumps(html, ensure_ascii=False)),
    ("__SEED__", json.dumps(seed, ensure_ascii=False)),
    ("__FILES__", json.dumps(FILES)),
    ("__ICONS__", json.dumps(icons)),
    ("__TRY__", json.dumps(TRY, ensure_ascii=False, separators=(",", ":"))),
    ("__KO_APPS__", json.dumps(ko_apps, ensure_ascii=False)),
):
    out = out.replace("const %s = %s;" % (key.strip("_"), key), "const %s = %s;" % (key.strip("_"), val), 1)
open("daramnote-worker.js", "w", encoding="utf-8").write(out)
print("daramnote-worker.js", len(out.encode()), "bytes,", len(icons), "icons,", len(TRY), "showcase pages")

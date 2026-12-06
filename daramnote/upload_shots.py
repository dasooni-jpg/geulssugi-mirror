# -*- coding: utf-8 -*-
"""
shots/<앱>/*.webp 를 다람노트 KV(NOTE) 의 'shot:<앱>/<파일>' 로 올림:  python3 upload_shots.py
필요: 환경 변수 CF_ACCOUNT_ID, CF_API_TOKEN (Workers KV 쓰기 권한). 이미 같은 그림이면 다시 올려도 됨.
"""
import os, sys, urllib.parse, urllib.request

NS = "06ce2a8c6c664e71afa3e6a7def6c10d"   # daramnote NOTE 네임스페이스
HERE = os.path.dirname(os.path.abspath(__file__))
acct = os.environ.get("CF_ACCOUNT_ID"); tok = os.environ.get("CF_API_TOKEN", "")
if not acct:
    sys.exit("CF_ACCOUNT_ID 환경 변수가 필요함")
n = 0
for app in sorted(os.listdir(os.path.join(HERE, "shots"))):
    for fn in sorted(os.listdir(os.path.join(HERE, "shots", app))):
        if not fn.endswith(".webp"):
            continue
        key = "shot:%s/%s" % (app, fn)
        url = "https://api.cloudflare.com/client/v4/accounts/%s/storage/kv/namespaces/%s/values/%s" % (acct, NS, urllib.parse.quote(key, safe=""))
        req = urllib.request.Request(url, data=open(os.path.join(HERE, "shots", app, fn), "rb").read(), method="PUT",
                                     headers={"Authorization": "Bearer " + tok, "Content-Type": "application/octet-stream"})
        with urllib.request.urlopen(req) as r:
            assert r.status == 200, (key, r.status)
        n += 1
print(n, "개 올림")

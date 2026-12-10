# -*- coding: utf-8 -*-
"""빌드 결과(daramnote-worker.js)가 Cloudflare 에 올라간 배포본과 같은지 비교.
사용: python3 check_same.py <내려받은 배포본 파일>
같으면 '같음', 다르면 처음 달라지는 줄 번호를 보여 줌."""
import sys
a = open("daramnote-worker.js", encoding="utf-8").read().replace("\r", "").splitlines()
b = open(sys.argv[1], encoding="utf-8").read().replace("\r", "").splitlines()
if a == b:
    print("같음")
else:
    n = next((i for i, (x, y) in enumerate(zip(a, b)) if x != y), min(len(a), len(b)))
    print("다름: %d번째 줄부터" % (n + 1))

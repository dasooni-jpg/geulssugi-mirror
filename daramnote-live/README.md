# 다람노트(daramnote.com) 배포본 기록

Cloudflare 워커 `daramnote` 에 실제로 올라가 있는 코드를 그대로 보관함.
원본 템플릿(`worker.template.js`, `build.py`)은 `claude/daramnote-app-layout-admin-t43aoa` 브랜치에 있으나, 배포본보다 예전 것임.

| 파일 | 내용 |
|---|---|
| `daramnote-worker.js` | 2026-12-10 배포본 (아래 수정 반영) |
| `daramnote-worker.before.js` | 수정 직전 배포본 (2026-12-09 "영어 페이지 + hreflang + 사이트맵") |

## 2026-12-10 수정 (Search Console 404·401 정리)
1. `/try`, `/try/` → 홈(`/`)으로 301 이동 (기존 404)
2. `/api/...` 응답과 모든 4xx 응답에 `X-Robots-Tag: noindex, nofollow` 헤더 추가
3. 소유권 확인 파일 `google0184f006570f882a.html` 응답 추가 (기존 `google7b0b1a4e5c323d51.html` 유지)

## 주의
- 원본 템플릿을 고쳐 다시 빌드·배포하면 위 세 가지가 사라짐. 템플릿에도 같은 내용을 옮겨야 함.
- 되돌리기: Cloudflare 대시보드 → Workers → daramnote → 배포(Deployments)에서 이전 버전으로 롤백.

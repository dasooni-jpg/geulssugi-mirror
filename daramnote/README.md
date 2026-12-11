# 다람노트 (daramnote.com) — Cloudflare 워커 원본

## 이 폴더의 정체
- 2026-12-10 기준 **실제 배포본을 거꾸로 풀어 복원한 원본**임.
- `python3 build.py` 로 다시 만들면 배포본과 똑같은 `daramnote-worker.js` 가 나옴 (복원 때 바이트 단위 일치 확인).
- 예전 원본(`claude/daramnote-app-layout-admin-t43aoa` 브랜치)은 영어 페이지·가이드·소개 페이지·인증 파일이 빠진 **옛 버전**이므로 쓰지 않음.

## 파일 구성
| 파일 | 내용 |
|---|---|
| `worker.template.js` | 서버 코드 (주소별 처리, 관리자 API, 가이드·영어 페이지, 사이트맵, robots.txt) |
| `app.html` | 홈 화면 (관리자 화면 포함) |
| `seed.json` | 처음 실행할 때 쓰는 기본 앱 배치 (실제 배치는 KV 에 저장됨) |
| `ko-apps.json` | 한국어 앱 소개 글 53개 → `/apps/<주소 이름>` (주소 이름·분류는 템플릿의 `EN_APPS` 와 같음) |
| `favicon/` | 파비콘·홈 화면 아이콘 |
| `icons/*.webp` | 앱 캐릭터 아이콘 93개 → `/icon/<이름>.webp` |
| `try/*.html` | 실제 화면 둘러보기 3쪽 → `/try/math` 등 |
| `build.py` | 위 파일을 모아 `daramnote-worker.js` 한 파일로 만듦 |
| `check_same.py` | 빌드 결과와 배포본 비교 |
| `APP-REVIEW.md` | 앱 소개 사실 검토 결과 |
| `NAVER-GUIDE.md` | 네이버 서치어드바이저 등록 순서 |
| `wrangler.toml` | `npx wrangler deploy` 배포 설정 |

## 고치고 올리는 순서
1. `worker.template.js` 나 `app.html` 등을 고침
2. `python3 build.py`
3. `node --check daramnote-worker.js` (문법 확인)
4. `npx wrangler deploy` 또는 Cloudflare 대시보드 → Workers → daramnote → 편집 → 붙여넣기
   - 비밀값 4개(ADMIN_CODE, SESSION_SECRET, GOOGLE_CLIENT_ID, ADMIN_EMAILS)는 Cloudflare 에 저장돼 있어 그대로 유지됨

## 검색(Search Console) 관련 설정 — 지우지 말 것
- `/google7b0b1a4e5c323d51.html`, `/google0184f006570f882a.html` : 소유권 확인 파일
- `/robots.txt` : `/admin`, `/api/` 크롤링 막음
- `/rss.xml` : 활용 가이드 10편 RSS (네이버 제출용)
- `/sitemap.xml` : 한국어 페이지 + 한국어 앱 소개(`/apps`) + 영어 페이지 자동 생성
- `/try`, `/try/` → 홈으로 301 이동
- `/api/...` 응답과 모든 4xx 응답에 `X-Robots-Tag: noindex, nofollow`

## 변경 이력
- 2026-12-10: Search Console 404·401 정리 (위 마지막 세 항목, 인증 파일 1개 추가) — 배포 완료
- 2026-12-10: 소개 페이지 3개(`try/*.html`)에 설명·canonical·og 태그 추가
- 색인 앞당기기 방법은 `INDEXING-GUIDE.md` 참고
- 2026-12-10: 소개 페이지 태그 배포 완료
- 2026-12-10: 한국어 앱 소개 `/apps`(목록) + `/apps/<앱>` 53쪽 추가, 영어 앱 페이지와 hreflang 연결, 메뉴·홈 하단에 "앱 소개" 링크, 휴대폰 위쪽 메뉴 정리 — 배포 완료

- 2026-12-10: 앱 소개 사실 검토(오목·하늘편대·글쓰기 거울·타자·장기·영단어 수정, `APP-REVIEW.md`), 국어·문해력 가이드 2,800자로 보강, 네이버 준비(확인 파일 KV 방식·`/rss.xml`, `NAVER-GUIDE.md`) — **배포 승인 대기**

## 검색엔진 확인 파일 추가 (코드 배포 없이)
Cloudflare KV `NOTE` 의 `verify.v1` 키에 파일 이름 JSON 배열을 넣음. 예: `["naver1a2b….html"]`
구글 파일은 템플릿의 `VERIFY_FILES` 에도 고정되어 있음.

## 새 앱을 추가할 때
1. 템플릿의 `EN_APPS` 에 영어 소개를 넣음 (`path` 가 한국어·영어 주소 이름이 됨)
2. `ko-apps.json` 에 같은 앱 id 로 한국어 소개(grades, tag, intro, features, classroom)를 넣음
3. 둘 중 하나라도 없으면 그 언어 소개 페이지만 생기지 않음 (오류 없음)

## 되돌리기
Cloudflare 대시보드 → Workers → daramnote → 배포(Deployments) → 이전 버전 롤백.

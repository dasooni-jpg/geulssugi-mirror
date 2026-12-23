# 우리반 학급신문 (paper.daramnote.com)

Cloudflare Worker 이름: `class-newspaper` · 저장소: KV `NEWSPAPER_KV`

> **이 폴더가 배포 원본임.** 배포는 반드시 이 폴더에서 함.
> 다른 곳에 남은 예전 소스로 배포하면 `/api/publish` 가 다시 사라짐 (2026. 12. 15. 사고 원인).

## 폴더 구성
| 파일 | 내용 |
|---|---|
| `src/worker.js` | 서버(API) 코드 |
| `public/` | 화면 파일(index.html, app.js, styles.css) |
| `wrangler.toml` | 배포 설정(도메인·KV·정적 파일) |

## 배포 순서
```
cd class-newspaper
npx wrangler deploy
```
비밀값은 처음 한 번만 등록함 (값은 화면에 입력, 코드·채팅에 남기지 않음).
```
npx wrangler secret put PUBLISH_TOKEN
```

## API 목록
| 경로 | 방법 | 인증 |
|---|---|---|
| `/api/bootstrap`, `/api/issues` | GET | 없음 |
| `/api/issues/<id>/pdf` | GET·HEAD | 없음 |
| `/api/issues/<id>/like` | POST | 없음 |
| `/api/admin/login`, `logout`, `me` | POST·GET | 비밀번호 |
| `/api/admin/issues`(POST), `/api/admin/issues/<id>`(PUT·DELETE), `/api/admin/settings`(PUT) | | 관리자 쿠키 |
| **`/api/publish`** | **POST** | **`Authorization: Bearer <PUBLISH_TOKEN>`** |

## 자동 발행 API — `POST /api/publish`
- 형식: `multipart/form-data`
  - `file` PDF (필수, `%PDF-` 로 시작, 20MB 이하 — 넘으면 413)
  - `date` 발행일 `YYYY-MM-DD` (필수 — 틀리면 400)
  - `issueNo` 호수, `pageCount` 쪽수, `title`(120자), `summary`(300자)
- 같은 `date` 신문이 있으면 id 를 유지하고 PDF·호수·제목·요약·쪽수·파일명·크기·수정시각을 교체 → **200**
- 없으면 새로 만듦 → **201**
- 응답: `{"ok":true,"id":"…","url":"https://paper.daramnote.com/?issue=…","replaced":false}`
- 토큰 없음·불일치 → 401 / 서버에 PUBLISH_TOKEN 미등록 → 503 / POST 아님 → 405

호출 예 (토큰은 환경변수로 넘김)
```
curl -X POST https://paper.daramnote.com/api/publish \
  -H "Authorization: Bearer $PUBLISH_TOKEN" \
  -F "file=@2026-12-15.pdf" -F "date=2026-12-15" -F "issueNo=42" \
  -F "pageCount=4" -F "title=12월 15일 학급신문" -F "summary=한 줄 요약"
```

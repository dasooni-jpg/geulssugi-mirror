# 다람노트 (daramnote.com) — 앱 홈 화면

다람쌤이 만든 앱들을 탭·카드로 모아 둔 첫 화면(밝은 바탕·흰 카드·세이지 초록 강조). Cloudflare Worker `daramnote` 로 배포됨.

## 쓰는 법
- 앱 아이콘을 누르면 새 탭으로 열림. 아래 `🔍 검색`으로 이름 검색.
- **관리자 모드**: 화면 아무 곳이나 0.5초 길게 누르기 (또는 `daramnote.com/admin`) → 비밀번호.
  - 아이콘 끌기: 순서 바꾸기 · 독으로 옮기기 · 화면 가장자리에 잠시 머물면 옆 페이지로
  - 아이콘 누르기: 이름·주소·이모지·색·그림·배지·관리자만 보기·위치 편집
  - `−` : 홈에서 빼기(보관함) 또는 완전 삭제
  - 위쪽 버튼: ＋앱 · ＋폴더 · ＋페이지 · －이 페이지 · 보관함 · 배경 · 위젯 · 설정(비밀번호·백업) · 완료
- 바꾼 내용은 자동 저장되며 직전 10개 상태가 자동 백업됨(설정 → 복원).

## 파일
| 파일 | 설명 |
|---|---|
| `app.html` | 화면 전체 |
| `worker.template.js` | 서버(저장·로그인·백업) 원본 |
| `seed.py` → `seed.json` | 처음 앱 배치 |
| `icons/<앱id>.webp` | 캐릭터 아이콘(180×180). 파일 이름이 앱 id 와 같으면 seed.py 가 자동 연결, 주소는 `/icon/<앱id>.webp` |
| `try/*.html` | 실제 화면 둘러보기 페이지 (showcase.py 가 만듦) |
| `shots/<앱>/*.webp` | 실제 앱 캡처 (KV `shot:*` 로 올림, upload_shots.py) |
| `showcase.py` | 캡처 설명 문구와 소개 페이지 틀 |
| `favicon/` | 파비콘·홈 화면 아이콘 |
| `build.py` | `python3 build.py` → `daramnote-worker.js` 생성 (이 파일을 Cloudflare 에 올림) |

## 관리자 전용 탭 · 체험판 (2026-12-06)
- 편집 모드 → 「탭 설정」 → 「🔒 관리자만 보기」를 켜면 그 탭과 안의 앱·폴더가 학생 화면과 학생용 데이터에서 통째로 빠짐.
- 다람연산·학급은행·아이디어 보드(설정이 필요한 실제 앱)와 교사용 폴더는 「관리」 탭(관리자 전용)으로 옮김.
- 그 자리에 체험판을 둠: `/try/math`, `/try/bank`, `/try/idea` (`try/*.html`). 서버 저장 없이 그 기기 브라우저에만 기록함.
  - 짧은 주소: math-demo / bank-demo / idea-demo .daramnote.com
  - 체험판 위쪽 안내의 연락처 문구는 「설정 → 체험판 연락처 문구」에서 바꿈.
- `migrate_trial.py`: 위 배치를 seed 와 실제 저장본(KV)에 똑같이 적용하는 스크립트(여러 번 실행해도 같음).
- 파비콘: `favicon/` (favicon.ico, favicon-32x32.png, apple-touch-icon.png, icon-512.png).

## 옛 앱 허브(hub) 정리 (2026-12-06)
- `hub.dasooni.workers.dev` 는 이제 `daramnote.com` 으로 넘겨주기만 함(302).
- 원래 hub 코드는 KV `daram-hub` 의 `backup.hub-worker.js` 에 보관함. 키·비밀값·KV 자료는 그대로 둠.
- 되돌리려면: 그 백업 파일을 내려받아 hub 워커에 다시 올리면 됨.

## Cloudflare 설정
- KV 바인딩 `NOTE` → 네임스페이스 `daramnote`
- Secret `ADMIN_CODE`(처음 비밀번호), `SESSION_SECRET`
- 사용자 지정 도메인: `daramnote.com`, `www.daramnote.com`(→ 맨 주소로 이동)
- 짧은 주소: DNS `*` AAAA 100::(프록시) + Worker 라우트 `*.daramnote.com/*` → `math.daramnote.com` 이 앱의 `slug` 로 찾아 302 이동

학생 개인정보는 저장하지 않음(앱 이름·주소·배치·배경 그림만 저장).

## 구글 로그인 (관리자)

- Cloudflare 워커 `daramnote` 의 비밀값 두 개를 넣으면 로그인 창에 구글 버튼이 생김
  - `GOOGLE_CLIENT_ID`: Google Cloud 콘솔 → API 및 서비스 → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션). 승인된 JavaScript 원본에 `https://daramnote.com` 추가
  - `ADMIN_EMAILS`: 관리자로 허용할 구글 메일(쉼표로 여러 개)
- 서버가 구글 공개키로 서명·발급 대상·만료·메일 인증 여부를 확인함. 등록되지 않은 메일은 거부함
- 설정 → 「로그인 방식」에서 비밀번호 로그인 끄기, 다른 기기 모두 로그아웃 가능
- 메일 주소는 공개 저장소에 넣지 말고 비밀값으로만 보관함

## 체험판 → 실제 화면 둘러보기 (2026-12-06)

- `/try/math`, `/try/bank`, `/try/idea` 는 이제 체험판이 아니라 실제 앱 화면을 모아 보여 주는 소개 페이지임.
- 캡처는 실제 앱 워커를 로컬에서 시험용 학생(번호 + 별명)으로 돌려 찍음. 실제 학생 정보·학급 코드·교사 계정은 화면에 없음.
- 그림 46장(약 1.3MB)은 워커 크기를 늘리지 않도록 KV(NOTE)의 `shot:<앱>/<파일>` 에 두고 `/shot/<앱>/<파일>` 로 내보냄.
- 설명 문구를 바꾸려면 `showcase.py` 의 `shots` 목록을 고친 뒤 `python3 build.py`. 그림을 바꾸면 `upload_shots.py` 로 다시 올림.

## 방문 통계 (2026-12-06)

- 관리자 모드 편집 칩 「📊 방문 통계」: 오늘·어제 방문자, 기간(7·30·90일) 하루 평균, 하루 방문자 막대그래프, 많이 연 앱, 소개 페이지 열람, 짧은 주소 이용, 날짜별 표.
- 방문자 = 그날 다람노트를 연 기기 수(같은 기기는 하루 1명, 한국 시각). 기기마다 브라우저에 만든 무작위 번호(`dn_vid`)만 보냄. 이름·IP 등 개인정보는 저장하지 않음.
- 관리자로 로그인한 기기와 검색 봇은 세지 않음.
- 저장소: 워커 안의 SQLite 방식 Durable Object `Stats` (바인딩 `STATS`). D1 데이터베이스는 계정 무료 한도(10개)가 차 있어 쓰지 않음.
- 배포할 때 `STATS` 연결이 빠지면 통계 창에 "아직 켜지지 않음"이 뜸. wrangler 로 배포할 때는 `wrangler.toml` 을 그대로 쓰면 연결이 유지됨.

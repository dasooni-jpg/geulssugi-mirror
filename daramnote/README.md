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
| `build.py` | `python3 build.py` → `daramnote-worker.js` 생성 (이 파일을 Cloudflare 에 올림) |

## Cloudflare 설정
- KV 바인딩 `NOTE` → 네임스페이스 `daramnote`
- Secret `ADMIN_CODE`(처음 비밀번호), `SESSION_SECRET`
- 사용자 지정 도메인: `daramnote.com`, `www.daramnote.com`(→ 맨 주소로 이동)
- 짧은 주소: DNS `*` AAAA 100::(프록시) + Worker 라우트 `*.daramnote.com/*` → `math.daramnote.com` 이 앱의 `slug` 로 찾아 302 이동

학생 개인정보는 저장하지 않음(앱 이름·주소·배치·배경 그림만 저장).

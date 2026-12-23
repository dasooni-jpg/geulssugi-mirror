# 🪞 글쓰기 거울 (6학년 글쓰기 도우미 수업 앱)

2022 개정 교육과정 초등 6학년 국어의 **1·2학기 모든 글쓰기 단원**에서 쓸 수 있는 패드용 웹앱입니다.
학생이 *갈래에 맞게 계획하고 → 쓰고 → 스스로 점검·조정하며 고쳐 쓰도록* 돕습니다.

피드백은 **글을 대신 고쳐 주지 않습니다.** 잘한 점을 칭찬하고, 스스로 생각할 질문만 던집니다.

## ✨ 주요 기능
- **9가지 갈래 지원** (갈래마다 계획 질문·점검표·피드백 규칙이 달라짐):
  🗣️ 주장하는 글(근거·출처) · 📖 설명하는 글(대상 특성) · 🚌 체험 감상 글 · 💻 매체로 표현하는 글
  · 🏰 이야기 쓰기 · 🌸 시 쓰기 · 📚 독서 감상문 · ✂️ 요약하는 글 · 📰 기사문 쓰기(육하원칙·사실 보도)
- **글쓰기 4단계 여정**: 계획하기 → 초고 쓰기 → 거울 피드백 → 돌아보기
- **막막할 때 여는 글쓰기 도우미(스캐폴딩)**:
  - 계획하기: 갈래별 추천 주제 칩(클릭해 첫 칸 채우기) + 짧은 본보기 글 미리보기
  - 초고 쓰기: 문단별 시작 문장 틀 삽입(`○○` 빈칸 자동 선택), 1단계 계획으로 초고 뼈대 깔기, 문단 구조 해설 본보기 글
- **내 글 보관함(포트폴리오)**: 한 해 동안 쓴 글을 모두 모아 관리, 갈래 도장판·배지로 동기 부여
- **3색 피드백 카드**: 🟢 잘한 점 / 🟡 다시 볼 곳 / 🔵 생각해 볼 질문 (갈래별 규칙 기반)
- **갈래별 꼼꼼 점검표**, 초고 ↔ 수정본 낱말 단위 비교
- **선생님께 보여주기**: 학생 기기 화면에서 글쓰기 과정 전체를 한눈에 (전송·저장 없음) + PNG 저장
- **파일로 내보내기**: 보관함 전체를 파일 하나로 저장
- **교사용 대시보드**: 학생 파일을 불러와 갈래별·단계별 현황, 갈래 필터, 인쇄, CSV 내보내기
  (구버전 단일 글 파일도 그대로 인식)

## 🗂 구성
| 파일 | 설명 |
|------|------|
| `app/index.html` | 학생용 화면 |
| `app/teacher.html` | 교사용 대시보드 |
| `server.ps1` | Windows PowerShell 내장 서버 + Claude API 프록시 |
| `apikey.txt.example` | API 키 설정 안내 |

## ▶️ 실행 방법 (Windows)
1. 이 폴더에서 PowerShell로 다음을 실행:
   ```powershell
   powershell -ExecutionPolicy Bypass -File server.ps1
   ```
2. 브라우저에서 접속:
   - 학생용: http://localhost:4173/
   - 교사용: http://localhost:4173/teacher.html

## 🤖 실제 AI 피드백 켜기 (선택)
- `apikey.txt.example` 안내대로 이 폴더에 `apikey.txt`를 만들고 Anthropic API 키를 넣으세요.
- 키가 없으면 자동으로 **규칙 기반 오프라인 피드백**으로 작동합니다.
- 모델은 `server.ps1`의 `$MODEL`에서 바꿀 수 있습니다(기본 `claude-opus-4-8`, 비용 절감은 `claude-haiku-4-5`).

## 🎮 함께 들어 있는 학급 미니 앱
각 폴더의 `index.html` 하나만 열면 바로 되는 오프라인 웹앱입니다. (설치·로그인·서버 없음)

| 폴더 | 앱 |
|------|----|
| `classroom/` | 🏫 **우리 반 교실 꾸미기** — 6갈래 8~9단계 합치기 사슬, 3단계로 커지는 생산기(충전제), 알림장 주문 + 학급 프로젝트 9종, 창고·상자·포장·콤보까지 갖춘 아이소메트릭 머지 게임 |
| `typing-rain/` | ⌨️ 타닥타닥 타자 — 낱말 비 · 문장 쓰기 |
| `chess/` | ♟️ 체스 |
| `omok/` | ⚫ 오목 |
| `ideaboard-app/` | 💡 아이디어 보드 |

### 🏫 교실 꾸미기 인터넷에 올리기 (선택)
학생들이 집에서도 하려면 Cloudflare Worker 하나로 올릴 수 있습니다. (데이터베이스·KV 필요 없음)
1. `powershell -ExecutionPolicy Bypass -File build-classroom-worker.ps1` 실행
   → `classroom-worker.js` 가 만들어집니다 (게임 파일 3개가 안에 들어 있는 **붙여넣기용 파일**).
2. Cloudflare → Workers & Pages → Create → Worker → 편집기에 `classroom-worker.js` **전체**를 붙여넣고 Deploy.
3. `https://<워커주소>/health` 가 `ok` 를 보이면 성공. 학생에게는 `https://<워커주소>/` 를 알려 주세요.

게임을 고친 뒤에는 **1번을 다시 실행해서 새로 붙여넣어야** 반영됩니다.
(`classroom/game.js` 는 브라우저에서 도는 파일이라 Cloudflare에 붙여넣지 않습니다.)

## 🔒 개인정보 보호 (설계 원칙)
- 학생 글은 **각 학생의 기기(브라우저)에만 저장**됩니다. 서버나 중앙에 모으지 않습니다.
- 선생님은 ① 학생 기기의 **‘보여주기’ 화면을 눈으로 확인**하거나, ② 학생이 **내보낸 파일을 불러와** 확인합니다. (개인정보 동의서 없이도 운영 가능)
- 교사 대시보드는 불러온 파일을 **그 화면에서만** 보여주며 서버에 저장하지 않습니다.
- 학생은 **별명만** 입력하며, 그 외 개인정보를 수집하지 않습니다.
- API 키(`apikey.txt`)는 GitHub에 올라가지 않습니다(`.gitignore`로 제외).

## 📦 이 저장소에 함께 담긴 수업 도구
`.gitignore`가 허용목록 방식(`/*`로 전부 제외 → `!/…`로 다시 포함)이라, **새 프로젝트를 추가할 때는 반드시 `.gitignore`에 `!/폴더이름/`을 함께 넣어야 합니다.** 빠뜨리면 파일이 `git status`에도 나타나지 않습니다.

| 폴더 | 도구 | 배포 |
|------|------|------|
| `app/` | 글쓰기 거울 (위 문서) | `server.ps1` 로컬 실행 |
| `ideaboard-app/` | 우리 반 아이디어 보드 | `ideaboard-worker.js`를 Worker 편집기에 붙여넣기 |
| `chess/` | 어린이 체스 교실 | `chess-online-worker.js` 붙여넣기 |
| `omok/` | 다람쌤 오목 대회 | 정적 페이지 |
| `janggi/` | 다람쌤 장기 한판 (한국 장기, AI 4단계 + 묘수풀이) | 정적 페이지 · `janggi/janggi-cloudflare.zip` 으로 Cloudflare 업로드 |
| `typing-rain/` | 타자 연습 (낱말 비) | 정적 페이지 |
| `hub/` | 다람쌤 앱 허브 (모든 앱을 한곳에서 열기, 교사 모드에서 추가·삭제) | `hub/hub-worker.js`를 Worker 편집기에 붙여넣기 · KV `HUB` + Secret `TEACHER_CODE` ([안내](hub/README.md)) |
| `explore/` | 다람 탐험대 (에너지 탐험 게임) | 정적 페이지 (`explore/README.md` 참고) |
| `merge/` | 다람 머지 카페 (같은 아이템 합성 + 손님 주문 퍼즐) | 정적 페이지 (`merge/index.html` 한 파일) |
| `kart/` | 우리 반 카트 그랑프리 (3D 레이싱) | 정적 페이지 + `kart-online-worker.js` 붙여넣기 |
| `ebook/` | 다람쌤 e북 공방 (무료 e북 제작: EPUB·PDF·웹 책) | 정적 페이지 · `ebook/ebook-cloudflare.zip` 으로 Cloudflare 업로드 |
| `daram-squad/` | 다람 원정대 (3D 원정 게임 — 도토리를 모아 진지를 키우고 슬라임 둥지를 무너뜨림) | 정적 페이지 · `daram-squad/daram-squad-worker.js` 붙여넣기 |
| `vibe-coding/` | 바이브코딩 놀이터 (명령어로 게임 만들기 체험) | 정적 페이지 · `vibe-coding/vibe-coding-cloudflare.zip` 으로 Cloudflare 업로드 |
| `pet-survival/` | 펫 서바이벌 (합체 디펜스 게임) | 정적 페이지 — `public/` 폴더만 업로드 |
| `drink-merge/` | 다람쌤 음료 카페 (잔 합치기 퍼즐) | 정적 페이지 (`drink-merge/README.md`에 Cloudflare 업로드 방법) |
| `pixel-flow/` | 픽셀 플로우 (색깔 가방 도트 퍼즐, 100단계) | 정적 페이지 |
| `safety-edu/` | 안전교육 문구 복사기 | **git 연동 자동배포** (아래 참고) |
| (옮김) 학급은행 | 학급은행 — 원본은 `dasooni-jpg/daramnote-apps` 저장소 `apps/bank` | 아래 안내 참고 |

### 학급은행 (옮김)
학급은행의 원본은 이제 **`dasooni-jpg/daramnote-apps` 저장소의 `apps/bank` 폴더** 한 곳에만 있습니다.
이 저장소에 있던 옛 `bank-app/`·`bank-worker.js`·`bank-worker.template.js`·`build-bank-worker.ps1` 은
실제 서버(class-bank)보다 한참 오래된 판이라 헷갈림을 막으려고 지웠습니다. (필요하면 git 기록에서 되살릴 수 있습니다)

- 고칠 곳: `apps/bank/bank-app/index.html`(학생) · `teacher.html`(교사) · `battle.js`(던전 규칙) · `bank-worker.template.js`(서버)
- 빌드: `apps/bank` 폴더에서 `node build-bank-worker.mjs` (또는 `build-bank-worker-v2.ps1`)
- 배포: Cloudflare Worker `class-bank` (D1 `DB` 연결 · 비밀값 `SESSION_SECRET` 유지)

## ☁️ 클라우드플레어에 올리기 (모든 앱 공통)
`cloudflare/` 폴더에 앱마다 `<폴더>-cloudflare.zip` 이 있습니다. 압축을 풀고 안의 `1-읽어보세요.txt` 순서대로 하면 됩니다.

| 파일 | 앱 |
|------|----|
| `cloudflare/merge-cloudflare.zip` | 다람 머지 카페 |
| `cloudflare/typing-rain-cloudflare.zip` | 타자 연습 |
| `cloudflare/omok-cloudflare.zip` | 오목 대회 |
| `cloudflare/chess-cloudflare.zip` | 체스 교실 (화면) |
| `cloudflare/kart-cloudflare.zip` | 카트 그랑프리 (화면) |
| `cloudflare/janggi-cloudflare.zip` | 장기 한판 |
| `cloudflare/math-review-cloudflare.zip` | 다람 수학 마을 (6학년 2학기 수학 복습) |

- **방법 A (권장)**: Pages → Upload assets 에 `방법A-페이지스에-올리기` 폴더를 끌어다 놓기
- **방법 B**: Worker 편집기에 `방법B-워커에-붙여넣기/*.js` 내용을 붙여넣기
- 앱을 고친 뒤에는 `node build-cloudflare.mjs` 로 다시 만듭니다.
- 글쓰기 거울(`cloudflare-worker.js`), 아이디어 보드, 안전교육 복사기는 기존 Worker 파일을 그대로 씁니다.

### `kart/` — 우리 반 카트 그랑프리
외부 라이브러리를 하나도 쓰지 않는 **파일 한 개짜리 3D 카트 레이싱 게임**입니다(순수 WebGL).
학교 인터넷이 CDN을 막아도, 인터넷이 끊겨도 `kart/index.html`만 있으면 그대로 돌아갑니다.

- **혼자 달리기**(컴퓨터 7대) · **둘이 나눠 달리기**(한 기기 분할 화면) · **기록 도전** → 서버 없이 바로 사용
- **친구들과 함께 달리기**(최대 8명 실시간) → `kart-online-worker.js`를 Worker에 붙여넣고
  `KART_ROOM` 이름으로 Durable Object를 연결하면 방 번호 6자리로 모일 수 있습니다
- 학생에게서 받는 것은 **별명뿐**입니다. 최고 기록은 그 학생 기기에만 남습니다

자세한 배포·수업 활용법은 `kart/README.md`에 있습니다.

### `daram-squad/` — 다람 원정대
외부 라이브러리를 하나도 쓰지 않는 **파일 한 개짜리 3D 원정 게임**입니다(순수 WebGL, 서버 없음).
다람 대장을 끌어서 움직이고, 도토리를 모아 발판에서 건물을 짓고, 친구들을 모아 슬라임 둥지를 무너뜨립니다.

- 길 3개(🍂 가을 숲길 · 🌸 벚꽃 언덕 · 🌙 달빛 호숫가), 앞 길을 되찾아야 다음 길이 열립니다
- 진행 상황을 기기에 자동으로 적어 두어, 창이 닫혀도 **마지막 진지에서 이어서** 할 수 있습니다
- 학생에게서 받는 것이 **아무것도 없습니다**(별명도 묻지 않음). 기록은 그 학생 기기에만 남습니다
- 특정 상용 게임의 복제본이 아니라, 캐릭터·그림·길을 모두 새로 만든 독자적인 게임입니다

자세한 놀이 방법·배포·값 고치는 법은 `daram-squad/README.md`에 있습니다.

### `safety-edu/` 배포 주의
이 도구만 유일하게 Cloudflare git 연동으로 자동배포됩니다(`safety-edu/wrangler.toml`).
별도 저장소에서 이 저장소로 옮겨 왔으므로, Cloudflare 대시보드에서 두 가지를 맞춰야 자동배포가 이어집니다.

1. Worker 프로젝트의 연결 저장소를 `geulssugi-mirror`로 변경
2. **root directory를 `safety-edu`로 지정** (지정하지 않으면 `wrangler.toml`을 찾지 못합니다)
3. (권장) build watch paths를 `safety-edu/*`로 제한 — 다른 도구를 고칠 때마다 빌드가 도는 것을 막습니다

`wrangler.toml`의 `name = "safety-edu-copier"`는 그대로 두었으므로 **Worker 주소는 바뀌지 않습니다.**
자세한 사용법과 빌드 방법은 `safety-edu/README.md`에 있습니다.

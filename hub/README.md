# 🐿️ 다람쌤 앱 허브 (Cloudflare Worker)

여러 수업 앱을 한 화면에서 여는 시작 페이지임.
선생님 모드에서 앱을 추가·삭제·수정하면 **모든 기기(학생 패드 포함)에 바로 반영**됨.

## 파일

| 파일 | 설명 |
|------|------|
| `app.html` | 화면 원본 (고칠 때는 이 파일) |
| `hub-worker.template.js` | 서버 원본 (고칠 때는 이 파일) |
| `hub-worker.js` | **Cloudflare에 붙여넣는 완성 파일** (빌드 결과) |
| `fonts/` | 프리텐다드 가변 글꼴(굵기 전부 한 파일) + `fonts.css` + 라이선스(SIL OFL 1.1) — 빌드 때 Worker 안에 함께 들어감 |
| `build-hub-worker.mjs` | 빌드 스크립트: `node build-hub-worker.mjs` |
| `deploy-hub.bat` | **윈도우에서 더블클릭하면 빌드+배포까지 한 번에** |
| `deploy-hub.mjs` | 위 배포의 실제 내용 (`node deploy-hub.mjs`, 점검만: `--check`) |

## 방법 A — 더블클릭 배포 (권장)

1. 컴퓨터에 **Node.js(LTS)** 가 없으면 <https://nodejs.org> 에서 설치
2. `hub` 폴더의 **`deploy-hub.bat` 더블클릭**
3. 처음이면 브라우저에 Cloudflare 로그인 창이 뜸 → **Allow**
4. 처음이면 "교사 비밀번호"를 물음 → 입력 후 Enter (글자는 화면에 안 보임)
5. 마지막에 나온 `https://hub.(계정).workers.dev` 주소로 접속

- KV 저장소 `daram-hub` 가 이미 있으면 **그것을 그대로 씀** → 저장된 앱 목록·색이 유지됨
- 화면을 고친 뒤에도 같은 파일을 더블클릭하면 다시 빌드해서 올림
- 올리지 않고 점검만: `node deploy-hub.mjs --check`

## 방법 B — 대시보드에 붙여넣기

### 처음 한 번

1. **KV 저장소 만들기**
   Cloudflare 대시보드 → Storage & Databases → **KV** → Create → 이름 `daram-hub` → Create
2. **Worker 만들기**
   Workers & Pages → Create → Worker → 이름 `hub` 입력 → Deploy
   → **Edit code** → 기존 코드를 모두 지우고 `hub-worker.js` 내용 전체 붙여넣기 → **Deploy**
3. **KV 연결**
   이 Worker → Settings → **Bindings** → Add → KV namespace
   → Variable name: **`HUB`** (대문자) / KV namespace: `daram-hub` → Save
4. **교사 비밀번호 정하기**
   Settings → **Variables and Secrets** → Add → Type: **Secret**
   → Name: **`TEACHER_CODE`** / Value: 원하는 비밀번호 → Save (Deploy)
5. `https://hub.<계정>.workers.dev/` 에 들어가 [🔒 선생님 모드] → 비밀번호 입력 → 앱 추가

## 확인 방법

- 처음 화면(학생 화면)에 **다람연산 카드 1개**가 보이면 성공
  (아이디어 보드·학급은행은 주소를 넣기 전이라 선생님 모드에서만 보임)
- 선생님 모드에서 노란 경고(저장소가 연결되지 않아…)가 보이면 3번 KV 연결을 다시 확인
- "교사 비밀번호(TEACHER_CODE)가 아직 설정되지 않았어요"가 보이면 4번을 다시 확인

## 디자인

- **원톤:** 한 가지 색의 진하기만 바꿔 씀. 선생님 모드 → **[색 바꾸기]** 에서 8가지 색 또는 무지개 막대로 고름
  (서버에 저장되어 모든 기기에 같은 색으로 보임. 기본값은 `app.html` 의 `--h:205;`)
- **글꼴:** 프리텐다드(Pretendard) 가변 글꼴 하나로 모든 굵기를 씀. Worker가 `/fonts/` 주소로 직접 내려주므로 학교망에서 외부 글꼴이 막혀도 나옴
  (상용 한글 2,780자 + 영문·숫자·기호. 그 밖의 드문 글자는 기기 기본 글꼴로 보임)
- `hub-worker.js` 크기 약 0.9MB — Cloudflare 무료 한도 3MB 안

## 화면을 고친 뒤

1. `app.html` 또는 `hub-worker.template.js` 수정
2. `node build-hub-worker.mjs` → `hub-worker.js` 갱신
3. Cloudflare Worker 편집기에 다시 붙여넣고 Deploy (저장된 앱 목록은 KV에 있어 그대로 남음)

## 보안·개인정보

- 비밀번호는 코드에 없고 Cloudflare Secret에만 있음 (이 저장소는 공개라서)
- 학생 기기에는 선생님 전용 앱·선생님 화면 주소·주소 없는 카드가 **전송되지 않음**
- 저장하는 것은 앱 이름·아이콘·설명·주소뿐. 학생 개인정보는 받지 않음
- ⭐ 즐겨찾기는 각 기기 브라우저에만 저장됨

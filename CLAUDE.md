# 이 저장소에서 Claude가 지킬 규칙

## 1. 모든 앱은 Cloudflare 배포 파일까지 만들어야 완료임
- 새 앱을 만들거나 기존 앱을 고치면 `build-cloudflare.mjs` 의 `APPS` 목록에 등록하고 다시 실행함.
  ```
  node build-cloudflare.mjs          # 전체
  node build-cloudflare.mjs <폴더>   # 한 앱만
  ```
- 결과물 `cloudflare/<폴더>-cloudflare.zip` 을 함께 커밋함. zip 안에는 다음이 들어감.
  - `1-읽어보세요.txt` (비전공자용 올리는 순서)
  - `방법A-페이지스에-올리기/index.html` (그림·스크립트를 모두 품은 한 파일)
  - `방법B-워커에-붙여넣기/<폴더>-worker.js` (대시보드 편집기에 붙여넣기)
- JS가 경로를 조립해 그림을 부르는 앱은 `inlineDir` 를 지정하고, 앱 코드에서 `window.<inlineVar>[경로] || 경로` 로 읽게 만듦 (예: `merge/index.html` 의 `A()` 함수).
- 서버(DB·실시간 방)가 필요한 앱은 화면용 zip 과 별도로 Worker 파일·`wrangler.toml` 을 만들고 README 에 배포 순서를 적음.
- 검증: 워커 파일 `node --check`, 방법A 파일을 브라우저로 열어 깨진 그림 0개 확인.

## 2. 새 폴더는 `.gitignore` 허용목록에 추가
`.gitignore` 가 `/*` 로 전부 막고 `!/폴더/` 로 여는 방식임. 새 폴더를 만들면 반드시 `!/폴더/` 를 추가함.

## 3. 학생 개인정보 저장 금지
실명·사진·연락처를 저장하지 않음. 식별은 별명(또는 출석번호)만. 기록은 기기 브라우저에만 저장.

## 4. 한글 문서(hwp·hwpx) 요청은 먼저 도구를 물어봄
이 저장소에는 한글 문서 도구가 두 개 있음.
- **hwpx-skill**: `.claude/skills/hwpx/` (Python, 저장소에 포함)
- **kordoc**: `.claude/settings.json` 에 플러그인으로 등록 (Node.js, 실행 때 npm 에서 받음)

hwp·hwpx·한글 문서·공문 관련 요청이 오면 작업 전에 **AskUserQuestion 으로 어느 도구를 쓸지 한 번 물어봄.**
- 아래 표의 권장 도구를 첫 번째 선택지로 두고 "(권장)" 을 붙임.
- 사용자가 요청에서 도구를 이미 지정했으면 묻지 않음.
- 같은 대화에서 이미 고른 도구가 있으면 그 도구를 계속 씀.

| 사용처 | 권장 | 이유 |
|---|---|---|
| 공문·기안문 새로 만들기 | hwpx-skill | 공문 JSON 명세, 공문 작성 규칙 2025 검사 |
| 계획서·요약보고·연구학교 계획서 | hwpx-skill | 결재선·장 배너·추진체계도 도식 틀 |
| 받은 hwp·pdf·xlsx 읽기·요약 | kordoc | HWP 3·5, PDF, DOCX, XLSX, 이미지 OCR 지원 |
| hwp → hwpx 변환 | kordoc | 한컴 없이 리눅스에서 변환 |
| 신구대조·문서 비교 | kordoc | 블록·셀 단위 비교 |
| 기존 양식 빈칸 채우기·도장 | kordoc | 누름틀 채우기, 서식 보존 패치 |
| 완성 문서 미리보기 | kordoc | 한컴 없이 SVG 렌더 |
| 학생 정보가 든 문서 다루기 | kordoc | 개인정보 마스킹 |

공통 규칙
- hwpx 를 만들면 같은 내용의 docx 백업본을 함께 만듦.
- kordoc 은 버전을 고정해 씀 (`npx -y kordoc@4.25.52 ...`).
- 한 도구가 설치·권한 문제로 실행되지 않으면 그 사실을 알리고 다른 도구로 진행할지 물어봄.

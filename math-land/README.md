# 수학 땅따먹기

6학년 1·2학기 수학 복습용 실시간 모둠 게임임. 교사가 주제를 골라 방을 열면 학생이 한 명당 한 대로 들어와 문제를 풀고 땅을 차지함.

## 올리는 방법 (비전공자용)
1. `cloudflare/math-land-cloudflare.zip` 을 내려받아 바탕화면에 압축을 풂.
2. 윈도우는 `2-윈도우-배포하기.bat`, 맥은 `2-맥-배포하기.command` 를 두 번 누름.
3. 브라우저가 열리면 파란 **[Allow]** 를 누름. 계정을 고르라고 나오면 다른 앱을 올린 계정을 고름.
4. `끝났습니다!` 가 보이면 나온 주소 뒤에 `/teacher` 를 붙여 엶. **단원 목록이 보이면 성공임.**

배포 주소: https://math-land.dasooni.workers.dev (교사 화면은 뒤에 `/teacher`)

Claude Code 클라우드에서는 화면 파일 업로드가 막히므로 `node build-inline.mjs <빈 폴더>` 로 화면을 워커에 담은 배포본을 만들고 그 폴더에서 `wrangler deploy` 함. 주소와 방 서버는 같음.

## 화면
| 주소 | 쓰는 사람 |
|---|---|
| `/teacher` | 교사: 주제 고르기, 방 열기, 진행 |
| `/board?room=방번호` | 전자칠판 (교사 화면의 [칠판 화면 열기]) |
| `/` 또는 `/?room=방번호` | 학생 |

## 소리와 화면
- 배경 음악은 칠판 화면에서만 남. 처음에는 꺼져 있고 오른쪽 아래 **[음악 켜기]** 로 켬. 대기 → 차분 → 긴박(남은 시간 60%) → 결승(20%) → 시상식으로 바뀜.
- 효과음은 칠판 [효과음 켜기], 학생 [소리 꺼짐] 단추로 켬.
- 지금 음악은 소리 파일 없이 기기가 연주함(`public/audio.js`). Flow Music 등에서 만든 곡(m4a·mp3)으로 바꾸려면 `public/` 에 넣고 `audio.js` 맨 위 `TRACKS` 에 파일 이름을 적은 뒤 다시 올림. 무료 요금제 한도(압축 뒤 3MB) 때문에 곡을 모두 합쳐 2MB 안쪽이 안전함.
- 글꼴은 프리텐다드(`public/pretendard.woff2`, OFL), QR코드는 `public/qr.js`(MIT)를 앱 안에 담음.
- 학생 태블릿은 들어갈 때 전체 화면이 되고, 세로로 들면 가로로 돌려 달라고 알림.

## 그림
- 모둠마다 성 모양과 동물이 다름: 1 여우, 2 펭귄, 3 개구리, 4 병아리, 5 토끼, 6 곰.
- 섬·성·동물·별·배·시상대·제목은 `art/` 의 블렌더 스크립트로 직접 만든 3D 그림임(외부 그림 없음). 결과는 `public/*.webp`, 입히는 모양은 `public/art.css`.
- 다시 만들기: `pip install bpy pillow numpy fonttools brotli skia-pathops` 뒤 `art/` 에서 차례로
  `python logo_font.py ../public/pretendard.woff2 logo.ttf` → `python tiles.py r` → `python scenes.py r logo.ttf` → `python pack.py r ../public`
- 그림을 바꾸면 `art.css`·`common.js`·html 의 `?v=` 숫자를 올려야 태블릿이 새 그림을 받음.
- 시상식에서는 1위 모둠 동물이 시상대 양옆에서 춤춤. 공동 1위면 모든 1위 모둠의 동물이 나옴.
- 떠다니는 배와 구름은 방을 열 때 **[배·구름]** 에서, 진행 중에는 **[배·구름 끄기/켜기]** 단추로 바꿈. 칠판과 학생 화면에 바로 반영되고, 고른 값은 교사 컴퓨터가 기억함(처음엔 켜짐).
- 그림을 읽지 못하는 옛 기기에서는 색 칸 지도로 보이며 게임은 그대로 됨.

## 규칙 숫자 바꾸기
시간, 보호 20초, 쉬는 시간 10초, ⭐ 값, 인원은 모두 `src/rules.js` 의 `RULES` 에 있음. 고친 뒤 다시 올리면 됨.

## 파일
- `src/bank/` 문제 은행 (12단원 45주제 × 기본·도전·수상한 풀이 = 135종)
- `src/game.js` 게임 규칙, `src/worker.js` 방 서버(Durable Object), `public/` 화면
- `deploy/` 더블클릭 배포 파일. 묶음은 저장소 맨 위에서 `node build-cloudflare.mjs math-land` 로 만듦

## 검사
```
npm test                                    # 문제 정답 다시 계산, 게임 규칙
node tests/sim.mjs 6 24 30                  # 가상 학생 모의 게임 (모둠 수, 인원, 판 수)
npx wrangler dev --port 8799                # 아래 둘은 이 서버를 켠 채 실행
node tests/api.mjs http://127.0.0.1:8799
node tests/browser.mjs http://127.0.0.1:8799
node tests/extra.mjs http://127.0.0.1:8799     # 소리, 시상식, 가로 화면, QR, 로봇, 역전 시간
node tests/bugs.mjs http://127.0.0.1:8799      # 고친 버그가 다시 나지 않는지, 배·구름 설정, 1위 동물 춤
```

## 개인정보
별명(8자까지)이나 출석번호만 받음. 방을 닫으면 바로, 닫지 않아도 마지막 활동 2시간 뒤 지움. 광고와 외부 추적 코드 없음.

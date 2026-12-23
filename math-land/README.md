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
```

## 개인정보
별명(8자까지)이나 출석번호만 받음. 방을 닫으면 바로, 닫지 않아도 마지막 활동 2시간 뒤 지움. 광고와 외부 추적 코드 없음.

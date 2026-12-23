# 다람이의 6학년 2학기 복습 게임 · 활동지

2022 개정 교육과정 6학년 2학기 국어·수학·과학·사회 21단원의 복습 자료임.

## 여는 방법
| 하고 싶은 일 | 방법 | 이렇게 보이면 성공 |
|---|---|---|
| 게임 | `index.html` 더블클릭 | 다람이 네 마리 그림과 단원 카드 21개 |
| 활동지 | `worksheets/` 의 단원 PDF 더블클릭 | A4 6쪽 |
| 정답 | `worksheets/00-교사용-정답과-풀이.pdf` 더블클릭 | 22쪽 |
| 안내서 | `안내서/교사용-안내서.pdf` 더블클릭 (고쳐 쓰려면 hwpx, 백업은 docx) | 첫 쪽에 다람이 그림 |

- 폴더를 통째로 옮겨야 그림이 나옴.
- 파일 하나로 쓰려면 `../cloudflare/review62-cloudflare.zip` 안의 「방법A」 `index.html` 을 씀.
- 난이도 고르기는 처음에 꺼져 있음. 게임 첫 화면의 [선생님 설정]에서 「난이도 고르기」를 체크하고 [저장]을 누르면 켜짐. 모든 기기에서 켜려면 `config.js` 의 `난이도_고르기` 를 1로 바꿈.
- 모둠 대결도 처음에 꺼져 있음. [선생님 설정]에서 「모둠 대결」을 체크하고 [저장]을 누르면 첫 화면에 단추가 나옴. 모든 기기에서 켜려면 `config.js` 의 `모둠_대결` 을 1로 바꿈.
- 애매한 부분을 어떻게 정했는지는 `결정기록.md` 에 있음.

## 파일 구성
| 위치 | 내용 |
|---|---|
| `units/` | 단원별 문제와 정답 (활동지와 낱말 퀴즈가 함께 씀) |
| `js/` | 게임. `g-` 로 시작하는 파일이 과목별 게임 |
| `levels/` | 난이도(하·중·상)별 새 문항. 단원마다 단계별 8개, 모두 504개 |
| `config.js` | 점수·별 기준 등 규칙값 |
| `img/`, `art/` | 3D 그림과 그림을 만든 Blender 코드 |
| `tools/` | 제작·검사 도구 |

## 검사와 다시 제작하기
```
node tools/check.mjs         # 활동지 정답 검산
node tools/check-levels.mjs  # 난이도별 문항 504개 검산
node tools/test-games.mjs    # 게임 21개를 브라우저에서 끝까지 실행 (난이도 시험은 --level 하)
node tools/test-duel.mjs     # 모둠 대결을 끝까지 실행하고 점수를 따로 계산해 견줌
node tools/make-sheets.mjs   # 활동지와 정답 PDF
node tools/make-guide.mjs && bash tools/make-guide-hwpx.sh   # 안내서
cd .. && node build-cloudflare.mjs review62                  # 클라우드플레어용 묶음
```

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
- 애매한 부분을 어떻게 정했는지는 `결정기록.md` 에 있음.

## 파일 구성
| 위치 | 내용 |
|---|---|
| `units/` | 단원별 문제와 정답 (활동지와 낱말 퀴즈가 함께 씀) |
| `js/` | 게임. `g-` 로 시작하는 파일이 과목별 게임 |
| `config.js` | 점수·별 기준 등 규칙값 |
| `img/`, `art/` | 3D 그림과 그림을 만든 Blender 코드 |
| `tools/` | 제작·검사 도구 |

## 검사와 다시 제작하기
```
node tools/check.mjs         # 활동지 정답 검산
node tools/test-games.mjs    # 게임 21개를 브라우저에서 끝까지 실행
node tools/make-sheets.mjs   # 활동지와 정답 PDF
node tools/make-guide.mjs && bash tools/make-guide-hwpx.sh   # 안내서
cd .. && node build-cloudflare.mjs review62                  # 클라우드플레어용 묶음
```

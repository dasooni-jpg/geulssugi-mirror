# 움직이는 수학 개념북 (6학년 1학기)

책에서 멈춘 그림을 QR로 찍으면 화면에서 움직이는 개념북. 서버 없는 정적 앱이고 학생 정보를 받지 않음.

- 여섯 단원, 움직이는 그림 28종
- 단원마다 인쇄용 책 3권: 기초(빈칸 채우기), 기본(그림·자주 틀리는 곳·설명하기), 심화(도전 문제·문제 만들기)
- 기초·심화에는 정답 쪽이 있음

## 여는 방법
- `index.html` 을 더블클릭하면 책장이 열림. 표지 여섯 개가 보이면 성공임.
- 바로 뽑을 때는 `개념북_6-1_기초.pdf`, `_기본.pdf`, `_심화.pdf` (각 38쪽, A4)를 씀. 양면, 왼쪽 제본.
- 실제 주소: https://concept-study.daramnote.com/ (2026-12-25 배포, 워커 이름 `concept-study`). 인쇄한 QR도 이 주소를 가리킴.
- 앱을 고치면 `node build-cloudflare.mjs concept-book` 으로 만든 워커 파일을 `concept-study` 에 다시 올려야 실제 주소가 바뀜.
- 이미 뽑은 책의 QR이 죽으니 이 주소와 `#u4-2` 같은 뒤 이름은 바꾸지 않음.
- 영어판: https://concept-study.daramnote.com/?lang=en (화면 오른쪽 위 English 단추로도 바꿈). 영어 책의 QR은 영어 그림을 엶.
- 다른 주소에 올리면 그 주소에서 책을 열어 뽑음. QR이 저절로 그 주소로 바뀜.

## 수업에서 쓰는 단추
다음(한 장면씩), 숫자 바꾸기, 펜(그림 위에 쓰기, 저장하지 않음), 크게(전체 화면), QR.
키보드는 스페이스(재생·멈춤), ←, →.

## 파일
| 파일 | 하는 일 |
|---|---|
| `core.js` | 색, 계산, 그리기 도우미, 단원 등록 |
| `u1.js` ~ `u6.js` | 단원별 그림과 세 수준의 글 |
| `book.js` | 인쇄용 책 틀 |
| `app.js` | 책장, 재생기, 펜, QR |
| `tools/make-font.py` | 쓰인 글자만 담아 글꼴 줄이기 (글을 고친 뒤 실행) |
| `tools/make-pdf.cjs` | PDF 3권 다시 만들기 (`en` 을 붙이면 영어판) |
| `tools/en.txt` | 영어 번역표 (`한국어 ⇒ 영어`) |
| `tools/build-en.mjs` | 번역표로 `en/` 폴더 만들기. `en/` 안은 직접 고치지 않음 |

한국어 글을 고치면 `tools/en.txt` 도 고치고 `node tools/build-en.mjs` → `make-font.py` → `node build-cloudflare.mjs concept-book` 차례로 실행함. 번역이 빠진 글이 있으면 build-en 이 알려 줌.

글 속 약속: `{3/4}` 분수, `[[답]]` 빈칸(정답 쪽에 저절로 모임), `**말**` 형광펜.

## 주소 뒤 이름
`#u3` 단원, `#u3-2` 그림, `#u3-easy` `#u3-base` `#u3-hard` 책. 첫 판 QR(`#m1` ~ `#m8`)도 4단원 그림으로 열림.

## 쓴 것
Pretendard(OFL), 나눔손글씨 펜(OFL), qrcode-generator(MIT)

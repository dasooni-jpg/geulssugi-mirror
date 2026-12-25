# 다람 전개도

문제집에 있는 직육면체·정육면체·각기둥·원기둥·각뿔·원뿔 전개도를 사진으로 찍어 3D로 접어 보는 앱. 안 되는 전개도는 까닭을 알려 줌.

## 기능
- 사진에서 전개도 찾기: 한 장에 여러 개가 있으면 눌러서 고름. 못 찾으면 네모를 그려 감쌈
- 접기 전에 예상 묻기(설정에서 끌 수 있음), 한꺼번에 접기·한 면씩 접기
- 안 되는 까닭: 면의 수, 겹치는 면, 길이가 다른 모서리, 어긋난 자리
- 각기둥·원기둥의 안 되는 까닭: 밑면이 같은 쪽에 있음, 옆면의 수, 길이, 뒤집힌 밑면, 합동이 아닌 밑면, 원의 둘레와 다른 옆면의 가로
- 각뿔·원뿔의 안 되는 까닭: 옆면의 수, 길이가 다른 모서리, 짧아서 만나지 않는 옆면, 밑면의 수, 원의 둘레와 다른 부채꼴의 둥근 선
- 마주 보는 면·만나는 모서리·만나는 점 찾기 (상자가 되는 전개도를 끝까지 접은 뒤)
- 모눈에 직접 그리기·고치기, 정육면체 전개도 11가지, 무작위 문제
- 문제에 나올 모양은 설정에서 고름(직육면체·각기둥·원기둥·각뿔·원뿔). 처음에는 직육면체만 켜져 있음
- 직접 그리기·고치기는 직육면체만 됨

## 구조
| 파일 | 하는 일 |
|---|---|
| `js/core.js` | 접기 계산, 상자가 되는지 판정, 무작위 전개도 |
| `js/solid.js` | 각기둥·원기둥·각뿔·원뿔 전개도 만들기, 판정, 접힌 모양 계산 |
| `js/scan.js` | 사진에서 선과 면 찾기 (서버·AI 없음, 기기 안에서 계산) |
| `js/scan-horn.js` | 사진에서 각뿔·원뿔 찾기 (`scan.js` 가 부름) |
| `js/app.js` | 화면 |

서버가 없어 이용 요금이 들지 않음. 사진은 보내거나 저장하지 않음. 마지막 전개도와 설정만 브라우저에 남음.

## 시험
```
node net-fold/test/core.test.mjs      # 접기 판정
node net-fold/test/solid.test.mjs     # 각기둥·원기둥·각뿔·원뿔 판정
node net-fold/test/scan.test.mjs 12   # 가짜 문제집 사진 60장 읽기 (Playwright 필요)
node net-fold/test/scan-solid.test.mjs 4 only=page,close   # 각기둥·원기둥 사진 (종류를 나눠 돌리면 빠름)
node net-fold/test/scan-solid.test.mjs 4 shape=horn only=page   # 각뿔·원뿔 사진
node net-fold/test/scan-junk.test.mjs 24   # 아무 그림이나 넣어도 멈추지 않는지
```
가짜 사진으로만 시험했음. 실제 문제집 사진은 아직 확인하지 않음.

## 수업용 활동지
- `worksheet/전개도-활동지-학생용.pdf`: 활동지 4쪽 + 실제 길이 오리기 도안 4쪽
- `worksheet/전개도-활동지-정답과-안내.pdf`: 정답, 한 차시 흐름, 인쇄 방법
- 다시 만들기: `node net-fold/tools/build-worksheet.mjs` (`pip install qrcode` 필요). 인쇄는 '실제 크기(100%)'로 함

## 배포 파일
`node build-cloudflare.mjs net-fold` → `cloudflare/net-fold-cloudflare.zip`

## 실제 주소에 올리기 (shape.daramnote.com)
- 워커 이름 `shape` (Dasooni 계정), 경로 `shape.daramnote.com/*`
- `node net-fold/tools/build-live.mjs 결과.js` 로 만든 파일을 워커 `shape` 에 올림. 저장소만 고치면 실제 주소는 바뀌지 않음
- 영어 화면은 `?lang=en`. 화면 글을 바꾸면 `js/lang.js` 표도 고치고 `node net-fold/test/lang.test.mjs` 로 확인
- 소리는 `js/sound.js` 가 그 자리에서 만듦(소리 파일 없음). 머리줄의 스피커 단추로 끔
- 사진 인식 시험: `node net-fold/test/scan.test.mjs 8` (쉬운 사진), `... 8 hard only=page,note from=201` (진짜 문제집에 가까운 사진)
- 다람노트 소개 글: `tools/daramnote-intro.json`. `node net-fold/tools/add-to-daramnote.mjs <다람노트 워커 파일> <결과>` 로 실서버 코드에 더하거나 새 글로 바꿈

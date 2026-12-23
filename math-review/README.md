# 다람 수학 마을 (6학년 2학기 수학 복습)

- **학생용 주소**: https://math-village.daramnote.com (단원 `/?unit=3`, 단계 `/?unit=3&stage=2`, 대결 `/?duel=1`). 클라우드플레어 워커 이름은 `math-village` 이고, `../cloudflare/math-review-cloudflare.zip` 의 방법B 파일을 그대로 올린 것임. 고친 뒤에는 다시 올려야 바뀜.
- **게임**: `index.html` 을 더블클릭함. 마을 그림이 보이면 성공임. 인터넷이 없어도 됨.
- **한 단원만**: `단원별-바로가기/` 의 파일을 더블클릭함.
- **영어판**: https://math-village.daramnote.com/?lang=en . 마을 화면 위의 [English]·[한국어] 단추로도 바꿈. 고른 언어는 그 기기에 기억됨. 처음에는 한국어임. 영어 문장은 `js/en-words.js` 에 있음. 문제 글을 바꾸면 여기도 고치고 `node tests/en.js` 로 빠진 글이 없는지 봄.
- **대결 방식**: 처음에는 꺼져 있음. 게임의 [설정]에서 켜거나 `단원별-바로가기/대결.html` 을 더블클릭함.
- **수준별 활동지**: `활동지/수준별/` (단원마다 기초·기본·도전 한 쪽씩 18장, 교사용 정답)
- **활동지**: `활동지/` (단원마다 2쪽, hwpx·docx, 인쇄용 pdf, 교사용 정답)
- **안내서**: `교사용-안내서/`
- **인터넷에 올릴 파일**: `../cloudflare/math-review-cloudflare.zip`
- **정한 것과 검사 결과**: `결정기록.md`

고칠 때 확인하는 방법
```
node tests/oracle.mjs 1000     # 정답 검산
node tests/play.js             # 화면 4가지로 끝까지 풀기
node tests/student.js          # 서투르게 써 보기
node tests/duel.js             # 짝·모둠 대결
node tests/en.js               # 영어판에 한국어가 남았는지 (play, duel 앞에 EN=1 을 붙이면 영어 화면으로 풂)
node tests/duel.js https://math-village.daramnote.com/   # 실제 주소 검사 (play, student 도 같은 방법)
python3 tools/levels.py        # 수준별 활동지 정답 검산 (고친 뒤 tools/make_levels.py 로 다시 만듦)
```
그림은 `art-src/village.py`(블렌더 bpy)로 만들고 `art-src/pack.py` 로 줄여 `art/` 에 넣음.

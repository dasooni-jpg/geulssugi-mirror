# 다람 학습지 (선생님 전용)

단원과 문항 수를 고르면 **기본 + 심화 + 최고 난도 문제**로 A4 학습지와 정답지를 만드는 사이트임. 초등 3~6학년 1·2학기 수학.

- 주소: https://worksheet.daramnote.com (2026-12-24부터 비밀번호 잠금을 꺼 둠. 다람노트 앱 목록에는 넣지 않고 검색에도 안 잡히게 함)
- 인터넷 없이 쓰기: 이 폴더의 `index.html` 을 더블클릭함. 단원 목록이 보이면 성공임.

## 쓰는 순서
1. 학년·학기를 누르고 단원을 고름. 오른쪽 [주제 ○개]를 누르면 주제까지 고를 수 있음.
2. [기본 15 + 심화 5] 같은 단추를 누르거나 문항 수를 적음.
3. [학습지 만들기]를 누름. 마음에 안 드는 문제는 [다른 문제로] 나 [빼기]를 누름.
4. [모두 인쇄]를 누름. 문제지와 정답지가 차례로 나옴.

인쇄 창에서 용지는 A4, 배율은 100%(기본값)로 둠. 그림 칸 색이 안 나오면 [배경 그래픽]을 켬.

## 알아 둘 점
- 문제는 48단원 158주제이고 주제마다 기본 9종·심화 9종·최고 난도 8종·틀린 풀이 찾기 1종이 있음(모두 4,266종). 숫자는 낼 때마다 새로 뽑음. 같은 주제에서 여러 문제를 뽑으면 여러 유형이 번갈아 나옴.
- 심화는 한두 단계를 더 생각하는 응용 문제 수준임. 최고 난도(`bank/top3~6.js`)는 여러 조건을 묶거나 거꾸로 생각하고 경우를 빠짐없이 세는 문제임. 그 학년까지 배운 내용만으로 풀 수 있음.
- 처음 474종은 `math-land`(수학 땅따먹기)의 것을 복사한 것임. 한쪽을 고쳐도 다른 쪽은 바뀌지 않음. 추가 316종(`bank/more3~6.js`)은 이 사이트에만 있음.
- 저장한 학습지(최근 40개)는 그 컴퓨터 브라우저에만 남음. 학생 정보는 받지 않음.

- 다람쌤 마스코트(`mascot.png`)는 화면과 문제지·정답지 첫 쪽에 나옴. 그림을 바꾸려면 같은 이름으로 덮어씀.

## 비밀번호 잠금 켜고 끄기
Cloudflare 대시보드 → Workers & Pages → `worksheet` → Settings → Variables and Secrets 에서 바꿈.
- 끄기: 일반 변수(Text) `LOCK` 을 `off` 로 넣음(지금 상태).
- 켜기: `LOCK` 을 지움. `SITE_PASSWORD` 에 넣어 둔 비밀번호로 다시 잠김.
- API 로 다시 올릴 때는 `keep_bindings` 에 `secret_text` 와 `plain_text` 를 모두 넣어야 이 설정이 유지됨.

## 비밀번호 바꾸기
Cloudflare 대시보드 → Workers & Pages → `worksheet` → Settings → Variables and Secrets → `SITE_PASSWORD` 를 고침. 바꾸면 전에 들어와 있던 기기도 모두 다시 물어봄.

## 고친 뒤
```
node build-bank.mjs                          # bank/ 의 문제를 고쳤을 때만
node --test tests/bank.test.mjs tests/more.test.mjs tests/top.test.mjs tests/rounds.test.mjs   # 문제 정답을 다른 식으로 다시 계산
node tests/browser.cjs                       # 화면·인쇄 넘침 검사
cd .. && node build-cloudflare.mjs worksheet # 배포 묶음. 방법B 파일을 워커 worksheet 에 다시 올려야 실제 주소가 바뀜
```

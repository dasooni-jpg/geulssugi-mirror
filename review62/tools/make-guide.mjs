/* 교사용 안내서 제작: node tools/make-guide.mjs → 안내서/교사용-안내서.{md,pdf,html}
   한글·워드 파일은 만든 md 로 이어서 제작함 (README 의 '다시 제작하기' 참고) */
import { createRequire } from 'node:module'; import { writeFileSync, readFileSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { join, dirname } from 'node:path';
const req = createRequire(import.meta.url), here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(root, '안내서');
['math', 'science', 'social', 'korean'].forEach(f => req(`../units/${f}.js`)); globalThis.window ??= globalThis; req('../config.js');
const { ORDER, label } = await import('./units.mjs'), U = globalThis.UNITS;
const plain = s => s.replace(/\{(\d+) (\d+)\/(\d+)\}/g, '$1과 $2/$3').replace(/\{(\d+)\/(\d+)\}/g, '$1/$2').replace(/<[^>]+>/g, '');
// [게임 이름, 학생이 하는 일, 게임이 끝난 뒤 물을 말]
const G = {
  k0: ['책방 탐정', '두 글의 관점을 나누고 문제에 맞는 책을 고름', '두 글쓴이가 똑같이 걱정한 점은 무엇인가요?'],
  k1: ['이야기 열차', '발단·전개·절정·결말 차례로 장면을 잇고 의도를 찾음', '작가의 의도를 짐작한 근거는 어느 문장인가요?'],
  k2: ['꼬마 기자의 면담', '알맞은 말을 골라 면담을 이어 가고 내용을 정리함', '추가 질문을 하면 무엇이 좋은가요?'],
  k3: ['판단 법정', '근거가 타당한지, 관련이 있는지, 지나치게 단정하는지 판결함', '타당하지 않은 근거를 어떻게 고치면 좋을까요?'],
  km: ['매체 나침반', '이용 시간을 약속에 맞게 조절하고 습관을 나눔', '나의 매체 이용에서 이어 갈 습관은 무엇인가요?'],
  k4: ['우리말 낚시', '뜻에 맞는 고유어를 낚고 관용 표현을 완성함', '오늘 낚은 낱말로 문장을 하나 만들어 볼까요?'],
  k5: ['신문사 편집장', '기사를 짜 맞추고 전문에서 육하원칙을 찾음', '독자가 1학년이라면 어떤 낱말을 바꾸어야 할까요?'],
  k6: ['이야기 공방', '갈래를 나누고 비유를 짝지으며 이야기를 바꾸어 봄', '같은 경험을 시와 극으로 쓰면 무엇이 달라지나요?'],
  m1: ['물약 공방', '물약을 분수만큼 나누어 담고 나눗셈을 계산함', '나누는 수가 1보다 작으면 몫은 왜 커지나요?'],
  m2: ['쌓기나무 건축가', '위·앞·옆 설계도에 맞게 쌓기나무를 쌓음', '설계도에 맞는 모양이 하나뿐인가요?'],
  m3: ['로켓 연료를 채워라', '소수점을 옮겨 식을 바꾸고 몫과 남는 양을 구함', '두 수의 소수점을 똑같이 옮겨도 되는 까닭은 무엇인가요?'],
  m4: ['다람 주스 카페', '비에 맞게 주스를 섞고 수익을 비례배분함', '컵 수가 달라도 맛이 같은 까닭은 무엇인가요?'],
  m5: ['굴려라, 다람 바퀴', '바퀴가 굴러간 거리와 원의 넓이를 구함', '지름이 2배이면 원주와 넓이는 각각 몇 배인가요?'],
  m6: ['전개도 공장', '전개도의 옆면을 맞추고 도형의 특징을 나눔', '옆면의 가로와 밑면의 둘레는 왜 같은가요?'],
  s1: ['계절 조종사', '지구의 위치와 태양 고도를 조절함', '자전축이 기울어지지 않으면 어떻게 될까요?'],
  s2: ['연소 탐정', '불이 꺼진 사건에서 사라진 조건을 찾음', '촛불을 끄는 방법마다 없앤 조건은 무엇인가요?'],
  s3: ['회로 연구소', '전선을 돌려 회로를 잇고 전자석의 세기를 조절함', '전구에 불이 켜지지 않을 때 무엇부터 확인할까요?'],
  s4: ['미래 직업 탐험대', '미래 문제를 해결할 기술과 직업을 이음', '내가 관심 있는 직업에는 어떤 과학이 쓰이나요?'],
  o1: ['세계 탐험 비행', '엽서의 힌트로 기후와 지형에 맞는 곳을 찾아감', '적도 가까이인데 서늘한 곳이 있는 까닭은 무엇인가요?'],
  o2: ['꼬마 사장님', '이윤을 계산하고 책임 있는 결정을 내리며 무역을 함', '이윤과 책임이 부딪칠 때 어떻게 결정할까요?'],
  o3: ['지구촌 지킴이', '인구 자료를 읽고 지원금을 네 곳에 나눔', '여러 나라가 함께해야 하는 까닭은 무엇인가요?'] };
const C = globalThis.CONFIG ?? globalThis.window?.CONFIG, n2 = id => String(ORDER.indexOf(id) + 1).padStart(2, '0'), by = s => ORDER.filter(id => U[id].subj === s);
const md = `# 다람이의 6학년 2학기 복습 게임·활동지 교사용 안내서

국어·수학·과학·사회 21단원의 복습 게임 21개와 활동지 126장을 수업에 쓰는 방법을 정리함.

## 1. 바로 시작하기

| 하고 싶은 일 | 여는 파일 | 이렇게 보이면 성공 |
|---|---|---|
| 게임 열기 | review62 폴더의 index.html 을 더블클릭 | 다람이 네 마리 그림과 단원 카드 21개가 보임 |
| 활동지 인쇄 | worksheets 폴더의 단원 PDF 를 더블클릭 | A4 6쪽. 1쪽에 단원 그림이 있음 |
| 정답 보기 | worksheets 폴더의 00-교사용-정답과-풀이.pdf | 22쪽. 단원마다 한 쪽씩 있음 |

- 게임은 설치·로그인·인터넷 없이 열림.
- 게임 파일만 따로 옮기면 그림이 나오지 않음. review62 폴더를 통째로 옮겨야 함.
- 파일 하나로 옮기려면 cloudflare 폴더의 review62-cloudflare.zip 안에 있는 「방법A」의 index.html 을 씀. 그림이 모두 들어 있음.
- 학생 태블릿은 기기마다 파일 여는 방법이 다름. 여러 대에서 쓸 때는 인터넷 주소로 올려 쓰는 편이 쉬움. 올리는 순서는 zip 안의 「1-읽어보세요.txt」에 있음.
- 특정 단원만 열려면 주소 끝에 단원 기호를 붙임. 예) index.html#m1. 기호는 3장의 표에 있음.

## 2. 수업에 쓰는 방법

### 단원 마무리 1차시(40분) 운영안

| 시간 | 활동 | 자료 |
|---|---|---|
| 5분 | 활동지 ①의 빈칸을 채우며 단원 내용을 떠올림 | 활동지 ① |
| 15분 | 게임을 혼자 한 판 함. 틀린 문제는 끝 화면에서 다시 확인함 | 게임 |
| 10분 | 끝 화면에 나온 틀린 문제를 짝에게 설명함 | 끝 화면 |
| 8분 | 틀린 까닭과 관련 있는 활동지를 한 장 골라 풂 | 활동지 ③~⑤ |
| 2분 | 활동지 ⑥의 스스로 점검하기에 표시함 | 활동지 ⑥ |

### 다른 운영 방법

| 상황 | 방법 |
|---|---|
| 전자칠판 한 대뿐일 때 | 모둠이 차례로 나와 한 문제씩 풂. 앉은 모둠은 답과 까닭을 공책에 씀 |
| 태블릿이 둘에 한 대일 때 | 한 명은 설명하고 한 명은 누름. 문제마다 역할을 바꿈 |
| 학기 말 총복습일 때 | 하루에 과목 하나를 정해 별이 적은 단원부터 다시 함 |
| 아침 활동 10분일 때 | 활동지 ② 낱말 찾기나 게임 한 판을 함 |
| 일찍 끝난 학생이 있을 때 | 활동지 ⑥으로 문제를 만들어 친구와 바꾸어 풂 |

운영 시간은 제안임. 학급 상황에 맞게 바꾸어 쓰기 바람.

### 활동지 6종의 쓰임

| 활동지 | 하는 일 | 알맞은 때 |
|---|---|---|
| ① 개념 쏙쏙 | 낱말 상자를 보고 핵심 문장을 완성함 | 도입 |
| ② 낱말 찾기 | 뜻을 읽고 낱말 8개를 글자판에서 찾음 | 아침 활동, 숙제 |
| ③ 기초 튼튼 | 기본 문제 8개를 풂 | 게임 전후 |
| ④ 자료 탐구 | 글·표·그래프·그림을 읽고 4문제를 풂 | 짝 활동 |
| ⑤ 다람이의 실수 찾기 | 틀린 풀이나 생각 4개를 바르게 고침 | 오개념 지도 |
| ⑥ 문제 만들기와 도전 | 문제를 만들고 도전 문제 2개를 풂 | 심화, 스스로 점검 |

## 3. 단원별 연결표

단원 순서는 경기도교육청 예시자료를 따름. 검정 교과서는 출판사마다 순서가 다를 수 있으므로 단원 이름으로 찾기 바람.

${['국어', '수학', '과학', '사회'].map(s => `### ${s}

| 기호 | 단원 | 게임 | 학생이 하는 일 |
|---|---|---|---|
${by(s).map(id => `| ${id} | ${typeof U[id].no === 'number' ? U[id].no + '. ' : `(${U[id].no}) `}${U[id].name} | ${G[id][0]} | ${G[id][1]} |`).join('\n')}`).join('\n\n')}

## 4. 단원별 지도 도움말

게임이 끝난 뒤 물을 말과 자주 나오는 오개념을 단원마다 정리함. 오개념은 활동지 ⑤에서도 다룸.

${ORDER.map(id => `### ${label(U[id])} ${U[id].name}

- 성취기준: ${U[id].std.join(' ')}
- 활동지: ${n2(id)}번 PDF
- 게임이 끝난 뒤 물을 말: ${G[id][2]}
- 오개념: ${plain(U[id].err[0].s)}
- 지도 말: ${plain(U[id].err[0].a)}`).join('\n\n')}

## 5. 게임 규칙과 설정

- 한 번에 맞히면 ${C.점수_첫번에}점, 다시 풀어 맞히면 ${C.점수_다시}점임. 틀려도 점수를 깎지 않음.
- 한 번에 맞힌 비율이 ${C.별3_기준}% 이상이면 별 3개, ${C.별2_기준}% 이상이면 별 2개임. 끝까지 하면 별 1개를 받음.
- 틀리면 힌트가 나옴. ${C.정답보기_횟수}번 틀리면 [정답 보기] 단추가 나옴.
- 시간 제한은 없음. 소리는 처음에 꺼져 있음.
- 계산 문제의 숫자와 보기의 차례는 할 때마다 바뀜.

### 규칙을 바꾸는 방법

| 바꾸려는 범위 | 방법 |
|---|---|
| 이 기기에서만 | 첫 화면의 [선생님 설정]을 누르고 숫자를 바꾼 뒤 [저장]을 누름 |
| 모든 기기에서 | review62 폴더의 config.js 를 메모장으로 열어 숫자를 바꾸고 저장함. 그다음 폴더를 나누어 줌 |

[선생님 설정]에는 비밀번호가 없음. 학생도 열 수 있으므로 필요하면 [처음 값으로]를 눌러 되돌림.

### 난이도(하·중·상)를 고르게 하는 방법

이 기능은 처음에 꺼져 있음. 꺼져 있으면 학생 화면에 단추가 보이지 않음.

| 켜려는 범위 | 방법 |
|---|---|
| 이 기기에서만 | 첫 화면의 [선생님 설정]에서 「난이도 고르기」를 체크하고 [저장]을 누름 |
| 모든 기기에서 | config.js 를 메모장으로 열어 난이도_고르기: 0 을 1로 바꾸고 저장함. 그다음 폴더를 나누어 줌 |

켜면 게임 시작 화면에 [하] [중] [상] 단추가 나타남.

| 단계 | 문제 구성 | 어울리는 때 |
|---|---|---|
| 하 | 어려운 원래 문제를 빼고 기초 문제를 더함 | 낱말과 기본 개념을 다시 볼 때 |
| 중 | 원래 문제에 기본 문제를 더함 | 단원 전체를 고르게 복습할 때 |
| 상 | 쉬운 원래 문제를 빼고 도전 문제를 더함 | 자료를 견주거나 두 단계로 풀 때 |

- 새 문제는 단원마다 단계별로 8개씩 있음. 한 판에는 그 가운데 일부가 무작위로 나옴.
- 더 나오는 문제 수는 [선생님 설정]에서 0~8 사이로 바꿈. 처음 값은 ${C.난이도별_문제수}임.
- 최고 기록은 단계마다 따로 남음. 난이도를 켜기 전의 기록은 '중' 단계로 이어짐.
- 단원 카드에는 세 단계 가운데 가장 많이 받은 별이 보임.

### 모둠 대결을 하는 방법

이 기능도 처음에 꺼져 있음. [선생님 설정]에서 「모둠 대결」을 체크하고 [저장]을 누르면 첫 화면에 [모둠 대결] 단추가 나옴. 전자칠판이나 태블릿 한 대로 함. 인터넷은 필요 없음.

| 차례 | 하는 일 |
|---|---|
| 1 | 모둠 수, 한 모둠이 푸는 문제 수, 단원을 고르고 [대결 시작]을 누름 |
| 2 | 차례가 된 모둠이 의논해 하·중·상 가운데 하나를 고름. 점수는 ${C.대결_점수_하}·${C.대결_점수_중}·${C.대결_점수_상}점임 |
| 3 | 맞히면 점수를 받음. 틀리면 힌트가 나오고 다른 모둠에게 기회가 넘어감 |
| 4 | 기회를 받은 모둠이 맞히면 점수의 ${C.대결_기회점수}%를 받음. 또 틀리면 정답과 풀이가 나옴 |
| 5 | 모든 차례가 끝나면 순위와 함께 다시 볼 내용이 나옴. 점수가 같으면 공동 순위임 |

- 모둠마다 푸는 문제 수가 같음. 기회를 받는 모둠은 바퀴마다 바뀜.
- 단원은 여러 개를 함께 고를 수 있음. 문제가 모자라면 앞에 나온 문제가 다시 나옴.
- 중간에 끄거나 새로 고쳐도 [이어서 하기]로 다시 할 수 있음.
- 제한 시간은 처음에 없음. 점수와 시간은 [선생님 설정]의 「모둠 대결 점수와 시간」에서 바꿈.
- 모둠은 번호로만 나타냄. 이름은 묻지 않음. 혼자 할 때의 별과 기록은 바뀌지 않음.
- 답을 누르는 사람을 차례마다 바꾸면 여러 학생이 참여할 수 있음.

## 6. 평가와 기록에 쓸 때 주의할 점

- 별과 점수는 연습 결과임. 성적에 바로 쓰지 않는 편이 알맞음.
- 별과 최고 점수는 그 기기의 브라우저에만 남음. 선생님 화면으로 모이지 않음.
- 여럿이 한 기기를 쓰면 기록이 섞임. 새로 시작하려면 [선생님 설정]에서 [별·점수 모두 지우기]를 누름.
- 게임은 이름·번호·사진을 묻지 않음. 생성형 AI도 부르지 않음.
- 활동지에는 이름 칸이 있음. 걷은 뒤에는 학급의 개인정보 관리 기준에 맞게 보관함.

## 7. 문제가 생겼을 때

| 증상 | 해결 방법 |
|---|---|
| 그림이 보이지 않음 | index.html 만 옮겼는지 확인함. 폴더를 통째로 옮김 |
| 화면이 하얗게 나옴 | 크롬이나 엣지로 엶. 파일을 오른쪽 단추로 누르고 [연결 프로그램]에서 고름 |
| 압축 파일 안에서 열었더니 깨짐 | 압축을 먼저 푼 뒤 엶 |
| 소리가 나지 않음 | 처음에는 꺼져 있음. 오른쪽 위의 [소리 꺼짐]을 누름 |
| 별이 사라짐 | 브라우저 기록을 지우면 별도 지워짐 |
| 활동지 여백이 잘림 | 인쇄 화면에서 배율을 「실제 크기」로 고름 |

## 8. 자료의 한계와 출처

- 국어 지문은 교과서 글이 아님. 이 자료를 위해 새로 지은 글임.
- 수학 정답은 프로그램으로 다시 계산해 확인함. 서술형 답은 예시 답이므로 뜻이 맞으면 정답으로 봄.
- 도시 기온과 강수량은 어림값임. 관측 자료와 하나씩 맞추어 보지는 못함.
- 대륙별 인구는 2024년 어림값임. 세계 전체와 아프리카 수는 국제 연합 자료에서 확인함. 나머지 대륙은 확실하지 않음.
- 촛불이 탄 시간, 전자석에 붙은 클립 수 등은 자료 해석을 연습하려고 정한 값임.
- 실험은 게임으로 대신할 수 없음. 특히 불을 쓰는 실험은 교과서의 안전 수칙을 따름.

| 자료 | 주소 |
|---|---|
| 경기도교육청 2026학년도 초등학교 5~6학년 수업-평가 계획 예시자료 | https://www.goe.go.kr/resource/goe/na/bbs_2675/2026/02/116dc7a4-254a-44fe-9e77-3e908ecc5ff3.pdf |
| 국제 연합 세계 인구 전망 2024 | https://population.un.org/wpp/ |
| 글꼴 Pretendard (SIL 오픈 글꼴 라이선스) | https://github.com/orioncactus/pretendard |
`;
writeFileSync(join(out, '교사용-안내서.md'), md);
const inl = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(https?:\/\/[^\s|]+)/g, '<a href="$1">$1</a>'), L = md.split('\n'); let h = '', i = 0;
while (i < L.length) { const l = L[i]; let m;
  if ((m = l.match(/^(#+) (.*)/))) { h += `<h${m[1].length}>${inl(m[2])}</h${m[1].length}>`; i++; }
  else if (l[0] === '|') { const r = []; while (L[i]?.[0] === '|') r.push(L[i++].slice(1, -1).split('|').map(c => inl(c.trim()))); h += `<table class="c${r[0].length}"><tr>${r[0].map(c => `<th>${c}</th>`).join('')}</tr>${r.slice(2).map(x => `<tr>${x.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`; }
  else if (l.startsWith('- ')) { h += '<ul>'; while (L[i]?.startsWith('- ')) h += `<li>${inl(L[i++].slice(2)).replace(/^([가-힣 ]{2,16}): /, '<b>$1</b> ')}</li>`; h += '</ul>'; }
  else { if (l.trim()) h += `<p>${inl(l)}</p>`; i++; } }
h = h.replace(/<h3>/g, '<section><h3>').replace(/(?=<section>|<h2>)/g, '\u0001').split('\u0001').map(x => x.startsWith('<section>') ? x + '</section>' : x).join('');
const img = f => `data:image/webp;base64,${readFileSync(join(root, 'img', f)).toString('base64')}`, font = readFileSync(join(root, 'pretendard.woff2')).toString('base64');
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><title>교사용 안내서</title><style>@font-face{font-family:P;src:url(data:font/woff2;base64,${font});font-weight:100 900}@page{size:A4;margin:17mm 17mm 18mm}body{font:500 10.4pt/1.62 P;color:#1d2536;margin:0;word-break:keep-all;overflow-wrap:break-word}.hero{width:100%;border-radius:10px;display:block;height:62mm;object-fit:cover}h1{font-size:23pt;line-height:1.3;margin:7mm 0 2mm;font-weight:850;letter-spacing:-.02em}h2{font-size:15.5pt;margin:9mm 0 3mm;color:#1f4fa8;border-bottom:2px solid #2f6fde;padding-bottom:1.2mm;break-after:avoid}h3{font-size:12pt;margin:5mm 0 1.6mm;break-after:avoid}section{break-inside:avoid}table{border-collapse:collapse;width:calc(100% - 1mm);margin:2mm 0 3mm;font-size:9.8pt;line-height:1.5}th{background:#e8f0fd;color:#1f4fa8;font-weight:750}th,td{border:1px solid #c5cddd;padding:1.5mm 2.4mm;text-align:left;vertical-align:top}tr{break-inside:avoid}.c4 td:first-child,.c4 th:first-child{width:11mm;text-align:center}.c4 td:nth-child(2){width:53mm}.c4 td:nth-child(3){width:35mm}.c2 td:first-child{width:52mm}.c3 td:first-child{width:38mm}.c3 td:last-child{width:52mm}ul{margin:1mm 0 2mm;padding-left:5mm}li{margin:.6mm 0}a{color:#1f4fa8;word-break:break-all;text-decoration:none}</style><img class="hero" src="${img('hub.webp')}">${h}</html>`;

const br = await req('playwright').chromium.launch(), p = await br.newPage(); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: join(out, '교사용-안내서.pdf'), preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<i></i>', footerTemplate: '<div style="width:100%;text-align:center;font-size:8px;color:#666"><span class="pageNumber"></span></div>' }); await br.close(); console.log('안내서 제작 끝');

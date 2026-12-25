/*
 * 인쇄용 개념북 (A4 8쪽)
 * 쪽을 늘리려면 PAGES 에 하나 더하면 됨. fig('m3') = 움직이는 그림의 마지막 장면.
 */
const fr = (n, d, c = '') => `<span class="fr ${c}"><i>${n}</i><i>${d}</i></span>`;
const cmp = (t) => `<b class="cmp">${t}</b>`, bas = (t) => `<b class="bas">${t}</b>`;
const fig = (id, s) => { const m = byId(id); return `<figure>${svg(m, s ?? m.steps, m.base)}</figure>`; };
const qrBox = (id, small) => `<div class="qr${small ? ' small' : ''}" data-qr="${id}"></div>`;
// 가로 띠: 전체 n칸 중 a칸
const tape = (a, n, o = {}) => `<svg class="tape" viewBox="0 0 ${n * 20} 14" preserveAspectRatio="none">${Array.from({ length: n }, (_, i) => `<rect x="${i * 20 + .6}" y="0" width="18.8" height="14" fill="${i < a ? CMP : (o.rest || BASE)}"/>`).join('')}</svg>`;
// 10×10 모눈
const grid = (n) => `<svg class="grid" viewBox="0 0 100 100">${Array.from({ length: 100 }, (_, i) => `<rect x="${Math.floor(i / 10) * 10 + .4}" y="${(i % 10) * 10 + .4}" width="9.2" height="9.2" fill="${on(i, n) ? CMP : (n < 0 ? '#fff' : BASE_L)}"${n < 0 ? ` stroke="${RULE}" stroke-width=".6"` : ''}/>`).join('')}</svg>`;
// 25칸·75칸은 네 토막 모양으로, 나머지는 세로줄부터
function on(i, n) { const q = (i >= 50 ? 2 : 0) + (i % 10 >= 5 ? 1 : 0); return n === 25 || n === 75 ? q < n / 25 : i < n; }
const lines = (n) => `<div class="lines">${'<i></i>'.repeat(n)}</div>`;
const wrong = (q, no, yes, why) => `<section class="wrong"><h3>여기서 자주 틀려요</h3><p class="q">${q}</p>
  <div class="ox"><div class="no"><svg viewBox="0 0 20 20"><path d="M4 4l12 12M16 4L4 16"/></svg><span>${no}</span></div><div class="yes"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/></svg><span>${yes}</span></div></div>
  <p class="why">${why}</p></section>`;
const tell = (q, n = 2) => `<section class="tell"><h3>말로 설명하기</h3><p>${q}</p>${lines(n)}</section>`;

const PAGES = [
{ cover: true, html: `
  <div class="cv-top"><span>6학년 1학기 수학 4단원</span></div>
  <h1>비와 비율<br>개념북</h1>
  <p class="cv-sub">그림으로 보고, 움직여 보고, 말로 설명하기</p>
  <svg class="cv-art" viewBox="0 0 210 120" preserveAspectRatio="xMidYMax slice">${[[1, 2], [2, 5], [3, 4], [5, 8], [7, 10]].map(([a, b], r) => Array.from({ length: b }, (_, i) => `<rect x="${i * 210 / b + .5}" y="${r * 24}" width="${210 / b - 1}" height="23" fill="${i < a ? '#ff6a3d' : '#3a6cc4'}"/>`).join('')).join('')}</svg>` },

{ m: ['m1'], title: '두 수를 비교하기', q: '통을 여러 개 만들면 무엇이 달라지고, 무엇이 그대로일까요?', html: `
  ${fig('m1')}
  <div class="two">
    <section><h3>빼서 비교하기</h3><p>물은 매실청보다 2컵, 4컵, 6컵, 8컵 더 많습니다. 통이 늘 때마다 차가 <b>달라집니다.</b></p></section>
    <section><h3>나누어 비교하기</h3><p>물은 언제나 매실청의 ${bas('3배')}입니다.<br>매실청은 언제나 물의 ${fr(1, 3)}입니다.<br>통이 늘어도 <b>그대로입니다.</b></p></section>
  </div>
  ${wrong('올해 형은 12살, 동생은 6살입니다. 6년 뒤에도 형의 나이는 동생의 2배일까요?', '12 ÷ 6 = 2이므로<br>언제나 2배입니다.', '6년 뒤에는 18살과 12살,<br>2배가 아닙니다.', '나이는 두 사람이 똑같이 한 살씩 늘어납니다. 그래서 차 6살이 그대로이고, 배는 달라집니다.')}
  ${tell('통이 10개일 때 물이 매실청의 몇 배인지, 컵을 세지 않고도 알 수 있는 까닭을 써 봅시다.', 3)}` },

{ m: ['m2'], title: '비', q: `매실청 2컵과 물 5컵을 기호 하나로 나타내면 어떻게 될까요?`, html: `
  <p class="def">두 수를 나눗셈으로 비교하려고 기호 <b>:</b> 를 써서 나타낸 것을 <b>비</b>라고 합니다.</p>
  ${fig('m2')}
  <section><h3>‘에 대한’ 앞에 있는 말이 기준</h3>
  <table class="sense"><tr><td>${bas('물')}에 대한 ${cmp('매실청')}의 비</td><td>${tape(2, 7)}</td><td class="big">${cmp(2)} : ${bas(5)}</td></tr>
  <tr><td>${bas('매실청')}에 대한 ${cmp('물')}의 비</td><td>${tape(5, 7)}</td><td class="big">${cmp(5)} : ${bas(2)}</td></tr>
  <tr><td>${bas('주스 전체')}에 대한 ${cmp('매실청')}의 비</td><td class="over">${tape(7, 7).replaceAll(CMP, BASE)}${tape(2, 7, { rest: 'none' })}</td><td class="big">${cmp(2)} : ${bas(7)}</td></tr></table></section>
  ${wrong('우리 반 20명 중 안경을 쓴 학생은 8명입니다. 안경을 쓰지 않은 학생 수에 대한 쓴 학생 수의 비는?', '8 : 20', '8 : 12', '기준은 전체 20명이 아니라 안경을 쓰지 않은 학생입니다. 20 − 8 = 12명을 먼저 구합니다.')}
  ${tell('2 : 5와 5 : 2는 왜 다른 비일까요? ‘기준’이라는 말을 넣어 써 봅시다.')}` },

{ m: ['m3'], title: '비율', q: '기준량을 1로 보면, 비교하는 양은 얼마일까요?', html: `
  <p class="def">기준량에 대한 비교하는 양의 크기를 <b>비율</b>이라고 합니다. &nbsp; 비율 = ${cmp('비교하는 양')} ÷ ${bas('기준량')}</p>
  ${fig('m3')}
  <section><h3>비를 비율로 바꾸기</h3>
  <table class="conv"><tr><th>비</th><td>${cmp(2)} : ${bas(5)}</td><td>${cmp(3)} : ${bas(4)}</td><td>${cmp(6)} : ${bas(5)}</td></tr>
  <tr><th>분수</th><td>${fr(2, 5, 'c')}</td><td>${fr(3, 4, 'c')}</td><td>${fr(6, 5, 'c')}</td></tr>
  <tr><th>소수</th><td>0.4</td><td>0.75</td><td>1.2</td></tr></table>
  <p class="note">비교하는 양이 기준량보다 크면 비율은 1보다 큽니다.</p></section>
  ${wrong('5에 대한 3의 비율을 분수로 나타내면?', fr(5, 3), fr(3, 5), '먼저 나온 수를 위에 쓰는 것이 아닙니다. ‘5에 대한’이라고 했으므로 5가 기준량이고, 기준량은 분모에 씁니다.')}
  ${tell('2 : 5와 4 : 10은 수가 다른데 비율은 같습니다. 그 까닭을 그림을 보며 써 봅시다.')}` },

{ m: ['m4', 'm5'], title: '비율이 쓰이는 곳', q: '시간도 거리도 다를 때, 넓이도 인구도 다를 때 어떻게 견줄까요?', html: `
  <div class="pair"><div>${fig('m4')}</div><section>${qrBox('m4', 1)}<h3>빠르기</h3><p>${bas('걸린 시간')}에 대한 ${cmp('간 거리')}의 비율입니다.</p><p class="form">${fr('간 거리', '걸린 시간', 'c')}</p><p>시간을 1시간으로 똑같이 맞추어 견줍니다.</p></section></div>
  <div class="pair"><div>${fig('m5')}</div><section>${qrBox('m5', 1)}<h3>인구 밀도</h3><p>${bas('넓이')}에 대한 ${cmp('인구')}의 비율입니다.</p><p class="form">${fr('인구', '넓이', 'c')}</p><p>넓이를 1 km²로 똑같이 맞추어 견줍니다. 점 하나는 50명입니다.</p></section></div>
  ${wrong('가 자동차는 2시간에 160 km, 나 자동차는 3시간에 210 km를 갔습니다. 어느 차가 더 빠를까요?', '더 멀리 간<br>나 자동차', '1시간에 더 멀리 간<br>가 자동차', '걸린 시간이 다르면 거리만 보고 견줄 수 없습니다.')}
  ${tell('빠르기와 인구 밀도를 구하는 방법에서 닮은 점을 써 봅시다.', 3)}` },

{ m: ['m6'], title: '백분율', q: '기준량을 100으로 똑같이 맞추면 무엇이 편해질까요?', html: `
  <p class="def">기준량을 100으로 할 때의 비율을 <b>백분율</b>이라고 합니다. 기호 <b>%</b>를 쓰고 <b>퍼센트</b>라고 읽습니다.</p>
  ${fig('m6')}
  <section><h3>자주 만나는 여섯 가지</h3><div class="six">${[[1, 100], [1, 10], [1, 5], [1, 4], [1, 2], [3, 4]].map(([a, b]) => `<div>${grid(a * 100 / b)}<p>${fr(a, b)}<span>${a / b}</span><b>${a * 100 / b} %</b></p></div>`).join('')}</div></section>
  ${wrong('비율 0.7을 백분율로 나타내면?', '7 %', '70 %', '0.7 × 100 = 70입니다. 7 %는 100칸 중 7칸, 곧 0.07입니다.')}
  ${tell('두 반의 투표 결과를 견줄 때 백분율이 편리한 까닭을 써 봅시다.')}` },

{ m: ['m7', 'm8'], title: '백분율이 쓰이는 곳', q: '무엇을 100 %로 볼까요? 기준량부터 찾아봅시다.', html: `
  <div class="pair"><div>${fig('m7')}</div><section>${qrBox('m7', 1)}<h3>할인율</h3><p>${bas('원래 가격')}에 대한 ${cmp('할인 금액')}의 비율입니다.</p><p class="form">${fr('할인 금액', '원래 가격', 'c')} × 100</p><p>판매 가격은 75 %입니다.</p></section></div>
  <div class="pair"><div>${fig('m8')}</div><section>${qrBox('m8', 1)}<h3>소금물의 진하기</h3><p>${bas('소금물 양')}에 대한 ${cmp('소금 양')}의 비율입니다.</p><p class="form">${fr('소금 양', '소금물 양', 'c')} × 100</p><p>소금물 양은 물과 소금을 더한 양입니다.</p></section></div>
  ${wrong('물 100 g에 소금 25 g을 녹였습니다. 진하기는 몇 %일까요?', `${fr(25, 100)} × 100 = 25 (%)`, `${fr(25, 125)} × 100 = 20 (%)`, '기준량은 물 100 g이 아니라 소금물 125 g입니다.')}
  ${tell('25명이 투표하여 14표를 얻었습니다. 득표율을 구하고, 무엇을 100 %로 보았는지 써 봅시다.')}` },

{ title: '내가 만드는 문제', q: '배운 것을 한 장에 모으고, 친구가 풀 문제를 만들어 봅시다.', html: `
  <section class="sum"><h3>같은 크기, 네 가지 말</h3><div class="sumbar">${tape(3, 4, { rest: BASE_L })}</div>
  <div class="four"><p><b>${cmp(3)} : ${bas(4)}</b>비</p><p><b>${fr(3, 4, 'c')}</b>분수</p><p><b>0.75</b>소수</p><p><b>75 %</b>백분율</p></div></section>
  <section class="make"><h3>문제 만들기</h3><p>교실이나 집에서 비율로 나타낼 수 있는 상황을 찾아 문제를 만듭니다.</p>
  <div class="mk"><div class="mkgrid">${grid(-1)}<p>상황에 맞게 색칠하기</p></div><dl><dt>상황</dt><dd class="tall"></dd><dt class="bas">기준량</dt><dd></dd><dt class="cmp">비교하는 양</dt><dd></dd><dt>비</dt><dd></dd><dt>비율</dt><dd></dd><dt>백분율</dt><dd></dd></dl></div></section>
  <section class="tell"><h3>친구에게 설명하기</h3><p>친구의 문제를 풀고, 무엇을 기준량으로 보았는지 설명해 줍시다. 들은 친구가 고칠 점을 적습니다.</p>${lines(4)}</section>` },
];

function bookHtml() {
  return PAGES.map((p, i) => p.cover ? `<article class="page cover">${p.html}</article>` : `<article class="page p${i + 1} ${i % 2 ? 'left' : 'right'}">
    <header><div><h2>${p.title}</h2><p>${p.q}</p></div>${p.m && p.m.length === 1 ? qrBox(p.m[0]) : ''}</header>
    <div class="body">${p.html}</div>
    <footer><span>6-1 비와 비율</span><b>${i + 1}</b></footer></article>`).join('');
}

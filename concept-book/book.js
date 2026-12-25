/*
 * 인쇄용 책: 단원마다 기초·기본·심화 세 권 (A4)
 *   기초 = 빈칸 채우기 + 따라 풀기 + 정답      기본 = 개념 + 자주 틀리는 곳 + 설명하기 + 문제 만들기
 *   심화 = 도전 문제 + 문제 만들기 + 정답
 * 글 속 약속: {3/4} 분수, [[답]] 빈칸, **말** 형광펜
 */
const LEVELS = { easy: ['기초', '빈칸을 채우며 따라가기'], base: ['기본', '그림으로 이해하고 설명하기'], hard: ['심화', '도전하고 문제 만들기'] };
const fr = (n, d, c = '') => `<span class="fr ${c}"><i>${n}</i><i>${d}</i></span>`;
const fx = (t) => String(t).replace(/(\d|몇|□) (?=(cm|km|kg|m|g|L|%)(?![a-z]))/g, '$1\u00a0').replace(/\{([^{}/]+)\/([^{}/]+)\}/g, (_, n, d) => fr(n, d)).replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>');
const cmp = (t) => `<b class="cmp">${t}</b>`, bas = (t) => `<b class="bas">${t}</b>`;
const fig = (id) => { const m = byId(id); return `<figure>${svg(m, m.steps, m.base)}</figure>`; };
const qrBox = (id, small) => `<div class="qr${small ? ' small' : ''}" data-qr="${id}"></div>`;
const tape = (a, n, o = {}) => `<svg class="tape" viewBox="0 0 ${n * 20} 14" preserveAspectRatio="none">${Array.from({ length: n }, (_, i) => `<rect x="${i * 20 + .6}" y="0" width="18.8" height="14" fill="${i < a ? CMP : (o.rest || BASE)}"/>`).join('')}</svg>`;
// 10×10 모눈. 25칸·75칸은 네 토막 모양으로, 나머지는 세로줄부터
function on(i, n) { const q = (i >= 50 ? 2 : 0) + (i % 10 >= 5 ? 1 : 0); return n === 25 || n === 75 ? q < n / 25 : i < n; }
const grid = (n) => `<svg class="grid" viewBox="0 0 100 100">${Array.from({ length: 100 }, (_, i) => `<rect x="${Math.floor(i / 10) * 10 + .4}" y="${(i % 10) * 10 + .4}" width="9.2" height="9.2" fill="${on(i, n) ? CMP : (n < 0 ? '#fff' : BASE_L)}"${n < 0 ? ` stroke="${RULE}" stroke-width=".6"` : ''}/>`).join('')}</svg>`;
const lines = (n, st) => `<div class="lines">${st ? `<i class="pen">${fx(st)}</i>` : ''}${'<i></i>'.repeat(st ? n - 1 : n)}</div>`;
const box = (h, inner) => `<section><h3>${h}</h3>${fx(inner)}</section>`;
const tb = (rows, c = '') => `<table class="tb ${c}">${rows.map((r) => `<tr>${r.map((q, i) => i ? `<td>${q}</td>` : `<th>${q}</th>`).join('')}</tr>`).join('')}</table>`;
const two = (...a) => `<div class="two">${a.map(([h, t]) => `<section><h3>${h}</h3><p>${fx(t)}</p></section>`).join('')}</div>`;
const wrong = (q, no, yes, why) => `<section class="wrong"><h3>여기서 자주 틀려요</h3><p class="q">${fx(q)}</p>
  <div class="ox"><div class="no"><svg viewBox="0 0 20 20"><path d="M4 4.4c3 3 8 8 12 11.4M16 3.8C12 8 8 12 4.2 16.2"/></svg><span>${fx(no)}</span></div><div class="yes"><svg viewBox="0 0 20 20"><path d="M10.6 2.6C5 2 2.4 6.300 2.700 10.400c.3 4.600 4 7.200 8 6.900 4.300-.3 6.900-3.700 6.600-7.700C17 5.300 14.200 3 9.300 3.100"/></svg><span>${fx(yes)}</span></div></div>
  <p class="why">${fx(why)}</p></section>`;
const tell = (q, n = 2) => `<section class="tell"><h3>말로 설명하기</h3><p>${fx(q)}</p>${lines(n)}</section>`;
// 손글씨 메모와 화살표
const memo = (t) => t ? `<p class="memo pen"><svg viewBox="0 0 40 30"><path d="M36 25C26 27 13 21 7 7M3 15C4 11 5 9 7 6c3 2 5 3 9 4"/></svg>${t}</p>` : '';

// [[답]] → 빈칸. 답은 따로 모음
function blank(t, all) {
  const keep = []; all.push(keep);
  return fx(t.replace(/\[\[(.+?)\]\]/g, (_, a) => { keep.push(a); const plain = a.replace(/\{([^/]+)\/([^}]+)\}/g, (_, n, d) => n.length > d.length ? n : d), w = Math.max(11, [...plain].reduce((x, c) => x + (/[가-힣]/.test(c) ? 5.2 : 2.9), 7)); return `<span class="blank${a.includes('{') ? ' tall' : ''}" style="width:${w.toFixed(0)}mm"></span>`; }));
}
const id = (u, p) => p.m.map((i) => `${u.id}-${i}`);
const figs = (u, p) => p.m.length === 1 ? fig(id(u, p)[0]) : `<div class="figs">${id(u, p).map((m) => `<div>${fig(m)}</div>`).join('')}</div>`;
const head = (u, p, both) => `<header><div><h2>${p.t}</h2><p>${fx(p.q)}</p></div>${p.m && (p.m.length === 1 || both) ? `<div class="qrs">${id(u, p).map((m) => qrBox(m)).join('')}</div>` : ''}</header>`;

const VIEW = {
  base: (u, p) => head(u, p) + `<div class="body">${p.html ? p.html() : `<p class="def">${fx(p.def)}</p><div class="stagebox">${fig(id(u, p)[0])}${memo(p.pen)}</div>${p.sec()}${wrong(...p.wrong)}${tell(p.tell)}`}</div>`,
  easy: (u, p) => { const k1 = [], k2 = []; const html = head(u, p, 1) + `<div class="body">${figs(u, p)}
    <section><h3>빈칸 채우기</h3><ol class="fill">${p.easy.fill.map((t) => `<li>${blank(t, k1)}</li>`).join('')}</ol></section>
    <section class="follow"><h3>따라 풀기</h3><p class="exm"><span>보기</span><b class="pen">${fx(p.easy.ex)}</b></p><ol class="fill">${p.easy.todo.map((t) => `<li>${blank(t, k2)}</li>`).join('')}</ol></section>
    <section class="tell"><h3>말로 설명하기</h3><p>${fx(p.tell || p.ask)}</p>${lines(2, p.st)}</section></div>`; return { html, key: [['빈칸 채우기', k1], ['따라 풀기', k2]] }; },
  hard: (u, p) => ({ html: head(u, p, 1) + `<div class="body">${figs(u, p)}
    ${p.hard.p.map(([q], i) => `<section class="chal"><h3>도전 ${i + 1}</h3><p>${fx(q)}</p><div class="work"></div></section>`).join('')}
    <section class="mkq"><h3>문제 만들기</h3><p>${fx(p.hard.make)}</p>${lines(3)}<p class="sol">풀이와 답</p>${lines(1)}</section></div>`, key: [['', p.hard.p.map((q) => q[1])]] }),
};
const lastPage = (u) => `<header><div><h2>내가 만드는 문제</h2><p>배운 것을 한 장에 모으고, 친구가 풀 문제를 만들어 봅시다.</p></div></header><div class="body">${u.last ? u.last() : `
  <section class="sum"><h3>한눈에 모으기</h3><div class="four big">${u.sum.map(([a, b]) => `<p><b>${fx(b)}</b><span>${fx(a)}</span></p>`).join('')}</div></section>
  <section class="make"><h3>문제 만들기</h3><p>${fx(u.pages[u.pages.length - 1].hard.make)}</p><div class="paper"></div><p class="sol">풀이와 답</p>${lines(2)}</section>
  <section class="tell"><h3>친구에게 설명하기</h3><p>친구의 문제를 풀고, 어떻게 풀었는지 설명해 줍시다. 들은 친구가 고칠 점을 적습니다.</p>${lines(4)}</section>`}</div>`;
const keyPage = (keys) => `<header><div><h2>정답</h2><p>답이 다르면 앞쪽 그림을 다시 보고, 어디에서 달라졌는지 찾아봅시다.</p></div></header><div class="body keys">${keys.map(([t, ks]) => `<section><h3>${t}</h3>${ks.map(([n, k]) => `<p>${n ? `<span>${n}</span>` : ''}${k.map((a, i) => `<b class="pen"><em>${n ? i + 1 : `도전 ${i + 1}`}</em>${[].concat(a).map(fx).join('<i>,</i>')}</b>`).join('')}</p>`).join('')}</section>`).join('')}</div>`;

const paint = (u) => `--a:${u.pal.a};--at:${u.pal.at};--b:${u.pal.b};--al:${u.pal.al};--bl:${u.pal.bl};--deep:${u.pal.deep};--on:${u.pal.on}`;
const coverArt = (u) => `<svg class="cv-art" viewBox="0 0 210 297" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${u.art()}</svg>`;
function bookHtml(u, lv) {
  use(u); const keys = [], list = u.pages.map((p) => { const v = VIEW[lv](u, p); if (typeof v === 'string') return v; keys.push([p.t, v.key]); return v.html; });
  list.push(lv === 'base' ? lastPage(u) : keyPage(keys));
  const wrap = (html, i) => `<article class="page ${lv} ${u.id} p${i} ${i % 2 ? 'right' : 'left'}" style="${paint(u)}">${html}<footer><span>6-${u.sem} ${u.t} <em>${LEVELS[lv][0]}</em></span><b>${i}</b></footer></article>`;
  return `<article class="page cover ${u.id}" style="${paint(u)}">${coverArt(u)}<p class="cv-top">6학년 ${u.sem}학기 수학 ${u.n}단원</p><h1>${u.t}</h1><p class="cv-sub pen">${u.sub}</p><p class="cv-lv">${LEVELS[lv][0]}<span>${LEVELS[lv][1]}</span></p></article>` + list.map((h, i) => wrap(h, i + 2)).join('');
}

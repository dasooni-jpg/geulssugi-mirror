/* 활동지 PDF 제작: node tools/make-sheets.mjs [단원 id ...]   (answers 를 넣으면 정답 책도 제작, 아무것도 안 쓰면 전부 제작) */
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { join, dirname } from 'node:path';
const req = createRequire(import.meta.url), here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), out = join(root, 'worksheets');
['units/math.js', 'units/science.js', 'units/social.js', 'units/korean.js', 'js/figs.js'].forEach(f => req('../' + f)); const { T, esc, render, topv } = globalThis.FIG, U = globalThis.UNITS;
export const ORDER = ['k0','k1','k2','k3','km','k4','k5','k6','m1','m2','m3','m4','m5','m6','s1','s2','s3','s4','o1','o2','o3'];
export const label = u => typeof u.no === 'number' ? `${u.subj} ${u.no}단원` : `${u.subj} ${u.no} 단원`;
export const fileName = id => { const u = U[id]; return `${String(ORDER.indexOf(id) + 1).padStart(2, '0')}-${u.subj}-${typeof u.no === 'number' ? u.no + '단원' : u.no + '단원'}-${u.name.replace(/[, ]+/g, '-')}`; };
const COL = { 국어: '#d9486e', 수학: '#2f6fde', 과학: '#1f9d6b', 사회: '#c77700' };
const rng = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const seedOf = id => [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
const shuf = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* 낱말 찾기 판: 가로·세로로만 숨기고, 각 낱말이 판에 딱 한 번만 나오는지 확인 */
const FILL = [...'가나다라마바사아자차고노도로모보소오조초구누두루무부수우주추기니디리미비시이지치강산들꽃별달숲길밤빛'];
export function countIn(g, w) { let n = 0; const N = g.length; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { if ([...w].every((ch, i) => g[y + dy * i]?.[x + dx * i] === ch)) n++; } return w.length === 1 ? n / 4 : n; }
export function wordGrid(id) {
  const words = U[id].words.map(w => w[0]), N = 10;
  for (let t = 1; t < 9000; t++) {
    const r = rng(seedOf(id) + t * 7919), g = Array.from({ length: N }, () => Array(N).fill('')), pos = {}; let ok = true;
    for (const w of words.slice().sort((a, b) => b.length - a.length)) { let put = false; for (let k = 0; k < 120 && !put; k++) { const d = r() < .5, L = w.length, x = Math.floor(r() * (d ? N - L + 1 : N)), y = Math.floor(r() * (d ? N : N - L + 1)); if ([...w].every((ch, i) => { const c = g[y + (d ? 0 : i)][x + (d ? i : 0)]; return c === '' || (c === ch && L > 1); })) { [...w].forEach((ch, i) => g[y + (d ? 0 : i)][x + (d ? i : 0)] = ch); pos[w] = [x, y, d]; put = true; } } if (!put) { ok = false; break; } }
    if (!ok) continue; const used = new Set(words.join('')); const fill = FILL.filter(c => !used.has(c)); for (const row of g) row.forEach((c, i) => { if (!c) row[i] = fill[Math.floor(r() * fill.length)]; });
    if (words.every(w => countIn(g, w) === 1 + words.filter(v => v !== w && v.includes(w)).length)) return { g, pos };
  } throw new Error('낱말 판을 못 만듦 ' + id);
}
const LINES = n => `<div class="ln">${'<i></i>'.repeat(n)}</div>`, need = x => x.lines || (x.a.length > 34 ? 2 : 1);
const ch = x => x.c ? `<div class="ch">${x.c.map((c, i) => `<span>${'①②③④'[i]} ${T(c)}</span>`).join('')}</div>` : '';
const pic = n => existsSync(join(root, 'img', n + '.webp')) ? `data:image/webp;base64,${readFileSync(join(root, 'img', n + '.webp')).toString('base64')}` : '';
const KINDS = ['개념 쏙쏙', '낱말 찾기', '기초 튼튼', '자료 탐구', '다람이의 실수 찾기', '문제 만들기와 도전'], NUM = '①②③④⑤⑥';
const head = (u, k, sub) => `<header><div class="tag">${label(u)}</div><h1>${esc(u.name)}</h1><div class="kind">${NUM[k]} ${KINDS[k]}</div><img src="${pic(['p_hi', 'p_think', 'p_yes', 'p_think', 'p_no', 'p_win'][k])}"></header><div class="who"><span>6학년 (&nbsp;&nbsp;&nbsp;&nbsp;)반 (&nbsp;&nbsp;&nbsp;&nbsp;)번</span><span>이름: <u></u></span></div><p class="sub">${sub}</p>`;
function sheets(id) {
  const u = U[id], r = rng(seedOf(id)), bl = u.sum.flatMap(s => [...s.matchAll(/\[\[(.+?)\]\]/g)].map(m => m[1])), P = [], pg = (k, sub, b) => P.push(`<section class="pg k${k}" style="--c:${COL[u.subj]}">${head(u, k, sub)}<main>${b}</main><footer>6학년 2학기 복습 활동지 · ${label(u)} · ${NUM[k]}</footer></section>`);
  pg(0, '아래 <b>낱말 상자</b>에서 알맞은 말을 골라 빈칸을 채우세요. 같은 말을 여러 번 쓸 수도 있습니다.', `<div class="hero"><img src="${pic(id)}"></div><div class="bank">${shuf([...new Set(bl)], r).map(b => `<span>${T(b)}</span>`).join('')}</div><ol class="sum">${u.sum.map(s => `<li>${T(s).replace(/\[\[(.+?)\]\]/g, (_, w) => `<em style="min-width:${Math.max(18, w.length * 5.2 + 8)}mm"></em>`)}</li>`).join('')}</ol><div class="one"><b>한 문장으로 정리하기</b> 이 단원에서 가장 중요하다고 생각한 내용을 쓰세요.${LINES(2)}</div>`);
  const wg = wordGrid(id);
  pg(1, '뜻에 맞는 낱말을 쓰고 글자판에서 찾아 ○표 하세요. (방향: <b>왼쪽 → 오른쪽</b>, <b>위 → 아래</b>)', `<ol class="def">${u.words.map(w => `<li><span>${T(w[1])}</span><em>${[...w[0]].map(() => '<i></i>').join('')}</em></li>`).join('')}</ol><table class="ws">${wg.g.map(row => `<tr>${row.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`);
  const math = u.subj === '수학';
  pg(2, math ? '계산 과정이 보이게 풀이를 쓰고 답을 구하세요.' : '배운 내용을 떠올리며 물음에 답하세요.', `<ol class="q ${math ? 'two' : ''}">${u.basic.map(x => `<li><div>${T(x.q)}${x.fig ? `<div class="bf">${render(x.fig)}</div>` : ''}${ch(x)}</div>${math ? '<div class="work"></div><div class="ans">답 <u></u></div>' : LINES(x.c ? 0 : need(x))}</li>`).join('')}</ol>`);
  pg(3, esc(u.data.text.length < 90 ? u.data.text : '다음 글을 읽고 물음에 답하세요.'), `<h2>${esc(u.data.t)}</h2>${u.data.text.length >= 90 || !u.data.fig ? `<div class="read ${id === 'k6' ? 'poem' : ''}">${T(u.data.text)}</div>` : ''}${u.data.fig ? `<div class="fg">${render(u.data.fig)}</div>` : ''}<ol class="q">${u.data.qs.map(x => `<li><div>${T(x.q)}</div>${LINES(Math.max(need(x), x.lines || 1))}</li>`).join('')}</ol>`);
  pg(4, '다람이가 잘못 생각한 문장입니다. 어디가 틀렸는지 <b>밑줄</b>을 긋고, 바르게 고치고, 까닭을 설명하세요.', u.err.map((x, i) => `<div class="er"><div class="say"><b>${i + 1}</b><span>${T(x.s)}</span></div><div class="fx"><div>바르게 고치기${LINES(1)}</div><div>까닭 설명하기${LINES(2)}</div></div></div>`).join(''));
  const m = u.make;
  pg(5, '보기를 참고해 나만의 문제를 만들고, 도전 문제도 풀어 보세요.', `<div class="ex"><b>보기</b> ${T(m.ex.q)} <span class="exa">답: ${T(m.ex.a)}</span></div><h2>내가 만드는 문제</h2><p>${T(m.p)}</p>${m.grid ? `<div class="mkrow">${topv([[0, 0, 0], [0, 0, 0], [0, 0, 0]], { empty: true, u: 40 })}<div class="mk"></div></div>` : `<div class="mk ${m.box ? 'big' : ''}"></div>`}<h2>도전 문제</h2><ol class="q">${m.chal.map(x => `<li><div class="cf"><span>${T(x.q)}</span>${x.fig ? render(x.fig) : ''}</div>${math ? '<div class="work"></div>' : LINES(2)}</li>`).join('')}</ol><h2>스스로 점검하기</h2><table class="self"><tr><th></th><th>잘함</th><th>보통</th><th>더 노력</th></tr>${m.self.map(s => `<tr><td>${esc(s)}</td><td>○</td><td>○</td><td>○</td></tr>`).join('')}</table>`);
  return P;
}
function answers(id) {
  const u = U[id], wg = wordGrid(id), hit = new Set(); u.words.forEach(([w]) => { const [x, y, d] = wg.pos[w]; [...w].forEach((_, i) => hit.add(`${x + (d ? i : 0)},${y + (d ? 0 : i)}`)); });
  const li = a => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
  return `<section class="an" style="--c:${COL[u.subj]}"><h1><small>${label(u)}</small> ${esc(u.name)}</h1><p class="std">${u.std.map(esc).join('<br>')}</p><div class="cols"><h3>① 개념 쏙쏙</h3>${li(u.sum.map(s => T(s).replace(/\[\[(.+?)\]\]/g, '<mark>$1</mark>')))}<h3>② 낱말 찾기</h3>${li(u.words.map(w => `<b>${w[0]}</b>`)).replace('<ol>', '<ol class="w4">')}<table class="ws mini">${wg.g.map((row, y) => `<tr>${row.map((c, x) => `<td class="${hit.has(x + ',' + y) ? 'h' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table><h3>③ 기초 튼튼</h3>${li(u.basic.map(x => T(x.a)))}<h3>④ 자료 탐구</h3>${li(u.data.qs.map(x => T(x.a)))}<h3>⑤ 다람이의 실수 찾기</h3>${li(u.err.map(x => T(x.a)))}<h3>⑥ 도전 문제</h3>${li(u.make.chal.map(x => T(x.a)))}</div></section>`;
}
const font = `@font-face{font-family:P;src:url(data:font/woff2;base64,${readFileSync(join(root, 'pretendard.woff2')).toString('base64')});font-weight:100 900}`;
const css = readFileSync(join(here, 'sheets.css'), 'utf8'), page = b => `<!doctype html><html lang="ko"><meta charset="utf-8"><style>${font}${css}</style><body>${b}</body></html>`;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = req('playwright'), args = process.argv.slice(2), book = !args.length || args.includes('answers'), ids = args.length ? args.filter(a => a !== 'answers') : ORDER; mkdirSync(out, { recursive: true });
  const br = await chromium.launch(); let bad = 0; const q = ids.slice();
  await Promise.all([0, 1, 2].map(async () => { const p = await br.newPage({ viewport: { width: 794, height: 1123 } }); while (q.length) { const id = q.shift(), S = sheets(id); await p.setContent(page(S.join(''))); await p.evaluate(() => document.fonts.ready);
    const over = await p.evaluate(() => [...document.querySelectorAll('.pg')].map((s, i) => { const m = s.querySelector('main'), f = s.querySelector('footer').getBoundingClientRect(), last = Math.max(...[...m.children].map(c => c.getBoundingClientRect().bottom)); const cut = [m, ...m.querySelectorAll('ol,li,.er,.mk')].some(e => e.scrollHeight > e.clientHeight + 3 && e.clientHeight), kids = [...m.children].map(c => c.getBoundingClientRect()), lap = kids.some((k, j) => j && k.top < kids[j - 1].bottom - 2) || [...m.querySelectorAll('.q>li')].some(l => { const w = l.querySelector('.ans'), d = l.firstElementChild; return w && w.getBoundingClientRect().top < d.getBoundingClientRect().bottom - 1; }); const wide = [...m.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > s.getBoundingClientRect().right - 20); return { i: i + 1, gap: Math.round(f.top - last), wide, cut, lap }; }));
    for (const o of over) if (o.gap < 0 || o.wide || o.cut || o.lap) { bad++; console.log(`! ${id} ${o.i}쪽 넘침 ${o.gap}px ${o.wide ? '가로 넘침 ' : ''}${o.cut ? '안쪽 넘침 ' : ''}${o.lap ? '겹침' : ''}`); } if (process.env.GAP) console.log(id, over.map(o => o.gap).join(' '));
    await p.pdf({ path: join(out, fileName(id) + '.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true }); if (process.env.SHOT) { const el = await p.$$('.pg'); for (let i = 0; i < 6; i++) await el[i].screenshot({ path: `${process.env.SHOT}/${id}-${i + 1}.png` }); } } }));
  if (book) { const p = await br.newPage(); await p.setContent(page(`<section class="cover"><img src="${pic('hub')}"><h1>6학년 2학기 복습 활동지<br>정답과 풀이</h1><p>국어 8 · 수학 6 · 과학 4 · 사회 3단원 / 단원마다 6종, 모두 126장</p><p>‘예)’로 시작하는 답은 예시 답안입니다. 뜻이 통하면 정답으로 봅니다.<br>이 문서는 교사용입니다. 학생에게 나누어 주지 않도록 따로 보관하세요.</p></section>` + ORDER.map(answers).join(''))); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: join(out, '00-교사용-정답과-풀이.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true }); }
  await br.close(); console.log(`활동지 ${ids.length}단원 제작, 넘침 ${bad}곳`); if (bad) process.exitCode = 1;
}

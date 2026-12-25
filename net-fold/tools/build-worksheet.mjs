/*
 * 수업용 활동지 PDF 만들기: node net-fold/tools/build-worksheet.mjs
 *  결과: net-fold/worksheet/전개도-활동지-학생용.pdf (활동지 4쪽 + 오리기 도안 4쪽), 전개도-활동지-정답과-안내.pdf (2쪽)
 *  전개도와 정답은 앱과 같은 계산(js/core.js, js/solid.js)으로 만듦. 오리기 도안과 1cm 모눈은 100%로 인쇄하면 실제 길이임
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
await import('../js/core.js'); await import('../js/solid.js');
const { NetSolid: N } = globalThis, { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return createRequire('/opt/')('playwright'); } })();
const out = join(dirname(fileURLToPath(import.meta.url)), '../worksheet'), B = N.BASES, JA = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌ', f2 = (v) => +v.toFixed(3);
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const qr = (t) => execFileSync('python3', ['-c', 'import sys,qrcode\nm=qrcode.QRCode(border=0,box_size=1);m.add_data(sys.argv[1]);m.make();q=m.get_matrix();n=len(q);print(f\'<svg class="qr" viewBox="0 0 {n} {n}"><path d="\'+"".join(f"M{x} {y}h1v1h-1z" for y in range(n) for x in range(n) if q[y][x])+\'"/></svg>\')', t]).toString();

// ── 그리기 ──
const line = (a, b, c) => `<path class="${c}" d="M${f2(a[0])} ${f2(a[1])}L${f2(b[0])} ${f2(b[1])}"/>`, poly = (p, c, m = '') => `<polygon class="${c}" points="${p.map((q) => q.map(f2).join()).join(' ')}" ${m}/>`;
function draw(net, o = {}) { // 자르는 선은 실선, 접는 선은 점선
  const c = N.check(net), same = (a, b, q) => N.len(a, q) + N.len(b, q.slice(2)) < 0.03, fold = (a, b) => c.folds.some((q) => same(a, b, q) || same(b, a, q)); let s = '';
  net.faces.forEach((f, i) => { const k = `f ${o.fill && f.r === 'b' ? 'b' : ''}`; s += f.c ? `<circle class="${k} cut" cx="${f2(f.c[0])}" cy="${f2(f.c[1])}" r="${f.rad}"/>` : poly(f.p, k); });
  net.faces.forEach((f, i) => f.p && f.p.forEach((_, j) => { const [a, b] = N.edge(f.p, j), hot = o.hot && o.hot.includes(`${i}:${j}`); if (hot) s += line(a, b, 'hot'); if (!fold(a, b)) s += line(a, b, 'cut'); }));
  for (const q of c.folds) s += line(q, q.slice(2), 'fold'); return s;
}
// w, h: 종이 위 크기(칸). u: 한 칸의 mm
const board = (w, h, u, inner, o = {}) => { let g = ''; if (o.grid !== false) { for (let x = 0; x <= w; x++) g += line([x, 0], [x, h], 'g'); for (let y = 0; y <= h; y++) g += line([0, y], [w, y], 'g'); } return `<svg viewBox="0 0 ${w} ${h}" style="width:${w * u}mm;height:${h * u}mm;--u:${1 / u}" class="${o.cls || ''}">${g}${inner}</svg>`; };
const shift = (net, x, y) => ({ ...net, faces: net.faces.map((f) => (f.c ? { ...f, c: [f.c[0] + x, f.c[1] + y] } : { ...f, p: f.p.map((p) => [p[0] + x, p[1] + y]) })) });
const text = (t, x, y, s, c = '') => `<text x="${f2(x)}" y="${f2(y)}" font-size="${s}" class="${c}">${t}</text>`;
const words = { same: '두 밑면이 같은 쪽에 붙어 있어서 한쪽은 겹치고 반대쪽은 뚫림.', sides: (p) => `밑면이 ${N.POLY[p.at[1]]}이면 옆면이 ${p.at[1]}개 있어야 하는데 ${p.at[0]}개뿐임.`, flip: '한쪽 밑면이 뒤집혀 붙어 있어서 만나는 변의 길이가 서로 다름.', wrap: (p) => `옆면의 가로(${p.len[0]}칸)가 원의 둘레(약 ${p.len[1]}칸)보다 짧아서 틈이 생김.` };

// ── 활동 1: 될까, 안 될까 ──
const right3 = [[0, 0], [4, 0], [0, 3]]; // 직각이 모눈에 맞는 삼각형 (변 4, 5, 3)
const cards = [
  N.strip(B.tri, 4, { first: 2, top: 0, bot: 2 }),
  N.strip(right3, 3, { first: 0, top: 0, bot: 0, wrong: 'flip' }),
  N.strip([[1, 0], [3, 0], [4, 2], [0, 2]], 3, { first: 3, top: 2, bot: 0 }),
  N.strip(B.pent, 4, { first: 0, top: 4, bot: 2, wrong: 'less' }),
  N.cyl(1.5, 3, { w: 6 }),
  N.cyl(1.5, 3, { a: 0.2, b: 0.8 }),
].map((n) => ({ net: n, chk: N.check(n) }));
assert.deepEqual(cards.map((c) => c.chk.ok), [true, false, true, false, false, true]); cards.forEach((c, i) => { const e = N.extent(c.net); assert(N.clean(c.net.faces, c.net.links)); assert(e.w <= 16 && e.h <= 10.4, `${i + 1}번이 칸보다 큼 ${e.w.toFixed(1)}×${e.h.toFixed(1)}`); });
const NAME = (c) => (c.net.kind === 'cyl' ? '원기둥' : N.KIND[c.net.base]);
const why = (c) => { const p = c.chk.problems[0], w = p && words[p.type]; return typeof w === 'function' ? w(p) : w; };
const cardW = 18, cardH = 11, cu = 4.6;
const card = (c, i) => { const e = N.extent(c.net); return `<div class="card"><b class="no">${i + 1}</b>${board(cardW, cardH, cu, draw(shift(c.net, Math.round((cardW - e.w) / 2), (c.net.kind === 'cyl' || c.net.base < 5 ? Math.round((cardH - e.h) / 2) : (cardH - e.h) / 2))))}
  <div class="q"><span>내 예상</span><i class="ox">돼요</i><i class="ox">안 돼요</i><span class="sp">접은 결과</span><i class="ox">돼요</i><i class="ox">안 돼요</i></div><div class="q"><span>까닭</span><u></u></div></div>`; };

// ── 활동 2: 만나는 곳 ──
const meet = N.strip(right3, 6, { first: 1, top: 0, bot: 0 }), mc = N.check(meet); assert(mc.ok);
// 둘레를 따라가며 점에 이름 붙이기 (왼쪽 위에서 시작, 시계 방향)
const cutE = meet.faces.flatMap((f, i) => f.p.map((_, j) => ({ id: `${i}:${j}`, e: N.edge(f.p, j) }))).filter(({ e }) => !mc.folds.some((q) => N.len(e[0], q) + N.len(e[1], q.slice(2)) < 0.03 || N.len(e[1], q) + N.len(e[0], q.slice(2)) < 0.03));
const ring = [cutE.reduce((a, b) => (b.e[0][0] + b.e[0][1] * 0.01 < a.e[0][0] + a.e[0][1] * 0.01 ? b : a))]; while (ring.length < cutE.length) ring.push(cutE.find((q) => N.len(q.e[0], ring[ring.length - 1].e[1]) < 0.01));
const nameOf = (p) => JA[ring.findIndex((q) => N.len(q.e[0], p) < 0.01)], seg = (q) => [nameOf(q.e[0]), nameOf(q.e[1])].join(''), cornerId = (q) => mc.corner[q.id];
const mateOf = (q) => ring.find((r) => r.id === mc.edgeMate[q.id]), pts = (q) => ring.filter((r) => r !== q && cornerId(r) === cornerId(q)).map((r) => nameOf(r.e[0]));
const long = ring.find((q) => Math.abs(N.len(...q.e) - 6) < 0.01), other = ring.find((q) => Math.abs(N.len(...q.e) - 5) < 0.01 && mateOf(q) && q.e[0][1] !== q.e[1][1]), three = ring.find((q) => pts(q).length === 2); assert(long && other && three);
const mid2 = N.extent(meet), M0 = [3, 1], sm = shift(meet, ...M0);
const labels = ring.map((q, i) => { const p = q.e[0], a = ring[(i + ring.length - 1) % ring.length].e[0], b = q.e[1], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], l = Math.hypot(...u), m = Math.hypot(...v), o = [u[1] / l + v[1] / m, -u[0] / l - v[0] / m], k = Math.hypot(...o) || 1; return text(nameOf(p), p[0] + M0[0] + o[0] / k * 0.55, p[1] + M0[1] + o[1] / k * 0.55, 0.62, 'nm'); }).join('');
const sizes = (() => { const s = sm.faces.filter((f) => f.r === 's'), y = s[0].p[2][1], h = s[0].p[0]; return s.map((f) => { const w = N.len(f.p[0], f.p[1]); return text(`${f2(w)} cm`, (f.p[0][0] + f.p[1][0]) / 2, f.p[0][1] + 0.75, 0.52, 'dm'); }).join('') + text('6 cm', h[0] + 0.85, (h[1] + y) / 2, 0.52, 'dm'); })();

// ── 활동 3: 그리기 (1cm 모눈) ──
const goal = N.strip(right3, 4, { first: 1, top: 0, bot: 0 }); assert(N.check(goal).ok);
const g0 = shift(goal, 3, 1), given = { ...g0, faces: g0.faces }; const topFace = g0.faces.findIndex((f) => f.r === 'b' && N.mid(f.p)[1] < 4), hold = g0.links.find((l) => l[1] === topFace)[0];
const part = (() => { const f = [g0.faces[hold], g0.faces[topFace]], e = N.edge(f[0].p, 0); return f.map((q) => poly(q.p, 'f')).join('') + f.flatMap((q) => q.p.map((_, j) => N.edge(q.p, j))).filter(([a, b]) => !(N.len(a, e[0]) + N.len(b, e[1]) < 0.01 || N.len(a, e[1]) + N.len(b, e[0]) < 0.01)).map(([a, b]) => line(a, b, 'cut')).join('') + line(...e, 'fold'); })();
const alt = N.strip(right3, 4, { first: 0, top: 0, bot: 2 }); assert(N.check(alt).ok);

// ── 오리기 도안: 풀칠하는 날개는 만나는 두 변 가운데 한쪽에만, 다른 면과 겹치지 않는 곳에 ──
function tabs(net) {
  const c = N.check(net), used = [], done = new Set(), bad = (p, own) => net.faces.some((f, i) => i !== own && hit(p, N.out(f))) || used.some((q) => hit(p, q)); let s = '';
  const inside = (p, P) => P.every((a, i) => { const b = P[(i + 1) % P.length]; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0.02; }), cross = (a, b, p, q) => { const d = (o, x, y) => (x[0] - o[0]) * (y[1] - o[1]) - (x[1] - o[1]) * (y[0] - o[0]); return d(a, b, p) * d(a, b, q) < -1e-6 && d(p, q, a) * d(p, q, b) < -1e-6; };
  const hit = (A, D) => A.some((p) => inside(p, D)) || D.some((p) => inside(p, A)) || A.some((p, i) => D.some((q, j) => cross(p, A[(i + 1) % A.length], q, D[(j + 1) % D.length])));
  const isFold = (a, b) => c.folds.some((q) => N.len(a, q) + N.len(b, q.slice(2)) < 0.03 || N.len(b, q) + N.len(a, q.slice(2)) < 0.03);
  net.faces.forEach((f, i) => f.p && f.p.forEach((_, j) => { const id = `${i}:${j}`, mate = c.edgeMate[id]; if (done.has(id) || !mate || net.faces[+mate.split(':')[0]].c) return; if (isFold(...N.edge(f.p, j))) return;
    for (const k of [id, mate]) { const [a, b] = k.split(':').map(Number), [p, q] = N.edge(net.faces[a].p, b), l = N.len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [u[1], -u[0]], d = 0.75, t = [p, q, [q[0] - u[0] * 0.75 + n[0] * d, q[1] - u[1] * 0.75 + n[1] * d], [p[0] + u[0] * 0.75 + n[0] * d, p[1] + u[1] * 0.75 + n[1] * d]]; if (bad([[p[0] + u[0] * 0.02, p[1] + u[1] * 0.02], [q[0] - u[0] * 0.02, q[1] - u[1] * 0.02], t[2], t[3]].map((z, y) => (y < 2 ? [z[0] + n[0] * 0.02, z[1] + n[1] * 0.02] : z)), a)) continue; used.push(t); s += poly(t, 'tab') + line(p, q, 'fold'); done.add(id); done.add(mate); return; }
    throw new Error('날개 놓을 자리 없음 ' + id); }));
  return { svg: s, pts: used.flat(), n: used.length };
}
const scale = (P, k) => P.map((p) => p.map((v) => v * k)), reg = (n, s) => { const R = s / 2 / Math.sin(Math.PI / n); return Array.from({ length: n }, (_, i) => [R * Math.cos(i / n * 2 * Math.PI), R * Math.sin(i / n * 2 * Math.PI)]); };
const big3 = scale(right3, 1.3);
const cuts = [
  { t: '삼각기둥', d: '밑면은 한 변이 4.5 cm인 정삼각형, 높이는 8 cm', net: N.strip(reg(3, 4.5), 8, { first: 2, top: 1, bot: 1 }), tab: true, ask: '접어서 세우면 어느 면이 밑면인가요?' },
  { t: '육각기둥', d: '밑면은 한 변이 2.8 cm인 정육각형, 높이는 7 cm', net: N.strip(reg(6, 2.8), 7, { first: 0, top: 3, bot: 4 }), tab: true, ask: '꼭짓점과 모서리는 모두 몇 개인가요?' },
  { t: '원기둥', d: '밑면의 반지름은 2.5 cm, 높이는 8 cm', net: N.cyl(2.5, 8, { a: 0.5, b: 0.5 }), side: true, ask: '옆면의 가로를 자로 재어 보세요. 원의 둘레와 같은가요?' },
  { t: '수수께끼 전개도', d: '무엇이 될까요? 접기 전에 먼저 예상해 보세요.', net: N.strip(big3, 7, { first: 1, top: 0, bot: 0, wrong: 'flip' }), ask: '접어 보니 어디가 맞지 않나요? 어떻게 고치면 될까요?' },
];
const ruler = `<svg class="ruler" viewBox="-0.3 0 5.6 1" style="width:56mm;height:10mm;--u:.1"><path class="cut" d="M0 .5H5"/>${[0, 1, 2, 3, 4, 5].map((x) => `<path class="cut" d="M${x} .28V.5"/>` + text(x, x, 0.8, 0.3)).join('')}</svg>`;
const cutPage = (c, i) => { const chk = N.check(c.net), T = c.tab ? tabs(c.net) : { svg: '', pts: [] }; let sv = T.svg, all = c.net.faces.flatMap(N.out).concat(T.pts);
  if (c.side) { const [, a, b] = c.net.faces[0].p, t = [a, [a[0] + 0.8, a[1] + 0.4], [b[0] + 0.8, b[1] - 0.4], b]; sv += poly(t, 'tab') + line(a, b, 'fold'); all = all.concat(t); }
  const x = Math.min(...all.map((p) => p[0])), y = Math.min(...all.map((p) => p[1])), w = Math.max(...all.map((p) => p[0])) - x, h = Math.max(...all.map((p) => p[1])) - y; assert(w <= 19 && h <= 21.2, `${c.t} 종이보다 큼 ${w.toFixed(1)}×${h.toFixed(1)}`); if (c.tab) assert(chk.ok);
  // 접는 선이 날개의 접는 선과 겹치므로 자르는 선은 날개가 없는 변에만
  const tabbed = (a, b) => (T.pts.length ? Array.from({ length: T.pts.length / 4 }, (_, k) => T.pts.slice(k * 4, k * 4 + 2)).some(([p, q]) => N.len(p, a) + N.len(q, b) < 0.01) : false) || (c.side && Math.abs(a[0] - c.net.faces[0].p[1][0]) < 0.01 && Math.abs(b[0] - a[0]) < 0.01 && Math.abs(N.len(a, b) - c.net.h) < 0.01);
  const folds = chk.folds, isF = (a, b) => folds.some((q) => N.len(a, q) + N.len(b, q.slice(2)) < 0.03 || N.len(b, q) + N.len(a, q.slice(2)) < 0.03); let s = '';
  c.net.faces.forEach((f) => { if (f.c) s += `<circle class="cut" cx="${f2(f.c[0])}" cy="${f2(f.c[1])}" r="${f.rad}"/>`; else f.p.forEach((_, j) => { const [a, b] = N.edge(f.p, j); if (!isF(a, b) && !tabbed(a, b)) s += line(a, b, 'cut'); }); }); folds.forEach((q) => (s += line(q, q.slice(2), 'fold')));
  return `<section class="cutp"><header><span class="tag">오리기 도안 ${i + 1}</span><h1>${c.t}</h1><p>${c.d}</p></header><div class="mid"><svg viewBox="${f2(x - 0.1)} ${f2(y - 0.1)} ${f2(w + 0.2)} ${f2(h + 0.2)}" style="width:${f2(w + 0.2) * 10}mm;height:${f2(h + 0.2) * 10}mm;--u:.1">${sv}${s}</svg></div>
  <div class="ask"><b>생각해 보기</b> ${c.ask}<u></u></div><footer>${ruler}<div><b>실선</b>은 자르고, <b>점선</b>은 접어요.${c.tab || c.side ? ' 회색 날개에 풀칠해요.' : ' 테이프로 붙여요.'}${c.side ? ' 원은 테이프로 붙여요.' : ''}<br>위 자가 5 cm가 아니면 ‘실제 크기(100%)’로 다시 인쇄해요.</div></footer></section>`; };

// ── 쪽 ──
const who = '<div class="who"><span>&nbsp;&nbsp;&nbsp;학년</span><span>&nbsp;&nbsp;&nbsp;반</span><span>&nbsp;&nbsp;&nbsp;번</span><span class="nick">별명</span></div>';
const head = (n, t, d) => `<header><div class="row"><span class="tag">활동 ${n}</span>${who}</div><h1>${t}</h1><p>${d}</p></header>`;
const QR = qr('https://shape.daramnote.com');
const student = `
<section>${head(1, '접으면 될까, 안 될까?', '머릿속으로 먼저 접어 보고 예상에 ○표 해요. 직접 접거나 앱으로 확인한 뒤 결과와 까닭을 써요. 모눈 한 칸의 길이는 모두 같아요.')}<div class="cards">${cards.map(card).join('')}</div></section>
<section>${head(2, '접으면 어디와 만날까?', '아래 전개도를 접어 삼각기둥을 만들어요. 그림의 모눈 한 칸은 1 cm를 나타내요.')}
  <div class="mid">${board(18, 14, 8.6, draw(sm) + labels + sizes)}</div>
  <ol class="qs"><li>밑면 두 개를 찾아 색칠해요.</li><li>선분 ${seg(long)}과 만나는 선분은 <u class="s"></u> 이에요.</li><li>선분 ${seg(other)}과 만나는 선분은 <u class="s"></u> 이에요.</li><li>점 ${nameOf(three.e[0])}과 만나는 점을 모두 쓰면 <u class="s"></u> 이에요.</li><li>옆면 세 개의 가로를 더하면 <u class="xs"></u> cm예요. 이 길이가 밑면의 둘레와 같은 까닭을 써요.<u></u></li><li>밑면의 반지름이 2 cm인 원기둥을 펼치면 옆면의 가로는 <u class="xs"></u> cm예요. (원주율: 3.14) 구한 방법을 써요.<u></u></li></ol></section>
<section>${head(3, '전개도를 완성해요', '밑면이 직각삼각형(세 변이 3 cm, 4 cm, 5 cm)이고 높이가 4 cm인 삼각기둥이에요. 모눈 한 칸은 1 cm예요.')}
  <h2><b>1</b> 면 두 개가 그려져 있어요. 나머지 면 세 개를 그려 전개도를 완성해요.</h2><div class="mid">${board(18, 11, 10, part)}</div>
  <h2><b>2</b> 같은 삼각기둥의 <em>다른 모양</em> 전개도를 그려요. 접는 선은 점선으로 그려요.</h2><div class="mid">${board(18, 10, 10, '')}</div></section>
<section>${head(4, '내가 만드는 전개도 문제', '각기둥이나 원기둥의 전개도를 그려 친구에게 문제를 내요. 일부러 안 되는 전개도를 그려도 좋아요.')}
  <div class="mid">${board(18, 11, 10, '')}</div>
  <table><tr><th>정답</th><td><i class="ox">돼요</i> <i class="ox">안 돼요</i></td><th>친구의 예상</th><td><i class="ox">돼요</i> <i class="ox">안 돼요</i></td></tr><tr class="hi"><th>내가 쓴<br>까닭</th><td colspan="3"></td></tr><tr class="hi"><th>친구의<br>설명</th><td colspan="3"></td></tr></table>
  <h2>전개도가 맞는지 볼 때 확인할 것 세 가지를 내 말로 정리해요.</h2><ol class="three"><li><u></u></li><li><u></u></li><li><u></u></li></ol>
  <div class="app">${QR}<div><b>shape.daramnote.com</b>친구가 그린 전개도를 앱으로 찍으면 접어 볼 수 있어요. 선을 진하게 긋고, 종이를 똑바로 내려다보며 찍어요.</div></div></section>
${cuts.map(cutPage).join('')}`;

const mini = (c, i) => { const e = N.extent(c.net), hot = c.chk.problems.flatMap((p) => p.edges); return `<tr><th>${i + 1}</th><td class="im">${board(cardW, cardH, 1.75, draw(shift(c.net, (cardW - e.w) / 2, (cardH - e.h) / 2), { hot, fill: true }), { grid: false })}</td><td><b class="${c.chk.ok ? 'o' : 'x'}">${c.chk.ok ? '돼요' : '안 돼요'}</b></td><td>${c.chk.ok ? `${NAME(c)}이 됨.${i === 5 ? ' 두 원이 서로 다른 자리에 있어도 됨.' : ' 두 밑면이 서로 다른 옆면에 붙어 있어도 됨.'}` : why(c)}</td></tr>`; };
const sol = (net, u) => { const e = N.extent(net); return board(Math.ceil(e.w), Math.ceil(e.h), u, draw(net, { fill: true })); };
const teacher = `
<section class="t"><header><div class="row"><span class="tag">교사용</span></div><h1>정답</h1></header>
  <h2>활동 1. 접으면 될까, 안 될까?</h2><table class="ans">${cards.map(mini).join('')}</table>
  <h2>활동 2. 접으면 어디와 만날까?</h2><div class="two"><div>${board(18, 14, 4, draw(sm, { fill: true }) + labels)}</div><ol class="qs"><li>삼각형 두 개(색칠한 면)</li><li>선분 ${seg(long)} → 선분 <b>${seg(mateOf(long)).split('').reverse().join('')}</b></li><li>선분 ${seg(other)} → 선분 <b>${seg(mateOf(other)).split('').reverse().join('')}</b></li><li>점 ${nameOf(three.e[0])} → 점 <b>${pts(three).join(', 점 ')}</b></li><li><b>12 cm</b>. 접으면 옆면의 가로가 밑면의 변과 하나씩 만나기 때문임. <span style="white-space:nowrap">(3＋4＋5＝12)</span></li><li><b>12.56 cm</b>. 옆면의 가로는 원의 둘레와 같음. (2×2×3.14＝12.56) 원주율을 3으로 하면 12 cm, 3.1로 하면 12.4 cm임.</li></ol></div></section>
<section class="t"><header><h1>정답과 수업 안내</h1></header>
  <h2>활동 3. 전개도를 완성해요 (예시)</h2><div class="two">${sol(goal, 6.4)}${sol(alt, 6.4)}</div><p>그리는 방법은 여러 가지임. 옆면이 3개, 밑면이 2개이고 만나는 변의 길이가 모두 같으면 맞음.</p>
  <h2>활동 4. 확인할 것 세 가지 (예시)</h2><p>① 밑면 두 개가 합동이고, 접었을 때 서로 마주 보는가. ② 옆면의 수가 밑면의 변의 수와 같은가. ③ 만나는 변의 길이가 같은가. 원기둥은 옆면의 가로와 원의 둘레가 같은가.</p>
  <h2>오리기 도안</h2><p>삼각기둥: 삼각형 두 면이 밑면임. 육각기둥: 꼭짓점 12개, 모서리 18개. 원기둥: 옆면의 가로 약 15.7 cm(2.5×2×3.14). 수수께끼 전개도: 안 됨. 아래쪽 삼각형이 뒤집혀 붙어 있음. 삼각형을 좌우로 뒤집어 붙이면 삼각기둥이 됨.</p>
  <h2>한 차시 흐름 (40분 예시)</h2><table class="flow"><tr><th>5분</th><td><b>예상</b> 앱에서 전개도 하나를 띄우고, 될지 안 될지 손을 들어 예상함.</td></tr><tr><th>15분</th><td><b>확인</b> 활동 1의 예상을 먼저 쓰고, 도안을 오려 접거나 앱으로 확인함. 안 되는 까닭을 짝에게 말로 설명함.</td></tr><tr><th>10분</th><td><b>연결</b> 활동 2로 만나는 모서리와 점을 찾음. 앱의 ‘만나는 모서리’와 ‘만나는 점’으로 답을 맞춰 봄.</td></tr><tr><th>10분</th><td><b>만들기</b> 활동 4로 문제를 내고 바꿔 풂. 활동 3은 다음 시간이나 과제로 씀.</td></tr></table>
  <h2>인쇄와 준비</h2><ul><li>각기둥은 1학기, 원기둥과 원주율은 2학기 내용임. 1학기에 쓰면 활동 1의 5·6번, 활동 2의 6번, 원기둥 도안을 빼고 씀.</li><li>인쇄 창에서 ‘실제 크기’ 또는 ‘100%’를 고름. ‘용지에 맞춤’을 고르면 도안의 길이가 달라짐.</li><li>오리기 도안은 조금 두꺼운 종이가 좋음. 가위, 풀, 테이프, 자가 필요함.</li><li>이름 대신 번호와 별명을 쓰게 되어 있음.</li><li>학생이 손으로 그린 전개도는 앱이 잘못 읽을 수 있음. 파란 선이 그림과 맞는지 먼저 확인하게 함.</li></ul></section>`;

const css = `@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Pretendard,sans-serif;color:#1b1a17;font-size:11.5pt;line-height:1.55;word-break:keep-all;-webkit-print-color-adjust:exact}
section{width:210mm;height:296.8mm;padding:13mm 15mm 11mm;break-after:page;display:flex;flex-direction:column;overflow:hidden}section:last-child{break-after:auto}
header h1{font-size:23pt;letter-spacing:-.03em;line-height:1.2;margin:3mm 0 1.5mm;font-weight:800}header p{margin:0;color:#4a463c}.row{display:flex;justify-content:space-between;align-items:center}.tag{background:#ffcb2e;font-weight:800;border-radius:99px;padding:1mm 4.5mm;font-size:11pt}
.who{display:flex;gap:4mm;font-size:10.5pt}.who span{border-bottom:.3mm solid #1b1a17;min-width:15mm;text-align:right;padding:0 1mm}.who .nick{min-width:42mm;text-align:left}
svg{display:block;flex:none}svg text{text-anchor:middle;dominant-baseline:central;font-weight:700}.g{stroke:#cfdfe6;stroke-width:calc(.18*var(--u));fill:none}.f{fill:#fff;fill-opacity:0}.f.b{fill:#ffe28a;fill-opacity:1}.cut{stroke:#1b1a17;stroke-width:calc(.5*var(--u));fill:none;stroke-linecap:round}.fold{stroke:#1b1a17;stroke-width:calc(.35*var(--u));stroke-dasharray:calc(1.8*var(--u)) calc(1.3*var(--u));fill:none}.hot{stroke:#e5341d;stroke-width:calc(1.7*var(--u))}.tab{fill:#e9e6dc;stroke:#1b1a17;stroke-width:calc(.35*var(--u));stroke-linejoin:round}.dm{font-weight:500;fill:#4a463c}.nm{paint-order:stroke;stroke:#fff;stroke-width:.18px}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:4mm 5mm;margin-top:4mm;flex:1}.card{border:.35mm solid #1b1a17;border-radius:4mm;padding:2.5mm;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between}.no{position:absolute;left:3mm;top:2.5mm;width:7mm;height:7mm;border-radius:50%;background:#1b1a17;color:#fff;display:grid;place-items:center;font-size:11pt;z-index:1}
.q{display:flex;width:100%;align-items:center;gap:1.6mm;font-size:9.5pt;font-weight:600;white-space:nowrap}.q .sp{margin-left:auto}.q u{flex:1;height:7mm}u{text-decoration:none;border-bottom:.3mm solid #8d8778;display:block;height:8mm}.ox{font-style:normal;border:.3mm solid #8d8778;border-radius:99px;padding:.2mm 2.2mm;font-weight:500;display:inline-block}
.mid{display:flex;justify-content:center;margin:3mm 0}.qs{margin:1mm 0 0;padding-left:6mm;flex:1;display:flex;flex-direction:column;justify-content:space-between}.qs li::marker{font-weight:800}u.s,u.xs{display:inline-block;height:auto;min-width:46mm;vertical-align:baseline}u.xs{min-width:20mm}
h2{font-size:12.5pt;margin:3.5mm 0 .5mm;font-weight:700}h2 b{display:inline-grid;place-items:center;width:6.4mm;height:6.4mm;border-radius:50%;background:#1b1a17;color:#fff;font-size:10.5pt;margin-right:1mm}h2 em{font-style:normal;background:linear-gradient(transparent 60%,#ffe28a 60%)}
table{width:100%;border-collapse:collapse}td,th{border:.3mm solid #8d8778;padding:1.6mm 2.5mm;text-align:left}th{background:#f6f2e4;width:24mm;font-weight:700;text-align:center;line-height:1.35}.hi td{height:17mm}.three{margin:0;padding-left:6mm}.three u{height:9mm}.app{display:flex;gap:5mm;align-items:center;margin-top:auto;background:#fff6d6;border-radius:4mm;padding:3mm 4mm;font-size:10.5pt}.app b{display:block;font-size:13pt}.qr{width:19mm;height:19mm;fill:#1b1a17}
.cutp{padding:11mm 9mm 9mm}.cutp header,.cutp .ask,.cutp footer{margin-inline:6mm}.cutp .mid{flex:1;align-items:center;margin:1mm 0}.cutp header h1{font-size:20pt;margin:2mm 0 0}.ask b{background:#ffcb2e;border-radius:99px;padding:.6mm 3mm;margin-right:1mm;font-size:10pt}.ask u{height:8mm}.cutp footer{display:flex;gap:6mm;align-items:center;font-size:9.5pt;margin-top:3mm;color:#4a463c}
.t{font-size:10.3pt;line-height:1.5}.t header h1{margin-top:2mm}.t p{margin:1mm 0}.t h2{margin-top:4mm}.ans th{width:9mm}.ans td{padding:.8mm 2.5mm}.ans .im{width:36mm}.o{color:#2457ff}.x{color:#e5341d}.ans td:nth-child(3){width:19mm;white-space:nowrap}.two{display:flex;gap:6mm;align-items:center;margin-top:2mm}.t .qs{gap:1.2mm;flex:1}.t ul{margin:1mm 0;padding-left:5mm}.flow th{width:15mm}`;
const page = (body, t) => `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${t}</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/pretendard.min.css"><style>${css}</style></head><body>${body}</body></html>`;
const b = await chromium.launch();
for (const [name, body, n] of [['전개도-활동지-학생용', student, 8], ['전개도-활동지-정답과-안내', teacher, 2]]) {
  const p = await b.newPage(); await p.setContent(page(body, name.replace(/-/g, ' ')), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); assert(await p.evaluate(() => document.fonts.check('16px Pretendard', '가')), '글꼴을 못 불러옴');
  const over = await p.evaluate(() => [...document.querySelectorAll('section')].map((s, i) => [i + 1, s.scrollHeight - s.clientHeight, s.scrollWidth - s.clientWidth]).filter((q) => q[1] > 1 || q[2] > 1)); assert(!over.length, `${name} 쪽 넘침 ` + JSON.stringify(over));
  await p.pdf({ path: join(out, name + '.pdf'), preferCSSPageSize: true, printBackground: true }); console.log(`${name}.pdf ${n}쪽`);
}
console.log('활동 2 정답:', seg(long), '↔', seg(mateOf(long)), '/', seg(other), '↔', seg(mateOf(other)), '/ 점', nameOf(three.e[0]), '↔', pts(three).join()); await b.close();

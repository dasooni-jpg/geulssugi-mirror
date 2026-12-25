/*
 * 공통 뼈대: 색, 계산, 그리기 도우미, 단원 등록
 * 그림 하나 = draw(s, p). s 는 장면 진행(0 ~ 장면 수), p 는 교사가 바꾸는 숫자.
 * 같은 함수로 화면에서는 움직이고, 인쇄용 책에서는 마지막 장면을 찍음.
 * 단원마다 색 두 가지(CMP = 눈여겨볼 것, BASE = 바탕·기준)를 정해 끝까지 바꾸지 않음.
 */
const INK = '#1b2230', SUB = '#5d6675', RULE = '#c9cfd8';
let CMP, BASE, CMP_L, BASE_L;
const W = 800, H = 450;

// ── 계산 도우미 ──
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => v < .5 ? 4 * v * v * v : 1 - ((-2 * v + 2) ** 3) / 2;
const k = (s, a, b) => ease(clamp((s - a) / (b - a)));   // s 가 a→b 로 갈 때 0→1
const mix = (a, b, t) => a + (b - a) * t;
const won = (n) => Math.round(n).toLocaleString('en-US');
// 소수로 나타내기: 나누어떨어지지 않으면 "약"
function dec(v, d = 2) {
  const r = Number(v.toFixed(d));
  return (Math.abs(r - v) > 1e-9 ? "about " : '') + r;
}
// 숫자 뒤 토씨: 1·3·6·7·8·0 은 받침 있음
const hasEnd = (n) => '013678'.includes(String(n).slice(-1));
const wa = (n) => n + (hasEnd(n) ? "" : "");
const i_ = (n) => n + (hasEnd(n) ? "" : "");
const eul = (n) => n + (hasEnd(n) ? "" : "");
const eun = (n) => n + (hasEnd(n) ? "" : "");
const ro = (n) => n + ('036'.includes(String(n).slice(-1)) ? "" : "");

const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b;
const num = (v) => String(+v.toFixed(4));   // 0.1 + 0.2 같은 꼬리를 없앰

// ── 그리기 도우미 ──
const R = (x, y, w, h, f, o = {}) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${f}"${o.s ? ` stroke="${o.s}" stroke-width="${o.sw || 2}"` : ''}${o.r ? ` rx="${o.r}"` : ''}${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.o != null ? ` opacity="${o.o.toFixed(3)}"` : ''}/>`;
const L = (x1, y1, x2, y2, c = INK, sw = 2, d = '') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${sw}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
const T = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.z || 26}" font-weight="${o.w || 600}" fill="${o.f || INK}" text-anchor="${o.a || 'middle'}">${t}</text>`;
const G = (o, ...c) => o <= 0 ? '' : `<g${o < 1 ? ` opacity="${o.toFixed(3)}"` : ''}>${c.join('')}</g>`;
const tw = (t, z) => [...String(t)].reduce((n, c) => n + (/[가-힣]/.test(c) ? .89 : c === ' ' ? .25 : /[.,:']/.test(c) ? .32 : /[%m…]/.test(c) ? .95 : /[a-z]/.test(c) ? .55 : .64), 0) * z;
const widths = (z, items) => items.map((q) => typeof q !== 'object' ? tw(q, z) : q.n != null ? Math.max(tw(q.n, z * .86), tw(q.d, z * .86)) + z * .2 : tw(q.t, q.z || z));
const rowW = (z, items) => widths(z, items).reduce((a, b) => a + b, 0) + z * .28 * (items.length - 1);
// 글과 분수를 한 줄로 늘어놓기. 항목: '글' | {t,f,w} | {n,d,fn,fd}
function row(x, y, z, items, o = {}) {
  items = items.map((q) => typeof q === 'number' ? String(q) : q);
  const gap = z * .28, fz = z * .86, size = widths(z, items), all = rowW(z, items);
  let cx = o.a === 'middle' ? x - all / 2 : o.a === 'end' ? x - all : x, out = '';
  items.forEach((q, i) => {
    const m = cx + size[i] / 2;
    if (typeof q === 'string') out += T(m, y + z * .35, q, { z, w: o.w });
    else if (q.n != null) out += T(m, y - fz * .24, q.n, { z: fz, f: q.fn || CMP, w: 700 }) + L(cx, y, cx + size[i], y, INK, Math.max(2, z * .07)) + T(m, y + fz * .95, q.d, { z: fz, f: q.fd || BASE, w: 700 });
    else out += T(m, y + (q.z || z) * .35, q.t, { z: q.z || z, f: q.f, w: q.w || 700 });
    cx += size[i] + gap;
  });
  return out;
}
// 길면 max 에 맞게 줄여 가운데에 놓기
const fit = (x, y, z, items, max, o = {}) => row(x, y, Math.min(z, z * max / rowW(z, items)), items, { a: 'middle', ...o });
// 나눗셈의 몫을 차례로: 6 ÷ 4 → 6/4 = 3/2 = 1과 1/2
function quo(a, b, short) {
  if (a % b === 0) return [String(a / b)];
  const g = gcd(a, b), A = a / g, B = b / g, mixed = A > B ? [String(Math.floor(A / B)), { n: A % B, d: B }] : null, out = [{ n: a, d: b }];
  if (short) return mixed || [{ n: A, d: B }];
  if (g > 1) out.push('=', { n: A, d: B }); if (mixed) out.push('=', ...mixed); return out;
}
// 위쪽 묶음 표시
const brace = (x1, x2, y, c = INK) => `<path d="M${x1.toFixed(1)} ${y + 10}v-10H${x2.toFixed(1)}v10" fill="none" stroke="${c}" stroke-width="2.5"/>`;
// 늘 같은 자리가 나오는 흩뿌리기
const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };


// ── 입체 그리기 ──
const turn = ([x, y, z], yaw, pit) => { const a = x * Math.cos(yaw) + z * Math.sin(yaw), c = -x * Math.sin(yaw) + z * Math.cos(yaw); return [a, y * Math.cos(pit) - c * Math.sin(pit), y * Math.sin(pit) + c * Math.cos(pit)]; };
const poly = (pts, f, o = {}) => `<polygon points="${pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}" fill="${f}" stroke="${o.s || INK}" stroke-width="${o.sw ?? 2.5}" stroke-linejoin="round"${o.o != null ? ` fill-opacity="${o.o.toFixed(2)}"` : ''}/>`;
const mean = (pts) => pts[0].map((_, i) => pts.reduce((n, q) => n + q[i], 0) / pts.length);
// 볼록한 입체: 보이는 면·보이지 않는 모서리(점선)를 가려 그림
function solid(V, F, o) {
  const Q = V.map((v) => turn(v, o.yaw, o.pit)), P = Q.map((q) => [o.cx + q[0] * o.S, o.cy - q[1] * o.S]), mid = mean(Q);
  const vis = F.map((f) => { const [a, b, c] = f.map((i) => Q[i]), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]; const m = mean(f.map((i) => Q[i])); if (nx * (m[0] - mid[0]) + ny * (m[1] - mid[1]) + nz * (m[2] - mid[2]) < 0) nz = -nz; return nz > 1e-6; });
  const col = o.fill || (() => BASE_L), op = o.op || (() => .82); let back = '', front = '', dash = ''; const seen = new Set();
  F.forEach((f, i) => { const pts = f.map((j) => P[j]); if (vis[i]) front += poly(pts, col(i), { o: op(i) }); else back += poly(pts, col(i), { o: op(i), s: 'none', sw: 0 }); });
  F.forEach((f, i) => { if (vis[i]) f.forEach((a, j) => { const b = f[(j + 1) % f.length]; seen.add(Math.min(a, b) + '-' + Math.max(a, b)); }); });
  F.forEach((f, i) => { if (!vis[i]) f.forEach((a, j) => { const b = f[(j + 1) % f.length], key = Math.min(a, b) + '-' + Math.max(a, b); if (!seen.has(key)) { seen.add(key); dash += L(...P[a], ...P[b], INK, 2, '7 6'); } }); });
  return { s: back + front + dash, P, vis };
}
const ring = (n, r, y) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI + Math.PI / n; return [r * Math.sin(t), y, r * Math.cos(t)]; });
const NP = ['', '', '', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon'];
const n_ = (v, one, many) => `${v} ${+v === 1 ? one : many}`, c_ = (v, one, many) => +v === 1 ? one : many, l_ = (v) => v.replace(/(^|>)([A-Z])/, (_, a, b) => a + b.toLowerCase());
const NM = ['', '', '', "triangular", "square", "pentagonal", "hexagonal", "heptagonal", "octagonal", "nonagonal"];
const prism = (n, r, h) => ({ V: [...ring(n, r, h / 2), ...ring(n, r, -h / 2)], F: [ring(n, 1, 0).map((_, i) => i), ring(n, 1, 0).map((_, i) => n + i), ...Array.from({ length: n }, (_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])] });
const pyramid = (n, r, h) => ({ V: [[0, h / 2, 0], ...ring(n, r, -h / 2)], F: [ring(n, 1, 0).map((_, i) => 1 + i), ...Array.from({ length: n }, (_, i) => [0, 1 + i, 1 + (i + 1) % n])] });
// 비스듬히 본 쌓기나무
const iso = (x, y, z, c, cx, cy) => [cx + (x - z) * c * .866, cy + (x + z) * c * .5 - y * c];
const shade = (hex, t) => '#' + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t).toString(16).padStart(2, '0'); }).join('');
function cube(x, y, z, w, h, d, c, cx, cy, f, o = {}) {
  const q = (a, b, e) => iso(x + a, y + b, z + e, c, cx, cy), st = { s: o.s || '#fff', sw: o.sw ?? 1.6 };
  return poly([q(0, h, 0), q(w, h, 0), q(w, h, d), q(0, h, d)], shade(f, .32), st) + poly([q(0, h, d), q(w, h, d), q(w, 0, d), q(0, 0, d)], f, st) + poly([q(w, h, 0), q(w, h, d), q(w, 0, d), q(w, 0, 0)], shade(f, -.22), st);
}

// ── 단원 등록 ──
const UNITS = [], MOTIONS = [];
function unit(u) {
  u.sem ||= 1; u.id = 'uv'[u.sem - 1] + u.n; UNITS.push(u);   // 1학기 u1~u6, 2학기 v1~v6
  u.motions.forEach((m, i) => { m.id = `${u.id}-${i + 1}`; m.unit = u; m.page = u.pages.findIndex((p) => p.m.includes(i + 1)) + 2; MOTIONS.push(m); });
}
const use = (u) => { ({ a: CMP, b: BASE, al: CMP_L, bl: BASE_L } = u.pal); };
const byId = (id) => MOTIONS.find((m) => m.id === id.replace(/^m(\d)$/, 'u4-$1'));   // 먼저 뽑은 책의 QR(#m1 ~ #m8)도 열림
const svg = (m, s, p) => { use(m.unit); return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${m.title}">${m.draw(s, p)}</svg>`; };

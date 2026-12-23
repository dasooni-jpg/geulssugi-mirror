// 문제에 넣는 그림(SVG). 글자는 숫자와 짧은 이름만 씀 — 이름은 en.js 의 NOUN 이 영어로 바꿈
const INK = '#14304a', BLUE = '#2f7fc1', SOFT = '#c9d7e3', FILL = '#ffd27a';
const n1 = v => Math.round(v * 10) / 10;
export const pic = (w, h, body) => `<span class="pic"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg></span>`;
const line = (a, b, c, d, col, w) => `<line x1="${n1(a)}" y1="${n1(b)}" x2="${n1(c)}" y2="${n1(d)}" stroke="${col || INK}" stroke-width="${w || 2}"/>`;
const text = (x, y, t, at) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${at || 'middle'}">${t}</text>`;
const rad = d => d * Math.PI / 180;

/* 각 하나. tilt 만큼 돌려 그림 */
export const angle = (deg, tilt) => {
  const x = 60, y = 60, r = 46, p = (t, k) => [x + k * Math.cos(rad(t)), y - k * Math.sin(rad(t))];
  const pts = [p(tilt, r), p(tilt + deg, r)], a = p(tilt, 14), b = p(tilt + deg, 14);
  return pic(120, 120, pts.map(q => line(x, y, q[0], q[1], INK, 3)).join('') + `<path d="M${n1(a[0])} ${n1(a[1])}A14 14 0 0 0 ${n1(b[0])} ${n1(b[1])}" fill="none" stroke="${BLUE}" stroke-width="2"/>`);
};
/* 각도기 위의 각. 밑금 오른쪽이 0 */
export const protractor = deg => {
  const x = 150, y = 142, r = 126, at = (t, k) => [x + k * Math.cos(rad(t)), y - k * Math.sin(rad(t))];
  let s = `<path d="M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z" fill="#eef5fb" stroke="${INK}" stroke-width="2"/>`;
  for (let t = 0; t <= 180; t += 5) { const a = at(t, r), b = at(t, t % 10 ? r - 6 : r - 11); s += line(a[0], a[1], b[0], b[1], INK, 1); }
  for (let t = 0; t <= 180; t += 30) { const a = at(t, r - 22), c = at(t, r - 42); const up = t % 180 ? 4 : -7; s += text(a[0], a[1] + up, t); /* 0과 180은 밑금에 걸리지 않게 올림 */ if (t !== 90) s += `<g opacity=".55">${text(c[0], c[1] + up, 180 - t)}</g>`; }
  const e = at(deg, r + 8);
  return pic(300, 152, s + line(x, y, x + r + 8, y, '#e4572e', 4) + line(x, y, e[0], e[1], '#e4572e', 4));
};
/* 한 점에서 그은 반직선 여러 개 */
export const fan = (n, spread) => { let s = ''; for (let i = 0; i < n; i++) { const t = rad(20 + spread * i / (n - 1)); s += line(24, 116, 24 + 100 * Math.cos(t), 116 - 100 * Math.sin(t), INK, 2.5); } return pic(140, 124, s); };
/* 똑같이 나눈 띠에서 몇 칸 색칠 */
export const strip = (n, d) => { const w = Math.floor(300 / d); let s = ''; for (let i = 0; i < d; i++) s += `<rect x="${2 + w * i}" y="2" width="${w}" height="44" fill="${i < n ? FILL : '#fff'}" stroke="${INK}" stroke-width="2"/>`; return pic(w * d + 4, 48, s); };
/* 그림그래프: 큰 원 10, 작은 원 1 */
export const pictograph = rows => {
  let s = ''; const lab = 104, wide = Math.max(...rows.map(r => Math.floor(r[1] / 10) * 26 + (r[1] % 10) * 15)) + lab + 14;
  rows.forEach(([name, v], i) => {
    const y = 20 + 34 * i, a = Math.floor(v / 10), b = v % 10; s += `<g>${text(8, y + 6, name, 'start')}`; let x = lab;
    for (let k = 0; k < a; k++) { s += `<circle cx="${x + 11}" cy="${y}" r="11" fill="${FILL}" stroke="${INK}" stroke-width="2"/>`; x += 26; }
    for (let k = 0; k < b; k++) { s += `<circle cx="${x + 6}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2"/>`; x += 15; }
    s += '</g>';
  });
  return pic(Math.max(wide, 220), 34 * rows.length + 6, s);
};
/* 막대·꺾은선그래프 눈금. top 칸까지, 5칸마다 숫자 */
const axis = (w, top, step) => { let s = ''; for (let k = 0; k <= top; k++) { const y = 170 - 15 * k; s += line(40, y, w, y, k ? SOFT : INK, k ? 1 : 2); if (k % 5 === 0) s += text(33, y + 5, k * step, 'end'); } return s + line(40, 170, 40, 170 - 15 * top, INK, 2); };
export const bars = (rows, step) => {
  const w = 40 + 62 * rows.length + 8; let s = axis(w, 10, step);
  rows.forEach(([name, v], i) => { const x = 40 + 62 * i + 18; if (v !== null) s += `<rect x="${x}" y="${170 - 15 * v / step}" width="32" height="${15 * v / step}" fill="${BLUE}"/>`; s += text(x + 16, 190, name); });
  return pic(w, 198, s);
};
export const lineGraph = (rows, step) => {
  const w = 40 + 58 * rows.length + 8, P = rows.map(([, v], i) => [40 + 58 * i + 30, 170 - 15 * v / step]); let s = axis(w, 10, step);
  s += `<polyline points="${P.map(p => p.join(',')).join(' ')}" fill="none" stroke="${BLUE}" stroke-width="3"/>`;
  P.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${BLUE}"/>` + text(p[0], 190, rows[i][0]); });
  return pic(w, 198, s);
};
/* 모눈 위의 두 점. 좌표는 왼쪽 아래가 0,0 */
export const dots = (a, b) => {
  const N = 9, M = 6, u = 24; let s = '';
  for (let i = 0; i <= N; i++) s += line(6 + u * i, 6, 6 + u * i, 6 + u * M, SOFT, 1);
  for (let i = 0; i <= M; i++) s += line(6, 6 + u * i, 6 + u * N, 6 + u * i, SOFT, 1);
  [['ㄱ', a], ['ㄴ', b]].forEach(([t, p]) => { const x = 6 + u * p[0], y = 6 + u * (M - p[1]); s += `<circle cx="${x}" cy="${y}" r="5" fill="#e4572e"/>` + text(x + 13, y - 6, t); });
  return pic(12 + u * N + 14, 12 + u * M, s);
};
/* 칸을 칠한 모양. g 는 0·1 로 된 줄 배열 */
export const tile = g => {
  const u = 22, w = g[0].length * u, h = g.length * u; let s = '';
  g.forEach((r, y) => r.forEach((v, x) => { s += `<rect x="${2 + u * x}" y="${2 + u * y}" width="${u}" height="${u}" fill="${v ? BLUE : '#fff'}" stroke="${v ? INK : SOFT}" stroke-width="1"/>`; }));
  return pic(w + 4, h + 4, s);
};
export const flipX = g => g.map(r => r.slice().reverse());
export const flipY = g => g.slice().reverse().map(r => r.slice());
export const turn = g => g[0].map((_, c) => g.map(r => r[c]).reverse()); // 시계 방향 90도
/* 첫째·둘째·셋째 모양: 칸 수가 차례로 늘어남 */
export const steps = list => { let s = '', x = 4; list.forEach((n, i) => { for (let k = 0; k < n; k++) s += `<rect x="${x + 20 * Math.floor(k / 5)}" y="${84 - 18 * (k % 5)}" width="18" height="16" fill="${FILL}" stroke="${INK}" stroke-width="1.5"/>`; const c = Math.ceil(n / 5) * 20; s += text(x + c / 2, 118, i + 1); x += c + 34; }); return pic(x, 124, s); };
/* 정육면체의 전개도 후보. 칸이 있는 곳만 그리고 names 가 있으면 칸 안에 씀 */
export const net = (cells, names) => {
  const u = 26, w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
  return pic(w * u + 4, h * u + 4, cells.map(([x, y], i) => `<rect x="${2 + u * x}" y="${2 + u * y}" width="${u}" height="${u}" fill="${FILL}" stroke="${INK}" stroke-width="2"/>` + (names ? text(2 + u * x + u / 2, 2 + u * y + 18, names[i]) : '')).join(''));
};
/* 직육면체의 겨냥도. 보이지 않는 모서리 3개는 점선 */
export const cuboid = () => {
  const [x, y, w, h, k] = [12, 40, 130, 70, 34], d = (a, b, c, e) => line(a, b, c, e, INK, 1.5).replace('/>', ' stroke-dasharray="5 4"/>');
  return pic(190, 122, line(x, y, x + w, y) + line(x, y + h, x + w, y + h) + line(x, y, x, y + h) + line(x + w, y, x + w, y + h)
    + line(x, y, x + k, y - k) + line(x + w, y, x + w + k, y - k) + line(x + w, y + h, x + w + k, y + h - k) + line(x + k, y - k, x + w + k, y - k) + line(x + w + k, y - k, x + w + k, y + h - k)
    + d(x, y + h, x + k, y + h - k) + d(x + k, y + h - k, x + w + k, y + h - k) + d(x + k, y - k, x + k, y + h - k));
};

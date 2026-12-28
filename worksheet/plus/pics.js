/* 추가 유형용 그림: 막대그래프, 꺾은선그래프, 모눈, 각, 전개도, 좌표가 있는 도형. 모두 코드로 그린 SVG */
(function () {
  'use strict';
  const INK = '#14304a', BLUE = '#2f7fc1', SKY = '#e6f2fc', GOLD = '#ffd27a', MINT = '#dcf4e8', GRID = '#cbd7e3', PAL = ['#ffd27a', '#9ad0f5', '#a8e6cf', '#ffaaa5', '#d5c6ff'];
  const wrap = (w, h, b) => `<span class="pic"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${b}</svg></span>`;
  const t = (x, y, s, o = '') => `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" text-anchor="middle" font-size="11" fill="${INK}" ${o}>${s}</text>`;
  const ln = (a, b, c, d, col = INK, w = 1.5, o = '') => `<line x1="${+a.toFixed(1)}" y1="${+b.toFixed(1)}" x2="${+c.toFixed(1)}" y2="${+d.toFixed(1)}" stroke="${col}" stroke-width="${w}" ${o}/>`;
  const pg = (p, fill = SKY, o = '') => `<polygon points="${p.map(q => q.map(v => +v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="1.8" ${o}/>`;
  /* 세로 눈금이 있는 바탕. 눈금 숫자는 5칸마다 */
  function axes(labels, { lo = 0, step, rows, unit, xname, every = 5 }) {
    const ph = Math.max(80, Math.min(120, rows * 9)), L = 40, T = 20, W = 250, R = 8, H = T + ph + 34, g = ph / rows, slot = (W - L - R) / labels.length; let b = '';
    for (let i = 0; i <= rows; i++) { const y = T + ph - i * g; b += ln(L, y, W - R, y, i % every ? GRID : '#8fa3b5', i % every ? .8 : 1.1); if (i % every === 0) b += `<text x="${L - 4}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="${INK}">${+(lo + i * step).toFixed(2)}</text>`; }
    b += ln(L, T, L, T + ph) + ln(L, T + ph, W - R, T + ph) + `<text x="4" y="11" font-size="10.5" fill="${INK}">(${unit})</text>`;
    if (lo > 0) b += `<path d="M${L - 4} ${T + ph - 5} q3 -3 6 0 t6 0" fill="none" stroke="${INK}" stroke-width="1.2"/>`;
    labels.forEach((s, i) => { b += t(L + slot * (i + .5), T + ph + 14, s); }); if (xname) b += `<text x="${W - 4}" y="${H - 5}" text-anchor="end" font-size="10.5" fill="${INK}">(${xname})</text>`;
    return { b, W, H, X: i => L + slot * (i + .5), Y: v => T + ph - (v - lo) / step * g, base: T + ph, slot, g };
  }
  /* vals 의 null 은 그리지 않음 */
  const bar = (labels, vals, o) => { const a = axes(labels, o), w = Math.min(24, a.slot * .5); return wrap(a.W, a.H, a.b + vals.map((v, i) => v == null ? `<text x="${a.X(i).toFixed(1)}" y="${(a.base - a.g * 1.5 + 3.2).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="${INK}">?</text>` : `<rect x="${(a.X(i) - w / 2).toFixed(1)}" y="${a.Y(v).toFixed(1)}" width="${w.toFixed(1)}" height="${(a.base - a.Y(v)).toFixed(1)}" fill="${PAL[i % 5]}" stroke="${INK}" stroke-width="1.4"/>`).join('')); };
  const line = (labels, vals, o) => { const a = axes(labels, o), P = vals.map((v, i) => v == null ? null : [a.X(i), a.Y(v)]); let b = a.b; for (let i = 1; i < P.length; i++) if (P[i] && P[i - 1]) b += ln(...P[i - 1], ...P[i], BLUE, 2); P.forEach(p => { if (p) b += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.8" fill="${BLUE}"/>`; }); return wrap(a.W, a.H, b); };
  /* 모눈. pts: [[x, y, 이름]] 왼쪽 위가 (0,0), polys: [[[x,y]…], 색, 점선], cells: [[x, y, 색]] */
  function grid(nx, ny, { pts = [], polys = [], cells = [], g = 15, lines = [], nums = [], foot = '' } = {}) {
    let b = ''; const p = 9, X = v => p + v * g; for (const [x, y, col] of cells) b += `<rect x="${X(x)}" y="${X(y)}" width="${g}" height="${g}" fill="${col || GOLD}"/>`;
    for (let i = 0; i <= nx; i++) b += ln(X(i), X(0), X(i), X(ny), GRID, .9); for (let i = 0; i <= ny; i++) b += ln(X(0), X(i), X(nx), X(i), GRID, .9);
    for (const [q, col, dash] of polys) b += pg(q.map(v => v.map(X)), col || SKY, dash ? 'stroke-dasharray="4 3" fill-opacity=".45"' : 'fill-opacity=".75"');
    for (const [x1, y1, x2, y2, col] of lines) b += ln(X(x1), X(y1), X(x2), X(y2), col || '#d94f3d', 1.8, 'stroke-dasharray="5 3"');
    for (const [x, y, s, dx = 8, dy = -4] of pts) b += `<circle cx="${X(x)}" cy="${X(y)}" r="3.2" fill="${INK}"/>` + t(X(x) + dx, X(y) + dy, s, 'font-weight="700"');
    for (const [x, y, s] of nums) b += t(X(x + .5), X(y + .5) + 4.5, s, 'font-weight="700"'); if (foot) b += t(X(nx / 2), X(ny) + 14, foot);
    return wrap(p * 2 + nx * g + 8, p * 2 + ny * g + (foot ? 10 : 0), b);
  }
  /* 각 하나. deg 크기로 그리고 label 을 적음 */
  function angle(deg, label) { const r = 62, cx = 82, cy = 78, a = deg * Math.PI / 180, k = 20, m = a / 2; return wrap(164, 92, ln(cx, cy, cx + r, cy, INK, 2) + ln(cx, cy, cx + r * Math.cos(a), cy - r * Math.sin(a), INK, 2) + `<path d="M${cx + k} ${cy} A${k} ${k} 0 0 0 ${(cx + k * Math.cos(a)).toFixed(1)} ${(cy - k * Math.sin(a)).toFixed(1)}" fill="none" stroke="${BLUE}" stroke-width="1.6"/>` + (label ? t(cx + 38 * Math.cos(m), cy - 34 * Math.sin(m) + 4, label, 'font-weight="700"') : '')); }
  /* 직육면체 전개도: 옆면 네 개를 가로로 잇고 위아래에 밑면. names 는 [윗면, 옆1~4, 아랫면] */
  function net(w, d, h, names = [], dim = {}) { const x0 = 26, y0 = 12 + d, s = [w, d, w, d]; let b = '', x = x0; b += pg([[x0, y0 - d], [x0 + w, y0 - d], [x0 + w, y0], [x0, y0]], MINT); b += t(x0 + w / 2, y0 - d / 2 + 4, names[0] || ''); s.forEach((v, i) => { b += pg([[x, y0], [x + v, y0], [x + v, y0 + h], [x, y0 + h]], SKY) + t(x + v / 2, y0 + h / 2 + 4, names[i + 1] || ''); x += v; }); b += pg([[x0, y0 + h], [x0 + w, y0 + h], [x0 + w, y0 + h + d], [x0, y0 + h + d]], MINT) + t(x0 + w / 2, y0 + h + d / 2 + 4, names[5] || ''); if (dim.w) b += t(x0 + w / 2, y0 + h + d + 13, dim.w); if (dim.h) b += t(x + 20, y0 + h / 2 + 4, dim.h); if (dim.d) b += t(x0 + w + 20, y0 - d / 2 + 2, dim.d); return wrap(x + (dim.h ? 42 : 12), y0 + h + d + 18, b); }
  /* 자유 도형. p: 꼭짓점, names: [[x, y, 글]] */
  const shape = (W, H, polys, names = [], lines = []) => wrap(W, H, polys.map(q => pg(q[0], q[1] || SKY, q[2] ? 'stroke-dasharray="4 3"' : '')).join('') + lines.map(l => ln(l[0], l[1], l[2], l[3], l[4] || INK, 1.5, l[5] ? 'stroke-dasharray="4 3"' : '')).join('') + names.map(n => t(...n, 'font-weight="700"')).join(''));
  /* 원그래프. items: [[이름, 백분율]]. 백분율이 15 이상일 때 글이 칸 안에 들어감 */
  function pie(items) {
    const C = 84, R = 70, at = (v, r) => [C + r * Math.sin(v / 50 * Math.PI), C - r * Math.cos(v / 50 * Math.PI)], f = q => q.map(v => v.toFixed(1)).join(' '); let b = '', s = 0;
    items.forEach(([nm, v], i) => { b += `<path d="M${C} ${C} L${f(at(s, R))} A${R} ${R} 0 ${v > 50 ? 1 : 0} 1 ${f(at(s + v, R))} Z" fill="${PAL[i % 5]}" stroke="${INK}" stroke-width="1.6"/>`; const m = at(s + v / 2, R * .67); b += t(m[0], m[1] - 1, nm, 'font-weight="700"') + t(m[0], m[1] + 12, `(${v}%)`); s += v; });
    for (let i = 0; i < 20; i++) b += ln(...at(i * 5, R), ...at(i * 5, R + 4), INK, 1); [0, 25, 50, 75].forEach(v => { const p = at(v, R + 10); b += `<text x="${p[0].toFixed(1)}" y="${(p[1] + (v ? 3 : 1)).toFixed(1)}" text-anchor="middle" font-size="9" fill="${INK}">${v}</text>`; });
    return wrap(168, 170, b);
  }
  /* 두 밑각이 a 도인 이등변삼각형. 같은 변에 표시를 넣고 밑각 옆에 글을 적음 */
  function iso(a, l1, l2) {
    const r = a * Math.PI / 180, w = Math.min(130, 150 / Math.tan(r)), h = w / 2 * Math.tan(r), x = 34, y = h + 14, A = [x + w / 2, y - h], B = [x, y], C = [x + w, y], k = Math.min(16, w * .3);
    const tick = (p, q) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d * 5, (q[0] - p[0]) / d * 5]; return ln(m[0] - n[0], m[1] - n[1], m[0] + n[0], m[1] + n[1], INK, 1.8); };
    const arc = (p, s) => `<path d="M${(p[0] + s * k).toFixed(1)} ${p[1].toFixed(1)} A${k} ${k} 0 0 ${s > 0 ? 0 : 1} ${(p[0] + s * k * Math.cos(r)).toFixed(1)} ${(p[1] - k * Math.sin(r)).toFixed(1)}" fill="none" stroke="${BLUE}" stroke-width="1.5"/>`;
    return wrap(w + 68, y + 12, pg([A, B, C]) + tick(A, B) + tick(A, C) + arc(B, 1) + arc(C, -1) + t(x - 17, y + 4, l1, 'font-weight="700"') + t(x + w + 15, y + 4, l2, 'font-weight="700"'));
  }
  PLUS.P = { iso, bar, line, grid, angle, net, shape, pie, PAL };
})();

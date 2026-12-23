/* 글·그림 도우미 — 활동지와 게임이 함께 씀. 분수 표시, 쌓기나무, 그래프, 회로, 전개도 */
(function (G) {
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fr = s => s.replace(/\{(?:(\d+) )?([^\/{}]+)\/([^\/{}]+)\}/g, (_, w, a, b) => `<span class="mx">${w ? `<span class="wh">${w}</span>` : ''}<span class="fr"><b>${a}</b><i>${b}</i></span></span>`);
const T = s => fr(esc(s)).replace(/\n/g, '<br>');
const svg = (w, h, body, cls = '') => `<svg class="fig ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">${body}</svg>`;
const tx = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 14}" text-anchor="${o.a || 'middle'}" fill="${o.c || '#28324a'}" font-weight="${o.w || 500}">${esc(s)}</text>`;
/* 쌓기나무: h[뒤→앞][왼→오] = 층수 */
function blocks(h, o = {}) {
  const u = o.u || 30, R = h.length, C = h[0].length, m = Math.max(1, ...h.flat()), dx = u * .87, dy = u * .5, P = [];
  const X = (r, c) => (c - r) * dx, Y = (r, c, z) => (c + r) * dy - z * u, ox = R * dx + 14, oy = m * u + 6, W = (R + C) * dx + 20, H = (R + C) * dy + m * u + 12;
  const pg = (p, f, k) => `<polygon points="${p.map(q => q.map(v => v.toFixed(1)).join()).join(' ')}" fill="${f}" stroke="#2c3a63" stroke-width="1.6" stroke-linejoin="round" ${k || ''}/>`;
  const c3 = o.colors || ['#ffe08a', '#f7bd4a', '#e09a2b'];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (o.floor) { const a = (i, j) => [ox + X(r + i, c + j), oy + Y(r + i, c + j, 0)]; P.push(pg([a(0, 0), a(0, 1), a(1, 1), a(1, 0)], '#eef2fb', `data-r="${r}" data-c="${c}"`)); }
  }
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (let z = 0; z < h[r][c]; z++) {
    const a = (i, j, k) => [ox + X(r + i, c + j), oy + Y(r + i, c + j, z + k)], k = `data-r="${r}" data-c="${c}"`;
    P.push(pg([a(1, 0, 0), a(1, 1, 0), a(1, 1, 1), a(1, 0, 1)], c3[1], k), pg([a(0, 1, 0), a(1, 1, 0), a(1, 1, 1), a(0, 1, 1)], c3[2], k), pg([a(0, 0, 1), a(0, 1, 1), a(1, 1, 1), a(1, 0, 1)], c3[0], k));
  }
  const fx = ox + X(R, C / 2) - 6, fy = oy + Y(R, C / 2, 0) + 4;
  return svg(Math.ceil(W), Math.ceil(H + 18), P.join('') + (o.noFront ? '' : tx(fx - 8, Math.min(H + 12, fy + 14), '앞 ↗', { s: 12, w: 700 })), 'blk');
}
function topv(h, o = {}) {
  const u = o.u || 34, R = h.length, C = h[0].length; let b = '';
  h.forEach((row, r) => row.forEach((v, c) => { if (v || o.empty) b += `<rect x="${c * u + 3}" y="${r * u + 3}" width="${u}" height="${u}" fill="${v ? '#fff8e6' : '#fff'}" stroke="#2c3a63" stroke-width="1.6"/>` + (v && !o.hide ? tx(c * u + 3 + u / 2, r * u + 3 + u / 2 + 6, v, { s: 17, w: 800 }) : ''); }));
  return svg(C * u + 6, R * u + 24, b + tx(C * u / 2 + 3, R * u + 19, '앞', { s: 13, w: 700 }), 'top');
}
function front(cols, o = {}) { const u = o.u || 26, m = o.m || Math.max(3, ...cols); let b = ''; cols.forEach((n, c) => { for (let z = 0; z < m; z++) b += `<rect x="${c * u + 2}" y="${(m - 1 - z) * u + 2}" width="${u}" height="${u}" fill="${z < n ? (o.c || '#7fb3ff') : '#fff'}" stroke="#2c3a63" stroke-width="${z < n ? 1.6 : .4}"/>`; }); return svg(cols.length * u + 4, m * u + 4, b, 'front'); }
function table(rows) { return `<table class="tb"><thead><tr>${rows[0].map(c => `<th>${T(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map((c, i) => i ? `<td>${T(c)}</td>` : `<th>${T(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`; }
/* 가로 막대그래프: 막대 하나에 값 하나, 색은 한 가지 */
function bars(f) { const m = Math.max(...f.vals), W = 520, L = 110, rh = 34; let b = ''; f.labels.forEach((l, i) => { const w = f.vals[i] / m * (W - L - 90), y = i * rh + 6, r = Math.min(4, w); b += tx(L - 10, y + 17, l, { a: 'end', s: 14, w: 600 }) + `<path d="M${L} ${y + 3}h${(w - r).toFixed(1)}a${r} ${r} 0 0 1 ${r} ${r}v${20 - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${(w - r).toFixed(1)}z" fill="#2a78d6"/>` + tx(L + w + 8, y + 18, `${f.vals[i]}`, { a: 'start', s: 14, w: 700 }); }); b += `<line x1="${L}" x2="${L}" y1="2" y2="${f.vals.length * rh + 6}" stroke="#8b93a5"/>`; return `<figure><figcaption>${esc(f.title)}</figcaption>${svg(W, f.vals.length * rh + 10, b)}</figure>`; }
/* 꺾은선그래프 한 개 (축이 다른 값은 나란히 따로 그림) */
function line(title, xs, ys, lo, hi, step, W = 240) { const H = 176, L = 34, B = 26, R = 19, Tp = 10, x = i => L + i * (W - L - R) / (xs.length - 1), y = v => Tp + (hi - v) / (hi - lo) * (H - Tp - B); let b = ''; for (let v = lo; v <= hi + 1e-9; v += step) b += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#d9dde6"/>` + tx(L - 6, y(v) + 4, v, { a: 'end', s: 11 }); xs.forEach((t, i) => { if (i % 2 === 0) b += tx(x(i), H - 8, t, { s: 11 }); }); b += `<polyline points="${ys.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="#2a78d6" stroke-width="2" stroke-linejoin="round"/>` + ys.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="#2a78d6" stroke="#fff" stroke-width="2"/>`).join(''); return `<figure><figcaption>${esc(title)}</figcaption>${svg(W, H, b)}</figure>`; }
function circuit(type) { const ok = type === 'ok', W = 220, H = 128, wire = d => `<path d="${d}" fill="none" stroke="#d1495b" stroke-width="4" stroke-linecap="round"/>`; let b = wire('M70 104H30V34H86') + (ok ? wire('M134 34H190V104H150') : wire('M134 34H190V56') + wire('M190 84V104H150') + tx(176, 74, '끊김', { a: 'end', s: 12, w: 700 })); b += `<rect x="70" y="90" width="80" height="28" rx="5" fill="#39424e"/><rect x="150" y="98" width="6" height="12" fill="#9aa3af"/><rect x="118" y="90" width="32" height="28" rx="5" fill="#f4a340"/><text x="134" y="110" font-size="18" font-weight="800" text-anchor="middle" fill="#28324a">+</text><text x="86" y="110" font-size="18" font-weight="800" text-anchor="middle" fill="#fff">−</text>`; b += `<circle cx="110" cy="26" r="21" fill="#fff" stroke="#28324a" stroke-width="2"/><path d="M99 44l5-16 6 8 6-8 5 16" fill="none" stroke="#28324a" stroke-width="2"/><rect x="86" y="30" width="6" height="8" fill="#28324a"/><rect x="128" y="30" width="6" height="8" fill="#28324a"/>`; return svg(W, H, b, 'cir'); }
function cone(f) { return svg(190, 152, `<path d="M90 12L30 118M90 12L150 118" stroke="#2c3a63" stroke-width="2"/><ellipse cx="90" cy="118" rx="60" ry="16" fill="#eaf2ff" stroke="#2c3a63" stroke-width="2"/><path d="M90 12V118H150" stroke="#2c3a63" stroke-dasharray="5 4" fill="none"/><path d="M90 108h10v10" fill="none" stroke="#2c3a63"/>` + tx(72, 78, `${f.h} cm`, { s: 13 }) + tx(146, 62, `${f.l} cm`, { s: 13 }) + tx(120, 146, `${f.r} cm`, { s: 12 })); }
function net(f) { return svg(330, 236, `<circle cx="150" cy="40" r="34" fill="#eaf2ff" stroke="#2c3a63" stroke-width="2"/><rect x="40" y="74" width="220" height="88" fill="#fff8e6" stroke="#2c3a63" stroke-width="2"/><circle cx="150" cy="196" r="34" fill="#eaf2ff" stroke="#2c3a63" stroke-width="2"/><line x1="150" y1="40" x2="184" y2="40" stroke="#2c3a63" stroke-width="2"/><circle cx="150" cy="40" r="2.6" fill="#2c3a63"/>` + tx(206, 34, `${f.r} cm`, { s: 12 }) + tx(286, 122, `${f.h} cm`, { s: 13 }) + tx(80, 178, `${f.w} cm`, { s: 13 })); }
function render(f) {
  if (!f) return '';
  switch (f.k) {
    case 'table': return table(f.rows); case 'blocks': return `<div class="two">${blocks(f.h, { u: 20 })}${topv(f.h, { hide: true, u: 18 })}</div>`; case 'top': return `<div class="two">${topv(f.h, { u: 25 })}</div>`; case 'blocks+top': return `<div class="row">${blocks(f.h, { u: 34 })}${topv(f.h, { u: 38 })}</div>`;
    case 'bars': return bars(f); case 'circuit': return circuit(f.type); case 'cone': return cone(f); case 'net': return net(f);
    case 'sqcircle': return svg(100, 100, '<rect x="6" y="6" width="88" height="88" fill="#cbd8ee" stroke="#2c3a63" stroke-width="2"/><circle cx="50" cy="50" r="44" fill="#fff" stroke="#2c3a63" stroke-width="2"/>' + tx(50, 54, '10 cm', { s: 11 }));
    case 'track': return svg(200, 84, '<path d="M42 10H158A32 32 0 0 1 158 74H42A32 32 0 0 1 42 10Z" fill="#eaf6ec" stroke="#2c3a63" stroke-width="2"/><path d="M42 10V74M158 10V74" stroke="#2c3a63" stroke-dasharray="4 4"/>' + tx(100, 28, '100 m', { s: 12 }) + tx(64, 46, '50 m', { s: 12 }));
    case 'sunday': return `<div class="row3">${line('태양 고도(°)', f.t, f.alt, 30, 60, 10)}${line('그림자 길이(cm)', f.t, f.sh, 6, 18, 4)}${line('기온(℃)', f.t, f.tp, 20, 28, 2)}</div>` + table([['시각', ...f.t], ['태양 고도(°)', ...f.alt.map(String)], ['그림자(cm)', ...f.sh.map(String)], ['기온(℃)', ...f.tp.map(String)]]);
  } return ''; }
G.FIG = { T, esc, svg, tx, blocks, topv, front, table, bars, line, circuit, render };
})(globalThis);

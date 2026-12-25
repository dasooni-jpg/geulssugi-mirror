/*
 * 움직이는 그림 8종
 * ─────────────────
 * 그림 하나 = draw(s, p) 함수 하나. s 는 장면 진행(0 ~ 장면 수), p 는 교사가 바꾸는 숫자.
 * 같은 함수로 화면에서는 움직이고, 인쇄용 책에서는 마지막 장면을 찍음.
 * 색 약속: 비교하는 양 = 주홍(CMP), 기준량 = 남색(BASE). 책 전체에서 바꾸지 않음.
 */
const CMP = '#e2512b', BASE = '#1f4e9e', INK = '#1b2230', SUB = '#5d6675', RULE = '#c9cfd8';
const CMP_L = '#fbe3dc', BASE_L = '#dde7f6';
const W = 800, H = 450;

// ── 계산 도우미 ──
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => v < .5 ? 4 * v * v * v : 1 - ((-2 * v + 2) ** 3) / 2;
const k = (s, a, b) => ease(clamp((s - a) / (b - a)));   // s 가 a→b 로 갈 때 0→1
const mix = (a, b, t) => a + (b - a) * t;
const won = (n) => Math.round(n).toLocaleString('ko-KR');
// 소수로 나타내기: 나누어떨어지지 않으면 "약"
function dec(v, d = 2) {
  const r = Number(v.toFixed(d));
  return (Math.abs(r - v) > 1e-9 ? '약 ' : '') + r;
}
// 숫자 뒤 토씨: 1·3·6·7·8·0 은 받침 있음
const hasEnd = (n) => '013678'.includes(String(n).slice(-1));
const wa = (n) => n + (hasEnd(n) ? '과' : '와');
const i_ = (n) => n + (hasEnd(n) ? '이' : '가');
const ro = (n) => n + ('036'.includes(String(n).slice(-1)) ? '으로' : '로');

// ── 그리기 도우미 ──
const R = (x, y, w, h, f, o = {}) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${f}"${o.s ? ` stroke="${o.s}" stroke-width="${o.sw || 2}"` : ''}${o.r ? ` rx="${o.r}"` : ''}${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.o != null ? ` opacity="${o.o.toFixed(3)}"` : ''}/>`;
const L = (x1, y1, x2, y2, c = INK, sw = 2, d = '') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${sw}"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
const T = (x, y, t, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.z || 26}" font-weight="${o.w || 600}" fill="${o.f || INK}" text-anchor="${o.a || 'middle'}">${t}</text>`;
const G = (o, ...c) => o <= 0 ? '' : `<g${o < 1 ? ` opacity="${o.toFixed(3)}"` : ''}>${c.join('')}</g>`;
const tw = (t, z) => [...String(t)].reduce((n, c) => n + (/[가-힣]/.test(c) ? .89 : c === ' ' ? .25 : /[.,:']/.test(c) ? .32 : /[%m]/.test(c) ? .95 : .64), 0) * z;
// 글과 분수를 한 줄로 늘어놓기. 항목: '글' | {t,f,w} | {n,d,fn,fd}
function row(x, y, z, items, o = {}) {
  const gap = z * .28, fz = z * .86;
  const size = items.map((q) => typeof q === 'string' ? tw(q, z) : q.n != null ? Math.max(tw(q.n, fz), tw(q.d, fz)) + z * .2 : tw(q.t, q.z || z));
  const all = size.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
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
// 위쪽 묶음 표시
const brace = (x1, x2, y, c = INK) => `<path d="M${x1.toFixed(1)} ${y + 10}v-10H${x2.toFixed(1)}v10" fill="none" stroke="${c}" stroke-width="2.5"/>`;
// 늘 같은 자리가 나오는 흩뿌리기
const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

const MOTIONS = [
/* ───────────────────────── 1. 두 수 비교 ───────────────────────── */
{
  id: 'm1', page: 1, title: '두 수를 비교하기', sub: '빼서 비교하기와 나누어 비교하기', steps: 5,
  base: { w: 3 },
  set: [{ k: 'w', name: '매실청 1컵에 넣는 물', unit: '컵', min: 2, max: 4, step: 1 }],
  say: (p) => [
    `매실주스 한 통에는 매실청 1컵과 물 ${p.w}컵이 들어갑니다.`,
    '통을 2개, 3개, 4개로 늘려 봅니다.',
    '빼서 비교하면 통이 늘 때마다 차가 달라집니다.',
    `나누어 비교하면 물은 매실청의 ${p.w}배입니다.`,
    `통이 늘어나도 ${p.w}배는 그대로입니다. 맛도 그대로입니다.`,
  ],
  ask: ['통이 10개면 차는 몇 컵일까요? 몇 배일까요?', '맛이 같다는 것을 보여 주는 쪽은 차일까요, 배일까요?', '물을 한 컵만 더 넣으면 무엇이 달라질까요?'],
  draw(s, p) {
    const c = 31, bot = 212, cx = [215, 352, 508, 690]; let o = '';
    o += T(22, bot - p.w * c - 9, '매실청', { a: 'start', f: CMP, w: 700 }) + T(22, bot - p.w * c / 2 + 9, '물', { a: 'start', f: BASE, w: 700 });
    for (let i = 0; i < 4; i++) {
      const n = i + 1, a = i === 0 ? k(s, 0, .6) : k(s, 1 + (i - 1) * .28, 1.35 + (i - 1) * .28), x = cx[i] - n * c / 2, dy = (1 - a) * -26;
      let g = '';
      for (let q = 0; q < n; q++) {
        g += R(x + q * c, bot - (p.w + 1) * c + dy, c, c, CMP, { s: '#fff' });
        for (let r = 0; r < p.w; r++) g += R(x + q * c, bot - (r + 1) * c + dy, c, c, BASE, { s: '#fff' });
      }
      o += G(a, g, T(cx[i], bot + 34, `${n}통`, { f: SUB }));
      const d = k(s, 2 + i * .18, 2.4 + i * .18), m = k(s, 3 + i * .18, 3.4 + i * .18), dim = 1 - .5 * k(s, 4, 4.5);
      o += G(d * dim, T(cx[i], 322, `${n * p.w - n}컵`, { z: 34 }));
      if (i === 0) o = G(k(s, 4, 4.6), R(12, 352, 776, 68, BASE_L, { r: 10 })) + o;
      o += G(m, T(cx[i], 398, `${p.w}배`, { z: 38, w: 800, f: BASE }));
    }
    o += G(k(s, 2, 2.4), T(22, 322, '빼면', { a: 'start' }), L(12, 276, 788, 276, RULE)) + G(k(s, 3, 3.4), T(22, 397, '나누면', { a: 'start' }));
    return o;
  },
},
/* ───────────────────────── 2. 비 ───────────────────────── */
{
  id: 'm2', page: 2, title: '비로 나타내기', sub: '기준이 되는 수는 기호 : 의 뒤에', steps: 5,
  base: { a: 2, b: 5 },
  set: [{ k: 'a', name: '매실청', unit: '컵', min: 1, max: 9, step: 1 }, { k: 'b', name: '물', unit: '컵', min: 1, max: 9, step: 1 }],
  say: (p) => [
    `매실청 ${p.a}컵과 물 ${p.b}컵이 있습니다.`,
    `두 수를 나누어 비교하려고 ${p.a} : ${ro(p.b)} 씁니다.`,
    `기호 : 의 뒤에 있는 ${i_(p.b)} 기준입니다.`,
    '읽는 방법은 네 가지입니다. 기준은 모두 같습니다.',
    p.a === p.b ? '두 수가 같으면 순서를 바꾸어도 같은 비입니다.' : `순서를 바꾸면 기준이 바뀝니다. ${wa(`${p.a} : ${p.b}`)} ${p.b} : ${p.a}${hasEnd(p.a) ? '은' : '는'} 다른 비입니다.`,
  ],
  ask: ['네 가지 읽는 법에서 기준을 알려 주는 낱말은 무엇일까요?', '매실청을 기준으로 하면 비를 어떻게 써야 할까요?', '우리 교실에서 비로 나타낼 수 있는 두 수를 찾아볼까요?'],
  draw(s, p) {
    const c = 44; let o = '';
    [[p.a, CMP, '매실청', 22, 0], [p.b, BASE, '물', 80, .35]].forEach(([n, f, name, y, d]) => {
      const a = k(s, d, d + .4); let g = T(130, y + 32, name, { a: 'end', f, w: 700, z: 28 });
      for (let i = 0; i < n; i++) g += R(150 + i * (c + 4), y, c, c, f, { r: 5 });
      o += G(a, g, T(150 + n * (c + 4) + 12, y + 32, `${n}컵`, { a: 'start', z: 28 }));
    });
    const t = k(s, 1, 1.7), y = mix(150, 245, t);
    o += G(t, T(130, y + 30, p.a, { z: 100, w: 800, f: CMP }), T(205, y + 22, ':', { z: 84, w: 700 }), T(280, y + 30, p.b, { z: 100, w: 800, f: BASE }));
    const b = k(s, 2, 2.5);
    o += G(b, R(232, 292, 96, 44, BASE, { r: 6 }), T(280, 323, '기준', { f: '#fff', w: 700, z: 27 }));
    [[`${p.a} 대 `, p.b, ''], [`${wa(p.a)} `, p.b, '의 비'], ['', p.b, `에 대한 ${p.a}의 비`], [`${p.a}의 `, p.b, '에 대한 비']].forEach(([l, n, r], i) => {
      const a = k(s, 3 + i * .2, 3.35 + i * .2);
      o += G(a, `<text x="${420 + (1 - a) * 20}" y="${186 + i * 50}" font-size="32" font-weight="600" fill="${INK}" xml:space="preserve">${l}<tspan fill="${BASE}" font-weight="800">${n}</tspan>${r}</text>`);
    });
    o += G(k(s, 4, 4.5), L(22, 366, 778, 366, RULE), row(400, 410, 30, p.a === p.b ? ['두 수가 같으면 순서를 바꾸어도 같은 비'] : ['순서를 바꾸면', { t: p.b, f: CMP, z: 42 }, { t: ':', z: 38, f: INK }, { t: p.a, f: BASE, z: 42 }, `기준이 ${ro(p.a)} 바뀜`], { a: 'middle' }));
    return o;
  },
},
/* ───────────────────────── 3. 비율 ───────────────────────── */
{
  id: 'm3', page: 3, title: '비율로 나타내기', sub: '기준량을 1로 보기', steps: 5,
  base: { a: 2, b: 5 },
  set: [{ k: 'a', name: '비교하는 양', unit: '', min: 1, max: 10, step: 1 }, { k: 'b', name: '기준량', unit: '', min: 2, max: 10, step: 1 }],
  say: (p) => [
    `비교하는 양은 ${p.a}칸, 기준량은 ${p.b}칸입니다.`,
    '기준량의 길이를 1로 봅니다.',
    `1을 똑같이 ${ro(p.b)} 나누면 비교하는 양은 ${p.b}분의 ${p.a} 자리에서 끝납니다.`,
    '이 자리의 수가 비율입니다. 분수로도 소수로도 씁니다.',
    `${p.a * 2} : ${ro(p.b * 2)} 두 배씩 늘려도 끝나는 자리는 같습니다.`,
  ],
  ask: ['비교하는 양이 기준량보다 길면 비율은 1보다 클까요, 작을까요?', '비율이 똑같은 다른 비를 만들어 볼까요?', '비는 달라졌는데 비율이 그대로인 까닭은 무엇일까요?'],
  draw(s, p) {
    const x0 = 165, full = 590, m = Math.max(p.a, p.b), t = k(s, 1, 1.8);
    const c = mix(Math.min(42, full / m), full / m, t), one = full / m * p.b, end = full / m * p.a; let o = '';
    const band = (n, y, f, h = 46) => Array.from({ length: n }, (_, i) => R(x0 + i * c, y, c, h, f, { s: '#fff' })).join('');
    o += G(k(s, 0, .4), T(150, 60, '비교하는 양', { a: 'end', f: CMP, w: 700, z: 25 }), band(p.a, 28, CMP));
    o += G(k(s, .35, .75), T(150, 118, '기준량', { a: 'end', f: BASE, w: 700, z: 25 }), band(p.b, 86, BASE));
    // 수직선
    let g = L(x0, 176, x0 + full, 176, INK, 3) + L(x0, 162, x0, 190, INK, 3) + L(x0 + one, 162, x0 + one, 190, INK, 3) + T(x0, 220, '0', { z: 28 });
    if (p.a !== p.b) g += T(x0 + one, 220, '1', { z: 32, w: 800, f: BASE });
    o += G(k(s, 1.3, 1.9), g);
    const q = k(s, 2, 2.5); let tick = '';
    for (let i = 1; i < m; i++) tick += L(x0 + i * full / m, 168, x0 + i * full / m, 184, INK, 2);
    o += G(q, tick);
    const w = k(s, 2.4, 2.9);
    o += G(w, L(x0 + end, 74, x0 + end, mix(74, 200, w), CMP, 3, '7 5'), row(x0 + end - (end > full - 20 ? 6 : 0), 228, 32, p.a === p.b ? [{ t: '1', f: CMP }] : [{ n: p.a, d: p.b }], { a: 'middle' }));
    // 두 배
    const d = k(s, 4, 4.6); let dbl = '';
    for (let i = 0; i < m * 2; i++) dbl += R(x0 + i * full / m / 2, 296, full / m / 2, 40, i < p.a * 2 ? CMP : BASE_L, { s: '#fff' });
    dbl += L(x0 + one, 288, x0 + one, 344, BASE, 4);
    o += G(d, T(150, 325, `${p.a * 2} : ${p.b * 2}`, { a: 'end', z: 30, w: 700 }), dbl, L(x0 + end, 264, x0 + end, 296, CMP, 3, '7 5'));
    o += G(k(s, 3, 3.5), row(400, 400, 36, ['비율', '=', { n: '비교하는 양', d: '기준량' }, '=', { n: p.a, d: p.b }, '=', { t: dec(p.a / p.b), w: 800 }], { a: 'middle' }));
    return o;
  },
},
/* ───────────────────────── 4. 빠르기 ───────────────────────── */
{
  id: 'm4', page: 4, title: '어느 차가 더 빠를까', sub: '걸린 시간에 대한 간 거리의 비율', steps: 4,
  base: { da: 160, ta: 2, db: 210, tb: 3 },
  set: [{ k: 'da', name: '가 자동차 거리', unit: 'km', min: 60, max: 400, step: 10 }, { k: 'ta', name: '가 자동차 시간', unit: '시간', min: 1, max: 5, step: 1 }, { k: 'db', name: '나 자동차 거리', unit: 'km', min: 60, max: 400, step: 10 }, { k: 'tb', name: '나 자동차 시간', unit: '시간', min: 1, max: 5, step: 1 }],
  say: (p) => {
    const a = p.da / p.ta, b = p.db / p.tb;
    return [
      `가 자동차는 ${p.ta}시간 동안 ${p.da} km, 나 자동차는 ${p.tb}시간 동안 ${p.db} km를 갔습니다.`,
      '간 거리를 1시간씩 나누어 봅니다.',
      '1시간 동안 간 거리만 남겨 견주어 봅니다.',
      a === b ? '1시간 동안 간 거리가 같으므로 빠르기가 같습니다.' : `1시간 동안 더 멀리 간 ${a > b ? '가' : '나'} 자동차가 더 빠릅니다.`,
    ];
  },
  ask: ['더 멀리 간 차가 항상 더 빠를까요?', '시간이 다를 때 공평하게 견주려면 무엇을 같게 해야 할까요?', '여기서 기준량은 거리일까요, 시간일까요?'],
  draw(s, p) {
    const x0 = 92, u = 610 / Math.max(p.da, p.db); let o = '';
    [['가', p.da, p.ta, 62], ['나', p.db, p.tb, 190]].forEach(([name, d, h, y], r) => {
      const go = clamp(s / .95), len = d * u * go, one = d * u / h, cut = k(s, 1, 1.5), only = k(s, 2, 2.6);
      o += T(42, y + 34, name, { z: 38, w: 800 });
      o += R(x0, y, len, 48, CMP, { o: 1 - .8 * only }) + G(only, R(x0, y, one, 48, CMP));
      let g = ''; for (let i = 1; i < h; i++) g += L(x0 + i * one, y - 4, x0 + i * one, y + 52, '#fff', 5);
      for (let i = 0; i < h; i++) g += G(i ? 1 - .7 * only : 1, T(x0 + (i + .5) * one, y + 78, one < 62 ? (i ? '' : '1시간') : '1시간', { z: 24, f: BASE, w: 700 }));
      o += G(cut, g) + G(only, T(x0 + one / 2, y + 34, dec(d / h, 1), { z: 28, w: 800, f: '#fff' }));
      // 자동차
      const x = x0 + len;
      o += `<g transform="translate(${x.toFixed(1)} ${y + 5})"><path d="M2 32v-12l10-3 9-13h24l11 13 9 3v12z" fill="${INK}"/><path d="M23 8l-6 9h13V8zM34 8v9h16l-7-9z" fill="#fff"/><circle cx="18" cy="33" r="7" fill="${INK}" stroke="#fff" stroke-width="2.5"/><circle cx="50" cy="33" r="7" fill="${INK}" stroke="#fff" stroke-width="2.5"/></g>`;
      o += G(k(s, .8, 1), T(Math.max(x, 240), y - 14, `${d} km`, { a: 'end', z: 27, w: 700, f: CMP }));
    });
    const a = p.da / p.ta, b = p.db / p.tb, e = k(s, 3, 3.4), mk = (n, d, h) => [n, { n: `${d} km`, d: `${h}시간` }, '=', { t: dec(d / h, 1), w: 800 }];
    o += G(e, L(22, 298, 778, 298, RULE), row(210, 352, 32, mk('가', p.da, p.ta), { a: 'middle' }), row(590, 352, 32, mk('나', p.db, p.tb), { a: 'middle' }));
    o += G(k(s, 3.4, 3.8), T(400, 434, a === b ? '두 자동차의 빠르기는 같음' : `${a > b ? '가' : '나'} 자동차가 더 빠름`, { z: 31, w: 800 }));
    return o;
  },
},
/* ───────────────────────── 5. 인구 밀도 ───────────────────────── */
{
  id: 'm5', page: 4, title: '어느 마을이 더 붐빌까', sub: '넓이에 대한 인구의 비율', steps: 4,
  base: { aa: 4, na: 6, ab: 6, nb: 5 },
  set: [{ k: 'aa', name: '가 마을 넓이', unit: 'km²', min: 1, max: 6, step: 1 }, { k: 'na', name: '가 마을 1 km²의 점', unit: '개', min: 1, max: 9, step: 1 }, { k: 'ab', name: '나 마을 넓이', unit: 'km²', min: 1, max: 6, step: 1 }, { k: 'nb', name: '나 마을 1 km²의 점', unit: '개', min: 1, max: 9, step: 1 }],
  say: (p) => [
    `점 하나는 50명입니다. 가 마을은 ${won(p.aa * p.na * 50)}명, 나 마을은 ${won(p.ab * p.nb * 50)}명입니다.`,
    '사람들이 고르게 퍼져 산다고 생각해 봅니다.',
    '넓이 1 km²만 남겨 견주어 봅니다.',
    p.na === p.nb ? '1 km²에 사는 사람 수가 같으므로 붐비는 정도가 같습니다.' : `1 km²에 더 많이 사는 ${p.na > p.nb ? '가' : '나'} 마을이 더 붐빕니다.`,
  ],
  ask: ['사람이 더 많은 마을이 항상 더 붐빌까요?', '빠르기를 견줄 때와 닮은 점은 무엇일까요?', '우리 교실과 도서실 중 어디가 더 붐빌까요? 무엇을 재면 알 수 있을까요?'],
  draw(s, p) {
    const c = 102; let o = '';
    [['가', p.aa, p.na, 46, 0], ['나', p.ab, p.nb, 450, 50]].forEach(([name, ar, n, x0, seed]) => {
      const cell = (i) => [x0 + Math.floor(i / 2) * c, 50 + (i % 2) * c], only = k(s, 2, 2.6), t = k(s, 1, 1.8), a = k(s, 0, .4);
      let g = T(x0, 34, `${name} 마을`, { a: 'start', z: 30, w: 800 });
      for (let i = 0; i < ar; i++) { const [x, y] = cell(i); g += R(x, y, c, c, i ? BASE_L : BASE_L, { s: BASE, sw: 2, o: i ? 1 - .75 * only : 1 }); }
      for (let i = 0; i < ar * n; i++) {
        const home = Math.floor(i / n), z = i % n, [hx, hy] = cell(home), [rx, ry] = cell(Math.floor(rnd(seed + i * 3) ** 1.7 * ar));
        const ex = hx + 21 + (z % 3) * 30, ey = hy + c / 2 + (Math.floor(z / 3) - (Math.ceil(n / 3) - 1) / 2) * 30, sx = rx + 12 + rnd(seed + i * 5 + 1) * (c - 24), sy = ry + 12 + rnd(seed + i * 7 + 2) * (c - 24);
        g += `<circle cx="${mix(sx, ex, t).toFixed(1)}" cy="${mix(sy, ey, t).toFixed(1)}" r="8" fill="${CMP}"${home && only ? ` opacity="${(1 - .8 * only).toFixed(2)}"` : ''}/>`;
      }
      o += G(a, g, `<text x="${x0}" y="290" font-size="25" font-weight="700" fill="${BASE}">${ar} km²<tspan dx="14" fill="${CMP}">${won(ar * n * 50)}명</tspan></text>`);
      o += G(only, R(x0, 50, c, c, 'none', { s: INK, sw: 5 }));
      o += G(k(s, 3, 3.4), row(x0 + 145, 352, 31, [{ n: `${won(ar * n * 50)}명`, d: `${ar} km²` }, '=', { t: n * 50, w: 800 }], { a: 'middle' }));
    });
    o += G(k(s, 3, 3.4), L(22, 308, 778, 308, RULE)) + G(k(s, 3.4, 3.8), T(400, 434, p.na === p.nb ? '두 마을이 똑같이 붐빔' : `${p.na > p.nb ? '가' : '나'} 마을이 더 붐빔`, { z: 31, w: 800 }));
    return o;
  },
},
/* ───────────────────────── 6. 백분율 ───────────────────────── */
{
  id: 'm6', page: 5, title: '백분율로 나타내기', sub: '기준량을 100으로 보기', steps: 5,
  base: { a: 3, b: 4 },
  set: [{ k: 'a', name: '비교하는 양', unit: '', min: 1, max: 25, step: 1 }, { k: 'b', name: '기준량', unit: '', list: [2, 4, 5, 10, 20, 25] }],
  fix: (p) => { if (p.a > p.b) p.a = p.b; },
  say: (p) => { const n = p.a * 100 / p.b; return [
    `전체를 똑같이 ${ro(p.b)} 나눈 것 중 ${p.a}만큼 색칠했습니다.`,
    '같은 넓이를 100칸으로 잘게 나눕니다. 색칠한 넓이는 그대로입니다.',
    `색칠한 칸을 세어 보면 100칸 중 ${n}칸입니다.`,
    `기준량이 100일 때의 비율이 백분율입니다. ${n} %라고 씁니다.`,
    `비율에 100을 곱해도 같은 수 ${i_(n)} 나옵니다.`,
  ]; },
  ask: ['왜 하필 100칸으로 나눌까요?', '색칠하지 않은 부분은 몇 %일까요?', '100 %는 어떤 모습일까요? 0 %는요?'],
  draw(s, p) {
    const x0 = 40, y0 = 56, c = 33, S = c * 10, [cols, rows] = { 2: [2, 1], 4: [2, 2], 5: [5, 1], 10: [10, 1], 20: [10, 2], 25: [5, 5] }[p.b], bw = S / cols, bh = S / rows, n = p.a * 100 / p.b; let o = '';
    o += R(x0, y0, S, S, BASE_L);
    const pos = (i) => [x0 + Math.floor(i / rows) * bw, y0 + (i % rows) * bh];
    for (let i = 0; i < p.a; i++) { const [x, y] = pos(i), a = k(s, .2 + i / p.a * .5, .4 + i / p.a * .5); o += R(x, y, bw, bh * a, CMP); }
    const fine = k(s, 1, 1.8); let g = '';
    for (let i = 1; i < 10; i++) g += L(x0 + i * c, y0, x0 + i * c, y0 + S * fine, '#fff', 2) + L(x0, y0 + i * c, x0 + S * fine, y0 + i * c, '#fff', 2);
    o += g;
    for (let i = 1; i < cols; i++) o += L(x0 + i * bw, y0, x0 + i * bw, y0 + S, BASE, 3.5);
    for (let i = 1; i < rows; i++) o += L(x0, y0 + i * bh, x0 + S, y0 + i * bh, BASE, 3.5);
    o += R(x0, y0, S, S, 'none', { s: BASE, sw: 4 });
    const X = 588;
    o += G(k(s, .5, .9), row(X, 100, 58, [{ n: p.a, d: p.b }], { a: 'middle' }));
    o += G(k(s, 2, 2.3), row(X, 192, 32, [{ t: '100칸', f: BASE }, '중', { t: `${Math.round(n * k(s, 2.1, 2.9))}칸`, f: CMP, z: 40, w: 800 }], { a: 'middle' }));
    o += G(k(s, 3, 3.4), row(X, 268, 40, [{ n: p.a, d: p.b }, '=', { n, d: 100 }, '=', { t: `${n} %`, w: 800, z: 46 }], { a: 'middle' }));
    o += G(k(s, 4, 4.4), L(410, 324, 770, 324, RULE), row(X, 368, 34, [{ n: p.a, d: p.b }, '×', { t: '100', f: BASE }, '=', { t: n, w: 800 }], { a: 'middle' }));
    return o;
  },
},
/* ───────────────────────── 7. 할인율 ───────────────────────── */
{
  id: 'm7', page: 6, title: '할인율 구하기', sub: '원래 가격에 대한 할인 금액의 비율', steps: 5,
  base: { price: 20000, rate: 25 },
  set: [{ k: 'price', name: '원래 가격', unit: '원', min: 2000, max: 50000, step: 1000 }, { k: 'rate', name: '할인율', unit: '%', min: 10, max: 50, step: 5 }],
  say: (p) => { const d = p.price * p.rate / 100; return [
    `원래 가격 ${won(p.price)}원을 100 %로 봅니다.`,
    `${won(d)}원을 깎아 줍니다.`,
    `남은 ${won(p.price - d)}원이 판매 가격입니다.`,
    `원래 가격에 대한 할인 금액의 비율은 ${p.rate} %입니다.`,
    '기준은 판매 가격이 아니라 원래 가격입니다.',
  ]; },
  ask: ['판매 가격은 원래 가격의 몇 %일까요?', '같은 금액을 깎아도 할인율이 다를 수 있을까요?', '더 많이 깎아 준 가게와 할인율이 더 높은 가게는 늘 같을까요?'],
  draw(s, p) {
    const x0 = 50, len = 700, y = 76, h = 74, d = p.price * p.rate / 100, cw = len * p.rate / 100, cx = x0 + len - cw, f = k(s, 1, 1.8), fy = mix(y, 214, f); let o = '';
    o += G(k(s, .3, .8), brace(x0, x0 + len, 54, BASE), row(400, 28, 29, [{ t: `원래 가격 ${won(p.price)}원`, f: BASE }, { t: '100 %', f: BASE, w: 800 }], { a: 'middle' }));
    o += R(x0, y, (len - cw) * k(s, 0, .5), h, BASE) + G(1 - f, R(cx, y, cw * k(s, .4, .6), h, BASE));
    o += G(f, R(cx, y, cw, h, 'none', { s: CMP, sw: 3, d: '8 6' }), R(cx, fy, cw, 60, CMP));
    let g = ''; for (let i = 0; i <= 10; i++) g += L(x0 + i * len / 10, y + h + 2, x0 + i * len / 10, y + h + (i % 5 ? 10 : 18), SUB, 2);
    o += G(k(s, .5, .9), g, T(x0, 192, '0 %', { z: 24, f: SUB }), T(x0 + len / 2, 192, '50 %', { z: 24, f: SUB }));
    o += G(k(s, 1.6, 2), T(cx - 16, 254, `할인 금액 ${won(d)}원`, { a: 'end', z: 30, w: 700, f: CMP }));
    o += G(k(s, 2, 2.5), T(x0 + (len - cw) / 2, y + 47, `판매 가격 ${won(p.price - d)}원`, { z: 30, w: 700, f: '#fff' }));
    o += G(k(s, 3, 3.5), L(22, 298, 778, 298, RULE), row(400, 348, 34, ['할인율', '=', { n: won(d), d: won(p.price) }, '× 100 =', { t: `${p.rate} %`, z: 46, w: 800 }], { a: 'middle' }));
    o += G(k(s, 4, 4.5), T(400, 432, '기준은 언제나 원래 가격', { z: 30, w: 700, f: BASE }));
    return o;
  },
},
/* ───────────────────────── 8. 진하기 ───────────────────────── */
{
  id: 'm8', page: 6, title: '소금물의 진하기', sub: '소금물 양에 대한 소금 양의 비율', steps: 5,
  base: { w: 160, t: 40 },
  set: [{ k: 'w', name: '물', unit: 'g', min: 60, max: 240, step: 20 }, { k: 't', name: '소금', unit: 'g', min: 10, max: 60, step: 10 }],
  say: (p) => [
    `비커에 물 ${p.w} g이 있습니다.`,
    `소금 ${p.t} g을 넣어 녹입니다.`,
    `소금물은 물과 소금을 더한 ${p.w + p.t} g입니다.`,
    '소금물 전체를 기준으로 소금의 양을 견줍니다.',
    `진하기는 ${dec(p.t * 100 / (p.w + p.t), 1)} %입니다.`,
  ],
  ask: ['기준량에 소금의 무게도 들어가는 까닭은 무엇일까요?', '물을 더 부으면 소금의 양과 진하기는 각각 어떻게 될까요?', '진하기를 두 배로 만들려면 어떻게 하면 좋을까요?'],
  draw(s, p) {
    const x0 = 56, bw = 190, bot = 330, u = 250 / 300, all = p.w + p.t, inn = k(s, 1.1, 1.9), lv = (p.w * k(s, 0, .7) + p.t * inn) * u; let o = '';
    o += R(x0, bot - lv, bw, lv, BASE, { o: .32 });
    for (let i = 0; i < p.t / 2; i++) {
      const q = clamp((s - 1 - rnd(i) * .45) / .5), x = x0 + 14 + rnd(i + 40) * (bw - 28), y1 = bot - 12 - rnd(i + 90) * (all * u - 24);
      if (q > 0) o += R(x, mix(34, y1, q * q), 7, 7, CMP);
    }
    o += `<path d="M${x0 - 12} 52q12 4 12 16V${bot}h${bw}V68q0-12 12-16" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    for (let i = 1; i < 6; i++) o += L(x0 + 2, bot - i * 50 * u, x0 + 20, bot - i * 50 * u, INK, 2);
    o += T(x0 + bw / 2, 374, s < 1.5 ? `물 ${p.w} g` : `소금물 ${all} g`, { z: 30, w: 800, f: BASE });
    const X = 310, len = 460, wl = len * p.w / all;
    o += G(k(s, .3, .7), R(X, 92, wl, 60, '#a9bfe0'), T(X + wl / 2, 132, `물 ${p.w} g`, { z: 28, w: 700, f: BASE }));
    o += G(k(s, 1.5, 1.9), R(X + wl, 92, len - wl, 60, CMP), T(X + len, 188, `소금 ${p.t} g`, { a: 'end', z: 28, w: 700, f: CMP }));
    o += G(k(s, 2, 2.5), brace(X, X + len, 70, BASE), T(X + len / 2, 48, `소금물 ${all} g`, { z: 30, w: 800, f: BASE }));
    o += G(k(s, 3, 3.5), row(X + len / 2, 262, 34, ['진하기', '=', { n: '소금', d: '소금물' }, '=', { n: p.t, d: all }], { a: 'middle' }));
    o += G(k(s, 4, 4.4), row(X + len / 2, 356, 34, [{ n: p.t, d: all }, '× 100 =', { t: `${dec(p.t * 100 / all, 1)} %`, z: 46, w: 800 }], { a: 'middle' }));
    o += G(k(s, 4.3, 4.7), T(400, 432, '기준은 물이 아니라 소금물 전체', { z: 30, w: 700, f: BASE }));
    return o;
  },
},
];
const byId = (id) => MOTIONS.find((m) => m.id === id);
const svg = (m, s, p, label) => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label || m.title}">${m.draw(s, p)}</svg>`;

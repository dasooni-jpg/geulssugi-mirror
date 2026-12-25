/* 6-1 4단원 비와 비율 */
unit({
n: 4, t: "Ratios and Percent", sub: "Choose a base and compare two numbers",
pal: { a: '#e2512b', at: '#c23f1c', b: '#1f4e9e', al: '#fbe3dc', bl: '#dde7f6', deep: '#163a78', on: '#fff' },
art: () => [[1, 2], [2, 5], [3, 4], [5, 8], [7, 10]].map(([a, b], r) => Array.from({ length: b }, (_, i) => `<rect x="${i * 210 / b + .5}" y="${157 + r * 28}" width="${210 / b - 1}" height="27" fill="${i < a ? '#ff6a3d' : '#3a6cc4'}"/>`).join('')).join(''),
motions: [
/* ───────────────────────── 1. 두 수 비교 ───────────────────────── */
{
  title: "Comparing two numbers", sub: "By subtraction and by division", steps: 5,
  base: { w: 3 },
  set: [{ k: 'w', name: "Water for 1 cup of syrup", unit: "", min: 2, max: 4, step: 1 }],
  say: (p) => [
    `One batch of plum drink has 1 cup of plum syrup and ${p.w} cups of water.`,
    "Make 2, 3 and 4 batches.",
    "By subtraction, the difference changes with every batch.",
    `By division, there is ${p.w} times as much water as syrup.`,
    `With more batches, it is still ${p.w} times as much. The taste stays the same too.`,
  ],
  ask: ["With 10 batches, what is the difference? How many times as much is it?", "Which one shows that the taste is the same, the difference or “how many times”?", "What would change if we added just one more cup of water?"],
  draw(s, p) {
    const c = 31, bot = 212, cx = [215, 352, 508, 690]; let o = '';
    o += T(22, bot - p.w * c - 9, "Syrup", { a: 'start', f: CMP, w: 700 }) + T(22, bot - p.w * c / 2 + 9, "Water", { a: 'start', f: BASE, w: 700 });
    for (let i = 0; i < 4; i++) {
      const n = i + 1, a = i === 0 ? k(s, 0, .6) : k(s, 1 + (i - 1) * .28, 1.35 + (i - 1) * .28), x = cx[i] - n * c / 2, dy = (1 - a) * -26;
      let g = '';
      for (let q = 0; q < n; q++) {
        g += R(x + q * c, bot - (p.w + 1) * c + dy, c, c, CMP, { s: '#fff' });
        for (let r = 0; r < p.w; r++) g += R(x + q * c, bot - (r + 1) * c + dy, c, c, BASE, { s: '#fff' });
      }
      o += G(a, g, T(cx[i], bot + 34, `${n_(n, 'batch', 'batches')}`, { f: SUB }));
      const d = k(s, 2 + i * .18, 2.4 + i * .18), m = k(s, 3 + i * .18, 3.4 + i * .18), dim = 1 - .5 * k(s, 4, 4.5);
      o += G(d * dim, T(cx[i], 322, `${n_(n * p.w - n, 'cup', 'cups')}`, { z: 34 }));
      if (i === 0) o = G(k(s, 4, 4.6), R(12, 352, 776, 68, BASE_L, { r: 10 })) + o;
      o += G(m, T(cx[i], 398, `× ${p.w}`, { z: 38, w: 800, f: BASE }));
    }
    o += G(k(s, 2, 2.4), T(22, 322, "Subtract", { a: 'start' }), L(12, 276, 788, 276, RULE)) + G(k(s, 3, 3.4), T(22, 397, "Divide", { a: 'start' }));
    return o;
  },
},
/* ───────────────────────── 2. 비 ───────────────────────── */
{
  title: "Writing a ratio", sub: "The base comes after the : sign", steps: 5,
  base: { a: 2, b: 5 },
  set: [{ k: 'a', name: "Syrup", unit: "", min: 1, max: 9, step: 1 }, { k: 'b', name: "Water", unit: "", min: 1, max: 9, step: 1 }],
  say: (p) => [
    `There ${c_(p.a, 'is', 'are')} ${n_(p.a, 'cup', 'cups')} of syrup and ${n_(p.b, 'cup', 'cups')} of water.`,
    `To compare the two numbers by division, write ${p.a} : ${ro(p.b)}.`,
    `The number after the : sign, ${i_(p.b)}, is the base.`,
    "There are four ways to read it. The base is the same in all of them.",
    p.a === p.b ? "When the two numbers are equal, changing the order gives the same ratio." : `Change the order and the base changes. ${wa(`${p.a} : ${p.b}`)} and ${p.b} : ${p.a} are different ratios.`,
  ],
  ask: ["In the four readings, which words come just before the base?", "If the syrup is the base, how should we write the ratio?", "Can you find two numbers in our classroom to write as a ratio?"],
  draw(s, p) {
    const c = 44; let o = '';
    [[p.a, CMP, "Syrup", 22, 0], [p.b, BASE, "Water", 80, .35]].forEach(([n, f, name, y, d]) => {
      const a = k(s, d, d + .4); let g = T(130, y + 32, name, { a: 'end', f, w: 700, z: 28 });
      for (let i = 0; i < n; i++) g += R(150 + i * (c + 4), y, c, c, f, { r: 5 });
      o += G(a, g, T(150 + n * (c + 4) + 12, y + 32, `${n_(n, 'cup', 'cups')}`, { a: 'start', z: 28 }));
    });
    const t = k(s, 1, 1.7), y = mix(150, 245, t);
    o += G(t, T(130, y + 30, p.a, { z: 100, w: 800, f: CMP }), T(205, y + 22, ':', { z: 84, w: 700 }), T(280, y + 30, p.b, { z: 100, w: 800, f: BASE }));
    const b = k(s, 2, 2.5);
    o += G(b, R(232, 292, 96, 44, BASE, { r: 6 }), T(280, 323, "Base", { f: '#fff', w: 700, z: 27 }));
    [[`${p.a} to `, p.b, ''], [`the ratio of ${p.a} to `, p.b, ''], [`${p.a} for every `, p.b, ''], [`${p.a} compared with `, p.b, '']].forEach(([l, n, r], i) => {
      const a = k(s, 3 + i * .2, 3.35 + i * .2);
      o += G(a, `<text x="${420 + (1 - a) * 20}" y="${186 + i * 50}" font-size="32" font-weight="600" fill="${INK}" xml:space="preserve">${l}<tspan fill="${BASE}" font-weight="800">${n}</tspan>${r}</text>`);
    });
    o += G(k(s, 4, 4.5), L(22, 366, 778, 366, RULE), row(400, 410, 30, p.a === p.b ? ["Equal numbers: same ratio in either order"] : ["Reversed", { t: p.b, f: CMP, z: 42 }, { t: ':', z: 38, f: INK }, { t: p.a, f: BASE, z: 42 }, `base is now ${ro(p.a)}`], { a: 'middle' }));
    return o;
  },
},
/* ───────────────────────── 3. 비율 ───────────────────────── */
{
  title: "The value of a ratio", sub: "Think of the base as 1", steps: 5,
  base: { a: 2, b: 5 },
  set: [{ k: 'a', name: "Compared amount", unit: '', min: 1, max: 10, step: 1 }, { k: 'b', name: "Base amount", unit: '', min: 2, max: 10, step: 1 }],
  say: (p) => [
    `The compared amount has ${n_(p.a, 'square', 'squares')} and the base has ${n_(p.b, 'square', 'squares')}.`,
    "Think of the length of the base as 1.",
    `Cut 1 into ${ro(p.b)} equal parts, and the compared amount ends at ${p.a}/${p.b}.`,
    "The number at this point is the value of the ratio. We can write it as a fraction or a decimal.",
    `Double both to ${p.a * 2} : ${ro(p.b * 2)}, and it still ends at the same point.`,
  ],
  ask: ["If the compared amount is longer than the base, is the value more or less than 1?", "Can you make another ratio with the same value?", "The ratio changed but its value did not. Why?"],
  draw(s, p) {
    const x0 = 165, full = 590, m = Math.max(p.a, p.b), t = k(s, 1, 1.8);
    const c = mix(Math.min(42, full / m), full / m, t), one = full / m * p.b, end = full / m * p.a; let o = '';
    const band = (n, y, f, h = 46) => Array.from({ length: n }, (_, i) => R(x0 + i * c, y, c, h, f, { s: '#fff' })).join('');
    o += G(k(s, 0, .4), T(150, 60, 'Compared', { a: 'end', f: CMP, w: 700, z: 25 }), band(p.a, 28, CMP));
    o += G(k(s, .35, .75), T(150, 118, 'Base', { a: 'end', f: BASE, w: 700, z: 25 }), band(p.b, 86, BASE));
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
    o += G(k(s, 3, 3.5), row(400, 400, 36, ["Value", '=', { n: 'compared', d: 'base' }, '=', { n: p.a, d: p.b }, '=', { t: dec(p.a / p.b), w: 800 }], { a: 'middle' }));
    return o;
  },
},
/* ───────────────────────── 4. 빠르기 ───────────────────────── */
{
  title: "Which car is faster?", sub: "Ratio of distance to time", steps: 4,
  base: { da: 160, ta: 2, db: 210, tb: 3 },
  set: [{ k: 'da', name: "Car A distance", unit: 'km', min: 60, max: 400, step: 10 }, { k: 'ta', name: "Car A time", unit: "h", min: 1, max: 5, step: 1 }, { k: 'db', name: "Car B distance", unit: 'km', min: 60, max: 400, step: 10 }, { k: 'tb', name: "Car B time", unit: "h", min: 1, max: 5, step: 1 }],
  say: (p) => {
    const a = p.da / p.ta, b = p.db / p.tb;
    return [
      `Car A went ${p.da} km in ${n_(p.ta, 'hour', 'hours')}, and Car B went ${p.db} km in ${n_(p.tb, 'hour', 'hours')}.`,
      "Split each distance into 1-hour parts.",
      "Keep only the distance for 1 hour and compare.",
      a === b ? "They went the same distance in 1 hour, so they are equally fast." : `Car ${a > b ? "A" : "B"} went farther in 1 hour, so it is faster.`,
    ];
  },
  ask: ["Is the car that went farther always faster?", "When the times are different, what must we make equal for a fair comparison?", "Here, which is the base: distance or time?"],
  draw(s, p) {
    const x0 = 92, u = 610 / Math.max(p.da, p.db); let o = '';
    [["A", p.da, p.ta, 62], ["B", p.db, p.tb, 190]].forEach(([name, d, h, y], r) => {
      const go = clamp(s / .95), len = d * u * go, one = d * u / h, cut = k(s, 1, 1.5), only = k(s, 2, 2.6);
      o += T(42, y + 34, name, { z: 38, w: 800 });
      o += R(x0, y, len, 48, CMP, { o: 1 - .8 * only }) + G(only, R(x0, y, one, 48, CMP));
      let g = ''; for (let i = 1; i < h; i++) g += L(x0 + i * one, y - 4, x0 + i * one, y + 52, '#fff', 5);
      for (let i = 0; i < h; i++) g += G(i ? 1 - .7 * only : 1, T(x0 + (i + .5) * one, y + 78, one < 62 ? (i ? '' : "1 h") : "1 h", { z: 24, f: BASE, w: 700 }));
      o += G(cut, g) + G(only, T(x0 + one / 2, y + 34, dec(d / h, 1), { z: 28, w: 800, f: '#fff' }));
      // 자동차
      const x = x0 + len;
      o += `<g transform="translate(${x.toFixed(1)} ${y + 5})"><path d="M2 32v-12l10-3 9-13h24l11 13 9 3v12z" fill="${INK}"/><path d="M23 8l-6 9h13V8zM34 8v9h16l-7-9z" fill="#fff"/><circle cx="18" cy="33" r="7" fill="${INK}" stroke="#fff" stroke-width="2.5"/><circle cx="50" cy="33" r="7" fill="${INK}" stroke="#fff" stroke-width="2.5"/></g>`;
      o += G(k(s, .8, 1), T(Math.max(x, 240), y - 14, `${d} km`, { a: 'end', z: 27, w: 700, f: CMP }));
    });
    const a = p.da / p.ta, b = p.db / p.tb, e = k(s, 3, 3.4), mk = (n, d, h) => [n, { n: `${d} km`, d: `${h} h` }, '=', { t: dec(d / h, 1), w: 800 }];
    o += G(e, L(22, 298, 778, 298, RULE), row(210, 352, 32, mk("A", p.da, p.ta), { a: 'middle' }), row(590, 352, 32, mk("B", p.db, p.tb), { a: 'middle' }));
    o += G(k(s, 3.4, 3.8), T(400, 434, a === b ? "The two cars are equally fast" : `Car ${a > b ? "A" : "B"} is faster`, { z: 31, w: 800 }));
    return o;
  },
},
/* ───────────────────────── 5. 인구 밀도 ───────────────────────── */
{
  title: "Which town is more crowded?", sub: "Ratio of population to area", steps: 4,
  base: { aa: 4, na: 6, ab: 6, nb: 5 },
  set: [{ k: 'aa', name: "Town A area", unit: 'km²', min: 1, max: 6, step: 1 }, { k: 'na', name: "Town A dots in 1 km²", unit: "", min: 1, max: 9, step: 1 }, { k: 'ab', name: "Town B area", unit: 'km²', min: 1, max: 6, step: 1 }, { k: 'nb', name: "Town B dots in 1 km²", unit: "", min: 1, max: 9, step: 1 }],
  say: (p) => [
    `One dot is 50 people. Town A has ${won(p.aa * p.na * 50)} people and Town B has ${won(p.ab * p.nb * 50)}.`,
    "Imagine that the people are spread out evenly.",
    "Keep only 1 km² of each and compare.",
    p.na === p.nb ? "They have the same number of people in 1 km², so they are equally crowded." : `Town ${p.na > p.nb ? "A" : "B"} has more people in 1 km², so it is more crowded.`,
  ],
  ask: ["Is the town with more people always more crowded?", "How is this like comparing speeds?", "Which is more crowded, our classroom or the library? What should we measure to find out?"],
  draw(s, p) {
    const c = 102; let o = '';
    [["A", p.aa, p.na, 46, 0], ["B", p.ab, p.nb, 450, 50]].forEach(([name, ar, n, x0, seed]) => {
      const cell = (i) => [x0 + Math.floor(i / 2) * c, 50 + (i % 2) * c], only = k(s, 2, 2.6), t = k(s, 1, 1.8), a = k(s, 0, .4);
      let g = T(x0, 34, `Town ${name}`, { a: 'start', z: 30, w: 800 });
      for (let i = 0; i < ar; i++) { const [x, y] = cell(i); g += R(x, y, c, c, i ? BASE_L : BASE_L, { s: BASE, sw: 2, o: i ? 1 - .75 * only : 1 }); }
      for (let i = 0; i < ar * n; i++) {
        const home = Math.floor(i / n), z = i % n, [hx, hy] = cell(home), [rx, ry] = cell(Math.floor(rnd(seed + i * 3) ** 1.7 * ar));
        const ex = hx + 21 + (z % 3) * 30, ey = hy + c / 2 + (Math.floor(z / 3) - (Math.ceil(n / 3) - 1) / 2) * 30, sx = rx + 12 + rnd(seed + i * 5 + 1) * (c - 24), sy = ry + 12 + rnd(seed + i * 7 + 2) * (c - 24);
        g += `<circle cx="${mix(sx, ex, t).toFixed(1)}" cy="${mix(sy, ey, t).toFixed(1)}" r="8" fill="${CMP}"${home && only ? ` opacity="${(1 - .8 * only).toFixed(2)}"` : ''}/>`;
      }
      o += G(a, g, `<text x="${x0}" y="290" font-size="25" font-weight="700" fill="${BASE}">${ar} km²<tspan dx="14" fill="${CMP}">${won(ar * n * 50)} people</tspan></text>`);
      o += G(only, R(x0, 50, c, c, 'none', { s: INK, sw: 5 }));
      o += G(k(s, 3, 3.4), row(x0 + 145, 352, 31, [{ n: `${won(ar * n * 50)} people`, d: `${ar} km²` }, '=', { t: n * 50, w: 800 }], { a: 'middle' }));
    });
    o += G(k(s, 3, 3.4), L(22, 308, 778, 308, RULE)) + G(k(s, 3.4, 3.8), T(400, 434, p.na === p.nb ? "The two towns are equally crowded" : `Town ${p.na > p.nb ? "A" : "B"} is more crowded`, { z: 31, w: 800 }));
    return o;
  },
},
/* ───────────────────────── 6. 백분율 ───────────────────────── */
{
  title: "Writing a percentage", sub: "Think of the base as 100", steps: 5,
  base: { a: 3, b: 4 },
  set: [{ k: 'a', name: "Compared amount", unit: '', min: 1, max: 25, step: 1 }, { k: 'b', name: "Base amount", unit: '', list: [2, 4, 5, 10, 20, 25] }],
  fix: (p) => { if (p.a > p.b) p.a = p.b; },
  say: (p) => { const n = p.a * 100 / p.b; return [
    `The whole is cut into ${ro(p.b)} equal parts, and ${p.a} of them ${c_(p.a, 'is', 'are')} shaded.`,
    "Cut the same area into 100 small squares. The shaded area does not change.",
    `Count the shaded squares: ${n} out of 100.`,
    `A ratio with a base of 100 is a percentage. We write ${n}%.`,
    `Multiply the value of the ratio by 100 and you get the same number, ${i_(n)}.`,
  ]; },
  ask: ["Why do we cut it into 100 squares?", "What percent is not shaded?", "What does 100% look like? What about 0%?"],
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
    o += G(k(s, 2, 2.3), row(X, 192, 32, [{ t: Math.round(n * k(s, 2.1, 2.9)), f: CMP, z: 40, w: 800 }, 'out of', { t: '100', f: BASE }], { a: 'middle' }));
    o += G(k(s, 3, 3.4), row(X, 268, 40, [{ n: p.a, d: p.b }, '=', { n, d: 100 }, '=', { t: `${n}%`, w: 800, z: 46 }], { a: 'middle' }));
    o += G(k(s, 4, 4.4), L(410, 324, 770, 324, RULE), row(X, 368, 34, [{ n: p.a, d: p.b }, '×', { t: '100', f: BASE }, '=', { t: n, w: 800 }], { a: 'middle' }));
    return o;
  },
},
/* ───────────────────────── 7. 할인율 ───────────────────────── */
{
  title: "Finding the discount rate", sub: "Ratio of the discount to the original price", steps: 5,
  base: { price: 20000, rate: 25 },
  set: [{ k: 'price', name: "Original price", unit: "won", min: 2000, max: 50000, step: 1000 }, { k: 'rate', name: "Discount rate", unit: '%', min: 10, max: 50, step: 5 }],
  say: (p) => { const d = p.price * p.rate / 100; return [
    `Think of the original price, ₩${won(p.price)}, as 100%.`,
    `Take off ₩${won(d)}.`,
    `The ₩${won(p.price - d)} that is left is the sale price.`,
    `The discount is ${p.rate}% of the original price.`,
    "The base is the original price, not the sale price.",
  ]; },
  ask: ["What percent of the original price is the sale price?", "Can the same amount off give different discount rates?", "Does the store that takes off more money always have the higher discount rate?"],
  draw(s, p) {
    const x0 = 50, len = 700, y = 76, h = 74, d = p.price * p.rate / 100, cw = len * p.rate / 100, cx = x0 + len - cw, f = k(s, 1, 1.8), fy = mix(y, 214, f); let o = '';
    o += G(k(s, .3, .8), brace(x0, x0 + len, 54, BASE), row(400, 28, 29, [{ t: `Original price ₩${won(p.price)}`, f: BASE }, { t: "100%", f: BASE, w: 800 }], { a: 'middle' }));
    o += R(x0, y, (len - cw) * k(s, 0, .5), h, BASE) + G(1 - f, R(cx, y, cw * k(s, .4, .6), h, BASE));
    o += G(f, R(cx, y, cw, h, 'none', { s: CMP, sw: 3, d: '8 6' }), R(cx, fy, cw, 60, CMP));
    let g = ''; for (let i = 0; i <= 10; i++) g += L(x0 + i * len / 10, y + h + 2, x0 + i * len / 10, y + h + (i % 5 ? 10 : 18), SUB, 2);
    o += G(k(s, .5, .9), g, T(x0, 192, "0%", { z: 24, f: SUB }), T(x0 + len / 2, 192, "50%", { z: 24, f: SUB }));
    o += G(k(s, 1.6, 2), T(cx - 16, 254, `Discount ₩${won(d)}`, { a: 'end', z: 30, w: 700, f: CMP }));
    o += G(k(s, 2, 2.5), T(x0 + (len - cw) / 2, y + 47, `Sale price ₩${won(p.price - d)}`, { z: 30, w: 700, f: '#fff' }));
    o += G(k(s, 3, 3.5), L(22, 298, 778, 298, RULE), row(400, 348, 34, ["Discount rate", '=', { n: won(d), d: won(p.price) }, "× 100% =", { t: `${p.rate}%`, z: 46, w: 800 }], { a: 'middle' }));
    o += G(k(s, 4, 4.5), T(400, 432, "The base is always the original price", { z: 30, w: 700, f: BASE }));
    return o;
  },
},
/* ───────────────────────── 8. 진하기 ───────────────────────── */
{
  title: "How salty is the water?", sub: "Ratio of salt to salt water", steps: 5,
  base: { w: 160, t: 40 },
  set: [{ k: 'w', name: "Water", unit: 'g', min: 60, max: 240, step: 20 }, { k: 't', name: "Salt", unit: 'g', min: 10, max: 60, step: 10 }],
  say: (p) => [
    `There are ${p.w} g of water in the beaker.`,
    `Add ${p.t} g of salt and stir until it dissolves.`,
    `Water and salt together make ${p.w + p.t} g of salt water.`,
    "Compare the salt with all of the salt water.",
    `The concentration is ${dec(p.t * 100 / (p.w + p.t), 1)}%.`,
  ],
  ask: ["Why does the base include the weight of the salt?", "If we add more water, what happens to the amount of salt and to the concentration?", "How could we make the concentration twice as high?"],
  draw(s, p) {
    const x0 = 56, bw = 190, bot = 330, u = 250 / 300, all = p.w + p.t, inn = k(s, 1.1, 1.9), lv = (p.w * k(s, 0, .7) + p.t * inn) * u; let o = '';
    o += R(x0, bot - lv, bw, lv, BASE, { o: .32 });
    for (let i = 0; i < p.t / 2; i++) {
      const q = clamp((s - 1 - rnd(i) * .45) / .5), x = x0 + 14 + rnd(i + 40) * (bw - 28), y1 = bot - 12 - rnd(i + 90) * (all * u - 24);
      if (q > 0) o += R(x, mix(34, y1, q * q), 7, 7, CMP);
    }
    o += `<path d="M${x0 - 12} 52q12 4 12 16V${bot}h${bw}V68q0-12 12-16" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
    for (let i = 1; i < 6; i++) o += L(x0 + 2, bot - i * 50 * u, x0 + 20, bot - i * 50 * u, INK, 2);
    o += T(x0 + bw / 2, 374, s < 1.5 ? `Water ${p.w} g` : `Salt water ${all} g`, { z: 30, w: 800, f: BASE });
    const X = 310, len = 460, wl = len * p.w / all;
    o += G(k(s, .3, .7), R(X, 92, wl, 60, '#a9bfe0'), T(X + wl / 2, 132, `Water ${p.w} g`, { z: 28, w: 700, f: BASE }));
    o += G(k(s, 1.5, 1.9), R(X + wl, 92, len - wl, 60, CMP), T(X + len, 188, `Salt ${p.t} g`, { a: 'end', z: 28, w: 700, f: CMP }));
    o += G(k(s, 2, 2.5), brace(X, X + len, 70, BASE), T(X + len / 2, 48, `Salt water ${all} g`, { z: 30, w: 800, f: BASE }));
    o += G(k(s, 3, 3.5), row(X + len / 2, 262, 34, [{ n: "Salt", d: "Salt water" }, '=', { n: p.t, d: all }], { a: 'middle' }));
    o += G(k(s, 4, 4.4), row(X + len / 2, 356, 34, [{ n: p.t, d: all }, "× 100% =", { t: `${dec(p.t * 100 / all, 1)}%`, z: 36, w: 800 }], { a: 'middle' }));
    o += G(k(s, 4.3, 4.7), T(400, 432, "The base is all the salt water, not just the water", { z: 30, w: 700, f: BASE }));
    return o;
  },
},
],
pages: [
{ m: [1], t: "Comparing two numbers", q: "If we make several batches, what changes and what stays the same?", html: () => `
  ${fig('u4-1')}
  <div class="two">
    <section><h3>Compare by subtraction</h3><p>There are 2, 4, 6, 8 more cups of water than syrup. With every batch the difference <b>changes.</b></p></section>
    <section><h3>Compare by division</h3><p>There is always ${bas("3 times")} as much water as syrup.<br>There is always ${fr(1, 3)} as much syrup as water.<br>With more batches, it <b>stays the same.</b></p></section>
  </div>
  ${wrong("This year an older brother is 12 and his sister is 6. In 6 years, will he still be 2 times as old as she is?", "12 ÷ 6 = 2, so<br>always 2 times.", "In 6 years they are 18 and 12,<br>so not 2 times.", "Both get older by one year at a time. The difference of 6 years stays the same, but “how many times” changes.")}
  ${tell("With 10 batches, how can you know how many times as much water there is without counting cups? Explain.", 3)}`,
  pen: "Check the taste with “how many times”!", st: "With more batches, it", ask: "With 10 batches, how can you know how many times as much water there is without counting cups? Explain.", easy: { fill: ["3 batches need 3 cups of syrup and [[9]] cups of water.", "Compare 3 batches by subtraction: there are [[6]] more cups of water.", "Compare 3 batches by division: there is [[3]] times as much water as syrup."], ex: "2 pencils, 6 erasers → 3 times as many erasers as pencils", todo: ["4 boys, 12 girls → [[3]] times as many girls as boys", "5 apples, 20 oranges → [[4]] times as many oranges as apples, [[15]] more oranges"] },
  hard: { p: [["Each group gets 4 sheets of colored paper and 1 glue stick. With 25 groups, how many more sheets than glue sticks are there, and how many times as many?", "75 more, 4 times as many"], ["This year Mom is 40 and I am 10. In how many years will Mom be 3 times as old as I am?", "In 5 years (45 and 15)"]], make: "Find a situation where the difference changes but “how many times” stays the same, and write a problem." } },

{ m: [2], t: "Ratio", q: `How can we show 2 cups of syrup and 5 cups of water with a single sign?`, html: () => `
  <p class="def">We write the sign <b>:</b> between two numbers to compare them by division. This is called a <b>ratio</b>.</p>
  ${fig('u4-2')}
  <section><h3>The amount after ‘to’ is the base</h3>
  <table class="sense"><tr><td>${cmp("Syrup")} to ${l_(bas("Water"))}</td><td>${tape(2, 7)}</td><td class="big">${cmp(2)} : ${bas(5)}</td></tr>
  <tr><td>${cmp("Water")} to ${l_(bas("Syrup"))}</td><td>${tape(5, 7)}</td><td class="big">${cmp(5)} : ${bas(2)}</td></tr>
  <tr><td>${cmp("Syrup")} to ${l_(bas("all the drink"))}</td><td class="over">${tape(7, 7).replaceAll(CMP, BASE)}${tape(2, 7, { rest: 'none' })}</td><td class="big">${cmp(2)} : ${bas(7)}</td></tr></table></section>
  ${wrong("In our class of 20 students, 8 wear glasses. What is the ratio of students with glasses to students without glasses?", '8 : 20', '8 : 12', "The base is the students without glasses, not all 20 students. First find 20 − 8 = 12.")}
  ${tell("Why are 2 : 5 and 5 : 2 different ratios? Use the word ‘base’ in your answer.")}`,
  pen: "The number after : is the base", st: "The base is", ask: "Why are 2 : 5 and 5 : 2 different ratios? Use the word ‘base’ in your answer.", easy: { fill: ["2 cups of syrup and 5 cups of water as a ratio is [[2 : 5]].", "In 2 : 5, the base is [[5]].", "We read 2 : 5 as the ratio of [[2]] to [[5]]."], ex: "3 apples, 7 oranges → ratio of apples to oranges 3 : 7", todo: ["5 pencils, 8 pens → ratio of pencils to pens [[5 : 8]]", "5 pencils, 8 pens → ratio of pens to pencils [[8 : 5]]"] },
  hard: { p: [["A rectangle is 12 cm long and has a perimeter of 40 cm. Write the ratio of its length to its width.", "12 : 8 (width 8 cm)"], ["There are 4 more red beads than blue beads, and 20 beads in all. Write the ratio of blue beads to all beads.", "8 : 20 (12 red, 8 blue)"]], make: "Write a ratio problem where the base is not given and must be found first." } },

{ m: [3], t: 'Value of a ratio', q: "If we think of the base as 1, how much is the compared amount?", html: () => `
  <p class="def">The size of the compared amount when the base is 1 is called the <b>value of the ratio</b>. &nbsp; Value = ${l_(cmp("Compared amount"))} ÷ ${l_(bas("Base amount"))}</p>
  ${fig('u4-3')}
  <section><h3>From ratio to value</h3>
  <table class="conv"><tr><th>Ratio</th><td>${cmp(2)} : ${bas(5)}</td><td>${cmp(3)} : ${bas(4)}</td><td>${cmp(6)} : ${bas(5)}</td></tr>
  <tr><th>Fraction</th><td>${fr(2, 5, 'c')}</td><td>${fr(3, 4, 'c')}</td><td>${fr(6, 5, 'c')}</td></tr>
  <tr><th>Decimal</th><td>0.4</td><td>0.75</td><td>1.2</td></tr></table>
  <p class="note">If the compared amount is greater than the base, the value is greater than 1.</p></section>
  ${wrong("What is the value of the ratio of 3 to 5 as a fraction?", fr(5, 3), fr(3, 5), "Do not just put the bigger number on top. In ‘3 to 5’ the base is 5, and the base goes in the denominator.")}
  ${tell("2 : 5 and 4 : 10 have different numbers but the same value. Look at the picture and explain why.")}`,
  pen: "Where it ends = the value", st: "If the base is 1,", ask: "2 : 5 and 4 : 10 have different numbers but the same value. Look at the picture and explain why.", easy: { fill: ["In 2 : 5, the compared amount is [[2]] and the base is [[5]].", "As a fraction, the value is [[{2/5}]].", "As a decimal, 2 ÷ 5 is [[0.4]]."], ex: '3 : 4 → {3/4} → 0.75', todo: ['7 : 10 → [[{7/10}]] → [[0.7]]', '9 : 5 → [[{9/5}]] → [[1.8]]'] },
  hard: { p: [["The value of a ratio is 0.6 and the base is 25. What is the compared amount?", '15'], ["Find a ratio with a value of {3/4} whose two numbers add up to 35.", '15 : 20']], make: "Find two situations with different ratios but the same value, and write a problem about both." } },

{ m: [4, 5], t: "Where we use ratios", q: "How can we compare when both time and distance, or both area and population, are different?", html: () => `
  <div class="pair"><div>${fig('u4-4')}</div><section>${qrBox('u4-4', 1)}<h3>Speed</h3><p>The ratio of ${l_(cmp("Distance"))} to ${l_(bas("Time"))}.</p><p class="form">${fr("Distance", "Time", 'c')}</p><p>Make the time equal, 1 hour for both, and compare.</p></section></div>
  <div class="pair"><div>${fig('u4-5')}</div><section>${qrBox('u4-5', 1)}<h3>Population density</h3><p>The ratio of ${l_(cmp("Population"))} to ${l_(bas("Area"))}.</p><p class="form">${fr("Population", "Area", 'c')}</p><p>Make the area equal, 1 km² for both, and compare. One dot is 50 people.</p></section></div>
  ${wrong("Car A went 160 km in 2 hours, and Car B went 210 km in 3 hours. Which car is faster?", "Car B,<br>it went farther", "Car A, it went<br>farther in 1 hour", "When the times are different, we cannot compare by distance alone.")}
  ${tell("How are finding speed and finding population density alike? Explain.", 3)}`,
  st: "Both of them", ask: "How are finding speed and finding population density alike? Explain.", easy: { fill: ["For speed, the base is [[time]].", "Car A goes [[80]] km in 1 hour, and Car B goes [[70]] km in 1 hour.", "For population density, the base is [[area]]."], ex: "150 km in 2 hours → {150/2} = 75", todo: ["240 km in 3 hours → [[{240/3}]] = [[80]]", "3,000 people in 5 km² → [[{3,000/5}]] = [[600]]"] },
  hard: { p: [["A bike went 18 km in 1 hour 30 minutes. Find its speed as the distance it goes in 1 hour.", '12 (18 ÷ 1.5)'], ["Town A has 5,600 people in 8 km², and Town B has 7,800 people in 12 km². Which town is more crowded?", "Town A (700 > 650)"]], make: "Write a problem comparing how crowded two places are, where both the area and the number of people are different." } },

{ m: [6], t: "Percentage", q: "What gets easier if we make every base equal to 100?", html: () => `
  <p class="def">A ratio whose base is 100 is called a <b>percentage</b>. We write it with the sign <b>%</b> and read it as <b>percent</b>.</p>
  ${fig('u4-6')}
  <section><h3>Six you will meet often</h3><div class="six">${[[1, 100], [1, 10], [1, 5], [1, 4], [1, 2], [3, 4]].map(([a, b]) => `<div>${grid(a * 100 / b)}<p>${fr(a, b)}<span>${a / b}</span><b>${a * 100 / b}%</b></p></div>`).join('')}</div></section>
  ${wrong("What is 0.7 as a percentage?", "7%", "70%", "0.7 × 100 = 70. 7% means 7 out of 100 squares, which is 0.07.")}
  ${tell("Why are percentages useful for comparing the votes of two classes? Explain.")}`,
  pen: "How many out of 100?", st: "If we make the base 100,", ask: "Why are percentages useful for comparing the votes of two classes? Explain.", easy: { fill: ["A ratio with a base of [[100]] is called a percentage.", "75 out of 100 squares is [[75]]%.", "Multiply the value of a ratio by [[100]] to get a percentage."], ex: "{1/4} = {25/100} = 25%", todo: ["{3/5} = [[{60/100}]] = [[60]]%", "0.08 → 0.08 × 100 → [[8]]%"] },
  hard: { p: [["Someone got 22 of 25 questions right in math and 18 of 20 in English. Which subject has the higher percentage?", "English (88% < 90%)"], ["A ratio is 35%, and the compared amount is 14. What is the base amount?", '40']], make: "Write a problem that uses percentages to compare two things with different totals." } },

{ m: [7, 8], t: "Where we use percentages", q: "What do we think of as 100%? Find the base first.", html: () => `
  <div class="pair"><div>${fig('u4-7')}</div><section>${qrBox('u4-7', 1)}<h3>Discount rate</h3><p>The ratio of ${l_(cmp("Discount"))} to ${l_(bas("Original price"))}.</p><p class="form">${fr("Discount", "Original price", 'c')} × 100%</p><p>Here the sale price is 75%.</p></section></div>
  <div class="pair"><div>${fig('u4-8')}</div><section>${qrBox('u4-8', 1)}<h3>How salty is the water?</h3><p>The ratio of ${l_(cmp("Salt"))} to ${l_(bas("Salt water"))}.</p><p class="form">${fr("Salt", "Salt water", 'c')} × 100%</p><p>The salt water is the water and the salt together.</p></section></div>
  ${wrong("25 g of salt is dissolved in 100 g of water. What is the concentration in percent?", `${fr(25, 100)} × 100% = 25%`, `${fr(25, 125)} × 100% = 20%`, "The base is the 125 g of salt water, not the 100 g of water.")}
  ${tell("25 people voted, and one choice got 14 votes. Find its percentage of the votes, and write what you thought of as 100%.")}`,
  st: "The base is", ask: "25 people voted, and one choice got 14 votes. Find its percentage of the votes, and write what you thought of as 100%.", easy: { fill: ["For a discount rate, the base is the [[original price]].", "Take ₩5,000 off ₩20,000 and the discount rate is [[25]]%.", "Dissolve 40 g of salt in 160 g of water and you get [[200]] g of salt water."], ex: "₩10,000 → ₩8,000: {2,000/10,000} × 100% = 20%", todo: ["₩12,000 → ₩9,000: [[{3,000/12,000}]] × 100% = [[25]]%", "30 g of salt in 150 g of salt water: [[{30/150}]] × 100% = [[20]]%"] },
  hard: { p: [["A ₩30,000 shirt is 20% off, and then another 10% off that price. In all, what percent off the original price is it?", "28% (₩21,600)"], ["50 g of water is added to 200 g of salt water with a concentration of 10%. What is the new concentration?", "8% (20 g of salt, 250 g of salt water)"]], make: "Make up two stores where one has the bigger discount but the lower discount rate, and write a problem." } },

],
last: () => `
  <section class="sum"><h3>One size, four ways to say it</h3><div class="sumbar">${tape(3, 4, { rest: BASE_L })}</div>
  <div class="four"><p><b>${cmp(3)} : ${bas(4)}</b>Ratio</p><p><b>${fr(3, 4, 'c')}</b>Fraction</p><p><b>0.75</b>Decimal</p><p><b>75%</b>Percentage</p></div></section>
  <section class="make"><h3>Write a problem</h3><p>Find something at school or at home that can be written as a ratio, and write a problem about it.</p>
  <div class="mk"><div class="mkgrid">${grid(-1)}<p>Shade it to match</p></div><dl><dt>Situation</dt><dd class="tall"></dd><dt class="bas">Base amount</dt><dd></dd><dt class="cmp">Compared amount</dt><dd></dd><dt>Ratio</dt><dd></dd><dt>Value</dt><dd></dd><dt>Percentage</dt><dd></dd></dl></div></section>
  <section class="tell"><h3>Explain to a friend</h3><p>Solve a friend’s problem and explain what you used as the base. Your friend writes down what to improve.</p>${lines(4)}</section>`,
});

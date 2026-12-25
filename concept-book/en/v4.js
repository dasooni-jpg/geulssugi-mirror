/* 6-2 4단원 비례식과 비례배분 */
{
const YEL = '#e8a33a';
const ratio = (v) => v.includes('/') ? { n: +v.split('/')[0], d: +v.split('/')[1], fn: INK, fd: INK } : v;
unit({
sem: 2, n: 4, t: "Proportions and Sharing", sub: "Equal ratios can be joined",
pal: { a: '#c2334f', at: '#a82441', b: '#2c6472', al: '#f9dee3', bl: '#dbe9ec', deep: '#8c1f3f', on: '#fff' },
art: () => { let o = ''; [[180, '#a93352'], [138, '#f08a7a'], [96, '#ffd9a0'], [54, '#8c1f3f']].forEach(([w, f]) => { o += R(16, 297 - w * .82 - 6, w, w * .82, f); }); return o + `<path d="M16 291L212 130" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 6"/>`; },
motions: [
{
  title: "Properties of ratios", sub: "Make flags of the same shape", steps: 4, base: { a: 3, b: 2, m: 3 },
  set: [{ k: 'a', name: "Width (first term)", unit: '', min: 1, max: 6, step: 1 }, { k: 'b', name: "Height (second term)", unit: '', min: 1, max: 6, step: 1 }, { k: 'm', name: "Multiply by", unit: '', min: 2, max: 4, step: 1 }],
  say: (p) => [`This flag has width to height ${p.a} : ${p.b}. ${i_(p.a)} is the first term and ${i_(p.b)} is the second term.`, `Multiply both terms by ${eul(p.m)} to get ${p.a * p.m} : ${p.b * p.m}.`, "It is bigger, but the diagonals still lie on one line. The value of the ratio is the same.", `Going back, divide both terms of ${p.a * p.m} : ${p.b * p.m} by ${ro(p.m)} to get ${p.a} : ${p.b} again.`],
  ask: ["What happens to the diagonal if only the width grows?", "Does the shape stay the same if we add the same number to both?", "Why must we not multiply by 0?"],
  draw(s, p) {
    const { a, b, m } = p, u = Math.min(380 / (a * m), 340 / (b * m)), x0 = 40, y0 = 398, g = 1 + (m - 1) * k(s, 1, 1.8), back = k(s, 3, 3.6); let o = '';
    const flag = (q, f, st, op) => R(x0, y0 - b * q * u, a * q * u, b * q * u, f, { s: st, sw: 3, o: op });
    o += flag(g, CMP_L, CMP, 1); for (let i = Math.floor(g); i > 1; i--) if (i < g) o += flag(i, 'none', CMP, .5);
    let n = ''; for (let i = 1; i < a * g; i++) n += L(x0 + i * u, y0, x0 + i * u, y0 - b * g * u, '#fff', 1.6); for (let i = 1; i < b * g; i++) n += L(x0, y0 - i * u, x0 + a * g * u, y0 - i * u, '#fff', 1.6);
    o += n + flag(1, CMP, INK, 1) + flag(g, 'none', INK, 1) + G(k(s, 2, 2.5), L(x0, y0, x0 + a * m * u, y0 - b * m * u, BASE, 5));
    o += T(x0 + a * g * u / 2, y0 + 36, Math.round(a * g), { z: 30, w: 800, f: CMP }) + T(x0 + a * g * u + 24, y0 - b * g * u / 2 + 10, Math.round(b * g), { z: 30, w: 800, f: BASE });
    const X = 624, two = (y, l, r, z) => T(X - 66, y, l, { z, w: 800, f: CMP }) + T(X, y - 3, ':', { z, w: 800 }) + T(X + 66, y, r, { z, w: 800, f: BASE }), arr = (x, y, d, f) => `<path d="M${x} ${d > 0 ? y : y + 62}v${62 * d}m-9 ${-10 * d}l9 ${10 * d} 9 ${-10 * d}" fill="none" stroke="${f}" stroke-width="3.5"/>`;
    o += T(X - 66, 54, "First", { z: 26, f: SUB }) + T(X + 66, 54, "Second", { z: 26, f: SUB }) + two(118, a, b, 60);
    o += G(k(s, 1, 1.5) * (1 - back), arr(X - 66, 142, 1, CMP), arr(X + 66, 142, 1, BASE), T(X, 184, `× ${m}`, { z: 32, w: 800 })) + G(back, arr(X - 66, 142, -1, CMP), arr(X + 66, 142, -1, BASE), T(X, 184, `÷ ${m}`, { z: 32, w: 800 }));
    return o + G(k(s, 1.5, 1.9), two(268, a * m, b * m, 60)) + G(k(s, 2.2, 2.6), L(480, 302, 776, 302, RULE), T(X, 338, "Value", { z: 26, f: SUB }), row(X, 390, 42, [{ n: a, d: b }, '=', { n: a * m, d: b * m }], { a: 'middle' }));
  },
},
{
  title: "Simplest whole-number ratio", sub: "Same length, different counting unit", steps: 4, base: { q: '0.6 : 0.8' },
  set: [{ k: 'q', name: "Ratio", unit: '', list: ['0.6 : 0.8', '1/2 : 2/3', '12 : 18', '1.2 : 0.9', '0.5 : 2/5'] }],
  say: (p) => { const [M, A, B, g] = simple(p.q); return [`Let’s write ${/\//.test(p.q) ? "this ratio" : p.q} as the simplest whole-number ratio.`, M > 1 ? `Multiply both terms by ${eul(M)} to make whole numbers: ${A} : ${B}.` : "Both numbers are already whole numbers.", g > 1 ? `Divide both by ${ro(g)}, the greatest common factor of ${wa(A)} and ${B}.` : `The only number that divides both ${wa(A)} and ${eul(B)} is 1.`, `The simplest whole-number ratio is ${A / g} : ${B / g}.`]; },
  ask: ["Why do the bars stay the same length?", "Could we multiply by 20 instead of 10?", "How do we know it cannot be made any simpler?"],
  draw(s, p) {
    const [M, A, B, g] = simple(p.q), [q1, q2] = p.q.split(' : ').map(ratio), x0 = 40, w = 440, S = w / Math.max(A, B), t = k(s, 1, 1.7), u = k(s, 2, 2.7), m = M > 1; let o = '';
    [[A, 76, CMP], [B, 210, BASE]].forEach(([n, y, f]) => { o += R(x0, y, n * S, 78, f); for (let i = 1; i < n; i++) { const big = i % g === 0; o += L(x0 + i * S, y, x0 + i * S, y + 78 * (m ? t : 1), '#fff', big ? mix(2.5, g > 1 ? 6 : 2.5, u) : mix(2.5, .8, u)); } });
    for (const [n, y] of [[A, 76], [B, 210]]) for (let i = 0; i < n / g; i++) o += G(k(s, 2.5, 2.9), T(x0 + (i + .5) * g * S, y + 50, i + 1, { z: Math.min(30, g * S * .5), w: 800, f: '#fff' }));
    o += T(x0, 58, "First", { a: 'start', z: 26, w: 700, f: CMP }) + T(x0, 324, "Second", { a: 'start', z: 26, w: 700, f: BASE });
    const X = 648, line = (y, l, r, z, f) => row(X - 60, y, z, [typeof l === 'object' ? { ...l, fn: f || INK, fd: f || INK } : { t: l, f: CMP, w: 800 }], { a: 'middle' }) + T(X, y + z * .32, ':', { z, w: 800 }) + row(X + 60, y, z, [typeof r === 'object' ? { ...r, fn: f || INK, fd: f || INK } : { t: r, f: BASE, w: 800 }], { a: 'middle' });
    const dn = (y, t2) => `<path d="M${X} ${y}v34m-8-9l8 9 8-9" fill="none" stroke="${INK}" stroke-width="3"/>` + T(X + 24, y + 28, t2, { a: 'start', z: 27, w: 700 });
    o += line(70, q1, q2, 46) + (m ? G(k(s, 1, 1.4), dn(116, `× ${M}`)) + G(k(s, 1.4, 1.8), line(188, A, B, 46)) : '');
    o += G(k(s, 2, 2.4), g > 1 ? dn(m ? 226 : 116, `÷ ${g}`) : '') + G(k(s, 3, 3.5), L(520, 290, 776, 290, RULE), T(X, 330, "Simplest ratio", { z: 26, f: SUB }), line(384, A / g, B / g, 60));
    return o;
  },
},
{
  title: "Proportions", sub: "Compare two ratios on a balance", steps: 4, base: { a: 2, b: 3, c: 4, d: 6 },
  set: [['a', "First term of the left ratio"], ['b', "Second term of the left ratio"], ['c', "First term of the right ratio"], ['d', "Second term of the right ratio"]].map(([k, name]) => ({ k, name, unit: '', min: 1, max: 12, step: 1 })),
  say: (p) => { const e = p.a * p.d === p.b * p.c; return [`Here are two ratios, ${p.a} : ${wa(p.b)} and ${p.c} : ${i_(p.d)}.`, `Their values are ${wa(p.a)}/${p.b} and ${p.c}/${p.d}.`, e ? "The values are equal, so the balance is level. We can join the ratios with =." : "The values are different, so the balance tips. We cannot join the ratios with =.", e ? `The outer numbers ${wa(p.a)} and ${eun(p.d)} are the extremes. The inner numbers ${wa(p.b)} and ${eun(p.c)} are the means.` : "These two ratios do not make a proportion."]; },
  ask: ["The numbers are different. Why can we still write =?", "What happens to the balance if we change only the last number?", "Is there another way to check a proportion?"],
  draw(s, p) {
    const { a, b, c, d } = p, e = a * d === b * c, x = a / b, y = c / d, tilt = e ? 0 : Math.max(-.16, Math.min(.16, (y - x) * .5 || 0)), sure = e ? 0 : Math.sign(tilt) * Math.max(.05, Math.abs(tilt)), t = k(s, 2, 2.7), wob = s > 2 && s < 3 ? Math.sin((s - 2) * 14) * .035 * (3 - s) : 0, th = sure * t + wob, cx = 400, cy = 66, arm = 220; let o = '';
    o += `<path d="M${cx} ${cy}V262M${cx - 74} 266h148" stroke="${INK}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
    [[-1, a, b, CMP], [1, c, d, BASE]].forEach(([q, n, m, f]) => { const ex = cx + q * arm * Math.cos(th), ey = cy + q * arm * Math.sin(th); o += L(cx, cy, ex, ey, INK, 8) + L(ex, ey, ex - 74, ey + 100, SUB, 2) + L(ex, ey, ex + 74, ey + 100, SUB, 2) + `<path d="M${(ex - 88).toFixed(1)} ${(ey + 100).toFixed(1)}h176q-14 34-52 34h-72q-38 0-52-34z" fill="${f}"/>` + T(ex, ey + 92, `${n} : ${m}`, { z: 38, w: 800 }) + G(k(s, 1, 1.5), row(ex + q * 122, ey + 66, 36, [{ n, d: m, fn: f, fd: INK }], { a: 'middle' })); });
    o += `<circle cx="${cx}" cy="${cy}" r="13" fill="${e || s < 2.6 ? INK : CMP}"/>`;
    const Y = 384; if (e) { const X = [220, 330, 470, 580], v = [a, b, c, d], z = 56; o += G(k(s, 2.4, 2.9), T(275, Y - 3, ':', { z, w: 800 }), T(525, Y - 3, ':', { z, w: 800 }), T(400, Y - 1, '=', { z, w: 700 }), v.map((n, i) => T(X[i], Y, n, { z, w: 800, f: s < 3 ? (i < 2 ? CMP : BASE) : i % 3 ? BASE : CMP })).join('')); o += G(k(s, 3, 3.5), `<path d="M220 ${Y - 52}v-22H580v22" fill="none" stroke="${CMP}" stroke-width="3.5"/><path d="M330 ${Y + 14}v18H470v-18" fill="none" stroke="${BASE}" stroke-width="3.5"/>`, T(650, Y - 62, "Extremes", { z: 28, w: 800, f: CMP }), T(650, Y + 40, "Means", { z: 28, w: 800, f: BASE })); }
    else o += G(k(s, 2.5, 2.9), row(400, Y - 20, 46, [{ n: a, d: b, fn: CMP, fd: INK }, { t: x > y ? '>' : '<', w: 700 }, { n: c, d, fn: BASE, fd: INK }], { a: 'middle' }), T(400, Y + 56, "Not a proportion", { z: 28, w: 700, f: SUB }));
    return o;
  },
},
{
  title: "The property of proportions", sub: "Product of extremes and product of means", steps: 4, base: { a: 2, b: 3, m: 2 },
  set: [{ k: 'a', name: "First term of the left ratio", unit: '', min: 1, max: 5, step: 1 }, { k: 'b', name: "Second term of the left ratio", unit: '', min: 1, max: 5, step: 1 }, { k: 'm', name: "Multiply by", unit: '', min: 2, max: 4, step: 1 }],
  say: (p) => { const c = p.a * p.m, d = p.b * p.m; return [`Here is the proportion ${p.a} : ${p.b} = ${c} : ${d}.`, `The product of the extremes is ${p.a} × ${d} = ${p.a * d}. Let’s lay out that many squares.`, `Move the same squares to make the product of the means, ${p.b} × ${eul(c)}.`, `The product of the extremes and the product of the means are both ${ro(p.a * d)}.`]; },
  ask: ["Why are no squares left over or missing after the move?", "How can we use this when one number is unknown?", "What about the two products if it is not a proportion?"],
  draw(s, p) {
    const { a, b, m } = p, c = a * m, d = b * m, N = a * d, z = Math.min(46, 330 / Math.max(c, d), 176 / Math.max(a, b)), Y = 236, on1 = k(s, 1, 1.4), t = (i) => k(s, 2 + i / N * .5, 2.4 + i / N * .5); let o = '';
    const X = [240, 340, 460, 560], v = [a, b, c, d], zz = 50; o += T(290, 68, ':', { z: zz, w: 800 }) + T(510, 68, ':', { z: zz, w: 800 }) + T(400, 70, '=', { z: zz, w: 700 }) + v.map((n, i) => T(X[i], 70, n, { z: zz, w: 800, f: i % 3 ? BASE : CMP })).join('');
    o += G(on1, `<path d="M240 24v-12H560v12" fill="none" stroke="${CMP}" stroke-width="3.5"/>`) + G(k(s, 2, 2.4), `<path d="M340 82v14H460v-14" fill="none" stroke="${BASE}" stroke-width="3.5"/>`);
    const L0 = 205 - d * z / 2, R0 = 595 - c * z / 2, ty = Y - a * z / 2, by = Y - b * z / 2; let cells = '';
    for (let i = 0; i < N; i++) { const q = t(i), x1 = L0 + i % d * z, y1 = ty + Math.floor(i / d) * z, x2 = R0 + i % c * z, y2 = by + Math.floor(i / c) * z; if (q > .01) o += G(on1, R(x1, y1, z, z, CMP_L, { s: '#fff', sw: 2 })); cells += R(mix(x1, x2, q), mix(y1, y2, q) - Math.sin(q * Math.PI) * 26, z, z, q > .5 ? BASE : CMP, { s: '#fff', sw: 2 }); }
    o += G(on1, cells) + G(k(s, 1.4, 1.8), T(205, 372, `${a} × ${d} = ${N}`, { z: 34, w: 800, f: CMP })) + G(k(s, 2.7, 3), T(595, 372, `${b} × ${c} = ${N}`, { z: 34, w: 800, f: BASE }));
    return o + G(k(s, 3, 3.5), T(400, 252, '=', { z: 52, w: 700 }), T(205, 418, "Product of extremes", { z: 26, f: SUB }), T(595, 418, "Product of means", { z: 26, f: SUB }));
  },
},
{
  title: "Sharing in a ratio", sub: "Split the whole in a given ratio", steps: 4, base: { a: 3, b: 2, m: 4 },
  set: [{ k: 'a', name: "First part", unit: '', min: 1, max: 5, step: 1 }, { k: 'b', name: "Second part", unit: '', min: 1, max: 5, step: 1 }, { k: 'm', name: "Marbles in one box", unit: "", min: 1, max: 6, step: 1 }],
  say: (p) => { const n = p.a + p.b, N = n * p.m; return [`We want to share ${N} marbles in the ratio ${p.a} : ${ro(p.b)}.`, `${p.a} + ${p.b} = ${n}, so make ${n} equal boxes. Each box has ${n_(p.m, 'marble', 'marbles')}.`, `One person gets ${n_(p.a, 'box', 'boxes')} and the other gets ${n_(p.b, 'box', 'boxes')}.`, `The shares are ${p.a * p.m} and ${p.b * p.m}. Together they make the ${N} marbles we started with.`]; },
  ask: ["Why do we add the two numbers of the ratio?", "What should the two shares add up to?", "If there are twice as many marbles, what happens to the shares?"],
  draw(s, p) {
    const { a, b, m } = p, n = a + b, N = n * m, x0 = 40, w = 720, y = 78, h = 112, t = k(s, 1, 1.7), u = k(s, 2, 2.5), sp = 26 * u, cw = (w - 26) / n, c0 = w / n, r = Math.min(13, c0 / 7); let o = '';
    for (let i = 0; i < n; i++) { const f = i < a ? CMP : BASE, W1 = mix(c0, cw, u), x = x0 + i * W1 + (i >= a ? sp : 0); o += R(x, y, W1, h, u > .4 ? (i < a ? CMP_L : BASE_L) : '#fff', { s: u > .4 ? '#fff' : 'none', sw: 3 }) + G(t * (1 - u), i ? L(x, y, x, y + h * t, SUB, 2.5, '7 6') : '');
      const col = Math.ceil(m / 2), all = x0 + 0; for (let j = 0; j < m; j++) { const idx = i * m + j, C = Math.ceil(N / 3), lx = all + 24 + (idx % C) * Math.min(30, (w - 48) / Math.max(1, C - 1)), ly = y + 24 + Math.floor(idx / C) * 32, tx = x + W1 / 2 + (j % 2 - (m === 1 || (m % 2 && j === m - 1) ? 0 : .5)) * r * 2.6, ty = y + h / 2 + (Math.floor(j / 2) - (col - 1) / 2) * r * 2.5; o += `<circle cx="${mix(lx, tx, t).toFixed(1)}" cy="${mix(ly, ty, t).toFixed(1)}" r="${mix(Math.min(12, r + 2), r, t).toFixed(1)}" fill="${u > .4 ? f : YEL}"/>`; } }
    const X1 = x0, X2 = x0 + a * cw, X3 = X2 + 26, X4 = x0 + w; o += G(1 - u, R(x0, y, w, h, 'none', { s: INK, sw: 3.5 })) + G(u, R(X1, y, X2 - X1, h, 'none', { s: CMP, sw: 4 }), R(X3, y, X4 - X3, h, 'none', { s: BASE, sw: 4 }));
    o += G(1 - u, brace(x0, x0 + w, y - 16), T(400, y - 30, `${N}`, { z: 32, w: 800 })) + G(u, T((X1 + X2) / 2, y - 20, a, { z: 38, w: 800, f: CMP }), T((X3 + X4) / 2, y - 20, b, { z: 38, w: 800, f: BASE }), T(X2 + 13, y - 24, ':', { z: 38, w: 800 }));
    o += G(k(s, 1.5, 1.9), T(400, 232, `${N} ÷ ${n} = ${m}`, { z: 30, f: SUB, w: 700 }));
    return o + G(k(s, 3, 3.4), L(22, 256, 778, 256, RULE), row(400, 310, 38, [`${N} ×`, { n: a, d: `${a}+${b}`, fn: CMP, fd: INK }, '=', `${N} ×`, { n: a, d: n, fn: CMP, fd: INK }, '=', { t: `${a * m}`, f: CMP, w: 800, z: 44 }], { a: 'middle' })) + G(k(s, 3.3, 3.7), row(400, 400, 38, [`${N} ×`, { n: b, d: `${a}+${b}`, fn: BASE, fd: INK }, '=', `${N} ×`, { n: b, d: n, fn: BASE, fd: INK }, '=', { t: `${b * m}`, f: BASE, w: 800, z: 44 }], { a: 'middle' }));
  },
},
],
pages: [
{ m: [1], t: "Properties of ratios", q: "How can we change the size of a flag and keep its shape?", pen: "The same to both numbers!",
  def: "In a ratio, the first number is the **first term** and the second is the **second term**. Multiply or divide both terms by the same number other than 0, and the value stays the same.",
  sec: () => two(["Multiply by the same number", '<span class="calc">3 : 2 → 6 : 4 → 9 : 6</span>'], ["Divide by the same number", '<span class="calc">12 : 18 → 6 : 9 → 2 : 3</span>']),
  wrong: ["Which ratio has the same value as 2 : 3?", "5 : 6 (add 3)", "6 : 9 (multiply by 3)", "Adding the same number changes the value. {2/3} and {5/6} are not equal."],
  tell: "Explain why we must not multiply both terms by 0.", st: "If we multiply by 0,",
  easy: { fill: ["In 2 : 3, the first term is [[2]] and the second term is [[3]].", "Multiplying both terms by the same number other than 0 keeps the [[value]] of the ratio the same.", "Multiply both terms of 2 : 3 by 3 to get [[6 : 9]]."], ex: "Multiply both terms of 4 : 5 by 2: 8 : 10", todo: ["Multiply both terms of 3 : 7 by 4: [[12 : 28]]", "Divide both terms of 20 : 12 by 4: [[5 : 3]]"] },
  hard: { p: [["A photo has width to height 3 : 2. It is enlarged so that the width is 24 cm. How many centimeters must the height be to keep the shape?", '16 cm'], ["The two terms of a ratio add up to 40, and its value is {3/5}. Find the ratio.", '15 : 25']], make: "Write a problem about finding ratios with the same value but different numbers." } },
{ m: [2], t: "Simplest whole-number ratios", q: "Can we write 0.6 : 0.8 in a way that is easier to read?", pen: "Whole numbers, then simplify",
  def: "Multiply decimals by **10 or 100**, multiply fractions by **a common multiple of the denominators**, and divide whole numbers by **a common factor**.",
  sec: () => box("What to do for each ratio", tb([["Ratio", '0.6 : 0.8', '{1/2} : {2/3}', '12 : 18'], ["What to do", '× 10, ÷ 2', '× 6', '÷ 6'], ["Simplest", '3 : 4', '3 : 4', '2 : 3']])),
  wrong: ["What is {1/2} : {1/3} as a simple whole-number ratio?", '2 : 3', '3 : 2', "Using the denominators as they are turns the order around. {1/2} is greater than {1/3}, so the first term must be greater."],
  tell: "Explain why we may multiply both terms of 0.6 : 0.8 by 10.", st: "If both terms are multiplied by the same number,",
  easy: { fill: ["Multiply both terms of 0.6 : 0.8 by 10 to get [[6 : 8]].", "Divide by [[2]], the greatest common factor of 6 and 8, to get [[3 : 4]].", "For a ratio of fractions, multiply by a [[common multiple]] of the denominators."], ex: '0.9 : 1.5 → 9 : 15 → 3 : 5', todo: ['{3/4} : {5/8} → [[6]] : [[5]]', '24 : 36 → [[2]] : [[3]]'] },
  hard: { p: [["A red robot takes 4 hours and a blue robot takes 6 hours to finish the same job. Write the ratio of the work they do in 1 hour as the simplest whole-number ratio.", '3 : 2 ({1/4} : {1/6})'], ["Write 0.5 : {2/5} as the simplest whole-number ratio. Do it two ways: with decimals and with fractions.", '5 : 4']], make: "Write a problem about simplifying a ratio that has both a decimal and a fraction." } },
{ m: [3], t: "Proportions", q: "Which two ratios can be joined with = ?", pen: "Level when the values match!",
  def: "An equation that joins two equal ratios with **=** is called a **proportion**.",
  sec: () => two(["Extremes and means", "In 2 : 3 = 4 : 6, the outer numbers 2 and 6 are the extremes, and the inner numbers 3 and 4 are the means."], ["Checking a proportion", "Compare the values of the two ratios. {2/3} = {4/6}, so it is a proportion."]),
  wrong: ["Which ratio makes a proportion with 3 : 5?", '5 : 3', '6 : 10', "The same numbers in a different order have a different value. {3/5} and {6/10} are equal."],
  tell: "Explain why 2 : 3 and 6 : 8 do not make a proportion.", st: "The value of 2 : 3 is",
  easy: { fill: ["An equation that joins two equal ratios with = is called a [[proportion]].", "In 2 : 3 = 4 : 6, the extremes are [[2, 6]] and the means are [[3, 4]]."], ex: "1 : 4 and 3 : 12 → 1 : 4 = 3 : 12", todo: ["5 : 2 and 10 : 4 → 5 : 2 = [[10 : 4]]", '3 : 4 = [[9]] : 12'] },
  hard: { p: [["Choose four of the number cards 2, 3, 4, 6 and 8 at a time, and make two proportions.", "Example: 2 : 3 = 4 : 6, 3 : 4 = 6 : 8"], ["Write every proportion whose extremes are 3 and 10 and whose means are 5 and 6.", ['3 : 5 = 6 : 10', '3 : 6 = 5 : 10', '10 : 5 = 6 : 3', '10 : 6 = 5 : 3']]], make: "Write a problem that mixes pairs that make a proportion with pairs that do not." } },
{ m: [4], t: "The property of proportions", q: "How are the product of the extremes and the product of the means related?", pen: "Outer times outer, inner times inner",
  def: "In a proportion, the **product of the extremes** equals the **product of the means**.",
  sec: () => two(["Finding an unknown number", "2 : 3 = 4 : □<br>2 × □ = 3 × 4, so □ = 6"], ["Solving real-life problems", "3 loaves need 5 cups of milk. What about 12 loaves?<br>3 : 5 = 12 : □, so □ = 20"]),
  wrong: ["A train goes 8 km in 5 minutes. If it goes □ km in 20 minutes, which is right?", '5 : 8 = □ : 20', '5 : 8 = 20 : □', "If the first ratio is time : distance, the second must be time : distance too."],
  tell: "Check that the two products are equal in 2 : 3 = 4 : 6, and write how you know.", st: "The product of the extremes is",
  easy: { fill: ["In 2 : 3 = 4 : 6, the product of the extremes is 2 × [[6]] = [[12]].", "The product of the means is 3 × [[4]] = [[12]].", "In a proportion, the product of the extremes and the product of the means are [[equal]]."], ex: '3 : 4 = 9 : □ → 3 × □ = 36 → □ = 12', todo: ['5 : 2 = 15 : □ → 5 × □ = [[30]] → □ = [[6]]', '7 : 9 = □ : 54 → 9 × □ = [[378]] → □ = [[42]]'] },
  hard: { p: [["While a big gear turns 4 times, a small gear turns 7 times. How many times does the big gear turn while the small gear turns 35 times?", "20 times"], ["On a map, 3 cm stands for 1.5 km. Two places are 8 cm apart on the map. How many hours does it take to walk between them at 4 km per hour?", "1 hour (the real distance is 4 km)"]], make: "Write a real-life problem that can be solved with a proportion." } },
{ m: [5], t: "Sharing in a ratio", q: "If we share 20 marbles in the ratio 3 : 2, how many does each person get?", pen: "3 boxes and 2 boxes, 5 in all!",
  def: "Splitting a whole in a given ratio is called **sharing in a ratio**.",
  sec: () => box("Sharing 20 in the ratio 3 : 2", `<div class="two"><p class="calc">20 × {3/3+2} = 20 × {3/5} = 12</p><p class="calc">20 × {2/3+2} = 20 × {2/5} = 8</p></div>`),
  wrong: ["20 marbles are shared in the ratio 3 : 2. How many does the first person get?", "20 × {3/2} = 30", "20 × {3/5} = 12", "A share cannot be greater than the whole. The denominator is 3 + 2 = 5."],
  tell: "Explain how to check that you shared correctly.", st: "If we add the two shares,",
  easy: { fill: ["Sharing in the ratio 3 : 2 makes 3 + 2 = [[5]] boxes in all.", "With 20 marbles, each box has 20 ÷ 5 = [[4]] marbles.", "The shares are [[12]] and [[8]]."], ex: "15 in the ratio 1 : 2 → 15 × {1/3} = 5, 15 × {2/3} = 10", todo: ["28 in the ratio 3 : 4 → 28 × {3/7} = [[12]], 28 × [[{4/7}]] = [[16]]", "₩5,000 in the ratio 1 : 4 → ₩[[1,000]], ₩[[4,000]]"] },
  hard: { p: [["A rectangle has a perimeter of 60 cm, and its width to height is 3 : 2. What is its area in cm²?", "216 cm² (width 18 cm, height 12 cm)"], ["A number is split in the ratio 5 : 3, and the larger share is 14 more than the smaller. What is the number?", '56']], make: "Write a problem about sharing in a ratio where you must add the two numbers of the ratio." } },
],
sum: [["Properties of ratios", '2 : 3 → 6 : 9'], ["Proportions", '2 : 3 = 4 : 6'], ["Extremes = means", '2 × 6 = 3 × 4'], ["Sharing in a ratio", '20 × {3/5}']],
});
// [곱할 수, 자연수로 바꾼 두 항, 최대공약수]
function simple(q) { const v = q.split(' : ').map((t) => { if (t.includes('/')) return t.split('/').map(Number); const f = (t.split('.')[1] || '').length; return [Math.round(t * 10 ** f), 10 ** f]; }), dec10 = v.map(([n, d]) => { const g = /^1(0+)$/.test(d) ? 1 : gcd(n, d); return [n / g, d / g]; }), M = lcm(dec10[0][1], dec10[1][1]), A = dec10[0][0] * M / dec10[0][1], B = dec10[1][0] * M / dec10[1][1]; return [M, A, B, gcd(A, B)]; }
}

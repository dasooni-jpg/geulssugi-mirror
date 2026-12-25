/* 6-1 3단원 소수의 나눗셈 */
{
// 세로셈 계산: 자리마다 몫, 곱, 나머지
function longDiv(a, n) {
  const [w, f = ''] = a.split('.'), D = [...(w + (f + '00').slice(0, 2))].map(Number), r = []; let rem = 0;
  D.forEach((d) => { const cur = rem * 10 + d, q = Math.floor(cur / n); r.push({ cur, q, pr: q * n, rem: rem = cur - q * n }); });
  return { D, r, zero: 2 - f.length, q: Number((Number(a) / n).toFixed(2)) };
}
function ladder(s, a, n, x0, at, o = {}) {
  const { D, r, zero } = longDiv(a, n), c = 52, z = 42, X = (i) => x0 + 62 + i * c + (i ? 16 : 0); let g = '', y = 158;
  g += T(x0, 108, n, { z, w: 700 }) + `<path d="M${x0 + 22} 70q16 26 0 52" fill="none" stroke="${INK}" stroke-width="3"/>` + L(x0 + 24, 70, X(2) + 32, 70, INK, 3);
  D.forEach((d, i) => { const ad = i > 2 - zero; g += G(ad ? k(s, at(i) - .1, at(i) + .2) : 1, T(X(i), 108, d, { z, w: 700, f: ad ? CMP : INK })); });
  const pt = (y1) => `<circle cx="${(X(0) + X(1)) / 2}" cy="${y1}" r="5.5" fill="${CMP}"/>`;
  if (zero < 2) g += pt(104); else g += G(k(s, at(1) - .1, at(1) + .2), pt(104));
  g += G(k(s, at(1) - .1, at(1) + .2), pt(54));
  let top = true;   // 아직 나누어지는 수 줄에서 나누는 중인지
  r.forEach((q, i) => {
    const t = k(s, at(i) + .15, at(i) + .45), t2 = k(s, at(i) + .4, at(i) + .7), more = i < 2;
    const bring = (y1) => { if (more) g += G(k(s, at(i + 1) - .05, at(i + 1) + .2), T(X(i + 1), y1, D[i + 1], { z, w: 600, f: i + 1 > 2 - zero ? CMP : INK })); };
    g += G(t, T(X(i), 58, q.q, { z, w: 800, f: BASE }));
    if (!q.q) { if (!top) bring(y - 52); return; }
    const two = q.pr > 9; top = false;
    g += G(t2, two ? T(X(i - 1), y, Math.floor(q.pr / 10), { z, f: BASE }) : '', T(X(i), y, q.pr % 10, { z, f: BASE }), L(X(two ? i - 1 : i) - 20, y + 9, X(i) + 20, y + 9, INK, 2.5));
    y += 52;
    if (q.rem || !more) g += G(k(s, at(i) + .65, at(i) + .92), T(X(i), y, q.rem, { z, w: 600 }));
    bring(y); y += 52;
  });
  return g;
}
unit({
n: 3, t: "Dividing Decimals", sub: "Trade ones for tenths and tenths for hundredths",
pal: { a: '#c96a00', at: '#a65400', b: '#29508f', al: '#fdebc8', bl: '#dfe8f6', deep: '#f5b52c', on: '#1b2230' },
art: () => { let o = ''; const sq = (x, y, s, n, c) => { o += `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${c}"/>`; for (let i = 1; i < n; i++) o += `<path d="M${x + i * s / n} ${y}v${s}M${x} ${y + i * s / n}h${s}" stroke="#f5b52c" stroke-width=".9"/>`; }; sq(12, 168, 116, 10, '#1b2230'); for (let i = 0; i < 4; i++) { o += `<rect x="${138 + i * 16}" y="168" width="12" height="116" fill="#c65312"/>`; for (let j = 1; j < 10; j++) o += `<path d="M${138 + i * 16} ${168 + j * 11.6}h12" stroke="#f5b52c" stroke-width=".9"/>`; } return o; },
motions: [
{
  title: "Using whole number division", sub: "When the dividend is 1/10 as large, so is the quotient", steps: 4, base: { q: 132, n: 3 },
  set: [{ k: 'q', name: "Whole number quotient", unit: '', list: [112, 121, 132, 213, 231, 312] }, { k: 'n', name: "Divisor", unit: '', min: 2, max: 4, step: 1 }],
  say: (p) => { const a = p.q * p.n; return [`${a} divided by ${p.n} is ${p.q}.`, `The dividend became 1/10 as large. Now it is ${a / 10}.`.replace(/(\d)이 되/, (_, d) => d + (hasEnd(d) ? "" : "")), `The divisor stays the same, so the quotient is also 1/10 as large. It is ${p.q / 10}.`, `If the dividend is 1/100 as large, the quotient is ${p.q / 100}.`]; },
  ask: ["When the decimal point of the dividend moves, what happens to the decimal point of the quotient?", "Why did we keep the divisor the same?", "Can you find the dividend if you only know the quotient?"],
  draw(s, p) {
    const a = p.q * p.n, rows = [[a, p.q], [a / 10, p.q / 10], [a / 100, p.q / 100]], A = [[0, 0], [1, 2], [3, 3.35]], y = (i) => 82 + i * 128; let o = '';
    rows.forEach(([d, q], i) => { const f = i ? CMP : INK; o += G(k(s, A[i][0], A[i][0] + .4), T(290, y(i) + 20, d, { a: 'end', z: 52, w: 800, f }), T(368, y(i) + 20, `÷ ${p.n}`, { z: 48, w: 600 }), T(456, y(i) + 20, '=', { z: 50, w: 600 })) + G(k(s, A[i][1], A[i][1] + .4), T(622, y(i) + 20, q, { a: 'end', z: 52, w: 800, f: i ? BASE : INK })); });
    const arc = (x, d, i, c, t, lab) => G(t, `<path d="M${x} ${y(i) + 6}q${d * 42} 58 0 ${112}" fill="none" stroke="${c}" stroke-width="3.5"/><path d="M${x + d * 14} ${y(i) + 102}l${-d * 14} 16l${d * 21} 2" fill="none" stroke="${c}" stroke-width="3.5"/>`, row(x + d * 62, y(i) + 62, 27, [{ n: 1, d: 10, fn: c, fd: c }, { t: "", f: c }], { a: 'middle' }));
    [1, 2].forEach((i) => { o += arc(124, -1, i - 1, CMP, k(s, A[i][0], A[i][0] + .5)) + arc(642, 1, i - 1, BASE, k(s, A[i][1], A[i][1] + .5)); });
    return o;
  },
},
{
  title: "Dividing with base-ten blocks", sub: "Trade what is left for smaller blocks", steps: 5, base: { q: '4.26 ÷ 3' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['2.52 ÷ 2', '3.24 ÷ 2', '4.26 ÷ 3', '5.36 ÷ 4'] }],
  say: (p) => { const [a, n] = p.q.split(' ÷ '), { D, r, q } = longDiv(a, +n); return [`${a} is ${n_(D[0], 'one', 'ones')}, ${n_(D[1], 'tenth', 'tenths')} and ${n_(D[2], 'hundredth', 'hundredths')}.`.replace(/(\d)는/, (_, d) => d + (hasEnd(d) ? "" : "")), r[0].rem ? `Put ${n_(r[0].q, 'one', 'ones')} in each group. ${n_(r[0].rem, 'one', 'ones')} ${c_(r[0].rem, 'is', 'are')} left over.` : `Put ${n_(r[0].q, 'one', 'ones')} in each group.`, r[0].rem ? `Trade each 1 that is left for 10 tenths. Now put ${r[1].q} of the ${r[1].cur} tenths in each group.` : `Put ${r[1].q} of the ${r[1].cur} tenths in each group.`, r[1].rem ? `Trade each 0.1 that is left for 10 hundredths. Now put ${r[2].q} of the ${r[2].cur} hundredths in each group.` : `Put ${r[2].q} of the ${r[2].cur} hundredths in each group.`, `One group has ${n_(r[0].q, 'one', 'ones')}, ${n_(r[1].q, 'tenth', 'tenths')} and ${n_(r[2].q, 'hundredth', 'hundredths')}, so it is ${q}.`]; },
  ask: ["What can we do when a leftover 1 cannot be divided as it is?", "How many hundredths equal one 0.1?", "How can we check that nothing is left over?"],
  draw(s, p) {
    const [a, ns] = p.q.split(' ÷ '), n = +ns, { D, r, q } = longDiv(a, n), pw = 740 / n; let o = '';
    for (let i = 0; i < n; i++) o += R(30 + i * pw + 8, 196, pw - 16, 118, '#fff', { s: i ? RULE : CMP, sw: i ? 3 : 5, r: 12 });
    const kind = [[64, 64, 72], [8, 64, 13], [9, 9, 12]], col = [BASE, '#5b86c9', CMP], at = [1, 2, 3];
    const top = (t, i, cnt) => t === 0 ? [34 + i * 72, 40] : t === 1 ? [372 + i * 14, 40] : [596 + Math.floor(i / 5) * 13, 40 + (i % 5) * 13];
    const slot = (t, i) => { const g = i % n, m = Math.floor(i / n), x = 30 + g * pw + 20, w0 = r[0].q * 70, w1 = w0 + r[1].q * 13 + 4; return t === 0 ? [x + m * 70, 222] : t === 1 ? [x + w0 + m * 13, 222] : [x + w1 + Math.floor(m / 5) * 13, 222 + (m % 5) * 13]; };
    [0, 1, 2].forEach((t) => {
      const cnt = r[t].cur, own = D[t], put = r[t].q * n, [w, h] = kind[t];
      for (let i = 0; i < cnt; i++) {
        const born = i < own ? k(s, t * .12, .4 + t * .12) : k(s, at[t] - .02, at[t] + .3), go = i < put ? k(s, at[t] + (t ? .35 : .1) + (i / cnt) * .2, at[t] + (t ? .75 : .6) + (i / cnt) * .2) : 0, gone = i >= put && t < 2 ? k(s, at[t + 1] - .02, at[t + 1] + .25) : 0;
        const A = top(t, i), B = slot(t, i); let g = R(mix(A[0], B[0], go), mix(A[1], B[1], go), w, h, col[t], { s: '#fff', sw: 1 });
        o += G(born * (1 - gone), g);
      }
    });
    o += G(1 - k(s, 3.8, 4.2), T(34, 142, '1', { a: 'start', z: 25, f: SUB }), T(372, 142, '0.1', { a: 'start', z: 25, f: SUB }), T(596, 142, '0.01', { a: 'start', z: 25, f: SUB }));
    o += G(k(s, 4, 4.4), row(400, 96, 40, [{ t: `${n_(r[0].q, 'one', 'ones')}`, f: BASE }, { t: `${n_(r[1].q, 'tenth', 'tenths')}`, f: '#3f6db5' }, { t: `${n_(r[2].q, 'hundredth', 'hundredths')}`, f: CMP }], { a: 'middle' }), row(400, 384, 56, [p.q, '=', { t: q, f: CMP, w: 800 }], { a: 'middle' }));
    return o;
  },
},
{
  title: "Long division", sub: "Bring down a 0 and divide to the end", steps: 5, base: { q: '7.4 ÷ 4' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['7 ÷ 4', '7.4 ÷ 4', '8.1 ÷ 5', '5.7 ÷ 2', '3.6 ÷ 8', '6.12 ÷ 3'] }],
  say: (p) => { const [a, n] = p.q.split(' ÷ '), { r, q, zero } = longDiv(a, +n), L3 = (i) => r[i].q ? `${n} goes into ${r[i].cur} ${n_(r[i].q, 'time', 'times')}.${r[i].rem ? ` ${r[i].rem} is left.` : ''}` : `${i_(n)} does not go into ${r[i].cur}, so write 0 in the quotient.`; return [`Write ${p.q} as a long division.`, `Start with the ones place. ${L3(0)}`, `Bring the decimal point straight up into the quotient. ${L3(1)}`, `${zero ? "Think of a 0 at the right end and bring it down. " : ''}${L3(2)}`, `The remainder is 0. The quotient is ${q}.`]; },
  ask: ["Are 7.4 and 7.40 the same number?", "Where does the decimal point of the quotient go?", "What happens if we do not bring down a 0?"],
  draw(s, p) {
    const [a, n] = p.q.split(' ÷ '), { q, zero } = longDiv(a, +n); let o = ladder(s, a, +n, 92, (i) => i + 1);
    o += G(k(s, 2, 2.4), T(462, 118, "Bring the point up", { a: 'start', z: 28, w: 700 }));
    if (zero) o += G(k(s, 2.95, 3.3), T(462, 176, "Bring down a 0", { a: 'start', z: 28, w: 700, f: CMP }));
    o += G(k(s, 4, 4.4), L(462, 226, 776, 226, RULE), T(462, 286, p.q, { a: 'start', z: 40, w: 600 }), T(462, 356, `= ${q}`, { a: 'start', z: 62, w: 800, f: BASE }));
    return o;
  },
},
{
  title: "Estimating where the point goes", sub: "Change to a nearby whole number", steps: 4, base: { q: '25.2 ÷ 6' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['19.5 ÷ 5', '25.2 ÷ 6', '35.7 ÷ 7', '8.24 ÷ 4', '6.12 ÷ 3'] }],
  say: (p) => { const [a, n] = p.q.split(' ÷ '), v = +a / n, e = Math.round(v), d = a.replace('.', ''); return [`${d} divided by ${n} is ${d / n}. We already know the digits.`, `${a} is close to ${ro(e * n)}, so the quotient is about ${e}.`, "List every place where the decimal point could go.", `${Number(v.toFixed(2))} is closest to ${e}, so it is the quotient.`]; },
  ask: ["If your answer is far from your estimate, what should you check again?", "Why did we choose a nearby number that divides easily by 6?", "Has estimating ever helped you split the price of something?"],
  draw(s, p) {
    const [a, n] = p.q.split(' ÷ '), v = Number((+a / n).toFixed(2)), e = Math.round(v), d = a.replace('.', ''), Q = d / n, c = [Q, Q / 10, Q / 100].map((x) => Number(x.toFixed(2))); let o = '';
    o += G(k(s, 0, .4), T(60, 70, "Whole numbers", { a: 'start', z: 27, f: SUB }), row(740, 60, 46, [`${d} ÷ ${n}`, '=', { t: Q, w: 800 }], { a: 'end' }));
    o += G(k(s, 1, 1.4), T(60, 142, "Estimate", { a: 'start', z: 27, f: SUB }), row(740, 132, 46, [{ t: `${e * n} ÷ ${n}`, f: BASE }, '=', { t: e, w: 800, f: BASE }], { a: 'end' }));
    c.forEach((x, i) => { const hit = x === v, t = k(s, 2 + i * .15, 2.4 + i * .15), f = k(s, 3, 3.5), X = 60 + i * 235; o += G(t * (hit ? 1 : 1 - .72 * f), R(X, 196, 210, 104, hit && f > .5 ? CMP : '#fff', { s: hit && f > .5 ? CMP : RULE, sw: 3, r: 14 }), T(X + 105, 268, x, { z: 58, w: 800, f: hit && f > .5 ? '#fff' : INK })); });
    o += G(k(s, 3.3, 3.8), row(400, 386, 56, [p.q, '=', { t: v, w: 800, f: CMP }], { a: 'middle' }));
    return o;
  },
},
],
pages: [
{ m: [1], t: "Using whole number division", q: "If we know 396 ÷ 3, can we also find 39.6 ÷ 3?", pen: '',
  def: "With the same divisor, when the dividend is {1/10} as large, **the quotient is also {1/10} as large**.",
  sec: () => box("Calculate once, use it three times", tb([["Whole number", '484 ÷ 4 = 121', '862 ÷ 2 = 431'], ["{1/10} as large", '48.4 ÷ 4 = 12.1', '86.2 ÷ 2 = 43.1'], ["{1/100} as large", '4.84 ÷ 4 = 1.21', '8.62 ÷ 2 = 4.31']])),
  wrong: ["396 ÷ 3 = 132. What is 39.6 ÷ 3?", '1.32', '13.2', "39.6 is {1/10} of 396. The quotient is also only {1/10} as large."],
  tell: "Explain how to use 396 ÷ 3 to find the quotient of 3.96 ÷ 3.", st: "Compared with 396, 3.96 is",
  easy: { fill: ["39.6 is [[{1/10}]] of 396.", "396 ÷ 3 = 132, so 39.6 ÷ 3 = [[13.2]].", "3.96 is [[{1/100}]] of 396, so 3.96 ÷ 3 = [[1.32]]."], ex: '248 ÷ 2 = 124 → 24.8 ÷ 2 = 12.4 → 2.48 ÷ 2 = 1.24', todo: ['693 ÷ 3 = 231 → 69.3 ÷ 3 = [[23.1]] → 6.93 ÷ 3 = [[2.31]]', '844 ÷ 4 = 211 → 84.4 ÷ 4 = [[21.1]] → 8.44 ÷ 4 = [[2.11]]'] },
  hard: { p: [["□ ÷ 4 = 2.12. Multiply □ by 10 and divide the result by 4. What is the quotient?", '21.2 (□ = 8.48)'], ["A square garden has a perimeter of 8.04 m. How many meters long is one side?", '2.01 m']], make: "Write a problem where one whole number division solves two different decimal divisions." } },
{ m: [2], t: "Dividing with base-ten blocks", q: "What can we do when a 1 is left over and cannot be divided?", pen: "1 = 10 tenths",
  def: "Trade a leftover 1 for **10 tenths** and a leftover 0.1 for **10 hundredths**, and keep dividing.",
  sec: () => two(["Trading a 1", "Divide 4 by 3 and 1 is left over. Trade that 1 for 10 pieces of 0.1, and there are 12 pieces of 0.1 in all."], ["Using fractions", '<span class="calc">4.26 ÷ 3 = {426/100} ÷ 3 = {142/100} = 1.42</span>']),
  wrong: ["In 4.26 ÷ 3, we put one 1 in each group and a single 1 is left over.", "Throw away the 1<br>and divide 0.26.", "Trade it for 10 tenths<br>and divide 12 tenths.", "The leftover 1 must be shared too. Trade it for smaller blocks and it can be divided."],
  tell: "Explain why we may trade a leftover 1 for 10 pieces of 0.1.", st: "1 and ten 0.1s are",
  easy: { fill: ["4.26 is [[4]] ones, [[2]] tenths and [[6]] hundredths.", "A leftover 1 is the same as [[10]] tenths.", "Share 12 tenths among 3 groups and each group has [[4]] tenths.", '4.26 ÷ 3 = [[1.42]]'], ex: '5.36 ÷ 4 = 1.34', todo: ['3.24 ÷ 2 = [[1.62]]', '7.35 ÷ 5 = [[1.47]]'] },
  hard: { p: [["9.45 kg of flour is put equally into 7 bags, and 3 bags are used. How many kilograms of flour are left?", "5.4 kg (one bag is 1.35 kg)"], ["A rectangle has an area of 22.5 cm² and a length of 6 cm. How many centimeters wide is it?", '3.75 cm']], make: "Write a division problem where both ones and tenths are left over along the way." } },
{ m: [3], t: "Long division", q: "What if it does not divide evenly to the end?", pen: '7.4 = 7.40',
  def: "Line up the decimal point of the quotient with the dividend. If something is left, **bring down a 0** and keep dividing.",
  sec: () => box("Bring down a 0", tb([["Division", '7 ÷ 4', '8.1 ÷ 5', '3.6 ÷ 8'], ["Rewrite", '7.00 ÷ 4', '8.10 ÷ 5', '3.60 ÷ 8'], ["Quotient", '1.75', '1.62', '0.45']])),
  wrong: ["What is 7.4 ÷ 4?", "1.8 with 2 left over", '1.85', "What is left is 0.2, not 2. Since 0.2 is 0.20, we can bring down a 0 and keep dividing."],
  tell: "Explain why we may bring down a 0 when we calculate 7.4 ÷ 4.", st: "7.4 and 7.40 are",
  easy: { fill: ["7.4 written with two decimal places is [[7.40]].", "The leftover 0.2 is [[20]] pieces of 0.01.", "Share 20 pieces of 0.01 among 4 groups and each has [[5]], so the quotient is [[1.85]]."], ex: '2.7 ÷ 2 = 2.70 ÷ 2 = 1.35', todo: ['5.4 ÷ 4 = [[5.40]] ÷ 4 = [[1.35]]', '9 ÷ 4 = [[9.00]] ÷ 4 = [[2.25]]'] },
  hard: { p: [["A car went 94.8 km on 8 L of gas. How many kilometers did it go on 1 L?", '11.85 km'], ["The quotient of 7.□ ÷ 4 has exactly one decimal place. Find every digit that can go in □.", '2, 6 (7.2 ÷ 4 = 1.8, 7.6 ÷ 4 = 1.9)']], make: "Write a division problem where you must bring down a 0 twice." } },
{ m: [4], t: "Estimating quotients", q: "How can we check that the decimal point is in the right place?", pen: "Estimate before you answer",
  def: "Change the dividend to a nearby whole number and **estimate**. Then you know where the decimal point goes.",
  sec: () => box("Quotients with a 0 inside", tb([["Division", '6.12 ÷ 3', '8.24 ÷ 4', '5.35 ÷ 5'], ["Estimate", '6 ÷ 3 = 2', '8 ÷ 4 = 2', '5 ÷ 5 = 1'], ["Quotient", '2.04', '2.06', '1.07']])),
  wrong: ["What is 6.12 ÷ 3?", '2.4', '2.04', "1 tenth cannot be shared among 3, so write 0 in the tenths place of the quotient. 2.4 × 3 = 7.2, so 2.4 is not the answer."],
  tell: "Use an estimate to explain why 6.12 ÷ 3 is not 2.4.", st: "6.12 is close to 6, so",
  easy: { fill: ["Estimate 25.2 ÷ 6 with 24 ÷ 6. It is about [[4]].", "Among 0.42, 4.2 and 42, the number closest to 4 is [[4.2]].", "If 1 piece of 0.1 cannot be shared among 3, write [[0]] in that place of the quotient."], ex: "8.24 ÷ 4 → estimate 8 ÷ 4 = 2 → quotient 2.06", todo: ["5.35 ÷ 5 → estimate 5 ÷ 5 = [[1]] → quotient [[1.07]]", "18.6 ÷ 6 → estimate 18 ÷ 6 = [[3]] → quotient [[3.1]]"] },
  hard: { p: [["Among 4.5 ÷ 5, 7.2 ÷ 6, 2.94 ÷ 3 and 8.4 ÷ 8, find all with a quotient less than 1 without calculating, and explain why.", "4.5 ÷ 5, 2.94 ÷ 3 (the dividend is less than the divisor)"], ["A number should have been divided by 4, but it was multiplied by 4 by mistake, and the result was 33.28. Find the correct quotient.", "2.08 (the number is 8.32)"]], make: "Find a division where a friend could easily misplace the decimal point, and write a problem." } },
],
sum: [['39.6 ÷ 3', '13.2'], ['4.26 ÷ 3', '1.42'], ['7.4 ÷ 4', '1.85'], ['6.12 ÷ 3', '2.04']],
});
}

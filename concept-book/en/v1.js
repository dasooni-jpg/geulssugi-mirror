/* 6-2 1단원 분수의 나눗셈 */
{
const bar = (x, y, w, h, n, fill, o = {}) => Array.from({ length: n }, (_, i) => R(x + i * w / n, y, w / n, h, fill(i), { s: o.s || BASE, sw: o.sw || 2 })).join('');
unit({
sem: 2, n: 1, t: "Dividing by Fractions", sub: "How many fit, and how much for one?",
pal: { a: '#d4502a', at: '#b63f1c', b: '#1e6a45', al: '#fbe3d8', bl: '#dbeee3', deep: '#1e6a45', on: '#fff' },
art: () => { const rowOf = (y, n, k, h, f, g) => Array.from({ length: n }, (_, i) => R(16 + i * 210 / n, y, 210 / n - 1.6, h, i < k ? f : g)).join('');
  return rowOf(138, 2, 1, 26, '#ffd166', '#2f7d56') + rowOf(167, 3, 2, 26, '#ff9d76', '#2f7d56') + rowOf(196, 4, 3, 26, '#ffd166', '#2f7d56') + rowOf(225, 6, 5, 26, '#e8f3da', '#2f7d56') + rowOf(254, 9, 6, 26, '#ff9d76', '#2f7d56') + rowOf(283, 12, 11, 26, '#ffd166', '#2f7d56'); },
motions: [
{
  title: "Take away pieces of the same size", sub: "Dividing fractions with the same denominator", steps: 4, base: { a: 6, b: 2, n: 7 },
  set: [{ k: 'a', name: "Numerator of the dividend", unit: '', min: 1, max: 9, step: 1 }, { k: 'b', name: "Numerator of the divisor", unit: '', min: 1, max: 9, step: 1 }, { k: 'n', name: "Denominator", unit: '', min: 3, max: 10, step: 1 }],
  fix: (p) => { p.a = Math.min(p.a, p.n - 1); p.b = Math.min(p.b, p.n - 1); },
  say: (p) => { const q = Math.floor(p.a / p.b), r = p.a % p.b; return [`There are ${p.a} pieces of 1/${p.n}.`, `Take them away in groups of ${p.b}.`, !r ? `After taking away ${n_(q, 'group', 'groups')}, no pieces are left.` : q ? `After ${n_(q, 'group', 'groups')}, ${n_(r, 'piece', 'pieces')} ${c_(r, 'is', 'are')} left. That is ${r}/${p.b} of a group.` : `There are not enough pieces for a whole group. They make ${r}/${p.b} of a group.`, "The pieces are the same size, so just divide the numerators."]; },
  ask: ["Why is there no denominator left in the quotient?", "What part of a group are the leftover pieces?", "Would the quotient change if we changed the denominator?"],
  draw(s, p) {
    const { a, b, n } = p, x0 = 50, w = 700, c = w / n, y = 80, h = 62, q = Math.ceil(a / b), gap = 18, c2 = Math.min(c, (w - (q - 1) * gap) / (q * b)), Y = 200, X0 = 400 - (q * b * c2 + (q - 1) * gap) / 2, d = .5 / q; let o = '', up = '';
    o += bar(x0, y, w, h, n, () => '#fff', { sw: 2.5 }) + T(x0, y + h + 28, '0', { z: 23, f: SUB }) + T(x0 + w, y + h + 28, '1', { z: 23, f: SUB });
    o += G(k(s, .2, .5), brace(x0 + 2, x0 + a * c - 2, y - 16), row(x0 + a * c / 2, 32, 27, [{ n: a, d: n }], { a: 'middle' }));
    for (let i = 0; i < a; i++) {
      const g = Math.floor(i / b), j = i % b, t = k(s, 1 + g * d, 1.45 + g * d), f = k(s, i * .05, .35 + i * .05);
      if (t > .02) o += R(x0 + i * c, y, c, h, CMP_L, { s: BASE, sw: 2.5, d: '6 5' });
      up += G(f, R(mix(x0 + i * c, X0 + g * (b * c2 + gap) + j * c2, t), mix(y, Y, t), mix(c, c2, t), mix(h, 54, t), CMP, { s: '#fff', sw: 2.5 }));
    }
    const box = k(s, 1.9, 2.3);
    for (let g = 0; g < q; g++) { const x = X0 + g * (b * c2 + gap), full = (g + 1) * b <= a, r = a - g * b; if (!full) for (let j = r; j < b; j++) up += G(box, R(x + j * c2, Y, c2, 54, '#fff', { s: BASE, sw: 2, d: '6 5' })); up += G(box, R(x - 3, Y - 3, b * c2 + 6, 60, 'none', { s: INK, sw: 3.5, d: full ? '' : '8 6' }), full ? T(x + b * c2 / 2, Y + 86, g + 1, { z: 25, w: 800, f: SUB }) : ''); }
    o += up + G(k(s, 3, 3.5), L(22, 306, 778, 306, RULE), fit(400, 372, 46, [{ n: a, d: n }, '÷', { n: b, d: n }, '=', `${a} ÷ ${b}`, '=', ...quo(a, b)], 740));
    return o;
  },
},
{
  title: "Make the pieces the same size", sub: "Dividing fractions with different denominators", steps: 4, base: { a: 3, b: 4, c: 2, d: 5 },
  set: [{ k: 'a', name: "Numerator of the first fraction", unit: '', min: 1, max: 5, step: 1 }, { k: 'b', name: "Denominator of the first fraction", unit: '', min: 2, max: 6, step: 1 }, { k: 'c', name: "Numerator of the second fraction", unit: '', min: 1, max: 5, step: 1 }, { k: 'd', name: "Denominator of the second fraction", unit: '', min: 2, max: 6, step: 1 }],
  fix: (p) => { p.a = Math.min(p.a, p.b - 1); p.c = Math.min(p.c, p.d - 1); },
  say: (p) => { const M = lcm(p.b, p.d), A = p.a * M / p.b, C = p.c * M / p.d; return ["Two bars of length 1 show the two fractions.", p.b === p.d ? "The denominators are the same, so the pieces are already the same size." : `Cut both bars into ${M} parts, and the pieces are the same size.`, `There are ${A} pieces of 1/${M} on top and ${C} below.`, `Now just divide the numbers of pieces: ${A} ÷ ${C}.`]; },
  ask: ["Why can’t we divide the first numbers of pieces right away?", `Do we have to use the least number of parts?`, "Can you tell from the bars whether the quotient is more than 1?"],
  draw(s, p) {
    const { a, b, c, d } = p, M = lcm(b, d), A = a * M / b, C = c * M / d, x0 = 118, w = 642, h = 62, t = k(s, 1, 1.7), n = k(s, 2, 2.5); let o = '';
    [[40, a, b, A, CMP, 0], [166, c, d, C, BASE, .25]].forEach(([y, u, v, U, f, e]) => {
      const show = k(s, e, e + .4); let g = bar(x0, y, w, h, v, (i) => i < u ? f : '#fff', { sw: 2.5, s: INK });
      for (let i = 1; i < M; i++) if (i % (M / v)) g += L(x0 + i * w / M, y, x0 + i * w / M, y + h * t, i < U ? '#fff' : SUB, 1.8);
      g += t < .6 ? G(1 - t / .6, row(60, y + h / 2, 34, [{ n: u, d: v, fn: f, fd: INK }], { a: 'middle' })) : G((t - .6) / .4, row(60, y + h / 2, 34, [{ n: U, d: M, fn: f, fd: INK }], { a: 'middle' }));
      o += G(show, g) + G(n, brace(x0 + 2, x0 + U * w / M - 2, y - 14, f), row(x0, y + h + 25, 24, [{ n: 1, d: M, fn: INK, fd: INK }, { t: `× ${U}`, f, w: 800, z: 26 }]));
    });
    return o + G(k(s, 3, 3.5), L(22, 306, 778, 306, RULE), fit(400, 372, 44, [{ n: a, d: b }, '÷', { n: c, d }, '=', { n: A, d: M }, '÷', { n: C, d: M }, '=', `${A} ÷ ${C}`, '=', ...quo(A, C, 1)], 740));
  },
},
{
  title: "Find one piece first", sub: "Whole number ÷ fraction", steps: 4, base: { q: '6 ÷ 3/4' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['4 ÷ 2/5', '6 ÷ 3/4', '8 ÷ 2/3', '9 ÷ 3/5', '10 ÷ 5/6'] }],
  say: (p) => { const [w, c, d] = p.q.match(/\d+/g).map(Number); return [`${w} boxes are moved in ${c}/${d} of an hour. How many are moved in 1 hour?`, `In 1/${d} of an hour, ${w} ÷ ${c} = ${w / c} boxes are moved.`, `One hour is ${d} pieces of 1/${d} hour, so multiply by ${eul(d)}.`, `In 1 hour, ${w / c * d} boxes are moved.`]; },
  ask: ["Why do we divide by the numerator first?", "Why is the quotient greater than the dividend?", "What would happen to the quotient if the time were longer than 1 hour?"],
  draw(s, p) {
    const [w, c, d] = p.q.match(/\d+/g).map(Number), m = w / c, x0 = 50, W1 = 700, cw = W1 / d, y = 92, h = 118; let o = '';
    const one = k(s, 1, 1.4), z = Math.min(34, (cw - 26) / 2);
    for (let i = 0; i < d; i++) {
      const f = i < c ? 1 : k(s, 2 + (i - c) * .15, 2.4 + (i - c) * .15); o += R(x0 + i * cw, y, cw, h, '#fff', { s: BASE, sw: 3 });
      if (f > 0) { let g = R(x0 + i * cw, y, cw, h, i < c ? CMP_L : BASE_L, { s: BASE, sw: 3 }); for (let j = 0; j < m; j++) { const col = Math.min(2, m), rx = j % 2, ry = Math.floor(j / 2), rows = Math.ceil(m / 2); g += R(x0 + i * cw + cw / 2 + (m === 1 || (m === 3 && j === 2) ? -.5 : rx - 1 + (rx ? .08 : -.08)) * z, y + h / 2 + (ry - rows / 2) * (z + 6) + 3 + (1 - f) * -30, z, z, i < c ? CMP : BASE, { r: 4 }); } o += G(f, g); }
    }
    o += G(one, R(x0, y, cw, h, 'none', { s: INK, sw: 6 }), T(x0 + cw / 2, y - 18, `${w} ÷ ${c} = ${m}`, { z: 28, w: 800, f: CMP }));
    o += T(x0, y + h + 34, '0', { z: 24, f: SUB }) + row(x0 + c * cw, y + h + 36, 25, [{ n: c, d, fn: INK, fd: INK }, { t: "hour", w: 600 }], { a: 'middle' }) + T(x0 + W1, y + h + 34, "1 hour", { z: 25, w: 700, a: 'end' });
    o += G(k(s, 2.5, 2.9), brace(x0, x0 + W1, y - 46, BASE), T(400, y - 56, `${m} × ${d} = ${m * d}`, { z: 28, w: 800, f: BASE }));
    return o + G(k(s, 3, 3.5), L(22, 306, 778, 306, RULE), fit(400, 372, 48, [String(w), '÷', { n: c, d }, '=', { t: `${w} ÷ ${c}`, f: CMP }, { t: `× ${d}`, f: BASE }, '=', { t: m * d, w: 800 }], 740));
  },
},
{
  title: "From division to multiplication", sub: "Why we flip the divisor and multiply", steps: 4, base: { a: 4, b: 5, c: 2, d: 3 },
  set: [{ k: 'a', name: "Numerator of the distance", unit: '', min: 1, max: 7, step: 1 }, { k: 'b', name: "Denominator of the distance", unit: '', min: 2, max: 7, step: 1 }, { k: 'c', name: "Numerator of the time", unit: '', min: 2, max: 5, step: 1 }, { k: 'd', name: "Denominator of the time", unit: '', min: 3, max: 6, step: 1 }],
  fix: (p) => { p.c = Math.min(p.c, p.d - 1); },
  say: (p) => [`It goes ${p.a}/${p.b} m in ${p.c}/${p.d} of a minute. Let’s find how far it goes in 1 minute.`, `First divide by ${ro(p.c)}: that is the distance in 1/${p.d} of a minute.`, `Then multiply by ${eul(p.d)}: that is the distance in 1 minute.`, `Dividing by ${ro(p.c)} and multiplying by ${eul(p.d)} is the same as multiplying by ${eul(p.d)}/${p.c}.`],
  ask: ["Why do we divide by the numerator of the divisor?", "Why do we multiply by the denominator of the divisor?", "What would happen if we flipped the dividend too?"],
  draw(s, p) {
    const { a, b, c, d } = p, x0 = 96, w = 610, X = (i) => x0 + i * w / d, y1 = 118, y2 = 214, t = k(s, 1, 1.6), u = k(s, 2, 2.7); let o = '';
    const lab = (i, y, n, m, f) => row(X(i), y, 27, [{ n, d: m, fn: f, fd: INK }], { a: 'middle' }), dot = (x, y, f, r = 8) => `<circle cx="${x.toFixed(1)}" cy="${y}" r="${r}" fill="${f}" stroke="#fff" stroke-width="2.5"/>`;
    o += T(22, y1 + 8, "Path", { a: 'start', z: 25, w: 700, f: CMP }) + T(22, y2 + 8, 'Time', { a: 'start', z: 25, w: 700, f: BASE });
    o += L(x0, y1, x0 + w, y1, INK, 3) + L(x0, y2, x0 + w, y2, INK, 3) + T(x0 + w + 32, y1 + 8, 'm', { z: 24, f: SUB }) + T(x0 + w + 32, y2 + 8, "min", { z: 24, f: SUB });
    for (let i = 0; i <= d; i++) o += L(X(i), y1 - 8, X(i), y1 + 8, INK, 2.5) + L(X(i), y2 - 8, X(i), y2 + 8, INK, 2.5) + L(X(i), y1 + 12, X(i), y2 - 12, RULE, 1.5, '4 5');
    o += L(x0, y1, X(c), y1, CMP, 9) + L(x0, y2, X(c), y2, BASE, 9) + dot(X(c), y1, CMP) + dot(X(c), y2, BASE) + lab(c, y1 + 44, a, b, CMP) + lab(c, y2 + 44, c, d, BASE) + T(X(d), y2 + 42, '1', { z: 27, w: 700 }) + T(x0, y2 + 40, '0', { z: 24, f: SUB });
    const arc = (i, j, v, f, h) => { const m = (X(i) + X(j)) / 2, e = mix(X(i), X(j), v), up = Math.max(.1, v); return `<path d="M${X(i).toFixed(1)} ${y1 - 16}Q${mix(X(i), m, up).toFixed(1)} ${(y1 - 16 - h * up).toFixed(1)} ${e.toFixed(1)} ${(y1 - 16 - (1 - v) * h * .6 * v).toFixed(1)}" fill="none" stroke="${f}" stroke-width="4"/><path d="M${(e - 8).toFixed(1)} ${y1 - 27}l8 11 9-10" fill="none" stroke="${f}" stroke-width="4"/>`; };
    o += G(Math.min(1, t * 2), arc(c, 1, t, CMP, 62), T((X(c) + X(1)) / 2, y1 - 20, `÷ ${c}`, { z: 25, w: 800, f: CMP })) + G(k(s, 1.5, 1.9), dot(X(1), y1, CMP), lab(1, y1 + 44, a, b * c, CMP), dot(X(1), y2, BASE), c === 1 ? '' : lab(1, y2 + 44, 1, d, BASE));
    o += G(Math.min(1, u * 2), arc(1, d, u, BASE, 118), T(mix(X(1), X(d), .74), y1 - 74, `× ${d}`, { z: 28, w: 800, f: BASE })) + G(k(s, 2.6, 3), dot(X(d), y1, INK), lab(d, y1 + 44, a * d, b * c, CMP));
    return o + G(k(s, 3, 3.5), L(22, 306, 778, 306, RULE), fit(400, 372, 44, [{ n: a, d: b }, '÷', { n: c, d }, '=', { n: a, d: b }, { t: `÷ ${c}`, f: CMP }, { t: `× ${d}`, f: BASE }, '=', { n: a, d: b }, '×', { n: d, d: c, fn: BASE, fd: CMP }, '=', ...quo(a * d, b * c, 1)], 744));
  },
},
],
pages: [
{ m: [1], t: "Dividing: same denominator", q: "How many times can we take {2/7} from {6/7}?", pen: "Same size? Just count!",
  def: "When the denominators are the same, divide **the numerators**.",
  sec: () => two(["When it divides evenly", '<span class="calc">{6/7} ÷ {2/7} = 6 ÷ 2 = 3</span>'], ["When it does not divide evenly", '<span class="calc">{5/7} ÷ {2/7} = 5 ÷ 2 = 2{1/2}</span>']),
  wrong: ["What is {8/9} ÷ {4/9}?", '{2/9}', '8 ÷ 4 = 2', "We are counting how many times {4/9} fits. The quotient is a number of times, so the 9 does not stay."],
  tell: "Use ‘{1/7}’ to explain why {6/7} ÷ {2/7} is 3.", st: "In both numbers the pieces are",
  easy: { fill: ["{6/7} is [[6]] pieces of {1/7}, and {2/7} is [[2]] pieces of {1/7}.", '{6/7} ÷ {2/7} = [[6]] ÷ [[2]] = [[3]]', "When the denominators are the same, divide the [[numerators]]."], ex: '{8/9} ÷ {2/9} = 8 ÷ 2 = 4', todo: ['{9/10} ÷ {3/10} = [[9]] ÷ [[3]] = [[3]]', '{5/8} ÷ {3/8} = 5 ÷ [[3]] = [[{5/3}]]'] },
  hard: { p: [["Write every whole number greater than 0 that can go in □. {□/11} ÷ {3/11} < 3", '1, 2, 3, 4, 5, 6, 7, 8'], ["A string {12/13} m long is cut completely into {3/13} m pieces to make rings, and 5 beads go on each ring. How many beads are needed in all?", "20 beads (4 rings)"]], make: "Find three fraction ÷ fraction expressions with the same denominator whose quotient is 4, and write a problem for one of them." } },
{ m: [2], t: "Dividing: different denominators", q: "How do we count pieces of different sizes?", pen: "First, make the pieces match!",
  def: "Use a **common denominator** first, then divide the numerators.",
  sec: () => box("Dividing with a common denominator", tb([["Division", '{3/4} ÷ {2/5}', '{2/3} ÷ {1/6}', '{1/2} ÷ {3/5}'], ["Common", '{15/20} ÷ {8/20}', '{4/6} ÷ {1/6}', '{5/10} ÷ {6/10}'], ["Quotient", '1{7/8}', '4', '{5/6}']])),
  wrong: ["What is {3/4} ÷ {2/5}?", '3 ÷ 2 = 1{1/2}', '15 ÷ 8 = 1{7/8}', "We cannot divide numbers of pieces when the sizes are different. Make the sizes the same first, then divide."],
  tell: "Explain why we find a common denominator first when the denominators are different.", st: "If the pieces are different sizes,",
  easy: { fill: ["With a common denominator, {2/3} and {1/4} are [[{8/12}]] and [[{3/12}]].", '{2/3} ÷ {1/4} = [[8]] ÷ [[3]] = [[2{2/3}]]', "When the denominators are different, first find a [[common denominator]]."], ex: '{1/2} ÷ {1/6} = {3/6} ÷ {1/6} = 3', todo: ['{4/5} ÷ {2/15} = [[{12/15}]] ÷ {2/15} = [[6]]', '{3/4} ÷ {5/6} = {9/12} ÷ [[{10/12}]] = [[{9/10}]]'] },
  hard: { p: [["A rectangle is {5/6} m wide and {3/4} m high. How many times the height is the width?", "1{1/9} times"], ["Write every whole number □ that makes the quotient of {3/4} ÷ {□/8} a whole number.", '1, 2, 3, 6']], make: "Write a problem that needs a common denominator and has a whole-number quotient." } },
{ m: [3], t: "Whole number ÷ fraction", q: "6 boxes are moved in {3/4} of an hour. How many are moved in 1 hour?", pen: "Find one piece first",
  def: "Divide the whole number by the **numerator, then multiply by the denominator**.",
  sec: () => box("Divide, then multiply", tb([["Division", '6 ÷ {3/4}', '8 ÷ {2/3}', '4 ÷ {2/5}'], ["Calculation", '6 ÷ 3 × 4', '8 ÷ 2 × 3', '4 ÷ 2 × 5'], ["Quotient", '8', '12', '10']])),
  wrong: ["What is 9 ÷ {3/5}?", '9 ÷ 5 × 3', '9 ÷ 3 × 5 = 15', "9 is the amount in 3 pieces. Divide by 3 to find one piece, then find 1, which is 5 pieces."],
  tell: "Explain why the quotient of 6 ÷ {3/4} is greater than 6.", st: "When the divisor is",
  easy: { fill: ["In 6 ÷ {3/4}, the amount for {1/4} is 6 ÷ [[3]] = [[2]].", "1 is [[4]] pieces of {1/4}, so 2 × [[4]] = [[8]].", '6 ÷ {3/4} = 6 ÷ [[3]] × [[4]] = [[8]]'], ex: '10 ÷ {2/3} = 10 ÷ 2 × 3 = 15', todo: ['12 ÷ {4/5} = 12 ÷ [[4]] × [[5]] = [[15]]', '5 ÷ {1/6} = 5 × [[6]] = [[30]]'] },
  hard: { p: [["Flags are placed every {3/5} m along one side of a 12 m path, from start to end. How many flags are needed? (Ignore the thickness of the flags.)", "21 flags (20 gaps)"], ["Someone should have divided a number by {2/3} but multiplied by mistake and got 8. What is the correct answer?", "18 (the number is 12)"]], make: "Write a division problem whose quotient is greater than the dividend, and explain why." } },
{ m: [4], t: "Division as multiplication", q: "Why do we flip the divisor and multiply?", pen: "Flip only the divisor",
  def: "**Flip the divisor** and multiply.",
  sec: () => two(["Fraction by fraction", '<span class="calc">{4/5} ÷ {2/3} = {4/5} × {3/2} = 1{1/5}</span>'], ["With a mixed number", '<span class="calc">1{1/2} ÷ {3/5} = {3/2} × {5/3} = 2{1/2}</span>']),
  wrong: ["What is 1{2/3} ÷ {3/4}?", '1{2/3} × {4/3} = 1{8/9}', '{5/3} × {4/3} = 2{2/9}', "Multiplying only the fraction part leaves out the whole number 1. Change to an improper fraction first."],
  tell: "Look at the picture and explain why ÷ {2/3} can be changed to × {3/2}.", st: "If we divide by 2,",
  easy: { fill: ["In {4/5} ÷ {2/3}, first dividing by 2 gives {4/5} × [[{1/2}]].", "Then multiplying by 3 gives {4/5} × [[{3/2}]].", '{4/5} × {3/2} = [[{12/10}]] = [[1{1/5}]]'], ex: '{3/7} ÷ {2/5} = {3/7} × {5/2} = {15/14}', todo: ['{5/8} ÷ {3/4} = {5/8} × [[{4/3}]] = [[{5/6}]]', '1{1/3} ÷ {2/5} = [[{4/3}]] × [[{5/2}]] = [[3{1/3}]]'] },
  hard: { p: [["{3/4} L of paint covers 1{1/2} m² of wall. Find how much paint is needed for 1 m² of wall, and how much wall 1 L of paint covers.", ['{1/2} L', '2 m²']], ["Use each of the number cards 2, 3, 5 and 7 once to make {□/□} ÷ {□/□}. What is the greatest possible quotient?", '5{5/6}']], make: "Write a fraction division problem that asks for the amount for ‘1’, such as 1 L, 1 minute or 1 m." } },
],
sum: [['{6/7} ÷ {2/7}', '6 ÷ 2'], ['{3/4} ÷ {2/5}', '15 ÷ 8'], ['6 ÷ {3/4}', '6 ÷ 3 × 4'], ['{4/5} ÷ {2/3}', '{4/5} × {3/2}']],
});
}

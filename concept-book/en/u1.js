/* 6-1 1단원 분수의 나눗셈 */
{
const bar = (x, y, w, h, n, fill, o = {}) => Array.from({ length: n }, (_, i) => R(x + i * w / n, y, w / n, h, fill(i), { s: o.s || BASE, sw: o.sw || 2 })).join('');
unit({
n: 1, t: "Dividing Fractions", sub: "How much is one equal share?",
pal: { a: '#cf2f63', at: '#b3224f', b: '#2f4b8f', al: '#fbdfe8', bl: '#dfe6f5', deep: '#a81e4c', on: '#fff' },
art: () => { const pie = (cx, cy, r, n, k, c) => Array.from({ length: n }, (_, i) => { const p = (j) => { const t = j / n * 2 * Math.PI - Math.PI / 2; return `${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`; }; return `<path d="M${cx} ${cy}L${p(i)}A${r} ${r} 0 0 1 ${p(i + 1)}z" fill="${i < k ? c : '#c93c69'}" stroke="#a81e4c" stroke-width="1.6"/>`; }).join('');
  return pie(58, 196, 62, 4, 3, '#ffd166') + pie(164, 176, 34, 3, 1, '#ffe9ef') + pie(158, 254, 44, 6, 5, '#ff9ab5') + pie(62, 288, 24, 2, 1, '#ffe9ef'); },
motions: [
{
  title: "Quotients as fractions", sub: "Collect one piece at a time", steps: 4, base: { a: 3, n: 4 },
  set: [{ k: 'a', name: "Dividend", unit: '', min: 1, max: 5, step: 1 }, { k: 'n', name: "Divisor", unit: '', min: 2, max: 6, step: 1 }],
  say: (p) => [`There ${c_(p.a, 'is', 'are')} ${n_(p.a, 'bar', 'bars')} of length 1. ${p.n} people share equally.`, `Cut each bar into ${ro(p.n)} equal parts.`, `Each person takes one piece from every bar. One piece is 1/${p.n}.`, `Together that makes ${p.a} × 1/${p.n}. The quotient is ${p.a}/${p.n}.`],
  ask: ["Is one person’s share more or less than 1? How can you tell without calculating?", "How would the quotient change with one more bar?", "Where in the fraction did the dividend and the divisor go?"],
  draw(s, p) {
    const U = 270, h = 40, x0 = 30, V = Math.min(270, 400 / Math.ceil(p.a / p.n)), X = 385, Y = 120, cut = k(s, 1, 1.6), c = U / p.n, v = V / p.n, whole = Math.ceil(p.a / p.n); let o = '';
    for (let i = 0; i < p.a; i++) {
      const y = 28 + i * 52, a = k(s, i * .12, .4 + i * .12), t = k(s, 2 + i * .12, 2.5 + i * .12); let g = R(x0, y, U, h, BASE_L, { s: BASE, sw: 2.5 });
      for (let j = 1; j < p.n; j++) g += L(x0 + j * c, y, x0 + j * c, y + h * cut, BASE, 2.5);
      if (cut > .9) g += R(x0, y, c, h, t > .02 ? '#fff' : CMP_L, { s: BASE, sw: 2.5, d: t > .02 ? '5 5' : '' });
      o += G(a, g);
      if (t > 0) o += R(mix(x0, X + i * v, t), mix(y, Y, t), mix(c, v, t), mix(h, 62, t), CMP, { s: '#fff', sw: 2 });
    }
    const f = k(s, 2.6, 3); let r = '';
    for (let i = p.a; i < whole * p.n; i++) r += R(X + i * v, Y, v, 62, 'none', { s: RULE, sw: 2, d: '5 5' });
    for (let i = 0; i <= whole; i++) r += L(X + i * V, Y + 66, X + i * V, Y + 82, INK, 3) + T(X + i * V, Y + 112, i, { z: 28, w: 700 });
    o += G(f, r, T(X, Y - 18, "One share", { a: 'start', z: 28, f: CMP, w: 700 }));
    o += G(k(s, 3, 3.4), L(22, 306, 778, 306, RULE), row(270, 372, 48, [`${p.a} ÷ ${p.n}`, '=', { n: p.a, d: p.n }], { a: 'middle' }), row(610, 372, 30, [{ n: 1, d: p.n, fn: CMP }, { t: `× ${p.a}`, f: INK, w: 600 }], { a: 'middle' }));
    return o;
  },
},
{
  title: "Dividing a fraction by a whole number", sub: "Change the pieces so they divide evenly", steps: 4, base: { a: 3, b: 4, n: 2 },
  set: [{ k: 'a', name: "Numerator", unit: '', min: 1, max: 7, step: 1 }, { k: 'b', name: "Denominator", unit: '', min: 2, max: 8, step: 1 }, { k: 'n', name: "Divisor", unit: '', min: 2, max: 4, step: 1 }],
  fix: (p) => { if (p.a >= p.b) p.a = p.b - 1; },
  say: (p) => { const e = p.a % p.n === 0; return [`The whole is cut into ${ro(p.b)} equal parts, and we have ${p.a} of them.`, e ? `${n_(p.a, 'piece', 'pieces')} can be shared evenly among ${ro(p.n)} groups.` : `${n_(p.a, 'piece', 'pieces')} cannot be shared evenly among ${ro(p.n)} groups. Cut every piece into ${ro(p.n)}.`, `Share them equally among ${p.n} groups: ${n_(e ? p.a / p.n : p.a, 'piece', 'pieces')} in each group.`, `The size of one group is the quotient.`]; },
  ask: ["If we cut the pieces smaller, does the total amount change?", "Why did we cut each piece into as many parts as the divisor?", "Can you name a division where the numerator divides evenly?"],
  draw(s, p) {
    const e = p.a % p.n === 0, x0 = 50, w = 700, y = 74, h = 86, m = e ? 1 : p.n, B = p.b * m, A = p.a * m, one = A / p.n, c = w / B; let o = '';
    const g = k(s, 2, 2.5);
    o += bar(x0, y, w, h, p.b, (i) => i < p.a ? CMP : '#fff', { sw: 3 });
    if (!e) { const t = k(s, 1, 1.7); for (let i = 1; i < B; i++) if (i % m) o += L(x0 + i * c, y, x0 + i * c, y + h * t, i < A ? '#fff' : BASE, 2, i < A ? '' : '5 4'); }
    for (let q = 0; q < p.n; q++) { const x1 = x0 + q * one * c, x2 = x1 + one * c; o += G(g, q ? R(x1, y, one * c, h, '#fff', { o: .55 }) : '', R(x1 + 2, y - 2, one * c - 4, h + 4, 'none', { s: INK, sw: q ? 2.5 : 5 }), one * c > 26 ? T((x1 + x2) / 2, y - 16, q + 1, { z: 25, f: q ? SUB : CMP, w: 800 }) : ''); }
    o += T(x0, y + h + 34, '0', { z: 25, f: SUB }) + T(x0 + w, y + h + 34, '1', { z: 25, f: SUB });
    o += G(k(s, .2, .5), row(400, 238, 40, e ? [{ n: p.a, d: p.b }] : [{ n: p.a, d: p.b }, ...(s > 1.6 ? ['=', { n: `${p.a}×${p.n}`, d: `${p.b}×${p.n}` }, '=', { n: A, d: B }] : [])], { a: 'middle' }));
    o += G(k(s, 3, 3.5), L(22, 306, 778, 306, RULE), row(400, 370, 46, [{ n: p.a, d: p.b }, `÷ ${p.n}`, '=', { n: `${A}÷${p.n}`, d: B }, '=', { n: one, d: B }], { a: 'middle' }));
    return o;
  },
},
{
  title: "From division to multiplication", sub: "Why ÷ 2 is the same as × ½", steps: 4, base: { a: 3, b: 4, n: 2 },
  set: [{ k: 'a', name: "Numerator", unit: '', min: 1, max: 5, step: 1 }, { k: 'b', name: "Denominator", unit: '', min: 2, max: 6, step: 1 }, { k: 'n', name: "Divisor", unit: '', min: 2, max: 5, step: 1 }],
  fix: (p) => { if (p.a >= p.b) p.a = p.b - 1; },
  say: (p) => [`We shaded ${p.a}/${p.b} of a square with area 1.`.replace(/(\d)을/, (_, d) => d + (hasEnd(d) ? "" : "")), `Cut across to divide the shaded part by ${ro(p.n)}.`, `One row is the quotient. It is 1/${p.n} of the shaded part.`, `There are ${p.b * p.n} small cells in all, and the quotient is ${n_(p.a, 'cell', 'cells')}.`],
  ask: [`What is another way to say “one of two equal parts”?`, "Why is the number of small cells the product of the two denominators?", "What happens to the quotient when the divisor gets bigger?"],
  draw(s, p) {
    const x0 = 40, y0 = 40, S = 330, cw = S / p.b, ch = S / p.n, t = k(s, 1, 1.7), one = k(s, 2, 2.6); let o = R(x0, y0, S, S, '#fff');
    for (let i = 0; i < p.a; i++) o += R(x0 + i * cw, y0, cw, S * k(s, i * .1, .4 + i * .1), CMP, { o: 1 - .72 * one });
    o += G(one, R(x0, y0, p.a * cw, ch, CMP));
    for (let i = 1; i < p.b; i++) o += L(x0 + i * cw, y0, x0 + i * cw, y0 + S, BASE, 3);
    for (let i = 1; i < p.n; i++) o += L(x0, y0 + i * ch, x0 + S * t, y0 + i * ch, BASE, 3, '9 5');
    o += R(x0, y0, S, S, 'none', { s: BASE, sw: 4 }) + G(one, R(x0, y0, p.a * cw, ch, 'none', { s: INK, sw: 6 }));
    const X = 590;
    o += G(k(s, .3, .7), row(X, 92, 48, [{ n: p.a, d: p.b }, `÷ ${p.n}`], { a: 'middle' }));
    o += G(k(s, 2.2, 2.7), row(X, 208, 48, ['=', { n: p.a, d: p.b }, '×', { n: 1, d: p.n }], { a: 'middle' }));
    o += G(k(s, 3, 3.5), row(X, 324, 48, ['=', { n: p.a, d: p.b * p.n }], { a: 'middle' }), T(X, 412, `${p.a} of ${p.b * p.n} cells`, { z: 28, f: SUB }));
    return o;
  },
},
{
  title: "Dividing mixed numbers", sub: "Change to an improper fraction first", steps: 4, base: { q: '2 1/4 ÷ 3' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['1 1/5 ÷ 2', '1 3/5 ÷ 4', '2 1/4 ÷ 3', '2 2/3 ÷ 4', '2 1/2 ÷ 5'] }],
  say: (p) => { const [w, a, b, n] = p.q.match(/\d+/g).map(Number), A = w * b + a; return [`We have ${n_(w, 'whole', 'wholes')} and ${a}/${b} more.`, `Cut every whole into pieces of 1/${b}. Now there are ${A} pieces.`, `Share ${A} pieces among ${n} groups: ${n_(A / n, 'piece', 'pieces')} in each group.`, `The quotient is ${A / n}/${b}.`]; },
  ask: ["Why can’t we divide only the fraction part of a mixed number?", "What gets easier when we use an improper fraction?", "Can you tell in advance whether the quotient is more or less than 1?"],
  draw(s, p) {
    const [w, a, b, n] = p.q.match(/\d+/g).map(Number), A = w * b + a, bw = 224, c = bw / b, one = A / n, t = k(s, 2, 2.8), cut = k(s, 1, 1.6), gap = 22, all = A * c + (n - 1) * gap; let o = '';
    for (let i = 0; i < A; i++) {
      const u = Math.floor(i / b), g = Math.floor(i / one), x1 = 34 + u * (bw + 22) + (i % b) * c, x2 = 400 - all / 2 + i * c + g * gap, x = mix(x1, x2, t);
      o += R(x, mix(48, 168, t), c, 74, g ? mix(0, 1, t) > .5 ? CMP_L : CMP : CMP, { s: cut > .05 ? '#fff' : CMP, sw: 1 + 2 * cut });
    }
    o += G(1 - t, ...Array.from({ length: w }, (_, i) => R(34 + i * (bw + 22), 48, bw, 74, 'none', { s: BASE, sw: 3.5 }) + T(34 + i * (bw + 22) + bw / 2, 156, '1', { z: 28, f: BASE, w: 700 })), R(34 + w * (bw + 22), 48, bw, 74, 'none', { s: BASE, sw: 3, d: '6 5' }), row(34 + w * (bw + 22) + a * c / 2, 170, 26, [{ n: a, d: b }], { a: 'middle' }));
    for (let g = 0; g < n; g++) o += G(k(s, 2.7, 3), R(400 - all / 2 + g * (one * c + gap) - 4, 164, one * c + 8, 82, 'none', { s: g ? RULE : INK, sw: g ? 2.5 : 5 }));
    o += G(k(s, 1.3, 1.8) * t, row(400, 98, 40, [w, { n: a, d: b }, '=', { n: A, d: b }], { a: 'middle' }));
    o += G(k(s, 3, 3.5), L(22, 296, 778, 296, RULE), row(400, 366, 46, [w, { n: a, d: b }, `÷ ${n}`, '=', { n: A, d: b }, `÷ ${n}`, '=', { n: one, d: b }], { a: 'middle' }));
    return o;
  },
},
],
pages: [
{ m: [1], t: "Whole number ÷ whole number", q: "If 4 people share 3 pizzas equally, how much does each person get?", pen: "Every piece is the same size!",
  def: "A quotient can be written as a fraction: the dividend is the **numerator** and the divisor is the **denominator**.",
  sec: () => box("Writing quotients as fractions", tb([["Expression", '1 ÷ 3', '2 ÷ 5', '5 ÷ 3'], ["Quotient", '{1/3}', '{2/5}', '{5/3} = 1{2/3}']])),
  wrong: ["What is 3 ÷ 4 as a fraction?", '{4/3}', '{3/4}', "3 divided by 4 must be less than 1. Estimate first whether the quotient is more or less than 1, and you will not mix them up."],
  tell: "Use ‘{1/4}’ to explain why the quotient of 3 ÷ 4 is {3/4}.", st: "From each pizza,",
  easy: { fill: ["1 ÷ 4 as a fraction is [[{1/4}]].", "3 ÷ 4 is [[3]] pieces of {1/4}, so it is [[{3/4}]].", "When we write a quotient as a fraction, the divisor becomes the [[denominator]]."], ex: '2 ÷ 5 = {2/5}', todo: ['4 ÷ 7 = [[{4/7}]]', '7 ÷ 3 = [[{7/3}]] = [[2{1/3}]]'] },
  hard: { p: [["Choose two of the number cards 2, 5 and 9 to make a division. Write the greatest and the least possible quotients as fractions.", "Greatest 9 ÷ 2 = {9/2}, least 2 ÷ 9 = {2/9}"], ["7 L of water is poured equally into 3 bottles, and 9 L into 4 bottles. In which case does one bottle hold more water?", "7 L in 3 bottles ({7/3} > {9/4})"]], make: "Write a division problem whose quotient is a fraction greater than 1 and less than 2." } },
{ m: [2], t: "Fraction ÷ whole number", q: "What can we do with the pieces when the numerator does not divide evenly?", pen: "Same size, smaller pieces",
  def: "Divide the **numerator** by the whole number. If it does not divide evenly, change to an equivalent fraction first.",
  sec: () => two(["When the numerator divides evenly", '<span class="calc">{6/7} ÷ 3 = {6÷3/7} = {2/7}</span>'], ["When it does not divide evenly", '<span class="calc">{3/4} ÷ 2 = {6/8} ÷ 2 = {3/8}</span>']),
  wrong: ["What is {6/8} ÷ 2?", '{6/4}', '{3/8}', "Dividing the denominator makes the pieces bigger. Divide the numerator, the number of pieces."],
  tell: "Explain why we may change {3/4} to {6/8}.", st: "Even if we cut the pieces smaller,",
  easy: { fill: ["{6/7} is [[6]] pieces of {1/7}. Divide by 3 and each group has [[2]] pieces of {1/7}.", "In {3/4}, the numerator 3 does not divide evenly by 2, so change it to [[{6/8}]].", '{6/8} ÷ 2 = [[{3/8}]]'], ex: '{8/9} ÷ 4 = {2/9}', todo: ['{4/5} ÷ 2 = [[{2/5}]]', '{2/3} ÷ 3 = [[{6/9}]] ÷ 3 = [[{2/9}]]'] },
  hard: { p: [["A string {8/9} m long is used completely, with no overlap, to make one square. How many meters long is one side?", '{2/9} m'], ["A number multiplied by 3 is {6/11}. What is that number divided by 2?", "{1/11} (the number is {2/11})"]], make: "Write a division problem that can only be solved by changing to an equivalent fraction." } },
{ m: [3], t: "From division to multiplication", q: "Why is dividing by 2 the same as multiplying by {1/2}?", pen: "Only the divisor changes",
  def: "Fraction ÷ whole number can be changed to fraction × **{1/whole number}**.",
  sec: () => box("Change, then calculate", tb([["Division", '{5/6} ÷ 3', '{7/2} ÷ 4', '{2/5} ÷ 4'], ["Multiplication", '{5/6} × {1/3}', '{7/2} × {1/4}', '{2/5} × {1/4}'], ["Quotient", '{5/18}', '{7/8}', '{2/20} = {1/10}']])),
  wrong: ["How do we write {3/4} ÷ 2 as a multiplication?", '{4/3} × 2', '{3/4} × {1/2}', "Keep the dividend as it is. Change only the divisor, 2, to {1/2}."],
  tell: "Look at the picture and explain why ÷ 2 can be changed to × {1/2}.", st: "One of two equal parts is",
  easy: { fill: ["One of two equal parts is [[{1/2}]] of the whole.", "÷ 2 is the same as × [[{1/2}]].", '{3/4} ÷ 2 = {3/4} × [[{1/2}]] = [[{3/8}]]'], ex: '{2/3} ÷ 5 = {2/3} × {1/5} = {2/15}', todo: ['{5/6} ÷ 3 = {5/6} × [[{1/3}]] = [[{5/18}]]', '{4/7} ÷ 5 = {4/7} × [[{1/5}]] = [[{4/35}]]'] },
  hard: { p: [["A rectangular flower bed has an area of {7/9} m² and a width of 3 m. How many meters long is it?", '{7/27} m'], ["Find the whole number that goes in □: {5/6} ÷ □ = {5/24}.", '4']], make: "Find a fraction ÷ whole number whose quotient is {3/20}, and write a problem for it." } },
{ m: [4], t: "Mixed number ÷ whole number", q: "When wholes and a fraction are mixed, what should we do first?", pen: "Start with an improper fraction!",
  def: "Change the mixed number to an **improper fraction**, then divide.",
  sec: () => two(["Divide the numerator", '<span class="calc">1{3/5} ÷ 4 = {8/5} ÷ 4 = {2/5}</span>'], ["Change to multiplication", '<span class="calc">3{1/2} ÷ 5 = {7/2} × {1/5} = {7/10}</span>']),
  wrong: ["What is 3{6/7} ÷ 3?", '3{2/7}', '{27/7} ÷ 3 = {9/7} = 1{2/7}', "The whole number 3 must be divided too. With an improper fraction you will not forget it."],
  tell: "Explain what is good about changing a mixed number to an improper fraction before dividing.", st: "With an improper fraction,",
  easy: { fill: ["2{1/4} is [[9]] pieces of {1/4}, so it is [[{9/4}]].", "Share 9 pieces among 3 groups and each group has [[3]] pieces.", '2{1/4} ÷ 3 = [[{3/4}]]'], ex: '1{3/5} ÷ 4 = {8/5} ÷ 4 = {2/5}', todo: ['2{2/3} ÷ 4 = [[{8/3}]] ÷ 4 = [[{2/3}]]', '3{1/2} ÷ 5 = [[{7/2}]] × {1/5} = [[{7/10}]]'] },
  hard: { p: [["6 identical books weigh 4{1/2} kg. How many kilograms do 5 of the books weigh?", "3{3/4} kg (one book is {3/4} kg)"], ["Use each of the number cards 2, 3 and 5 once to make the smallest mixed number, then divide it by 4.", '2{3/5} ÷ 4 = {13/20}']], make: "Write a problem where a mixed number must be divided twice to get the answer." } },
],
sum: [['3 ÷ 4', '{3/4}'], ['{6/7} ÷ 3', '{2/7}'], ['{3/4} ÷ 2', '{3/4} × {1/2}'], ['2{1/4} ÷ 3', '{9/4} ÷ 3']],
});
}

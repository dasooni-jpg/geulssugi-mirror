/* 6-2 2단원 소수의 나눗셈 */
{
const wide = 50;   // 자리 하나의 폭
const point = (x, y, f = INK, r = 6) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}"/>`;
// '7.35' → 숫자만 '735' 와 소수점 앞자리 수 1
const cut = (v) => { const [i, f = ''] = v.split('.'); return { d: i + f, at: i.length }; };
unit({
sem: 2, n: 2, t: "Dividing Decimals", sub: "Move both points and use whole numbers",
pal: { a: '#d13a5e', at: '#b52a4c', b: '#1f5fae', al: '#fbdfe6', bl: '#dfeaf8', deep: '#1f62b5', on: '#fff' },
art: () => { let o = ''; const v = [['0', '#8fc0f4'], ['7', '#ffd84d'], ['5', '#ff9db2']]; for (let i = 0; i < 3; i++) o += `<text x="${[50, 128, 178][i]}" y="${[222, 238, 262][i]}" font-size="${[120, 96, 72][i]}" font-weight="850" text-anchor="middle" fill="${v[i][1]}">${v[i][0]}</text>`;
  o += `<circle cx="93" cy="219" r="11" fill="#fff"/><path d="M93 236q16 34 44 32" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 5"/><circle cx="153" cy="262" r="8" fill="#fff"/>`;
  for (let i = 0; i < 22; i++) o += `<path d="M${i * 10} 297v-${i % 10 === 5 ? 20 : i % 5 ? 9 : 14}" stroke="#8fc0f4" stroke-width="2"/>`; return o; },
motions: [
{
  title: "Count the tenths", sub: "From decimals to whole-number division", steps: 4, base: { q: '3.6 ÷ 0.4' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['1.5 ÷ 0.3', '2.4 ÷ 0.6', '3.6 ÷ 0.4', '3.5 ÷ 0.7', '4.8 ÷ 0.8'] }],
  say: (p) => { const [x, y] = p.q.split(' ÷ '), A = Math.round(x * 10), B = Math.round(y * 10); return [`Here are bars worth ${x}. Each full row has length 1.`, `Cut into tenths, there are ${A} tenths.`, `${eun(y)} is ${B} tenths, so make groups of ${B}.`, `That makes ${A / B} groups, so the quotient is ${A / B}.`]; },
  ask: ["Why is there no decimal point in the quotient?", "For 1.68 ÷ 0.24, what should we count?", "Can you name another decimal division with the same quotient as 36 ÷ 4?"],
  draw(s, p) {
    const [x, y] = p.q.split(' ÷ '), A = Math.round(x * 10), B = Math.round(y * 10), n = Math.ceil(A / 10), c = 40, x0 = 30, h = 46, gap = Math.min(76, 400 / n), y0 = 225 - (n * gap - (gap - h)) / 2, t = k(s, 1, 1.7), g = k(s, 2, 2.8); let o = '';
    for (let r = 0; r < n; r++) o += R(x0, y0 + r * gap, 10 * c, h, '#fff', { s: RULE, sw: 2, d: '6 5' });
    for (let i = 0; i < A; i++) { const m = Math.floor(i / B), f = g * (A / B) > m + .3; o += R(x0 + i % 10 * c, y0 + Math.floor(i / 10) * gap, c, h, f ? (m % 2 ? BASE : CMP) : CMP_L); }
    for (let r = 0; r < n; r++) { const m = Math.min(10, A - r * 10); for (let j = 1; j < m; j++) o += L(x0 + j * c, y0 + r * gap, x0 + j * c, y0 + r * gap + h * t, g > .02 ? '#fff' : CMP, 2); o += R(x0, y0 + r * gap, m * c, h, 'none', { s: INK, sw: 3 }); }
    for (let m = 0; m < A / B; m++) { const i = m * B; o += G(clamp(g * (A / B) - m), T(x0 + (i % 10 + .5) * c, y0 + Math.floor(i / 10) * gap + h / 2 + 8, m + 1, { z: 23, f: '#fff', w: 800 })); }
    const X = 474, line = (i, a, b) => G(k(s, i, i + .5), T(X, 84 + (i - 1) * 96, a, { a: 'start', z: 34, w: 700, f: SUB }), T(776, 84 + (i - 1) * 96, b, { a: 'end', z: 34, w: 800 }), L(X, 110 + (i - 1) * 96, 776, 110 + (i - 1) * 96, RULE));
    o += line(1, x, `${A} tenths`) + line(2, y, `${B} tenths`);
    return o + G(k(s, 3, 3.5), T(X, 288, p.q, { a: 'start', z: 32, f: SUB }), T(X, 342, `= ${A} ÷ ${B}`, { a: 'start', z: 38, w: 700 }), T(X, 408, `= ${A / B}`, { a: 'start', z: 58, w: 800, f: CMP }));
  },
},
{
  title: "Move both points the same way", sub: "× 10 or × 100, the quotient stays the same", steps: 4, base: { q: '7.35 ÷ 2.1' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['1.96 ÷ 0.7', '2.52 ÷ 0.6', '3.64 ÷ 1.4', '4.32 ÷ 1.8', '7.35 ÷ 2.1'] }],
  say: (p) => { const [x, y] = p.q.split(' ÷ '); return ["It is hard to divide by a decimal right away.", `Multiply both numbers by 10: ${num(x * 10)} ÷ ${num(y * 10)}. Now the divisor is a whole number.`, `Multiply both numbers by 100: ${num(x * 100)} ÷ ${num(y * 100)}.`, `We multiplied both numbers by the same number, so every quotient is ${num(x / y)}.`]; },
  ask: ["What happens to the quotient if we move only one point?", "Which of the two is easier to calculate?", "How far do we need to move the decimal point?"],
  draw(s, p) {
    const [x, y] = p.q.split(' ÷ ').map(cut), qv = num(p.q.split(' ÷ ')[0] / p.q.split(' ÷ ')[1]), ys = [88, 222, 356], w = 50; let o = '';
    // 숫자는 제자리에 두고 소수점만 k 자리 오른쪽으로
    const put = (v, x0, yy, step, t, f) => { let g = ''; const n = Math.max(v.d.length, v.at + step), first = [...v.d].findIndex((c, i) => c !== '0' || i >= v.at + step - 1);
      for (let i = 0; i < n; i++) if (i >= first) { const add = i >= v.d.length; g += G(add ? k(t, .6, 1) : 1, T(x0 + i * w, yy, add ? '0' : v.d[i], { z: 54, w: 800, f: add ? CMP : INK })); }
      const a = x0 + (v.at - .5) * w, b = x0 + (v.at + step - .5) * w, e = ease(t);
      if (step) { g += G(Math.min(1, t * 2), `<path d="M${a} ${yy + 12}q${(b - a) * e / 2} ${26 * Math.min(1, e * 2)} ${(b - a) * e} 0" fill="none" stroke="${f}" stroke-width="3"/>`, `<circle cx="${a}" cy="${yy - 1}" r="5" fill="#fff" stroke="${SUB}" stroke-width="2"/>`); if (v.at + step < v.d.length || t < .98) g += point(mix(a, b, e), yy - 1, f, 7); }
      else g += point(a, yy - 1, INK, 6); return g; };
    [0, 1, 2].forEach((i) => { const t = i ? clamp((s - i - .15) / .7) : 1, a = i ? k(s, i, i + .3) : k(s, 0, .3), yy = ys[i]; if (a <= 0) return;
      o += G(a, i ? T(24, yy - 9, `× ${10 ** i}`, { a: 'start', z: 28, w: 800, f: i === 1 ? CMP : BASE }) + L(22, yy - 88, 778, yy - 88, RULE) : '', put(x, 150, yy, i, t, i === 1 ? CMP : BASE), T(342, yy - 4, '÷', { z: 48, w: 600 }), put(y, 402, yy, i, t, i === 1 ? CMP : BASE));
      o += G(k(s, 3 + i * .15, 3.4 + i * .15), T(600, yy - 4, '=', { z: 48, w: 600 }), T(700, yy, qv, { z: 60, w: 800, f: CMP })); });
    return o;
  },
},
{
  title: "Long division", sub: "Fill the empty places with 0, then divide", steps: 4, base: { q: '9 ÷ 0.75' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['6 ÷ 0.24', '9 ÷ 0.75', '18 ÷ 1.5', '21 ÷ 3.5', '34 ÷ 4.25'] }],
  say: (p) => { const [x, y] = p.q.split(' ÷ '), m = 10 ** (y.split('.')[1].length); return [`Write ${p.q} as long division. The decimal point of ${x} is after the ones place.`, `Move both decimal points ${m === 10 ? "one place" : "two places"} to the right, and fill the empty places with 0.`, `Divide from the left, just like ${num(x * m)} ÷ ${num(y * m)}.`, `Multiply the quotient by the divisor and check that you get ${i_(x)}.`]; },
  ask: ["Where is the decimal point hiding in a whole number?", "Why is the quotient greater than the dividend?", "How can we check the answer?"],
  draw(s, p) {
    const [xs, ys] = p.q.split(' ÷ '), k0 = ys.split('.')[1].length, m = 10 ** k0, D = Math.round(xs * m), V = Math.round(ys * m), Q = D / V, ds = String(D), len = ds.length, w = wide, X = 214, y0 = 128; let o = '';
    const t = clamp((s - 1.1) / .7), e = ease(t), col = (i) => X + 30 + i * w, dv = ys.replace('.', ''), n = dv.length, vx = (i) => X - 34 - (n - 1 - i) * w, at = n - k0, first = [...dv].findIndex((c) => c !== '0');
    for (let i = 0; i < n; i++) o += G(i < first ? 1 - .8 * t : 1, T(vx(i), y0, dv[i], { z: 48, w: 800, f: BASE }));
    for (let i = 0; i < len; i++) { const add = i >= xs.length; o += G(add ? k(s, 1.6, 1.9) : 1, T(col(i), y0, ds[i], { z: 48, w: 800, f: add ? CMP : INK })); }
    o += `<path d="M${X - 14} ${y0 + 16}q17-28 5-62H${col(len - 1) + 34}" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
    const hop = (a, b, f, show) => (t > 0 ? `<circle cx="${a}" cy="${y0 - 1}" r="5" fill="#fff" stroke="${SUB}" stroke-width="2"/>` + G(1 - k(s, 2, 2.25), `<path d="M${a} ${y0 + 10}q${(b - a) * e / 2} ${22 * Math.min(1, e * 2)} ${(b - a) * e} 0" fill="none" stroke="${f}" stroke-width="3"/>`) : '') + G(show, point(mix(a, b, e), y0 - 1, f, 6.5));
    o += hop(vx(at) - w / 2, vx(n - 1) + w / 2, BASE, 1 - k(s, 1.9, 2)) + hop(col(xs.length) - w / 2, col(len) - w / 2, CMP, 1);
    // 앞에서부터 나누기
    let cur = 0, y = y0, st = 0; const steps = [], qs = String(Q); for (let i = 0; i < len; i++) { cur = cur * 10 + +ds[i]; const q = Math.floor(cur / V); if (steps.length || q) { steps.push({ i, q, pr: q * V, rest: cur - q * V, next: ds[i + 1] }); cur -= q * V; } }
    steps.forEach((v) => { const u = 2 + st * .9 / steps.length, d = .9 / steps.length; st++; const right = (num, i) => [...String(num)].reverse().map((c, j) => [c, i - j]);
      o += G(k(s, u, u + d * .3), T(col(v.i), y0 - 62, v.q, { z: 48, w: 800, f: CMP })); const a = k(s, u + d * .3, u + d * .6), b = k(s, u + d * .6, u + d);
      o += G(a, right(v.pr, v.i).map(([c, j]) => T(col(j), y + 52, c, { z: 42, w: 600, f: SUB })).join(''), L(col(v.i - String(v.pr).length + 1) - 22, y + 64, col(v.i) + 24, y + 64, INK, 2.5));
      o += G(b, right(v.rest || (v.next == null ? 0 : ''), v.i).map(([c, j]) => T(col(j), y + 110, c, { z: 42, w: 700 })).join(''), v.next == null ? '' : T(col(v.i + 1), y + 110, v.next, { z: 42, w: 700 })); y += 110; });
    const R0 = 510; o += G(k(s, 1, 1.5), T(R0, 84, "Move both points", { a: 'start', z: 26, f: SUB }), T(R0, 134, `${D} ÷ ${V}`, { a: 'start', z: 40, w: 800 }));
    o += G(k(s, 2.7, 3), L(R0, 164, 776, 164, RULE), T(R0, 206, "Quotient", { a: 'start', z: 26, f: SUB }), T(R0, 266, Q, { a: 'start', z: 60, w: 800, f: CMP }));
    return o + G(k(s, 3.1, 3.5), L(R0, 296, 776, 296, RULE), T(R0, 338, "Check", { a: 'start', z: 26, f: SUB }), T(R0, 386, `${ys} × ${Q} = ${xs}`, { a: 'start', z: 34, w: 800 }));
  },
},
{
  title: "Rounding the quotient", sub: "Zoom in on the number line", steps: 4, base: { q: '8 ÷ 3' },
  set: [{ k: 'q', name: "Division", unit: '', list: ['8 ÷ 3', '10 ÷ 7', '7 ÷ 6', '9 ÷ 7', '20 ÷ 9'] }],
  say: (p) => { const [a, b] = p.q.split(' ÷ '), v = a / b, d = String(v).slice(0, 5); return [`${p.q} = ${d}…, so it does not divide evenly.`, `Between ${wa(Math.floor(v))} and ${Math.floor(v) + 1}, it is closer to ${v.toFixed(0)}. To the nearest whole number, it is ${v.toFixed(0)}.`, `Zoom in 10 times. To the nearest tenth, it is ${v.toFixed(1)}.`, `Zoom in once more. To the nearest hundredth, it is ${v.toFixed(2)}.`]; },
  ask: ["What does the middle mark tell us?", "Why is it enough to look at just the next digit?", "Which place gives the most accurate value?"],
  draw(s, p) {
    const [a, b] = p.q.split(' ÷ '), v = a / b, ds = String(v).slice(0, 5), x0 = 42, w = 480, ys = [122, 246, 370]; let o = row(x0, 36, 34, [a, '÷', b, '=', { t: `${ds}…`, f: CMP, w: 800 }]);
    const names = ["Nearest whole", "Nearest tenth", "Nearest hundredth"];
    ys.forEach((y, i) => {
      const u = 10 ** -i, lo = Math.floor(v / u + 1e-9) * u, pos = (v - lo) / u, a1 = i ? k(s, i + 1, i + 1.6) : k(s, 0, .4), r = k(s, i + 1.5, i + 1.9), X = x0 + pos * w, up = pos >= .5; if (a1 <= 0) return; let g = '';
      if (i) { const pu = u * 10, pl = Math.floor(v / pu + 1e-9) * pu, q0 = x0 + (lo - pl) / pu * w, q1 = q0 + w / 10, yy = ys[i - 1]; g += `<path d="M${q0.toFixed(1)} ${yy + 2}L${mix(q0, x0, a1).toFixed(1)} ${mix(yy, y, a1).toFixed(1)}H${mix(q1, x0 + w, a1).toFixed(1)}L${q1.toFixed(1)} ${yy + 2}z" fill="${BASE_L}" opacity=".75"/>` + R(q0, yy - 7, w / 10, 14, BASE, { o: .35 }); }
      const f = i ? k(a1, .6, 1) : 1; let l = L(x0, y, x0 + w, y, INK, 3.5); for (let j = 0; j <= 10; j++) { const z = j % 10 ? j === 5 ? 13 : 8 : 16; l += L(x0 + j * w / 10, y - z, x0 + j * w / 10, y + z, j === 5 ? BASE : INK, j % 10 ? 2 : 3.5); }
      l += T(x0, y + 42, lo.toFixed(i), { z: 27, w: 700 }) + T(x0 + w, y + 42, (lo + u).toFixed(i), { z: 27, w: 700 });
      const e = up ? x0 + w : x0, tip = mix(X, e, r); l += r > .03 ? `<path d="M${X.toFixed(1)} ${y - 16}Q${((X + tip) / 2).toFixed(1)} ${(y - 16 - Math.min(26, Math.abs(tip - X) * .4)).toFixed(1)} ${tip.toFixed(1)} ${y - 18}" fill="none" stroke="${CMP}" stroke-width="4" stroke-linecap="round"/>` : '';
      l += `<circle cx="${X.toFixed(1)}" cy="${y}" r="9" fill="${CMP}" stroke="#fff" stroke-width="3"/>`;
      o += g + G(f, l) + G(r, T(566, y - 16, names[i], { a: 'start', z: 24, f: SUB }), T(566, y + 32, v.toFixed(i), { a: 'start', z: 48, w: 800, f: CMP }));
    });
    return o;
  },
},
{
  title: "Sharing with some left over", sub: "Stop at a whole-number quotient", steps: 4, base: { t: '10.7', n: 3 },
  set: [{ k: 't', name: "Ribbon length", unit: 'm', list: ['7.4', '8.3', '10.7', '12.5', '14.6'] }, { k: 'n', name: "One share", unit: 'm', min: 2, max: 4, step: 1 }],
  say: (p) => { const q = Math.floor(p.t / p.n), r = num(p.t - q * p.n); return [`We share ${p.t} m of ribbon, ${p.n} m for each person.`, `Cut ${p.n} m at a time. Only full pieces can be given.`, `${n_(q, 'person', 'people')} ${c_(q, 'gets', 'get')} a piece, and ${r} m is left.`, "In long division, the decimal point of the leftover lines up with the point in the dividend."]; },
  ask: ["Why can’t one more person get the ribbon that is left?", "Can the leftover be greater than the divisor?", "How can we check the answer?"],
  draw(s, p) {
    const n = p.n, q = Math.floor(p.t / n), r = num(p.t - q * n), x0 = 36, W1 = 728, S = W1 / p.t, y = 64, h = 74, t = k(s, 1, 1.7), g = 10; let o = '';
    const tight = (W1 - q * g) / p.t, sc = mix(S, tight, t);
    for (let i = 0; i < q; i++) { const x = x0 + i * (n * sc + g * t); o += R(x, y, n * sc, h, t > .5 ? CMP : CMP_L, { s: CMP, sw: 3, r: 2 }); for (let j = 1; j < n; j++) o += L(x + j * sc, y + h - 14, x + j * sc, y + h, t > .5 ? '#fff' : CMP, 2.5); o += G(k(s, 1.4, 1.9), T(x + n * sc / 2, y + h / 2 + 10, `${n} m`, { z: 28, f: '#fff', w: 800 }), T(x + n * sc / 2, y + h + 32, `${i + 1}`, { z: 25, f: SUB })); }
    const xr = x0 + q * (n * sc + g * t), out = k(s, 2, 2.4); o += R(xr, y, r * sc, h, out > .5 ? BASE_L : CMP_L, { s: out > .5 ? BASE : CMP, sw: 3, r: 2, d: out > .5 ? '7 5' : '' });
    o += G(1 - t, brace(x0, x0 + W1, y - 16), T(400, y - 26, `${p.t} m`, { z: 28, w: 800 })) + G(out, T(Math.min(xr + r * sc / 2, 738), y - 14, `${r} m`, { z: 27, f: BASE, w: 800 }));
    // 세로셈: 일의 자리까지만 나눔
    const v = String(p.t), dg = v.replace('.', ''), it = v.split('.')[0].length, w = 46, X = 104, y0 = 288, col = (i) => X + 26 + i * w, dot = (yy, f) => point(col(it) - w / 2, yy - 1, f, 5), a = k(s, 3, 3.3), b = k(s, 3.3, 3.6), c = k(s, 3.6, 3.9), right = (num, i, yy, o2) => [...String(num)].reverse().map((ch, j) => T(col(i - j), yy, ch, o2)).join('');
    o += G(k(s, 2.6, 3), L(22, 200, 778, 200, RULE), T(X - 40, y0, n, { z: 38, w: 800, f: CMP }), [...dg].map((ch, i) => T(col(i), y0, ch, { z: 38, w: 800 })).join(''), dot(y0, INK), `<path d="M${X - 14} ${y0 + 12}q14-24 4-52H${col(dg.length - 1) + 28}" fill="none" stroke="${INK}" stroke-width="3"/>`);
    o += G(a, right(q, it - 1, y0 - 52, { z: 38, w: 800, f: CMP })) + G(b, right(q * n, it - 1, y0 + 48, { z: 38, w: 600, f: SUB }), L(col(0) - 22, y0 + 60, col(dg.length - 1) + 24, y0 + 60, INK, 2.5)) + G(c, right(String(r).replace('.', '').padStart(2, '0'), dg.length - 1, y0 + 106, { z: 38, w: 800, f: BASE }), dot(y0 + 106, BASE), `<path d="M${col(it) - w / 2} ${y0 + 16}V${y0 + 90}" stroke="${BASE}" stroke-width="2" stroke-dasharray="4 5"/>`);
    const R0 = 380; o += G(out, T(R0, 252, "People", { a: 'start', z: 26, f: SUB }), T(776, 254, `${q}`, { a: 'end', z: 40, w: 800, f: CMP }), L(R0, 276, 776, 276, RULE), T(R0, 322, "Ribbon left", { a: 'start', z: 26, f: SUB }), T(776, 324, `${r} m`, { a: 'end', z: 40, w: 800, f: BASE }));
    return o + G(c, L(R0, 346, 776, 346, RULE), T(776, 396, `${n} × ${q} + ${r} = ${p.t}`, { a: 'end', z: 30, w: 700 }));
  },
},
],
pages: [
{ m: [1], t: "Dividing by counting tenths", q: "If we cut 3.6 m of ribbon into 0.4 m pieces, how many pieces do we get?", pen: "Count tenths: whole numbers!",
  def: "Write both numbers as **how many** 0.1s or 0.01s, and it becomes whole-number division.",
  sec: () => box("Changing to whole-number division", tb([["Division", '3.6 ÷ 0.4', '9.2 ÷ 2.3', '1.68 ÷ 0.24'], ["Count in", '0.1', '0.1', '0.01'], ["Quotient", '36 ÷ 4 = 9', '92 ÷ 23 = 4', '168 ÷ 24 = 7']])),
  wrong: ["What is 4.8 ÷ 0.6?", '0.8', '48 ÷ 6 = 8', "There are 48 tenths in groups of 6, so there are 8 groups. The quotient counts groups, so it is not in tenths."],
  tell: "Use ‘0.1’ to explain why 3.6 ÷ 0.4 and 36 ÷ 4 have the same quotient.", st: "In 3.6 there are",
  easy: { fill: ["3.6 is [[36]] tenths, and 0.4 is [[4]] tenths.", '3.6 ÷ 0.4 = [[36]] ÷ [[4]] = [[9]]', "For 1.68 ÷ 0.24, count how many [[0.01]]s there are and calculate [[168]] ÷ 24."], ex: '2.4 ÷ 0.3 = 24 ÷ 3 = 8', todo: ['5.6 ÷ 0.7 = [[56]] ÷ [[7]] = [[8]]', '1.44 ÷ 0.12 = [[144]] ÷ [[12]] = [[12]]'] },
  hard: { p: [["A wire 25.2 cm long is used to make equilateral triangles with sides of 0.7 cm. How many triangles can be made at most?", "12 triangles (2.1 cm each)"], ["A number divided by 0.8 is 6. What is that number divided by 0.6?", "8 (the number is 4.8)"]], make: "Write a decimal ÷ decimal problem with a quotient of 15." } },
{ m: [2], t: "Move both points the same way", q: "How do we divide decimals with different numbers of places?", pen: "Both by the same amount!",
  def: "Multiply the dividend and the divisor **both by 10 or both by 100**, and the quotient does not change.",
  sec: () => two(["Both × 10", '<span class="calc">7.35 ÷ 2.1 = 73.5 ÷ 21 = 3.5</span>'], ["Both × 100", '<span class="calc">7.35 ÷ 2.1 = 735 ÷ 210 = 3.5</span>']),
  wrong: ["What is 2.52 ÷ 0.6?", '252 ÷ 6 = 42', '25.2 ÷ 6 = 4.2', "The first number was multiplied by 100 and the second by 10. Move both points the same number of places to keep the quotient."],
  tell: "Explain why we move the point until the divisor is a whole number.", st: "If the divisor is a whole number,",
  easy: { fill: ["Multiply 7.35 and 2.1 both by 10 to get [[73.5]] and [[21]].", '7.35 ÷ 2.1 = 73.5 ÷ 21 = [[3.5]]', "Multiplying both numbers by the same number other than 0 keeps the quotient [[the same]]."], ex: '3.64 ÷ 1.4 = 36.4 ÷ 14 = 2.6', todo: ['4.32 ÷ 1.8 = [[43.2]] ÷ [[18]] = [[2.4]]', '1.96 ÷ 0.7 = [[19.6]] ÷ [[7]] = [[2.8]]'] },
  hard: { p: [["648 ÷ 27 = 24. Use this to find the quotients of 6.48 ÷ 2.7 and 64.8 ÷ 0.27.", ['2.4', '240']], ["A rectangle has an area of 8.64 cm² and a height of 2.4 cm. How many centimeters is its perimeter?", "12 cm (width 3.6 cm)"]], make: "Make three divisions with different numbers but the same quotient, and write a problem for one of them." } },
{ m: [3], t: "Whole number ÷ decimal", q: "A whole number shows no decimal point. How do we move it?", pen: "Fill empty places with 0",
  def: "**Write a 0 at the end** of the whole number for each place the point of the divisor moves.",
  sec: () => box("Dividing with extra zeros", tb([["Division", '21 ÷ 3.5', '9 ÷ 0.75', '34 ÷ 4.25'], ["New form", '210 ÷ 35', '900 ÷ 75', '3400 ÷ 425'], ["Quotient", '6', '12', '8']])),
  wrong: ["What is 18 ÷ 1.5?", '18 ÷ 15 = 1.2', '180 ÷ 15 = 12', "Only the divisor was multiplied by 10. Multiply 18 by 10 too, to get 180."],
  tell: "Without calculating, how can you tell whether 12 ÷ 0.4 is greater or less than 12? Explain.", st: "0.4 is",
  easy: { fill: ["To make 0.75 a whole number, multiply by [[100]].", "Multiply 9 by 100 too, to get [[900]].", '9 ÷ 0.75 = [[900]] ÷ [[75]] = [[12]]'], ex: '7 ÷ 0.5 = 70 ÷ 5 = 14', todo: ['21 ÷ 3.5 = [[210]] ÷ [[35]] = [[6]]', '6 ÷ 0.24 = [[600]] ÷ [[24]] = [[25]]'] },
  hard: { p: [["45 kg of rice is packed in bags of 2.5 kg, and all the bags are sold for ₩9,000 each. How much money is that in all?", "₩162,000 (18 bags)"], ["Use each of the number cards 2, 6 and 8 once to make (two-digit number) ÷ 0.□. What is the greatest possible quotient?", '430 (86 ÷ 0.2)']], make: "Write a division problem where the divisor is less than 1, so the quotient gets bigger." } },
{ m: [4], t: "Rounding the quotient", q: "How do we write a quotient that does not divide evenly?", pen: "Look one place further!",
  def: "Look at the digit in the **very next place**: 5 or more, round up; 4 or less, round down.",
  sec: () => box("Which place should we round to?", tb([["Quotient", "Nearest whole", "Nearest tenth", "Nearest hundredth"], ['2.666…', '3', '2.7', '2.67'], ['1.428…', '1', '1.4', '1.43']])),
  wrong: ["What is the quotient 2.666… to the nearest tenth?", '2.6', '2.7', "Do not just drop the digits after it. Look at the 6 in the hundredths place and round up."],
  tell: "Think of a number line and explain why 2.666… is closer to 2.7 than to 2.6.", st: "Halfway between 2.6 and 2.7 is",
  easy: { fill: ["To round to the nearest tenth, look at the digit in the [[hundredths]] place.", "The hundredths digit of 2.666… is [[6]], so round up.", "The quotient of 8 ÷ 3 to the nearest tenth is [[2.7]]."], ex: "1.428… to the nearest tenth → 1.4", todo: ["3.571… to the nearest whole number → [[4]]", "3.571… to the nearest hundredth → [[3.57]]"] },
  hard: { p: [["Thunder was heard 8.8 seconds after lightning struck 3 km away. How many kilometers did the sound travel in 1 second? Round to the nearest hundredth.", '0.34 km'], ["A quotient rounded to the nearest tenth is 4.3. Which of 4.24, 4.25, 4.349 and 4.35 could be the quotient? Find them all.", '4.25, 4.349']], make: "Write a real-life problem that shows why we need to round a quotient." } },
{ m: [5], t: "Sharing with some left over", q: "If each person gets 3 m, how many people can share 10.7 m of ribbon?", pen: "People come in whole numbers!",
  def: "Find the quotient **only as a whole number**, and line up the point of the leftover with the point in the dividend.",
  sec: () => two(["How many people?", "The whole-number quotient of 10.7 ÷ 3 is 3, so 3 people."], ["How much is left?", '<span class="calc">10.7 − 3 × 3 = 1.7 (m)</span>']),
  wrong: ["10.7 L of water is poured into 3 bottles, 3 L each. How much is left?", '17 L', '1.7 L', "The leftover must be less than the divisor, 3. Line the point up with the point in 10.7."],
  tell: "Explain why we do not say that 3.5 people can share.", st: "The number of people is",
  easy: { fill: ["The whole-number quotient of 10.7 ÷ 3 is [[3]].", "The ribbon given out is 3 × [[3]] = [[9]] (m).", "The ribbon left is 10.7 − 9 = [[1.7]] (m)."], ex: "8.3 L, 2 L each → 4 bottles, 0.3 L left", todo: ["14.6 kg, 4 kg each → [[3]] bags, [[2.6]] kg left", "25.4 m, 6 m each → [[4]] people, [[1.4]] m left"] },
  hard: { p: [["A cart can carry up to 8 kg at a time. At least how many trips does it take to move 62.3 kg of sand?", "8 trips"], ["37.5 kg of strawberries are packed in boxes of 5 kg, and the rest in bags of 0.5 kg. How many boxes and how many bags are there?", ["7 boxes", "5 bags"]]], make: "Write a division problem that also asks for the amount left over." } },
],
sum: [['3.6 ÷ 0.4', '36 ÷ 4'], ['7.35 ÷ 2.1', '73.5 ÷ 21'], ["Rounded quotient", '2.67'], ["Amount left", '1.7 m']],
});
}

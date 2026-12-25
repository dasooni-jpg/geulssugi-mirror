/* 6-2 5단원 원의 둘레와 넓이 */
{
const PI = 3.14, TAU = Math.PI * 2;
const ci = (x, y, r, f, o = {}) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(0, r).toFixed(1)}" fill="${f}"${o.s ? ` stroke="${o.s}" stroke-width="${o.sw || 3}"` : ''}${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
const P = (x, y, r, a) => `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`;
const arc = (x, y, r, a, b, c, sw) => b - a < .01 ? '' : b - a > TAU - .01 ? ci(x, y, r, 'none', { s: c, sw }) : `<path d="M${P(x, y, r, a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(x, y, r, b)}" fill="none" stroke="${c}" stroke-width="${sw}"/>`;
const pie = (x, y, r, a, b, f, st = '#fff', sw = 1.5) => `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${P(x, y, r, a)}A${r.toFixed(1)} ${r.toFixed(1)} 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(x, y, r, b)}z" fill="${f}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const KINDS = ["Four corners", "Move a half circle", "Ring"];
unit({
sem: 2, n: 5, t: "Circles: Around and Inside", sub: "Roll it for around, cut it for inside",
pal: { a: '#d3422f', at: '#b53322', b: '#176d8a', al: '#fbe0dc', bl: '#d9eef4', deep: '#8fd0e6', on: '#1b2230' },
art: () => { let o = ''; const n = 12, r = 57; for (let i = 0; i < n; i++) o += pie(105, 184, r, i / n * TAU, (i + 1) / n * TAU, i < 6 ? '#d3422f' : '#176d8a', '#8fd0e6', 2); const w = 2 * 56 * Math.sin(Math.PI / n); for (let i = 0; i < 17; i++) { const up = i % 2, x = -12 + i * w / 2, a = (up ? 1 : -1) * Math.PI / 2; o += pie(x, up ? 251 : 251 + 56, 56, a - Math.PI / n, a + Math.PI / n, up ? '#d3422f' : '#176d8a', '#8fd0e6', 2); } return o; },
motions: [
{
  title: "How many diameters around?", sub: "Roll once and measure", steps: 4, base: { d: 4 }, set: [{ k: 'd', name: "Diameter", unit: 'cm', min: 1, max: 20, step: 1 }],
  say: (p) => [`Here is a circle with a diameter of ${p.d} cm. The distance around it is the circumference.`, `Roll it once. The distance it rolls is the circumference, about ${num(p.d * PI)} cm.`, "Measure with the diameter: it fits 3 times, with a bit left over.", `Circumference ÷ diameter is ${num(p.d * PI)} ÷ ${p.d} = 3.14. This number is called pi.`],
  ask: ["If we change the diameter, does 3.14 change too?", "Can the circumference be shorter than 3 diameters?", "Why is the distance rolled equal to the circumference?"],
  draw(s, p) {
    const R1 = 88, D = R1 * 2, x0 = 112, y = 232, t = k(s, 1, 1.95), a = t * TAU, cx = x0 + a * R1, cy = y - R1, C = TAU * R1, u = k(s, 2, 2.8), v = String(num(p.d * PI)); let o = '';
    o += L(20, y, 780, y, RULE, 3) + (t > 0 ? ci(x0, cy, R1, 'none', { s: RULE, sw: 2.5, d: '6 6' }) : '');
    o += ci(cx, cy, R1, BASE_L) + (t < .999 ? arc(cx, cy, R1, Math.PI / 2 - (TAU - a), Math.PI / 2, CMP, 8) : ci(cx, cy, R1, 'none', { s: BASE, sw: 3 })) + L(x0, y, x0 + a * R1, y, CMP, 9);
    const m = Math.PI / 2 + a, dx = Math.cos(m) * R1, dy = Math.sin(m) * R1; o += L(cx - dx, cy - dy, cx + dx, cy + dy, BASE, 5) + ci(cx, cy, 6, INK) + ci(cx + dx, cy + dy, 9, CMP, { s: '#fff', sw: 3 });
    o += T(cx + 10, cy + 9, t < .02 || t > .98 ? `${p.d} cm` : '', { a: 'start', z: 24, w: 700, f: BASE });
    for (let i = 0; i < 4; i++) { const f = clamp(u * 4 - i); if (f > 0) { const len = i < 3 ? D * f : (C - 3 * D) * f, x = x0 + i * D; o += L(x + 2, y + 34, x + Math.max(4, len) - 2, y + 34, i < 3 ? BASE : CMP, 9) + G(f, T(i < 3 ? x + D / 2 : x + 14, y + 68, i < 3 ? `${i + 1}` : "a bit", { z: 25, w: 700, f: i < 3 ? BASE : CMP })); } }
    o += G(k(s, 1.8, 2) * (1 - k(s, 2.7, 3)), T(400, 390, `Circumference ${v} cm`, { z: 40, w: 800, f: CMP }));
    return o + G(k(s, 3, 3.5), L(22, 324, 778, 324, RULE), row(400, 388, 44, [{ t: v, f: CMP }, '÷', { t: p.d, f: BASE }, '=', { t: '3.14', w: 800, z: 56 }], { a: 'middle' }));
  },
},
{
  title: "Circumference and diameter", sub: "Unroll the edge into a straight line", steps: 4, base: { d: 5, m: 2 }, set: [{ k: 'd', name: "Diameter of the small circle", unit: 'cm', min: 1, max: 20, step: 1 }, { k: 'm', name: "Big circle: diameter ×", unit: "", min: 2, max: 3, step: 1 }],
  say: (p) => [`A circle with a diameter of ${p.d} cm has a circumference of ${p.d} × 3.14 = ${num(p.d * PI)} cm.`, `Draw a circle with ${p.m} times the diameter: ${p.d * p.m} cm.`, `Unroll the edge, and the circumference is ${p.m} times as long too: ${num(p.d * p.m * PI)} cm.`, "Going back, divide the circumference by 3.14 to find the diameter."],
  ask: ["If the diameter is 3 times as long, what about the circumference?", "If we know only the radius, what should we do first?", "If we measure around a tree, can we find how thick it is?"],
  draw(s, p) {
    const m = p.m, x0 = 36, C2 = 700, D2 = C2 / Math.PI, D1 = D2 / m, y1 = D1 + 16, y2 = Math.min(396, y1 + 34 + D2), c1 = num(p.d * PI), c2 = num(p.d * m * PI); let o = '';
    // 원둘레의 실을 바닥에 펴기
    const wheel = (D, y, t, f, l) => { const r = D / 2, cx = x0 + r, a = t * TAU, len = a * r; return ci(cx, y - r, r, f) + (t < .999 ? arc(cx, y - r, r, Math.PI / 2 - (TAU - a), Math.PI / 2, CMP, 7) : ci(cx, y - r, r, 'none', { s: RULE, sw: 2.5, d: '6 6' })) + (len > 1 ? L(cx - r * t, y, cx - r * t + len, y, CMP, 8) : '') + L(x0, y - r, x0 + D, y - r, BASE, 4.5) + T(cx, y - r - 10, l, { z: D < 90 ? 21 : 27, w: 800, f: BASE }); };
    o += G(k(s, 0, .3), wheel(D1, y1, k(s, .3, .95), BASE_L, `${p.d} cm`)) + G(k(s, .7, 1), T(x0 + D1 + 28, y1 - 30, `${p.d} × 3.14 = ${c1} (cm)`, { a: 'start', z: 32, w: 700 }));
    o += G(k(s, 1, 1.5), wheel(D2, y2, k(s, 2, 2.8), BASE_L, `${p.d * m} cm`)) + G(k(s, 2.6, 3), T(x0 + D2 + 28, y2 - 30, `${p.d * m} × 3.14 = ${c2} (cm)`, { a: 'start', z: 34, w: 700 }));
    const X = x0 + D2 + 28, Y = y2 - (m === 2 ? 150 : 172); o += G(k(s, 3, 3.5), R(X - 6, Y - 38, 780 - X, 92, CMP_L), T(X + 12, Y - 4, "Diameter", { a: 'start', z: 24, f: SUB }), T(X + 12, Y + 36, `${c2} ÷ 3.14 = ${p.d * m} (cm)`, { a: 'start', z: 34, w: 800, f: CMP }));
    return o;
  },
},
{
  title: "Estimating the area of a circle", sub: "Between an inner and an outer square", steps: 4, base: { r: 10 }, set: [{ k: 'r', name: "Radius", unit: 'cm', min: 2, max: 10, step: 1 }],
  say: (p) => { const r = p.r; return [`A circle with a radius of ${r} cm is drawn on a grid of 1 cm² squares.`, `The inner square has diagonals of ${2 * r} cm, so its area is ${2 * r * r} cm².`, `The outer square has sides of ${2 * r} cm, so its area is ${4 * r * r} cm².`, `The area of the circle is more than ${2 * r * r} cm² and less than ${4 * r * r} cm².`]; },
  ask: ["Which one does the area of the circle look closer to?", "How would the estimate change with hexagons inside and outside?", "What gets better when the grid squares are smaller?"],
  draw(s, p) {
    const r = p.r, cx = 222, cy = 225, R1 = 186, u = R1 / r, i = k(s, 1, 1.5), e = k(s, 2, 2.5), f = k(s, 3, 3.4); let o = '', g = '';
    for (let j = -r; j <= r; j++) g += L(cx + j * u, cy - R1, cx + j * u, cy + R1, '#d8dee7', 1.4) + L(cx - R1, cy + j * u, cx + R1, cy + j * u, '#d8dee7', 1.4);
    o += G(e, R(cx - R1, cy - R1, R1 * 2, R1 * 2, BASE_L)) + ci(cx, cy, R1, f > .4 ? '#f6b8ac' : '#fff') + g + G(i, `<path d="M${cx} ${cy - R1}L${cx + R1} ${cy}L${cx} ${cy + R1}L${cx - R1} ${cy}z" fill="${CMP}" fill-opacity="${mix(.85, .55, f)}" stroke="${CMP}" stroke-width="4"/>`) + G(e, R(cx - R1, cy - R1, R1 * 2, R1 * 2, 'none', { s: BASE, sw: 5 })) + ci(cx, cy, R1, 'none', { s: INK, sw: 5 });
    o += G(1 - i, L(cx, cy, cx + R1, cy, BASE, 5), T(cx + R1 / 2, cy - 14, `${r} cm`, { z: 28, w: 800, f: BASE }), ci(cx, cy, 6, INK));
    const X = 462, line = (t, y, a, b, c, col) => G(t, T(X, y, a, { a: 'start', z: 27, f: SUB }), T(X, y + 42, b, { a: 'start', z: 29, w: 600 }), T(776, y + 44, c, { a: 'end', z: 34, w: 800, f: col }), L(X, y + 64, 776, y + 64, RULE));
    o += line(i, 66, "Inner square", `${2 * r} × ${2 * r} ÷ 2`, 2 * r * r, CMP) + line(e, 186, "Outer square", `${2 * r} × ${2 * r}`, 4 * r * r, BASE);
    return o + G(f, T(X, 306, "Area of the circle, cm²", { a: 'start', z: 27, f: SUB }), fit(619, 366, 40, [{ t: 2 * r * r, f: CMP }, '<', { t: "Circle", w: 800 }, '<', { t: 4 * r * r, f: BASE }], 326));
  },
},
{
  title: "Cut and rearrange to find the area", sub: "From a circle to a rectangle", steps: 4, base: { n: 16, r: 5 }, set: [{ k: 'n', name: "Number of pieces", unit: "", list: [8, 16, 32, 64] }, { k: 'r', name: "Radius", unit: 'cm', min: 1, max: 20, step: 1 }],
  say: (p) => [`Cut a circle with a radius of ${p.r} cm into ${p.n} equal pieces.`, "Fit the top pieces and the bottom pieces together, pointing opposite ways.", `It gets close to a rectangle: half the circumference wide and one radius high.`, `The area of the circle is radius × radius × 3.14 = ${num(p.r * p.r * PI)} cm².`],
  ask: ["What shape does it get closer to when we cut smaller pieces?", "Why is the width only half of the circumference?", "Why does the area stay the same after we cut and rearrange?"],
  draw(s, p) {
    const n = p.n, R1 = 118, cx = 140, cy = 136, h = Math.PI / n, w = 2 * R1 * Math.sin(h), hh = R1 * Math.cos(h), x0 = 348 + (Math.PI * R1 - w * n / 2) / 2, y0 = cy - R1 / 2, op = k(s, .2, .7); let o = ci(cx, cy, R1, 'none', { s: RULE, sw: 2.5, d: '6 6' }), g = '';
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI + (i + .5) * TAU / n, top = i < n / 2, j = top ? i : n - 1 - i, t = k(s, 1 + j / (n / 2) * .35, 1.6 + j / (n / 2) * .35), a = mix(a0, top ? -Math.PI / 2 : Math.PI / 2, t), burst = op * (1 - t) * 6;
      const tx = x0 + j * w + (top ? w / 2 : w), ty = top ? y0 + hh : y0, ax = mix(cx + Math.cos(a0) * burst, tx, t), ay = mix(cy + Math.sin(a0) * burst, ty, t);
      g += pie(ax, ay, R1, a - h, a + h, top ? CMP : BASE, '#fff', n > 40 ? .7 : 1.5);
    }
    o += g + G(1 - k(s, .8, 1), L(cx, cy, cx + R1, cy, '#fff', 5), T(cx + 60, cy - 12, `${p.r} cm`, { z: 25, w: 800, f: '#fff' }));
    const L1 = x0, W1 = w * n / 2, q = k(s, 2, 2.5); o += G(q, brace(L1, L1 + W1, y0 - 34, INK), T(L1 + W1 / 2, y0 - 46, "half the circumference", { z: 28, w: 800 }), L(L1 + W1 + w / 2 + 14, y0, L1 + W1 + w / 2 + 14, y0 + hh, BASE, 5), T(L1 + W1 / 2, y0 + hh + 44, `height = radius ${p.r} cm`, { z: 27, w: 700, f: BASE }), L(cx, cy, cx, cy - R1, BASE, 5), ci(cx, cy, 6, INK));
    o += G(k(s, 2.5, 2.9), fit(400, 288, 29, [{ t: "half the circumference", w: 600 }, '=', "radius × 2 × 3.14 ÷ 2", '=', "radius × 3.14"], 760));
    return o + G(k(s, 3, 3.5), L(22, 318, 778, 318, RULE), T(400, 360, "Area of a circle = radius × radius × 3.14", { z: 32, w: 700 }), row(400, 408, 38, [`${p.r} × ${p.r} × 3.14`, '=', { t: `${num(p.r * p.r * PI)} cm²`, f: CMP, w: 800, z: 42 }], { a: 'middle' }));
  },
},
{
  title: "Area of the shaded part", sub: "Collect, move, subtract", steps: 4, base: { q: KINDS[0], r: 10 }, set: [{ k: 'q', name: "Shape", unit: '', list: KINDS }, { k: 'r', name: "Radius", unit: 'cm', min: 2, max: 20, step: 1 }],
  say: (p) => { const r = p.r, i = KINDS.indexOf(p.q), S = 4 * r * r, C = num(r * r * PI); return [
    [`This square has sides of ${2 * r} cm, and its four corners are cut away.`, `Take away the four corners of the square.`, `Put the 4 pieces together, and they make one circle with a radius of ${r} cm.`, `Square minus circle: ${S} − ${C} = ${num(S - r * r * PI)} cm².`],
    [`A half circle sticks out on one side and is cut out on the other.`, "Take off the half circle that sticks out.", "Move it into the gap, and it fits exactly.", `Now it is a square with sides of ${2 * r} cm, so the area is ${S} cm².`],
    [`This circle has a radius of ${2 * r} cm and is empty in the middle.`, `The empty part is a circle with a radius of ${r} cm.`, "Take the small circle away from the big circle.", `Subtract the areas: ${num(S * PI)} − ${C} = ${num(3 * r * r * PI)} cm².`]][i]; },
  ask: ["Why doesn’t the area change when we move a piece?", "Which area should we find first?", "Is there another way to find it?"],
  draw(s, p) {
    const i = KINDS.indexOf(p.q), r = p.r, S = 4 * r * r, C = num(r * r * PI), a = k(s, 1, 1.7), b = k(s, 2, 2.8), f = k(s, 3, 3.5), H = Math.PI / 2; let o = '';
    if (i === 0) { const x = 44, y = 46, z = 250, q = z / 2, gx = 580, gy = 171;
      o += R(x, y, z, z, CMP) + [[x, y, 0], [x + z, y, 1], [x + z, y + z, 2], [x, y + z, 3]].map(([X, Y, j]) => { const away = a * 12 * (1 - b), tx = mix(X + away * [-1, 1, 1, -1][j], gx, b), ty = mix(Y + away * [-1, -1, 1, 1][j], gy, b); return pie(X, Y, q, j * H, (j + 1) * H, '#fff', CMP, 0) + pie(X, Y, q, j * H, (j + 1) * H, 'none', '#e7a79e', 2) + G(k(s, .9, 1.2), pie(tx, ty, q, j * H, (j + 1) * H, BASE, '#fff', 2.5)); }).join('');
      o += R(x, y, z, z, 'none', { s: INK, sw: 3.5 }) + T(x + q, y + z + 46, `${2 * r} cm`, { z: 27, w: 700 }) + G(k(s, 2.7, 3), T(gx, gy + q + 46, `circle with radius ${r} cm`, { z: 27, w: 700, f: BASE }));
      o += G(f, L(22, 366, 778, 366, RULE), row(400, 408, 40, [{ t: S }, '−', { t: C, f: BASE }, '=', { t: `${num(S - r * r * PI)} cm²`, f: CMP, w: 800, z: 46 }], { a: 'middle' })); }
    if (i === 1) { const z = 224, q = z / 2, x = 170, y = 62, cy = y + q, mx = mix(0, z, b), up = Math.sin(b * Math.PI) * -30, sx = -a * 16 * (1 - b), done = b > .99; o += `<path d="M${x} ${y}H${x + z}A${q} ${q} 0 0 0 ${x + z} ${y + z}H${x}z" fill="${CMP}"/>` + `<path d="M${x + z} ${y}A${q} ${q} 0 0 0 ${x + z} ${y + z}" fill="none" stroke="#e7a79e" stroke-width="2.5"/>` + (b > 0 ? `<path d="M${x} ${y}A${q} ${q} 0 0 0 ${x} ${y + z}" fill="none" stroke="${RULE}" stroke-width="2.5" stroke-dasharray="6 6"/>` : ''); o += `<path d="M${(x + mx + sx).toFixed(1)} ${(y + up).toFixed(1)}A${q} ${q} 0 0 0 ${(x + mx + sx).toFixed(1)} ${(y + z + up).toFixed(1)}z" fill="${a > .02 ? BASE : CMP}"/>`;
      o += G(k(s, 2.8, 3), R(x, y, z, z, 'none', { s: INK, sw: 4 })) + T(x + q, y + z + 38, `${2 * r} cm`, { z: 27, w: 700 }) + T(560, 150, "part that sticks out", { z: 28, w: 700, f: BASE }) + T(560, 192, '=', { z: 32 }) + T(560, 234, "part cut out", { z: 28, w: 700, f: SUB });
      o += G(f, L(22, 366, 778, 366, RULE), row(400, 408, 40, [`${2 * r} × ${2 * r}`, '=', { t: `${S} cm²`, f: CMP, w: 800, z: 46 }], { a: 'middle' })); }
    if (i === 2) { const q = 142, x = 190, y = 178, sx = mix(x, 580, b); o += ci(x, y, q, CMP) + ci(x, y, q / 2, '#fff') + G(a, ci(sx, y, q / 2, BASE)) + (b > 0 ? ci(x, y, q / 2, 'none', { s: BASE, sw: 2.5, d: '6 6' }) : '');
      o += L(x, y, x + q * Math.cos(-.8), y + q * Math.sin(-.8), INK, 4) + ci(x, y, 5, INK) + T(x, y + q + 34, `big radius ${2 * r} cm`, { z: 26, w: 700 }) + G(k(s, 2.6, 2.9), T(580, y + q + 34, `small radius ${r} cm`, { z: 26, w: 700, f: BASE }));
      o += G(f, L(22, 366, 778, 366, RULE), fit(400, 408, 40, [{ t: num(S * PI) }, '−', { t: C, f: BASE }, '=', { t: `${num(3 * r * r * PI)} cm²`, f: CMP, w: 800 }], 740)); }
    return o;
  },
},
],
pages: [
{ m: [1], t: "Circumference and pi", q: "How many times the diameter is the distance around a circle?", pen: "3.14 times for any circle!",
  def: "The distance around a circle is its **circumference**. The ratio of the circumference to the diameter is **pi**.",
  sec: () => box("Check with round objects", tb([['', "Plate", "Clock", "Hula hoop"], ["Diameter", '20 cm', '30 cm', '80 cm'], ["Circumference", '62.8 cm', '94.2 cm', '251.2 cm'], ["Circumf. ÷ diam.", '3.14', '3.14', '3.14']]) + "<p class=\"note\">Pi goes on forever, 3.1415926535…, so we use 3.14.</p>"),
  wrong: ["How does pi compare for a big circle and a small circle?", "Greater for the big circle", "The same for both", "When a circle grows, the diameter and the circumference grow by the same number of times. So pi does not change."],
  tell: "Explain what pi is, using the word ‘diameter’.", st: "Pi is",
  easy: { fill: ["The distance around a circle is called the [[circumference]].", "Pi = circumference ÷ [[diameter]]", "The circumference is about [[3.14]] times the diameter."], ex: "Circumference 31.4 cm, diameter 10 cm → 31.4 ÷ 10 = 3.14", todo: ["Circumference 15.7 cm, diameter 5 cm → 15.7 ÷ [[5]] = [[3.14]]", "Circumference 40.82 cm, diameter 13 cm → [[40.82]] ÷ 13 = [[3.14]]"] },
  hard: { p: [["A regular hexagon fits exactly inside a circle with a diameter of 10 cm, and a square fits exactly outside it. Find the two perimeters and estimate which two lengths the circumference is between.", "between 30 cm and 40 cm"], ["A circle has a circumference of 75.36 cm. How many centimeters is its radius?", '12 cm']], make: "Measure the diameter and the circumference of a round object, and write a problem that checks pi." } },
{ m: [2], t: "Circumference and diameter", q: "If we know the diameter, can we find the circumference? And the other way around?", pen: "Multiply for around, divide for across",
  def: "Circumference = diameter × **3.14**, and diameter = circumference ÷ **3.14**.",
  sec: () => two(["Finding the circumference", "Circle with a radius of 7 cm<br>7 × 2 × 3.14 = 43.96 (cm)"], ["Finding the diameter", "Circle with a circumference of 94.2 cm<br>94.2 ÷ 3.14 = 30 (cm)"]),
  wrong: ["What is the circumference of a circle with a radius of 5 cm?", '5 × 3.14 = 15.7 (cm)', '5 × 2 × 3.14 = 31.4 (cm)', "Multiply the diameter by 3.14. If you know the radius, double it first to get the diameter."],
  tell: "Explain why a wheel rolls a distance equal to its circumference in one turn.", st: "The edge of the wheel",
  easy: { fill: ["Circumference = [[diameter]] × 3.14", "A circle with a diameter of 8 cm has a circumference of 8 × [[3.14]] = [[25.12]] cm.", "A circle with a circumference of 62.8 cm has a diameter of 62.8 ÷ [[3.14]] = [[20]] cm."], ex: "Radius 3 cm → 3 × 2 × 3.14 = 18.84 cm", todo: ["Diameter 15 cm → 15 × 3.14 = [[47.1]] cm", "Radius 6 cm → 6 × [[2]] × 3.14 = [[37.68]] cm"] },
  hard: { p: [["A wheel with a diameter of 50 cm rolled 785 cm. How many turns did it make?", "5 turns (circumference 157 cm)"], ["A playground is a square with sides of 20 m, with a half circle on each of two opposite sides. How many meters is the distance around it?", '102.8 m']], make: "Write a problem asking how far a wheel or a hoop rolls." } },
{ m: [3], t: "Estimating the area of a circle", q: "About how big is the area of a round shape?", pen: "More than inside, less than outside",
  def: "The area of a circle is more than the **inner square** and less than the **outer square**.",
  sec: () => two(["Inner square", "The diagonals are 20 cm, so<br>20 × 20 ÷ 2 = 200 cm²"], ["Outer square", "The sides are 20 cm, so<br>20 × 20 = 400 cm²"]),
  wrong: ["The inner square is 200 cm² and the outer square is 400 cm². What is the area of the circle?", "300 cm², the middle", "between 200 cm² and 400 cm²", "An estimate only gives a range. We find the area by cutting and rearranging the circle."],
  tell: "Explain why smaller grid squares give a closer estimate of the area.", st: "When the grid squares get smaller,",
  easy: { fill: ["The side of the outer square equals the [[diameter]] of the circle.", "If the radius is 10 cm, the outer square is 20 × 20 = [[400]] cm².", "The area of the circle is more than [[200]] cm² and less than [[400]] cm²."], ex: "Radius 5 cm → between 50 cm² and 100 cm²", todo: ["Radius 6 cm → between [[72]] cm² and [[144]] cm²", "Radius 8 cm → between [[128]] cm² and [[256]] cm²"] },
  hard: { p: [["A square that fits exactly outside a circle has an area of 196 cm². Find the radius of the circle and the area of the square that fits exactly inside it.", ['7 cm', '98 cm²']], ["Regular hexagons inside and outside the same circle have areas of 78 cm² and 104 cm². Explain why this is a closer estimate than using squares.", "The shapes fit the circle better, so the two areas differ less"]], make: "Draw shapes inside and outside a circle, and write a problem about estimating its area." } },
{ m: [4], t: "Area of a circle", q: "What shape do we get when we cut a circle into thin pieces and rearrange them?", pen: "Thinner pieces, closer to a rectangle!",
  def: "Area of a circle = radius × radius × **3.14**",
  sec: () => box("Think of it as a rectangle", tb([["Rectangle", "Width", "Height", "Area"], ["Circle", "radius × 3.14", "Radius", "radius × radius × 3.14"]])),
  wrong: ["What is the area of a circle with a diameter of 10 cm?", "10 × 10 × 3.14<br>= 314 cm²", "5 × 5 × 3.14<br>= 78.5 cm²", "Use the radius to find the area. If you know the diameter, divide it by 2 first."],
  tell: "Explain why the width of the rectangle is half the circumference.", st: "The edge of the circle goes to the top and",
  easy: { fill: ["Cut a circle into thin pieces and fit them together, and it gets close to a [[rectangle]].", "The height of the rectangle equals the [[radius]] of the circle.", "A circle with a radius of 4 cm has an area of 4 × [[4]] × 3.14 = [[50.24]] cm²."], ex: "Radius 3 cm → 3 × 3 × 3.14 = 28.26 cm²", todo: ["Radius 10 cm → 10 × 10 × 3.14 = [[314]] cm²", "Diameter 12 cm → [[6]] × [[6]] × 3.14 = [[113.04]] cm²"] },
  hard: { p: [["One circle has a radius of 4 cm and another has a radius of 8 cm. How many times the area of the small circle is the area of the big circle?", "4 times"], ["A circle has a circumference of 62.8 cm. What is its area in cm²?", "314 cm² (radius 10 cm)"]], make: "Write a problem that gives only the diameter or the circumference and asks for the area." } },
{ m: [5], t: "Area of the shaded part", q: "If a circle is split into several parts, how do we find the area?", pen: "Together, one whole circle!",
  def: "**Collect, move or subtract** pieces to get shapes you know.",
  sec: () => two(["Subtract", "20 × 20 − 10 × 10 × 3.14<br>= 400 − 314 = 86 cm²"], ["Move", "Move the half circle that sticks out into the gap, and you get a square."]),
  wrong: ["If the radius is doubled, how many times as big is the area?", "2 times", "2 × 2 = 4 times", "The radius is multiplied twice to find the area, so the 2 is multiplied twice too."],
  tell: "Write the steps you used to find the area of the shaded part in the picture.", st: "First,",
  easy: { fill: ["Put the 4 corner pieces together, and they make one [[circle]].", "A square with sides of 20 cm has an area of [[400]] cm².", "The area of the shaded part is 400 − [[314]] = [[86]] cm²."], ex: "Half circle, radius 2 cm → 2 × 2 × 3.14 ÷ 2 = 6.28 cm²", todo: ["Half circle, radius 4 cm → 4 × 4 × 3.14 ÷ 2 = [[25.12]] cm²", "Ring: big circle 78.5 cm² minus small circle 12.56 cm² → [[65.94]] cm²"] },
  hard: { p: [["A path 2 m wide goes around a circular pond with a radius of 10 m. What is the area of the path in m²?", '138.16 m²'], ["A circle fits exactly inside a square with sides of 12 cm. What percent of the area of the square is the area of the circle?", "78.5%"]], make: "Draw a pattern with circles and polygons, and write a problem asking for the shaded area." } },
],
sum: [["Pi", '3.14'], ["Circumference", "diameter × 3.14"], ["Area of a circle", "radius × radius<br>× 3.14"], ["Double the radius", "4 times the area"]],
});
}

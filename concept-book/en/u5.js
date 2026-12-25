/* 6-1 5단원 여러 가지 그래프 */
{
const C5 = ['#5b2a6e', '#cf3f6d', '#f2a93b', '#a7afbc'], T5 = ['#fff', '#fff', INK, INK], NAME = ["Pizza", "Fruit", "Bread", "Other"];
const parts = (p) => [p.a, p.b, p.c, 100 - p.a - p.b - p.c];
const fix = (p) => { while (p.a + p.b + p.c > 95) { const q = ['a', 'b', 'c'].sort((x, y) => p[y] - p[x])[0]; p[q] -= 5; } };
const share = (key, name) => ({ k: key, name, unit: '%', min: 10, max: 60, step: 5 });
const total = { k: 'n', name: "Students asked", unit: "", list: [20, 40, 60, 100, 200] };
// 띠를 말아 원으로: t = 0 띠, 1 원
function roll(ps, t, cx, y0, o = {}) {
  const Rf = 158, full = Rf * 2, len = mix(690, 2 * Math.PI * Rf, t), r = len / (2 * Math.PI * Math.max(t, .0015)), th = mix(72, Rf, t ** 2), rot = k(t, .75, 1) * Math.PI; let u = -.5, g = '';
  const top = mix(y0, o.cy - Rf, t), cyy = top + r, at = (v, d) => { const a = v * 2 * Math.PI * Math.max(t, .0015); let x = (r - d) * Math.sin(a), y = -(r - d) * Math.cos(a) + r - Rf; [x, y] = [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]; return `${(cx + x).toFixed(1)},${(top + Rf + y).toFixed(1)}`; };
  ps.forEach((q, i) => { const v = u + q / 100, m = 28; let P = []; for (let j = 0; j <= m; j++) P.push(at(u + (v - u) * j / m, 0)); for (let j = m; j >= 0; j--) P.push(at(u + (v - u) * j / m, Math.min(th, r))); g += `<polygon points="${P.join(' ')}" fill="${C5[i]}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`; u = v; });
  return g;
}
const band = (ps, x, y, w, h, o = {}) => { let u = x; return ps.map((q, i) => { const s = q / 100 * w, m = u + s / 2; u += s; return R(u - s, y, s, h, o.col ? o.col(i) : C5[i], { s: '#fff', sw: 3 }) + (o.text === false ? '' : T(m, y + h / 2 + (s > 84 ? -4 : 9), s > 84 ? NAME[i] : `${q}%`, { z: s > 84 ? 25 : Math.min(24, s / 2.3), f: T5[i], w: 700 }) + (s > 84 ? T(m, y + h / 2 + 26, `${q}%`, { z: 25, f: T5[i], w: 800 }) : '')); }).join(''); };
const scale = (x, y, w, step = 10) => Array.from({ length: 100 / step + 1 }, (_, i) => L(x + i * step / 100 * w, y, x + i * step / 100 * w, y + (i * step % 50 ? 9 : 16), SUB, 2) + (i * step % 50 ? '' : T(x + i * step / 100 * w, y + 42, `${i * step}%`, { z: 24, f: SUB, a: i ? (i * step === 100 ? 'end' : 'middle') : 'start' }))).join('');
unit({
n: 5, t: "Kinds of Graphs", sub: "See the whole and its parts at a glance",
pal: { a: '#cf3f6d', at: '#b22c58', b: '#5b2a6e', al: '#f9dfe7', bl: '#ece2f1', deep: '#4e2260', on: '#fff' },
art: () => { let a = -Math.PI / 2, o = ''; [[40, '#cf3f6d'], [30, '#f2a93b'], [20, '#f7d9e3'], [10, '#8a5b9e']].forEach(([q, c]) => { const b = a + q / 50 * Math.PI, P = (t, r) => `${(128 + r * Math.cos(t)).toFixed(1)} ${(236 + r * Math.sin(t)).toFixed(1)}`; o += `<path d="M128 236L${P(a, 98)}A98 98 0 0 1 ${P(b, 98)}z" fill="${c}" stroke="#4e2260" stroke-width="2.4"/>`; a = b; }); return o; },
motions: [
{
  title: "Making a percent bar graph", sub: "Split the bar by percentages", steps: 4, base: { n: 40, a: 40, b: 30, c: 20 }, fix, set: [total, share('a', "Pizza"), share('b', "Fruit"), share('c', "Bread")],
  say: (p) => [`We asked ${p.n} students about their favorite snack.`, `Find what percent of the ${p.n} students chose each snack.`, "Split the bar by the percentages and fill it in, one part at a time.", "The percentages add up to 100%. The bar is full."],
  ask: ["If we stretch the bar to twice its length, do the percentages change?", "How many more students like pizza than fruit?", "If the percentages do not add up to 100%, what should we check again?"],
  draw(s, p) {
    const ps = parts(p), x0 = 50, w = 700; let o = '', u = x0;
    o += T(34, 88, "Students", { a: 'start', z: 25, f: SUB }) + G(k(s, 1, 1.3), T(34, 140, "Percent", { a: 'start', z: 25, f: SUB }));
    ps.forEach((q, i) => { const X = 210 + i * 158, t = k(s, i * .12, .4 + i * .12); o += G(t, R(X - tw(NAME[i], 27) / 2 - 16, 18, 20, 20, C5[i], { r: 4 }), T(X + 14, 38, NAME[i], { z: 27, w: 700 }), T(X, 90, `${p.n * q / 100}`, { z: 32, w: 700 })) + G(k(s, 1 + i * .18, 1.35 + i * .18), T(X, 144, `${q}%`, { z: 36, w: 800, f: i === 1 ? CMP : BASE })); });
    o += G(k(s, 1.8, 2.1), R(x0, 226, w, 96, 'none', { s: RULE, sw: 3 }), scale(x0, 326, w));
    const go = k(s, 2.1, 2.95) * w; ps.forEach((q, i) => { const len = q / 100 * w, vis = Math.max(0, Math.min(len, go - (u - x0))); if (vis > 0) o += R(u, 226, vis, 96, C5[i], { s: '#fff', sw: 3 }); u += len; });
    if (s > 2.9) o += G(k(s, 2.9, 3.1), band(ps, x0, 226, w, 96));
    o += G(k(s, 3.1, 3.6), row(400, 418, 34, [...ps.flatMap((q, i) => [i ? '+' : '', { t: q, f: INK }]).filter(Boolean), '=', { t: "100%", w: 800, f: CMP }], { a: 'middle' }));
    return o;
  },
},
{
  title: "Rolling the bar into a circle graph", sub: "A new shape, the same percentages", steps: 3, base: { n: 40, a: 40, b: 30, c: 20 }, fix, set: [share('a', "Pizza"), share('b', "Fruit"), share('c', "Bread")],
  say: () => ["Here is a bar split by percentages.", "Roll the bar around and join its two ends.", "Now it is a circle graph that shows the whole as a circle. The percentages are the same."],
  ask: ["Where in the circle graph are 0% and 100% of the bar?", "A part covers more than half of the circle. It is more than what percent?", "Which of the two graphs is easier for you to read? Why?"],
  draw(s, p) {
    const ps = parts(p), t = k(s, 1, 2), cx = mix(400, 250, k(s, 1, 2)), done = k(s, 2, 2.4); let o = G(k(s, 0, .5), roll(ps, t, cx, 150, { cy: 225 }));
    if (t < .02) o += G(k(s, .3, .7), scale(55, 228, 690));
    if (t < .02) { let u = 55; ps.forEach((q, i) => { const w = q * 6.9; o += G(k(s, .3, .7), T(u + w / 2, 197, w > 90 ? NAME[i] : `${q}%`, { z: 26, f: T5[i], w: 700 })); u += w; }); }
    if (done > 0) { let a = -Math.PI / 2; ps.forEach((q, i) => { const m = a + q / 100 * Math.PI, z = q < 10 ? 20 : 28, rr = q < 15 ? 122 : 98; a += q / 50 * Math.PI; o += G(done, T(250 + rr * Math.cos(m), 225 + rr * Math.sin(m) + 9, `${q}%`, { z, f: T5[i], w: 800 })); o += G(k(s, 2.2 + i * .1, 2.6 + i * .1), R(500, 84 + i * 76, 34, 34, C5[i], { r: 6 }), T(552, 112 + i * 76, NAME[i], { a: 'start', z: 32, w: 700 }), T(768, 112 + i * 76, `${q}%`, { a: 'end', z: 34, w: 800 })); }); for (let i = 0; i < 20; i++) { const g = i * Math.PI / 10; o += G(done, L(250 + 161 * Math.cos(g), 225 + 161 * Math.sin(g), 250 + 171 * Math.cos(g), 225 + 171 * Math.sin(g), SUB, 2)); } }
    return o;
  },
},
{
  title: "Percentages are not amounts", sub: "Compare two graphs with different totals", steps: 4, base: { na: 200, pa: 30, nb: 400, pb: 20 },
  set: [{ k: 'na', name: "April total", unit: "", min: 100, max: 500, step: 100 }, { k: 'pa', name: "April science books", unit: '%', min: 10, max: 60, step: 5 }, { k: 'nb', name: "October total", unit: "", min: 100, max: 500, step: 100 }, { k: 'pb', name: "October science books", unit: '%', min: 10, max: 60, step: 5 }],
  say: (p) => { const a = p.na * p.pa / 100, b = p.nb * p.pb / 100, w = (x, y) => x === y ? "are the same" : x < y ? "went up" : "went down"; return ["This bar graph shows the percentage of science books among the books borrowed from the library.", `Looking only at percentages, science books ${p.pa === p.pb ? "are the same" : w(p.pa, p.pb)}: ${p.pa}% → ${p.pb}%.`.replace(/(\d+) %에서 (\d+) %로 같습니다/, "$1%"), `But ${p.na} books were borrowed in April and ${p.nb} in October. Draw each bar as long as its total.`, `The number of science books ${a === b ? "stayed the same" : w(a, b)}: ${a} → ${b}.`.replace(/^(.*)권에서 \d+권으로 그대로입니다/, "$1")]; },
  ask: ["Can we compare the numbers of science books from the percent bars alone?", "Why can the percentage go down while the number goes up?", "What should we watch out for when a graph does not tell us the total?"],
  draw(s, p) {
    const m = Math.max(p.na, p.nb), t = k(s, 2, 2.8), x0 = 118, full = 650; let o = '';
    [["Apr.", p.na, p.pa, 50], ["Oct.", p.nb, p.pb, 186]].forEach(([nm, n, q, y], i) => { const w = mix(full, full * n / m, t), v = n * q / 100, sc = w * q / 100, a = k(s, i * .2, .5 + i * .2);
      o += G(a, T(98, y + 56, nm, { a: 'end', z: 32, w: 800 }), R(x0, y, w, 84, BASE_L), R(x0, y, sc, 84, CMP), G(1 - t, T(x0 + sc / 2, y + 52, `${q}%`, { z: 28, w: 800, f: '#fff' })), G(k(s, 3, 3.4), sc > 74 ? T(x0 + sc / 2, y + 52, `${v}`, { z: 28, w: 800, f: '#fff' }) : ''), G(k(s, 2.4, 2.8), T(x0 + w, y + 114, `${n} books in all`, { a: 'end', z: 25, f: SUB }))); });
    o += G(k(s, 0, .5), R(x0, 14, 20, 20, CMP, { r: 4 }), T(x0 + 28, 33, "Science books", { a: 'start', z: 25, f: SUB }));
    const a = p.na * p.pa / 100, b = p.nb * p.pb / 100, sg = (x, y) => x === y ? '=' : x > y ? '>' : '<';
    o += G(k(s, 1, 1.4), L(22, 324, 778, 324, RULE), T(210, 362, "Percentage", { z: 26, f: SUB }), row(210, 408, 38, [`${p.pa}%`, { t: sg(p.pa, p.pb), f: BASE, w: 800 }, `${p.pb}%`], { a: 'middle' })) + G(k(s, 3, 3.5), T(590, 362, "Number of books", { z: 26, f: SUB }), row(590, 408, 38, [`${a}`, { t: sg(a, b), f: CMP, w: 800 }, `${b}`], { a: 'middle' }));
    return o;
  },
},
{
  title: "From columns to one bar", sub: "What do you want to see?", steps: 3, base: { n: 40, a: 40, b: 30, c: 20 }, fix, set: [total, share('a', "Pizza"), share('b', "Fruit"), share('c', "Bread")],
  say: () => ["A column graph is good for comparing how many there are of each item.", "Lay the columns down and join them in one line.", "A percent bar graph is good for seeing each share of the whole."],
  ask: ["Which graph is better for finding the most popular snack?", "Which graph is better for seeing whether something is more than half of the whole?", "Which graph fits how the temperature changes during a day?"],
  draw(s, p) {
    const ps = parts(p), mx = Math.max(...ps); let o = '', u = 50, fly = '';
    for (let i = 0; i < 4; i++) o += L(50, 192 - i * 44, 540, 192 - i * 44, i ? RULE : INK, i ? 1.5 : 3);
    ps.forEach((q, i) => { const up = k(s, i * .12, .5 + i * .12), h = q / mx * 132 * up, bx = 76 + i * 118, w2 = q * 7, x2 = u, t = k(s, 1.1 + i * .16, 1.55 + i * .16), y1 = 192 - h; u += w2;
      o += G(up, T(bx + 40, y1 - 10, `${p.n * q / 100}`, { z: 24, w: 800 }), T(bx + 40, 222, NAME[i], { z: 24, f: SUB })) + R(bx, y1, 80, h, C5[i]);
      if (t > 0) fly += R(mix(bx, x2, t), mix(y1, 262, t), mix(80, w2, t), mix(h, 88, t), C5[i], { s: '#fff', sw: 3 }); });
    o += fly + G(k(s, 2, 2.4), band(ps, 50, 262, 700, 88), scale(50, 354, 700));
    o += G(k(s, .5, .9), T(664, 104, "To compare", { z: 29, w: 800, f: BASE }), T(664, 142, "amounts", { z: 29, w: 800, f: BASE })) + G(k(s, 2.2, 2.6), T(400, 436, "To see each share of the whole", { z: 29, w: 800, f: CMP }));
    return o;
  },
},
],
pages: [
{ m: [1], t: "Percent bar graph", q: "Can we fit all of our class’s favorite snacks in a single bar?", pen: "The total is always 100%",
  def: "A graph that shows each part’s percentage of the whole on a bar is called a **percent bar graph**.",
  sec: () => box("Steps for drawing", `<ol class="flow"><li>Find the percentages</li><li>Check that they add up to 100%</li><li>Split the bar by the percentages</li><li>Write the labels and a title</li></ol>`),
  wrong: ["12 of 40 students like fruit. What percent should we write on the bar graph?", "12%", "{12/40} × 100% = 30%", "The number of students and the percentage are different. They are the same only when the total is 100."],
  tell: "Explain why the percentages on a percent bar graph add up to 100%.", st: "The whole bar is",
  easy: { fill: ["A percent bar graph shows each part’s [[percentage]] of the whole on a bar.", "16 out of 40 is {16/40} × 100% = [[40]]%.", "All the percentages add up to [[100]]%."], ex: "8 out of 40 → {8/40} × 100% = 20%", todo: ["15 out of 50 → [[{15/50}]] × 100% = [[30]]%", "30% of a bar 20 cm long → [[6]] cm"] },
  hard: { p: [["On a percent bar graph 25 cm long, one item is 7 cm long. What percent of the whole is it?", "28%"], ["A percent bar graph of favorite sports shows soccer 35%, dodgeball 25%, other 10%, and the rest is basketball. If 48 students chose basketball, how many students were asked in all?", "160 students (basketball 30%)"]], make: "Hide the percentage of one item and write a percent bar graph problem where it must be found first." } },
{ m: [2], t: "Circle graph", q: "What graph do we get when we roll a percent bar graph into a circle?", pen: "One mark is 5%",
  def: "A graph that shows each part’s percentage of the whole on a circle is called a **circle graph**.",
  sec: () => two(["Like a percent bar graph", "Both graphs show the whole as 100% and each part as a percentage."], ["What a circle graph does well", "It is easy to compare with half or {1/4} of the whole, so you can feel the size from the area."]),
  wrong: ["On a circle graph where one section is 5%, how many sections should we shade to show 30%?", "30 sections", "30 ÷ 5 = 6 sections", "The whole circle has 20 sections. First check that one section is 5%, not 1%."],
  tell: "Explain why you can spot a 25% part of a circle graph without any numbers.", st: "25% is",
  easy: { fill: ["A circle graph shows the whole as a [[circle]].", "On a circle graph too, all the percentages add up to [[100]]%.", "A part that takes up half of the whole is [[50]]%."], ex: "One section is 5%, show 40% → 40 ÷ 5 = 8 sections", todo: ["One section is 5%, show 25% → [[5]] sections", "One section is 5%, show 15% → [[3]] sections"] },
  hard: { p: [["On a circle graph, bread is half as much as fruit, and together they are 45%. What percent is each?", "Fruit 30%, bread 15%"], ["A circle graph shows how ₩30,000 of monthly allowance was used: snacks 35% and savings 20%. How much more was spent on snacks than was saved?", "₩4,500 (15%)"]], make: "Draw a circle graph and write two questions that can be answered just by looking at it." } },
{ m: [3], t: "Reading graphs", q: "If the percentage went down, did the number go down too?", pen: "Check the total first!",
  def: "Percent bar graphs and circle graphs show **percentages**. To compare numbers, you also need to know the **total**.",
  sec: () => box("Finding the number from the total", tb([['', "Total", "Percentage of science books", "Number of science books"], ["Apr.", "200 books", "30%", "200 × 0.3 = 60 books"], ["Oct.", "400 books", "20%", "400 × 0.2 = 80 books"]])),
  wrong: ["Science books went down from 30% to 20%. Did the number of science books borrowed go down too?", "The percentage went down,<br>so the number did too.", "We cannot tell<br>without the totals.", "If the total went up from 200 to 400 books, science books went up from 60 to 80."],
  tell: "Write one thing you can learn from a percent bar graph alone and one thing you cannot.", st: "We can learn",
  easy: { fill: ["What you can read directly from a percent bar graph is each item’s [[percentage]].", "30% of 200 books is [[60]] books.", "20% of 400 books is [[80]] books.", "The percentage went down, but the number of science books [[went up]]."], ex: "40% of 300 people → 300 × 0.4 = 120 people", todo: ["20% of 500 people → 500 × [[0.2]] = [[100]] people", "25% of 80 people → 80 × [[0.25]] = [[20]] people"] },
  hard: { p: [["45% of the 300 students at School A and 28% of the 500 students at School B walk to school. Which school has more students who walk, and how many more?", "School B, 5 more (135 and 140 students)"], ["At a library, the percentage of science books went up from 30% to 45%. If the total number of books is the same, how many times as many science books are there now?", "1.5 times"]], make: "Choose a situation where the percentage went up but the number went down, and write a problem." } },
{ m: [4], t: "Choosing the right graph", q: "Why does the same data look different in each graph?", pen: '',
  def: "Choose the graph that fits **what you want to show**.",
  sec: () => box("What each graph does well", tb([["Column graph", "Comparing how many there are of each item", "Students in each class"], ["Line graph", "Seeing how something changes over time", "Temperature during a day"], ["Percent bar graph", "Seeing percentages, or comparing several sets side by side", "Favorite snacks year by year"], ["Circle graph", "Seeing each share of the whole at a glance", "How allowance is used"]], 'text')),
  wrong: ["Which graph shows how the classroom temperature changes during a day?", "Circle graph", "Line graph", "Temperature is not a part of a whole. We need to see how it changes over time."],
  tell: "You will present where your class wants to go on a field trip. Which graph would you choose, and why?", st: "The right graph is",
  easy: { fill: ["A [[line graph]] fits changes over time.", "A [[column graph]] fits comparing how many there are.", "A percent bar graph or a [[circle graph]] fits percentages of a whole."], ex: "My height month by month → line graph", todo: ["Empty bottles collected by each class → [[column graph]]", "How I spend 24 hours of a day → [[circle (or percent bar) graph]]"] },
  hard: { p: [["Each student chose two favorite subjects. If we find what percent of all students chose each subject and draw a circle graph, what goes wrong?", "The percentages add up to more than 100%, so they do not fit in one circle"], ["Favorite seasons: spring 12, summer 18, fall 15, winter 5 students. What percent is each on a percent bar graph?", "Spring 24%, summer 36%, fall 30%, winter 10%"]], make: "Choose a graph that does not fit on purpose, and write a problem that asks what is wrong with it." } },
],
sum: [["How many", "Column graph"], ["Change over time", "Line graph"], ["Percentage", "Percent bar graph<br>Circle graph"], ["Total percent", "100%"]],
});
}

/* 6-1 2단원 각기둥과 각뿔 */
{
const nset = { k: 'n', name: "Sides of the base", unit: "", min: 3, max: 8, step: 1 };
const facts = (x, rows, s, at) => rows.map(([name, calc, n], i) => G(k(s, at(i), at(i) + .4), T(x, 104 + i * 104, name, { a: 'start', z: 28, f: SUB }), row(x, 146 + i * 104, 42, [{ t: calc, f: INK, w: 600, z: 34 }, '=', { t: n, f: CMP, w: 800, z: 46 }]))).join('');
const dots = (P, idx, t) => idx.map((i) => G(t, `<circle cx="${P[i][0].toFixed(1)}" cy="${P[i][1].toFixed(1)}" r="10" fill="${CMP}" stroke="#fff" stroke-width="3"/>`)).join('');
// 전개도 접기: t = 0 펼침, 1 접힘
function net(n, t, h) {
  const th = t * 2 * Math.PI / n, m = Math.floor((n - 1) / 2), F = [], line = {}; line[m] = [[0, 0], [1, 0]];
  for (let i = m + 1, a = th; i < n; i++, a += th) { const s = line[i - 1][1]; line[i] = [s, [s[0] + Math.cos(a), s[1] + Math.sin(a)]]; }
  for (let i = m - 1, a = th; i >= 0; i--, a += th) { const e = line[i + 1][0]; line[i] = [[e[0] - Math.cos(a), e[1] + Math.sin(a)], e]; }
  for (let i = 0; i < n; i++) { const [a, b] = line[i]; F.push({ k: 'side', i, v: [[a[0], h, a[1]], [b[0], h, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]] }); }
  const base = []; for (let i = 0, x = 0, y = 0, a = 0; i < n; i++, a += 2 * Math.PI / n) { base.push([x, y]); x += Math.cos(a); y += Math.sin(a); }
  const f = t * Math.PI / 2;
  F.push({ k: 'base', v: base.map(([x, y]) => [x, h + y * Math.cos(f), y * Math.sin(f)]) }, { k: 'base', v: base.map(([x, y]) => [x, -y * Math.cos(f), y * Math.sin(f)]) });
  return F;
}
unit({
n: 2, t: "Prisms and Pyramids", sub: "Turn them, unfold them, count them",
pal: { a: '#d9622b', at: '#b94c1a', b: '#0b6e6e', al: '#fbe5d8', bl: '#d5ebea', deep: '#0a5c5e', on: '#fff' },
art: () => { const one = (o, cx, cy, S, yaw, c) => solid(o.V, o.F, { yaw, pit: .42, S, cx, cy, fill: (i) => i === 0 ? '#ffd9a8' : shade(c, (i % 3) * .16 - .1), op: () => 1 }).s.replaceAll(`stroke="${INK}"`, 'stroke="#0a5c5e"').replaceAll('stroke-width="2.5"', 'stroke-width="1.6"').replace(/<line[^>]*>/g, ''); return one(prism(6, 1, 1.9), 62, 214, 48, .3, '#2f9c97') + one(pyramid(4, 1, 1.7), 152, 238, 48, .4, '#f08a4b') + one(prism(3, 1, 1.3), 160, 166, 26, .9, '#ffb27a') + one(pyramid(5, 1, 1.3), 30, 280, 24, .5, '#7cc9c4'); },
motions: [
{
  title: "What is a prism?", sub: "Two bases and several side faces", steps: 4, base: { n: 5 }, set: [nset],
  say: (p) => ["Turn the solid. The top and the bottom have the same shape.", `The two parallel, congruent faces are the bases. They are ${NP[p.n]}s.`, `The faces that meet both bases are the side faces. All ${p.n} of them are rectangles.`, `A prism is named after its base. This is the ${NM[p.n]} prism.`],
  ask: ["If we lay it on its side, where are the bases?", "How are the number of side faces and the sides of the base related?", "Why is a cylinder not a prism?"],
  draw(s, p) {
    const o3 = prism(p.n, 1, 1.75), yaw = .32 + 2.4 * (1 - k(s, 0, 1.3)), b = k(s, 1, 1.5), sd = k(s, 2, 2.5);
    const r = solid(o3.V, o3.F, { yaw, pit: .42, S: 128, cx: 215, cy: 222, fill: (i) => i < 2 ? (b > .5 ? CMP : BASE_L) : (sd > .5 ? '#7fc4c0' : BASE_L), op: (i) => i < 2 && b > .5 ? .9 : .72 });
    return r.s + G(b, T(470, 96, "Bases", { a: 'start', z: 40, w: 800, f: CMP }), T(470, 136, `2 congruent ${NP[p.n]}s`, { a: 'start', z: 25 })) + G(sd, T(470, 212, "Side faces", { a: 'start', z: 40, w: 800, f: BASE }), T(470, 252, `${p.n} rectangles`, { a: 'start', z: 25 })) + G(k(s, 3, 3.4), L(470, 290, 770, 290, RULE), T(470, 360, NM[p.n][0].toUpperCase() + NM[p.n].slice(1) + ' prism', { a: 'start', z: 33, w: 800 }));
  },
},
{
  title: "Vertices, edges and faces", sub: "How to know without counting", steps: 4, base: { n: 5 }, set: [nset],
  say: (p) => [`Count the vertices, edges and faces of the ${NM[p.n]} prism.`, `There are ${p.n} vertices on top and ${p.n} on the bottom.`, `There are ${p.n} edges on top, ${p.n} on the bottom and ${p.n} down the sides.`, `Add the 2 bases to the ${p.n} side faces.`],
  ask: ["If the base has one more side, how many more edges are there?", "What do you learn when you divide the number of edges by 3?", "How many vertices does a decagonal (10-sided) prism have?"],
  draw(s, p) {
    const n = p.n, o3 = prism(n, 1, 1.75), v = k(s, 1, 1.4) * (1 - k(s, 2, 2.3)), e = k(s, 2, 2.5) * (1 - k(s, 3, 3.3)), f = k(s, 3, 3.5);
    const r = solid(o3.V, o3.F, { yaw: .32, pit: .42, S: 128, cx: 215, cy: 222, fill: (i) => f > .3 ? (i < 2 ? CMP : '#7fc4c0') : BASE_L, op: () => .75 }); let o = r.s;
    const ed = (a, b, c) => L(...r.P[a], ...r.P[b], c, 7); let g = '';
    for (let i = 0; i < n; i++) g += ed(i, (i + 1) % n, CMP) + ed(n + i, n + (i + 1) % n, CMP) + ed(i, n + i, BASE);
    o += G(e, g) + dots(r.P, o3.V.map((_, i) => i), v);
    return o + facts(462, [["Vertices", `${n} × 2`, n * 2], ["Edges", `${n} × 3`, n * 3], ["Faces", `${n} + 2`, n + 2]], s, (i) => 1.3 + i);
  },
},
{
  title: "Unfolding into a net", sub: "Cut along edges and lay it flat", steps: 4, base: { n: 5 }, set: [{ ...nset, max: 6 }],
  say: (p) => [`Start with the ${NM[p.n]} prism.`, "Cut along some edges and unfold it to get a net.", `${p.n} rectangles sit side by side, with one ${NP[p.n]} above and one below.`, "The strip of side faces is as long as the perimeter of the base."],
  ask: ["What happens if both bases are on the same side of the strip?", "Would it still fold if a base were attached to a different rectangle?", "What part of the prism matches the height of the strip?"],
  draw(s, p) {
    const n = p.n, t = 1 - k(s, 1, 2), hh = 1.35, F = net(n, t, hh), yaw = .5 * k(t, 0, 1), pit = .5 * k(t, 0, 1); let xs = [], ys = [];
    const Q = F.map((f) => ({ ...f, q: f.v.map((v) => turn(v, yaw, pit)) })); Q.forEach((f) => f.q.forEach((v) => { xs.push(v[0]); ys.push(v[1]); }));
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys), S = Math.min(470 / bw, 370 / bh, 125), cx = 262 - (Math.max(...xs) + Math.min(...xs)) / 2 * S, cy = 222 + (Math.max(...ys) + Math.min(...ys)) / 2 * S;
    let o = Q.sort((a, b) => mean(a.q)[2] - mean(b.q)[2]).map((f) => poly(f.q.map((v) => [cx + v[0] * S, cy - v[1] * S]), f.k === 'base' ? CMP : '#a5d6d3', { o: f.k === 'base' ? .88 : .86 })).join('');
    const x1 = 262 - n * S / 2, x2 = 262 + n * S / 2, y2 = cy, y1 = cy - hh * S, lab = k(s, 3, 3.4);
    o += G(lab, L(x1, y2, x2, y2, INK, 7), L(x2, y1, x2, y2, BASE, 7));
    o += G(k(s, 2, 2.5), T(545, 120, `${NP[n]}s`, { a: 'start', z: 30, f: CMP, w: 700 }), T(776, 120, "2", { a: 'end', z: 34, w: 800 }), T(545, 172, 'rectangles', { a: 'start', z: 30, f: BASE, w: 700 }), T(776, 172, `${n}`, { a: 'end', z: 34, w: 800 }));
    o += G(lab, L(545, 206, 776, 206, RULE), T(545, 252, "Length of the strip", { a: 'start', z: 27, f: SUB }), T(545, 290, "Base perimeter", { a: 'start', z: 32, w: 800 }), T(545, 346, "Height of the strip", { a: 'start', z: 27, f: SUB }), T(545, 384, "Height", { a: 'start', z: 32, w: 800, f: BASE }));
    return o;
  },
},
{
  title: "What is a pyramid?", sub: "Side faces that meet at one point", steps: 5, base: { n: 5 }, set: [nset],
  say: (p) => ["Turn the solid. The top is pointed.", `The base is 1 ${NP[p.n]}, and the ${p.n} side faces are triangles.`, "The point where all the side faces meet is the apex.", "The height is the length of the segment from the apex straight down to the base.", `The ${NM[p.n]} pyramid has ${p.n + 1} vertices, ${p.n * 2} edges and ${p.n + 1} faces.`],
  ask: ["How are prisms and pyramids different?", "If we measure a slanted edge with a ruler, is that the height?", "Why are the numbers of vertices and faces always equal?"],
  draw(s, p) {
    const n = p.n, o3 = pyramid(n, 1.08, 1.85), yaw = .32 + 2.4 * (1 - k(s, 0, 1.3)), b = k(s, 1, 1.5), h = k(s, 3, 3.6);
    const r = solid(o3.V, o3.F, { yaw, pit: .4, S: 132, cx: 205, cy: 222, fill: (i) => b > .5 ? (i ? '#a5d6d3' : CMP) : BASE_L, op: () => mix(.78, .5, h) }); let o = r.s;
    const foot = turn([0, -.925, 0], yaw, .4), fx = 205 + foot[0] * 132, fy = 222 - foot[1] * 132, [ax, ay] = r.P[0];
    o += G(h, L(ax, ay, fx, mix(ay, fy, h), INK, 5), `<path d="M${fx} ${fy - 16}h14v16" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
    o += G(k(s, 2, 2.4), `<circle cx="${ax}" cy="${ay}" r="11" fill="${CMP}" stroke="#fff" stroke-width="3"/>`, T(ax + 24, ay + 6, "Apex", { a: 'start', z: 26, w: 700, f: CMP }));
    o += G(b, T(462, 106, 'Base', { a: 'start', z: 34, w: 800, f: CMP }), T(584, 106, `1 ${NP[n]}`, { a: 'start', z: 27 }), T(462, 156, 'Sides', { a: 'start', z: 34, w: 800, f: BASE }), T(584, 156, `${n} triangles`, { a: 'start', z: 27 }));
    o += G(h, T(462, 206, "Height", { a: 'start', z: 34, w: 800 }), T(584, 206, "⊥ to the base", { a: 'start', z: 27 }));
    [["Vertices", n + 1], ["Edges", n * 2], ["Faces", n + 1]].forEach(([t, v], i) => { o += G(k(s, 4 + i * .15, 4.35 + i * .15), i ? '' : L(462, 240, 776, 240, RULE), T(512 + i * 108, 288, t, { z: 26, f: SUB }), T(512 + i * 108, 346, v, { z: 52, w: 800 })); });
    return o;
  },
},
],
pages: [
{ m: [1], t: "Prisms", q: "What do we call a solid whose top and bottom are exactly the same shape?", pen: "Still the bases!",
  def: "A solid with two parallel and congruent polygons is called a **prism**.",
  sec: () => box("The base gives the name", tb([["Bases", "Triangle", "Rectangle", "Hexagon"], ["Name", "Triangular prism", "Rectangular prism", "Hexagonal prism"], ["Side faces", "3", "4", "6"]])),
  wrong: ["A triangular prism is lying on its side. Which faces are the bases?", "The rectangle on the floor", "The two parallel, congruent triangles", "A base is not simply the face on the floor. Look for the two faces that are parallel and congruent."],
  tell: "Explain how to find the bases of a pencil-shaped hexagonal prism.", st: "The two parallel and",
  easy: { fill: ["The two parallel and congruent faces are called the [[bases]].", "The faces that meet both bases are the [[side faces]], and they are [[rectangles]].", "A prism whose base is a hexagon is called a [[hexagonal prism]]."], ex: "Triangle base → 3 side faces, triangular prism", todo: ["Pentagon base → [[5]] side faces, [[pentagonal prism]]", "Octagon base → [[8]] side faces, [[octagonal prism]]"] },
  hard: { p: [["All the side faces of a prism are congruent. What does that tell you about the sides of its base?", "All sides of the base have the same length"], ["A rectangular box is also a prism. Which faces can be its bases? Explain why.", "Any pair of opposite faces, because every pair is parallel and congruent"]], make: "Choose a prism and write a problem: guess its name from 3 clues." } },
{ m: [2], t: "Vertices, edges and faces of a prism", q: "Can we find the numbers without counting one by one?", pen: "Count top, bottom and sides separately",
  def: "If you know the number of sides of one base, you know the number of **vertices**, **edges** and **faces**.",
  sec: () => box("The numbers in a table", tb([['', "Triangular prism", "Rectangular prism", "Pentagonal prism", "Hexagonal prism"], ["Vertices", 6, 8, 10, 12], ["Edges", 9, 12, 15, 18], ["Faces", 5, 6, 7, 8]])),
  wrong: ["How many edges does a pentagonal prism have?", "5 on top, 5 on the bottom<br>10 in all", "5 on top, 5 on the bottom, 5 down the sides<br>15 in all", "It is easy to forget the edges that join the top and the bottom."],
  tell: "Explain why a prism has 3 times as many edges as its base has sides.", st: "There are edges on the top, on the bottom, and",
  easy: { fill: ["A pentagonal prism has [[5]] vertices on top and [[5]] on the bottom.", "A pentagonal prism has 5 × [[3]] = [[15]] edges.", "A pentagonal prism has 5 + [[2]] = [[7]] faces."], ex: "Rectangular prism → 8 vertices, 12 edges, 6 faces", todo: ["Hexagonal prism → [[12]] vertices, [[18]] edges, [[8]] faces", "Triangular prism → [[6]] vertices, [[9]] edges, [[5]] faces"] },
  hard: { p: [["A prism has 10 faces. How many edges does it have?", "24 (octagonal prism)"], ["The number of vertices plus the number of edges of a prism is 35. Name the prism.", "Heptagonal prism (14 + 21)"]], make: "Give only the number of vertices, edges or faces, and write a problem that asks for the name." } },
{ m: [3], t: "Nets of prisms", q: "What shape do we get when we unfold a box?", pen: "No overlap!",
  def: "A flat picture made by cutting a prism along its edges and unfolding it is called a **net**.",
  sec: () => two(["What to check in a net", "Are the 2 bases congruent? Is the number of side faces right? Do the sides that meet when folded have the same length?"], ["Finding the lengths", "The strip is as long as the perimeter of the base and as tall as the height of the prism."]),
  wrong: ["Both bases are attached to the top of the strip. Does it fold into a prism?", "There are 2 bases,<br>so yes.", "The bases overlap,<br>so no.", "One base must be above the strip and the other below it."],
  tell: "Explain why the length of the strip equals the perimeter of the base.", st: "When we fold it, the strip",
  easy: { fill: ["A flat picture of a solid cut along its edges is called a [[net]].", "The net of a triangular prism has [[2]] triangles and [[3]] rectangles.", "The height of the strip equals the [[height]] of the prism."], ex: "Base: equilateral triangle with 3 cm sides, height 5 cm → strip 9 cm long, 5 cm tall", todo: ["Base: regular pentagon with 4 cm sides, height 6 cm → strip [[20]] cm long, [[6]] cm tall", "Base: regular hexagon with 2 cm sides, height 7 cm → strip [[12]] cm long, [[7]] cm tall"] },
  hard: { p: [["The base of a prism is a regular hexagon with 5 cm sides, and the height is 8 cm. Find the total length of all the edges.", '108 cm (60 + 48)'], ["In the net of a prism with square bases, the strip of side faces is 24 cm long and 7 cm tall. Find the total length of all the edges.", "76 cm (one side is 6 cm, 48 + 28)"]], make: "Draw a net that does not fold into a prism on purpose, and ask a friend to find what to fix." } },
{ m: [4], t: "Pyramids", q: "How is a pointed solid like a pyramid different from a prism?", pen: '',
  def: "A solid with one polygon as its base and triangles for all its side faces is called a **pyramid**.",
  sec: () => box("Compare with prisms", tb([['', "Number of bases", "Shape of side faces", "Vertices", "Edges", "Faces"], ["Pentagonal prism", "2", "Rectangles", 10, 15, 7], ["Pentagonal pyramid", '1', 'Triangles', 6, 10, 6]])),
  wrong: ["Where should we measure the height of a pyramid?", "The length of a<br>slanted edge", "The segment from the apex,<br>perpendicular to the base", "A slanted edge is longer than the height."],
  tell: "Write one way prisms and pyramids are alike and one way they are different.", st: "They are alike because",
  easy: { fill: ["A pyramid has [[1]] base, and its side faces are [[triangles]].", "The point where all the side faces meet is called the [[apex]].", "A pyramid whose base is a square is called a [[square pyramid]]."], ex: "Square pyramid → 5 vertices, 8 edges, 5 faces", todo: ["Hexagonal pyramid → [[7]] vertices, [[12]] edges, [[7]] faces", "Triangular pyramid → [[4]] vertices, [[6]] edges, [[4]] faces"] },
  hard: { p: [["A prism and a pyramid each have 18 edges. Name each solid.", "Hexagonal prism, nonagonal (9-sided) pyramid"], ["The numbers of vertices, edges and faces of a pyramid add up to 30. Name the pyramid.", "Heptagonal pyramid (8 + 14 + 8)"]], make: "Write a name-the-solid problem with clues that make it easy to mix up prisms and pyramids." } },
],
sum: [["Prisms", "2 bases<br>Side faces: rectangles"], ["Pyramids", "1 base<br>Side faces: triangles"], ["Edges", "Prism: sides × 3<br>Pyramid: sides × 2"], ["Net", "Cut along edges<br>and unfold"]],
});
}

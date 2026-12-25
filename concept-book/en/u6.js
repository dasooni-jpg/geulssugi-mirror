/* 6-1 6단원 직육면체의 부피와 겉넓이 */
{
const YEL = '#eda51f';
const box3 = (a, b, h, w, hh) => { const c = Math.min(w / ((a + b) * .866), hh / ((a + b) * .5 + h)); return c; };
const edges = { a: { k: 'a', name: "Length", unit: 'cm', min: 1, max: 6, step: 1 }, b: { k: 'b', name: "Width", unit: 'cm', min: 1, max: 6, step: 1 }, c: { k: 'c', name: "Height", unit: 'cm', min: 1, max: 5, step: 1 } };
unit({
n: 6, t: "Volume and Surface Area", sub: "Fill it for volume, unfold it for surface area",
pal: { a: '#cf3f1a', at: '#b53210', b: '#2f5f8f', al: '#fbdfd6', bl: '#dce8f3', deep: '#c93a16', on: '#fff' },
art: () => { let o = ''; const H = [[4, 3, 2, 1], [3, 3, 1, 1], [2, 1, 1, 0], [1, 1, 0, 0]], c = 23; for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x++) for (let y = 0; y < H[z][x]; y++) o += cube(x, y, z, 1, 1, 1, c, 105, 212, (x + y + z) % 3 ? '#ffb199' : '#ffd35c', { s: '#c93a16', sw: 1.2 }); return o; },
motions: [
{
  title: "Measuring volume with cubes", sub: "Fill one layer, then stack layers", steps: 4, base: { a: 4, b: 3, c: 2 }, set: [edges.a, edges.b, edges.c],
  say: (p) => ["A cube with 1 cm edges has a volume of 1 cm³.", `One layer has ${n_(p.b, 'row', 'rows')} of ${n_(p.a, 'cube', 'cubes')}: ${n_(p.a * p.b, 'cube', 'cubes')} in all.`, `Stack ${p.c} of the same layer.`, `There are ${n_(p.a * p.b * p.c, 'cube', 'cubes')}, so the volume is ${p.a * p.b * p.c} cm³.`],
  ask: ["How many cubes are hidden from view?", "If we add one more layer, how much does the volume grow?", "Can you make a different box with the same volume?"],
  draw(s, p) {
    const c = Math.min(76, box3(p.a, p.b, p.c, 400, 380)), hh = (p.a + p.b) * .5 * c + p.c * c, ww = (p.a + p.b) * .866 * c, cx = 225 - ww / 2 + p.b * .866 * c, cy = 225 - hh / 2 + p.c * c; let o = '';
    for (let y = 0; y < p.c; y++) for (let z = 0; z < p.b; z++) for (let x = 0; x < p.a; x++) {
      const i = z * p.a + x, first = y === 0 && z === p.b - 1 && x === 0, t0 = y === 0 ? (first ? 0 : 1 + i / (p.a * p.b) * .55) : 2 + (y - 1) / Math.max(1, p.c - 1) * .5 + i / (p.a * p.b) * .1, t = k(s, t0, t0 + (first ? .4 : .28));
      if (t > 0) o += G(Math.min(1, t * 1.6), cube(x, y, z, 1, 1, 1, c, cx, cy - (1 - t) * 60, y === 0 ? (first && s < 1 ? CMP : BASE) : (y % 2 ? CMP : BASE)));
    }
    const X = 474;
    o += G(k(s, 1, 1.5), T(X, 84, "One layer", { a: 'start', z: 27, f: SUB }), row(X, 128, 42, [`${p.a} × ${p.b}`, '=', { t: `${p.a * p.b}`, w: 800, f: BASE }]));
    o += G(k(s, 2, 2.5), T(X, 200, "Layers", { a: 'start', z: 27, f: SUB }), T(X, 256, `${p.c}`, { a: 'start', z: 42, w: 800, f: CMP }));
    o += G(k(s, 3, 3.5), L(X, 288, 776, 288, RULE), T(X, 332, `${p.a} × ${p.b} × ${p.c}`, { a: 'start', z: 34, f: SUB }), T(X, 398, `${p.a * p.b * p.c} cm³`, { a: 'start', z: 60, w: 800 }));
    return o;
  },
},
{
  title: "Longer edges, how much more volume?", sub: "Stretch the length, the width, then the height", steps: 4, base: { e: 1, m: 2 }, set: [{ k: 'e', name: "Edge", unit: 'cm', min: 1, max: 9, step: 1 }, { k: 'm', name: "Stretch by", unit: "", min: 2, max: 3, step: 1 }],
  say: (p) => [`A cube with ${p.e} cm edges has a volume of ${p.e ** 3} cm³.`, `Make the length ${p.m} times as long, and the volume is ${p.m} times as large.`, `Make the width ${p.m} times as long too, and the volume is ${p.m * p.m} times as large.`, `Make the height ${p.m} times as long too, and the volume is ${p.m ** 3} times as large.`],
  ask: ["What is the difference between stretching one edge and stretching all of them?", "What happens to the volume if every edge becomes half as long?", "If someone asks for a box “twice as big”, what should be doubled?"],
  draw(s, p) {
    const m = p.m, c = m === 2 ? 98 : 64, cx = 222, cy = 225 + (m * c - m * c) / 2; let o = '';
    const g = [1 + (m - 1) * k(s, 1, 1.6), 1 + (m - 1) * k(s, 2, 2.6), 1 + (m - 1) * k(s, 3, 3.6)];
    for (let y = 0; y < m; y++) for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) {
      const v = (n, i) => Math.max(0, Math.min(1, g[i] - n)), w = v(x, 0), d = v(m - 1 - z, 1), h = v(y, 2); if (w > .01 && d > .01 && h > .01) o += cube(x, y, z + 1 - d, w, h, d, c, cx, cy, y ? shade(BASE, .4) : m - 1 - z ? BASE : x ? YEL : CMP, { sw: 2.5 });
    }
    const X = 474; [["Original", 1], [`Length × ${m}`, m], [`Width × ${m}`, m * m], [`Height × ${m}`, m ** 3]].forEach(([t, v], i) => { o += G(k(s, i, i + .4), T(X, 92 + i * 88, t, { a: 'start', z: 30, w: 600, f: i === 3 ? INK : SUB }), T(776, 94 + i * 88, i ? `× ${v}` : `${p.e ** 3} cm³`, { a: 'end', z: i === 3 ? 56 : 38, w: 800, f: i === 3 ? CMP : INK }), i < 3 ? L(X, 118 + i * 88, 776, 118 + i * 88, RULE) : ''); });
    o += G(k(s, 3.4, 3.8), T(776, 410, `${p.e ** 3} × ${m ** 3} = ${p.e ** 3 * m ** 3} cm³`, { a: 'end', z: 28, f: SUB }));
    return o;
  },
},
{
  title: "How many cm³ are in 1 m³?", sub: "100 in a row, 100 rows, 100 layers", steps: 4, base: { v: 1 }, set: [{ k: 'v', name: "Volume", unit: 'm³', min: 1, max: 9, step: 1 }],
  say: (p) => ["A cube with 1 m edges has a volume of 1 m³. 1 m is 100 cm.", "Put 100 cubes with 1 cm edges in a row, and 100 rows in a layer. One layer has 10,000 cubes.", "Stack 100 of these layers and there are 1,000,000 cubes.", p.v === 1 ? "So 1 m³ is 1,000,000 cm³." : `So ${p.v} m³ is ${p.v},000,000 cm³.`],
  ask: ["1 m is 100 cm, so why is 1 m³ not 100 cm³?", "Which is easier for the volume of a classroom, cm³ or m³?", "How many people could curl up inside a 1 m³ box? Make an estimate."],
  draw(s, p) {
    const c = 205, cx = 225, cy = 218, lay = k(s, 1, 1.7), up = k(s, 2, 2.9), q = (x, y, z) => iso(x, y, z, c, cx, cy); let o = '';
    const wire = [[0, 0, 1, 1, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 1, 1, 0], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1], [0, 1, 1, 1, 1, 1], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1], [1, 0, 0, 1, 1, 0]];
    const h = .02 + .98 * up; if (lay > 0) { o += G(lay, cube(0, 0, 0, 1, h, 1, c, cx, cy, BASE, { sw: 2 })); let g = ''; const N = 10; for (let i = 1; i < N; i++) { g += L(...q(i / N, h, 0), ...q(i / N, h, 1), '#fff', 1.3) + L(...q(0, h, i / N), ...q(1, h, i / N), '#fff', 1.3); if (i / N < h) g += L(...q(0, i / N, 1), ...q(1, i / N, 1), '#fff', 1.3) + L(...q(1, i / N, 0), ...q(1, i / N, 1), '#fff', 1.3); } o += G(lay, g); }
    o += G(k(s, 0, .5), wire.map((e) => L(...q(e[0], e[1], e[2]), ...q(e[3], e[4], e[5]), INK, 3)).join(''));
    const [lx, ly] = q(.5, 0, 1); o += G(k(s, .3, .7), T(lx - 22, ly + 38, '100 cm', { z: 27, w: 700, f: CMP }), T(q(1, 0, .5)[0] + 24, ly + 38, '100 cm', { z: 27, w: 700, f: CMP }));
    const X = 474; o += G(k(s, .4, .8), T(X, 82, "Edge", { a: 'start', z: 27, f: SUB }), T(776, 84, '1 m = 100 cm', { a: 'end', z: 27, w: 800 }));
    o += G(k(s, 1.4, 1.8), L(X, 110, 776, 110, RULE), T(X, 156, "One layer", { a: 'start', z: 27, f: SUB }), T(776, 158, "10,000", { a: 'end', z: 36, w: 800, f: BASE }));
    o += G(k(s, 2.5, 2.9), L(X, 184, 776, 184, RULE), T(X, 230, "× 100", { a: 'start', z: 27, f: SUB }), T(776, 232, "1,000,000", { a: 'end', z: 36, w: 800, f: BASE }));
    o += G(k(s, 3, 3.5), L(X, 262, 776, 262, RULE), T(X, 332, `${p.v} m³`, { a: 'start', z: 52, w: 800 }), T(776, 394, `= ${p.v},000,000 cm³`, { a: 'end', z: 36, w: 800, f: CMP }));
    return o;
  },
},
{
  title: "Unfold it to find the surface area", sub: "Three pairs of congruent faces", steps: 4, base: { a: 5, b: 3, c: 4 }, set: [edges.a, edges.b, edges.c],
  say: (p) => ["Here is a rectangular box. Faces of the same color are opposite each other and congruent.", "Cut along edges and unfold it, and we can see all six faces.", `The three different faces have areas of ${p.a * p.b}, ${p.a * p.c} and ${p.b * p.c} cm².`, `Add the three areas and double the sum. The surface area is ${2 * (p.a * p.b + p.a * p.c + p.b * p.c)} cm².`],
  ask: ["Why don’t we need to add all six faces one by one?", "Can we find it more easily for a cube?", "If two boxes have the same volume, do they have the same surface area?"],
  draw(s, p) {
    const { a, b, c } = p, f = (1 - k(s, 1, 2)) * Math.PI / 2, C = Math.cos(f), N = Math.sin(f), t = f / (Math.PI / 2), yaw = -.55 * t, pit = mix(Math.PI / 2, .48, t), A = a / 2, B = b / 2;
    const F = [{ c: 0, v: [[-A, 0, -B], [A, 0, -B], [A, 0, B], [-A, 0, B]] }, { c: 1, v: [[-A, 0, B], [A, 0, B], [A, c * N, B + c * C], [-A, c * N, B + c * C]] }, { c: 1, v: [[-A, 0, -B], [A, 0, -B], [A, c * N, -B - c * C], [-A, c * N, -B - c * C]] }, { c: 2, v: [[A, 0, -B], [A, 0, B], [A + c * C, c * N, B], [A + c * C, c * N, -B]] }, { c: 2, v: [[-A, 0, -B], [-A, 0, B], [-A - c * C, c * N, B], [-A - c * C, c * N, -B]] }];
    const z0 = -B - c * C, y0 = c * N, dz = -Math.cos(2 * f) * b, dy = Math.sin(2 * f) * b; F.push({ c: 0, v: [[-A, y0, z0], [A, y0, z0], [A, y0 + dy, z0 + dz], [-A, y0 + dy, z0 + dz]] });
    const col = [YEL, CMP, BASE], ar = [a * b, a * c, b * c], tx = [INK, '#fff', '#fff'], Q = F.map((q) => ({ ...q, q: q.v.map((v) => turn(v, yaw, pit)) })), xs = Q.flatMap((q) => q.q.map((v) => v[0])), ys = Q.flatMap((q) => q.q.map((v) => v[1]));
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys), S = Math.min(400 / bw, 400 / bh, mix(90, 62, t)), ox = 232 - (Math.max(...xs) + Math.min(...xs)) / 2 * S, oy = 225 + (Math.max(...ys) + Math.min(...ys)) / 2 * S, lab = k(s, 2, 2.5); let o = '';
    Q.sort((m, n) => mean(m.q)[2] - mean(n.q)[2]).forEach((q) => { const P = q.q.map((v) => [ox + v[0] * S, oy - v[1] * S]), m = mean(P), w = Math.max(...P.map((v) => v[0])) - Math.min(...P.map((v) => v[0])), h = Math.max(...P.map((v) => v[1])) - Math.min(...P.map((v) => v[1])), z = Math.min(36, h * .7, w / 1.35); o += poly(P, col[q.c], { s: '#fff', sw: 3 }) + G(lab, z > 11 ? T(m[0], m[1] + z * .35, ar[q.c], { z, w: 800, f: tx[q.c] }) : ''); });
    const X = 486; [[`${a} × ${b}`, ar[0]], [`${a} × ${c}`, ar[1]], [`${b} × ${c}`, ar[2]]].forEach(([e, v], i) => { o += G(k(s, 2 + i * .15, 2.4 + i * .15), R(X, 48 + i * 68, 34, 34, col[i], { r: 6 }), T(X + 52, 77 + i * 68, e, { a: 'start', z: 34 }), T(776, 77 + i * 68, `= ${v}`, { a: 'end', z: 36, w: 800 })); });
    o += G(k(s, 3, 3.5), L(X, 262, 776, 262, RULE), T(X, 314, `(${ar.join(' + ')}) × 2`, { a: 'start', z: 30, f: SUB }), T(X, 388, `${2 * (ar[0] + ar[1] + ar[2])} cm²`, { a: 'start', z: 60, w: 800 }));
    return o;
  },
},
],
pages: [
{ m: [1], t: "Volume of a rectangular prism", q: "What can we count to give the size of a box as a number?", pen: "One layer × number of layers",
  def: "The volume of a cube with 1 cm edges is written **1 cm³** and read as one cubic centimeter.",
  sec: () => box("How to find the volume", "<p class=\"formula\">Volume of a rectangular prism = length × width × height</p><p class=\"formula\">Volume of a cube = edge × edge × edge</p>"),
  wrong: ["Cubes are stacked 4 long, 3 wide and 2 layers high. How many cubes are there?", "Count only the visible ones:<br>18", "4 × 3 × 2 = 24", "6 cubes are hidden behind the others. Multiply one layer by the number of layers and you will not miss any."],
  tell: "Use ‘one layer’ to explain why length × width × height gives the volume.", st: "In one layer there are",
  easy: { fill: ["3 rows of 4 make a layer of [[12]] cubes.", "2 layers make [[24]] cubes in all.", "One cube is 1 cm³, so the volume is [[24]] cm³."], ex: "5 cm long, 2 cm wide, 3 cm high → 5 × 2 × 3 = 30 cm³", todo: ["6 cm long, 4 cm wide, 5 cm high → 6 × [[4]] × [[5]] = [[120]] cm³", "Cube with 3 cm edges → 3 × [[3]] × [[3]] = [[27]] cm³"] },
  hard: { p: [["A rectangular prism 9 cm long and 5 cm wide has a volume of 180 cm³. How many centimeters high is it?", '4 cm'], ["A box 8 cm long, 6 cm wide and 4 cm high is filled completely with cubes that have 2 cm edges. How many cubes are needed?", "24 cubes (4 × 3 × 2)"]], make: "Find two rectangular prisms with a volume of 60 cm³, and write a problem comparing them." } },
{ m: [2], t: "Length and volume", q: "If we double every edge, does the volume double too?", pen: '2 × 2 × 2 = 8',
  def: "Double just one of length, width and height, and the volume doubles. Double **all three**, and the volume is **8 times** as large.",
  sec: () => box("How many times as large?", tb([["All edges", "× 2", "× 3", "× 4"], ["Volume", "2 × 2 × 2 = 8 times", "3 × 3 × 3 = 27 times", "4 × 4 × 4 = 64 times"]])),
  wrong: ["Every edge of a cube is doubled. How many times as large is the volume?", "× 2", "8 times", "Length, width and height are each doubled, so multiply by 2 three times."],
  tell: "Explain why the volume becomes 8 times as large when every edge is doubled.", st: "When we double the length,",
  easy: { fill: ["Double only the length and the volume is [[2]] times as large.", "Double the length and the width and the volume is [[4]] times as large.", "Double the length, width and height and the volume is [[8]] times as large."], ex: "2 cm edges → volume 8 cm³", todo: ["4 cm edges → volume [[64]] cm³ → [[8]] times the 2 cm cube", "6 cm edges → volume [[216]] cm³ → [[27]] times the 2 cm cube"] },
  hard: { p: [["A rectangular prism has a volume of 40 cm³. Its length is doubled, its width is made 3 times as long, and its height stays the same. What is the new volume in cm³?", "240 cm³ (6 times)"], ["A cube has 10 cm edges. Every edge is cut to half its length. By how many cm³ does the volume get smaller?", '875 cm³ (1000 − 125)']], make: "Write a problem where the three edges are stretched differently but the volume becomes 12 times as large." } },
{ m: [3], t: "m³ and cm³", q: "How big is the number if we write the volume of a classroom in cm³?", pen: "Six zeros!",
  def: "The volume of a cube with 1 m edges is written **1 m³** and read as one cubic meter.<br>1 m³ = 1,000,000 cm³",
  sec: () => box("Changing units", tb([['m³', '1 m³', '3 m³', '0.5 m³'], ['cm³', '1,000,000 cm³', '3,000,000 cm³', '500,000 cm³']])),
  wrong: ["How many cm³ are in 1 m³?", '100 cm³', '1,000,000 cm³', "1 m = 100 cm, so 100 cubes fit along the length, the width and the height. Multiply 100 three times."],
  tell: "Explain why 1 m³ is 1,000,000 cm³.", st: "In one layer there are",
  easy: { fill: ["1 m is [[100]] cm.", "One layer of a 1 m³ box holds [[10,000]] cubes of 1 cm³.", "Stack 100 layers and there are [[1,000,000]] cubes in all."], ex: '3 m³ = 3,000,000 cm³', todo: ['4,000,000 cm³ = [[4]] m³', '2.5 m³ = [[2,500,000]] cm³'] },
  hard: { p: [["A box is 200 cm long, 1.5 m wide and 80 cm high. What is its volume in m³?", '2.4 m³'], ["A storage room is 3 m long, 2 m wide and 2 m high. How many cube-shaped boxes with 50 cm edges can be stacked in it?", "96 boxes (6 × 4 × 4)"]], make: "Write a volume problem with mixed units of length that must be made the same first." } },
{ m: [4], t: "Surface area of a rectangular prism", q: "How much paper do we need to wrap a box?", pen: "Opposite faces are congruent",
  def: "The areas of all six faces of a rectangular prism added together are its **surface area**.",
  sec: () => two(["Rectangular prism", "Add the areas of the three different faces and double the sum.<br><b>(length × width + length × height + width × height) × 2</b>"], ["Cube", "All six faces are congruent.<br><b>edge × edge × 6</b>"]),
  wrong: ["What is the surface area of a rectangular prism 5 cm long, 3 cm wide and 4 cm high?", "15 + 20 + 12<br>= 47 cm²", "(15 + 20 + 12) × 2<br>= 94 cm²", "Do not add only the three visible faces. Each one has a matching face on the opposite side."],
  tell: "Explain why the areas of three faces are enough to find the surface area.", st: "Opposite faces are",
  easy: { fill: ["A rectangular prism has [[6]] faces, in [[3]] pairs of congruent faces.", "If it is 5 long, 3 wide and 4 high, the three faces have areas of 15, 20 and [[12]].", "The surface area is (15 + 20 + 12) × [[2]] = [[94]] cm²."], ex: "4 cm long, 2 cm wide, 3 cm high → (8 + 12 + 6) × 2 = 52 cm²", todo: ["5 cm long, 4 cm wide, 2 cm high → (20 + [[10]] + [[8]]) × 2 = [[76]] cm²", "Cube with 3 cm edges → 3 × 3 × [[6]] = [[54]] cm²"] },
  hard: { p: [["A cube has a surface area of 150 cm². What is its volume in cm³?", "125 cm³ (5 cm edges)"], ["12 cubes with 1 cm edges are all used to build a rectangular prism. What is the smallest possible surface area in cm²?", '32 cm² (2 × 2 × 3)']], make: "Find two boxes with the same volume but different surface areas, and write a problem about wrapping paper." } },
],
sum: [["Volume", "length × width<br>× height"], ["Surface area", "sum of 3 faces<br>× 2"], ['1 m³', '1,000,000<br>cm³'], ["Double all edges", "Volume × 8"]],
});
}

/* 6-2 3단원 공간과 입체 */
{
// 높이표: 줄은 뒤에서 앞으로, 칸은 왼쪽에서 오른쪽으로. 보는 사람은 앞(+z) 오른쪽(+x) 위에 있음
const YEL = '#f2b632';
const SHAPES = ["A", "B", "C", "D"], pick = (list, name) => list[SHAPES.indexOf(name)];
const cubesOf = (H) => H.flatMap((r, z) => r.flatMap((h, x) => Array.from({ length: h }, (_, y) => [x, y, z])));
const sum = (a) => a.reduce((x, y) => x + y, 0), front = (H) => H[0].map((_, x) => Math.max(...H.map((r) => r[x]))), side = (H) => H.map((r) => Math.max(...r)).reverse();
const ISO = [-.72, .5];
// 쌓기나무 무더기를 아무 방향에서나 그리기. 방향마다 색을 정함: 위 노랑, 앞 CMP, 옆 BASE
function pile(C, yaw, pit, S, cx, cy, mid, o = {}) {
  const eye = [-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)], out = o.f || (() => [YEL, CMP, BASE]);
  const N = [[[0, 1, 0], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], 0], [[0, 0, 1], [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]], 1], [[1, 0, 0], [[1, 1, 0], [1, 1, 1], [1, 0, 1], [1, 0, 0]], 2], [[0, 0, -1], [[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]], 1], [[-1, 0, 0], [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]], 2]];
  const at = (v) => { const q = turn([v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]], yaw, pit); return [cx + q[0] * S, cy - q[1] * S]; };
  return [...C].map((c, i) => [c, i]).sort((a, b) => sum(a[0].map((v, i) => (v - b[0][i]) * eye[i]))).map(([c, i]) => { const col = out(c, i); return N.filter(([n]) => sum(n.map((v, j) => v * eye[j])) > .02).map(([, v, f]) => poly(v.map((q) => at([q[0] + c[0], q[1] + c[1], q[2] + c[2]])), col[f], { s: '#fff', sw: 2 })).join(''); }).join('');
}
const middle = (H, h) => [H[0].length / 2, (h ?? Math.max(...H.flat())) / 2, H.length / 2];
// 보는 사람 쪽으로 가려지지 않은 점이 하나라도 있으면 보이는 쌓기나무
function seen(H, [yaw, pit]) {
  const e = [-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)], full = (x, y, z) => y >= 0 && (H[Math.floor(z)]?.[Math.floor(x)] ?? 0) > y, g = [.12, .37, .63, .88];
  return cubesOf(H).map(([x, y, z]) => [[0, 1, 0], [0, 0, 1], [1, 0, 0]].some((n, f) => g.some((a) => g.some((b) => { const q = f === 0 ? [x + a, y + 1, z + b] : f === 1 ? [x + a, y + b, z + 1] : [x + 1, y + a, z + b]; for (let t = .03; t < 6; t += .06) if (full(q[0] + e[0] * t, q[1] + e[1] * t, q[2] + e[2] * t)) return false; return true; }))));
}
// 모눈에 그린 모양. fill(열, 줄) 이 색을 주면 칠함
const plan = (x, y, c, cols, rows, fill, txt) => Array.from({ length: rows * cols }, (_, i) => { const a = i % cols, b = Math.floor(i / cols), f = fill(a, b); return R(x + a * c, y + b * c, c, c, f || '#fff', { s: f ? '#fff' : RULE, sw: f ? 2.5 : 1.5 }) + (f && txt ? T(x + (a + .5) * c, y + (b + .5) * c + c * .19, txt(a, b), { z: c * .54, w: 800, f: f === YEL ? INK : '#fff' }) : ''); }).join('');
const HID = [[[1, 2, 0], [2, 2, 1]], [[1, 3], [2, 3], [0, 1]], [[1, 0, 1], [3, 2, 1]], [[1, 1, 1], [3, 3, 1]]];
const VIEWS = [[[2, 3, 1], [1, 0, 1]], [[3, 1], [2, 1], [1, 0]], [[1, 2, 3], [1, 0, 0], [1, 0, 0]], [[1, 1, 2], [0, 2, 1]]];
const LAYERS = [[[3, 2, 1], [2, 0, 1]], [[2, 3], [1, 2], [1, 0]], [[1, 2, 1], [1, 3, 1], [0, 1, 0]], [[3, 3, 2], [1, 2, 1]]];
const shape = { k: 'q', name: "Shape", unit: '', list: SHAPES };
const word = (n) => ["left", "middle", "right"][n];
unit({
sem: 2, n: 3, t: "Space and Solids", sub: "Turn it around to see what is hidden",
pal: { a: '#c4560c', at: '#a54706', b: '#31558c', al: '#fde4cd', bl: '#dfe7f3', deep: '#ee8a2e', on: '#1b2230' },
art: () => { let o = ''; const c = 35, H = [2, 4, 3, 1, 3, 2]; H.forEach((h, x) => { for (let y = 0; y < h; y++) o += R(x * c, 297 - (y + 1) * c, c, c, y === h - 1 ? '#ffd98a' : (x + y) % 2 ? '#31558c' : '#26426d', { s: '#ee8a2e', sw: 2.5 }); }); return o; },
motions: [
{
  title: "Find the hidden cubes", sub: "Why we need the top view", steps: 4, base: { q: SHAPES[0] }, set: [shape],
  say: (p) => { const H = pick(HID, p.q), a = seen(H, ISO), v = a.filter(Boolean).length, n = a.length; return [`Looking down from the front, we can see ${v} cubes.`, `The top view has ${H.flat().filter(Boolean).length} squares. Is there a place we could not see?`, "Turn it to see the back, and there is a hidden cube.", `${v} we can see and ${n - v} hidden make ${n} cubes in all.`]; },
  ask: ["Can we say that what we see is everything?", "What does the number of squares in the top view tell us?", "At least how many cubes are in the hidden place?"],
  draw(s, p) {
    const H = pick(HID, p.q), C = cubesOf(H), see = seen(H, ISO), v = see.filter(Boolean).length, n = C.length, t = k(s, 2, 2.6), hid = k(s, 2.1, 2.5) > .5; let o = '';
    o += pile(C, ISO[0] - Math.PI * t, ISO[1], 74, 232, 224, middle(H), { f: (c, i) => hid && !see[i] ? ['#ff9a5c', '#e8590c', '#c4560c'] : ['#dfe5ef', '#8fa3c4', '#6c83aa'] }) + G(Math.abs(t - .5) * 2, T(232, 434, t > .5 ? "From behind" : "From the front", { z: 25, w: 700, f: SUB }));
    const X = 492, c = 50; o += G(k(s, 1, 1.4), T(X, 46, "Top view", { a: 'start', z: 27, w: 700 }), plan(X, 62, c, H[0].length, H.length, (a, b) => H[b][a] ? (hid && !see[C.findIndex((q) => q[0] === a && q[2] === b && q[1] === H[b][a] - 1)] ? CMP : '#8fa3c4') : ''), T(X + H[0].length * c / 2, 62 + H.length * c + 26, "Front", { z: 23, f: SUB }));
    const Y = 268; o += G(k(s, 3, 3.4), T(X, Y + 16, "We can see", { a: 'start', z: 27, f: SUB }), T(776, Y + 18, `${v}`, { a: 'end', z: 34, w: 800 }), T(X, Y + 64, "Hidden", { a: 'start', z: 27, f: SUB }), T(776, Y + 66, `${n - v}`, { a: 'end', z: 34, w: 800, f: CMP }), L(X, Y + 86, 776, Y + 86, RULE), T(X, Y + 142, "Total", { a: 'start', z: 32, w: 700 }), T(776, Y + 146, `${n}`, { a: 'end', z: 58, w: 800 }));
    return o;
  },
},
{
  title: "Top, front and side views", sub: "Move around and look", steps: 4, base: { q: SHAPES[0] }, set: [shape],
  say: (p) => { const H = pick(VIEWS, p.q); return ["Here is a stack of cubes. The top, front and side faces have different colors.", `From the top we see the places used on layer 1: ${H.flat().filter(Boolean).length} squares in all.`, `From the front we see the tallest stack in each row. From the left: ${front(H).join(', ')} high.`, `From the right side, the stacks look ${side(H).join(', ')} high, from left to right.`]; },
  ask: ["When can we see a cube at the back from the front?", "How is the view from the left side different from the view from the right side?", "Do the three views always tell us exactly how many cubes there are?"],
  draw(s, p) {
    const H = pick(VIEWS, p.q), w = H[0].length, d = H.length, F = front(H), D = side(H), m = Math.max(...F), Q = Math.PI / 2;
    const cam = [[0, ISO], [1, ISO], [1.55, [0, Q]], [2, [0, Q]], [2.55, [0, 0]], [3, [0, 0]], [3.5, [-Q, 0]], [3.72, [-Q, 0]], [4, ISO]]; let a = ISO; for (let i = 1; i < cam.length; i++) if (s >= cam[i - 1][0]) { const t = k(s, cam[i - 1][0], cam[i][0]); a = [0, 1].map((j) => mix(cam[i - 1][1][j], cam[i][1][j], t)); }
    if (s < 1) a = [ISO[0] - .5 * (1 - k(s, 0, .9)), ISO[1]];
    let o = pile(cubesOf(H), a[0], a[1], 72, 232, 226, middle(H));
    const c = 40, X = 486, one = (at, x, y, t, cols, rows, fill) => G(k(s, at + .5, at + .85), T(x, y, t, { a: 'start', z: 27, w: 700 }), plan(x, y + 14, c, cols, rows, fill));
    o += one(1, X, 42, "Top", w, d, (x, z) => H[z][x] ? YEL : '') + one(2, X, 246, "Front", w, m, (x, y) => F[x] >= m - y ? CMP : '') + one(3, X + 160, 246, "Side", d, m, (x, y) => D[x] >= m - y ? BASE : '');
    return o;
  },
},
{
  title: "Write numbers on the top view", sub: "Write how many cubes are on each square", steps: 4, base: { a: 3, b: 1, c: 1, d: 2 },
  set: [['a', "Back left"], ['b', "Back right"], ['c', "Front left"], ['d', "Front right"]].map(([k, name]) => ({ k, name, unit: "", min: 1, max: 4, step: 1 })),
  say: (p) => { const H = [[p.a, p.b], [p.c, p.d]]; return ["From the top, this stack has four squares.", `Write the number of cubes on each square. Altogether there are ${sum(H.flat())}.`, `From the front we see the greater number of the two squares front to back. From the left: ${front(H).join(', ')} high.`, `From the side we see the greater number of the two squares left to right. From the left: ${side(H).join(', ')} high.`]; },
  ask: ["Could you build the same stack from the numbers alone?", "How do the numbers tell you how many cubes are on layer 2?", "Can you change the numbers and keep the same front view?"],
  draw(s, p) {
    const H = [[p.a, p.b], [p.c, p.d]], F = front(H), D = side(H), m = Math.max(...H.flat()), S = Math.min(82, 330 / (m + 1.1)), t = [k(s, 1, 1.5), k(s, 2, 2.5), k(s, 3, 3.5)], f = s >= 3.05 ? 2 : s >= 2.05 ? 1 : 0; let o = '';
    o += pile(cubesOf(H), ISO[0] - .4 * (1 - k(s, 0, .9)), ISO[1], S, 190, 226, middle(H));
    const c = 62, X = 420, Y = 62; o += T(X, Y - 18, "Top", { a: 'start', z: 27, w: 700 }) + plan(X, Y, c, 2, 2, () => YEL) + G(t[0], ...H.flatMap((r, z) => r.map((h, x) => T(X + (x + .5) * c, Y + (z + .5) * c + 13, h, { z: 36, w: 800 }))));
    if (f === 1) o += F.map((v, x) => { const z = H[1][x] === v ? 1 : 0; return G(t[1], R(X + x * c + 5, Y + z * c + 5, c - 10, c - 10, 'none', { s: CMP, sw: 5, r: 6 })); }).join('');
    if (f === 2) o += H.map((r, z) => { const x = r[1] === Math.max(...r) ? 1 : 0; return G(t[2], R(X + x * c + 5, Y + z * c + 5, c - 10, c - 10, 'none', { s: BASE, sw: 5, r: 6 })); }).join('');
    o += G(t[0], T(596, 100, `${H.flat().join(' + ')}`, { a: 'start', z: 31, f: SUB, w: 600 }), T(596, 158, `= ${sum(H.flat())}`, { a: 'start', z: 46, w: 800 }));
    const g = Math.min(44, 168 / m), y1 = 428; o += G(t[1], T(X, y1 - m * g - 14, "Front", { a: 'start', z: 27, w: 700 }), plan(X, y1 - m * g, g, 2, m, (x, y) => F[x] >= m - y ? CMP : '')) + G(t[2], T(X + 176, y1 - m * g - 14, "Side", { a: 'start', z: 27, w: 700 }), plan(X + 176, y1 - m * g, g, 2, m, (x, y) => D[x] >= m - y ? BASE : ''));
    return o;
  },
},
{
  title: "Layer by layer", sub: "Lift up one layer at a time", steps: 4, base: { q: SHAPES[0] }, set: [shape],
  say: (p) => { const H = pick(LAYERS, p.q), n = [1, 2, 3].map((l) => H.flat().filter((h) => h >= l).length); return ["This stack has 3 layers. Let’s take them apart.", `Layer 1 has ${n_(n[0], 'cube', 'cubes')}.`, `Layer 2 has ${n_(n[1], 'cube', 'cubes')}, and layer 3 has ${n_(n[2], 'cube', 'cubes')}.`, `Add up the layers: ${sum(n)} cubes in all.`]; },
  ask: ["Can layer 2 have a square outside the squares of layer 1?", "Can you find the front view from the layers?", "Why is layer 1 the same as the top view?"],
  draw(s, p) {
    const H = pick(LAYERS, p.q), w = H[0].length, d = H.length, up = k(s, .5, 1.3), n = [1, 2, 3].map((l) => H.flat().filter((h) => h >= l).length), col = [BASE, CMP, YEL], C = cubesOf(H), S = 50, gap = 1.35 * up; let o = '';
    for (let l = 0; l < 3; l++) o += pile(C.filter((c) => c[1] === l), ISO[0], ISO[1], S, 210, 232 - (l - 1) * gap * S, middle(H, 3), { f: () => [shade(col[l], .34), col[l], shade(col[l], -.2)] });
    const c = Math.min(34, 102 / d), X = 452; for (let l = 0; l < 3; l++) { const y = 252 - l * 122; o += G(k(s, 1.1 + l * .55 + (l ? .4 : 0), 1.5 + l * .55 + (l ? .4 : 0)), T(X, y + 60, `Layer ${l + 1}`, { a: 'start', z: 22, w: 700 }), plan(X + 82, y, c, w, d, (x, z) => H[z][x] > l ? col[l] : ''), T(776, y + 62, `${n[l]}`, { a: 'end', z: 38, w: 800 })); }
    return o + G(k(s, 3, 3.5), L(X, 374, 776, 374, RULE), T(X, 420, n.join(' + '), { a: 'start', z: 34, f: SUB }), T(776, 426, `= ${sum(n)}`, { a: 'end', z: 48, w: 800 }));
  },
},
{
  title: "Join two shapes", sub: "Build with two 4-cube shapes", steps: 4, base: { q: SHAPES[0] }, set: [{ ...shape, list: SHAPES.slice(0, 3) }],
  say: () => ["Here are two shapes made of 4 cubes each.", "Turn one of them. It faces a different way, but it is still the same shape.", "Join the two shapes.", "Now 8 cubes make a new shape."],
  ask: ["How can we check that two shapes are the same?", "Can you make other shapes with the same two pieces?", "Can you find the two pieces in the finished shape?"],
  draw(s, p) {
    const [A, B, dir, spin] = pick([
      [[[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, 1]], [[1, 0, 1], [2, 0, 1], [3, 0, 1], [3, 0, 0]], [1, 0, 0], Math.PI],
      [[[0, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 1], [1, 1, 0], [0, 1, 1], [1, 1, 1]], [1, 0, 0], Math.PI / 2],
      [[[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 0, 0]], [[1, 1, 0], [2, 1, 0], [2, 0, 0], [3, 0, 0]], [1, 0, 0], Math.PI / 2]], p.q);
    const j = k(s, 2, 2.9), sp = (1 - k(s, 1, 1.8)) * spin, all = [...A, ...B], ctr = (C) => [0, 1, 2].map((i) => (Math.min(...C.map((c) => c[i])) + Math.max(...C.map((c) => c[i])) + 1) / 2), S = 66, m = ctr(all), ca = [shade(CMP, .42), CMP, shade(CMP, -.2)], cb = [shade(BASE, .42), BASE, shade(BASE, -.2)];
    const at = (v, x, y) => { const q = turn(v.map((a, i) => a - m[i]), ...ISO); return [x + q[0] * S, y - q[1] * S]; }, end = [228, 228]; let o = '';
    if (j < 1) { const a = at(ctr(A), ...end), b = at(ctr(B), ...end), n = 1 - j; const pa = [mix(a[0], 200, n), mix(a[1], 226, n)], pb = [mix(b[0], 590, n), mix(b[1], 226, n)]; if (j > .6) { const off = (pb[0] - b[0]) / S, shift = (C, d) => C.map((c) => c.map((v, i) => v + d * dir[i])); o += pile([...shift(A, 0), ...shift(B, off * .9)], ...ISO, S, pa[0] + end[0] - a[0], pa[1] + end[1] - a[1], m, { f: (_, i) => i < 4 ? ca : cb }); } else o += pile(A, ...ISO, S, ...pa, ctr(A), { f: () => ca }) + pile(B, ISO[0] + sp, ISO[1], S, ...pb, ctr(B), { f: () => cb }); }
    else o += pile(all, ...ISO, S, ...end, m, { f: (_, i) => i < 4 ? ca : cb });
    return o + G(k(s, 3, 3.5), pile(A, ...ISO, 32, 530, 120, ctr(A), { f: () => ca }), T(610, 134, '+', { z: 40, w: 700 }), pile(B, ...ISO, 32, 700, 120, ctr(B), { f: () => cb }), T(530, 226, "4", { z: 32, w: 800, f: CMP }), T(700, 226, "4", { z: 32, w: 800, f: BASE }), L(462, 258, 776, 258, RULE), T(462, 336, '4 + 4', { a: 'start', z: 38, f: SUB }), T(776, 342, "= 8", { a: 'end', z: 58, w: 800 }));
  },
},
],
pages: [
{ m: [1], t: "Stacks and how many cubes", q: "If we count only what we see, do we get the exact number?", pen: "Maybe one is hiding behind!",
  def: "Use the stack together with its **top view** to find the places you cannot see.",
  sec: () => two(["Without the top view", "We cannot tell whether cubes are hidden at the back, so there is more than one possible number."], ["With the top view", "We know every place used on layer 1, so we can find the hidden places."]),
  wrong: ["You can see 7 cubes in a stack. Is it right to say there are 7 in all?", "Yes, 7 as we see", "There may be more behind", "Cubes behind other cubes cannot be seen. Match the stack with its top view."],
  tell: "Explain why we need the top view.", st: "If we look only from the front,",
  easy: { fill: ["From the stack alone, we cannot tell whether there are [[hidden]] cubes behind.", "The number of squares in the top view equals the number of cubes on [[layer 1]]."], ex: "Top view with 5 squares → 5 cubes on layer 1", todo: ["Top view with 7 squares → [[7]] cubes on layer 1", "Layer 1: 6, layer 2: 3, layer 3: 1 → [[10]] cubes in all"] },
  hard: { p: [["A stack has 3 layers. Its top view has 4 squares, and there is 1 cube on layer 3. What are the least and the greatest possible numbers of cubes?", ["Least 6", "Greatest 9"]], ["Cubes with 1 cm edges fill a rectangle 3 squares wide and 2 squares deep, 2 layers high. If 4 more cubes are put on top, what is the volume in cm³?", '16 cm³']], make: "Build a stack with hidden cubes, and write a problem asking how many there are in all." } },
{ m: [2], t: "Top, front and side views", q: "Why does the same stack look different from each side?", pen: "The tallest in each row!",
  def: "From the front or the side, we see **the tallest stack** in each row.",
  sec: () => box("What each view tells us", tb([["Top", "Places used on layer 1"], ["Front", "The tallest stack in each front-to-back row"], ["Side", "The tallest stack in each left-to-right row"]], 'text')),
  wrong: ["Two places, one behind the other, have 2 and 3 cubes. How high do they look from the front?", "2 + 3 = 5 high", "3 high", "From the front the two places overlap. Do not add them; look at the taller one."],
  tell: "Explain why the front view alone does not tell us the total number of cubes.", st: "From the front, the cubes behind",
  easy: { fill: ["The top view shows the places used on [[layer 1]].", "From the front we see the [[tallest]] stack in each row."], ex: "1 and 3, front to back → 3 high from the front", todo: ["2 and 1, front to back → [[2]] high from the front", "3, 2 and 3, front to back → [[3]] high from the front"] },
  hard: { p: [["The top, front and side views are all squares 2 wide and 2 high. What is the least number of cubes needed?", "6 cubes"], ["Use 5 cubes to build a stack whose front view and right-side view are the same, and write the number of cubes on each square of the top view.", "Example: back 1, 1, front 2, 1"]], make: "Draw the top, front and side views of a stack, and write a problem asking how it was built." } },
{ m: [3], t: "Write numbers on the top view", q: "Can one picture show exactly how the cubes are stacked?", pen: "Add them all for the total",
  def: "Write **the number of cubes** on each square of the top view, and only one stack is possible.",
  sec: () => two(["Total number", "Add all the numbers on the squares.<br>3 + 1 + 1 + 2 = 7"], ["Front view", "Find the greater number in each front-to-back row.<br>From the left: 3 high, 2 high"]),
  wrong: ["The back square says 3 and the front square says 1. How high do they look from the front?", "1 high, because the front is 1", "3 high, the back is taller", "The back cubes show above the front ones. Look at the greatest number in the row."],
  tell: "Explain what is good about writing numbers on the top view.", st: "With a number on each square,",
  easy: { fill: ["The number on a square is the [[number of cubes]] stacked there.", "The number of cubes on layer 2 equals the number of squares with [[2]] or more."], ex: "2, 1, 3 → 6 in all, 2 on layer 2", todo: ["3, 2, 1, 1 → [[7]] in all, [[2]] on layer 2", "2, 2, 3, 1 → [[8]] in all, [[1]] on layer 3"] },
  hard: { p: [["On a top view, the back row says 2, 3 and the front row says □, 1, from the left. From the front, both stacks look 3 high. What number goes in □?", '3'], ["8 cubes are stacked on four squares. Find the numbers on the squares when all four are the same, and when exactly three are the same.", ['2, 2, 2, 2', '1, 1, 1, 5']]], make: "Draw a top view with numbers, and write a problem asking for the front and side views." } },
{ m: [4], t: "Layer by layer", q: "What do we see if we draw each layer separately, like the floor plans of a building?", pen: "Layer 2 sits on layer 1!",
  def: "Draw the top view of **each layer** to see how many cubes it has and where they are.",
  sec: () => two(["Finding the total", "Add the cubes on all the layers.<br>5 + 3 + 1 = 9"], ["Changing to numbers on squares", "Count how many layers have that square colored."]),
  wrong: ["A square is empty on layer 1. Can it be colored on layer 2?", "Yes, layers are separate", "No, nothing holds it up", "A cube needs another cube below it. Every square of an upper layer is above a square of the layer below."],
  tell: "Explain what is good about drawing layer by layer.", st: "When we draw each layer,",
  easy: { fill: ["Layer 1 has 5, layer 2 has 3 and layer 3 has 1, so there are [[9]] in all.", "A square colored on layer 2 is always colored on [[layer 1]] too."], ex: "Colored only on layers 1 and 2 → 2 cubes", todo: ["Colored only on layer 1 → [[1]] cube", "Colored on layers 1, 2 and 3 → [[3]] cubes"] },
  hard: { p: [["14 cubes are stacked in 3 layers. Layer 1 has 2 more than layer 2, and layer 2 has 3 more than layer 3. How many are on each layer?", ["Layer 1: 7", "Layer 2: 5", "Layer 3: 2"]], ["Layer 1 is a square, 3 by 3. Each higher layer has fewer cubes, and there are 3 layers. What is the greatest possible number of cubes?", "24 cubes (9 + 8 + 7)"]], make: "Draw a stack layer by layer, and write a problem asking for the number of cubes." } },
{ m: [5], t: "Making different shapes", q: "What shape do we get when we join two shapes?", pen: "Turned, but still the same",
  def: "Shapes are the same if we can turn or flip one to **match the other exactly**.",
  sec: () => two(["With 3 cubes", "One straight shape and one bent shape: 2 in all."], ["With 4 cubes", "Add one cube to each 3-cube shape. There are 8 in all."]),
  wrong: ["A standing L shape is laid flat on the floor. Is it a different shape?", "Yes, it faces another way", "No, it matches when turned", "The way it faces does not change the shape. See if you can turn one to match the other."],
  tell: "Explain how to check whether two shapes are the same.", st: "If we turn or",
  easy: { fill: ["If one can be turned or flipped to match the other, they are the [[same]] shape.", "Join two shapes made of 4 cubes each, and there are [[8]] cubes in all."], ex: "4-cube shape + 3-cube shape → 7 cubes", todo: ["Three 4-cube shapes → [[12]] cubes in all", "[[2]] 4-cube shapes → a cube 2 wide, 2 deep and 2 high"] },
  hard: { p: [["We want to join 4-cube shapes to make a cube 4 wide, 4 deep and 4 high. How many 4-cube shapes do we need?", "16 shapes"], ["Put 3 cubes in an L shape and add one more. How many different shapes can you make? Include shapes with 2 layers.", "7 (4 with one layer, 3 with two layers)"]], make: "Choose two shapes and join them, and write a problem asking which two shapes are inside." } },
],
sum: [["Top view", "Places on layer 1"], ["Front view", "Tallest stack"], ["Each number", "Cubes stacked"], ["Layer by layer", "Draw each layer"]],
});
}

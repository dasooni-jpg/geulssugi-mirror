/* 6-2 6단원 원기둥, 원뿔, 구 */
{
const PI = 3.14, TAU = Math.PI * 2, YEL = '#e0912a';
const LIT = [-.35, .62, .7];
// 옆모습(축에서 떨어진 거리, 높이)의 꺾은선을 a 만큼 돌린 곡면. 네모 조각을 뒤에서 앞으로 칠함
function lathe(prof, a, o) {
  const N = 48, m = Math.max(1, Math.ceil(N * a / TAU)), F = [], at = (r, y, t) => turn([r * Math.cos(t), y, r * Math.sin(t)], o.yaw || 0, o.pit), pr = (q) => [o.cx + q[0] * o.S, o.cy - q[1] * o.S];
  for (let i = 0; i < m; i++) for (let j = 0; j < prof.length - 1; j++) {
    const t1 = i / m * a, t2 = (i + 1) / m * a, [r1, y1] = prof[j], [r2, y2] = prof[j + 1], q = [at(r1, y1, t1), at(r2, y2, t1), at(r2, y2, t2), at(r1, y1, t2)];
    const tm = (t1 + t2) / 2, dy = y2 - y1, dr = r2 - r1, l = Math.hypot(dy, dr) || 1, nv = turn([-dy / l * Math.cos(tm), dr / l, -dy / l * Math.sin(tm)], o.yaw || 0, o.pit), out = nv[2] >= 0 ? nv : nv.map((v) => -v);
    const lum = clamp(out[0] * LIT[0] + out[1] * LIT[1] + out[2] * LIT[2]), c = shade(o.col(j), lum > .55 ? (lum - .55) * .8 : (lum - .55) * .45);
    F.push([mean(q)[2], `<polygon points="${q.map((v) => pr(v).map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="${c}" stroke="${c}" stroke-width="1.6"/>`]);
  }
  return F.sort((x, y) => x[0] - y[0]).map((f) => f[1]).join('');
}
const flat = (prof, t, o, f) => { const p = [...prof, ...(o.close || [])].map(([r, y]) => { const q = turn([r * Math.cos(t), y, r * Math.sin(t)], o.yaw || 0, o.pit); return [o.cx + q[0] * o.S, o.cy - q[1] * o.S]; }); return poly(p, f, { sw: 3 }); };
const ell = (cx, cy, r, ry, c, o = {}) => `<ellipse cx="${cx}" cy="${cy.toFixed(1)}" rx="${r.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${o.f || 'none'}" stroke="${c}" stroke-width="${o.sw || 3}"${o.d ? ` stroke-dasharray="${o.d}"` : ''}/>`;
const half = (cx, cy, r, ry, c, up, d) => `<path d="M${(cx - r).toFixed(1)} ${cy.toFixed(1)}A${r.toFixed(1)} ${ry.toFixed(1)} 0 0 ${up ? 1 : 0} ${(cx + r).toFixed(1)} ${cy.toFixed(1)}" fill="none" stroke="${c}" stroke-width="3"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
const axis = (cx, y1, y2) => L(cx, y1, cx, y2, INK, 2.5, '10 6');
const X = 462, fact = (t, y, a, b, f = INK, z = 34) => G(t, T(X, y, a, { a: 'start', z: 27, f: SUB }), T(776, y + 2, b, { a: 'end', z, w: 800, f }), L(X, y + 22, 776, y + 22, RULE));
unit({
sem: 2, n: 6, t: "Cylinders, Cones and Spheres", sub: "Spin a flat shape to make a solid",
pal: { a: '#c8700a', at: '#9e5500', b: '#46538a', al: '#fcead0', bl: '#e4e7f4', deep: '#2a2f3d', on: '#fff' },
art: () => `<path d="M14 190v72a28 10 0 0 0 56 0v-72z" fill="#e0912a"/><path d="M46 190v81.8a28 10 0 0 0 24-9.8v-72z" fill="#b96f14"/><ellipse cx="42" cy="190" rx="28" ry="10" fill="#ffd48a"/>`
  + `<path d="M108 150L70 274a38 13 0 0 0 76 0z" fill="#7f90d8"/><path d="M108 150L116 286.7a38 13 0 0 0 30-12.7z" fill="#5a69ae"/>`
  + `<circle cx="172" cy="234" r="32" fill="#f2f0ea"/><path d="M186 205.2a32 32 0 0 1-38 50 38 38 0 0 0 38-50z" fill="#c9c6bd"/><path d="M0 291H210" stroke="#59617a" stroke-width="2"/>`,
motions: [
{
  title: "Spin a rectangle", sub: "Bases, side and height of a cylinder", steps: 4, base: { r: 3, h: 5 }, set: [{ k: 'r', name: "Width of the rectangle", unit: 'cm', min: 1, max: 6, step: 1 }, { k: 'h', name: "Height of the rectangle", unit: 'cm', min: 1, max: 8, step: 1 }],
  say: (p) => [`Here is a rectangle ${p.r} cm wide and ${p.h} cm high. Spin it around its height.`, "After one full turn, it makes a cylinder.", "The two parallel, congruent faces are the bases. The curved face that joins them is the side.", `The width of the rectangle becomes the radius of the base, ${p.r} cm, and its height becomes the height, ${p.h} cm.`],
  ask: ["What cylinder do we get if we spin it around its width?", "How are a prism and a cylinder different?", "What shape is a cylinder from the front?"],
  draw(s, p) {
    const S = Math.min(168 / p.r, 318 / (p.h + p.r * .7)), o1 = { pit: .34, S, cx: 215, cy: 225 }, H = p.h / 2, prof = [[0, H], [p.r, H], [p.r, -H], [0, -H]], a = k(s, 1, 1.9) * TAU, on1 = k(s, 2, 2.5), R1 = p.r * S, ry = R1 * Math.sin(.34), yt = 225 - H * S * Math.cos(.34), yb = 225 + H * S * Math.cos(.34); let o = '';
    if (a < .02) o += flat(prof, 0, o1, CMP); else o += lathe(prof, a, { ...o1, col: (j) => j === 1 ? shade(BASE, .3) : on1 > .5 ? YEL : shade(BASE, .3) }) + (a < TAU - .02 ? flat(prof, a, o1, CMP) : '');
    if (a > TAU - .02) o += ell(215, yt, R1, ry, INK) + L(215 - R1, yt, 215 - R1, yb, INK, 3) + L(215 + R1, yt, 215 + R1, yb, INK, 3) + half(215, yb, R1, ry, INK, 0) + half(215, yb, R1, ry, '#fff', 1, '7 6');
    o += axis(215, Math.max(6, yt - ry - 22), yt) + axis(215, yb + (a > 1 ? ry : 0), Math.min(446, yb + ry + 22));
    o += G(1 - k(s, 1, 1.2), T(215 + R1 / 2, yt - 14, `${p.r} cm`, { z: 26, w: 700, f: CMP }), T(215 + R1 + 14, 234, `${p.h} cm`, { a: 'start', z: 26, w: 700, f: BASE }));
    o += fact(on1, 70, "Base", "2 equal circles", CMP, 30) + fact(on1, 134, "Side", "1 curved face", BASE, 30);
    return o + G(k(s, 3, 3.5), L(215, yt, 215 + R1, yt, INK, 4), `<circle cx="215" cy="${yt.toFixed(1)}" r="6" fill="${INK}"/>`, L(215 - R1 - 20, yt, 215 - R1 - 20, yb, CMP, 5)) + fact(k(s, 3, 3.4), 228, "Base radius", `${p.r} cm`, INK, 38) + fact(k(s, 3.15, 3.5), 298, "Base diameter", `${p.r * 2} cm`, INK, 38) + fact(k(s, 3.3, 3.7), 368, "Height", `${p.h} cm`, CMP, 38);
  },
},
{
  title: "Unfold a cylinder", sub: "Cut the side and it is a rectangle", steps: 4, base: { r: 3, h: 8 }, set: [{ k: 'r', name: "Base radius", unit: 'cm', min: 1, max: 5, step: 1 }, { k: 'h', name: "Height", unit: 'cm', min: 4, max: 12, step: 1 }],
  say: (p) => ["Here is a cylinder. Cut around the bases and down the side.", "Unfolded, it is 2 circles and 1 rectangle. This is the net of the cylinder.", `The width of the rectangle equals the circumference of the base: ${p.r} × 2 × 3.14 = ${num(p.r * 2 * PI)} cm.`, `The height of the rectangle equals the height of the cylinder, ${p.h} cm.`],
  ask: ["What happens if the side is wider than the circumference of the base?", "Could we fold it if both circles were on the same side of the rectangle?", "What shape do we get if we cut the side at a slant?"],
  draw(s, p) {
    const { r, h } = p, t = k(s, 1, 2), W1 = TAU * r, S = mix(Math.min(66, 330 / (h + r)), Math.min(400 / W1, 404 / (h + 4 * r)), t), pit = .42 * (1 - t), cx = 224, cy = 225, K = (1 - t) / r, f = (1 - t) * Math.PI / 2, F = [], N = 48; let o = '';
    const at = (v) => turn(v, 0, pit), pr = (q) => [cx + q[0] * S, cy - q[1] * S], side = (u) => K < 1e-4 ? [u, r] : [Math.sin(K * u) / K, (Math.cos(K * u) - 1) / K + r], pts = (q) => q.map((v) => pr(v).map((n) => n.toFixed(1)).join(',')).join(' ');
    for (let i = 0; i < N; i++) { const u1 = (i / N - .5) * W1, u2 = ((i + 1) / N - .5) * W1, [x1, z1] = side(u1), [x2, z2] = side(u2), q = [[x1, h / 2, z1], [x2, h / 2, z2], [x2, -h / 2, z2], [x1, -h / 2, z1]].map(at), c = shade(BASE, .42 - .3 * Math.abs(Math.sin(K * (u1 + u2) / 2)) * (1 - t)); F.push([mean(q)[2], `<polygon points="${pts(q)}" fill="${c}" stroke="${c}" stroke-width="1.6"/>` + L(...pr(q[0]), ...pr(q[1]), INK, 2.5) + L(...pr(q[3]), ...pr(q[2]), INK, 2.5) + (i ? '' : L(...pr(q[0]), ...pr(q[3]), INK, 3)) + (i === N - 1 ? L(...pr(q[1]), ...pr(q[2]), INK, 3) : '')]); }
    for (const g of [1, -1]) { const q = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, d = r - r * Math.cos(a); return at([r * Math.sin(a), g * (h / 2 + d * Math.cos(f)), r - d * Math.sin(f)]); }); F.push([mean(q)[2] + (t > .9 ? 1 : 0) + (g > 0 ? .02 : -.02), `<polygon points="${pts(q)}" fill="${YEL}" stroke="${INK}" stroke-width="2.5"/>`]); }
    o += F.sort((a, b) => a[0] - b[0]).map((q) => q[1]).join('');
    const xl = cx - W1 * S / 2, xr = cx + W1 * S / 2, y1 = cy - h * S / 2, y2 = cy + h * S / 2, w2 = k(s, 2, 2.5), h2 = k(s, 3, 3.5);
    o += G(w2, L(xl, y1, xr, y1, CMP, 8), ell(cx, y1 - r * S, r * S, r * S, CMP, { sw: 6 })) + G(h2, L(xl, y1, xl, y2, BASE, 8));
    o += fact(k(s, 1.6, 2), 66, "Base", "2 circles", CMP, 32) + fact(k(s, 1.6, 2), 130, "Side", "1 rectangle", BASE, 32);
    return o + G(w2, T(X, 196, "Width = circumference", { a: 'start', z: 26, w: 700 }), T(X, 236, `${r} × 2 × 3.14`, { a: 'start', z: 29, f: SUB }), T(776, 284, `= ${num(r * 2 * PI)} cm`, { a: 'end', z: 40, w: 800, f: CMP })) + G(h2, L(X, 308, 776, 308, RULE), T(X, 350, "Same as the height", { a: 'start', z: 26, w: 700 }), T(776, 404, `${h} cm`, { a: 'end', z: 40, w: 800, f: BASE }));
  },
},
{
  title: "Spin a right triangle", sub: "Slant height and height of a cone", steps: 4, base: { q: '3, 4, 5' }, set: [{ k: 'q', name: "Radius, height, slant height", unit: '', list: ['3, 4, 5', '4, 3, 5', '6, 8, 10', '5, 12, 13', '8, 15, 17'] }],
  say: (p) => { const [r, h, l] = p.q.split(', '); return [`A right triangle has a base of ${r} cm and a height of ${h} cm. Spin it around its height.`, "After one full turn, it makes a cone. It has 1 circular base and a curved side.", `The height is the length from the apex straight down to the base: ${h} cm.`, `A line from the apex to the edge of the base is a slant height. They are all ${l} cm.`]; },
  ask: ["Why is the slant height longer than the height?", "How many slant lines can we draw?", "What shape is a cone from the front?"],
  draw(s, p) {
    const [r, h, l] = p.q.split(', ').map(Number), pit = .32, S = Math.min(166 / r, 330 / (h + r * .4)), o1 = { pit, S, cx: 215, cy: 218 }, H = h / 2, prof = [[0, H], [r, -H], [0, -H]], a = k(s, 1, 1.9) * TAU, R1 = r * S, ry = R1 * Math.sin(pit), yt = 218 - H * S * Math.cos(pit), yb = 218 + H * S * Math.cos(pit), fd = k(s, 2, 2.4); let o = '';
    if (a < .02) o += flat(prof, 0, o1, CMP); else o += lathe(prof, a, { ...o1, col: () => shade(BASE, .3) }) + (a < TAU - .02 ? flat(prof, a, o1, CMP) : '');
    if (a > TAU - .02) { const D = yb - yt, sn = Math.min(1, ry / D), ty = yb - ry * sn, tx = R1 * Math.sqrt(1 - sn * sn); o += G(fd * .6, `<path d="M215 ${yt.toFixed(1)}L${(215 - tx).toFixed(1)} ${ty.toFixed(1)}A${R1.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(215 + tx).toFixed(1)} ${ty.toFixed(1)}z" fill="#fff"/>`) + ell(215, yb, R1, ry, fd > .1 ? INK : 'none', { sw: 2, d: '7 6' }) + `<path d="M${(215 - tx).toFixed(1)} ${ty.toFixed(1)}L215 ${yt.toFixed(1)}L${(215 + tx).toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` + `<path d="M${(215 - tx).toFixed(1)} ${ty.toFixed(1)}A${R1.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(215 + tx).toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="3"/>`; }
    o += axis(215, Math.max(4, yt - 24), yt) + G(1 - k(s, 1, 1.2), T(215 + R1 / 2, yb + 34, `${r} cm`, { z: 26, w: 700, f: CMP }), T(203, 224, `${h} cm`, { a: 'end', z: 26, w: 700, f: BASE }));
    o += G(fd, L(215, yt, 215, yb, CMP, 5), L(215, yb, 215 + R1, yb, INK, 3.5), `<path d="M215 ${(yb - 14).toFixed(1)}h14v14" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
    const ml = k(s, 3, 3.6); [-.95, .15, .8].forEach((g, i) => { const e = [215 + R1 * Math.sin(g * 1.35), yb + ry * Math.cos(g * 1.35)]; o += G(ml, L(215, yt, mix(215, e[0], ml), mix(yt, e[1], ml), BASE, i ? 3 : 6)); });
    o += G(k(s, 1.8, 2.1), `<circle cx="215" cy="${yt.toFixed(1)}" r="8" fill="${INK}" stroke="#fff" stroke-width="2.5"/>`, T(232, yt + 2, "Apex", { a: 'start', z: 24, w: 700 }));
    o += fact(k(s, 1.6, 2), 112, "Base", "1 circle", INK, 32) + fact(k(s, 1.6, 2), 176, "Side", "1 curved face", INK, 32) + fact(fd, 252, "Height", `${h} cm`, CMP, 40) + fact(ml, 326, "Slant height", `${l} cm`, BASE, 40);
    return o + G(k(s, 3.5, 3.9), T(X, 392, `${l} cm > ${h} cm`, { a: 'start', z: 28, w: 700 }));
  },
},
{
  title: "Spin a half circle", sub: "Center and radius of a sphere", steps: 4, base: { r: 5 }, set: [{ k: 'r', name: "Radius of the half circle", unit: 'cm', min: 1, max: 20, step: 1 }],
  say: (p) => [`Spin a half circle with a radius of ${p.r} cm around its diameter.`, "After one full turn, it makes a sphere, the shape of a ball.", `The innermost point is the center. A line from the center to the surface is a radius, ${p.r} cm.`, "Unlike a cylinder or a cone, a sphere looks like a circle from the top, the front and the side."],
  ask: ["How many radii can we draw in a sphere?", "Where should we cut a sphere to get the biggest circle?", "What is the same about a cylinder, a cone and a sphere from the top?"],
  draw(s, p) {
    const S = 150, o1 = { pit: .34, S, cx: 215, cy: 225 }, prof = Array.from({ length: 21 }, (_, i) => [Math.sin(i / 20 * Math.PI), Math.cos(i / 20 * Math.PI)]), a = k(s, 1, 1.9) * TAU, c = k(s, 2, 2.4); let o = '';
    if (a < .02) o += flat(prof, 0, o1, CMP); else o += lathe(prof, a, { ...o1, col: () => shade(BASE, .3) }) + (a < TAU - .02 ? flat(prof, a, o1, CMP) : '');
    if (a > TAU - .02) o += `<circle cx="215" cy="225" r="${S}" fill="#fff" fill-opacity="${(c * .45).toFixed(2)}" stroke="${INK}" stroke-width="3"/>` + half(215, 225, S, S * Math.sin(.34), INK, 0) + half(215, 225, S, S * Math.sin(.34), INK, 1, '7 6');
    o += axis(215, 34, 225 - S * Math.cos(.34)) + axis(215, 225 + S * Math.cos(.34), 416);
    o += G(1 - k(s, 1, 1.2), L(215, 225, 215 + S, 225, INK, 4), T(215 + S / 2, 212, `${p.r} cm`, { z: 28, w: 800, f: '#fff' }));
    [[.1, .3], [2.2, .75], [4.4, -.4]].forEach(([y, t], i) => { const q = turn([Math.cos(t) * Math.cos(y), Math.sin(t), Math.cos(t) * Math.sin(y)], 0, .34); o += G(c, L(215, 225, 215 + q[0] * S * c, 225 - q[1] * S * c, i ? BASE : CMP, i ? 3 : 6)); });
    o += G(c, `<circle cx="215" cy="225" r="9" fill="${INK}" stroke="#fff" stroke-width="2.5"/>`, T(203, 258, "Center", { a: 'end', z: 26, w: 800 }));
    o += fact(c, 62, "Radius", `${p.r} cm`, CMP, 38) + fact(c, 130, "Diameter", `${p.r * 2} cm`, INK, 38);
    // 세 입체도형을 위, 앞, 옆에서 본 모양
    const cx = [596, 666, 736], v = k(s, 3, 3.5); let g = ["Top", "Front", "Side"].map((t, i) => T(cx[i], 206, t, { z: 25, w: 700, f: SUB })).join(''); const circ = (x, y, f) => `<circle cx="${x}" cy="${y}" r="21" fill="${f}"/>`, sq = (x, y, f) => R(x - 17, y - 21, 34, 42, f), tr = (x, y, f) => `<path d="M${x} ${y - 23}l24 44h-48z" fill="${f}"/>`;
    [["Cylinder", [circ, sq, sq], BASE], ["Cone", [circ, tr, tr], BASE], ["Sphere", [circ, circ, circ], CMP]].forEach(([n, fs, f], j) => { const y = 248 + j * 66; g += T(X, y + 9, n, { a: 'start', z: 24, w: 700, f: j === 2 ? CMP : INK }) + fs.map((q, i) => q(cx[i], y, f)).join('') + (j < 2 ? L(X, y + 33, 776, y + 33, RULE) : ''); });
    return o + G(v, g);
  },
},
],
pages: [
{ m: [1], t: "Cylinder", q: "What solid do we get when we spin a rectangle?", pen: "Two bases, one curved side",
  def: "A solid shaped like a column, with two parallel, congruent circles, is called a **cylinder**.",
  sec: () => box("Parts of a cylinder", tb([["Base", "Two parallel, congruent faces"], ["Side", "The curved face that joins the two bases"], ["Height", "The length of a line that meets both bases at right angles"]], 'text')),
  wrong: ["A rectangle 3 cm wide and 5 cm high is spun around its height. What is the diameter of the base?", '3 cm', '3 × 2 = 6 (cm)', "The width is the distance from the axis to the outside. It is the radius, not the diameter."],
  tell: "Write one thing that is the same and one that is different about cylinders and prisms.", st: "What is the same is",
  easy: { fill: ["In a cylinder, the two parallel, congruent faces are the [[bases]].", "The curved face that joins the two bases is the [[side]].", "The length of a line that meets both bases at right angles is the [[height]]."], ex: "Spin around the height: width 4 cm, height 7 cm → radius 4 cm, height 7 cm", todo: ["Width 5 cm, height 9 cm → radius [[5]] cm, height [[9]] cm", "Width 6 cm, height 2 cm → diameter [[12]] cm, height [[2]] cm"] },
  hard: { p: [["A rectangle 4 cm wide and 6 cm high is spun once around its width and once around its height, making two cylinders. What is the difference between the areas of one base of each, in cm²? (Use 3.14 for pi.)", '62.8 cm²'], ["A cylinder with a base radius of 5 cm looks like a square from the front. How many centimeters is its height?", '10 cm']], make: "Write a problem about the size of a cylinder made by spinning a rectangle." } },
{ m: [2], t: "The net of a cylinder", q: "What shape is the side of a cylinder when we unfold it?", pen: "As wide as the base is around!",
  def: "A picture of a cylinder cut open and laid flat is called the **net** of the cylinder.",
  sec: () => two(["Width of the side", "It equals the circumference of the base.<br>3 × 2 × 3.14 = 18.84 (cm)"], ["Height of the side", "It equals the height of the cylinder.<br>8 cm"]),
  wrong: ["A cylinder has a base radius of 2 cm. In its net, how wide is the side?", '2 × 2 = 4 (cm)', '2 × 2 × 3.14 = 12.56 (cm)', "The side wraps once around the base. Its width equals the circumference, not the diameter."],
  tell: "Explain what happens if the side is narrower than the circumference of the base.", st: "When we roll up the side,",
  easy: { fill: ["In the net, the side is a [[rectangle]].", "The width of the side equals the [[circumference]] of the base.", "The height of the side equals the [[height]] of the cylinder."], ex: "Radius 5 cm, height 8 cm → width 31.4 cm, height 8 cm", todo: ["Radius 2 cm, height 9 cm → width [[12.56]] cm, height [[9]] cm", "Diameter 10 cm, height 6 cm → width [[31.4]] cm, height [[6]] cm"] },
  hard: { p: [["In a net, the side is 37.68 cm wide and 10 cm high. What is the base radius of the cylinder in centimeters? (Use 3.14 for pi.)", '6 cm'], ["A can has a base radius of 4 cm and a height of 15 cm. Paper is wrapped once around its side with no overlap. What is the area of the paper in cm²? (Use 3.14 for pi.)", '376.8 cm²']], make: "Write a problem that gives some lengths of a net and asks for the others." } },
{ m: [3], t: "Cone", q: "What solid do we get when we spin a right triangle?", pen: "Slant is longer than height",
  def: "A solid with a circular base and a curved side that comes to a point is called a **cone**.",
  sec: () => box("Parts of a cone", tb([["Apex", "The pointed tip of the cone"], ["Slant height", "A line from the apex to a point on the edge of the base"], ["Height", "The length from the apex straight down to the base"]], 'text')),
  wrong: ["Where do we measure the height of a cone?", "Along the slanted side", "Straight down from the apex", "The length along the side is the slant height. It is always longer than the height."],
  tell: "Write one thing that is the same and one that is different about cones and pyramids.", st: "What is the same is",
  easy: { fill: ["The base of a cone is a [[circle]], and there is [[1]] base.", "A line from the apex to a point on the edge of the base is the [[slant height]].", "The length from the apex straight down to the base is the [[height]]."], ex: "Radius 3 cm, height 4 cm, slant height 5 cm → diameter 6 cm", todo: ["Radius 6 cm, height 8 cm, slant height 10 cm → diameter [[12]] cm", "One slant height is 13 cm → every slant height is [[13]] cm"] },
  hard: { p: [["A cone has a base radius of 6 cm and a slant height of 15 cm. What is the perimeter of its front view in centimeters?", '42 cm'], ["A right triangle with a base of 5 cm, a height of 12 cm and a third side of 13 cm is spun around its height. What is the area of the base of the cone in cm²? (Use 3.14 for pi.)", '78.5 cm²']], make: "Write a cone problem where you must tell the slant height from the height." } },
{ m: [4], t: "Sphere", q: "What solid do we get when we spin a half circle around its diameter?", pen: "A circle from every side",
  def: "A solid shaped like a ball is called a **sphere**.",
  sec: () => box("Comparing the three solids", tb([['', "Cylinder", "Cone", "Sphere"], ["From the top", "Circle", "Circle", "Circle"], ["From the front", "Rectangle", "Triangle", "Circle"], ["Number of bases", "2", "1", "None"]])),
  wrong: ["Which line is a radius of a sphere?", "Between two points on the surface", "From the center to the surface", "A radius of a sphere always starts at the center. It has the same length in every direction."],
  tell: "Sort a cylinder, a cone and a sphere into two groups, and write your rule.", st: "I sorted them by",
  easy: { fill: ["The innermost point of a sphere is its [[center]].", "A line from the center to a point on the surface is a [[radius]].", "From every direction, a sphere looks like a [[circle]]."], ex: "Half circle, diameter 10 cm → sphere with radius 5 cm", todo: ["Half circle, diameter 16 cm → sphere with radius [[8]] cm", "Sphere with radius 6 cm → diameter [[12]] cm"] },
  hard: { p: [["A sphere fits exactly inside a cube-shaped box with 14 cm edges. If the sphere is cut exactly in half, what is the area of the cut face in cm²? (Use 3.14 for pi.)", '153.86 cm²'], ["A sphere with a radius of 4 cm fits exactly inside a cylinder. How many centimeters are the base diameter and the height of the cylinder?", ["Diameter 8 cm", "Height 8 cm"]]], make: "Write a problem with 3 hints that lead to a cylinder, a cone or a sphere." } },
],
sum: [["Spin a rectangle", "Cylinder"], ["Spin a right triangle", "Cone"], ["Spin a half circle", "Sphere"], ["Width of the side", "Circumference of the base"]],
});
}

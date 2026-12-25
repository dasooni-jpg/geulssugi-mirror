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
sem: 2, n: 6, t: '원기둥, 원뿔, 구', sub: '빙 돌리면 생기는 입체도형',
pal: { a: '#c8700a', at: '#9e5500', b: '#46538a', al: '#fcead0', bl: '#e4e7f4', deep: '#2a2f3d', on: '#fff' },
art: () => `<path d="M14 190v72a28 10 0 0 0 56 0v-72z" fill="#e0912a"/><path d="M46 190v81.8a28 10 0 0 0 24-9.8v-72z" fill="#b96f14"/><ellipse cx="42" cy="190" rx="28" ry="10" fill="#ffd48a"/>`
  + `<path d="M108 150L70 274a38 13 0 0 0 76 0z" fill="#7f90d8"/><path d="M108 150L116 286.7a38 13 0 0 0 30-12.7z" fill="#5a69ae"/>`
  + `<circle cx="172" cy="234" r="32" fill="#f2f0ea"/><path d="M186 205.2a32 32 0 0 1-38 50 38 38 0 0 0 38-50z" fill="#c9c6bd"/><path d="M0 291H210" stroke="#59617a" stroke-width="2"/>`,
motions: [
{
  title: '직사각형을 돌리면', sub: '원기둥의 밑면, 옆면, 높이', steps: 4, base: { r: 3, h: 5 }, set: [{ k: 'r', name: '직사각형의 가로', unit: 'cm', min: 1, max: 6, step: 1 }, { k: 'h', name: '직사각형의 세로', unit: 'cm', min: 1, max: 8, step: 1 }],
  say: (p) => [`가로 ${p.r} cm, 세로 ${p.h} cm인 직사각형이 있습니다. 세로를 축으로 돌립니다.`, '한 바퀴 돌리면 원기둥이 됩니다.', '서로 평행하고 합동인 두 면이 밑면, 두 밑면과 만나는 굽은 면이 옆면입니다.', `직사각형의 가로는 밑면의 반지름 ${p.r} cm, 세로는 높이 ${p.h} cm가 됩니다.`],
  ask: ['가로를 축으로 돌리면 어떤 원기둥이 될까요?', '각기둥과 원기둥은 무엇이 다를까요?', '원기둥을 앞에서 보면 어떤 모양일까요?'],
  draw(s, p) {
    const S = Math.min(168 / p.r, 318 / (p.h + p.r * .7)), o1 = { pit: .34, S, cx: 215, cy: 225 }, H = p.h / 2, prof = [[0, H], [p.r, H], [p.r, -H], [0, -H]], a = k(s, 1, 1.9) * TAU, on1 = k(s, 2, 2.5), R1 = p.r * S, ry = R1 * Math.sin(.34), yt = 225 - H * S * Math.cos(.34), yb = 225 + H * S * Math.cos(.34); let o = '';
    if (a < .02) o += flat(prof, 0, o1, CMP); else o += lathe(prof, a, { ...o1, col: (j) => j === 1 ? shade(BASE, .3) : on1 > .5 ? YEL : shade(BASE, .3) }) + (a < TAU - .02 ? flat(prof, a, o1, CMP) : '');
    if (a > TAU - .02) o += ell(215, yt, R1, ry, INK) + L(215 - R1, yt, 215 - R1, yb, INK, 3) + L(215 + R1, yt, 215 + R1, yb, INK, 3) + half(215, yb, R1, ry, INK, 0) + half(215, yb, R1, ry, '#fff', 1, '7 6');
    o += axis(215, Math.max(6, yt - ry - 22), yt) + axis(215, yb + (a > 1 ? ry : 0), Math.min(446, yb + ry + 22));
    o += G(1 - k(s, 1, 1.2), T(215 + R1 / 2, yt - 14, `${p.r} cm`, { z: 26, w: 700, f: CMP }), T(215 + R1 + 14, 234, `${p.h} cm`, { a: 'start', z: 26, w: 700, f: BASE }));
    o += fact(on1, 70, '밑면', '합동인 원 2개', CMP, 30) + fact(on1, 134, '옆면', '굽은 면 1개', BASE, 30);
    return o + G(k(s, 3, 3.5), L(215, yt, 215 + R1, yt, INK, 4), `<circle cx="215" cy="${yt.toFixed(1)}" r="6" fill="${INK}"/>`, L(215 - R1 - 20, yt, 215 - R1 - 20, yb, CMP, 5)) + fact(k(s, 3, 3.4), 228, '밑면의 반지름', `${p.r} cm`, INK, 38) + fact(k(s, 3.15, 3.5), 298, '밑면의 지름', `${p.r * 2} cm`, INK, 38) + fact(k(s, 3.3, 3.7), 368, '높이', `${p.h} cm`, CMP, 38);
  },
},
{
  title: '원기둥 펼치기', sub: '옆면을 자르면 직사각형', steps: 4, base: { r: 3, h: 8 }, set: [{ k: 'r', name: '밑면의 반지름', unit: 'cm', min: 1, max: 5, step: 1 }, { k: 'h', name: '높이', unit: 'cm', min: 4, max: 12, step: 1 }],
  say: (p) => ['원기둥이 있습니다. 밑면의 둘레와 옆면을 자릅니다.', '펼치면 원 2개와 직사각형 1개가 됩니다. 원기둥의 전개도입니다.', `직사각형의 가로는 밑면의 둘레와 같습니다. ${p.r} × 2 × 3.14 = ${num(p.r * 2 * PI)} (cm)입니다.`, `직사각형의 세로는 원기둥의 높이 ${p.h} cm와 같습니다.`],
  ask: ['옆면의 가로가 밑면의 둘레보다 길면 어떻게 될까요?', '두 원이 직사각형의 같은 쪽에 있으면 접을 수 있을까요?', '옆면을 비스듬히 자르면 어떤 모양일까요?'],
  draw(s, p) {
    const { r, h } = p, t = k(s, 1, 2), W1 = TAU * r, S = mix(Math.min(66, 330 / (h + r)), Math.min(400 / W1, 404 / (h + 4 * r)), t), pit = .42 * (1 - t), cx = 224, cy = 225, K = (1 - t) / r, f = (1 - t) * Math.PI / 2, F = [], N = 48; let o = '';
    const at = (v) => turn(v, 0, pit), pr = (q) => [cx + q[0] * S, cy - q[1] * S], side = (u) => K < 1e-4 ? [u, r] : [Math.sin(K * u) / K, (Math.cos(K * u) - 1) / K + r], pts = (q) => q.map((v) => pr(v).map((n) => n.toFixed(1)).join(',')).join(' ');
    for (let i = 0; i < N; i++) { const u1 = (i / N - .5) * W1, u2 = ((i + 1) / N - .5) * W1, [x1, z1] = side(u1), [x2, z2] = side(u2), q = [[x1, h / 2, z1], [x2, h / 2, z2], [x2, -h / 2, z2], [x1, -h / 2, z1]].map(at), c = shade(BASE, .42 - .3 * Math.abs(Math.sin(K * (u1 + u2) / 2)) * (1 - t)); F.push([mean(q)[2], `<polygon points="${pts(q)}" fill="${c}" stroke="${c}" stroke-width="1.6"/>` + L(...pr(q[0]), ...pr(q[1]), INK, 2.5) + L(...pr(q[3]), ...pr(q[2]), INK, 2.5) + (i ? '' : L(...pr(q[0]), ...pr(q[3]), INK, 3)) + (i === N - 1 ? L(...pr(q[1]), ...pr(q[2]), INK, 3) : '')]); }
    for (const g of [1, -1]) { const q = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * TAU, d = r - r * Math.cos(a); return at([r * Math.sin(a), g * (h / 2 + d * Math.cos(f)), r - d * Math.sin(f)]); }); F.push([mean(q)[2] + (t > .9 ? 1 : 0) + (g > 0 ? .02 : -.02), `<polygon points="${pts(q)}" fill="${YEL}" stroke="${INK}" stroke-width="2.5"/>`]); }
    o += F.sort((a, b) => a[0] - b[0]).map((q) => q[1]).join('');
    const xl = cx - W1 * S / 2, xr = cx + W1 * S / 2, y1 = cy - h * S / 2, y2 = cy + h * S / 2, w2 = k(s, 2, 2.5), h2 = k(s, 3, 3.5);
    o += G(w2, L(xl, y1, xr, y1, CMP, 8), ell(cx, y1 - r * S, r * S, r * S, CMP, { sw: 6 })) + G(h2, L(xl, y1, xl, y2, BASE, 8));
    o += fact(k(s, 1.6, 2), 66, '밑면', '원 2개', CMP, 32) + fact(k(s, 1.6, 2), 130, '옆면', '직사각형 1개', BASE, 32);
    return o + G(w2, T(X, 196, '옆면의 가로 = 밑면의 둘레', { a: 'start', z: 26, w: 700 }), T(X, 236, `${r} × 2 × 3.14`, { a: 'start', z: 29, f: SUB }), T(776, 284, `= ${num(r * 2 * PI)} cm`, { a: 'end', z: 40, w: 800, f: CMP })) + G(h2, L(X, 308, 776, 308, RULE), T(X, 350, '옆면의 세로 = 높이', { a: 'start', z: 26, w: 700 }), T(776, 404, `${h} cm`, { a: 'end', z: 40, w: 800, f: BASE }));
  },
},
{
  title: '직각삼각형을 돌리면', sub: '원뿔의 모선과 높이', steps: 4, base: { q: '3, 4, 5' }, set: [{ k: 'q', name: '반지름, 높이, 모선', unit: '', list: ['3, 4, 5', '4, 3, 5', '6, 8, 10', '5, 12, 13', '8, 15, 17'] }],
  say: (p) => { const [r, h, l] = p.q.split(', '); return [`밑변 ${r} cm, 높이 ${h} cm인 직각삼각형을 높이를 축으로 돌립니다.`, '한 바퀴 돌리면 원뿔이 됩니다. 밑면은 원 1개, 옆면은 굽은 면입니다.', `꼭짓점에서 밑면에 수직인 선분의 길이가 높이입니다. ${h} cm입니다.`, `꼭짓점과 밑면의 둘레의 한 점을 이은 선분이 모선입니다. 모두 ${l} cm로 같습니다.`]; },
  ask: ['모선이 높이보다 긴 까닭은 무엇일까요?', '모선은 몇 개나 그을 수 있을까요?', '원뿔을 앞에서 보면 어떤 모양일까요?'],
  draw(s, p) {
    const [r, h, l] = p.q.split(', ').map(Number), pit = .32, S = Math.min(166 / r, 330 / (h + r * .4)), o1 = { pit, S, cx: 215, cy: 218 }, H = h / 2, prof = [[0, H], [r, -H], [0, -H]], a = k(s, 1, 1.9) * TAU, R1 = r * S, ry = R1 * Math.sin(pit), yt = 218 - H * S * Math.cos(pit), yb = 218 + H * S * Math.cos(pit), fd = k(s, 2, 2.4); let o = '';
    if (a < .02) o += flat(prof, 0, o1, CMP); else o += lathe(prof, a, { ...o1, col: () => shade(BASE, .3) }) + (a < TAU - .02 ? flat(prof, a, o1, CMP) : '');
    if (a > TAU - .02) { const D = yb - yt, sn = Math.min(1, ry / D), ty = yb - ry * sn, tx = R1 * Math.sqrt(1 - sn * sn); o += G(fd * .6, `<path d="M215 ${yt.toFixed(1)}L${(215 - tx).toFixed(1)} ${ty.toFixed(1)}A${R1.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(215 + tx).toFixed(1)} ${ty.toFixed(1)}z" fill="#fff"/>`) + ell(215, yb, R1, ry, fd > .1 ? INK : 'none', { sw: 2, d: '7 6' }) + `<path d="M${(215 - tx).toFixed(1)} ${ty.toFixed(1)}L215 ${yt.toFixed(1)}L${(215 + tx).toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` + `<path d="M${(215 - tx).toFixed(1)} ${ty.toFixed(1)}A${R1.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(215 + tx).toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${INK}" stroke-width="3"/>`; }
    o += axis(215, Math.max(4, yt - 24), yt) + G(1 - k(s, 1, 1.2), T(215 + R1 / 2, yb + 34, `${r} cm`, { z: 26, w: 700, f: CMP }), T(203, 224, `${h} cm`, { a: 'end', z: 26, w: 700, f: BASE }));
    o += G(fd, L(215, yt, 215, yb, CMP, 5), L(215, yb, 215 + R1, yb, INK, 3.5), `<path d="M215 ${(yb - 14).toFixed(1)}h14v14" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
    const ml = k(s, 3, 3.6); [-.95, .15, .8].forEach((g, i) => { const e = [215 + R1 * Math.sin(g * 1.35), yb + ry * Math.cos(g * 1.35)]; o += G(ml, L(215, yt, mix(215, e[0], ml), mix(yt, e[1], ml), BASE, i ? 3 : 6)); });
    o += G(k(s, 1.8, 2.1), `<circle cx="215" cy="${yt.toFixed(1)}" r="8" fill="${INK}" stroke="#fff" stroke-width="2.5"/>`, T(232, yt + 2, '원뿔의 꼭짓점', { a: 'start', z: 24, w: 700 }));
    o += fact(k(s, 1.6, 2), 112, '밑면', '원 1개', INK, 32) + fact(k(s, 1.6, 2), 176, '옆면', '굽은 면 1개', INK, 32) + fact(fd, 252, '높이', `${h} cm`, CMP, 40) + fact(ml, 326, '모선', `${l} cm`, BASE, 40);
    return o + G(k(s, 3.5, 3.9), T(X, 392, `모선 ${l} cm > 높이 ${h} cm`, { a: 'start', z: 28, w: 700 }));
  },
},
{
  title: '반원을 돌리면', sub: '구의 중심과 반지름', steps: 4, base: { r: 5 }, set: [{ k: 'r', name: '반원의 반지름', unit: 'cm', min: 1, max: 20, step: 1 }],
  say: (p) => [`반지름이 ${p.r} cm인 반원을 지름을 축으로 돌립니다.`, '한 바퀴 돌리면 공 모양의 구가 됩니다.', `가장 안쪽의 점이 구의 중심, 중심에서 겉면의 한 점을 이은 선분이 구의 반지름입니다. ${p.r} cm입니다.`, '원기둥, 원뿔과 달리 구는 위에서도 앞에서도 옆에서도 원으로 보입니다.'],
  ask: ['구의 반지름은 몇 개나 그을 수 있을까요?', '구를 어디로 잘라야 가장 큰 원이 나올까요?', '원기둥, 원뿔, 구를 위에서 보면 무엇이 같을까요?'],
  draw(s, p) {
    const S = 150, o1 = { pit: .34, S, cx: 215, cy: 225 }, prof = Array.from({ length: 21 }, (_, i) => [Math.sin(i / 20 * Math.PI), Math.cos(i / 20 * Math.PI)]), a = k(s, 1, 1.9) * TAU, c = k(s, 2, 2.4); let o = '';
    if (a < .02) o += flat(prof, 0, o1, CMP); else o += lathe(prof, a, { ...o1, col: () => shade(BASE, .3) }) + (a < TAU - .02 ? flat(prof, a, o1, CMP) : '');
    if (a > TAU - .02) o += `<circle cx="215" cy="225" r="${S}" fill="#fff" fill-opacity="${(c * .45).toFixed(2)}" stroke="${INK}" stroke-width="3"/>` + half(215, 225, S, S * Math.sin(.34), INK, 0) + half(215, 225, S, S * Math.sin(.34), INK, 1, '7 6');
    o += axis(215, 34, 225 - S * Math.cos(.34)) + axis(215, 225 + S * Math.cos(.34), 416);
    o += G(1 - k(s, 1, 1.2), L(215, 225, 215 + S, 225, INK, 4), T(215 + S / 2, 212, `${p.r} cm`, { z: 28, w: 800, f: '#fff' }));
    [[.1, .3], [2.2, .75], [4.4, -.4]].forEach(([y, t], i) => { const q = turn([Math.cos(t) * Math.cos(y), Math.sin(t), Math.cos(t) * Math.sin(y)], 0, .34); o += G(c, L(215, 225, 215 + q[0] * S * c, 225 - q[1] * S * c, i ? BASE : CMP, i ? 3 : 6)); });
    o += G(c, `<circle cx="215" cy="225" r="9" fill="${INK}" stroke="#fff" stroke-width="2.5"/>`, T(203, 258, '중심', { a: 'end', z: 26, w: 800 }));
    o += fact(c, 62, '구의 반지름', `${p.r} cm`, CMP, 38) + fact(c, 130, '구의 지름', `${p.r * 2} cm`, INK, 38);
    // 세 입체도형을 위, 앞, 옆에서 본 모양
    const cx = [596, 666, 736], v = k(s, 3, 3.5); let g = ['위', '앞', '옆'].map((t, i) => T(cx[i], 206, t, { z: 25, w: 700, f: SUB })).join(''); const circ = (x, y, f) => `<circle cx="${x}" cy="${y}" r="21" fill="${f}"/>`, sq = (x, y, f) => R(x - 17, y - 21, 34, 42, f), tr = (x, y, f) => `<path d="M${x} ${y - 23}l24 44h-48z" fill="${f}"/>`;
    [['원기둥', [circ, sq, sq], BASE], ['원뿔', [circ, tr, tr], BASE], ['구', [circ, circ, circ], CMP]].forEach(([n, fs, f], j) => { const y = 248 + j * 66; g += T(X, y + 9, n, { a: 'start', z: 28, w: 700, f: j === 2 ? CMP : INK }) + fs.map((q, i) => q(cx[i], y, f)).join('') + (j < 2 ? L(X, y + 33, 776, y + 33, RULE) : ''); });
    return o + G(v, g);
  },
},
],
pages: [
{ m: [1], t: '원기둥', q: '직사각형을 빙 돌리면 어떤 입체도형이 될까요?', pen: '밑면은 둘, 옆면은 굽은 면',
  def: '서로 평행하고 합동인 두 원이 있는 기둥 모양의 입체도형을 **원기둥**이라고 합니다.',
  sec: () => box('원기둥의 각 부분', tb([['밑면', '서로 평행하고 합동인 두 면'], ['옆면', '두 밑면과 만나는 굽은 면'], ['높이', '두 밑면에 수직인 선분의 길이']], 'text')),
  wrong: ['가로 3 cm, 세로 5 cm인 직사각형을 세로를 축으로 돌렸습니다. 밑면의 지름은?', '3 cm', '3 × 2 = 6 (cm)', '가로는 축에서 바깥까지의 거리입니다. 지름이 아니라 반지름이 됩니다.'],
  tell: '원기둥과 각기둥의 같은 점과 다른 점을 하나씩 써 봅시다.', st: '같은 점은',
  easy: { fill: ['원기둥에서 서로 평행하고 합동인 두 면을 [[밑면]]이라고 합니다.', '두 밑면과 만나는 굽은 면을 [[옆면]]이라고 합니다.', '두 밑면에 수직인 선분의 길이를 [[높이]]라고 합니다.'], ex: '세로가 축: 가로 4 cm, 세로 7 cm → 반지름 4 cm, 높이 7 cm', todo: ['가로 5 cm, 세로 9 cm → 반지름 [[5]] cm, 높이 [[9]] cm', '가로 6 cm, 세로 2 cm → 지름 [[12]] cm, 높이 [[2]] cm'] },
  hard: { p: [['가로 4 cm, 세로 6 cm인 직사각형을 한 번은 가로를, 한 번은 세로를 축으로 돌려 원기둥 두 개를 만들었습니다. 두 원기둥의 한 밑면의 넓이의 차는 몇 cm²일까요? (원주율: 3.14)', '62.8 cm²'], ['밑면의 반지름이 5 cm인 원기둥을 앞에서 보았더니 정사각형 모양입니다. 원기둥의 높이는 몇 cm일까요?', '10 cm']], make: '직사각형을 돌려 만든 원기둥의 크기를 묻는 문제를 만들어 봅시다.' } },
{ m: [2], t: '원기둥의 전개도', q: '원기둥의 옆면을 펼치면 어떤 모양일까요?', pen: '가로는 밑면의 둘레만큼!',
  def: '원기둥을 잘라서 펼쳐 놓은 그림을 원기둥의 **전개도**라고 합니다.',
  sec: () => two(['옆면의 가로', '밑면의 둘레와 같습니다.<br>3 × 2 × 3.14 = 18.84 (cm)'], ['옆면의 세로', '원기둥의 높이와 같습니다.<br>8 cm']),
  wrong: ['밑면의 반지름이 2 cm인 원기둥의 전개도에서 옆면의 가로는?', '2 × 2 = 4 (cm)', '2 × 2 × 3.14 = 12.56 (cm)', '옆면은 밑면의 둘레를 한 바퀴 감습니다. 지름이 아니라 원주와 길이가 같습니다.'],
  tell: '옆면의 가로가 밑면의 둘레보다 짧으면 어떻게 될지 써 봅시다.', st: '옆면을 말았을 때',
  easy: { fill: ['전개도에서 옆면의 모양은 [[직사각형]]입니다.', '옆면의 가로는 밑면의 [[둘레]]와 같습니다.', '옆면의 세로는 원기둥의 [[높이]]와 같습니다.'], ex: '반지름 5 cm, 높이 8 cm → 가로 31.4 cm, 세로 8 cm', todo: ['반지름 2 cm, 높이 9 cm → 가로 [[12.56]] cm, 세로 [[9]] cm', '지름 10 cm, 높이 6 cm → 가로 [[31.4]] cm, 세로 [[6]] cm'] },
  hard: { p: [['전개도에서 옆면의 가로가 37.68 cm, 세로가 10 cm입니다. 이 전개도로 만든 원기둥의 밑면의 반지름은 몇 cm일까요? (원주율: 3.14)', '6 cm'], ['밑면의 반지름이 4 cm, 높이가 15 cm인 통의 옆면에 종이를 겹치지 않게 한 바퀴 붙입니다. 종이의 넓이는 몇 cm²일까요? (원주율: 3.14)', '376.8 cm²']], make: '전개도의 일부 길이만 알려 주고 나머지를 구하는 문제를 만들어 봅시다.' } },
{ m: [3], t: '원뿔', q: '직각삼각형을 빙 돌리면 어떤 입체도형이 될까요?', pen: '모선은 높이보다 길어요',
  def: '밑면이 원이고 옆면이 굽은 면인 뿔 모양의 입체도형을 **원뿔**이라고 합니다.',
  sec: () => box('원뿔의 각 부분', tb([['꼭짓점', '원뿔에서 뾰족한 부분의 점'], ['모선', '꼭짓점과 밑면의 둘레의 한 점을 이은 선분'], ['높이', '꼭짓점에서 밑면에 수직인 선분의 길이']], 'text')),
  wrong: ['원뿔의 높이는 어디를 재야 할까요?', '옆면을 따라 비스듬히', '꼭짓점에서 밑면에 수직으로', '옆면을 따라 잰 길이는 모선입니다. 모선은 늘 높이보다 깁니다.'],
  tell: '원뿔과 각뿔의 같은 점과 다른 점을 하나씩 써 봅시다.', st: '같은 점은',
  easy: { fill: ['원뿔의 밑면은 [[원]] 모양이고 [[1]]개입니다.', '꼭짓점과 밑면의 둘레의 한 점을 이은 선분을 [[모선]]이라고 합니다.', '꼭짓점에서 밑면에 수직인 선분의 길이를 [[높이]]라고 합니다.'], ex: '반지름 3 cm, 높이 4 cm, 모선 5 cm → 지름 6 cm', todo: ['반지름 6 cm, 높이 8 cm, 모선 10 cm → 지름 [[12]] cm', '모선 하나가 13 cm인 원뿔 → 다른 모선도 모두 [[13]] cm'] },
  hard: { p: [['밑면의 반지름이 6 cm이고 모선이 15 cm인 원뿔을 앞에서 본 모양의 둘레는 몇 cm일까요?', '42 cm'], ['밑변 5 cm, 높이 12 cm, 나머지 한 변 13 cm인 직각삼각형을 높이를 축으로 돌렸습니다. 만들어진 원뿔의 밑면의 넓이는 몇 cm²일까요? (원주율: 3.14)', '78.5 cm²']], make: '모선과 높이를 구별해야 풀 수 있는 원뿔 문제를 만들어 봅시다.' } },
{ m: [4], t: '구', q: '반원을 지름을 축으로 돌리면 어떤 입체도형이 될까요?', pen: '어디서 보아도 원',
  def: '공 모양의 입체도형을 **구**라고 합니다.',
  sec: () => box('세 입체도형 견주기', tb([['', '원기둥', '원뿔', '구'], ['위에서 본 모양', '원', '원', '원'], ['앞에서 본 모양', '직사각형', '삼각형', '원'], ['밑면의 수', '2개', '1개', '없음']])),
  wrong: ['구의 반지름은 어떤 선분일까요?', '겉면의 두 점을 이은 선분', '중심과 겉면의 한 점을 이은 선분', '구의 반지름은 늘 중심에서 시작합니다. 어느 쪽으로 그어도 길이가 같습니다.'],
  tell: '원기둥, 원뿔, 구를 두 무리로 나누고 기준을 써 봅시다.', st: '나눈 기준은',
  easy: { fill: ['구에서 가장 안쪽에 있는 점을 구의 [[중심]]이라고 합니다.', '중심과 겉면의 한 점을 이은 선분을 구의 [[반지름]]이라고 합니다.', '구는 어느 방향에서 보아도 [[원]]으로 보입니다.'], ex: '지름 10 cm인 반원 → 반지름 5 cm인 구', todo: ['지름 16 cm인 반원 → 반지름 [[8]] cm인 구', '반지름 6 cm인 구 → 지름 [[12]] cm'] },
  hard: { p: [['한 모서리가 14 cm인 정육면체 상자에 구가 꼭 맞게 들어갔습니다. 구를 똑같이 반으로 자른 면의 넓이는 몇 cm²일까요? (원주율: 3.14)', '153.86 cm²'], ['원기둥 안에 반지름이 4 cm인 구가 꼭 맞게 들어 있습니다. 원기둥의 밑면의 지름과 높이는 각각 몇 cm일까요?', ['지름 8 cm', '높이 8 cm']]], make: '원기둥, 원뿔, 구 가운데 하나를 힌트 3개로 맞히는 문제를 만들어 봅시다.' } },
],
sum: [['직사각형을 돌리면', '원기둥'], ['직각삼각형을 돌리면', '원뿔'], ['반원을 돌리면', '구'], ['옆면의 가로', '밑면의 둘레']],
});
}

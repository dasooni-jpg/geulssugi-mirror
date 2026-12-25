/*
 * 각기둥·원기둥·각뿔·원뿔 전개도 계산 (화면과 무관한 부분)
 *  전개도 = { kind:'prism'|'cyl'|'pyr'|'cone', faces:[{p:[[x,y]…], r:'b'|'s', n}] (원은 {c:[x,y], rad, r:'b', n}, 부채꼴은 {p:[꼭짓점, 둥근 선 위의 점…], arc:true}), links:[[면, 면, 접는 각, 앞 면의 변, 뒤 면의 변]], why, fix }
 *   r: b 밑면, s 옆면 · n: 이름 차례(가, 나, 다…) · why: 안 되는 까닭 · fix: 바르게 고친 전개도
 *  좌표는 모눈 칸 단위, y 는 아래로 갈수록 커짐. 모든 면은 바깥에서 본 모양이고 꼭짓점은 화면에서 시계 방향
 */
(function (g) {
  const C = g.NetCore, EPS = 1e-6, TAU = Math.PI * 2, N = 36; // N: 원기둥 옆면을 나눈 띠 수
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), r1 = (v) => String(Math.round(v * 10) / 10);
  const edge = (p, k) => [p[k], p[(k + 1) % p.length]], mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const sides = (P) => P.map((_, i) => len(...edge(P, i)));
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  const out = (f) => (f.c ? Array.from({ length: 48 }, (_, i) => [f.c[0] + f.rad * Math.sin(i / 48 * TAU), f.c[1] - f.rad * Math.cos(i / 48 * TAU)]) : f.p);

  // 밑면 모양 (변의 길이는 칸)
  const reg = (n, s) => { const R = s / 2 / Math.sin(Math.PI / n); return Array.from({ length: n }, (_, i) => [R * Math.cos(i / n * TAU), R * Math.sin(i / n * TAU)]); };
  const BASES = {
    tri: reg(3, 3), right: [[0, 0], [4, 3], [0, 3]], iso: [[3, 0], [6, 4], [0, 4]], trap: [[0, 0], [3, 0], [6, 4], [0, 4]],
    rhom: [[0, 0], [3, 0], [3 + 1.8, 2.4], [1.8, 2.4]], pent: reg(5, 2), hex: reg(6, 2),
  };

  // 자식 면을 부모의 변 pe 에 꼭 맞게 옮김 (뒤집지 않고 돌리기만 함)
  function attach(parent, pe, child, ce) {
    const [b, a] = edge(parent, pe), [c, d] = edge(child, ce), u = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(d[1] - c[1], d[0] - c[0]);
    const cs = Math.cos(u), sn = Math.sin(u), m = mid([a, b]), q = mid([c, d]);
    return child.map((p) => { const [x, y] = sub(p, q); return [m[0] + x * cs - y * sn, m[1] + x * sn + y * cs]; });
  }
  const mirror = (P) => P.map((_, k) => { const p = P[(P.length - k) % P.length]; return [-p[0], p[1]]; });
  const rect = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
  // 접는 각: 옆면끼리는 밑면의 바깥각, 옆면과 밑면은 직각
  const turnAt = (P, i) => { const n = P.length, a = sub(P[i], P[(i + n - 1) % n]), b = sub(P[(i + 1) % n], P[i]); return Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); };

  function sat(A, B) { // 볼록한 두 면이 겹치는지
    for (const [p, q] of [[A, B], [B, A]]) for (let i = 0; i < p.length; i++) {
      const [a, b] = edge(p, i), n = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...n), pr = (P) => P.map((v) => (v[0] * n[0] + v[1] * n[1]) / l);
      if (Math.min(...pr(q)) > Math.max(...pr(p)) - 1e-4) return false;
    }
    return true;
  }
  const onLine = (a, b, p) => { const l = len(a, b), d = sub(b, a), q = sub(p, a); return Math.abs(d[0] * q[1] - d[1] * q[0]) / l < 0.05 ? (d[0] * q[0] + d[1] * q[1]) / l : null; };
  function touch(A, B) { // 이어지지 않은 두 면의 변이 나란히 붙으면 접는 선처럼 보이므로 쓰지 않음
    for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
      const [a, b] = edge(A, i), [c, d] = edge(B, j), s = onLine(a, b, c), t = onLine(a, b, d);
      if (s != null && t != null && Math.min(len(a, b), Math.max(s, t)) - Math.max(0, Math.min(s, t)) > 0.05) return true;
    }
    return false;
  }
  const clean = (faces, links) => faces.every((f, i) => faces.every((q, j) => j <= i || links.some(([a, b]) => (a === i && b === j) || (a === j && b === i)) ? true : !sat(out(f), out(q)) && !touch(out(f), out(q))));

  // 왼쪽 위를 0 으로 맞추고, 위에서부터 가·나·다 차례를 매김
  function finish(net) {
    const all = net.faces.flatMap(out), x = Math.min(...all.map((p) => p[0])), y = Math.min(...all.map((p) => p[1])), mv = (p) => [p[0] - x, p[1] - y];
    net.faces = net.faces.map((f) => (f.c ? { ...f, c: mv(f.c) } : { ...f, p: f.p.map(mv) }));
    const m = net.faces.map((f) => (f.c ? f.c : mid(f.p))), ord = m.map((_, i) => i).sort((a, b) => (Math.abs(m[a][1] - m[b][1]) > 0.5 ? m[a][1] - m[b][1] : m[a][0] - m[b][0]));
    ord.forEach((i, k) => (net.faces[i].n = k)); return net;
  }
  const spin = (net) => { const t = ([x, y]) => [-y, x]; return finish({ ...net, faces: net.faces.map((f) => (f.c ? { ...f, c: t(f.c) } : { ...f, p: f.p.map(t) })) }); };

  /*
   * 옆면을 한 줄로 늘어놓은 각기둥 전개도
   *  P 밑면, h 높이, o: { first 맨 왼쪽 옆면, top·bot 밑면을 붙인 옆면(또는 kt·kb 왼쪽부터 몇 번째), wrong 틀리게 만드는 방법, at 바꿀 옆면, by 바꿀 길이, count 옆면 수, other·ce 다른 모양 밑면 }
   */
  function strip(P, h, o = {}) {
    const n = P.length, s = sides(P), first = o.first || 0, wrong = o.wrong, m = o.count ?? n + (wrong === 'less' ? -1 : wrong === 'more' ? 1 : 0), ids = Array.from({ length: m }, (_, k) => (first + n * 3 - k) % n);
    const w = ids.map((i) => s[i] + (wrong === 'length' && i === o.at ? o.by : 0)), faces = [], links = []; let x = 0;
    ids.forEach((i, k) => { faces.push({ p: rect(w[k], h).map(([a, b]) => [a + x, b]), r: 's' }); if (k) links.push([k - 1, k, turnAt(P, ids[k - 1]), 1, 3]); x += w[k]; });
    const put = (poly, k, pe, ce) => { faces.push({ p: attach(faces[k].p, pe, poly, ce), r: 'b' }); links.push([k, faces.length - 1, Math.PI / 2, pe, ce]); return faces.length - 1; };
    const kt = o.kt ?? ids.indexOf(o.top ?? 0), kb = o.kb ?? ids.indexOf(o.bot ?? 0), T = put(P, kt, 0, ids[kt]);
    const B = wrong === 'same' ? put(P, kb, 0, ids[kb]) : wrong === 'flip' ? put(P, kb, 2, ids[kb]) : wrong === 'shape' ? put(o.other, kb, 2, o.ce) : put(mirror(P), kb, 2, n - 1 - ids[kb]);
    const net = finish({ kind: 'prism', faces, links, base: n, h }), nm = (i) => net.faces[i].n;
    if (wrong) {
      net.fix = strip(P, h, { first, top: ids[kt], bot: ids[kb] });
      if (wrong === 'same') net.why = [{ type: 'same', at: [nm(T), nm(B)], faces: [T, B], edges: [] }];
      if (wrong === 'less' || wrong === 'more') net.why = [{ type: 'sides', at: [ids.length, n], faces: [], edges: wrong === 'less' ? P.map((_, i) => i).filter((i) => !ids.includes(i)).flatMap((i) => [`${T}:${i}`, `${B}:${n - 1 - i}`]) : [] }];
      if (wrong === 'shape') net.why = [{ type: 'shape', at: [nm(T), nm(B)], faces: [T, B], edges: [] }];
      if (wrong === 'length') { const k = ids.indexOf(o.at); net.why = [{ type: 'length', at: [nm(k), nm(T)], len: [r1(w[k]), r1(s[o.at])], faces: [], edges: [`${k}:0`, `${T}:${o.at}`] }]; }
      if (wrong === 'flip') { const e = P.map((_, j) => j).filter((j) => j !== ids[kb] && Math.abs(s[j] - s[(2 * ids[kb] - j + 2 * n) % n]) > EPS); net.why = [{ type: 'flip', at: [nm(B)], faces: [], edges: e.map((j) => `${B}:${j}`) }]; }
    }
    return net;
  }
  // 입체를 만든 뒤 모서리를 아무 데나 잘라 펼침 → 언제나 되는 전개도
  function unfold(P, h, rnd) {
    const n = P.length, s = sides(P), loc = [P, ...s.map((w) => rect(w, h)), mirror(P)], all = [];
    for (let i = 0; i < n; i++) all.push([0, i, 1 + i, 0, Math.PI / 2], [1 + i, 2, n + 1, n - 1 - i, Math.PI / 2], [1 + (i + 1) % n, 1, 1 + i, 3, turnAt(P, (i + 1) % n)]);
    for (let guard = 0; guard < 400; guard++) {
      const up = loc.map((_, i) => i), find = (i) => (up[i] === i ? i : find(up[i])), use = [];
      for (const e of all.map((e) => [rnd(), e]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) { const a = find(e[0]), b = find(e[2]); if (a !== b) { up[a] = b; use.push(e); } }
      const pts = loc.map(() => null), list = [1]; pts[1] = loc[1];
      for (const i of list) for (const [a, ea, b, eb] of use) for (const [p, pe, c, ce] of [[a, ea, b, eb], [b, eb, a, ea]]) if (p === i && !pts[c]) { pts[c] = attach(pts[p], pe, loc[c], ce); list.push(c); }
      const faces = pts.map((p, i) => ({ p, r: i === 0 || i === n + 1 ? 'b' : 's' })), links = use.map((e) => [e[0], e[2], e[4], e[1], e[3]]);
      const all2 = pts.flat(), wide = Math.max(...all2.map((p) => p[0])) - Math.min(...all2.map((p) => p[0])), tall = Math.max(...all2.map((p) => p[1])) - Math.min(...all2.map((p) => p[1]));
      if (Math.max(wide, tall) < Math.min(wide, tall) * 2.6 && clean(faces, links)) return finish({ kind: 'prism', faces, links, base: n, h });
    }
    return strip(P, h);
  }
  // 원기둥. r 반지름, w 옆면의 가로, h 높이, a·b 원을 붙인 자리(왼쪽부터 0~1)
  function cyl(r, h, o = {}) {
    const w = o.w ?? TAU * r, r2 = o.r2 ?? r, at = (v) => w * (Math.min(N - 1, Math.floor(v * N)) + 0.5) / N /* 띠 한가운데에 맞춤 */, x1 = at(o.a ?? 0.5), x2 = at(o.b ?? 0.5), up = !!o.same;
    const net = finish({ kind: 'cyl', h, rad: r, faces: [{ p: rect(w, h), r: 's' }, { c: [x1, -r], rad: r, r: 'b' }, { c: [x2, up ? -r2 : h + r2], rad: r2, r: 'b' }], links: [[0, 1, Math.PI / 2], [0, 2, Math.PI / 2]], up }), nm = (i) => net.faces[i].n;
    const why = []; if (up) why.push({ type: 'same', at: [nm(1), nm(2)], faces: [1, 2], edges: [] });
    if (Math.abs(r2 - r) > 1e-3) why.push({ type: 'size', at: [nm(1), nm(2)], faces: [], edges: ['1:0', '2:0'] });
    if (Math.abs(w - TAU * r) > 1e-3) why.push({ type: 'wrap', more: w > TAU * r, len: [r1(w), r1(TAU * r)], at: [nm(0), nm(1)], faces: [], edges: ['0:0', '1:0'] });
    if (why.length) { net.why = why; net.fix = cyl(r, h, { a: o.a, b: o.b }); } return net;
  }

  // ── 각뿔 ──
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], acos = (v) => Math.acos(Math.max(-1, Math.min(1, v)));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  // 세 점에서 같은 거리에 있는 점
  function middle(P) { const [a, b, c] = P, d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), q = [a, b, c].map((p) => p[0] ** 2 + p[1] ** 2); return [(q[0] * (b[1] - c[1]) + q[1] * (c[1] - a[1]) + q[2] * (a[1] - b[1])) / d, (q[0] * (c[0] - b[0]) + q[1] * (a[0] - c[0]) + q[2] * (b[0] - a[0])) / d]; }
  // 밑면 P, 옆 모서리 L 인 각뿔의 접는 각. base[i]: 밑면과 옆면 i, side[i]: 옆면 i 와 i+1
  function lean(P, L) {
    const n = P.length, c = middle(P), H2 = L * L - len(c, P[0]) ** 2; if (H2 < 1e-4) return { flat: true, base: P.map(() => Math.PI * 0.62), side: P.map(() => 1) }; // 옆면이 짧아 만나지 못함 → 구멍이 보이게 세움
    const top = [c[0], c[1], -Math.sqrt(H2)], q = P.map((p) => [p[0], p[1], 0]), sub3 = (a, b) => a.map((v, i) => v - b[i]);
    const m = P.map((_, i) => { const a = q[i], b = q[(i + 1) % n]; let k = unit3(cross(sub3(b, a), sub3(top, a))); if (dot3(k, [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1], 0]) < 0) k = k.map((v) => -v); return k; });
    return { base: m.map((k) => acos(k[2])), side: m.map((k, i) => acos(dot3(k, m[(i + 1) % n]))) };
  }
  // 옆면 삼각형: 변 0 은 밑면의 변 i, 변 1 은 옆면 i-1 과, 변 2 는 옆면 i+1 과 만남
  const flank = (w, L) => [[0, 0], [w, 0], [w / 2, Math.sqrt(Math.max(0.01, L * L - w * w / 4))]];
  // 면들을 이어 붙여 평평하게 놓고, 면 at[0] 의 변 at[1] 이 화면 아래쪽에 눕게 돌림
  function lay(loc, links, at) {
    const pts = loc.map(() => null), list = [at[0]]; pts[at[0]] = loc[at[0]];
    for (const i of list) for (const [a, b, , ea, eb] of links) for (const [p, pe, c, ce] of [[a, ea, b, eb], [b, eb, a, ea]]) if (p === i && !pts[c]) { pts[c] = attach(pts[p], pe, loc[c], ce); list.push(c); }
    const [a, b] = edge(pts[at[0]], at[1]), u = Math.PI - Math.atan2(b[1] - a[1], b[0] - a[0]), cs = Math.cos(u), sn = Math.sin(u); return pts.map((P) => P.map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]));
  }
  /*
   * 각뿔 전개도. ids: 옆면 차례(밑면의 몇 번째 변에 닿는지), on: 밑면을 붙인 옆면의 자리들(별 모양이면 모두), chain: 옆면끼리 이은 자리 [앞, 뒤]
   *  면 차례는 옆면들 다음에 밑면. o.tall: { 자리: 그 옆면만 다른 옆 모서리 길이 }
   */
  function pyr(P, L, ids, on, chain, o = {}) {
    const n = P.length, s = sides(P), A = lean(P, L), m = ids.length, two = o.two != null, loc = [...ids.map((i, k) => flank(s[i], o.tall?.[k] ?? L)), P, ...(two ? [P] : [])];
    const links = [...chain.map(([a, b]) => [a, b, A.side[ids[a]], 2, 1]), ...on.map((k) => [k, m, A.base[ids[k]], 0, ids[k]]), ...(two ? [[o.two, m + 1, A.base[ids[o.two]], 0, ids[o.two]]] : [])];
    const pts = lay(loc, links, on.length > 1 ? [m, ids[on[0]]] : [on[0], 0]); return finish({ kind: 'pyr', faces: pts.map((p, i) => ({ p, r: i < m ? 's' : 'b' })), links, base: n, L });
  }
  const upto = (n) => Array.from({ length: n }, (_, i) => i);
  // 별 모양: 밑면 둘레에 옆면을 모두 붙임. o.wrong: less(o.at 이 빠짐) · length(o.at 만 o.by 만큼 김) · short(옆 모서리가 짧음, o.L)
  function star(P, L, o = {}) {
    const n = P.length, w = o.wrong, ids = upto(n).filter((i) => w !== 'less' || i !== o.at), all = ids.map((_, k) => k), l = w === 'short' ? o.L : L, net = pyr(P, l, ids, all, [], w === 'length' ? { tall: { [o.at]: L + o.by } } : {});
    if (w) mark(net, w, ids, o.at), (net.fix = star(P, L)); return net;
  }
  // 부채 모양: 옆면을 한 꼭짓점에서 차례로 펼치고, 밑면은 o.on 번째 옆면 아래에 붙임. o.wrong: less · more · bases(o.two 번째에도 밑면)
  function fan(P, L, o = {}) {
    const n = P.length, w = o.wrong, m = o.count ?? n + (w === 'less' ? -1 : w === 'more' ? 1 : 0), first = o.first || 0, ids = upto(m).map((k) => (first + k) % n), on = Math.min(m - 1, o.on ?? m >> 1), net = pyr(P, L, ids, [on], upto(m - 1).map((k) => [k, k + 1]), w === 'bases' ? { two: o.two } : {});
    if (w) mark(net, w, ids), (net.fix = fan(P, L, { first, on: Math.min(on, n - 1) })); return net;
  }
  function mark(net, w, ids, at) {
    const n = net.base, m = ids.length, nm = (i) => net.faces[i].n, S = net.faces.map((f) => (f.c ? [] : sides(f.p)));
    if (w === 'less' || w === 'more') net.why = [{ type: 'sides', at: [m, n], faces: [], edges: upto(n).filter((i) => !ids.includes(i)).map((i) => `${m}:${i}`) }];
    if (w === 'bases') net.why = [{ type: 'bases', at: [nm(m), nm(m + 1)], faces: [m, m + 1], edges: [] }];
    if (w === 'short') net.why = [{ type: 'short', at: [], faces: [], edges: ids.flatMap((_, k) => [`${k}:1`, `${k}:2`]) }];
    if (w === 'length') { const b = (at + 1) % n; net.why = [{ type: 'length', at: [nm(at), nm(b)], len: [r1(S[at][2]), r1(S[b][1])], faces: [], edges: [`${at}:2`, `${b}:1`] }]; }
  }
  // 모서리를 아무 데나 잘라 펼친 각뿔
  function unfoldPyr(P, L, rnd) {
    const n = P.length, all = upto(n).flatMap((i) => [[i, n], [i, (i + 1) % n]]);
    for (let guard = 0; guard < 300; guard++) {
      const up = upto(n + 1), find = (i) => (up[i] === i ? i : find(up[i])), use = []; for (const e of all.map((e) => [rnd(), e]).sort((a, b) => a[0] - b[0]).map((q) => q[1])) { const a = find(e[0]), b = find(e[1]); if (a !== b) { up[a] = b; use.push(e); } }
      const on = use.filter((e) => e[1] === n).map((e) => e[0]).sort((a, b) => a - b), net = pyr(P, L, upto(n), on, use.filter((e) => e[1] !== n)); if (clean(net.faces, net.links)) return net;
    }
    return star(P, L);
  }

  // ── 원뿔 ── r 밑면의 반지름, R 모선, o: { a 원을 붙인 자리(0~1), th 부채꼴의 각, two 두 번째 원의 자리 }
  const tangent = (f, k) => { const [z, a, b] = [f.p[0], f.p[k + 1], f.p[k + 2]], m = mid([a, b]), l = len(z, m); return [(m[0] - z[0]) / l, (m[1] - z[1]) / l]; }; // 꼭짓점에서 띠 k 의 가운데로 가는 방향
  function cone(r, R, o = {}) {
    const full = TAU * r / R, th = o.th ?? full, f = { p: [[0, 0], ...upto(N + 1).map((i) => { const u = Math.PI / 2 - th / 2 + th * i / N; return [R * Math.cos(u), R * Math.sin(u)]; })], r: 's', arc: true, R, th }, faces = [f];
    for (const v of o.two == null ? [o.a ?? 0.5] : [o.a ?? 0.5, o.two]) { const k = Math.min(N - 1, Math.floor(v * N)), d = tangent(f, k); faces.push({ c: [d[0] * (R + r), d[1] * (R + r)], rad: r, r: 'b', k }); }
    const net = finish({ kind: 'cone', rad: r, R, faces, links: faces.slice(1).map((_, i) => [0, i + 1, 1]) }), nm = (i) => net.faces[i].n, why = [];
    if (o.two != null) why.push({ type: 'bases', at: [nm(1), nm(2)], faces: [1, 2], edges: [] });
    if (Math.abs(th - full) > 1e-3) why.push({ type: 'bend', more: th > full, len: [r1(th * R), r1(TAU * r)], at: [nm(0), nm(1)], faces: [], edges: ['0:0', '1:0'] });
    if (why.length) { net.why = why; net.fix = cone(r, R, { a: o.a }); } return net;
  }
  // 말았을 때 띠 사이의 각과, 원을 접는 각
  function curl(r, R, th) {
    const q = Math.min(r, R * 0.985), b = 2 * Math.asin(Math.min(1, R * Math.sin(th / N / 2) / q)), H = Math.sqrt(R * R - q * q), nor = (u) => { const a = [q * Math.cos(u), q * Math.sin(u), 0], c = [q * Math.cos(u + b), q * Math.sin(u + b), 0], z = [0, 0, H]; return unit3(cross(c.map((v, i) => v - a[i]), z.map((v, i) => v - a[i]))); }, m = nor(0);
    return [acos(dot3(m, nor(b))), acos(-m[2])];
  }

  // 변 하나를 이루는 점들 (원은 null). 부채꼴의 변: 0 둥근 선, 1·2 모선
  function rim(net, id) { const [i, k] = id.split(':').map(Number), f = net.faces[i]; return f.c ? null : f.arc ? (k === 0 ? f.p.slice(1) : k === 1 ? [f.p[0], f.p[1]] : [f.p[f.p.length - 1], f.p[0]]) : edge(f.p, k); }
  const rims = (net) => net.faces.flatMap((f, i) => (f.c ? [`${i}:0`] : f.arc ? [`${i}:0`, `${i}:1`, `${i}:2`] : f.p.map((_, k) => `${i}:${k}`)));
  const center = (f) => (f.c ? f.c : f.arc ? [0, 1].map((a) => f.p[0][a] + (f.p[1 + (N >> 1)][a] - f.p[0][a]) * 0.64) : mid(f.p));

  // ── 문제용 무작위 ──
  const pick = (l, rnd) => l[Math.floor(rnd() * l.length)];
  // 각뿔: [밑면, 옆면 삼각형의 높이들]. 밑면은 옆 모서리가 모두 같은 것만
  const HILLS = { tri: [reg(3, 3), [3, 4, 5]], sq: [rect(3, 3), [3, 4, 5]], long: [rect(4, 2), [3, 4]], pent: [reg(5, 2), [3, 4]], hex: [reg(6, 2), [3, 4]] };
  const ridge = (P, a) => Math.hypot(a, len(P[0], P[1]) / 2);
  function randomPyr(rnd = Math.random, ok = true, name = pick(Object.keys(HILLS), rnd)) {
    const [P, tall] = HILLS[name], n = P.length, L = ridge(P, pick(tall, rnd)), any = () => Math.floor(rnd() * n);
    for (let guard = 0; guard < 200; guard++) {
      const w = ok ? null : pick(['less', 'more', 'length', 'short', 'bases'], rnd); let net;
      if (ok) { const k = rnd(); net = k < 0.35 ? star(P, L) : k < 0.6 ? fan(P, L, { first: any(), on: any() }) : unfoldPyr(P, L, rnd); }
      else if (w === 'length') net = star(P, L, { wrong: w, at: any(), by: rnd() < 0.5 && L > 3.6 ? -1.2 : 1.4 });
      else if (w === 'short') net = star(P, L, { wrong: w, L: Math.max(len(middle(P), P[0]) * 0.9, Math.max(...sides(P)) * 0.62) });
      else if (w === 'less') net = rnd() < 0.5 && n > 3 ? star(P, L, { wrong: w, at: any() }) : fan(P, L, { wrong: w, first: any(), on: Math.floor(rnd() * (n - 1)) });
      else { const on = any(), two = any(); if (w === 'bases' && on === two) continue; net = fan(P, L, { wrong: w, first: any(), on, two }); }
      if (!clean(net.faces, net.links) || check(net).ok !== ok) continue; if (w === 'short' && check({ ...net, why: null }).ok) continue;
      for (let k = Math.floor(rnd() * 4); k > 0; k--) net = spinWhole(net); return net;
    }
    return ok ? star(P, L) : fan(P, L, { wrong: 'less' });
  }
  function randomCone(rnd = Math.random, ok = true) {
    const [r, R] = pick([[1, 3], [1, 4], [1.5, 4], [1.5, 3], [2, 5], [1, 2]], rnd), a = 0.25 + rnd() * 0.5, full = TAU * r / R; let net;
    if (ok) net = cone(r, R, { a }); else { const k = rnd(); net = k < 0.25 && full > 1.9 && R > r * 2.2 ? cone(r, R, { a: 0.12, two: 0.88 }) : k < 0.65 && full < 3.6 ? cone(r, R, { a, th: full * 1.55 }) : cone(r, R, { a, th: full * 0.6 }); }
    for (let k = rnd() < 0.6 ? 0 : Math.floor(rnd() * 4); k > 0; k--) net = spinWhole(net); return net;
  }
  const HIGH = { tri: [3, 5], right: [3, 6], iso: [3, 5], trap: [3, 5], rhom: [3, 5], pent: [3, 5], hex: [3, 5] };
  function randomPrism(rnd = Math.random, ok = true, name = pick(Object.keys(BASES), rnd)) {
    const P = BASES[name], n = P.length, s = sides(P), h = HIGH[name][0] + Math.floor(rnd() * (HIGH[name][1] - HIGH[name][0] + 1)), any = () => Math.floor(rnd() * n);
    for (let guard = 0; guard < 200; guard++) {
      if (ok && rnd() < 0.4) { const u = unfold(P, h, rnd); return rnd() < 0.3 ? spin(u) : u; }
      const uneven = Math.max(...s) - Math.min(...s) > 0.5, wrong = ok ? null : pick(uneven ? ['same', 'length', 'flip', 'less'] : ['same', 'length', 'less', 'more'], rnd), first = any(); let top = any(), bot = any();
      const last = (first + 1) % n; if ((wrong === 'less') && (top === last || bot === last)) continue; if (wrong === 'same' && top === bot) continue; // 빠질 옆면에는 밑면을 붙일 수 없음
      const at = any(), by = s[at] >= 4 && rnd() < 0.5 ? -1.5 : 1.5; if (wrong === 'length' && (at === top || at === bot)) continue;
      const net = strip(P, h, { first, top, bot, wrong, at, by }); if (wrong === 'flip' && !net.why[0].edges.length) continue; /* 뒤집어도 같은 모양 */ if (!clean(net.faces, net.links) || check(net).ok !== ok) continue;
      return rnd() < 0.25 ? spin(net) : net;
    }
    return strip(P, h, ok ? {} : { wrong: 'more' });
  }
  // 사진과 같은 쪽을 보게 돌림. 밑면의 변이 거의 가로·세로면 똑바로 맞춤
  function turn(net, u) {
    const Q = Math.PI / 2, b = net.faces.find((f) => f.r === 'b' && f.p), off = (a) => a - Math.round(a / Q) * Q, e = b ? b.p.map((_, k) => { const [p, q] = edge(b.p, k); return off(Math.atan2(q[1] - p[1], q[0] - p[0]) + u); }).sort((x, y) => Math.abs(x) - Math.abs(y))[0] : off(u); if (Math.abs(e) < 0.3) u -= e;
    const c = Math.cos(u), s = Math.sin(u), t = ([x, y]) => [x * c - y * s, x * s + y * c]; return { ...finish({ ...net, faces: net.faces.map((f) => (f.c ? { ...f, c: t(f.c) } : { ...f, p: f.p.map(t) })) }), ...(net.fix ? { fix: net.fix } : {}) };
  }
  const spinWhole = (net) => ({ ...spin(net), ...(net.fix ? { fix: net.fix } : {}) });
  function randomCyl(rnd = Math.random, ok = true) {
    const r = pick([1, 1, 1.5], rnd), h = 2 + Math.floor(rnd() * 4), a = 0.2 + rnd() * 0.6, b = 0.2 + rnd() * 0.6; if (ok) return cyl(r, h, { a, b });
    const k = Math.floor(rnd() * 4); if (k === 0) return cyl(r, h, { a: 0.24, b: 0.76, same: true }); if (k === 1) return cyl(r, h, { a, b, r2: r === 1 ? 1.5 : 1 });
    return cyl(r, h, { a, b, w: k === 2 ? r * 4 : r * 8.6 });
  }

  // ── 접기 ──
  // 선(a→b)을 축으로 o 쪽에 있는 면을 뒤로 접는 회전
  function hinge(a, b, o, ang) {
    const l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = Math.cos(ang), s = Math.sin(ang);
    const R = [u[0] * u[0] + c * o[0] * o[0], u[0] * u[1] + c * o[0] * o[1], s * o[0], u[0] * u[1] + c * o[0] * o[1], u[1] * u[1] + c * o[1] * o[1], s * o[1], -s * o[0], -s * o[1], c];
    return [...R, a[0] - R[0] * a[0] - R[1] * a[1], a[1] - R[3] * a[0] - R[4] * a[1], -R[6] * a[0] - R[7] * a[1]];
  }
  const rolled = (net) => net.kind === 'cyl' || net.kind === 'cone';
  function tree(net) {
    const n = net.faces.length, adj = net.faces.map(() => []); for (const [a, b, ang, ea, eb] of net.links) { adj[a].push([b, ang, ea]); adj[b].push([a, ang, eb]); }
    let root = 0; if (!rolled(net)) adj.forEach((l, i) => { if (l.length + (net.faces[i].r === 's' ? 0.5 : 0) > adj[root].length + (net.faces[root].r === 's' ? 0.5 : 0)) root = i; });
    const parent = Array(n).fill(-1), depth = Array(n).fill(-1), order = [root], hin = Array(n).fill(null); depth[root] = 0;
    for (const p of order) for (const [c, ang, pe] of adj[p]) if (depth[c] < 0) {
      depth[c] = depth[p] + 1; parent[c] = p; order.push(c); if (rolled(net)) continue;
      const [a, b] = edge(net.faces[p].p, pe), l = len(a, b); hin[c] = { a, b, o: [(b[1] - a[1]) / l, (a[0] - b[0]) / l], ang };
    }
    const seq = order.slice(1).sort((a, b) => depth[b] - depth[a] || a - b);
    return { root, parent, depth, order, hin, loose: [], seq, steps: rolled(net) ? n : n - 1 };
  }
  // 그릴 조각: 각기둥·각뿔은 면 그대로, 원기둥·원뿔은 옆면을 가는 띠로 나눔. tags[k] 는 k번째 변의 이름(없으면 그리지 않는 선)
  function pieces(net) {
    if (!rolled(net)) return net.faces.map((f, i) => ({ face: i, pts: f.p, tags: f.p.map((_, k) => `${i}:${k}`), label: true }));
    const l = [], discs = () => { net.faces.forEach((f, i) => { if (!i) return; const p = out(f); l.push({ face: i, pts: p, round: true, tags: p.map(() => `${i}:0`), label: true }); }); return l; };
    if (net.kind === 'cone') { const p = net.faces[0].p; for (let i = 0; i < N; i++) l.push({ face: 0, slat: true, pts: [p[0], p[i + 1], p[i + 2]], tags: [i ? null : '0:1', '0:0', i === N - 1 ? '0:2' : null], label: i === N >> 1 }); return discs(); }
    const [[x0, y0], [x1], [, y1]] = net.faces[0].p, sw = (x1 - x0) / N;
    for (let i = 0; i < N; i++) { const a = x0 + i * sw, b = a + sw; l.push({ face: 0, slat: true, pts: [[a, y0], [b, y0], [b, y1], [a, y1]], tags: ['0:0', i === N - 1 ? '0:1' : null, '0:2', i ? null : '0:3'], label: i === N >> 1 }); }
    return discs();
  }
  /*
   * 뒤에 있는 면부터 그릴 차례 정하기. 면을 하나 골라 그 평면의 앞쪽·뒤쪽으로 나누고, 걸치는 면은 잘라 나눔
   *  l: [{ v:[[x,y,z]…], tag:[…], i }], eye: 눈의 z (x, y 는 0)
   */
  function sorted(l, eye) {
    if (l.length < 2) return l; const E = 0.04;
    const plane = ({ v }) => { let n = [0, 0, 0]; for (let k = 0; k < v.length; k++) { const a = v[k], b = v[(k + 1) % v.length]; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; } const s = Math.hypot(...n) || 1; n = n.map((q) => q / s); return [...n, n[0] * v[0][0] + n[1] * v[0][1] + n[2] * v[0][2]]; };
    const dist = (P, p) => P[0] * p[0] + P[1] * p[1] + P[2] * p[2] - P[3]; let best = null;
    l.forEach((f) => { const P = plane(f), cut = l.reduce((c, q) => { const d = q.v.map((p) => dist(P, p)); return c + (Math.min(...d) < -E && Math.max(...d) > E); }, 0); if (!best || cut < best.cut) best = { f, P, cut }; });
    const A = [], B = [], P = best.P, on = [best.f];
    for (const q of l) {
      if (q === best.f) continue; const d = q.v.map((p) => dist(P, p)), lo = Math.min(...d), hi = Math.max(...d);
      if (hi <= E && lo >= -E) on.push(q); else if (lo >= -E) A.push(q); else if (hi <= E) B.push(q);
      else for (const [sg, to] of [[1, A], [-1, B]]) {
        const v = [], tag = []; q.v.forEach((p, k) => { const m = (k + 1) % q.v.length, a = d[k] * sg, b = d[m] * sg, z = q.v[m], t = a / (a - b), x = () => p.map((c, j) => c + (z[j] - c) * t); if (a >= 0) { v.push(p); if (b >= 0) tag.push(q.tag[k]); else { tag.push(q.tag[k]); v.push(x()); tag.push(null); } } else if (b > 0) { v.push(x()); tag.push(q.tag[k]); } });
        if (v.length > 2) to.push({ ...q, v, tag, part: true });
      }
    }
    const front = dist(P, [0, 0, eye]) > 0; return [...sorted(front ? B : A, eye), ...on, ...sorted(front ? A : B, eye)];
  }
  const mid3 = (l) => [0, 1, 2].map((a) => l.reduce((c, p) => c + p[a], 0) / l.length);
  // 원뿔의 옆면 띠들과 원 사이를 지나는 평면을 찾아, 눈이 원 쪽에 있으면 true. 평면은 원과 옆면이 닿는 점을 지남
  function parting(slats, disc, eye) {
    const pts = slats.flat(); let best = null, at = null; for (const p of disc) for (const q of pts) { const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (!at || d < at.d) at = { d, p }; }
    const c = mid3(disc), o = at.p, w = unit3(c.map((v, i) => v - o[i])), n = unit3(cross(disc[0].map((v, i) => v - c[i]), disc[disc.length >> 2].map((v, i) => v - c[i])));
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, m = w.map((v, i) => v * Math.cos(a) + n[i] * Math.sin(a)), f = (p) => m[0] * (p[0] - o[0]) + m[1] * (p[1] - o[1]) + m[2] * (p[2] - o[2]), low = Math.max(0, ...pts.map(f)), bad = low + Math.max(0, ...disc.map((p) => -f(p))), gain = f(c) - f(mid3(pts)); if (!best || bad < best.bad - 1e-3 || (bad < best.bad + 1e-3 && gain > best.gain)) best = { bad, gain, on: f(eye) > 0 }; }
    return best.on;
  }
  // t: 0(펼침)~1(다 접음). 조각마다 3×4 행렬
  function pose(net, tr, t, stepwise, cap = {}) {
    if (!rolled(net)) {
      const M = net.faces.map(() => C.ID);
      for (const i of tr.order.slice(1)) { const k = stepwise ? Math.max(0, Math.min(1, t * tr.steps - tr.seq.indexOf(i))) : t, h = tr.hin[i]; M[i] = C.mul(M[tr.parent[i]], hinge(h.a, h.b, h.o, Math.min(k, cap[i] ?? 1) * h.ang)); }
      return M;
    }
    const at = (k) => (stepwise ? Math.max(0, Math.min(1, t * tr.steps - k)) : t);
    if (net.kind === 'cone') {
      const f = net.faces[0], [z, ...q] = f.p, m = N >> 1, [d, e] = curl(net.rad, f.R, f.th), M = Array(N).fill(C.ID), v = (i, sg) => { const l = len(z, q[i]); return [z, q[i], [-(q[i][1] - z[1]) / l * sg, (q[i][0] - z[0]) / l * sg], d * at(0)]; };
      for (let i = m + 1; i < N; i++) M[i] = C.mul(M[i - 1], hinge(...v(i, 1))); for (let i = m - 1; i >= 0; i--) M[i] = C.mul(M[i + 1], hinge(...v(i + 1, -1)));
      net.faces.forEach((c, i) => { if (i) M.push(C.mul(M[c.k], hinge(q[c.k], q[c.k + 1], tangent(f, c.k), Math.min(at(i), cap[i] ?? 1) * e))); }); return M;
    }
    const [[x0, y0], [x1], [, y1]] = net.faces[0].p, sw = (x1 - x0) / N, m = N >> 1, d = at(0) * sw / net.rad, M = Array(N).fill(C.ID);
    const v = (x) => [[x, y0], [x, y1]];
    for (let i = m + 1; i < N; i++) M[i] = C.mul(M[i - 1], hinge(...v(x0 + i * sw), [1, 0], d)); for (let i = m - 1; i >= 0; i--) M[i] = C.mul(M[i + 1], hinge(...v(x0 + (i + 1) * sw), [-1, 0], d));
    for (const i of [1, 2]) { const f = net.faces[i], k = Math.max(0, Math.min(N - 1, Math.floor((f.c[0] - x0) / sw))), top = f.c[1] < y0, y = top ? y0 : y1; M.push(C.mul(M[k], hinge([x0, y], [x1, y], [0, top ? -1 : 1], Math.min(at(i), cap[i] ?? 1) * Math.PI / 2))); }
    return M;
  }

  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.02;
  // 판정. NetCore.check 와 같은 모양으로 돌려줌
  function check(net) {
    const tr = tree(net), res = { ok: false, tree: tr, solid: net.kind, problems: (net.why || []).map((p) => ({ ...p, text: text(p, net) })), pairs: [], edgeMate: {}, corner: {}, folds: [], pieces: pieces(net), base: net.base, h: net.h };
    // 뿔은 밑면의 가운데에서 꼭대기로 가는 방향을 알려 주어 세워서 보여 줌
    if (net.kind === 'pyr' || net.kind === 'cone') { const Z = pose(net, tr, 1), at = (i, p) => C.apply(Z[i], ...p, 0), b = net.faces.findIndex((f) => f.r === 'b'), s = net.kind === 'cone' ? -1 : (net.links.find((l) => l[0] === b || l[1] === b) || [0])[0], a = net.kind === 'cone' ? at(N >> 1, net.faces[0].p[0]) : at(s, net.faces[s].p[2]), c = at(net.kind === 'cone' ? N : b, center(net.faces[b])); res.axis = unit3(a.map((v, i) => v - c[i]));
      // look: 문제가 있는 쪽. 다 접었을 때 이쪽이 앞에 오게 함
      const w = res.problems[0], e = w && (w.type === 'bases' ? (net.kind === 'cone' ? at(net.faces[2].k, net.faces[0].p[net.faces[2].k + 1]) : at(w.faces[1], mid(edge(net.faces[w.faces[1]].p, net.links.find((l) => l[1] === w.faces[1])[4])))) : w.type === 'bend' ? (w.more ? null : at(0, net.faces[0].p[1]).map((v, i) => (v + at(N - 1, net.faces[0].p[N + 1])[i]) / 2)) : w.edges.length ? ((k) => at(k[0], mid(edge(net.faces[k[0]].p, k[1]))))(w.edges[0].split(':').map(Number)) : null);
      if (e) res.look = e.map((v, i) => v - c[i]); }
    if (net.kind === 'cone') { res.ok = !res.problems.length; if (res.ok) Object.assign(res.edgeMate, { '0:0': '1:0', '1:0': '0:0', '0:1': '0:2', '0:2': '0:1' }); return res; }
    if (net.kind === 'cyl') { res.ok = !res.problems.length; if (res.ok) Object.assign(res.edgeMate, { '0:0': '1:0', '1:0': '0:0', '0:2': '2:0', '2:0': '0:2', '0:1': '0:3', '0:3': '0:1' }); return res; }
    tr.hin.forEach((h) => h && res.folds.push([...h.a, ...h.b]));
    const M = pose(net, tr, 1), E = net.faces.flatMap((f, i) => f.p.map((_, k) => ({ id: `${i}:${k}`, e: edge(f.p, k).map((p) => C.apply(M[i], p[0], p[1], 0)) }))); let lone = 0;
    for (const a of E) { const l = E.filter((b) => b !== a && near(a.e[0], b.e[1]) && near(a.e[1], b.e[0])); if (l.length === 1) res.edgeMate[a.id] = l[0].id; else lone++; }
    const seen = []; net.faces.forEach((f, i) => f.p.forEach((p, k) => { const q = C.apply(M[i], p[0], p[1], 0); let id = seen.findIndex((s) => near(s, q)); if (id < 0) id = seen.push(q) - 1; res.corner[`${i}:${k}`] = id; }));
    res.ok = !lone && seen.length === (net.kind === 'pyr' ? net.base + 1 : net.base * 2) && !res.problems.length; return res;
  }
  const POLY = ['', '', '', '삼각형', '사각형', '오각형', '육각형', '칠각형', '팔각형'], KIND = ['', '', '', '삼각기둥', '사각기둥', '오각기둥', '육각기둥', '칠각기둥', '팔각기둥'], HORN = KIND.map((k) => k.replace('기둥', '뿔'));
  function text(p, net) {
    const n = p.at.map((i) => '면 ' + C.NAMES[i]);
    return { same: () => `${n[0]}와 ${n[1]}가 같은 쪽을 막아서 겹쳐요. 그래서 반대쪽이 뚫려요.`, sides: () => `옆면이 ${p.at[0]}개예요. 밑면이 ${POLY[p.at[1]]}이면 옆면이 ${p.at[1]}개 있어야 해요.`,
      length: () => `${n[0]}와 ${n[1]}가 만나는 변의 길이가 달라요. (${p.len[0]}칸, ${p.len[1]}칸)`, flip: () => `${n[0]}가 뒤집혀 붙어 있어서 옆면과 변의 길이가 맞지 않아요.`, shape: () => `두 밑면 ${n[0]}와 ${n[1]}의 모양이나 크기가 달라요.`,
      bases: () => (net.kind === 'cone' ? '밑면이 2개예요. 원뿔의 밑면은 1개예요.' : '밑면이 2개예요. 각뿔의 밑면은 1개예요.'), short: () => '옆면이 짧아서 꼭대기에서 만나지 않아요. 그래서 구멍이 생겨요.', bend: () => `옆면의 둥근 선(${p.len[0]}칸)과 원의 둘레(${p.len[1]}칸)가 달라요. ${p.more ? '옆면이 남아서 겹쳐요.' : '옆면이 모자라서 틈이 생겨요.'}`,
      size: () => `${n[0]}와 ${n[1]}의 크기가 달라요. 두 밑면은 합동이어야 해요.`, wrap: () => `옆면의 가로(${p.len[0]}칸)와 원의 둘레(${p.len[1]}칸)가 달라요. ${p.more ? '옆면이 남아서 겹쳐요.' : '옆면이 모자라서 틈이 생겨요.'}` }[p.type]();
  }
  const extent = (net) => { const a = net.faces.flatMap(out); return { x: Math.min(...a.map((p) => p[0])), y: Math.min(...a.map((p) => p[1])), w: Math.max(...a.map((p) => p[0])) - Math.min(...a.map((p) => p[0])), h: Math.max(...a.map((p) => p[1])) - Math.min(...a.map((p) => p[1])) }; };
  // 저장해 둔 값이 멀쩡한지
  const valid = (d) => { try { return !!d && ['prism', 'cyl', 'pyr', 'cone'].includes(d.kind) && d.faces.length < 14 && d.faces.every((f) => (f.c ? [...f.c, f.rad] : f.p.flat()).every(Number.isFinite)) && !!check(d); } catch { return false; } };

  g.NetSolid = { BASES, KIND, HORN, POLY, HILLS, N, reg, rect, ridge, strip, unfold, cyl, star, fan, pyr, mark, unfoldPyr, cone, rim, rims, center, middle, mid3, parting, randomPyr, randomCone, spin: spinWhole, turn, randomPrism, randomCyl, check, pose, pieces, sorted, out, edge, mid, sides, area, mirror, extent, valid, clean, finish, len };
})(typeof window !== 'undefined' ? window : globalThis);

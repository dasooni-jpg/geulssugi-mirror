/*
 * 사진 속 각뿔·원뿔 전개도 읽기 (scan.js 가 부름)
 *  1) 선을 조금 굵게 해 점선 틈을 막고, 선으로 둘러싸인 곳(면)을 모두 찾음
 *  2) 각뿔: 면마다 다각형을 맞추고, 맞닿은 변을 따라가며 옆면의 차례를 정한 뒤, 비스듬히 찍힌 만큼 눌러 보며 가장 잘 맞는 각뿔을 고름
 *  3) 원뿔: 타원으로 찍힌 밑면을 원으로 펴서 기울기를 바로잡고, 옆면에 부채꼴을 맞춤
 */
(function (g) {
  const TAU = Math.PI * 2, span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), avg = (l) => l.reduce((a, b) => a + b, 0) / l.length, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const areaOf = (P) => P.reduce((z, p, i) => { const q = P[(i + 1) % P.length]; return z + p[0] * q[1] - q[0] * p[1]; }, 0) / 2, mid = (P) => [avg(P.map((p) => p[0])), avg(P.map((p) => p[1]))];
  let stack = new Int32Array(1 << 19);
  // 선으로 둘러싸인 곳들
  function regions(R, W, H, T, d, tool) {
    const wall = tool.thick(R, W, H, d), list = []; if (stack.length < W * H) stack = new Int32Array(W * H); let sp = 0;
    const add = (k) => { if (!wall[k]) { wall[k] = 1; stack[sp++] = k; } }; for (let x = 0; x < W; x++) { add(x); add((H - 1) * W + x); } for (let y = 0; y < H; y++) { add(y * W); add(y * W + W - 1); }
    const run = (f) => { while (sp) { const k = stack[--sp], x = k % W, y = (k / W) | 0; if (f) f(x, y); if (x) add(k - 1); if (x < W - 1) add(k + 1); if (y) add(k - W); if (y < H - 1) add(k + W); } }; run();
    for (let s = 0; s < W * H; s++) {
      if (wall[s]) continue; let n = 0; const row = new Map(), col = new Map(), put = (m, k, v) => { const r = m.get(k); if (!r) m.set(k, [v, v]); else { if (v < r[0]) r[0] = v; if (v > r[1]) r[1] = v; } };
      add(s); run((x, y) => { n++; put(row, y, x); put(col, x, y); }); if (n < T * T * 0.0016) continue;
      const pts = []; for (const [y, [a, b]] of row) pts.push([a, y], [b, y]); for (const [x, [a, b]] of col) pts.push([x, a], [x, b]);
      const hull = tool.hull(pts.slice()), ar = areaOf(hull); list.push({ n, pts, hull, ar, full: n / ar, d, lw: Math.max(1, T / 380) });
      if (list.length > 26) return []; // 표나 글자투성이
    }
    return list;
  }

  // ── 각뿔 ──
  // 모형의 점 M → 사진의 점 Q 로 가는 눌림(affine)을 구하고, 어긋난 정도를 돌려줌
  function press(M, Q, use) {
    let n = 0, mx = 0, my = 0, qx = 0, qy = 0; for (let i = 0; i < M.length; i++) if (use[i]) { n++; mx += M[i][0]; my += M[i][1]; qx += Q[i][0]; qy += Q[i][1]; } mx /= n; my /= n; qx /= n; qy /= n;
    let a = 0, b = 0, c = 0, p = 0, q = 0, r = 0, s = 0; for (let i = 0; i < M.length; i++) if (use[i]) { const x = M[i][0] - mx, y = M[i][1] - my, u = Q[i][0] - qx, v = Q[i][1] - qy; a += x * x; b += x * y; c += y * y; p += u * x; q += u * y; r += v * x; s += v * y; }
    const D = a * c - b * b, A = [(p * c - q * b) / D, (q * a - p * b) / D, (r * c - s * b) / D, (s * a - r * b) / D], det = A[0] * A[3] - A[1] * A[2]; if (!(det > 0)) return null;
    let e = 0; for (let i = 0; i < M.length; i++) if (use[i]) { const x = M[i][0] - mx, y = M[i][1] - my; e += (A[0] * x + A[1] * y + qx - Q[i][0]) ** 2 + (A[2] * x + A[3] * y + qy - Q[i][1]) ** 2; }
    const t = A[0] ** 2 + A[1] ** 2 + A[2] ** 2 + A[3] ** 2, k = Math.sqrt(Math.max(0, t * t / 4 - det * det)), lean = Math.sqrt((t / 2 + k) / Math.max(1e-9, t / 2 - k)), size = Math.sqrt(det);
    return { rms: Math.sqrt(e / n) / size, lean, size, ang: Math.atan2(A[2] - A[1], A[0] + A[3]), back: ([X, Y]) => { const u = X - qx, v = Y - qy; return [(A[3] * u - A[1] * v) / det + mx, (A[0] * v - A[2] * u) / det + my]; } };
  }
  // 면들의 이어진 모양을 따라가며 옆면마다 밑면의 몇 번째 변인지 정함
  function walk(F, L, b, n) {
    const id = new Map(), apex = new Map(), on = [], chain = [], list = []; let two = null; const at = new Map([[b, -1]]);
    for (const l of L) for (const [i, a, j, e] of [[l.i, l.a, l.j, l.b], [l.j, l.b, l.i, l.a]]) if (i === b) { if (F[j].P.length !== 3 || at.has(j)) return null; at.set(j, list.length); id.set(j, a); apex.set(j, (e + 2) % 3); on.push(list.length); list.push(j); }
    for (const k of list) for (const l of L) for (const [i, a, j, e] of [[l.i, l.a, l.j, l.b], [l.j, l.b, l.i, l.a]]) {
      if (i !== k || at.has(j)) continue; const p = apex.get(k);
      if (a === (p + 1) % 3) { if (F[j].P.length !== n || two) return null; two = { face: j, k: at.get(k), e }; at.set(j, -2); continue; }
      if (F[j].P.length !== 3) return null; const next = a === p; at.set(j, list.length); id.set(j, (id.get(k) + (next ? 1 : n - 1)) % n); apex.set(j, next ? (e + 1) % 3 : e); chain.push(next ? [at.get(k), list.length] : [list.length, at.get(k)]); list.push(j);
    }
    return at.size === F.length && on.length ? { ids: list.map((j) => id.get(j)), on, chain, two, list, apex } : null;
  }
  function pyramid(N, all, T, tool) {
    const F = all.map((q) => ({ ...q, P: q.full > 0.6 ? tool.polygon(q, T) : null })).filter((q) => q.P && q.P.length < 9); if (F.length < 3) return null;
    const L = [], tol = T * 0.036; F.forEach((p, i) => F.forEach((q, j) => { if (j > i) p.P.forEach((_, a) => q.P.forEach((_, b) => { const [u, v] = N.edge(p.P, a), [x, y] = N.edge(q.P, b); if (span(u, y) < tol && span(v, x) < tol) L.push({ i, a, j, b }); })); }));
    // 이어진 무리 가운데 가장 넓은 것
    const own = F.map((_, i) => i), top = (i) => (own[i] === i ? i : top(own[i])); for (const l of L) own[top(l.i)] = top(l.j);
    const sum = new Map(); F.forEach((q, i) => sum.set(top(i), (sum.get(top(i)) || 0) + areaOf(q.P))); const best = [...sum].sort((a, b) => b[1] - a[1])[0][0], keep = F.map((_, i) => i).filter((i) => top(i) === best), G = keep.map((i) => F[i]), K = L.filter((l) => top(l.i) === best).map((l) => ({ ...l, i: keep.indexOf(l.i), j: keep.indexOf(l.j) }));
    if (G.length < 3 || G.length > 10 || K.length !== G.length - 1) return null;
    const many = G.map((q, i) => i).filter((i) => G[i].P.length > 3); if (many.length > 2) return null; const n = many.length ? G[many[0]].P.length : 3; if (n > 8) return null;
    // 무리에 붙어 있는데 읽지 못한 면이 있으면 옆면의 수를 잘못 셀 수 있음
    const size = Math.min(...G.map((q) => q.n)), pts = G.flatMap((q) => q.P), left = all.filter((q) => q.n > size * 0.35 && !G.some((e) => e.pts === q.pts) && pts.filter((p) => q.hull.some((h) => span(h, p) < T * 0.06)).length > 0).length;
    let win = null; for (const b of many.length ? many : G.map((_, i) => i)) { const w = walk(G, K, b, n); if (!w) continue; const r = solve(N, G, w, b, n, T, tool); if (r && (!win || r.score > win.score + (many.length ? 0.03 : 0.01) || (r.score > win.score - 0.05 && w.on.length > win.on))) win = { ...r, on: w.on.length }; if (many.length === 2 && win) break; }
    return win && { ...win, score: win.score - left * 0.35 };
  }
  function solve(N, G, w, b, n, T, tool) {
    const m = w.ids.length, seen = new Set(w.ids); if (Math.abs(m - n) > 2 || m < 2 || seen.size !== Math.min(m, n) || (w.two && m !== n)) return null;
    // 별 모양이면 옆면을 밑면의 변 차례로 늘어놓음
    if (!w.chain.length) { const o = w.ids.map((_, i) => i).sort((x, y) => w.ids[x] - w.ids[y]); w = { ...w, ids: o.map((i) => w.ids[i]), list: o.map((i) => w.list[i]), on: o.map((_, i) => i), ...(w.two ? { two: { ...w.two, k: o.indexOf(w.two.k) } } : {}) }; }
    const B = G[b].P, tri = w.list.map((j) => { const p = w.apex.get(j), P = G[j].P; return [P[(p + 1) % 3], P[(p + 2) % 3], P[p]]; }), two = w.two && G[w.two.face].P, Q = [...tri.flat(), ...B, ...(two ? B.map((_, i) => two[(w.two.e + i - w.ids[w.two.k] + 2 * n) % n]) : [])];
    const s = B.map((_, i) => span(...N.edge(B, i))), hi = tri.map((t) => 2 * Math.abs(areaOf(t)) / span(t[0], t[1])), opt = w.two ? { two: w.two.k } : {};
    const build = (P, L, more) => N.pyr(P, L, w.ids, w.on, w.chain, { ...opt, ...more }), base = (q) => (n === 4 ? N.rect(q, 1) : N.reg(n, 1)), rise = (q, t) => Math.hypot(t, q / 2); // t: 밑면의 첫 변(길이 q)에 붙은 옆면의 높이
    const q0 = n === 4 ? (s[0] + s[2]) / (s[1] + s[3]) : 1, all = Q.map(() => true);
    const fit = (use) => {
      let r = null; const go = (q, t) => { const P = base(q), L = n === 4 ? rise(q, t) : rise(1, t); if (L <= Math.max(q, 1) / 2 * 1.02) return; const M = build(P, L).faces.flatMap((f) => f.p), f = press(M, Q, use); if (!f) return; const c = f.rms + 0.3 * Math.max(0, f.lean - 1.03) + (n === 4 && q !== 1 ? 0.012 : 0); if (!r || c < r.c) r = { c, q, t, P, L, M, ...f }; };
      const good = hi.filter((_, k) => use[k * 3 + 2]), u = n === 4 ? (s[1] + s[3]) / 2 : avg(s), t0 = (() => { const l = good.map((h) => h / u).sort((x, y) => x - y); return l[l.length >> 1]; })();
      const qs = n === 4 ? [1, ...[0.8, 0.86, 0.92, 0.96, 1, 1.04, 1.08, 1.16, 1.25].map((k) => q0 * k)].filter((q) => q !== 1 || Math.abs(Math.log(q0)) < 0.24) : [1]; for (const q of n === 4 && Math.abs(Math.log(q0)) < 0.24 ? [1, ...qs] : qs) for (let k = -7; k <= 7; k++) go(q, t0 * 1.045 ** k);
      if (r) for (let st = 0.03; st > 0.003; st /= 2) for (let z = 0; z < 2; z++) { const { q, t } = r; for (const i of n === 4 && q !== 1 ? [-1, 0, 1] : [0]) for (const j of [-1, 0, 1]) go(q * (1 + i * st), t * (1 + j * st)); } return r;
    };
    let r = fit(all), wrong = m < n ? 'less' : m > n ? 'more' : two ? 'bases' : null, tall = null; if (!r) return null;
    // 옆면 하나만 길이가 다른지
    if (!wrong && r.c > 0.05 && n >= 3) for (let k = 0; k < m; k++) {
      const f = fit(all.map((_, i) => i !== k * 3 + 2)); if (!f || f.c > r.c * 0.55 || f.c > 0.09) continue; const foot = mid([f.M[k * 3], f.M[k * 3 + 1]]), p = f.back(Q[k * 3 + 2]), h = span(foot, p), h0 = span(foot, f.M[k * 3 + 2]); if (Math.abs(h / h0 - 1) < 0.12) continue;
      if (!tall || f.c < tall.f.c) tall = { f, k, h };
    }
    if (tall) { r = tall.f; wrong = 'length'; }
    if (r.c > 0.14) return null;
    // 길이를 모눈 칸에 맞춤
    const c = N.middle(r.P), circ = span(c, r.P[0]); if (!wrong && r.L < circ * 1.05) wrong = 'short';
    const ls = n === 4 ? [r.q, 1, r.t] : [1, r.t], un = tool.unit(ls), z = ls.map((v) => tool.tidy(v / un)); let P = n === 4 ? N.rect(z[0], z[1]) : N.reg(n, z[0]), len = N.ridge(P, z[z.length - 1]);
    if (wrong === 'short') len = Math.min(r.L / un, span(N.middle(P), P[0]) * 0.94); else if (len < span(N.middle(P), P[0]) * 1.02) { P = r.P.map((p) => p.map((v) => v / un)); len = r.L / un; }
    const w0 = wrong === 'length' ? tall.k : 0, more = wrong === 'length' ? { tall: { [w0]: Math.hypot(tall.h / un, N.sides(P)[w.ids[w0]] / 2) } } : {}, net = N.pyr(P, len, w.ids, w.on, w.chain, { ...opt, ...more });
    if (wrong) { N.mark(net, wrong, w.ids, w0); net.fix = w.on.length > 1 ? N.star(P, len0(N, P, len)) : N.fan(P, len0(N, P, len), { first: w.ids[0], on: Math.min(n - 1, w.on[0]) }); } if (N.check(net).ok === !!wrong) return null;
    const M = net.faces.flatMap((f) => f.p), f = press(M, Q, all); if (!f) return null; return { solid: N.turn(net, f.ang), n: m + (two ? 2 : 1), score: 0.96 - r.c * 2.4 - (wrong ? 0.1 : 0) - (G.length < 4 ? 0.1 : 0), quads: [...tri, B, ...(two ? [Q.slice(-n)] : [])] };
  }
  const len0 = (N, P, L) => Math.max(L, span(N.middle(P), P[0]) * 1.35);

  // ── 원뿔 ──
  function cone(N, all, T, tool) {
    // 원(타원)으로 보이는 곳. 고르게 펴면 가운데에서 거리가 모두 같음
    const discs = all.filter((q) => q.full > 0.6 && q.n > T * T * 0.003).map((q) => {
      const c0 = mid(q.hull), h = q.hull.map((p) => { const l = span(p, c0) || 1, u = [(p[0] - c0[0]) / l, (p[1] - c0[1]) / l], k = q.d * (Math.abs(u[0]) + Math.abs(u[1])) + q.lw; return [p[0] + u[0] * k, p[1] + u[1] * k]; });
      let A = 0, cx = 0, cy = 0, xx = 0, xy = 0, yy = 0; h.forEach((a, i) => { const b = h[(i + 1) % h.length], z = a[0] * b[1] - b[0] * a[1]; A += z / 2; cx += (a[0] + b[0]) * z / 6; cy += (a[1] + b[1]) * z / 6; }); cx /= A; cy /= A;
      h.forEach((a, i) => { const b = h[(i + 1) % h.length], p = [a[0] - cx, a[1] - cy], r = [b[0] - cx, b[1] - cy], z = p[0] * r[1] - r[0] * p[1]; xx += (p[0] * p[0] + p[0] * r[0] + r[0] * r[0]) * z / 12; yy += (p[1] * p[1] + p[1] * r[1] + r[1] * r[1]) * z / 12; xy += (p[0] * r[1] + 2 * p[0] * p[1] + 2 * r[0] * r[1] + r[0] * p[1]) * z / 24; });
      const t = (xx + yy) / 2, k = Math.hypot((xx - yy) / 2, xy), lean = Math.sqrt((t + k) / (t - k)); if (!(lean < 1.4)) return null; const s = Math.sqrt(xx * yy - xy * xy), tr = Math.sqrt(xx + yy + 2 * s), m = [(yy + s) / tr, -xy / tr, -xy / tr, (xx + s) / tr], e = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), Z = m.map((v) => v / e); // Z: 타원 → 원 (넓이는 그대로)
      const go = ([x, y]) => [Z[0] * (x - cx) + Z[1] * (y - cy), Z[2] * (x - cx) + Z[3] * (y - cy)], D = h.flatMap((p, i) => { const b = h[(i + 1) % h.length], m = Math.max(1, Math.ceil(span(p, b) / 3)); return Array.from({ length: m }, (_, k) => Math.hypot(...go([p[0] + (b[0] - p[0]) * k / m, p[1] + (b[1] - p[1]) * k / m]))); }), r = avg(D), off = Math.sqrt(avg(D.map((v) => (v - r) ** 2))) / r; if (off > 0.03) return null;
      const dt = Z[0] * Z[3] - Z[1] * Z[2], back = ([x, y]) => [(Z[3] * x - Z[1] * y) / dt + cx, (Z[0] * y - Z[2] * x) / dt + cy]; return { q, r: Math.sqrt(A / Math.PI), c: [cx, cy], go, back, off, lean };
    }).filter(Boolean).sort((a, b) => b.r - a.r); let best = null;
    for (const D of discs.slice(0, 3)) for (const q of all) {
      if (q === D.q || q.n < T * T * 0.01 || q.n < D.q.n * 0.35) continue; const step = Math.max(1, q.pts.length / 130), pts = []; for (let i = 0; i < q.pts.length; i += step) pts.push(D.go(q.pts[Math.floor(i)])); const f = sector(pts, D.r, q.d, q.lw, q.n); if (!f || f.err / f.R > 0.026) continue;
      const ring = (E) => { const c = D.go(E.c), l = span(c, f.A), a = wrap(Math.atan2(c[1] - f.A[1], c[0] - f.A[0]) - f.phi); return Math.abs(l / (f.R + E.r) - 1) < 0.1 && Math.abs(a) < f.th / 2 + 0.06 ? { E, a: Math.max(0.02, Math.min(0.98, a / f.th + 0.5)) } : null; }, a = ring(D); if (!a) continue;
      const b = discs.filter((E) => E !== D && Math.abs(E.r / D.r - 1) < 0.25).map(ring).find(Boolean), r = b ? (D.r + b.E.r) / 2 : D.r, full = TAU * r / f.R, off = Math.abs(f.th / full - 1), ok = off < 0.12, score = 0.96 - f.err / f.R * 5 - D.off - (ok ? off * 0.5 : 0.1) - 0.15 * all.filter((e) => e !== q && e !== D.q && !(b && e === b.E.q) && e.n > D.q.n * 0.3).length; if (best && best.score >= score) continue;
      const un = tool.unit([r / 2, f.R / 2]) * 2, r1 = tool.tidy(r / un), R1 = tool.tidy(f.R / un); if (R1 <= r1 * 1.02) continue; const one = TAU * r1 / R1, net = N.cone(r1, R1, { a: a.a, ...(ok ? {} : { th: Math.min(TAU * 0.97, one * f.th / full) }), ...(b ? { two: b.a } : {}) });
      const arc = [f.A, ...Array.from({ length: N.N + 1 }, (_, i) => { const u = f.phi - f.th / 2 + f.th * i / N.N; return [f.A[0] + f.R * Math.cos(u), f.A[1] + f.R * Math.sin(u)]; })].map(D.back), round = (E) => Array.from({ length: 28 }, (_, i) => E.back([E.r * Math.cos(i / 14 * Math.PI), E.r * Math.sin(i / 14 * Math.PI)]));
      best = { solid: N.turn(net, f.phi - Math.PI / 2), n: b ? 3 : 2, score, quads: [arc, round(D), ...(b ? [round(b.E)] : [])] };
    }
    return best;
  }
  // 가장자리 점들에 부채꼴 맞추기. 원의 가운데는 (0, 0), 반지름은 r
  function sector(pts, r, d, lw, size) {
    const G = mid(pts), far = Math.max(...pts.map((p) => Math.hypot(...p))), gap = (x, y) => d * (Math.abs(x) + Math.abs(y)) + lw;
    const cost = ([x, y, R, phi, th]) => {
      if (R < r * 1.03 || th < 0.35 || th > TAU * 0.98) return 1e9; let s = 0; const g1 = gap(Math.sin(phi + th / 2), Math.cos(phi + th / 2)), g2 = gap(Math.sin(phi - th / 2), Math.cos(phi - th / 2));
      for (const p of pts) { const u = p[0] - x, v = p[1] - y, l = Math.hypot(u, v) || 1e-6, w = wrap(Math.atan2(v, u) - phi), a = th / 2 - w, b = th / 2 + w; s += Math.min(R * 0.12, Math.abs(Math.min(R - l - gap(u / l, v / l), (a < Math.PI / 2 ? l * Math.sin(a) : l) - g1, (b < Math.PI / 2 ? l * Math.sin(b) : l) - g2))); } return s / pts.length;
    };
    // 부채꼴은 원과 닿는 곳의 바로 건너편에 꼭짓점이 있음 → 반지름만 바꿔 가며 처음 자리를 잡음
    const S = [], near = pts.slice().sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).slice(0, Math.max(3, pts.length * 0.04)), to = Math.atan2(avg(near.map((p) => p[1])), avg(near.map((p) => p[0])));
    for (const t of [-0.12, 0, 0.12]) for (let R = r * 1.1; R < far; R *= 1.12) { const x = (R + r) * Math.cos(to + t), y = (R + r) * Math.sin(to + t); S.push([x, y, R, Math.atan2(G[1] - y, G[0] - x), Math.max(0.4, Math.min(6, 2 * size / R / R))]); }
    let win = null; const top = S.map((v) => [cost(v), v]).sort((a, b) => a[0] - b[0]).slice(0, 3); if (!top.length) return null; for (const [, v] of top) { const f = slide(cost, v, [r * 0.3, r * 0.3, r * 0.3, 0.2, 0.3]); if (!win || f[0] < win[0]) win = f; if (win[0] < win[1][2] * 0.008) break; }
    const [err, [x, y, R, phi, th]] = win; return err < 1e8 ? { err, A: [x, y], R, phi, th } : null;
  }
  // 값이 작아지는 쪽으로 옮겨 감 (Nelder-Mead)
  function slide(f, v0, st) {
    const n = v0.length, S = [[f(v0), v0]]; for (let i = 0; i < n; i++) { const v = v0.slice(); v[i] += st[i]; S.push([f(v), v]); }
    for (let k = 0; k < 260; k++) {
      S.sort((a, b) => a[0] - b[0]); if (S[n][0] - S[0][0] < 1e-3) break; const c = v0.map((_, i) => S.slice(0, n).reduce((s, q) => s + q[1][i], 0) / n), go = (t) => { const v = c.map((m, i) => m + (S[n][1][i] - m) * t); return [f(v), v]; };
      const r = go(-1); if (r[0] < S[0][0]) { const e = go(-2); S[n] = e[0] < r[0] ? e : r; } else if (r[0] < S[n - 1][0]) S[n] = r; else { const h = go(r[0] < S[n][0] ? -0.5 : 0.5); if (h[0] < Math.min(r[0], S[n][0])) S[n] = h; else for (let i = 1; i <= n; i++) { const v = S[i][1].map((q, j) => (q + S[0][1][j]) / 2); S[i] = [f(v), v]; } }
    }
    S.sort((a, b) => a[0] - b[0]); return S[0];
  }

  function read(t, tool) {
    const N = g.NetSolid; if (!N) return null; const { R, W, H, T, back } = t; let best = null, was = -1, thin = 0;
    for (const k of [300, 150, 100, 72]) {
      const d = Math.max(1, Math.round(T / k)); if (d === was) continue; was = d; const all = regions(R, W, H, T, d, tool); if (all.length < 2) continue; if (all.reduce((s, q) => s + q.n, 0) < W * H * 0.07) { if (++thin > 1) break; continue; }
      for (const r of [pyramid(N, all, T, tool), cone(N, all, T, tool)]) if (r && (!best || r.score > best.score)) best = r; if (best && best.score > 0.86) break;
    }
    return best && { ...best, sure: best.score + (best.solid.why ? 0.09 : 0), quads: best.quads.map((l) => l.map(([x, y]) => back(x, y))) };
  }
  g.NetHorn = { read };
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * 사진에서 전개도 찾기 (모두 이 기기 안에서 계산함. 서버·AI 호출 없음)
 *  1) 어두운 선만 남김  2) 기울기·원근을 바로 폄  3) 가로선·세로선을 찾음
 *  각뿔·원뿔은 scan-horn.js 가 따로 읽음
 *  4) 선으로 둘러싸인 네모를 면으로 봄  5) 모눈 칸 길이로 맞춤
 */
(function (g) {
  // 회색 그림: 색 선(파랑·빨강)도 잡히게 가장 어두운 색 성분을 섞음
  function toGray(img) {
    const { data, width: w, height: h } = img, o = new Float32Array(w * h);
    for (let i = 0, p = 0; i < o.length; i++, p += 4) {
      const r = data[p], gg = data[p + 1], b = data[p + 2];
      o[i] = 0.5 * Math.min(r, gg, b) + 0.5 * (0.3 * r + 0.59 * gg + 0.11 * b);
    }
    return { w, h, d: o };
  }
  // 둘레 평균보다 얼마나 어두운지. 그림자가 져도 견딤
  function darkness(gr, rad) {
    const { w, h, d } = gr, S = new Float64Array((w + 1) * (h + 1)), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += d[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row; } }
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - rad), y1 = Math.min(h, y + rad + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - rad), x1 = Math.min(w, x + rad + 1);
        const m = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
        out[y * w + x] = (m - d[y * w + x]) * 160 / Math.max(60, m);
      }
    }
    return out;
  }

  // 점선 틈을 메워 덩어리로 묶고, 덩어리마다 둘레 네모를 구함
  function blobs(ink, w, h, r) {
    const cw = Math.ceil(w / r), ch = Math.ceil(h / r), cell = new Uint8Array(cw * ch);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink[y * w + x]) cell[((y / r) | 0) * cw + ((x / r) | 0)]++;
    const lab = new Int32Array(cw * ch).fill(-1), list = [], st = [], min = Math.max(1, r * 0.3);
    for (let s = 0; s < cell.length; s++) {
      if (lab[s] >= 0 || cell[s] < min) continue;
      const b = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0, id: list.length };
      lab[s] = b.id; st.push(s);
      while (st.length) {
        const c = st.pop(), x = c % cw, y = (c / cw) | 0;
        b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); b.n++;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
          const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue;
          const k = Y * cw + X; if (lab[k] < 0 && cell[k] >= min) { lab[k] = b.id; st.push(k); }
        }
      }
      list.push({ id: b.id, n: b.n, x: b.x0 * r, y: b.y0 * r, w: (b.x1 - b.x0 + 1) * r, h: (b.y1 - b.y0 + 1) * r });
    }
    return { list, at: (x, y) => lab[((y / r) | 0) * cw + ((x / r) | 0)] };
  }

  // 비스듬하게 놓인 가는 토막인지
  const thin = (px, W) => { let x = 0, y = 0, a = 0, b = 0, c = 0; const n = px.length; for (const k of px) { x += k % W; y += (k / W) | 0; } x /= n; y /= n; for (const k of px) { const u = (k % W) - x, v = ((k / W) | 0) - y; a += u * u; b += u * v; c += v * v; } const t = (a + c) / 2, d = Math.hypot((a - c) / 2, b); return Math.sqrt(Math.max(0, t - d) / (t + d)) < 0.5 && n > Math.PI * 4 * Math.sqrt(Math.max(0, t * t - d * d)) / n * 0.7; };
  // 면 안의 글자처럼 작고 뭉툭한 덩어리를 지움 (점선 토막은 가늘어서 남음)
  function dropText(R, W, H, S, slant) { // slant: 비스듬한 점선 토막도 남김
    const least = slant ? 0.018 : 0.012;
    const seen = new Uint8Array(W * H), st = [];
    for (let s = 0; s < R.length; s++) {
      if (!R[s] || seen[s]) continue;
      const px = [s]; seen[s] = 1; st.push(s); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      while (st.length) {
        const c = st.pop(), x = c % W, y = (c / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (R[k] && !seen[k]) { seen[k] = 1; st.push(k); px.push(k); } }
      }
      const w = x1 - x0 + 1, h = y1 - y0 + 1, big = Math.max(w, h), small = Math.min(w, h);
      if (big < S * 0.1 && small > S * least && small > big * 0.45 && !(slant && thin(px, W))) for (const k of px) R[k] = 0;
    }
  }

  // 선 방향 찾기: 점들을 한쪽으로 눌러 모았을 때 가장 뾰족해지는 기울기·원근 값
  const BINS = 420, hist = new Float32Array(BINS + 4);
  function sharp(P, Q, n, a, k, c = 0) { // P: 누를 방향 좌표, Q: 다른 좌표, c: 종이가 휜 정도
    hist.fill(0);
    for (let i = 0; i < n; i++) { const q = Q[i], v = (P[i] + (a + c * q) * q) / (1 + k * q), b = (v + 1.5) * (BINS / 3); if (b >= 0 && b < BINS) { const f = b | 0, t = b - f; hist[f] += 1 - t; hist[f + 1] += t; } }
    let s = 0; for (let i = 1; i < BINS; i++) { const v = hist[i - 1] * 0.5 + hist[i] + hist[i + 1] * 0.5; s += v * v; }
    return s;
  }
  function straighten(px, py, n) {
    let best = -1, a0 = 0;
    for (let a = -0.42; a <= 0.42; a += 0.012) { const s = Math.sqrt(sharp(py, px, n, a, 0)) + Math.sqrt(sharp(px, py, n, -a, 0)); if (s > best) { best = s; a0 = a; } }
    const refine = (P, Q, a) => {
      let k = 0, b = -1, A = a, C = 0;
      for (let da = -0.16; da <= 0.161; da += 0.016) for (let kk = -0.2; kk <= 0.201; kk += 0.04) { const s = sharp(P, Q, n, a + da, kk); if (s > b * 1.0001) { b = s; A = a + da; k = kk; } }
      const fine = (st0, sk0) => { for (let st = st0, sk = sk0; st > 0.0008; st /= 2, sk /= 2) for (let r = 0; r < 2; r++) {
        const ca = A, ck = k;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = sharp(P, Q, n, ca + i * st, ck + j * sk, C); if (s > b) { b = s; A = ca + i * st; k = ck + j * sk; } }
      } };
      fine(0.008, 0.02);
      // 책장이 불룩하게 휘면 곧은 선이 활처럼 보임 → 휜 만큼 펴 줌 (뚜렷이 나아질 때만)
      const flat = b; for (let c = -0.05; c <= 0.0501; c += 0.01) { const s = sharp(P, Q, n, A, k, c); if (s > b * 1.03) { b = s; C = c; } }
      if (C) { fine(0.004, 0.01); for (let st = 0.005; st > 0.001; st /= 2) { const cc = C; for (const i of [-1, 1]) { const s = sharp(P, Q, n, A, k, cc + i * st); if (s > b) { b = s; C = cc + i * st; } } } fine(0.002, 0.005); if (b < flat * 1.05) C = 0; }
      return [A, k, C];
    };
    const [a, gx, cy] = refine(py, px, a0), [b, hy, cx] = refine(px, py, -a0);
    return { M: [1, b, 0, a, 1, 0, gx, hy, 1], cx, cy }; // (x,y) → 바로 편 좌표
  }
  function inv3(m) {
    const [a, b, c, d, e, f, p, q, r] = m, A = e * r - f * q, B = c * q - b * r, C = b * f - c * e, D = f * p - d * r, E = a * r - c * p, F = c * d - a * f, G = d * q - e * p, H = b * p - a * q, I = a * e - b * d;
    const t = a * A + b * D + c * G; return [A, B, C, D, E, F, G, H, I].map((v) => v / t);
  }
  const map3 = (m, x, y) => { const z = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z]; };

  // 한 줄에서 이어진 선 토막 찾기 (점선 틈은 이어 줌)
  function runs(line, n, gap, minLen, cover) {
    const out = []; let s = -1, last = -1, cnt = 0;
    const end = () => { if (s >= 0 && last - s + 1 >= minLen && cnt / (last - s + 1) >= cover) out.push([s, last]); s = -1; cnt = 0; };
    for (let i = 0; i < n; i++) if (line[i]) { if (s >= 0 && i - last > gap) end(); if (s < 0) s = i; last = i; cnt++; }
    end(); return out;
  }
  // 가로(또는 세로) 선 목록 [{p, segs}]
  function lines(R, W, H, vert, band, gap, minLen, close) {
    const N = vert ? H : W, L = vert ? W : H, at = vert ? (p, i) => R[i * W + p] : (p, i) => R[p * W + i];
    const score = new Float32Array(L), segs = new Array(L), buf = new Uint8Array(N);
    for (let p = 0; p < L; p++) {
      buf.fill(0); let any = 0, core = 0;
      for (let q = Math.max(0, p - band); q <= Math.min(L - 1, p + band); q++) for (let i = 0; i < N; i++) if (at(q, i)) { buf[i] = 1; any++; }
      segs[p] = any >= minLen * 0.35 ? runs(buf, N, gap, minLen, 0.42) : [];
      for (const [s, e] of segs[p]) for (let i = s; i <= e; i++) for (let q = Math.max(0, p - band); q <= Math.min(L - 1, p + band); q++) if (at(q, i)) core += 1 - Math.abs(q - p) / (band + 1);
      score[p] = core;
    }
    const idx = [...score.keys()].filter((p) => score[p] > 0).sort((a, b) => score[b] - score[a]), keep = [];
    const sep = close ? band * 2 + 1 : Math.max(band * 2 + 1, minLen * 0.3);
    for (const p of idx) { if (score[p] < minLen * 0.4) break; if (keep.every((k) => Math.abs(k.p - p) > sep)) keep.push({ p, segs: segs[p], ink: score[p], len: segs[p].reduce((a, [x, y]) => a + y - x + 1, 0) }); }
    return keep.sort((a, b) => a.p - b.p);
  }

  // 바로 편 그림에서 네모(면) 찾기
  function boxes(R, W, H, band, gapK, minK, close) {
    const S = Math.max(W, H), gap = Math.round(S * gapK), minLen = Math.round(S * minK);
    return cells(lines(R, W, H, false, band, gap, minLen, close), lines(R, W, H, true, band, gap, minLen, close), W, H, minLen);
  }
  // 읽은 결과 점수: 면이 6개에 가깝고, 벽이 또렷하고, 네모 아닌 칸이 적고, 모눈에 잘 맞을수록 높음
  const grade = (r, u) => -Math.abs(r.faces.length - 6) * 1.0 + r.support * 0.8 - r.odd * 0.35 - Math.min(0.6, u.cost) - (r.faces.length > 9 ? 3 : 0);
  /*
   * 군더더기 선 빼기: 치수선 화살표, 풀칠 날개, 글자 획처럼 전개도가 아닌 선이 섞이면 면이 쪼개짐.
   * 선을 하나씩 빼 보고 점수가 오르면 뺌. 길고 또렷한 선을 빼면 벌점이 커서 진짜 접는 선은 남음
   */
  function prune(hs, vs, W, H, minLen) {
    const S = Math.max(W, H), all = [...hs.map((l) => ({ l, v: 0 })), ...vs.map((l) => ({ l, v: 1 }))]; if (all.length > 44) return null; let on = all.map(() => true);
    const look = () => { const r = cells(hs.filter((_, i) => on[i]), vs.filter((_, i) => on[hs.length + i]), W, H, minLen); if (!r || r.faces.length < 2) return null; const u = toUnits(r.faces); return u && { r, u, score: grade(r, u) }; };
    const fine = (i) => { // 가까이에 나란한 더 긴 선이 있으면 군더더기로 보고 벌점을 줄임
      const a = all[i], near = all.some((b, j) => j !== i && on[j] && b.v === a.v && Math.abs(b.l.p - a.l.p) < S * 0.05 && b.l.len >= a.l.len * 0.8); return a.l.len / S * (near ? 0.35 : 4.5); };
    let cur = look(), pay = 0;
    for (let round = 0; round < 14; round++) {
      let best = null; for (let i = 0; i < all.length; i++) if (on[i]) { on[i] = false; const c = look(), f = fine(i); on[i] = true; if (c && (!best || c.score - f > best.v)) best = { i, c, f, v: c.score - f }; }
      if (!best || (cur && best.v <= cur.score + 0.02)) break; on[best.i] = false; cur = best.c; pay += best.f;
      if (cur.score > 0.76) break;
    }
    return cur && { ...cur, score: cur.score - Math.min(0.5, pay * 0.15) };
  }
  function cells(hs, vs, W, H, minLen) {
    if (hs.length < 3 || vs.length < 3 || hs.length > 40 || vs.length > 40) return null;
    const nx = vs.length + 1, ny = hs.length + 1; // 바깥 칸 포함
    const cover = (l, a, b) => { let s = 0; for (const [p, q] of l.segs) s += Math.max(0, Math.min(q, b) - Math.max(p, a)); return s / (b - a); };
    const X = [0, ...vs.map((v) => v.p), W], Y = [0, ...hs.map((v) => v.p), H];
    const wallR = (i, j) => (Y[j + 1] - Y[j] < 1 ? 0 : cover(vs[i], Y[j] + (Y[j + 1] - Y[j]) * 0.12, Y[j + 1] - (Y[j + 1] - Y[j]) * 0.12)); // (i,j)와 (i+1,j) 사이
    const wallB = (i, j) => (X[i + 1] - X[i] < 1 ? 0 : cover(hs[j], X[i] + (X[i + 1] - X[i]) * 0.12, X[i + 1] - (X[i + 1] - X[i]) * 0.12));
    const id = new Int32Array(nx * ny).fill(-1), comp = []; let sup = 0, supN = 0;
    for (let s = 0; s < id.length; s++) {
      if (id[s] >= 0) continue;
      const c = { x0: 99, y0: 99, x1: -1, y1: -1, n: 0, out: false }, st = [s]; id[s] = comp.length;
      while (st.length) {
        const k = st.pop(), i = k % nx, j = (k / nx) | 0;
        c.n++; c.x0 = Math.min(c.x0, i); c.x1 = Math.max(c.x1, i); c.y0 = Math.min(c.y0, j); c.y1 = Math.max(c.y1, j);
        if (!i || !j || i === nx - 1 || j === ny - 1) c.out = true;
        const go = (u, v, wall) => { if (u < 0 || v < 0 || u >= nx || v >= ny) return; if (wall >= 0.6) { sup += Math.min(1, wall); supN++; return; } const q = v * nx + u; if (id[q] < 0) { id[q] = comp.length; st.push(q); } };
        go(i + 1, j, i < nx - 1 ? wallR(i, j) : 1); go(i - 1, j, i ? wallR(i - 1, j) : 1);
        go(i, j + 1, j < ny - 1 ? wallB(i, j) : 1); go(i, j - 1, j ? wallB(i, j - 1) : 1);
      }
      comp.push(c);
    }
    let F = comp.filter((c) => !c.out && c.n === (c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1))
      .map((c) => ({ i0: c.x0 - 1, i1: c.x1, j0: c.y0 - 1, j1: c.y1 }))
      .map((c) => ({ ...c, x: vs[c.i0].p, y: hs[c.j0].p, w: vs[c.i1].p - vs[c.i0].p, h: hs[c.j1].p - hs[c.j0].p }))
      .filter((f) => Math.min(f.w, f.h) >= minLen * 0.8);
    const odd = comp.filter((c) => !c.out).length - F.length;
    // 서로 맞닿은 가장 큰 무리만 남김
    const seen = new Set(); let best = [];
    F.forEach((_, s) => {
      if (seen.has(s)) return; const grp = [s]; seen.add(s);
      for (let k = 0; k < grp.length; k++) F.forEach((q, t) => { if (!seen.has(t) && touch(F[grp[k]], q)) { seen.add(t); grp.push(t); } });
      if (grp.length > best.length) best = grp;
    });
    F = best.map((i) => F[i]);
    return { faces: F, odd, support: supN ? sup / supN : 0 };
  }
  const touch = (a, b) => {
    const ox = Math.min(a.i1, b.i1) - Math.max(a.i0, b.i0), oy = Math.min(a.j1, b.j1) - Math.max(a.j0, b.j0);
    return (ox > 0 && oy === 0) || (oy > 0 && ox === 0);
  };

  // 화소 길이 → 모눈 칸. 가장 작은 면이 1~6칸이 되는 배율 가운데 잘 맞는 것을 고름
  function toUnits(F) {
    const xs = [...new Set(F.flatMap((f) => [f.x, f.x + f.w]))].sort((a, b) => a - b), ys = [...new Set(F.flatMap((f) => [f.y, f.y + f.h]))].sort((a, b) => a - b);
    const small = Math.min(...F.map((f) => Math.min(f.w, f.h))), span = Math.max(xs[xs.length - 1] - xs[0], ys[ys.length - 1] - ys[0]);
    const fit = (v, u) => { let U = u, o = v[0]; for (let r = 0; r < 4; r++) { const k = v.map((p) => Math.round((p - o) / U)); const mk = avg(k), mv = avg(v); let a = 0, b = 0; k.forEach((q, i) => { a += (q - mk) * (v[i] - mv); b += (q - mk) ** 2; }); if (!b) break; U = a / b; o = mv - U * mk; } const k = v.map((p) => Math.round((p - o) / U)); return { U, k, err: Math.max(...v.map((p, i) => Math.abs((p - o) / U - k[i]))) }; };
    let best = null;
    for (let k = 1; k <= 6; k++) for (let s = 0.9; s <= 1.1; s += 0.02) {
      const u = small * s / k, X = fit(xs, u), Y = fit(ys, u);
      if (!(X.U > 0 && Y.U > 0) || Math.abs(X.U / Y.U - 1) > 0.13) continue;
      const mapX = new Map(xs.map((v, i) => [v, X.k[i] - X.k[0]])), mapY = new Map(ys.map((v, i) => [v, Y.k[i] - Y.k[0]]));
      const faces = F.map((f) => ({ x: mapX.get(f.x), y: mapY.get(f.y), w: mapX.get(f.x + f.w) - mapX.get(f.x), h: mapY.get(f.y + f.h) - mapY.get(f.y) }));
      if (faces.some((f) => f.w < 1 || f.h < 1) || new Set(X.k).size < X.k.length || new Set(Y.k).size < Y.k.length) continue;
      // 칸이 잘수록 저절로 잘 맞으므로 벌점을 줌
      const rel = Math.max(...F.map((f, i) => Math.max(Math.abs(faces[i].w * X.U / f.w - 1), Math.abs(faces[i].h * Y.U / f.h - 1))));
      const cost = rel * 1.0 + 0.022 * k + 0.25 * Math.max(0, rel - 0.09) * 10 + Math.max(X.err, Y.err) * 0.08;
      if (!best || cost < best.cost) best = { cost, faces, k, rel, span };
    }
    return best;
  }
  const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;

  // ── 각기둥·원기둥 ──
  const span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function hull(p) { // 볼록한 껍질 (화면에서 시계 방향)
    p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (l) => { const o = []; for (const q of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
    return half(p).concat(half(p.slice().reverse()));
  }
  // 옆면 띠 찾기: 나란한 긴 가로선 두 개와 그 사이를 잇는 세로선들
  function bands(hs, vs, T) {
    const out = [];
    for (let a = 0; a < hs.length; a++) for (let b = a + 1; b < hs.length; b++) {
      const y1 = hs[a].p, y2 = hs[b].p; if (y2 - y1 < T * 0.09) continue;
      for (const s of hs[a].segs) for (const t of hs[b].segs) {
        const x1 = Math.max(s[0], t[0]), x2 = Math.min(s[1], t[1]), tol = T * 0.025; if (x2 - x1 < T * 0.18) continue;
        const v = vs.filter((l) => l.p > x1 - tol && l.p < x2 + tol && l.segs.reduce((c, [p, q]) => c + Math.max(0, Math.min(q, y2) - Math.max(p, y1)), 0) > (y2 - y1) * 0.7).map((l) => l.p);
        if (v.length < 2 || Math.abs(v[0] - x1) > tol || Math.abs(v[v.length - 1] - x2) > tol) continue;
        // 겉선이 두 줄로 잡혀 생긴 아주 얇은 면은 옆 면과 합침
        for (let k = 1; k < v.length && v.length > 2; k++) if (v[k] - v[k - 1] < Math.max(4, T * 0.016)) { v.splice(k === v.length - 1 ? k - 1 : k, 1); k--; }
        // 띠 밖으로 가로선이 길게 나가면 띠가 아님
        if (Math.max(v[0] - Math.min(s[0], t[0]), Math.max(s[1], t[1]) - v[v.length - 1]) > T * 0.06) continue;
        out.push({ y1, y2, v, size: (x2 - x1) * (y2 - y1) });
      }
    }
    return out.sort((a, b) => b.size - a.size).slice(0, 4);
  }
  // 띠 위아래에 붙은 닫힌 모양(밑면) 찾기
  function thick(R, W, H, d) { // 선을 d 만큼 굵게 (가로, 세로 차례로)
    const a = new Uint8Array(W * H), o = new Uint8Array(W * H); for (let i = 0; i < R.length; i++) if (R[i]) { const x = i % W; for (let k = Math.max(-d, -x); k <= Math.min(d, W - 1 - x); k++) a[i + k] = 1; }
    for (let i = 0; i < a.length; i++) if (a[i]) for (let k = -d; k <= d; k++) { const j = i + k * W; if (j >= 0 && j < o.length) o[j] = 1; } return o;
  }
  let stack = new Int32Array(1 << 20);
  function caps(base, W, H, band, T, d) {
    const { y1, y2, v } = band, wall = base.slice(), xa = v[0], xb = v[v.length - 1];
    for (const y of [y1, y2]) for (let j = Math.max(0, y - d); j <= Math.min(H - 1, y + d); j++) for (let x = Math.max(0, xa - d); x <= Math.min(W - 1, xb + d); x++) wall[j * W + x] = 1; // 점선으로 그린 접는 선을 막음
    const out = [], lo0 = new Int32Array(H), hi0 = new Int32Array(H); if (stack.length < W * H) stack = new Int32Array(W * H);
    // 바깥을 먼저 지움 → 남은 빈칸은 모두 둘러싸인 곳
    let sp = 0; const add = (k) => { if (!wall[k]) { wall[k] = 1; stack[sp++] = k; } }; for (let x = 0; x < W; x++) { add(x); add((H - 1) * W + x); } for (let y = 0; y < H; y++) { add(y * W); add(y * W + W - 1); }
    while (sp) { const k = stack[--sp], x = k % W; if (x) add(k - 1); if (x < W - 1) add(k + 1); if (k >= W) add(k - W); if (k < W * (H - 1)) add(k + W); }
    for (const top of [true, false]) for (let s = top ? 0 : (y2 + 1) * W, e = top ? y1 * W : W * H; s < e; s++) {
      if (wall[s]) continue; let n = 0; const L = new Map(), rows = []; sp = 0; add(s);
      while (sp) { const c = stack[--sp], x = c % W, y = (c / W) | 0; n++; if (!L.has(y)) { L.set(y, 1); lo0[y] = hi0[y] = x; rows.push(y); } else { if (x < lo0[y]) lo0[y] = x; if (x > hi0[y]) hi0[y] = x; } if (x) add(c - 1); if (x < W - 1) add(c + 1); if (c >= W) add(c - W); if (c < W * (H - 1)) add(c + W); }
      for (const y of rows) L.set(y, [lo0[y], hi0[y]]); const leak = false;
      if (leak || n < T * T * 0.004) continue;
      const ys = [...L.keys()], lo = Math.min(...ys), hi = Math.max(...ys); if (top ? y1 - hi > d + T * 0.025 : lo - y2 > d + T * 0.025) continue; // 띠에 닿아 있어야 함
      const pts = []; for (const [y, [a, b]] of L) pts.push([a, y], [b, y]); const h = hull(pts); let ar = 0, pe = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length]; ar += (p[0] * q[1] - q[0] * p[1]) / 2; pe += span(p, q); });
      if (n < ar * 0.6 || [...L.values()].reduce((s, [a, b]) => s + b - a, 0) < ar * 0.94 /* 귀퉁이가 팬 모양은 밑면이 아님 */) continue; const wide = Math.max(...h.map((p) => p[0])) - Math.min(...h.map((p) => p[0])), g = d + Math.max(1, T / 380); // g: 벽 두께의 반
      const round = 4 * Math.PI * ar / pe / pe;
      out.push({ top, n, hull: h, grow: g, round, wide, tall: hi - lo, c: [(Math.min(...h.map((p) => p[0])) + Math.max(...h.map((p) => p[0]))) / 2, (lo + hi) / 2], rad: Math.sqrt(ar / Math.PI) + g });
    }
    return out;
  }
  // 껍질 → 꼭짓점 몇 개짜리 다각형. 변마다 곧은 선을 맞춘 뒤 선끼리 만나는 점을 꼭짓점으로 씀
  function polygon(cap, T) {
    const h = cap.hull; let v = h.map((_, i) => i); const dist = (p, a, b) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / (span(a, b) || 1);
    for (;;) { let best = null; v.forEach((i, k) => { const e = dist(h[i], h[v[(k + v.length - 1) % v.length]], h[v[(k + 1) % v.length]]); if (!best || e < best.e) best = { k, e }; }); if (v.length <= 3 || best.e > T * 0.016) break; v.splice(best.k, 1); }
    const n = v.length; if (n > 8) return null; const L = v.map((i, k) => {
      const a = h[i], b = h[v[(k + 1) % n]], l = span(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = []; for (let j = 0; j < h.length; j++) { const p = h[j], r = h[(j + 1) % h.length], m = Math.max(1, Math.ceil(span(p, r) / 2)); for (let z = 0; z < m; z++) { const x = [p[0] + (r[0] - p[0]) * z / m, p[1] + (r[1] - p[1]) * z / m], t = (x[0] - a[0]) * u[0] + (x[1] - a[1]) * u[1]; if (t > l * 0.15 && t < l * 0.85 && dist(x, a, b) < T * 0.02) q.push(x); } }
      if (q.length < 3) return { p: a, u }; const m = [avg(q.map((p) => p[0])), avg(q.map((p) => p[1]))]; let xx = 0, xy = 0, yy = 0; for (const p of q) { xx += (p[0] - m[0]) ** 2; xy += (p[0] - m[0]) * (p[1] - m[1]); yy += (p[1] - m[1]) ** 2; } const t = Math.atan2(2 * xy, xx - yy) / 2, w = [Math.cos(t), Math.sin(t)]; return { p: m, u: w[0] * u[0] + w[1] * u[1] < 0 ? [-w[0], -w[1]] : w }; });
    for (const l of L) { const k = cap.grow ?? cap.d * (Math.abs(l.u[0]) + Math.abs(l.u[1])) + cap.lw; l.p = [l.p[0] + l.u[1] * k, l.p[1] - l.u[0] * k]; } // 선 두께의 반만큼 밖으로
    const P = L.map((b, k) => { const a = L[(k + n - 1) % n], z = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(z) < 0.1) return null; const t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / z; return [a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t]; });
    return P.some((p, i) => !p || span(p, h[v[i]]) > T * (cap.d == null ? 0.05 : 0.11)) ? null : P;
  }
  // 선으로 둘러싸인 넓이의 비율
  function closed(R, W, H) {
    const S = 2, w = Math.ceil(W / S), h = Math.ceil(H / S), c = new Uint8Array(w * h), st = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (R[y * W + x]) c[((y / S) | 0) * w + ((x / S) | 0)] = 1; let ink = 0, out = 0; for (const v of c) ink += v;
    const go = (k) => { if (!c[k]) { c[k] = 2; out++; st.push(k); } }; for (let x = 0; x < w; x++) { go(x); go((h - 1) * w + x); } for (let y = 0; y < h; y++) { go(y * w); go(y * w + w - 1); }
    while (st.length) { const k = st.pop(), x = k % w; if (x) go(k - 1); if (x < w - 1) go(k + 1); if (k >= w) go(k - w); if (k < w * (h - 1)) go(k + w); } return 1 - (ink + out) / (w * h);
  }
  const spinR = (R, W, H) => { const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (R[y * W + x]) o[x * H + H - 1 - y] = 1; return o; }; // 시계 방향으로 90도
  function readSolid(t0, tune) {
    const N = g.NetSolid; if (!N) return null; const { R, W, H, back } = t0; let best = null; const T = t0.T;
    for (const [bd, gp, mn] of tune) {
      const b = Math.max(1, Math.round(T * bd)), ga = Math.round(T * gp), mi = Math.round(T * mn), flip = (l, n) => l.map((q) => ({ ...q, segs: q.segs.map(([a, z]) => [n - 1 - z, n - 1 - a]).reverse() }));
      const need = [1, 1, 0, 0], d = Math.max(1, Math.round(T / 300)); let hs = lines(R, W, H, false, b, ga, mi, true), vs = lines(R, W, H, true, b, ga, mi, true), r = null, w = W, h = H, bk = back; if (hs.length < 2 || vs.length < 2 || hs.length > 34 || vs.length > 40) continue;
      for (let turn = 0; turn < 4; turn++) {
        if (turn) { const h0 = h, b0 = bk, h1 = flip(vs, h), v1 = hs.map((q) => ({ ...q, p: h0 - 1 - q.p })).reverse(); hs = h1; vs = v1; r = null; [w, h] = [h, w]; bk = (x, y) => b0(y, h0 - 1 - x); }
        if (!need[turn]) continue; // 밑면 두 개가 모두 아래에 있을 때만 거꾸로 돌려서도 봄
        const long = hs.map((l) => ({ ...l, segs: l.segs.filter(([a, z]) => z - a > T * 0.17) })).filter((l) => l.segs.length);
        for (const s of bands(long, vs, T)) { if (!r) { r = R; let a = W, c = H; for (let k = 0; k < turn; k++) { r = spinR(r, a, c); [a, c] = [c, a]; } r = thick(r, w, h, d); } const c = caps(r, w, h, s, T, d); if (turn < 2 && c.length > 1 && !c.some((q) => q.top)) need[turn + 2] = 1; const q = c.length >= 2 && c.length < 9 && (s.v.length === 2 ? readCyl(N, s, c) : readPrism(N, s, c, T)); if (q && (!best || q.score > best.score)) { const f = bk; best = { ...q, sure: q.score + (q.solid.why && (q.solid.kind === 'cyl' || q.solid.why[0].type === 'same') ? 0.09 : 0), /* 다른 까닭으로 안 된다고 볼 때는 끝까지 살핌 */ quads: q.quads.map((l) => l.map(([x, y]) => f(x, y))) }; } }
        if (best && best.sure > 0.86) return best;
      }
    }
    return best;
  }
  const strips = (s) => s.v.slice(1).map((x, k) => [[s.v[k], s.y1], [x, s.y1], [x, s.y2], [s.v[k], s.y2]]);
  // 화소 → 칸: 길이들이 되도록 자연수에 가깝게
  function unit(l) { const m = Math.min(...l); let b = null; for (let k = 1; k <= 6; k++) for (let z = 0.94; z <= 1.061; z += 0.01) { const u = m * z / k, e = Math.max(...l.map((v) => Math.abs(v / u - Math.round(v / u)) * u / v)) + 0.016 * k; if (!b || e < b.e) b = { e, u }; } return b.u; }
  const tidy = (v) => (Math.abs(v - Math.round(v)) < 0.07 * v && Math.round(v) ? Math.round(v) : Math.round(v * 10) / 10);
  function readCyl(N, s, all) {
    const w = s.v[1] - s.v[0], h = s.y2 - s.y1, c = all.filter((q) => q.round > 0.955 && Math.abs(q.wide / q.tall - 1) < 0.13 && q.c[0] > s.v[0] - q.rad * 0.3 && q.c[0] < s.v[1] + q.rad * 0.3).sort((a, b) => b.n - a.n).slice(0, 2); if (c.length < 2 || c[1].rad < c[0].rad * 0.35 || !c.some((q) => q.top)) return null;
    c.sort((a, b) => b.top - a.top || a.c[0] - b.c[0]); const [a, b] = c, same = b.top, k = Math.abs(a.rad / b.rad - 1) < 0.09, r = k ? (a.rad + b.rad) / 2 : a.rad, full = Math.PI * 2 * r, fit = Math.abs(w / full - 1) < 0.08, u = unit([r, h].map((v) => v / 2)) * 2, at = (q) => Math.max(0.02, Math.min(0.98, (q.c[0] - s.v[0]) / w));
    const R = tidy(r / u), net = N.cyl(R, tidy(h / u), { a: at(a), b: at(b), same, ...(fit ? {} : { w: Math.PI * 2 * R * w / full }), ...(k ? {} : { r2: Math.max(0.3, tidy(b.rad / u)) }) });
    const ring = (q) => Array.from({ length: 28 }, (_, i) => [q.c[0] + q.rad * Math.cos(i / 14 * Math.PI), q.c[1] + q.rad * Math.sin(i / 14 * Math.PI)]); return { solid: net, n: 3, score: 0.95 - Math.abs(a.rad / b.rad - 1) * (k ? 1 : 0.2) - (fit ? Math.abs(w / full - 1) : 0.1), quads: [...strips(s), ring(a), ring(b)] };
  }
  function readPrism(N, s, all, T) {
    const w = s.v.slice(1).map((x, k) => x - s.v[k]), m = w.length, h = s.y2 - s.y1; if (m < 2 || m > 9) return null;
    const c = all.filter((q) => q.round < 0.955).map((q) => { // 띠에 붙은 변과 그 옆면
      const P = polygon(q, T); if (!P) return null; const n = P.length, y = q.top ? s.y1 : s.y2; let hit = null;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if (Math.max(Math.abs(a[1] - y), Math.abs(b[1] - y)) > T * 0.035) continue; for (let k = 0; k < m; k++) { const e = Math.max(Math.abs(Math.min(a[0], b[0]) - s.v[k]), Math.abs(Math.max(a[0], b[0]) - s.v[k + 1])); if (e < T * 0.04 && (!hit || e < hit.e)) hit = { e, i, k }; } }
      return hit && { ...q, P, n, ...hit, l: P.map((p, i) => span(p, P[(i + 1) % n])) }; }).filter(Boolean).sort((a, b) => b.n - a.n || b.round - a.round); if (c.length < 2) return null;
    const area = (P) => Math.abs(P.reduce((z, p, i) => { const q = P[(i + 1) % P.length]; return z + p[0] * q[1] - q[0] * p[1]; }, 0) / 2), two = c.sort((a, b) => area(b.P) - area(a.P)).slice(0, 2).sort((a, b) => b.top - a.top || a.k - b.k), [t, b] = two; if (!t.top || area(b.P) < area(t.P) * 0.3) return null;
    const right = (q) => q.n === 4 && q.P.every((p, i) => { const a = q.P[(i + 3) % 4], z = q.P[(i + 1) % 4], x = (a[0] - p[0]) * (z[0] - p[0]) + (a[1] - p[1]) * (z[1] - p[1]); return Math.abs(x) < 0.12 * span(a, p) * span(z, p); }); if (right(t) && right(b)) return null; // 직육면체는 다른 방법이 맡음
    const n = t.n, near = (x, y) => Math.abs(x - y) < Math.max(0.14 * Math.max(x, y), T * 0.02), mod = (x) => ((x % n) + n) % n, first = mod(t.i + t.k), id = (k) => mod(first - k), same = b.top, u = unit([...t.l, h]), P = t.P.map((p) => [p[0] / u, p[1] / u]), hi = tidy(h / u), o = { first, kt: t.k, kb: b.k };
    const bad = w.map((x, k) => (near(x, t.l[id(k)]) ? -1 : k)).filter((k) => k >= 0), good = b.n === n && t.l.every((_, d) => near(b.l[mod(b.i + d)], t.l[mod(id(b.k) - d)])), err = avg(w.map((x, k) => Math.min(0.3, Math.abs(x / t.l[id(k)] - 1)))); let wrong = null, more = {};
    if (same) { if (m !== n || bad.length) return null; wrong = 'same'; } else if (m !== n) { if (bad.length > Math.max(1, m - 3) || Math.abs(m - n) > 2) return null; wrong = 'sides'; more = { count: m }; }
    else if (bad.length) { if (bad.length > 1 || bad[0] === t.k || bad[0] === b.k) return null; wrong = 'length'; more = { at: id(bad[0]), by: (w[bad[0]] - t.l[id(bad[0])]) / u }; }
    else if (!good) { const sa = t.l.slice().sort((a, b) => a - b), sb = b.l.slice().sort((a, b) => a - b); if (b.n === n && sa.every((v, i) => near(v, sb[i]))) wrong = 'flip'; else { wrong = 'shape'; more = { other: b.P.map((p) => [p[0] / u, p[1] / u]), ce: b.i }; } }
    const net = N.strip(P, hi, { ...o, ...more, wrong: wrong === 'sides' ? (m < n ? 'less' : 'more') : wrong }); if (!wrong && !N.check(net).ok) return null; if (wrong === 'flip' && !net.why[0].edges.length) return null;
    return { solid: net, n: m + 2, score: 0.95 - err * 1.2 - (wrong ? 0.12 : 0), quads: [...strips(s), t.P, b.P] };
  }

  // 네모 하나(box: 화소 좌표) 안의 전개도 읽기
  function readBox(src, dark, box, opt) {
    const { w: sw } = src, cx = box.x + box.w / 2, cy = box.y + box.h / 2, half = Math.max(box.w, box.h) / 2;
    let best = null; const tries = [], keep = (c, back) => { if (!best || c.score > best.score) best = { score: c.score, n: c.r.faces.length, faces: c.u.faces, fit: c.u.rel, quads: c.r.faces.map((f) => [back(f.x, f.y), back(f.x + f.w, f.y), back(f.x + f.w, f.y + f.h), back(f.x, f.y + f.h)]) }; };
    for (const th of opt.levels) {
      const X = [], Y = [];
      for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) if (dark[y * sw + x] > th && (!opt.only || opt.only(x, y))) { X.push((x - cx) / half); Y.push((y - cy) / half); }
      if (X.length < half * 2 || X.length > box.w * box.h * 0.45) continue;
      const step = Math.max(1, X.length / 5000), n = Math.floor(X.length / step), px = new Float32Array(n), py = new Float32Array(n);
      for (let i = 0; i < n; i++) { const k = Math.floor(i * step); px[i] = X[k]; py[i] = Y[k]; }
      const flatten = (px, py, n) => {
      const { M, cx: bx, cy: by } = straighten(px, py, n), I = inv3(M);
      const fwd = (x, y) => map3(M, x + bx * y * y, y + by * x * x), bwd = (X, Y) => { const [u, v] = map3(I, X, Y); let x = u, y = v; if (bx || by) for (let r = 0; r < 4; r++) { const q = u - bx * y * y; y = v - by * x * x; x = q; } return [x, y]; };
      // 편 그림의 크기 정하기
      const cs = [[-box.w / 2 / half, -box.h / 2 / half], [box.w / 2 / half, -box.h / 2 / half], [box.w / 2 / half, box.h / 2 / half], [-box.w / 2 / half, box.h / 2 / half]].map(([x, y]) => fwd(x, y));
      const x0 = Math.min(...cs.map((c) => c[0])) - 0.03, x1 = Math.max(...cs.map((c) => c[0])) + 0.03, y0 = Math.min(...cs.map((c) => c[1])) - 0.03, y1 = Math.max(...cs.map((c) => c[1])) + 0.03;
      const S = Math.min(620, Math.max(half * 2.1, 440)) / Math.max(x1 - x0, y1 - y0), W = Math.round((x1 - x0) * S), H = Math.round((y1 - y0) * S), R = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const [u, v] = bwd(x0 + (x + 0.5) / S, y0 + (y + 0.5) / S), fx = u * half + cx, fy = v * half + cy, a = Math.floor(fx), b = Math.floor(fy);
        if (a < box.x || b < box.y || a >= box.x + box.w - 1 || b >= box.y + box.h - 1 || (opt.only && !opt.only(Math.round(fx), Math.round(fy)))) continue;
        const p = fx - a, q = fy - b, o = b * sw + a; if ((dark[o] * (1 - p) + dark[o + 1] * p) * (1 - q) + (dark[o + sw] * (1 - p) + dark[o + sw + 1] * p) * q > th) R[y * W + x] = 1;
      }
      const T = Math.max(W, H), back = (x, y) => { const [a, b] = bwd(x0 + x / S, y0 + y / S); return [a * half + cx, b * half + cy]; };
      if (opt.noText) dropText(R, W, H, T);
      return { R, W, H, T, back, to: (x, y) => { const [a, b] = fwd(x, y); return [(a - x0) * S, (b - y0) * S]; } };
      };
      const flat = flatten(px, py, n), { R, W, H, T, back } = flat;
      // 삼각형·사다리꼴의 비스듬한 변이 기울기 계산을 흐트러뜨리면, 나란한 긴 선 두 개 사이의 선만으로 다시 폄
      flat.again = (vert) => {
        const l = lines(R, W, H, vert, 2, Math.round(T * 0.035), Math.round(T * 0.17), true); let b = null;
        for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) for (const s of l[i].segs) for (const t of l[j].segs) { const lo = Math.max(s[0], t[0]), hi = Math.min(s[1], t[1]), all = Math.max(s[1], t[1]) - Math.min(s[0], t[0]), d = l[j].p - l[i].p; if (d < T * 0.09 || hi - lo < all * 0.8) continue; const v = (hi - lo) * Math.sqrt(d); if (!b || v > b.v) b = { v, a: l[i].p - 4, z: l[j].p + 4, lo: Math.min(s[0], t[0]) - 6, hi: Math.max(s[1], t[1]) + 6 }; }
        if (!b) return null; const qx = [], qy = []; for (let i = 0; i < X.length; i += Math.max(1, X.length / 14000)) { const k = Math.floor(i), p = flat.to(X[k], Y[k]), u = vert ? p[0] : p[1], w = vert ? p[1] : p[0]; if (u > b.a && u < b.z && w > b.lo && w < b.hi) { qx.push(X[k]); qy.push(Y[k]); } }
        return qx.length > 200 ? flatten(Float32Array.from(qx), Float32Array.from(qy), qx.length) : null;
      };
      for (const [band, gap, min] of opt.quick ? [[0.004, 0.035, 0.075], [0.008, 0.035, 0.09], [0.004, 0.02, 0.05]] : [[0.004, 0.035, 0.075], [0.008, 0.035, 0.09], [0.013, 0.045, 0.1], [0.004, 0.02, 0.05]]) {
        if (best && opt.quick && best.score > 0.7) break;
        const r = boxes(R, W, H, Math.max(1, Math.round(T * band)), gap, min);
        if (!r || r.faces.length < 2) continue;
        const u = toUnits(r.faces); if (!u) continue;
        keep({ r, u, score: grade(r, u) }, back);
      }
      tries.push(flat);
    }
    // 비스듬한 선이 많은 각뿔·원뿔: 펴지 않은 그림에서 둘러싸인 면들로 읽음
    if (g.NetHorn && (!best || best.n !== 6 || best.score < 0.74)) {
      const S = Math.min(560, Math.max(half * 2, 420)) / (half * 2), W = Math.round(box.w * S) + 12, H = Math.round(box.h * S) + 12, back = (x, y) => [(x - 6) / S + box.x, (y - 6) / S + box.y]; let horn = null;
      for (const th of opt.levels) {
        const R = new Uint8Array(W * H); let ink = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [fx, fy] = back(x + 0.5, y + 0.5), a = Math.floor(fx), b = Math.floor(fy); if (a < box.x || b < box.y || a >= box.x + box.w - 1 || b >= box.y + box.h - 1 || (opt.only && !opt.only(Math.round(fx), Math.round(fy)))) continue; const p = fx - a, q = fy - b, o = b * sw + a; if ((dark[o] * (1 - p) + dark[o + 1] * p) * (1 - q) + (dark[o + sw] * (1 - p) + dark[o + sw + 1] * p) * q > th) { R[y * W + x] = 1; ink++; } }
        if (ink < W * 2 || ink > W * H * 0.4) continue; // 뾰족한 면 안의 글자는 선에 붙기 쉬워 먼저 지움
        const T = Math.max(W, H), raw = R.slice(); dropText(R, W, H, T, true); for (const q of opt.quick && !opt.noText ? [R] : [R, raw]) { const r = g.NetHorn.read({ R: q, W, H, T, back }, { thick, hull, polygon, unit, tidy }); if (r && (!horn || r.score > horn.score)) horn = r; if (horn && horn.sure > 0.8) break; } if (horn && horn.sure > 0.84) break;
      }
      if (horn && horn.score > 0.6 && (!best || horn.score > best.score - 0.05)) { best = horn; if (horn.sure > 0.82) return best; }
    }
    // 밑면이 네모가 아니면 각기둥·원기둥으로도 읽어 봄
    // 글줄처럼 둘러싸인 넓은 곳이 없으면 전개도가 아니므로 건너뜀
    const row = (F) => ['x', 'y'].some((a) => F.every((f) => f[a] === F[0][a])); // 네모가 한 줄로만 늘어섬 → 각기둥의 옆면일 수 있음
    if (!best || best.n !== 6 || best.score < 0.74 || (best.faces && row(best.faces))) {
      const tune = opt.quick ? [[0.004, 0.035, 0.06]] : [[0.004, 0.035, 0.06], [0.008, 0.035, 0.06]], ok = opt.quick ? tries : tries.filter((_, i) => i < 3);
      for (const k of [null, false, true]) for (const t of ok) { if ((t.hole ??= closed(t.R, t.W, t.H)) < 0.16) continue; const f = k == null ? t : t.again(k), s = f && readSolid(f, tune); if (s && (!best || (!best.solid && (best.n !== 6 || best.score < 0.6 || row(best.faces) || s.score > 0.74)) || (best.solid && s.score > best.score))) best = s; if (best && best.solid && best.sure > 0.85) return best; }
    }
    if (best && best.solid) return best;
    if (opt.prune && (!best || best.score < 0.6)) for (const t of tries) for (const [band, gap, min] of opt.quick ? [[0.004, 0.035, 0.06]] : [[0.004, 0.035, 0.06], [0.008, 0.035, 0.075]]) {
      const b = Math.max(1, Math.round(t.T * band)), g = Math.round(t.T * gap), m = Math.round(t.T * min), c = prune(lines(t.R, t.W, t.H, false, b, g, m, true), lines(t.R, t.W, t.H, true, b, g, m, true), t.W, t.H, m);
      if (c) keep(c, t.back); if (best && best.score > 0.7) return best;
    }
    return best;
  }

  const LEVELS = [10, 17, 27, 42];
  function prepare(img) {
    const gr = toGray(img), dark = darkness(gr, Math.max(6, Math.round(Math.max(gr.w, gr.h) * 0.013)));
    return { gr, dark };
  }
  // 사진 전체에서 전개도 후보를 모두 찾음
  function findAll(P) {
    const { gr, dark } = P, { w, h } = gr, big = Math.max(w, h), found = [], t0 = Date.now();
    for (const th of [17, 30]) {
      const ink = new Uint8Array(w * h); for (let i = 0; i < ink.length; i++) ink[i] = dark[i] > th ? 1 : 0;
      for (const r of [Math.max(3, Math.round(big / 260)), Math.max(5, Math.round(big / 130))]) {
        const B = blobs(ink, w, h, r);
        const cand = B.list.filter((b) => Math.max(b.w, b.h) > big * 0.09 && Math.min(b.w, b.h) > big * 0.05 && Math.max(b.w, b.h) < Math.min(b.w, b.h) * 5.5 /* 글줄 빼기 */).map((b) => ({ ...b, page: b.w * b.h > w * h * 0.62 && b.w > w * 0.8 && b.h > h * 0.8 })).sort((a, b) => a.page - b.page || b.w * b.h - a.w * a.h).slice(0, 14);
        for (const b of cand) {
          if (found.some((f) => (f.n === 6 || (f.solid && f.score > 0.8)) && (iou(f.box, b) > 0.7 || b.page))) continue; // 종이 테두리는 다른 것을 못 찾았을 때만
          const pad = Math.round(r / 2), box = clip({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }, w, h);
          // 접는 점선은 겉선과 떨어져 있어 따로 떨어진 작은 조각으로 잡힘 → 이웃한 큰 덩어리만 빼고 함께 읽음
          const only = (x, y) => { const q = B.at(x, y); if (q === b.id || q < 0) return true; const o = B.list[q]; return o.x >= b.x && o.y >= b.y && o.x + o.w <= b.x + b.w && o.y + o.h <= b.y + b.h; };
          let res = readBox(gr, dark, box, { levels: [th], quick: true, only });
          // 확실하지 않으면 글자와 군더더기 선을 뺀 그림으로 다시 읽어 봄 (느린 기기에서 너무 오래 걸리지 않게 시간을 정해 둠)
          if ((!res || res.score < 0.35) && Date.now() - t0 < 2600 && !found.some((f) => f.score > 0.35 && iou(f.box, b) > 0.7)) { const r2 = readBox(gr, dark, box, { levels: [th], only, noText: true, prune: true, quick: true }); if (r2 && (!res || r2.score > res.score)) res = r2; }
          if (!res || (!res.solid && (res.n < 4 || res.n > 9))) continue;
          if (found.some((f) => f.score > 0.7 && iou(f.box, b) > 0.7)) continue;
          const q = res.quads.flat(), qb = { x: Math.min(...q.map((p) => p[0])), y: Math.min(...q.map((p) => p[1])) }; qb.w = Math.max(...q.map((p) => p[0])) - qb.x; qb.h = Math.max(...q.map((p) => p[1])) - qb.y;
          found.push({ ...res, box: qb, blob: box });
        }
      }
    }
    found.sort((a, b) => b.score - a.score);
    const out = [];
    // 면이 5개도 안 되고 어수선하면 글자나 표를 잘못 본 것
    for (const f of found) if (f.score > (f.n < 5 ? -1.15 : -0.9) && out.every((o) => !same(o, f))) out.push(f);
    return out.sort((a, b) => (Math.abs(a.box.y - b.box.y) > Math.min(a.box.h, b.box.h) * 0.5 ? a.box.y - b.box.y : a.box.x - b.box.x));
  }
  // 같은 전개도를 두 번 찾았는지: 한쪽 면의 가운데가 다른 쪽 면 안에 들어 있음
  const mid = (q) => [avg(q.map((p) => p[0])), avg(q.map((p) => p[1]))];
  const inside = (q, [x, y]) => q.every((p, i) => { const r = q[(i + 1) % q.length]; return (r[0] - p[0]) * (y - p[1]) - (r[1] - p[1]) * (x - p[0]) > 0; });
  const same = (a, b) => a.quads.some((q) => b.quads.some((r) => inside(q, mid(r)) || inside(r, mid(q))));
  // 고른 후보를 더 꼼꼼하게 다시 읽음 (누른 뒤 한 번만 하므로 첫 화면이 빨리 뜸)
  function refine(P, c) { const r = readArea(P, c.blob); return r && r.score > c.score && (r.solid || (!c.solid && r.n >= c.n)) ? r : c; }
  // 손으로 감싼 네모 안에서 찾음
  function readArea(P, box) {
    const { gr, dark } = P; box = clip(box, gr.w, gr.h);
    const a = readBox(gr, dark, box, { levels: LEVELS }); if (a && a.score > 0.72) return a;
    const b = readBox(gr, dark, box, { levels: LEVELS, noText: true, prune: true }); return !a || (b && b.score > a.score) ? b : a;
  }
  const clip = (b, w, h) => { const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y)); return { x, y, w: Math.min(w, Math.ceil(b.x + b.w)) - x, h: Math.min(h, Math.ceil(b.y + b.h)) - y }; };
  const iou = (a, b) => { const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); return x * y / Math.min(a.w * a.h, b.w * b.h); };

  g.NetScan = { prepare, findAll, refine, readArea };
})(typeof window !== 'undefined' ? window : globalThis);

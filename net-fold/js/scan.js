/*
 * 사진에서 전개도 찾기 (모두 이 기기 안에서 계산함. 서버·AI 호출 없음)
 *  1) 어두운 선만 남김  2) 기울기·원근을 바로 폄  3) 가로선·세로선을 찾음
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

  // 면 안의 글자처럼 작고 뭉툭한 덩어리를 지움 (점선 토막은 가늘어서 남음)
  function dropText(R, W, H, S) {
    const seen = new Uint8Array(W * H), st = [];
    for (let s = 0; s < R.length; s++) {
      if (!R[s] || seen[s]) continue;
      const px = [s]; seen[s] = 1; st.push(s); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      while (st.length) {
        const c = st.pop(), x = c % W, y = (c / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (R[k] && !seen[k]) { seen[k] = 1; st.push(k); px.push(k); } }
      }
      const w = x1 - x0 + 1, h = y1 - y0 + 1, big = Math.max(w, h), small = Math.min(w, h);
      if (big < S * 0.1 && small > S * 0.012 && small > big * 0.45) for (const k of px) R[k] = 0;
    }
  }

  // 선 방향 찾기: 점들을 한쪽으로 눌러 모았을 때 가장 뾰족해지는 기울기·원근 값
  const BINS = 420, hist = new Float32Array(BINS + 4);
  function sharp(P, Q, n, a, k) { // P: 누를 방향 좌표, Q: 다른 좌표
    hist.fill(0);
    for (let i = 0; i < n; i++) { const v = (P[i] + a * Q[i]) / (1 + k * Q[i]), b = (v + 1.5) * (BINS / 3); if (b >= 0 && b < BINS) { const f = b | 0, t = b - f; hist[f] += 1 - t; hist[f + 1] += t; } }
    let s = 0; for (let i = 1; i < BINS; i++) { const v = hist[i - 1] * 0.5 + hist[i] + hist[i + 1] * 0.5; s += v * v; }
    return s;
  }
  function straighten(px, py, n) {
    let best = -1, a0 = 0;
    for (let a = -0.42; a <= 0.42; a += 0.012) { const s = Math.sqrt(sharp(py, px, n, a, 0)) + Math.sqrt(sharp(px, py, n, -a, 0)); if (s > best) { best = s; a0 = a; } }
    const refine = (P, Q, a) => {
      let k = 0, b = -1, A = a;
      for (let da = -0.16; da <= 0.161; da += 0.016) for (let kk = -0.2; kk <= 0.201; kk += 0.04) { const s = sharp(P, Q, n, a + da, kk); if (s > b * 1.0001) { b = s; A = a + da; k = kk; } }
      for (let st = 0.008, sk = 0.02; st > 0.0008; st /= 2, sk /= 2) for (let r = 0; r < 2; r++) {
        const ca = A, ck = k;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = sharp(P, Q, n, ca + i * st, ck + j * sk); if (s > b) { b = s; A = ca + i * st; k = ck + j * sk; } }
      }
      return [A, k];
    };
    const [a, gx] = refine(py, px, a0), [b, hy] = refine(px, py, -a0);
    return [1, b, 0, a, 1, 0, gx, hy, 1]; // (x,y) → 바로 편 좌표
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
  function lines(R, W, H, vert, band, gap, minLen) {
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
    const sep = Math.max(band * 2 + 1, minLen * 0.3);
    for (const p of idx) { if (score[p] < minLen * 0.4) break; if (keep.every((k) => Math.abs(k.p - p) > sep)) keep.push({ p, segs: segs[p] }); }
    return keep.sort((a, b) => a.p - b.p);
  }

  // 바로 편 그림에서 네모(면) 찾기
  function boxes(R, W, H, band, gapK, minK) {
    const S = Math.max(W, H), gap = Math.round(S * gapK), minLen = Math.round(S * minK);
    const hs = lines(R, W, H, false, band, gap, minLen), vs = lines(R, W, H, true, band, gap, minLen);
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

  // 네모 하나(box: 화소 좌표) 안의 전개도 읽기
  function readBox(src, dark, box, opt) {
    const { w: sw } = src, cx = box.x + box.w / 2, cy = box.y + box.h / 2, half = Math.max(box.w, box.h) / 2;
    let best = null;
    for (const th of opt.levels) {
      const X = [], Y = [];
      for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) if (dark[y * sw + x] > th && (!opt.only || opt.only(x, y))) { X.push((x - cx) / half); Y.push((y - cy) / half); }
      if (X.length < half * 2 || X.length > box.w * box.h * 0.45) continue;
      const step = Math.max(1, X.length / 5000), n = Math.floor(X.length / step), px = new Float32Array(n), py = new Float32Array(n);
      for (let i = 0; i < n; i++) { const k = Math.floor(i * step); px[i] = X[k]; py[i] = Y[k]; }
      const M = straighten(px, py, n), I = inv3(M);
      // 편 그림의 크기 정하기
      const cs = [[-box.w / 2 / half, -box.h / 2 / half], [box.w / 2 / half, -box.h / 2 / half], [box.w / 2 / half, box.h / 2 / half], [-box.w / 2 / half, box.h / 2 / half]].map(([x, y]) => map3(M, x, y));
      const x0 = Math.min(...cs.map((c) => c[0])) - 0.03, x1 = Math.max(...cs.map((c) => c[0])) + 0.03, y0 = Math.min(...cs.map((c) => c[1])) - 0.03, y1 = Math.max(...cs.map((c) => c[1])) + 0.03;
      const S = Math.min(620, half * 2.1) / Math.max(x1 - x0, y1 - y0), W = Math.round((x1 - x0) * S), H = Math.round((y1 - y0) * S), R = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const [u, v] = map3(I, x0 + (x + 0.5) / S, y0 + (y + 0.5) / S), a = Math.round(u * half + cx), b = Math.round(v * half + cy);
        if (a < box.x || b < box.y || a >= box.x + box.w || b >= box.y + box.h) continue;
        if (dark[b * sw + a] > th && (!opt.only || opt.only(a, b))) R[y * W + x] = 1;
      }
      const T = Math.max(W, H);
      if (opt.noText) dropText(R, W, H, T);
      for (const [band, gap, min] of opt.quick ? [[0.004, 0.035, 0.075], [0.008, 0.035, 0.09], [0.004, 0.02, 0.05]] : [[0.004, 0.035, 0.075], [0.008, 0.035, 0.09], [0.013, 0.045, 0.1], [0.004, 0.02, 0.05]]) {
        if (best && opt.quick && best.score > 0.7) break;
        const r = boxes(R, W, H, Math.max(1, Math.round(T * band)), gap, min);
        if (!r || r.faces.length < 2) continue;
        const u = toUnits(r.faces); if (!u) continue;
        const score = -Math.abs(r.faces.length - 6) * 1.0 + r.support * 0.8 - r.odd * 0.35 - Math.min(0.6, u.cost) - (r.faces.length > 9 ? 3 : 0);
        if (!best || score > best.score) {
          const back = (x, y) => { const [a, b] = map3(I, x0 + x / S, y0 + y / S); return [a * half + cx, b * half + cy]; };
          best = { score, n: r.faces.length, faces: u.faces, fit: u.rel,
            quads: r.faces.map((f) => [back(f.x, f.y), back(f.x + f.w, f.y), back(f.x + f.w, f.y + f.h), back(f.x, f.y + f.h)]) };
        }
      }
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
    const { gr, dark } = P, { w, h } = gr, big = Math.max(w, h), found = [];
    for (const th of [17, 30]) {
      const ink = new Uint8Array(w * h); for (let i = 0; i < ink.length; i++) ink[i] = dark[i] > th ? 1 : 0;
      for (const r of [Math.max(3, Math.round(big / 260)), Math.max(5, Math.round(big / 130))]) {
        const B = blobs(ink, w, h, r);
        const cand = B.list.filter((b) => Math.max(b.w, b.h) > big * 0.09 && Math.min(b.w, b.h) > big * 0.05).sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 14);
        for (const b of cand) {
          if (found.some((f) => f.n === 6 && iou(f.box, b) > 0.7)) continue;
          const pad = Math.round(r / 2), box = clip({ x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }, w, h);
          let res = readBox(gr, dark, box, { levels: [th], quick: true, only: (x, y) => B.at(x, y) === b.id });
          if (!res || res.n < 4 || res.n > 9) continue;
          if (found.some((f) => f.score > 0.7 && iou(f.box, b) > 0.7)) continue;
          const q = res.quads.flat(), qb = { x: Math.min(...q.map((p) => p[0])), y: Math.min(...q.map((p) => p[1])) }; qb.w = Math.max(...q.map((p) => p[0])) - qb.x; qb.h = Math.max(...q.map((p) => p[1])) - qb.y;
          // 확실하지 않으면 글자를 뺀 그림으로 다시 읽어 봄
          if (res.score < 0.3) for (const more of [{ levels: [th], only: (x, y) => B.at(x, y) === b.id, noText: true }]) {
            const r2 = readBox(gr, dark, box, more); if (r2 && r2.score > res.score) res = r2;
          }
          found.push({ ...res, box: qb, blob: box });
        }
      }
    }
    found.sort((a, b) => b.score - a.score);
    const out = [];
    for (const f of found) if (f.score > -2.2 && out.every((o) => !same(o, f))) out.push(f);
    return out.sort((a, b) => (Math.abs(a.box.y - b.box.y) > Math.min(a.box.h, b.box.h) * 0.5 ? a.box.y - b.box.y : a.box.x - b.box.x));
  }
  // 같은 전개도를 두 번 찾았는지: 한쪽 면의 가운데가 다른 쪽 면 안에 들어 있음
  const mid = (q) => [avg(q.map((p) => p[0])), avg(q.map((p) => p[1]))];
  const inside = (q, [x, y]) => q.every((p, i) => { const r = q[(i + 1) % 4]; return (r[0] - p[0]) * (y - p[1]) - (r[1] - p[1]) * (x - p[0]) > 0; });
  const same = (a, b) => a.quads.some((q) => b.quads.some((r) => inside(q, mid(r)) || inside(r, mid(q))));
  // 고른 후보를 더 꼼꼼하게 다시 읽음 (누른 뒤 한 번만 하므로 첫 화면이 빨리 뜸)
  function refine(P, c) { const r = readArea(P, c.blob); return r && r.score > c.score && r.n >= c.n ? r : c; }
  // 손으로 감싼 네모 안에서 찾음
  function readArea(P, box) {
    const { gr, dark } = P; box = clip(box, gr.w, gr.h);
    const a = readBox(gr, dark, box, { levels: LEVELS }); if (a && a.score > 0.72) return a;
    const b = readBox(gr, dark, box, { levels: LEVELS, noText: true }); return !a || (b && b.score > a.score) ? b : a;
  }
  const clip = (b, w, h) => { const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y)); return { x, y, w: Math.min(w, Math.ceil(b.x + b.w)) - x, h: Math.min(h, Math.ceil(b.y + b.h)) - y }; };
  const iou = (a, b) => { const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); return x * y / Math.min(a.w * a.h, b.w * b.h); };

  g.NetScan = { prepare, findAll, refine, readArea };
})(typeof window !== 'undefined' ? window : globalThis);

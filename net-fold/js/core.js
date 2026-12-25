/*
 * 전개도 계산 (화면과 무관한 부분)
 * 면 하나 = {x, y, w, h}  (모눈 칸 단위 정수, y 는 아래로 갈수록 커짐)
 */
(function (g) {
  const NAMES = '가나다라마바사아자차카타파하'.split(''); // 영어 화면에서는 lang.js 가 A, B, C… 로 바꿈
  const EPS = 1e-6;
  const SIDES = ['l', 'r', 't', 'b'];

  // 두 면이 맞닿은 선을 찾음. side 는 a 쪽에서 본 방향
  function contact(a, b) {
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    if (oy > EPS) {
      if (Math.abs(a.x + a.w - b.x) < EPS) return { side: 'r', at: b.x, len: oy, full: Math.abs(a.h - b.h) < EPS && Math.abs(a.y - b.y) < EPS };
      if (Math.abs(b.x + b.w - a.x) < EPS) return { side: 'l', at: a.x, len: oy, full: Math.abs(a.h - b.h) < EPS && Math.abs(a.y - b.y) < EPS };
    }
    if (ox > EPS) {
      if (Math.abs(a.y + a.h - b.y) < EPS) return { side: 'b', at: b.y, len: ox, full: Math.abs(a.w - b.w) < EPS && Math.abs(a.x - b.x) < EPS };
      if (Math.abs(b.y + b.h - a.y) < EPS) return { side: 't', at: a.y, len: ox, full: Math.abs(a.w - b.w) < EPS && Math.abs(a.x - b.x) < EPS };
    }
    return null;
  }
  const overlap2d = (a, b) =>
    Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > EPS && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > EPS;

  // 접는 순서(나무 모양). 길이가 꼭 맞는 선을 먼저 접는 선으로 씀
  function buildTree(faces) {
    const n = faces.length, links = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const c = contact(faces[i], faces[j]);
      if (c) links.push({ i, j, ...c });
    }
    links.sort((p, q) => (q.full - p.full) || (q.len - p.len));
    const up = faces.map((_, i) => i), find = (i) => (up[i] === i ? i : (up[i] = find(up[i])));
    const adj = faces.map(() => []), folds = [];
    for (const l of links) {
      const a = find(l.i), b = find(l.j);
      if (a === b) continue;
      up[a] = b; folds.push(l);
      adj[l.i].push(l.j); adj[l.j].push(l.i);
    }
    // 바닥 면: 가장 많이 이어진 면, 같으면 가운데에 가까운 면
    let root = 0, best = -1;
    const cx = faces.reduce((s, f) => s + f.x + f.w / 2, 0) / (n || 1), cy = faces.reduce((s, f) => s + f.y + f.h / 2, 0) / (n || 1);
    faces.forEach((f, i) => {
      const sc = adj[i].length - 0.01 * Math.hypot(f.x + f.w / 2 - cx, f.y + f.h / 2 - cy);
      if (sc > best) { best = sc; root = i; }
    });
    const parent = faces.map(() => -1), depth = faces.map(() => -1), order = [];
    if (n) {
      depth[root] = 0; order.push(root);
      for (let k = 0; k < order.length; k++) for (const j of adj[order[k]]) if (depth[j] < 0) { depth[j] = depth[order[k]] + 1; parent[j] = order[k]; order.push(j); }
    }
    return { root, parent, depth, order, folds, loose: faces.map((_, i) => i).filter((i) => depth[i] < 0) };
  }

  // 3×4 행렬 [r00..r22, tx,ty,tz]
  const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  function mul(A, B) {
    const o = new Array(12);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
      o[9 + r] = A[r * 3] * B[9] + A[r * 3 + 1] * B[10] + A[r * 3 + 2] * B[11] + A[9 + r];
    }
    return o;
  }
  const apply = (M, x, y, z) => [
    M[0] * x + M[1] * y + M[2] * z + M[9], M[3] * x + M[4] * y + M[5] * z + M[10], M[6] * x + M[7] * y + M[8] * z + M[11]];
  // 접는 선을 축으로 뒤쪽(-z)으로 접는 회전. 인쇄된 쪽이 상자 바깥이 됨
  function hinge(side, at, ang) {
    const s = (side === 'r' || side === 'b') ? 1 : -1, c = Math.cos(ang), n = Math.sin(ang) * s;
    if (side === 'r' || side === 'l') return [c, 0, n, 0, 1, 0, -n, 0, c, at - c * at, 0, n * at];
    return [1, 0, 0, 0, c, n, 0, -n, c, 0, at - c * at, n * at];
  }
  // t: 0(펼침)~1(다 접음). stepwise 면 끝쪽 면부터 하나씩 접음
  function pose(faces, tree, t, stepwise, cap = {}) {
    const M = faces.map(() => null), kids = tree.order.slice(1);
    const seq = stepwise ? kids.slice().sort((a, b) => tree.depth[b] - tree.depth[a] || a - b) : null;
    for (const i of tree.order) {
      const p = tree.parent[i];
      if (p < 0) { M[i] = ID; continue; }
      let k = t;
      if (stepwise) k = Math.max(0, Math.min(1, t * kids.length - seq.indexOf(i)));
      const c = contact(faces[p], faces[i]);
      M[i] = mul(M[p], hinge(c.side, c.at, Math.min(k, cap[i] ?? 1) * Math.PI / 2));
    }
    return M.map((m) => m || ID);
  }
  const corners = (f) => [[f.x, f.y], [f.x + f.w, f.y], [f.x + f.w, f.y + f.h], [f.x, f.y + f.h]];
  const SIDE_ENDS = { t: [0, 1], r: [1, 2], b: [2, 3], l: [3, 0] };
  const OUT = { l: [-1, 0], r: [1, 0], t: [0, -1], b: [0, 1] };
  const sideLen = (f, s) => (s === 'l' || s === 'r' ? f.h : f.w);
  const near = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 1e-3;
  const key = (v) => v.map((n) => Math.round(n * 100) / 100 + 0).join(',');

  /*
   * 판정. 결과:
   *  ok, kind('cube'|'box'), dims, problems[{type,text,faces,edges}], pairs(마주 보는 면),
   *  edgeMate{'면:변' → '면:변'}, corner{'면:꼭짓점' → 모임 번호}
   */
  function check(faces) {
    const n = faces.length, nm = (i) => '면 ' + NAMES[i], problems = [];
    const tree = buildTree(faces);
    const res = { ok: false, tree, problems, pairs: [], edgeMate: {}, corner: {} };
    if (!n) { problems.push({ type: 'empty', text: '아직 면이 없어요.', faces: [], edges: [] }); return res; }
    if (tree.loose.length) {
      problems.push({ type: 'loose', at: tree.loose, text: `${tree.loose.map(nm).join(', ')}가 떨어져 있어요. 모든 면이 이어져야 접을 수 있어요.`, faces: tree.loose, edges: [] });
      return res;
    }
    const M = pose(faces, tree, 1), normal = M.map((m) => [m[2], m[5], m[8]].map(Math.round));
    const by = {};
    normal.forEach((v, i) => (by[key(v)] = by[key(v)] || []).push(i));
    const dup = Object.values(by).filter((l) => l.length > 1);
    if (n !== 6) {
      problems.push({ type: 'count', at: [n], text: `면이 ${n}개예요. 상자가 되려면 면이 6개 있어야 해요.`, faces: [], edges: [] });
    }
    for (const l of dup) {
      problems.push({ type: 'overlap', at: l, six: n === 6, text: `${l.map(nm).join('와 ')}가 같은 쪽으로 접혀서 겹쳐요.${n === 6 ? ' 그래서 다른 한쪽이 뚫려요.' : ''}`, faces: l, edges: [] });
    }
    // 맞닿아야 하는 변끼리 비교
    const at = {}; // 바깥 방향이 v 인 변: 면마다
    faces.forEach((f, i) => {
      at[i] = {};
      for (const s of SIDES) { const [u, v] = OUT[s], m = M[i]; at[i][key([m[0] * u + m[1] * v, m[3] * u + m[4] * v, m[6] * u + m[7] * v].map(Math.round))] = s; }
    });
    const ends = (i, s) => { const c = corners(faces[i]); return SIDE_ENDS[s].map((k) => apply(M[i], c[k][0], c[k][1], 0)); };
    if (!dup.length) {
      const bad = [];
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const si = at[i][key(normal[j])], sj = at[j][key(normal[i])];
        if (!si || !sj) continue;
        const a = faces[i], b = faces[j], la = sideLen(a, si), lb = sideLen(b, sj);
        const [p, q] = ends(i, si), [r, s] = ends(j, sj);
        const same = (near(p, r) && near(q, s)) || (near(p, s) && near(q, r));
        if (same) { res.edgeMate[i + ':' + si] = j + ':' + sj; res.edgeMate[j + ':' + sj] = i + ':' + si; }
        else bad.push({ i, j, si, sj, la, lb });
      }
      const diff = bad.filter((e) => Math.abs(e.la - e.lb) > EPS);
      for (const e of diff) problems.push({
        type: 'length', at: [e.i, e.j], len: [fmt(e.la), fmt(e.lb)], text: `${nm(e.i)}와 ${nm(e.j)}가 만나는 모서리의 길이가 달라요. (${fmt(e.la)}칸, ${fmt(e.lb)}칸)`,
        faces: [], edges: [e.i + ':' + e.si, e.j + ':' + e.sj] });
      if (!diff.length) for (const e of bad) problems.push({
        type: 'shift', at: [e.i, e.j], text: `${nm(e.i)}와 ${nm(e.j)}가 만나는 자리가 서로 어긋나요.`, faces: [], edges: [e.i + ':' + e.si, e.j + ':' + e.sj] });
    }
    if (n === 6 && !dup.length) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (key(normal[i]) === key(normal[j].map((v) => -v))) res.pairs.push([i, j]);
    res.ok = n === 6 && !problems.length && Object.keys(res.edgeMate).length === 24;
    if (res.ok) {
      const seen = [];
      faces.forEach((f, i) => corners(f).forEach((c, k) => {
        const p = apply(M[i], c[0], c[1], 0);
        let id = seen.findIndex((q) => near(p, q));
        if (id < 0) id = seen.push(p) - 1;
        res.corner[i + ':' + k] = id;
      }));
      const P = seen, d = [0, 1, 2].map((a) => Math.max(...P.map((p) => p[a])) - Math.min(...P.map((p) => p[a]))).map((v) => Math.round(v * 100) / 100);
      res.dims = d.sort((a, b) => b - a);
      res.kind = d[0] === d[2] ? 'cube' : 'box';
    }
    return res;
  }
  const fmt = (v) => String(Math.round(v * 10) / 10);

  // 왼쪽 위를 0 으로 맞춤
  function normalize(faces) {
    if (!faces.length) return [];
    const x = Math.min(...faces.map((f) => f.x)), y = Math.min(...faces.map((f) => f.y));
    return faces.map((f) => ({ x: f.x - x, y: f.y - y, w: f.w, h: f.h })).sort((a, b) => a.y - b.y || a.x - b.x);
  }
  const extent = (faces) => ({ w: Math.max(...faces.map((f) => f.x + f.w)) - Math.min(...faces.map((f) => f.x)), h: Math.max(...faces.map((f) => f.y + f.h)) - Math.min(...faces.map((f) => f.y)) });

  // 되는 전개도를 무작위로 만듦 (면을 하나씩 붙이고, 겹치지 않고 상자가 될 때까지 다시 함)
  function randomNet(a, b, c, rnd = Math.random) {
    const sizes = [[a, b], [a, c], [b, c]], pick = (l) => l[Math.floor(rnd() * l.length)];
    for (;;) {
      let s = pick(sizes); if (rnd() < 0.5) s = [s[1], s[0]];
      const faces = [{ x: 0, y: 0, w: s[0], h: s[1] }];
      for (let guard = 0; faces.length < 6 && guard < 60; guard++) {
        const p = pick(faces), side = pick(SIDES), third = [a, b, c].slice();
        for (const v of [p.w, p.h]) third.splice(third.indexOf(v), 1);
        const d = third[0];
        const f = side === 'r' ? { x: p.x + p.w, y: p.y, w: d, h: p.h } : side === 'l' ? { x: p.x - d, y: p.y, w: d, h: p.h }
          : side === 'b' ? { x: p.x, y: p.y + p.h, w: p.w, h: d } : { x: p.x, y: p.y - d, w: p.w, h: d };
        if (faces.some((q) => overlap2d(q, f))) continue;
        const next = faces.concat(f), r = check(next);
        if (r.problems.some((q) => q.type !== 'count')) continue;
        faces.push(f);
      }
      if (faces.length === 6 && check(faces).ok) return normalize(faces);
    }
  }
  // 안 되는 전개도: 되는 것에서 면 하나를 옮기거나 길이를 바꿈
  function randomWrong(a, b, c, rnd = Math.random) {
    for (;;) {
      const f = randomNet(a, b, c, rnd).map((q) => ({ ...q })), i = Math.floor(rnd() * 6), t = f[i];
      if (rnd() < 0.55) {
        const p = f[(i + 1 + Math.floor(rnd() * 5)) % 6], side = SIDES[Math.floor(rnd() * 4)];
        if (side === 'r') { t.x = p.x + p.w; t.y = p.y; } else if (side === 'l') { t.x = p.x - t.w; t.y = p.y; }
        else if (side === 'b') { t.x = p.x; t.y = p.y + p.h; } else { t.x = p.x; t.y = p.y - t.h; }
      } else { const k = rnd() < 0.5 ? 'w' : 'h'; t[k] = Math.max(1, t[k] + (rnd() < 0.5 ? 1 : -1)); }
      const r = check(f);
      if (r.ok || r.tree.loose.length || f.some((p, x) => f.some((q, y) => y > x && overlap2d(p, q)))) continue;
      return normalize(f);
    }
  }
  // 그림(글자) → 면 목록. 정육면체 예시용
  const fromText = (s) => s.split('/').flatMap((row, y) => [...row].flatMap((ch, x) => (ch === '#' ? [{ x, y, w: 1, h: 1 }] : [])));

  // 정육면체 전개도 11가지
  const CUBES = ['#.../####/#...', '#.../####/.#..', '#.../####/..#.', '#.../####/...#', '.#../####/.#..', '.#../####/..#.',
    '##../.###/.#..', '##../.###/..#.', '##../.###/...#', '##../.##./..##', '###../..###'];

  g.NetCore = { CUBES, NAMES, SIDES, SIDE_ENDS, contact, overlap2d, buildTree, pose, check, corners, apply, mul, ID, normalize, extent, randomNet, randomWrong, fromText, sideLen };
})(typeof window !== 'undefined' ? window : globalThis);

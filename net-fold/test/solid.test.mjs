/* 각기둥·원기둥 계산 시험: node net-fold/test/solid.test.mjs */
import assert from 'node:assert/strict';
await import('../js/core.js'); await import('../js/solid.js');
const { NetSolid: N, NetCore: C } = globalThis;
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const kinds = {}, whys = {}; let n = 0;
for (const name of Object.keys(N.BASES)) {
  const P = N.BASES[name]; assert(N.area(P) > 0, name + ' 꼭짓점 차례');
  for (let first = 0; first < P.length; first++) for (let top = 0; top < P.length; top++) for (let bot = 0; bot < P.length; bot++) { const r = N.check(N.strip(P, 4, { first, top, bot })); assert(r.ok, `${name} ${first}${top}${bot}`); n++; }
}
// 되는 것: 모든 변이 짝을 찾고, 꼭짓점이 밑면의 두 배, 부피가 밑면×높이와 같음
function volume(net) { const c = N.check(net), M = N.pose(net, c.tree, 1); let v = 0; net.faces.forEach((f, i) => { const p = f.p.map(([x, y]) => C.apply(M[i], x, y, 0)); for (let k = 1; k + 1 < p.length; k++) { const [a, b, d] = [p[0], p[k], p[k + 1]]; v += (a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6; } }); return Math.abs(v); }
for (let i = 1; i <= 600; i++) {
  const r = seeded(i * 7919), name = Object.keys(N.BASES)[i % 7], ok = N.randomPrism(r, true, name), c = N.check(ok);
  assert(c.ok, `되는 각기둥 ${i}`); assert(N.clean(ok.faces, ok.links), `겹침 ${i}`); assert(Math.abs(volume(ok) - N.area(N.BASES[name]) * ok.h) < 1e-3, `부피 ${i}`); assert.equal(Object.keys(c.edgeMate).length, ok.base * 6); kinds[c.base] = (kinds[c.base] || 0) + 1;
  const bad = N.randomPrism(r, false, name), b = N.check(bad); assert(!b.ok && b.problems.length, `안 되는 각기둥 ${i}`); assert(N.check(bad.fix).ok, '고친 것'); whys[b.problems[0].type] = (whys[b.problems[0].type] || 0) + 1;
  // 까닭을 지워도 접었을 때 닫히지 않아야 진짜 안 되는 전개도임
  assert(!N.check({ ...bad, why: null }).ok, `까닭 없이도 안 됨 ${i} ${b.problems[0].type}`);
  for (const p of b.problems) for (const e of p.edges) { const [f, k] = e.split(':').map(Number); assert(bad.faces[f].p[k], '변 번호 ' + e); }
  assert(N.valid(JSON.parse(JSON.stringify(ok))) && N.valid(JSON.parse(JSON.stringify(bad))));
}
for (let i = 1; i <= 200; i++) {
  const r = seeded(i * 104729), a = N.randomCyl(r, true), b = N.randomCyl(r, false); assert(N.check(a).ok); assert(!N.check(b).ok); assert(N.check(b.fix).ok); whys['원 ' + b.why[0].type] = (whys['원 ' + b.why[0].type] || 0) + 1;
  // 다 접으면 옆면 양 끝이 만나고, 원의 가운데가 옆면의 축에 옴
  const c = N.check(a), M = N.pose(a, c.tree, 1), [p0, p1, p2] = a.faces[0].p, L = C.apply(M[0], ...p0, 0), R = C.apply(M[35], ...p1, 0); assert(Math.hypot(L[0] - R[0], L[1] - R[1], L[2] - R[2]) < 1e-6, '옆면 끝');
  const c1 = C.apply(M[36], ...a.faces[1].c, 0), c2 = C.apply(M[37], ...a.faces[2].c, 0); assert(Math.hypot(c1[0] - c2[0], c1[2] - c2[2]) < 0.03 * a.rad + 1e-6, '두 원의 가운데'); assert(Math.abs(Math.abs(c1[1] - c2[1]) - a.h) < 1e-6, '높이');
}
assert.equal(N.valid({ kind: 'prism', faces: [{ p: [[0, null]] }], links: [] }), false); assert.equal(N.valid(null), false);
console.log(`통과: 늘어놓은 각기둥 ${n}가지, 무작위 되는 것·안 되는 것 600쌍, 원기둥 200쌍`, kinds, whys);

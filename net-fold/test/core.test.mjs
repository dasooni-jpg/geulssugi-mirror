// 접기 판정 시험:  node net-fold/test/core.test.mjs
import '../js/core.js';
import assert from 'node:assert';
const C = globalThis.NetCore;
// 1) 정사각형 6개를 이어 붙인 모양 35가지 가운데 정육면체가 되는 것은 꼭 11가지
const norm = (cs) => { const x = Math.min(...cs.map((c) => c[0])), y = Math.min(...cs.map((c) => c[1])); return cs.map((c) => [c[0] - x, c[1] - y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).join(';'); };
const canon = (cs) => { const all = []; let p = cs; for (let m = 0; m < 2; m++) { for (let r = 0; r < 4; r++) { p = p.map(([x, y]) => [-y, x]); all.push(norm(p)); } p = p.map(([x, y]) => [-x, y]); } return all.sort()[0]; };
let set = new Map([['0,0', [[0, 0]]]]);
for (let n = 2; n <= 6; n++) { const nx = new Map(); for (const cs of set.values()) for (const [x, y] of cs) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = [x + u, y + v]; if (cs.some((q) => q[0] === c[0] && q[1] === c[1])) continue; const s = [...cs, c]; nx.set(canon(s), s); } set = nx; }
const ok = [...set.values()].filter((cs) => C.check(cs.map(([x, y]) => ({ x, y, w: 1, h: 1 }))).ok);
assert.equal(set.size, 35); assert.equal(ok.length, 11);
console.log('정육면체: 35가지 중', ok.length, '가지만 됨');
const mine = new Set(C.CUBES.map((t) => canon(C.fromText(t).map((f) => [f.x, f.y]))));
assert.deepEqual([...mine].sort(), ok.map(canon).sort()); console.log('예시 11가지가 모두 서로 다르고 빠짐없음');
// 2) 무작위 직육면체: 되는 것 / 안 되는 것
const t0 = Date.now(), kinds = {};
for (let i = 0; i < 400; i++) {
  const [a, b, c] = [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 4));
  const r = C.check(C.randomNet(a, b, c)); assert(r.ok); assert.equal(r.pairs.length, 3); assert.deepEqual(r.dims, [a, b, c].sort((p, q) => q - p));
  assert.equal(new Set(Object.values(r.corner)).size, 8);
  const w = C.check(C.randomWrong(a, b, c)); assert(!w.ok && w.problems.length); kinds[w.problems[0].type] = (kinds[w.problems[0].type] || 0) + 1;
}
console.log('무작위 800개 통과', Date.now() - t0 + 'ms', kinds);
// 3) 면이 모자라거나 떨어진 경우
assert.equal(C.check([{ x: 0, y: 0, w: 1, h: 1 }]).problems[0].type, 'count');
assert.equal(C.check([{ x: 0, y: 0, w: 1, h: 1 }, { x: 3, y: 0, w: 1, h: 1 }]).problems[0].type, 'loose');
console.log('모두 통과');

// 덧붙인 유형 하나를 여러 번 뽑아 정답·풀이·글자를 살펴보는 공통 검사
import assert from 'node:assert/strict';
import { makeProblem } from '../bank/index.js';
import { plain, nums, pics, tileOf } from './oracle345.mjs';
export const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
const g0 = (a, b) => (b ? g0(b, a % b) : a);
export function check(t, kind, type, oracle, rounds, count, make = () => makeProblem(t.id, kind, type)) {
  const seen = new Set();
  for (let i = 0; i < rounds; i++) {
    const p = make(), s = plain(p.text), a = p.answer, ctx = `${s} → ${JSON.stringify(a)} / ${p.solution.map(plain).join(' / ')}`;
    seen.add(p.text);
    assert.equal(p.type, type); assert.equal(p.kind, kind);
    assert.doesNotMatch(JSON.stringify([p.text, p.solution, p.input]), /NaN|undefined|Infinity|null|\d\.\d{7,}/, ctx);
    assert.doesNotMatch(plain(p.solution.join(' ')), /− −|= −\d|(^|[ (])−\d/, `음수가 나옴: ${ctx}`);
    for (const x of [p.text, ...p.solution]) for (const m of plain(x).matchAll(/(?<![\d./&×÷+−(] ?|[×÷+−:] )(\d+(?:\.\d+)?) − (\d+(?:\.\d+)?)(?![\d./&]| [×÷])/g)) assert.ok(+m[1] >= +m[2], `작은 수에서 큰 수를 뺌: ${ctx}`);
    assert.equal((p.text.match(/_/g) || []).length, 0, ctx);
    if (p.input.type !== 'choice') assert.equal((p.text.match(/class="blank"/g) || []).length, 1, `답 칸이 하나여야 함: ${ctx}`);
    if (p.input.type === 'choice') {
      const L = p.input.options.map(o => (o.includes('class="pic"') ? JSON.stringify(tileOf(o)) : plain(o).trim())), w = oracle(s, p.text), want = typeof w === 'function' ? JSON.stringify(w(tileOf(pics(p.text)[0]))) : w;
      assert.equal(new Set(L).size, L.length, ctx); assert.equal(L[a.i], want, ctx); continue;
    }
    let want; try { want = oracle(s, p.text); } catch (e) { assert.fail(`${e.message} / ${ctx}`); }
    const got = p.input.type === 'num' ? a.v : a.n / a.d;
    assert.ok(near(got, want), `${ctx} / 다시 계산한 값 ${want}`);
    assert.ok(got > 0, ctx);
    if (a.d) assert.equal(g0(a.n, a.d), 1);
    else assert.ok(near(a.v * 1e4, Math.round(a.v * 1e4)), `자릿수가 너무 김: ${ctx}`);
    if (!count.has(t.id)) assert.ok(p.solution.some(x => nums(plain(x)).some(v => near(v, got))), `풀이에 답이 없음: ${ctx}`);
  }
  assert.ok(seen.size >= Math.min(8, rounds / 10), `문제 가짓수가 ${seen.size}개뿐임`);
  return seen.size;
}

// 추가 유형 316종 검사: 정답 다시 계산, 풀이 끝값, 글자 이상, 문제 가짓수
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, makeProblem, typeCount, MORE } from '../bank/index.js';
import { plain, nums, pics, tileOf } from './oracle345.mjs';
import { MO } from './oracle-more.mjs';

const ROUNDS = +process.env.ROUNDS || 200, topics = UNITS.flatMap(u => u.topics.map(t => ({ ...t, grade: u.grade })));
const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), g0 = (a, b) => (b ? g0(b, a % b) : a);

/* 풀이가 '무엇을 세는지'에서 끝나 답 숫자를 다시 쓰지 않는 유형 (정답지에는 답이 따로 적힘) */
const COUNT = new Set('g311bh g314ah g316ab g316ah g316bb g316bh g316ch g322bh g324bb g324cb g324ch g326bb g326bh g411bb g412ah g422ab g423ab g423bb g423bh g425ah g512bb g514dh g515ah g526cb c4u1b'.split(' '));

test('158주제마다 추가 유형이 기본 1개, 심화 1개 있음 (316종, 모두 790종)', () => {
  assert.deepEqual(Object.keys(MORE).sort(), topics.map(t => t.id).sort());
  assert.deepEqual(Object.keys(MO).sort(), topics.map(t => t.id).sort());
  const n = k => topics.reduce((s, t) => s + typeCount(t.id, k), 0);
  assert.deepEqual([n('basic'), n('hard'), n('bug')], [316, 316, 158]);
});

for (const t of topics) ['basic', 'hard'].forEach((kind, k) => test(`${t.id} ${t.name} · 추가 ${kind} 정답 다시 계산`, () => {
  const seen = new Set();
  for (let i = 0; i < ROUNDS; i++) {
    const p = makeProblem(t.id, kind, 1), s = plain(p.text), a = p.answer, ctx = `${s} → ${JSON.stringify(a)} / ${p.solution.map(plain).join(' / ')}`;
    seen.add(p.text);
    assert.equal(p.type, 1);
    assert.doesNotMatch(JSON.stringify([p.text, p.solution, p.input]), /NaN|undefined|Infinity|null|\d\.\d{7,}/, ctx);
    assert.doesNotMatch(plain(p.solution.join(' ')), /− −|= −\d|(^|[ (])−\d/, `음수가 나옴: ${ctx}`);
    assert.equal((p.text.match(/_/g) || []).length, 0, ctx);
    if (p.input.type === 'choice') {
      const L = p.input.options.map(o => JSON.stringify(tileOf(o))), want = JSON.stringify(MO[t.id][k](s)(tileOf(pics(p.text)[0])));
      assert.equal(new Set(L).size, 4, ctx); assert.equal(L[a.i], want, ctx); continue;
    }
    const want = MO[t.id][k](s, p.text), got = p.input.type === 'num' ? a.v : a.n / a.d;
    assert.ok(near(got, want), `${ctx} / 다시 계산한 값 ${want}`);
    assert.ok(got > 0 || t.id === 'g526c', ctx);
    if (a.d) { assert.equal(g0(a.n, a.d), 1); if (t.grade < 5) assert.match(p.text + p.solution, new RegExp(`class="d">${a.d}<|${a.d}조각`), `약분해야 하는 답: ${ctx}`); }
    else assert.ok(near(a.v * 1e4, Math.round(a.v * 1e4)), `자릿수가 너무 김: ${ctx}`);
    if (!COUNT.has(t.id + kind[0])) assert.ok(p.solution.some(x => nums(plain(x)).some(v => near(v, got))), `풀이에 답이 없음: ${ctx}`);
  }
  assert.ok(seen.size >= 6, `문제 가짓수가 ${seen.size}개뿐임`);
}));

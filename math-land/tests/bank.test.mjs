// 문제 은행 검사 — 정답을 출제 코드와 따로 만든 계산식(ORACLE)으로 다시 구해 견줌
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, KINDS, makeProblem, publicProblem, grade, ALL_FACTS } from '../src/bank/index.js';
import { O345, C345, PICBUG, plain, nums, pics, tileOf } from './oracle345.mjs';

const ROUNDS = Number(process.env.ROUNDS || 1000);
const topics = UNITS.flatMap(u => u.topics);

const NG = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 };
const ng = s => NG[s.match(/(.)각(?:기둥|뿔|형)/)[1]];
const gridOf = h => [...h.matchAll(/<tr>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td(?: class="e")?>(\d*)<\/td>/g)].map(c => +c[1] || 0));
/* 6학년은 쌓기나무 표를, 3~5학년은 문제 html 을 넘김 */
const arg = (id, h) => (O345[id] ? h : gridOf(h));
const sum = a => a.reduce((x, y) => x + y, 0);
const g0 = (a, b) => (b ? g0(b, a % b) : a);
const cols = g => g[0].map((_, c) => g.map(r => r[c]));
const maxSum = rows => sum(rows.map(r => Math.max(...r)));
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const P = 3.14;
/* 반올림: 정수로 바꿔 계산 */
const rnd = (a, b, p) => { const k = 10 ** p, A = Math.round(a * 10), B = Math.round(b * 10); return Math.floor((A * k * 2 + B) / (2 * B)) / k; };
const places = s => (/둘째 자리까지/.test(s) ? 2 : /첫째 자리까지/.test(s) ? 1 : 0);
/* a:b = c:d 에서 빈칸 구하기 */
const prop = s => { const m = s.match(/([\d.]+) : ([\d.]+)\s+=\s+(\S+)\s+:\s+(\S+)/), v = [m[1], m[2], m[3], m[4]].map(Number); return Number.isNaN(v[2]) ? v[0] * v[3] / v[1] : v[1] * v[2] / v[0]; };
/* 가장 간단한 비 x:□ */
const simple = s => { const n = nums(s), l = n[0], r = n[1]; const x = n[2]; assert.equal(g0(x, Math.round(r * x / l)), 1); return r * x / l; };

const div2 = s => { const n = nums(s); return n[0] / n[1]; };
const box = n => 2 * (n[0] * n[1] + n[1] * n[2] + n[0] * n[2]);
const O = {
  c1u1: { basic: div2, hard: s => (/어떤 수/.test(s) ? nums(s)[1] / nums(s)[0] : div2(s)), bug: div2 },
  c1u2: { basic: div2, hard: s => { const n = nums(s); return n[0] / n[1] / n[2]; }, bug: div2 },
  c1u3: { basic: div2, hard: s => nums(s)[0] / ng(s), bug: div2 },
  c1u4: { basic: div2, hard: s => { const n = nums(s); return n[0] / n[1] * n[2]; }, bug: div2 },
  c2u1: { basic: s => ng(s) * (/면은/.test(s) ? 1 : /모서리/.test(s) ? 3 : 2) + (/면은/.test(s) ? 2 : 0), hard: s => (/모서리가/.test(s) ? nums(s)[0] / 3 * 2 : (nums(s)[0] - 2) * 3), bug: s => ng(s) * 3 },
  c2u2: { basic: s => (/모서리/.test(s) ? 2 * ng(s) : ng(s) + 1), hard: s => (/모서리가/.test(s) ? nums(s)[0] / 2 + 1 : (nums(s)[0] - 1) * 2), bug: s => ng(s) + 1 },
  c2u3: { basic: s => { const n = nums(s); return n[0] * ng(s) * (/넓이/.test(s) ? n[1] : 1); }, hard: s => { const n = nums(s); return 2 * n[0] + n[1] * ng(s); }, bug: s => nums(s)[0] * nums(s)[1] * ng(s) },
  c3u1: { basic: div2, hard: s => { const n = nums(s); return 2 * (n[1] + n[0] / n[1]); }, bug: div2 },
  c3u2: { basic: div2, hard: s => { const n = nums(s); return n[0] / n[1] * n[2]; }, bug: div2 },
  c3u3: { basic: div2, hard: s => { const n = nums(s); return n[1] / n[0] * n[2]; }, bug: div2 },
  c3u4: { basic: s => rnd(nums(s)[0], nums(s)[1], places(s)), hard: s => rnd(nums(s)[0], nums(s)[1], places(s)), bug: s => rnd(nums(s)[0], nums(s)[1], places(s)) },
  c4u2: { basic: s => nums(s)[0] / nums(s)[1], hard: s => 1 - nums(s)[1] / nums(s)[0], bug: div2 },
  c4u3: { basic: s => { const n = nums(s); return /에 대한/.test(s) ? n[1] / n[0] * 100 : n[0] * n[1] / 100; }, hard: s => 100 - nums(s)[1] / nums(s)[0] * 100, bug: s => nums(s)[1] / nums(s)[0] * 100 },
  c4u4: { basic: s => { const n = nums(s); return /할인/.test(s) ? n[0] - n[0] * n[1] / 100 : /소금/.test(s) ? n[0] / (n[0] + n[1]) * 100 : n[0] * n[1] / 100; }, hard: s => nums(s)[1] / (1 - nums(s)[0] / 100), bug: s => nums(s)[0] * (1 - nums(s)[1] / 100) },
  c5u1: { basic: s => 100 - sum([...s.matchAll(/(\d+)%/g)].map(m => +m[1])), hard: s => { const p = Object.fromEntries([...s.matchAll(/(\S+)\s+(\d+)%/g)].map(m => [m[1], +m[2]])), m = s.match(/예요\. (\S+)의 비율은 (\S+)의/); return p[m[1]] / p[m[2]]; }, bug: s => { const n = nums(s); return n[1] / n[0] * n[2]; } },
  c5u2: { basic: s => nums(s)[0] * nums(s)[1] / 100, hard: s => nums(s)[1] / nums(s)[0] * 100, bug: s => nums(s)[0] * nums(s)[1] / 100 },
  c6u1: { basic: s => { const n = nums(s); return n[0] * n[1] * n[2]; }, hard: s => { const n = nums(s); return n[0] / n[1] / n[2]; }, bug: s => { const n = nums(s); return n[0] * n[1] * n[2]; } },
  c6u2: { basic: s => nums(s)[0] ** 3, hard: s => (/겉넓이/.test(s) ? Math.sqrt(nums(s)[0] / 6) ** 3 : Math.cbrt(nums(s)[0])), bug: s => nums(s)[0] ** 3 },
  c6u3: { basic: s => { const n = nums(s); return n.length === 1 ? 6 * n[0] ** 2 : box(n); }, hard: s => { const [S, a, b] = nums(s); return (S / 2 - a * b) / (a + b); }, bug: s => box(nums(s)) },
  c6u4: { basic: s => { const n = nums(s); return /가로/.test(s) ? n[0] * n[1] * n[2] : /m³ =.*cm³/.test(s) && !/^\d+ cm³/.test(s.trim()) ? n[0] * 1e6 : n[0] / 1e6; }, hard: s => { const n = nums(s); return n[0] * n[1] * n[2] / 100; }, bug: s => nums(s)[0] * 1e6 },
  d1u1: { basic: div2, hard: s => nums(s)[1] / nums(s)[0], bug: div2 },
  d1u2: { basic: div2, hard: s => nums(s)[1] / nums(s)[0], bug: div2 },
  d1u3: { basic: div2, hard: s => { const n = nums(s); return n[0] / n[1] * n[2]; }, bug: div2 },
  d1u4: { basic: div2, hard: s => { const n = nums(s); return n[0] / n[1] * n[2]; }, bug: div2 },
  d2u1: { basic: s => { const n = nums(s); return /층으로/.test(s) ? n[0] * n[1] * n[2] : n[1] + n[3] + n[5]; }, hard: s => { const n = nums(s); return n[0] * n[1] * n[2] - n[3]; }, bug: s => { const n = nums(s); return n[0] * n[1] * n[2]; } },
  d2u2: { basic: s => nums(s)[0] ** 3 - nums(s)[1], hard: s => { const n = nums(s); return Math.max(...n) ** 3 - n[0] * n[1] * n[2]; }, bug: s => nums(s)[0] ** 3 - nums(s)[1] },
  d2u3: { basic: (s, g) => { const m = s.match(/(\d)층에 있는/); return m ? g.flat().filter(h => h >= +m[1]).length : sum(g.flat()); }, hard: (s, g) => sum(g.flat().map(h => Math.max(0, h - 1))), bug: (s, g) => g.flat().filter(h => h >= 2).length },
  d2u4: { basic: (s, g) => { const f = cols(g).map(c => Math.max(...c)); return /가장 왼쪽 줄/.test(s) ? f[0] : /가장 오른쪽 줄/.test(s) ? f.at(-1) : /가운데 줄/.test(s) ? f[1] : /오른쪽 옆/.test(s) ? maxSum(g) : maxSum(cols(g)); }, hard: (s, g) => maxSum(g) + maxSum(cols(g)), bug: (s, g) => maxSum(cols(g)) },
  d3u1: { basic: div2, hard: s => { const n = nums(s); return n[0] / n[1] * n[2]; }, bug: div2 },
  d3u2: { basic: div2, hard: s => nums(s)[1] / nums(s)[0] / nums(s)[0], bug: div2 },
  d3u3: { basic: div2, hard: s => { const n = nums(s); return n[1] / n[0] * n[2]; }, bug: div2 },
  d3u4: { basic: s => { const [a, b] = nums(s); return /나머지/.test(s) ? a - b * Math.floor(a / b) : rnd(a, b, 1); }, hard: s => { const [a, b] = nums(s); return b - (a - b * Math.floor(a / b)); }, bug: s => { const [a, b] = nums(s); return a - b * Math.floor(a / b); } },
  d4u1: { basic: simple, hard: simple, bug: null },
  d4u2: { basic: s => (/외항/.test(s) ? nums(s)[0] * nums(s)[3] : prop(s)), hard: prop, bug: s => nums(s)[1] * nums(s)[2] / nums(s)[0] },
  d4u3: { basic: s => { const n = nums(s); return /연필/.test(s) ? n[1] / n[0] * n[2] : n[0] / n[1] * n[2]; }, hard: s => { const n = nums(s); return n[2] + n[2] / n[0] * n[1]; }, bug: s => { const n = nums(s); return n[1] / n[0] * n[2]; } },
  d4u4: { basic: s => { const n = nums(s); return n[0] / (n[1] + n[2]) * (/때 형/.test(s) ? n[1] : n[2]); }, hard: s => { const n = nums(s); return n[0] / 2 / (n[1] + n[2]) * n[1]; }, bug: s => { const n = nums(s); return n[0] / (n[1] + n[2]) * n[1]; } },
  d5u1: { basic: s => nums(s)[0] * P * (/반지름/.test(s) ? 2 : 1), hard: s => nums(s)[0] * 2 * P * nums(s)[1], bug: s => nums(s)[0] * 2 * P },
  d5u2: { basic: s => nums(s)[0] / P / (/반지름은/.test(s) ? 2 : 1), hard: s => (nums(s)[0] / P / 2) ** 2 * P, bug: s => nums(s)[0] / P / 2 },
  d5u3: { basic: s => (/반지름/.test(s) ? nums(s)[0] : nums(s)[0] / 2) ** 2 * P, hard: s => 2 * Math.sqrt(nums(s)[0] / P), bug: s => (nums(s)[0] / 2) ** 2 * P },
  d5u4: { basic: s => { const n = nums(s); return /반원/.test(s) ? n[0] ** 2 * P / 2 : (n[0] ** 2 - n[1] ** 2) * P; }, hard: s => { const a = nums(s)[0]; return a * a - (a / 2) ** 2 * P; }, bug: s => { const n = nums(s); return (n[0] ** 2 - n[1] ** 2) * P; } },
  d6u1: { basic: s => (/세로는\s+\?/.test(s) ? nums(s)[1] : nums(s)[0] * 2 * P), hard: s => { const n = nums(s); return /옆면의 가로가/.test(s) ? n[0] / P / 2 : 2 * (n[0] * 2 * P + n[1]); }, bug: s => nums(s)[0] * 2 * P },
  d6u2: { basic: s => nums(s)[0] * 2, hard: s => nums(s)[1] / 2 - 2 * nums(s)[0], bug: s => nums(s)[0] * 2 + nums(s)[1] },
  d6u3: { basic: s => nums(s)[0] * 2, hard: s => 2 * (nums(s)[0] + nums(s)[1]), bug: s => 2 * (nums(s)[0] + nums(s)[1]) },
  d6u4: { basic: s => (/^지름/.test(s) ? nums(s)[0] / 2 : nums(s)[0] * 2), hard: s => nums(s)[0] * 2 * P, bug: s => nums(s)[0] ** 2 * P },
};
for (const [id, [basic, hard, bug]] of Object.entries(O345)) O[id] = { basic, hard, bug };
/* 고르기 문제는 글로 정답을 확인함 */
function checkChoice(p, s) {
  const right = plain(p.input.options[p.answer.i]).trim();
  assert.equal(new Set(p.input.options).size, 4, '보기가 겹침');
  const f = ALL_FACTS.find(v => s.startsWith(`${v.name}에 대한 설명`));
  if (f) { assert.deepEqual(p.input.options.filter(o => f.yes.includes(o)), [right]); assert.equal(p.input.options.filter(o => f.no.includes(o)).length, 3); return; }
  if (C345[p.topic]) { assert.deepEqual(p.input.options.map((o, i, all) => (C345[p.topic](o, s, p.text, all) ? i : -1)).filter(i => i >= 0), [p.answer.i], p.text); return; }
  const n = nums(s);
  if (p.kind === 'hard') return assert.equal(right, `${n[1]} : ${n[0] - n[1]}`);
  const cnt = { 사과: n[0], 배: n[1] }, q = s.split('있어요. ')[1];
  let m = q.match(/^(사과|배) 수에 대한 (사과|배) 수의 비/), base, cmp;
  if (m) [base, cmp] = [m[1], m[2]];
  else if ((m = q.match(/^(사과|배) 수의 (사과|배) 수에 대한 비/))) [cmp, base] = [m[1], m[2]];
  else { m = q.match(/^(사과|배) 수와 (사과|배) 수의 비/); [cmp, base] = [m[1], m[2]]; }
  assert.equal(right, `${cnt[cmp]} : ${cnt[base]}`);
}

test('3~6학년 48단원 158주제 474종이 모두 있음', () => {
  const G = g => UNITS.filter(u => u.grade === g), T = (g, term) => G(g).filter(u => u.term === term);
  for (const g of [3, 4, 5, 6]) for (const term of [1, 2]) assert.deepEqual(T(g, term).map(u => u.no), [1, 2, 3, 4, 5, 6], `${g}-${term}`);
  assert.deepEqual([3, 4, 5, 6].map(g => G(g).flatMap(u => u.topics).length), [38, 37, 38, 45]);
  assert.deepEqual(T(6, 2).map(u => u.name), ['분수의 나눗셈', '공간과 입체', '소수의 나눗셈', '비례식과 비례배분', '원의 둘레와 넓이', '원기둥, 원뿔, 구']);
  assert.equal(new Set(UNITS.map(u => u.id)).size, 48);
  assert.equal(new Set(topics.map(t => t.id)).size, 158);
  let n = 0;
  for (const t of topics) for (const k of KINDS) if (makeProblem(t.id, k).text) n++;
  assert.equal(n, 474);
});

test('교육과정에 없는 원기둥 겉넓이·부피 문제가 없음', () => {
  for (const t of topics) for (const k of KINDS) for (let i = 0; i < 100; i++) assert.doesNotMatch(plain(makeProblem(t.id, k).text), /(원기둥|원뿔|구)의 (겉넓이|부피)/);
});

for (const t of topics) for (const kind of KINDS) test(`${t.id} ${t.name} · ${kind} 정답 다시 계산`, () => {
  const seen = new Set();
  for (let i = 0; i < ROUNDS; i++) {
    const p = makeProblem(t.id, kind), s = plain(p.text), a = p.answer, ctx = `${s} → ${JSON.stringify(a)}`;
    seen.add(p.text + (p.input.options || []).slice().sort());
    const all = JSON.stringify([p.text, p.solution, p.input]);
    assert.doesNotMatch(all, /NaN|undefined|Infinity|\d\.\d{7,}/, ctx);
    assert.ok(p.solution.length >= 1, ctx);
    if (p.input.type === 'choice') { checkChoice(p, s); continue; }
    if (kind === 'bug') {
      const T = p.truth, W = p.input.lines;
      assert.equal(T.length, W.length); assert.ok(T.length >= 3 && T.length <= 4);
      assert.equal(a.line, T.findIndex((x, j) => x !== W[j]), ctx);
      assert.ok(a.line >= 0, ctx);
      if (PICBUG[t.id]) { const want = JSON.stringify(PICBUG[t.id](tileOf(pics(p.text)[0]))); assert.equal(JSON.stringify(tileOf(T.at(-1))), want); assert.notEqual(JSON.stringify(tileOf(W.at(-1))), want); continue; }
      assert.notEqual(plain(T.at(-1)), plain(W.at(-1)), `틀린 풀이인데 끝값이 같음: ${ctx}`);
      assert.equal(new Set(p.input.reasons).size, 3);
      if (t.id === 'c4u1') { const n = nums(s); assert.match(T.at(-1), new RegExp(`${n[1]} : ${n[0] - n[1]}$`)); continue; }
      if (t.id === 'd4u1') { const n = nums(s), k = g0(n[0], n[1]); assert.equal(T.at(-1), `${n[0] / k} : ${n[1] / k}`); continue; }
      const want = O[t.id].bug(s, arg(t.id, p.text)), got = nums(plain(T.at(-1)).replace(/^\s*전체를.*$/, ''));
      assert.ok(near(got.at(-1), want), `${ctx} / 다시 계산한 값 ${want}, 풀이 끝값 ${got.at(-1)}`);
      assert.ok(near(p.final, want), ctx);
      continue;
    }
    const want = O[t.id][kind](s, arg(t.id, p.text)), got = p.input.type === 'num' ? a.v : a.n / a.d;
    assert.ok(near(got, want), `${ctx} / 다시 계산한 값 ${want}`);
    assert.ok(got > 0, ctx);
    if (a.d) assert.equal(g0(a.n, a.d), 1);
    // 학생이 적을 수 있는 자릿수인지 (소수 넷째 자리까지)
    else assert.ok(near(a.v * 1e4, Math.round(a.v * 1e4)), `자릿수가 너무 김: ${ctx}`);
  }
  assert.ok(seen.size >= 4, `문제 가짓수가 ${seen.size}개뿐임`);
});

test('채점: 여러 가지로 적은 답', () => {
  const n = v => ({ input: { type: 'num' }, answer: { v } }), f = { input: { type: 'frac' }, answer: { n: 1, d: 2 } };
  const is = (p, r, want) => assert.equal(grade(p, r), want, JSON.stringify(r));
  is(n(.5), { v: '.5' }, 'right'); is(n(1200), { v: '1,200' }, 'right'); is(n(3), { v: '３' }, 'right'); is(n(2.5), { v: ' 2.50 ' }, 'right'); is(n(3), { v: '3.' }, 'right');
  is(n(3), { v: '4' }, 'wrong'); is(n(3), { v: '' }, 'invalid'); is(n(3), { v: '삼' }, 'invalid'); is(n(3), { v: '1.2.3' }, 'invalid'); is(n(3), null, 'invalid'); is(n(3), { v: '1e1' }, 'invalid');
  is(f, { n: '1', d: '2' }, 'right'); is(f, { n: '2', d: '4' }, 'right'); is(f, { n: '1', d: '3' }, 'wrong'); is(f, { n: '1', d: '0' }, 'invalid'); is(f, { n: '1', d: '' }, 'invalid');
  const b = makeProblem('c1u1', 'bug'), o = makeProblem('c4u1', 'basic');
  is(b, b.answer, 'right'); is(b, { ...b.answer, line: 0 }, 'wrong'); is(b, { line: b.answer.line, reason: (b.answer.reason + 1) % 3 }, 'wrong'); is(b, { line: 1 }, 'invalid');
  is(o, o.answer, 'right'); is(o, {}, 'invalid');
});

test('학생에게 보내는 문제에 정답·풀이가 없음', () => {
  for (const t of topics) for (const k of KINDS) {
    const p = makeProblem(t.id, k), q = publicProblem(p);
    assert.deepEqual(Object.keys(q).sort(), ['input', 'kind', 'text', 'topic', 'topicName']);
    assert.ok(Object.keys(q.input).every(x => ['type', 'options', 'lines', 'reasons'].includes(x)));
  }
});

test('4학년 계산식 규칙 문제에 답이 음수인 뺄셈이 없음', () => {
  for (let i = 0; i < 3000; i++) {
    const s = plain(makeProblem('g416a', 'basic').text), m = s.match(/(\d+) − (\d+) =/);
    if (m) assert.ok(+m[1] > +m[2], s);
  }
});

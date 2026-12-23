// 최고 난도 158종 검사
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, typeCount, TOP } from '../bank/index.js';
import { check } from './check.mjs';
import { TO } from './oracle-top.mjs';
const ROUNDS = +process.env.ROUNDS || 200, topics = UNITS.flatMap(u => u.topics);
/* 풀이가 다른 표현으로 끝나 답 숫자를 그대로 쓰지 않는 유형 */
const COUNT = new Set([]);
test('158주제마다 최고 난도가 있음', () => {
  assert.deepEqual(Object.keys(TOP).sort(), topics.map(t => t.id).sort());
  assert.deepEqual(Object.keys(TO).sort(), topics.map(t => t.id).sort());
  assert.ok(topics.every(t => typeCount(t.id, 'top') >= 1));
});
for (const t of topics) test(`${t.id} ${t.name} · 최고 난도 정답 다시 계산`, () => { check(t, 'top', 0, TO[t.id], ROUNDS, COUNT); });

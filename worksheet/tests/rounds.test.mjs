// 추가 회차(bank/r*.js) 검사: 정답 다시 계산, 풀이 끝값, 글자 이상, 문제 가짓수
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS, typeCount, ADD } from '../bank/index.js';
import { check } from './check.mjs';
import { O3A } from './o3a.mjs';
import { O3B } from './o3b.mjs';
import { O3C } from './o3c.mjs';
import { O3D } from './o3d.mjs';
import { O4A } from './o4a.mjs';
import { O4B } from './o4b.mjs';
import { O4C } from './o4c.mjs';
import { O4D } from './o4d.mjs';
import { O5A } from './o5a.mjs';
import { O5B } from './o5b.mjs';
import { O5C } from './o5c.mjs';
import { O5D } from './o5d.mjs';
import { O6A } from './o6a.mjs';
import { O6B } from './o6b.mjs';
import { O6C } from './o6c.mjs';
import { O6D } from './o6d.mjs';
const ORACLE = [{ ...O3A, ...O3B, ...O3C, ...O3D }, { ...O4A, ...O4B, ...O4C, ...O4D }, { ...O5A, ...O5B, ...O5C, ...O5D }, { ...O6A, ...O6B, ...O6C, ...O6D }];
const ROUNDS = +process.env.ROUNDS || 100, topics = UNITS.flatMap(u => u.topics), ids = topics.map(t => t.id).sort(), KIND = ['basic', 'hard', 'top'], FROM = [2, 2, 1];
test('회차마다 158주제에 기본·심화·최고 난도가 하나씩 있음', () => {
  assert.equal(ORACLE.length, ADD.length);
  [...ADD, ...ORACLE].forEach(r => { assert.deepEqual(Object.keys(r).sort(), ids); assert.ok(Object.values(r).every(v => v.length === 3)); });
  assert.ok(topics.every(t => KIND.every((k, i) => typeCount(t.id, k) === FROM[i] + ADD.length)));
});
ADD.forEach((_, r) => topics.forEach(t => test(`${r + 3}차 ${t.id} ${t.name}`, () => KIND.forEach((k, i) => check(t, k, FROM[i] + r, ORACLE[r][t.id][i], ROUNDS, new Set())))));

// 추가 유형에서 쓰는 도구. N: 수 답, Q: 분수 답. 글의 _ 자리가 답 칸이 됨
import { num, red, val, mx, bl, IMP, r6 } from './util.js';
export { ri, pick, shuffle, until, some, gcd, bl, choice, r6 } from './util.js';
export const N = (text, v, ...sol) => num(text.replace('_', bl), v, ...sol);
export const Q = (text, n, d, ...sol) => {
  const [a, b] = red(n, d);
  if (b === 1) return N(text, a, ...sol);
  return { text: text.replace('_', bl) + (a > b ? ` ${IMP}` : ''), input: { type: 'frac' }, answer: { n: a, d: b }, solution: sol };
};
/* 기약분수. 1보다 크면 대분수로 씀 */
export const mix = (n, d) => { const [a, b] = red(n, d), w = Math.floor(a / b); return a > b && b > 1 ? mx(w, a % b, b) : val(a, b); };
export const D = v => String(r6(v));
export const digits = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
export const DIG = { 3: '삼', 4: '사', 5: '오', 6: '육', 7: '칠', 8: '팔', 9: '구', 10: '십' };
export const sum = a => a.reduce((x, y) => x + y, 0);
export const lcm = (a, b) => { let x = a, y = b; while (y) [x, y] = [y, x % y]; return a / x * b; };
/* 숫자 뒤 이에요/예요 */
export const Y = n => `${n}${'013678'.includes(String(n).slice(-1)) ? '이에요' : '예요'}`;
/* 분수 뒤 조사는 분자를 읽은 끝소리로 고름 */
export const J = (n, a, b) => ('013678'.includes(String(n).slice(-1)) ? a : b);
export const rg = (a, b, f) => digits(a, b).filter(f);
export const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])));
export const uniq = a => [...new Set(a)];
/* 조건에 맞는 값이 나올 때까지 뽑아 문제를 만듦 */
export const T = (gen, ok, f) => () => { for (;;) { const v = gen(); if (ok(...v)) return f(...v); } };

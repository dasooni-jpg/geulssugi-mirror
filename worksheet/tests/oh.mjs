// 추가 회차 검산이 함께 쓰는 도구
import { nums } from './oracle345.mjs';
export const sum = a => a.reduce((x, y) => x + y, 0), R = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
export const P = 3.14, E = 1e-7, eq = (a, b) => Math.abs(a - b) < E, V = f => s => f(...nums(s)), g0 = (a, b) => (b ? g0(b, a % b) : a), l0 = (a, b) => a / g0(a, b) * b;
export const max = a => Math.max(...a), min = a => Math.min(...a), digitsum = x => sum(String(x).replace(/\D/g, '').split('').map(Number));
export const one = L => { const u = [...new Set(L)]; if (u.length !== 1) throw new Error('답이 하나가 아님: ' + u.slice(0, 9)); return u[0]; };
export const solve = (a, b, f, g = x => x) => one(R(a, b).filter(x => f(x)).map(x => g(x)));
export const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])));
export const make = (d, n) => [...new Set(perms(d).map(p => +p.slice(0, n).join('')))].filter(x => x >= 10 ** (n - 1)).sort((a, b) => a - b);
export const fracs = s => [...s.matchAll(/(\d+)\/(\d+)/g)].map(m => [+m[1], +m[2]]), cards = s => nums(s.split(/ 중에서|[을를] 한 번씩/)[0]);
export const calc = e => Function(`return ${e.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')}`)();
const NG = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 };
export const ngs = s => [...s.matchAll(/([삼사오육칠팔구십])각/g)].map(m => NG[m[1]]), divs = n => R(1, n).filter(x => n % x === 0);
/* 글의 띄어 쓴 분수·대분수를 차례로 값으로 */
export const vals = s => [...s.matchAll(/(\d+)&(\d+)\/(\d+)|(\d+)\/(\d+)|\d+(?:\.\d+)?/g)].map(m => (m[1] ? +m[1] + m[2] / m[3] : m[4] ? m[4] / m[5] : +m[0]));

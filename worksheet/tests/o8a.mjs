// 8차 추가분 3학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, picto } from './oracle345.mjs';
import { R, sum, V, max, min, one, solve, perms, fracs, cards, digitsum, vals } from './oh.mjs';
const G = h => picto(pics(h)[0]), P = h => Object.values(G(h)), nm = (s, h, i = 0) => G(h)[[...s.matchAll(/‘(.+?)’/g)][i][1]], cnt = (a, b, f) => R(a, b).filter(f).length, F = Math.floor, near = (a, b) => Math.abs(a - b) < 1e-9;
const u = [...'1'].length, ml = (s, i = 0) => { const v = [...s.matchAll(/(\d+) (?:L|kg)(?: (\d+) (?:mL|g))?|(\d+) (?:mL|g)/g)].map(m => (m[3] ? +m[3] : 1000 * m[1] + +(m[2] || 0))); return i === null ? v : v[i]; };
const cm = s => [...s.matchAll(/(\d+) cm(?: (\d+) mm)?/g)].map(m => 10 * m[1] + +(m[2] || 0)), rev = n => +String(n).split('').reverse().join('');
export const O8A = {
  g311a: [V((a, b, c) => a + b - c), V((a, b, c) => a + b - c), s => { const d = cards(s); return max(perms(d).map(p => 100 * (p[0] + p[3]) + 10 * (p[1] + p[4]) + p[2] + p[5])); }],
  g311b: [V((_, a, _2, b, _3, c, n) => 100 * a + 10 * b + c - n), V((a, b, c) => solve(1, 999, x => x + a === b, x => x - c)), V((a, b, c, d) => cnt(100, 999, x => x - a > b && x + c < d))],
  g311c: [V((a, b, c) => a + b + c), V((a, b, c) => a - b + (a - c)), V((t, b, c) => solve(1, 999, x => x - b === t - x + c))],
  g312a: [V((a, b) => a + b * 3), V((n, k) => sum(R(1, n - 1)) - k), s => { const k = +s.match(/직선을 (\d+)개 더/)[1]; return sum(R(1, k)); }],
  g312b: [V((a, b) => a * 4 - b), V(t => solve(1, 99, n => 3 * n === t, n => 2 * n)), s => { const n = +s.match(/선 (\d+)개/)[1], k = +s.match(/직각삼각형 (\d+)개/)[1]; let c = 0; for (const i of R(0, n)) for (const j of R(i + 1, n + 1)) c += 4; return c + k; }],
  g312c: [V(a => a + a), V((a, b) => 2 * (a - b) + 2 * b), V((n, t) => solve(1, 99, x => 2 * n * x + 2 * x === t))],
  g313a: [V((a, n) => a / n), V((a, b, c) => a / b - c), V((a, n, d) => a * n / (a - d))],
  g313b: [V((a, b, c) => c / b), V((a, b, c) => b / c * a), V((p, d, k) => solve(1, 9, x => x > d && x * (x - d) === p && x - d < 10, x => x * k))],
  g313c: [V((a, b, c, d, e, f) => max([a / b, c / d, e / f])), V((a, _, p, q) => sum(R(1, 99).filter(x => x % a === 0 && x / a > p && x / a < q))), V((a, b, _, _2, s) => solve(1, 99, n => n % a === 0 && n % b === 0 && n / a + n / b === s))],
  g314a: [V((a, k, c) => a * k - c), V((a, k, m) => R(1, 99).find(x => a * k < x * m)), V((a, k, b, m) => solve(1, 99, x => a * k - x === b * m + x))],
  g314b: [V((a, k) => F(a * k / 10) % 10), V((a, k, b, c) => a * k - c * k), V((a, b, t, c) => solve(10, 99, n => n * a + n * b === t, n => n * c))],
  g314c: [V((a, k, b) => a * k - b), V((t, a, k, b, m) => t - a * k - b * m), V((a, b) => a * a - (a - 2) * (a - 2) + b * b - (b - 2) * (b - 2))],
  g315a: [s => sum(cm(s)), V((b, a, k) => b * 10 - a * k), V((_, a, _2, b, m, k) => a * m + (a + b) * k)],
  g315b: [V((k, n) => k * 60 + n), V((m, s, b) => 60 * m + s - b), V((a, b, m) => 60 * m / a * b)],
  g315c: [V((h, m) => h * 60 + m), V((a, b, c, d, e) => 60 * c + d - 60 * a - b - e), V((p, q, h, m) => (m + R(1, 999).find(x => x % p === 0 && x % q === 0)) % 60)],
  g316a: [V((n, d) => n - d), s => { const [[, n], [k]] = fracs(s), a = +s.match(/(\d+) cm예요/)[1]; return a * k; }, s => { const [[a, n]] = fracs(s), b = +s.match(/민지보다 (\d+)조각/)[1]; return n - a - (a + b) - a; }],
  g316b: [s => { const a = fracs(s)[0][1]; return R(1, 99).find(x => 1 / x < 1 / a); }, s => fracs(s).map(f => f[1]).sort((a, b) => a - b)[2], s => { const d = cards(s), L = d.flatMap((a, i) => d.filter((_, j) => j !== i).map(b => 10 * a + b)); return L.sort((a, b) => a - b)[2]; }],
  g316c: [V((a, b) => (a + b) / 10), s => { const a = fracs(s)[0][0] / 10, v = nums(s.replace(/\d+\/\d+/g, '')); return [a, v[0], v[2] / 10].sort((x, y) => x - y)[1]; }, V((_, a, b, c) => Math.round(a + b * 10 - c * 10) / 10)],
  g321a: [V((a, k, b) => a * k - b), V((_, a, k) => R(1, 999).filter(x => x * 100 < a * k).at(-1)), V((a, k) => (a * k - a) * 2)],
  g321b: [V((a, b, c, d) => max([a * b, c * d])), V((a, b, c) => solve(1, 999, x => x * a === b * c)), V((s, p) => max(R(10, 99).filter(x => x * (s - x) === p && s - x > 9)))],
  g321c: [V((k, a) => k * a), V((a, n, b) => a + (a - b) * (n - 1)), V((a, b, n, t) => solve(0, 99, k => a * (n - k) + b * k === t))],
  g322a: [V((a, k, b) => a / k + b), V((a, k, b, m) => a / k - b / m), s => { const t = +s.match(/합이 (\d+)/)[1], k = +s.match(/(\d)배/)[1], o = s.includes('홀수') ? 1 : 0; return solve(1, 99, x => x % 2 === o && 3 * x + 6 === t, x => k * (x + 4)); }],
  g322b: [V((a, k) => a % k), V((a, b, q, r) => solve(1, 999, x => x % b === r && (x - r) / b === q, x => x % a)), V((a, r, b, t) => solve(2, 9, k => a % k === r && b % k === t))],
  g322c: [V((a, k, c) => a / k - c), V((k, d, m) => d / k * m), s => { const [, bc, k] = s.match(/□(\d\d)[을를] (\d)/); return sum(R(1, 9).filter(d => { const q = F((100 * d + +bc) / k); return q > 9 && q < 100; })); }],
  g323a: [V((a, b) => a / 2 + b / 2), V((a, n) => a / n / 2), V((n, s) => solve(1, 99, r => n * r + r === s))],
  g323b: [s => cm(s)[0] * 2, V((d, b) => (d / 2 + b) * 2), V((a, b, s) => solve(1, 99, r => 2 * (r + a * r + a * b * r) === s))],
  g323c: [V(d => d / 2), V((r, m, n) => 2 * (2 * r * m + 2 * r * n)), s => { const k = +s.match(/(\d)배/)[1], t = +s.match(/합은 (\d+)/)[1]; return solve(1, 99, r => 2 * (k * r + r) + 2 * r === t, r => k * r); }],
  g324a: [s => { const [a, x, b] = vals(s); return a * x + b; }, s => { const [a, x, r] = vals(s); return Math.round(a * x) / r; }, s => { const [x, y, t] = vals(s); return solve(1, 999, n => near(n * x + n * y, t)); }],
  g324b: [V(n => max(R(1, 99).filter(x => x < n))), s => sum(fracs(s).map(([a, n]) => F(a / n))), V(a => cnt(2, a, x => a % x === 0))],
  g324c: [s => { const [[a, n]] = fracs(s); return cnt(n, 999, x => x < a); }, s => { const n = fracs(s)[0][1], v = vals(s).slice(0, 3).map(x => Math.round(x * n)); return v.sort((a, b) => a - b)[1]; }, s => { const v = vals(s), n = v[0]; return cnt(1, 999, x => x % n && x > n && x / n > v[1] + 1e-9 && x / n < v[2] - 1e-9); }],
  g324d: [V((a, c) => (Math.round(a * 10) + c) / 10), V((a, b) => sum(R(1, 99).filter(x => x > a && x < b))), V((_, k, s) => solve(11, 99, n => F(n / 10) + n % 10 === s && n % 10 && n - rev(n) === k, n => n / 10))],
  g325a: [s => { const v = ml(s, null); return v[0] - v[1]; }, s => { const v = ml(s, null); return v[0] % v[1]; }, s => { const v = ml(s, null); return v[2] / (v[0] + v[1]); }],
  g325b: [s => { const v = ml(s, null); return v[0] - v[1]; }, s => { const v = ml(s, null); return v[1] - v[0]; }, s => { const y = ml(s), k = +s.match(/(\d+)배/)[1]; return solve(1, 200, x => (x * 50 + y / k) === y, x => x * 100); }],
  g325c: [V((a, k) => a * 1000 * k), s => { const v = ml(s, null); return v[0] / v[1]; }, s => { const k = +s.match(/사과 (\d)개의 무게보다/)[1], v = ml(s, null); return solve(1, 999, x => 2 * (k * 10 * x + v[0]) + 10 * x === v[1], x => 10 * x); }],
  g325d: [s => { const v = ml(s, null); return (v[0] + v[1]) % 1000; }, s => { const v = ml(s, null), k = +s.match(/통조림 (\d)개/)[1]; return v[0] * k + v[1]; }, s => { const [A, B] = ml(s, null), a = (2 * B - A) / 3, b = A - B + a; return a + b; }],
  g326a: [(s, h) => nm(s, h) % 10, (s, h) => F(sum(P(h)) / 10), (s, h) => { const v = P(h), m = max(v); return sum(v.map(x => m - x)); }],
  g326b: [V((_, k, t) => t / k), V((_, a, _2, b, _3, c, d) => digitsum(100 * a + 10 * b + c - d)), V((t, _, a, _2, b) => solve(1, 999, x => 10 * a + b + 2 * x + x === t, digitsum))],
  g326c: [(s, h) => nm(s, h, 0) + nm(s, h, 1) + nm(s, h, 2), (s, h) => sum(P(h)) - min(P(h)), (s, h) => { const a = nm(s, h, 0), b = nm(s, h, 1), [p, q] = [...s.matchAll(/중 (\d)명은/g)].map(m => +m[1]); return a + 2 * q - 2 * p - b; }],
};
void one; void near; void u;

// 9차 추가분 3학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, picto } from './oracle345.mjs';
import { R, sum, V, max, min, one, solve, perms, fracs, cards, digitsum, vals } from './oh.mjs';
const G = h => picto(pics(h)[0]), P = h => Object.values(G(h)), nm = (s, h, i = 0) => G(h)[[...s.matchAll(/‘(.+?)’/g)][i][1]], cnt = (a, b, f) => R(a, b).filter(f).length, F = Math.floor, near = (a, b) => Math.abs(a - b) < 1e-9;
const u = [...'1'].length, ml = (s, i = 0) => { const v = [...s.matchAll(/(\d+) (?:L|kg)(?: (\d+) (?:mL|g))?|(\d+) (?:mL|g)/g)].map(m => (m[3] ? +m[3] : 1000 * m[1] + +(m[2] || 0))); return i === null ? v : v[i]; };
const cm = s => [...s.matchAll(/(\d+) cm(?: (\d+) mm)?/g)].map(m => 10 * m[1] + +(m[2] || 0)), rev = n => +String(n).split('').reverse().join('');
export const O9A = {
  g311a: [V((a, b, c) => a + b + c), V((a, b, c) => solve(1, 999, x => x - a === b, x => x + c)), V((x, y, t) => solve(1, 999, b => x - b + b + (y - b) === t))],
  g311b: [V((k, a) => k - a), V((a, b, c, d) => a - b - (c - d)), V((a, b, k) => max(R(100, 999).filter(x => F(x / 100) === a)) - min(R(100, 999).filter(x => F(x / 100) === b)) - k)],
  g311c: [V((a, b) => a - b), V((a, b, t) => t - (a + (a - b))), V((n, a, b, d) => solve(0, n, x => a - x + (b - x) + x + d === n))],
  g312a: [V((k, a, b) => k * a + b), V((a, b) => sum(R(1, a - 1)) + sum(R(1, b - 1))), V((n, k, l) => cnt(1, n, i => i + l / k <= n))],
  g312b: [V((p, a, q, b) => p * a + q * b), V((k, h, c) => 60 * h / 15 * k + c), V((n, m) => solve(0, n, x => 2 * x === m, x => x + 4 * (n - x)))],
  g312c: [V((a, b, k) => (2 * a + 2 * b) * k), V((p, d) => solve(1, 99, b => 2 * b + 2 * (b + d) === p)), V((a, b) => min([2 * (2 * a + b), 2 * (a + 2 * b)]))],
  g313a: [V((n, k) => n / k), V((n, k, m) => n / k / m), V((a, b, c, d, e) => (a * b + c) / (a - d))],
  g313b: [V((n, b) => n / b + b), V((a, c, t) => solve(1, 99, x => x / a + c === t)), V((a, s) => solve(10, 99, n => n % a === 0 && n / a < 10 && digitsum(n) === s))],
  g313c: [V((a, b, c, d) => a / b * (c / d)), V((a, n, b) => n / b * a), V((a, x, b, y, t) => x / a * t + y / b * t)],
  g314a: [V((a, k) => sum(R(1, k).map(() => a))), V((a, k, c) => a * k - c), V((k, t, _, c) => solve(10, 99, x => x * k === t, x => rev(x) * k + c))],
  g314b: [V((a, k, h) => a * k - h), V((c, a, k) => a * k + c), V((s, p) => solve(10, 99, x => s - x > 0 && s - x < 10 && x * (s - x) === p))],
  g314c: [V((a, k) => a * k), V((a, k, c) => (a + a + a + a) * k + c), V((a, k, c, d, e) => (a * k + c) * d - e)],
  g315a: [s => cm(s)[0] - cm(s)[1], V((a, w, k) => 1000 * w - a * k), V((x, y, c) => 2 * (10 * x + y) + 2 * (10 * x + y - c))],
  g315b: [V((m, s, b) => 60 * m + s - b), V((a, m) => cnt(1, 60 * m, t => t % a === 0)), V((a, b, v, n, d) => { let t = 0; for (const i of R(1, n)) t += (i > 1 ? d : 0) + v / b * a; return t; })],
  g315c: [V((a, h) => a - 60 * h), V((a, b, c, d) => 60 * a + b - 60 * c - d), V((a, h, m, h2, m2) => 60 * h2 + m2 - (60 * h + m + a))],
  g316a: [V((n, a) => n - a), s => { const [[a], [b]] = fracs(s); return a - b; }, s => { const [[a, n]] = fracs(s), l = +s.match(/(\d+) cm예요/)[1], m = +s.match(/똑같이 (\d+)도막으로 나누면/)[1]; return Math.round(l * n / a) / m; }],
  g316b: [s => { const a = fracs(s)[0][1]; return max(R(1, 99).filter(x => 1 / x > 1 / a)); }, s => { const f = [...s.matchAll(/(\d+)\/(\d+)/g)].map(m => +m[1]); return sum(R(f[0] + 1, f[1] - 1).filter(x => x % 2)); }, V((d, n) => cnt(1, 99, a => a + d < n))],
  g316c: [V((n, a, b) => (a + b) / n), s => { const v = vals(s); return v.slice(0, 4).filter(x => x > v[4] + 1e-9).length; }, V((_, b, _2, c, d) => solve(1, 9, x => x + b - c === Math.round(d * 10), x => x / 10))],
  g321a: [V((a, k, b, m) => min([a * k, b * m])), V((k, t) => solve(1, 999, x => x + k === t, x => x * k)), s => min(perms(cards(s)).map(p => (100 * p[0] + 10 * p[1] + p[2]) * p[3]))],
  g321b: [V((a, b, c) => a * b - c), V((a, b, c, d) => a * b - c * d), V((a, _, t) => solve(10, 99, x => x * rev(a) === t, x => x * a))],
  g321c: [V((a, b) => a * b), V((b, a, c) => a * b - c), V((a, n, k, c) => k * (n * a) + c)],
  g322a: [V((n, k) => n / k), V((a, q, b) => a * q / b), V((k, p) => solve(1, 99, b => 2 * (k * b + b) === p, b => k * b))],
  g322b: [V((w, n, q) => n - w * q), V((n, a) => n % a * 10), V((a, r) => { const L = R(10, 99).filter(x => x % a === r); return max(L) - min(L); })],
  g322c: [V((n, a) => F(n / a) + n % a), V((a, n) => max(R(1, 999).filter(x => x * a < n))), V((a, t, b, c) => t / a * b + c)],
  g323a: [V((r, d) => r + r - d), V((k, t) => solve(1, 99, r => 2 * r + 2 * r * k === t)), V((n, l) => solve(1, 99, r => r * (n - 1) + 2 * r === l, r => 2 * r))],
  g323b: [V((d, c) => d / 2 - c), V((r, k) => 2 * r * k - 2 * r), V((k, t, c) => solve(1, 99, r => 2 * r * k === t, r => r + c))],
  g323c: [V(p => p / 4 / 2), V((n, p) => solve(1, 99, d => 2 * (n * d + d) === p)), V((t, e) => solve(1, 99, b => b + b + e === t, b => 2 * (b + e)))],
  g324a: [s => { const [a, x, b, y] = vals(s); return Math.round(a * x + b * y); }, s => { const [a, x] = vals(s), m = Math.round(a * x); return m - (a - m); }, s => { const [x, y, r] = vals(s); return solve(1, 999, n => near(n - n * x - n * y, r)); }],
  g324b: [V(a => R(1, 99).find(n => n > a)), s => { const v = vals(s), n = Math.round(1 / v[1]); return Math.round(v[0] * n) - v[2]; }, V((s, d) => solve(1, 99, n => n + n + d === s, n => (n + d) % n))],
  g324c: [s => F(max(vals(s).slice(0, 3)) + 1e-9), s => { const v = vals(s), x = v.at(-1), n = +s.match(/\/(\d+)/)[1]; return R(1, 999).find(k => k / n > x + 1e-9); }, s => { const v = vals(s), n = +s.match(/□\/(\d+)/)[1]; return cnt(1, 999, k => k % 2 && k / n > v[0] + 1e-9 && k / n < v.at(-1) - 1e-9); }],
  g324d: [V(a => a / 10), V((a, b, c) => Math.round([a, b, c].sort((x, y) => x - y)[1] * 10)), V((a, b) => Math.round((a + b) * 5) / 10)],
  g325a: [V((a, b) => (a + b) / 1000), V((a, b) => 7 * a - 1000 * b), s => { const v = ml(s), [k, m] = [...s.matchAll(/(\d)번/g)].map(x => +x[1]); return v / k - v / m; }],
  g325b: [s => { const v = ml(s, null); return Math.abs(v[0] - v[1]); }, s => { const v = ml(s, null); return v[0] + v[0] + v[1] + v[2]; }, s => { const v = ml(s, null), [k, m] = [...s.matchAll(/(\d)번/g)].map(x => +x[1]); return v[2] - v[1] * m + v[0] * k; }],
  g325c: [V((a, k) => a * k), V((t, k, b) => 1000 * t + k - b), V((a, b, _, g, _2, c) => g * b / a + g * c)],
  g325d: [s => sum(ml(s, null).slice(0, 3)), V((a, b, k) => a + b * k), s => { const [d, w] = ml(s, null); return solve(1, 999, x => 100 * x + (100 * x - d) === 2 * w, x => 100 * x); }],
  g326a: [(s, h) => nm(s, h) - nm(s, h) % 10, (s, h) => digitsum(nm(s, h, 0)) + digitsum(nm(s, h, 1)), (s, h) => P(h).slice().sort((a, b) => digitsum(b) - digitsum(a))[0]],
  g326b: [V((_, k, n) => k * n), V((_, a, _2, b, k) => digitsum((10 * a + b) * k)), V((t, d) => solve(1, 999, x => x + x + d === t, digitsum))],
  g326c: [(s, h) => sum(P(h)) - nm(s, h), (s, h) => Math.abs(2 * (max(P(h)) + min(P(h))) - sum(P(h))), (s, h) => { const a = nm(s, h), m = max(P(h)); return R(1, 99).find(k => a + k > m); }],
};
void one; void near; void u;

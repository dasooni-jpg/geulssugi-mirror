// 9차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, roll } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-7, tf = s => calc(s.split(' = ')[0]), box = (s, lo, hi) => { const [l, r] = s.split('에서')[0].split(' = '); return one(R(lo, hi).filter(x => near(calc(l.replace('□', x)), calc(r)))); };
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 }, red = f => { const g = g0(f[0], f[1]); return [f[0] / g, f[1] / g]; };
const face = h => { const t = [...pics(h)[0].matchAll(/>(\d+)<\/text>/g)].map(m => +m[1]), r = roll(pics(h)[0]); if (new Set(r).size !== 6) throw new Error('전개도 아님'); return t.map((v, i) => [v, r[i]]); };
const corner = h => { const f = face(h); return f.flatMap(a => f.flatMap(b => f.filter(c => new Set([a, b, c].map(x => Math.min(x[1], 7 - x[1]))).size === 3).map(c => a[0] + b[0] + c[0]))); };
const area = p => Math.abs(sum(p.map(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return x * v - u * y; }))) / 2;
const last = (lo, hi, f) => max(R(lo, hi).filter(f)), cnt = (lo, hi, f) => R(lo, hi).filter(f).length;
const F0 = s => fracs(s).map(x => x[0] / x[1]), cop = (a, b) => g0(a, b) === 1;
const GX = { 정삼각형: 3, 정사각형: 4, 정오각형: 5, 정육각형: 6, 정팔각형: 8 }, gx = s => [...s.matchAll(/정(?:삼|사|오|육|팔)각형/g)].map(m => GX[m[0]]), opp = (h, p) => { const f = face(h), z = f.find(a => a[0] === p)[1]; return f.find(b => b[1] === 7 - z)[0]; };
const fv = f => f[0] / f[1];
export const O9C = {
  g511a: [s => tf(s), V((x, k, a) => x * k / a), V((a, c, b, _, t) => (t + c) / b * a + c)],
  g511b: [s => tf(s), s => box(s, 0, 200), V((a, t, p, tot) => solve(1, 9000, x => (x + a) * t + x * p === tot, x => x + a))],
  g511c: [s => tf(s), V((b, a, c, d, t) => t - b * a / c * d), V((a, b, c, d) => solve(1, 300, x => near(x * a + b, x / c + d)))],
  g512a: [V((a, b) => Math.abs(divs(a).length - divs(b).length)), V((a, n) => cnt(1, n, x => x % a === 0)), V((t, p) => solve(2, 999, n => near(n + n / p, t), n => divs(n).length))],
  g512b: [V((a, b) => g0(a, b) - 1), V((a, b, k) => cnt(1, 999, x => a % x === k && b % x === k)), V((a, b, c, m) => (a + b + c) / g0(g0(a, b), c) * m)],
  g512c: [V((a, b) => l0(a, b) - a - b), V((a, r, b, _, n) => last(1, n, x => x % a === r && x % b === r)), V((a, b, h, _, k) => R(0, 3000).filter(t => t % a === 0 && t % b === 0)[k - 1])],
  g513a: [V((a, k, n, m) => a * n + k * m), V((a, d, n) => a + d * (n - 1) - (a + d)), s => { const v = nums(s), k = v[0], n = v.at(-1); return sum(R(1, k * n).filter(x => Math.ceil(x / k) === n)); }],
  g513b: [V((k, t) => t - k + t), V((k, c, a, b) => k * b + c - (k * a + c)), V((p, q, c, d) => solve(1, 200, x => p * x - (q * x + c) === d))],
  g513c: [V((a, n) => a * n), V((t, _, r, m) => t - r * m), s => { const [p, c, q] = nums(s); return solve(1, 99, x => p * x === c + q * x); }],
  g514a: [V((f, k, d) => d / k), s => { const [n, d] = fracs(s)[0], p = nums(s)[1]; return n * (d + p) / d - n; }, s => { const [n, d] = fracs(s)[0], v = nums(s), c = v[0], t = v.at(-1); return solve(1, 400, x => (x + c) * d === (t - x - c) * n); }],
  g514b: [s => { const [n, d] = fracs(s)[0]; return g0(n, d); }, s => { const [n, d] = fracs(s)[0], t = nums(s)[0]; return d * t / (d - n); }, V(d => cnt(1, d - 1, x => cop(x, d)) - 2)],
  g514c: [s => { const [a, b] = fracs(s); return l0(a[1], b[1]) / a[1]; }, s => { const [a, b] = F0(s), l = nums(s)[2]; return Math.round(Math.abs(a - b) * l); }, s => { const [a, b] = fracs(s), d = nums(s)[2]; return sum(R(1, 99).filter(x => x * a[1] > a[0] * d && x * b[1] < b[0] * d)); }],
  g514d: [s => sum(vals(s).slice(0, 2)), s => { const [a, b] = vals(s); return Math.round((a - b) * 1e6) / 1e6; }, V((k, x) => { const n = Math.round(x * 1000), g = g0(n, 1000); return (1000 - n) / g * k; })],
  g515a: [s => { const [a, b] = vals(s); return a + b; }, s => sum(vals(s).slice(0, 3)), s => { const [a, b] = F0(s), n = nums(s).at(-1); return sum(R(1, n).map(i => i % 2 ? a : b)); }],
  g515b: [s => { const [a, b] = vals(s); return a - b; }, s => { const [a, b] = vals(s); return 2 - a - b; }, s => { const [a, b, c] = vals(s); return c - (a + b - c); }],
  g515c: [s => sum(vals(s).slice(0, 3)), s => { const [a, b, c] = vals(s); return a - b - c; }, s => { const [b, c, a] = vals(s); return a + a + b + c; }],
  g516a: [s => { const [a, k] = nums(s); return KN[s.match(/정(.)각형/)[1]] * a * k; }, V((a, b, k, m) => 2 * (a + k + b + m) - 2 * (a + b)), V((a, m) => 4 * a * m - 4 * a * Math.round(Math.sqrt(m)))],
  g516b: [V((a, c, b, d) => a * c + b * d), V((s, k) => solve(1, 99, b => k * b * b === s, b => 2 * (k * b + b))), V((p, q, d) => solve(1, 99, a => (a + p) * (a + q) - a * a === d, a => 2 * (2 * a + p + q)))],
  g516c: [V((a, h) => a * h - a * h / 2), V((a, h, k) => solve(1, 999, x => x * k === a * h)), V((p, q, s) => { const h = 2 * s / p; return (q + p + q) * h / 2; })],
  g516d: [V((a, b, k) => a * b * k / 2), V((a, h, s) => 2 * s / h - a), V((a, b, s) => (a + b) * (2 * s / (b - a)) / 2)],
  g521a: [V((a, b) => cnt(0, 200, x => x >= a && x <= b)), V((a, b) => cnt(a, b - 1, x => x % 2 === 0)), V((a, t) => solve(a + 1, 200, x => sum(R(a + 1, x)) === t))],
  g521b: [V(n => n % 100 - n % 10), V(n => Math.round(n / 100) * 100 + Math.round(n / 10) * 10), V((a, b) => R(1, 10000).find(x => Math.ceil(x / 100) * 100 === a) + R(1, 10000).find(x => Math.round(x / 100) * 100 === b))],
  g521c: [V((n, u) => Math.ceil(n / u)), V((n, u, p) => Math.ceil(n / u) * p), V((a, b, u) => Math.ceil(a / u) + Math.ceil(b / u) + Math.ceil((a + b) / u))],
  g522a: [s => { const [a, k] = vals(s); return a * k; }, s => { const [t, a, k] = vals(s); return t - a * k; }, s => { const [a, b, r] = vals(s); return Math.round(r / (1 - a - b) * a); }],
  g522b: [s => vals(s)[0] ** 2, s => { const [a, b, c] = vals(s); return (a - b) * c; }, s => { const [a, b, t] = vals(s); return Math.round(t / ((1 - a) * b)); }],
  g522c: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, b, c] = vals(s); return a * b + c; }, s => { const [a, b, k] = vals(s); return (a + k) * b / 2; }],
  g523a: [V((a, b, c, k) => k * a + k * b + k * c), V((a, b) => 180 - a - b), V((k, s) => 4 * Math.sqrt(k * s))],
  g523b: [V((a, b) => a + b), V((d, l) => 2 * (d + d + l)), V((a, h) => a * h)],
  g523c: [V((a, b) => a + b + a + b), V((a, b, c) => 2 * max([a, b, c]) - 2 * min([a, b, c])), V((_, a, b, s) => s / (a + b))],
  g524a: [s => tf(s), V((a, k, b) => Math.round((a * k + b) * 1000) / 1000), V((a, b, k) => Math.round((a * k + b * k) * 1000) / 1000)],
  g524b: [V(a => Math.round(a * a * 100) / 100), V((a, b, c) => Math.round(a * b * (1 - c) * 1e4) / 1e4), V((a, b, _, _2, t) => Math.round(((t - a + b) * a - b) * 1000) / 1000)],
  g524c: [V((x, a, y, b) => Math.round((x * a - y * b) * 1000) / 1000), V((a, b, c, d) => Math.round((a * b + c * d) * 1000) / 1000), V((a, b, t, k) => Math.round(t / (a + b) * k))],
  g525a: [V((a, b, c) => a + b + c), V((a, b, c) => 2 * a * c + 2 * b * c), V((p, q, t) => solve(1, 99, a => 4 * (a + a + p + a + p + q) === t, a => (a + p) * (a + p + q)))],
  g525b: [V(a => 6 * a * a - 3 * a * a), V((a, b, c) => 2 * (a + b + c)), V((t, a, p) => p * (t - p / 2))],
  g525c: [(s, h) => { const p = nums(s)[0]; return Math.abs(p - opp(h, p)); }, (s, h) => { const [a, b] = nums(s); return opp(h, a) + opp(h, b); }, (s, h) => Math.min(...corner(h))],
  g526a: [V((a, b) => (a + b) / 2), V((n, m, k) => n * m * k), V((n, m, x, t) => n * t - (n * m - x))],
  g526b: [V((n, t) => t / n), V((p, a, q, b) => Math.abs(p * a - q * b)), V((m, x, t) => solve(1, 99, n => n * m + x === (n + 1) * t))],
  g526c: [V(n => solve(1, 99, x => 2 * n === n + x)), V((a, b, c) => solve(1, 99, x => 2 * a === a + b + c + x)), V((w, b, k) => solve(1, 99, x => w - k - x === b + x))],
};
void eq; void make; void corner; void area; void box; void perms; void KN; void near;

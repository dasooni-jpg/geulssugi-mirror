// 7차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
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
export const O7C = {
  g511a: [s => tf(s), V((a, b, c, d) => a * b / (c * d)), V((a, b, c) => a * b / c - a)],
  g511b: [s => tf(s), V((b, a, d, c, e) => a * b + c * d + e), V((a, b, c, d) => cnt(1, 999, x => a * b - x * c > d))],
  g511c: [s => tf(s), V((n, a, m, b) => 5000 - a / n - b / m), V((t, a, _, b) => solve(1, 200, n => n + a + n + 2 * n - b === t))],
  g512a: [V(n => max(divs(n)) + min(divs(n))), V((a, b, k) => sum(R(a + 1, b - 1).filter(x => x % k === 0))), s => { const m = s.match(/(\d)□(\d)/), k = +s.match(/(\d)의 배수/)[1]; return sum(R(0, 9).filter(x => (+m[1] * 100 + x * 10 + +m[2]) % k === 0)); }],
  g512b: [V(g => sum(divs(g))), V((a, b, c) => last(1, 200, x => a % x === 0 && b % x === 0 && c % x === 0)), V((a, b, r, q) => last(1, 300, x => x > r && a % x === r && (b + q) % x === 0))],
  g512c: [V((a, b, n) => { const c = R(1, 900).filter(x => x % a === 0 && x % b === 0), m = min(c.map(x => Math.abs(x - n))); return one(c.filter(x => Math.abs(x - n) === m)); }), V((a, b, c) => R(1, 999).find(x => x % a === 0 && x % b === 0 && x % c === 0)), V((a, b, c) => cnt(100, 999, x => x % a === 0 && x % b === 0 && x % c))],
  g513a: [V((k, n) => k * n), s => { const v = nums(s), a = v[3], d = v[4] - v[3], n = v[6]; let t = a; for (let i = 1; i < n; i++) t += d; return t; }, s => { const d = nums(s).at(-1); return solve(1, 200, n => (n + 1) ** 2 - n * n === d); }],
  g513b: [V((k, t) => k - t), V((a, b, n) => n * a + b), V((_, a, p, q) => { let o = p, t = q; while (t >= 10) { o++; t -= a; } return o; })],
  g513c: [V((v, t) => v * t), V((_, a, t, _2, b) => t / (a - 1) * (b - 1)), V((_, p, t, _2, q) => solve(1, 900, x => p * (t + x) === q * x))],
  g514a: [s => { const d = fracs(s)[0][1], [a, b] = nums(s.replace(/\d+\/\d+/, '')); return d * b - d * a; }, s => { const [n, d] = fracs(s)[0], k = +s.match(/합이 (\d+)보다/)[1]; return cnt(1, 200, i => n * i + d * i < k); }, s => { const [[, p], [, q]] = fracs(s), [a, b] = nums(s.replace(/\d+\/\d+/g, '')); return one(R(1, 60).filter(n => p * n + a === q * n - b)); }],
  g514b: [s => { const [n, d] = red(fracs(s)[0]); return d - n; }, V((d, k) => sum(R(1, k - 1).filter(x => cop(x, d)))), V(d => sum(R(1, d - 1).filter(x => !cop(x, d))) / d)],
  g514c: [s => { const d = fracs(s).map(x => x[1]); return R(1, 999).find(x => d.every(k => x % k === 0)); }, s => { const d = fracs(s).map(x => x[1]), n = nums(s.replace(/\d+\/\d+/g, ''))[0]; return cnt(1, n - 1, x => x % d[0] === 0 && x % d[1] === 0); }, s => sum(vals(s).slice(0, 2)) / 2],
  g514d: [V((x, d) => Math.round(x * d)), s => { const [a, b] = vals(s); return cnt(1, 99, x => x / 100 > a + 1e-9 && x / 100 < b - 1e-9); }, V((d, m) => { const L = R(1, 40), k = min(L.map(x => Math.abs(x / d - m))); return one(L.filter(x => Math.abs(Math.abs(x / d - m) - k) < 1e-9)); })],
  g515a: [s => { const [a, b] = vals(s); return a + b - 1; }, s => sum(vals(s).slice(0, 3)), V((a, b, k) => 1 - k / a - k / b)],
  g515b: [s => { const v = vals(s); return 1 - v[1] - v[2]; }, s => { const [a, b] = vals(s); return a + a - b; }, s => { const [a, b, c] = vals(s); return 1 - (a - c) - (b - c) - c; }],
  g515c: [s => { const v = vals(s).slice(-2); return max(v) - min(v); }, s => { const [a, b, c] = vals(s); return b - c + a; }, s => { const [a, b, c] = vals(s); return sum(R(1, 99).filter(x => x > a + b && x < c)); }],
  g516a: [s => { const [a, b] = nums(s), g = gx(s); return a * g[0] + b * g[1]; }, V((a, b, c) => 2 * (a - 2 * c) + 2 * (b - 2 * c) + 8 * c), V((a, b, m, n) => 2 * a * (m + 1) + 2 * b * (n + 1))],
  g516b: [V((a, b, c) => a * b - c * c), V((a, b, c, d) => (a - c) * b + c * (b - d)), V(p => { const L = R(1, p / 2 - 1).map(x => x * (p / 2 - x)); return max(L) - min(L); })],
  g516c: [V((a, b, n) => a * b * n / 2), V((a, b) => a * b - a * b / 2), V((a, b, t) => t + t * a / b)],
  g516d: [V((a, k) => a * a * k / 2), V((a, h, b) => a * h + b * h / 2), V((a, b, t) => t + t * a / b)],
  g521a: [V((a, b) => min(R(1, 200).filter(x => x > a)) + max(R(1, 200).filter(x => x < b))), V((a, p, _, b, q, _2, c, r, x, z) => sum([x, z].map(w => (w <= a ? p : w <= b ? q : r)))), V((n, t) => solve(1, 200, b => cnt(t - b + 1, b - 1, () => true) === n && t - b > 0))],
  g521b: [V(a => (Math.ceil(a * 10 - 1e-9) + Math.floor(a * 10 + 1e-9)) / 10), V((a, b) => R(a, a + 999).find(x => Math.round(x / 1000) * 1000 === b)), V((a, k) => sum(R(1, 1100).filter(x => Math.ceil(x / 10) * 10 === a && x % k === 0)))],
  g521c: [V((a, b) => a - Math.floor(a / b) * b), V((a, b, p, q) => (a - a % b) / b * p + a % b * q), V((k, _, m, _2, n) => { let t = 0; while (n > 0) { n -= k; t += n > 0 ? 2 * m : m; } return t; })],
  g522a: [s => { const [n, d] = fracs(s)[0]; return nums(s)[0] * 60 * n / d; }, s => vals(s)[0] * gx(s)[0], s => { const [a, y, b] = vals(s); return y / a * b; }],
  g522b: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, b, c] = vals(s); return (a + b) * c; }, s => { const c = +s.match(/□\/(\d+)/)[1], [a, b] = F0(s); return last(1, 99, x => a * x / c < b - 1e-9); }],
  g522c: [s => { const [a, b] = vals(s); return a * b / 2; }, s => { const [a, b, c] = vals(s); return (a - b) * c; }, s => { const [a, b, c, d] = vals(s); return cnt(1, 99, x => x > a * b && x < c * d); }],
  g523a: [s => gx(s)[0] * nums(s)[0], V((p, q) => q - p / 2), V(a => 180 - (180 - 90 - a))],
  g523b: [V(a => a / 2), V((a, p) => (p - a - a) / 2), V(a => 180 - a - a)],
  g523c: [V(a => a * 2), V(a => (360 - 2 * a) / 2), V((a, b) => { const c = 2 * b - a; return 2 * c - b; })],
  g524a: [V((u, a, n) => u * a * n), V((a, h, m) => a * (h + m / 60)), V((a, n) => a * (n / 2 - 1))],
  g524b: [V((_, k, b) => k * b), s => tf(s), V((a, x, y) => a - a * x * y)],
  g524c: [s => tf(s), V((_, a) => a / 100 * 1010), V(d => solve(1, 999, x => near(x / 10 - x / 1000, d), x => x / 10))],
  g525a: [V(a => a * a * 6), V((t, a, b, c) => t - 4 * a - 4 * b - 4 * c), V((a, b, c) => { let n = 0; for (const x of R(1, a)) for (const y of R(1, b)) for (const z of R(1, c)) if ((x === 1) + (x === a) + (y === 1) + (y === b) + (z === 1) + (z === c) === 1) n++; return n; })],
  g525b: [V(t => t / 3), V((a, b, t) => t - a - b), V((t, a, k) => { const w = one(R(1, 99).filter(x => 3 * (x + x + a + k * x) === t)); return max([w + a, k * w]); })],
  g525c: [(s, h) => { const p = nums(s)[0]; return p + opp(h, p); }, V((a, b, t) => solve(1, 99, c => 2 * (a * b + b * c + c * a) === t)), (s, h) => { const p = nums(s)[0], f = face(h), z = Math.min(...f.filter(x => x[0] === p).map(x => Math.min(x[1], 7 - x[1]))); return p + sum([1, 2, 3].filter(k => k !== z).map(k => max(f.filter(x => Math.min(x[1], 7 - x[1]) === k).map(x => x[0])))); }],
  g526a: [V((...v) => max(v.slice(0, 4)) - sum(v.slice(0, 4)) / 4), V((a, b, c, d, e, f) => (a + b + c + d) / 4 * 3 - e - f), V((m, p, d) => solve(1, 400, x => 2 * p + x + x - d === 4 * m))],
  g526b: [V((n, a, r) => a * n + r), V((n, m, x) => (n * m - x) / (n - 1)), V((n, a, m, b) => (m * b - n * a) / 2)],
  g526c: [V(a => a / 2), V((a, b) => solve(0, 99, x => a - x === b + x)), V((a, b, k) => solve(0, 99, x => a + x === b + k - x))],
};
void eq; void make; void corner; void area; void box; void perms; void KN; void near;

// 6차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, roll } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-7, tf = s => calc(s.split(' = ')[0]), box = (s, lo, hi) => { const [l, r] = s.split('에서')[0].split(' = '); return one(R(lo, hi).filter(x => near(calc(l.replace('□', x)), calc(r)))); };
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 }, red = f => { const g = g0(f[0], f[1]); return [f[0] / g, f[1] / g]; };
const face = h => { const t = [...pics(h)[0].matchAll(/>(\d+)<\/text>/g)].map(m => +m[1]), r = roll(pics(h)[0]); if (new Set(r).size !== 6) throw new Error('전개도 아님'); return t.map((v, i) => [v, r[i]]); };
const corner = h => { const f = face(h); return f.flatMap(a => f.flatMap(b => f.filter(c => new Set([a, b, c].map(x => Math.min(x[1], 7 - x[1]))).size === 3).map(c => a[0] + b[0] + c[0]))); };
const area = p => Math.abs(sum(p.map(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return x * v - u * y; }))) / 2;
const last = (lo, hi, f) => max(R(lo, hi).filter(f)), cnt = (lo, hi, f) => R(lo, hi).filter(f).length;
const F0 = s => fracs(s).map(x => x[0] / x[1]), cop = (a, b) => g0(a, b) === 1;
export const O6C = {
  g511a: [tf, V((t, n, k) => Math.abs(t / n - t / k)), V((a, b, p, c, d, q) => (p / b * a) / (q * d / c))],
  g511b: [tf, V((a, k, b, m) => a * k - b * m), V((t, a, b, l) => solve(1, t, x => a * x + b * (t - x) === l))],
  g511c: [tf, V((n, k, p, q, m) => p / k + q * m), s => { const v = nums(s), f = (a, b) => a * b + a / b; return f(v[0], v[1]) - f(v[2], v[3]) + v[4]; }],
  g512a: [V(n => divs(n).length), V((a, b, k) => cnt(a, b, x => x % k === 0)), V((_, n, a, b) => cnt(1, n, x => x % a && x % b))],
  g512b: [V((a, b) => last(1, a, x => a % x === 0 && b % x === 0)), s => { const [a, b, p, q] = nums(s), g = last(1, a, x => a % x === 0 && b % x === 0); return a / g * p + b / g * q; }, V((a, r, b, c, s) => last(2, b, x => a % x === r && b % x === 0 && (c + s) % x === 0))],
  g512c: [V((a, b, c, d) => l0(a * b, c * d)), V((a, r, b, r2) => { let x = b + 1; while (x % a !== r || x % b !== r2) x++; return x; }), V((a, p, b, q, m) => cnt(1, m * 60, t => t % (a + p) === 0 && t % (b + q) === 0))],
  g513a: [V((k, t) => t / k), s => { const v = nums(s).slice(4), n = v.at(-1); return (v[4] - v[0]) * n; }, s => { const n = +s.match(/한 변에 (\d+)개씩 정삼각형과/)[1]; return 3 * n - 3 + 4 * n - 4; }],
  g513b: [V((a, b) => solve(0, 300, x => x * a === b)), s => { const v = nums(s), k = v[5] - v[4], c = v[4] - k; if (v[7] !== 4 * k + c) throw new Error('규칙'); return v[8] * k + c + v[9] * k + c; }, V((a, b, c, t) => solve(1, 99, x => x * a * b + c === t, x => x + x * a))],
  g513c: [V((_, k, t) => t / k), V((_, a, _2, b, t) => solve(1, 99, x => a * x - b * x === t)), V((m, r, n) => { let t = 0; for (let i = 1; i < n; i++) t += m + (i < n - 1 ? r : 0); return t; })],
  g514a: [s => { const [a, b] = fracs(s); return a[1] / b[1]; }, s => { const m = s.match(/(\d+)\/(\d+) = □\/(\d+) = (\d+)\/△/).slice(1).map(Number); return m[0] * m[2] / m[1] + m[3] * m[1] / m[0]; }, s => { const [t, x] = nums(s), [n, d] = fracs(s)[0]; return solve(t + 1, 500, y => (y - t - x) * d === (y - x) * n && y > t + x); }],
  g514b: [s => red(fracs(s)[0])[1], s => { const [n, d] = fracs(s)[0]; let r; for (const y of R(10, 99)) for (const x of R(1, y)) if (x * d === y * n) r = x; return r; }, V((n, m) => sum(R(1, n - 1).filter(x => n / g0(x, n) === m)))],
  g514c: [s => { const [a, b] = fracs(s), L = l0(a[1], b[1]); return a[0] * L / a[1] + b[0] * L / b[1]; }, s => { const [a, b] = F0(s), m = +s.match(/□\/(\d+)/)[1], L = R(1, m * 2).filter(x => x / m > a + 1e-9 && x / m < b - 1e-9); return max(L) + min(L); }, s => { const [a, b] = F0(s), m = +s.match(/(\d+)\/□/)[1]; return sum(R(1, 300).filter(x => m / x > a + 1e-9 && m / x < b - 1e-9)); }],
  g514d: [s => vals(s)[0], s => { const [a, b, c] = vals(s); return Math.round(Math.abs(a - b) / c); }, V((a, b, m) => cnt(1, m, x => cop(x, m) && x / m > a + 1e-9 && x / m < b - 1e-9))],
  g515a: [s => sum(vals(s).slice(0, 3)), s => { const [a, b] = vals(s); return a + a + b; }, s => { const [k, n] = fracs(s)[0]; return one(divs(n).flatMap(a => divs(n).filter(b => b > a && b < n && a + b === k).map(b => n / a + n / b))); }],
  g515b: [s => { const [a, b, c] = vals(s); return a - b - c; }, s => { const [c, a, b] = vals(s); return a + b - c; }, s => { const [a, b, a2, b2, c] = vals(s); return c - b2 + a2 + a - b; }],
  g515c: [s => { const [a, b] = vals(s); return a + b; }, s => { const [a, b, c] = vals(s); return a + b - c; }, s => sum(vals(s).slice(0, 3)) / 2],
  g516a: [V((a, b) => a + b + a + b), V((a, n) => 2 * (a * n + a)), s => { const a = nums(s)[0], n = { 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9 }[s.match(/늘려 (\S+)째/)[1]]; const on = (i, j) => i >= 1 && i <= n && j >= 1 && j <= i; let c = 0; for (const i of R(1, n)) for (const j of R(1, i)) c += [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([p, q]) => !on(i + p, j + q)).length; return c * a; }],
  g516b: [V(a => a * a), V((t, a, k) => t + a * k), V((a, b, w) => 2 * a * w + 2 * b * w + 4 * w * w)],
  g516c: [V(a => a + a), V((a, h, k) => (a - k) * (h + k)), V((a, b, c, _, k) => a * b / c * k)],
  g516d: [V((a, b) => a * b / 2), V((a, b, h, k) => (a + b) * h / 2 * k), V((a, b) => a * b / 2 - a / 2 * b / 2)],
  g521a: [s => { const v = nums(s), k = v.at(-1); return v.slice(0, -1).filter(x => x >= k).length; }, V((a, n) => solve(a + 1, 200, x => R(a + 1, x - 1).length === n, x => x + x - 1)), V((d, q, p, r) => cnt(1, 999, x => Math.floor(x / d) > q && Math.floor(x / d) <= p && x % d >= r))],
  g521b: [s => { const a = nums(s)[0], u = { 백: 100, 천: 1000 }[s.match(/(.)의 자리/)[1]]; let x = a; while (x % u) x--; return a - x; }, V(a => Math.abs(Math.round(a / 1000) * 1000 - Math.round(a / 10) * 10)), V((p, q) => { const A = R(0, 2000).filter(x => Math.floor((x + 5) / 10) * 10 === p), B = R(0, 2000).filter(x => x - x % 10 === q); return max(A) + max(B) + min(A) + min(B); })],
  g521c: [V((n, u) => { let x = 0; while (x < n) x += u; return x; }), V((u, n, k) => Math.floor(n / u) * k), V((a, b, u, p) => (Math.ceil(a / u) + Math.ceil(b / u) - Math.ceil((a + b) / u)) * p)],
  g522a: [s => { const [a, b] = vals(s); return a * b; }, s => { const [n, a, b] = vals(s); return Math.abs(n * a - n * b); }, s => { const [n, a, b] = vals(s); return n * (1 - a) * (1 - b); }],
  g522b: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, b, c] = vals(s); return Math.abs(a * b - c); }, s => { const [a, b, c, r] = vals(s); return r / (1 - a) / (1 - b) / (1 - c); }],
  g522c: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, b, c] = vals(s); return a * b * c; }, s => { const [a, b] = vals(s), it = x => Math.abs(x - Math.round(x)) < 1e-7; let best = Infinity; for (const q of R(1, 40)) for (const p of R(1, 60)) if (p / q < best && it(a * p / q) && it(b * p / q)) best = p / q; return best * a + best * b; }],
  g523a: [V(a => a), V((a, b) => a * b), V((_, a, b) => a * b / 2 * 2 + (a * a + b * b) / 2)],
  g523b: [V(a => 90 - a), V((a, b) => b * a), V((_, m) => 60 - m)],
  g523c: [V((a, b) => b), V((_, a, h) => a * h), V((p, q) => p + q)],
  g524a: [V((a, b) => a * b), V((_, a, m, _2, b, n) => a * m + b * n), V((n, t, k, u) => (t - u) / k * n)],
  g524b: [V((a, b) => a * b), V((a, b, c) => a * c + b * c), V((h, k, s) => h * k * s)],
  g524c: [V((a, b) => a * b), V((_, _1, _2, a, b, p) => a * b * p), V((_, k, r) => r / k * 100 - r / k)],
  g525a: [V(n => 8 * n), V((a, b, c) => 2 * a * b + 2 * b * c + 2 * a * c), V((a, n) => 8 * a * (n - 1))],
  g525b: [V(n => 3 * n), V((a, b, c) => a * b + b * c + c * a), V((t, p, q) => 2 * t / 3 - p - q)],
  g525c: [(s, h) => { const f = face(h), p = nums(s)[0]; return f.find(b => b[1] === 7 - f.find(a => a[0] === p)[1])[0]; }, V((a, b, c) => 2 * a * b + 2 * b * c + 2 * a * c), (s, h) => { const f = face(h), p = f.filter(x => x[1] < 3.5).map(x => x[0] * f.find(y => y[1] === 7 - x[1])[0]); return max(p) - min(p); }],
  g526a: [V((n, t) => t / n), s => { const v = nums(s); return sum(v.slice(0, 4).map(x => x + v[4])) / 4; }, V((n, m, k, p, x) => solve(1, 900, y => y + y - x === n * m - k * p))],
  g526b: [V((a, p, b, q) => a * p - b * q), V((n, m, d) => (n + 1) * (m + d) - n * m), V((_, n, m, _2, t) => { let k = 0; while ((n * m + 100 * k) / (n + k) < t - 1e-9) k++; return k; })],
  g526c: [V((a, b) => Math.abs(a - b)), V((a, b, c) => a - b - c), V((_, n, _2, k) => { const p = cnt(1, n, x => x % k === 0); return n - p - p; })],
};
void eq; void make; void corner; void area; void box; void perms; void KN; void near;

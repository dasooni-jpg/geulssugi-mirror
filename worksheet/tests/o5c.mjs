// 5차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, roll } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-7, tf = s => calc(s.split(' = ')[0]), box = (s, lo, hi) => { const [l, r] = s.split('에서')[0].split(' = '); return one(R(lo, hi).filter(x => near(calc(l.replace('□', x)), calc(r)))); };
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 }, red = f => { const g = g0(f[0], f[1]); return [f[0] / g, f[1] / g]; };
const face = h => { const t = [...pics(h)[0].matchAll(/>(\d+)<\/text>/g)].map(m => +m[1]), r = roll(pics(h)[0]); if (new Set(r).size !== 6) throw new Error('전개도 아님'); return t.map((v, i) => [v, r[i]]); };
const corner = h => { const f = face(h); return f.flatMap(a => f.flatMap(b => f.filter(c => new Set([a, b, c].map(x => Math.min(x[1], 7 - x[1]))).size === 3).map(c => a[0] + b[0] + c[0]))); };
const area = p => Math.abs(sum(p.map(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return x * v - u * y; }))) / 2;
const last = (lo, hi, f) => max(R(lo, hi).filter(f)), cnt = (lo, hi, f) => R(lo, hi).filter(f).length;
const F0 = s => fracs(s).map(x => x[0] / x[1]), cop = (a, b) => g0(a, b) === 1;
export const O5C = {
  g511a: [tf, s => { const [a, b] = [...s.matchAll(/(\d+ − [^의]+?)의 계산/g)].map(m => calc(m[1])); return a - b; }, V((a, b, c, d) => { const L = [a / b / c * d, a / (b / c) * d, a / b / (c * d), a / (b / c * d)]; return max(L) - min(L); })],
  g511b: [tf, V((p, k, a, b, d) => p * k - a * d - b * d), V((a, b, c, d) => solve(1, 99, n => a * n + b === c * n - d, n => a * n + b))],
  g511c: [tf, V((p, n, q, m, k) => p / n + q / m - k), V((n, a, k, b) => a - (a - b) / k * n)],
  g512a: [V((a, n) => { let d = 0; for (;;) { if ((n - d) % a === 0) return n - d; if ((n + d) % a === 0) return n + d; d++; } }), V((_, n, a, b) => cnt(1, n, x => x % a === 0 && x % b)), s => { const k = nums(s)[0]; return cnt(10, 99, x => { const [t, o] = String(x).split('').map(Number); return x % k === 0 && (/보다 큰/.test(s) ? t > o : t < o); }); }],
  g512b: [s => { const [a, b] = s.split('일 때')[0].split(', ').map(t => nums(t).reduce((x, y) => x * y)); return g0(a, b); }, V((n, g) => cnt(1, 9, x => g0(n, g * x) === g)), V((g, p) => { const L = divs(p).filter(a => a * a < p && g0(a, p / a) === g).map(a => [p / a - a, p / a + a]).sort((x, y) => x[0] - y[0]); return L[0][1]; })],
  g512c: [V((a, b) => R(100, 999).find(x => x % a === 0 && x % b === 0)), V((a, b, n) => cnt(1, n, x => x % a === 0 && x % b === 0)), V((L, a, b) => cnt(0, L, x => x % a === 0 || x % b === 0))],
  g513a: [s => { const v = nums(s); return v[0] - v.at(-1); }, s => { const n = nums(s).at(-1); return sum(R(1, n)); }, s => { const m = +s.match(/성냥개비 (\d+)개로/)[1]; return 2 * last(1, 99, k => 3 * k + 2 * (k + 1) <= m); }],
  g513b: [V((a, x) => a - x), V((a, b, y) => solve(1, 99, x => x * a - b === y)), V((a, b, c, d) => solve(0, 99, x => a * x + b === c * x + d, x => a * x + b))],
  g513c: [V((a, n) => a * n), V((_, a, _2, b, n) => a + (n - 1) * b), s => { const [t0, a, , u, b] = nums(s), t = +s.match(/빌리고 (\d+)원/)[1]; return last(1, 999, m => a + (m > t0 ? Math.ceil((m - t0) / u) * b : 0) <= t); }],
  g514a: [s => { const [n, d] = fracs(s)[0], k = +s.match(/각각 (\d+)/)[1]; return n * k + d * k; }, s => { const [n, d] = fracs(s)[0], t = +s.match(/차가 (\d+)/)[1]; return solve(1, 99, k => d * k - n * k === t, k => n * k); }, s => { const t = nums(s)[0], k = +s.match(/분모에 (\d+)/)[1], [n, d] = fracs(s)[0]; return solve(1, t - 1, x => (t - x) * d === n * (x + k)); }],
  g514b: [s => { const [n, d] = fracs(s)[0]; return cnt(2, n, x => n % x === 0 && d % x === 0); }, V(t => cnt(1, t, x => x < t - x && cop(x, t - x))), s => { const [n, d] = fracs(s)[0]; return sum(R(1, 99).filter(x => R(10, 99).some(y => x * d === n * y))); }],
  g514c: [s => { const [a, b] = fracs(s), k = nums(s).at(-1); return R(1, 99999).filter(x => x % a[1] === 0 && x % b[1] === 0)[k - 1]; }, s => { const m = +s.match(/분모가 (\d+)/)[1]; return max(F0(s).slice(0, 3).map(x => Math.round(x * m))); }, s => { const [a, b] = F0(s), m = +s.match(/분모가 (\d+)/)[1]; return cnt(1, m, x => cop(x, m) && x / m > a + 1e-9 && x / m < b - 1e-9); }],
  g514d: [s => max(vals(s)), s => vals(s).slice(0, 4).sort((a, b) => b - a)[1], V((v, t) => solve(1, t, d => near((t - d) / d, v)))],
  g515a: [s => sum(vals(s).slice(0, 2)), s => { const v = vals(s); return max(v) + min(v); }, s => { const [a, b, c, d, e] = vals(s); return a + b + c - d - e; }],
  g515b: [s => { const [a, b] = vals(s); return a - b; }, s => { const v = vals(s); return max(v) - min(v); }, s => { const [p, q, t] = vals(s); return p + q - t; }],
  g515c: [s => { const [a, b] = vals(s); return a - b; }, s => { const [a, b] = vals(s); return 2 * a + 2 * b; }, s => { const [h, a, b, c, H] = vals(s), m = Math.round((h + a + b + c) * 60); if (Math.floor(m / 60) !== H) throw new Error('시'); return m % 60; }],
  g516a: [V(p => p / 4), V((p, k) => solve(1, 99, x => 2 * (x + x - k) === p)), V((w, h) => { let [a, b] = [w, h]; for (const _ of [1, 2]) { if (a > b) a -= b; else b -= a; } return 2 * (a + b); })],
  g516b: [s => nums(s)[0] * (/ km² =/.test(s) ? 1000 ** 2 : 100 ** 2), V((w, h, a, b) => w * h * 10000 / (a * b)), V((_, _2, _3, a, b, c) => b * c / a)],
  g516c: [V((a, b) => a * b / 2), V((a, h, _, b, k) => a * h / 2 + b * k / 2), V((p, h, k) => 2 * p / h + 2 * p / k)],
  g516d: [V((a, h) => a * h / 2), V((a, b, h, d) => (a + b) * h / 2 / d * 2), V((h, k, t) => t / k * h)],
  g521a: [s => { const v = nums(s), [a, b] = v.slice(-2); return sum(v.slice(0, -2).filter(x => x >= a && x < b)); }, V((a, b, k) => cnt(a + 1, b - 1, x => x % k === 0)), V((a, b, c, d) => cnt(0, 999, x => Math.floor(x / 10) >= a && Math.floor(x / 10) <= b && x % 10 > c && x % 10 <= d))],
  g521b: [V(a => { const f = Math.floor(a); return a - f >= 0.5 - 1e-9 ? f + 1 : f; }), V(a => sum(R(a - 20, a + 20).filter(x => Math.floor((x + 5) / 10) * 10 === a))), V((a, k) => cnt(1, a + 200, x => Math.floor((x + 50) / 100) * 100 === a && x % k === 0))],
  g521c: [V((n, k) => { let c = 0; while (n > 0) { n -= k; c++; } return c; }), V((n, k, p) => Math.floor(n / k) * p), V((n, k, p, _, _2, q) => Math.abs(Math.ceil(n / k) * p - n * q))],
  g522a: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, b] = F0(s); return 24 - 24 * a - 24 * b; }, s => { const [[, p], [, q]] = fracs(s), t = +s.match(/모두 (\d+)원/)[1]; return solve(1, t, x => near(x / p, (t - x) / q)); }],
  g522b: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, b, c] = vals(s); return a * b * (1 - c); }, s => { const [[a, b], [c, d]] = fracs(s); let best = Infinity; for (const q of R(1, 15)) for (const p of R(1, 150)) if (a * p % (b * q) === 0 && c * p % (d * q) === 0) best = Math.min(best, p / q); return best; }],
  g522c: [s => { const [a, b] = vals(s); return a * b; }, s => { const v = vals(s); return max(v) * min(v); }, s => { const [a, b, c, d] = vals(s); return a * b - c * d; }],
  g523a: [s => sum(nums(s)), V((a, b) => Math.abs(2 * (2 * a + b) - 2 * (a + 2 * b))), V(a => { const r = Math.PI / 180, bd = Math.sin(a * r) / Math.sin((120 - a) * r), E = [1 - bd / 2, bd * Math.sqrt(3) / 2], A = [.5, Math.sqrt(3) / 2], u = [A[0] - E[0], A[1] - E[1]], v = [-E[0], -E[1]]; return Math.round(1e6 * Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) / r) / 1e6; })],
  g523b: [V((a, b) => a + b), V((p, a, b) => p / 2 - a - b), s => { const n = +s.match(/(\d+)보다/)[1]; return cnt(100, 999, x => x > n && /^[0138]+$/.test(String(x))); }],
  g523c: [V((a) => a + a), V((a, b, c) => 2 * a + 2 * b + 2 * c), V((a, b, _, d) => 2 * (a + b) + 2 * d)],
  g524a: [tf, s => { const [L, a] = nums(s); return L - a * KN[s.match(/정(.)각형/)[1]]; }, V((a, n, b) => a + (n - 1) * (a - b))],
  g524b: [V((a, b) => a * b), V((a, h, m) => a * (h * 60 + m) / 60), s => max(perms(cards(s)).map(([a, b, c, d]) => (a + b / 10) * (c + d / 10)))],
  g524c: [V((_, p, _2, q) => p / q), s => calc(s.split('계산하면 ')[1].split(' = ')[0]), s => calc(s.split('계산해요. ')[1].split(' = ')[0])],
  g525a: [V((a, b) => 6 * a + 12 * b), V((a, b, c) => 4 * (a + b + c) / 12), V((a, b, c) => { const L = R(1, 9999).find(x => x % a === 0 && x % b === 0 && x % c === 0); return (L / a) * (L / b) * (L / c); })],
  g525b: [V(a => a / (12 - 3)), V((a, b, c) => (12 - 3) / 3 * (a + b + c) - (a + b + c)), V(t => solve(1, 99, a => 3 * a + 3 === t, a => a * (a + 1) + (a + 1) * (a + 2) + a * (a + 2)))],
  g525c: [V(p => p / 6), (s, h) => { const f = face(h), [p, q] = nums(s), op = x => f.find(b => b[1] === 7 - f.find(a => a[0] === x)[1])[0]; return op(p) * op(q); }, (s, h) => { const t = [...pics(h)[0].matchAll(/>([^<>]+)<\/text>/g)].map(m => m[1]), r = roll(pics(h)[0]), K = nums(s)[0], v = k => K - t[r.indexOf(7 - r[t.indexOf(k)])]; if (new Set(r).size !== 6) throw new Error('전개도 아님'); return v('㉠') * v('㉡') + v('㉢'); }],
  g526a: [s => sum(nums(s).slice(1, 7)) / 6, s => { const v = nums(s); return sum(v.slice(2, 6)) / 4 - sum(v.slice(6, 11)) / 5; }, V((n, m) => solve(1, 99, a => 2 * a * n + n * (n - 1) === m * n, a => 2 * (a + n - 1)))],
  g526b: [V((_, a, t) => a * t), V((a, b, c, d, n, m) => n * m - a - b - c - d), V((n, m, k, d) => solve(1, 200, x => x * k + (x - d) * (n - k) === m * n))],
  g526c: [V((_, n) => cnt(1, n, x => x % 2)), V((_, n, _2, _3, k) => { const p = cnt(1, n, x => x % k === 0); return n - p - p; }), V((a, b, c, d) => b + d - a - c)],
};
void eq; void make; void corner; void area; void box; void red; void l0;

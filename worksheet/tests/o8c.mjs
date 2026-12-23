// 8차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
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
export const O8C = {
  g511a: [s => tf(s), V((t, a, b) => t / (a * b)), V((a, y, c) => a / (y / c) / (a / y / c))],
  g511b: [s => tf(s), V((n, k, a, b) => n * k + a + b), V((a, r, b, s) => solve(1, 400, n => a * n + r === b * (n - 1) + s, n => a * n + r))],
  g511c: [s => tf(s), V((a, b, c, d) => (a + b) / c - d), V((a, b, c, d, e) => solve(1, 300, x => near((x + a) / b * c - d, e)))],
  g512a: [V((a, m) => m / a), s => { const L = nums(s), d = divs(max(L)); if (d.length !== L.length + 1) throw new Error('약수 수'); return one(d.filter(x => !L.includes(x))); }, V((a, n) => { let p = 1n; for (let i = 1; i <= n; i++) p *= BigInt(i); return String(p).match(/0*$/)[0].length; })],
  g512b: [V((a, b) => { const L = R(1, 300).filter(x => a % x === 0 && b % x === 0); return max(L) + min(L); }), V((a, b) => (a + b) / last(1, 300, x => a % x === 0 && b % x === 0)), s => { const v = nums(s), L = v.slice(0, 3), t = v.at(-1), g = last(1, 200, x => L.every(y => y % x === 0)); return sum(L.map(y => y / g - 1)) * t; }],
  g512c: [V((a, b) => last(10, 99, x => x % a === 0 && x % b === 0)), V((g, l, a) => solve(1, 999, x => g0(a, x) === g && l0(a, x) === l)), V((a, b, c) => R(1, 9999).find(k => a * k % b === 0 && a * k % c === 0))],
  g513a: [s => { const v = nums(s); return v[6] + v[3] - v[0]; }, V((a, b, c, d, m) => R(1, 300).find(n => a + (b - a) * (n - 1) > m)), s => { const n = nums(s).at(-1); let t = 0, d = 3; for (let i = 1; i <= n; i++) { t += d; d += 3; } return t; }],
  g513b: [V((k, t) => t / k), V((t, a, b) => t / a - t / b), s => { const v = nums(s), t = v[8]; let a = v[4], d = v[5] - v[4], i = 1; const e = v[6] - v[5] - d; while (a < t) { a += d; d += e; i++; } if (a !== t) throw new Error('규칙'); return i; }],
  g513c: [V((y, a, z) => a + z - y), V((h, d, t, m) => t - m / h * d), V((o, a, b, m, t) => solve(m, 200, x => a * x + b * (x - m) === t))],
  g514a: [s => { const v = vals(s), f = fracs(s)[0]; return f[0] * v[2]; }, s => { const [n, d] = fracs(s)[0]; return n * last(1, 99, k => d * k < 100); }, s => { const [a, p, b, q] = vals(s); return solve(1, 400, d => near(d * p - a, d * q + b)); }],
  g514b: [V((h, m, n) => n / m), s => sum(fracs(s).slice(0, 2).map(f => red(f)[1])), V(n => R(1, n).filter(x => n % x === 0 && x < n / x && g0(x, n / x) === 1).length)],
  g514c: [s => { const [a, b] = fracs(s); return last(10, 99, x => x % a[1] === 0 && x % b[1] === 0); }, s => { const f = fracs(s), l = R(1, 2000).find(x => f.every(g => x % g[1] === 0)); return sum(f.map(g => g[0] * l / g[1])); }, s => { const [a, b, k] = vals(s); return a + (b - a) / k; }],
  g514d: [V(x => x), s => { const [a, b] = vals(s); return Math.abs(a - b); }, s => { const [a, b] = vals(s), L = R(1, 99).map(x => x / 100).filter(x => x > a && x < b); return max(L) + min(L); }],
  g515a: [s => { const [a, m, b, n] = vals(s); return a * m + b * n; }, s => sum(vals(s).slice(0, 3)), s => { const v = vals(s).slice(0, 4), L = v.flatMap((x, i) => v.slice(i + 1).map(y => x + y)); return max(L) - min(L); }],
  g515b: [s => { const [a, m, b, n] = vals(s); return a * m - b * n; }, s => { const [a, b, c] = vals(s); return a + b - c; }, s => { const [a, b, n] = vals(s); return n / (1 - a - b); }],
  g515c: [s => { const [a, b] = vals(s); return a + b; }, s => { const [a, b, c] = vals(s); return a - b - c; }, s => { const [a, b] = vals(s); return (a - b) / 2; }],
  g516a: [V(p => p / 2), s => { const [a, b] = nums(s); return (a + b) * 2 / gx(s)[0]; }, V((a, b, c) => 4 * (a + b + c) - 2 * b - 2 * c)],
  g516b: [V(x => x / 1e6), V((a, k) => (a * k) ** 2 - a * a), V((p, a, b) => solve(1, p / 2 - 1, w => w - a === p / 2 - w + b, w => w * (p / 2 - w)))],
  g516c: [V((a, k) => a * a * k), V((b, a, d) => d / a * b), V((S, u) => 2 * S - S - u)],
  g516d: [V((a, h, k) => a * h + k * h / 2), s => { const [t, S, h, a] = nums(s); return S / h - a; }, V((k, a, s) => solve(1, 99, d => near((d + a) * d * k / 2 - d * d * k / 2, s), d => d * d * k / 2))],
  g521a: [V((a, b) => { const L = R(1, 200).filter(x => x >= a && x < b); return max(L) - min(L); }), s => { const v = nums(s), [a, b] = v.slice(-2); return make(v.slice(0, 3), 2).filter(x => x >= a && x < b).length; }, V((a, k, n) => last(a, 400, b => cnt(a + 1, b, x => x % k === 0) === n))],
  g521b: [V(n => { let a = n, b = n; while (a % 1000) a++; while (b % 100) b++; return a - b; }), V((a, b) => max(R(1, 9999).filter(x => Math.floor(x / 100) * 100 === a)) - min(R(1, 9999).filter(x => Math.ceil(x / 100) * 100 === b))), s => { const L = make(cards(s).slice(0, 4), 4), f = x => Math.floor((x + 50) / 100) * 100; return f(max(L)) - f(min(L)); }],
  g521c: [V((n, k) => Math.ceil(n / k)), s => { const n = nums(s)[0], a = R(0, 99).filter(x => x * 100 <= n).length - 1; return a + R(0, 99).filter(x => x * 10 <= n - a * 100).length - 1; }, V((t, m) => solve(1, 1000, x => Math.ceil(x / 10) * 10 === t && x % m === 0))],
  g522a: [s => { const [n, f] = vals(s); return n * 1000 * f; }, s => { const [a, f] = vals(s); return 2 * a + 2 * a * f; }, s => { const [f, m] = vals(s); return m / (2 * f - 1); }],
  g522b: [s => fracs(s).slice(0, 3).reduce((t, f) => t * f[1], 1), s => { const [a, b, c, d] = vals(s); return a * b + c * d; }, s => { const f = fracs(s), a = f[0][1], n = f[3][1]; return R(a, n).reduce((t, k) => t * (1 - 1 / k), 1); }],
  g522c: [s => { const [n, a, b] = vals(s); return n * a * b; }, s => { const [a, b, n] = vals(s); return a * b * n; }, s => { const f = fracs(s), a = f[0][1], n = f[3][1]; return R(a, n).reduce((t, k) => t * (1 + 1 / k), 1); }],
  g523a: [V((a, b, c) => a + b + c), V((a, b) => a * b / 2 * 4), s => { const v = nums(s), [p, d] = v.slice(-2); return ((p / 4) ** 2 - d * d) / 4; }],
  g523b: [V(a => a / 2), V((n, a) => n * a), V(b => { const t = b * Math.PI / 180, x = 1 + 2 * Math.cos(t), A = [Math.cos(t), Math.sin(t)]; return Math.round(Math.atan2(A[1], x - A[0]) * 180 / Math.PI * 1e6) / 1e6; })],
  g523c: [V(a => a / 2), V((p, d) => solve(1, 200, x => 2 * (x + x - d) === p)), V((a, b, c, e) => c + e + (a + b))],
  g524a: [V((n, a) => n * a), V((o, k, a, b) => a * k - b * k), V((a, b, c, e, d, n) => sum(R(0, n - 1).map(i => a + d * i)))],
  g524b: [V((a, b, c) => a * b * c), V((a, b, c) => a * a - b * c), V((r, h) => { let t = h; for (let i = 0; i < 2; i++) { h *= r; t += h + h; } return t; })],
  g524c: [V((a, b) => Math.round(a / b)), V((a, b, c, d, e) => d * e), V(t => t / 90)],
  g525a: [V(n => 6 * n + 12 * n + 8 * n), V((a, p, q, r) => 4 * a * p + 4 * a * q + 4 * a * r), V((a, b, c) => { let n = 0; for (let x = 1; x <= a; x++) for (let y = 1; y <= b; y++) for (let z = 1; z <= c; z++) if (x > 1 && x < a && y > 1 && y < b && z > 1 && z < c) n++; return n; })],
  g525b: [V((a, b, c) => 4 * (a + b + c) - (a + b + c)), V((a, b, c) => 2 * a + 2 * b + 2 * c), V((k, t) => solve(1, 99, a => a + a + a + k === t, a => a * (a + k)))],
  g525c: [(s, h) => { const p = nums(s)[0]; return p * opp(h, p); }, V(s => solve(1, 99, a => 6 * a * a === s, a => 14 * a)), (s, h) => { const f = face(h), k = nums(s)[0], ax = i => f.filter(x => Math.min(x[1], 7 - x[1]) === i).map(x => x[0]); let n = 0; for (const a of ax(1)) for (const b of ax(2)) for (const c of ax(3)) if (a + b + c > k) n++; return n; }],
  g526a: [V((a, b, c, d) => (a + b + c) / 3 - d), V((a, b) => sum(R(a, b)) / (b - a + 1)), V((m, p, q) => solve(1, 200, c => 3 * p - c + (3 * q - c) + c === 5 * m))],
  g526b: [V((n, d) => d / n), s => { const [t, n, a, m] = nums(s); return (t - n * a) / m; }, V((k, a, m) => solve(1, 200, w => 10 * a + 10 * k * w === m * 10 * (k + 1)))],
  g526c: [s => { const v = vals(s); return v[0] * v[2]; }, V((a, b, c) => solve(1, 99, x => a - c === b + x)), V((a, b, p, q) => { let n = 0; while (a > b) { a -= p; b += q; n++; } if (a !== b) throw new Error('같지 않음'); return n; })],
};
void eq; void make; void corner; void area; void box; void perms; void KN; void near;

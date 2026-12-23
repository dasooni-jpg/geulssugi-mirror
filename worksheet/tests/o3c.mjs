// 3차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, roll } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-7, tf = s => calc(s.split(' = ')[0]), box = (s, lo, hi) => { const [l, r] = s.split('에서')[0].split(' = '); return one(R(lo, hi).filter(x => near(calc(l.replace('□', x)), calc(r)))); };
const word = (s, k) => s.includes(k), mults = (k, a, b) => R(a, b).filter(x => x % k === 0);
const inR = (x, a, p, b, q) => (p === '초과' ? x > a : x >= a) && (q === '미만' ? x < b : x <= b), rng = s => [...s.matchAll(/(\d+) (초과|이상) (\d+) (미만|이하)/g)].map(m => [+m[1], m[2], +m[3], m[4]]);
const mixed = d => perms(d).filter(x => x[1] < x[2]).map(x => x[0] + x[1] / x[2]), prop = d => perms(d).map(x => x.slice(0, 2)).filter(x => x[0] < x[1]).map(x => x[0] / x[1]);
const face = h => { const t = [...pics(h)[0].matchAll(/>(\d+)<\/text>/g)].map(m => +m[1]), r = roll(pics(h)[0]); if (new Set(r).size !== 6) throw new Error('전개도 아님'); return t.map((v, i) => [v, r[i]]); };
const red = f => { const g = g0(f[0], f[1]); return [f[0] / g, f[1] / g]; }, tri = (b, h) => b * h / 2;
export const O3C = {
  g511a: [tf, s => box(s, 1, 60), s => { const [a, b, k] = nums(s.split('약속해요.')[1]); return solve(1, 999, x => near(((x + a) / a + b) / b, k)); }],
  g511b: [tf, s => box(s, 1, 60), V((m, n, t, d) => solve(1, 3000, p => m * p + n * (p + d) === t))],
  g511c: [tf, V((m, p, n, q, a, k) => p / m + q / n * k), s => box(s, 1, 60)],
  g512a: [V((k, n) => mults(k, 1, k * n)[n - 1]), V((a, b, t) => solve(1, 200, x => x * a + x * b === t)), V((n, k) => sum(divs(n).filter(x => x % k === 0)))],
  g512b: [V((a, b) => sum(divs(a).filter(x => b % x === 0))), V((a, b) => { const k = max(divs(a).filter(x => b % x === 0)); return a / k * (b / k); }), V((s, g) => R(1, s).filter(x => x < s - x && g0(x, s - x) === g).length)],
  g512c: [V((a, b, m) => R(1, m - 1).filter(x => x % a === 0 && x % b === 0).length), V((a, b) => R(1, b).find(x => x * a % b === 0)), V((a, b, c, t) => R(1, 60 * t).filter(x => x % a === 0 && x % b === 0 && x % c === 0).length)],
  g513a: [V((k, n) => k * n), V((...a) => { const n = a.at(-1); let c = 0, t = 1; while (t < n) { t += 2; c++; } return t === n ? c : NaN; }), s => { const n = +s.match(/검은 돌이 (\d+)개/)[1]; return solve(1, 99, x => (x + 2) ** 2 - x * x === n, x => x * x); }],
  g513b: [V((k, a) => a - k), s => { const v = nums(s), n = v.at(-1); let t = v[4], x = 2; while (t < n) { t += v[5] - v[4]; x++; } return t === n ? x : NaN; }, V((a, p, b, q) => { const L = R(1, 30).flatMap(k => R(1, 60).filter(c => a * k + c === p && b * k + c === q).map(c => k + c)); return one(L); })],
  g513c: [V((k, n) => n / k), V((b, o, v, t) => { let m = 0; while (b < t) { b += v; m++; } return b === t ? m : NaN; }), s => { const a = +s.match(/^(\d+)명/)[1], n = +s.match(/붙여 (\d+)명/)[1]; return R(1, 200).find(k => a * k - 2 * (k - 1) >= n); }],
  g514a: [s => { const [[, d]] = fracs(s), k = nums(s)[1]; return d / k; }, s => { const [[n, d]] = fracs(s); return R(10, 99).filter(x => x * n % d === 0).length; }, s => { const [[n, d]] = fracs(s), t = nums(s)[1]; return solve(1, 999, k => l0(n * k, d * k) === t, k => d * k); }],
  g514b: [s => sum(red(fracs(s)[0])), s => { const [[n, d]] = fracs(s); return R(1, d - 1).filter(x => n * x % d === 0 && d % x === 0).length; }, V(n => sum(R(2, n - 1).filter(x => n % x === 0)))],
  g514c: [s => { const [a, b] = fracs(s); return R(1, 200).find(x => x % a[1] === 0 && x % b[1] === 0); }, s => { const [[a, b]] = fracs(s.split('<')[1]), c = +s.match(/□\/(\d+)/)[1]; return max(R(1, 99).filter(x => x * b < a * c)); }, s => { const [a, b] = fracs(s); return R(100, 999).filter(x => x % a[1] === 0 && x % b[1] === 0).length; }],
  g514d: [s => red([Math.round(nums(s)[0] * 100), 100])[0], s => { const v = vals(s.split('중에서')[0]); return max(v) - min(v); }, s => { const L = prop(nums(s.split('중에서')[0])); return max(L) + min(L); }],
  g515a: [s => vals(s)[0] + vals(s)[1], s => sum(vals(s).slice(0, 3)), s => { const [p] = s.match(/㉠\/(\d+)/).slice(1).map(Number), [q] = s.match(/㉡\/(\d+)/).slice(1).map(Number), [[t, d]] = fracs(s); return one(R(1, 99).flatMap(a => R(1, 99).filter(b => near(a / p + b / q, t / d)).map(b => a + b))); }],
  g515b: [s => vals(s)[0] - vals(s)[1], s => vals(s)[0] - vals(s)[1], s => { const [a, b] = vals(s); return a - 2 * (a - b); }],
  g515c: [s => vals(s)[0] - vals(s)[1], s => vals(s)[1] - 2 * vals(s)[0], s => { const L = mixed(cards(s)); return max(L) - min(L); }],
  g516a: [V((a, b) => a + b + a + b), V((a, b) => (a + b + a + b) / 4), V((a, n, o) => { let w = a; for (let i = 1; i < n; i++) w += a - o; return 2 * w + 2 * a; })],
  g516b: [V((s, a) => s / a), V(p => (p / 4) ** 2), V((p, x, q, y) => x / p * (y / q))],
  g516c: [V((s, a) => solve(1, 99, h => tri(a, h) === s)), V((s, p, q) => s * p * q), V((s, d, p) => solve(1, 99, q => tri(d, p) + tri(d, q) === s))],
  g516d: [V((t, s) => solve(1, 99, h => t * h / 2 === s)), V((c, p, h) => { const t = p - 2 * c, w = 2 * Math.sqrt(c * c - h * h); if (w >= t) throw new Error('없는 사다리꼴'); return t * h / 2; }), V((a, b, h) => { const S = (a + b) * h / 2, x = S / h; if (x > b) throw new Error('범위'); return x; })],
  g521a: [V((a, b) => R(0, 200).filter(x => x > a && x < b).length), s => { const [r] = rng(s), L = R(0, 300).filter(x => inR(x, ...r)); return max(L) + min(L); }, s => { const [r, t] = rng(s); return sum(R(0, 300).filter(x => inR(x, ...r) && inR(x, ...t))); }],
  g521b: [s => { const u = { 십: 10, 백: 100, 천: 1000 }[s.match(/([십백천])의 자리/)[1]]; const a = nums(s)[0]; let n = a; while (n % u) n++; return n - a; }, s => { const n = +s.match(/나타내면 (\d+)/)[1], f = word(s, '반올림') ? x => Math.floor(x / 100 + 0.5) * 100 : word(s, '올림') ? x => Math.ceil(x / 100) * 100 : x => Math.floor(x / 100) * 100, L = R(1, 12000).filter(x => f(x) === n); return max(L) + min(L); }, s => { const k = +s.match(/나타내면 (\d+)/)[1]; return make(cards(s), 4).filter(x => Math.floor((x + 500) / 1000) * 1000 === k).length; }],
  g521c: [V((n, k) => { let c = 0; while (n >= k) { n -= k; c++; } return c; }), V((n, k, p) => { let c = 0; while (c * k < n) c++; return c * p; }), V((x, p, y, q, n) => min(R(0, 9).flatMap(h => R(0, 90).filter(t => 100 * h + 10 * t >= n).map(t => h * q + t * p))))],
  g522a: [s => vals(s)[0] * vals(s)[1], s => { const v = vals(s); return v[0] * v[1] + v[2] * v[3]; }, s => { const v = vals(s), k = +s.match(/(\d+)일 뒤/)[1], h = +s.match(/오전 (\d+)시에 시계를/)[1], e = +s.match(/오전 (\d+)시 +\? 분/)[1], t = 60 * h + (word(s, '빨라지는') ? 1 : -1) * v[0] * k; return t - 60 * e; }],
  g522b: [s => vals(s)[0] * vals(s)[1], s => vals(s).slice(0, 3).reduce((a, b) => a * b), s => { const [a, b] = fracs(s), n = +s.match(/여학생이 (\d+)명/)[1]; return solve(1, 999, x => near(x * a[0] / a[1] * b[0] / b[1], n)); }],
  g522c: [s => vals(s)[0] * vals(s)[1], s => vals(s)[0] ** 2, s => { const L = mixed(cards(s)); return max(L) * min(L); }],
  g523a: [s => +s.match(/변 ㄴㄷ이 (\d+)/)[1], V((a, b, p) => p - a - b), s => { const [, m, n, p] = nums(s); return one(R(1, 90).flatMap(a => R(1, a - 1).filter(b => a * m === b * n && 2 * (a * m + a + b) === p).map(b => a * b))); }],
  g523b: [s => sum([...s.matchAll(/정(십|[오육칠팔구])각/g)].map(m => ({ 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 })[m[1]])), V((a, b) => 2 * (180 - a - b)), V((a, b, h) => (a + a + b + b) * h / 2)],
  g523c: [V((a, b, c) => 2 * a + 2 * b + 2 * c), V((a, b) => a + a + b + b), V((a, b, n, c, t) => solve(1, 40, d => a * b * n - c * d === t))],
  g524a: [V((a, n) => a * n), V((p, k, m) => m - p * k), V((o, v, l, t) => v * t - l)],
  g524b: [V((a, b) => a * b), s => { const v = nums(s); return v[1] * v[2] + v[3]; }, s => { const k = Math.round(nums(s)[0] * 10), n = +s.match(/(\d+)번 곱한 값을/)[1]; return Number(BigInt(k) ** BigInt(n) % 10n); }],
  g524c: [V((a, k) => a * k), s => calc(s.split('일 때 ')[1].split(' = ')[0]), V(t => one(R(1, 999).map(x => x / 10).filter(x => near(x * 10 + x / 10, t))))],
  g525a: [V(t => t / 12), V((a, b, t) => solve(1, 99, c => 4 * a + 4 * b + 4 * c === t)), V((p, q, r) => one(R(1, 40).flatMap(a => R(1, 40).filter(b => 2 * (a + b) === p).map(b => [a, b, q / 2 - b]).filter(v => v[2] > 0 && 2 * (v[0] + v[2]) === r).map(max))))],
  g525b: [V((a, b, c) => (4 - 3) * (a + b + c)), V((a, b, c) => 4 * (a + b + c) / 12), s => { const k = +s.match(/세로의 (\d+)배/)[1], d = +s.match(/세로보다 (\d+)/)[1], t = +s.match(/합이 (\d+)/)[1]; return solve(1, 40, x => 3 * (x * k + x + x + d) === t, x => k * x * x + x * (x + d) + k * x * (x + d)); }],
  g525c: [V(a => a * a * 6), (s, h) => { const f = face(h), n = +s.match(/접었을 때 (\d+)/)[1], b = f.find(x => x[0] === n)[1]; return sum(f.filter(x => x[1] !== b && x[1] !== 7 - b).map(x => x[0])); }, (s, h) => { const f = face(h); return max(f.flatMap(a => f.flatMap(b => f.filter(c => new Set([a, b, c].map(x => min([x[1], 7 - x[1]]))).size === 3).map(c => a[0] * b[0] * c[0])))); }],
  g526a: [s => sum(nums(s).slice(1, 6)) / 5, s => { const v = nums(s).slice(1, 6).sort((a, b) => a - b).slice(1, 4); return sum(v) / 3; }, V((n, m, a) => { let t = n * m; for (let i = 0; i < n - 1; i++) t -= a + i; return t; })],
  g526b: [V((n, t) => t / n), V((t, a, p, b, q) => t - a * p - b * q), V((n, a, b, m, c) => (n * c - (n - 1) * b) - (n * a - (n - 1) * b))],
  g526c: [V((a, b) => { let c = 0; while (a !== b) { a--; c++; } return c; }), s => { const v = nums(s), n = v[1], m = +s.match(/똑같이 (\d+)칸/)[1], w = word(s, '홀수일') ? 1 : 0; return R(1, n).filter(x => x % 2 === w).length / n * m; }, V((t, d) => solve(1, t, w => w === t - w + d))],
};
void eq;

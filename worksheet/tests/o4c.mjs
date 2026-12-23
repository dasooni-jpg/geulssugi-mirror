// 4차 추가분 5학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, roll } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-7, tf = s => calc(s.split(' = ')[0]), box = (s, lo, hi) => { const [l, r] = s.split('에서')[0].split(' = '); return one(R(lo, hi).filter(x => near(calc(l.replace('□', x)), calc(r)))); };
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 }, red = f => { const g = g0(f[0], f[1]); return [f[0] / g, f[1] / g]; };
const face = h => { const t = [...pics(h)[0].matchAll(/>(\d+)<\/text>/g)].map(m => +m[1]), r = roll(pics(h)[0]); if (new Set(r).size !== 6) throw new Error('전개도 아님'); return t.map((v, i) => [v, r[i]]); };
const corner = h => { const f = face(h); return f.flatMap(a => f.flatMap(b => f.filter(c => new Set([a, b, c].map(x => Math.min(x[1], 7 - x[1]))).size === 3).map(c => a[0] + b[0] + c[0]))); };
const area = p => Math.abs(sum(p.map(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return x * v - u * y; }))) / 2;
const last = (lo, hi, f) => max(R(lo, hi).filter(f)), cnt = (lo, hi, f) => R(lo, hi).filter(f).length;
export const O4C = {
  g511a: [tf, s => { const [a, b] = s.split('의 계산 결과').slice(0, 2).map(x => x.replace(/^와 /, '')); return calc(a) - calc(b); }, V((a, b, t, c, d) => t / a / b * c * d)],
  g511b: [tf, V((a, m, b, n, t) => t - a * m - b * n), V((a, b, _, n, p) => solve(0, n, x => a * x - b * (n - x) === p))],
  g511c: [tf, s => box(s, 1, 60), s => { const [l, r] = s.split('에서')[0].split(' < '); return cnt(1, 200, x => calc(l.replace('□', x)) < +r); }],
  g512a: [V(n => divs(n).at(-2)), V(n => divs(n).filter(x => x % 2 === 0).length), V((_, n) => cnt(1, n, x => divs(x).length === 3))],
  g512b: [V((a, b) => divs(a).filter(x => b % x === 0).at(-2)), V(g => divs(g).length), V((a, b, c) => last(1, a, x => a % x === b % x && b % x === c % x))],
  g512c: [V((l, k) => l * k), V((a, b) => l0(a, b) ** 2 / a / b), V((a, p, b, q) => R(1, 999).find(x => x % a === p && x % b === q))],
  g513a: [V((a, b, c) => c / a * b), s => { const v = nums(s), n = v.at(-1); if (v[5] - v[4] !== v[4] - v[3]) throw new Error('규칙'); return v[3] + (v[4] - v[3]) * (n - 1) + n; }, s => { const k = nums(s)[0], t = +s.match(/모두 (\d+)조각/)[1]; let p = 1, c = 0; while (p < t) { p += k - 1; c++; } if (p !== t) throw new Error('수'); return c; }],
  g513b: [V((k, x) => x / k), V((a, b, t) => solve(1, 99, x => x + x * a + b === t)), V((_, a, p, q) => { while (q < 100) { q += a; p++; } return p; })],
  g513c: [V((_, k, n) => k * n), V((_, a, b, t) => (t - b) / a), V((a, _, p, b, _2, q) => { let c = 0; while (a !== b) { a -= p; b -= q; if (++c > 99) throw new Error('못 만남'); } return c; })],
  g514a: [s => { const [n, d] = fracs(s)[0]; return +s.match(/분자가 (\d+)/)[1] * d / n; }, s => { const d = fracs(s)[0][1], [, a, b] = s.match(/분모가 (\d+)보다 크고 (\d+)/).map(Number); return cnt(a + 1, b - 1, x => x % d === 0); }, s => { const [n, d] = fracs(s)[0], p = +s.match(/곱이 (\d+)/)[1]; return d * solve(1, 99, k => n * k * d * k === p); }],
  g514b: [V((n, a) => 1 - a / n), s => { const [n, d] = fracs(s)[0], k = +s.match(/각각 (\d+)/)[1]; return n * k + d * k; }, s => { const n = +s.match(/분모가 (\d+)인 진분수/)[1], k = +s.match(/나타내었어요\. 분모가 (\d+)/)[1]; return cnt(1, n - 1, x => red([x, n])[1] === k); }],
  g514c: [s => { const [[a, b], [, d]] = fracs(s); return l0(b, d) * a / b; }, s => { const [[a, b], [c, d]] = fracs(s), l = l0(b, d); return Math.abs(a * l / b - c * l / d); }, s => { const k = +s.match(/(\d+)\/□/)[1], [n, d] = fracs(s).at(-1); return last(1, 200, x => k * d > n * x); }],
  g514d: [s => red([Math.round(nums(s)[0] * 1000), 1000])[1], s => { const v = nums(s), m = +s.match(/분모가 (\d+)/)[1]; return Math.round(v[0] * m * 1e6) / 1e6; }, s => { const k = +s.match(/0\.□(\d)/)[1], [n, d] = fracs(s)[0]; return sum(R(0, 9).filter(x => (10 * x + k) / 100 > n / d)); }],
  g515a: [s => sum(vals(s)), s => sum(vals(s)), V((a, b) => solve(1, 60, n => near(n / a + n / b, 1)))],
  g515b: [s => { const v = vals(s); return max(v) - min(v); }, s => { const [a, b, c] = vals(s); return a + b - c; }, s => { const m = +s.match(/□\/(\d+)/)[1], v = fracs(s).map(x => x[0] / x[1]); return last(1, 99, x => v[0] - x / m > v.at(-1) + 1e-9); }],
  g515c: [s => { const [a, b] = vals(s); return a + b; }, V((p, a, b) => p - a - b), V((t, d) => (t + d) / 2)],
  g516a: [V(a => 4 * a), s => { const a = nums(s)[0], [m, n] = [...s.matchAll(/정([삼사오육칠팔구십])각형/g)].map(x => KN[x[1]]); return a * m / n; }, V((a, b, c, d) => a + b + b + (a - c) + c + d + d)],
  g516b: [s => (/ m² =/.test(s) ? nums(s)[0] * 10000 : nums(s)[0] / 10000), V((a, b) => solve(1, 99, x => x * x === a * b)), V((a, _, t) => solve(1, a, x => a * a + a * a - x * x === t))],
  g516c: [V((s, a) => s / a), V((a, h, c) => solve(1, 900, x => c * x / 2 === a * h)), V((a, b) => area([[0, b], [a / 2, 0], [a, b / 2]]))],
  g516d: [V((s, a) => solve(1, 99, x => a * x / 2 === s)), V((d, h, s) => solve(1, 99, x => (x + x + d) * h / 2 === s)), V((a, b) => 2 * (a / 2 + b / 2))],
  g521a: [s => { const v = nums(s), [a, b] = v.slice(-2); return v.slice(0, -2).filter(x => x > a && x <= b).length; }, V((b, n) => solve(0, 200, x => cnt(x + 1, b - 1, () => true) === n)), s => { const [a, b] = s.match(/백의 자리 숫자는 (\d) 이상 (\d+)/).slice(1).map(Number), [c, d] = s.match(/십의 자리 숫자는 (\d) 초과 (\d)/).slice(1).map(Number), e = +s.match(/일의 자리 숫자는 (\d)/)[1]; return cnt(100, 999, x => { const h = Math.floor(x / 100), t = Math.floor(x / 10) % 10; return h >= a && h < b && t > c && t <= d && x % 10 < e; }); }],
  g521b: [s => { const n = nums(s)[0], u = /천의/.test(s) ? 1000 : 100, a = n - n % u; return a + a + (n % u * 2 >= u ? u : 0); }, V(n => { const u = 100, c = n - n % u + u; return c + (n % u >= 50 ? c : c - u); }), s => { const t = nums(s)[0], u = /십의/.test(s) ? 10 : 100; return last(1, t, x => x - x % u + (x % u ? x - x % u + u : x) === t); }],
  g521c: [s => { const [, k, n] = nums(s).length > 2 ? nums(s) : [0, ...nums(s)]; return Math.floor(n / k); }, V((a, n) => { while (n > a) n -= a; return a - n; }), V((a, k) => last(1, a + 200, x => Math.floor((x + 50) / 100) * 100 === a) * k)],
  g522a: [s => nums(s)[0] * vals(s)[1], s => nums(s)[0] * (1 - vals(s)[1]), s => { const r = vals(s)[0], h = +s.match(/공을 (\d+) cm/)[1]; return h + h * r * 2 + h * r * r * 2; }],
  g522b: [s => { const [a, b] = fracs(s); return a[1] * b[1]; }, s => vals(s).reduce((a, b) => a * b), s => { const a = fracs(s)[0][1], n = fracs(s).at(-1)[1]; return cnt(1, 500, x => a * x < n); }],
  g522c: [s => { const [a, b] = vals(s); return a * b; }, s => { const [m, t] = vals(s).length > 1 ? vals(s) : nums(s); return (t - m) * m; }, s => { const [a, b, t] = vals(s); return (a + b) * t; }],
  g523a: [V((a, b, c) => 360 - a - b - c), V((a, b, c) => { if (a * a + b * b !== c * c) throw new Error('직각'); return a * b; }), V((a, b) => { const r = x => x * Math.PI / 180, c = 180 - a - b, AB = Math.sin(r(c)) / Math.sin(r(b)), A = [AB * Math.cos(r(a)), AB * Math.sin(r(a))], x = .5, y = A[1] / (A[0] - 1) * (x - 1); return Math.round((180 - 2 * Math.atan2(y, x) * 180 / Math.PI) * 1e6) / 1e6; })],
  g523b: [s => 2 * sum(nums(s)), V((a, b) => (540 - a - b - b) / 2), V((a, _, p, q) => a * a - 4 * p * q / 2)],
  g523c: [V(s => s + s), V((a, p, q) => a + p / 2 + q / 2), V((c, p, a) => { const b = p / 2 - a; return area([[c, 0], [a, 0], [a, b - c], [a - c, b - c], [a - c, b], [0, b], [0, c], [c, c]]); })],
  g524a: [tf, V((a, m, b, n) => a * m - b * n), s => { const L = perms(cards(s)).map(([a, b, c]) => (a + b / 10) * c); return max(L) - min(L); }],
  g524b: [tf, V((a, t) => (t - a) * a), V((a, b, w) => a * b - 2 * a * w - 2 * (b - 2 * w) * w)],
  g524c: [tf, V((_, p) => p / 0.01 * 10), V(p => p * 10 * 0.01 + p * 0.1 * 100)],
  g525a: [V(p => p / 4 * 12), V((a, b, c) => 2 * (a * b + b * c + a * c) - 2 * a * b), V((a, b, c, d) => cnt(1, a, x => x % d === 0) * cnt(1, b, x => x % d === 0) * cnt(1, c, x => x % d === 0))],
  g525b: [s => nums(s)[0] * (/실선/.test(s) ? 12 - 3 : /점선/.test(s) ? 3 : /면은/.test(s) ? 6 / 2 : 8 - 1), V(t => (t / 9) ** 2), V((p, q, r) => one(R(1, 150).filter(a => p % a === 0 && r % a === 0 && (p / a) * (r / a) === q).map(a => a + p / a + r / a)))],
  g525c: [V(p => p / (6 * 4 - 5 * 2)), (s, h) => { const f = face(h); return max(f.map(a => a[0] + f.find(b => b[1] === 7 - a[1])[0])); }, (s, h) => max(corner(h)) - min(corner(h))],
  g526a: [s => sum(nums(s).slice(0, 4)) / 4, s => { const v = nums(s); return v.filter(x => 6 * x > sum(v)).length; }, V((m, a, b) => solve(1, 200, x => x + (x - a) + (x - a - b) === 3 * m))],
  g526b: [V((t, p) => t / p), V((n, a, b) => (n * a + b) / (n + 1)), V((s, a, b) => 2 * s / (s / a + s / b))],
  g526c: [V(n => solve(1, n, x => x === n - x)), V((a, b, c) => solve(1, 99, x => a + x === b + c)), s => { const v = nums(s), [a, b, k] = v; return solve(1, b, x => a - k + x === b - x); }],
};
void eq; void make;

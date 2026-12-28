// 4차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums } from './oracle345.mjs';
import { R, sum, V, P, max, min, solve, one, perms, fracs, cards, ngs, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-6, rnd = (x, p) => Math.floor(x * 10 ** p + 0.5 + 1e-9) / 10 ** p, last = a => a.at(-1), KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, ng = s => KN[s.match(/(십이|십일|[삼사오육칠팔구십])각/)[1]];
const pr = n => ({ 면: n + 2, 모서리: 3 * n, 꼭짓점: 2 * n }), py = n => ({ 면: n + 1, 모서리: 2 * n, 꼭짓점: n + 1 }), wd = s => [...s.matchAll(/(면|모서리|꼭짓점)의 수/g)].map(m => m[1]), count = (a, b, f) => R(a, b).filter(f).length;
const grid = h => [...h.matchAll(/<tr>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td>(\d+)</g)].map(m => +m[1])), FR = g => g[0].map((_, i) => max(g.map(r => r[i]))), SD = g => g.map(max), circ = r => 2 * P * r, area = r => P * r * r, m1 = (s, r) => +s.match(r)[1];
const integral = v => near(v, Math.round(v));
/* 전개도 둘레: 칸을 1 cm 정사각형으로 칠해 바깥 변을 센다 */
const netEdge = (a, b, h) => { const S = new Set(), put = (x, y, w, t) => R(x, x + w - 1).forEach(i => R(y, y + t - 1).forEach(j => S.add(i + ',' + j))); put(0, 0, 2 * (a + b), h); put(0, -b, a, b); put(0, h, a, b); let c = 0; for (const k of S) { const [x, y] = k.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([p, q]) => { if (!S.has((x + p) + ',' + (y + q))) c++; }); } return c; };
export const O4D = {
  c1u1: [s => nums(s)[0] / ng(s), V((a, m, b, n) => a / m - b / n), V((a, lo, hi) => count(1, 400, x => x / a > lo && x / a < hi))],
  c1u2: [s => vals(s)[0] / ng(s), V((a, n, m) => a / n * m), s => { const [a, b] = fracs(s).map(x => x[0] / x[1]); return count(1, 200, x => a / x > b + 1e-12); }],
  c1u3: [V((n, a) => a / n), V((a, n) => a * 2 / n), V((a, b, _, _2, v) => v / b * a * a / b)],
  c1u4: [V((n, a) => a / n), V((a, b, n) => a * b * 2 / n), V((L, n, x, m, y) => L / (x / n + y / m))],
  c2u1: [s => { const [a, b] = wd(s), p = pr(ng(s)); return p[a] - p[b]; }, V(v => solve(3, 60, n => pr(n).꼭짓점 === v, n => pr(n).모서리)), s => { const n = ng(s), w = last(wd(s)); return pr(3)[w] + pr(n - 1)[w]; }],
  c2u2: [s => { const p = py(ng(s)); return sum(wd(s).map(w => p[w])); }, V(v => solve(3, 60, n => py(n).면 === v, n => py(n).모서리)), s => { const p = pr(ng(s)); return sum(wd(s).map(w => p[w])); }],
  c2u3: [V((a, h) => 2 * a + 2 * h), s => { const [p, h] = nums(s); return (p / 2 - h) / ng(s); }, V((a, b, h) => netEdge(a, b, h))],
  c3u1: [s => nums(s)[0] / ng(s), V((n, a, m, b) => a / n - b / m), V((n, t, _, m) => 60 - t / n * m)],
  c3u2: [V((a, n) => a / n), V((n, _, q) => q * n * n), V((a, n) => sum(R(1, 9).filter(x => x / 10 > a / n + 1e-9)))],
  c3u3: [s => nums(s)[0] / ng(s), V((n, a, c) => c / (a / n)), V((_, m, d) => count(1, m, x => !integral(x / d) && integral(10 * x / d)))],
  c3u4: [V((a, b) => rnd(a / b, 2)), V((n, a, m) => rnd(a / n, 1) * m), s => { const [a, d] = nums(s), k = m1(s, /소수 (\d+)째 자리까지/); let r = a % d, t = 0; for (let i = 0; i < k; i++) { t += Math.floor(r * 10 / d); r = r * 10 % d; } return t; }],
  c4u1: [s => { const [a, b] = nums(s); return /‘\d+에 대한/.test(s) ? b : a; }, V((t, p, d) => t - p * d), V((a, b, c) => 2 * (a + b) + 2 * (a - c))],
  c4u2: [V((n, m) => m / n), V((a, r, k) => (r * a + k) / a), s => { const [t, b] = nums(s), r = vals(s)[2]; return solve(1, 400, x => near((b + x) / (t + x), r)); }],
  c4u3: [V(n => n / 100), V((w, a) => a / (w + a) * 100), V((p, a, q) => solve(1, 900, x => near((a * p / 100 + x) / (a + x), q / 100)))],
  c4u4: [V((a, _, p) => a / 100 * p), V((a, p, k) => Math.abs(a * p / 100 - k)), V((a, n, r, m, s) => { const p = a + a * r / 100; return Math.round(p * m + (p - p * s / 100) * (n - m) - a * n); })],
  c5u1: [V((l, p) => l / 100 * p), V((p, q) => 360 * p / 100 - 360 * q / 100), V((c, d, a, b) => (100 - c - d) / (a + b) * a)],
  c5u2: [V((n, p, q) => n * p / 100 - n * q / 100), V((p, a, q) => a / p * q), V((b, d, p) => (b + d) / p * 100 - b - b - d)],
  c6u1: [V((v, s) => v / s), V((a, b, h, c, _, d) => b * (a * h - c * d)), V((A, a, B, b) => { let x = a, y = b; const f = z => A * (a - z) - B * (z - b); x = b; y = a; for (let i = 0; i < 60; i++) { const z = (x + y) / 2; if (f(z) > 0) x = z; else y = z; } return Math.round(x * 1e6) / 1e6; })],
  c6u2: [V((a, n) => a * a * a * n), V((v, k) => solve(1, 40, x => x ** 3 === v, x => (x * k) ** 3)), V((s, k) => solve(1, 99, x => 6 * x * x === s * k, x => x ** 3))],
  c6u3: [V((a, h) => 2 * a * a + 4 * a * h), V((a, b, c) => solve(1, 60, x => 6 * x * x === 2 * (a * b + b * c + a * c))), V((a, k, b, m) => 6 * a * a - 3 * b * b * k + 3 * b * b * k - m * b * b + 5 * b * b * m)],
  c6u4: [V(a => Math.round(a * 1e6)), V((a, b) => a + b / 1e6), V((a, b, c, v, n) => a / 100 * b * (c / 100) - v * n / 1e6)],
  d1u1: [s => fracs(s)[1][0], s => { const [a, b] = fracs(s); return max(R(1, 99).filter(x => a[0] / b[0] > x)); }, s => { const L = perms(cards(s)).map(p => p[0] / p[1]); return max(L) + min(L); }],
  d1u2: [s => { const [a, b] = vals(s); return a / b; }, s => { const [a, b, c] = vals(s); return b / a * c; }, s => { const [a, , b, v] = vals(s); return (v - b) / a / a; }],
  d1u3: [V((_, a, w) => w / a), V((l, a) => l / a + 1), s => { const n = nums(s)[0], d = m1(s, /□\/(\d+)/); return count(1, d - 1, x => integral(n * d / x)); }],
  d1u4: [V((a, _, b) => a / b), V((a, b) => a * 2 / b), V((p, q) => 1 / (p * q))],
  d2u1: [V((t, a, k) => t - a * k), s => { const [k] = nums(s), n = m1(s, /계단이 (\d+)층일/); return k * sum(R(1, n)); }, V((a, b, c) => sum(R(1, a).flatMap(x => R(1, b).flatMap(y => R(1, c).map(z => (x === a || y === b || z === c ? 1 : 0))))))],
  d2u2: [V((_, w) => solve(1, 40, n => n * n === w, n => n ** 3)), V((a, b, c) => c ** 3 - a ** 3 - b ** 3), V(t => one(R(2, 20).flatMap(a => R(a + 1, 20).filter(b => a ** 3 + b ** 3 === t).map(b => a + b))))],
  d2u3: [(s, h) => grid(h).flat().filter(x => x >= nums(s.split('썼어요.')[1])[0]).length, s => { const v = nums(s.split('썼더니')[1]), k = v.pop(), t = v.pop(); return (t - sum(v)) / (k + 1) * k; }, s => { const [, , a, , b, , c, , d] = nums(s), L = [a - b, b - c, c - d, d]; return /짝수/.test(s) ? L[1] + L[3] : L[0] + L[2]; }],
  d2u4: [(s, h) => max(grid(h)[/앞쪽/.test(s) ? 1 : 0]), (s, h) => { const g = grid(h), [, i, k] = s.match(/왼쪽에서 (\d)번째 자리에 쌓기나무를 (\d)개/).map(Number); g[1][i - 1] += k; return sum(FR(g)); }, (s, h) => { const g = grid(h), f = FR(g), d = SD(g); let c = 0; g.forEach((r, y) => r.forEach((v, x) => { while (v + 1 <= f[x] && v + 1 <= d[y]) { v++; c++; } })); return c; }],
  d3u1: [V((b, t) => t / b), V((a, x, b, y) => x / a - y / b), V((_, v, l, t) => (l + t) / v)],
  d3u2: [V((s, a) => s / a), V((a, b, c) => a * b / c), V((b, B, d) => solve(1, 200, x => near(x - x * b / B, d)))],
  d3u3: [V((s, a) => s / a), V((h, m, d) => d / (60 * h + m) * 60), V(n => sum(R(1, 9).filter(x => integral(n / (x / 10)))))],
  d3u4: [V((a, b) => rnd(a / b, 1)), V((a, n) => Math.ceil(a / n - 1e-9)), V((lo, hi, a, r, b, s) => { const L = R(lo * 10 + 1, hi * 10 - 1).filter(x => x % (10 * a) === Math.round(r * 10) && x % (10 * b) === Math.round(s * 10)); return one(L) / 10; })],
  d4u1: [s => { const [a, b] = vals(s), k = last(nums(s)); return a / b * k; }, V((r, q) => r * q), V((a, b, c, d, y) => a / b * (c / d) * y)],
  d4u2: [V((b, a, c) => b * a / c), V((a, b, c, m) => c * b / a + m), V((a, b, m, x, y) => solve(1, 60, k => near(a * k / (b * k + m), x / y), k => a * k + b * k))],
  d4u3: [V((a, b, c) => c / a * b), V((m, d, h, x) => d * (60 * h + x) / m), V((a, b, t, r, u) => a * (r / t) * u / b)],
  d4u4: [V((t, a, b) => Math.abs(a - b) * t / (a + b)), V((a, b, t) => t * a / (a + b)), V((S, a, b, c, d) => S * a / (a + b) * c / (c + d))],
  d5u1: [V(circ), V((d, g) => P * d / g), s => { const [a, , r, , w, n] = nums(s); return n * ((2 * a + circ(r + w)) - (2 * a + circ(r))); }],
  d5u2: [V(c => c / P / 2), V((l, s) => (l - s) / P / 2), s => sum([...s.matchAll(/([\d.]+) cm(?=[,일])/g)].map(m => +m[1])) / P / 2],
  d5u3: [V(area), V(x => area(x / P)), V((a, s) => solve(1, 60, r => near(area(r + a) - area(r), s)))],
  d5u4: [V((r, n) => area(r) * n), V((a, m, n) => a * a - m * area(a / n / 2)), V(a => 4 * area(a / 2) / 2 - a * a)],
  d6u1: [V(r => 2 * area(r)), V((s, h) => s / h / P / 2), V(p => area(p / 4 / P / 2))],
  d6u2: [V((d, h) => 2 * d + 2 * h), V(s => 2 * Math.sqrt(s / P)), V((A, h, r, k) => 2 * A + 2 * h + 2 * k + 2 * r + (2 * A - 2 * r))],
  d6u3: [V((r, h) => 2 * r * h / 2), V(p => circ(p / 3 / 2)), V((a, b, c) => { const t = a * b / c; return 2 * (c * t / 2); })],
  d6u4: [V(area), V((r, n) => circ(r) * 2 * r * n), V(s => solve(1, 60, r => near(4 * r * r - area(r), s)))],
};
void calc; void divs; void g0; void l0; void ngs;

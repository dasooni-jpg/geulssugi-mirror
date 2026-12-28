// 5차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums } from './oracle345.mjs';
import { R, sum, V, P, max, min, solve, one, perms, fracs, cards, ngs, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-6, rnd = (x, p) => Math.floor(x * 10 ** p + 0.5 + 1e-9) / 10 ** p, last = a => a.at(-1), KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, ng = s => KN[s.match(/(십이|십일|[삼사오육칠팔구십])각/)[1]];
const pr = n => ({ 면: n + 2, 모서리: 3 * n, 꼭짓점: 2 * n }), py = n => ({ 면: n + 1, 모서리: 2 * n, 꼭짓점: n + 1 }), wd = s => [...s.matchAll(/(면|모서리|꼭짓점)의 수/g)].map(m => m[1]), count = (a, b, f) => R(a, b).filter(f).length;
const grid = h => [...h.matchAll(/<tr>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td>(\d+)</g)].map(m => +m[1])), FR = g => g[0].map((_, i) => max(g.map(r => r[i]))), SD = g => g.map(max), circ = r => 2 * P * r, area = r => P * r * r, m1 = (s, r) => +s.match(r)[1];
const integral = v => near(v, Math.round(v));
/* 전개도 둘레: 칸을 1 cm 정사각형으로 칠해 바깥 변을 센다 */
const netEdge = (a, b, h) => { const S = new Set(), put = (x, y, w, t) => R(x, x + w - 1).forEach(i => R(y, y + t - 1).forEach(j => S.add(i + ',' + j))); put(0, 0, 2 * (a + b), h); put(0, -b, a, b); put(0, h, a, b); let c = 0; for (const k of S) { const [x, y] = k.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([p, q]) => { if (!S.has((x + p) + ',' + (y + q))) c++; }); } return c; };
const memo = {}, range9 = (f, s) => memo[f + '/' + s] ??= (() => { let a = 1e9, b = 0; const c = Array(9).fill(1); const go = (i, t) => { if (i === 9) { const g = [c.slice(0, 3), c.slice(3, 6), c.slice(6)]; if (String(FR(g)) === String(f) && String(SD(g)) === String(s)) { a = Math.min(a, t); b = Math.max(b, t); } return; } for (let v = 1; v <= Math.min(f[i % 3], s[Math.floor(i / 3)]); v++) { c[i] = v; go(i + 1, t + v); } }; go(0, 0); return b - a; })();
export const O5D = {
  c1u1: [V((n, a) => a / n), V((a, b, n) => (a + b) / n), s => { const [a, b, v] = vals(s); return solve(1, 200, x => near(x / a + x / b, v)); }],
  c1u2: [s => { const [a, b] = vals(s); return a * b; }, s => { const [a, n, b, m] = vals(s); return max([a / n, b / m]); }, s => { const [m, n, v] = vals(s); return v / (1 / m - 1 / n); }],
  c1u3: [s => { const [n, v] = vals(s); return v / n; }, s => { const [a, k, n] = vals(s); return a * k / n; }, s => { const [S, a, b] = vals(s); return S / ((a + b) / 2); }],
  c1u4: [s => { const [n, a] = vals(s); return a / n; }, s => (vals(s)[0] / 4) ** 2, s => { const [l, n, r] = vals(s); return n * l / (l - r) - n; }],
  c2u1: [s => sum([...s.matchAll(/(십이|십일|[삼사오육칠팔구십])각/g)].map(m => pr(KN[m[1]]).면)), V(f => solve(3, 99, n => pr(n).면 === f, n => pr(n).모서리 - pr(n).꼭짓점)), V(d => solve(3, 99, n => pr(n).모서리 - pr(n).면 === d, n => pr(n).꼭짓점))],
  c2u2: [V(v => solve(3, 99, n => py(n).꼭짓점 === v)), V((e, f) => solve(3, 60, n => py(n).모서리 === e, n => py(n).꼭짓점) + solve(3, 60, n => py(n).면 === f, n => py(n).꼭짓점)), V(t => solve(3, 60, m => pr(m).모서리 + py(m + 1).모서리 === t && pr(m).면 === py(m + 1).면, m => pr(m).꼭짓점))],
  c2u3: [V((a, b) => a + a + b), V((a, b, c, h) => a * h + b * h + c * h), s => { const n = ng(s), [t, h] = nums(s); return (t - n * h) / 2 * h; }],
  c3u1: [V((a, n) => a / n), V((a, b, n) => a / n + b / n), V((a, b, d) => d / (1 / a - 1 / b))],
  c3u2: [V((a, n) => a / n), s => { const [p, q] = nums(s), [n, m] = [...s.matchAll(/([삼사오육칠팔구])각/g)].map(x => KN[x[1]]); return p / n - q / m; }, V((l, k) => l / (k / 2 - 1))],
  c3u3: [V((n, a) => a / n), V(p => p / 4 * (p / 4)), V((m, a, n, b, v) => v / (a / m + b / n))],
  c3u4: [V((b, a) => rnd(a / b, 0)), V((a, m, b, n) => rnd(a / m, 1) - rnd(b / n, 1)), V((n, q) => { const L = R(1, n * (q + 2)).filter(x => rnd(x / n, 0) === q); return L[0] + last(L); })],
  c4u1: [s => nums(s)[0], V((a, k) => a + a + k), V((t, a, x, y) => t + x - y)],
  c4u2: [V((m, r) => m * r), V((m, r) => m / r - m), s => { const [a, b] = fracs(s)[0], d = m1(s, /가보다 (\d+)/); return solve(1, 500, y => near(y - y * a / b, d), y => y + y * a / b); }],
  c4u3: [V((n, m) => m / n * 100), V((a, p, b, q) => a / 100 * p + b / 100 * q), V((p, q) => (1 + p / 100) * (1 - q / 100) * 100)],
  c4u4: [V((a, b) => (b - a) / a * 100), V((a, p, n, M) => M - (a - a * p / 100) * n), V((c, p, q) => c * (1 + q / 100) / (1 - p / 100))],
  c5u1: [V(p => p * 360 / 100), V((g, l) => l * g / 360), V((e, k, m) => solve(1, 60, c => near(c + c * m + c * m * k, 100 - e), c => c * m * k))],
  c5u2: [V((n, g) => n / 360 * g), V((p, q, d) => d / ((p - q) / 100)), V((n, p, m, q) => (n * p / 100 + m * q / 100) / (n + m) * 100)],
  c6u1: [V((a, b, c, n) => a * b * c * n), V((p, h) => (p / 4) ** 2 * h), V((a, b, c) => Math.sqrt(a * b * c))],
  c6u2: [V((a, b) => a ** 3 - b ** 3), V((a, b, c) => solve(1, 60, n => n ** 3 === a * b * c)), V((v, n) => n * 6 * Math.cbrt(v / n) ** 2)],
  c6u3: [V(s => s + s), V(a => 2 * 2 * (a * a + 2 * a * a / 2)), V((a, n, x, y, z) => { if (n !== x * y * z) throw new Error('개수'); const [p, q, r] = [a * x, a * y, a * z]; return n * 6 * a * a - 2 * (p * q + q * r + p * r); })],
  c6u4: [V((a, b, c) => a * 100 * b * 100 * c * 100), V((v, p) => v * 1e6 / p), V((a, b, h, k) => Math.ceil(a * b * h / 100 / k - 1e-9))],
  d1u1: [s => { let [[a, d], [b]] = fracs(s), c = 0; while (a > 0) { a -= b; c++; } return c; }, s => { const v = vals(s); return max(v) / min(v); }, s => { const d = m1(s, /□\/(\d+)/), [b] = fracs(s)[0]; return sum(R(1, d - 1).filter(x => integral(x / b))); }],
  d1u2: [s => { const [a, b] = vals(s); return a / b; }, s => { const [a, b, c] = vals(s); return a * b / c; }, s => { const [p, a, q] = vals(s); return a / (q - p); }],
  d1u3: [s => { const [S, a] = vals(s); return S / a; }, s => { const [a, n, b] = vals(s); return n / a * b; }, s => { const [a, p, b, q] = vals(s); return count(1, 300, x => x > a / p + 1e-9 && x < b / q - 1e-9); }],
  d1u4: [s => { const [b, a] = vals(s); return a / b; }, s => { const [a, w, n] = vals(s); return n / w * a; }, s => { const [l, a, b] = vals(s); return l / (a + b); }],
  d2u1: [s => { const [, , a, , , k, , , m] = nums(s); return a + (a - k) + (a - k - m); }, V((a, b, c) => a * b * c - 4 * c), s => { let t = m1(s, /쌓기나무 (\d+)개로/), k = 1; while (t >= k * k) { t -= k * k; k++; } return t; }],
  d2u2: [V(t => solve(1, 40, n => n ** 3 === t, n => n * n)), V((n, a, b) => n ** 3 - a * b * n), V(t => { for (const _ of [1, 2]) t -= max(R(1, 20).map(n => n ** 3).filter(x => x <= t)); return t; })],
  d2u3: [(s, h) => max(grid(h).flat()) - min(grid(h).flat()), (s, h) => { const v = grid(h).flat(), M = max(v); return sum(v.map(x => M - x)); }, s => { const [t, k] = nums(s), a = m1(s, /3을 쓴 칸은 (\d+)칸/); return one(R(0, k - a).filter(x => x + 2 * (k - a - x) + 3 * a === t)); }],
  d2u4: [(s, h) => sum(FR(grid(h))) - grid(h).flat().length, (s, h) => { const i = m1(s, /왼쪽에서 (\d)번째/) - 1; return sum(grid(h).map(r => max(r.filter((_, j) => j !== i)))); }, s => { const v = nums(s.split('앞에서 보면')[1]); return range9(v.slice(0, 3), v.slice(3, 6).reverse()); }],
  d3u1: [V((a, b) => a / b), V((b, c, d) => c / b / d), s => { const [a, b, , g] = nums(s); return (a - b) * 2 / g; }],
  d3u2: [V((b, w) => w / b), V((S, b) => S * 2 / b), V((k, p) => { const a = p / 2 / (1 + k); return a * a * k; })],
  d3u3: [V((a, b) => a / b), s => { const [l, a] = nums(s); return l / a / ng(s); }, V((x, y, d) => solve(1, 300, n => near(n / x - n / y, d)))],
  d3u4: [V((a, b) => rnd(a / b, 0)), V((a, b) => { let t = Math.round(a * 10); while (t >= Math.round(b * 10)) t -= Math.round(b * 10); return t / 10; }), V((a, b, q, r) => rnd((b * q + r) / a, 2))],
  d4u1: [V((a, b, c) => b / a * c), V((a, b, c) => b * b / (a * a) * c), V((a, b, c) => ((a + b) / 2) ** 2 / (a * b) * c)],
  d4u2: [V((a, b, c) => b * c), s => { const [f, c, d] = vals(s); return f * d / c; }, V((m, n, a, b) => solve(m + 1, 300, x => (x - m) * b === (x + n) * a))],
  d4u3: [V((a, b, x) => x / b * a), V((k, _, s) => k * 100000 / s), V((_, s, a, b) => a * s / 100 * (b * s / 100))],
  d4u4: [V((a, b, t) => t / (a + b) * b), V((p, a, b) => p / 2 * a / (a + b) * (p / 2 * b / (a + b))), s => { const [a, b] = nums(s), k = fracs(s)[0][1], v = m1(s, /구슬이 (\d+)개 남/); return v / (1 - 1 / k) / (a / (a + b)); }],
  d5u1: [V((d, k) => P * d + k), V(a => 4 * a - P * a), s => { const r = nums(s)[0], k = /매듭에 쓴/.test(s) ? m1(s, /끈이 (\d+) cm/) : 0; return 3 * 2 * r + circ(r) + k; }],
  d5u2: [V(c => c / P / 2), V((n, l) => l / n / P), V((c, d) => solve(1, 90, r => near(circ(r) + circ(r - d), c)))],
  d5u3: [V(area), V((a, b) => area(min([a, b]) / 2)), V(l => area(l / P / 2) - 2 * area(l / 2 / P / 2))],
  d5u4: [V((r, a) => area(r) + a * a), V(r => area(r) - 4 * (r * r / 2)), V((a, w) => 4 * a * w + 4 * area(w) / 4)],
  d6u1: [V(c => c / P / 2), V((r, h, n) => circ(r) * h * n), V((S, r) => (S - 2 * area(r)) / circ(r))],
  d6u2: [V((r, h) => 2 * r * h), V((a, b) => Math.abs(area(a) - area(b))), V((p, k) => area(p / 2 / (k + 1) * k / 2))],
  d6u3: [V(area), V((S, h) => area(2 * S / h)), V((k, p) => area(p / (2 * k + 2)))],
  d6u4: [V(d => area(d / 2)), V(S => 2 * Math.sqrt(S / P)), V(r => 2 * area(r) + circ(r) * 2 * r)],
};
void one; void netEdge; void g0; void l0; void calc; void divs; void ngs; void perms; void cards; void wd;

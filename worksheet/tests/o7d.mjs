// 7차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums } from './oracle345.mjs';
import { R, sum, V, P, max, min, solve, one, perms, fracs, cards, ngs, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-6, rnd = (x, p) => Math.floor(x * 10 ** p + 0.5 + 1e-9) / 10 ** p, last = a => a.at(-1), KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, ng = s => KN[s.match(/(십이|십일|[삼사오육칠팔구십])각/)[1]];
const pr = n => ({ 면: n + 2, 모서리: 3 * n, 꼭짓점: 2 * n }), py = n => ({ 면: n + 1, 모서리: 2 * n, 꼭짓점: n + 1 }), wd = s => [...s.matchAll(/(면|모서리|꼭짓점)의 수/g)].map(m => m[1]), count = (a, b, f) => R(a, b).filter(f).length;
const grid = h => [...h.matchAll(/<tr>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td>(\d+)</g)].map(m => +m[1])), FR = g => g[0].map((_, i) => max(g.map(r => r[i]))), SD = g => g.map(max), circ = r => 2 * P * r, area = r => P * r * r, m1 = (s, r) => +s.match(r)[1];
const integral = v => near(v, Math.round(v));
/* 전개도 둘레: 칸을 1 cm 정사각형으로 칠해 바깥 변을 센다 */
const netEdge = (a, b, h) => { const S = new Set(), put = (x, y, w, t) => R(x, x + w - 1).forEach(i => R(y, y + t - 1).forEach(j => S.add(i + ',' + j))); put(0, 0, 2 * (a + b), h); put(0, -b, a, b); put(0, h, a, b); let c = 0; for (const k of S) { const [x, y] = k.split(',').map(Number); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([p, q]) => { if (!S.has((x + p) + ',' + (y + q))) c++; }); } return c; };
const memo = {}, range9 = (f, s) => memo[f + '/' + s] ??= (() => { let a = 1e9, b = 0; const c = Array(9).fill(1); const go = (i, t) => { if (i === 9) { const g = [c.slice(0, 3), c.slice(3, 6), c.slice(6)]; if (String(FR(g)) === String(f) && String(SD(g)) === String(s)) { a = Math.min(a, t); b = Math.max(b, t); } return; } for (let v = 1; v <= Math.min(f[i % 3], s[Math.floor(i / 3)]); v++) { c[i] = v; go(i + 1, t + v); } }; go(0, 0); return b - a; })();
const VV = f => s => f(...vals(s)), sq = Math.sqrt, sheet = s => ng(s);
const GX = { 정삼각형: 3, 정사각형: 4, 정오각형: 5, 정육각형: 6, 정팔각형: 8 }, gx = s => [...s.matchAll(/정(?:삼|사|오|육|팔)각형/g)].map(m => GX[m[0]]), dig = (a, b, k) => { let r = a % b, d = 0; for (let i = 0; i < k; i++) { r *= 10; d = Math.floor(r / b); r %= b; } return d; };
export const O7D = {
  c1u1: [s => { const [a, b] = nums(s); return Math.round(a / b / (1 / fracs(s)[0][1])); }, V((a, c, b) => (a - c) / b), V((p, k) => p / 2 / (k + 1))],
  c1u2: [s => { const m = s.match(/× (\d+) = (\d+)\/(\d+)/); return m[2] / m[3] / m[1]; }, s => { const [a, b, n] = vals(s); return (a + b) / n; }, s => { const g = gx(s); return vals(s)[0] / (g[0] + g[1]); }],
  c1u3: [s => { const [a, , n] = vals(s.replace('cm²', '0')); return a / n; }, s => { const [a, n] = vals(s); return a * 2 / n; }, s => { const [x, a, y, b] = vals(s); return sum(R(1, 99).filter(n => n > x / a + 1e-9 && n < y / b - 1e-9)); }],
  c1u4: [s => { const [n, x] = vals(s); return x / n; }, s => { const [a, x, b, y] = vals(s); return x / a + y / b; }, s => { const [a, x, b, y, t] = vals(s); return x / a * t - y / b * t; }],
  c2u1: [V(n => pr(n).꼭짓점 + pr(n).모서리), V(k => solve(3, 99, n => pr(n).모서리 - pr(n).꼭짓점 === k, n => pr(n).면)), s => { const v = [...s.matchAll(/(십이|십일|[삼사오육칠팔구십])각기둥/g)].map(m => KN[m[1]]); return pr(v[0] - 1 + v[1] - 1).모서리; }],
  c2u2: [V(n => py(n).모서리 - py(n).꼭짓점), V(t => solve(3, 99, n => py(n).모서리 + py(n).꼭짓점 === t)), s => { const t = nums(s)[1]; return solve(3, 99, n => 2 * (py(n).면 - 1) + (2 * py(n).모서리 - n) + (2 * py(n).꼭짓점 - n) === t, n => 2 * (py(n).면 - 1)); }],
  c2u3: [s => { const [a, h] = nums(s); return ng(s) * a * h; }, V((p, s, h) => s + s + p * h), V((a, b, c, t) => solve(1, 99, h => a * b / 2 * 2 + a * h + b * h + c * h === t))],
  c3u1: [V((n, x) => x / n), V((a, b) => a * 2 / b), V((p, d) => (p / 2 - d) / 2)],
  c3u2: [V((n, x) => x / n), V((x, a, y, b) => x / a - y / b), s => { const m = s.match(/([\d.]+) ÷ □ < (0\.\d)/); return R(1, 999).find(n => +m[1] / n < +m[2] - 1e-9); }],
  c3u3: [s => nums(s)[0] / fracs(s)[0][1], V((a, b) => a / 4 - b / 5), V((n, a, b) => count(1, 999, x => x / n > a + 1e-9 && x / n < b - 1e-9))],
  c3u4: [V((a, b) => dig(a, b, 1)), V((a, b) => dig(a, b, 2) + dig(a, b, 3)), V((a, b, k) => dig(a, b, k) + (dig(a, b, k + 1) >= 5 ? 1 : 0))],
  c4u1: [V((a, b) => b - a), V((a, b) => a + b + a + b), V((a, d, e) => a + a + d - e)],
  c4u2: [V((b, a) => a / b), V((r, c) => c / r), s => { const [x, y, a] = vals(s); return a / x / y; }],
  c4u3: [V(a => a / 100), V((a, y, b) => y / a * b), V((a, m, n) => (m - n) * a / 100 / m * 100)],
  c4u4: [V((x, a) => x * (100 + a) / 100), V((x, a, z) => (x - x * a / 100 - z) / x * 100), s => { const v = nums(s), x = v[0], a = v[2]; return Math.round(x * (1 + a / 100) ** 2 - x); }],
  c5u1: [V((L, l) => l / L * 100), V((a, b) => (100 - a - b) / 2 / 100 * 360), V((s, d) => solve(1, 99, x => near((x - (s - x)) * 3.6, d)))],
  c5u2: [V((n, k) => k / n * 360), V((c, m) => m * 360 / c), V((x, a, b) => x * a / b)],
  c6u1: [V((a, h) => a * a * h), V((a, b, c, d, e, f) => a * b * c + d * e * f), V((a, b, h, k, m) => (a * b * m - a * b * h) / k)],
  c6u2: [V((a, n) => a * a * a / n), V(s => solve(1, 99, a => 6 * a * a === s, a => a ** 3)), V((a, m, b) => a ** 3 * m / b ** 3)],
  c6u3: [V((a, b, c) => 2 * a * c + 2 * b * c), V((a, b, h) => 2 * (a * b + b * h + a * h) - a * b), V((a, s) => solve(1, 99, h => 2 * a * a + 4 * a * h === s, h => a * a * h))],
  c6u4: [V((_, a, b, c) => a * b * c), V((a, k) => Math.round(a * 1e6 / k)), V((a, b, c, t) => c * t / a / b * 100)],
  d1u1: [s => { const v = nums(s.replace(/\d+\/\d+/g, '')); return v[0] / v[1]; }, s => { const [a, c, b] = vals(s); return Math.round(a / b) + Math.round(c / b); }, s => { const m = s.match(/÷ (\d+)\/(\d+)의 몫은 (\d+)보다 크고 (\d+)보다/).slice(1).map(Number); return count(1, 999, x => x > m[2] * m[0] && x < m[3] * m[0]); }],
  d1u2: [s => { const [x, y] = vals(s); return y / x; }, s => { const [x, y] = vals(s); return 2 * x / y; }, s => { const [a, b] = fracs(s)[0], n = +s.match(/< (\d+)/)[1]; return count(1, 999, x => a / b * x < n - 1e-9); }],
  d1u3: [s => { const [x, n] = vals(s); return n / x; }, s => { const [n, x, m] = vals(s); return n / x / m; }, s => { const [x, n] = vals(s); return n / x / x; }],
  d1u4: [s => { const [x, y] = vals(s); return x / y; }, s => { const [x, y] = vals(s); return Math.floor(x / y + 1e-9); }, s => { const [x, a, b] = vals(s); return x * 2 / (a + b); }],
  d2u1: [V((n, a) => n / a), V((a, b, c) => { let n = 0; for (const x of R(1, a)) for (const y of R(1, b)) for (const z of R(1, c)) if (z === 1 || x === 1 || x === a || y === 1 || y === b) n++; return n; }), V((b, a, k) => solve(3, 99, c => (a - 2) * (b - 2) * (c - 2) === k))],
  d2u2: [V(n => n * n * (n - 1)), V((t, a, _, b) => Math.floor((t - a ** 3) / b ** 3)), V((a, b) => R(1, 9999).find(k => k * a ** 3 >= b ** 3))],
  d2u3: [(s, h) => { const i = ['첫', '두', '세'].indexOf(s.match(/왼쪽에서 (.) 번째/)[1]); return sum(grid(h).map(r => r[i])); }, (s, h) => { const f = grid(h).flat(); return f.filter(x => x >= 1).length + f.filter(x => x >= 3).length; }, (s, h) => { const f = grid(h).flat(), m = sum(f) / f.length; return sum(f.map(x => Math.abs(x - m))) / 2; }],
  d2u4: [(s, h) => sum(SD(grid(h))), (s, h) => { const g = grid(h); return sum(g[0].map((_, i) => { const c = g.map(r => r[i]); return sum(c) - max(c); })); }, (s, h) => { const g = grid(h); return sum(g[0].map((_, i) => { const c = g.map(r => r[i]); return sum(c) - max(c) - (c.length - 1); })); }],
  d3u1: [V((_, a, _2, b) => a / b), V((x, y, s) => x * y / s / s), V((d, _, x, y) => d / (x + y))],
  d3u2: [V((l, w) => w / l), V((s, a) => s * 2 / a), V((p, q, a) => a / p / q)],
  d3u3: [s => { const v = nums(s); return v[0] / v.at(-1); }, V((n, x, w) => n / x * w), V((n, x, m) => n / x + n / x * m)],
  d3u4: [V((a, n) => a - n * Math.floor(a / n + 1e-9)), V((a, n) => { const q = Math.floor(a / n + 1e-9); return q + a - n * q; }), V((a, b, k) => dig(Math.round(a * 10), Math.round(b * 10), k))],
  d4u1: [V((x, b, p) => p * b * 1000 / x), s => { const v = vals(s); return Math.round(v.at(-1) * v[1] / v[0] * 1e6) / 1e6; }, V((a, b, c) => c / a / a * b * b)],
  d4u2: [V((p, a) => p / a), V((a, b, c) => a / b * c), V((a, b) => solve(1, 999, x => x * x === a * b))],
  d4u3: [V((a, p, b) => p / a * b), V((a, d, _, w, e) => e / (d / a) * w), V((p, t) => t / p * 100 - t)],
  d4u4: [V((t, a, b) => t * a / (a + b)), V((t, a, b) => solve(1, 999, x => x < t && x * b === (t - x) * a, x => x * (t - x))), V((a, b, c, d, e) => Math.round(e / (a / (a + b) - c / (c + d))))],
  d5u1: [V(d => d * 2.14), V(r => circ(r) / 4 + r + r), V((a, b, r) => 2 * (a - 2 * r) + 2 * (b - 2 * r) + circ(r))],
  d5u2: [V(c => c / P), V((c, k) => c - circ(k)), s => { const L = nums(s).at(-1); return solve(1, 99, r => near(circ(r) / 4 + 2 * r, L)); }],
  d5u3: [V((r, a) => area(r) - a * a), V(a => solve(1, 99, r => near(area(r), a), circ)), V(L => solve(1, 99, r => near(circ(r) + 2 * r, L), area))],
  d5u4: [V((a, b, r) => a * b - area(r)), V((r, d) => area(r) / 2 - area(d / 2)), V((b, a, L) => area(L) * 3 / 4 + (L > a ? area(L - a) / 4 : 0) + (L > b ? area(L - b) / 4 : 0))],
  d6u1: [V(d => circ(d / 2) * 2), V((r, h) => 2 * area(r) + circ(r) * h), V((a, b, c, d) => 2 * area(a) + circ(a) * b - 2 * area(c) - circ(c) * d)],
  d6u2: [V(a => circ(a)), V(a => circ(a / 2) * a), V((a, b, s) => solve(1, 99, h => 2 * a * h + 2 * b * h === s))],
  d6u3: [V((d, l) => d + l * 2), V((h, s) => circ(s / h)), V((b, a) => area(a) - area(b))],
  d6u4: [V((a, b) => a * 2 + b * 2), V((r, n) => { const a = 2 * r, c = a * n; return 2 * (a * a + a * c + a * c); }), V(L => solve(1, 99, r => near(circ(r) / 2 + 2 * r, L), area))],
};
void [calc, cards, ngs, divs, g0, l0, perms, integral, last, netEdge, range9, sheet];

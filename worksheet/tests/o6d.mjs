// 6차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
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
export const O6D = {
  c1u1: [V((a, b) => a / b), V((a, n, k) => a / n * k), VV((b, c, v) => solve(1, 200, x => near(x / b + x / c, v), x => x / b - x / c))],
  c1u2: [VV((x, k) => x / k), VV((x, a, b) => x / a / b), VV((x, a, y, b) => x / a + y / b)],
  c1u3: [VV((x, y) => x * y), VV((n, w, m) => w / n * m), s => { const v = vals(s.replace('□/12', '')), t = v[0] / v[1]; return count(1, 400, x => x / 12 < t - 1e-9); }],
  c1u4: [VV((x, n) => x / n), VV((a, x, b) => x / a * b), V((a, b, c) => 1 - 1 / a - 1 / b - 1 / c)],
  c2u1: [s => pr(ng(s)).면, V((v, f) => pr(f - 2).모서리 - pr(v / 2).모서리), V((v, t, h) => solve(1, 60, a => v * a + v / 2 * h === t))],
  c2u2: [s => sum([...s.matchAll(/(십이|십일|[삼사오육칠팔구십])각뿔/g)].map(m => KN[m[1]])), s => { const [a, b] = nums(s), n = ng(s); return a * n + b * n; }, V((x, y) => { const L = []; for (let a = 3; a < 40; a++) for (let b = 3; b < 40; b++) if (pr(a).꼭짓점 + py(b).모서리 === x && pr(a).모서리 + py(b).모서리 === y) L.push(py(b).꼭짓점); return one(L); })],
  c2u3: [s => nums(s)[0] * ng(s), V((a, b, h) => 4 * a + 4 * b + 2 * h), s => { const [h, p] = nums(s), n = ng(s), a = (p - 2 * h) / 2 / n; return n * a * 2 + n * h; }],
  c3u1: [V((a, b) => a / b), V((n, t, k) => (t - k) / n), s => { const [m] = nums(s), v = [...s.matchAll(/정([삼사오육칠팔구])각/g)].map(x => KN[x[1]]); return m * v[1] / v[0] - m; }],
  c3u2: [s => { const [a] = vals(s); return a / fracs(s)[0][1]; }, V((n, w, m, k) => w / n * m + k), V((n, _, t, k) => t / (n + k))],
  c3u3: [s => { const [a, b] = fracs(s)[0]; return a / b; }, V((a, b, c, d) => a / b - c / d), s => { const [S, a] = nums(s); return 2 * (a + S / a) / ng(s.split('같은 ')[1]); }],
  c3u4: [s => rnd(nums(s)[0] / ng(s), 1), V((a, b) => Math.abs(rnd(a / b, 1) * b - a)), V((a, b, n, x) => { let r = a % b, t = 0; for (let i = 0; i < n; i++) { r *= 10; if (Math.floor(r / b) === x) t++; r %= b; } return t; })],
  c4u1: [V(a => a), V((a, b, c, d) => b + c), V((a, x, p, q) => a - x + p + q)],
  c4u2: [V((a, b) => a / b), V((a, x, b, y) => Math.abs(x / a - y / b)), V((n, a, k, r) => Math.round(((n + k) * r - a) * 1e6) / 1e6)],
  c4u3: [V((n, p) => n / 100 * p), V((n, a, b) => (n - a - b) / n * 100), V((p, g, w) => solve(1, 99, x => near(x * (g - w), p * g)))],
  c4u4: [V((a, p) => a / 100 * p), s => { const [, a, n, p, c] = [0, ...nums(s)]; return a * n - a * n / 100 * p + c; }, V((c, p, q) => Math.abs(c * (1 + p / 100) * (1 - q / 100) - c))],
  c5u1: [V((a, b, c) => 100 - (a + b + c)), V((l, p, q) => l / 100 * p - l / 100 * q), V((l, g, x, y) => l - g - l * x / 360 - l * y / 360)],
  c5u2: [V((n, p, q) => n / 100 * q), V((n, a, b, c) => n - n / 100 * a - n / 100 * b - n / 100 * c), V((n, p, q) => solve(1, 900, x => near(n * p / 100 - x, n * q / 100 + x)))],
  c6u1: [V((a, b, c, k) => k + a * b * c), V((v, a, b, k) => v - a * b * k), V((a, b, h, k) => a * b * h - a * b * k)],
  c6u2: [V(a => a ** 3 / a ** 2), V((a, b, c) => a ** 3 + b ** 3 + c), V((k, d) => solve(1, 60, a => (a + k) * a * a - a ** 3 === d, a => a ** 3))],
  c6u3: [V(a => a * a * 6), V((v, a, b) => 2 * (a * b + v / b + v / a)), V((a, b, c, k) => 2 * a * b + 2 * b * c + 2 * a * c + 6 * k * k - 2 * k * k)],
  c6u4: [V(a => Math.round(a * 1e6)), V((a, b) => a - b / 1e6), V((k, a, b, h, g) => a * b * (h - g) * 1e6 / k ** 3)],
  d1u1: [s => { const [b, a] = fracs(s); return a[0] / a[1] / (b[0] / b[1]); }, VV((a, b, c, d) => a / b + c / d), VV((a, b) => { while (a >= b - 1e-9) a -= b; return b - a; })],
  d1u2: [VV((a, b) => a / b), VV((a, b, c) => a / b / c), VV((t, w) => (1 - w) / (w / t))],
  d1u3: [VV((k, x) => k / x), VV((n, x, y) => n / x - n / y), VV((x, y, n) => solve(1, 400, t => near(t * x * y, n)))],
  d1u4: [VV((a, b) => a / b), VV((a, k, b) => a * k / b), VV((a, b) => { while (a >= b - 1e-9) a -= b; return a; })],
  d2u1: [V((_, a, __, b, ___, c) => a + b + c), V((a, b, c) => a * b * c - a * b), V((a, b, c) => { let t = 0; for (const x of R(1, a)) for (const y of R(1, b)) for (const z of R(1, c)) if ((x === 1) + (x === a) + (y === 1) + (y === b) + (z === 1) + (z === c) === 2) t++; return t; })],
  d2u2: [V(n => n * n), V((a, b, c) => max(R(1, 20).filter(n => n ** 3 <= a * b * c))), V(t => min(R(1, 20).map(n => n ** 3).filter(x => x >= t)) - t)],
  d2u3: [(s, h) => grid(h).flat().filter(x => x === m1(s, /꼭 (\d)층/)).length, (s, h) => { const [a, b] = grid(h).map(sum); return Math.abs(a - b); }, (s, h) => { const k = m1(s, /높이가 (\d)층보다/); return sum(grid(h).flat().map(x => min([x, k]))); }],
  d2u4: [(s, h) => min(FR(grid(h))), (s, h) => { const g = grid(h); return g.flat().length + sum(FR(g)) + sum(SD(g)); }, (s, h) => { const g = grid(h), f = FR(g), d = SD(g); let c = 0; g.forEach((r, i) => r.forEach((v, j) => { while (v < f[j] && v < d[i]) { v++; c++; } })); return c; }],
  d3u1: [V((a, b) => a / b), V((a, u, b) => (a - u) / b), s => { const [a, b] = nums(s.split('약속해요')[1]); return a / b + a * 10; }],
  d3u2: [V((a, b) => a / b), V((h, a, b) => (a + b) / h), V((a, b, _, __, w) => w / b * a * a / b)],
  d3u3: [V((a, b) => a / b), V((n, a, b) => n / a + n / b), V((n, b) => { const p = Math.round(n / b * 2); return p + 1; })],
  d3u4: [V((a, b) => Math.floor(a / b + 1e-9)), V((a, k, b) => { while (a >= b - 1e-9) a -= b; return a * k; }), V((b, x) => { const L = R(1, 2000).filter(n => near(rnd(n / 10 / b, 1), x)); return (max(L) - min(L)) / 10; })],
  d4u1: [V((a, b, k) => b * k), V((a, k, c) => (a + k) / a * c), s => { const [x, y] = vals(s), c = m1(s, /나타내면 (\d+) :/); return c / (y / x); }],
  d4u2: [V((p, a, b) => p * b / a), V((a, b, x, c, d, y) => b * x / a + c * y / d), V((a, b, c, d, x) => x / a * b / c * d)],
  d4u3: [V((a, b, t) => b / a * t), V((a, b, x, _, p) => x / a * b * (p ?? _)), V((n, d, m) => n * d / m)],
  d4u4: [V((l, a, b) => l / (a + b) * max([a, b])), V((a, b) => 180 / (a + b) * max([a, b])), V((m, a, b, c, d) => Math.abs(m * b / (a + b) - m * d / (c + d)))],
  d5u1: [V(circ), V((r, k) => circ(r + k) - circ(r)), V(a => 4 * P * a / 2 - 4 * a)],
  d5u2: [V(c => c / 2 / P), V((c, k) => c / P * k), V((r, k) => circ(r) * k / P * 4)],
  d5u3: [V(area), V(c => area(c / P / 2) / 2), V((r, w) => area(r + 2 * w) - area(r + w))],
  d5u4: [V(d => area(d / 2) / 2), V((a, b) => a * b + area(a / 2) / 2), s => { const [a] = nums(s); return area(a) / 4 - area(a / 2) / 2; }],
  d6u1: [V((r, h) => circ(r) * h), V((d, h) => 2 * (d * P + h)), V((S, k) => S * k / circ(sq(S / P)))],
  d6u2: [V(r => r + r), V((c, h) => c / P * h), V(S => S * P)],
  d6u3: [V(c => c / P / 2), V((c, l) => c / P + 2 * l), V((r, a, b) => r * a + r * b)],
  d6u4: [V(r => r + r), V((a, b) => area(a) - area(b)), V((r, n) => 2 * r * (2 * r * n) - n * area(r))],
};
void [calc, cards, ngs, divs, g0, l0, perms, integral, last, netEdge, range9, sheet];

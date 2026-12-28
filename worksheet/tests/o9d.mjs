// 9차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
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
const skin = g => { let c = 0; const on = (x, y, z) => z >= 0 && !!g[y] && g[y][x] > z; g.forEach((r, y) => r.forEach((v, x) => { for (let z = 0; z < v; z++) [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(([p, q, w]) => { if (!on(x + p, y + q, z + w)) c++; }); })); return c; };
const redu = v => { for (let q = 1; ; q++) { const p = Math.round(v * q); if (Math.abs(p / q - v) < 1e-9) return [p, q]; } };
export const O9D = {
  c1u1: [VV((a, b) => a / b - 1), VV((a, b, c) => a * b / c), VV((m, s) => (Math.round(s * m) + 1) / 2)],
  c1u2: [VV((a, n) => a / n), VV((x, m, y, n) => x / m - y / n), VV((m, n, s) => s / (1 / m + 1 / n))],
  c1u3: [VV((x, n) => sum(redu(x / n))), VV((x, h, n) => x * h / n), VV((x, y) => (x - y) / 2)],
  c1u4: [VV((x, n) => x / n), VV((a, x) => x / a * 60), VV((x, w, n) => (x - n * w) / (n + 1))],
  c2u1: [V((n, k) => 2 * n * k), s => ng(s) * nums(s)[0] + 2, V((k, s) => 2 * (k - 1) * s / 3 / (k + 1))],
  c2u2: [V((n, k) => 2 * n * k), V(v => v / 2 + 1), V((s, d) => (s - 2 + d / 2) / 2 + 1)],
  c2u3: [s => { const n = ng(s), [a, h] = nums(s); return n * a + a + h + a + h; }, V((t, a) => (t - a) / 2), s => { const n = ng(s), [p, e] = nums(s); return solve(1, 99, a => near(2 * a + p / 2 - a, e / n), a => a * (p / 2 - a) * n); }],
  c3u1: [V((n, x) => x / n), V((a, m, b, n) => a / m - b / n), V((a, x, u, c, b) => x / a * b * c)],
  c3u2: [V((x, n) => x / n), V((a, m, b, n) => 1 - a / m - b / n), s => { const [a, b] = gx(s), x = nums(s)[0]; return x / Math.abs(a - b) * (a + b); }],
  c3u3: [V((b, a) => a / b), V((a, b, c) => a * b / c), V((b, c, t) => solve(1, 99, x => near(x / b + x / c, t)))],
  c3u4: [V((a, b) => rnd(a / b, 2)), V((a, b) => Math.ceil(a * 10 / b) / 10 - Math.floor(a * 100 / b) / 100), V((m, p, n, q) => count(1, 300, x => Math.round(x / m + 1e-9) === p && Math.round(x / n + 1e-9) === q))],
  c4u1: [V((a, b) => b), V((m, r) => m - r), V((t, k, c) => solve(1, 99, b => k * b + b + b + c === t, b => b + c))],
  c4u2: [V((a, b) => b / a), V((r, s) => r * s * s), V((a, x, r, y) => y / (x / a * r))],
  c4u3: [V((a, b) => a * 100 + b), V((p, w, q) => w * p / q), V((p, q, r, m) => m / (100 - p - q + r) * 100)],
  c4u4: [V((a, y, b) => b / a * 100), V((a, b, p) => (a + b) * (1 - p / 100) - a), V((p, a, q, b) => (a + b) / (q - p) * 100)],
  c5u1: [V((a, b) => (a + b) / 3.6), V((L, a, b) => (a - b) / L * 360), V((a, b, c) => 100 - (a + b + c) / 2)],
  c5u2: [V((n, L, x) => n / L * x), V((a, b, m) => m * b / a), V((t, p, n, q) => ((t + n) * q - t * p) / 100)],
  c6u1: [V((a, b, c, k) => a * b * c / k), V((p, a, h) => a * (p / 2 - a) * h), V((p, q, v) => solve(1, 99, k => p * q * k * k * k === v, k => 4 * (k + p * k + q * k)))],
  c6u2: [V((x, y) => x ** 3 / y ** 3), V((a, b, c) => a * b * c - min([a, b, c]) ** 3), V((n, h, m, k) => h + k * m ** 3 / n / n)],
  c6u3: [V((s, p, h) => 2 * s + p * h), V((a, b, c, k) => { const f = (x, y, z) => 2 * (x * y + y * z + z * x); return f(a * k, b * k, c * k) - f(a, b, c); }), V((n, s) => sq(s / (6 * n - 2 * (n - 1))) ** 3)],
  c6u4: [V((a, b) => Math.round((a + b) * 1e6)), V((v, a, b) => v / a / (b / 100) * 100), s => { const [a, b, c, , v] = [...nums(s)].length === 4 ? [...nums(s).slice(0, 3), 0, nums(s)[3]] : nums(s); return Math.ceil(v / (a * b * c / 100) - 1e-9); }],
  d1u1: [VV((a, b) => a / b), VV((a, b, c, d) => a / b - c / d), VV((n, k, s) => s / (k + 1) * k)],
  d1u2: [VV((x, y) => Math.round(x / y)), VV((x, y, z) => (x + y) / z), VV((x, p, y, q) => 1 / (p / x + q / y))],
  d1u3: [VV((a, x) => Math.round(a / x - a)), VV((a, x, b, y) => Math.round(a / x + b / y)), VV((x, s) => (Math.round(s * x) + 1) / 2)],
  d1u4: [VV((y, x) => x / y), VV((s, x) => (x + s / x) * 2), VV((y, d) => d / (1 / y - 1))],
  d2u1: [V((a, b, c, n) => a * b * c - n), V((n, a, b) => Math.floor(n / a / b) + n % (a * b)), V((a, b, m) => solve(3, 60, c => { let k = 0; for (const x of R(1, a)) for (const y of R(1, b)) for (const z of R(1, c)) if ((x === 1) + (x === a) + (y === 1) + (y === b) + (z === 1) + (z === c) === 1) k++; return k === m; }))],
  d2u2: [V((a, k) => a ** 3 * k), V(n => { let k = 0; const on = x => x === 1 || x === n; for (const x of R(1, n)) for (const y of R(1, n)) for (const z of R(1, n)) if (on(x) + on(y) + on(z) < 2) k++; return k; }), V((a, b, c) => a * b * c / g0(g0(a, b), c) ** 3)],
  d2u3: [(s, h) => sum(grid(h).flat().filter(x => x % 2 === 0)), (s, h) => { const k = +s.match(/(\d+)층보다/)[1]; return sum(grid(h).flat().filter(x => x >= k)); }, (s, h) => sum(grid(h).flat().map(x => Math.ceil(x / 2) - Math.floor(x / 2)))],
  d2u4: [(s, h) => max(FR(grid(h))) - min(FR(grid(h))), (s, h) => sum(FR(grid(h))) - sum(FR(grid(h).slice(1))), (s, h) => { const g = grid(h), j = +s.match(/(\d)번째/)[1] - 1, k = +s.match(/지금보다 (\d)/)[1], t = sum(FR(g)) + k; return solve(1, 20, n => { const c = g.map(r => [...r]); c[0][j] += n; return sum(FR(c)) === t; }); }],
  d3u1: [V((y, x) => Math.round(x / y)), V((a, b, c, d) => Math.round(a / b + c / d)), V((k, d) => d / (k - 1) * k)],
  d3u2: [V((y, x) => x / y), V((a, b, c) => (a + b) / c), V((x, m, a, n, b, v) => (v - x) / (a - b))],
  d3u3: [V((a, y) => Math.round(a / y - a)), V((y, x, b) => Math.round(x / y * b)), V((a, o, y, p, z, k) => Math.round(k + (a - k * (y + z)) / y))],
  d3u4: [V((x, n) => Math.floor(x / n + 1e-9) + x - n * Math.floor(x / n + 1e-9)), V((x, n, y, m) => x - n * Math.floor(x / n) + y - m * Math.floor(y / m)), V((n, r, k) => { const x = (7 * n + r) * k; return x - n * Math.floor(x / n + 1e-9); })],
  d4u1: [VV((a, y, q) => Math.round(a / y * q)), VV((x, n) => Math.round(n / x * (1 - x))), VV((p, y, q) => Math.round(y / (p / 100) * q))],
  d4u2: [V((a, b, c, d) => Math.abs(a - d)), V((b, c, d) => b * c / d / 2), V((p, q, k, t) => t / (k + 1) * k * q / (p + q))],
  d4u3: [V((a, b, c) => b * c / a), V((m, x, L, t) => L - x * t / m), V((p, q, d) => p * d / (p - q))],
  d4u4: [V((t, p, q) => t * p / (p + q)), V((t, p, q, m) => t * p / (p + q) - m), VV((p, q, f, r) => Math.round(r / (q / (p + q) + p / (p + q) * f)))],
  d5u1: [V(d => circ(d / 2)), V((d, e, n) => (circ(d / 2) - circ(e / 2)) * n), V((r, k, n) => n * (circ(r + k) - circ(r)))],
  d5u2: [V(c => c / P * 1.5), V(c => c / 2 + c / P), V((L, a, k) => (L - k * circ(a)) / P)],
  d5u3: [V((a, b) => area(a) + area(b)), V(s => sq(s / P) * 8), V((s, c) => { const d = c / P / 2; return area((s + d) / 2) - area((s - d) / 2); })],
  d5u4: [V(r => area(r) - area(r) / 4), V((w, h, r) => w * h - area(r)), s => { const a = nums(s).find(x => x > 5 && x !== P); return solve(1, 99, r => near(area(r) - 2 * area(r / 2), a)); }],
  d6u1: [V(d => area(d / 2)), V(r => 4 * circ(r)), V((k, s) => sq(s / (k + 2) / P))],
  d6u2: [V((a, b) => area(b)), V((p, h) => (p / 2 - h) * P), V((p, k) => { const b = p / 2 / (k + 1); return circ(b) * b * k; })],
  d6u3: [V(r => circ(r)), V((c, p) => (p - c / P) / 2), V((h, s, p) => (p - 2 * s / h) / 2)],
  d6u4: [V((r, k) => 2 * r * k), V(s => 2 * sq(2 * s / P)), V((s, d) => solve(1, 99, a => a < s && near(area(a) - area(s - a), d)))],
};
void [calc, cards, ngs, divs, g0, l0, perms, integral, last, netEdge, range9, sheet];

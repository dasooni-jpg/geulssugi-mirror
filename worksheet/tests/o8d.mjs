// 8차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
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
export const O8D = {
  c1u1: [V((a, b) => a / b), V((a, b, c, d) => a / b + c / d), VV((m, n, d) => d / (1 / m - 1 / n))],
  c1u2: [VV((x, n, u) => Math.round(x / n / u)), VV((n, x) => x / n / n), VV((x, m, n) => x / m - (1 - x) / n)],
  c1u3: [VV((x, n) => x / n), VV((x, a, b) => x / a / b), VV((a, b, c) => (a + b + c) / 2)],
  c1u4: [VV((x, n) => x / n), VV((x, m, n) => x * n / m), VV((x, n, L) => (x * n - L) / (n - 1))],
  c2u1: [V(n => pr(n).모서리 - 2 * n), V(f => solve(3, 99, n => pr(n).면 === f, n => pr(n).모서리 + pr(n).꼭짓점)), V(n => { const a = pr(n), f = a.면 + 1, v = a.꼭짓점 - 1 + 3; return (f + v - 2) + v; })],
  c2u2: [V(m => solve(3, 99, n => py(n).모서리 === m)), V(f => solve(3, 99, n => pr(n).면 === f, n => pr(n).모서리) - solve(3, 99, n => py(n).면 === f, n => py(n).모서리)), V((v, t, a) => { const n = solve(3, 99, k => py(k).꼭짓점 === v); return t / n - a; })],
  c2u3: [V(n => pr(n).면), s => { const L = nums(s)[0]; return L * (gx(s)[0] + 2); }, V((h, s) => solve(1, 99, a => (a + a + 1 + a + 2) * h === s, a => a + 2))],
  c3u1: [V((s, n) => s / n), V((L, b, n) => (L - b * n) / (n + 1)), V(d => d / 9)],
  c3u2: [V((n, x) => x / n), V((n, x, m) => x / n * m), V((s, k) => s / (k + 1) * (k - 1))],
  c3u3: [V((a, b) => a / b), V((a, b, c) => b * c / a), V((k, q) => solve(1, 200, a => near((3 * a + 3) / k, q), a => a + 2))],
  c3u4: [V((n, a) => rnd(a / n, 1)), V((a, b, c, d) => rnd(a / b, 1) + rnd(c / d, 1)), V((a, b, k, m) => dig(a, b, k) + dig(a, b, m))],
  c4u1: [V(a => a * 4), V((a, n, b, m) => b * m), V((a, k) => 2 * a + 2 * a / k)],
  c4u2: [V((b, a) => a / b), V((p, a) => (p / 2 - a) / a), V((w, b, c) => solve(1, 999, x => near(c / (c + x), b / (b + w))))],
  c4u3: [V((n, k) => k / n * 100), V((n, a, b) => n - n * a / 100 - n * b / 100), V((a, b, z) => z / (1 - b / 100) / (1 + a / 100))],
  c4u4: [V((p, a) => a * p / 100), V((p, d) => d / p * (100 - p)), V((x, p, a, b) => Math.abs(x * (1 - p / 100) - x * (1 - a / 100) * (1 - b / 100)))],
  c5u1: [V(a => a / 360 * 100), V((L, a, l) => a + l / L * 100), s => { const [e, p, q, , r] = nums(s); return solve(1, 99, a => near(a + a * q / p + a * r / p, 100 - e), a => a * 3.6); }],
  c5u2: [V((n, p) => n - n * p / 100), V((n, a, b) => n * b / 100 - n * a / 100), V((a, b, m, x) => x / ((100 - a - b) / (m + 1)) * 100)],
  c6u1: [V((v, h) => v / h), V((a, b, c, s) => a * b * c / s), V((a, b, h, o, w, k) => (a * b * k - a * b * h) / w)],
  c6u2: [V((a, v) => a * a * a - v), V(p => (p / 4) ** 3), V((s, d) => solve(1, s, a => a - (s - a) === d, a => a ** 3 + (s - a) ** 3))],
  c6u3: [V(s => s / 6), V((s, k) => s * k ** 2), V((a, b, c, p, q) => 2 * a * b * (p + 1) + 2 * a * c * (q + 1) + 2 * b * c)],
  c6u4: [V((a, h) => a * h / 100), V((a, b) => (a * 100) ** 3 / b ** 3), V((a, b, c, d, e) => a * b * c / d / e)],
  d1u1: [s => { const v = nums(s.replace(/\d+\/\d+/g, ' ')), f = fracs(s).at(-1); return v.at(-1) * f[0]; }, VV((a, n, b, c) => Math.round((a - n * b) / c * 1e6) / 1e6), VV((a, b) => (a + b) / (a - b))],
  d1u2: [VV((a, b) => a / b), VV((a, b) => a / b - b / a), VV((f, d) => d / (f - f * f))],
  d1u3: [VV((n, f) => n / f), VV((f, k, n) => n / f * k), VV((a, b, d) => d / (a - b))],
  d1u4: [VV((x, y) => x / y), VV((x, p, c) => Math.round((x - p) / c * 1e6) / 1e6), VV((h, m, x, z) => Math.round(z / (x / (60 * h + m)) * 1e6) / 1e6)],
  d2u1: [s => { const a = nums(s).at(-1); return a + a / 2 + a / 4; }, s => { const [, a, d, e] = nums(s); let t = 0; for (let x = a; x >= e; x -= d) t += x; return t; }, V((a, b, c) => { let n = 0; for (let x = 1; x <= a; x++) for (let y = 1; y <= b; y++) for (let z = 1; z <= c; z++) if (x === 1 || x === a || y === 1 || y === b || z === 1 || z === c) n++; return n; })],
  d2u2: [V((n, a) => n - a ** 3), V((a, b, c) => a ** 3 / b / c), V(n => solve(1, 60, x => x ** 3 === n, x => (x + 2) ** 3 - x ** 3))],
  d2u3: [(s, h) => sum(grid(h)[0]), (s, h) => sum(grid(h).flat().map(x => x + +s.match(/(\d+)개씩/)[1])), V((s, n) => s - sum(R(1, n - 1)))],
  d2u4: [(s, h) => sum(SD(grid(h))), (s, h) => sum(FR(grid(h).map(r => r.map(x => x - 1)))), (s, h) => { const g = grid(h), a = skin(g); if (!s.includes(`모두 ${a} cm²`)) throw new Error('겉넓이'); return a - 2 * (9 + sum(FR(g)) + sum(SD(g))); }],
  d3u1: [V((a, b, c) => c / (a / b)), V((a, b) => a / b), V((a, o, L) => solve(1, 99, n => near(a * n - o * (n - 1), L)))],
  d3u2: [V((t, s) => s / t), V((a, b, c) => a * b / c), V((a, x, b, y, t) => (x / a + y / b) * t)],
  d3u3: [V((n, a) => n / a), V((n, a, b) => n / a / b), V((n, a, b) => 2 * (n / b + 1) - 2 * (n / a + 1))],
  d3u4: [V((a, b) => rnd(a / b, 2)), V((a, n) => Math.round((a - n * Math.floor(a / n + 1e-9)) * 1000)), V((a, r) => count(1, 300, n => n > r && near(a - r, n * Math.round((a - r) / n)) && Math.round((a - r) / n) > 0))],
  d4u1: [V((x, y, a) => y / (x / a)), V((r, a) => Math.round(a / r)), V((a, b, c, d, x) => Math.round(b * d * x / (a * c)))],
  d4u2: [V((a, b, c) => b + c), V((k, a, b, c) => a * b / c * k), V((a, b) => count(1, a * b, x => a * b % x === 0 && x < a * b / x))],
  d4u3: [V((n, a, m) => a / n * m), V((a, b, c) => c * a / b), V((a, b, c, d) => c * b / a - d)],
  d4u4: [V((n, a, b) => n * b / (a + b)), V((s, a, b) => s * max([a, b]) / (a + b)), V((a, b, s) => solve(1, 60, k => a * k * b * k === s, k => 2 * a * k + 2 * b * k))],
  d5u1: [V(r => circ(r)), V(r => 2 * (circ(r) / 2 + 2 * r)), V((a, b) => circ(a) + circ(b) + circ(a + b))],
  d5u2: [V(c => c / P / 2), V((a, b) => (a - b) / P), V((n, c) => 2 * (c / P * n + c / P))],
  d5u3: [V(a => a / P), V(p => area(p / 8)), V(s => area(sq(s) / sq(2)))],
  d5u4: [V((r, n, k) => area(r) / n * k), V((a, h) => a * h - area(a / 2) / 2), V((r, w, _, k) => (area(r + w) - area(r)) * k)],
  d6u1: [V((c, s) => s / c), V((r, h, w) => w * h - circ(r) * h), V((L, o) => area((L - o) / P / 2))],
  d6u2: [V(r => circ(r)), V((a, b) => circ(a) * b), V((p, q, t) => solve(1, 99, k => 2 * (2 * p * k + q * k) === t, k => circ(p * k) * q * k))],
  d6u3: [V(d => circ(d / 2)), V((l, p) => area((p - 2 * l) / 2)), V((a, h, b) => solve(1, 99, x => near(2 * b * x / 2, 2 * a * h)))],
  d6u4: [V(a => a / 2), V(s => circ(sq(s / 6) / 2)), V((n, a) => 4 * a * n)],
};
void [calc, cards, ngs, divs, g0, l0, perms, integral, last, netEdge, range9, sheet];

// 9차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h, i = 0) => Math.round(barsOf(pics(h)[0])[[...s.matchAll(/‘(.+?)’/g)][i][1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[삼사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; }, ccw = g => rep(g, cw, 3), pal = x => String(x) === [...String(x)].reverse().join('');
const G = s => +(100 * s).toFixed(0);
const place = { 천: 4, 만: 5, 십만: 6, 백만: 7, 천만: 8, 억: 9 }, h15 = (v, i, m) => v[i] + (v[i + 1] - v[i]) * m / 60;
const FF = { 오른쪽: flipH, 왼쪽: flipH, 위쪽: flipV, 아래쪽: flipV }, r3 = x => Math.round(x * 1000) / 1000, F1 = n => [...String(n)].reduce((s, y) => s + +y, 0), F = Math.floor;
export const O9B = {
  g411a: [V(n => n % 1000 - n % 10), V((x, a, y, b, z, c) => x * a + y * b + z * c), V(s => R(10000, 99999).find(x => F1(x) === s))],
  g411b: [V((_, a, _2, b) => 10 * a + b), V((k, a) => a * 1e8 / k / 1e4), s => { const g = [...s.matchAll(/(?:(\d+)억)? ?(?:(\d+)만)? 원/g)].map(m => 10000 * +(m[1] || 0) + +(m[2] || 0)).filter(x => x), [y, x] = g; return x + (x + y) + 2 * (x + y); }],
  g411c: [V((a, b, c, d) => [a, b, c, d].sort((x, y) => x - y)[1]), V((a, d, k, b, e, m) => Math.abs(a + d * k - (b - e * m))), V((d, k, _, n) => n + d * k + d * k)],
  g412a: [V(a => 180 - a), V((n, k) => 360 * k / n), V((x, y, b, c) => x / y * b - c)],
  g412b: [V((a, b, c) => a + b + c), V((a, b, c) => b - c - a), V((t, d) => solve(1, 99, a => a + a + d + a + 2 * d + a + 3 * d === t, a => a + 3 * d))],
  g412c: [V((a, b) => 90 - (180 - a - b)), V((a, b) => 360 - a - (a + b) - 90), V((_, s) => (180 * 4 - s) / 2)],
  g413a: [V((a, b) => a * b), V((a, b, c) => solve(10, 99, x => c * x === a * b)), V((a, t) => R(10, 99).find(x => a * x > t))],
  g413b: [V((n, a) => F(n / a) + n % a), V((n, a, p) => F(n / a) * p), V((a, b, q, r) => { const n = b * q + r; return (n - n % a) / a + n % a; })],
  g413c: [V((a, b, c, d) => a / b - c / d), V((h, n, d) => n - h * d), s => { const m = s.match(/(\d)□(\d)/), c = +s.match(/(\d\d)으?로 나누어떨/)[1]; return solve(0, 9, x => (100 * m[1] + 10 * x + +m[2]) % c === 0); }],
  g414a: [V((a, c) => a + a + a - c), V((t, a, k) => t - 3 * a * k), V((n, p) => solve(1, 99, a => 3 * n * a - 2 * (n - 1) * a === p, a => 3 * a))],
  g414b: [V((a, b, c) => 3 * a + 2 * b + 3 * c), V((k, c) => solve(1, 89, x => x + k * x + c === 90, x => 90 - x)), V((d, e) => solve(1, 60, a => a + a + d + a + d + e === 180, a => Math.abs(a + d + e - 90)))],
  g414c: [V(a => 6 * a - 2 * a), V((p, c) => 4 * (p / 3 + c)), V((n, a, d) => sum(R(1, n).map(i => 3 * (a + (i - 1) * d))))],
  g415a: [(s, h) => (bn(s, h, 0) + bn(s, h, 1)) / stepOf(pics(h)[0]), (s, h) => bn(s, h) + +s.match(/눈금 (\d)칸만큼/)[1] * stepOf(pics(h)[0]), (s, h) => { const v = desc(B(h)); return (v[0] + v[1] - v[2] - v[3]) / stepOf(pics(h)[0]); }],
  g415b: [V((x, y, u) => (x + y) / u), V((m, n) => R(1, 999).find(u => u * m >= n)), V((u, k, t) => solve(1, 99, b => u * b + u * b * k === t, b => b * k))],
  g415c: [(s, h) => max(B(h)) - bn(s, h), (s, h) => { const v = desc(B(h)); return v[3] + v[2]; }, (s, h) => solve(1, 99, x => bn(s, h, 0) - x === bn(s, h, 1) + x)],
  g416a: [V((a, b, c, d) => a + b + c - d), V((a, b, c, d) => a * b / c + d), V((x, y) => solve(1, 99, a => 2 * a + (y - a) === x, a => y - a))],
  g416b: [V((a, b, c) => c * (b / a)), V((a, b, c, d, k) => R(1, 99).find(n => a - (a - b) * (n - 1) < k)), V((p, q) => solve(1, 99, a => p - a + p === q))],
  g416c: [V((a, b, r, a2, b2, r2, a3, b3, r3) => r3 - (r2 - r3)), V((a, b, r, a2, b2, r2, a3, b3, r3, k) => a * b * k - r), s => { const [a, , b] = nums(s).slice(-4); return a * a - b * b; }],
  g421a: [s => { const [x, y] = vals(s); return x - y; }, s => { const v = vals(s).slice(0, 3); return max(v) + min(v); }, s => { const v = vals(s); return v[4] + 2 * v[0] - 2 * v[1]; }],
  g421b: [s => sum(vals(s).slice(0, 3)), s => sum(vals(s).slice(0, 3)), s => { const [x, b] = vals(s); return b + 2 * (b + x); }],
  g421c: [s => { const [x, y, z] = vals(s); return x - y - z; }, s => { const [x, y, z] = vals(s); return x + y - z; }, s => { const d = cards(s), n = +s.match(/분모가 (\d+)/)[1], L = d.flatMap(a => d.filter(b => b !== a).map(b => a * n + b)); return max(L) - min(L); }],
  g422a: [V((a, b) => a + b + b + b + b), V((a, b) => 4 * a * b), V((_, k, c) => solve(1, 89, x => x * k + c + x === 90, x => x * k + c))],
  g422b: [V((a, b, k) => k * (a + b + a + b)), V((a, d, b) => (4 * a + d) / 2 - b), V((k, a, p) => solve(1, 99, u => u + k * u + 2 * a === p, u => k * u))],
  g422c: [V(a => 2 * a), V(a => 180 - a - a), s => 90 + 180 - +s.match(/크기가 (\d+)°일/)[1]],
  g423a: [V((_, a, _2, b) => r3(a / 100 + b / 1000)), V(x => Math.round(x * 1000) % 100 / 1000), V((_, k, _2, _3, t) => r3(t - k / 10 + k / 100))],
  g423b: [V(a => Math.round(a * 1000)), s => { const x = vals(s)[1]; return Math.round(x * 10 * 100); }, s => { const L = perms(cards(s)).map(p => 100 * p[0] + 10 * p[1] + p[2]); return r3(max(L) / 10 - min(L) / 1000); }],
  g423c: [V((_, a, _1, b, _2, c, d) => r3(a + b / 10 + c / 100 + d)), V((a, k, b) => r3(a * k + b)), V((a, b, t) => r3(t - b + a))],
  g423d: [V((a, b) => r3(a - b / 100)), V((a, b, c) => r3(b - a - c)), V((a, b) => max(R(1, 999).filter(x => Math.round(a * 100) - x > Math.round(b * 100))) / 100)],
  g424a: [s => 2 * poly(s)[0] * nums(s)[0], s => { const p = poly(s), v = nums(s); return Math.abs(p[0] * v[0] - p[1] * v[1]); }, s => { const p = poly(s), c = nums(s)[0]; return Math.round(360 - sum(p.map(n => 180 * (n - 2) / n)) - c); }],
  g424b: [s => (poly(s)[0] - 2) * nums(s)[0], s => { const p = poly(s), v = nums(s); return diag(p[0]) * v[0] + diag(p[1]) * v[1]; }, V((d, k) => solve(4, 30, n => diag(n) === d, n => n * k))],
  g424c: [s => { const [a, b, c] = nums(s).slice(-3); return 6 * a + 3 * b + 2 * c; }, V((q, p, l) => l * l / (p * q)), s => { const [h, t] = nums(s).slice(-2); return solve(1, 99, x => 3 * t + 2 * x + x === 6 * h, x => t + 2 * x); }],
  g425a: [(s, h) => { const v = L4(h); return v[1] + v[2] + v[3]; }, (s, h) => { const v = desc(L4(h)); return v[0] - v[1]; }, (s, h) => { const k = +s.match(/(\d+)℃보다/)[1]; return sum(L4(h).filter(x => x > k)); }],
  g425b: [(s, h) => L4(h).filter(x => x > L4(h)[0]).length, (s, h) => { const v = L4(h), d = [1, 2, 3, 4].map(i => Math.abs(v[i] - v[i - 1])); return max(d) - min(d); }, (s, h) => { const v = L4(h); let t = v[4]; for (const i of [1, 2]) t += v[i] - v[i - 1]; return t; }],
  g425c: [V((a, b, k) => a + b * k), V((m, a, n, b, x) => a + (b - a) / (n - m) * (x - m)), V((a, _, p, b, _2, q) => solve(1, 99, t => 10 * a - p * t === 10 * b - q * t, t => 10 * a - p * t))],
  g426a: [V((a, b, c) => a - b + c), V((a, b, k) => a * k + b * k), V((_, a, c, _2, b, d) => solve(1, 99, t => t > c && a * t + b * (t - c) === d))],
  g426b: [s => FF[s.match(/도형을 (오른쪽|왼쪽|위쪽|아래쪽)으로 뒤집/)[1]], s => { const m = s.match(/도형을 (\S+?쪽)으로 (\d)번 뒤집었더니/), b = s.match(/처음 도형을 (\S+?쪽)으로 1번/)[1]; return g => FF[b](rep(g, FF[m[1]], +m[2])); }, s => { const r = +s.match(/(\d)번째 줄/)[1], c = +s.match(/(\d)번째 칸/)[1]; return g => rep(rep(g, flipH, c - 1), flipV, r - 1); }],
  g426c: [s => { const [a, b] = nums(s); return g => rep(g, cw, (a + b) / 90); }, s => { const w = s.match(/도형을 (\S+?쪽)으로 뒤집/)[1], k = nums(s)[0] / 90; return g => rep(FF[w](g), ccw, k); }, s => { const [d, n] = nums(s); return g => rep(g, cw, d / 90 * (n - 1)); }],
};


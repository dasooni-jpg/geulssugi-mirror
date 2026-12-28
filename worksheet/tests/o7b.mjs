// 7차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h, i = 0) => Math.round(barsOf(pics(h)[0])[[...s.matchAll(/‘(.+?)’/g)][i][1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[삼사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; }, ccw = g => rep(g, cw, 3), pal = x => String(x) === [...String(x)].reverse().join('');
const G = s => +(100 * s).toFixed(0);
const place = { 천: 4, 만: 5, 십만: 6, 백만: 7, 천만: 8, 억: 9 }, h15 = (v, i, m) => v[i] + (v[i + 1] - v[i]) * m / 60;
const FF = { 오른쪽: flipH, 왼쪽: flipH, 위쪽: flipV, 아래쪽: flipV };
const r3 = x => Math.round(x * 1000) / 1000;
export const O7B = {
  g411a: [V(v => sum([...String(v)].map(Number))), V((u, a, w, b, x, c) => u * a + w * b + x * c), V((a, b, t) => R(a + 1, b - 1).filter(x => sum([...String(x)].map(Number)) === t).length)],
  g411b: [V((a, b) => a * 10000 + b), V((_, a, _2, b) => (a * 1e8 + b * 1e7) * 10 / 1e8), V((k, t, q) => solve(1, 5000, x => x + (k - 1) * (x - q) === t))],
  g411c: [V((a, k, n, m) => a + k * m - (a + k * n)), s => { const v = nums(s).slice(0, 3); return max(v) - min(v); }, s => { const [a, b, c, d] = s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').match(/(\d+□\d+) < (\d+)이고 (\d+□\d+) > (\d+)/).slice(1), f = (p, x) => +p.replace('□', x); return R(0, 9).filter(x => f(a, x) < +b && f(c, x) > +d).length; }],
  g412a: [V((a, n) => a * n), V((a, b, n) => Math.abs(b / a * n - 90)), V((n, a, k) => { let c = k; for (const i of R(1, n)) for (const j of R(i + 1, n)) if ((j - i) * a < 90) c++; return c; })],
  g412b: [V((a, b) => a + a + b), V((a, b) => (180 - a - b) / 2), V((x, y, t) => solve(1, 179, b => x - b + b + y - b === t))],
  g412c: [V((a, s) => 360 - a - s), s => { const v = nums(s).slice(-4); return 180 - v[0] - v[1] + 180 - v[2] - v[3]; }, V((a, b, c) => 180 - (180 - a - c))],
  g413a: [V((a, b, c) => a * b + c), V((a, m, b, n) => a * m + b * n), V((b, c, d, t) => solve(100, 999, x => x * (c - b) === d && x * c === t))],
  g413b: [V((a, b) => Math.abs(Math.floor(a / b) - a % b)), V((t, a, c) => Math.floor(t % a / c)), V((a, q, r, k, b) => { const x = k * (a * q + r); return Math.floor(x / b) + x % b; })],
  g413c: [V((t, a, r) => (t - r) / a), V((p, t, a) => p * (t / a)), V((l, a, k) => l / a + 1 + l / a * k)],
  g414a: [V((a, b) => a + a + b), V((a, k) => 180 - a - a + k), V(a => 180 - a - (180 - (180 - a - a)))],
  g414b: [V((a, b) => [a, b, 180 - a - b].filter(x => x < 90).length), V((a, b, c) => 3 * a + 2 * b + 2 * c - (b + c)), V((a, k) => { const L = R(1, 178).filter(b => b < 90 && a < 90 && 180 - a - b < 90 && 180 - a - b > 0); return L[0] + L.at(-1) + k; })],
  g414c: [V((_, a, k) => 3 * a * k), V((a, k) => 2 * a * k), V((a, b) => { const n = b / a; return n * n - (n - 1) * (n - 1); })],
  g415a: [(s, h) => min(B(h)) / stepOf(pics(h)[0]), (s, h) => (bn(s, h) - +s.match(/(\d+)명 줄/)[1]) / stepOf(pics(h)[0]), (s, h) => { const v = B(h); return max(v) * 4 - sum(v); }],
  g415b: [V((u, _, a, _2, b) => u * a + u * b), V((u, a, b, c, d, k) => u * (a + b + c + d) * k), V((k, d, t) => (t + d) / 2 / (d / k))],
  g415c: [(s, h) => { const v = desc(B(h)); return v[0] - v[1]; }, (s, h) => { const v = desc(B(h)); return v[1] + v[2]; }, (s, h) => { const v = B(h), a = sum(v) / 4; return sum(v.map(x => Math.abs(x - a))) / 2; }],
  g416a: [V((a, b, c) => a + b - c), V((a, b, c, d) => a * b - c * d), V((x, y, d, n) => d / (x - y) * n)],
  g416b: [V((a, b) => a + 4 * (b - a) + a + 5 * (b - a)), V((a, d, n) => sum(R(0, n - 1).map(i => a + i * d))), V((c, w, n) => R(0, n - 1).filter(i => i % (c + w) < c).length)],
  g416c: [s => { const v = nums(s); return (v[0] + v.at(-1) - 1) * v[1]; }, s => { const [a, k] = s.match(/구한 (\d+) × 9의 값에 (\d)/).slice(1).map(Number); return a * 9 + k; }, s => { const n = +s.match(/규칙으로 (\d+) ×/)[1]; let t = 0, x = 0; while (t < n * (n + 1)) { x += 2; t += x; } return x + t; }],
  g421a: [s => { const [[a, d], [b]] = fracs(s); return (a + b) / d; }, s => { const [[a, d], [b], [c]] = fracs(s); return (a + b - c) / d; }, s => { const [[a, d], [k]] = fracs(s); return (d - a - (a + k) - (a + 2 * k)) / d; }],
  g421b: [s => { const v = vals(s), d = fracs(s)[0][1]; return (Math.round((v[0] + v[1]) * d)) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return (Math.round((2 * v[0] + v[1]) * d)) / d; }, s => { const v = vals(s), d = fracs(s)[0][1], n = +s.match(/수를 (\d)개/)[1]; return (sum(R(0, n - 1).map(i => Math.round((v[0] + i * v[1]) * d)))) / d; }],
  g421c: [s => { const v = vals(s), d = fracs(s)[0][1]; return (Math.round((v[0] - v[1]) * d)) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return (Math.round((v[0] - v[1] - v[2]) * d)) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return (Math.round((v[0] - v[1] + v[0] - v[1] - v[2]) * d)) / d; }],
  g422a: [V((a, k) => a * k), V((x, y, c) => x - c + y), s => { const d = nums(s)[0]; return /더 커요/.test(s) ? (90 + d) / 2 : (90 - d) / 2; }],
  g422b: [V((a, k) => 4 * a * k), V((a, b, c) => 2 * (a + c + b + c)), V((a, _, b) => 3 * a + 2 * a + 2 * b - 2 * a)],
  g422c: [V(a => 180 - a - a), V(a => (180 - a) / 2), V((a, b) => 180 - a - b)],
  g423a: [s => { const t = s.match(/(\d)\.(\d)(\d)(\d)/).slice(1).map(Number); return t[0] + t[/첫째/.test(s) ? 1 : /둘째/.test(s) ? 2 : 3]; }, V((u, a, w, k) => r3(u * a + w * k)), V((a, b) => R(Math.round(a * 1000) + 1, Math.round(b * 1000) - 1).filter(x => x % 10).length)],
  g423b: [V(a => a / 100), V((a, _, b) => Math.round(a * 100 + b * 10)), V((n, a, m, b) => Math.round(a * 1000 / n - b * 1000 / m))],
  g423c: [V((a, u, b) => Math.round(a * 100 + b) / 100), V((a, b, c) => Math.round(100 * (a + b + c)) / 100), V((d, a) => Math.round(100 * (3 * a + 3 * d)) / 100)],
  g423d: [V((a, u, b) => Math.round(a * 100 - b) / 100), V((a, b, c) => Math.round(100 * (a - b - c)) / 100), V((x, a, c) => Math.round(100 * (x - c - a)) / 100)],
  g424a: [s => { const [a, k] = nums(s); return a * poly(s)[0] * k; }, s => { const [n, m] = poly(s), a = nums(s)[0]; return n * a + m * a - 2 * a; }, s => { const [n, m] = poly(s); return nums(s)[0] * n / m; }],
  g424b: [s => (poly(s)[0] - 3) * nums(s)[0], s => diag(poly(s)[0]) * nums(s)[0], V((t, k) => solve(4, 40, n => n + diag(n) === t) * k)],
  g424c: [V((_, u, a, b) => u * a + b), s => { const v = nums(s).slice(-3); return 6 * v[0] - 3 * v[1] - 2 * v[2]; }, s => { const [n, k] = nums(s).slice(-2); let m = 1e9; for (const a of R(1, 99)) for (const b of R(1, 99)) if (3 * a + 2 * b === 6 * n + 2 * k) m = Math.min(m, a + b); return m; }],
  g425a: [(s, h) => { const v = L4(h), [a, b] = nums(s).slice(-2); return v[a - 9] + v[b - 9]; }, (s, h) => Math.abs(L4(h)[4] - L4(h)[0]) / stepOf(pics(h)[0]), (s, h) => sum(L4(h)) / 5],
  g425b: [(s, h) => { const v = L4(h); return v.slice(1).filter((x, i) => x === v[i]).length; }, (s, h) => { const v = L4(h); return sum(v.slice(1).map((x, i) => max([0, x - v[i]]))); }, (s, h) => { const v = L4(h), k = +s.match(/의 (\d)배/)[1]; return v[4] + 2 * k * (v[4] - v[3]); }],
  g425c: [V((a, b) => (a + b) / 2), s => { const [, d, m, t, n] = nums(s); return t + (n - m) * d; }, V((s, a, b, d) => s + max([a, b]) * d / Math.abs(a - b))],
  g426a: [V((a, b) => a + b), V((a, b, n) => { let y = 0; for (let i = 0; i < n; i++) y += a - b; return y; }), V((a, b, c, d, t) => { let y = 0; for (let i = 0; i < t; i++) { const p = i % (2 * (a + b)); if (p >= a && p < a + b) y++; if (p >= 2 * a + b) y--; } return y; })],
  g426b: [s => { const m = [...s.matchAll(/(오른쪽|왼쪽|위쪽|아래쪽)으로 뒤집/g)].map(x => x[1]); return g => m.reduce((q, w) => FF[w](q), g); }, s => { const v = nums(s); return g => rep(g, flipH, v[0] + v[1]); }, s => { const [n, m] = nums(s); return g => rep(rep(g, flipH, n), flipV, m); }],
  g426c: [s => { const k = nums(s)[0] / 15; return g => rep(g, /반대/.test(s) ? ccw : cw, k); }, s => { const v = nums(s); return g => rep(rep(g, cw, v[1]), ccw, v[3]); }, s => { const n = nums(s)[1], f = /오른쪽/.test(s) ? flipH : flipV; return g => f(rep(g, ccw, n)); }],
};


// 6차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h, i = 0) => Math.round(barsOf(pics(h)[0])[[...s.matchAll(/‘(.+?)’/g)][i][1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[삼사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; }, ccw = g => rep(g, cw, 3), pal = x => String(x) === [...String(x)].reverse().join('');
const G = s => +(100 * s).toFixed(0);
const place = { 천: 4, 만: 5, 십만: 6, 백만: 7, 천만: 8, 억: 9 }, h15 = (v, i, m) => v[i] + (v[i + 1] - v[i]) * m / 60;
export const O6B = {
  g411a: [s => { const v = nums(s); return v[0] - v[1] - v[2] - v[3] - v[4]; }, V((a, b, r) => solve(10000, 99999, x => x + a - b === r)), s => { const m = ['만의', '천의', '백의', '십의'].map(w => +s.match(new RegExp(w + ' 자리 숫자는 (\\d)'))[1]); return R(10000, 99999).filter(x => { const d = [...String(x)].map(Number); return d[0] === m[0] && d[1] > m[1] && d[2] < m[2] && d[3] > m[3] && !d[4]; }).length; }],
  g411b: [V((a, k) => a * 1e4 * k / 1e8), s => { const v = [...s.matchAll(/(?:(\d+)억)? ?(?:(\d+)만)?(?=보다|만큼)/g)].filter(m => m[1] || m[2]).map(m => (+m[1] || 0) * 1e4 + (+m[2] || 0)); if (v.length !== 2) throw new Error('수'); return v[0] + v[1]; }, V((h, t, a, b) => (b - a) / t * h)],
  g411c: [V((a, k, b) => { let n = 0; while (a < b) { a += k; n++; } return n; }), s => { const m = s.match(/^(\d+)□(\d+) > (\d+)/); return R(0, 9).filter(x => +`${m[1]}${x}${m[2]}` > +m[3]).length; }, V((a, k, t) => { const L = R(1, 99).map(i => a + k * i); return one(L.filter(x => Math.abs(x - t) === min(L.map(y => Math.abs(y - t))))); })],
  g412a: [V((k, a) => 90 * k - a), V((_, d, h, m) => d * (h + m / 60)), V((_, _1, d, x) => solve(1, 200, t => eq(6 * t - d * t / 60, x)))],
  g412b: [V((t, a) => t - a), V((k, t) => solve(1, 180, x => x + k * x === t, x => k * x)), V((a, b, p, c, d, q) => { const y = (q - p) / (d - b); return (p - b * y) / a; })],
  g412c: [V((a, b, c) => 360 - a - b - c), V((a, d) => solve(1, 179, x => x + x - d + a === 180)), V((a, k) => solve(1, 179, x => x + x + a + k * (x + a) === 180, x => k * (x + a)))],
  g413a: [V((a, b, c, d) => a * b - c * d), s => { const [a, m, n] = nums(s), d = x => new Date(2026, x, 0).getDate(); return a * (d(m) + d(n)); }, V((a, _, _1, n) => { let b = 0; while (b + Math.floor(b / 10) < n) b++; return a * b; })],
  g413b: [V(b => max(R(1, 999).map(x => x % b))), V((a, q, r) => solve(10, 99, d => Math.floor(a / d) === q && a % d === r)), V((a, q) => R(10, 99).filter(d => Math.floor(a / d) === q).length)],
  g413c: [V((a, b) => a / b), V((u, a, b) => u * a / b), V((a, b, d, r) => R(a + 1, b - 1).filter(x => x % d === r).length)],
  g414a: [V((a, b) => a + a + a - b - b - b), V((p, a) => p - a - a), V(x => { const c = 180 - x; return 180 - c - c; })],
  g414b: [V((t, a, b) => t - a - b), V(a => max(R(91, 178).filter(x => 180 - a - x >= 1))), V(a => { let c = 0; for (const x of R(1, 89)) for (const y of R(x, 89)) if (a + x + y === 180) c++; return c; })],
  g414c: [V((_, a) => 3 * a), V((a, b) => a + a + b + b), s => { const a = +s.match(/크기가 (\d+)°/)[1]; return 180 - 60 - (/각 ㄴㄱㄹ의/.test(s) ? 60 - a : a); }],
  g415a: [(s, h) => max(B(h)) / stepOf(pics(h)[0]), (s, h) => sum(B(h)) / stepOf(pics(h)[0]), (s, h) => sum(B(h)) / stepOf(pics(h)[0]) * +s.match(/한 칸이 (\d+)명/)[1]],
  g415b: [V((u, h, m) => (60 * h + m) / u), s => { const v = nums(s); return Math.ceil(max(v.slice(0, 4)) / v[4]); }, V((t, a, k, c) => t / (a + a * k + a * k - c))],
  g415c: [(s, h) => B(h).filter(x => x < bn(s, h)).length, (s, h) => Math.abs(bn(s, h) + bn(s, h, 1) - bn(s, h, 2) - bn(s, h, 3)), (s, h) => sum(B(h)) / 2],
  g416a: [V((a, b, c) => a + b - c), V((a, b, c) => a * b * c), V((d, k) => solve(1, 999, x => x * k - x === d, x => x * k + x))],
  g416b: [V((a, b, c, d) => { if (b - a !== d - c || c - b !== 2 * (b - a)) throw new Error('규칙'); return (b + c) / 2; }), s => { const v = nums(s), n = v[7]; if (v[0] !== v[3] || v[0] !== v[6] || v[1] !== v[4] || v[2] !== v[5]) throw new Error('규칙'); return sum(R(0, n - 1).map(i => v[i % 3])); }, s => { const k = /세로/.test(s) ? 7 : 1, t = nums(s)[0]; return solve(1, 31, x => x + x + k + x + 2 * k === t, x => x + 2 * k); }],
  g416c: [s => { const v = nums(s).slice(-2); return v[0] / v[1]; }, s => { const v = nums(s), n = v.at(-1); if (v[7 - 0] === undefined) throw new Error('수'); return v[0] + v[1] * n; }, s => { const m = s.match(/(\d+)부터 (\d+)까지/); return sum(R(+m[1], +m[2])); }],
  g421a: [s => sum(vals(s).slice(0, 3)), s => { const [a, b] = vals(s); return 1 - a - (a + b); }, s => max(perms(vals(s).slice(0, 4)).map(([a, b, c, d]) => a + b + c - d))],
  g421b: [s => { const v = vals(s); return v[0] + v[1]; }, s => { const v = vals(s).slice(0, 4); return max(v) + min(v); }, s => { const [a, p, q] = vals(s); return a + a + p + a + p + q; }],
  g421c: [s => { const v = vals(s); return v[0] - v[1]; }, s => { const [a, r] = vals(s); return r - a - a; }, s => { const m = s.match(/(\d+)&(\d+)\/(\d+) − □\/(\d+) > (\d+)&(\d+)\/(\d+)/).slice(1).map(Number); return R(1, 200).filter(x => +m[0] + (m[1] - x) / m[2] > m[4] + m[5] / m[6] + 1e-9).length; }],
  g422a: [V(n => 4 * n), V((d, k) => d / (k + 1)), V(x => 90 + 90 - x)],
  g422b: [V((a, b, c, d) => a + b + c + d), V((k, p) => solve(1, 99, x => 2 * x + 2 * k * x === p, x => k * x)), V((n, p) => solve(1, 99, a => 2 * n * a + 2 * a === p, a => 4 * a))],
  g422c: [V(a => Math.abs(a - (180 - a))), V((k, a) => solve(1, 90, x => x + k * x + a === 180, x => k * x + a)), V(b => 360 - 90 - (180 - b))],
  g423a: [V((a, u, k) => a + u * k), V((a, b, c) => { if (!eq(b - a, c - b)) throw new Error('규칙'); return c + c - b; }), s => { const [w, _, t] = nums(s), L = R(1000 * w + 1, 1000 * w + 999).filter(x => x % 10 && sum([...String(x)].map(Number)) - w === t); return (/가장 큰/.test(s) ? max(L) : min(L)) / 1000; }],
  g423b: [V(a => a / 1000), s => { const v = nums(s); return Math.abs(v[0] * v[1] - v[2] / 10); }, V((n, a, m, b) => b - a / n * m)],
  g423c: [V((a, b) => a + b), s => { const v = desc(nums(s).slice(0, 4)); return v[0] + v[2]; }, V((a, b, c) => { let x = 0; while (a + (x + 1) / 100 < b - 1e-9) x++; return x / 100 + c; })],
  g423d: [V((a, b) => a - b), V((a, b, c) => b - c - a), V((a, b, c) => a - b + c)],
  g424a: [s => sum(poly(s)) * nums(s)[0], s => poly(s)[0] * 2 * nums(s)[0], V((a, k, p) => solve(3, 40, n => (n + n + k) * a === p))],
  g424b: [V((a, b) => a / 2 + a / 2 + b / 2 + b / 2), V((a, b, c) => 2 * (a + b + c)), V((p, q) => diag(p + 3) + diag(q + 2))],
  g424c: [V((k, _, n) => Math.floor(n / k)), V((c, a, b) => a * b / c / c), s => { const v = nums(s), h = v.at(-2), t = v.at(-1); return solve(0, 60, x => 2 * x + (t - x) === 6 * h); }],
  g425a: [(s, h) => max(L4(h)), (s, h) => sum(L4(h)), (s, h) => max(L4(h)) + min(L4(h)) - 2 * +s.match(/이날보다 (\d+)℃/)[1]],
  g425b: [(s, h) => { const [a, b] = s.match(/(\d+)시부터 (\d+)시/).slice(1).map(x => x - 9); return L4(h)[a] - L4(h)[b]; }, (s, h) => { const v = L4(h); return Math.abs(Math.abs(v[0] - v[2]) - Math.abs(v[2] - v[4])); }, (s, h) => { const t = +s.match(/(\d+)℃보다 낮/)[1], u = +s.match(/올리는 데 (\d+)분/)[1]; return sum(L4(h).map(x => max([0, t - x]))) * u; }],
  g425c: [V((a, m, k) => a - m * k / 10), V((h, a, _, b, _1, m) => a + (b - a) * m / 60), s => { const v = nums(s), [a, , p, b, , q] = v; return solve(1, 99, t => a - p * t === b + q * t); }],
  g426a: [V((a, b) => a + b), V((a, b, c, d) => Math.abs(a + c) + Math.abs(b + d)), s => { const n = +s.match(/모두 (\d+)번/)[1], p = [0, 0]; for (let i = 1; i <= n; i++) p[(i + 1) % 2] += i; return /오른쪽으로 +\? +칸 간/.test(s) ? p[0] : p[1]; }],
  g426b: [s => (/(오른|왼)쪽으로 뒤집었더니/.test(s) ? flipH : flipV), s => { const m = [...s.matchAll(/([오왼위아][른래]?)쪽으로 뒤집/g)].map(x => x[1]); return g => m.reduce((q, w) => (/오|왼/.test(w) ? flipH : flipV)(q), g); }, s => { const [n, m] = [...s.matchAll(/(\d+)번 뒤집/g)].map(x => +x[1]); return g => rep(rep(g, flipV, m), flipH, n); }],
  g426c: [s => { const k = +s.match(/(\d)번/)[1]; return g => rep(g, /반대/.test(s) ? ccw : cw, k); }, s => g => (/(오른|왼)쪽/.test(s) ? flipH : flipV)(rep(g, cw, 2)), s => { const n = +s.match(/(\d+)번 되풀이/)[1], f = /오른쪽/.test(s) ? flipH : flipV; return g => rep(g, q => cw(f(q)), n); }],
};

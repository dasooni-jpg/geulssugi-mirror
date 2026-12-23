// 8차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h, i = 0) => Math.round(barsOf(pics(h)[0])[[...s.matchAll(/‘(.+?)’/g)][i][1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[삼사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; }, ccw = g => rep(g, cw, 3), pal = x => String(x) === [...String(x)].reverse().join('');
const G = s => +(100 * s).toFixed(0);
const place = { 천: 4, 만: 5, 십만: 6, 백만: 7, 천만: 8, 억: 9 }, h15 = (v, i, m) => v[i] + (v[i + 1] - v[i]) * m / 60;
const FF = { 오른쪽: flipH, 왼쪽: flipH, 위쪽: flipV, 아래쪽: flipV }, r3 = x => Math.round(x * 1000) / 1000, F1 = n => [...String(n)].reduce((s, y) => s + +y, 0), F = Math.floor;
export const O8B = {
  g411a: [V((_, a, _1, b, _2, c, _3, d) => 1000 * a + 100 * b + 10 * c + d), V(x => { const d = [...String(x)]; return x + +[d[0], d[1], d[3], d[2], d[4]].join(''); }), s => { const L = perms(cards(s)).filter(p => p[0] && p[4] % 2 === 0).map(p => +p.join('')); return max(L) - min(L); }],
  g411b: [V((_, b) => F(b / 1000) + F(b / 100) % 10), V((h, a, _, b) => h * a + b), V((h, k, t, n, j, e) => j * 10000 + e + t * n - h * k)],
  g411c: [V((a, d, n) => a + d * n), V((m, a, b, a2, n) => a + (b - a) / m * n), s => { const m = s.match(/(\d+)0000과 □(\d+)0000의/); return sum(R(0, 9).filter(x => +m[1] > +`${x}${m[2]}`)); }],
  g412a: [V(a => 180 - a), V((h, m) => { const x = Math.abs((h * 60 + m) / 2 - 6 * m); return max([x, 360 - x]); }), V((_, x) => (360 + x) / 12)],
  g412b: [V((a, b) => a - b), V((a, k) => (90 - a) * k), s => { const v = [...s.matchAll(/은 (\d+)°/g)].map(m => +m[1]); return sum(R(0, 2).flatMap(i => R(i, 2).map(j => sum(v.slice(i, j + 1))))); }],
  g412c: [V((a, b) => 180 - a - b), V((a, k) => 180 - a - a * k), V((a, b, c) => { const rest = 180 - a - (b + c); return 180 - rest; })],
  g413a: [V((a, b, c, d) => a * b - c * d), V((a, n, k) => a * n - k * n), V((t, a, b) => solve(1, 999, x => x + x + 1 === t, x => x * a + (x + 1) * b))],
  g413b: [V((d, q) => solve(1, 9999, x => x / d === q)), V((a, d) => d - a % d), V((a, _, b) => one(R(100, 999).filter(x => F(x / a) === 9 && x % a && x % b === 0)))],
  g413c: [V((a, q) => solve(10, 99, x => a / x === q)), V((n, d, _, r) => { const x = max(R(1, n - 1).filter(x => x % d === 0)); return x / d + r; }), V(t => R(10, 99).filter(x => t % x === 0 && t / x > 9 && t / x < 100).length)],
  g414a: [V((a, k) => a * 3 * k), V((t, a, b) => t - 2 * a - b), V(a => 180 - (180 - a - a))],
  g414b: [V((a, b) => max([a, b, 180 - a - b])), V(a => Math.abs(a - (180 - 90 - a))), V((n, t, c) => solve(0, n, x => 3 * x + 2 * (n - x) === t, x => n - x + c))],
  g414c: [V((a, _, b) => { const v = [a, a, b, b]; return max(R(0, 3).map(i => sum(v) - v[i])); }), V((k, a) => a * 3 / (k * 3)), V((d, t) => solve(1, 99, x => 3 * (x + d) + 3 * x + 3 * (x + d + x) === t))],
  g415a: [(s, h) => bn(s, h) + +s.match(/수에 (\d+)/)[1], (s, h) => (max(B(h)) - min(B(h))) / stepOf(pics(h)[0]), (s, h) => (bn(s, h) + +s.match(/모두 (\d+)명/)[1] - sum(B(h))) / stepOf(pics(h)[0])],
  g415b: [V((u, a, b) => u * a - u * b), s => { const u = +s.match(/한 칸이 (\d+)명/)[1], c = [...s.matchAll(/은 (\d+)칸/g)].map(m => +m[1]), t = +s.match(/모두 (\d+)명/)[1]; return t / u - sum(c); }, V((b, c, x, y) => x + y + y + (y - x) / b * c)],
  g415c: [(s, h) => max(B(h)) + min(B(h)), (s, h) => max(B(h)) / +s.match(/(\d)명씩/)[1], (s, h) => { const v = desc(B(h)), k = +s.match(/(\d+)명씩 줄/)[1]; return v[0] + v[1] + v[2] - 3 * k + 2 * v[3]; }],
  g416a: [V((a, b, c) => a - b - c), V((a, k, m) => a * k / m), V((x, y, z) => { const b = (x + y - z) / 2; return x - b + b + y - b; })],
  g416b: [V((a, b, c) => { if (a - b !== b - c) throw new Error('규칙'); return a - b; }), V((a, b, c, d, t) => (t - a) / (b - a) + 1), s => { const n = +s.match(/늘려 (\d+)번째/)[1], k = +s.match(/모두 (\d+)개 만/)[1]; return sum(R(1, n)) * k; }],
  g416c: [V((a, b, c) => { if (a * b !== c) throw new Error('규칙'); return a * 10001; }), s => { const k = nums(s)[0], n = +s.match(/(\d+)번째/)[1]; return F1(k * +'1'.repeat(n)); }, s => { const t = +s.match(/= (\d+)일/)[1], a = +s.match(/수에 (\d+)/)[1]; return solve(2, 999, x => (x + 1) * (x - 1) === t, x => x + a); }],
  g421a: [s => { const [[a, d], [b]] = fracs(s); return (a - b) / d; }, s => { const [[a, d], [b], [c]] = fracs(s); return (a + b - c) / d; }, s => { const [[t, d], [k]] = fracs(s); return solve(1, 99, x => x + x - k === t, x => (x - 1) / d); }],
  g421b: [s => { const v = vals(s), d = fracs(s)[0][1]; return Math.round((v[0] + v[1]) * d) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return Math.round(2 * (v[0] + v[1]) * d) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return Math.round((v[0] + (v[0] - v[2]) * (v[1] - 1)) * d) / d; }],
  g421c: [s => { const v = vals(s), d = fracs(s)[0][1]; return Math.round((v[0] - v[1]) * d) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return Math.round((v[1] - v[0] + v[2]) * d) / d; }, s => { const v = vals(s), d = fracs(s)[0][1]; return Math.round((v[0] + v[2] - v[1]) * d) / d; }],
  g422a: [V((a, b, c) => a + b + c), V(a => 90 - a), V((a, b) => { let p = 0, q = 0; const L = [...R(1, a).map(() => 0), ...R(1, b).map(() => 1)]; L.forEach((x, i) => L.forEach((y, j) => { if (i < j) x === y ? q++ : p++; })); return Math.abs(p - q); })],
  g422b: [V((a, b) => 2 * max([a, b])), V((a, b) => solve(1, 200, x => 2 * (x + b) === 4 * a)), V((a, b, c) => Math.abs(2 * (b + c) - 2 * (b + a - c)))],
  g422c: [V((a, b) => a + b), V(t => (360 - t) / 2), V(a => { const out = 180 - (180 - a); return (180 - out) / 2; })],
  g423a: [V((_, a, _1, b, _2, c, _3, d) => r3(a + b / 10 + c / 100 + d / 1000)), V(a => { const d = String(Math.round(a * 1000)); return +(d[0] + d[2] + d[1] + d[3]) / 1000; }), V((w, _, t) => { const L = R(1, 99).filter(x => x % 10 && F(x / 10) + x % 10 === t); return (max(L) - min(L)) / 100; })],
  g423b: [V(a => a / 1000), V(a => r3(a * 100 - a * 10)), V((n, a, m, c) => r3(a / n * m - c / 100))],
  g423c: [V((a, b) => r3(a + b)), V((a, b, c) => r3(b + a + c)), V((a, d, n) => r3(sum(R(0, n - 1).map(i => a + i * d))))],
  g423d: [V((a, b) => r3(a - b)), V((a, b, c) => r3(a - b - c)), V((x, y) => r3(x - y))],
  g424a: [s => poly(s)[0] * nums(s)[0] + nums(s)[1], s => { const p = poly(s), v = nums(s); return Math.abs(p[0] * v[0] - p[1] * v[1]); }, s => { const n = poly(s)[0], b = nums(s)[1]; return 180 - 360 / n + b; }],
  g424b: [V(a => a / 2 * 4), s => diag(poly(s)[0]) - nums(s)[0], V((k, a) => diag(k + 3) + (k + 3) * a)],
  g424c: [s => { const v = nums(s).slice(-2); return 3 * v[0] + v[1]; }, s => { const [a, b, c] = nums(s).slice(-3); return solve(0, 99, x => 3 * b + c + 2 * x === 6 * a); }, s => { const [a, b, n] = nums(s).slice(-3); return n * (a / 2 + b / 3); }],
  g425a: [(s, h) => L4(h).sort((a, b) => a - b)[1], (s, h) => { const v = L4(h), [a, b] = nums(s).slice(-2); return Math.abs(v[a - 9] - v[b - 9]); }, (s, h) => { const v = L4(h); return sum(v) - 5 * min(v); }],
  g425b: [(s, h) => L4(h)[2] - L4(h)[0], (s, h) => { const v = L4(h), d = v.slice(1).map((x, i) => x - v[i]); return 9 + d.indexOf(max(d)); }, (s, h) => { const k = +s.match(/(\d)℃씩/)[1], w = L4(h).map((x, i) => (i + 9 >= 11 ? x + k : x)); return max(w) - min(w); }],
  g425c: [V((a, _, d, n) => a - d * n), s => { const [, y, a, z, b, t] = nums(s); return a + (b - a) / (z - y) * (t - y); }, V((a, _, p, q, t) => (t - a) / (p - q))],
  g426a: [V((a, b) => a - b), V((a, b, c, d) => Math.abs(a - c) + Math.abs(b - d)), V((t, _, a, b) => solve(1, 999, n => a * n === t - b * n, n => a * n))],
  g426b: [s => { const w = s.match(/도형을 (오른쪽|왼쪽|위쪽|아래쪽)으로 뒤집었/)[1]; return FF[w]; }, s => { const m = s.match(/도형을 (.+?)으로 차례로/)[1].split(', '); return g => m.reduce((q, w) => FF[w](q), g); }, s => { const n = +s.match(/(\d+)번 되풀이/)[1]; return g => rep(g, q => flipV(flipH(q)), n); }],
  g426c: [s => { const k = nums(s)[1] / 90; return g => rep(g, /반대/.test(s) ? ccw : cw, k); }, s => { const w = s.match(/(오른쪽|왼쪽|위쪽|아래쪽)으로 뒤집/)[1], k = nums(s)[0] / 90; return g => rep(FF[w](g), cw, k); }, s => { const v = nums(s); return g => rep(rep(g, cw, v[1]), q => cw(cw(q)), v[3]); }],
};


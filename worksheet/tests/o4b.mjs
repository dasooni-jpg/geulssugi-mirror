// 4차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h, i = 0) => Math.round(barsOf(pics(h)[0])[[...s.matchAll(/‘(.+?)’/g)][i][1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[삼사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; }, ccw = g => rep(g, cw, 3), pal = x => String(x) === [...String(x)].reverse().join('');
const G = s => +(100 * s).toFixed(0);
const place = { 천: 4, 만: 5, 십만: 6, 백만: 7, 천만: 8, 억: 9 }, h15 = (v, i, m) => v[i] + (v[i + 1] - v[i]) * m / 60;
export const O4B = {
  g411a: [V((n, u) => solve(1, 999, x => x * u === n)), s => make(cards(s), 5).at(-2), V((_, n) => R(n + 1, n + 2000).find(pal))],
  g411b: [V((a, k) => a * k), s => { const n = String(nums(s)[0]); return [...s.matchAll(/([천만백십억]+)의 자리/g)].map(m => +n[n.length - place[m[1]]]).reduce((a, b) => a * b); }, s => { const [, k, a, b] = s.match(/높이가 (\d) cm라고 해요\. (\d)억 (\d)000만/).map(Number); return (a * 1e8 + b * 1e7) / 1e4 / 100 * k; }],
  g411c: [V((a, b, c) => { const d = c - b; if (b - 2 * d !== a) throw new Error('규칙'); return a + d; }), V((a, b, n, _, k) => a + (b - a) / n * k), V((a, s, b) => { while (a <= b) a += s; return a; })],
  g412a: [s => nums(s).filter(x => (/중에서 예각/.test(s) ? x < 90 : x > 90 && x < 180)).length, V(m => 360 * m / 60), V((n, a) => R(1, n).flatMap(i => R(i + 1, n)).length - R(1, n).flatMap(i => R(i + 1, n).filter(j => (j - i) * a <= 90)).length)],
  g412b: [V((a, k) => a * k), V((_, a) => 180 - a + a + 180 - a), V(a => 180 - a - a)],
  g412c: [V(a => (0, a)), V((_, a, b, c, d) => 540 - a - b - c - d), V((p, q, d) => solve(1, 359, x => x + p * x + q * x + x + d === 360))],
  g413a: [V((a, b, c) => a * b - c), V((_, a, h, m) => a * (60 * h + m)), V((x, y, p) => p / y * x)],
  g413b: [V((n, a) => { let c = 0; while (n >= a) { n -= a; c++; } return c; }), V((n, a) => R(1, a).find(x => (n + x) % a === 0)), V((a, k) => max(R(100, 999).filter(x => { const q = Math.floor(x / a); return q < 10 && x % a === k * q; })))],
  g413c: [V((n, a) => Math.floor(n / a) + n % a), V((L, a) => 2 * R(0, L).filter(x => x % a === 0).length), V((a, b) => max(R(100, 999).filter(x => x % a === 0 && x / a % b === 0)))],
  g414a: [V(p => p / 3), V((p, d) => solve(1, p, x => 3 * x - d === p)), V(p => R(1, p).filter(a => { const c = p - 2 * a; return c > 0 && c < 2 * a; }).length)],
  g414b: [V((a, b) => 3 * a + 2 * b), V(a => R(1, 89).find(x => 180 - a - x < 90)), V((k, d) => solve(1, 60, x => x + k * x + x + d === 180, x => k * x))],
  g414c: [V((a, b, c) => Math.abs(3 * a - 2 * b - c)), V((a, b) => max([[a, a, b], [a, b, b]].filter(t => sum(t) > 2 * max(t)).map(sum))), V((a, k) => { for (let i = 0; i < k; i++) a /= 2; return 3 * a; })],
  g415a: [(s, h) => (bn(s, h) - bn(s, h, 1)) / stepOf(pics(h)[0]), (s, h) => sum(B(h)) - bn(s, h), (s, h) => { const [n, k] = [s.match(/선생님 (\d+)명/), s.match(/한 대에 (\d+)명/)].map(m => +m[1]); return Math.ceil((sum(B(h)) + n) / k); }],
  g415b: [V((a, n, b) => n / a * b), V((t, a, b, c, k) => (t - a - b - c) / k), V((k, t, d) => solve(1, t, x => x + x - d === t, x => k * x))],
  g415c: [(s, h) => B(h).filter(x => x > bn(s, h)).length, (s, h) => { const v = desc(B(h)); return v[0] + v[1] - v[2] - v[3]; }, (s, h) => { const v = B(h), t = sum(v); return min(R(0, 3).flatMap(i => R(i + 1, 3).map(j => Math.abs(t - 2 * (v[i] + v[j]))))); }],
  g416a: [V((a, b, c) => solve(1, 99, x => c / x === a / b)), V((a, p, b, q) => solve(1, 99, x => a * x + p === b * x + q)), V((a, b, t) => solve(1, t - 1, x => a * x === b * (t - x)))],
  g416b: [s => { const v = nums(s), n = v[4], d = v[0] - v[1]; if (v[2] - v[3] !== d) throw new Error('규칙'); return v[0] - d * (n - 1); }, V((_, a, _2, b, _3, c, n) => { if (c - b !== b - a) throw new Error('규칙'); let x = a; for (let i = 1; i < n; i++) x += b - a; return x; }), V(w => solve(1, 60, k => k * k === w, k => R(1, k + 2).flatMap(i => R(1, k + 2).filter(j => i === 1 || j === 1 || i === k + 2 || j === k + 2)).length))],
  g416c: [V((...v) => v.at(-2) * v.at(-1)), V((...v) => v.at(-2) * v.at(-1)), s => { const [, a, b] = s.match(/이용하여 (\d+)부터 (\d+)까지/).map(Number); return sum(R(a, b).filter(x => x % 2 === 0)); }],
  g421a: [s => { const d = fracs(s)[0][1], [a, b] = [...s.matchAll(/이 (\d+)개/g)].map(m => +m[1]); return (a + b) / d; }, s => { const [a, b] = vals(s); return b + a + a; }, s => { const [a, b, c] = fracs(s).map(x => x[0] / x[1]); return (a + c - b) / 2; }],
  g421b: [s => { const [a, b] = vals(s); return a + b; }, s => sum(vals(s).slice(0, 3)), s => { const d = +s.match(/□&?\(?□\/(\d+)/)[1], L = perms(cards(s)).map(p => p[0] + p[1] / d); return max(L) + min(L); }],
  g421c: [s => { const [a, b] = vals(s); return a - b; }, s => { const v = vals(s).slice(0, 4); return max(v) - min(v); }, s => { const [a, b] = vals(s); return (a - b) / 2; }],
  g422a: [V(d => 4 * d), V((n, k) => 180 - 90 * k / n), V((n, p, b) => p / 2 - b)],
  g422b: [V(a => 4 * a), V((a, b, p) => (p - a - b) / 2), V((a, b) => { while (a > b) a -= b; return 2 * a + 2 * b; })],
  g422c: [V(a => 2 * a), V(a => 2 * (180 - a) + a), V(a => { const r = x => x * Math.PI / 180, e = [Math.cos(r(a + 60)), Math.sin(r(a + 60))], v = [e[0] - 1, e[1]]; return Math.round(Math.atan2(v[1], -v[0]) / Math.PI * 180 * 1e6) / 1e6; })],
  g423a: [s => fracs(s)[0][0] / 1000, V((a, b) => R(G(a) + 1, G(b) - 1).length), V((p, a, q, b, e) => (G(e) - a * G(p) - b * G(q)) / 100)],
  g423b: [s => nums(s)[0] / (/ cm/.test(s) ? 100 : 1000), V((a, m) => Math.round(a * 1000) - m), V((_, t) => solve(1, 999, x => x + 10 * x === G(t)) / 100)],
  g423c: [V((_, a, _2, b) => (a + b) / 100), V((a, b) => a + b / 100), V((a, b, c) => (a + b + c) / 2)],
  g423d: [V((a, b) => b - a), s => { const L = make(cards(s), 3); return (L.at(-1) - L[0]) / 100; }, V((a, d) => (a + d) / 2)],
  g424a: [s => poly(s)[0] * nums(s)[0], s => { const [L, a, , b] = nums(s), [n, m] = poly(s); return (L - n * a) / (m * b); }, s => { const n = poly(s)[0], [k, p] = nums(s); return p / (n * k - 2 * (k - 1)); }],
  g424b: [V(a => a / 2), V((a, b, d) => b + d / 2 + d / 2), V(k => solve(3, 40, n => R(3, n).length === k, diag))],
  g424c: [s => { const [, w, a] = s.match(/(정삼각형|마름모|사다리꼴) 조각 (\d+)개로 정육/); return a / { 정삼각형: 6, 마름모: 3, 사다리꼴: 2 }[w]; }, s => { const [, a, b] = s.match(/사다리꼴 조각 (\d+)개로 만든 모양을 마름모 조각 (\d+)개/).map(Number); return 3 * a - 2 * b; }, s => { const v = nums(s), m = +s.match(/마름모 조각을 (\d+)개/)[1], n = (v[0] / v[1]) ** 2; return n - 2 * m + m; }],
  g425a: [(s, h) => 9 + L4(h).indexOf(min(L4(h))), (s, h) => Math.abs(L4(h).indexOf(max(L4(h))) - L4(h).indexOf(min(L4(h)))), (s, h) => { const [, a, m] = s.match(/(\d+)시 (\d+)분/).map(Number); return h15(L4(h), a - 9, m); }],
  g425b: [(s, h) => L4(h).filter((x, i, a) => i && x < a[i - 1]).length, (s, h) => sum(L4(h).map((x, i, a) => (i ? Math.abs(x - a[i - 1]) : 0))), (s, h) => (max(L4(h)) - min(L4(h))) * s.match(/기둥이 (\d+) mm/)[1]],
  g425c: [s => { const [a, d] = nums(s); return a + d * '월화수목금토일'.indexOf(s.match(/같은 주 (.)요일/)[1]); }, V((a, t, d, n) => a - d * n / t), V((_, a, h, b, x) => { const H = (h < 8 ? h + 12 : h) - 8; return 60 * H * (x - a) / (b - a); })],
  g426a: [V((_, a, b) => a + b), V((a, b, e) => e - a + b), V((a, c, b, d, x) => x / (a - b) * (c - d))],
  g426b: [s => (/오른쪽에/.test(s) ? flipH : flipV), () => g => flipV(flipH(g)), s => { const [a, , b] = nums(s); return g => rep(ccw(rep(g, flipH, a)), flipV, b); }],
  g426c: [() => g => ccw(ccw(ccw(g))), s => { const n = nums(s)[1]; return g => rep(g, ccw, n); }, s => { const [, a, , b, m] = nums(s); return g => rep(rep(rep(g, cw, a), ccw, b), flipH, m); }],
};
O4B.g412c[0] = s => (/삼각형/.test(s) ? 180 : 360) - nums(s)[0];

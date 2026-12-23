// 5차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h, i = 0) => Math.round(barsOf(pics(h)[0])[[...s.matchAll(/‘(.+?)’/g)][i][1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[삼사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; }, ccw = g => rep(g, cw, 3), pal = x => String(x) === [...String(x)].reverse().join('');
const G = s => +(100 * s).toFixed(0);
const place = { 천: 4, 만: 5, 십만: 6, 백만: 7, 천만: 8, 억: 9 }, h15 = (v, i, m) => v[i] + (v[i + 1] - v[i]) * m / 60;
export const O5B = {
  g411a: [s => { const [n, u] = nums(s); return /더 큰/.test(s) ? n + u : n - u; }, s => { const n = String(nums(s)[0]); return Math.abs(n - (n[1] + n[0] + n.slice(2))); }, s => { let n = nums(s)[0] + 1; while (new Set(String(n)).size < 5) n++; return n; }],
  g411b: [s => +s.match(/(\d+)만/)[1] * 1e4 / 1000, s => { const [, a, b] = s.match(/(\d)억에서 (\d+)만/); return (a * 1e8 - b * 1e4) / 1e4; }, s => { const [, a, p, q] = s.match(/(\d)억 개.*?(\d+)만 개.*?(\d+)만 개/); return a * 1e8 / (p * 1e4 - q * 1e4); }],
  g411c: [s => max(nums(s).slice(0, 4)), V((a, b) => R(Math.floor(a / 1000), b / 1000).filter(x => x * 1000 > a && x * 1000 < b && x % 10 === 0).length), V((a, s, b, r) => { while (a < b) { a += s; b -= r; } if (a !== b) throw new Error('만나지 않음'); return a; })],
  g412a: [V((a, b) => b - a), V((n, m) => Math.abs(90 / n - 180 / m)), V((_, _2, h, a, k) => { const t = a / 30 * 60 + h * 60; if (Math.floor(t / 60) !== k) throw new Error('시'); return t % 60; })],
  g412b: [V((a, k, b) => a * k - b), V((x, a, b) => x - a + (x + b)), V((n, a, t) => solve(1, 180, x => x + (n - 1) * (x - a) === t))],
  g412c: [V(a => 180 - a), V((a, b, c) => 360 - (180 - a) - b - c), V((a, b) => 180 - (360 - a - b) / 2)],
  g413a: [V((a, h) => a * h), V((b, L) => max(R(100, 999).filter(x => x * b < L))), V((p, q, n, t) => solve(0, n, x => x * p + (n - x) * q === t))],
  g413b: [V((a, b) => a % b), V((d, q) => { const L = R(1, 1000).filter(x => Math.floor(x / d) === q); return max(L) + min(L); }), V(d => { const L = R(100, 999).filter(x => Math.floor(x / d) < 10 && Math.floor(x / d) > 0 && x % d === d - 1); return max(L) - min(L); })],
  g413c: [V((d, q, r) => solve(1, 999, x => Math.floor(x / d) === q && x % d === r)), V((a, b, k, c) => Math.floor((a * b - k) / c)), V((a, d, b, c) => { let n = a * (d - 1) + b, k = 0; while (n > 0) { n -= c; k++; } return k; })],
  g414a: [V(a => (180 - a) / 2), V((a, b) => solve(1, 99, x => 2 * x + b === 3 * a)), V((k, t) => solve(1, 99, a => a + a + 2 * (a + k) === t))],
  g414b: [s => { const v = nums(s).slice(0, 12); return R(0, 3).filter(i => { const t = v.slice(3 * i, 3 * i + 3); if (sum(t) !== 180) throw new Error('합'); return max(t) < 90; }).length; }, V(d => solve(1, 89, x => x - (90 - x) === d)), V(a => R(1, 179 - a).filter(x => max([a, x, 180 - a - x]) > 90).length)],
  g414c: [V((a, b) => a + b), V((_, p) => p / 4 * 2), V(a => (180 - 60 - a) / 2)],
  g415a: [(s, h) => stepOf(pics(h)[0]), (s, h) => (min(B(h)) + +s.match(/학생이 (\d+)명/)[1]) / stepOf(pics(h)[0]), (s, h) => { const k = +s.match(/(\d+)명씩/)[1]; return sum(B(h).map(x => x % k)); }],
  g415b: [V((a, n, m) => m / (n / a)), V((a, n, c) => (c - a) * n / a), V((t, k, a) => solve(1, 99, x => k * (x + x + a + 2 * x) === t, x => k * x))],
  g415c: [(s, h) => min(B(h)), (s, h) => bn(s, h) / bn(s, h, 1), (s, h) => { const k = +s.match(/남학생보다 (\d+)명/)[1], t = sum(B(h)); return solve(1, t, x => x - (t - x) === k); }],
  g416a: [V((a, b, c) => a * b - c), V((n, d, a, b) => a * b - n / d), V((_, a, p, q, m) => m / p * q * a)],
  g416b: [V((a, b, c, d) => { if (a / b !== c / d) throw new Error('규칙'); return d / (a / b); }), s => { const v = nums(s), n = v[5], w = v.slice(0, 2); while (w.length < n) w.push(w.at(-1) + w.at(-2)); if (w[4] !== v[4]) throw new Error('규칙'); return w[n - 1]; }, V((_, k, r, c) => { const row = R(1, k).map(i => (r - 1) * k + i); return (r % 2 ? row : row.reverse())[c - 1]; })],
  g416c: [s => { const v = nums(s); return v[9] / v[10]; }, s => { const v = nums(s); return v[9] * v[10]; }, s => { const [a, b] = nums(s).slice(-3); return solve(1, 200, x => x * x === a * b + 1); }],
  g421a: [s => sum(vals(s).slice(0, 2)), s => { const [a, d] = fracs(s)[0]; return Math.abs(a - (d - a)) / d; }, V(d => sum(R(1, d - 1)) / d)],
  g421b: [s => sum(vals(s).slice(0, 3)), s => { const [a, , b, n] = vals(s); return a + b * n; }, V((d, s) => { let c = 0; for (const a of R(d + 1, s * d)) for (const b of R(a, s * d)) if (a % d && b % d && a + b === s * d) c++; return c; })],
  g421c: [s => { const [a, b] = vals(s); return a - b; }, s => { const [w, a, b] = vals(s); return w - a - b; }, s => { let [n, _, u] = vals(s); while (n > u - 1e-9) n -= u; return n; }],
  g422a: [V(a => 2 * a), V(n => R(1, n).flatMap(i => R(i + 1, n)).length), V((a, b, c) => { const p = [0, a, a + b, a + b + c]; return sum(p.flatMap((x, i) => p.slice(i + 1).map(y => y - x))); })],
  g422b: [V(a => a + a), V((s, n) => 4 * s * n - 2 * s * (n - 1)), V((a, b) => a + b + (b - a) + (b - a))],
  g422c: [V(a => a / 2), s => { const [a, b, c] = nums(s); return /마름모라고/.test(s) ? b + c : /직사각형이라고/.test(s) ? a + b : a + b + c; }, V(a => 180 - a - a)],
  g423a: [V(n => Math.round(n * 1000)), s => { const w = s.match(/(\d)\.(\d)(\d)(\d)에서/); const p = s.match(/숫자 (\d).*?숫자 (\d)/), at = k => w.slice(1).indexOf(k); return p[1] * 10 ** -at(p[1]) / (p[2] * 10 ** -at(p[2])); }, s => { const v = nums(s), [a, b] = [s.match(/큰 칸 (\d)칸/), s.match(/작은 칸 (\d)칸/)].map(m => +m[1]), g = v[1] - v[0]; return v[0] + a * g / 10 + b * g / 100; }],
  g423b: [s => { const k = fracs(s)[0][1]; return +s.match(/은 ([\d.]+)(이에요|예요)/)[1] * k; }, s => +s.match(/([\d.]+)[이가] 되었어요/)[1] * 10 * 10, s => { const m = [...s.matchAll(/(\d)\.(\d?)□(\d) ([<>]) ([\d.]+)/g)]; if (m.length !== 2) throw new Error('식'); return R(0, 9).filter(x => m.every(k => { const a = +`${k[1]}.${k[2]}${x}${k[3]}`; return k[4] === '>' ? a > +k[5] : a < +k[5]; })).length; }],
  g423c: [V((a, b, c) => a + b + c), V((a, b) => 2 * a + 2 * b), s => max(perms(cards(s)).map(([a, b, c, d]) => a + b / 10 + c + d / 10))],
  g423d: [V((a, b) => a - b), V((a, b, c) => a + b - c), V((a, b, _, _2, y) => y + b - a - a + b)],
  g424a: [s => { const [p, q] = poly(s), [a, b] = nums(s); return p * a + q * b; }, s => { const [n, m] = poly(s), [k, b] = nums(s); return (m * b + k) / n; }, s => { const [p, q] = poly(s), [n, t] = nums(s); return solve(0, n, x => q * x + p * (n - x) === t); }],
  g424b: [s => sum(poly(s).slice(0, 2).map(n => R(3, n - 1).length)), V((a, b) => a / 2 + b / 2), V(n => diag(n))],
  g424c: [V((p, _, q, _2, a, b) => p * a + q * b), s => { const [a, b] = nums(s).slice(-2); return (6 * a - 3 * b) / 2; }, s => { const m = nums(s)[4]; return R(1, m).flatMap(x => R(1, m).filter(y => 3 * x + 2 * y === m)).length; }],
  g425a: [(s, h) => 9 + L4(h).indexOf(+s.match(/기온이 (\d+)℃/)[1]), (s, h) => 9 + L4(h).indexOf(desc(L4(h))[1]), (s, h) => +s.match(/더했더니 (\d+)/)[1] - sum(L4(h)) - L4(h)[4]],
  g425b: [(s, h) => max(L4(h).map((x, i, a) => (i ? x - a[i - 1] : -99))), (s, h) => { const k = +s.match(/교실보다 (\d+)℃/)[1], [i, j] = [s.match(/과학실의 (\d+)시/), s.match(/교실의 (\d+)시/)].map(m => m[1] - 9); return L4(h)[i] + k - L4(h)[j]; }, (s, h) => { const [, i, b, a] = s.match(/(\d+)시에는 이날보다 (\d+)℃ 낮.*?이날보다 (\d+)℃씩 높/).map(Number); return sum(L4(h).map((x, j) => (j + 9 === i ? x - b : x + a))); }],
  g425c: [V((a, b, k) => a + b * k / 10), V((a, _, b, c) => solve(1, 999, t => eq(a * 10 - b * t, c * 10))), V((a, _, p, _2, q, v) => { let w = 0, t = 0; while (w < v) { w += t < a ? p : q; t++; } if (w !== v) throw new Error('물'); return t; })],
  g426a: [V((_, b) => b), V((k, a, b, c) => k * (a + b + c)), V((a, b, m) => { let x = 0, n = 0; for (;;) { x += a; n++; if (x >= m) return n; x -= b; } })],
  g426b: [() => g => g, () => g => flipV(flipH(g)), s => { const n = +s.match(/모두 (\d+)번/)[1]; return g => { for (let i = 0; i < n; i++) g = i % 2 ? flipV(g) : flipH(g); return g; }; }],
  g426c: [() => g => rep(g, cw, 2), s => { const [a, b] = nums(s); return g => rep(rep(g, cw, a / 90), ccw, b / 90); }, s => { const [, a, b] = nums(s); return g => rep(rep(g, ccw, b), cw, a); }],
};

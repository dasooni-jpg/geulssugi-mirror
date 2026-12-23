// 3차 추가분 4학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, stepOf, barsOf, lineOf, flipH, flipV, cw } from './oracle345.mjs';
import { R, sum, V, max, min, eq, one, solve, perms, make, fracs, cards, digitsum, vals } from './oh.mjs';
const B = h => Object.values(barsOf(pics(h)[0])).map(Math.round), bn = (s, h) => Math.round(barsOf(pics(h)[0])[s.match(/‘(.+?)’/)[1]]), L4 = h => lineOf(pics(h)[0]).map(x => Math.round(x[1])), desc = a => a.slice().sort((x, y) => y - x);
const KN = { 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10, 십일: 11, 십이: 12 }, poly = s => [...s.matchAll(/정?(십이|십일|[사오육칠팔구십])각형/g)].map(m => KN[m[1]]), diag = n => R(1, n).flatMap(i => R(i + 2, n).filter(j => !(i === 1 && j === n))).length;
const rep = (g, f, n) => { for (let i = 0; i < n; i++) g = f(g); return g; };
const seq = s => s.split('늘어놓았어요.')[1].split('…')[0].split(',').map(x => +x).filter(x => x), rad = Math.PI / 180;
export const O3B = {
  g411a: [s => { const n = String(nums(s)[0]), P = '만천백십일'; return sum([...s.matchAll(/([만천백십일])의 자리/g)].map(m => +n[P.indexOf(m[1])])); }, s => { const t = +s.match(/에서 (\d+)원/)[1], k = +s.match(/지폐가 (\d+)장/)[1]; return (t - 10000 * k) / 1000; }, s => { const m = s.match(/(\d)□(\d)□(\d) > (\d+)/); return R(0, 9).flatMap(x => R(0, 9).filter(y => +`${m[1]}${x}${m[2]}${y}${m[3]}` > +m[4])).length; }],
  g411b: [V(a => a * 1e12 / 1e8), s => { const [, a, b, u] = s.match(/(\d+)억 (\d+)만은 (\d+)만/).map(Number); return (a * 1e8 + b * 1e4) / (u * 1e4); }, s => { const v = cards(s), d = +s.match(/숫자 (\d)/)[1], up = v.slice().sort((a, b) => a - b), i = up.indexOf(d); return 10 ** i / 10 ** (v.length - 1 - i); }],
  g411c: [V((a, s, n) => { for (let i = 0; i < n; i++) a -= s; return a; }), V((s, n, e, t, m) => e - s * n + t * m), V((a, b, s, t) => solve(1, 60, x => a + s * x === b + t * x))],
  g412a: [V(x => 90 + x), V((n, k, x) => 90 / n * k + x), s => { const m = s.match(/시계가 (\d+)시(?: (\d+)분)?부터 (\d+)시(?: (\d+)분)?/).map(x => +(x || 0)); return (60 * (m[3] - m[1]) + m[4] - m[2]) * 0.5; }],
  g412b: [V((a, b, c) => a + b - c), V((s, d) => solve(1, 179, x => x + x - d === s)), V((p, q) => solve(1, 179, x => x + x - q + x - q - p === 180))],
  g412c: [V((a, b) => 360 - a - b), V((a, b, d) => solve(1, 359, x => a + b + x + x - d === 360)), V(a => { const b = (180 - a) / 2; return 180 - b / 2 - b / 2; })],
  g413a: [V((a, b, c) => a * b + c), V((k, r) => (r + k) * k), V((a, n, m, p, q) => m * p + (n - m) * q - a * n)],
  g413b: [V((n, k) => { let c = 0; while (n >= k) { n -= k; c++; } return c; }), V((n, k) => { let c = 0; while (c < n) c += k; return c - n; }), V((a, r, b) => R(100, 999).find(x => x % a === r && x % b === r))],
  g413c: [V((a, n) => solve(10, 99, x => x * a === n)), s => { const L = perms(cards(s)).map(p => [100 * p[0] + 10 * p[1] + p[2], 10 * p[3] + p[4]]).sort((x, y) => y[0] / y[1] - x[0] / x[1])[0]; return Math.floor(L[0] / L[1]) + L[0] % L[1]; }, V((b, a, q, r) => { const n = a * q + r; return Math.floor(n / b) + n % b; })],
  g414a: [V((a, b) => a + a + b), V((a, b) => (a + a + b) / 3), V((a, b) => sum([[a, a, b], [a, b, b]].filter(v => max(v) < sum(v) - max(v)).map(sum)))],
  g414b: [V((a, b) => 2 * a + 3 * b), V(a => min([a, (180 - a) / 2])), V(x => sum([[x, (180 - x) / 2, (180 - x) / 2], [x, x, 180 - 2 * x]].map(max)))],
  g414c: [V(p => p / 3), V((a, n) => a * (3 * n - 2 * (n - 1))), V(a => { const b = (180 - a) / 2; return 180 - b - b / 2; })],
  g415a: [(s, h) => bn(s, h) / stepOf(pics(h)[0]), (s, h) => max(B(h)) / min(B(h)), (s, h) => { const v = B(h), [p, q] = nums(s); return max(v) * p + (sum(v) - max(v)) * q; }],
  g415b: [V((k, n) => k * n), V((a, n, b) => a * n / b), V((a, b, c) => { const k = max(R(1, a).filter(x => !(a % x || b % x || c % x))); return a / k + b / k + c / k; })],
  g415c: [(s, h) => desc(B(h))[1], (s, h) => sum(B(h).filter(x => x < bn(s, h))), (s, h) => max(B(h)) + +s.match(/보다 (\d+)명/)[1] - bn(s, h)],
  g416a: [V((a, b, c) => solve(0, 200, x => a - b === x - c)), V((a, b, c) => solve(1, 999, x => a * b === c * x)), V((p, q) => one(R(1, 99).filter(x => p - 2 * x > 0 && x + 2 * (p - 2 * x) === q)))],
  g416b: [s => { const v = seq(s); return v[3] * (v[1] / v[0]); }, s => { const v = seq(s), n = +s.match(/(\d+)번째/)[1]; while (v.length < n) v.push(2 * v.at(-2) - v.at(-4)); return v[n - 1]; }, s => { const v = seq(s), k = v.length / 3, n = +s.match(/(\d+)번째 수까지/)[1]; return sum(R(0, n - 1).map(i => v[i % k])); }],
  g416c: [s => { const m = s.match(/(\d+) × (\d+) = *\?/); return m[1] * m[2]; }, s => { const m = s.match(/\. (\d+) \+ (\d+) \+ (\d+) = □/); return (+m[1] + +m[2] + +m[3]) / 3; }, s => { const m = s.match(/이용하여 (\d+)부터 (\d+)/); return sum(R(+m[1], +m[2]).filter(x => x % 2)); }],
  g421a: [s => { const [n, d] = fracs(s)[0]; return 1 - n / d; }, s => { const f = fracs(s).map(x => x[0] / x[1]); return f[0] + f[1] - f[2]; }, s => { const d = nums(s)[0], f = s.match(/더했더니 (?:(\d+)\/\d+|1)/), t = f[1] ? +f[1] : d; return R(1, d - 1).flatMap(a => R(a, d - 1).filter(b => a + b === t)).length; }],
  g421b: [s => { const v = vals(s); return v[0] + v[1]; }, s => { const v = vals(s); return v[0] + v[1]; }, s => { const v = vals(s); return (v[0] + v[1] + v[2]) / 2; }],
  g421c: [s => { const v = vals(s); return v[0] - v[1]; }, s => { const v = vals(s); return v[0] - v[1]; }, s => { const v = vals(s); return v[0] - v[2] * (v[3] / v[1]); }],
  g422a: [V((a, b) => a + b), V((n, d) => d * (n - 1)), V((a, b) => { const A = [-1 / Math.tan(a * rad), 1], C = [-1 / Math.tan(b * rad), -1], t = Math.acos((A[0] * C[0] - 1) / Math.hypot(...A) / Math.hypot(...C)) / rad; return Math.round(t * 1e6) / 1e6; })],
  g422b: [V(p => p / 4), V((a, b) => 2 * (a + b) / 4), V((n, p) => solve(1, 99, a => 2 * (n * a + a) === p, a => 4 * a))],
  g422c: [V((a, d) => 2 * a + 2 * (a + d)), V(d => solve(1, 89, x => 180 - x - x === d)), V(a => { const h = (180 - a) / 2; return 180 - (180 - a - h); })],
  g423a: [s => { const [, n, d] = s.match(/(\d\.\d+)에서 숫자 (\d)/), i = n.indexOf(d); return i === 0 ? +d : d / 10 ** (i - 1); }, s => { const [, w, b, q] = s.match(/(\d)\.□(\d) < (\d\.\d+)/); return R(0, 9).filter(x => +`${w}.${x}${b}` < +q).length; }, s => { const k = { 두: 2, 세: 3, 네: 4, 다섯: 5 }[s.match(/(두|세|네|다섯) 번째/)[1]]; return make(cards(s), 3).reverse()[k - 1] / 100; }],
  g423b: [V((a, b) => a * b), s => nums(s)[1] / 100, V((a, n, b, m, c, k) => (a * n + b * m + c * k) * 100)],
  g423c: [V((a, b) => a + b), V((a, b) => a + b), V((a, n, o) => n * a - (n - 1) * o)],
  g423d: [V((a, b) => a - b), V((a, b, c) => a - b - c), s => { const m = s.match(/㉠\.(\d)㉡ − (\d)\.㉢(\d) = (\d\.\d\d)/); return one(R(0, 999).filter(x => { const [a, b, c] = String(x).padStart(3, '0'); return eq(+`${a}.${m[1]}${b}` - +`${m[2]}.${c}${m[3]}`, +m[4]); }).map(digitsum)); }],
  g424a: [s => { const v = nums(s), n = poly(s); return v[0] * n[0] - v[1] * n[1]; }, s => { const n = poly(s); return nums(s)[0] * n[0] / n[1]; }, V((S, a) => solve(3, 99, n => (n - 2) * 180 === S, n => n * a))],
  g424b: [V(a => 2 * a), s => { const n = poly(s); return diag(n[0]) - diag(n[1]); }, V((a, b, p, q) => 2 * (a + p / 2 + q / 2) + 2 * (b + p / 2 + q / 2))],
  g424c: [V((_, k, a, b) => k * a + b), V((a, b) => (b / a) ** 2), V((_, x, _2, y, n, t) => solve(0, n, k => k * x + (n - k) * y === t))],
  g425a: [(s, h) => L4(h).filter(x => x > nums(s)[0]).length, (s, h) => max(L4(h)) - min(L4(h)), (s, h) => { const v = L4(h), [a, b] = [...s.matchAll(/(\d+)시 30분/g)].map(m => m[1] - 9), f = i => (v[i] + v[i + 1]) / 2; return Math.abs(f(a) - f(b)); }],
  g425b: [(s, h) => L4(h).filter((x, i, a) => i && x > a[i - 1]).length, (s, h) => max(L4(h).slice(1).map((x, i) => Math.abs(x - L4(h)[i]))), (s, h) => { const v = L4(h), [a, b] = [...s.matchAll(/보다 (\d+)℃/g)].map(m => +m[1]); v.push(v[4] - a); v.push(v[5] - b); return max(v) - min(v); }],
  g425c: [V((_, a, _2, b) => (a + b) / 2), V((_, a, _2, b, _3, c, _4, d, n) => { if (d - c !== b - a) throw new Error('규칙'); return a + (b - a) * (n - 1); }), V((a, b, c, d, n) => { const k = c - 2 * b + a; if (d - 2 * c + b !== k) throw new Error('규칙'); let x = d, st = d - c; for (let i = 4; i < n; i++) { st += k; x += st; } return x; })],
  g426a: [V((a, b, c) => a + b - c), V((a, b, c, d) => Math.abs(a - c) + Math.abs(b - d)), V((a, b, c, d) => { const f = (x, y) => (x && y ? f(x - 1, y) + f(x, y - 1) : 1); return f(a, b) * f(c, d); })],
  g426b: [s => g => rep(g, flipV, +s.match(/(\d+)번/)[1]), s => { const [a, b] = nums(s); return g => rep(rep(g, flipV, a), flipH, b); }, s => g => rep(rep(g, cw, 3), flipH, +s.match(/(\d+)번 뒤집/)[1])],
  g426c: [() => g => rep(g, cw, 3), () => g => flipV(rep(g, cw, 3)), s => g => rep(rep(g, cw, +s.match(/(\d+)번 돌/)[1]), flipV, +s.match(/(\d+)번 뒤집/)[1])],
};

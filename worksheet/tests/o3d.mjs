// 3차 추가분 6학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums } from './oracle345.mjs';
import { R, sum, V, P, max, min, solve, one, perms, fracs, cards, ngs, vals, calc, divs, g0, l0 } from './oh.mjs';
const near = (a, b) => Math.abs(a - b) < 1e-6, rnd = (x, p) => Math.floor(x * 10 ** p + 0.5 + 1e-9) / 10 ** p, word = (s, k) => s.includes(k), last = a => a.at(-1);
const pr = n => ({ f: n + 2, e: 3 * n, v: 2 * n }), py = n => ({ f: n + 1, e: 2 * n, v: n + 1 }), won = s => [...s.matchAll(/([\d,]+)원/g)].map(m => +m[1].replace(/,/g, ''));
const grid = h => [...h.matchAll(/<tr>(.*?)<\/tr>/g)].map(r => [...r[1].matchAll(/<td>(\d+)</g)].map(m => +m[1])), F = g => g[0].map((_, i) => max(g.map(r => r[i]))), SD = g => g.map(max);
const surf = g => { let c = 0; const at = (y, x, z) => z >= 0 && (g[y]?.[x] ?? 0) > z; g.forEach((r, y) => r.forEach((h, x) => R(0, h - 1).forEach(z => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(([a, b, d]) => { if (!at(y + a, x + b, z + d)) c++; })))); return c; };
const least = g => { const f = F(g), s = SD(g); let st = new Map([['000', 0]]); g.forEach((r, y) => { const nx = new Map(); for (const [m, c] of st) R(1, r[0]).forEach(a => R(1, r[1]).forEach(b => R(1, r[2]).forEach(d => { if (max([a, b, d]) !== s[y]) return; const k = [a, b, d].map((v, i) => (m[i] === '1' || v === f[i] ? 1 : 0)).join(''), t = c + a + b + d; if (!(nx.get(k) <= t)) nx.set(k, t); }))); st = nx; }); return st.get('111'); };
const pay = (d, f) => perms(d).map(f), circ = r => 2 * P * r, area = r => P * r * r;
export const O3D = {
  c1u1: [V((a, b) => a / b), V((l, n, k) => l * n / k), s => max(pay(cards(s), p => (10 * p[0] + p[1]) / p[2]))],
  c1u2: [V((a, n) => a / n), V((n, w, m) => w / n * m), s => { const [f, n, k] = nums(s); return max(R(1, 200).filter(x => f / n * x < k - 1e-9)); }],
  c1u3: [V((a, n) => a / n), V((n, m, x) => x * m / n), s => max(pay(cards(s), p => (p[1] < p[2] ? (p[0] + p[1] / p[2]) / p[3] : 0)))],
  c1u4: [V((n, a) => a / n), V((a, b, n) => (a - b) / n), V((n, t, k, u) => (t - u) / k)],
  c2u1: [s => { const n = nums(s)[0]; return pr(n)[word(s, '모서리') ? 'e' : 'v']; }, V((e, v) => sum([solve(3, 40, n => pr(n).e === e, n => pr(n).f), solve(3, 40, n => pr(n).v === v, n => pr(n).f)])), V((p, q) => one(R(3, 30).flatMap(a => R(3, 30).filter(b => pr(a).e + pr(b).v === p && pr(a).v + pr(b).e === q).map(b => pr(a).f + pr(b).f))))],
  c2u2: [V(n => py(n).f + py(n).v), V(e => solve(3, 40, n => py(n).e === e, n => pr(n).e)), V((a, b, c, p) => p + p / a * b)],
  c2u3: [s => { const n = ngs(s)[0], [a, h] = nums(s); return 2 * n * a + 2 * h; }, V((a, b, t) => t / (a + b + a + b)), s => { const n = ngs(s)[0], [a, h] = nums(s); return n * (2 * a + 2 * h) + 2 * n * a - 2 * (n - 1) * h - 4 * a; }],
  c3u1: [s => { const v = nums(s); return v[0] / last(v); }, V((n, t, m) => t / n * m), V((n, t, k, u) => t - (t - u) / k * n)],
  c3u2: [V((a, n) => a / n), V((a, b, n) => (a - b) / n), V((a, b, n, o, k) => a + (b - a) * k / n)],
  c3u3: [V((a, n) => a / n), V((m, a, n) => a / m * n), s => min(pay(cards(s), p => (10 * p[0] + p[1]) / p[2]))],
  c3u4: [s => { const [n, a] = nums(s); return rnd(a / n, word(s, '둘째') ? 2 : 1); }, V((a, n, k) => rnd(a / n, 0) * k), V((a, n, k) => { let r = a % n, q; for (let i = 0; i < k; i++) { q = Math.floor(r * 10 / n); r = r * 10 % n; } return q; })],
  c4u1: [V((a, b) => a + b), V((t, a, k) => t - a - k), V((a, b, n, t) => solve(1, n, x => a * x + b * (n - x) === t))],
  c4u2: [V((b, a) => a / b), V((w, a, v, b) => Math.abs(a / (w + a) - b / (v + b))), s => { const [[n, d]] = fracs(s), t = last(nums(s)); return solve(1, 99, k => n * k + d * k === t, k => (d - n) * k); }],
  c4u3: [s => vals(s)[0] * 100, V((m, a, n, b) => Math.abs(a / m - b / n) * 100), V((p, a, q, b) => (a * p + b * q) / (a + b))],
  c4u4: [s => { const r = +s.match(/(\d+)%/)[1]; return won(s)[0] * (1 - r / 100); }, s => { const r = +s.match(/의 (\d+)%/)[1], m = +s.match(/(\d+)만 원/)[1]; return (m * 1e4 - won(s)[0]) * r / 100; }, s => { const [, a] = s.match(/물건값을 (\d+)%/), [, b] = s.match(/다시 (\d+)%/), t = won(s)[0]; return solve(1, 60, x => near(x * 1000 * (100 - a) * (100 - b) / 1e4, t), x => x * 1000); }],
  c5u1: [V((a, b, c) => Math.abs(a - c)), V((a, k, x) => 100 - a - a * k - (a + x)), V((g, b, k) => solve(1, 100, x => near(g / 360 * 100 + b + k * x + x, 100), x => x * 360 / 100))],
  c5u2: [V((n, a, b) => n * a / 100 + n * b / 100), V((a, b, d) => solve(1, 2000, n => near(n * a / 100 - n * b / 100, d))), V((n, a, b, c) => (n * a / 100 * b / 100 + n * (1 - a / 100) * c / 100) / n * 100)],
  c6u1: [V((o, a, b, c) => a * b * c), V((v, p, q) => v * p * q), V((a, b, c) => (a - c - c) * (b - c - c) * c)],
  c6u2: [V(f => solve(1, 99, a => a * a === f, a => a * f)), V(t => (t / 12) ** 3), V((a, b, c) => R(1, 999).find(x => x % a === 0 && x % b === 0 && x % c === 0) ** 3)],
  c6u3: [V((a, b) => a + a + b), V((a, b) => a * b + a * b), V((p, q, r) => Math.sqrt(p * q * r))],
  c6u4: [s => +s.match(/^[\d,]+/)[0].replace(/,/g, '') / 1e6, V((a, b, c) => a / 100 * b * c / 100), V((a, b, c, k) => a * 100 * b * 100 * c * 100 / k ** 3 / 2)],
  d1u1: [s => vals(s)[0] / vals(s)[1], s => { const v = nums(s); return v[2] / v[1] * v[3]; }, s => { const [p, q] = fracs(s); return p[0] / q[0] + solve(1, 99, x => x + (x - q[0]) === p[0]); }],
  d1u2: [s => vals(s)[0] / vals(s)[1], s => vals(s)[1] / vals(s)[0] / vals(s)[2], s => { const [a, b, u] = nums(s); return solve(1, 2000, x => near(x * (1 - a) * (1 - b), u)); }],
  d1u3: [s => vals(s)[0] / vals(s)[1], V((l, w, m) => w / l * m), V((f, d) => solve(1, 999, x => near(x / f - x, d)))],
  d1u4: [s => vals(s)[0] / vals(s)[1], s => vals(s)[0] * 2 / vals(s)[1], s => { const v = [...s.matchAll(/(\d+)&(\d+)\/(\d+)/g)].map(m => [m[1] * m[3] + +m[2], +m[3]]), ok = x => v.every(([n, d]) => near(n / d / x, Math.round(n / d / x))), L = R(1, 36).flatMap(d => R(1, 60).filter(n => ok(n / d)).map(n => n / d)); return max(L); }],
  d2u1: [V((t, x, y, a, z, c) => t - a - c), s => { const n = +s.match(/(\d+)층짜리/)[1]; return sum(R(1, n).map(i => 2 * i - 1)); }, V(n => { let two = 0, no = 0; const e = x => (x === 1 || x === n ? 1 : 0); for (const a of R(1, n)) for (const b of R(1, n)) for (const c of R(1, n)) { const k = e(a) + e(b) + e(c); if (k === 2) two++; if (!k) no++; } return Math.abs(two - no); })],
  d2u2: [V(n => n ** 3), V((a, b) => b ** 3 - a ** 3), (s, h) => { const g = grid(h), n = max([3, ...g.flat()]); return n ** 3 - sum(g.flat()); }],
  d2u3: [(s, h) => sum(last(grid(h))), s => { const L = nums(s.split('썼더니 ')[1].split(/이었|였/)[0]), [a, b] = nums(s.split('어요. ')[1]); return sum(L.map(x => (x >= a ? 1 : 0) + (x >= b ? 1 : 0))); }, (s, h) => surf(grid(h))],
  d2u4: [(s, h) => { const k = +s.match(/왼쪽에서 (\d+)번째/)[1]; return max(grid(h).map(r => r[k - 1])); }, (s, h) => { const g = grid(h); return Math.abs(sum(F(g)) - sum(SD(g))); }, (s, h) => { const g = grid(h); return sum(g.flat()) - least(g); }],
  d3u1: [V((a, b) => a / b), V((t, a, o) => { const m = o; return Math.floor(Math.round(t / a) / m); }), s => max(pay(cards(s), p => (10 * p[0] + p[1]) / (10 * p[2] + p[3])))],
  d3u2: [V((s, a) => s / a), V((l, w, m) => w / l * m), V((s, a, h) => s * 2 / h - a - a)],
  d3u3: [V((a, b) => a / b), V((a, b) => { let c = 1, x = 0; while (x < a - 1e-6) { x += b; c++; } return c; }), V((f, g, t) => { const n = t / f; return Math.abs(n / f - t); })],
  d3u4: [V((t, n) => Math.floor(t / n)), V((n, k, r, m) => { let t = n * k + r; while (t >= m - 1e-9) t -= m; return Math.max(0, t); }), V((n, k) => R(1, 400).filter(x => rnd(x / n, 0) === k).length)],
  d4u1: [V((a, b, c) => a * c / b), s => { const [a, b, p] = nums(s); return b * p / a; }, V((a, b, h) => b * h / a)],
  d4u2: [V((a, b, c) => b * c / a), V((a, b, m, c) => a * c / b / m), V((a, b, p, q) => solve(1, 99, x => (a + x) * q === (b + x) * p))],
  d4u3: [V((a, b, c) => b / a * c), V((o, s, c) => c * s / 100), V((h, g, t, d) => (t * h / g - d) * g / h)],
  d4u4: [V((t, a, b) => t * min([a, b]) / (a + b)), V((x, a, b) => (180 - x) * max([a, b]) / (a + b)), V((t, a, b, c, d) => solve(1, t, y => near(y * a / b + y + y * d / c, t)))],
  d5u1: [V(circ), V((a, d) => Math.abs(circ(a) - circ(d / 2))), V((s, r) => { if (s !== 2 * r) throw new Error('그림'); return circ(r); })],
  d5u2: [V(c => c / P), V((a, b) => a / P / 2 + b / P / 2), V(t => solve(1, 99, d => near(d * P / 2 + d, t)))],
  d5u3: [V(d => area(d / 2)), V((a, b) => Math.abs(area(a) - area(b))), V((a, b) => solve(1, 99, r => near(area(r), area(a) + area(b))))],
  d5u4: [V((r, f) => area(r) * f), V((a, r) => { if (2 * r > a) throw new Error('원이 큼'); return a * a - area(r); }), V((d, a, b) => { if (d !== a + b) throw new Error('지름'); return (area(d / 2) - area(a / 2) - area(b / 2)) / 2; })],
  d6u1: [V(r => circ(r)), V(w => area(w / P / 2)), V((t, h) => t + 2 * (t / 2 - h))],
  d6u2: [V(a => a), V((s, h) => s / h * P), V((a, h, d) => area(a + d) - area(d))],
  d6u3: [s => { const v = nums(s), h = v[3], r = v.slice(0, 2).find(x => x !== h); return word(s, '모선') ? v[2] : word(s, '반지름은') ? r : h; }, V((t, m) => (t - 2 * m) / 2), V((r, a, b) => 2 * r * a + 2 * r * b / 2)],
  d6u4: [V(r => r + r), V(c => area(c / P / 2)), V((r, n, a, b, c) => { if (n !== a * b * c) throw new Error('공의 수'); return 2 * r * a * 2 * r * b * 2 * r * c; })],
};
void calc; void divs; void g0; void l0;

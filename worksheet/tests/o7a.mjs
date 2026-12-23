// 7차 추가분 3학년 정답을 다시 구하는 식 [기본, 심화, 최고 난도]
import { nums, pics, picto } from './oracle345.mjs';
import { R, sum, V, max, min, one, solve, perms, fracs, cards, digitsum, vals } from './oh.mjs';
const G = h => picto(pics(h)[0]), P = h => Object.values(G(h)), nm = (s, h, i = 0) => G(h)[[...s.matchAll(/‘(.+?)’/g)][i][1]], cnt = (a, b, f) => R(a, b).filter(f).length, F = Math.floor, near = (a, b) => Math.abs(a - b) < 1e-9;
const u = [...'1'].length, ml = (s, i = 0) => { const v = [...s.matchAll(/(\d+) (?:L|kg)(?: (\d+) (?:mL|g))?|(\d+) (?:mL|g)/g)].map(m => (m[3] ? +m[3] : 1000 * m[1] + +(m[2] || 0))); return i === null ? v : v[i]; };
const cm = s => [...s.matchAll(/(\d+) cm(?: (\d+) mm)?/g)].map(m => 10 * m[1] + +(m[2] || 0)), rev = n => +String(n).split('').reverse().join('');
export const O7A = {
  g311a: [V((a, b, c) => a + b + c), V((t, c, b) => t - b + c), s => sum(perms(nums(s).slice(0, 3)).map(p => +p.join('')))],
  g311b: [V((a, b) => a - b), V((a, b, c) => a - b - c), s => { const k = s.match(/(\d+) \+ (\d)(\d)㉡ = (\d)㉠(\d)/).slice(1).map(Number), m = [k[3], k[4], k[1], k[2], k[0]], L = []; for (const x of R(0, 9)) for (const y of R(0, 9)) if (100 * m[0] + 10 * x + m[1] - 100 * m[2] - 10 * m[3] - y === m[4]) L.push(x + y); return one(L); }],
  g311c: [V((a, b) => a - b), V((a, b, c) => a - b - c), V((x, y, t) => solve(1, 999, a => a - x + a + y === t))],
  g312a: [V((a, b) => a + a + b), V((n, k) => { let c = 0; for (const i of R(1, n)) for (const j of R(i + 1, n)) c++; return c - k; }), V((n, _, k) => 1 + n + k)],
  g312b: [V((a, b) => 3 * a + 4 * b), V(n => n + n), V((n, w) => 60 / 4 * n + w)],
  g312c: [V((a, b) => a * 4 + b * 4), V((a, k) => 2 * a * (k + 1)), V((a, m, n) => { let t = 0; for (const i of R(0, n)) t += a * m; for (const i of R(0, m)) t += a * n; return t; })],
  g313a: [V((a, b) => a / b), V((t, a, c) => t / a + c), V((a, b, c) => (c - a) * b)],
  g313b: [V((t, a, b) => t / b), V((a, b, c) => a * b + c), V((a, q, c, d) => a * q / c + a * q / d)],
  g313c: [V((a, b, c) => a / b + c), V((x, a, y, c) => x / a + y / c), V((a, b, k) => k + sum(R(1, 9).map(x => a * x).filter(v => R(1, 9).some(y => b * y === v))))],
  g314a: [V((a, b, c) => a * b + c), V((a, n, r) => a * n - r), V((a, n, k, t) => digitsum(solve(10, 99, x => x * n + k === t)))],
  g314b: [V((a, b, c) => a * b + c), V((a, b, _, c) => a * b + a * c), V((n, a, b) => cnt(10, 99, x => x * n > a && x * n < b))],
  g314c: [V((n, a) => n * a), V((a, m, b, n) => a * m - b * n), V((a, k, n) => (a * n - k) * 2)],
  g315a: [V((a, b) => a * 10 + b), V((a, b, c, d) => a * 1000 + b - c * 1000 - d), V((x, y, t) => solve(1, 2000, c => x - c + c + (y - c) === t))],
  g315b: [V((m, s, k, n) => 60 * m + s + k - 60 * n), V((a, n, m) => m * 60 - a * n), s => { const [x, y, m, k = 0] = nums(s); return solve(1, 900, a => a + (a + x) + (a + x + y) === 60 * m + (/분 \d+초일/.test(s) ? k : 0)); }],
  g315c: [V((h, m, k) => m + k), V((a, b, c, d) => 60 * a + b + 60 * c + d), V((h, m, a, b, k) => (60 * h + m + a + b + a + b + a) % 60)],
  g316a: [s => fracs(s)[0][1], s => { const [[a, d], [b]] = fracs(s); return d - a - b; }, s => { const [[n, d]] = fracs(s), v = nums(s), t = v[0], k = v.at(-1); return t - 2 * t * n / d - k; }],
  g316b: [s => fracs(s)[0][0] - 1, s => { const [[n, d]] = fracs(s); return (n + 1) + (d - 1); }, s => { const [[, a], [, b]] = fracs(s), o = /홀수/.test(s) ? 1 : 0; return sum(R(a + 1, b - 1).filter(x => x % 2 === o)); }],
  g316c: [s => { const f = fracs(s)[0]; return f ? f[0] / 10 : +s.match(/부터 (\d)칸|(\d)컵에 담긴|(\d)도막을/).slice(1).find(Boolean) / 10; }, V((a, b) => Math.round((b - a) * 10)), s => { const a = Math.round(nums(s)[0] * 10), b = fracs(s)[0][0], k = +s.match(/(\d)배/)[1]; return k * sum(R(a + 1, b - 1)); }],
  g321a: [V((a, b) => a * b), V((k, a, n) => a * n - k), V((n, t, k) => max(R(100, 999).filter(x => x * n < t)) + k)],
  g321b: [V((a, b, c) => a * b + c), V((a, b, c) => a * b * c), s => min(perms(nums(s).slice(0, 4)).map(p => (10 * p[0] + p[1]) * (10 * p[2] + p[3])))],
  g321c: [V((a, b) => a * b), V((a, b, p) => a * b - p), V((b, a, x, y) => a * b - a * x - y)],
  g322a: [V((a, b) => a / b), V((a, b, c) => a / b / c), V((t, k, d) => solve(1, 99, x => x + k * x + d === t))],
  g322b: [V((a, n) => a % n), V((a, n) => R(1, a).filter(x => (a - x) % n === 0)[1]), V((n, a, m, b) => one(R(1, 6).flatMap(i => R(1, 6).map(j => (n * i + a + n * j + b) % n))))],
  g322c: [V((a, b) => a / b), V((t, n, p) => F(t / n) * p), V((a, b, n) => cnt(a, b, x => x % n === 0))],
  g323a: [V((d, k) => d * k), V((r, k) => 2 * r - 2 * (r - k)), V((x, y, z) => (x + y + z) / 4)],
  g323b: [V((r, k) => 2 * r * k), V((a, b) => (b - a) / 2), V((a, d, n) => { for (let i = 1; i < n; i++) a += d; return a + a; })],
  g323c: [V((n, l) => l / n), V((a, b) => (a + b) * 10 / 2), V((r, n) => 2 * (2 * r * n + 2 * r) - (2 * r * n - 2 * r))],
  g324a: [V((t, d, k) => t / k), s => { const [[n, d]] = fracs(s), t = nums(s)[0]; return t - t * n / d; }, s => { const [[n, d]] = fracs(s), v = nums(s); return solve(1, 200, x => near(x * n / d + v.at(-2), v.at(-1))); }],
  g324b: [s => fracs(s).filter(([a, b]) => a >= b).length, s => { const v = vals(s); return Math.abs(Math.round((v[0] - v[2]) / v[1])); }, s => { const [d, w, k] = nums(s); return w * d + (/더 커요/.test(s) ? w + k : w - k); }],
  g324c: [s => { const v = vals(s); return Math.round(Math.abs(v[0] - v[1]) / v[2]); }, s => { const v = vals(s), d = v[2]; return cnt(1, 300, x => x / d > v[0] + 1e-9 && x / d < v[1] - 1e-9); }, s => { const f = fracs(s), n = f[0][0], d = f[0][1], l = f[1][0]; return sum(R(1, 30).filter(x => x * d + n < l)); }],
  g324d: [V((a, _, b) => Math.round(a * 10 + b) / 10), s => { const [[b]] = fracs(s); return 10 * +s.match(/가는 (\d)/)[1] + b - +s.match(/0\.1이 (\d+)개인/)[1]; }, V((a, n, k, t) => Math.round(a * 10 - t / n * k) / 10)],
  g325a: [V((a, b) => a * 1000 * b), V((a, b, n) => a * 1000 - b * n), s => { const [t1, t2] = ml(s, null), m = s.match(/(\d)번, 나 컵으로 (\d)번.*가 컵으로 (\d)번/).slice(1).map(Number), a = (t2 - t1) / (m[2] - m[0]); return (t1 - a * m[0]) / m[1]; }],
  g325b: [s => { const [a, b] = ml(s, null); return a + b; }, s => { const [a, b, c] = ml(s, null); return a + b - c; }, s => { const [b, t] = ml(s, null), k = +s.match(/(\d)배/)[1]; return solve(1, 5000, x => x * k + b + x === t); }],
  g325c: [V((a, b) => a * b * 1000), V((a, b, c) => a * 1000 + b - c), s => { const [t, a] = ml(s, null), n = +s.match(/귤 (\d)개는/)[1]; return (t - 2 * a) / n; }],
  g325d: [s => { const [a, b] = ml(s, null); return a + b; }, s => { const [a, b] = ml(s, null), n = +s.match(/빵 (\d)개를/)[1]; return a - b * n; }, s => { const [x, y] = ml(s, null), [n, k] = [+s.match(/공 (\d)개를 담은/)[1], +s.match(/공 (\d)개를 꺼/)[1]]; return x - (x - y) / k * n; }],
  g326a: [(s, h) => Math.abs(F(nm(s, h) / 10) - nm(s, h) % 10), (s, h) => sum(P(h).map(digitsum)), (s, h) => { const k = +s.match(/의 (\d)배/)[1]; return sum(P(h).map(x => digitsum(x * k))); }],
  g326b: [V(v => digitsum(v)), V((_, a, u1, b, k) => 2 * (10 * a + b) + k), V((p, q, a, b) => { const v = p * a + q * b; return F(v / 10) + v % 10; })],
  g326c: [(s, h) => min(P(h)), (s, h) => nm(s, h, 1) + +s.match(/(\d)명이 ‘/)[1], (s, h) => { const v = P(h).sort((a, b) => b - a); return (v[0] + v[1]) * +s.match(/(\d+)원/)[1]; }],
};
void one; void near; void u;

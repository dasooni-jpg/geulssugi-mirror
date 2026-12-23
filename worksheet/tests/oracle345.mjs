// 3·4·5학년 정답을 문제 글과 그림만 보고 다시 구하는 식. 출제 코드의 도구를 가져오지 않음
export const plain = h => h.replace(/<span class="pic">.*?<\/svg><\/span>/g, ' ').replace(/<span class="hint">.*?<\/span>/g, '')
  .replace(/<span class="mx">(\d+)<span class="fr"><span class="n">(\d+)<\/span><span class="d">(\d+)<\/span><\/span><\/span>/g, '$1&$2/$3')
  .replace(/<span class="fr"><span class="n">(.*?)<\/span><span class="d">(.*?)<\/span><\/span>/g, '$1/$2')
  .replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/(\d),(?=\d{3})/g, '$1');
export const nums = s => [...s.matchAll(/(?:(\d+)&)?(\d+(?:\.\d+)?)(?:\/(\d+))?/g)].map(m => (m[1] ? +m[1] : 0) + (m[3] ? m[2] / m[3] : +m[2]));
const sum = a => a.reduce((x, y) => x + y, 0), g0 = (a, b) => (b ? g0(b, a % b) : a), range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i), max = a => Math.max(...a), min = a => Math.min(...a);
const NG = { 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 십: 10 }, ng = s => NG[s.match(/([삼사오육칠팔구십])각형/)[1]];
/* 식 계산 */
const calc = e => Function(`return ${e.replace(/(\d+)&(\d+)\/(\d+)/g, '($1+$2/$3)').replace(/(\d+)\/(\d+)/g, '($1/$2)').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/°/g, '')}`)();
const ev = s => calc(s.split(/=|계산하기|의 몫/)[0]);
/* 빈칸(□)이 하나인 등식 풀기: 자연수를 차례로 넣어 봄 */
const box = s => { const [l, r] = s.split(/에서 □/)[0].split('='); return range(1, 9999).find(v => Math.abs(calc(l.replace('□', v)) - calc(r.replace('□', v))) < 1e-9); };
/* 단위가 섞인 식 */
const U = { km: 1e6, m: 1000, cm: 10, mm: 1, L: 1000, mL: 1, t: 1e6, kg: 1000, g: 1, 분: 60, 초: 1 };
const side = t => { let sg = 1, k = 0, q = 0; for (const m of t.matchAll(/([+−])?\s*([\d.]+|\?|□)\s*(km|cm|mm|mL|kg|m|L|t|g|분|초)/g)) { if (m[1]) sg = m[1] === '+' ? 1 : -1; if (/[?□]/.test(m[2])) q = U[m[3]]; else k += sg * m[2] * U[m[3]]; } return [k, q]; };
const unit = s => { const [l, r] = s.split('=').map(side); return (l[0] - r[0]) / (r[1] || 1); };
/* 카드 */
const perms = a => (a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p])));
/* 그림 읽기 */
const attr = (h, tag) => [...h.matchAll(new RegExp(`<${tag} ([^>]*)`, 'g'))].map(m => Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(x => [x[1], /^-?[\d.]+$/.test(x[2]) ? +x[2] : x[2]])));
export const texts = h => [...h.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="(\w+)">([^<]*)</g)].map(m => ({ x: +m[1], y: +m[2], at: m[3], t: m[4] }));
export const pics = h => [...h.matchAll(/<span class="pic">(.*?<\/svg>)<\/span>/g)].map(m => m[1]);
const stripOf = h => { const r = attr(h, 'rect'); return r.filter(x => x.fill !== '#fff').length / r.length; };
export const picto = h => Object.fromEntries([...h.matchAll(/<g>(.*?)<\/g>/g)].map(m => [texts(m[1])[0].t, attr(m[1], 'circle').reduce((a, c) => a + (c.r === 11 ? 10 : 1), 0)]));
export const stepOf = h => max(texts(h).filter(t => t.at === 'end').map(t => +t.t)) / 10;
export const barsOf = h => { const k = stepOf(h); return Object.fromEntries(texts(h).filter(t => t.y === 190).map(t => { const r = attr(h, 'rect').find(x => x.x + 16 === t.x); return [t.t, r ? r.height / 15 * k : null]; })); };
export const lineOf = h => { const k = stepOf(h), c = attr(h, 'circle'); return texts(h).filter(t => t.y === 190).map(t => [t.t, (170 - c.find(x => x.cx === t.x).cy) / 15 * k]); };
const dir = l => Math.atan2(l.y1 - l.y2, l.x2 - l.x1) * 180 / Math.PI;
const protr = h => { const l = attr(h, 'line').filter(x => x.stroke === '#e4572e'); return Math.round(dir(l[1]) - dir(l[0])); };
export const angleOf = h => { const [a, b] = attr(h, 'line').map(dir); return Math.round(((b - a) + 720) % 360); };
const dotsOf = h => { const [a, b] = attr(h, 'circle'); return [(b.cx - a.cx) / 24, (a.cy - b.cy) / 24]; };
export const tileOf = h => { const r = attr(h, 'rect'), n = Math.sqrt(r.length); return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (r[y * n + x].fill === '#fff' ? 0 : 1))); };
const stepsOf = h => { const L = texts(h).filter(t => t.y === 118), c = L.map(() => 0); for (const r of attr(h, 'rect')) { const d = L.map(t => Math.abs(t.x - r.x - 10)); c[d.indexOf(min(d))]++; } return c; };
/* 모양 바꾸기: 자리 번호로 계산 */
const N = 2, map = (g, f) => g.map((r, y) => r.map((_, x) => { const [a, b] = f(x, y); return g[b][a]; })), str = g => JSON.stringify(g);
export const flipH = g => map(g, (x, y) => [N - x, y]), flipV = g => map(g, (x, y) => [x, N - y]), cw = g => map(g, (x, y) => [y, N - x]);
const times = (f, n, g) => { for (let i = 0; i < n; i++) g = f(g); return g; };
/* 옮기기·돌리기·뒤집기로 겹치는지 */
const slide = g => { const p = g.flatMap((r, y) => r.flatMap((v, x) => (v ? [[x, y]] : []))), a = min(p.map(c => c[0])), b = min(p.map(c => c[1])); return p.map(c => `${c[0] - a},${c[1] - b}`).sort().join(' '); };
const same = (g, h) => [0, 1, 2, 3].some(k => slide(times(cw, k, g)) === slide(h) || slide(times(cw, k, flipH(g))) === slide(h));
/* 전개도 위에서 주사위를 굴려 바닥에 닿는 면을 적음 */
export const roll = h => {
  const c = attr(h, 'rect').map(r => [(r.x - 2) / 26, (r.y - 2) / 26]), out = c.map(() => 0);
  const go = (i, [t, b, n, s, e, w]) => { if (out[i]) return; out[i] = b; [[1, 0, [w, e, n, s, t, b]], [-1, 0, [e, w, n, s, b, t]], [0, -1, [s, n, t, b, e, w]], [0, 1, [n, s, b, t, e, w]]].forEach(([dx, dy, d]) => { const j = c.findIndex(q => q[0] === c[i][0] + dx && q[1] === c[i][1] + dy); if (j >= 0) go(j, d); }); };
  go(0, [1, 6, 2, 5, 3, 4]); return out;
};
export const isNet = h => new Set(roll(h)).size === 6;
const SQ = s => { const n = nums(s); return n[0]; };
const lcm = (a, b) => a * b / g0(a, b);
const rows = o => Object.values(o), quoted = s => s.match(/‘(.+?)’/)[1];
const roundTo = (s, x) => { const k = /천의 자리/.test(s) ? 1e6 : /백의 자리/.test(s) ? 1e5 : /십의 자리/.test(s) ? 1e4 : /첫째/.test(s) ? 100 : 10, v = Math.round(x * 1000); return (/반올림/.test(s) ? Math.floor((v + k / 2) / k) : /올림/.test(s) ? Math.ceil(v / k) : Math.floor(v / k)) * k / 1000; };
const frs = s => [...s.matchAll(/(\d+|□)\/(\d+|□)/g)].map(m => [m[1], m[2]]);
const div = n => range(1, n).filter(d => n % d === 0);
const n = f => (s, h) => f(nums(s), s, h);
const area = n((v, s) => (/사다리꼴/.test(s) ? (v[0] + v[1]) * v[2] / 2 : /마름모|삼각형/.test(s) ? v[0] * v[1] / 2 : v[0] * v[1]));

export const O345 = {
  g311a: [ev, n(v => v[0] + v[1]), ev], g311b: [ev, n(v => { const p = perms(v.slice(0, 3)).map(x => +x.join('')); return max(p) - min(p); }), ev],
  g311c: [s => { const m = s.match(/(\d+) ([+−]) (\d+)/), r = x => Math.round(x / 100) * 100; return calc(`${r(+m[1])} ${m[2]} ${r(+m[3])}`); }, n((v, s) => 2 * v[0] + (/적어요/.test(s) ? -v[1] : v[1])), n((v, s) => 2 * v[0] + (/적을/.test(s) ? -v[1] : v[1]))],
  g312a: [null, n((v, s) => v[0] * (v[0] - 1) / (/반직선은/.test(s) ? 1 : 2)), n(v => v[0] * (v[0] - 1) / 2)],
  g312b: [null, (s, h) => { const k = attr(h, 'line').length; return k * (k - 1) / 2; }, n(v => v[0] + 4 * v[1])],
  g312c: [n((v, s) => (/정사각형/.test(s) ? 4 * v[0] : 2 * (v[0] + v[1]))), n(v => (v[0] - v[2]) / 4), n(v => 2 * (v[0] + v[1]))],
  g313a: [n(v => v[0] / v[1]), n(v => v[0] * v[1] / v[2]), n(v => v[0] / v[1])], g313b: [n(v => v[3] / v[4]), n(v => v[0] * v[1]), box],
  g313c: [ev, n(v => v[2] / (v[0] / v[1])), ev], g314a: [ev, box, ev], g314b: [ev, n(v => v[0] * v[1] - v[2] * v[3]), ev],
  g314c: [n(v => v[0] * v[1]), n(v => (v[0] + v[1]) * v[2]), n(v => v[0] * v[1] - v[2])],
  g315a: [unit, n((v, s) => side(s)[0] / 1000), unit], g315b: [unit, n(v => v[1] * 60 + v[2] * 5), s => side(s)[0]],
  g315c: [unit, n(v => v[1] + v[2] - 60), s => side(s.split('계산')[0])[0] % 60],
  g316a: [(s, h) => stripOf(h), n(v => 1 - v[1] / v[0]), (s, h) => stripOf(h)], g316b: [null, s => frs(s)[1][1] - frs(s)[0][1] - 1, n(max)],
  g316c: [n((v, s) => (/이면/.test(s) ? v[0] * v[1] : /mm/.test(s) ? v[0] / 10 : v[0])), n((v, s) => (/도막/.test(s) ? 1 - v[2] / v[1] : range(1, 9).filter(x => x / 10 > v[2] + 1e-9).length)), n(max)],
  g321a: [ev, n(v => v[0] * v[1] - v[2]), ev], g321b: [ev, n(v => (v[1] - v[0]) * v[0]), ev],
  g321c: [n((v, s) => (/어림/.test(s) ? Math.round(v[0] / 100) * 100 * v[2] : v[0] * v[1])), n(v => v[0] * v[1] * 7), n(v => v[0] * v[1] * 7)],
  g322a: [ev, n(v => v[0] / v[1] - v[2]), ev], g322b: [n((v, s) => (/나머지/.test(s) ? v[0] % v[1] : Math.floor(v[0] / v[1]))), n(v => v[0] * v[1] + v[2]), n(v => v[0] % v[1])],
  g322c: [ev, n(v => Math.ceil(v[0] / v[1])), ev],
  g323a: [n((v, s) => (/^\s*반지름/.test(s) ? v[0] * 2 : v[0] / 2)), n(v => v[1] / v[0] / 2), n(v => v[0] / 2)], g323b: [null, n(v => v[0] / 2), n(v => v[0] / 2)],
  g323c: [n(v => 2 * v[0] * v[1]), n(v => 2 * (2 * v[0] * v[1] + 2 * v[0])), n(v => 2 * v[0] * v[1])],
  g324a: [n(v => v[0] * v[1]), n(v => v[0] * (1 - v[1])), n(v => v[0] * v[1])],
  g324b: [n((v, s) => (/자연수 부분/.test(s) ? Math.floor(v[0]) : v[0])), n((v, s) => (/진분수/.test(s) ? v[0] - 1 : v[1] - v[0])), n(v => v[0])],
  g324c: [null, n(v => range(1, 200).filter(x => x / v[2] > v[0] + 1e-9 && x / v[2] < v[1] - 1e-9).length), n(max)],
  g324d: [n((v, s) => (/이면/.test(s) ? v[0] * v[1] : v[0] + v[1] / 10)), n(v => range(1, 200).filter(x => x / 10 > v[0] + 1e-9 && x / 10 < v[1] - 1e-9).length), n(v => v[0] + v[1] / 10)],
  g325a: [unit, n(v => v[0] * 1000 / v[1]), unit], g325b: [unit, n(v => v[0] * 1000 + v[1] - v[2] + v[3]), s => side(s.split('계산')[0])[0]],
  g325c: [unit, n(v => 1000 - v[1] * v[2]), unit], g325d: [unit, n(v => (v[1] - v[2]) / v[0]), s => side(s.split('계산')[0])[0]],
  g326a: [(s, h) => picto(h)[quoted(s)], (s, h) => sum(rows(picto(h))), (s, h) => picto(h)[quoted(s)]],
  g326b: [n((v, s) => (/큰 그림은 \s*\?/.test(s) ? Math.floor(v[0] / 10) : v[0] % 10)), n(v => Math.floor(v[0] / 10) + Math.floor(v[0] % 10 / 5) + v[0] % 5), n(v => Math.floor(v[0] / 100) + v[0] % 100 / 10)],
  g326c: [(s, h) => max(rows(picto(h))) - min(rows(picto(h))), n((v, s, h) => v[0] - sum(rows(picto(h)))), (s, h) => max(rows(picto(h)))],

  g411a: [n(v => v[0] * v[1] + v[2] * v[3] + v[4] * v[5] + v[6] * v[7]), n((v, s) => { const p = perms(v.slice(0, 5)).filter(x => x[0]).map(x => +x.join('')); return /큰/.test(s) ? max(p) : min(p); }), n((v, s) => v[1] * 10 ** (5 - 1 - String(v[0]).indexOf(String(v[1]))))],
  g411b: [s => { const m = s.match(/(\d+)(만|억)이 (\d+)개이면\s+\?\s*(만|억|조)/), k = { 만: 1e4, 억: 1e8, 조: 1e12 }; return m[1] * k[m[2]] * m[3] / k[m[4]]; }, n(v => String(v[0] * 1e8 + v[1] * 1e4).split('0').length - 1), n(v => v[0] * 1e4 + v[1])],
  g411c: [n(v => v[2] + v[1] - v[0]), n(v => v[2] - v[0] * v[1]), n(max)],
  g412a: [(s, h) => protr(h), n(v => { const d = v[0] % 12 * 30; return Math.min(d, 360 - d); }), (s, h) => protr(h)], g412b: [ev, n(v => 180 - v[0] - v[1]), n(v => 180 - v[1])],
  g412c: [n((v, s) => (/삼각형/.test(s) ? 180 : 360) - sum(v)), n(v => v[0] + v[1]), n(v => 360 - sum(v))],
  g413a: [ev, n(v => v[0] * v[1] - v[2]), ev], g413b: [n((v, s) => (/나머지/.test(s) ? v[0] % v[1] : Math.floor(v[0] / v[1]))), n(v => Math.ceil(v[0] / v[1])), n(v => v[0] % v[1])],
  g413c: [ev, n(v => max(range(1, 2000).filter(x => Math.floor(x / v[0]) === v[1]))), ev],
  g414a: [n((v, s) => (/정삼각형/.test(s) ? 3 * v[0] : 2 * v[0] + v[1])), n(v => (v[0] - v[1]) / 2), n(v => (180 - v[0]) / 2)], g414b: [null, null, n(v => 180 - v[0] - v[1])], g414c: [null, n(v => (2 * v[0] + v[1]) / 3), n(v => 180 - 2 * v[0])],
  g415a: [(s, h) => barsOf(h)[quoted(s)], (s, h) => sum(rows(barsOf(h))), n(v => v[1] / v[0] * v[2])], g415b: [n(v => v[1] / v[0]), n(v => Math.ceil(max(v.slice(0, 4)) / v[4])), n(v => v[1] / v[0])],
  g415c: [(s, h) => { const m = [...s.matchAll(/‘(.+?)’/g)].map(x => barsOf(h)[x[1]]); return m[0] - m[1]; }, n((v, s, h) => v[0] - sum(rows(barsOf(h)).filter(x => x !== null))), n(v => max(v) - min(v))],
  g416a: [box, box, box], g416b: [n((v, s) => (v[1] - v[0] === v[2] - v[1] ? 2 * v[2] - v[1] : v[2] ** 2 / v[1])), n((v, s, h) => { const c = stepsOf(h); return c[0] + (c[1] - c[0]) * (v[0] - 1); }), n(v => v[0] + v[1] * (v[2] - 1))],
  g416c: [n(v => 2 * v[8] - v[5]), n(v => v[9] / v[10]), n(v => 2 * v[8] - v[5])],

  g421a: [ev, n(v => v[0] - v[1] - v[2]), ev], g421b: [ev, n(v => v[0] + v[1]), ev], g421c: [ev, n(v => v[0] - v[1]), ev],
  g422a: [null, n((v, s) => (/평행/.test(s) ? v[0] + v[1] : 90 - v[0])), n(v => 90 - v[0])], g422b: [null, n(v => v[0] / 2 - v[1]), n(v => 180 - v[0])],
  g422c: [n((v, s) => (/마름모/.test(s) ? 4 * v[0] : 2 * (v[0] + v[1]))), n(v => 2 * (180 - v[0])), n(v => v[0] / 4)],
  g423a: [n(v => v[0] * v[1]), n((v, s) => { const p = perms(v.slice(0, 3)).map(x => +x.join('') / 100); return /큰/.test(s) ? max(p) : min(p); }), n(v => v[0] * v[1] + v[2] * v[3])],
  g423b: [n(v => v[0] * v[1]), n((v, s) => (/어떤/.test(s) ? v[1] / v[0] * v[2] : 9 - Math.round(v[2] * 100) % 10)), n(max)], g423c: [ev, n(v => v[0] + v[1]), ev], g423d: [ev, n(v => v[0] - v[1] - v[2]), ev],
  g424a: [n((v, s) => v[0] * ng(s)), n(v => v[1] / v[0]), n((v, s) => v[0] * ng(s))], g424b: [s => ng(s) - 3, s => sum(range(2, ng(s) - 2)), s => sum(range(2, ng(s) - 2))],
  g424c: [n((v, s) => v[4] * ({ 정삼각형: 6, 마름모: 3, 사다리꼴: 2 })[s.match(/개를 (\S+) 조각으로만/)[1]]), n(v => (v[3] - v[4] / 2) * 6), n(v => v[0] * 6)],
  g425a: [n((v, s, h) => Object.fromEntries(lineOf(h))[v[0]]), (s, h) => { const v = lineOf(h).map(x => x[1]); return max(v) - min(v); }, n(v => v[1] / v[0] * v[2])],
  g425b: [n((v, s, h) => { const o = Object.fromEntries(lineOf(h)); return o[v[1]] - o[v[0]]; }), (s, h) => { const v = lineOf(h).map(x => x[1]); return max(v.slice(1).map((x, i) => Math.abs(x - v[i]))); }, n(v => max([v[3] - v[1], v[5] - v[3], v[7] - v[5]]))],
  g425c: [n(v => (v[1] + v[3]) / 2), n(v => v[1] + (v[3] - v[1]) * (v[6] - 1)), n(v => (v[1] + v[3]) / 2)],
  g426a: [(s, h) => dotsOf(h)[/오른쪽으로\s+\?/.test(s) ? 0 : 1], n((v, s) => (/에서 오른쪽/.test(s) ? v[0] - v[2] : v[1] - v[3])), n(v => v[0] - v[1])], g426b: [null, null, null], g426c: [null, null, null],

  g511a: [ev, n(v => v[0] - v[1] + v[2]), ev], g511b: [ev, n(v => v[0] - v[1] * v[2] + v[3]), ev], g511c: [ev, ev, ev],
  g512a: [n((v, s) => (/약수/.test(s) ? div(v[0]).length : v[0] * v[1])), n((v, s) => (/보다 작은/.test(s) ? max(range(1, v[0] - 1).filter(x => x % v[1] === 0)) : range(v[0], v[1]).filter(x => x % v[2] === 0).length)), n(v => div(v[0]).length)],
  g512b: [n(v => max(div(v[0]).filter(x => v[1] % x === 0))), n(v => max(div(v[0]).filter(x => v[1] % x === 0))), n(v => g0(v[0], v[1]))],
  g512c: [n(v => range(1, v[1]).find(k => k * v[0] % v[1] === 0) * v[0]), n(v => range(1, v[1]).find(k => k * v[0] % v[1] === 0) * v[0]), n(v => lcm(v[0], v[1]))],
  g513a: [n((v, s) => (/상자/.test(s) ? v[6] * v[3] : v[6] + v[3] - v[0])), n((v, s) => (/상자/.test(s) ? v[6] / v[3] : v[6] - v[3] + v[0])), n(v => v[1] * v[2])],
  g513b: [null, n((v, s) => (/×/.test(s) ? v[1] / v[0] : v[1] - v[0])), n(v => v[1] / v[0])],
  g513c: [n((v, s) => (/테이프/.test(s) ? v[0] + 1 : v[2] - v[0] + v[1])), n(v => v[0] * (v[1] - 1)), n(v => v[6] + 1)],
  g514a: [s => { const [a, b] = frs(s); return b[0] === '□' ? a[0] * b[1] / a[1] : a[1] * b[0] / a[0]; }, s => { const [a, b] = frs(s)[0].map(Number), t = +s.match(/합이 (\d+)/)[1]; return range(1, t).find(d => (t - d) * b === a * d); }, s => { const [a, b] = frs(s); return a[0] * b[1] / a[1]; }],
  g514b: [s => { const [a, b] = frs(s)[0].map(Number), g = g0(a, b); return (/분자는/.test(s) ? a : b) / g; }, n(v => range(1, v[0] - 1).filter(x => g0(x, v[0]) === 1).length), n(v => v[0])],
  g514c: [s => { const f = frs(s); return /공통분모/.test(s) ? lcm(+f[0][1], +f[1][1]) : f[2][0] * f[3][1] / f[2][1]; }, n(v => range(1, 200).filter(x => x / v[2] > v[0] + 1e-9 && x / v[2] < v[1] - 1e-9).length), n(v => v[0])],
  g514d: [null, n(v => range(1, 99).filter(x => x / 10 < v[1] - 1e-9).length), n(max)],
  g515a: [ev, n(v => v[0] + v[1]), ev], g515b: [ev, n(v => v[1] - v[0]), ev], g515c: [ev, n(v => v[0] - v[1]), ev],
  g516a: [n((v, s) => (/직사각형/.test(s) ? 2 * (v[0] + v[1]) : v[0] * (/마름모/.test(s) ? 4 : ng(s)))), n(v => v[0] / 2 - v[1]), n(v => 2 * (v[0] + v[1]))],
  g516b: [n((v, s) => (/km²/.test(s) ? v[0] / 1e6 : /m² =/.test(s) ? v[0] * 1e4 : v[0] * (v[1] || v[0]))), n((v, s) => (/넓이가/.test(s) ? v[0] / v[1] : v[0] / 100 * v[1])), n(v => v[0] * 1e4)],
  g516c: [area, n((v, s) => (/삼각형/.test(s) ? 2 * v[0] / v[1] : v[0] / v[1])), area], g516d: [area, n((v, s) => (/사다리꼴/.test(s) ? 2 * v[2] / (v[0] + v[1]) : 2 * v[0] / v[1])), area],

  g521a: [n((v, s) => v.slice(0, 6).filter(x => ({ 이상: x >= v[6], 이하: x <= v[6], 초과: x > v[6], 미만: x < v[6] })[s.match(/이상|이하|초과|미만/)[0]]).length), n((v, s) => range(1, 200).filter(x => (/이상/.test(s) ? x >= v[0] : x > v[0]) && (/이하/.test(s) ? x <= v[1] : x < v[1])).length), n(v => range(1, 200).filter(x => x > v[0] && x <= v[1]).length)],
  g521b: [n((v, s) => roundTo(s, v[0])), n((v, s) => { const L = range(v[0] - 100, v[0] + 100).filter(x => roundTo(s, x) === v[0]); return /큰/.test(s) ? max(L) : min(L); }), n((v, s) => roundTo(s, v[0]))],
  g521c: [n((v, s) => (/사과/.test(s) ? Math.ceil(v[0] / v[1]) : Math.floor(v[0] / v[1]))), n((v, s) => (/동전/.test(s) ? v[0] - v[0] % 1000 : Math.ceil(v[0] / 1000))), n(v => Math.ceil(v[0] / v[1]))],
  g522a: [ev, n(v => v[0] * v[1]), ev], g522b: [ev, n(v => v[0] * v[1]), ev], g522c: [ev, n(v => v[0] * v[1]), ev],
  g523a: [null, n(v => 180 - v[0] - v[1]), n(v => v[0] - v[1] - v[2])],
  g523b: [s => (/^\s*정사각형이 아닌/.test(s) ? 2 : ng(s)), n((v, s) => (/나머지/.test(s) ? v[1] / 2 - v[2] - v[3] : 2 * sum(v))), n(v => v[0] / 2)],
  g523c: [n(v => 2 * v[0]), n((v, s) => (/둘레/.test(s) ? 2 * (v[0] + v[1]) : 180 - v[0])), n(v => v[0] / 2 - v[1])],
  g524a: [ev, n(v => v[0] * v[1] * v[2]), ev], g524b: [ev, n(v => v[0] * v[1] * v[2]), ev], g524c: [ev, n(v => v[3] * v[4]), ev],
  g525a: [s => (/수직인/.test(s) ? 4 : /평행/.test(s) ? 3 : /모서리/.test(s) ? 12 : /꼭짓점/.test(s) ? 8 : 6), n((v, s) => (/넓은/.test(s) ? max([v[0] * v[1], v[1] * v[2], v[0] * v[2]]) : 4 * sum(v))), n(v => v[0] / 12)],
  // 겨냥도는 그림에서 실선·점선을 셈
  g525b: [(s, h) => { const L = attr(h, 'line'), dash = L.filter(l => l['stroke-dasharray']).length; return /모서리/.test(s) ? (/보이지/.test(s) ? dash : L.length - dash) : /꼭짓점/.test(s) ? (/보이지/.test(s) ? 1 : 7) : 3; }, n((v, s) => sum(v) * (/보이지/.test(s) ? 1 : 3)), n(v => 9 * v[0])],
  g525c: [null, n((v, s, h) => { const r = roll(h), t = texts(h).map(x => +x.t), i = t.indexOf(v[0]); return t[r.findIndex(x => x + r[i] === 7)]; }), n((v, s, h) => 14 * v[0])],
  g526a: [n(v => sum(v) / v.length), n(v => v[0] * v[1] - sum(v.slice(3))), n(v => sum(v) / v.length)], g526b: [n(v => v[0] * v[1]), n(v => v[2] * (v[0] + 1) - v[0] * v[1]), n(v => (v[0] * v[1] + v[2] * v[3]) / (v[0] + v[2]))],
  g526c: [null, n(v => v[0] - v[1]), n(v => range(v[0], v[1]).filter(x => x % 2 === 0).length / v[1])],
};
/* 고르기: 정답 보기 하나만 참이 되는 조건. (보기 html, 문제 글, 문제 html, 모든 보기) */
const best = (o, s, h, all) => { const v = x => nums(plain(x))[0]; return v(o) === max(all.map(v)); };
const kind = v => (max(v) < 90 ? '예각삼각형' : max(v) === 90 ? '직각삼각형' : '둔각삼각형');
const ax = '축', LETTER = { [ax]: 'ACDEMTUVWYHIOX', 점: 'HINOSXZ' };
export const C345 = {
  g312b: o => angleOf(o) === 90, g316b: best, g324c: best, g514d: best,
  g412a: (o, s) => (/둔각/.test(s) ? angleOf(o) > 90 && angleOf(o) < 180 : angleOf(o) < 90),
  g414b: (o, s) => { const v = nums(s); return o === kind(v.length < 3 ? [...v, 180 - sum(v)] : v); },
  g414c: (o, s) => o === `이등변삼각형이면서 ${kind(nums(s))}`,
  g426b: (o, s, h) => { const g = tileOf(pics(h)[0]), m = s.match(/(\d)번/); return str(tileOf(o)) === str(times(/위쪽|아래쪽/.test(s) ? flipV : flipH, m ? +m[1] : 1, g)); },
  g426c: (o, s, h) => { const g = tileOf(pics(h)[0]), d = +s.match(/(\d+)°/)[1] / 90, m = s.match(/(\d)번/); return str(tileOf(o)) === str(times(cw, /반대/.test(s) ? 4 - d : m ? +m[1] : d, g)); },
  g513b: (o, s) => o === (/형은/.test(s) ? `△ = ○ + ${nums(s)[0]}` : `△ = ○ × ${{ 세발자전거: 3, 강아지: 4, 개미: 6, 문어: 8 }[s.trim().split('의')[0]]}`),
  g523a: (o, s, h) => same(tileOf(pics(h)[0]), tileOf(o)), g523b: o => LETTER[ax].includes(o), g523c: o => LETTER.점.includes(o),
  g525c: o => isNet(o),
  g526c: (o, s) => { const r = +(s.match(/빨간 구슬만? (\d+)/) || [0, 0])[1], b = +(s.match(/파란 구슬만? (\d+)/) || [0, 0])[1], p = b / (r + b); return o === (p === 0 ? '불가능하다' : p === 1 ? '확실하다' : p === .5 ? '반반이다' : p < .5 ? '~아닐 것 같다' : '~일 것 같다'); },
};
/* 끝줄이 그림인 수상한 풀이 */
export const PICBUG = { g426b: flipH, g426c: cw };

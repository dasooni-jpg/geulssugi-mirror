// 게임이 만든 문제를 '화면에 보이는 글'만 읽어 따로 다시 풀고, 게임의 답과 견줌
// 실행: node math-review/tests/oracle.mjs [단계마다 문제 수]
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../js');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['rules', 'core', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6']) vm.runInContext(fs.readFileSync(`${dir}/${f}.js`, 'utf8'), ctx, { filename: f });
const { UNITS, rng } = ctx.MR, N = +process.argv[2] || 2000;
const plain = (h) => h.replace(/<span class="wh">(\d+)<\/span><span class="fr"><i>(\d+)<\/i><b>(\d+)<\/b><\/span>/g, '{$1_$2/$3}').replace(/<span class="fr"><i>(\d+)<\/i><b>(\d+)<\/b><\/span>/g, '{$1/$2}').replace(/<[^>]+>/g, ' ');
const V = (s) => { const m = /^\{(?:(\d+)_)?(\d+)\/(\d+)\}$/.exec(s); return m ? (+(m[1] || 0)) + m[2] / m[3] : +s; };
const T = String.raw`(\{[^}]+\}|\d+(?:\.\d+)?)`; const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const grab = (q, re) => { const m = new RegExp(re.replace(/#/g, T)).exec(q); if (!m) throw new Error('글을 못 읽음: ' + q); return m.slice(1).filter(x => x !== undefined).map(V); };
const pi = 3.14, S = {
  '1-1': (q) => { const [a, c] = grab(q, '# ÷ #'); return { x: a / c }; }, '1-2': (q) => { const [a, c] = grab(q, '# ÷ #'); return { x: a / c }; },
  '1-3': (q, p) => { if (p.kind === 'pick') { const [a, c] = grab(q, '# ÷ #'); const good = p.opts.filter(o => { const [x, y] = grab(plain(o.t), '# × #'); return near(x * y, a / c); }); if (good.length !== 1 || !good[0].ok || p.opts.filter(o => o.ok).length !== 1) throw new Error('보기 오류 ' + q); return {}; } const [c, a] = grab(q, '물병의 #만큼 채우는 데 주스 # L'); return { x: a / c }; },
  '3-1': (q) => { const [a, b] = grab(q, '# ÷ #'); return { x: a / b }; },
  '3-2': (q) => { const [t, n] = grab(q, '# (?:m|kg|L)[을를] .*? # (?:m|kg|L)씩'); const k = Math.floor(t / n + 1e-9); return { x: k, y: t - n * k }; },
  '3-3': (q) => { if (q.includes('적어도')) { const [t, n] = grab(q, '# (?:kg|L)[을를] 한 .*? # (?:kg|L)까지'); return { x: Math.ceil(t / n - 1e-9) }; } const [a, b] = grab(q, '# ÷ #'), k = q.includes('소수 첫째') ? 10 : 100; return { x: Math.floor(a / b * k + .5 + 1e-9) / k }; },
  '4-1': (q, p) => { const [a, b] = grab(q, '# : #'), g = (x, y) => y ? g(y, x % y) : x; if (!near(a / b, p.a / p.b) || g(p.a, p.b) !== 1) throw new Error('비 오류 ' + q); return { x: p.a, y: p.b }; },
  '4-2': (q) => { let m = new RegExp(`${T} : ${T} = □ : ${T}`).exec(q); if (m) { const [a, b, y] = m.slice(1).map(V); return { x: a * y / b }; } const [a, b, x] = grab(q, '# : # = # : □'); return { x: b * x / a }; },
  '4-3': (q) => { const [a, b, t] = grab(q, '# : #\\s*로 섞어 물감\\s+# mL'); return { x: t * a / (a + b), y: t * b / (a + b) }; },
  '5-1': (q) => { const m = /(반지름|지름)이 (\d+) cm.*?(\d+)바퀴/.exec(q); return { x: +m[2] * (m[1] === '반지름' ? 2 : 1) * pi * m[3] }; },
  '5-2': (q) => { const [n, L] = grab(q, '(\\d+)바퀴\\s*굴러\\s+# cm'); const d = L / n / pi; return { x: /굴렁쇠의\s+반지름/.test(q) ? d / 2 : d }; },
  '5-3': (q) => { let m; if ((m = /한 변이 (\d+) m/.exec(q))) return { x: m[1] ** 2 - (m[1] / 2) ** 2 * pi }; if ((m = /반지름이 (\d+) m인 원 모양 잔디밭 가운데에 반지름이 (\d+) m/.exec(q))) return { x: (m[1] ** 2 - m[2] ** 2) * pi }; if ((m = /지름이 (\d+) m인 반원/.exec(q))) return { x: (m[1] / 2) ** 2 * pi / 2 }; m = /(반지름|지름)이 (\d+) m/.exec(q); const r = m[1] === '지름' ? m[2] / 2 : +m[2]; return { x: r * r * pi / (q.includes('넷으로') ? 4 : 1) }; },
  '6-1': (q, p) => { if (p.kind === 'pick') { const w = q.includes('직사각형') ? '원기둥' : q.includes('직각삼각형') ? '원뿔' : '구'; if (p.opts.filter(o => o.ok).length !== 1 || p.opts.find(o => o.ok).t !== w) throw new Error('보기 오류'); return {}; }
    if (p.s === 'tri' && !near(p.w ** 2 + p.h ** 2, p.l ** 2)) throw new Error('직각삼각형이 아님'); return { x: q.includes('밑면의 지름') ? p.w * 2 : q.includes('모선') ? Math.hypot(p.w, p.h) : q.includes('높이') ? p.h : p.w }; },
  '6-2': (q) => { let m; if ((m = /가로가\s+([\d.]+) cm/.exec(q))) return { x: m[1] / pi / (/밑면의\s+반지름/.test(q) ? 2 : 1) }; m = /반지름이\s+(\d+) cm\s*, 높이가\s+(\d+) cm/.exec(q); return { x: 2 * m[1] * pi, y: +m[2] }; }
};
// 쌓기나무: 쌓기나무를 하나하나 점으로 놓고 세어 봄
function solids(g) { const pts = []; g.forEach((r, y) => r.forEach((h, x) => { for (let z = 0; z < h; z++) pts.push([x, y, z]); })); const R = g.length, C = g[0].length;
  return { n: pts.length, front: Array.from({ length: C }, (_, x) => new Set(pts.filter(p => p[0] === x).map(p => p[2])).size), side: Array.from({ length: R }, (_, i) => new Set(pts.filter(p => p[1] === R - 1 - i).map(p => p[2])).size) }; }
let bad = 0, all = 0; const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
for (const u of UNITS) u.stages.forEach((st, si) => { const key = u.no + '-' + (si + 1), r = rng(u.no * 1000 + si), deck = st.deck ? st.deck(r) : null; const uniq = new Set(); let err = 0;
  for (let i = 0; i < N; i++) { all++; try { const p = st.make(r, i, deck), q = plain(p.q); uniq.add(p.q + JSON.stringify(p.g || ''));
      if (/undefined|NaN|\(를\)|\(을\)/.test(p.q + p.hint + p.sol)) throw new Error('글 오류 ' + p.q + p.sol);
      if (u.no === 2) { const s = solids(p.g); if (si === 0 && s.n !== p.ans.x) throw new Error('개수'); if (si === 1 && (!eq(s.front, p.ans.f) || !eq(s.side, p.ans.s) || !st.check(p, p.ans).ok)) throw new Error('앞옆'); if (si === 2 && !st.check(p, { g: p.g }).ok) throw new Error('설계도'); continue; }
      if (key === '6-3') { if (!st.check(p, p.ans).ok) throw new Error('채점'); continue; }
      const a = S[key](q, p); for (const k in a) if (!near(a[k], p.ans[k])) throw new Error(`${q} → 다시 푼 값 ${k}=${a[k]}, 게임 답 ${p.ans[k]}`);
      if (p.fields) { if (p.fields.some(f => a[f.k] === undefined)) throw new Error('칸 빠짐'); if (!(st.check ? st.check(p, p.ans).ok : ctx.MR.same(p, p.ans))) throw new Error('정답을 틀렸다고 함'); for (const f of p.fields) { if (f.type === 'num' && !f.dec && !Number.isInteger(p.ans[f.k])) throw new Error('소수점 단추가 없는데 답이 소수'); if (String(p.ans[f.k]).length > 8 && f.type !== 'frac') throw new Error('답이 너무 긺 ' + p.ans[f.k]); if (!(p.ans[f.k] > 0)) throw new Error('0 이하 답'); } if (st.diag && !(st.check)) { const d = st.diag(p, p.ans); if (/바꾸는 쪽|그대로 곱한/.test(d || '')) throw new Error('정답에 오답 안내'); } }
    } catch (e) { if (err++ < 3) console.log('  ✗', key, e.message.slice(0, 260)); bad++; } }
  console.log(`${key} ${st.name}: ${N - err}/${N} 맞음, 서로 다른 문제 ${uniq.size}가지`); });
console.log(bad ? `잘못 ${bad}개` : `모두 맞음 (${all}문제)`); process.exit(bad ? 1 : 0);

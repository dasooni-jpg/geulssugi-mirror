/* 난이도별 문항 검산: node tools/check-levels.mjs [수학 문항을 뽑아 볼 횟수=300]
   개수, 빈칸, 보기 겹침, 정답이 힌트·물음에 그대로 드러남, 정답만 유난히 긴 보기, 수학 답(따로 적은 검산식으로 다시 계산), 풀이의 답을 확인함 */
import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join, dirname } from 'node:path'; import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), g = { console, Math, location: { search: '' }, localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, getElementById: () => null, createElement: () => ({}) }, addEventListener() {} }; g.window = g; vm.createContext(g);
for (const f of [...'korean math science social'.split(' ').map(x => 'units/' + x), ...'korean korean2 math science social'.split(' ').map(x => 'levels/' + x), 'js/figs', 'js/core']) vm.runInContext((f === 'units/korean' ? readFileSync(join(root, 'config.js'), 'utf8') : '') + readFileSync(join(root, f + '.js'), 'utf8'), g, { filename: f });
const times = +process.argv[2] || 300, bad = new Set(); let items = 0, calc = 0, pickN = 0, longN = 0, seen = new Set(); const strip = s => s.replace(/<\/?b>/g, '');
for (const id of g.CORE.ORDER) for (const lv of ['하', '중', '상']) {
  const B = g.LEVELS[id] && g.LEVELS[id][lv]; if (!B || B.length !== 8) { bad.add(`${id} ${lv} 문항이 8개가 아님`); continue; }
  B.forEach((it, k) => { items++; const fn = typeof it === 'function', at = `${id} ${lv}${k + 1}`, no = m => bad.add(`${at}: ${m}`);
    for (let t = 0; t < (fn ? times : 1); t++) { let o; try { o = fn ? it() : { q: it[0], h: it[2], w: it[3], ...(typeof it[1] === 'string' ? { a: it[1] } : it[1]) }; } catch (e) { no('오류 ' + e.message); break; }
      const all = [o.q, o.h, o.w, o.a].join(' '); if (!o.q || !o.h || !o.w) no('빈칸'); if (/undefined|NaN|Infinity|\d\.\d{5,}/.test(all)) no('이상한 글자 ' + all.slice(0, 80)); if (!/<b>/.test(o.w)) no('풀이에 답 표시 없음');
      if (!fn) { if (seen.has(o.q)) no('같은 물음이 또 있음'); seen.add(o.q); }
      if (o.a) { const p = o.a.split('|'); if (p.length !== 4) no('보기 ' + p.length + '개: ' + o.q.slice(0, 50)); if (new Set(p.map(x => x.trim())).size !== p.length) no('보기 겹침 ' + o.a); if (!fn) { const m = Math.max(...p.slice(1).map(x => x.length)); pickN++; if (p[0].length > m) longN++; if (p[0].length >= m * 1.3 && p[0].length - m >= 4) no(`정답만 유난히 긺 (${p[0].length}자, 오답은 ${m}자까지)`); } if (!fn && p[0].length > 2 && o.h.includes(p[0])) no('힌트에 정답이 있음'); if (!fn && p[0].length > 2 && o.q.split('¶').pop().includes(p[0]) && !p.every(x => o.q.includes(x))) no('물음에 정답이 있음: ' + p[0]); }
      else { const v = o.f ? o.f[0] / o.f[1] : o.n; if (!(v >= 0) || !Number.isFinite(v)) no('답이 이상함 ' + v); if (o.f && !o.f.every(Number.isInteger)) no('분수가 이상함'); if (fn) { if (!o.x) no('검산식 없음'); else { const e = vm.runInNewContext(o.x); calc++; if (Math.abs(e - v) > 1e-6) no(`답 ${v} ≠ 검산 ${e} (${o.x})`); } }
        if (!o.f) { const m = [...o.w.matchAll(/<b>([^<]*)<\/b>/g)].map(x => +x[1].replace(/,/g, '')); if (!m.includes(v)) no(`풀이의 답 ${m} ≠ ${v}`); if (Math.abs(v * 1000 - Math.round(v * 1000)) > 1e-6) no('소수가 너무 김 ' + v); } }
    } }); }
console.log(`단원 ${g.CORE.ORDER.length} · 난이도 3 · 문항 ${items} · 다시 계산 ${calc}번 · 잘못 ${bad.size} · 정답이 가장 긴 보기 ${longN}/${pickN}`); [...bad].slice(0, 50).forEach(x => console.log('! ' + x)); if (bad.size) process.exitCode = 1;

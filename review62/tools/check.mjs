/* 정답 검산: 모든 수학식 다시 계산, 빈칸·보기·낱말 개수 확인.  실행: node tools/check.mjs */
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
['math','science','social','korean'].forEach(f => req(`../units/${f}.js`));
const U = globalThis.UNITS, bad = []; let nMath = 0, nQ = 0;
export const ORDER = ['k0','k1','k2','k3','km','k4','k5','k6','m1','m2','m3','m4','m5','m6','s1','s2','s3','s4','o1','o2','o3'];
const S = h => h.flat().reduce((a, b) => a + b, 0), FR = h => h[0].map((_, c) => Math.max(...h.map(r => r[c]))), LV = (h, n) => h.flat().filter(x => x >= n).length, RO = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
const gcd = (a, b) => b ? gcd(b, a % b) : a, RT = (a, b) => [a / gcd(a, b), b / gcd(a, b)];
// 앞에서 본 모양만으로 가능한 쌓기를 모두 세어 가장 많은·적은 개수를 찾음
const MM = (rows, cols, front) => { let mx = 0, mn = 99; const n = rows * cols, m = Math.max(...front); for (let k = 0; k < m ** n; k++) { let x = k; const h = Array.from({ length: rows }, () => Array.from({ length: cols }, () => { const v = x % m + 1; x = Math.floor(x / m); return v; })); if (FR(h).join() === front.join()) { mx = Math.max(mx, S(h)); mn = Math.min(mn, S(h)); } } return [mx, mn]; };
const ev = v => [].concat(Function('S','FR','LV','RO','RT','MM', `return ${v}`)(S, FR, LV, RO, RT, MM));
const nums = t => [...t.replace(/\{(?:(\d+) )?(\d+)\/(\d+)\}/g, (_, w, a, b) => ` ${(+w || 0) + a / b} `).matchAll(/\d+(?:\.\d+)?(?:e-?\d+)?/g)].map(m => +m[0]);
function one(id, where, x) {
  nQ++;
  if (!x.q && !x.s) bad.push(`${id} ${where}: 문제 글 없음`);
  if (!x.a) bad.push(`${id} ${where}: 정답 없음`);
  if (x.c && !x.a.includes(x.c[x.i])) bad.push(`${id} ${where}: 보기 정답 어긋남`);
  if (x.v) { nMath++; const want = ev(x.v), got = nums(x.a).slice(0, want.length); if (got.length !== want.length || want.some((w, i) => Math.abs(w - got[i]) > 1e-6)) bad.push(`${id} ${where}: 계산 ${want} ≠ 적힌 답 ${got} (${x.a})`); }
  else if (id[0] === 'm' && /\d+ [×÷] |몇 (개|cm|배|병|층)/.test(x.q || '') && !/설명|까닭/.test(x.q)) if (/^\d/.test(x.a) || /^약 \d/.test(x.a)) if (!['m6'].includes(id)) bad.push(`${id} ${where}: 검산식 없음 (${x.q})`);
  // '3 × 4 = 12' 같은 풀이 속 식도 다시 계산
  for (const m of (x.a || '').matchAll(/((?:\d+(?:\.\d+)?|\{[^}]+\})(?: [+\-×÷] (?:\d+(?:\.\d+)?|\{[^}]+\}))+) = (\d+(?:\.\d+)?|\{[^}]+\})/g)) { const f = s => s.replace(/\{(?:(\d+) )?(\d+)\/(\d+)\}/g, (_, w, a, b) => `(${+w || 0}+${a}/${b})`).replace(/×/g, '*').replace(/÷/g, '/'); nMath++; if (Math.abs(eval(f(m[1])) - eval(f(m[2]))) > 1e-6) bad.push(`${id} ${where}: 풀이 식 틀림 ${m[0]}`); }
}
for (const id of ORDER) {
  const u = U[id]; if (!u) { bad.push(`${id} 없음`); continue; }
  if (u.sum.some(s => !/\[\[.+?\]\]/.test(s))) bad.push(`${id}: 빈칸 없는 정리 문장`);
  if (u.words.length !== 8) bad.push(`${id}: 낱말 ${u.words.length}개`);
  if (u.words.some(w => /\s/.test(w[0]) || w[0].length > 9)) bad.push(`${id}: 낱말 길이·띄어쓰기`);
  if (u.basic.length !== 8) bad.push(`${id}: 기초 ${u.basic.length}개`);
  if (u.data.qs.length !== 4 || u.err.length !== 4 || u.make.chal.length !== 2 || u.make.self.length !== 3) bad.push(`${id}: 개수`);
  u.basic.forEach((x, i) => one(id, `③${i + 1}`, x)); u.data.qs.forEach((x, i) => one(id, `④${i + 1}`, x)); u.err.forEach((x, i) => one(id, `⑤${i + 1}`, x)); one(id, '⑥보기', u.make.ex); u.make.chal.forEach((x, i) => one(id, `⑥도전${i + 1}`, x));
}
// 자료 값 검산: 태양 고도(서울 북위 37.57도, 추분 무렵)와 10 cm 막대의 그림자
const f = U.s1.data.fig; f.alt.forEach((al, i) => { const sh = 10 / Math.tan(al * Math.PI / 180); if (Math.abs(sh - f.sh[i]) > .06) bad.push(`s1 그림자 ${al}도: ${sh.toFixed(1)} ≠ ${f.sh[i]}`); const H = (9.5 + i - 12.5) * 15 * Math.PI / 180, a2 = Math.asin(Math.cos(37.57 * Math.PI / 180) * Math.cos(H)) * 180 / Math.PI; if (Math.abs(a2 - al) > 2) bad.push(`s1 고도 ${al} vs ${a2.toFixed(1)}`); });
const poem = U.k6.data.text.split('\n\n'); if (poem.length !== 3 || poem.flatMap(p => p.split('\n')).length !== 10) bad.push(`시 연·행 ${poem.length}, ${poem.flatMap(p => p.split('\n')).length}`);
console.log(`단원 ${ORDER.length} · 문항 ${nQ} · 다시 계산한 식 ${nMath} · 잘못 ${bad.length}`); bad.forEach(b => console.log(' -', b));
if (bad.length) process.exitCode = 1;

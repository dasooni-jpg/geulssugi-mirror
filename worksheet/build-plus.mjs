// 문제집형 추가 유형(plus/*.js)을 화면에서 쓰는 파일 하나(bank-plus.bundle.js)로 묶음. plus/ 를 고친 뒤 실행함. 인터넷 없이 됨.
//   node build-plus.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
const at = f => new URL(f, import.meta.url), read = f => readFileSync(at(f), 'utf8');
const FILES = ['core', 'pics', 'calc', 'g3', 'g4a', 'g4b', 'g4c', 'g5a', 'g5b', 'g6a', 'g6b', 'fill'];
const body = FILES.map(f => read(`plus/${f}.js`)).join('\n'), slots = JSON.parse(read('plus/slots.json'));
const box = vm.createContext({ console });
/* 다시 묶어도 유형 번호가 바뀌지 않게 난수를 고정함 */
vm.runInContext('var window = globalThis; (() => { let a = 20261228; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();', box);
vm.runInContext(read('bank.bundle.js') + '\nwindow.BANK = BANK;', box); vm.runInContext(read('bank-more.bundle.js'), box); vm.runInContext(body, box);
/* '틀린 풀이 찾기' 로 쓸 수 있는 유형: 잘못된 풀이가 있고 그 끝이 바른 답과 다름 */
const bugs = JSON.parse(vm.runInContext(`JSON.stringify((() => { const o = {}; for (const id in PLUS.T) { o[id] = []; for (const k of ['extra', 'basic', 'hard', 'top']) PLUS.T[id][k].forEach((f, i) => { let n = 0; for (let t = 0; t < 80; t++) { const q = f(); if (!q) continue; if (q.note) { n = 80; break; } if (q.bad) { const m = q.bad.slice(1, -1), l = [...q.sol.slice(0, q.bad[0]), ...m, ...q.sol.slice(q.bad[0] + m.length)]; if (l[l.length - 1] !== q.sol[q.sol.length - 1]) n++; } } if (n > 7) o[id].push([k, i]); }); } return o; })())`, box));
const ver = createHash('md5').update(read('bank.bundle.js') + read('bank-more.bundle.js') + body + read('plus/index.js') + JSON.stringify(slots)).digest('hex').slice(0, 6);
const out = `/* build-plus.mjs 가 plus/*.js 를 묶어 만든 파일. 직접 고치지 않음 */\n${body}\n${read('plus/index.js').trimEnd()}(window, ${JSON.stringify(slots)}, ${JSON.stringify(bugs)}, '${ver}');\n`;
vm.runInContext(out.slice(out.indexOf('(function (global, SLOTS')), box);
writeFileSync(at('bank-plus.bundle.js'), out);
let short = 0, sum = 0; const P = vm.runInContext('PLUS', box);
for (const id in P.T) for (const k of ['basic', 'hard', 'top', 'bug']) { const own = k === 'bug' ? bugs[id].length : P.T[id][k].length, need = ((slots[id] || {})[k] || []).length; sum += own; if (own < need) { short++; console.log('겹친 자리보다 모자람:', id, k, own, '/', need); } }
console.log(`새 유형 ${sum}개, 모자란 곳 ${short}, 파일 ${(out.length / 1024).toFixed(0)}KB`);

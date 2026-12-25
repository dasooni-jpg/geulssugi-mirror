/* 영어판 만들기: node tools/build-en.mjs   (Node 18+, 추가 설치 없음)
 * 한국어 원본의 글을 en.txt 번역표로 바꾸어 en/ 폴더에 넣음. en/ 안은 저절로 만든 것이니 직접 고치지 않음.
 * 번역이 빠지면 멈추고 빠진 글을 알려 줌. 틀 속 {0} {1} 은 끼워 넣는 값의 자리이고, 순서를 바꾸거나 뺄 수 있음.
 * {0 cup} → 1 cup · 3 cups, {0 batch/batches} → 1 batch · 3 batches, {0?is/are} → 값이 1 이면 is, {0!} → 첫 글자를 소문자로.
 * en.txt: 한 줄에 「한국어 ⇒ 영어」. @u3 아래의 글은 u3.js 에만 씀.
 * 글자 폭이나 낱말 차례가 달라 그림 코드까지 바꿔야 하는 곳은 아래 PATCH 에 적음. */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from './acorn.mjs';

const here = dirname(fileURLToPath(import.meta.url)), base = join(here, '..'), out = join(base, 'en');
const KO = /[ㄱ-ㆎ가-힣]/, rd = (f) => readFileSync(join(base, f), 'utf8');

const LANG = '<a class="lang" href="en/index.html" lang="en" hreflang="en">English</a>';
const PATCH = {   // 파일: [[원본 코드, 바꿀 코드], …] 원본에 없으면 멈춤
  core: [[': .64), 0) * z', ': /[a-z]/.test(c) ? .55 : .64), 0) * z'], ["'ko-KR'", "'en-US'"],
    ["const NM = [", "const NP = ['', '', '', 'triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon'];\nconst n_ = (v, one, many) => `${v} ${+v === 1 ? one : many}`, c_ = (v, one, many) => +v === 1 ? one : many, l_ = (v) => v.replace(/(^|>)([A-Z])/, (_, a, b) => a + b.toLowerCase());\nconst NM = ["]],
  app: [["' ' + q.unit", "(q.unit === '%' ? '' : ' ') + q.unit"]],
  book: [['<span>6-${u.sem} ${u.t}', '<span>Grade 6-${u.sem} · ${u.t}']],
  u2: [['NM[p.n]}각형', 'NP[p.n]}각형'], ['NM[n]}각형', 'NP[n]}각형'], ["`${NM[p.n]}각기둥`, { a: 'start', z: 58", "NM[p.n][0].toUpperCase() + NM[p.n].slice(1) + ' prism', { a: 'start', z: 33"], ["172, '직사각형'", "172, 'rectangles'"],
    ["'1개', '삼각형'", "'1', 'Triangles'"], ["T(462, 106, '밑면'", "T(462, 106, 'Base'"], ["T(462, 156, '옆면'", "T(462, 156, 'Sides'"], ['T(560, 106,', 'T(584, 106,'], ['T(560, 156,', 'T(584, 156,'], ['T(560, 206,', 'T(584, 206,']],
  u4: [["[[`${p.a} 대 `, p.b, ''], [`${wa(p.a)} `, p.b, '의 비'], ['', p.b, `에 대한 ${p.a}의 비`], [`${p.a}의 `, p.b, '에 대한 비']]", "[[`${p.a} to `, p.b, ''], [`the ratio of ${p.a} to `, p.b, ''], [`${p.a} for every `, p.b, ''], [`${p.a} compared with `, p.b, '']]"],
    ["['진하기', '=', {", "[{"], ["1)} %`, z: 46", "1)} %`, z: 36"],
    ["t: '비율', q", "t: 'Value of a ratio', q"],
    ["T(150, 60, '비교하는 양'", "T(150, 60, 'Compared'"], ["T(150, 118, '기준량'", "T(150, 118, 'Base'"], ["n: '비교하는 양', d: '기준량'", "n: 'compared', d: 'base'"],
    ["[{ t: '100칸', f: BASE }, '중', { t: `${Math.round(n * k(s, 2.1, 2.9))}칸`, f: CMP, z: 40, w: 800 }]", "[{ t: Math.round(n * k(s, 2.1, 2.9)), f: CMP, z: 40, w: 800 }, 'out of', { t: '100', f: BASE }]"],
    ['<b>비</b>라고', '<b>ratio</b>라고'], ['<b>비율</b>이라고', '<b>value of the ratio</b>이라고'], ['<b>백분율</b>이라고', '<b>percentage</b>이라고']],
  v1: [["T(22, y2 + 8, '시간'", "T(22, y2 + 8, 'Time'"]],
  v3: [["`${l + 1}층`, { a: 'start', z: 30", "`${l + 1}층`, { a: 'start', z: 22"]],
  v6: [["T(X, y + 9, n, { a: 'start', z: 28", "T(X, y + 9, n, { a: 'start', z: 24"]],
  index: [['<html lang="ko">', '<html lang="en">'], [LANG, LANG.replace('en/index.html', '../index.html').replaceAll('"en"', '"ko"').replace('English', 'Korean-link')]],
};
const T = { '': new Map() }, used = new Set(), missing = new Map();
let sec = '';
try {
  readFileSync(join(here, 'en.txt'), 'utf8').split(/\r?\n/).forEach((l, i) => {
    if (!l.trim() || l[0] === '#') return;
    if (/^@\w*$/.test(l)) { sec = l.slice(1); T[sec] ||= new Map(); return; }
    const p = l.indexOf(' ⇒ '); if (p < 0) throw new Error(`en.txt ${i + 1}줄: 「 ⇒ 」가 없음`);
    if (T[sec].has(l.slice(0, p))) throw new Error(`en.txt ${i + 1}줄: 같은 글이 두 번 있음 → ${l}`);
    T[sec].set(l.slice(0, p), l.slice(p + 3).replace(/^∅$/, ''));
  });
} catch (e) { if (e.code !== 'ENOENT') throw e; }

function look(key, file) {
  const s = T[file]?.has(key) ? file : T[''].has(key) ? '' : null;
  if (s === null) { if (!missing.has(file)) missing.set(file, new Set()); missing.get(file).add(key); return key; }
  used.add(s + '\0' + key); return T[s].get(key);
}
// 글 하나를 번역. 꺾쇠(태그)와 줄바꿈은 그대로 두고 사이의 글만 바꿈
const words = (t, file) => t.split(/(<[^<>]*>|\n\s*)/).map((q, i) => {
  if (i % 2 || !KO.test(q)) return i % 2 && KO.test(q) ? q.replace(/((?:aria-label|title|content)=")([^"]*)(")/g, (_, a, b, c) => a + (KO.test(b) ? words(b, file) : b) + c) : q;
  const [, a, m, z] = q.match(/^(\s*)([\s\S]*?)(\s*)$/), ids = [], key = m.replace(/\{\{(\d+)\}\}/g, (_, n) => { if (!ids.includes(n)) ids.push(n); return `{${ids.indexOf(n)}}`; });
  return a + look(key, file).replace(/\{(\d)(?:([ ?!])([a-z/]*))?\}/g, (_, n, w, v) => { if (ids[n] == null) throw new Error(`${file}: 없는 자리 {${n}} → ${key}`); return `{{${ids[n]}${w ? w + v : ''}}}`; }) + z;
}).join('');

// 영어식 단위 쓰기: 75 % → 75%, × 100 = 20 (%) → × 100% = 20%, 30 (cm³) → 30 cm³
const tidy = (t) => t.replace(/× 100 = ([^=]*?) \(%\)/g, '× 100% = $1%').replace(/^× 100 =$/, '× 100% =').replace(/× 100(?=<)/g, '× 100%').replace(/ \((%|cm²|cm³)\)/g, ' $1').replace(/ %/g, '%');
const en = (t, file) => tidy(KO.test(t) ? words(t, file) : t);

function js(src, file) {
  const code = (node) => {   // node 안의 글을 바꾼 코드
    const hits = [];
    (function walk(n) {
      if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(walk);
      if (n.type === 'Literal' && typeof n.value === 'string') { if (en(n.value, file) !== n.value) hits.push([n.start, n.end, JSON.stringify(en(n.value, file))]); return; }
      if (n.type === 'TemplateLiteral') { hits.push([n.start, n.end, tpl(n)]); return; }
      for (const k in n) if (k !== 'type' && n[k] && typeof n[k] === 'object' && !(n[k] instanceof RegExp)) walk(n[k]);
    })(node);
    let t = '', at = node.start; hits.sort((a, b) => a[0] - b[0]).forEach(([a, b, v]) => { t += src.slice(at, a) + v; at = b; }); return t + src.slice(at, node.end);
  };
  const hole = (q, xs) => { const [, i, w, v] = q.match(/^(\d+)([ ?!])?(.*)$/); if (!w) return '${' + xs[i] + '}'; if (w === '!') return '${l_(' + xs[i] + ')}'; const [one, many = one + 's'] = v.split('/'); return '${' + `${w === ' ' ? 'n_' : 'c_'}(${xs[i]}, '${one}', '${many}')` + '}'; };
  const tpl = (n) => {
    const xs = n.expressions.map((e) => e.type === 'TemplateLiteral' ? tpl(e) : code(e));
    const full = n.quasis.map((q, i) => q.value.cooked + (i < xs.length ? `{{${i}}}` : '')).join('');
    return '`' + en(full, file).split(/\{\{(\d+(?:[ ?!][a-z/]*)?)\}\}/).map((q, i) => i % 2 ? hole(q, xs) : q.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')).join('') + '`';
  };
  return code(parse(src, { ecmaVersion: 'latest', sourceType: 'script' }));
}

const patched = (f, src) => (PATCH[f] || []).reduce((s, [a, b]) => { if (!s.includes(a)) throw new Error(`PATCH ${f}: 원본에서 찾지 못함 → ${a}`); return s.replaceAll(a, b); }, src);
const files = ['core', 'book', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'app'], made = {};
for (const f of files) made[f + '.js'] = js(patched(f, rd(f + '.js')), f);
made['index.html'] = words(patched('index', rd('index.html')), 'index').replaceAll('Korean-link', '한국어');
if (missing.size) {
  for (const [f, s] of missing) { console.log('@' + f); for (const q of s) console.log(q + ' ⇒ '); }
  console.error(`번역이 없는 글 ${[...missing.values()].reduce((n, s) => n + s.size, 0)}개 — 위 줄을 tools/en.txt 의 같은 @구역에 채울 것`); process.exit(1);
}
// 원본에서 사라진 글은 번역표에서도 지우도록 알림
const idle = Object.entries(T).flatMap(([s, m]) => [...m.keys()].filter((k) => !used.has(s + '\0' + k)).map((k) => `@${s} ${k}`));
if (idle.length) console.warn(`쓰이지 않는 번역 ${idle.length}개\n` + idle.join('\n'));
mkdirSync(out, { recursive: true });
for (const [f, t] of Object.entries(made)) writeFileSync(join(out, f), t);
for (const f of ['style.css', 'qrcode.js']) copyFileSync(join(base, f), join(out, f));
console.log(`en/ 완성: 번역 ${used.size}개`);

/* 한국어·영어 두 벌 만들기. 배포 파일을 만들 때만 돎(Node 18+, 추가 설치 없음).
 * js/ 의 한국어 글을 모두 찾아 번호로 바꾸고, 번호에 맞는 한국어 표와 영어 표를 화면 맨 앞에 넣음.
 * 주소 뒤에 ?lang=en 이 있으면 영어 표를 씀. 번역이 빠지거나 {0} 개수가 다르면 멈추고 알려 줌. */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from './acorn.mjs';

const here = dirname(fileURLToPath(import.meta.url)), KO = /[ㄱ-ㆎ가-힣]/, MARK = '<!--i18n-->', EX = 0xe000;

function table() {
  const all = {}; let sec = ''; all[''] = new Map();
  readFileSync(join(here, 'en.txt'), 'utf8').split(/\r?\n/).forEach((l, i) => {
    if (!l.trim() || l[0] === '#') return; if (/^@\w+$/.test(l)) { sec = l.slice(1); all[sec] = all[sec] || new Map(); return; }
    const p = l.indexOf(' ⇒ '); if (p < 0) throw new Error(`en.txt ${i + 1}줄: 「 ⇒ 」가 없음`); const k = l.slice(0, p).replace(/\\n/g, '\n'), v = l.slice(p + 3).replace(/\\n/g, '\n');
    if (all[sec].has(k)) throw new Error(`en.txt ${i + 1}줄: 같은 글이 두 번 있음 → ${k}`); all[sec].set(k, v);
  }); return all;
}

export function translator() {
  const T = table(), used = new Set(), ko = [], en = [], at = new Map(), bad = [];
  /* 글 하나 → 표의 번호 */
  const idx = (key, file) => {
    const sec = T[file] && T[file].has(key) ? file : T[''].has(key) ? '' : null; if (sec === null) { bad.push(`${file}: 번역이 없음 → ${key.replace(/\n/g, '\\n')}`); return 0; }
    used.add(sec + '\u0000' + key); const v = T[sec].get(key), id = key + '\u0000' + v, nums = (s) => [...new Set([...s.matchAll(/\{(\d)/g)].map((m) => m[1]))].sort().join();
    if (nums(key) !== nums(v)) bad.push(`${file}: 끼워 넣는 값이 다름 → ${key}`); if (!at.has(id)) { at.set(id, ko.length); ko.push(key); en.push(v); } return at.get(id);
  };
  /* 글 조각들(사이사이 값 xs) → 코드 */
  const build = (full, xs, file) => {
    const out = []; // 문자열이면 그대로, 배열이면 코드
    const text = (s) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); if (!KO.test(m[2])) return raw(s); raw(m[1]); const as = []; const key = m[2].replace(/[\ue000-\ue0ff]/g, (c) => { as.push(xs[c.charCodeAt(0) - EX]); return `{${as.length - 1}}`; }), n = idx(key, file); out.push([as.length ? `$F(${n},${as.join(',')})` : `$T[${n}]`]); raw(m[3]); };
    const raw = (s) => { let b = ''; for (const c of s) { const n = c.charCodeAt(0) - EX; if (n >= 0 && n < 256) { if (b) out.push(b); b = ''; out.push([xs[n]]); } else b += c; } if (b) out.push(b); };
    if (/<\/?[a-z]/i.test(full)) for (const p of full.split(/(<[^>]*>)/)) { if (p[0] !== '<') text(p); else for (const q of p.split(/("[^"]*")/)) if (q[0] === '"' && KO.test(q)) { raw('"'); text(q.slice(1, -1)); raw('"'); } else raw(q); } else text(full);
    if (out.length === 1) return typeof out[0] === 'string' ? JSON.stringify(out[0]) : out[0][0];
    return '`' + out.map((o) => typeof o === 'string' ? o.replace(/[\\`]/g, '\\$&').replace(/\$\{/g, '\\${') : '${' + o[0] + '}').join('') + '`';
  };
  const js = (src, file) => {
    const ast = parse(src, { ecmaVersion: 2024, sourceType: 'script' });
    const conv = (from, to, node) => { // from~to 사이의 코드를 번역된 코드로
      const R = []; const walk = (x, par, key) => {
        if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach((y) => walk(y, par, key));
        if (x.type === 'Literal' && typeof x.value === 'string' && KO.test(x.value)) { const c = build(x.value, [], file); R.push([x.start, x.end, par && par.type === 'Property' && key === 'key' && !par.computed ? `[${c}]` : c]); return; }
        if (x.type === 'TemplateLiteral' && par && par.type !== 'TaggedTemplateExpression' && x.quasis.some((q) => KO.test(q.value.cooked))) { const xs = x.expressions.map((e) => conv(e.start, e.end, e)); R.push([x.start, x.end, build(x.quasis.map((q, i) => q.value.cooked + (i < xs.length ? String.fromCharCode(EX + i) : '')).join(''), xs, file)]); return; }
        for (const k in x) if (k !== 'type' && k !== 'start' && k !== 'end') walk(x[k], x, k);
      }; walk(node, { type: '' }, ''); R.sort((a, b) => a[0] - b[0]); let o = '', p = from; for (const [a, b, c] of R) { o += src.slice(p, a) + c; p = b; } return o + src.slice(p, to);
    }; return conv(0, src.length, ast);
  };
  /* 화면 맨 앞에 넣을 표. title·label 은 index.html 에 적힌 글 */
  const head = (title, labels) => { const lab = {}; for (const l of labels) { const n = idx(l, 'index'); lab[l] = en[n]; } return `(function(G){var e=/[?&]lang=en(&|$)/.test(location.search),k=${JSON.stringify(ko)},n=${JSON.stringify(en)};G.DC_LANG=e?'en':'ko';var T=G.$T=e?n:k;G.$F=function(i){var a=arguments;return T[i].replace(/\\{(\\d)(?:\\|([^|}]*)\\|([^}]*))?\\}/g,function(m,d,o,s){var v=a[+d+1];return o===void 0?String(v):+v===1?o:s})};if(e){var d=document,L=${JSON.stringify(lab)};d.documentElement.lang='en';d.title=${JSON.stringify(title)};d.querySelectorAll('[aria-label]').forEach(function(x){var v=L[x.getAttribute('aria-label')];if(v)x.setAttribute('aria-label',v)})}})(globalThis);`.replace(/<\/script/gi, '<\\/script'); };
  const check = () => { for (const s in T) for (const k of T[s].keys()) if (!used.has(s + '\u0000' + k)) bad.push(`쓰지 않는 번역 → ${s ? '@' + s + ' ' : ''}${k.replace(/\n/g, '\\n')}`); return bad; };
  return { js, head, check, ko, en, MARK };
}

/* node tools/i18n.mjs → 빠진 번역 확인 */
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = translator(), d = join(here, '..', 'js'); for (const f of readdirSync(d)) parse(t.js(readFileSync(join(d, f), 'utf8'), f.replace(/\.js$/, '')), { ecmaVersion: 2024, sourceType: 'script' });
  const b = t.check(); console.log(b.length ? b.join('\n') : `빠진 번역 없음 (글 ${t.ko.length}개)`); process.exitCode = b.length ? 1 : 0;
}

/*
 * 다람노트(daramnote.com) 소개 페이지에 이 앱을 넣음:
 *   node net-fold/tools/add-to-daramnote.mjs <다람노트 워커 파일> <결과 파일>
 * 여러 번 돌려도 한 번만 들어가고, 글이 달라졌으면 새 글로 바꿈. 글은 daramnote-intro.json 에서 고침.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const [, , from, to] = process.argv, I = JSON.parse(readFileSync(new URL('./daramnote-intro.json', import.meta.url), 'utf8'));
let s = readFileSync(from, 'utf8'); const nl = s.includes('\r\n') ? '\r\n' : '\n', add = [];
function put(name, has, anchor, text) {
  const at = s.indexOf(has);
  if (at >= 0) { // 이미 있으면 새 글로 바꿈
    const one = !text.trimEnd().includes('\n'), stop = one ? nl : `${nl}  },${nl}`, end = s.indexOf(stop, at) + stop.length;
    if (end < stop.length + at) throw new Error(`${name}: 끝나는 자리를 찾지 못함`);
    if (s.slice(at, end) !== text) { s = s.slice(0, at) + text + s.slice(end); add.push(name + '(바꿈)'); } return;
  }
  const n = s.split(anchor).length - 1; if (n !== 1) throw new Error(`${name}: 넣을 자리를 찾지 못함 (${n}곳)`);
  s = s.replace(anchor, () => text + anchor); add.push(name);
}
put('영어 소개', `  ${I.id}: { path:`, `  ${I.after}: { path:`, `  ${I.id}: ${JSON.stringify(I.en).replace(/^\{"path":/, '{ path: ')},${nl}`);
put('영어 이름', `  ${I.id}: "${I.enName}"`, `  ${I.after}: "`, `  ${I.id}: "${I.enName}",${nl}`);
if (s.includes('KO_APPS.')) put('한국어 소개', `KO_APPS.${I.id} = `, `KO_APPS.${I.after} = `, `KO_APPS.${I.id} = ${JSON.stringify(I.ko)};${nl}`);
if (s.includes('const KO_EXTRA')) put('수업 활용', `  "${I.id}": {`, `  "${I.after}": {${nl}    "why"`, `  "${I.id}": ${JSON.stringify(I.extra, null, 2).replace(/\n/g, `${nl}  `)},${nl}`);
writeFileSync(to, s); console.log(add.length ? '넣음: ' + add.join(', ') : '이미 같은 글이 들어 있음');

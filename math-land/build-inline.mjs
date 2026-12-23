// 화면 파일을 워커 안에 담은 배포본을 만듦 (화면 파일 업로드가 막힌 클라우드 작업 환경용).
// 사용: node build-inline.mjs <결과 폴더>  →  그 폴더에서 wrangler deploy. 주소와 방 서버는 일반 배포와 같음
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const here = import.meta.dirname, out = process.argv[2]; if (!out) throw new Error('결과 폴더를 적어 주세요');
const TYPE = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' }, files = {};
for (const n of readdirSync(join(here, 'public'))) {
  if (n === '_headers') continue;
  const body = readFileSync(join(here, 'public', n), 'utf8'), type = TYPE[n.split('.').pop()]; if (!type) throw new Error('모르는 파일 ' + n);
  files[n === 'index.html' ? '/' : '/' + n.replace(/\.html$/, '')] = { body, type: type + '; charset=utf-8', tag: `"${createHash('sha256').update(body).digest('hex').slice(0, 20)}"` };
}
const extra = Object.fromEntries(readFileSync(join(here, 'public/_headers'), 'utf8').split('\n').filter(l => /^\s+\S/.test(l)).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim().toLowerCase(), l.slice(i + 1).trim()]; }));
mkdirSync(out, { recursive: true }); cpSync(join(here, 'src'), join(out, 'src'), { recursive: true });
writeFileSync(join(out, 'src/files.js'), `export const FILES = ${JSON.stringify(files)};\nexport const EXTRA = ${JSON.stringify(extra)};\n`);
writeFileSync(join(out, 'src/entry.js'), `import api from './worker.js';
import { FILES, EXTRA } from './files.js';
export { MathRoom } from './worker.js';
export default { fetch(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname;
  if (p.startsWith('/api/')) return api.fetch(req, env, ctx);
  if (p.endsWith('.html')) return Response.redirect(url.origin + p.replace(/(index)?\\.html$/, '') + url.search, 307);
  const f = Object.hasOwn(FILES, p) ? FILES[p] : null; if (!f) return new Response('없는 주소예요', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const headers = { ...EXTRA, 'content-type': f.type, 'cache-control': 'public, max-age=0, must-revalidate', etag: f.tag };
  if ((req.headers.get('if-none-match') || '').includes(f.tag)) return new Response(null, { status: 304, headers });
  return new Response(f.body, { headers });
} };
`);
writeFileSync(join(out, 'wrangler.toml'), readFileSync(join(here, 'wrangler.toml'), 'utf8').replace('src/worker.js', 'src/entry.js').replace(/\[assets\][\s\S]*?\n\n/, ''));

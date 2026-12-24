/* 실주소(cut.daramnote.com)용 워커 파일 만들기.  node tools/build-live.mjs <결과 파일.js>  →  워커 daram-cut 에 올림
 * 파일 이름에 내용 번호를 붙여 브라우저가 한 번만 받게 함. 다시 들어오면 화면 틀(몇 KB)만 받음.
 * 데이터베이스·비밀키 없음. 영상과 작품은 서버로 오지 않음. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { translator } from './i18n.mjs';

const base = join(dirname(fileURLToPath(import.meta.url)), '..'), HOST = 'https://cut.daramnote.com', VERIFY = 'google7b0b1a4e5c323d51.html';
const KO = { title: '다람컷 | 설치 없이 쓰는 동영상 편집기', desc: '설치와 가입 없이 브라우저에서 바로 쓰는 동영상 편집기. 자르기, 자막, 전환, 필터, 효과, 배경음악, 얼굴 모자이크를 넣어 MP4로 내보냄. 영상은 컴퓨터 밖으로 나가지 않음.' };
const EN = { title: 'Daram Cut | Free online video editor, no install', desc: 'A free video editor that runs in your browser. Trim clips, add captions, transitions, filters, effects, music and face blur, then export to MP4. No sign-up, and your videos never leave your computer.' };
const read = (f) => readFileSync(join(base, f), 'utf8'), files = {}, TYPE = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };
const put = (name, ext, body) => { const p = `/f/${name}-${createHash('sha256').update(body).digest('hex').slice(0, 10)}.${ext}`; files[p] = typeof body === 'string' ? { t: TYPE[ext], s: body } : { t: TYPE[ext], b: body.toString('base64') }; return p; };
const pic = (f) => { const [n, e] = f.split('.'); return put(n, e, readFileSync(join(base, f))); };

const tr = translator(), src = read('index.html'), scripts = [...src.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const js = scripts.filter((s) => s !== 'vendor/media.js').map((s) => s.startsWith('js/') ? tr.js(read(s), s.slice(3, -3)) : read(s));
const labels = [...new Set([...src.split('<script')[0].matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]))], head = tr.head(EN.title, labels), bad = tr.check();
if (bad.length) { console.error('영어 번역을 고칠 것 (tools/en.txt)\n' + bad.join('\n')); process.exit(1); }
const media = put('media', 'js', read('vendor/media.js')), app = put('app', 'js', [head, ...js].join('\n;\n')), css = put('style', 'css', read('style.css'));

const att = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const page = (en) => {
  const M = en ? EN : KO, self = HOST + (en ? '/?lang=en' : '/'), og = HOST + pic(en ? 'og-en.jpg' : 'og.jpg');
  let h = src.replace(/<!--(?!i18n)[\s\S]*?-->\n?/g, '').replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<title>[^<]*<\/title>/, `<title>${att(M.title)}</title>`).replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${att(M.desc)}">
<link rel="canonical" href="${self}">
<link rel="alternate" hreflang="ko" href="${HOST}/"><link rel="alternate" hreflang="en" href="${HOST}/?lang=en"><link rel="alternate" hreflang="x-default" href="${HOST}/">
<meta property="og:type" content="website"><meta property="og:url" content="${self}"><meta property="og:title" content="${att(M.title)}"><meta property="og:description" content="${att(M.desc)}"><meta property="og:image" content="${og}"><meta property="og:locale" content="${en ? 'en_US' : 'ko_KR'}">
<meta name="twitter:card" content="summary_large_image">`);
  h = h.replace('href="style.css"', `href="${css}"`).replace(/<img data-p="([^"]+)" src="([^"]+)" alt="">/g, (m, n, f) => (n === (en ? 'sample' : 'sample-en')) ? '' : `<img data-p="${n}" src="${pic(f)}" alt="">`);
  h = h.replace(/<!--i18n-->[\s\S]*<\/script>/, `<script src="${media}"></script>\n<script src="${app}"></script>`);
  if (en) h = h.replace('<html lang="ko">', '<html lang="en">').replace(/<noscript>[^<]*<\/noscript>/, '<noscript>Turn on JavaScript to use this editor.</noscript>');
  if (/src="(js|vendor)\//.test(h) || !h.includes(app)) throw new Error('화면 틀에 바꾸지 못한 곳이 있음'); return h;
};
const alt = `<xhtml:link rel="alternate" hreflang="ko" href="${HOST}/"/><xhtml:link rel="alternate" hreflang="en" href="${HOST}/?lang=en"/>`;
const out = `/* 다람컷 (cut.daramnote.com) 워커. 자동 생성본: daram-cut/tools/build-live.mjs. 화면과 그림을 내려 주기만 함 */
const KO = ${JSON.stringify(page(false))};
const EN = ${JSON.stringify(page(true))};
const F = ${JSON.stringify(files)};
const ONE = { '/robots.txt': ['text/plain', ${JSON.stringify(`User-agent: *\nAllow: /\n\nSitemap: ${HOST}/sitemap.xml\n`)}],
  '/sitemap.xml': ['application/xml', ${JSON.stringify(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>${HOST}/</loc>${alt}</url><url><loc>${HOST}/?lang=en</loc>${alt}</url></urlset>\n`)}],
  '/${VERIFY}': ['text/html', 'google-site-verification: ${VERIFY}'] };
const HTML = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache, no-transform', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };

export default {
  fetch(request) {
    const url = new URL(request.url), p = url.pathname;
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
    if (url.protocol === 'http:' && url.hostname.endsWith('daramnote.com')) { url.protocol = 'https:'; return Response.redirect(url.href, 301); }
    if (p === '/') { const en = url.searchParams.get('lang') === 'en'; return new Response(en ? EN : KO, { headers: { ...HTML, 'content-language': en ? 'en' : 'ko' } }); }
    const f = Object.hasOwn(F, p) && F[p];
    if (f) return new Response(f.s !== undefined ? f.s : Uint8Array.from(atob(f.b), (c) => c.charCodeAt(0)), { headers: { 'content-type': f.t, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
    if (Object.hasOwn(ONE, p)) return new Response(ONE[p][1], { headers: { 'content-type': ONE[p][0] + '; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    if (p === '/favicon.ico') return new Response(null, { status: 204, headers: { 'cache-control': 'public, max-age=86400' } });
    return new Response('<!doctype html><meta charset="utf-8"><title>404</title><p>없는 주소임. <a href="/">다람컷 열기</a> · <a href="/?lang=en">Open Daram Cut</a></p>', { status: 404, headers: HTML });
  }
};
`;
writeFileSync(process.argv[2], out);
console.log(`OK 워커 ${Math.round(Buffer.byteLength(out) / 1024)} KB · 화면 틀 ${Math.round(page(false).length / 1024)} KB`); for (const p in files) console.log('  ', p, Math.round((files[p].s ? Buffer.byteLength(files[p].s) : files[p].b.length * .75) / 1024) + ' KB');

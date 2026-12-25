/*
 * 실제 주소(shape.daramnote.com)용 워커 파일 만들기:  node net-fold/tools/build-live.mjs <결과.js>
 *  - 화면 하나에 모든 파일을 넣음 (서버·DB·비밀값 없음)
 *  - ?lang=en 으로 열면 제목·설명도 영어로 내려 줌
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const dir = join(dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2], read = (f) => readFileSync(join(dir, f), 'utf8'), SITE = 'https://shape.daramnote.com/';
if (!out) { console.error('결과 파일 이름을 적어 주세요.'); process.exit(1); }
let html = read('index.html').replace('<link rel="stylesheet" href="style.css">', () => `<style>\n${read('style.css')}</style>`).replace(/<script src="(js\/[\w-]+\.js)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/gi, '<\\/script')}</script>`);
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' stroke='%231b1a17' stroke-width='1.8' stroke-linejoin='round'%3E%3Cpath d='M16 3 28 9.5 16 16 4 9.5z' fill='%23fff'/%3E%3Cpath d='M4 9.5 16 16v13L4 22.5z' fill='%23ff7d4f'/%3E%3Cpath d='M28 9.5 16 16v13l12-6.5z' fill='%231b1a17'/%3E%3C/svg%3E";
const head = (en) => `<link rel="icon" href="${icon}">\n<link rel="canonical" href="${SITE}${en ? '?lang=en' : ''}">\n<link rel="alternate" hreflang="ko" href="${SITE}">\n<link rel="alternate" hreflang="en" href="${SITE}?lang=en">\n`;
const desc = /<meta name="description" content="[^"]*">/, ko = html.replace(/<meta name="claude:search"[^>]*>\n/, '').replace('</head>', () => head(false) + '</head>');
const en = ko.replace(head(false), () => head(true)).replace('<html lang="ko">', '<html lang="en">').replace(/<title>[^<]*<\/title>/, '<title>Daram Nets – fold cuboid, prism, cylinder, pyramid and cone nets from a photo</title>').replace(desc, '<meta name="description" content="Take a photo of a net in your workbook and fold it into a 3D solid. Reads cuboid, prism, cylinder, pyramid and cone nets. If a net does not work, the app shows why.">');
if (/<(script|link)[^>]+(src|href)="(?!https?:|data:)/.test(ko)) throw new Error('합치지 못한 파일이 있음');
// 두 언어에서 다른 곳은 머리말뿐이므로 몸통은 한 번만 넣음
const cut = (h) => h.indexOf('<style>'), tail = (h) => h.slice(h.indexOf('</style>') + 8, h.indexOf('</head>')), css = ko.slice(cut(ko), ko.indexOf('</style>') + 8), rest = ko.slice(ko.indexOf('</head>'));
if (en.slice(en.indexOf('</head>')) !== rest) throw new Error('영어판 몸통이 다름');
writeFileSync(out, `/* 다람 전개도 — shape.daramnote.com (자동 생성: net-fold/tools/build-live.mjs) */
const KO = ${JSON.stringify([ko.slice(0, cut(ko)), tail(ko)])}, EN = ${JSON.stringify([en.slice(0, cut(en)), tail(en)])}, CSS = ${JSON.stringify(css)}, REST = ${JSON.stringify(rest)};
const HEAD = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache, no-transform', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
export default {
  fetch(request) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\\nAllow: /\\nSitemap: ${SITE}sitemap.xml\\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (url.pathname === '/sitemap.xml') return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}</loc></url><url><loc>${SITE}?lang=en</loc></url></urlset>', { headers: { 'content-type': 'application/xml; charset=utf-8' } });
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (url.pathname !== '/' && url.pathname !== '/index.html') return Response.redirect('${SITE}', 302);
    const h = url.searchParams.get('lang') === 'en' ? EN : KO;
    return new Response(h[0] + CSS + h[1] + REST, { headers: HEAD });
  }
};
`);
console.log(`OK ${out} (${Math.round(readFileSync(out).length / 1024)} KB)`);

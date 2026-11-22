/*
 * 바이브코딩 놀이터 — 온라인 주소로 열기 (Cloudflare Worker)
 * ──────────────────────────────────────────────────────────
 * 화면 하나짜리 정적 앱이라 서버가 하는 일은 화면(HTML)을 내려 주는 것뿐임.
 * 데이터베이스·비밀키·설정이 필요 없음. 학생 정보를 받지도 저장하지도 않음.
 *
 * ※ 이 파일은 build-vibe-cloudflare.mjs 가 만든 자동 생성본임.
 *    화면(index.html, *.js)을 고친 뒤에는 빌드 스크립트를 다시 실행할 것.
 *
 * 올리는 법 (Cloudflare 대시보드에서 한 번만):
 *  1. Workers & Pages → Create → Worker 만들기 (이름 예: vibe-coding)
 *  2. 이 파일 내용을 그대로 붙여넣고 Deploy
 *  3. 끝. 주소는 https://vibe-coding.<계정이름>.workers.dev
 */

const APP_HTML = __APP_HTML__;

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/favicon.ico') return new Response(null, { status: 204 });
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405 });
    }
    return new Response(APP_HTML, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
        'x-content-type-options': 'nosniff',
      },
    });
  },
};

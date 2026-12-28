// 휴대전화 인쇄 검사: node tests/phone-print.cjs   (OUT 폴더를 적으면 그림과 PDF 를 남김)
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), out = process.env.OUT;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const CHROME = devices['Galaxy S9+'].userAgent, IPHONE = devices['iPhone 13'].userAgent;
const WV = 'Mozilla/5.0 (Linux; Android 15; SM-S921N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0);
  const url = `http://127.0.0.1:${server.address().port}/`, b = await chromium.launch(), errs = [];
  /* works: 인쇄가 되는 브라우저인지. 되는 곳은 beforeprint 가 옴 */
  const open = async (ua, works, to = url) => {
    const c = await b.newContext({ ...devices['Galaxy S9+'], userAgent: ua }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(w => { window.printed = 0; window.print = () => { window.printed++; if (w) dispatchEvent(new Event('beforeprint')); }; }, works);
    const cdp = await c.newCDPSession(p); p.left = []; await cdp.send('Page.enable'); cdp.on('Page.frameRequestedNavigation', e => p.left.push(e.url));
    await p.goto(to); return p;
  };
  const make = async p => { await p.locator('.unit:not(.all) > div input').nth(3).check(); await p.click('#make'); };
  const body = p => p.evaluate(() => ['q', 'a'].map(k => [...document.querySelectorAll(`#pages-${k} .page`)].map(e => e.outerHTML).join('')).join('|'));
  const shown = p => p.evaluate(() => document.getElementById('out').open);

  /* 크롬·사파리: 누르면 바로 인쇄 창 */
  for (const ua of [CHROME, IPHONE]) {
    const p = await open(ua, true); await make(p);
    for (const [k, cls] of [['q', 'print-q'], ['a', 'print-a'], ['all', 'print-q print-a']]) { await p.click('#print-' + k); assert.equal(await p.evaluate(() => document.body.className.split(' ').filter(x => x.startsWith('print')).sort().join(' ')), cls.split(' ').sort().join(' ')); }
    assert.equal(await p.evaluate(() => window.printed), 3); await p.waitForTimeout(1700); assert.equal(await shown(p), false); await p.context().close();
  }
  /* 인쇄가 안 되는 모르는 화면: 안내가 뜸 */
  { const p = await open(CHROME, false); await make(p); await p.click('#print-all'); await p.waitForTimeout(1700); assert.equal(await shown(p), true); await p.click('#out-close'); await p.context().close(); }

  /* 앱 안 화면: 바깥 인터넷 앱으로 넘기고, 넘어간 쪽에 똑같은 학습지가 나와 인쇄 창이 뜸 */
  const cases = [['카카오톡', WV + ' KAKAOTALK 25.9.0', /^kakaotalk:\/\/web\/openExternal\?url=/], ['네이버', WV + ' NAVER(inapp; search; 2000; 12.10.0)', /^intent:\/\//], ['아이폰 네이버', IPHONE + ' NAVER(inapp; search; 2000; 12.10.0)', /^x-safari-http/]];
  for (const [name, ua, want] of cases) {
    const p = await open(ua, false); await p.selectOption('#size', 'l'); await p.fill('#title', '비와 비율 <b>확인</b> & 1#2'); await p.uncheck('#showPic');
    if (name === '네이버') { await p.selectOption('#mix', 'short'); await p.selectOption('#fit', '2'); await p.selectOption('#how', 'style'); }
    await make(p); const was = await body(p);
    await p.click('#print-a'); await p.waitForTimeout(300);
    assert.equal(await shown(p), true, name); assert.equal(await p.evaluate(() => window.printed), 0);
    const to = p.left.find(u => want.test(u)); assert.ok(to, name + ' ' + JSON.stringify(p.left));
    if (out && name === '카카오톡') await p.screenshot({ path: out + '/inapp.png' });
    const real = to.startsWith('kakao') ? decodeURIComponent(to.split('url=')[1]) : to.startsWith('intent') ? 'http://' + to.slice(9).split('#Intent;')[0] : to.slice(9);
    const r = await open(CHROME, true, real); await r.waitForFunction(() => window.printed === 1);
    assert.equal(await body(r), was, name + ': 옮긴 학습지가 같아야 함');
    assert.equal(await r.evaluate(() => location.search), ''); assert.equal(await r.evaluate(() => document.body.className.replace('has-sheet', '').trim()), 'print-a');
    console.log(name, '통과, 주소', real.length + '자'); await p.context().close(); await r.context().close();
  }
  /* 잘못된 주소, 예전에 저장한(씨앗값 없는) 학습지 */
  { const p = await open(CHROME, true, url + '?n=g311a.0.99999.1&id=1228-ABC'); assert.match(await p.textContent('#info'), /옮기지 못했/); await make(p); assert.equal(await p.locator('#pages-q .item').count(), 20); await p.context().close(); }
  { const p = await open(WV, false); await make(p); await p.click('#save'); await p.evaluate(() => { const a = JSON.parse(localStorage['worksheet.saved']); a[0].items.forEach(x => { delete x.s; }); localStorage['worksheet.saved'] = JSON.stringify(a); }); await p.reload(); await p.locator('#saved .open').click(); await p.click('#print-all'); assert.equal(await shown(p), true); assert.equal(await p.isVisible('#out-go'), false); assert.match(await p.textContent('#out-text'), /새로 만들어/); await p.context().close(); }
  /* 문제 은행이 바뀌기 전에 저장한 학습지: 다시 열면 그대로 보이고, 다른 문제로 옮겨지지 않아야 함 */
  { const p = await open(WV, false); await make(p); await p.click('#save'); const was = await body(p); await p.evaluate(() => { const a = JSON.parse(localStorage['worksheet.saved']); delete a[0].v; localStorage['worksheet.saved'] = JSON.stringify(a); }); await p.reload(); await p.locator('#saved .open').click(); assert.equal(await body(p), was); await p.click('#print-all'); assert.equal(await p.isVisible('#out-go'), false); assert.match(await p.textContent('#out-text'), /새로 만들어/); await p.context().close(); }
  /* 휴대전화 폭에서 인쇄해도 A4 쪽수 그대로 */
  { const p = await open(CHROME, true); await make(p); await p.click('#print-all'); const n = await p.locator('.page').count(); const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true }); assert.equal((pdf.toString('latin1').match(/\/Type \/Page\b/g) || []).length, n); if (out) fs.writeFileSync(out + '/phone.pdf', pdf); await p.context().close(); }
  assert.deepEqual(errs, []); await b.close(); server.close(); console.log('휴대전화 인쇄 검사 통과');
})().catch(e => { console.error(e); process.exit(1); });

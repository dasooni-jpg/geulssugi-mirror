// PDF 저장·공유 검사: node tests/pdf.cjs [주소]   (주소가 없으면 이 폴더를 잠깐 서버로 엶. OUT 폴더를 적으면 PDF 와 그림을 남김)
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), out = process.env.OUT, TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
(async () => {
  let server, url = process.argv[2];
  if (!url) { server = http.createServer((q, r) => { const n = q.url.split('?')[0], f = path.join(root, n === '/' ? 'index.html' : n); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); }).listen(0); url = `http://127.0.0.1:${server.address().port}/`; }
  const b = await chromium.launch(url.startsWith('https') && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), errs = [], ua = devices['Galaxy S9+'].userAgent;
  const open = async (agent, to = url, share = true) => {
    const c = await b.newContext({ ...devices['Galaxy S9+'], userAgent: agent, acceptDownloads: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(s => { window.shared = []; navigator.canShare = s ? () => true : undefined; navigator.share = async d => { window.shared.push(d.files[0].name + '|' + d.files[0].type + '|' + d.files[0].size); }; }, share);
    p.left = []; const cdp = await c.newCDPSession(p); await cdp.send('Page.enable'); cdp.on('Page.frameRequestedNavigation', e => p.left.push(e.url)); await p.goto(to); return p;
  };
  const make = async p => { await p.locator('.unit:not(.all) > div input').nth(3).check(); await p.click('#make'); };
  const ready = p => p.waitForFunction(() => /다 만들었|못했습니다/.test(document.getElementById('pdf-text').textContent), null, { timeout: 40000 });
  const p = await open(ua); await p.click('#pdf'); assert.match(await p.textContent('#info'), /먼저 학습지/);
  await p.fill('#title', '비율 1/2: "확인"'); await make(p); await p.click('#pdf');
  for (const part of ['qa', 'q', 'a']) {
    await p.click(`[data-part=${part}]`); await p.click('#pdf-make'); await ready(p); assert.match(await p.textContent('#pdf-text'), /다 만들었/);
    const n = await p.locator(part === 'qa' ? '.pages .page' : `#pages-${part} .page`).count();
    if (out && part === 'qa') await p.screenshot({ path: out + '/pdf-ready.png' });
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#pdf-save')]), buf = fs.readFileSync(await d.path());
    assert.equal((buf.toString('latin1').match(/\/Type \/Page /g) || []).length, n, part); assert.match(d.suggestedFilename(), /^비율 1 2 확인.*\.pdf$/);
    if (out) fs.writeFileSync(`${out}/made-${part}.pdf`, buf); console.log(part, n + '쪽', Math.round(buf.length / 1024) + 'KB', d.suggestedFilename());
  }
  await p.click('#pdf-share'); assert.match((await p.evaluate(() => window.shared))[0], /정답지.*\.pdf\|application\/pdf\|\d{5,}/);
  if (out) await p.pdf({ path: out + '/ref.pdf', preferCSSPageSize: true, printBackground: true });
  await p.click('#pdf-close'); await p.click('#pdf'); assert.equal(await p.isVisible('#pdf-share'), false); assert.equal(await p.isVisible('#pdf-make'), true); await p.context().close();
  /* 공유를 못 하는 브라우저: 저장만 */
  { const q = await open(ua, url, false); await make(q); await q.click('#pdf'); await q.click('#pdf-make'); await ready(q); assert.equal(await q.isVisible('#pdf-share'), false); assert.equal(await q.isVisible('#pdf-save'), true); await q.context().close(); }
  /* 카카오톡: 인터넷 앱으로 옮기고 거기서 저절로 만듦 */
  if (url.startsWith('http')) {
    const k = await open(ua + ' KAKAOTALK 25.9.0'); await make(k); const was = await k.textContent('#pages-q'); await k.click('#pdf'); await k.waitForTimeout(300);
    assert.match(k.left[0], /^kakaotalk:/); assert.match(await k.textContent('#out-title'), /PDF/);
    const r = await open(ua, decodeURIComponent(k.left[0].split('url=')[1])); await ready(r); assert.match(await r.textContent('#pdf-text'), /다 만들었/); assert.equal(await r.textContent('#pages-q'), was); assert.equal(await r.isVisible('#pdf-share'), true);
  }
  assert.deepEqual(errs, []); await b.close(); if (server) server.close(); console.log('PDF 검사 통과');
})().catch(e => { console.error(e); process.exit(1); });

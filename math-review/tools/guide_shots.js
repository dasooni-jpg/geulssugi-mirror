// 안내서에 넣을 게임 화면 그림
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => { const D = path.join(__dirname, 'build/guide'); fs.mkdirSync(D, { recursive: true }); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1180, height: 720 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' }), p = await c.newPage(), url = 'file://' + path.resolve(__dirname, '../index.html');
  await p.addInitScript(() => { window.__test = {}; }); await p.goto(url); await p.waitForTimeout(500); await p.screenshot({ path: D + '/home.png' });
  for (const [u, s, seed, done] of [[1, 2, 5, 1], [2, 3, 4, 0], [3, 1, 6, 1], [4, 2, 3, 1], [5, 1, 9, 1], [6, 1, 12, 1]]) { await p.goto(`${url}?unit=${u}&stage=${s}&seed=${seed}`); await p.waitForTimeout(300); if (done) await p.evaluate(() => window.__test.cur.sc.right(true)); await p.waitForTimeout(200); await p.screenshot({ path: `${D}/u${u}.png` }); }
  await b.close(); })();

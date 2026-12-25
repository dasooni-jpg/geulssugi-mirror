/* 인쇄용 PDF 만들기: node tools/make-pdf.cjs [QR 주소]   (Playwright 필요) */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(), dir = path.join(__dirname, '..');
  if (process.argv[2]) await pg.addInitScript((site) => localStorage.setItem('conceptbook.v1', JSON.stringify({ site })), process.argv[2]);
  await pg.goto('file://' + encodeURI(path.join(dir, 'index.html')) + '#book');
  await pg.evaluate(() => document.fonts.ready);
  await pg.pdf({ path: path.join(dir, '비와비율_개념북.pdf'), preferCSSPageSize: true, printBackground: true });
  await b.close();
})();

/* 인쇄용 PDF 3권(기초·기본·심화) 만들기: node tools/make-pdf.cjs [QR 주소] [easy|base|hard] [en]   (en 은 영어판, Playwright 필요) */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(), dir = path.join(__dirname, '..'), only = process.argv.find((a) => /^(easy|base|hard)$/.test(a)), site = process.argv.find((a) => /^https?:/.test(a)), en = process.argv.includes('en');
  if (site) await pg.addInitScript((v) => ['', '.en'].forEach((k) => localStorage.setItem('conceptbook.v2' + k, JSON.stringify({ site: v }))), site);
  for (const [lv, name] of Object.entries(en ? { easy: 'basic', base: 'core', hard: 'challenge' } : { easy: '기초', base: '기본', hard: '심화' })) {
    if (only && only !== lv) continue;
    await pg.goto('about:blank'); await pg.goto('file://' + encodeURI(path.join(dir, en ? 'en' : '', 'index.html')) + '#u1-' + lv);
    // 여섯 단원을 한 파일로 이어 붙임
    await pg.evaluate(async (v) => { const box = document.getElementById('pages'); let all = ''; for (const u of UNITS) { location.hash = `#${u.id}-${v}`; await new Promise((r) => setTimeout(r, 900)); all += box.innerHTML; } box.innerHTML = all; await document.fonts.ready; }, lv);
    await pg.pdf({ path: path.join(dir, en ? `en/concept-book_grade6_${name}.pdf` : `개념북_6-1_${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  }
  await b.close();
})();

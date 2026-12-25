/* 인쇄용 PDF 만들기(학기마다 기초·기본·심화 3권): node tools/make-pdf.cjs [QR 주소] [sem1|sem2] [easy|base|hard] [en]   (en 은 영어판, Playwright 필요) */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage(), dir = path.join(__dirname, '..'), only = process.argv.find((a) => /^(easy|base|hard)$/.test(a)), site = process.argv.find((a) => /^https?:/.test(a)), en = process.argv.includes('en'), sems = [1, 2].filter((n) => !process.argv.some((a) => /^sem[12]$/.test(a)) || process.argv.includes('sem' + n));
  if (site) await pg.addInitScript((v) => ['', '.en'].forEach((k) => localStorage.setItem('conceptbook.v2' + k, JSON.stringify({ site: v }))), site);
  for (const sem of sems) for (const [lv, name] of Object.entries(en ? { easy: 'basic', base: 'core', hard: 'challenge' } : { easy: '기초', base: '기본', hard: '심화' })) {
    if (only && only !== lv) continue;
    await pg.goto('about:blank'); await pg.goto('file://' + encodeURI(path.join(dir, en ? 'en' : '', 'index.html')) + `#${sem === 1 ? 'u' : 'v'}1-${lv}`);
    // 여섯 단원을 한 파일로 이어 붙임
    await pg.evaluate(async ([v, sem]) => { const box = document.getElementById('pages'); let all = ''; for (const u of UNITS.filter((q) => q.sem === sem)) { location.hash = `#${u.id}-${v}`; await new Promise((r) => setTimeout(r, 900)); all += box.innerHTML; } box.innerHTML = all; await document.fonts.ready; }, [lv, sem]);
    await pg.pdf({ path: path.join(dir, en ? `en/concept-book_grade6${sem === 1 ? '' : '-2'}_${name}.pdf` : `개념북_6-${sem}_${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  }
  await b.close();
})();

// 삽화 잘림 검사: 모든 주제·종류·유형의 그림에서 글자나 도형이 그림 칸 밖으로 나가는지 봄. node tests/pics.cjs
const { chromium } = require('playwright'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch();
  const res = await Promise.all([3, 4, 5, 6].map(async grade => {
    const p = await b.newPage(); await p.goto('file://' + file);
    return p.evaluate(async grade => {
      await document.fonts.load('700 16px Pretendard'); await document.fonts.load('600 14px Pretendard');
      const box = document.createElement('div'); box.className = 'page s-m'; box.style.height = 'auto'; box.style.width = '90mm'; document.getElementById('measure').append(box);
      let n = 0; const bad = [];
      for (const u of BANK.UNITS.filter(u => u.grade === grade)) for (const t of u.topics) for (const k of ['basic', 'hard', 'top', 'bug']) for (let y = 0; y < BANK.typeCount(t.id, k); y++) {
        const m = BANK.makeProblem(t.id, k, y), html = [m.text, ...(m.input.options || []), ...(m.solution || [])].join('<br>'); if (!html.includes('<svg')) continue;
        box.innerHTML = '<div class="item"><div class="txt">' + html + '</div></div>'; if (window.fitPics) window.fitPics(box);
        for (const s of box.querySelectorAll('svg')) {
          n++; const v = s.viewBox.baseVal, over = { top: 0, left: 0, right: 0, bottom: 0 }; let what = '';
          s.querySelectorAll('text').forEach(x => { if (x.closest('defs')) return; const r = x.getBBox(), c = s.getScreenCTM().inverse().multiply(x.getScreenCTM()), pts = [[r.x, r.y + r.height * .12], [r.x + r.width, r.y + r.height * .88], [r.x, r.y + r.height * .88], [r.x + r.width, r.y + r.height * .12]].map(q => new DOMPoint(...q).matrixTransform(c));
            const o = { left: v.x - Math.min(...pts.map(q => q.x)), right: Math.max(...pts.map(q => q.x)) - v.x - v.width, top: v.y - Math.min(...pts.map(q => q.y)), bottom: Math.max(...pts.map(q => q.y)) - v.y - v.height };
            for (const d in o) if (o[d] > Math.max(1, over[d])) { over[d] = Math.round(o[d]); what = x.textContent; } });
          if (Object.values(over).some(Boolean)) bad.push([t.id, k, y, what, JSON.stringify(over)].join(' '));
        }
      }
      return { n, bad };
    }, grade);
  }));
  const n = res.reduce((s, r) => s + r.n, 0), bad = res.flatMap(r => r.bad); await b.close();
  console.log(`그림 ${n}개 가운데 글자가 잘린 것 ${bad.length}개`); bad.slice(0, 12).forEach(x => console.log('  ' + x)); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

// 삽화 잘림 검사: 모든 주제·종류·유형의 그림에서 글자가 그림 칸 밖으로 나가는지, 글자끼리 겹치는지, 선이 글자를 가로지르는지 봄. node tests/pics.cjs   (ONLY='g412c hard 20' R=200 처럼 한 유형만 여러 번 볼 수도 있음)
const { chromium } = require('playwright'), path = require('path');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
(async () => {
  const b = await chromium.launch();
  const res = await Promise.all([3, 4, 5, 6].map(async grade => {
    const p = await b.newPage(); await p.goto('file://' + file);
    return p.evaluate(async ([grade, only, R]) => {
      await document.fonts.load('700 16px Pretendard'); await document.fonts.load('600 14px Pretendard');
      const box = document.createElement('div'); box.className = 'page s-m'; box.style.height = 'auto'; box.style.width = '90mm'; document.getElementById('measure').append(box);
      let n = 0; const bad = [], cross = [];
      for (const u of BANK.UNITS.filter(u => u.grade === grade)) for (const t of u.topics) for (const k of ['basic', 'hard', 'top', 'bug']) for (let y = 0; y < BANK.typeCount(t.id, k); y++) for (let r = 0; r < R; r++) {
        if (only && !new RegExp(only).test([t.id, k, y].join(' '))) break;
        const m = BANK.makeProblem(t.id, k, y), html = [m.text, ...(m.input.options || []), ...(m.solution || [])].join('<br>'); if (!html.includes('<svg')) continue;
        box.innerHTML = '<div class="item"><div class="txt">' + html + '</div></div>'; if (window.fitPics) window.fitPics(box);
        for (const s of box.querySelectorAll('svg')) {
          n++; const v = s.viewBox.baseVal, over = { top: 0, left: 0, right: 0, bottom: 0 }; let what = '';
          s.querySelectorAll('text').forEach(x => { if (x.closest('defs')) return; const r = x.getBBox(), c = s.getScreenCTM().inverse().multiply(x.getScreenCTM()), pts = [[r.x, r.y + r.height * .12], [r.x + r.width, r.y + r.height * .88], [r.x, r.y + r.height * .88], [r.x + r.width, r.y + r.height * .12]].map(q => new DOMPoint(...q).matrixTransform(c));
            const o = { left: v.x - Math.min(...pts.map(q => q.x)), right: Math.max(...pts.map(q => q.x)) - v.x - v.width, top: v.y - Math.min(...pts.map(q => q.y)), bottom: Math.max(...pts.map(q => q.y)) - v.y - v.height };
            for (const d in o) if (o[d] > Math.max(1, over[d])) { over[d] = Math.round(o[d]); what = x.textContent; } });
          /* 겹침: 글자의 실제 획이 있는 높이만 봄. 시계·저울 바늘(data-hand)은 숫자를 지나가는 것이 정상 */
          const inv = s.getScreenCTM().inverse(), T = [...s.querySelectorAll('text')].filter(x => x.textContent.trim()).map(x => { const r = x.getBBox(), c = inv.multiply(x.getScreenCTM()), q = [[r.x, r.y], [r.x + r.width, r.y + r.height], [r.x, r.y + r.height], [r.x + r.width, r.y]].map(v => new DOMPoint(...v).matrixTransform(c)), X = q.map(v => v.x), Y = q.map(v => v.y), y1 = Math.min(...Y), h = Math.max(...Y) - y1; return { t: x.textContent, x1: Math.min(...X) + 1, x2: Math.max(...X) - 1, y1: y1 + h * .2, y2: y1 + h * .78 }; });
          const hits = new Set();
          T.forEach((p, i) => T.slice(i + 1).forEach(q => { if (Math.min(p.x2, q.x2) - Math.max(p.x1, q.x1) > 1 && Math.min(p.y2, q.y2) - Math.max(p.y1, q.y1) > 1) hits.add(`글자 ${p.t} × ${q.t}`); }));
          for (const e of s.querySelectorAll('line,path,rect,polygon,polyline,circle,ellipse')) {
            if (e.closest('defs') || e.dataset.hand || getComputedStyle(e).stroke === 'none') continue; let L = 0; try { L = e.getTotalLength(); } catch (x) { } if (!L) continue;
            const c = inv.multiply(e.getScreenCTM()), step = Math.max(1, L / 400), len = T.map(() => 0); for (let d = 0; d <= L; d += step) { const q = e.getPointAtLength(d).matrixTransform(c); T.forEach((x, i) => { if (q.x > x.x1 && q.x < x.x2 && q.y > x.y1 && q.y < x.y2) len[i] += step; }); }
            len.forEach((v, i) => { if (v > 3) hits.add(`선 ${T[i].t} (${e.tagName} ${Math.round(v)})`); });
          }
          if (hits.size) cross.push([t.id, k, y, [...hits].slice(0, 3).join(', ')].join(' '));
          if (Object.values(over).some(Boolean)) bad.push([t.id, k, y, what, JSON.stringify(over)].join(' '));
        }
      }
      return { n, bad, cross };
    }, [grade, process.env.ONLY || '', Number(process.env.R) || 1]);
  }));
  const n = res.reduce((s, r) => s + r.n, 0), bad = res.flatMap(r => r.bad), cross = res.flatMap(r => r.cross); await b.close();
  console.log(`그림 ${n}개 가운데 글자가 잘린 것 ${bad.length}개`); bad.slice(0, 12).forEach(x => console.log('  ' + x)); console.log(`글자가 겹치거나 선에 걸린 것 ${cross.length}개`); cross.slice(0, Number(process.env.MAX) || 12).forEach(x => console.log('  ' + x)); process.exit(bad.length || cross.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

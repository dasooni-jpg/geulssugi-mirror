/* 그림과 문제 내용이 맞는지 검사: node tests/match.cjs <합친 index.html>
   모든 유형을 여러 번 뽑아, 그림에 넘긴 값·그려진 바늘과 물 높이·글·정답을 서로 견줌 */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), R = Number(process.env.N) || 8, url = 'file://' + require('path').resolve(process.argv[2]);
  const res = await Promise.all([3, 4, 5, 6].map(async g => {
    const p = await b.newPage(); await p.goto(url);
    return p.evaluate(([g, R]) => {
      const S = DARAM_SVG, bad = {}, add = (k, id, t) => { (bad[k] = bad[k] || []).push(id + ' | ' + String(t).slice(0, 170)); };
      let calls = [], n = 0;
      for (const k in S) { const o = S[k]; if (typeof o === 'function') S[k] = (...a) => { const h = o(...a); calls.push({ k, a, h }); return h; }; }
      const strip = h => String(h).replace(/<svg[\s\S]*?<\/svg>/g, '▣').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const ml = t => { const m = String(t).match(/(\d+) ?L (\d+) ?mL|(\d+)[과와] (\d+)\/(\d+) ?L|(\d+)\/(\d+) ?L|([\d.]+) ?mL|([\d.]+) ?L/); return m && (m[1] ? m[1] * 1000 + +m[2] : m[3] ? (+m[3] + m[4] / m[5]) * 1000 : m[6] ? m[6] / m[7] * 1000 : m[8] ? +m[8] : m[9] * 1000); };
      for (const u of BANK.UNITS.filter(u => u.grade === g)) for (const t of u.topics) for (const kind of ['basic', 'hard', 'top', 'bug']) for (let y = 0; y < BANK.typeCount(t.id, kind); y++) {
        const same = new Map(), id = [t.id, kind, y].join(' ');
        for (let r = 0; r < R; r++) {
          calls = []; n++;
          const m = BANK.makeProblem(t.id, kind, y), text = strip(m.text), all = [text, strip(JSON.stringify(m.input)), strip((m.solution || []).join(' ')), JSON.stringify(m.answer)].join(' ');
          if (/NaN|undefined|Infinity|\d\.\d{7}(?![\d…])/.test(all)) add('이상한 수', id, all);
          if (/니다\.?입니다/.test(all) || /(하은|도윤|서준|예린)(가|는|를|와) /.test(all)) add('어색한 말끝', id, all);
          const shown = [m.text, ...(m.input.options || []), ...(m.input.lines || [])].join('');
          calls = calls.filter(c => shown.includes(c.h)); if (!calls.length) continue;
          const key = text + JSON.stringify(calls.map(c => c.a)) + (m.input.type === 'bug' ? m.input.lines.join() : ''), ans = m.input.type === 'choice' ? m.input.options[m.answer.i] : m.input.type === 'bug' ? m.answer.line + m.input.reasons[m.answer.reason] : JSON.stringify(m.answer);
          if (same.has(key) && same.get(key) !== ans) add('글과 그림이 같은데 답이 다름', id, text);
          same.set(key, ans);
          for (const { k, a, h } of calls) {
            if (k === 'beaker' && a[2]) {
              const want = /\dg/.test(a[2]) ? null : ml(a[2]), marks = [...h.matchAll(/>([\d.]+)(mL|L)<\/text>/g)].map(x => x[1] * (x[2] === 'L' ? 1000 : 1)).filter(v => v !== want), top = Math.max(...marks);
              if (/\d/.test(a[2]) && want == null && marks.length) add('비커 눈금이 뜻 없음', id, a[2]);
              if (want != null && want <= top) { const fill = Number(h.match(/height="([\d.]+)" fill="#9ad0f5"/)[1]); if (Math.abs(fill / 74 - want / top) > .06) add('비커 물 높이', id, a[2]); }
              if (want != null && want > top * 1.34) add('비커가 양보다 작음', id, a[2]);
            }
            if (k === 'scale' && a[2]) {
              const w = a[2].match(/(\d+) ?kg(?: (\d+) ?g)?|(\d+) ?g/); if (!w) continue;
              const want = w[3] ? +w[3] : w[1] * 1000 + +(w[2] || 0), L = h.match(/x1="60" y1="66" x2="([\d.-]+)" y2="([\d.-]+)"[^>]*data-hand/), turn = ((Math.atan2(L[2] - 66, L[1] - 60) * 180 / Math.PI + 90) + 360) % 360;
              const kg = [...h.matchAll(/>(\d+)kg<\/text>/g)].map(x => +x[1]); if (![1, 2].some(d => Math.abs(turn / 360 * (Math.max(...kg) + d) * 1000 - want) < 90)) add('저울 바늘', id, a[2]);
            }
            if (k === 'triangle' && (a[0].kind || 'iso') === 'iso') {
              const marked = (h.match(/stroke-width="1\.8"\/>/g) || []).length === 2, o = a[0];
              if (marked && !(o.angB && o.angB === o.angC) && !/이등변|같은 두|두 변의 길이|두 빗변|두 밑각/.test(all)) add('근거 없는 같은 변 표시', id, text);
              if (!marked && /이등변삼각형/.test(text) && !/아닌/.test(text)) add('이등변인데 표시 없음', id, text);
            }
            if (k === 'triangle' && a[0].kind !== 'right') { // 적힌 각과 그려진 각: 어느 쪽이 둔각인지까지 맞아야 함
              const [A, B, C] = h.match(/points="([^"]+)"/)[1].split(' ').map(v => v.split(',').map(Number)), at = (p, q, r) => Math.acos(((q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1])) / Math.hypot(q[0] - p[0], q[1] - p[1]) / Math.hypot(r[0] - p[0], r[1] - p[1])) * 180 / Math.PI;
              [[a[0].angA, at(A, B, C)], [a[0].angB, at(B, A, C)], [a[0].angC, at(C, A, B)]].forEach(([v, real]) => { if (/^\d+°$/.test(v || '') && (Math.abs(parseInt(v) - real) > 22 || (Math.abs(parseInt(v) - 90) > 3 && (parseInt(v) > 90) !== (real > 90)))) add('삼각형 각이 그림과 다름', id, v + ' ↔ ' + real.toFixed(0) + '° ' + text); });
            }
            if (k === 'avgBars' && /나머지|제외|모아야|전체 \d+(명|개) 중/.test(text) && a[0].some(i => !i.q && i.v === m.answer.v) && h.includes('>' + m.answer.v + '<') && !a[0].some(i => i.q)) add('막대에 답이 적힘', id, text);
            if (k === 'fracBar' && /약분하면|약분할 때/.test(text) && m.answer.d === a[0] && m.answer.n === a[1]) add('띠에 답이 그려짐', id, text);
          }
        }
      }
      return { n, bad };
    }, [g, R]);
  }));
  await b.close();
  let total = 0, wrong = 0;
  for (const { n, bad } of res) { total += n; for (const [k, v] of Object.entries(bad)) { wrong += v.length; const u = [...new Map(v.map(x => [x.split(' | ')[0], x])).values()]; console.log(`어긋남: ${k} (${u.length}유형)`); u.slice(0, 12).forEach(x => console.log('   ' + x)); } }
  console.log(`${total}문제를 확인함, 어긋남 ${wrong}개`);
  process.exit(wrong ? 1 : 0);
})();

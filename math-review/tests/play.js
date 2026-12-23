// 실제 브라우저에서 18개 단계를 눌러서 끝까지 풀어 봄. 실행: node math-review/tests/play.js [html 경로]  (앞에 EN=1 을 붙이면 영어 화면)
const { chromium } = require('playwright'), path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html')), url = (/^https?:/.test(process.argv[2] || '') ? process.argv[2] : 'file://' + file) + (process.env.EN ? '?lang=en' : ''), OUT = process.env.SHOTS;
const views = [['크롬북', 1366, 768], ['태블릿', 1024, 768], ['세로태블릿', 768, 1024], ['휴대전화', 390, 844]];
(async () => {
  const b = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}); let fail = 0, played = 0;
  await Promise.all(views.map(async ([vn, w, h]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 1100 }), pg = await c.newPage(), errs = [], over = new Set();
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text())); pg.on('requestfailed', r => errs.push('못 부름 ' + r.url())); pg.on('dialog', d => d.accept());
    await pg.addInitScript(() => { window.__test = { fast: 1 }; });
    const cur = () => pg.evaluate(() => { const { p, u, s, i } = window.__test.cur; return { u, s, i, ans: p.ans, fields: p.fields, kind: p.kind, opts: p.opts && p.opts.map(o => !!o.ok), g: p.g }; });
    const wide = async (tag) => { const r = await pg.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, tall: document.querySelector('.playw') ? document.documentElement.scrollHeight - innerHeight : 0, ok: (() => { const e = document.querySelector('[data-b=ok]:not([hidden]),[data-b=next]:not([hidden])'); return e ? Math.round(e.getBoundingClientRect().bottom - innerHeight) : 0; })() })); if (r.x > 1) over.add(`${tag} 가로 넘침 ${r.x}`); if (process.env.EN) { const k = await pg.evaluate(() => [...(window.__enMiss || new Map()).keys()].concat(document.body.innerText.replace('한국어', '').match(/.*[가-힣].*/) || [])); if (k.length) over.add('한국어 남음 ' + k[0]); } if (r.ok > 0) over.add(`${tag} 단추가 화면 아래 ${r.ok}px`); };
    const box = async (id, v) => { await pg.click(`[data-id="${id}"]`); while ((await pg.textContent(`[data-id="${id}"]`)) !== '') await pg.click('[data-k="del"]'); for (const ch of String(v)) await pg.click(`[data-k="${ch}"]`); };
    const frac = (x) => { for (let d = 1; d < 400; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-7) return [Math.round(x * d), d]; throw new Error('분수 아님'); };
    async function answer(q, right) {
      if (q.kind === 'pick') { const k = q.opts.findIndex((o, i) => o === right); const all = await pg.$$('[data-o]:not([disabled])'); if (right) return pg.click(`[data-o="${k}"]`); for (const a of all) if (!q.opts[+(await a.getAttribute('data-o'))]) return a.click(); return; }
      if (q.u === 2 && q.s === 2) { const want = right ? [q.ans.f, q.ans.s] : [q.ans.f.map(x => x % 3 + 1), q.ans.s]; for (let t = 0; t < 2; t++) for (let cidx = 0; cidx < want[t].length; cidx++) { const el = pg.locator('.paint').nth(t); const h = await el.locator(`td.on button[data-c="${cidx}"]`).count(); if (h !== want[t][cidx]) await el.locator(`button[data-c="${cidx}"][data-z="${want[t][cidx] - 1}"]`).click(); } }
      else if (q.u === 2 && q.s === 3) { for (let r = 0; r < q.g.length; r++) for (let k = 0; k < q.g[0].length; k++) if (q.g[r][k]) { const t = right ? q.g[r][k] : 1; for (let z = 0; z < 3; z++) { const el = pg.locator(`.edit button[data-r="${r}"][data-c="${k}"]`); if (+(await el.textContent()) === t) break; await el.click(); } } }
      else if (q.u === 6 && q.s === 3) { const t = right ? q.ans.s : q.ans.s === '111' ? '110' : '111'; for (let k = 0; k < 3; k++) { const el = pg.locator(`.pickb[data-i="${k}"]`); if (((await el.getAttribute('aria-pressed')) === 'true') !== (t[k] === '1')) await el.click(); } }
      else for (const f of q.fields) { let v = q.ans[f.k]; if (!right) v = f.type === 'frac' ? v + 1 : +(v + 1).toFixed(4); if (f.type === 'frac') { const [n, d] = frac(v); await box(f.k + 'n', n); await box(f.k + 'd', d); } else await box(f.k, v); }
      await pg.click('[data-b=ok]');
    }
    try {
      await pg.goto(url); await pg.waitForTimeout(100); await wide('마을'); if (OUT) await pg.screenshot({ path: `${OUT}/${vn}-home.png` });
      for (let u = 1; u <= 6; u++) for (let s = 1; s <= 3; s++) {
        if (u > 1 || s > 1) await pg.goto(url); await pg.locator((await pg.isVisible('.mapw')) ? `g[data-u="${u}"]` : `.card[data-u="${u}"]`).click(); await wide(u + '가게'); await pg.click(`[data-s="${s}"]`);
        for (let i = 0; ; i++) { const q = await cur(); if (q.u !== u || q.s !== s || q.i !== i) throw new Error('순서 어긋남'); await wide(`${u}-${s}`);
          if (OUT && i === 0) await pg.screenshot({ path: `${OUT}/${vn}-${u}${s}.png` });
          if (i === 1) { await answer(q, false); if (!(await pg.isVisible('.fb.bad')) || await pg.isVisible('[data-b=next]')) throw new Error(`${u}-${s} 첫 오답 처리 이상`); await wide(`${u}-${s} 오답`); if (OUT) await pg.screenshot({ path: `${OUT}/${vn}-${u}${s}w.png` }); await answer(q, true); if (!(await pg.isVisible('.fb.good'))) throw new Error(`${u}-${s} 다시 맞힘 이상`); }
          else if (i === 2) { await answer(q, false); await answer(q, false); if (!(await pg.isVisible('.fb.bad')) || !(await pg.isVisible('[data-b=next]'))) throw new Error(`${u}-${s} 두 번 오답 이상`); }
          else { if (i === 0) { await pg.click('[data-b=hint]'); if (!(await pg.isVisible('.fb.soft'))) throw new Error('힌트 이상'); } await answer(q, true); if (!(await pg.isVisible('.fb.good'))) throw new Error(`${u}-${s} 정답인데 틀림 ${JSON.stringify(q)}`); }
          await pg.waitForTimeout(40); await wide(`${u}-${s} 풀이`); if (OUT && i === 0) await pg.screenshot({ path: `${OUT}/${vn}-${u}${s}r.png` }); played++;
          await pg.click('[data-b=next]'); if (await pg.isVisible('.result, .resw')) break; }
        const st = await pg.locator('.bigstars i.on').count(); if (st !== 2) throw new Error(`별 ${st}`); if (OUT && u === 1 && s === 1) await pg.screenshot({ path: `${OUT}/${vn}-result.png` });
        await pg.click('[data-b=redo]'); for (let i = 0; i < 2; i++) { await answer(await cur(), true); await pg.click('[data-b=next]'); played++; } if (await pg.locator('.bigstars i.on').count() !== 3) throw new Error('다시 풀기 별 이상');
      }
      await pg.goto(url); await pg.waitForTimeout(80); if (!(await pg.textContent('.tot')).includes('54 / 54')) throw new Error('별 합계 이상 ' + await pg.textContent('.tot')); if (OUT) await pg.screenshot({ path: `${OUT}/${vn}-full.png` });
      await pg.click('[data-b=rec]'); await wide('기록'); if (OUT) await pg.screenshot({ path: `${OUT}/${vn}-rec.png` }); await pg.click('[data-b=home]'); await pg.click('[data-b=set]'); await wide('설정'); if (OUT) await pg.screenshot({ path: `${OUT}/${vn}-set.png` }); await pg.click('[data-b=wipe]'); if (!(await pg.textContent('.tot')).includes('0 / 54')) throw new Error('지우기 이상');
    } catch (e) { fail++; console.log(vn, '✗', e.message.slice(0, 400)); }
    if (errs.length) { fail++; console.log(vn, '오류', [...new Set(errs)]); } console.log(vn, '끝. 화면 오류', errs.length, '넘침', [...over].join(' | ') || '없음');
  }));
  console.log(`푼 문제 ${played}개, 실패 ${fail}`); await b.close(); process.exit(fail ? 1 : 0);
})();

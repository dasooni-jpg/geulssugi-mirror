// 문제 구성·쪽수 맞추기 검사: node tests/fit.cjs [파일]
const { chromium } = require('playwright'), path = require('path'), assert = require('assert');
const url = 'file://' + (process.argv[2] || path.join(__dirname, '..', 'index.html'));
(async () => {
  const b = await chromium.launch(), errs = [], start = Date.now();
  const open = async () => { const c = await b.newContext({ viewport: { width: 1366, height: 860 } }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(url); return p; };
  const last = () => { document.getElementById('save').click(); return JSON.parse(localStorage['worksheet.saved'])[0]; };
  /* 처음 값: 고르게, 문항 수대로 */
  { const p = await open(); assert.deepEqual([await p.inputValue('#mix'), await p.inputValue('#fit')], ['even', '0']); await p.context().close(); }
  /* 48단원 × 쪽수 × 구성: 쪽수가 정확하고, 넘치지 않고, 같은 문제가 없고, 비율이 맞음 */
  const res = await Promise.all([3, 4, 5, 6].map(async g => { const p = await open(); return p.evaluate(async g => {
    const $ = i => document.getElementById(i), change = (i, v) => { $(i).value = v; $(i).dispatchEvent(new Event('change')); }, bad = [], cat = {}, n = {}, area = {}; let ms = 0, slow = 0, runs = 0;
    await document.fonts.load('700 16px Pretendard');
    const shape = t => t.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/[\d.,]+/g, '0').replace(/\s+/g, ' ').trim();
    let turn = 0;
    for (const u of BANK.UNITS.filter(u => u.grade === g)) {
      $('grades').children[g - 3].click(); $('terms').children[u.term - 1].click(); document.querySelectorAll('#picked button').forEach(x => x.click());
      document.querySelectorAll('.unit:not(.all) > div input')[BANK.UNITS.filter(x => x.grade === g && x.term === u.term).indexOf(u)].click();
      for (const mix of ['short', 'even', 'long']) {
        const k = Math.floor(turn / 3) * 5 + turn % 3 * 2 + g, fit = k % 6 + 1, st = [['m', '2', 'm'], ['s', '2', 's'], ['l', '1', 'l']][Math.floor(turn / 3 + turn) % 3]; turn++;
        change('mix', mix); change('fit', fit); ['space', 'cols', 'size'].forEach((k, i) => change(k, st[i])); document.querySelectorAll('#presets button')[0].click();
        const t0 = performance.now(); $('make').click(); const t = performance.now() - t0; ms += t; slow = Math.max(slow, t); runs++;
        const pg = [...document.querySelectorAll('#pages-q .page')], msg = $('info').textContent, tag = [u.id, mix, fit + '쪽', st.join('')].join(' ');
        $('save').click(); const it = JSON.parse(localStorage['worksheet.saved'])[0].items, basic = it.filter(x => x.kind === 'basic').length;
        if (pg.length !== fit) bad.push(tag + ' → ' + pg.length + '쪽 ' + msg);
        if (!msg.includes(`${pg.length}쪽에 ${it.length}문제`)) bad.push(tag + ' 안내: ' + msg);
        if (Math.abs(basic - it.length * .75) > 2.6) bad.push(tag + ' 비율 ' + basic + '/' + it.length);
        const dup = it.length - new Set(it.map(x => shape(x.text))).size; if (dup && it.length <= 30) bad.push(tag + ' 겹침 ' + dup);
        pg.forEach((e, i) => { const lim = e.querySelector('.body').getBoundingClientRect().bottom; e.querySelectorAll('.item .txt').forEach(x => { if (x.getBoundingClientRect().bottom > lim + 3) bad.push(tag + ' 넘침 ' + (i + 1) + '쪽'); }); });
        if (st[0] === 'm') { n[mix] = (n[mix] || 0) + it.length; area[mix] = (area[mix] || 0) + fit; }
        it.forEach(x => { const c = BANK.isSuneungType(x.topic, x.kind, x.y) ? '수능형' : BANK.isStoryType(x.topic, x.kind, x.y) ? '문장제' : BANK.isExtVisualType(x.topic, x.kind, x.y) ? '삽화' : '기본형'; (cat[mix] ??= {})[c] = (cat[mix][c] || 0) + 1; });
      }
    }
    return { bad, cat, n, area, ms, slow, runs };
  }, g); }));
  const bad = res.flatMap(r => r.bad), cat = {}, per = {};
  for (const m of ['short', 'even', 'long']) { cat[m] = {}; res.forEach(r => Object.entries(r.cat[m]).forEach(([c, n]) => { cat[m][c] = (cat[m][c] || 0) + n; })); const s = Object.values(cat[m]).reduce((x, y) => x + y); for (const c in cat[m]) cat[m][c] = Math.round(cat[m][c] / s * 100); per[m] = +(res.reduce((x, r) => x + (r.n[m] || 0), 0) / res.reduce((x, r) => x + (r.area[m] || 0), 0)).toFixed(1); }
  console.log('갈래 비율(%)', JSON.stringify(cat)); console.log('한 쪽에 들어간 문제', JSON.stringify(per)); console.log('만드는 시간 평균', Math.round(res.reduce((x, r) => x + r.ms, 0) / res.reduce((x, r) => x + r.runs, 0)) + 'ms, 가장 김', Math.round(Math.max(...res.map(r => r.slow))) + 'ms');
  console.log('어긋난 것', bad.length); bad.slice(0, 15).forEach(x => console.log('  ' + x)); assert.equal(bad.length, 0);
  assert.ok((cat.short['기본형'] || 0) >= 65 && (cat.long['수능형'] + cat.long['문장제']) >= 65);
  /* 새로고침해도 남고, 모양을 바꿔 쪽수가 달라지면 알려 주고, 문항 수대로로 되돌리면 20문제 */
  { const p = await open(); await p.locator('.unit:not(.all) > div input').nth(3).check(); await p.selectOption('#fit', '2'); await p.selectOption('#mix', 'short'); assert.match(await p.textContent('#total'), /2쪽을 채울 만큼.*기본 15 : 심화 5/);
    await p.reload(); assert.deepEqual([await p.inputValue('#mix'), await p.inputValue('#fit')], ['short', '2']); await p.click('#make'); assert.equal(await p.locator('#pages-q .page').count(), 2);
    if (process.env.OUT) await p.screenshot({ path: process.env.OUT + '/fit.png' });
    await p.selectOption('#space', 'l'); assert.match(await p.textContent('#info'), /바꾼 뒤 \d쪽이 됐습니다. 2쪽에/); await p.click('#make'); assert.equal(await p.locator('#pages-q .page').count(), 2);
    await p.getByLabel('1번을 다른 문제로', { exact: true }).click(); await p.selectOption('#fit', '0'); await p.click('#make'); assert.equal(await p.locator('#pages-q .item').count(), 20); await p.context().close(); }
  assert.deepEqual(errs, []); await b.close(); console.log('구성·쪽수 검사 통과', Math.round((Date.now() - start) / 1000) + '초');
})().catch(e => { console.error(e); process.exit(1); });

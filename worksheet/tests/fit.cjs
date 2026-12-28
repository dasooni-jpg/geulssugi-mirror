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
  /* 문항 수와 쪽수 함께 고정: 문항 수는 늘 그대로, 들어가면 쪽수도 정확, 안 들어가면 알려 줌, 글자가 넘치지 않음 */
  {
    const out = await Promise.all([3, 4, 5, 6].map(async g => { const p = await open(); return p.evaluate(async g => {
      const $ = i => document.getElementById(i), change = (i, v) => { $(i).value = v; $(i).dispatchEvent(new Event('change')); }, bad = [], miss = {}, runs = {}, swap = {}; let turn = g, slow = 0;
      await document.fonts.load('700 16px Pretendard'); change('fit', 1); change('how', 'style');
      for (const u of BANK.UNITS.filter(u => u.grade === g)) {
        $('grades').children[g - 3].click(); $('terms').children[u.term - 1].click(); document.querySelectorAll('#picked button').forEach(x => x.click());
        document.querySelectorAll('.unit:not(.all) > div input')[BANK.UNITS.filter(x => x.grade === g && x.term === u.term).indexOf(u)].click();
        for (const [mix, n, h, fit] of [['short', 15, 5, 2], ['even', 15, 5, 2], ['even', 15, 5, 3], ['long', 10, 5, 3], ['short', 8, 2, 1], ['short', 6, 2, 3]]) {
          change('mix', mix); change('fit', fit); change('n-basic', n); change('n-hard', h); change('size', ['m', 'l', 's'][turn++ % 3]); const t0 = performance.now(); $('make').click(); slow = Math.max(slow, performance.now() - t0);
          const pg = [...document.querySelectorAll('#pages-q .page')], msg = $('info').textContent, c = document.querySelectorAll('#pages-q .item').length, key = `${mix} ${n + h}문제 ${fit}쪽`, tag = u.id + ' ' + key + ' ' + msg;
          runs[key] = (runs[key] || 0) + 1; if (c !== n + h) bad.push(tag + ' 문항 수 ' + c);
          if (pg.length > fit) { miss[key] = (miss[key] || 0) + 1; if (!msg.includes(`${fit}쪽에 다 들어가지 않습니다. 가장 좁게 해도 ${pg.length}쪽`)) bad.push(tag); } else if (pg.length < fit ? !msg.includes('가장 넓게 해도') : !msg.includes(`${fit}쪽에 ${c}문제`)) bad.push(tag + ' ' + pg.length);
          { $('save').click(); const it = JSON.parse(localStorage['worksheet.saved'])[0].items; if (it.filter(x => x.kind === 'basic').length !== n || new Set(it.map(x => x.kind + x.text)).size !== it.length) bad.push(tag + ' 종류·겹침'); if (/바꿨습니다/.test(msg)) swap[key] = (swap[key] || 0) + 1; }
          pg.forEach(e => { const lim = e.querySelector('.body').getBoundingClientRect().bottom; e.querySelectorAll('.item .txt').forEach(x => { if (x.getBoundingClientRect().bottom > lim + 3) bad.push(tag + ' 넘침'); }); });
        }
      }
      return { bad, miss, runs, slow, swap };
    }, g); }));
    const sum = k => out.reduce((o, r) => { Object.entries(r[k]).forEach(([a, n]) => { o[a] = (o[a] || 0) + n; }); return o; }, {}), runs = sum('runs'), miss = sum('miss'), swap = sum('swap'), bad = out.flatMap(r => r.bad);
    console.log('함께 고정: 정한 쪽수에 못 넣은 학습지', Object.keys(runs).map(k => `${k} ${miss[k] || 0}/${runs[k]} (짧은 문제로 바꾼 것 ${swap[k] || 0})`).join(', '), '가장 김', Math.round(Math.max(...out.map(r => r.slow))) + 'ms'); bad.slice(0, 10).forEach(x => console.log('  ' + x)); assert.equal(bad.length, 0);
  }
  /* 바꿔도 쪽수가 지켜지고, 다시 열어도 같은 모양 */
  { const p = await open(), n = () => p.locator('#pages-q .page').count(), html = () => p.$$eval('#pages-q .page', a => a.map(e => e.outerHTML).join('')); assert.equal(await p.isVisible('#how'), false);
    await p.locator('.unit:not(.all) > div input').nth(3).check(); await p.selectOption('#mix', 'short'); await p.selectOption('#fit', '2'); await p.selectOption('#how', 'style'); assert.match(await p.textContent('#total'), /모두 20문제를 문제지 2쪽/);
    await p.click('#make'); assert.equal(await n(), 2); if (process.env.OUT) await p.screenshot({ path: process.env.OUT + '/both.png' });
    await p.fill('#title', '아주 긴 제목을 넣어도 두 쪽이 그대로 지켜져야 하는 학습지입니다 확인'); assert.equal(await n(), 2); for (let i = 1; i <= 5; i++) { await p.getByLabel(i + '번을 다른 문제로', { exact: true }).click(); assert.equal(await n(), 2); }
    await p.selectOption('#cols', '1'); assert.equal(await p.locator('#pages-q .item').count(), 20); await p.selectOption('#cols', '2'); await p.check('#showTopic'); assert.equal(await n(), 2);
    await p.click('#save'); const was = await html(); await p.reload(); await p.locator('#saved .open').first().click(); assert.equal(await html(), was);
    /* 자주 쓰는 설정: 저장, 다른 값으로 바꾼 뒤 불러오기, 같은 이름 덮어쓰기, 삭제 */
    await p.click('#kit-save'); assert.match(await p.textContent('#kit-note'), /이름을 적으세요/);
    await p.fill('#kit-name', '아침 <b>활동</b>'); await p.click('#kit-save'); assert.equal(await p.locator('#kits .open').textContent(), '아침 <b>활동</b>'); assert.equal(await p.getAttribute('#kits .open', 'aria-pressed'), 'true');
    const all = () => p.evaluate(() => { const s = JSON.parse(localStorage['worksheet.set']); delete s.topics; delete s.title; delete s.grade; delete s.term; return JSON.stringify(Object.entries(s).sort()); }), a = await all();
    await p.click('#presets button:nth-child(6)'); await p.selectOption('#mix', 'long'); await p.selectOption('#fit', '0'); await p.selectOption('#size', 's'); await p.selectOption('#space', 'l'); await p.selectOption('#order', 'mix'); await p.uncheck('#showSol'); assert.notEqual(await all(), a); assert.equal(await p.getAttribute('#kits .open', 'aria-pressed'), 'false');
    await p.fill('#kit-name', '둘째'); await p.press('#kit-name', 'Enter'); assert.equal(await p.locator('#kits li').count(), 2);
    await p.reload(); const topics = () => p.evaluate(() => JSON.parse(localStorage['worksheet.set']).topics.length), t = await topics(); await p.locator('#kits .open').first().click(); assert.equal(await all(), a); assert.equal(await topics(), t); assert.deepEqual([await p.inputValue('#fit'), await p.inputValue('#how'), await p.inputValue('#mix'), await p.inputValue('#n-basic'), await p.isChecked('#showSol')], ['2', 'style', 'short', '15', true]);
    await p.click('#make'); assert.equal(await n(), 2); if (process.env.OUT) { await p.locator('#kits').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.OUT + '/kits.png' }); }
    await p.fill('#kit-name', '둘째'); await p.click('#kit-save'); assert.equal(await p.locator('#kits li').count(), 2); assert.match(await p.textContent('#kit-note'), /바꿔 저장/); await p.getByLabel('둘째 설정 삭제').click(); assert.equal(await p.locator('#kits li').count(), 1); await p.context().close(); }
  assert.deepEqual(errs, []); await b.close(); console.log('구성·쪽수 검사 통과', Math.round((Date.now() - start) / 1000) + '초');
})().catch(e => { console.error(e); process.exit(1); });

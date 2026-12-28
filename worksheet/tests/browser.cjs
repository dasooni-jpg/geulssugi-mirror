// 화면 검사: node tests/browser.cjs [주소] [비밀번호]   (주소가 없으면 index.html 을 바로 엶)
// 환경변수 OUT 에 폴더를 적으면 화면 그림과 인쇄 PDF 를 남김
const { chromium } = require('playwright');
const path = require('path');
const assert = require('assert');
const url = process.argv[2] || 'file://' + path.join(__dirname, '..', 'index.html');
const password = process.argv[3];
const out = process.env.OUT;

/* 화면 안에서 도는 함수: 종이 밖으로 넘친 문제 찾기 */
function measure() {
  const bad = [];
  const answers = document.getElementById('pages-a');
  answers.hidden = false;
  document.documentElement.style.setProperty('--zoom', 1);
  document.querySelectorAll('.page').forEach((pg, i) => {
    const lim = pg.querySelector('.body').getBoundingClientRect();
    pg.querySelectorAll('.col').forEach(c => {
      const cr = c.getBoundingClientRect();
      c.querySelectorAll('.item, .ans').forEach(e => {
        const name = e.textContent.slice(0, 40);
        if (e.querySelector('.txt').getBoundingClientRect().bottom > lim.bottom + 3) bad.push(i + '쪽 아래로 넘침: ' + name);
        e.querySelectorAll('.txt *').forEach(x => {
          if (x.getBoundingClientRect().right > cr.right + 2) bad.push(i + '쪽 옆으로 넘침: ' + name);
        });
      });
    });
  });
  answers.hidden = true;
  dispatchEvent(new Event('resize'));
  const count = s => document.querySelectorAll(s).length;
  return { bad: [...new Set(bad)], q: count('#pages-q .item'), a: count('#pages-a .ans'), qPages: count('#pages-q .page'), aPages: count('#pages-a .page') };
}

async function main() {
  const proxy = process.env.HTTPS_PROXY && process.argv[2] && url.startsWith('https') ? { proxy: { server: process.env.HTTPS_PROXY } } : {};
  const b = await chromium.launch(proxy);
  const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.printed = 0; window.print = () => { window.printed++; }; });
  await p.goto(url);
  if (password) { await p.fill('input[type=password]', password); await p.click('button'); await p.waitForSelector('#make'); }
  const shot = async n => { if (out) await p.screenshot({ path: out + '/' + n + '.png' }); };
  const check = async (n, tag) => {
    const r = await p.evaluate(measure);
    assert.equal(r.q, n, tag); assert.equal(r.a, n, tag); assert.deepEqual(r.bad, [], tag);
    return r;
  };
  const fill = async (k, v) => { await p.fill('#n-' + k, String(v)); await p.press('#n-' + k, 'Tab'); };
  const clear = async () => { const x = p.getByRole('button', { name: '모두 지우기' }); if (await x.count()) await x.click(); };
  const style = async (s, c, z) => { await p.selectOption('#space', s); await p.selectOption('#cols', c); await p.selectOption('#size', z); };
  const texts = () => p.$$eval('#pages-q .txt', a => a.map(e => e.innerHTML));

  await p.click('#make');
  assert.match(await p.textContent('#info'), /단원을 먼저/);

  /* 학년·학기마다 모든 단원, 모양 세 가지: 문항 수와 넘침. 주제마다 여러 유형이 고루 나오도록 많이 뽑음. 화면 여덟 개로 동시에 검사 */
  const all = [];
  await Promise.all([3, 4, 5, 6].flatMap(g => [1, 2].map(async t => {
    const q = await b.newPage({ viewport: { width: 1366, height: 860 } });
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(url);
    if (password) { await q.fill('input[type=password]', password); await q.click('button'); await q.waitForSelector('#make'); }
    await q.click('#grades button:nth-child(' + (g - 2) + ')');
    await q.click('#terms button:nth-child(' + t + ')');
    const boxes = q.locator('.unit:not(.all) > div input');
    for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).check();
    for (const [k, v] of [['basic', 60], ['hard', 60], ['top', 60], ['bug', 20]]) { await q.fill('#n-' + k, String(v)); await q.press('#n-' + k, 'Tab'); }
    for (const [s, c, z] of [['m', '2', 'm'], ['s', '2', 'l'], ['l', '1', 's']]) {
      await q.selectOption('#space', s); await q.selectOption('#cols', c); await q.selectOption('#size', z);
      await q.click('#make');
      const r = await q.evaluate(measure), tag = [g, t, s, c, z].join('-');
      if (r.q !== 200 || r.a !== 200) all.push(tag + ' 문항 수 ' + r.q + '/' + r.a);
      r.bad.forEach(x => all.push(tag + ' ' + x));
    }
    await q.close();
  })));
  assert.deepEqual(all, []);

  /* 한 주제에서 여러 문제를 뽑으면 여러 유형이 고르게 나옴 */
  const types = await p.evaluate(() => [Math.min(...BANK.UNITS.flatMap(u => u.topics).map(t => BANK.typeCount(t.id, 'hard'))), BANK.typeCount('c4u2', 'hard')]);
  assert.ok(types[0] >= 3);
  await clear();
  await p.click('#grades button:nth-child(4)'); await p.click('#terms button:nth-child(1)');
  await p.getByRole('button', { name: '비와 비율 주제 펼치기' }).click();
  await p.locator('.unit li input').nth(1).check();
  await fill('basic', 10); await fill('hard', 10); await fill('top', 0); await fill('bug', 0);
  await p.click('#make'); await check(20, '유형 섞기');
  /* 유형이 문항 수보다 많으므로 10문제의 유형이 모두 달라야 함 */
  await p.click('#save');
  { const n = await p.evaluate(() => new Set(JSON.parse(localStorage.getItem('worksheet.saved'))[0].items.filter(x => x.kind === 'hard').map(x => x.y)).size); assert.ok(types[1] >= 10 && n === 10, '심화 유형이 여러 가지로 나와야 함: ' + n); }

  /* 문제가 바닥나면 알려 줌 (같은 문제만 나오도록 잠깐 바꿔 봄) */
  await p.evaluate(() => { window.REAL = BANK; const one = {}; BANK = { ...BANK, makeProblem: (t, k, y) => one[t + k + y] ??= REAL.makeProblem(t, k, y) }; });
  await fill('basic', 60); await fill('hard', 0);
  await p.click('#make');
  assert.match(await p.textContent('#info'), /개까지 나옵니다/);
  await p.evaluate(() => { BANK = window.REAL; });

  /* 자주 쓸 모습: 6-1 비와 비율, 기본 15 + 심화 5 */
  await clear();
  await p.click('#grades button:nth-child(4)');
  await p.getByLabel('4. 비와 비율').check();
  await p.click('#presets button:nth-child(1)');
  await style('m', '2', 'm');
  await p.click('#make');
  console.log('기본 15 + 심화 5', await check(20, '6-1-4'));
  await shot('main');
  const a = await texts();
  assert.equal(new Set(a).size, 20);
  assert.deepEqual(await p.$$eval('#pages-q .sec', x => x.map(e => e.textContent)), ['기본 문제', '심화 문제']);
  await p.getByLabel('3번을 다른 문제로', { exact: true }).click();
  const now = await texts();
  assert.notEqual(now[2], a[2]); assert.equal(now[3], a[3]);
  await p.getByLabel('1번 빼기', { exact: true }).click(); await check(19, '빼기');
  await p.click('#undo'); await check(20, '되돌리기');
  /* 마스코트 넣기·빼기: 문제는 그대로이고, 고른 것은 새로고침해도 남음 */
  const pics = () => p.locator('.head .mascot').count(), was = await texts();
  assert.equal(await pics(), 2);
  await p.uncheck('#showPic'); assert.equal(await pics(), 0); await check(20, '마스코트 빼기'); assert.deepEqual(await texts(), was);
  await shot('nopic');
  await p.fill('#title', '비와 비율 <b>평가</b>');
  assert.match(await p.textContent('#pages-q h3'), /<b>평가/);
  await p.fill('#title', '');
  await p.click('#view-a'); await shot('answer');
  await p.click('#print-all');
  assert.equal(await p.evaluate(() => window.printed), 1);
  if (out) await p.pdf({ path: out + '/sheet.pdf', preferCSSPageSize: true, printBackground: true });

  /* 저장한 것 다시 열기 */
  const id = await p.textContent('#pages-q .foot span');
  await p.reload();
  await p.locator('#saved .open').first().click();
  assert.equal(await p.textContent('#pages-q .foot span'), id);
  await check(20, '다시 열기');
  assert.equal(await p.isChecked('#showPic'), false); assert.equal(await pics(), 0);
  await p.check('#showPic'); assert.equal(await pics(), 2);

  /* 최고 난도 섞기: 구역 세 개, 문항 수 */
  await p.getByRole('button', { name: '기본 10 + 심화 7 + 최고 3', exact: true }).click();
  await p.click('#make'); await check(20, '최고 난도 섞기');
  assert.deepEqual(await p.$$eval('#pages-q .sec', x => x.map(e => e.textContent)), ['기본 문제', '심화 문제', '최고 난도 문제']);
  await shot('top');

  /* 그림이 있는 문제 */
  await clear();
  for (const [g, t, n] of [[3, 2, '6. 그림그래프'], [4, 2, '6. 평면도형의 이동'], [6, 1, '5. 여러 가지 그래프'], [6, 2, '2. 공간과 입체']]) {
    await p.click('#grades button:nth-child(' + (g - 2) + ')'); await p.click('#terms button:nth-child(' + t + ')');
    await p.getByLabel(n).check();
  }
  await fill('basic', 12); await fill('hard', 12); await fill('top', 12); await fill('bug', 3);
  await p.click('#make'); await check(39, '그림');
  await p.click('#print-all');
  if (out) await p.pdf({ path: out + '/pics.pdf', preferCSSPageSize: true, printBackground: true });

  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(300); // 폭이 바뀐 뒤 종이 크기를 다시 맞출 때까지 기다림
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대전화에서 옆으로 밀림');
  { const r = await p.evaluate(() => { const a = document.getElementById('out-bar').getBoundingClientRect(); scrollTo(0, 1e6); const last = [...document.querySelectorAll('#pages-q .page')].pop().getBoundingClientRect(); return { left: a.left, bottom: a.bottom, h: innerHeight, top: a.top, last: last.bottom, small: Math.min(...[...document.querySelectorAll('#out-bar button')].map(b => b.offsetHeight)) }; });
    assert.ok(r.left === 0 && Math.abs(r.bottom - r.h) < 1 && r.small >= 56 && r.last <= r.top + 1, '아래 고정 단추: ' + JSON.stringify(r)); }
  await shot('phone');
  assert.deepEqual(errs, []);
  /* 전체 선택: 보이는 학기만 고르고, 다른 학기에서 고른 것은 그대로 */
  {
    const q = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.goto(url);
    if (password) { await q.fill('input[type=password]', password); await q.click('button'); await q.waitForSelector('#make'); }
    const tab = async (g, t) => { await q.click(`#grades button:nth-child(${g - 2})`); await q.click(`#terms button:nth-child(${t})`); };
    const topics = () => q.evaluate(() => JSON.parse(localStorage.getItem('worksheet.set')).topics.length);
    const size = (g, t) => q.evaluate(([g, t]) => BANK.UNITS.filter(u => u.grade === g && u.term === t).flatMap(u => u.topics).length, [g, t]);
    const state = () => q.evaluate(() => { const c = document.getElementById('pick-all'); return [c.checked, c.indeterminate]; });
    await tab(6, 2); const n62 = await size(6, 2), n51 = await size(5, 1);
    await q.check('#pick-all'); assert.equal(await topics(), n62); assert.deepEqual(await state(), [true, false]);
    assert.equal(await q.locator('.unit:not(.all) > div input:checked').count(), await q.locator('.unit:not(.all)').count());
    await q.locator('.unit:not(.all) > div input').first().uncheck(); assert.deepEqual(await state(), [false, true]);
    if (out) await q.screenshot({ path: out + '/all-mobile.png' });
    await q.click('#pick-all'); assert.equal(await topics(), n62);
    await tab(5, 1); assert.deepEqual(await state(), [false, false]);
    await q.check('#pick-all'); assert.equal(await topics(), n62 + n51);
    await q.uncheck('#pick-all'); assert.equal(await topics(), n62);
    await tab(6, 2); assert.deepEqual(await state(), [true, false]);
    /* 학년 전체 선택: 두 학기를 함께 고름 */
    const grade = () => q.evaluate(() => { const c = document.getElementById('pick-grade'); return [c.checked, c.indeterminate]; });
    const n61 = await size(6, 1); assert.deepEqual(await grade(), [false, true]);
    await tab(5, 1); await q.locator('.unit:not(.all) > div input').first().check(); const extra = await topics() - n62;
    await tab(6, 2); await q.click('#pick-grade'); assert.equal(await topics(), n61 + n62 + extra); assert.deepEqual(await grade(), [true, false]);
    if (out) await q.screenshot({ path: out + '/grade-mobile.png' });
    await tab(6, 1); assert.deepEqual(await state(), [true, false]);
    await q.uncheck('#pick-all'); assert.equal(await topics(), n62 + extra); assert.deepEqual(await grade(), [false, true]);
    await q.click('#pick-grade'); await q.uncheck('#pick-grade'); assert.equal(await topics(), extra);
    await q.check('#pick-grade');
    await q.click('#make'); assert.equal(await q.locator('#pages-q .item').count(), 20);
    assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await q.context().close();
    assert.deepEqual(errs, []);
  }
  await b.close();
  console.log('화면 검사 통과');
}
main().catch(e => { console.error(e); process.exit(1); });

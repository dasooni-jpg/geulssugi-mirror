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

  /* 학년·학기마다 모든 단원, 모양 세 가지: 문항 수와 넘침 */
  for (const g of [3, 4, 5, 6]) for (const t of [1, 2]) {
    await clear();
    await p.click('#grades button:nth-child(' + (g - 2) + ')');
    await p.click('#terms button:nth-child(' + t + ')');
    const boxes = p.locator('.unit > div input');
    for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).check();
    await fill('basic', 30); await fill('hard', 30); await fill('top', 30); await fill('bug', 10);
    for (const [s, c, z] of [['m', '2', 'm'], ['s', '2', 'l'], ['l', '1', 's']]) {
      await style(s, c, z);
      await p.click('#make');
      await check(100, [g, t, s, c, z].join('-'));
    }
  }

  /* 한 주제에서 여러 문제를 뽑으면 두 유형이 고르게 나옴 */
  const types = await p.evaluate(() => {
    return { n: BANK.UNITS.flatMap(u => u.topics).filter(t => BANK.typeCount(t.id, 'basic') === 2 && BANK.typeCount(t.id, 'hard') === 2).length };
  });
  assert.equal(types.n, 158);
  await clear();
  await p.click('#grades button:nth-child(4)'); await p.click('#terms button:nth-child(1)');
  await p.getByRole('button', { name: '비와 비율 주제 펼치기' }).click();
  await p.locator('.unit li input').nth(1).check();
  await fill('basic', 10); await fill('hard', 10); await fill('top', 0); await fill('bug', 0);
  await p.click('#make'); await check(20, '유형 섞기');
  assert.ok((await texts()).slice(10).filter(x => /마을/.test(x)).length === 5, '심화 두 유형이 5개씩 나와야 함');

  /* 문제가 바닥나면 알려 줌 */
  await clear();
  await p.click('#grades button:nth-child(1)'); await p.click('#terms button:nth-child(1)');
  await p.getByRole('button', { name: '평면도형 주제 펼치기' }).click();
  await p.locator('.unit li input').first().check();
  await fill('basic', 60); await fill('hard', 0); await fill('top', 0); await fill('bug', 0);
  await p.click('#make');
  assert.match(await p.textContent('#info'), /개까지 나옵니다/);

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
  await p.locator('#saved .open').click();
  assert.equal(await p.textContent('#pages-q .foot span'), id);
  await check(20, '다시 열기');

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
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 391), '휴대전화에서 옆으로 밀림');
  await shot('phone');
  assert.deepEqual(errs, []);
  await b.close();
  console.log('화면 검사 통과');
}
main().catch(e => { console.error(e); process.exit(1); });

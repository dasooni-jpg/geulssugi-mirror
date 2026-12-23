// 고친 버그가 다시 생기지 않는지 보는 검사.  사용: node tests/bugs.mjs [주소] [화면 저장 폴더]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8799', dir = process.argv[3], only = process.env.ONLY;
const b = await chromium.launch(), errs = [], fails = [];
const open = async (path, o = {}) => { const c = await b.newContext({ viewport: { width: 1366, height: 768 }, locale: 'ko-KR', ...o }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(path + ' ' + e.message)); p.on('dialog', d => d.accept()); await p.goto(base + path); return p; };
const shot = async (p, n) => { if (dir) await p.screenshot({ path: `${dir}/${n}.png` }); };
const make = async (teams, o = {}) => { const T = await open('/teacher'); await T.locator('#t-c1u1').check(); await T.locator('#teams').getByText(String(teams), { exact: true }).click(); if (o.before) await o.before(T); await T.locator('#open').click(); await T.waitForFunction(() => /^\d{6}$/.test(document.querySelector('#code').textContent)); return [T, await T.locator('#code').textContent()]; };
const join = async (room, name, t, p) => { p = p || await open(`/?room=${room}`); await p.locator('#teams button').nth(t).click(); await p.locator('#name').fill(name); await p.locator('#enter').click(); await p.locator('#play').waitFor(); await p.getByText('건너뛰기').click(); return p; };
const act = (T, t) => T.locator('#acts').getByText(t, { exact: true }).click();
const test = async (n, f) => { if (only && !n.includes(only)) return; try { await f(); console.log('  통과', n); } catch (e) { fails.push(n); console.log('  실패', n, '—', String(e.message).split('\n')[0]); } };
await Promise.all([
  test('답을 보내는 순간 내보내져도 다시 들어올 수 있음', async () => {
    const [T, room] = await make(2), P = await open(`/?room=${room}`);
    await P.evaluate(() => { const o = WebSocket.prototype.send; WebSocket.prototype.send = function (m) { if (!/"answer"/.test(m)) o.call(this, m); }; }); // 답이 서버에 닿기 전에 내보내진 상황
    await join(room, '토끼', 0, P); await act(T, '시작'); await P.locator('.cell.can').first().click(); await P.locator('.pad button').first().click(); await P.locator('[data-f=d]').click(); await P.locator('.pad button').first().click(); await P.locator('.acts .go').click();
    await T.locator('.st').first().click(); await T.locator('#ekick').click(); await P.getByText('방에서 나왔어요').waitFor();
    await P.locator('#room').fill(room); await P.locator('#name').fill('토끼'); await P.locator('#enter').click(); await P.locator('#play').waitFor(); await P.locator('#guide').waitFor(); assert.ok(await P.locator('#pmsg').isHidden(), '지난 안내가 남지 않음');
  }),
  test('학생이 하나도 없이 끝나도 칠판이 멈추지 않음', async () => {
    const [T, room] = await make(2), B = await open(`/board?room=${room}`); await act(T, '연습 로봇 넣기'); await act(T, '시작'); await B.locator('#game').waitFor(); await T.locator('.st').first().click(); await T.locator('#ekick').click(); await T.getByText('학생 0명').waitFor(); await act(T, '끝내기'); await B.locator('#end').waitFor(); await B.getByText('참가한 모둠이 없어요').waitFor(); assert.ok(await B.locator('#again').isHidden());
  }),
  test('이어서 하면 칠판의 멈춤 안내가 사라지고, 방이 닫힌 뒤에는 음악이 켜지지 않음', async () => {
    const [T, room] = await make(2), B = await open(`/board?room=${room}`); await B.locator('#lobby').waitFor(); await B.locator('#bgm').click(); await act(T, '연습 로봇 넣기'); await act(T, '시작'); await B.locator('#game').waitFor(); await act(T, '잠깐 멈춤'); await B.locator('#news', { hasText: '잠깐 멈췄어요' }).waitFor(); await act(T, '이어서 하기'); await B.waitForFunction(() => !document.querySelector('#news').textContent.includes('멈췄'), null, { timeout: 2500 });
    await act(T, '잠깐 멈춤'); await act(T, '방 닫기'); await B.getByText('방이 닫혔어요').waitFor(); await B.locator('#none').click({ position: { x: 5, y: 5 } }); await B.waitForTimeout(200); assert.equal((await B.evaluate(() => soundCheck())).mood, '');
  }),
  test('점수가 바뀌어도 누르던 학생 단추가 그대로임', async () => {
    const [T, room] = await make(2), P = await join(room, '토끼', 0); await act(T, '시작'); await T.locator('.st').first().evaluate(e => { e.dataset.keep = 1; });
    await P.locator('.cell.can').first().click(); await P.locator('.pad button').first().click(); await P.locator('[data-f=d]').click(); await P.locator('.pad button').nth(1).click(); await P.locator('.acts .go').click(); await T.locator('.st small', { hasText: '/1' }).waitFor(); assert.equal(await T.locator('.st').first().getAttribute('data-keep'), '1');
  }),
  test('끝난 뒤 학생이 스스로 나가 다른 방에 들어갈 수 있음', async () => {
    const [T, room] = await make(2), P = await join(room, '토끼', 0); await act(T, '시작'); await P.locator('#guide').waitFor(); await act(T, '끝내기'); await P.getByText('다른 방 들어가기').click(); await P.locator('#join').waitFor(); const [, r2] = await make(2); await P.locator('#room').fill(r2); await join(r2, '토끼', 1, P); assert.equal(await P.locator('#myTeam').textContent(), '2모둠');
  }),
  test('배·구름: 처음엔 켜짐, 준비 화면과 진행 중에 끄고 켬, 선택을 기억함', async () => {
    const [T, room] = await make(2, { before: async t => { assert.equal(await t.locator('#scenery [aria-pressed=true]').textContent(), '켜기'); await t.locator('#scenery').getByText('끄기').click(); const o = await t.locator('#open').boundingBox(), c = await t.locator('#scenery').boundingBox(); assert.ok(Math.abs(o.y + o.height - c.y - c.height) < 12, '방 열기 단추가 한 줄에 있음'); await shot(t, 'z1-교사-준비'); } });
    const B = await open(`/board?room=${room}`), P = await join(room, '토끼', 0); await act(T, '시작'); await B.locator('#game').waitFor(); await B.waitForFunction(() => document.documentElement.classList.contains('art'));
    const seen = p => p.locator('#map .sail').evaluateAll(l => l.map(e => getComputedStyle(e).display).join()); for (const p of [B, P, T]) assert.equal(await seen(p), 'none,none');
    await act(T, '배·구름 켜기'); await T.locator('#acts').getByText('배·구름 끄기').waitFor(); await B.waitForFunction(() => !document.querySelector('#map').classList.contains('still')); for (const p of [B, P, T]) assert.equal(await seen(p), 'block,block'); await shot(T, 'z2-교사-진행');
    await act(T, '배·구름 끄기'); await B.waitForFunction(() => document.querySelector('#map').classList.contains('still')); await act(T, '끝내기'); await act(T, '방 닫기'); await T.locator('#scenery [aria-pressed=true]', { hasText: '끄기' }).waitFor(); await T.reload(); await T.locator('#scenery [aria-pressed=true]', { hasText: '끄기' }).waitFor();
  }),
  test('시상식: 1위 모둠 동물이 양옆에서 춤추고 시상대·특별상과 겹치지 않음', async () => {
    const [T, room] = await make(3), sizes = [[1920, 1080], [1024, 768], [1280, 800]], B = await Promise.all(sizes.map(([width, height]) => open(`/board?room=${room}`, { viewport: { width, height } }))); const R = await open(`/board?room=${room}`, { viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const P = await join(room, '토끼', 1); await act(T, '연습 로봇 넣기'); await act(T, '연습 로봇 넣기'); await act(T, '시작'); await P.locator('.cell.can').first().click(); const m = (await P.locator('#panel .q').first().textContent()).match(/(\d+) ÷ (\d+)/); await P.keyboard.type(m[1]); await P.keyboard.press('/'); await P.keyboard.type(m[2]); await P.keyboard.press('Enter'); await P.locator('.note.ok').waitFor();
    await act(T, '끝내기'); await P.locator('.crest .pet.party').waitFor(); for (const p of [...B, R]) await p.locator('.dance.on').first().waitFor({ timeout: 12000 }); await B[0].locator('.extras.on').waitFor(); await B[0].waitForTimeout(700);
    for (const [i, p] of B.entries()) {
      await shot(p, `z3-시상식-${sizes[i][0]}`); const v = await p.evaluate(() => { const r = s => Array.from(document.querySelectorAll(s)).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }); return { d: r('.dance'), o: r('.place').concat(r('.extra')), pet: Array.from(document.querySelectorAll('.dance .pet')).map(e => e.style.getPropertyValue('--i') + getComputedStyle(e).animationName + (getComputedStyle(e).backgroundImage.includes('dance.webp') ? '' : '그림 없음')) }; });
      assert.deepEqual(v.pet, ['1dance', '1dance']); for (const a of v.d) { assert.ok(a[0] >= -1 && a[2] <= sizes[i][0] + 1 && a[1] >= 0, '화면 안 ' + a); assert.ok(a[3] - a[1] > sizes[i][1] * .15, '크게 보임 ' + a); for (const o of v.o) assert.ok(a[2] <= o[0] + 2 || a[0] >= o[2] - 2 || a[3] <= o[1] + 2 || a[1] >= o[3] - 2, `겹침 ${sizes[i]} ${a} / ${o}`); }
    }
    assert.equal(await R.locator('.dance .pet').first().evaluate(e => getComputedStyle(e).animationName), 'none');
  }),
]);
await b.close(); errs.forEach(e => { fails.push(e); console.log('  화면 오류', e); }); if (fails.length) { console.log('버그 검사 실패', fails.length); process.exit(1); } console.log('버그 검사 통과');

// 브라우저 검사 — 교사·칠판·학생 4명이 한 판을 처음부터 끝까지 함.  사용: node tests/browser.mjs [주소] [화면 저장 폴더]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8799', dir = process.argv[3];
const b = await chromium.launch(), errs = [];
const open = async (w, h, path) => { const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'ko-KR' }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(path + ' ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(path + ' ' + m.text())); p.on('dialog', d => d.accept()); await p.goto(base + path); return p; };
const shot = async (p, n) => { if (dir) await p.screenshot({ path: `${dir}/${n}.png` }); };
const fits = async (p, n) => { const o = await p.evaluate(() => { const w = document.documentElement; return [w.scrollWidth - w.clientWidth, ...Array.from(document.querySelectorAll('#panel,#map')).map(e => e.scrollWidth - e.clientWidth)]; }); assert.ok(o.every(x => x <= 1), `가로로 넘침 ${n} ${o}`); };

const css = (l, k) => l.evaluate((e, k) => getComputedStyle(e)[k], k);
const T = await open(1366, 768, '/teacher'); await T.locator('#u-c1').waitFor(); assert.equal(await T.locator('.unit').count(), 48); assert.equal(await T.locator('.unit .ts input').count(), 158); assert.equal(await T.locator('.unit:visible').count(), 12, '처음에는 6학년만 보임');
assert.ok(await T.locator('#open').isDisabled()); await T.getByText('1학기 전체').click(); assert.match(await T.locator('#count').textContent(), /21개/); assert.equal(await css(T.locator('#open'), 'backgroundColor'), 'rgb(228, 87, 46)', '방 열기 단추 색'); await shot(T, '1-교사-방열기'); await fits(T, '방 열기');
// 학년 바꾸기: 고른 학년만 보이고, 앞서 고른 6학년 주제는 그대로 남음. 휴대전화에서도 넘치지 않음
for (const [g, n, all] of [[3, 12, 38], [4, 12, 37], [5, 12, 38]]) {
  await T.locator('#grade button', { hasText: g + '학년' }).click(); assert.equal(await T.locator('.unit:visible').count(), n); assert.equal(await T.locator(`section[data-grade="${g}"] .ts input`).count(), all);
  await fits(T, g + '학년'); await shot(T, `1-교사-${g}학년`); await T.setViewportSize({ width: 390, height: 844 }); await fits(T, g + '학년 휴대전화'); await T.setViewportSize({ width: 1366, height: 768 });
}
await T.locator('#t-g511a').check(); assert.match(await T.locator('#count').textContent(), /22개/); assert.equal(await T.locator('#grade button.has').count(), 2); await T.locator('#grade button', { hasText: '6학년' }).click(); assert.ok(await T.locator('#t-c1u1').isChecked());
await T.getByText('모두 지우기').click(); assert.match(await T.locator('#count').textContent(), /하나 이상/); await T.locator('#t-c1u1').check(); assert.ok(await T.locator('#u-c1').evaluate(e => e.indeterminate)); await T.locator('#teams button', { hasText: /^2$/ }).click(); await T.locator('#open').click();
await T.locator('#code').waitFor(); await T.waitForFunction(() => /^\d{6}$/.test(document.querySelector('#code').textContent)); const room = await T.locator('#code').textContent();
const B = await open(1920, 1080, `/board?room=${room}`); await B.locator('#lobby').waitFor();
const sizes = [[820, 1180], [1180, 820], [1366, 768], [390, 844]], S = [];
for (let i = 0; i < 4; i++) {
  const p = await open(...sizes[i], i ? `/?room=${room}` : '/'); if (!i) await p.locator('#room').fill(room); await p.locator('#teams button').first().waitFor();
  if (!i) { await p.locator('#enter').click(); assert.match(await p.locator('#joinMsg').textContent(), /별명/); await shot(p, '2-학생-입장'); }
  await p.locator('#name').fill(['토끼', '7번', '구름', '바다'][i]); await p.locator('#teams button').nth(i < 2 ? 0 : 1).click(); await p.locator('#enter').click(); await p.locator('#play').waitFor(); await p.getByText('곧 시작해요').waitFor(); await p.locator('.guide .ring').waitFor(); if (!i) for (let k = 0; k < 4; k++) await p.locator('.guide .go').click(); else await p.getByText('건너뛰기').click(); assert.equal(await p.locator('.guide').count(), 0); await fits(p, `학생${i} 대기`); S.push(p);
}
await T.getByText('학생 4명').waitFor(); await B.waitForFunction(() => document.querySelector('#lteams').textContent.includes('2명')); await shot(B, '3-칠판-대기'); await T.locator('#acts').getByText('시작').click();
const cellOf = (p, i) => p.locator('#map .cell').nth(i), type = async (p, s) => { for (const c of String(s)) await p.locator('.pad button', { hasText: new RegExp(`^${c}$`) }).click(); };
// 인터넷에서는 새 상태가 늦게 오므로, 누를 수 있게 된 칸만 누름
const pick = async (p, i) => { await p.waitForFunction(i => document.querySelectorAll('#map .cell')[i].classList.contains('can'), i); await cellOf(p, i).click(); };
const text = p => p.locator('#panel .q').first().textContent();
const basic = async p => { const m = (await text(p)).match(/(\d+) ÷ (\d+)/); await type(p, m[1]); await p.locator('[data-f=d]').click(); await type(p, m[2]); };
// 1. 노릴 칸 고르고 새로고침한 뒤 이어서 정답
await pick(S[0], 32); await S[0].locator('.pad').waitFor(); const q = await text(S[0]); await shot(S[0], '4-학생-문제-세로'); await fits(S[0], '문제 세로');
await pick(S[1], 43); await S[1].locator('.pad').waitFor(); await shot(S[1], '5-학생-문제-가로'); await fits(S[1], '문제 가로');
await S[0].reload(); await S[0].locator('.pad').waitFor(); assert.equal(await text(S[0]), q, '새로고침 뒤 같은 문제');
await S[0].locator('.acts .go').click(); await S[0].locator('#pmsg', { hasText: '숫자로' }).waitFor();
// 적던 답이 다른 학생 소식 때문에 지워지지 않는지
await type(S[0], 5); await basic(S[1]); await S[1].locator('.acts .go').click(); await S[1].locator('.note.ok').waitFor(); assert.equal(await S[0].locator('[data-f=n]').textContent(), '5'); await S[0].getByText('지움').click();
await basic(S[0]); await S[0].locator('.acts .go').click(); await S[0].locator('.note.ok').waitFor(); assert.match(await S[0].locator('.note.ok').textContent(), /모두 맞혀서 1칸을 더/); assert.match(await S[0].locator('#myScore').textContent(), /4칸/);
// 2. 오답 → 풀이와 쉬는 시간 (자판으로 입력)
await S[2].locator('.cell.can').first().click(); await S[2].locator('.pad').waitFor(); await S[2].keyboard.type('99'); await S[2].keyboard.press('/'); await S[2].keyboard.type('1'); await S[2].keyboard.press('Enter'); await S[2].locator('.note.no').waitFor(); assert.ok(await S[2].locator('.sol').isVisible()); assert.match(await S[2].locator('#rest').textContent(), /초 뒤에/); await shot(S[2], '6-학생-오답풀이'); await fits(S[2], '오답');
// 3. ⭐ 풀고 설명하기
await pick(S[0], 44); await S[0].locator('[data-g=line]').first().waitFor(); await S[0].locator('[data-g=line]').nth(1).click(); await S[0].locator('[data-g=reason]', { hasText: '바꾸어 생각했어요' }).click(); await shot(S[0], '7-학생-수상한풀이'); await fits(S[0], '수상한 풀이'); await S[0].locator('.acts .go').click();
await S[0].locator('.explain').waitFor(); await S[0].locator('.explain summary').click(); await shot(S[0], '8-학생-설명하기'); await S[1].locator('.explain').getByText('설명 들었어요', { exact: true }).click(); await S[0].waitForFunction(() => document.querySelector('#myScore').textContent === '7칸'); await B.waitForFunction(() => document.querySelector('#news').textContent.includes('별 칸을 차지'));
// 4. 휴대전화 크기
await S[3].locator('.cell.can').first().click(); await S[3].locator('.pad').waitFor(); await shot(S[3], '9-학생-휴대전화'); await fits(S[3], '휴대전화'); const ok = await S[3].locator('.acts .go').boundingBox(); assert.ok(ok.y + ok.height <= 844, '확인 단추가 화면 안에 보임');
for (const [c, x, y] of [[31, 0, 3], [32, 0, 1], [44, 0, 2], [76, 1, 3]]) for (const p of [B, S[2], T]) assert.equal(await cellOf(p, c).evaluate(e => { const s = getComputedStyle(e, '::before'); return s.backgroundImage.includes('tiles.webp') + ' ' + s.getPropertyValue('--x').trim() + ' ' + s.getPropertyValue('--y').trim(); }), `true ${x} ${y}`, `땅 ${c} 그림`); await shot(B, '10-칠판-게임중'); await fits(B, '칠판'); await T.waitForTimeout(300); await shot(T, '11-교사-진행중'); await fits(T, '교사 진행');
// 5. 교사 조작
await T.locator('#acts').getByText('잠깐 멈춤').click(); await S[1].getByText('잠깐 멈췄어요').waitFor(); const t1 = await S[1].locator('#time').textContent(); await S[1].waitForTimeout(1300); assert.equal(await S[1].locator('#time').textContent(), t1); await T.locator('#acts').getByText('이어서 하기').click(); await S[1].locator('#guide').waitFor();
await T.locator('.st', { hasText: '바다' }).click(); await T.locator('#enew').fill('파도'); await T.locator('#esave').click(); await T.locator('.st', { hasText: '파도' }).click(); await shot(T, '12-교사-학생고치기'); await T.locator('#ekick').click(); await S[3].getByText('방에서 나왔어요').waitFor();
await T.reload(); await T.locator('#acts').getByText('끝내기').waitFor(); assert.equal(await T.locator('#code').textContent(), room, '교사 새로고침 복귀');
await T.locator('#acts').getByText('끝내기').click(); await S[0].getByText('우리 모둠이 1위예요').waitFor(); await S[2].getByText('게임이 끝났어요').waitFor(); await shot(S[0], '13-학생-결과');
await B.getByText('시상식').first().waitFor(); await B.locator('#skip').click(); await B.locator('#review article').waitFor(); assert.ok(!await B.locator('#review .sol').isVisible()); await B.getByText('풀이 보기').click(); assert.ok(await B.locator('#review .sol').isVisible()); assert.doesNotMatch(await B.locator('body').textContent(), /토끼|구름|7번/); await shot(B, '14-칠판-결과');
await T.locator('#acts').getByText('방 닫기').click(); await T.getByText('방을 닫았어요').waitFor(); await S[1].getByText('선생님이 방을 닫았어요').waitFor(); assert.equal(await S[1].evaluate(() => localStorage.length + sessionStorage.length), 0, '기기에 남은 기록');
assert.deepEqual(errs, []); console.log('브라우저 검사 통과'); await b.close();

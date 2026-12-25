/* 영어 화면(?lang=en)에 한글이 남지 않았는지, 소리가 규칙대로 나는지 확인: node net-fold/test/lang.test.mjs [그림 저장 폴더] [주소] */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return createRequire('/opt/')('playwright'); } })();
const out = process.argv[2], base = process.argv[3] || 'file://' + join(dirname(fileURLToPath(import.meta.url)), '../index.html'), b = await chromium.launch(); let bad = 0;
const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'O ' : 'X ') + t); };
const HAN = () => { const l = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (/[가-힣]/.test(n.nodeValue) && !n.parentNode.closest('script,style,#oLang')) l.push(n.nodeValue.trim()); } document.querySelectorAll('[aria-label]').forEach((e) => { if (/[가-힣]/.test(e.ariaLabel)) l.push(e.ariaLabel); }); return [...l, ...NetLang.miss]; };
const open = async (q, o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); await p.goto(base + q); await p.waitForTimeout(300); return p; };
// 1) 영어: 모든 문구를 한 번씩 띄워 봄
for (const [name, o] of [['desk', {}], ['phone', { viewport: { width: 320, height: 660 }, hasTouch: true }]]) {
  const p = await open('?lang=en', o), left = new Set(), wide = new Set(); const look = async (n) => { (await p.evaluate(HAN)).forEach((s) => left.add(s)); (await p.evaluate(() => [...document.querySelectorAll('button,h2,p,label,output')].filter((e) => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width && getComputedStyle(e.querySelector('span') || e).fontSize !== '0px' && !e.closest('.bar') && (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 2); }).map((e) => e.textContent.trim().slice(0, 30)))).forEach((s) => wide.add(n + ':' + s)); if (out) await p.screenshot({ path: `${out}/en-${name}-${n}.png` }); };
  const fold = async () => { await p.evaluate(() => { const t = document.getElementById('t'); t.value = 1000; t.dispatchEvent(new Event('input')); }); await p.waitForTimeout(700); };
  await look('intro'); await p.click('#bQuiz'); await look('ask'); await p.click('[data-do=yes]'); await fold(); await look('done');
  await p.click('#bBook'); await look('book'); await p.click('#book h3:has-text("11") + .grid button'); await p.click('[data-do=no]'); await fold(); for (const f of ['pair', 'edge', 'dot']) { await p.click(`[data-find=${f}]`); await p.waitForTimeout(200); await look(f); }
  await p.click('#bSet'); await look('set'); await p.click('#dSet [data-close]'); await p.click('#bPhoto'); await look('photo'); await p.click('#dPhoto [data-close]'); await p.click('#mEdit'); await look('edit');
  // 안 되는 까닭 문장 다섯 가지
  const whys = await p.evaluate(() => { const F = (s) => s.map(([x, y, w, h]) => ({ x, y, w, h })), l = [F([[0, 0, 1, 1], [3, 0, 1, 1]]), F([[0, 0, 1, 1], [1, 0, 1, 1]]), F([[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [3, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]])]; for (let i = 0; i < 60; i++) l.push(NetCore.randomWrong(3, 2, 1 + (i % 4))); const o = {}; l.forEach((f) => NetCore.check(f).problems.forEach((q) => (o[q.type] = NetLang.why(q)))); return o; });
  say(!Object.values(whys).some((s) => /[가-힣]|undefined/.test(s)), '까닭 문장 ' + JSON.stringify(whys)); say(!left.size, `${name} 남은 한글: ${[...left].join(' | ') || '없음'}`); say(!wide.size, `${name} 넘친 글자: ${[...wide].join(' | ') || '없음'}`); say(!p.errs.length, `${name} 오류 ${p.errs}`);
}
// 한국어 휴대폰 머리줄
const h = await open('', { viewport: { width: 320, height: 660 }, hasTouch: true }), o320 = await h.evaluate(() => [...document.querySelectorAll('header button')].some((e) => e.getBoundingClientRect().right > innerWidth) || document.querySelector('h1').getBoundingClientRect().right > document.querySelector('nav').getBoundingClientRect().left + 1); say(!o320, '320px 휴대폰 머리줄이 넘치지 않음'); if (out) await h.screenshot({ path: `${out}/ko-phone.png` });
// 2) 소리
const p = await open('');
say(await p.evaluate(() => NetSound.state) === 'none', '누르기 전에는 소리 장치가 꺼져 있음');
await p.click('#bQuiz'); await p.click('[data-do=skip]'); await p.waitForTimeout(500); say(await p.evaluate(() => NetSound.rubbing), '접는 동안 종이 소리가 남'); await p.waitForTimeout(1900); say(!(await p.evaluate(() => NetSound.rubbing)), '다 접으면 종이 소리가 멈춤');
await p.click('#bMute'); await p.waitForTimeout(150); say(await p.evaluate(() => NetSound.state) === 'suspended', '소리 끄기를 누르면 멈춤'); await p.click('#bPlay'); await p.waitForTimeout(400); say(await p.evaluate(() => !NetSound.rubbing && NetSound.state === 'suspended'), '끈 뒤에는 접어도 조용함');
await p.reload(); await p.waitForTimeout(300); say(await p.getAttribute('#bMute', 'aria-pressed') === 'false', '새로 열어도 꺼진 채로 있음');
const lv = await p.evaluate(async () => { const o = {}; for (const n of Object.keys(NetSound.PLAY)) { const d = await NetSound.render(n); let m = 0, e = 0; for (const v of d) { m = Math.max(m, Math.abs(v)); e += v * v; } o[n] = [m.toFixed(2), Math.sqrt(e / d.length).toFixed(3)]; } return o; });
say(Object.values(lv).every(([m]) => m > 0.02 && m < 1), '소리 크기(가장 큰 값, 평균) ' + JSON.stringify(lv)); say(!p.errs.length, '오류 ' + p.errs);
await b.close(); console.log(bad ? `문제 ${bad}개` : '모두 통과'); process.exitCode = bad ? 1 : 0;

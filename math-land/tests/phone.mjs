// 휴대전화 검사 — 숫자를 적는 모든 문제에서 답칸·숫자판·확인이 밀지 않아도 보이는지 봄.  사용: node tests/phone.mjs [주소] [화면 저장 폴더]
import { createRequire } from 'node:module';
import { UNITS, makeProblem, publicProblem } from '../src/bank/index.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8799', dir = process.argv[3], b = await chromium.launch(); let bad = 0;
// 주제·종류마다 여러 번 만들어 가장 긴 문제를 고름
const L = [];
for (const u of UNITS) for (const t of u.topics) for (const k of ['basic', 'hard']) { let big = null; for (let i = 0; i < 15; i++) { const p = publicProblem(makeProblem(t.id, k)); if (/num|frac/.test(p.input.type) && (!big || p.text.length > big.text.length)) big = p; } if (big) L.push(big); }
const BUG = []; for (const u of UNITS) for (const t of u.topics) { let big = null; for (let i = 0; i < 15; i++) { const p = publicProblem(makeProblem(t.id, 'bug')), n = JSON.stringify([p.text, p.input]).length; if (!big || n > big.n) big = { n, p }; } BUG.push(big.p); }
const open = async (w, h, path) => { const c = await b.newContext({ viewport: { width: w, height: h }, locale: 'ko-KR' }), p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => { bad++; console.log('실패 ' + e.message); }); return p.addInitScript(() => {
  const W = WebSocket; window.WebSocket = class extends W { set onmessage(f) { window.__put = q => { const m = JSON.parse(window.__last); m.me.problem = q; m.me.aim = { cell: 0, kind: q.kind }; f({ data: JSON.stringify(m) }); }; super.onmessage = e => { if (window.__hold && e.data !== 'pong') return; if (e.data[0] === '{' && JSON.parse(e.data).t === 'state') window.__last = e.data; f(e); }; } };
}).then(() => p.goto(base + path)).then(() => p); };
const T = await open(1366, 768, '/teacher'); await T.locator('#u-c1').check(); await T.locator('#teams button', { hasText: /^2$/ }).click(); await T.locator('#open').click(); await T.waitForFunction(() => /^\d{6}$/.test(document.querySelector('#code').textContent)); const room = await T.locator('#code').textContent();
const V = [[390, 844, ''], [390, 664, ''], [360, 640, '&lang=en'], [320, 568, ''], [844, 390, ''], [667, 375, '&lang=en'], [820, 1180, ''], [1180, 820, '']], P = [];
for (const [w, h, q] of V) P.push(await open(w, h, `/?room=${room}${q}`));
await Promise.all(P.map(async (p, i) => { await p.locator('#teams button').first().waitFor(); await p.locator('#name').fill(String(i + 1)); await p.locator('#teams button').nth(i % 2).click(); await p.locator('#enter').click(); await p.locator('.guide').waitFor(); await p.getByText(/건너뛰기|Skip/).click(); }));
await T.getByText(`학생 ${V.length}명`).waitFor(); await T.locator('#acts').getByText('시작').click();
await Promise.all(P.map(async (p, i) => {
  await p.waitForFunction(() => window.__last && JSON.parse(window.__last).phase === 'play'); const [w, h, q] = V[i];
  const r = await p.evaluate(async L => {
    window.__hold = true; const out = [];
    for (const x of L) {
      window.__put(x); await new Promise(ok => requestAnimationFrame(ok)); const P = document.querySelector('#panel'), box = P.getBoundingClientRect(), R = s => P.querySelector(s).getBoundingClientRect(), H = Math.min(box.bottom, innerHeight) + 1;
      const key = [R('.slot').top >= box.top - 1, R('.pad').bottom <= H, R('.acts').bottom <= H].every(Boolean), wide = P.scrollWidth - P.clientWidth, m = document.querySelector('#map'), g = m.firstElementChild;
      out.push({ id: x.topic + '-' + x.kind, key, wide, hide: Math.round(R('.q').bottom - R('.keys').top), map: m.clientHeight, over: Math.round(g.getBoundingClientRect().height - m.clientHeight) });
    } return out;
  }, L);
  const bar = await p.evaluate(() => { const t = document.querySelector('#time').getBoundingClientRect(), b = document.querySelector('.bar').getBoundingClientRect(); return Math.round(t.right - b.right); }); if (bar > 0) { bad++; console.log('실패 ' + w + ' 위쪽 시간이 잘림 ' + bar); }
  const no = r.filter(x => !x.key || x.wide > 1), hid = r.filter(x => x.hide > 1).sort((a, b) => b.hide - a.hide), phone = Math.min(w, h) <= 520; if (phone && no.length) bad++;
  console.log(`${phone && no.length ? '실패' : '통과'} ${w}×${h} ${q ? '영어' : ''} 숫자판 안 보임 ${no.length}/${r.length} · 문제 글이 가려져 밀어야 함 ${hid.length} (가장 많이 ${hid[0] ? hid[0].id + ' ' + hid[0].hide : 0}px) · 지도 높이 가장 작을 때 ${Math.min(...r.map(x => x.map))}, 지도 넘침 ${Math.max(...r.map(x => x.over))}` + (no.length ? ' ' + no.slice(0, 3).map(x => x.id) : ''));
  // 수상한 풀이: 줄을 고르고, 까닭이 확인과 함께 보이는지. 고른 줄을 누르면 다시 고르기
  const z = await p.evaluate(async B => {
    const out = [], P = document.querySelector('#panel'), wait = () => new Promise(ok => requestAnimationFrame(ok)), see = s => Array.from(P.querySelectorAll(s)).filter(e => e.offsetHeight), H = e => e.getBoundingClientRect();
    for (const x of B) {
      window.__put(x); await wait(); const box = H(P), over = P.scrollHeight - P.clientHeight, first = see('[data-g=line]').length, early = see('[data-g=reason]').length; see('[data-g=line]')[1].click(); await wait();
      const low = H(P.querySelector('.acts')).top, r = see('[data-g=reason]').map(H), ok = r.length === x.input.reasons.length && r[0].top >= box.top - 1 && r[r.length - 1].bottom <= low + 1, second = P.scrollHeight - P.clientHeight, left = see('[data-g=line]').length, wide = P.scrollWidth - P.clientWidth;
      if (left === 1) { see('[data-g=line]')[0].click(); await wait(); } out.push({ id: x.topic, over, second, ok, wide, flow: left === 1 ? !early && see('[data-g=line]').length === first : early > 0 && left === first });
    } return out;
  }, BUG);
  const max = k => Math.max(...z.map(x => x[k])), lost = z.filter(x => !x.ok), broke = z.filter(x => !x.flow || x.wide > 1); if ((phone && lost.length) || broke.length) bad++;
  console.log(`${(phone && lost.length) || broke.length ? '실패' : '통과'} ${w}×${h} 수상한 풀이: 까닭이 다 안 보임 ${lost.length}/${z.length}, 순서 이상 ${broke.length} · 밀어야 하는 문제 줄 고르기 ${z.filter(x => x.over > 1).length}(최대 ${max('over')}px), 까닭 고르기 ${z.filter(x => x.second > 1).length}(최대 ${max('second')}px)`);
  if (dir) { const x = BUG.find(y => y.topic === 'g426b') || BUG[0]; await p.evaluate(x => window.__put(x), x); await p.waitForTimeout(150); await p.screenshot({ path: `${dir}/폰-${w}x${h}-bug1.png` }); await p.locator('[data-g=line]').nth(2).click(); await p.waitForTimeout(100); await p.screenshot({ path: `${dir}/폰-${w}x${h}-bug2.png` }); }
  if (dir) for (const id of ['g415a-basic', 'c1u1-basic', 'g412a-hard']) { const x = L.find(y => y.topic + '-' + y.kind === id); if (x) { await p.evaluate(x => window.__put(x), x); await p.waitForTimeout(150); await p.screenshot({ path: `${dir}/폰-${w}x${h}-${id}.png` }); } }
}));
await b.close(); console.log(bad ? '휴대전화 검사 실패 ' + bad : '휴대전화 검사 통과'); process.exit(bad ? 1 : 0);

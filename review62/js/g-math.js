/* 수학 6단원 게임 — 문제의 수는 할 때마다 새로 정해짐 */
(function (G) {
const { define, ri, pick, shuf, some, h, wait, sfx, J, N } = G.CORE, W = G.W, { T, blocks, topv, front, svg, tx } = G.FIG;
const gcd = (a, b) => b ? gcd(b, a % b) : a, f = (a, b) => `{${a}/${b}}`, F = (a, b) => T(f(a, b)), r1 = x => +x.toFixed(4);
const mix = (a, b) => { const g = gcd(a, b); a /= g; b /= g; return b === 1 ? `${a}` : a > b ? `${T(f(a, b))} (= ${T(`{${Math.floor(a / b)} ${a % b}/${b}}`)})` : T(f(a, b)); };

/* 1. 분수의 나눗셈: 물약 공방 */
const COLS = ['#ff6b81', '#4da3ff', '#3ecf8e', '#a78bfa', '#ffb020'];
function pour(n, m, d, col) { // n/d 를 m/d 씩 병에 담기
  return (box, done) => {
    let left = n, got = 0; const need = n / m;
    const el = h(`<div class="pour"><div class="tank"></div><div class="shelf"></div><div class="irow"><button class="big" data-p>한 병 담기 (${T(f(m, d))} L)</button><button class="sm" data-e>다 담았어요</button></div></div>`); box.append(el);
    const draw = () => { el.querySelector('.tank').innerHTML = `<div class="jar" style="--c:${col}">${Array.from({ length: d }, (_, i) => `<i class="${d - i <= left ? 'on' : ''}"></i>`).join('')}</div><p>통에 남은 양<br><b>${left ? T(f(left, d)) + ' L' : '0 L'}</b><br><small>눈금 한 칸은 ${T(f(1, d))} L</small></p>`; el.querySelector('.shelf').innerHTML = Array.from({ length: got }, () => `<svg viewBox="0 0 40 56" class="bt"><path d="M15 4h10v13l9 14a16 16 0 1 1-28 0l9-14z" fill="${col}" stroke="#2c3a63" stroke-width="2.5"/><rect x="13" y="1" width="14" height="7" rx="2" fill="#b98352"/><circle cx="15" cy="37" r="3" fill="#fff" opacity=".7"/></svg>`).join('') || '<span>담은 병이 여기에 놓입니다.</span>'; };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.p !== undefined) { if (left < m) { done.no('통에 남은 물약이 모자랍니다. 더 담을 수 없어요.'); return; } left -= m; got++; sfx('tap'); done.note(''); draw(); } else if (left) done.no(`아직 통에 물약이 남아 있어요. ${left >= m ? '한 병을 더 담을 수 있습니다.' : ''}`); else { el.querySelectorAll('button').forEach(x => x.disabled = true); done.ok(); } };
    draw(); const P = el.querySelector('[data-p]'), E = el.querySelector('[data-e]');
    return { solve: async () => { while (got < need) { P.click(); await wait(300); } E.click(); }, fail: async () => { if (!left) return false; E.click(); return true; } };
  };
}
define('m1', { name: '물약 공방', story: '물약을 분수만큼 정확히 나누어 담아야 주문을 마칠 수 있습니다.', how: ['통의 물약을 병에 똑같이 나누어 담으세요.', '분수 답은 분자 칸과 분모 칸에 나누어 씁니다. 답이 자연수이면 앞 칸에만 쓰세요.', '약분하지 않은 답도 크기가 같으면 정답입니다.'], end: '물약 주문 완료!',
  rounds() {
    const R = [], C = shuf(COLS);
    const d1 = pick([7, 8, 9, 10]), m1 = pick(d1 > 8 ? [2, 3] : [2]), k1 = Math.floor((d1 - 1) / m1), n1 = m1 * k1;
    R.push({ tag: '주문 1 · 분모가 같을 때', q: `물약 ${F(n1, d1)} L를 ${F(m1, d1)} L씩 담으면 몇 병일까요? 직접 담아 보세요.`, why: `${F(n1, d1)} ÷ ${F(m1, d1)} = ${n1} ÷ ${m1} = <b>${k1}</b>. 분모가 같으면 분자끼리 나눕니다.`, review: '분모가 같은 나눗셈', mount: pour(n1, m1, d1, C[0]) });
    const [a, b, c] = pick([[2, 3, 2], [3, 4, 2], [1, 2, 4], [3, 5, 2], [1, 3, 3]]), D = b * c; // a/b ÷ x/D
    const x = pick([1, 2, 3].filter(v => (a * c) % v === 0 && v < a * c)), k = a * c / x;
    R.push({ tag: '주문 2 · 분모가 다를 때', q: `물약 ${F(a, b)} L를 ${F(x, D)} L씩 담으려고 합니다. 통의 눈금은 ${F(1, D)} L입니다. 몇 병이 될까요?`, why: `${F(a, b)} = ${F(a * c, D)}이므로 ${F(a * c, D)} ÷ ${F(x, D)} = ${a * c} ÷ ${x} = <b>${k}</b>. 먼저 통분합니다.`, review: '분모가 다른 나눗셈', mount: pour(a * c, x, D, C[1]) });
    const fq = (tag, A, B, qa, qb, hint, sent) => { const n = A[0] * B[1], d = A[1] * B[0]; R.push({ tag, q: sent || `${T(qa)} ÷ ${T(qb)}의 몫을 구하세요.`, hint, why: `${T(qa)} ÷ ${T(qb)} = ${T(A[1] === 1 ? `${A[0]}` : f(A[0], A[1]))} × ${F(B[1], B[0])} = <b>${mix(n, d)}</b>`, review: tag, mount: W.num([n, d], { frac: 1, eq: `${T(qa)} ÷ ${T(qb)} =` }) }); };
    const pf = ds => { for (;;) { const d = pick(ds), n = ri(1, d - 1); if (gcd(n, d) === 1) return [n, d]; } };
    { let A, B; do { A = pf([3, 4, 5, 7]); B = pf([3, 4, 5]); } while (A[1] === B[1]); fq('주문 3 · 곱셈으로 바꾸기', A, B, f(...A), f(...B), '나누는 분수의 분모와 분자를 바꾸어 곱하세요.'); }
    { const B = pf([3, 4, 5]), n = B[0] * ri(2, 4); fq('주문 4 · 자연수 ÷ 분수', [n, 1], B, `${n}`, f(...B), '자연수도 나누는 분수의 분모와 분자를 바꾸어 곱하면 됩니다.'); }
    { const B = pf([3, 4, 5]), w = ri(1, 2), P = pf([2, 3, 4]); fq('주문 5 · 대분수', [w * P[1] + P[0], P[1]], B, `{${w} ${P[0]}/${P[1]}}`, f(...B), '대분수를 먼저 가분수로 바꾸세요.'); }
    { const B = pick([[2, 3], [3, 4], [3, 5], [2, 5]]), k = ri(3, 6), n = B[0] * k; const A = [n, B[1]]; const w = Math.floor(n / B[1]), rr = n % B[1]; const q = rr ? (w ? `{${w} ${rr}/${B[1]}}` : f(rr, B[1])) : `${w}`; fq('주문 6 · 이야기 문제', A, B, q, f(...B), '전체 양을 한 병의 양으로 나누세요.', `꿀 ${T(q)} kg을 한 병에 ${F(...B)} kg씩 담으면 몇 병이 될까요?`); }
    { const B = pick([[1, 2], [2, 3], [3, 4]]), n = ri(4, 9); R.push({ tag: '주문 7 · 어림하기', q: `계산하지 않고 생각해 보세요. ${n} ÷ ${F(...B)}의 몫은 ${J(`${n}`, '과', '와')} 비교하면 어떨까요?`, hint: '작은 병에 담으면 병의 수가 어떻게 될지 떠올려 보세요.', why: `나누는 수가 1보다 작으므로 몫은 ${n}보다 <b>큽니다</b>.`, review: '몫 어림하기', mount: W.choice([`${n}보다 크다`, `${n}과 같다`, `${n}보다 작다`], { keep: 1 }) }); }
    return R;
  } });

/* 2. 공간과 입체: 쌓기나무 건축가 */
const top0 = p => p.map(r => r.map(v => v ? 1 : 0)), fcols = p => p[0].map((_, c) => Math.max(...p.map(r => r[c]))), side = p => p.map(r => Math.max(...r)).reverse(); // 오른쪽 옆: 앞→뒤 차례(왼쪽이 앞)
const sum = p => p.flat().reduce((a, b) => a + b, 0), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function plan(n) { for (;;) { const p = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => pick([0, 0, 1, 1, 2, 3]))), cells = p.flat().filter(v => v).length; if (cells < n || cells > n + 1 || Math.max(...p.flat()) < 2) continue; const seen = new Set(), S = []; const s = p.flat().findIndex(v => v); S.push(s); while (S.length) { const k = S.pop(); if (seen.has(k)) continue; const r = Math.floor(k / 3), c = k % 3; if (!p[r][c]) continue; seen.add(k); if (r) S.push(k - 3); if (r < 2) S.push(k + 3); if (c) S.push(k - 1); if (c < 2) S.push(k + 1); } if (seen.size === cells) return p; } }
const build = (goal, check) => (box, done) => {
  const p = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; let dir = 1;
  const el = h(`<div class="bld"><div class="iso"></div><div class="pl"><div class="grid9">${p.flat().map((_, i) => `<button data-i="${i}" aria-label="${Math.floor(i / 3) + 1}째 줄 ${i % 3 + 1}째 칸">0</button>`).join('')}</div><small>↓ 앞</small><div class="seg"><button data-d="1" class="on">쌓기 +1</button><button data-d="-1">빼기 −1</button></div><button class="big" data-ok>완성!</button></div></div>`); box.append(el);
  const add = (r, c, k) => { const v = p[r][c] + k; if (v < 0 || v > 3) { done.note(v > 3 ? '3층까지만 쌓을 수 있습니다.' : ''); return; } p[r][c] = v; sfx('tap'); draw(); };
  const draw = () => { el.querySelector('.iso').innerHTML = blocks(p, { floor: 1, u: 38 }) + `<p>쌓은 쌓기나무 <b>${sum(p)}</b>개</p>`; el.querySelectorAll('.grid9 button').forEach((b, i) => { const v = p[Math.floor(i / 3)][i % 3]; b.textContent = v; b.className = 'v' + v; }); };
  el.onclick = e => { const b = e.target.closest('button'), g = e.target.closest('polygon'); if (g) { add(+g.dataset.r, +g.dataset.c, dir); return; } if (!b) return; if (b.dataset.i) add(Math.floor(b.dataset.i / 3), b.dataset.i % 3, dir); else if (b.dataset.d) { dir = +b.dataset.d; el.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); } else { const m = check(p); if (m === true) { el.querySelectorAll('button').forEach(x => x.disabled = true); done.ok(); } else done.no(m); } };
  draw(); return { solve: async () => { for (let i = 0; i < 9; i++) { const r = Math.floor(i / 3), c = i % 3; while (p[r][c] !== goal[r][c]) { add(r, c, p[r][c] < goal[r][c] ? 1 : -1); await wait(120); } } el.querySelector('[data-ok]').click(); }, fail: async () => { if (check(p) === true) return false; el.querySelector('[data-ok]').click(); return true; } };
};
const views = (p, k) => `<div class="views">${k.includes('t') ? `<figure>${topv(top0(p), { hide: 1, u: 24 })}<figcaption>위</figcaption></figure>` : ''}${k.includes('n') ? `<figure>${topv(p, { u: 30 })}<figcaption>위에서 본 모양과 개수</figcaption></figure>` : ''}${k.includes('f') ? `<figure>${front(fcols(p), { u: 24 })}<figcaption>앞</figcaption></figure>` : ''}${k.includes('s') ? `<figure>${front(side(p), { u: 24, c: '#ffb3c0' })}<figcaption>오른쪽 옆</figcaption></figure>` : ''}</div>`;
const trimP = p => { const R = p.filter(r => r.some(v => v)), cs = [0, 1, 2].filter(c => R.some(r => r[c])); return R.map(r => cs.map(c => r[c])); };
define('m2', { name: '쌓기나무 건축가', story: '설계도만 보고 건물을 쌓아야 합니다. 보이지 않는 곳까지 생각하세요.', how: ['칸을 누르면 쌓기나무가 한 개 쌓입니다. 왼쪽 그림의 바닥을 눌러도 됩니다.', '옆에서 본 모양은 오른쪽에서 본 모양입니다.', '설계도에 맞는 모양이 여러 가지이면 어느 것이든 정답입니다.'], end: '건물 완성!',
  rounds() {
    const R = [], num1 = (p, t) => R.push({ tag: t, q: `설계도의 수만큼 쌓으세요.${views(p, 'n')}`, why: `각 칸의 수를 모두 더하면 쌓기나무는 <b>${sum(p)}개</b>입니다.`, review: '수로 나타낸 설계도', mount: build(p, x => same(x, p) || (same(top0(x), top0(p)) ? '바닥 모양은 맞습니다. 칸마다 층수를 확인하세요.' : '위에서 본 모양(바닥 칸)이 다릅니다.')) });
    num1(plan(4), '설계도 1');
    const chk = p => x => !same(top0(x), top0(p)) ? '위에서 본 모양이 다릅니다. 1층부터 맞추세요.' : !same(fcols(x), fcols(p)) ? `앞에서 본 모양이 다릅니다. 지금은 왼쪽부터 ${fcols(x).join('층, ')}층으로 보입니다.` : !same(side(x), side(p)) ? '옆에서 본 모양이 다릅니다. 가로줄마다 가장 높은 층수를 확인하세요.' : true;
    const three = (n, t) => { const p = plan(n); R.push({ tag: t, q: `위, 앞, 옆에서 본 모양이 모두 같도록 쌓으세요.${views(p, 'tfs')}`, why: '앞은 세로줄마다, 옆은 가로줄마다 가장 높은 층수만큼 보입니다. 같은 설계도로 여러 모양을 만들 수도 있습니다.', review: '위, 앞, 옆에서 본 모양', mount: build(p, chk(p)) }); };
    three(4, '설계도 2'); three(5, '설계도 3');
    const cnt = t => { const p = trimP(plan(pick([4, 5]))); R.push({ tag: t, q: '위에서 본 모양의 수를 보고 쌓기나무가 모두 몇 개인지 구하세요.', hint: '칸마다 쓰인 수를 모두 더하세요.', why: `${p.flat().filter(v => v).join(' + ')} = <b>${sum(p)}개</b>`, review: '쌓기나무의 개수', mount: W.num(sum(p), { unit: '개', pre: `<div class="views">${blocks(p, { u: 28 })}${topv(p, { u: 34 })}</div>` }) }); };
    cnt('개수 세기');
    { const p = trimP(plan(5)), g = fcols(p), al = [[...g].reverse(), g.map(v => v % 3 + 1), g.map((v, i) => p.reduce((a, r) => a + r[i], 0) > 3 ? 3 : p.reduce((a, r) => a + r[i], 0)), g.map((v, i) => i ? v : v % 3 + 1), g.map((v, i) => i === g.length - 1 ? v % 3 + 1 : v)], op = [g]; al.forEach(a => { if (op.length < 4 && !op.some(o => same(o, a))) op.push(a); });
      R.push({ tag: '사진 찾기', q: `이 건물을 앞에서 찍은 사진은 어느 것일까요?<div class="views">${topv(p, { u: 34 })}</div>`, hint: '앞에서 보면 세로줄마다 가장 높은 층만 보입니다.', why: `세로줄마다 가장 큰 수를 찾으면 왼쪽부터 <b>${g.join('층, ')}층</b>입니다.`, review: '앞에서 본 모양', mount: W.choice(op.map(o => front(o, { u: 26 })), { raw: 1, cls: 'pics' }) }); }
    { const p = trimP(plan(5)), n2 = p.flat().filter(v => v >= 2).length; R.push({ tag: '층별로 보기', q: '2층에 놓인 쌓기나무는 몇 개일까요?', hint: '2 이상인 칸이 몇 개인지 세어 보세요.', why: `2층에 쌓기나무가 있는 칸은 수가 2 이상인 칸입니다. 모두 <b>${n2}개</b>입니다.`, review: '층별로 나타낸 모양', mount: W.num(n2, { unit: '개', pre: `<div class="views">${topv(p, { u: 34 })}</div>` }) }); }
    return R;
  } });

/* 3. 소수의 나눗셈: 로켓 연료 */
const shift = (s, k) => { let [a, b = ''] = String(s).split('.'); b = b.padEnd(k, '0'); const n = a + b.slice(0, k), r = b.slice(k); return (n.replace(/^0+(?=\d)/, '') || '0') + (r ? '.' + r : ''); };
const fuel = (a, b, ans, unit) => (box, done) => {
  const need = (String(b).split('.')[1] || '').length; let k = 0, step = 1; const el = h(`<div class="fuel"><div class="eqn"></div><div class="irow"><button class="sm" data-k="-1">← 소수점 왼쪽으로</button><button class="sm" data-k="1">소수점 오른쪽으로 →</button><button class="big" data-ok>이 식으로 계산하기</button></div><div class="nx"></div></div>`); box.append(el); let sub = null;
  const draw = () => { el.querySelector('.eqn').innerHTML = `<div><small>처음 식</small>${a} ÷ ${b}</div><div class="to"><small>${k ? `두 수에 똑같이 ${10 ** k}을 곱한 식` : '아직 옮기지 않음'}</small><b>${shift(a, k)} ÷ ${shift(b, k)}</b></div>`; };
  el.onclick = e => { const x = e.target.closest('.irow button'); if (!x || step > 1) return; if (x.dataset.k) { const n = k + +x.dataset.k; if (n < 0 || n > 3) return; k = n; sfx('tap'); draw(); return; } if (k !== need) { done.no(k < need ? '나누는 수가 아직 소수입니다. 소수점을 더 옮기세요.' : `몫은 같지만 너무 많이 옮겼습니다. 나누는 수가 처음 자연수가 되는 곳까지만 옮기세요.`); return; } step = 2; done.note('나누는 수가 자연수가 되었습니다. 이제 몫을 구하세요.'); el.querySelector('.irow').remove(); sub = W.num(ans, { unit, eq: `${shift(a, k)} ÷ ${shift(b, k)} =`, hint: () => '세로로 계산해 보세요. 몫의 소수점 자리도 확인하세요.' })(el.querySelector('.nx'), done); };
  draw(); return { solve: async () => { while (step < 2) { if (k !== need) el.querySelector(`[data-k="${k < need ? 1 : -1}"]`).click(); else el.querySelector('[data-ok]').click(); await wait(250); } await sub.solve(); }, fail: async () => { if (step > 1) return sub.fail(); if (k === need) return false; el.querySelector('[data-ok]').click(); return true; } };
};
const roc = `<svg class="roc" viewBox="0 0 60 90" aria-hidden="true"><path d="M30 4c14 12 16 34 12 56H18C14 38 16 16 30 4z" fill="#fff" stroke="#2c3a63" stroke-width="3"/><circle cx="30" cy="32" r="7" fill="#4da3ff" stroke="#2c3a63" stroke-width="3"/><path d="M18 46L6 64l12-3M42 46l12 18-12-3" fill="#ff6b81" stroke="#2c3a63" stroke-width="3"/><path d="M23 64q7 24 14 0z" fill="#ffb020"/></svg>`;
define('m3', { name: '로켓 연료를 채워라', story: '연료 식을 바르게 계산할 때마다 로켓이 다음 행성으로 날아갑니다.', how: ['먼저 소수점을 똑같이 옮겨 나누는 수를 자연수로 만드세요.', '그다음 몫을 구해 숫자판에 쓰세요.', '종이에 세로로 계산하면 더 정확합니다.'], end: '우주 정거장 도착!',
  rounds() {
    const R = [], P = ['달', '화성', '목성', '토성', '천왕성', '해왕성'], q = s => `<div class="rq">${roc}<div>${s}</div></div>`;
    const mk = (i, t, a, b, ans, s, u) => R.push({ tag: `${P[i]}까지 · ${t}`, q: q(s || `연료 식 <b>${a} ÷ ${b}</b>${J(`${b}`, '을', '를').slice(`${b}`.length)} 계산하세요.`), why: `두 수의 소수점을 똑같이 옮기면 ${shift(a, (String(b).split('.')[1] || '').length)} ÷ ${shift(b, (String(b).split('.')[1] || '').length)} = <b>${ans}${u || ''}</b>`, review: t, mount: fuel(a, b, ans, u) });
    { const b = ri(2, 9), k = ri(3, 12); mk(0, '한 자리 소수', r1(b * k / 10).toFixed(1), (b / 10).toFixed(1), k); }
    { let b; do b = ri(12, 45); while (b % 10 === 0); const k = ri(3, 9); mk(1, '두 자리 소수', (b * k / 100).toFixed(2), (b / 100).toFixed(2), k); }
    { const b = ri(12, 25), k = pick([12, 14, 15, 16, 18, 21, 24, 25]); const bb = b % 10 ? b : b + 1; mk(2, '자릿수가 다른 소수', (bb * k / 100).toFixed(2).replace(/0$/, ''), (bb / 10).toFixed(1), k / 10); }
    { const [a, b] = pick([[9, 1.5], [12, 0.8], [18, 4.5], [21, 3.5], [27, 5.4], [6, 0.24], [9, 2.25], [14, 1.75]]); mk(3, '자연수 ÷ 소수', a, b, r1(a / b)); }
    { let a, b; do { b = pick([3, 6, 7, 9]); a = ri(10, 40); } while (a % b === 0 || r1(a / b * 10) % 1 === 0); const v = Math.round(a / b * 10 + 1e-9) / 10; R.push({ tag: `${P[4]}까지 · 반올림`, q: q(`${a} ÷ ${b}의 몫을 반올림하여 <b>소수 첫째 자리</b>까지 나타내세요.`), hint: '소수 둘째 자리까지 구한 다음, 둘째 자리에서 반올림하세요.', why: `${a} ÷ ${b} = ${(Math.floor(a / b * 100) / 100).toFixed(2)}…이므로 소수 둘째 자리에서 반올림하면 <b>${v.toFixed(1)}</b>입니다.`, review: '반올림', mount: W.num(v, { eq: `${a} ÷ ${b} →` }) }); }
    { const b = ri(2, 5), k = ri(3, 8), r = ri(1, b * 10 - 1) / 10, a = (b * k + r).toFixed(1); R.push({ tag: `${P[5]}까지 · 남는 양`, q: q(`연료 ${a} L를 한 통에 ${b} L씩 담으면 ${k}통이 됩니다. <b>남는 연료</b>는 몇 L일까요?`), hint: `담은 양은 ${b} × ${k} = ${b * k} L입니다.`, why: `${a} - ${b * k} = <b>${r} L</b>. 남는 양의 소수점은 처음 수의 소수점 자리에 맞춥니다.`, review: '남는 양', mount: W.num(r, { unit: 'L' }) }); }
    return R;
  } });

/* 4. 비례식과 비례배분: 주스 카페 */
const FR = [['딸기즙', '#ff6b81'], ['포도즙', '#8b5cf6'], ['레몬즙', '#ffcf33'], ['키위즙', '#5cc96b'], ['오렌지즙', '#ff9a3d']];
const juice = (name, col, A, B, o = {}) => (box, done) => { // o.fix: 과일즙이 이미 들어 있음
  let a = o.fix ? A : 0, b = 0; const max = o.max || 40, el = h(`<div class="jc"><div class="cup"></div><div class="tap"><div class="jr"><b>${name}</b><span class="step"><button data-x="a" data-d="-1" ${o.fix ? 'disabled' : ''} aria-label="${name} 한 컵 빼기">−</button><output data-o="a"></output><button data-x="a" data-d="1" ${o.fix ? 'disabled' : ''} aria-label="${name} 한 컵 넣기">+</button></span></div><div class="jr"><b>물</b><span class="step"><button data-x="b" data-d="-1" aria-label="물 한 컵 빼기">−</button><output data-o="b"></output><button data-x="b" data-d="1" aria-label="물 한 컵 넣기">+</button></span></div><button class="big" data-ok>주스 내기</button></div></div>`); box.append(el);
  const draw = () => { const n = Math.max(a + b, 1), H = Math.min(100, 18 + (a + b) * 82 / Math.max(A + B, 1)); el.querySelector('.cup').innerHTML = `<div class="gl"><div style="height:${a + b ? H : 0}%"><i style="flex:${b};background:#bfe3ff"></i><i style="flex:${a};background:${col}"></i></div></div><p>모두 <b>${a + b}</b>컵</p>`; el.querySelector('[data-o="a"]').textContent = a + '컵'; el.querySelector('[data-o="b"]').textContent = b + '컵'; };
  const chg = (x, d) => { if (x === 'a') a = Math.min(max, Math.max(0, a + d)); else b = Math.min(max, Math.max(0, b + d)); sfx('tap'); draw(); };
  el.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.x) { chg(t.dataset.x, +t.dataset.d); return; } if (a === A && b === B) { el.querySelectorAll('button').forEach(x => x.disabled = true); done.ok(); } else done.no(!a || !b ? '과일즙과 물을 모두 넣어야 합니다.' : a * B !== b * A ? `지금은 ${a} : ${b}입니다. 맛(비율)이 주문과 다릅니다.` : `비율은 맞지만 모두 ${a + b}컵입니다. 주문한 양은 ${A + B}컵입니다.`); };
  draw(); return { solve: async () => { while (a !== A) { chg('a', a < A ? 1 : -1); await wait(60); } while (b !== B) { chg('b', b < B ? 1 : -1); await wait(60); } el.querySelector('[data-ok]').click(); }, fail: async () => { if (a === A && b === B) return false; el.querySelector('[data-ok]').click(); return true; } };
};
define('m4', { name: '다람 주스 카페', story: '손님마다 원하는 비가 다릅니다. 맛과 양을 모두 맞춘 주스를 내세요.', how: ['+ 단추로 과일즙과 물을 한 컵씩 넣으세요.', '비율과 전체 양이 모두 맞아야 주문을 마칠 수 있습니다.', '비례식은 외항의 곱과 내항의 곱이 같음을 이용하세요.'], end: '오늘 장사 끝!',
  rounds() {
    const R = [], fr = some(FR, 4), rat = some([[2, 3], [3, 5], [1, 4], [3, 2], [2, 5], [3, 4], [1, 3]], 4);
    { const [x, y] = rat[0], k = ri(2, 4), n = fr[0]; R.push({ tag: '손님 1 · 비례식', q: `“${n[0]}과 물을 <b>${x} : ${y}</b>로 섞어 주세요. ${n[0]}은 벌써 ${x * k}컵 넣었어요!”`, hint: `${x} : ${y} = ${x * k} : □`, why: `${x} : ${y} = ${x * k} : <b>${y * k}</b>. ${n[0]}이 ${k}배가 되었으므로 물도 ${k}배로 넣습니다.`, review: '비례식', mount: juice(n[0], n[1], x * k, y * k, { fix: 1 }) }); }
    { const [x, y] = rat[1], k = ri(2, 3), n = fr[1], t = (x + y) * k; R.push({ tag: '손님 2 · 비례배분', q: `“${n[0]}과 물을 <b>${x} : ${y}</b>로 섞어 모두 <b>${t}컵</b>을 만들어 주세요.”`, hint: `전체를 ${x} + ${y} = ${x + y}로 나눈 것 가운데 ${n[0]}은 ${x}만큼입니다.`, why: `${n[0]}은 ${t} × ${F(x, x + y)} = <b>${x * k}컵</b>, 물은 ${t} × ${F(y, x + y)} = <b>${y * k}컵</b>입니다.`, review: '비례배분', mount: juice(n[0], n[1], x * k, y * k) }); }
    { const [x, y] = pick([[2, 3], [3, 4], [4, 5], [3, 5], [5, 7]]), k = pick([4, 6, 7, 8]); R.push({ tag: '메뉴판 · 간단한 비', q: `과일즙과 물이 ${x * k}컵과 ${y * k}컵입니다. 가장 간단한 자연수의 비는 무엇일까요?`, hint: '두 수의 최대공약수로 나누세요.', why: `${x * k} : ${y * k}의 두 수를 최대공약수 ${k}${bat(k)} 나누면 <b>${x} : ${y}</b>입니다.`, review: '가장 간단한 비', mount: W.choice([`${x} : ${y}`, `${y} : ${x}`, `${x + 1} : ${y + 1}`, `${x} : ${y + x}`]) }); }
    { const [a, b] = pick([[2, 3], [2, 5], [3, 4], [3, 5], [3, 7], [4, 5], [4, 7], [5, 3], [5, 7], [6, 5], [6, 7]]), k = ri(3, 6), at = pick([0, 1, 2, 3]), v = [a, b, a * k, b * k], s = v.map((z, i) => i === at ? '□' : z); R.push({ tag: '비례식 자물쇠', q: `□에 알맞은 수를 구하세요. <b>${s[0]} : ${s[1]} = ${s[2]} : ${s[3]}</b>`, hint: '바깥쪽 두 수의 곱과 안쪽 두 수의 곱이 같습니다.', why: `외항의 곱 ${a} × ${b * k} = ${a * b * k}, 내항의 곱 ${b} × ${a * k} = ${a * b * k}이므로 □는 <b>${v[at]}</b>입니다.`, review: '비례식의 성질', mount: W.num(v[at], { eq: '□ =' }) }); }
    { const [x, y] = rat[2], k = 3, n = fr[2], t = (x + y) * k; R.push({ tag: '손님 3 · 비례배분', q: `“${n[0]}과 물을 <b>${F(x, 10)} : ${F(y, 10)}</b>로 섞어 모두 <b>${t}컵</b>이요!”`, hint: `두 분수에 10을 곱하면 ${x} : ${y}입니다.`, why: `${F(x, 10)} : ${F(y, 10)} = ${x} : ${y}이므로 <b>${x * k}컵과 ${y * k}컵</b>입니다.`, review: '비례배분', mount: juice(n[0], n[1], x * k, y * k) }); }
    { const [x, y] = pick([[3, 2], [5, 3], [4, 3], [2, 7]]), k = pick([1000, 2000, 3000]); R.push({ tag: '수익 나누기', q: `하루 수익 ${N((x + y) * k)}원을 두 사람이 일한 시간의 비 <b>${x} : ${y}</b>로 나눕니다. 앞사람은 얼마를 받을까요?`, hint: `앞사람은 전체의 ${F(x, x + y)}입니다.`, why: `${N((x + y) * k)} × ${F(x, x + y)} = <b>${N(x * k)}원</b>`, review: '비례배분', mount: W.num(x * k, { unit: '원' }) }); }
    return R;
  } });
function bat(n) { return /[036]$/.test(String(n)) ? '으로' : '로'; }

/* 5. 원의 둘레와 넓이: 굴려라 바퀴 */
const roll = (d, pi, turns) => (box, done) => { // 도착점 깃발을 놓고 바퀴를 굴려 확인
  const L = r1(d * pi * turns), max = Math.ceil(L * 1.4 / 10) * 10, r = Math.max(14, d * pi / max * 440 / Math.PI / 2), X = v => 100 + v / max * 440; const el = h(`<div class="roll"><div class="road"></div><div class="nx"></div></div>`); box.append(el); let flag = null;
  const road = (x = 0) => { const cx = X(x), cy = 140 - r, a = x / (d * pi) * 360; let t = ''; for (let v = 0; v <= max; v += max / 5) t += `<line x1="${X(v)}" x2="${X(v)}" y1="140" y2="148" stroke="#2c3a63" stroke-width="2"/>` + tx(X(v), 164, r1(v), { s: 13 }); el.querySelector('.road').innerHTML = svg(600, 172, `<line x1="30" x2="580" y1="140" y2="140" stroke="#2c3a63" stroke-width="3"/>${t}${flag !== null ? `<g transform="translate(${X(Math.min(flag, max))} 140)"><path d="M0 0V-62" stroke="#2c3a63" stroke-width="3"/><path d="M0-62l26 9-26 9z" fill="#ff6b81"/></g>` : ''}<g transform="translate(${cx} ${cy}) rotate(${a})"><circle r="${r}" fill="#fff" stroke="#2c3a63" stroke-width="5"/><path d="M0 ${-r}V${r}M${-r} 0H${r}" stroke="#9aa6c4" stroke-width="2"/><circle cy="${r}" r="4.5" fill="#ff6b81"/></g>${tx(cx, cy - r - 8 < 12 ? 12 : cy - r - 8, `지름 ${d} cm`, { s: 13, w: 700 })}`); };
  road(); let busy = false; const w = { note: done.note, ok: async () => { flag = L; await run(); done.ok(); }, no: async m => { done.no(m); } };
  const run = async () => { busy = true; const N = 24; for (let i = 0; i <= N; i++) { road(L * i / N); await wait(38); } busy = false; };
  const c = W.num(L, { unit: 'cm', hint: x => { flag = Math.max(0, x); road(0); return x > L ? '깃발이 너무 멀리 있습니다. 바퀴가 그곳까지 가지 못합니다.' : '깃발이 너무 가깝습니다. 바퀴가 더 굴러갑니다.'; } })(el.querySelector('.nx'), w);
  return { solve: c.solve, fail: c.fail };
};
const circ = (r, t) => svg(150, 150, `<circle cx="75" cy="75" r="62" fill="#ffe7b0" stroke="#2c3a63" stroke-width="3"/><circle cx="75" cy="75" r="3.5" fill="#2c3a63"/><line x1="${t ? 13 : 75}" x2="137" y1="75" y2="75" stroke="#ff6b81" stroke-width="3"/>` + tx(t ? 75 : 106, 67, `${r} cm`, { s: 15, w: 700 }));
define('m5', { name: '굴려라, 다람 바퀴', story: '바퀴가 멈출 곳에 깃발을 정확히 꽂아 보세요.', how: ['바퀴가 한 바퀴 구르면 원주만큼 나아갑니다.', '답을 쓰면 그 자리에 깃발이 꽂힙니다. 바퀴가 도착하면 성공입니다.', '문제마다 원주율이 다르니 꼭 확인하세요.'], end: '결승선 통과!',
  rounds() {
    const R = [], pi = () => pick([3, 3.1, 3.14]);
    { const d = pick([10, 20, 30, 40]), p = pi(); R.push({ tag: '1구간 · 원주', q: `지름이 ${d} cm인 바퀴가 <b>한 바퀴</b> 굴러갑니다. 몇 cm 나아갈까요? (원주율: ${p})`, why: `(원주) = (지름) × (원주율) = ${d} × ${p} = <b>${r1(d * p)} cm</b>`, review: '원주', mount: roll(d, p, 1) }); }
    { const d = pick([10, 20, 30, 50]), p = pick([3, 3.1]), n = ri(2, 5); R.push({ tag: '2구간 · 여러 바퀴', q: `지름이 ${d} cm인 바퀴가 <b>${n}바퀴</b> 굴러갑니다. 몇 cm 나아갈까요? (원주율: ${p})`, why: `${d} × ${p} × ${n} = <b>${r1(d * p * n)} cm</b>`, review: '굴러간 거리', mount: roll(d, p, n) }); }
    { const d = ri(3, 15), p = pick([3, 3.1, 3.14]); R.push({ tag: '3구간 · 지름', q: `원주가 ${r1(d * p)} cm인 바퀴입니다. 지름은 몇 cm일까요? (원주율: ${p})`, hint: '원주를 원주율로 나누세요.', why: `(지름) = ${r1(d * p)} ÷ ${p} = <b>${d} cm</b>`, review: '지름', mount: W.num(d, { unit: 'cm' }) }); }
    { const r = ri(3, 10), p = pick([3, 3.1]); R.push({ tag: '4구간 · 피자 넓이', q: `반지름이 ${r} cm인 피자의 넓이는 몇 cm²일까요? (원주율: ${p})`, hint: '반지름을 두 번 곱하고 원주율을 곱하세요.', why: `${r} × ${r} × ${p} = <b>${r1(r * r * p)} cm²</b>`, review: '원의 넓이', mount: W.num(r1(r * r * p), { unit: 'cm²', pre: circ(r) }) }); }
    { const r = pick([5, 6, 7, 8, 9, 10]), p = 3; R.push({ tag: '5구간 · 지름이 주어진 피자', q: `지름이 ${r * 2} cm인 피자의 넓이는 몇 cm²일까요? (원주율: ${p})`, hint: '먼저 지름을 2로 나누어 반지름을 구하세요.', why: `반지름은 ${r} cm이므로 ${r} × ${r} × ${p} = <b>${r * r * p} cm²</b>`, review: '원의 넓이', mount: W.num(r * r * p, { unit: 'cm²', pre: circ(r * 2, 1) }) }); }
    { const k = pick([2, 3]); R.push({ tag: '6구간 · 피자 고르기', q: `지름이 ${k}배인 큰 피자의 넓이는 작은 피자의 몇 배일까요?`, hint: '반지름을 두 번 곱한다는 점을 떠올리세요.', why: `반지름도 ${k}배이므로 넓이는 ${k} × ${k} = <b>${k * k}배</b>입니다.`, review: '지름과 넓이의 관계', mount: W.choice([`${k * k}배`, `${k}배`, `${k * 2 + (k === 2 ? 2 : 0)}배`, `${k * k * k}배`]) }); }
    return R;
  } });

/* 6. 원기둥, 원뿔, 구: 전개도 공장 */
const netW = (r, ht, p) => { const L = r1(2 * r * p), s = 460 / (L * 1.5); return W.slide({ min: Math.floor(L * .5), max: Math.ceil(L * 1.5), step: p === 3 ? 1 : .1, start: Math.floor(L * .5), name: '옆면의 가로', target: L, go: '말아서 붙이기', label: v => `가로 <b>${r1(v)} cm</b>`,
  draw: v => { const w = v * s, H = Math.min(80, ht * s), R = Math.max(9, Math.min(34, r * s)), y = 12 + 2 * R, x = (500 - w) / 2; return svg(500, y + H + 2 * R + 12, `<circle cx="250" cy="${y - R}" r="${R}" fill="#eaf2ff" stroke="#2c3a63" stroke-width="2"/><circle cx="250" cy="${y + H + R}" r="${R}" fill="#eaf2ff" stroke="#2c3a63" stroke-width="2"/><rect x="${x}" y="${y}" width="${w}" height="${H}" fill="#ffe7b0" stroke="#2c3a63" stroke-width="2"/>` + tx(250 + R + 8, y - R + 5, `반지름 ${r} cm`, { a: 'start', s: 13 }) + tx(250, y + H / 2 + 5, `${r1(v)} cm`, { s: 14, w: 700 })); },
  ok: v => Math.abs(v - L) < 1e-6 ? true : v < L ? '옆면이 짧아서 밑면을 다 감싸지 못합니다. 틈이 생겼어요.' : '옆면이 길어서 겹칩니다. 밑면의 둘레와 비교하세요.' }); };
const SPIN = { 직사각형: '<path d="M60 14V126" stroke="#ff6b81" stroke-width="3" stroke-dasharray="6 5"/><rect x="60" y="32" width="42" height="76" fill="#bfe3ff" stroke="#2c3a63" stroke-width="3"/>', 직각삼각형: '<path d="M60 14V126" stroke="#ff6b81" stroke-width="3" stroke-dasharray="6 5"/><path d="M60 30L106 108H60z" fill="#bfe3ff" stroke="#2c3a63" stroke-width="3"/>', 반원: '<path d="M60 14V126" stroke="#ff6b81" stroke-width="3" stroke-dasharray="6 5"/><path d="M60 28a42 42 0 0 1 0 84z" fill="#bfe3ff" stroke="#2c3a63" stroke-width="3"/>' };
define('m6', { name: '전개도 공장', story: '전개도를 정확히 잘라야 통조림통이 꼭 맞게 붙습니다.', how: ['막대를 움직여 옆면의 가로를 맞추세요.', '옆면의 가로는 밑면의 둘레와 같습니다.', '종이를 돌려 만든 입체도형과 도형의 특징도 찾아보세요.'], end: '공장 가동 성공!',
  rounds() {
    const R = [], S = Object.keys(SPIN), Z = { 직사각형: '원기둥', 직각삼각형: '원뿔', 반원: '구' };
    const net = (i, p) => { const r = p === 3 ? ri(2, 6) : pick([1, 2, 3, 5]), ht = ri(4, 9); R.push({ tag: `주문 ${i} · 전개도`, q: `밑면의 반지름이 ${r} cm인 원기둥의 전개도입니다. 옆면의 <b>가로</b>를 맞추세요. (원주율: ${p})`, why: `옆면의 가로는 밑면의 둘레와 같으므로 ${r} × 2 × ${p} = <b>${r1(r * 2 * p)} cm</b>입니다.`, review: '원기둥의 전개도', mount: netW(r, ht, p) }); };
    net(1, 3);
    const s = pick(S); R.push({ tag: '종이 돌리기', q: `${s} 모양 종이를 빨간 선을 기준으로 한 바퀴 돌리면 어떤 입체도형이 될까요?<div class="views">${svg(120, 140, SPIN[s])}</div>`, hint: '종이가 지나간 자리를 상상해 보세요.', why: `${J(s, '을', '를')} 돌리면 <b>${Z[s]}</b>${Z[s] === '구' ? '가' : '이'} 됩니다.`, review: '돌려서 만든 입체도형', mount: W.choice([Z[s], ...['원기둥', '원뿔', '구', '각기둥'].filter(x => x !== Z[s])]) });
    R.push({ tag: '컨베이어 분류', q: '설명에 알맞은 도형 칸으로 보내세요.', hint: '밑면의 수와 꼭짓점이 있는지를 떠올리세요.', why: '원기둥은 밑면이 2개, 원뿔은 밑면이 1개이고 꼭짓점이 있습니다. 구는 어느 방향에서 보아도 원입니다.', review: '세 도형의 특징', mount: W.sort(['원기둥', '원뿔', '구'], some([['평행하고 합동인 두 밑면이 있다', 0], ['앞에서 보면 직사각형이다', 0], ['전개도의 옆면이 직사각형이다', 0]], 2).concat(some([['꼭짓점이 있다', 1], ['모선이 있다', 1], ['앞에서 보면 삼각형이다', 1]], 2), some([['어느 방향에서 보아도 원이다', 2], ['반원을 돌려 만들 수 있다', 2], ['중심에서 겉면까지의 거리가 모두 같다', 2]], 2))) });
    net(2, 3.1);
    { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]); R.push({ tag: '원뿔 살펴보기', q: `이 원뿔의 <b>모선</b>의 길이는 몇 cm일까요?<div class="views">${svg(200, 150, `<path d="M95 12L35 118M95 12L155 118" stroke="#2c3a63" stroke-width="2.5"/><ellipse cx="95" cy="118" rx="60" ry="16" fill="#eaf2ff" stroke="#2c3a63" stroke-width="2"/><path d="M95 12V118H155" stroke="#2c3a63" stroke-dasharray="5 4" fill="none"/>` + tx(118, 98, `${b} cm`, { s: 13 }) + tx(154, 60, `${c} cm`, { s: 13 }) + tx(126, 146, `${a} cm`, { s: 13 }))}</div>`, hint: '모선은 꼭짓점과 밑면의 둘레를 이은 비스듬한 선분입니다.', why: `높이는 ${b} cm, 밑면의 반지름은 ${a} cm, 모선은 <b>${c} cm</b>입니다.`, review: '원뿔의 모선', mount: W.choice([`${c} cm`, `${b} cm`, `${a} cm`]) }); }
    { const r = ri(2, 5), p = 3, ht = pick([5, 8, 10]); R.push({ tag: '포장지 재기', q: `밑면의 반지름이 ${r} cm, 높이가 ${ht} cm인 원기둥의 <b>옆면</b>에 포장지를 겹치지 않게 붙입니다. 필요한 포장지의 넓이는 몇 cm²일까요? (원주율: ${p})`, hint: '옆면은 직사각형입니다. (밑면의 둘레) × (높이)를 구하세요.', why: `(${r} × 2 × ${p}) × ${ht} = <b>${r * 6 * ht} cm²</b>`, review: '옆면의 넓이', mount: W.num(r * 6 * ht, { unit: 'cm²' }) }); }
    return R;
  } });
})(window);

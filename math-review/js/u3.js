/* 3단원 소수의 나눗셈 — 리본 공장.  소수는 (정수, 자릿수)로 계산해 오차를 없앰 */
(function () {
  const { dec, near, J } = MR; const P10 = [1, 10, 100, 1000];
  const COL = '#C2377F', PALE = '#F6C6DC';
  const show = (n, k) => dec(n / P10[k]);
  const s1 = { name: '소수점 함께 옮기기', goal: '(소수)÷(소수), (자연수)÷(소수)',
    make(r) {
      const t = r.i(0, 3);        // 0 한 자리끼리 1 두 자리끼리 2 자릿수가 다름 3 자연수÷소수
      const p = r.until(() => { const m = t === 1 ? 2 : t === 3 ? r.pick([1, 1, 2]) : 1, B = t === 1 ? r.i(12, 89) : t === 3 ? r.pick([5, 15, 25, 12, 35, 45, 75, 16, 24]) : r.i(2, 39), k = t === 2 ? 1 : 0, Z = k ? r.i(11, 79) : r.i(3, t === 3 ? 60 : 25); return { m, B, k, Z, A: B * Z, da: m + k }; },
        p => p.B % 10 && (!p.k || p.Z % 10) && (t !== 3 || p.A % P10[p.m] === 0) && (t === 3 || p.A % P10[p.da - 0] !== 0) && (t !== 2 || p.A % 10) && (t > 1 || p.A % 10 !== 0) && p.A / P10[p.da] < 100 && p.A / P10[p.da] > 1);
      p.a = p.A / P10[p.da]; p.b = p.B / P10[p.m]; const x = p.Z / P10[p.k];
      p.fields = [{ k: 'x', type: 'num', dec: true, before: '몫' }]; p.ans = { x };
      p.q = `리본 ${dec(p.a)} m를 ${dec(p.b)} m씩 자르면 ${p.k ? '몇 도막만큼인가요?' : '몇 도막이 되나요?'}<div class="eq">${dec(p.a)} ÷ ${dec(p.b)}</div>`;
      p.hint = `나누는 수 ${J.i(dec(p.b))} 자연수가 되도록 <b>두 수에 똑같이</b> ${J.eul(P10[p.m])} 곱해요.`; p.sol = `두 수에 ${J.eul(P10[p.m])} 곱하면 ${dec(p.a * P10[p.m])} ÷ ${p.B} = ${dec(x)}`; return p;
    },
    diag(p, v) { for (const m of [10, 100, 1000]) if (near(v.x, p.ans.x * m) || near(v.x * m, p.ans.x)) return '숫자는 맞았는데 소수점 위치가 달라요. 두 수에 <b>같은 수</b>를 곱했는지 확인해 보세요.'; },
    scene(el, p) {
      let ma = 0, mb = 0;
      el.innerHTML = `<div class="stagebox"><div class="shift"><div class="sh" data-w="a"></div><span class="op">÷</span><div class="sh" data-w="b"></div></div><p class="say" aria-live="polite"></p><div class="draw rb"></div></div>`;
      const say = el.querySelector('.say'), draw = () => { [['a', p.a, ma], ['b', p.b, mb]].forEach(([w, n, m]) => { const x = el.querySelector(`[data-w=${w}]`); x.innerHTML = `<small>${w === 'a' ? '나누어지는 수' : '나누는 수'}</small><strong>${dec(n * P10[m])}</strong><span class="mm">${m ? '×' + P10[m] : '그대로'}</span><div><button data-d="-1" aria-label="10으로 나누기" ${m ? '' : 'disabled'}>÷10</button><button data-d="1" aria-label="10 곱하기" ${m < 3 ? '' : 'disabled'}>×10</button></div>`;
          x.querySelectorAll('button').forEach(b => b.onclick = () => { if (w === 'a') ma += +b.dataset.d; else mb += +b.dataset.d; draw(); }); });
        const whole = near(p.b * P10[mb], Math.round(p.b * P10[mb]));
        say.innerHTML = !ma && !mb ? '×10 단추로 소수점을 옮겨 보세요.' : ma !== mb ? '두 수에 곱한 수가 달라서 몫이 바뀌어요. 똑같이 맞춰 보세요.' : whole ? `몫이 같은 식: <b>${dec(p.a * P10[ma])} ÷ ${dec(p.b * P10[mb])}</b>` : '아직 나누는 수가 소수예요. 두 수에 10씩 더 곱해 보세요.'; };
      draw(); const rb = el.querySelector('.rb'); rb.innerHTML = ribbon(1, 0, 1);
      return { right() { ma = mb = p.m; draw(); const n = p.ans.x; if (n <= 40) rb.innerHTML = ribbon(Math.floor(n), n % 1, n); } };
    } };
  // 리본 그림: 온전한 도막 n개 + 나머지 비율 f
  function ribbon(n, f, tot, labels) {
    const W = 600, u = W / tot; let s = '';
    for (let i = 0; i < n; i++) s += `<rect class="cup" style="animation-delay:${Math.min(i, 12) * .06}s" x="${10 + i * u + (n > 1 ? 1.5 : 0)}" y="14" width="${Math.max(u - (n > 1 ? 3 : 0), 1)}" height="46" fill="${i % 2 ? '#F07DB3' : '#D93B8C'}"/><rect x="${10 + i * u + (n > 1 ? 1.5 : 0)}" y="14" width="${Math.max(u - (n > 1 ? 3 : 0), 1)}" height="46" fill="url(#gGloss)"/>`;
    if (f > 1e-9) s += `<rect x="${10 + n * u + 1.5}" y="14" width="${Math.max(f * u - 1.5, 2)}" height="46" fill="${PALE}" stroke="${COL}" stroke-width="2" stroke-dasharray="5 4"/>`;
    return `<svg viewBox="0 0 620 ${labels ? 100 : 74}" role="img" aria-label="리본 그림">${s}${labels || ''}</svg>`;
  }
  const s2 = { name: '몇 명에게? 얼마나 남을까?', goal: '나누어 주고 남는 양 구하기',
    make(r) {
      const n = r.i(2, 9), k = r.i(3, 12), R = r.until(() => r.i(1, n * 10 - 1), x => x % 10); const T = n * k * 10 + R, p = { n, kk: k, R, t: T / 10 };
      const c = r.pick([['리본', 'm', '명에게', '한 사람에게', '몇 명에게 나누어 줄 수 있고,', '명'], ['찰흙', 'kg', '모둠에', '한 모둠에', '몇 모둠에 나누어 줄 수 있고,', '모둠'], ['보리차', 'L', '통에', '한 통에', '몇 통에 나누어 담을 수 있고,', '통']]);
      p.fields = [{ k: 'x', type: 'num', after: c[5] }, { k: 'y', type: 'num', dec: true, before: '남는 양', after: c[1] }]; p.ans = { x: k, y: R / 10 }; p.c = c;
      p.q = `${c[0]} ${dec(p.t)} ${c[1] === 'kg' ? 'kg을' : c[1] + '를'} ${c[3]} ${n} ${c[1]}씩 나누어요.<br>${c[4]} 남는 양은 몇 ${c[1]}인가요?`;
      p.hint = `몫을 자연수까지만 구해요. 남는 양은 ${dec(p.t)}에서 나누어 준 양을 빼서 구해요.`; p.sol = `${n} × ${k} = ${n * k}, ${dec(p.t)} − ${n * k} = ${dec(R / 10)}<br>검산: ${n} × ${k} + ${dec(R / 10)} = ${dec(p.t)}`; return p; },
    diag(p, v) { if (v.x === null || v.y === null) return; if (v.y >= p.n && !near(v.y, p.ans.y)) return `남는 양 ${J.i(dec(v.y))} 한 번에 나누는 양 ${p.n}보다 커요(같아요). 더 나눌 수 있거나 소수점 위치가 틀렸어요.`; if (near(v.x, p.ans.x)) return near(v.y * 10, p.ans.y) || near(v.y, p.ans.y * 10) ? '남는 양의 소수점 위치를 확인해 보세요. 나누어지는 수의 소수점과 같은 자리에 찍어요.' : `몫은 맞았어요. ${dec(p.t)}에서 ${p.n} × ${p.ans.x}만큼 빼 보세요.`; if (near(v.x * p.n + v.y, p.t)) return '더하면 전체가 되지만, 더 나눌 수 있거나 너무 많이 나누었어요.'; return `검산해 보세요. ${p.n} × ${dec(v.x)} + ${J.i(dec(v.y))} ${J.i(dec(p.t))} 되어야 해요.`; },
    scene(el, p) {
      const d = (k, f, tot, txt) => el.innerHTML = `<div class="stagebox"><p class="bigt">${p.c[0]} ${dec(p.t)} ${p.c[1]}</p><div class="draw">${ribbon(k, f, tot, txt)}</div><p class="say" aria-live="polite">${txt ? '' : `한 번에 ${p.n} ${p.c[1]}씩 나누어요.`}</p></div>`;
      d(1, 0, 1);
      return { right() { const k = p.ans.x, tot = p.t / p.n, u = 600 / tot; d(k, p.ans.y / p.n, tot, `<text x="${10 + u / 2}" y="88" text-anchor="middle" class="t s">${p.n} ${p.c[1]}</text><text x="${Math.min(10 + k * u + (tot - k) * u / 2, 585)}" y="88" text-anchor="middle" class="t s">${dec(p.ans.y)} ${p.c[1]}</text>`); } };
    } };
  const s3 = { name: '어림해서 답하기', goal: '몫을 반올림하기, 모두 담을 때 올림하기',
    make(r) {
      if (r.chance(.35)) { const n = r.i(2, 8), k = r.i(4, 12), R = r.i(1, n * 10 - 1), t = (n * k * 10 + R) / 10, c = r.pick([['쌀', 'kg', '봉지', '장'], ['모래', 'kg', '자루', '개'], ['식혜', 'L', '병', '개']]);
        return { up: true, n, t, c, fields: [{ k: 'x', type: 'num', after: c[3] }], ans: { x: k + 1 }, q: `${c[0]} ${dec(t)} ${J.eul(c[1] === 'kg' ? 'kg' : 'L')} 한 ${c[2]}에 ${n} ${c[1]}까지 담을 수 있어요.<br><b>모두</b> 담으려면 ${J.i(c[2])} 적어도 몇 ${c[3]} 필요한가요?`.replace('kg를', 'kg을').replace('L를', 'L를'), hint: '남는 양도 담아야 하니 하나가 더 필요해요.', sol: `${n} × ${k} = ${n * k}이고 ${dec(R / 10)} ${c[1]}가 남아요. 남은 것도 담아야 하므로 ${k} + 1 = ${k + 1}(${c[3]})`.replace('kg가', 'kg이') }; }
      const p = r.until(() => { const w = r.pick([1, 1, 2]), db = r.chance(.4) ? 1 : 0, B = r.pick([3, 6, 7, 9, 11, 13]), A = r.i(11, 250), da = r.pick([0, 1]); return { w, B, db, A, da }; }, p => { const N = p.A * P10[p.db], D = p.B * P10[p.da], x = N / D, k = P10[p.w]; if (x < 1 || x > 40 || (p.da && p.A % 10 === 0)) return false; const next = Math.floor(N * k * 10 / D) % 10; return N * 1000 % D !== 0 && (N * k * 10) % D !== 0 && next !== undefined; });
      const N = p.A * P10[p.db], D = p.B * P10[p.da], k = P10[p.w], fl = Math.floor(N * k / D), nx = Math.floor(N * k * 10 / D) - fl * 10, ans = (nx >= 5 ? fl + 1 : fl) / k;
      Object.assign(p, { a: p.A / P10[p.da], b: p.B / P10[p.db], fl: fl / k, nx, digits: (Math.floor(N * k * 100 / D) / (k * 100)).toFixed(p.w + 2) });
      p.fields = [{ k: 'x', type: 'num', dec: true }]; p.ans = { x: ans }; const nm = ['', '첫째', '둘째'][p.w], nn = ['', '둘째', '셋째'][p.w];
      p.q = `몫을 반올림하여 <b>소수 ${nm} 자리</b>까지 나타내 보세요.<div class="eq">${dec(p.a)} ÷ ${dec(p.b)}</div>`;
      p.hint = `몫을 소수 ${nn} 자리까지 구한 다음, 소수 ${nn} 자리 숫자가 5보다 작으면 버리고 5이거나 크면 올려요.`; p.sol = `${dec(p.a)} ÷ ${dec(p.b)} = ${p.digits}…<br>소수 ${nn} 자리 숫자가 ${nx}이므로 ${nx >= 5 ? '올려서' : '버려서'} ${ans.toFixed(p.w)}`; return p; },
    diag(p, v) { if (p.up) return v.x === p.ans.x - 1 ? '그만큼이면 남는 양을 담을 수 없어요.' : ''; if (near(v.x, p.fl) || near(v.x, p.fl + 1 / P10[p.w])) return `반올림할 때 볼 숫자를 확인해 보세요. 소수 ${['', '둘째', '셋째'][p.w]} 자리 숫자를 봐요.`; if (String(v.x).split('.')[1] && String(v.x).split('.')[1].length > p.w) return `소수 ${['', '첫째', '둘째'][p.w]} 자리까지만 나타내요.`; },
    scene(el, p) {
      if (p.up) { const box = (k) => { let s = ''; const n = p.ans.x, w = Math.min(60, 580 / n); for (let i = 0; i < n; i++) { const f = i < n - 1 ? 1 : (p.t - p.n * (n - 1)) / p.n; s += `<g><rect x="${20 + i * w}" y="${100 - 70 * (k ? f : 0)}" width="${w - 8}" height="${70 * (k ? f : 0)}" fill="${i === n - 1 ? '#E27BAA' : COL}"/><rect x="${20 + i * w}" y="30" width="${w - 8}" height="70" rx="4" fill="none" stroke="#7D2453" stroke-width="2.5"/></g>`; } return `<svg viewBox="0 0 620 116" role="img" aria-label="담는 그림">${k ? s : `<rect x="180" y="20" width="260" height="80" rx="12" fill="${COL}"/><text x="310" y="68" text-anchor="middle" class="t" style="fill:#fff;font-size:26px">${p.c[0]} ${dec(p.t)} ${p.c[1]}</text>`}</svg>`; };
        el.innerHTML = `<div class="stagebox"><div class="draw">${box(false)}</div><p class="say">한 ${p.c[2]}에 ${p.n} ${p.c[1]}까지 담아요.</p></div>`; return { right() { el.querySelector('.draw').innerHTML = box(true); } }; }
      const u = 1 / P10[p.w], x = (v) => 60 + (v - p.fl) / u * 500, lab = (v) => v.toFixed(p.w);
      const line = (on) => `<svg viewBox="0 0 620 150" role="img" aria-label="수직선"><line x1="40" x2="580" y1="90" y2="90" stroke="#5B3048" stroke-width="3"/>${Array.from({ length: 11 }, (_, i) => `<line x1="${60 + i * 50}" x2="${60 + i * 50}" y1="${i % 5 ? 82 : 72}" y2="${i % 5 ? 98 : 108}" stroke="#5B3048" stroke-width="${i % 5 ? 1.5 : 3}"/>`).join('')}${on ? `<text x="60" y="134" text-anchor="middle" class="t">${lab(p.fl)}</text><text x="560" y="134" text-anchor="middle" class="t">${lab(p.fl + u)}</text><circle cx="${x(p.a / p.b)}" cy="90" r="9" fill="${COL}"/><text x="${Math.min(520, Math.max(100, x(p.a / p.b)))}" y="56" text-anchor="middle" class="t">${p.digits}…</text>` : `<text x="60" y="134" text-anchor="middle" class="t">?</text><text x="560" y="134" text-anchor="middle" class="t">?</text>`}</svg>`;
      el.innerHTML = `<div class="stagebox"><div class="eq xl">${dec(p.a)} ÷ ${dec(p.b)}</div><div class="draw">${line(false)}</div><p class="say">몫은 어느 눈금에 더 가까울까요?</p></div>`; return { right() { el.querySelector('.draw').innerHTML = line(true); el.querySelector('.say').textContent = '더 가까운 쪽으로 반올림해요.'; } };
    } };
  MR.add({ no: 3, name: '소수의 나눗셈', shop: '리본 공장', color: '#B52B72', pale: '#FCEBF3', std: '6수01-15', about: '소수점을 옮기고 리본을 자르며 (소수)÷(소수)를 익혀요.', stages: [s1, s2, s3] });
})();

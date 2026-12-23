/* 1단원 분수의 나눗셈 — 주스 가게 */
(function () {
  const { F, mul, div, num, lcm, near, mix, imp, fr, J, dec } = MR;
  const proper = (r, lo, hi) => { const d = r.i(lo, hi); return r.until(() => F(r.i(1, d - 1), d), x => x[1] >= lo); };
  const COL = '#F08A24', PALE = '#FFE3BF';

  // 주스 막대 + 컵 막대, 칸 크기를 골라 볼 수 있음
  function bars(el, p) {
    const a = num(p.a), c = num(p.c), top = Math.max(1, Math.ceil(a - 1e-9)); let piece = 0;
    const L = lcm(p.a[1], p.c[1]), opts = [...new Set([p.a[1], p.c[1], L, L * 2, 3, 4].filter(n => n > 1 && n <= 40))].sort((x, y) => x - y).slice(0, 6);
    el.innerHTML = `<div class="stagebox"><div class="draw"></div><div class="tool"><span>칸 나누어 보기</span>${opts.map(n => `<button data-n="${n}" aria-label="${n}분의 1 L 칸">${fr(1, n)}</button>`).join('')}</div><p class="say" aria-live="polite"></p></div>`;
    const box = el.querySelector('.draw'), say = el.querySelector('.say');
    function draw(v) {
      const W = 640, x0 = 40, u = (W - 80) / top; let s = '';
      const bar = (y, val, h, fill) => {
        s += `<rect x="${x0}" y="${y}" width="${u * top}" height="${h}" rx="6" fill="#fff" stroke="#C9B8A4" stroke-width="2"/><rect x="${x0}" y="${y}" width="${u * val}" height="${h}" rx="6" fill="${fill}"/><rect x="${x0}" y="${y}" width="${u * val}" height="${h}" rx="6" fill="url(#gGloss)"/>`;
        if (piece) for (let i = 1; i < top * piece; i++) s += `<line x1="${x0 + u * i / piece}" x2="${x0 + u * i / piece}" y1="${y}" y2="${y + h}" stroke="${i / piece < val ? '#fff' : '#D9CBB9'}" stroke-width="1.5"/>`;
        s += `<line x1="${x0 + u * val}" x2="${x0 + u * val}" y1="${y - 4}" y2="${y + h + 4}" stroke="#7A4A12" stroke-width="3"/>`;
      };
      s += `<text x="${x0}" y="24" class="t">주스</text>`; bar(34, a, 58, COL);
      for (let i = 0; i <= top; i++) s += `<text x="${x0 + u * i}" y="114" class="t s" text-anchor="middle">${i} L</text>`;
      s += `<text x="${x0}" y="146" class="t">컵 한 개</text>`; bar(156, c, 38, '#F6B25C');
      // 담은 컵 보여 주기
      if (v !== undefined) {
        const n = Math.min(12, Math.ceil(v - 1e-9)), cw = Math.min(62, 560 / Math.max(n, 1));
        for (let i = 0; i < n; i++) { const f = Math.min(1, v - i), x = x0 + i * cw, h = 66, w = cw - 12;
          s += `<g class="cup" style="animation-delay:${i * .12}s"><path d="M${x} 222h${w}l-5 ${h}h-${w - 10}z" fill="url(#gGlass)" stroke="#9DB7C8" stroke-width="2"/><clipPath id="cp${i}"><path d="M${x} 222h${w}l-5 ${h}h-${w - 10}z"/></clipPath><rect clip-path="url(#cp${i})" x="${x}" y="${222 + h * (1 - f)}" width="${w}" height="${h * f}" fill="${COL}"/><path clip-path="url(#cp${i})" d="M${x} ${222 + h * (1 - f)}h${w}v${h * f}h-${w}z" fill="url(#gRound)"/><ellipse clip-path="url(#cp${i})" cx="${x + w / 2}" cy="${222 + h * (1 - f)}" rx="${w / 2}" ry="4" fill="#FFB45E"/><ellipse cx="${x + w / 2}" cy="222" rx="${w / 2}" ry="4.5" fill="none" stroke="#C4D8E4" stroke-width="2.5"/></g>`; }
      }
      box.innerHTML = `<svg viewBox="0 0 ${W} ${v === undefined ? 206 : 300}" role="img" aria-label="주스와 컵의 양을 나타낸 막대">${s}</svg>`;
    }
    el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
      piece = +b.dataset.n; el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === b)); draw();
      const A = a * piece, C = c * piece, ok = near(A, Math.round(A)) && near(C, Math.round(C));
      say.innerHTML = ok ? `주스는 <b>${Math.round(A)}칸</b>, 컵은 <b>${Math.round(C)}칸</b>이에요.` : '칸에 딱 맞지 않아요. 다른 크기로 나누어 보세요.';
    });
    draw();
    return {
      wrong(v) { const x = v.x; if (!x || x > 30) return; draw(x); const need = x * c; say.innerHTML = need > a ? `그만큼 담으려면 주스가 모자라요.` : `그만큼 담으면 주스가 남아요.`; },
      right() { draw(p.ans.x); say.innerHTML = ''; }
    };
  }
  const cupsQ = (p) => `주스 ${mix(p.a)} L를 한 컵에 ${mix(p.c)} L씩 담아요.<br>${p.whole ? '컵 몇 개에 담을 수 있나요?' : '컵 몇 개만큼 담을 수 있나요?'}<div class="eq">${mix(p.a)} ÷ ${mix(p.c)}</div>`;
  const solDiv = (a, c, q) => { const L = lcm(a[1], c[1]); return `${a[1] === c[1] ? '' : `통분하면 ${fr(a[0] * L / a[1], L)} ÷ ${fr(c[0] * L / c[1], L)}이에요. `}${a[0] * L / a[1]} ÷ ${c[0] * L / c[1]} = ${mix(q)}<br>또는 ${imp(a)} × ${fr(c[1], c[0])} = ${mix(q)}`; };
  function diag(p, v) {
    const x = v.x, a = num(p.a), c = num(p.c); if (x === null) return;
    if (near(x, c / a)) return '나누어지는 수의 분모와 분자를 바꾼 것 같아요. 바꾸는 쪽은 <b>나누는 수</b>예요.';
    if (near(x, a * c)) return '그대로 곱한 것 같아요. 나누는 수의 분모와 분자를 바꾼 뒤 곱해요.';
  }
  const make1 = (r) => {
    const p = r.until(() => { const c = proper(r, 2, 10), k = r.i(2, 8); return { a: mul(c, [k, 1]), c, k }; }, p => num(p.a) <= 3.01 && lcm(p.a[1], p.c[1]) <= 20 && (p.a[1] !== p.c[1] || r.chance(.25)));
    Object.assign(p, { whole: true, fields: [{ k: 'x', type: 'num', after: '개' }], ans: { x: p.k } });
    p.q = cupsQ(p); p.hint = `아래 단추로 주스와 컵을 같은 크기의 칸으로 나누어 보세요. (주스 칸 수) ÷ (컵 칸 수)를 구해요.`; p.sol = solDiv(p.a, p.c, F(p.k)); return p;
  };
  const make2 = (r) => {
    const t = r.i(0, 2);
    const p = r.until(() => { const c = r.chance(.2) ? F(r.i(5, 9), 4) : proper(r, 2, 9); const a = t === 0 ? proper(r, 3, 10) : t === 1 ? F(r.i(1, 4)) : F(r.i(4, 14), r.i(2, 6)); return { a, c, z: div(a, c) }; },
      p => p.z[1] > 1 && p.z[1] <= 12 && num(p.z) > 1 && num(p.z) < 7 && num(p.a) <= 4 && lcm(p.a[1], p.c[1]) <= 40 && (t !== 2 || p.a[1] > 1));
    Object.assign(p, { fields: [{ k: 'x', type: 'frac', after: '개' }], ans: { x: num(p.z) } });
    p.q = cupsQ(p); p.hint = `마지막 컵은 가득 차지 않아요. 칸으로 나누어 (주스 칸 수) ÷ (컵 칸 수)를 분수로 나타내 보세요.`; p.sol = solDiv(p.a, p.c, p.z); return p;
  };
  const make3 = (r) => {
    if (r.chance(.3)) {
      const p = r.until(() => ({ a: proper(r, 3, 9), c: proper(r, 3, 9) }), p => { const a = num(p.a), c = num(p.c), z = [a / c, c / a, a * c, 1 / (a * c)]; return p.a[0] > 1 && p.c[0] > 1 && new Set(z.map(x => x.toFixed(6))).size === 4 && p.a[1] !== p.c[1]; });
      const [n, d] = p.a, [m, e] = p.c;
      p.q = `계산 방법이 바른 것은 무엇일까요?<div class="eq">${fr(n, d)} ÷ ${fr(m, e)}</div>`;
      p.opts = r.shuffle([{ t: `${fr(n, d)} × ${fr(e, m)}`, ok: true }, { t: `${fr(d, n)} × ${fr(m, e)}`, why: '나누어지는 수가 아니라 <b>나누는 수</b>의 분모와 분자를 바꾸어요.' }, { t: `${fr(n, d)} × ${fr(m, e)}`, why: '나눗셈을 곱셈으로 바꿀 때는 나누는 수의 분모와 분자를 바꾸어야 해요.' }, { t: `${fr(d, n)} × ${fr(e, m)}`, why: '나누어지는 수는 그대로 두어요.' }]);
      p.kind = 'pick'; p.flat = true; p.hint = '나누어지는 수는 그대로 두고, 나누는 수만 바꾸어요.'; p.sol = `${fr(n, d)} ÷ ${fr(m, e)} = ${fr(n, d)} × ${fr(e, m)} = ${mix(div(p.a, p.c))}`; return p;
    }
    const p = r.until(() => { const c = r.until(() => proper(r, 3, 8), x => x[0] > 1 || r.chance(.3)), a = r.chance(.3) ? F(r.i(5, 9), r.pick([2, 4])) : proper(r, 2, 9); return { a, c, z: div(a, c) }; }, p => p.z[1] <= 16 && num(p.z) < 8 && num(p.z) !== 1);
    Object.assign(p, { part: true, fields: [{ k: 'x', type: 'frac', after: 'L' }], ans: { x: num(p.z) } });
    p.q = `큰 물병의 ${fr(...p.c)}만큼 채우는 데 주스 ${mix(p.a)} L가 들었어요.<br>물병 하나를 가득 채우려면 주스가 몇 L 필요한가요?`;
    p.hint = `물병을 ${p.c[1]}칸으로 보면 ${p.c[0]}칸이 ${mix(p.a)} L예요. 한 칸을 먼저 구하고 ${p.c[1]}배 해요. 식으로는 ${mix(p.a)} ÷ ${fr(...p.c)}이에요.`;
    p.sol = `한 칸은 ${mix(p.a)} ÷ ${p.c[0]} = ${mix(div(p.a, [p.c[0], 1]))} (L), ${p.c[1]}칸은 ${mix(p.z)} L예요.<br>${mix(p.a)} ÷ ${fr(...p.c)} = ${imp(p.a)} × ${fr(p.c[1], p.c[0])} = ${mix(p.z)}`; return p;
  };
  function bottle(el, p) {
    if (p.kind === 'pick') { el.innerHTML = `<div class="stagebox big-eq"><div class="eq xl">${fr(...p.a)} ÷ ${fr(...p.c)}</div><p class="say">어떤 곱셈으로 바꿀 수 있을까요?</p></div>`; return { right() { el.querySelector('.say').innerHTML = p.sol; } }; }
    const [n, d] = p.c, H = 250, h = H / d;
    const draw = (full) => { let s = ''; for (let i = 0; i < d; i++) { const on = i < n || full; s += `<rect x="60" y="${30 + H - (i + 1) * h}" width="120" height="${h}" fill="${on ? (i < n ? COL : '#F9BE7C') : '#fff'}" stroke="#8B6A45" stroke-width="1.6" ${full && i >= n ? `class="cup" style="animation-delay:${(i - n) * .15}s"` : ''}/>`; }
      const y1 = 30 + H - n * h; el.innerHTML = `<div class="stagebox"><div class="draw"><svg viewBox="0 0 460 310" role="img" aria-label="물병의 ${d}칸 중 ${n}칸이 찬 그림"><rect x="88" y="6" width="64" height="25" rx="6" fill="url(#gCap)"/><g filter="url(#fSoft)">${s}</g><rect x="60" y="30" width="120" height="${H}" rx="10" fill="url(#gRound)" stroke="#8FB0C4" stroke-width="5"/>
        <path d="M194 ${y1}h12v${n * h}h-12" fill="none" stroke="#7A4A12" stroke-width="2.5"/><foreignObject x="214" y="${y1 + n * h / 2 - 34}" width="230" height="70"><div xmlns="http://www.w3.org/1999/xhtml" class="fo">${mix(p.a)} L</div></foreignObject>${n * h < H - 60 || full ? `<foreignObject x="214" y="${Math.max(4, full ? 0 : 0)}" width="230" height="64"><div xmlns="http://www.w3.org/1999/xhtml" class="fo q">${full ? '가득 ' + mix(p.z) + ' L' : '가득 채우면 ? L'}</div></foreignObject>` : ''}</svg></div></div>`; };
    draw(false); return { right() { draw(true); } };
  }
  MR.add({ no: 1, name: '분수의 나눗셈', shop: '주스 가게', color: '#C24E0E', pale: '#FFF1E0', std: '6수01-11', about: '주스를 컵에 나누어 담으며 (분수)÷(분수)를 익혀요.',
    stages: [{ name: '컵에 딱 맞게 담기', goal: '몫이 자연수인 (분수)÷(분수)', make: make1, scene: bars, diag }, { name: '마지막 컵은 얼마만큼?', goal: '몫이 분수인 나눗셈', make: make2, scene: bars, diag }, { name: '물병을 가득 채우면?', goal: '전체를 구하는 나눗셈, 곱셈으로 바꾸기', make: make3, scene: bottle, diag }] });
})();

/* 여러 게임이 함께 쓰는 놀이 부품.
   모든 부품은 (box, done) 을 받아 화면을 그리고 { solve, fail } 을 돌려줌.
   solve = 정답을 차례로 눌러 줌('정답 보기'와 자동 시험에서 함께 씀), fail = 일부러 한 번 틀림(자동 시험용) */
(function (G) {
const { h, shuf, wait, sfx } = G.CORE, { T } = G.FIG;
/* 보기 고르기. opts 첫 번째가 정답이면 ans 생략 */
const choice = (opts, o = {}) => (box, done) => {
  const L = (o.keep ? opts.map((t, i) => [t, i]) : shuf(opts.map((t, i) => [t, i]))), ans = o.ans || 0, el = h(`<div class="ch ${o.cls || ''}">${L.map(([t, i]) => `<button data-i="${i}">${o.raw ? t : T(t)}</button>`).join('')}</div>`);
  box.append(el); const B = i => el.querySelector(`[data-i="${i}"]`);
  el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (+b.dataset.i === ans) { b.classList.add('yes'); el.querySelectorAll('button').forEach(x => x.disabled = true); done.ok(); } else { b.classList.add('nop'); b.disabled = true; done.no(o.hints && o.hints[b.dataset.i]); } };
  return { solve: async () => B(ans).click(), fail: async () => { const b = [...el.querySelectorAll('button')].find(x => !x.disabled && +x.dataset.i !== ans); if (b) b.click(); return !!b; } };
};
/* 카드 분류. items: [글, 통 번호, 까닭] */
const sort = (bins, items, o = {}) => (box, done) => {
  const Q = o.keep ? items.slice() : shuf(items); let i = 0;
  const el = h(`<div class="sort"><div class="now"></div><div class="bins n${bins.length}">${bins.map((b, k) => `<button class="bin b${k}" data-k="${k}"><b>${T(b)}</b><span></span></button>`).join('')}</div></div>`); box.append(el);
  const now = el.querySelector('.now'), show = () => { now.innerHTML = i < Q.length ? `<small>${i + 1} / ${Q.length} · 알맞은 칸을 누르세요</small><div class="cd">${T(Q[i][0])}</div>` : ''; };
  el.onclick = e => { const b = e.target.closest('.bin'); if (!b || i >= Q.length) return; const it = Q[i]; if (+b.dataset.k === it[1]) { sfx('tap'); b.querySelector('span').insertAdjacentHTML('beforeend', `<i>${T(it[3] || it[0])}</i>`); i++; show(); if (i === Q.length) done.ok(); else done.note(it[2] ? `맞아요. ${T(it[2])}` : ''); } else { b.classList.remove('jig'); void b.offsetWidth; b.classList.add('jig'); done.no(it[2] ? T(o.quiet ? '' : it[4] || '') || undefined : undefined); } };
  show(); return { solve: async () => { while (i < Q.length) { el.querySelector(`[data-k="${Q[i][1]}"]`).click(); await wait(260); } }, fail: async () => { el.querySelector(`[data-k="${(Q[i][1] + 1) % bins.length}"]`).click(); return true; } };
};
/* 차례대로 놓기. items 는 바른 차례 */
const order = (items, o = {}) => (box, done) => {
  let n = 0; const el = h(`<div class="ord ${o.cls || ''}"><ol class="slots">${items.map((_, i) => `<li><em>${o.names ? o.names[i] : i + 1}</em><span></span></li>`).join('')}</ol><div class="pool">${shuf(items.map((t, i) => [t, i])).map(([t, i]) => `<button data-i="${i}">${T(t)}</button>`).join('')}</div></div>`); box.append(el);
  const S = el.querySelectorAll('.slots li'); S[0].classList.add('cur');
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (i === n || (o.same && o.same(items[i], items[n]))) { sfx('tap'); S[n].querySelector('span').innerHTML = T(items[i]); S[n].classList.remove('cur'); S[n].classList.add('set'); b.remove(); n++; if (S[n]) S[n].classList.add('cur'); done.note(''); if (n === items.length) done.ok(); } else { b.classList.remove('jig'); void b.offsetWidth; b.classList.add('jig'); done.no(o.hint ? o.hint(n, i) : undefined); } };
  return { solve: async () => { while (n < items.length) { el.querySelector(`[data-i="${n}"]`).click(); await wait(260); } }, fail: async () => { const b = el.querySelector(`[data-i="${items.length - 1}"]`); if (n < items.length - 1 && b) { b.click(); return true; } return false; } };
};
/* 짝 맞추기. pairs: [왼쪽, 오른쪽] */
const match = (pairs, o = {}) => (box, done) => {
  let cur = -1, left = pairs.length; const el = h(`<div class="mat"><div>${o.l ? `<h3>${o.l}</h3>` : ''}${shuf(pairs.map((p, i) => i)).map(i => `<button data-l="${i}">${T(pairs[i][0])}</button>`).join('')}</div><div>${o.r ? `<h3>${o.r}</h3>` : ''}${shuf(pairs.map((p, i) => i)).map(i => `<button data-r="${i}">${T(pairs[i][1])}</button>`).join('')}</div></div>`); box.append(el);
  const sel = i => { cur = i; el.querySelectorAll('[data-l]').forEach(b => b.classList.toggle('sel', +b.dataset.l === i)); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.l !== undefined) { sfx('tap'); sel(+b.dataset.l); return; } if (cur < 0) { done.note('왼쪽 카드를 먼저 고르세요.'); return; } const r = +b.dataset.r; if (r === cur) { sfx('tap'); const c = 'c' + (pairs.length - left) % 6; [b, el.querySelector(`[data-l="${cur}"]`)].forEach(x => { x.disabled = true; x.classList.remove('sel'); x.classList.add('yes', c); }); done.note(pairs[cur][2] ? T(pairs[cur][2]) : ''); cur = -1; if (!--left) done.ok(); } else { b.classList.remove('jig'); void b.offsetWidth; b.classList.add('jig'); done.no(); } };
  const go = async i => { const l = el.querySelector(`[data-l="${i}"]`); if (l.disabled) return; l.click(); await wait(160); el.querySelector(`[data-r="${i}"]`).click(); await wait(200); };
  return { solve: async () => { for (let i = 0; i < pairs.length; i++) await go(i); }, fail: async () => { const a = pairs.findIndex((_, i) => !el.querySelector(`[data-l="${i}"]`).disabled), b = pairs.findIndex((_, i) => i !== a && !el.querySelector(`[data-r="${i}"]`).disabled); if (b < 0) return false; el.querySelector(`[data-l="${a}"]`).click(); el.querySelector(`[data-r="${b}"]`).click(); return true; } };
};
/* 숫자판. ans: 숫자(또는 [분자, 분모]). o.unit 단위, o.frac 이면 자연수·분자·분모 칸 */
const num = (ans, o = {}) => (box, done) => {
  const frac = !!o.frac, val = frac ? ans[0] / ans[1] : +ans, F = frac ? ['w', 'n', 'd'] : ['v'], V = {}; F.forEach(k => V[k] = ''); let cur = frac ? 'n' : 'v';
  const cell = k => `<button class="nf" data-f="${k}" aria-label="${{ w: '자연수', n: '분자', d: '분모', v: '답' }[k]} 칸"></button>`;
  const el = h(`<div class="num">${o.pre ? `<div class="pre">${o.pre}</div>` : ''}<div class="disp ${frac ? 'fr3' : ''}">${o.eq ? `<span class="eq">${o.eq}</span>` : ''}${frac ? `${cell('w')}<span class="nfr">${cell('n')}<hr>${cell('d')}</span>` : cell('v')}${o.unit ? `<span class="un">${o.unit}</span>` : ''}</div><div class="pad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '←'].map(k => `<button data-k="${k}" ${k === '.' && frac ? 'disabled' : ''} ${k === '←' ? 'aria-label="지우기"' : ''}>${k}</button>`).join('')}<button class="go" data-k="ok">확인</button></div></div>`); box.append(el);
  const draw = () => el.querySelectorAll('.nf').forEach(b => { b.textContent = o.unit === '원' ? G.CORE.N(V[b.dataset.f]) : V[b.dataset.f]; b.classList.toggle('cur', b.dataset.f === cur); });
  const press = k => {
    if (k === 'ok') {
      if (frac ? !V.w && !(V.n && V.d) : V.v === '' || V.v === '.') { done.note(frac ? '분자와 분모를 모두 쓰세요. 답이 자연수이면 앞 칸에만 쓰면 됩니다.' : '답을 먼저 쓰세요.'); return; }
      if (frac && ((V.n !== '') !== (V.d !== '') || (V.d !== '' && +V.d === 0))) { done.note('분자와 분모를 확인하세요. 분모는 0이 될 수 없습니다.'); return; }
      const x = frac ? +(V.w || 0) + (V.n ? V.n / V.d : 0) : +V.v;
      if (Math.abs(x - val) < 1e-9) { G.removeEventListener('keydown', key); done.ok(); } else done.no(o.hint ? o.hint(x) : undefined); return;
    }
    sfx('tap'); let v = V[cur]; if (k === '←') v = v.slice(0, -1); else if (k === '.') { if (!v.includes('.')) v = (v || '0') + '.'; } else if (v.length < 7) v = v === '0' ? k : v + k; V[cur] = v; draw();
  };
  const key = e => { if (!document.body.contains(el)) { G.removeEventListener('keydown', key); return; } if (e.target.closest('dialog')) return; if (/^\d$/.test(e.key) || (e.key === '.' && !frac)) press(e.key); else if (e.key === 'Backspace') press('←'); else if (e.key === 'Enter') { e.preventDefault(); press('ok'); } else if (frac && ['/', 'ArrowDown', 'ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); cur = { '/': 'd', ArrowDown: 'd', ArrowUp: 'n', ArrowLeft: 'w' }[e.key]; draw(); } };
  G.addEventListener('keydown', key);
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { cur = b.dataset.f; draw(); } else press(b.dataset.k); }; draw();
  const type = async (f, s) => { cur = f; V[f] = ''; draw(); for (const c of String(s)) { el.querySelector(`[data-k="${c}"]`).click(); await wait(90); } }, ok = () => el.querySelector('[data-k="ok"]').click();
  return { solve: async () => { if (frac) { V.w = V.n = V.d = ''; if (ans[0] % ans[1] === 0) await type('w', ans[0] / ans[1]); else { await type('n', ans[0]); await type('d', ans[1]); } } else await type('v', +(+ans).toFixed(6)); ok(); }, fail: async () => { if (frac) { V.n = V.d = ''; await type('w', Math.floor(val) + 7); } else await type('v', Math.floor(val) + 7); ok(); return true; } };
};
/* 여러 개 고르기. items: [글, 맞으면 1, 틀렸을 때 까닭] */
const multi = (items, o = {}) => (box, done) => {
  const L = shuf(items.map((t, i) => [t, i])), need = items.filter(x => x[1]).length, on = new Set(), el = h(`<div class="mul"><div class="ch">${L.map(([t, i]) => `<button data-i="${i}" aria-pressed="false">${T(t[0])}</button>`).join('')}</div><button class="big" data-ok>${o.go || '골랐어요'} (0 / ${need})</button></div>`); box.append(el); const go = el.querySelector('[data-ok]');
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b === go) { if (on.size !== need) { done.note(`${need}개를 고르세요. 지금 ${on.size}개를 골랐습니다.`); return; } const bad = [...on].find(i => !items[i][1]); if (bad === undefined) { el.querySelectorAll('.ch button').forEach(x => { x.disabled = true; x.classList.toggle('yes', on.has(+x.dataset.i)); }); go.remove(); done.ok(); } else done.no(items[bad][2] ? T(items[bad][2]) : undefined); return; } const i = +b.dataset.i; if (b.disabled) return; sfx('tap'); on.has(i) ? on.delete(i) : on.add(i); b.classList.toggle('sel', on.has(i)); b.setAttribute('aria-pressed', on.has(i)); go.textContent = `${o.go || '골랐어요'} (${on.size} / ${need})`; };
  const set = async want => { for (const [, i] of L) if (on.has(i) !== want.includes(i)) { el.querySelector(`[data-i="${i}"]`).click(); await wait(120); } go.click(); };
  return { solve: () => set(items.map((x, i) => x[1] ? i : -1).filter(i => i >= 0)), fail: async () => { const bad = items.findIndex(x => !x[1]), good = items.map((x, i) => x[1] ? i : -1).filter(i => i >= 0).slice(1); await set([bad, ...good]); return true; } };
};
/* 조절 막대. o: {min,max,step,start,draw(v)→html,ok(v)→true/힌트,target,go,label(v)} */
const slide = o => (box, done) => {
  let v = o.start; const el = h(`<div class="sld"><div class="view"></div><div class="ctl"><button class="sm" data-d="-1" aria-label="줄이기">−</button><input type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${v}" aria-label="${o.name || '조절'}"><button class="sm" data-d="1" aria-label="늘리기">+</button><output></output></div><button class="big" data-ok>${o.go || '확인'}</button></div>`); box.append(el);
  const inp = el.querySelector('input'), draw = () => { el.querySelector('.view').innerHTML = o.draw(v); el.querySelector('output').innerHTML = o.label(v); };
  const set = x => { v = Math.min(o.max, Math.max(o.min, +(+x).toFixed(4))); inp.value = v; draw(); }; inp.oninput = () => set(inp.value);
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) { sfx('tap'); set(v + b.dataset.d * (o.step || 1)); return; } const r = o.ok(v); if (r === true) { el.querySelectorAll('button,input').forEach(x => x.disabled = true); done.ok(); } else done.no(r); };
  draw(); const go = async x => { set(x); await wait(200); el.querySelector('[data-ok]').click(); };
  return { solve: () => go(o.target), fail: async () => { for (const x of [o.min, o.max]) if (o.ok(x) !== true) { await go(x); return true; } return false; } };
};
G.W = { choice, sort, order, match, num, multi, slide };
})(window);

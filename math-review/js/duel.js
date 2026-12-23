/* 대결 방식: 짝 대결(한 화면을 좌우로 나눠 씀), 모둠 대결(칠판에 띄우고 모둠판에 답을 씀).
   처음에는 꺼져 있음. [설정]에서 켜거나 주소 뒤에 ?duel=1 을 붙이면 열림. 결과는 별 기록에 넣지 않음. */
MR.duel = function (api) {
  const { app, go, on, cfg, put, back, beep, SND, home } = api, U = MR.UNITS, A = MR.A;
  const COL = ['#D93A40', '#2F6FDE', '#23854C', '#B98600', '#8E4EC6', '#0B7F8E'], $ = (s, e = app) => e.querySelector(s), $$ = (s, e = app) => [...e.querySelectorAll(s)];
  // 손가락 두 개가 함께 닿으면 click 이 안 생기므로 닿는 순간 반응함. 키보드로 누른 것(detail 0)은 click 으로 받음
  const press = (el, f) => { el.addEventListener('pointerdown', (e) => { if (!e.button) f(); }); el.addEventListener('click', (e) => { if (e.detail === 0) f(); }); };
  // 짝 대결은 칸이나 보기로 답하는 단계만, 모둠 대결은 답이 하나로 정해지는 단계만 씀
  const OUT = { pair: ['2-2', '2-3', '6-3'], group: ['2-3'] };
  const pool = (mode, u, s) => U.flatMap(x => [1, 2, 3].map(k => [x, k])).filter(([x, k]) => (!u || x.no === u) && (!s || s === k) && !OUT[mode].includes(x.no + '-' + k));
  const opt = { mode: 'pair', unit: 0, stage: 0 };
  function build(n) {
    const r = MR.rng(api.seed || (Date.now() ^ (Math.random() * 1e9))), list = [], seen = new Set(), at = {}, deck = {}, P = pool(opt.mode, opt.unit, opt.stage); let bag = [];
    for (let i = 0; i < n; i++) {
      if (!bag.length) bag = r.shuffle(P); const [u, s] = bag.pop(), k = u.no + '-' + s, S = u.stages[s - 1]; if (!(k in at)) { at[k] = 0; deck[k] = S.deck ? S.deck(r) : null; } let p, id;
      for (let t = 0; t < 60; t++) { p = S.make(r, at[k], deck[k]); id = p.q + JSON.stringify([p.ans, p.g]); if (!seen.has(id)) break; } at[k]++; seen.add(id); list.push({ u, s, S, p });
    } return list;
  }
  const sky = (h) => `style="background-image:url(${A('art/hills.webp')})"${h || ''}`, ball = (i) => `<img src="${A(`art/t${i + 1}.webp`)}" alt="" draggable="false">`;
  const paint = (x) => { app.style.setProperty('--c', x.u.color); app.style.setProperty('--p', x.u.pale); };
  let clock = 0; const stop = () => { clearInterval(clock); clock = 0; };
  const leave = (played) => function f() { if (!played() || confirm('지금 나가면 이번 대결이 끝나요. 나갈까요?')) { stop(); setup(); } else back(f); };

  function setup() {
    stop(); const seg = (k, v, t, cur, off) => `<button data-k="${k}" data-v="${v}" class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}" ${off ? 'disabled' : ''}>${t}</button>`;
    if (!pool(opt.mode, opt.unit, opt.stage).length) opt.stage = 0;
    go(`<header class="top"><button class="ghost" data-b="home">← 마을</button><div class="ttl"><h1>열기구 대결</h1><p>맞힌 만큼 열기구가 날아가요</p></div><span></span></header>
      <main class="dset"><div class="modes">${[['pair', '짝 대결', '한 화면을 둘이 나눠 써요. 같은 문제를 각자 풀어요.', [0, 1]], ['group', '모둠 대결', '칠판에 띄워요. 모둠판에 답을 쓰고 함께 확인해요.', [2, 3, 4]]].map(([m, t, d, b]) => `<button class="mode ${opt.mode === m ? 'on' : ''}" data-k="mode" data-v="${m}" aria-pressed="${opt.mode === m}"><span class="skyb" ${sky()}>${b.map(ball).join('')}</span><b>${t}</b><small>${d}</small></button>`).join('')}</div>
      <section><h2>단원</h2><div class="seg">${seg('unit', 0, '전체', opt.unit)}${U.map(u => seg('unit', u.no, `${u.no}. ${u.name}`, opt.unit)).join('')}</div></section>
      <section class="two"><div><h2>단계</h2><div class="seg">${[0, 1, 2, 3].map(s => seg('stage', s, s ? s + '단계' : '섞어서', opt.stage, !pool(opt.mode, opt.unit, s).length)).join('')}</div></div><div><h2>문제 수</h2><div class="seg">${[5, 8, 10].map(n => seg('duelCount', n, n + '문제', cfg('duelCount'))).join('')}</div></div>
      ${opt.mode === 'group' ? `<div><h2>모둠 수</h2><div class="seg">${[2, 3, 4, 5, 6].map(n => seg('duelGroups', n, n + '모둠', cfg('duelGroups'))).join('')}</div></div><div><h2>생각할 시간</h2><div class="seg">${[0, 60, 120, 180].map(n => seg('duelTime', n, n ? n / 60 + '분' : '재지 않기', cfg('duelTime'))).join('')}</div></div>` : `<div><h2>먼저 맞힌 사람에게 1점 더</h2><div class="seg">${seg('duelFirst', 0, '안 주기', cfg('duelFirst'))}${seg('duelFirst', 1, '주기', cfg('duelFirst'))}</div></div>`}</section>
      <p class="mini narrow">짝 대결은 태블릿이나 컴퓨터처럼 넓은 화면에서 할 수 있어요.</p><div class="act"><button class="main" data-b="go">대결 시작</button></div></main>`, 'duel'); back(home); app.style.setProperty('--c', '#1C5FA8'); app.style.setProperty('--p', '#E6F1FC');
    on('[data-b=home]', home); on('[data-k]', b => { const k = b.dataset.k, v = k === 'mode' ? b.dataset.v : +b.dataset.v; k in opt ? opt[k] = v : put(k, v); const y = scrollY; setup(); scrollTo(0, y); const f = $(`[data-k="${k}"][data-v="${v}"]`); if (f) f.focus({ preventScroll: true }); });
    on('[data-b=go]', () => { if (opt.mode === 'pair' && innerWidth < 700) { const m = $('.narrow'); m.classList.add('hot'); m.scrollIntoView({ block: 'center' }); return; } const L = build(cfg('duelCount')); opt.mode === 'pair' ? pair(L) : group(L); });
  }

  // ── 짝 대결 ──
  function pair(L) {
    const N = ['왼쪽', '오른쪽'], pts = [0, 0], full = L.length * (RULES.points[0] + cfg('duelFirst')), log = []; let i = 0, touched = false; ask();
    function ask() {
      const x = L[i], { p, S, u } = x, got = [null, null]; let open = false, doneAt = 0; paint(x);
      const boxBtn = (id, lab, c = '') => `<button class="box ${c}" data-id="${id}" aria-label="${lab}"></button>`, F = p.fields || [];
      const ins = F.map(f => `<div class="fld">${f.before !== undefined ? `<span>${f.before}</span>` : ''}${f.type === 'frac' ? `<span class="fbox">${boxBtn(f.k + 'w', '자연수 부분')}<span class="fv">${boxBtn(f.k + 'n', '분자')}<i></i>${boxBtn(f.k + 'd', '분모')}</span></span>` : boxBtn(f.k, '답 칸', 'w')}${f.after ? `<span>${f.after}</span>` : ''}</div>`).join('');
      const pad = ['7', '8', '9', '4', '5', '6', '1', '2', '3', F.some(f => f.dec) ? '.' : '', '0', 'del'].map(k => k ? `<button data-n="${k}" ${k === 'del' ? 'aria-label="지우기"' : ''}>${k === 'del' ? '⌫' : k}</button>` : '<span></span>').join('');
      const side = (s) => `<section class="side" data-side="${s}" aria-label="${N[s]}" style="--t:${COL[s]}"><h2>${N[s]}</h2><div class="body">${p.kind === 'pick' ? `<div class="opts one">${p.opts.map((o, k) => `<button data-o="${k}">${o.t}</button>`).join('')}</div>` : `<div class="ins">${ins}</div><div class="pad">${pad}</div>`}<p class="note" role="status" aria-live="polite"></p><div class="act">${p.kind === 'pick' ? '' : '<button class="main" data-a="ok">확인</button>'}<button class="ghost" data-a="skip">모르겠어요</button></div></div><div class="cover" hidden></div></section>`;
      go(`<header class="band" ${sky()}><button class="ghost" data-b="out">← 나가기</button><div class="fly l">${ball(0)}<b></b></div><i class="goal">도착</i><div class="fly r">${ball(1)}<b></b></div><span class="cnt">${i + 1} / ${L.length}</span></header>
        <main class="pairw">${side(0)}<section class="mid" style="background-image:url(${A(`art/r${u.no}.webp`)})"><div class="q">${p.q}</div><div class="scene"></div><div class="ans" hidden><div class="fb good"><b>풀이</b><div>${p.sol}</div></div><button class="main" data-b="next">${i + 1 < L.length ? '다음 문제' : '결과 보기'}</button></div></section>${side(1)}</main>`, 'duel pair'); const out = leave(() => touched); back(out); on('[data-b=out]', out); fly();
      const sc = S.scene($('.scene'), p) || {};
      const P = [0, 1].map(s => {
        const el = $(`[data-side="${s}"]`), boxes = $$('.box', el), txt = {}; let cur = 0, tries = 0, over = false; const max = p.kind === 'pick' && p.opts.length < 3 ? 1 : 2;
        const dec = (id) => (F.find(f => f.k === id) || {}).dec, draw = () => boxes.forEach((b, k) => { b.textContent = txt[b.dataset.id] || ''; b.classList.toggle('cur', k === cur); }), note = (t, c = '') => { const n = $('.note', el); n.textContent = t; n.className = 'note ' + c; };
        const end = (pt) => { if (over) return; over = true; if (pt && cfg('duelFirst') && !got.some(g => g && g.pt)) pt += 1; got[s] = { pt }; pts[s] += pt; beep(pt ? SND.ok : SND.no); fly(); $('.body', el).hidden = true; const c = $('.cover', el); c.hidden = false; c.innerHTML = `<strong>${pt ? '+' + pt + '점' : '0점'}</strong><p>${pt ? '맞았어요!' : '풀이를 함께 봐요.'}</p>${got[1 - s] ? '' : '<p class="wait">친구를 기다려요</p>'}`; if (got[0] && got[1]) reveal(); };
        const judge = (ok, why) => { touched = true; if (ok) return end(RULES.points[tries] || 0); tries++; if (tries >= max) return end(0); beep(SND.no); note(why || '다시 생각해 봐요. 한 번 더 할 수 있어요.', 'bad'); };
        const read = () => { const v = {}; let empty = false, odd = false; F.forEach(f => { if (f.type === 'frac') { const [w, a, d] = ['w', 'n', 'd'].map(k => txt[f.k + k] || ''); if (!w && !a && !d) empty = true; else if (!!a !== !!d || (d && +d === 0)) odd = true; v[f.k] = (+w || 0) + (a && +d ? a / d : 0); } else { const t = txt[f.k] || ''; if (!t) empty = true; v[f.k] = +t; } }); return { v, empty, odd }; };
        const act = { ok() { const { v, empty, odd } = read(); if (empty) return note('빈칸을 모두 채워 주세요.'); if (odd) return note('분자와 분모를 모두 써 주세요. 분모에는 0을 쓸 수 없어요.'); const res = S.check ? S.check(p, v) : { ok: MR.same(p, v) }; if (res.soft) return note(res.msg.replace(/<[^>]+>/g, '')); judge(res.ok); }, skip() { touched = true; end(0); } };
        boxes.forEach((b, k) => press(b, () => { cur = k; draw(); }));
        $$('[data-n]', el).forEach(b => press(b, () => { if (over) return; const id = boxes[cur].dataset.id, t = txt[id] || '', k = b.dataset.n; touched = true; if (k === 'del') txt[id] = t.slice(0, -1); else if (k === '.') { if (dec(id) && !t.includes('.')) txt[id] = (t || '0') + '.'; } else if (t.replace('.', '').length < 7) txt[id] = t === '0' ? k : t + k; draw(); }));
        $$('[data-a]', el).forEach(b => press(b, () => { if (!over) act[b.dataset.a](); }));
        $$('[data-o]', el).forEach(b => press(b, () => { if (over || b.disabled) return; b.disabled = true; b.classList.add('no'); judge(p.opts[+b.dataset.o].ok); })); draw(); return { end };
      });
      function reveal() { if (open) return; open = true; doneAt = Date.now(); log.push({ x, got: got.map(g => g.pt) }); $$('.wait').forEach(e => e.remove()); $('.ans').hidden = false; $('.pairw').classList.add('open'); if (sc.right) sc.right(true); $('[data-b=next]').scrollIntoView({ block: 'nearest' }); }
      press($('[data-b=next]'), () => { if (!open || (Date.now() - doneAt < RULES.nextWait && !(window.__test && window.__test.fast))) return; i++; i < L.length ? ask() : result(L, log, pts, N, full); });
      if (window.__test) window.__test.duel = { p, S, i, u: u.no, s: x.s, pts, mode: 'pair' };
    }
    function fly() { $$('.fly').forEach((e, s) => { e.style.setProperty('--f', Math.min(1, pts[s] / full)); $('b', e).textContent = `${N[s]} ${pts[s]}점`; e.setAttribute('aria-label', `${N[s]} ${pts[s]}점`); }); }
  }

  // ── 모둠 대결 ──
  function group(L) {
    const g = cfg('duelGroups'), N = Array.from({ length: g }, (_, k) => k + 1 + '모둠'), pts = N.map(() => 0), worth = (i) => i === L.length - 1 ? RULES.duelLast : 1, full = L.length - 1 + RULES.duelLast, log = []; let i = 0; ask();
    function ask() {
      stop(); const x = L[i], { p, S, u } = x, w = worth(i), hit = new Set(); let open = false, doneAt = 0; paint(x);
      go(`<header class="top"><button class="ghost" data-b="out">← 나가기</button><div class="ttl"><p>${u.no}단원 ${u.name}</p><b>${i + 1} / ${L.length}번 문제${w > 1 ? ` <mark>마지막 문제는 ${w}점!</mark>` : ''}</b></div><span class="tick" role="timer"></span></header>
        <main class="groupw"><section class="mid" style="background-image:url(${A(`art/r${u.no}.webp`)})"><div class="q">${p.q}</div>${p.kind === 'pick' ? `<div class="opts big">${p.opts.map((o, k) => `<div data-o="${k}"><em>${k + 1}</em>${o.t}</div>`).join('')}</div>` : ''}<div class="scene"></div><div class="ans" hidden><div class="fb good"><b>풀이</b><div>${p.sol}</div></div></div></section>
        <section class="skyw" ${sky()}><p class="tell">모둠판에 답을 쓰거나 그려요</p><div class="cols">${N.map((n, k) => `<button class="col" data-g="${k}" aria-pressed="false" disabled style="--t:${COL[k]}"><span class="air"><span class="up">${ball(k)}<b></b></span></span><em>${n}</em></button>`).join('')}</div><div class="act"><button class="main" data-b="show">정답 보기</button><button class="ghost" data-b="all" hidden>모두 맞음</button><button class="main" data-b="next" hidden>${i + 1 < L.length ? '다음 문제' : '결과 보기'}</button></div></section></main>`, 'duel group');
      const out = leave(() => log.length || open); back(out); on('[data-b=out]', out); const sc = S.scene($('.scene'), p) || {};
      const draw = () => $$('.col').forEach((c, k) => { const v = pts[k] + (hit.has(k) ? w : 0); c.style.setProperty('--f', v / full); $('b', c).textContent = v + '점'; c.classList.toggle('hit', hit.has(k)); c.setAttribute('aria-pressed', hit.has(k)); $('em', c).textContent = (hit.has(k) ? '✓ ' : '') + N[k]; }); draw();
      on('[data-g]', b => { const k = +b.dataset.g; hit.has(k) ? hit.delete(k) : (hit.add(k), beep(SND.ok)); draw(); }); on('[data-b=all]', () => { hit.size === g ? hit.clear() : N.forEach((_, k) => hit.add(k)); draw(); });
      on('[data-b=show]', () => { stop(); open = true; doneAt = Date.now(); $('.tick').textContent = ''; $('.ans').hidden = false; $('.tell').textContent = '맞힌 모둠을 눌러요'; $$('.col').forEach(c => c.disabled = false); $('[data-b=show]').hidden = true; $('[data-b=all]').hidden = $('[data-b=next]').hidden = false; if (p.kind === 'pick') $$('.opts>div').forEach(o => p.opts[+o.dataset.o].ok && o.classList.add('yes')); if (sc.right) sc.right(true); $('.groupw').classList.add('open'); const m = $('.mid'); m.scrollTop = m.scrollHeight; });
      on('[data-b=next]', () => { if (Date.now() - doneAt < RULES.nextWait && !(window.__test && window.__test.fast)) return; hit.forEach(k => pts[k] += w); log.push({ x, got: N.map((_, k) => hit.has(k) ? w : 0) }); i++; i < L.length ? ask() : result(L, log, pts, N, full); });
      if (cfg('duelTime')) { const t = $('.tick'), end = Date.now() + cfg('duelTime') * 1000, show = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); t.textContent = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '답을 들어 주세요!'; t.classList.toggle('low', s <= 10); if (!s) { stop(); beep(SND.end); } }; show(); clock = setInterval(show, 250); }
      if (window.__test) window.__test.duel = { p, S, i, u: u.no, s: x.s, pts, mode: 'group' };
    }
  }

  function result(L, log, pts, N, full) {
    stop(); beep(SND.end); const top = Math.max(...pts), win = N.filter((_, k) => pts[k] === top), all = win.length === N.length, isPair = N.length === 2 && N[0] === '왼쪽', best = isPair ? RULES.points[0] : 1;
    const miss = log.filter(l => l.got.some(v => v < best)); app.style.setProperty('--c', '#1C5FA8');
    go(`<header class="top"><button class="ghost" data-b="home">← 마을</button><div class="ttl"><h1>대결 결과</h1><p>${L.length}문제</p></div><span></span></header>
      <main class="dres"><section class="stand" ${sky()}><h2>${all ? (top ? '모두 비겼어요!' : '다음에 다시 해 봐요!') : `${win.join(', ')} ${win.length > 1 ? '함께 ' : ''}1등!`}</h2><div class="cols">${N.map((n, k) => `<div class="col ${pts[k] === top && !all ? 'win' : ''}" style="--t:${COL[k]};--f:${pts[k] / full}"><span class="air"><span class="up">${ball(k)}<b>${pts[k]}점</b></span></span><em>${n}</em></div>`).join('')}</div></section>
      <p class="score">${isPair ? '둘이' : '우리 반이'} 함께 모은 점수는 <b>${pts.reduce((a, b) => a + b, 0)}점</b>이에요.</p><div class="act"><button class="main" data-b="again">한 번 더</button><button class="ghost" data-b="set">대결 바꾸기</button></div>
      ${miss.length ? `<section class="miss"><h2>함께 다시 볼 문제</h2>${miss.map(l => `<details><summary>${l.x.p.q.replace(/<br>/g, ' ')}</summary><div>${l.x.p.sol}</div></details>`).join('')}</section>` : ''}</main>`, 'duel');
    back(setup); on('[data-b=home]', home); on('[data-b=set]', setup); on('[data-b=again]', () => { const X = build(cfg('duelCount')); isPair ? pair(X) : group(X); });
    if (window.__test) window.__test.duel = { done: true, pts };
  }
  return { setup, opt, pool, build };
};

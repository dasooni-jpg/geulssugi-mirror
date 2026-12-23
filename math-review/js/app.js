/* 화면 흐름: 마을 → 가게(단계 고르기) → 문제 → 결과 */
(function () {
  const app = document.getElementById('app'), U = MR.UNITS, KEY = 'daram-math-village-v1';
  const qs = new URLSearchParams(location.search), esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let mem = { star: {}, best: {}, set: {}, last: {} };
  try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장을 막아 둔 기기에서는 켜 둔 동안만 기억함 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* 위와 같음 */ } };
  const cfg = (k) => { if (k === 'count') { const n = +qs.get('n'); if (n >= 3 && n <= 20) return Math.floor(n); } if (k === 'duel' && qs.get('duel') === '1') return true; return mem.set[k] !== undefined ? mem.set[k] : RULES[k]; };
  const st = (u, s) => mem.star[u + '-' + s] || 0, unitStars = (u) => [1, 2, 3].reduce((a, s) => a + st(u, s), 0), allStars = () => U.reduce((a, u) => a + unitStars(u.no), 0);
  const starRow = (n, m = 3) => `<span class="stars" aria-label="별 ${m}개 중 ${n}개">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
  // 소리 (파일 없이 기기가 냄)
  let ac; const beep = (list) => { if (!cfg('sound')) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); let t = ac.currentTime; list.forEach(([f, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .7; }); } catch (e) { /* 소리를 못 내는 기기 */ } };
  const SND = { ok: [[660, .14], [880, .22]], no: [[240, .22]], end: [[523, .15], [659, .15], [784, .15], [1047, .3]] };
  // 태블릿의 '뒤로' 단추: 게임 밖으로 나가지 않고 앞 화면으로 감
  let backFn = null; const back = (f) => { backFn = f; try { if (f && history.state !== 'in') history.pushState('in', ''); } catch (e) { /* 기록을 못 쓰는 기기 */ } };
  addEventListener('popstate', () => { if (backFn) backFn(); });
  let keyFn = null; document.addEventListener('keydown', (e) => { if (keyFn && !e.ctrlKey && !e.metaKey && !e.altKey) keyFn(e); });
  const go = (html, cls = '') => { keyFn = null; app.className = cls; app.innerHTML = html; window.scrollTo(0, 0); };
  const on = (sel, f) => app.querySelectorAll(sel).forEach(b => b.onclick = () => f(b));

  function home() {
    const n = allStars(), nd = Math.min(MR.decor.length, Math.floor(n / RULES.decorEvery)), left = nd < MR.decor.length ? (nd + 1) * RULES.decorEvery - n : 0;
    go(`<header class="top"><div><h1>다람 수학 마을</h1><p>6학년 2학기 수학 복습</p></div><div class="tr"><span class="tot">★ ${n} / 54</span>${cfg('duel') ? '<button class="ghost vs" data-b="duel">대결</button>' : ''}<button class="ghost" data-b="lang" lang="${EN.on ? 'ko' : 'en'}">${EN.on ? '한국어' : 'English'}</button><button class="ghost" data-b="rec">내 기록</button><button class="ghost" data-b="set">설정</button></div></header>
      <main class="mapw">${MR.map(unitStars, n)}</main>
      <section class="list" aria-label="가게 고르기">${U.map(u => `<button class="card" data-u="${u.no}" style="--c:${u.color};--p:${u.pale}"><img src="${MR.A(`art/s${u.no}.webp`)}" alt=""><span><b>${u.no}. ${u.shop}</b><small>${u.name}</small></span><em>★ ${unitStars(u.no)}</em></button>`).join('')}</section>
      <footer class="next">${n ? '' : '가게를 눌러 문제를 풀어 보세요. '}${left ? `별을 ${left}개 더 모으면 마을에 <b>${MR.decor[nd]}</b>${MR.J.i(MR.decor[nd]).slice(MR.decor[nd].length)} 생겨요.` : '마을이 모두 꾸며졌어요!'}</footer>`, 'home'); back(null);
    on('[data-u]', b => shop(+b.dataset.u)); app.querySelectorAll('g[data-u]').forEach(g => g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shop(+g.dataset.u); } });
    on('[data-b=duel]', () => duel.setup()); on('[data-b=lang]', EN.swap); on('[data-b=rec]', record); on('[data-b=set]', settings);
  }
  function shop(no) {
    const u = U.find(x => x.no === no);
    go(`<header class="top"><button class="ghost" data-b="home">← 마을</button><div class="ttl"><h1>${u.shop}</h1><p>${u.no}단원 ${u.name}</p></div><span class="tot">★ ${unitStars(no)} / 9</span></header>
      <main class="shopw"><div class="hero"><img src="${MR.A(`art/s${no}.webp`)}" alt=""><p>${u.about}</p></div><div class="stages">${u.stages.map((s, i) => `<button class="stage" data-s="${i + 1}"><span class="no">${i + 1}단계</span><b>${s.name}</b><small>${s.goal}</small>${starRow(st(no, i + 1))}</button>`).join('')}</div></main>`, 'shop'); back(home);
    app.style.setProperty('--c', u.color); app.style.setProperty('--p', u.pale); on('[data-b=home]', home); on('[data-s]', b => play(no, +b.dataset.s));
  }

  // ── 문제 풀기 ──
  function play(no, sno, redo) {
    const u = U.find(x => x.no === no), S = u.stages[sno - 1], seed = +qs.get('seed') || (Date.now() ^ (Math.random() * 1e9)), r = MR.rng(seed), n = redo ? redo.length : Math.min(cfg('count'), S.distinct || 99);
    let probs = redo; if (!probs) { const deck = S.deck ? S.deck(r) : null, seen = new Set(); probs = Array.from({ length: n }, (_, i) => { let p; for (let k = 0; k < 40; k++) { p = S.make(r, i, deck); if (!seen.has(p.q + JSON.stringify(p.ans || '') + JSON.stringify(p.g || ''))) break; } seen.add(p.q + JSON.stringify(p.ans || '') + JSON.stringify(p.g || '')); return p; }); }
    const log = []; let i = 0;
    app.style.setProperty('--c', u.color); app.style.setProperty('--p', u.pale); next();
    function next() { if (i >= n) return result(u, sno, probs, log, !!redo); ask(probs[i]); }
    function ask(p) {
      let tries = 0, over = false, doneAt = 0, cur = 0; const txt = {}, boxes = [];
      (p.fields || []).forEach(f => f.type === 'frac' ? ['w', 'n', 'd'].forEach(s => boxes.push({ id: f.k + s, f, s })) : boxes.push({ id: f.k, f })); boxes.forEach(b => txt[b.id] = '');
      const boxBtn = (id, lab, c = '') => `<button class="box ${c}" data-id="${id}" aria-label="${lab}"></button>`;
      const inputs = (p.fields || []).map(f => `<div class="fld">${f.before !== undefined ? `<span>${f.before}</span>` : ''}${f.type === 'frac' ? `<span class="fbox">${boxBtn(f.k + 'w', '자연수 부분')}<span class="fv">${boxBtn(f.k + 'n', '분자')}<i></i>${boxBtn(f.k + 'd', '분모')}</span></span>` : boxBtn(f.k, (f.before || '') + ' 답 칸', 'w')}${f.after ? `<span>${f.after}</span>` : ''}</div>`).join('');
      const pad = p.fields ? `<div class="pad">${['7', '8', '9', '4', '5', '6', '1', '2', '3', p.fields.some(f => f.dec) ? '.' : '', '0', 'del'].map(k => k ? `<button data-k="${k}" ${k === 'del' ? 'aria-label="지우기"' : ''}>${k === 'del' ? '⌫' : k}</button>` : '<span></span>').join('')}</div>` : '';
      go(`<header class="top play"><button class="ghost" data-b="out">← 나가기</button><div class="ttl"><p>${u.shop} ${sno}단계</p><b>${redo ? '틀린 문제 다시 풀기' : S.name}</b></div><div class="dots" aria-label="${n}문제 중 ${i + 1}번째">${probs.map((_, k) => `<i class="${k < i ? 'd' + (log[k] ? log[k].pt : 0) : k === i ? 'now' : ''}"></i>`).join('')}<span>${i + 1}/${n}</span></div></header>
        <main class="playw"><section class="scene" style="background-image:url(${MR.A(`art/r${no}.webp`)})"></section><section class="panel"><div class="q">${p.q}</div>${p.kind === 'pick' ? `<div class="opts">${p.opts.map((o, k) => `<button data-o="${k}">${o.t}</button>`).join('')}</div>` : ''}<div class="ins ${p.fields && p.fields.length > 1 ? 'multi' : ''}">${inputs}</div>${p.fields && p.fields.some(f => f.type === 'frac') ? '<p class="mini">가분수나 약분하지 않은 분수로 써도 돼요.</p>' : ''}<div class="fb" role="status" aria-live="polite" hidden></div>${pad}<div class="act">${cfg('hint') ? '<button class="ghost" data-b="hint">힌트</button>' : ''}${p.kind === 'pick' ? '' : '<button class="main" data-b="ok">확인</button>'}<button class="main" data-b="next" hidden>${i + 1 < n ? '다음 문제' : '결과 보기'}</button></div></section></main>`, 'play');
      const el = (s) => app.querySelector(s), fb = el('.fb'), sc = S.scene(el('.scene'), p) || {};
      const paint = () => boxes.forEach((b, k) => { const x = app.querySelector(`[data-id="${b.id}"]`); x.textContent = txt[b.id]; x.classList.toggle('cur', k === cur && !over); });
      const press = (k) => { if (over || !boxes.length) return; const b = boxes[cur], s = txt[b.id]; if (k === 'del') txt[b.id] = s.slice(0, -1); else if (k === '.') { if (b.f.dec && !s.includes('.')) txt[b.id] = (s || '0') + '.'; } else if (s.replace('.', '').length < 7) txt[b.id] = s === '0' ? k : s + k; paint(); };
      const move = (d) => { cur = (cur + d + boxes.length) % boxes.length; paint(); };
      if (boxes.length) { cur = boxes.length === 3 && boxes[0].s === 'w' ? 0 : 0; paint(); on('.box', x => { cur = boxes.findIndex(b => b.id === x.dataset.id); paint(); }); on('[data-k]', x => press(x.dataset.k)); }
      keyFn = (e) => { if (/^[0-9.]$/.test(e.key)) { press(e.key); e.preventDefault(); } else if (e.key === 'Backspace') { press('del'); e.preventDefault(); } else if (boxes.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) { move(1); e.preventDefault(); } else if (boxes.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) { move(-1); e.preventDefault(); } else if (e.key === 'Enter' && !/^(BUTTON|G)$/i.test(e.target.tagName)) { const b = el('[data-b=next]'); over ? b.click() : el('[data-b=ok]') && el('[data-b=ok]').click(); e.preventDefault(); }
        else if (e.key === 'Enter' && e.target.matches && e.target.matches('.box,[data-k]')) { e.preventDefault(); if (!over) el('[data-b=ok]').click(); } };
      const read = () => { const v = {}; for (const f of p.fields) { if (f.type === 'frac') { const w = txt[f.k + 'w'], a = txt[f.k + 'n'], d = txt[f.k + 'd']; v[f.k] = !w && !a && !d ? null : (a && !d) || (!a && d) ? NaN : d && +d === 0 ? NaN : (+w || 0) + (a ? a / d : 0); } else v[f.k] = txt[f.k] === '' ? null : +txt[f.k]; } return v; };
      const msg = (t, c) => { fb.hidden = false; fb.className = 'fb ' + c; fb.innerHTML = t; if (fb.scrollIntoView && innerWidth < 900) fb.scrollIntoView({ block: 'nearest' }); };
      function finish(pt, mine) { over = true; doneAt = Date.now(); paint(); log.push({ pt, p, mine }); app.querySelector('.panel').classList.add('over'); el('[data-b=next]').hidden = false; const b = el('[data-b=ok]'); if (b) b.hidden = true; const h = el('[data-b=hint]'); if (h) h.hidden = true; const pd = el('.pad'); if (pd) pd.hidden = true; app.querySelectorAll('.opts button').forEach(x => x.disabled = true); el('[data-b=next]').focus({ preventScroll: true }); }
      function judge(res, v, mine) {
        if (over) return; if (res.soft) return msg(res.msg, 'soft');
        if (res.ok) { beep(SND.ok); const pt = RULES.points[tries] || 0; msg(`<b>${tries ? '다시 풀어 맞혔어요!' : '맞았어요!'}</b><div>${p.sol}</div>`, 'good'); if (sc.right) sc.right(true); return finish(pt, mine); }
        tries++; beep(SND.no);
        if (tries < 2) { msg(`<b>다시 생각해 봐요.</b><div>${res.msg || '한 번 더 풀어 보세요. 힌트를 봐도 좋아요.'}</div>`, 'bad'); if (sc.wrong) sc.wrong(v); return; }
        msg(`<b>정답을 함께 살펴봐요.</b><div>${p.sol}</div>`, 'bad'); if (sc.right) sc.right(false); finish(0, mine);
      }
      on('[data-o]', b => { const o = p.opts[+b.dataset.o]; b.classList.add(o.ok ? 'yes' : 'no'); b.disabled = true; if (!o.ok && tries === 1) app.querySelectorAll('[data-o]').forEach(x => { if (p.opts[+x.dataset.o].ok) x.classList.add('yes'); }); judge(o.ok ? { ok: true } : { msg: o.why }, null, o.t); });
      on('[data-b=ok]', () => { if (over) return; let v, res; if (p.kind === 'custom') { v = sc.value(); res = S.check(p, v); }
        else { v = read(); const z = Object.values(v); if (z.some(x => x === null)) return msg('빈칸을 모두 채워 주세요.', 'soft'); if (z.some(x => Number.isNaN(x))) return msg('분자와 분모를 모두 써 주세요. 분모에는 0을 쓸 수 없어요.', 'soft'); res = S.check ? S.check(p, v) : MR.same(p, v) ? { ok: true } : { msg: S.diag && S.diag(p, v) }; } judge(res, v); });
      on('[data-b=hint]', () => msg(`<b>힌트</b><div>${p.hint}</div>`, 'soft')); 
      // 확인을 두 번 빠르게 누르면 풀이를 못 보고 넘어가므로 잠깐 기다림
      on('[data-b=next]', () => { if (Date.now() - doneAt < RULES.nextWait && !(window.__test && window.__test.fast)) return; i++; next(); });
      const out = () => { if (!log.length || confirm('지금 나가면 이번에 푼 문제는 기록되지 않아요. 나갈까요?')) shop(no); else back(out); };
      on('[data-b=out]', out); back(out);
      if (window.__test) window.__test.cur = { p, S, sc, u: no, s: sno, i };
    }
  }
  function result(u, sno, probs, log, redo) {
    const k = u.no + '-' + sno, first = log.filter(l => l.pt === RULES.points[0]).length, ratio = log.reduce((a, l) => a + l.pt, 0) / (log.length * RULES.points[0]), before = allStars(), had = st(u.no, sno); let now;
    if (redo) { now = log.every(l => l.pt > 0) ? Math.min(3, had + RULES.retryBonus) : had; } else { now = RULES.starAt.filter(x => ratio >= x - 1e-9).length; const b = mem.best[k]; if (!b || first / log.length > b[0] / b[1]) mem.best[k] = [first, log.length]; mem.last[k] = [first, log.length]; }
    mem.star[k] = Math.max(had, now); save(); beep(SND.end);
    const miss = log.filter(l => l.pt < RULES.points[0]), dBefore = Math.floor(before / RULES.decorEvery), dNow = Math.min(MR.decor.length, Math.floor(allStars() / RULES.decorEvery)), got = dNow > dBefore ? MR.decor[dNow - 1] : '';
    go(`<header class="top"><button class="ghost" data-b="home">← 마을</button><div class="ttl"><h1>${redo ? '다시 풀기 결과' : '결과'}</h1><p>${u.no}단원 ${u.shop} ${sno}단계</p></div><span class="tot">★ ${allStars()} / 54</span></header>
      <main class="resw"><div class="res"><div class="bigstars">${starRow(redo ? mem.star[k] : now)}</div><p class="score"><b>${log.length}문제 중 ${first}문제</b>를 한 번에 맞혔어요.</p>${got ? `<p class="gift">마을에 <b>${got}</b>${MR.J.i(got).slice(got.length)} 생겼어요!</p>` : ''}${redo && now > had ? '<p class="gift">다시 풀어 별을 하나 더 얻었어요!</p>' : ''}
      <div class="act">${miss.length ? `<button class="main" data-b="redo">틀린 문제 다시 풀기 (${miss.length})</button>` : sno < 3 ? '<button class="main" data-b="nx">다음 단계로</button>' : '<button class="main" data-b="home">다른 가게 가기</button>'}<button class="ghost" data-b="again">새 문제로 한 번 더</button><button class="ghost" data-b="shop">단계 고르기</button></div></div>
      ${miss.length ? `<section class="miss"><h2>다시 볼 문제</h2>${miss.map(l => `<details><summary>${l.p.q.replace(/<br>/g, ' ')}</summary><div>${l.p.sol}</div></details>`).join('')}</section>` : ''}</main>`, 'result'); back(() => shop(u.no));
    on('[data-b=home]', home); on('[data-b=shop]', () => shop(u.no)); on('[data-b=again]', () => play(u.no, sno)); on('[data-b=nx]', () => play(u.no, sno + 1)); on('[data-b=redo]', () => play(u.no, sno, miss.map(l => l.p)));
  }
  function record() {
    go(`<header class="top"><button class="ghost" data-b="home">← 마을</button><div class="ttl"><h1>내 기록</h1><p>선생님께 이 화면을 보여 드려요</p></div><span class="tot">★ ${allStars()} / 54</span></header><main class="recw"><table class="rec"><thead><tr><th>단원</th><th>1단계</th><th>2단계</th><th>3단계</th></tr></thead><tbody>${U.map(u => `<tr><th>${u.no}. ${u.name}</th>${u.stages.map((s, i) => { const k = u.no + '-' + (i + 1), b = mem.best[k]; return `<td>${starRow(st(u.no, i + 1))}<small>${b ? `한 번에 ${b[0]}/${b[1]}` : '아직'}</small></td>`; }).join('')}</tr>`).join('')}</tbody></table><p class="mini">가장 잘한 기록이 보여요. 기록은 이 기기의 브라우저에만 남아요.</p></main>`, 'record'); back(home); on('[data-b=home]', home);
  }
  function settings() {
    const opt = (k, v, t) => `<button data-set="${k}" data-v='${JSON.stringify(v)}' class="${cfg(k) === v ? 'on' : ''}" aria-pressed="${cfg(k) === v}">${t}</button>`;
    go(`<header class="top"><button class="ghost" data-b="home">← 마을</button><div class="ttl"><h1>설정</h1><p>이 기기에만 적용돼요</p></div><span></span></header><main class="setw"><section><h2>한 단계 문제 수</h2><div class="seg">${[5, 8, 10].map(n => opt('count', n, n + '문제')).join('')}</div>${qs.get('n') ? '<p class="mini">지금은 주소에 적힌 문제 수가 먼저 쓰여요.</p>' : ''}</section><section><h2>힌트 단추</h2><div class="seg">${opt('hint', true, '보이기')}${opt('hint', false, '숨기기')}</div></section><section><h2>효과음</h2><div class="seg">${opt('sound', false, '끄기')}${opt('sound', true, '켜기')}</div></section><section><h2>대결 방식 (짝·모둠)</h2><div class="seg">${opt('duel', false, '숨기기')}${opt('duel', true, '보이기')}</div><p class="mini">${cfg('duel') ? '켜져 있어요. 마을 화면 위쪽의 [대결]을 눌러 시작해요.' : '지금은 꺼져 있어요. [보이기]를 누르면 마을 화면에 [대결] 단추가 생겨요.'}</p></section><section><h2>단원 바로 열기 주소</h2><p class="mini">학생에게 특정 단계를 바로 열어 주고 싶을 때 써요.</p><div class="seg wrap"><select id="lu" aria-label="단원">${U.map(u => `<option value="${u.no}">${u.no}단원 ${u.name}</option>`).join('')}</select><select id="ls" aria-label="단계"><option value="1">1단계</option><option value="2">2단계</option><option value="3">3단계</option></select></div><input id="lk" readonly aria-label="바로 열기 주소"></section><section><h2>기록 지우기</h2><button class="danger" data-b="wipe">별과 기록 모두 지우기</button></section></main>`, 'setting'); back(home);
    on('[data-b=home]', home); on('[data-set]', b => { mem.set[b.dataset.set] = JSON.parse(b.dataset.v); save(); settings(); if (b.dataset.set === 'sound') beep(SND.ok); });
    const lk = app.querySelector('#lk'), up = () => lk.value = location.href.split(/[?#]/)[0] + `?unit=${app.querySelector('#lu').value}&stage=${app.querySelector('#ls').value}${EN.on ? '&lang=en' : ''}`; app.querySelector('#lu').onchange = app.querySelector('#ls').onchange = up; up(); lk.onfocus = () => lk.select();
    on('[data-b=wipe]', () => { if (confirm('별과 기록을 모두 지울까요? 되돌릴 수 없어요.')) { mem = { star: {}, best: {}, last: {}, set: mem.set }; save(); home(); } });
  }
  const duel = MR.duel({ app, go, on, cfg, put: (k, v) => { mem.set[k] = v; save(); }, back, beep, SND, home, seed: +qs.get('seed') });
  const qu = +qs.get('unit'), qst = +qs.get('stage'); if (qu >= 1 && qu <= 6) { qst >= 1 && qst <= 3 ? play(qu, qst) : shop(qu); } else { home(); if (qs.get('duel') === '1') duel.setup(); }
  if (window.__test) Object.assign(window.__test, { play, shop, home, record, settings, duelSetup: duel.setup });
})();

/* 화면 전환, 재생기, 펜, QR. 주소 뒤 이름: #home · #u3 · #u3-2 · #u3-base (2학기는 u 대신 v) */
{
  // 인쇄한 QR 이 가리킬 주소. 실제로 올린 곳에서 열면 그 주소를 저절로 씀.
  const SITE = 'https://concept-study.daramnote.com/';
  const inClaude = /claude/.test(location.hostname), local = !/^https?:$/.test(location.protocol) || inClaude || /localhost|127\.0\.0\.1/.test(location.hostname);
  const EN = document.documentElement.lang === 'en', KEY = EN ? 'conceptbook.v2.en' : 'conceptbook.v2', Q = '?lang=en';
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const $ = (id) => document.getElementById(id), body = document.body;
  const site = () => saved.site || (local ? SITE + (EN ? Q : '') : location.origin + location.pathname + (location.search.includes('lang=en') ? Q : ''));
  document.querySelectorAll('.lang').forEach((a) => { a.onclick = () => { a.hash = location.hash; }; });   // 보던 그림 그대로 다른 말로
  const qrSvg = (text) => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M-2-2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#1b2230" d="${d}"/></svg>`; };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const thumb = (m) => svg(m, m.steps, m.base);

  // ── 책장 ──
  const spine = (u) => { use(u); return `<a class="cov ${u.id}" href="#${u.id}" style="${paint(u)}">${coverArt(u)}<span class="cn">${u.n}</span><b>${u.t}</b></a>`; };
  $('shelf').innerHTML = [1, 2].map((n) => `<section class="shelf s${n}">${UNITS.filter((u) => u.sem === n).map(spine).join('')}<h2>Semester ${n}</h2></section>`).join('');

  // ── 단원 ──
  let unitNow = null;
  function openUnit(u) {
    unitNow = u; use(u);
    $('un').textContent = `Grade 6 Math · Semester ${u.sem} · Unit ${u.n}`; $('ut').textContent = u.t; $('us').textContent = u.sub; $('uart').innerHTML = `<div class="cov ${u.id}">${coverArt(u)}</div>`;
    $('ulist').innerHTML = u.motions.map((m) => `<a href="#${m.id}">${thumb(m)}<b>${m.title}</b><span>${m.sub}</span></a>`).join('');
    $('ulv').innerHTML = Object.entries(LEVELS).map(([k, [n, d]]) => `<a href="#${u.id}-${k}"><div class="peek"><div>${bookPage(u, k)}</div></div><b>${n}</b><span>${d}</span></a>`).join('');
    qrs($('ulv'));
  }
  // 책의 첫 개념 쪽만 작게 보여 줌
  function bookPage(u, lv) { const v = VIEW[lv](u, u.pages[0]); return `<article class="page ${lv} ${u.id} p2 left" style="${paint(u)}">${v.html || v}</article>`; }

  // ── 재생기 ──
  let m = null, p = {}, s = 0, goal = 0, playing = false, last = 0, raf = 0, shown = -1;
  const SEC = 3.4;                       // 장면 하나에 걸리는 초(보통 빠르기)
  const speed = () => +$('speed').value;
  function draw() {
    $('stage').innerHTML = svg(m, s, p);
    const i = Math.max(0, Math.min(m.steps - 1, Math.ceil(s - .001) - 1));
    if (shown !== i) { shown = i; $('say').textContent = m.say(p)[i]; $('count').textContent = `${i + 1} / ${m.steps}`; [...$('ticks').children].forEach((t, j) => t.classList.toggle('on', j === i)); }
    $('seek').value = s; $('seek').style.setProperty('--p', `${s / m.steps * 100}%`);
  }
  function icon() { const t = playing ? "Pause" : s >= m.steps ? "Play again" : "Play"; $('play').dataset.on = playing ? '1' : ''; $('play').setAttribute('aria-label', t); $('play').title = t; }
  function tick(now) {
    raf = 0; if (!playing) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    s = Math.min(goal, s + dt * speed() / SEC); draw();
    if (s >= goal) { playing = false; icon(); return; }
    raf = requestAnimationFrame(tick);
  }
  function run(to) {
    goal = to; if (still) { s = goal; playing = false; draw(); icon(); return; }
    playing = true; last = performance.now(); icon(); if (!raf) raf = requestAnimationFrame(tick);
  }
  function stop() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (m) icon(); }
  const toggle = () => { if (playing) stop(); else { if (s >= m.steps) { s = 0; clearInk(); } run(m.steps); } };
  // 다음: 한 장면만 움직이고 멈춤(설명하며 넘기기)
  // 움직이는 중에 또 누르면 이 장면을 끝내고 다음 장면으로 넘어감
  const next = () => { const from = playing ? Math.ceil(s) || 1 : Math.floor(s + .001); if (from >= m.steps) { if (playing) { stop(); s = m.steps; draw(); icon(); } return; } s = from; run(from + 1); };
  const prev = () => { stop(); s = Math.max(1, Math.ceil(s - .001) - 1); shown = -1; draw(); icon(); };
  const jump = (i) => { stop(); s = i; shown = -1; run(i + 1); };

  function controls() {
    $('nums').innerHTML = m.set.map((q, i) => `<div class="num"><span>${q.name}</span><div><button type="button" data-i="${i}" data-d="-1" aria-label="Less: ${q.name}">−</button><output>${typeof p[q.k] === 'number' ? won(p[q.k]) : p[q.k]}${q.unit ? (q.unit === '%' ? '' : ' ') + q.unit : ''}</output><button type="button" data-i="${i}" data-d="1" aria-label="More: ${q.name}">+</button></div></div>`).join('');
  }
  $('nums').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const q = m.set[b.dataset.i], d = +b.dataset.d;
    if (q.list) { const at = q.list.indexOf(p[q.k]) + d; if (q.list[at] != null) p[q.k] = q.list[at]; }
    else p[q.k] = Math.max(q.min, Math.min(q.max, p[q.k] + d * q.step));
    if (m.fix) m.fix(p);
    (saved.nums ||= {})[m.id] = p; save();
    const sel = `[data-i="${b.dataset.i}"][data-d="${b.dataset.d}"]`; controls(); $('nums').querySelector(sel).focus();
    stop(); shown = -1; draw();
  };
  $('reset').onclick = () => { p = { ...m.base }; if (saved.nums) delete saved.nums[m.id]; save(); controls(); stop(); shown = -1; draw(); };
  $('play').onclick = toggle; $('next').onclick = next; $('prev').onclick = prev;
  $('seek').oninput = (e) => { stop(); s = +e.target.value; draw(); icon(); };
  $('ticks').onclick = (e) => { const b = e.target.closest('button'); if (b) jump(+b.dataset.i); };
  $('speed').onchange = () => { saved.speed = $('speed').value; save(); };
  if (saved.speed) $('speed').value = saved.speed;
  const small = () => { body.classList.remove('bigview'); $('bigt').textContent = "Full"; requestAnimationFrame(fitInk); };
  $('big').onclick = () => {
    if (body.classList.contains('bigview')) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); small(); return; }
    body.classList.add('bigview'); $('bigt').textContent = "Exit"; document.documentElement.requestFullscreen?.().catch(() => {}); requestAnimationFrame(fitInk);
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) small(); });
  $('qr').onclick = () => { $('qrimg').innerHTML = qrSvg(`${site()}#${m.id}`); $('qraddr').textContent = `${site()}#${m.id}`; $('qrbox').showModal(); };
  $('qrclose').onclick = () => $('qrbox').close();
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  addEventListener('keydown', (e) => {
    if (body.dataset.view !== 'motion' || $('qrbox').open || e.target.closest('input,select,button,a')) return;
    if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev();
  });

  // ── 펜: 그림 위에 쓰기(저장하지 않음). 점은 0~1 로 기억해 크기가 바뀌어도 자리를 지킴 ──
  const cv = $('ink'), cx = cv.getContext('2d'); let ink = [], line = null, color = '#e0312e';
  function fitInk() { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d; ink.forEach(stroke); }
  function stroke(q) { const w = cv.width, h = cv.height; cx.strokeStyle = q.c; cx.lineWidth = w / 210; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); q.p.forEach(([x, y], i) => { if (!i) { cx.moveTo(x * w, y * h); if (q.p.length === 1) cx.lineTo(x * w + .1, y * h); } else { const [a, b] = q.p[i - 1]; cx.quadraticCurveTo(a * w, b * h, (a + x) / 2 * w, (b + y) / 2 * h); } }); cx.stroke(); }
  function redraw() { cx.clearRect(0, 0, cv.width, cv.height); ink.forEach(stroke); }
  function clearInk() { ink = []; redraw(); }
  const spot = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); line = { c: color, p: [spot(e)] }; ink.push(line); redraw(); };
  cv.onpointermove = (e) => { if (!line) return; (e.getCoalescedEvents?.() || [e]).forEach((q) => line.p.push(spot(q))); redraw(); };
  cv.onpointerup = cv.onpointercancel = () => { line = null; };
  function penOn(on) { body.classList.toggle('writing', on); $('pen').setAttribute('aria-pressed', on); $('pens').hidden = !on; if (on) { stop(); fitInk(); } }
  $('pen').onclick = () => penOn(!body.classList.contains('writing'));
  $('pens').onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { color = b.dataset.c; $('pens').querySelectorAll('[data-c]').forEach((q) => q.classList.toggle('on', q === b)); } };
  $('pens').querySelectorAll('[data-c]').forEach((q, i) => { q.style.setProperty('--c', q.dataset.c); q.classList.toggle('on', !i); });
  $('undo').onclick = () => { ink.pop(); redraw(); }; $('wipe').onclick = clearInk;
  addEventListener('resize', () => { if (body.dataset.view === 'motion') fitInk(); });

  // ── 책 ──
  let bookNow = '';
  function qrs(root) { root.querySelectorAll('[data-qr]').forEach((q) => { q.innerHTML = qrSvg(`${site()}#${q.dataset.qr}`) + "<span>Moving picture</span>"; }); }
  function openBook(u, lv) {
    unitNow = u; bookNow = `${u.id}-${lv}`; use(u); document.title = `${u.t}: ${LEVELS[lv][0]} Concept Book`;
    $('bback').textContent = u.t; $('bback').href = `#${u.id}`; $('btitle').textContent = `${u.t} ${LEVELS[lv][0]}`; $('bdesc').textContent = `${u.pages.length + 2} A4 pages.`;
    $('lvs').innerHTML = Object.entries(LEVELS).map(([k, [n]]) => `<a href="#${u.id}-${k}"${k === lv ? ' aria-current="page"' : ''}>${n}</a>`).join('');
    $('pages').innerHTML = bookHtml(u, lv); $('site').value = site(); qrs($('pages'));
  }
  $('site').onchange = (e) => {
    let v = e.target.value.trim(); if (v && !/^https?:\/\//.test(v)) v = 'https://' + v;
    if (v) { try { const u = new URL(v); v = u.origin + u.pathname + (u.search.includes('lang=en') ? Q : ''); } catch { $('sitemsg').textContent = "That address could not be read. Enter an address that starts with https://."; return; } }
    saved.site = v; save(); $('sitemsg').textContent = "The QR codes now use the new address."; $('site').value = site(); qrs($('pages'));
  };
  // 클로드 미리보기 안에서는 인쇄 창이 열리지 않음
  if (inClaude) { $('print').hidden = true; $('printhow').textContent = "Printing does not work in this preview. Please print the PDF instead."; }
  $('print').onclick = () => window.print();

  // ── 주소 뒤 이름으로 화면 고르기 ──
  function show() {
    const id = location.hash.slice(1), hit = byId(id), bk = id.match(/^([uv]\d)-(easy|base|hard)$/), u = UNITS.find((q) => q.id === (bk ? bk[1] : id)); stop();
    if (id === 'book') { location.replace('#u4-base'); return; }
    if (body.classList.contains('bigview') && !hit) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); small(); }
    document.title = "Moving Math Concept Book";
    const now = hit ? hit.unit : u; body.setAttribute('style', now ? paint(now) : ''); body.dataset.view = hit ? 'motion' : bk ? 'book' : u ? 'unit' : 'home';
    if (hit) {
      m = hit; unitNow = m.unit; p = { ...m.base, ...(saved.nums?.[m.id] || {}) }; s = 0; shown = -1; document.title = m.title;
      $('mback').textContent = unitNow.t; $('mback').href = `#${unitNow.id}`; $('mbook').href = `#${unitNow.id}-base`;
      $('tabs').innerHTML = unitNow.motions.map((q) => `<a href="#${q.id}"${q === m ? ' aria-current="page"' : ''}>${q.title}</a>`).join(''); $('tabs').querySelector('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
      $('mt').textContent = m.title; $('ms').textContent = m.sub; $('seek').max = m.steps; $('ask').innerHTML = m.ask.map((q) => `<li>${q}</li>`).join('');
      $('ticks').innerHTML = Array.from({ length: m.steps }, (_, i) => `<button type="button" data-i="${i}" aria-label="Scene ${i + 1}"></button>`).join('');
      controls(); penOn(false); draw(); clearInk(); run(m.steps);
    } else if (bk) openBook(u, bk[2]); else if (u) openUnit(u);
    scrollTo(0, 0);
  }
  // 표지에서 단원으로 넘어갈 때 표지가 이어져 움직임
  function route() {
    if (still || !document.startViewTransition || document.hidden) return show();
    const id = location.hash.slice(1).slice(0, 2), from = body.dataset.view, card = document.querySelector(from === 'home' ? `#shelf .${id}` : '#none');
    if (card) card.style.viewTransitionName = 'cover';
    document.startViewTransition(() => { if (card) card.style.viewTransitionName = ''; show(); }).ready.catch(() => {});   // 빠르게 넘기면 앞 전환을 건너뜀
  }
  addEventListener('hashchange', route); show();
}

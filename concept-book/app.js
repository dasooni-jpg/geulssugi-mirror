/* 화면 전환, 재생기, QR */
{
  // 인쇄한 QR 이 가리킬 주소. 실제로 올린 곳에서 열면 그 주소를 저절로 씀.
  const SITE = 'https://concept-book.daramnote.com/';
  const local = !/^https?:$/.test(location.protocol) || /localhost|127\.0\.0\.1|claude/.test(location.hostname);
  const KEY = 'conceptbook.v1';
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const $ = (id) => document.getElementById(id);
  const site = () => saved.site || (local ? SITE : location.origin + location.pathname);
  const qrSvg = (text) => { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="QR 코드"><path fill="#fff" d="M-2-2h${n + 4}v${n + 4}h-${n + 4}z"/><path fill="#1b2230" d="${d}"/></svg>`; };

  // ── 첫 화면 ──
  $('list').innerHTML = MOTIONS.map((m) => `<a href="#${m.id}">${svg(m, m.steps, m.base)}<b>${m.title}</b><span>${m.sub}</span></a>`).join('');

  // ── 재생기 ──
  let m = null, p = {}, s = 0, goal = 0, playing = false, last = 0, raf = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEC = 3.4;                       // 장면 하나에 걸리는 초(보통 빠르기)
  const speed = () => +$('speed').value;
  let shown = -1;
  function paint() {
    $('stage').innerHTML = svg(m, s, p);
    const i = Math.max(0, Math.min(m.steps - 1, Math.ceil(s - .001) - 1));
    if (shown !== i) { shown = i; $('say').textContent = m.say(p)[i]; $('count').textContent = `${i + 1} / ${m.steps}`; }
    $('seek').value = s; $('seek').style.setProperty('--at', `${s / m.steps * 100}%`);
  }
  function icon() { $('play').dataset.on = playing ? '1' : ''; $('playt').textContent = playing ? '멈춤' : s >= m.steps ? '다시 보기' : '재생'; }
  function tick(now) {
    raf = 0; if (!playing) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    s = Math.min(goal, s + dt * speed() / SEC); paint();
    if (s >= goal) { playing = false; icon(); return; }
    raf = requestAnimationFrame(tick);
  }
  function run(to) {
    goal = to; if (still) { s = goal; playing = false; paint(); icon(); return; }
    playing = true; last = performance.now(); icon(); if (!raf) raf = requestAnimationFrame(tick);
  }
  function stop() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; if (m) icon(); }
  const toggle = () => { if (playing) stop(); else { if (s >= m.steps) s = 0; run(m.steps); } };
  // 다음 장면: 그 장면만 움직이고 멈춤(설명하며 넘기기)
  const next = () => { const from = Math.floor(s + .001); if (from >= m.steps) return; s = from; run(from + 1); };
  const prev = () => { stop(); s = Math.max(0, Math.ceil(s - .001) - 1); s = Math.max(s, 1); shown = -1; paint(); icon(); };

  function controls() {
    $('nums').innerHTML = m.set.map((q, i) => `<div class="num"><span>${q.name}</span><button type="button" data-i="${i}" data-d="-1" aria-label="${q.name} 줄이기">−</button><output>${won(p[q.k])}${q.unit ? ' ' + q.unit : ''}</output><button type="button" data-i="${i}" data-d="1" aria-label="${q.name} 늘리기">+</button></div>`).join('');
  }
  $('nums').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const q = m.set[b.dataset.i], d = +b.dataset.d;
    if (q.list) { const at = q.list.indexOf(p[q.k]) + d; if (q.list[at]) p[q.k] = q.list[at]; }
    else p[q.k] = Math.max(q.min, Math.min(q.max, p[q.k] + d * q.step));
    if (m.fix) m.fix(p);
    (saved.nums ||= {})[m.id] = p; save();
    const at = [b.dataset.i, b.dataset.d]; controls(); $('nums').querySelector(`[data-i="${at[0]}"][data-d="${at[1]}"]`).focus();
    stop(); shown = -1; paint();
  };
  $('reset').onclick = () => { p = { ...m.base }; if (saved.nums) delete saved.nums[m.id]; save(); controls(); stop(); shown = -1; paint(); };
  $('play').onclick = toggle; $('next').onclick = next; $('prev').onclick = prev;
  $('again').onclick = () => { stop(); s = 0; shown = -1; run(m.steps); };
  $('seek').oninput = (e) => { stop(); s = +e.target.value; paint(); icon(); };
  $('speed').onchange = () => { saved.speed = $('speed').value; save(); };
  if (saved.speed) $('speed').value = saved.speed;
  $('big').onclick = () => {
    const on = !document.body.classList.contains('bigview');
    document.body.classList.toggle('bigview', on); $('bigt').textContent = on ? '원래 크기' : '크게 보기';
    if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { document.body.classList.remove('bigview'); $('bigt').textContent = '크게 보기'; } });
  $('qr').onclick = () => { $('qrimg').innerHTML = qrSvg(`${site()}#${m.id}`); $('qraddr').textContent = `${site()}#${m.id}`; $('qrbox').showModal(); };
  $('qrclose').onclick = () => $('qrbox').close();
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  addEventListener('keydown', (e) => {
    if (document.body.dataset.view !== 'motion' || $('qrbox').open || e.target.closest('input,select,button,a')) return;
    if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev();
  });

  // ── 책 ──
  let made = false;
  function qrs() { document.querySelectorAll('[data-qr]').forEach((q) => { q.innerHTML = qrSvg(`${site()}#${q.dataset.qr}`) + '<span>움직이는 그림</span>'; }); }
  function openBook() { if (!made) { $('pages').innerHTML = bookHtml(); made = true; } $('site').value = site(); qrs(); }
  $('site').onchange = (e) => {
    let v = e.target.value.trim(); if (v && !/^https?:\/\//.test(v)) v = 'https://' + v;
    if (v) { try { const u = new URL(v); v = u.origin + u.pathname; } catch { $('sitemsg').textContent = '주소를 읽지 못했습니다. https://로 시작하는 주소를 넣어 주세요.'; return; } }
    saved.site = v; save(); $('sitemsg').textContent = 'QR을 새 주소로 바꾸었습니다.'; $('site').value = site(); qrs();
  };
  // 클로드 미리보기 안에서는 인쇄 창이 열리지 않음
  if (/claude/.test(location.hostname)) { $('print').hidden = true; $('printhow').textContent = '이 미리보기에서는 인쇄가 되지 않으니 함께 받은 PDF로 뽑아 주세요.'; }
  $('print').onclick = () => window.print();
  addEventListener('beforeprint', openBook);

  // ── 주소 뒤 # 이름으로 화면 고르기 ──
  function route() {
    const id = location.hash.slice(1), hit = byId(id); stop();
    document.body.classList.remove('bigview'); $('bigt').textContent = '크게 보기';
    document.body.dataset.view = hit ? 'motion' : id === 'book' ? 'book' : 'home';
    if (hit) {
      m = hit; p = { ...m.base, ...(saved.nums?.[m.id] || {}) }; s = 0; shown = -1;
      const at = MOTIONS.indexOf(m), nx = MOTIONS[at + 1], pv = MOTIONS[at - 1];
      $('mt').textContent = m.title; $('ms').textContent = m.sub; $('mp').textContent = `개념북 ${m.page + 1}쪽`;
      $('seek').max = m.steps; $('ask').innerHTML = m.ask.map((q) => `<li>${q}</li>`).join('');
      $('go').innerHTML = (pv ? `<a href="#${pv.id}">이전 그림<b>${pv.title}</b></a>` : '<span></span>') + (nx ? `<a class="n" href="#${nx.id}">다음 그림<b>${nx.title}</b></a>` : '');
      controls(); paint(); run(m.steps);
    } else if (id === 'book') openBook();
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route); route();
}

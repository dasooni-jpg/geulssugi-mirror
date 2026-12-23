// 세 화면이 함께 쓰는 도구. 옛 태블릿에서도 열리도록 ?. 와 ?? 를 쓰지 않음
import qrcode from './qr.js';
export function $(s, r) { return (r || document).querySelector(s); }
export const tr = t => (window.mathTr ? window.mathTr(t) : typeof t === 'string' ? t.replace(/’(?=[\uAC00-\uD7A3])/g, '’\u2060') : t); // 따옴표와 조사가 줄바꿈으로 떨어지지 않게 붙임. 영어로 볼 때만 옮김 (lang.js, en.js)
export const en = window.mathLang === 'en' ? '&lang=en' : ''; // 영어로 연 선생님의 학생·칠판 주소에도 영어를 이어 줌
export function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = tr(text); return e; }
export function own(e, name) { e.textContent = name; return e; } // 별명처럼 학생이 쓴 글은 옮기지 않음
/* 서버가 보낸 글(문제·까닭·오류)을 받자마자 옮김. 별명(name)은 그대로 둠 */
function put(v) { if (typeof v === 'string') return tr(v); if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { if (k !== 'name') v[k] = put(v[k]); }); return v; }
const came = v => (window.mathTr ? put(v) : v);
export function html(tag, cls, h) { const e = el(tag, cls); e.innerHTML = h; return e; } // 서버가 만든 문제 글에만 씀
export function button(text, cls, fn) { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }
export function fill(box, kids) { box.textContent = ''; kids.forEach(function (k) { if (k) box.appendChild(k); }); return box; }
export const teamName = t => (t + 1) + '모둠';
export const tag = t => el('span', 'tag tm tm' + t, teamName(t));
export const castle = t => { const i = el('i', 'cas tmc'); i.style.setProperty('--i', t); return i; }; // 모둠 성 그림
export const pet = (t, cls) => { const i = el('i', 'pet ' + (cls || '')); i.style.setProperty('--i', t); return i; }; // 모둠 동물 그림
{ const im = new Image(); im.onload = function () { document.documentElement.classList.add('art'); }; im.src = 'tiles.webp?v=2'; } // 그림을 읽은 뒤에만 그림 옷을 입힘
export function mmss(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
export function qr(text) { // 학생 접속 주소를 QR코드 그림으로 만듦
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
  const b = el('div'); b.innerHTML = '<svg class="qr" role="img" aria-label="' + tr('학생 접속 QR코드') + '" shape-rendering="crispEdges" viewBox="0 0 ' + n + ' ' + n + '"><path d="' + d + '"/></svg>'; return b.firstChild;
}
export const store = {
  get(area, k) { try { return JSON.parse(window[area].getItem(k)); } catch (e) { return null; } },
  set(area, k, v) { try { if (v === null) window[area].removeItem(k); else window[area].setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 기기 */ } },
};
export async function api(path, body) {
  try {
    const r = await fetch(path, body ? { method: 'POST', body: JSON.stringify(body) } : undefined), v = await r.json();
    if (!r.ok && !v.error) v.error = '서버에 문제가 생겼어요'; v.status = r.status; return came(v);
  } catch (e) { return { error: tr('인터넷 연결을 확인해 주세요'), status: 0 }; }
}

/* 서버가 준 남은 밀리초를 기기 안의 흐른 시간으로만 줄여 나감 (기기 시계가 틀려도 됨) */
export const since = s => (s.phase === 'play' ? performance.now() - s.got : 0);
export const left = s => Math.max(0, s.msLeft - since(s));

/* ── 연결: 끊기면 저절로 다시 이음 ── */
export function connect(room, hello, on) {
  let ws = null, dead = false, resting = false, act = true, tries = 0, heard = 0, timer = 0, n = 0; const wait = {};
  const banner = el('div', 'banner', '다시 연결하는 중이에요'); banner.hidden = true; banner.setAttribute('role', 'status'); document.body.appendChild(banner);
  // 오래 쓰지 않아 서버가 내보낸 화면. 저절로 다시 붙지 않고 [돌아가기]를 눌러야 이어짐
  const rest = el('div', 'napbox'), card = el('div', 'card'); rest.hidden = true; rest.setAttribute('role', 'dialog'); rest.setAttribute('aria-modal', 'true');
  const backBtn = button('돌아가기', 'btn go', function () { resting = false; rest.hidden = true; act = true; tries = 0; open(); });
  card.appendChild(el('p', '', '오랫동안 쓰지 않아 연결을 쉬고 있어요')); card.appendChild(backBtn); rest.appendChild(card); document.body.appendChild(rest);
  function sleep() { resting = true; clearTimeout(timer); const w = ws; ws = null; if (w) { w.onclose = null; w.close(); } lose(); banner.hidden = true; rest.hidden = false; backBtn.focus(); }
  function lose() { Object.keys(wait).forEach(function (k) { const f = wait[k]; delete wait[k]; f({ error: tr('연결이 끊겼어요. 다시 해 주세요'), lost: true }); }); } // 답을 기다리던 일을 모두 풀어 줌
  function stop() { dead = true; clearTimeout(timer); clearInterval(beat); banner.remove(); rest.remove(); if (ws) ws.close(); lose(); }
  function open() {
    if (dead || resting) return;
    clearTimeout(timer);
    const w = ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/ws?room=' + room); heard = performance.now();
    w.onopen = function () { w.send(JSON.stringify(Object.assign({ t: 'hello', rest: 1, act: act ? 1 : 0 }, hello))); };
    w.onmessage = function (e) {
      if (w !== ws) return;
      heard = performance.now(); if (e.data === 'pong') return;
      const m = came(JSON.parse(e.data));
      if (m.t === 'state') { tries = 0; act = false; banner.hidden = true; m.got = performance.now(); on.state(m); }
      else if (m.t === 'reply') { const f = wait[m.id]; delete wait[m.id]; if (f) f(m); }
      else if (m.t === 'rest') sleep();
      else if (m.t === 'gone' || m.t === 'closed') { stop(); on[m.t](); }
    };
    w.onclose = function () { if (w === ws) again(); };
  }
  async function again() {
    if (dead || resting) return; ws = null;
    lose(); tries++; if (tries > 1) banner.hidden = false;
    if (tries % 3 === 2) { const r = await api('/api/room?room=' + room); if (dead) return; if (r.status === 404) { stop(); on.closed(); return; } }
    clearTimeout(timer); timer = setTimeout(open, Math.min(5000, 300 * Math.pow(2, tries)) * (.7 + Math.random() * .6));
  }
  function drop() { const w = ws; ws = null; if (w) { w.onclose = null; w.close(); } again(); }
  const beat = setInterval(function () { if (!ws) return; if (performance.now() - heard > 25000) drop(); else if (ws.readyState === 1) ws.send('ping'); }, 8000);
  document.addEventListener('visibilitychange', function () { if (!dead && !document.hidden && ws && ws.readyState === 1) { ws.send('ping'); const h = heard; setTimeout(function () { if (!dead && heard === h) drop(); }, 3000); } });
  open();
  return {
    stop,
    send(m) { return new Promise(function (ok) { if (!ws || ws.readyState !== 1) { ok({ error: tr('연결이 끊겼어요. 잠시만 기다려 주세요'), lost: true }); return; } const id = ++n; wait[id] = ok; ws.send(JSON.stringify(Object.assign({}, m, { id }))); }); },
  };
}

/* ── 지도 ── */
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f5b921" stroke="#14304a" stroke-width="1.4" stroke-linejoin="round" d="M12 2.2l2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8z"/></svg>';
export function makeMap(box, onPick) {
  let cells = null, state = null, lastLog = null, size = 0;
  box.classList.add('map');
  function build(s) {
    box.textContent = ''; box.appendChild(html('div', 'sail', '<i class="boat"></i><i class="boat two"></i>')); box.appendChild(html('div', 'sail over', '<i class="cloud"></i><i class="cloud two"></i>')); // 꾸밈: 배와 구름 그림자
    box.style.gridTemplateColumns = 'repeat(' + s.W + ', auto)';
    cells = s.owner.map(function (_, i) { const c = el(onPick ? 'button' : 'div', 'cell'); if (onPick) { c.type = 'button'; c.onclick = function () { onPick(i); }; } box.appendChild(c); return { e: c, key: '' }; });
  }
  function fit() { if (!state) return; const w = box.clientWidth, h = box.clientHeight || 1e4, edge = Math.min(w, h) > 560 ? 1.4 : .7, c = Math.max(box.closest && box.closest('.solving') ? 8 : 18, Math.floor(Math.min(w / (state.W + edge), h / (state.H + edge * 2)))); // 섬 둘레가 보이게 여백을 둠
    if (c !== size) { size = c; box.style.setProperty('--c', c + 'px'); } }
  function draw(s) {
    state = s; if (!cells) build(s); fit(); box.classList.toggle('still', s.scenery === false);
    const me = s.me, can = me ? me.can : [], gone = since(s), aims = {}, late = {}, fresh = {};
    s.aims.concat(s.waits).forEach(function (a) { (aims[a[1]] = aims[a[1]] || []).push(a[0]); }); s.late.forEach(function (a) { late[a[1]] = 1; });
    if (lastLog !== null) s.log.forEach(function (l) { if (l.id > lastLog && l.kind !== 'explain') fresh[l.cell] = 1; });
    lastLog = s.log.length ? s.log[s.log.length - 1].id : 0;
    cells.forEach(function (c, i) {
      const o = s.owner[i], star = s.star.indexOf(i) >= 0, home = s.base.indexOf(i) >= 0, lock = Math.ceil(((s.safe[i] || 0) - gone) / 1000), pick = can.indexOf(i) >= 0, mine = me && me.aim && me.aim.cell === i, a = aims[i] || [];
      const cls = 'cell' + (o >= 0 ? ' own tm tm' + o : '') + (home ? ' home' + (me && s.base[me.team] === i ? ' mybase' : '') : '') + (star ? ' star' : '') + ' v' + '0102103014051020'[(i * 7 + Math.floor(i / s.W) * 5 + (i * i) % 11) % 16] + (pick ? ' can' + (lock > 0 ? ' shut' : '') : '') + (mine ? ' mine' : '');
      const key = cls + '|' + lock + '|' + a.join() + '|' + (late[i] || '');
      if (key !== c.key) {
        c.key = key; c.e.className = cls + (c.pop ? ' pop' : '');
        c.e.innerHTML = (star ? STAR : '') + (o >= 0 ? '<span class="no">' + (o + 1) + '</span>' : '') + a.slice(0, 3).map(function (t) { return '<span class="aim tm' + t + '"></span>'; }).join('') + (lock > 0 && !home ? '<span class="lock">' + lock + '</span>' : late[i] ? '<span class="lock">' + tr('곧') + '</span>' : '');
        c.e.setAttribute('aria-label', tr((Math.floor(i / s.W) + 1) + '째 줄 ' + (i % s.W + 1) + '번 칸, ' + (star ? '별 칸, ' : '') + (home ? '본부, ' : '') + (o >= 0 ? teamName(o) + ' 땅' : '빈 칸') + (pick ? ', 노릴 수 있음' : '')));
        if (onPick) c.e.tabIndex = pick ? 0 : -1;
      }
      if (fresh[i]) { c.e.classList.remove('pop'); void c.e.offsetWidth; c.e.classList.add('pop'); c.pop = true; setTimeout(function () { c.pop = false; c.e.classList.remove('pop'); }, 600); }
    });
  }
  window.addEventListener('resize', function () { size = 0; fit(); });
  return { draw, fit, tick() { if (state) draw(state); } };
}

/* ── 문제 보여 주기 (누를 수 없는 모양) ── */
export function problemView(p) {
  const box = el('div', 'stack'); box.appendChild(html('div', 'q', p.text));
  const list = p.input.lines || p.input.options;
  if (list) { const ul = el('ol', 'lines'); list.forEach(function (t, i) { ul.appendChild(html('li', 'line', '<b class="i">' + (i + 1) + '</b>' + t)); }); box.appendChild(ul); }
  return box;
}
export function answerText(p, a) {
  if (p.input.type === 'frac') return '<span class="fr"><span class="n">' + a.n + '</span><span class="d">' + a.d + '</span></span>';
  if (p.input.type === 'num') return Number(a.v).toLocaleString('en-US', { maximumFractionDigits: 6 });
  if (p.input.type === 'choice') return tr((a.i + 1) + '번') + ' ' + p.input.options[a.i];
  return tr((a.line + 1) + '번째 줄');
}
export function solutionView(p, a, steps) { return html('div', 'sol', '<p>' + tr('정답') + ' ' + answerText(p, a) + '</p>' + steps.map(function (t) { return '<p>' + t + '</p>'; }).join('')); }
export function rankView(ranks) {
  const ul = el('ol', 'lines ranks');
  ranks.forEach(function (r) { const li = el('li', 'line rank' + (r.rank === 1 ? ' first' : '')); li.appendChild(el('b', 'i', r.rank + '위')); li.appendChild(castle(r.team)); li.appendChild(tag(r.team)); li.appendChild(el('span', 'pt num', r.score + '칸')); ul.appendChild(li); });
  return ul;
}

/* ── 구석 단추: 다람노트로 가기, 언어 바꾸기 (게임 화면에서는 common.css 가 숨김) ── */
{
  if (window.mathTr) window.mathTr.page();
  const box = el('div', 'corner'), eng = !!en, home = el('a', '', '← 🐿️ 다람노트'), lang = button('', '', function () {
    const q = location.search.replace(/[?&]lang=[a-z]*/g, '').replace(/^&/, '?'); location.href = location.pathname + (q ? q + '&' : '?') + 'lang=' + (eng ? 'ko' : 'en');
  });
  home.href = 'https://daramnote.com/' + (eng ? 'en' : ''); own(lang, eng ? '한국어' : 'English'); lang.lang = eng ? 'ko' : 'en'; box.appendChild(home); box.appendChild(lang);
  const head = $('#setup .quick'); if (head) box.className = 'corner top'; (head || document.body).appendChild(box); // 교사 화면은 아래에 방 열기 칸이 붙어 있어 위에 둠
}
/* ── 다람노트 열람 집계: 기기마다 만든 무작위 번호와 주소만 보냄 (별명·방 번호는 보내지 않음). 실제 주소에서만 켜짐 ── */
if (/\.(daramnote\.com|workers\.dev)$/.test(location.hostname) && !navigator.webdriver) {
  const key = 'dn_open:' + location.pathname, from = (/^https?:\/\/([^/:]+)/.exec(document.referrer) || [])[1] || '';
  if (!store.get('sessionStorage', key) && from !== location.hostname) {
    store.set('sessionStorage', key, 1); let id = ''; try { id = localStorage.getItem('dn_vid') || ''; } catch (e) { /* 저장이 막힌 기기 */ }
    if (!/^[a-z0-9]{12,40}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b % 36).toString(36)).join(''); try { localStorage.setItem('dn_vid', id); } catch (e) { /* 저장이 막힌 기기 */ } }
    fetch('/api/open', { method: 'POST', keepalive: true, body: JSON.stringify({ v: id, k: 'open', u: location.origin + location.pathname, r: /(^|\.)daramnote\.com$/.test(from) ? 'dn' : 'direct' }) }).catch(function () {});
  }
}

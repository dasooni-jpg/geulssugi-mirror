/* 화면 도우미: 요소 만들기 · 알림 · 창 · 메뉴 */
(function (G) {
'use strict';
const DC = G.DC;
const $ = DC.$ = (s, r = document) => r.querySelector(s);
const h = DC.h = (tag, p, ...kids) => {
  const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' ');
  for (const k in p || {}) { const v = p[k]; if (v == null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style' && typeof v === 'object') { for (const q in v) q.startsWith('--') ? e.style.setProperty(q, v[q]) : e.style[q] = v[q]; } else if (k === 'data') Object.assign(e.dataset, v); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); return e;
};
DC.ib = (icon, title, on, o = {}) => h('button.ib' + (o.cls ? '.' + o.cls : ''), { type: 'button', title, 'aria-label': title, onclick: on, html: DC.icon(icon, o.size || 18) + (o.text ? `<span>${o.text}</span>` : ''), ...(o.p || {}) });
DC.btn = (text, on, o = {}) => h('button.btn' + (o.cls ? '.' + o.cls : ''), { type: 'button', onclick: on, html: (o.icon ? DC.icon(o.icon, 16) : '') + `<span>${text}</span>`, ...(o.p || {}) });
DC.toast = (msg, o = {}) => { const box = $('#toasts'), t = h('div.toast' + (o.bad ? '.bad' : ''), { role: 'status' }, h('span', {}, msg)); if (o.act) t.append(h('button', { type: 'button', onclick: () => { o.act[1](); t.remove(); } }, o.act[0])); box.append(t); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 300); }, o.ms || (o.bad ? 7000 : 3200)); return t; };
DC.modal = (o) => {
  const back = document.activeElement, el = h('div.modal' + (o.cls ? '.' + o.cls : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title }), wrap = h('div.mwrap', {}, el), close = () => { if (!wrap.isConnected) return; wrap.remove(); document.removeEventListener('keydown', key, true); o.onclose && o.onclose(); back && back.focus && back.focus({ preventScroll: true }); };
  const key = (e) => { if (e.key === 'Escape' && !o.lock) { e.stopPropagation(); e.preventDefault(); close(); } else if (!wrap.contains(e.target)) e.stopPropagation(); }; wrap.addEventListener('keydown', (e) => e.stopPropagation()); // 창 안의 글쇠는 창까지만, 편집 단축키로는 번지지 않게
  el.append(h('header', {}, h('h2', {}, o.title), o.lock ? null : DC.ib('x', '닫기', close)), h('div.mbody', {}, o.body), o.foot ? h('footer', {}, o.foot) : ''); wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap && !o.lock) close(); });
  document.addEventListener('keydown', key, true); document.body.append(wrap); const f = el.querySelector('[autofocus],input,textarea,select,.btn.pri'); (f || el).focus && (f || el).focus({ preventScroll: true }); return { el, close, body: $('.mbody', el) };
};
DC.ask = (title, msg, ok = '확인', bad) => new Promise((r) => { let v = false; const m = DC.modal({ title, cls: 'small', body: h('p', {}, msg), foot: [DC.btn('취소', () => m.close()), DC.btn(ok, () => { v = true; m.close(); }, { cls: bad ? 'danger' : 'pri' })], onclose: () => r(v) }); });
/* 되돌릴 수 없는 일: 확인 문구를 직접 적어야 단추가 켜짐 */
DC.askType = (title, msg, word) => new Promise((r) => { let v = false; const i = h('input', { type: 'text', autocomplete: 'off', placeholder: word, 'aria-label': `확인 문구 ${word}` }), ok = DC.btn(word, () => { v = true; m.close(); }, { cls: 'danger' }), s = () => { ok.disabled = i.value.trim() !== word; }; i.addEventListener('input', s); i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && !ok.disabled) ok.click(); }); s(); const m = DC.modal({ title, cls: 'small', body: [h('p', {}, msg), h('label.field', {}, `지우려면 「${word}」라고 적을 것`, i)], foot: [DC.btn('취소', () => m.close()), ok], onclose: () => r(v) }); i.focus(); });
DC.prompt = (title, val, label = '이름') => new Promise((r) => { let v = null; const i = h('input', { type: 'text', value: val, 'aria-label': label, maxlength: '80' }), go = () => { v = i.value.trim(); m.close(); }; i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) go(); }); const m = DC.modal({ title, cls: 'small', body: h('label.field', {}, label, i), foot: [DC.btn('취소', () => m.close()), DC.btn('저장', go, { cls: 'pri' })], onclose: () => r(v) }); i.select(); });
DC.busy = (title, cancel = true) => { const ac = new AbortController(), bar = h('i'), txt = h('span.dim', {}, '준비 중'), m = DC.modal({ title, lock: true, cls: 'small', body: [h('div.bar', {}, bar), txt], foot: cancel ? [DC.btn('취소', () => ac.abort())] : null }); return { signal: ac.signal, set: (p, t) => { bar.style.width = Math.round(p * 100) + '%'; txt.textContent = t || Math.round(p * 100) + '%'; }, close: m.close }; };
let menuEl = null; DC.closeMenu = () => { if (menuEl) { menuEl.remove(); menuEl = null; } };
DC.menu = (x, y, items) => { DC.closeMenu(); menuEl = h('div.menu', { role: 'menu' }, items.filter(Boolean).map((i) => i === '-' ? h('hr') : h('button' + (i.bad ? '.bad' : ''), { type: 'button', role: 'menuitem', disabled: !!i.off, onclick: () => { DC.closeMenu(); i.on(); }, html: `${i.icon ? DC.icon(i.icon, 16) : '<svg width="16" height="16"></svg>'}<span>${i.t}</span>${i.k ? `<kbd>${i.k}</kbd>` : ''}` }))); document.body.append(menuEl); const r = menuEl.getBoundingClientRect(); menuEl.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px'; menuEl.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 6)) + 'px'; };
document.addEventListener('pointerdown', (e) => { if (menuEl && !menuEl.contains(e.target)) DC.closeMenu(); }, true);
DC.pick = (accept, multi) => new Promise((r) => { const i = h('input', { type: 'file', accept, multiple: !!multi, style: 'display:none' }); i.onchange = () => { r([...i.files]); i.remove(); }; i.oncancel = () => { r([]); i.remove(); }; document.body.append(i); i.click(); });
/* 파일 저장. 아티팩트 안에서는 전용 통로를 씀 */
DC.save = async (blob, name) => {
  if (G.claude && G.claude.use) { try { const d = await G.claude.use('downloads'); if (d) { await d.save({ filename: name, data: blob }); return true; } } catch (e) { console.warn(e); return false; } }
  const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
};
DC.size = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + 'GB' : b > 1e6 ? (b / 1e6).toFixed(b > 1e7 ? 0 : 1) + 'MB' : Math.max(1, Math.round(b / 1e3)) + 'KB';
DC.fileName = (s) => (s || '영상').replace(/[\\/:*?"<>|]+/g, ' ').trim() || '영상';
/* 끌기 도우미 */
DC.drag = (e, move, up) => { const id = e.pointerId, mv = (q) => { if (q.pointerId === id) move(q); }, end = (q) => { if (q.pointerId !== id) return; G.removeEventListener('pointermove', mv); G.removeEventListener('pointerup', end); G.removeEventListener('pointercancel', end); up && up(q); }; G.addEventListener('pointermove', mv); G.addEventListener('pointerup', end); G.addEventListener('pointercancel', end); };
})(globalThis);

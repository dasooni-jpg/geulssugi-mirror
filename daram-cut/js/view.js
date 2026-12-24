/* 미리보기: 재생 · 화면 위에서 옮기고 키우기 · 글자 바로 고치기 */
(function (G) {
'use strict';
const DC = G.DC, { $, h, ib } = DC, A = DC.app;
const V = DC.view = {
  playing: false, loop: false, q: 1, rect: { x: 0, y: 0, w: 1, h: 1 }, guides: [], stopAt: null,
  init() {
    this.cv = $('#pv'); this.st = $('#stage'); this.g = $('#giz'); this.en = new DC.Engine(this.cv); this.en.onlate = () => this.changed(); this.en.c.onrestore = () => { this.en.drop(); this.changed(); };
    this.pl = new DC.Player((id) => DC.Media.get(id)); this.small = h('canvas'); DC.Media.paused = () => this.playing;
    $('#bar').append(
      h('div', {}, h('div.time', { id: 'tm' }), ib('chevron-down', '화면 비율', (e) => this.ratioMenu(e), { p: { id: 'rbtn' }, size: 13, text: '16:9' })),
      h('div', {}, ib('skip-back', '앞 이음매로 (↑)', () => A.jump(-1), { cls: 'no-m' }), h('button', { id: 'play', type: 'button', title: '재생 (Space)', 'aria-label': '재생', onclick: () => this.toggle(), html: DC.icon('play', 20) }), ib('skip-forward', '다음 이음매로 (↓)', () => A.jump(1), { cls: 'no-m' })),
      h('div', {}, h('div', { id: 'lev', title: '소리 크기' }, h('i')), ib('refresh-cw', '되풀이 재생', (e) => { this.loop = !this.loop; e.currentTarget.classList.toggle('on', this.loop); }, { size: 16, cls: 'no-m' }), ib('camera', '지금 화면을 사진으로 저장', () => A.frame(), { size: 17, cls: 'no-m' }), ib('gauge', '미리보기 화질', (e) => { const r = e.currentTarget.getBoundingClientRect(); DC.menu(r.left, r.top - 130, [['또렷하게', 1], ['보통', .6], ['빠르게 (느린 컴퓨터)', .35]].map(([t, q]) => ({ t, icon: this.q === q ? 'check' : '', on: () => { this.q = q; this.fit(); } }))); }, { size: 17, cls: 'no-m' }), ib('maximize', '큰 화면으로 보기 (F)', () => this.full(), { size: 17 })));
    new ResizeObserver(() => this.fit()).observe(this.st); this.st.addEventListener('pointerdown', (e) => this.down(e)); this.st.addEventListener('dblclick', (e) => { const c = this.hit(e); if (c && c.type === 'text' && !c.text.dyn) this.edit(c); });
    this.st.addEventListener('pointermove', (e) => { if (e.buttons || this.playing) return; this.st.style.cursor = this.hit(e) ? 'move' : 'default'; });
    this.st.addEventListener('contextmenu', (e) => { e.preventDefault(); const c = this.hit(e); if (c) { if (!A.sel.has(c.id)) A.select(c.id); DC.menu(e.clientX, e.clientY, A.menuItems(c)); } });
    this.st.addEventListener('wheel', (e) => { const c = A.one(); if (!c || c.type === 'audio' || !A.hasBox(c) || !(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const lt = A.T - c.start; DC.setVal(c, 'scale', lt, DC.clamp(DC.val(c, 'scale', lt) * Math.exp(-e.deltaY * .002), .02, 20)); A.live(); clearTimeout(this.wt); this.wt = setTimeout(() => A.commit(), 350); }, { passive: false });
    this.tick = () => { if (!this.playing) { this.ticking = false; return; } this.ticking = true; requestAnimationFrame(this.tick); this.step(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.playing) this.stop(); });
  },
  fit() {
    const P = A.P; if (!P || !this.st) return; const W = this.st.clientWidth, H = this.st.clientHeight; if (W < 10 || H < 10) return; const pad = document.fullscreenElement ? 0 : W < 600 ? 10 : 22, k = Math.min((W - pad * 2) / P.w, (H - pad * 2) / P.h), w = Math.max(2, Math.round(P.w * k)), hh = Math.max(2, Math.round(P.h * k));
    this.rect = { x: Math.round((W - w) / 2), y: Math.round((H - hh) / 2), w, h: hh }; Object.assign(this.cv.style, { left: this.rect.x + 'px', top: this.rect.y + 'px', width: w + 'px', height: hh + 'px' });
    const d = Math.min(2, devicePixelRatio || 1) * this.q, lim = Math.min(1, 1920 / (Math.max(w, hh) * d)); this.en.setSize(w * d * lim, hh * d * lim); $('#rbtn span').textContent = P.ratio; this.changed(); this.giz();
  },
  /* 멈춘 화면 다시 그리기 (겹치면 마지막 것만) */
  changed() { if (this.playing || !A.P) return; this.want = true; if (!this.busy) this.paint(); this.giz(); this.clock(); this.blank(); },
  async paint() { this.busy = true; while (this.want && !this.playing && A.P) { this.want = false; const T = Math.max(0, Math.min(A.T, DC.total(A.P) - .5 / A.P.fps)); try { await this.en.exact(A.P, T); this.keep(); } catch (e) { console.warn(e); } } this.busy = false; },
  keep() { const n = performance.now(); if (n - (this.kt || 0) < 250) { clearTimeout(this.k2); this.k2 = setTimeout(() => !this.playing && this.keep(), 300); return; } this.kt = n; const s = this.small, k = 360 / Math.max(this.cv.width, this.cv.height); s.width = Math.max(1, this.cv.width * k); s.height = Math.max(1, this.cv.height * k); s.getContext('2d').drawImage(this.cv, 0, 0, s.width, s.height); this.onframe && this.onframe(); },
  snapshot() { return this.small && this.small.width > 2 ? this.small.toDataURL('image/webp', .75) : null; },
  blank() {
    const e = DC.all(A.P).length === 0; let b = $('#vempty'); this.cv.style.visibility = e ? 'hidden' : ''; if (!e) { if (b) b.remove(); return; }
    if (!b) { const lk = (t, k) => h('button.lk', { type: 'button', onclick: () => DC.dlg.record(k) }, t); b = h('div', { id: 'vempty' }, h('h2', {}, '영상이나 사진을 여기에 놓기'), DC.btn('파일 고르기', () => DC.panels.pickFiles(), { cls: 'pri', icon: 'upload' }), h('p', {}, lk('카메라로 찍기', 'cam'), lk('화면 녹화', 'screen'))); this.st.append(b); }
    const r = this.rect; if (r) { Object.assign(b.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); b.classList.toggle('slim', r.w < 300 || r.h < 190); }
  },
  clock() { const P = A.P, s = DC.tc(A.T, P.fps); if (this.ct !== s + P.fps + DC.total(P)) { this.ct = s + P.fps + DC.total(P); $('#tm').innerHTML = `${s}<span> / ${DC.tc(DC.total(P), P.fps)}</span>`; } },
  /* ── 재생 ── */
  async toggle() { this.playing ? this.stop() : this.play(); },
  async play(from) { const P = A.P, tot = DC.total(P); if (!tot) return; this.closeEdit(); DC.panels.hush(); let t = from == null ? A.T : from; if (t >= tot - 1.5 / P.fps) t = 0; this.playing = true; A.T = t; if (!this.ticking) this.tick(); this.ui(); this.giz(); try { await this.pl.start(() => A.P, t); } catch (e) { console.warn(e); this.stop(); DC.toast('소리 장치를 켜지 못해 재생하지 못함', { bad: true }); } },
  playRange(a, b) { this.stop(); this.stopAt = b; this.play(Math.max(0, a)); },
  stop() { if (!this.playing) return; this.playing = false; this.stopAt = null; this.pl.stop(); A.T = DC.clamp(DC.q(A.P, A.T), 0, DC.total(A.P)); this.ui(); this.changed(); DC.tl.head(); DC.insp.sync(); $('#lev i').style.transform = 'scaleX(0)'; },
  seek() { if (this.playing) { const r = this.stopAt; this.play(A.T); this.stopAt = r; } else this.changed(); this.closeEdit(); },
  step() { const P = A.P; if (!this.pl.on) return; let t = this.pl.time(); const end = this.stopAt != null ? Math.min(this.stopAt, DC.total(P)) : DC.total(P); if (t >= end) { if (this.loop && this.stopAt == null && end > .1) { A.T = 0; this.play(0); return; } A.T = end; this.stop(); return; } A.T = t; this.en.live(P, t); this.clock(); DC.tl.head({ follow: 1 }); DC.panels.time && DC.panels.time(t); const l = Math.min(1, this.pl.level()); this.lv = Math.max(l, (this.lv || 0) * .88); $('#lev i').style.transform = `scaleX(${this.lv.toFixed(3)})`; },
  ui() { const b = $('#play'); b.innerHTML = DC.icon(this.playing ? 'pause' : 'play', 20); b.title = this.playing ? '멈춤 (Space)' : '재생 (Space)'; b.setAttribute('aria-label', this.playing ? '멈춤' : '재생'); },
  full() { if (document.fullscreenElement) document.exitFullscreen(); else $('#view').requestFullscreen && $('#view').requestFullscreen().catch(() => {}); },
  ratioMenu(e) { const r = e.currentTarget.getBoundingClientRect(); DC.menu(r.left, r.top - DC.RATIOS.length * 36 - 18, DC.RATIOS.map((x) => ({ t: `${x.id}  ${x.name}`, icon: A.P.ratio === x.id ? 'check' : '', on: () => { A.setRatio(x.id); A.commit(); } }))); },

  /* ── 화면 위 조작 ── */
  pt(e) { const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * A.P.w, (e.clientY - r.top) / r.height * A.P.h]; },
  inside(c, [x, y], pad = 0) { const g = A.box(c), a = -g.rot * Math.PI / 180, dx = x - g.cx, dy = y - g.cy, u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a); return Math.abs(u) <= Math.abs(g.w) / 2 + pad && Math.abs(v) <= Math.abs(g.h) / 2 + pad; },
  hit(e) { const P = A.P, p = this.pt(e), s = A.one(), on = (c) => A.T >= c.start - DC.EPS && A.T < DC.end(c); if (s && s.type !== 'audio' && on(s) && A.hasBox(s) && !DC.find(P, s.id).track.lock && this.inside(s, p, 8 * P.w / this.rect.w)) return s; const list = []; for (const o of DC.collect(P, Math.min(A.T, DC.total(P) - .5 / P.fps))) if (!o.track.lock) { if (o.k === 'trans') list.push(o.p < .5 ? o.a : o.b); else list.push(o.c); } for (const c of list.reverse()) if (A.hasBox(c) && !c.full && this.inside(c, p, c.type === 'text' ? 6 : 0)) return c; return null; },
  down(e) {
    if (e.button || !A.P || e.target.closest('.gbar,.tedit,#vempty')) return; if (this.ed) this.closeEdit(); const hd = e.target.dataset && e.target.dataset.h; if (this.playing) { this.stop(); if (!hd) return; } let c = hd ? A.one() : this.hit(e); if (!c) { if (A.sel.size || A.join) A.select([]); return; } if (!A.sel.has(c.id)) A.select(c.id, e.shiftKey); if (A.sel.size !== 1) return; e.preventDefault();
    const P = A.P, lt = A.T - c.start, g = A.box(c), p0 = this.pt(e), s0 = DC.val(c, 'scale', lt), x0 = DC.val(c, 'x', lt), y0 = DC.val(c, 'y', lt), r0 = DC.val(c, 'rot', lt), rw = DC.val(c, 'rw', lt), rh = DC.val(c, 'rh', lt), d0 = Math.hypot(p0[0] - g.cx, p0[1] - g.cy), a0 = Math.atan2(p0[1] - g.cy, p0[0] - g.cx), sn = 7 * P.w / this.rect.w, ang = g.rot * Math.PI / 180; let moved = false; this.drag = hd || 'm';
    const ax = Math.abs(g.w * Math.cos(ang)) + Math.abs(g.h * Math.sin(ang)), ay = Math.abs(g.w * Math.sin(ang)) + Math.abs(g.h * Math.cos(ang));
    DC.drag(e, (q) => {
      const p = this.pt(q), dx = p[0] - p0[0], dy = p[1] - p0[1]; if (!moved && Math.hypot(dx, dy) < 4 * P.w / this.rect.w) return; moved = true; this.guides = []; this.note = '';
      if (!hd) { let nx = g.cx + dx, ny = g.cy + dy; if (q.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) ny = g.cy; else nx = g.cx; } if (!q.ctrlKey) { const S = (v, half, L, ax2) => { for (const [t, at] of [[L / 2, L / 2], [half, 0], [L - half, L]]) if (Math.abs(v - t) < sn) { this.guides.push([ax2, at / L]); return t; } return v; }; nx = S(nx, ax / 2, P.w, 'x'); ny = S(ny, ay / 2, P.h, 'y'); } DC.setVal(c, 'x', lt, x0 + (nx - g.cx) / P.w); DC.setVal(c, 'y', lt, y0 + (ny - g.cy) / P.h); }
      else if (hd === 'rot') { let r = r0 + (Math.atan2(p[1] - g.cy, p[0] - g.cx) - a0) * 180 / Math.PI; r = ((r + 180) % 360 + 360) % 360 - 180; const n = Math.round(r / 45) * 45; if (Math.abs(r - n) < 3.5) r = n; DC.setVal(c, 'rot', lt, Math.round(r * 10) / 10); this.note = Math.round(r) + '°'; }
      else if (c.type === 'fx') { const u = (dx2, dy2) => [dx2 * Math.cos(-ang) - dy2 * Math.sin(-ang), dx2 * Math.sin(-ang) + dy2 * Math.cos(-ang)], [lx, ly] = u(p[0] - g.cx, p[1] - g.cy); if (/[lr]/.test(hd)) DC.setVal(c, 'rw', lt, DC.clamp(Math.abs(lx) * 2 / P.w / s0, .02, 2)); if (/[tb]/.test(hd)) DC.setVal(c, 'rh', lt, DC.clamp(Math.abs(ly) * 2 / P.h / s0, .02, 2)); }
      else { let s = s0 * Math.hypot(p[0] - g.cx, p[1] - g.cy) / Math.max(1, d0); if ((c.type === 'video' || c.type === 'image') && Math.abs(s - 1) < .025) s = 1; DC.setVal(c, 'scale', lt, DC.clamp(s, .02, 20)); this.note = Math.round(DC.val(c, 'scale', lt) * 100) + '%'; }
      A.live();
    }, () => { this.drag = null; this.guides = []; this.note = ''; if (moved) A.commit(); else this.giz(); });
  },
  /* 고른 것의 상자·손잡이 */
  giz() {
    if (!this.g || !A.P) return; const g = this.g, c = A.one(), P = A.P, k = this.rect.w / P.w, on = c && c.type !== 'audio' && A.T >= c.start - DC.EPS && A.T < DC.end(c) + DC.EPS && A.hasBox(c) && !this.playing && !DC.find(P, c.id).track.hide; g.textContent = '';
    for (const [ax, v] of this.guides) g.append(h('div.gl.' + ax, { style: ax === 'x' ? { left: this.rect.x + v * this.rect.w + 'px' } : { top: this.rect.y + v * this.rect.h + 'px' } })); if (this.note) g.append(h('div.tag', {}, this.note));
    if (!on || c.full || this.ed) return; const b = A.box(c), w = Math.abs(b.w) * k, hh = Math.abs(b.h) * k, cx = this.rect.x + b.cx * k, cy = this.rect.y + b.cy * k; const box = h('div.gb' + (c.type === 'fx' && c.fx.shape !== 'rect' ? '.ell' : ''), { style: { width: w + 'px', height: hh + 'px', transform: `translate(${cx}px,${cy}px) rotate(${b.rot}deg) translate(-50%,-50%)` } });
    const H = (id, l, t, cl) => h('i' + (cl || ''), { data: { h: id }, style: { left: l + '%', top: t + '%', cursor: id.length === 2 ? (id === 'tl' || id === 'br' ? 'nwse-resize' : 'nesw-resize') : id === 'l' || id === 'r' ? 'ew-resize' : 'ns-resize' } }); if (this.drag !== 'm') { box.append(H('tl', 0, 0), H('tr', 100, 0), H('bl', 0, 100), H('br', 100, 100)); if (c.type === 'fx') box.append(H('l', 0, 50, '.e'), H('r', 100, 50, '.e'), H('t', 50, 0, '.n'), H('b', 50, 100, '.n')); box.append(h('i.rot', { data: { h: 'rot' }, title: '돌리기' })); } g.append(box);
    if (this.drag || this.ed) return; const a = b.rot * Math.PI / 180, half = (Math.abs(w * Math.sin(a)) + Math.abs(hh * Math.cos(a))) / 2, items = [];
    if (c.type === 'text' && !c.text.dyn) items.push(ib('pencil', '글자 고치기 (두 번 누르기)', () => this.edit(c), { size: 16 })); if (c.type === 'video' || c.type === 'image') items.push(ib('crop', '필요한 부분만 남기기', () => DC.dlg.crop(c), { size: 16 }), ib('maximize', '화면에 꽉 채우기', () => this.fill(c), { size: 16 })); if (c.type === 'fx' && DC.FX[c.fx.id].region) items.push(ib('locate', '움직임 자동으로 따라가기', () => DC.dlg.track(c), { size: 16 })); if (c.type === 'sticker' || c.type === 'image' || c.type === 'video') items.push(ib('flip-horizontal-2', '좌우 뒤집기', () => { c.flipX = !c.flipX; A.commit(); }, { size: 16 }));
    items.push(ib('copy', '하나 더 만들기 (Ctrl D)', () => A.dup(), { size: 16 }), ib('trash-2', '지우기 (Delete)', () => A.del(), { size: 16 })); const bw = items.length * 31 + 6, bar = h('div.gbar', {}, items), ty = cy - half - 48; bar.style.transform = `translate(${DC.clamp(cx - bw / 2, 6, this.st.clientWidth - bw - 6)}px,${ty > 6 ? ty : Math.min(this.st.clientHeight - 44, Math.max(8, cy - half + 10))}px)`; g.append(bar);
  },
  fill(c) { const P = A.P, m = A.m(c); if (!m) return; const [w, hh] = DC.baseSize(P, c, m.w, m.h), k = Math.max(P.w / w, P.h / hh), lt = A.T - c.start, now = DC.val(c, 'scale', lt); DC.setVal(c, 'scale', lt, Math.abs(now - k) < .01 ? 1 : k); DC.setVal(c, 'x', lt, 0); DC.setVal(c, 'y', lt, 0); A.commit(); },
  /* ── 화면에서 글자 바로 고치기: 그림은 그대로 보이고 입력칸은 투명함 ── */
  edit(c) {
    this.closeEdit(); if (!A.sel.has(c.id)) A.select(c.id); const P = A.P, t = c.text, k = this.rect.w / P.w, first = t.s, anim = c.anim; const ta = h('textarea.tedit', { spellcheck: false, 'aria-label': '글자 고치기' }); ta.value = t.s;
    const place = () => { const lt = A.T - c.start, sz = DC.textSize(P, c, lt), s = DC.val(c, 'scale', lt), b = DC.geom(P, c, lt, sz.w, sz.h), w = sz.w - sz.pad * 2, hh = sz.h - sz.pad * 2; Object.assign(ta.style, { width: w + t.size + 'px', height: hh + 2 + 'px', font: `${t.italic ? 'italic ' : ''}${t.bold ? 700 : 400} ${t.size}px/${t.lh || 1.25} '${t.font === 'Pretendard' ? 'Pretendard Variable' : t.font}','Pretendard Variable',sans-serif`, letterSpacing: (t.ls || 0) + 'px', textAlign: t.align, transform: `translate(${this.rect.x + b.cx * k}px,${this.rect.y + b.cy * k}px) rotate(${b.rot}deg) scale(${k * s}) translate(-50%,-50%)` }); };
    c.anim = {}; this.ed = { c, ta, done: () => { c.anim = anim; if (!t.s.trim()) t.s = first; } }; ta.oninput = () => { t.s = ta.value; DC.loadFont(t.font, t.s, t.bold).then((n) => n && (DC.insp.sync(), this.changed(), place())); place(); A.live(); }; ta.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) this.closeEdit(); }; ta.onblur = () => setTimeout(() => this.ed && this.ed.ta === ta && this.closeEdit(), 80);
    this.st.append(ta); place(); this.giz(); this.changed(); ta.focus({ preventScroll: true }); ta.select();
  },
  closeEdit() { const e = this.ed; if (!e) return; this.ed = null; e.done(); e.ta.remove(); if (DC.clip(A.P, e.c.id)) A.commit(); },
};
})(globalThis);

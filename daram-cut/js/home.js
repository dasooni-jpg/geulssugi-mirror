/* 첫 화면 · 프로젝트 열기와 저장 · 견본 작품 · 시작 */
(function (G) {
'use strict';
const pic = (n) => document.querySelector(`#pics [data-p=${n}]`).src;
const DC = G.DC, { $, h, ib, clamp } = DC, A = DC.app;
const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8.500" fill="#ff6a3d"/><path d="M7 13.500C7 9 11 7.400 16 7.400s9 1.600 9 6.100c0 .9-.7 1.500-1.600 1.500H8.600C7.700 15 7 14.400 7 13.500Z" fill="#1d0b04"/><path d="M8.800 16.800h14.400c0 4.700-3.300 7.100-7.200 9.200-3.900-2.100-7.200-4.500-7.200-9.200Z" fill="#fff"/></svg>';
const ago = (t) => { const s = (Date.now() - t) / 1000; if (s < 60) return '방금'; if (s < 3600) return Math.floor(s / 60) + '분 전'; if (s < 86400) return Math.floor(s / 3600) + '시간 전'; const d = new Date(t); return s < 86400 * 7 ? Math.floor(s / 86400) + '일 전' : `${d.getMonth() + 1}월 ${d.getDate()}일`; };
const MAGIC = 'DARAMCUT1\n';
const H = DC.home = {
  async boot() {
    $('#top').append(h('div', {}, h('button.logo', { type: 'button', title: '처음 화면으로', onclick: () => this.show(), html: LOGO + '<b>다람컷</b>' }), h('input', { id: 'pname', type: 'text', 'aria-label': '프로젝트 이름', maxlength: '60', onchange: (e) => { A.P.name = e.target.value.trim() || '새 영상'; e.target.value = A.P.name; A.commit({ keep: 1 }); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); } }), h('span', { id: 'saved' })),
      h('button', { id: 'find', type: 'button', title: '빠른 찾기 (Ctrl K)', 'aria-label': '빠른 찾기', onclick: () => DC.dlg.palette(), html: DC.icon('search', 15) + '<span>효과·글자·명령 찾기</span><kbd>Ctrl K</kbd>' }),
      h('div', {}, ib('circle-help', '단축키 (?)', () => DC.dlg.keys(), { cls: 'no-m' }), ib('ellipsis', '프로젝트 메뉴', (e) => { const r = e.currentTarget.getBoundingClientRect(); DC.menu(r.right - 220, r.bottom + 6, [{ t: '프로젝트 파일로 내려받기', icon: 'package', on: () => this.exportFile() }, { t: '자막 파일 내려받기 (SRT)', icon: 'captions', on: () => DC.caps.export('srt') }, { t: '지금 화면을 사진으로', icon: 'camera', on: () => A.frame() }, '-', { t: '단축키', icon: 'keyboard', on: () => DC.dlg.keys() }, { t: '처음 화면으로', icon: 'house', on: () => this.show() }]); }), DC.btn('내보내기', () => DC.dlg.export(), { cls: 'pri', icon: 'download', p: { id: 'xp' } })));
    try { const u = JSON.parse(localStorage.getItem('daram-cut-ui') || '{}'); for (const k of ['tlh', 'pw', 'iw']) if (u[k] && /^\d+(\.\d+)?px$/.test(u[k])) document.documentElement.style.setProperty('--' + k, u[k]); } catch (e) {}
    DC.view.init(); DC.tl.init(); DC.insp.init(); DC.panels.init(); const oc = DC.Media.onchange; DC.Media.onchange = (m) => { oc(m); if (m && m.ready && !m.kept && A.P && DC.Media.get(m.id)) { m.kept = true; A.saveMedia(m); } };
    this.build(); await DC.Store.open(); await this.list(); this.resume(); addEventListener('beforeunload', (e) => { if (A.dirty) { A.saveNow(); e.preventDefault(); } }); addEventListener('pagehide', () => { if (A.P) this.keep(A.P.id, A.T); if (A.dirty) A.saveNow(); }); document.addEventListener('visibilitychange', () => document.hidden && A.dirty && A.saveNow()); addEventListener('unhandledrejection', (e) => { if (e.reason && e.reason.name === 'AbortError') e.preventDefault(); });
  },

  /* 새로고침해도 하던 작품과 보던 자리로 돌아옴 */
  keep(id, t = 0) { try { if (id) sessionStorage.setItem('daram-cut-open', JSON.stringify([id, t])); else sessionStorage.removeItem('daram-cut-open'); } catch (e) {} },
  async resume() { let v; try { v = JSON.parse(sessionStorage.getItem('daram-cut-open')); } catch (e) {} if (!v || A.P || !await DC.Store.get('projects', v[0]).catch(() => null)) return this.keep(null); await this.openId(v[0]); if (A.P && A.P.id === v[0]) A.seek(clamp(+v[1] || 0, 0, DC.total(A.P))); },

  /* ── 첫 화면: 새로 시작하는 곳 + 만들던 작품 ── */
  build() {
    const USE = { '16:9': '유튜브·TV', '9:16': '쇼츠·릴스', '1:1': '정사각형', '4:5': '인스타', '4:3': '전자칠판', '3:4': '세로 사진', '21:9': '영화' }, K = Math.sqrt(4900), pick = async () => { const f = await DC.pick('video/*,image/*,audio/*,.mkv,.mov,.m4a', true); if (f.length) this.start(f); };
    this.pl = h('section', { 'aria-label': '작품' }); $('#home').append(
      h('header.htop', {}, h('span.mark', { html: LOGO + '다람컷' }), h('div.hlk', {}, G.DC_LANG && h('a.lk', { href: DC.en ? location.pathname : '?lang=en', lang: DC.en ? 'ko' : 'en', hreflang: DC.en ? 'ko' : 'en' }, DC.en ? '한국어' : 'English'), h('button.lk', { type: 'button', onclick: async () => { const [f] = await DC.pick('.daramcut'); if (f) this.openFile(f); } }, '프로젝트 파일 열기'))),
      h('div.hbody', {},
        h('section.start', { 'aria-label': '새 영상' },
          h('div.hdrop', { onclick: (e) => { if (!e.target.closest('button')) pick(); } }, h('div', {}, h('h1', {}, '새 영상'), h('p', {}, matchMedia('(hover:none)').matches ? '영상·사진·소리를 골라 시작하기' : '영상·사진·소리를 여기에 끌어다 놓기')), h('button.go', { type: 'button', onclick: pick }, '파일 고르기'), h('img.masc', { src: pic('masc'), alt: '다람쌤', width: 287, height: 316, draggable: 'false' })),
          h('div.sizes', {}, h('h2', {}, '빈 화면으로 시작'), h('div.new', { role: 'group', 'aria-label': '화면 비율' }, DC.RATIOS.map((r) => { const k = K / Math.sqrt(r.w * r.h); return h('button', { type: 'button', title: `${r.id} 새 영상`, 'aria-label': `${r.id} ${USE[r.id]} 새 영상`, onclick: () => this.create({ ratio: r.id }) }, h('i', { style: { width: `calc(var(--k)*${Math.round(r.w * k)}px)`, height: `calc(var(--k)*${Math.round(r.h * k)}px)` } }, r.id), h('small', {}, USE[r.id])); })))),
        this.pl, h('p.hfoot', {}, h('span', {}, '영상은 이 컴퓨터를 벗어나지 않음. 작품은 이 브라우저에 보관됨'), h('span', { id: 'quota' }))));
    document.body.classList.add('at-home');
  },
  async list() {
    let ps = []; try { ps = (await DC.Store.all('projects')).sort((a, b) => b.updated - a.updated); } catch (e) { console.warn(e); }
    const menu = (p, e) => { const r = e.currentTarget.getBoundingClientRect(); DC.menu(r.right - 200, r.bottom + 4, [{ t: '이름 바꾸기', icon: 'pencil', on: async () => { const n = await DC.prompt('이름 바꾸기', p.name); if (!n) return; p.name = p.data.name = n; await DC.Store.put('projects', p); this.list(); } }, { t: '사본 만들기', icon: 'copy', on: () => this.dup(p) }, { t: '프로젝트 파일로 내려받기', icon: 'package', on: () => this.exportFile(p.data) }, '-', { t: '지우기', icon: 'trash-2', bad: true, on: async () => { if (await DC.askType('프로젝트 지우기', `「${p.name}」 프로젝트와 그 안에 넣은 파일을 이 브라우저에서 지움. 되돌릴 수 없음. 컴퓨터에 있는 원본 파일은 그대로 남음.`, '지우기')) { await DC.Store.delProject(p.id); this.list(); } } }]); };
    if (ps.length) this.pl.replaceChildren(h('div.hrow', {}, h('h2', {}, '작품', h('em', {}, ps.length)), h('button.lk.demo', { type: 'button', onclick: () => this.sample() }, '견본 작품 열기')), h('div.pjs', {}, ps.map((p) => h('div.pjw', {}, h('button.pj', { type: 'button', onclick: () => this.openId(p.id) }, h('span.th', {}, p.thumb ? h('img', { src: p.thumb, alt: '' }) : h('span', { html: DC.icon('film', 24) }), h('u', {}, DC.clock(p.dur || 0))), h('b', {}, p.name), h('small', {}, ago(p.updated))), ib('ellipsis', '더 보기', (e) => menu(p, e))))));
    else this.pl.replaceChildren(h('div.hrow', {}, h('h2', {}, '둘러보기')), h('button.demo.strip', { type: 'button', onclick: () => this.sample() }, h('span.th', {}, h('img', { src: pic(DC.en ? 'sample-en' : 'sample'), alt: '', width: 640, height: 360, draggable: 'false' }), h('u', {}, DC.clock(DC.SAMPLE.len))), h('span', {}, h('b', {}, '견본 작품: ' + DC.SAMPLE.name), h('small', {}, '다람쌤의 6학년 비와 비율 수업 영상. 장면·글자·소리를 하나씩 눌러 고쳐 볼 수 있음'), h('span.lk', {}, '열어 보기'))));
    $('#home').classList.toggle('first', !ps.length);
    try { const q = await navigator.storage.estimate(); $('#quota').textContent = DC.Store.ok ? (ps.length ? `${DC.size(q.usage)} 사용 중` : '') : '이 창에서는 저장이 되지 않음. 창을 닫기 전에 프로젝트 파일로 내려받을 것.'; } catch (e) {}
  },
  async dup(p) { const ids = {}, nid = DC.uid('p'); for (const m of await DC.Store.mediaOf(p.id)) { const id = DC.uid('m'); ids[m.id] = id; await DC.Store.put('media', { ...m, id, pid: nid }); } const d = DC.clone(p.data); d.id = nid; d.name = p.name + ' 사본'; for (const c of DC.all(d)) if (c.media) c.media = ids[c.media] || c.media; await DC.Store.put('projects', { ...p, id: nid, name: d.name, updated: Date.now(), data: d }); this.list(); },

  /* ── 열기 ── */
  enter(P) {
    A.P = P; A.T = 0; this.keep(P.id); A.sel = new Set(); A.join = null; A._thumb = null; A._full = false; DC.Media.clear(); DC.view.en.drop && DC.view.en.drop(); A.hist = new DC.History(() => A.P, (v) => { A.P = v; }); A.hist.reset(); DC.tl.lanes.forEach((l) => l.remove()); DC.tl.lanes.clear(); DC.tl.els.clear(); $('#pname').value = P.name; $('#saved').textContent = ''; $('#app').inert = false; $('#home').classList.remove('on'); document.body.classList.remove('sheet-p', 'sheet-i', 'at-home'); $('meta[name=theme-color]').content = '#0c0c0d'; DC.panels.dn = null; DC.panels.tab = 'media'; DC.panels.draw(); A.refresh(); DC.view.fit(); DC.tl.fit(); history.state !== 'edit' && !(G.claude && G.claude.use) && history.pushState('edit', '');
    if (navigator.locks) { this.rel && this.rel(); navigator.locks.request('daram-cut-' + P.id, { ifAvailable: true }, (l) => { if (!l) { DC.toast('이 프로젝트가 다른 탭에서도 열려 있음. 한쪽에서만 고칠 것', { bad: true }); return; } return new Promise((r) => { this.rel = r; }); }).catch(() => {}); }
  },
  create(o = {}) { this.enter(DC.newProject(o)); },
  async start(files) { this.create(); const ms = await A.importFiles(files); DC.panels.take(ms); },
  async openId(id) { const r = await DC.Store.get('projects', id); if (!r) return this.list(); await this.load(r.data, await DC.Store.mediaOf(id)); },
  async load(P, rows) {
    this.enter(P); const t = rows.length ? DC.toast('프로젝트를 여는 중…', { ms: 60000 }) : null; let bad = 0; await Promise.all(rows.map(async (r) => { try { if (r.extra && r.extra.kind === 'font') { const f = new FontFace(r.name, await r.blob.arrayBuffer()); await f.load(); document.fonts.add(f); if (!DC.FONTS.some((x) => x[0] === r.name)) DC.FONTS.unshift([r.name, r.name, 'p']); return; } const m = await DC.Media.add(r.blob, { id: r.id, name: r.name, meta: r.thumb || r.peaks ? { thumb: r.thumb, peaks: r.peaks } : null, extra: r.extra || {} }); m.stored = true; m.kept = !!(r.thumb && (r.peaks || !m.atrack)); } catch (e) { bad++; console.warn(r.name, e); } })); t && t.remove(); if (A.P !== P && A.P && A.P.id !== P.id) return;
    await Promise.race([DC.loadFonts(P), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}); DC.view.en.drop && DC.view.en.drop(); A.refresh(); DC.panels.draw(); DC.tl.fit(); if (bad) DC.toast(`파일 ${bad}개를 열지 못함. 그 클립은 '파일 바꾸기'로 다시 넣을 것`, { bad: true });
  },
  async show() { $('#toasts').replaceChildren(); DC.view.stop(); DC.view.closeEdit(); DC.panels.hush(); if (A.P) { if (DC.all(A.P).length || DC.Media.list().length || A.dirty) await A.saveNow(); } this.rel && this.rel(); this.rel = null; A.P = null; DC.Media.clear(); $('#app').inert = true; $('#home').classList.add('on'); $('#home').scrollTop = 0; this.keep(null); document.body.classList.add('at-home'); document.body.classList.remove('sheet-p', 'sheet-i'); $('meta[name=theme-color]').content = '#ffffff'; this.list(); },

  /* ── 프로젝트 파일(.daramcut): 머리말 + 미디어 원본 ── */
  async exportFile(P) {
    P = P || A.P; if (A.P && P.id === A.P.id) await A.saveNow(); const rows = await DC.Store.mediaOf(P.id), use = new Set(DC.all(P).map((c) => c.media)), list = rows.filter((r) => use.has(r.id) || (r.extra && r.extra.kind === 'font')), hd = { v: 1, project: P, media: list.map((r) => ({ id: r.id, name: r.name, type: r.blob.type, size: r.blob.size, extra: r.extra || null, thumb: r.thumb || null })) }, js = new TextEncoder().encode(JSON.stringify(hd)), len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, js.length); if (await DC.save(new Blob([MAGIC, len, js, ...list.map((r) => r.blob)], { type: 'application/octet-stream' }), DC.fileName(P.name) + '.daramcut')) DC.toast('프로젝트 파일로 내려받음. 다른 컴퓨터의 다람컷에서 열 수 있음');
  },
  async openFile(f) {
    const b = DC.busy('프로젝트 파일 여는 중', false); try { const n = MAGIC.length; if ((await f.slice(0, n).text()) !== MAGIC) throw new Error('다람컷 프로젝트 파일이 아님'); const len = new DataView(await f.slice(n, n + 4).arrayBuffer()).getUint32(0); if (len > 5e7) throw new Error('파일이 깨짐'); const d = JSON.parse(await f.slice(n + 4, n + 4 + len).text()), P = d.project; if (!P || !Array.isArray(P.tracks)) throw new Error('파일이 깨짐'); P.id = DC.uid('p'); let at = n + 4 + len; const ids = {}, rows = []; for (const m of d.media) { const id = DC.uid('m'), bl = new File([f.slice(at, at + m.size)], m.name, { type: m.type }); at += m.size; ids[m.id] = id; rows.push({ id, pid: P.id, name: m.name, blob: bl, extra: m.extra, thumb: m.thumb && /^data:image\//.test(m.thumb) ? m.thumb : null, peaks: null }); } for (const c of DC.all(P)) if (c.media) c.media = ids[c.media] || c.media;
      for (let i = 0; i < rows.length; i++) { b.set((i + .5) / rows.length); await DC.Store.put('media', rows[i]); } b.close(); await this.load(P, rows); A.save(); } catch (e) { b.close(); console.warn(e); DC.toast('프로젝트 파일을 열지 못함: ' + (e.message || e), { bad: true }); }
  },

  /* ── 견본 작품 ── */
  async sample() {
    const b = DC.busy('견본 작품을 그리는 중'); try {
      await DC.sample(A, this, b, document.querySelector('.masc')); const P = A.P; await Promise.race([DC.loadFonts(P), new Promise((r) => setTimeout(r, 3000))]); if (A.P !== P) return; A.hist.reset(); A.save(); A.refresh(); DC.tl.fit(); A.seek(3); DC.toast('Space를 누르면 재생됨. 무엇이든 눌러 고쳐 볼 것', { ms: 6000 });
    } catch (e) { b.close(); if (e.name !== 'AbortError') { console.warn(e); DC.toast('견본을 만들지 못함: ' + e.message, { bad: true }); } }
  },
};
addEventListener('popstate', () => { if (A.P) { if (DC.dlg.busy) { history.pushState('edit', ''); return; } H.show(); } });
H.boot();
})(globalThis);

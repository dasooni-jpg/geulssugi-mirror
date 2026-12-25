/* 화면 동작: 펼친 그림(SVG) · 접은 모양(CSS 3D) · 사진 고르기 */
{
  const C = window.NetCore, $ = (id) => document.getElementById(id), KEY = 'daram-net-fold-v1';
  const PAIR = ['#ffd257', '#f6a6b2', '#93c9ef'], esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const S = { faces: [], t: 0, step: false, guess: null, shown: false, find: '', hot: null, edit: false, sel: -1, undo: [], redo: [], quiz: false, score: [0, 0], intro: false,
    opt: { ask: true, name: true }, recent: [], R: null, zoom: 1 };
  let chk = C.check([]);

  // ── 저장 (이 기기 브라우저에만) ──
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ faces: S.faces, opt: S.opt, step: S.step, recent: S.recent, t: S.t, guess: S.guess, shown: S.shown, quiz: S.quiz, score: S.score })); } catch { /* 저장이 막힌 브라우저에서도 그대로 씀 */ } };
  const good = (l) => Array.isArray(l) && l.length <= 14 && l.every((f) => ['x', 'y', 'w', 'h'].every((k) => Number.isFinite(f[k])) && f.w > 0 && f.h > 0);
  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* 없음 */ }
    if (d && good(d.faces) && d.faces.length) {
      Object.assign(S, { faces: d.faces, step: !!d.step, t: +d.t || 0, guess: d.guess ?? null, shown: !!d.shown, quiz: !!d.quiz });
      if (Array.isArray(d.score)) S.score = d.score.map(Number); S.opt = { ...S.opt, ...d.opt }; S.recent = (d.recent || []).filter(good);
    } else { S.faces = C.randomNet(4, 3, 2, seeded(11)); S.t = 0.6; S.guess = 'skip'; S.intro = true; }
  }
  function seeded(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  // ── 새 전개도 놓기 ──
  function put(faces, o = {}) {
    stop(); S.faces = C.normalize(faces); S.t = 0; S.guess = S.opt.ask || o.quiz ? null : 'skip'; S.shown = false; S.find = ''; S.hot = null; S.sel = -1; S.undo = []; S.redo = []; S.quiz = !!o.quiz; S.intro = false; S.edit = !!o.edit;
    front(); refresh(); save();
  }
  function remember() {
    const k = JSON.stringify(C.normalize(S.faces)); S.recent = [C.normalize(S.faces), ...S.recent.filter((r) => JSON.stringify(r) !== k)].slice(0, 8);
  }
  // 겹치는 면은 끝까지 덮지 않고 조금 들어 둠 (겹친 것이 눈에 보이게)
  let ajar = {};
  function lift() { ajar = {}; const kid = new Set(chk.tree ? chk.tree.parent : []); for (const q of chk.problems) if (q.type === 'overlap') for (const i of q.faces.slice(1).concat(q.faces[0])) if (!kid.has(i) && i !== chk.tree.root) { ajar[i] = 0.8; break; } }
  function refresh() { chk = C.check(S.faces); box = null; drawNet(); build3d(); draw3d(); drawSay(); drawBar(); }

  // ── 펼친 그림 ──
  const net = $('net'); let box = null;
  const probFaces = () => (S.shown ? new Set(chk.problems.flatMap((p) => p.faces)) : new Set());
  const probEdges = () => (S.shown ? new Set(chk.problems.flatMap((p) => p.edges)) : new Set());
  const pairOf = (i) => chk.pairs.findIndex((p) => p.includes(i));
  const paint = (i) => (S.find === 'pair' && pairOf(i) >= 0 ? PAIR[pairOf(i)] : S.edit ? '#fff6d6' : '#ffffff');
  function frame() {
    const r = net.getBoundingClientRect(), W = r.width || 500, H = r.height || 400, f = S.faces;
    const x0 = f.length ? Math.min(...f.map((q) => q.x)) : 0, y0 = f.length ? Math.min(...f.map((q) => q.y)) : 0, e = f.length ? C.extent(f) : { w: 0, h: 0 };
    const small = f.length ? Math.min(...f.map((q) => Math.min(q.w, q.h))) : 1, pad = S.edit ? 2.2 : 0.9 * Math.max(1, small * 0.6);
    let w = e.w + pad * 2, h = e.h + pad * 2; if (S.edit) { w = Math.max(w, 9); h = Math.max(h, 7); }
    const u = Math.min(W / w, H / h); w = W / u; h = H / u;
    return { x: x0 + e.w / 2 - w / 2, y: y0 + e.h / 2 - h / 2, w, h, u };
  }
  const seg = (f, s) => { const c = C.corners(f), [a, b] = C.SIDE_ENDS[s]; return [...c[a], ...c[b]]; };
  const ln = (p, cls, more = '') => `<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}" class="${cls}" ${more}/>`;
  function drawNet() {
    box = box || frame(); const b = box, px = 1 / b.u, o = [];
    net.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`);
    const st = b.u < 13 ? 2 : 1;
    for (let x = Math.ceil(b.x / st) * st; x <= b.x + b.w; x += st) o.push(ln([x, b.y, x, b.y + b.h], 'gl'));
    for (let y = Math.ceil(b.y / st) * st; y <= b.y + b.h; y += st) o.push(ln([b.x, y, b.x + b.w, y], 'gl'));
    const pf = probFaces(), pe = probEdges();
    o.push(`<defs><pattern id="hz" width="${12 * px}" height="${12 * px}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${5 * px}" height="${12 * px}" fill="#d8341a" stroke="none" opacity=".55"/></pattern></defs>`);
    S.faces.forEach((f, i) => {
      o.push(`<rect data-i="${i}" x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="${paint(i)}" stroke="none" style="cursor:${S.edit ? 'move' : 'default'}"/>`);
      if (pf.has(i)) o.push(`<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="url(#hz)" stroke="none" pointer-events="none"/>`);
    });
    // 자르는 선은 실선, 접는 선은 점선 (교과서와 같게)
    const crease = [];
    for (const l of chk.tree ? chk.tree.folds : []) {
      const a = S.faces[l.i], q = S.faces[l.j];
      crease.push(l.side === 'l' || l.side === 'r' ? [l.at, Math.max(a.y, q.y), l.at, Math.min(a.y + a.h, q.y + q.h)] : [Math.max(a.x, q.x), l.at, Math.min(a.x + a.w, q.x + q.w), l.at]);
    }
    for (const f of S.faces) for (const s of C.SIDES) for (const p of minus(seg(f, s), crease)) o.push(ln(p, 'cut'));
    for (const p of crease) o.push(ln(p, 'crease'));
    S.faces.forEach((f, i) => { for (const s of C.SIDES) { const k = i + ':' + s; if (pe.has(k)) o.push(ln(seg(f, s), 'err')); else if (S.hot && S.hot.edges.includes(k)) o.push(ln(seg(f, s), 'hot')); } });
    if (S.opt.name) S.faces.forEach((f, i) => {
      const z = Math.min(Math.min(f.w, f.h) * 0.46, 46 * px);
      o.push(`<text x="${f.x + f.w / 2}" y="${f.y + f.h / 2}" font-size="${z}">${C.NAMES[i]}</text>`);
    });
    if (S.hot) for (const k of S.hot.dots) { const [i, c] = k.split(':').map(Number), p = C.corners(S.faces[i])[c]; o.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${9 * px}" fill="#1f55d6" stroke="#fff" stroke-width="${2 * px}" pointer-events="none"/>`); }
    if (!S.edit && S.find === 'edge') S.faces.forEach((f, i) => { for (const s of C.SIDES) o.push(ln(seg(f, s), 'hit', `data-e="${i}:${s}"`)); });
    if (!S.edit && S.find === 'dot') S.faces.forEach((f, i) => C.corners(f).forEach((p, c) => o.push(`<circle data-c="${i}:${c}" cx="${p[0]}" cy="${p[1]}" r="${22 * px}" fill="transparent" stroke="none" style="cursor:pointer"/>`)));
    if (!S.edit && S.find === 'dot') S.faces.forEach((f) => C.corners(f).forEach((p) => o.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${4.5 * px}" fill="#1b201e" stroke="none" pointer-events="none"/>`)));
    const s = S.edit && S.faces[S.sel];
    if (s) {
      o.push(`<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" class="sel"/>`);
      for (const [x, y] of grips(s)) o.push(`<circle cx="${x}" cy="${y}" r="${10 * px}" class="grip"/>`);
    }
    net.innerHTML = o.join('');
  }
  const grips = (f) => [[f.x, f.y + f.h / 2], [f.x + f.w, f.y + f.h / 2], [f.x + f.w / 2, f.y], [f.x + f.w / 2, f.y + f.h]];
  // 변에서 접는 선 부분을 뺀 나머지
  function minus(p, cs) {
    const v = p[0] === p[2], fix = v ? p[0] : p[1], a = Math.min(v ? p[1] : p[0], v ? p[3] : p[2]), b = Math.max(v ? p[1] : p[0], v ? p[3] : p[2]);
    let parts = [[a, b]];
    for (const c of cs) {
      if ((c[0] === c[2]) !== v || (v ? c[0] : c[1]) !== fix) continue;
      const s = v ? c[1] : c[0], e = v ? c[3] : c[2]; parts = parts.flatMap(([m, n]) => (e <= m || s >= n ? [[m, n]] : [[m, s], [e, n]].filter(([i, j]) => j - i > 1e-6)));
    }
    return parts.map(([m, n]) => (v ? [fix, m, fix, n] : [m, fix, n, fix]));
  }

  // ── 고치기 ──
  const pt = (e) => { const r = net.getBoundingClientRect(); return [box.x + (e.clientX - r.left) / box.u, box.y + (e.clientY - r.top) / box.u]; };
  let drag = null;
  const copy = () => S.faces.map((f) => ({ ...f }));
  function commit(before) {
    S.undo.push(before); if (S.undo.length > 60) S.undo.shift(); S.redo = []; edited();
  }
  function edited() { S.guess = null; S.shown = false; S.hot = null; S.find = ''; S.quiz = false; S.intro = false; S.t = 0; chk = C.check(S.faces); build3d(); draw3d(); drawNet(); drawSay(); drawBar(); save(); }
  const clash = () => S.faces.some((a, i) => S.faces.some((b, j) => j > i && C.overlap2d(a, b)));
  net.addEventListener('pointerdown', (e) => {
    if (!S.edit) {
      const ed = e.target.dataset.e, co = e.target.dataset.c;
      if (ed) S.hot = { edges: [ed, chk.edgeMate[ed]].filter(Boolean), dots: [] };
      else if (co) S.hot = { edges: [], dots: Object.keys(chk.corner).filter((k) => chk.corner[k] === chk.corner[co]) };
      else return;
      drawNet(); build3d(); draw3d(); drawSay(); return;
    }
    const p = pt(e), before = copy(); net.setPointerCapture(e.pointerId); e.preventDefault(); net.focus({ preventScroll: true });
    const s = S.faces[S.sel];
    if (s) { const g = grips(s).findIndex(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 24 / box.u); if (g >= 0) { drag = { kind: 'size', g, before, o: { ...s } }; return; } }
    const i = S.faces.findIndex((f) => p[0] >= f.x && p[0] < f.x + f.w && p[1] >= f.y && p[1] < f.y + f.h);
    if (i >= 0) { S.sel = i; drag = { kind: 'move', before, p, o: { ...S.faces[i] } }; }
    else {
      if (S.faces.length >= 12) return toast('면은 12개까지 그릴 수 있어요.');
      S.faces.push({ x: Math.floor(p[0]), y: Math.floor(p[1]), w: 1, h: 1 }); S.sel = S.faces.length - 1; drag = { kind: 'draw', before, p: [Math.floor(p[0]), Math.floor(p[1])] };
    }
    chk = C.check(S.faces); drawNet(); drawBar();
  });
  net.addEventListener('pointermove', (e) => {
    if (!drag) return; const p = pt(e), f = S.faces[S.sel], o = drag.o, was = JSON.stringify(f);
    if (drag.kind === 'move') { f.x = o.x + Math.round(p[0] - drag.p[0]); f.y = o.y + Math.round(p[1] - drag.p[1]); }
    else if (drag.kind === 'draw') { const a = Math.floor(p[0]), b = Math.floor(p[1]); f.x = Math.min(a, drag.p[0]); f.y = Math.min(b, drag.p[1]); f.w = Math.abs(a - drag.p[0]) + 1; f.h = Math.abs(b - drag.p[1]) + 1; }
    else {
      const x = Math.round(p[0]), y = Math.round(p[1]);
      if (drag.g === 0) { f.x = Math.min(x, o.x + o.w - 1); f.w = o.x + o.w - f.x; } if (drag.g === 1) f.w = Math.max(1, x - o.x);
      if (drag.g === 2) { f.y = Math.min(y, o.y + o.h - 1); f.h = o.y + o.h - f.y; } if (drag.g === 3) f.h = Math.max(1, y - o.y);
    }
    if (JSON.stringify(f) !== was) { chk = C.check(S.faces); drawNet(); drawTip(); }
  });
  const drop = () => {
    if (!drag) return; const d = drag; drag = null;
    if (clash()) { S.faces = d.before; S.sel = Math.min(S.sel, S.faces.length - 1); chk = C.check(S.faces); drawNet(); toast('면끼리 겹치게 놓을 수 없어요.'); drawBar(); return; }
    if (JSON.stringify(d.before) !== JSON.stringify(S.faces)) { box = null; commit(d.before); } else { drawNet(); drawBar(); }
  };
  net.addEventListener('pointerup', drop); net.addEventListener('pointercancel', drop);
  function removeSel() { if (S.sel < 0 || !S.faces[S.sel]) return; const b = copy(); S.faces.splice(S.sel, 1); S.sel = -1; commit(b); }
  net.addEventListener('keydown', (e) => {
    if (!S.edit || !S.faces[S.sel]) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (m) { e.preventDefault(); const b = copy(), f = S.faces[S.sel]; if (e.shiftKey) { f.w = Math.max(1, f.w + m[0]); f.h = Math.max(1, f.h + m[1]); } else { f.x += m[0]; f.y += m[1]; } if (clash()) S.faces = b; else { box = null; commit(b); } drawNet(); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeSel(); }
  });
  $('eUndo').onclick = () => { if (S.undo.length) { S.redo.push(copy()); S.faces = S.undo.pop(); S.sel = -1; box = null; edited(); } };
  $('eRedo').onclick = () => { if (S.redo.length) { S.undo.push(copy()); S.faces = S.redo.pop(); S.sel = -1; box = null; edited(); } };
  $('eDel').onclick = removeSel;
  $('eClear').onclick = () => { if (!S.faces.length) return; const b = copy(); S.faces = []; S.sel = -1; box = null; commit(b); };
  const mode = (ed) => { if (S.edit === ed) return; stop(); S.edit = ed; S.sel = -1; S.hot = null; if (ed) { S.find = ''; S.t = 0; } else { S.faces = C.normalize(S.faces); if (!S.opt.ask && !S.guess) S.guess = 'skip'; S.undo = []; S.redo = []; } refresh(); save(); };
  $('mView').onclick = () => mode(false); $('mEdit').onclick = () => mode(true);
  document.querySelectorAll('[data-find]').forEach((b) => (b.onclick = () => { S.find = S.find === b.dataset.find ? '' : b.dataset.find; S.hot = null; drawNet(); build3d(); draw3d(); drawSay(); drawBar(); }));

  // ── 접은 모양 (CSS 3D) ──
  const space = $('space'), stage = $('stage'), U = 80; let els = [];
  const Rx = (a) => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0], Ry = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a), 0, 0, 0];
  function front() { S.R = C.mul(Rx(0.5), Ry(-0.52)); S.zoom = 1; }
  function build3d() {
    lift();
    const pf = probFaces(), pe = probEdges();
    space.innerHTML = S.faces.map((f, i) => {
      const edges = C.SIDES.map((s) => { const k = i + ':' + s; return pe.has(k) ? `<i class="${s} err"></i>` : S.hot && S.hot.edges.includes(k) ? `<i class="${s}"></i>` : ''; }).join('');
      const dots = S.hot ? [0, 1, 2, 3].filter((c) => S.hot.dots.includes(i + ':' + c)).map((c) => `<u class="k${c}"></u>`).join('') : '';
      const inE = edges.replace(/class="l/g, 'class="#').replace(/class="r/g, 'class="l').replace(/class="#/g, 'class="r'), inD = dots.replace(/k(\d)/g, (_, c) => 'k' + [1, 0, 3, 2][c]);
      const z = Math.min(f.w, f.h) * U * 0.42, bad = pf.has(i) ? ' bad' : '';
      return `<div class="face" style="width:${f.w * U}px;height:${f.h * U}px"><div class="out${bad}" style="font-size:${z}px">${S.opt.name ? `<b>${C.NAMES[i]}</b>` : ''}${edges}${dots}</div><div class="in${bad}">${inE}${inD}</div></div>`;
    }).join('');
    els = [...space.children].map((e) => [e, e.children[0], e.children[1]]);
  }
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const tone = (h, k) => `rgb(${rgb(h).map((v) => Math.round(v * k)).join(',')})`;
  function draw3d() {
    if (!S.faces.length) return;
    const M = C.pose(S.faces, chk.tree, S.t, S.step, ajar), P = S.faces.flatMap((f, i) => C.corners(f).map(([x, y]) => C.apply(M[i], x, y, 0)));
    const lo = [0, 1, 2].map((a) => Math.min(...P.map((p) => p[a]))), hi = [0, 1, 2].map((a) => Math.max(...P.map((p) => p[a]))), c = lo.map((v, a) => (v + hi[a]) / 2);
    const rad = Math.max(...P.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))), k = 0.43 * Math.min(stage.clientWidth, stage.clientHeight * 1.05) / rad * S.zoom;
    const V = S.R.map((v, i) => (i < 9 ? v * k : 0)), off = C.mul(V, [1, 0, 0, 0, 1, 0, 0, 0, 1, -c[0], -c[1], -c[2]]);
    S.faces.forEach((f, i) => {
      const T = C.mul(off, M[i]), lift = chk.ok ? 0 : i * 0.006, o = C.apply(T, f.x, f.y, lift), q = 1 / U, [el, out, inn] = els[i];
      const m = [T[0] * q, T[3] * q, T[6] * q, 0, T[1] * q, T[4] * q, T[7] * q, 0, T[2] * q, T[5] * q, T[8] * q, 0, o[0], o[1], o[2], 1];
      el.style.transform = `matrix3d(${m.map((v) => +v.toFixed(5)).join(',')})`;
      const n = [T[2] / k, T[5] / k, T[8] / k], li = n[0] * -0.38 + n[1] * -0.62 + n[2] * 0.69;
      out.style.backgroundColor = tone(paint(i) === '#fff6d6' ? '#ffffff' : paint(i), 0.8 + 0.2 * Math.max(0, li)); inn.style.backgroundColor = tone(S.find === 'pair' ? paint(i) : '#e9e2d0', 0.66 + 0.2 * Math.max(0, -li));
    });
    const T = $('t'); T.value = Math.round(S.t * 1000); T.style.setProperty('--p', S.t * 100 + '%');
  }
  // 돌리기·확대
  const ptr = new Map(); let pinch = 0;
  stage.addEventListener('pointerdown', (e) => { stage.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  stage.addEventListener('pointermove', (e) => {
    const o = ptr.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; ptr.set(e.pointerId, n);
    if (ptr.size === 1) S.R = C.mul(C.mul(Ry((n[0] - o[0]) * 0.009), Rx((n[1] - o[1]) * 0.009)), S.R);
    else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch); pinch = d; }
    later();
  });
  const zoom = (k) => { S.zoom = Math.max(0.5, Math.min(2.4, S.zoom * k)); };
  const up = (e) => { ptr.delete(e.pointerId); pinch = 0; }; stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0012)); later(); }, { passive: false });
  let wait = 0; const later = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; draw3d(); }); };
  $('bFront').onclick = () => { front(); draw3d(); };

  // ── 접기 ──
  let anim = 0;
  function stop() { cancelAnimationFrame(anim); anim = 0; }
  function setT(v) {
    S.t = Math.max(0, Math.min(1, v)); draw3d();
    if (S.t >= 0.995 && !S.shown && S.guess) {
      S.shown = true; remember();
      if (S.quiz && S.guess !== 'skip') { S.score[1]++; if ((S.guess === 'yes') === chk.ok) S.score[0]++; }
      S.intro = false; drawNet(); build3d(); draw3d(); drawSay(); save();
    }
    drawBar();
  }
  function play(to) {
    stop(); const from = S.t, len = Math.max(250, Math.abs(to - from) * (S.step ? 4200 : 1700)), t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(to); return save(); }
    const tick = (n) => { const k = Math.min(1, (n - t0) / len), e = S.step ? k : k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; anim = k < 1 ? requestAnimationFrame(tick) : 0; setT(from + (to - from) * e); if (k === 1) save(); };
    anim = requestAnimationFrame(tick); drawBar();
  }
  $('bPlay').onclick = () => { if (S.edit) mode(false); if (!S.guess) return; play(S.t > 0.5 && !S.intro ? 0 : 1); };
  $('t').oninput = (e) => { stop(); setT(e.target.value / 1000); }; $('t').onchange = save;
  $('step').onchange = (e) => { S.step = e.target.checked; draw3d(); save(); };

  // ── 말해 주는 칸 ──
  function drawSay() {
    const el = $('say'); let h = '';
    if (S.edit) h = `<strong>모눈에 면을 그려 보세요</strong><p>빈칸을 끌면 새 면이 생겨요. 면을 끌어 옮기고, 둥근 손잡이로 크기를 바꿔요.</p><div class="row"><button class="main" data-do="done">다 고쳤어요</button><small>지금 면 ${S.faces.length}개</small></div>`;
    else if (!S.faces.length) h = `<strong>아직 전개도가 없어요</strong><div class="row"><button class="main" data-do="photo">사진으로 가져오기</button><button data-do="edit">직접 그리기</button></div>`;
    else if (S.intro) h = `<strong>문제집 전개도를 찍으면 이렇게 접어 볼 수 있어요</strong><p>아래 막대를 밀어 접고, 상자를 끌어 돌려 보세요.</p>`;
    else if (!S.guess) h = `<strong>접으면 상자가 될까요?</strong><p>머릿속으로 먼저 접어 보세요.${S.quiz && S.score[1] ? ` <small>지금까지 ${S.score[1]}문제 가운데 ${S.score[0]}문제 맞힘</small>` : ''}</p><div class="row"><button data-do="yes">상자가 돼요</button><button data-do="no">안 돼요</button><button data-do="skip">그냥 접기</button></div>`;
    else if (!S.shown) h = `<strong>${{ yes: '상자가 된다고 생각했어요', no: '안 된다고 생각했어요', skip: '접어 보세요' }[S.guess]}</strong><p>끝까지 접으면 결과가 나와요.</p>`;
    else {
      const d = chk.dims, g = S.guess === 'skip' || S.find ? '' : (S.guess === 'yes') === chk.ok ? '예상이 맞았어요. ' : '예상과 달랐어요. ';
      const next = S.quiz ? '<div class="row"><button class="main" data-do="quiz">다음 문제</button></div>' : '';
      if (chk.ok) h = `<strong class="good">${chk.kind === 'cube' ? '정육면체가 돼요' : '직육면체가 돼요'}</strong><p>${g}${findSay() || (chk.kind === 'cube' ? '모든 모서리의 길이가 같아요.' : `모서리 길이는 ${d[0]}칸, ${d[1]}칸, ${d[2]}칸이에요.`)}</p>${next}`;
      else {
        const p = chk.problems, one = p.filter((q) => q.type === p[0].type).slice(0, 2);
        h = `<strong class="no">상자가 되지 않아요</strong><p>${g}${one.map((q) => esc(q.text)).join('<br>')}</p>${next || '<div class="row"><button data-do="edit">고쳐 보기</button></div>'}`;
      }
    }
    el.innerHTML = h; drawTip();
  }
  function findSay() {
    if (S.find === 'pair') return '같은 색 두 면이 서로 마주 보고, 크기가 같아요.';
    if (S.find === 'edge') return S.hot ? (S.hot.edges.length > 1 ? '파란 두 선이 접으면 만나서 한 모서리가 돼요.' : '') : '펼친 그림에서 선을 하나 눌러 보세요.';
    if (S.find === 'dot') return S.hot ? `파란 점 ${new Set(S.hot.dots.map((k) => { const [i, c] = k.split(':').map(Number); return C.corners(S.faces[i])[c].join(); })).size}개가 접으면 한 꼭짓점에서 만나요.` : '펼친 그림에서 점을 하나 눌러 보세요.';
    return '';
  }
  function drawTip() {
    const f = S.edit && S.faces[S.sel];
    $('tip').textContent = f ? `고른 면: 가로 ${f.w}칸, 세로 ${f.h}칸` : S.edit ? '' : S.faces.length ? '실선은 자르는 선, 점선은 접는 선' : '';
  }
  function drawBar() {
    const can = !S.edit && S.shown && chk.ok;
    $('mView').setAttribute('aria-pressed', !S.edit); $('mEdit').setAttribute('aria-pressed', S.edit); $('viewTools').hidden = S.edit || !can; $('editTools').hidden = !S.edit; if (S.edit) net.setAttribute('tabindex', '0'); else net.removeAttribute('tabindex');
    document.querySelectorAll('[data-find]').forEach((b) => b.setAttribute('aria-pressed', S.find === b.dataset.find));
    $('eUndo').disabled = !S.undo.length; $('eRedo').disabled = !S.redo.length; $('eDel').disabled = !S.faces[S.sel]; $('eClear').disabled = !S.faces.length;
    const lock = S.edit || !S.guess || !S.faces.length || (chk.tree && chk.tree.loose.length > 0 && S.faces.length < 2);
    $('t').disabled = lock; $('bPlay').disabled = lock; $('bPlay').textContent = S.t > 0.5 && !anim && !S.intro ? '펼치기' : '접기'; $('step').checked = S.step;
  }
  $('say').onclick = (e) => {
    const d = e.target.dataset.do; if (!d) return;
    if (d === 'yes' || d === 'no' || d === 'skip') { S.guess = d; drawSay(); drawBar(); save(); play(1); }
    if (d === 'quiz') quiz(); if (d === 'edit') mode(true); if (d === 'photo') openPhoto(); if (d === 'done') mode(false);
  };

  // ── 문제 내기 · 예시 ──
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function quiz() {
    const cube = Math.random() < 0.3, d = cube ? [2, 2, 2] : [rint(1, 4), rint(1, 4), rint(2, 5)], fresh = !S.quiz; if (fresh) S.score = [0, 0];
    put(Math.random() < 0.5 ? C.randomNet(...d) : C.randomWrong(...d), { quiz: true });
  }
  $('bQuiz').onclick = quiz;
  const thumb = (l) => { const e = C.extent(l); return `<svg viewBox="-.1 -.1 ${e.w + 0.2} ${e.h + 0.2}">${l.map((f) => `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}"/>`).join('')}</svg>`; };
  let shelf = [];
  function openBook() {
    const boxes = [[4, 3, 2, 3], [5, 2, 2, 8], [3, 3, 1, 21], [4, 2, 1, 5], [5, 3, 2, 77], [4, 4, 2, 9]].map(([a, b, c, s]) => C.randomNet(a, b, c, seeded(s * 7919)));
    const mix = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const r = seeded((i + 3) * 104729), d = [[3, 2, 2], [2, 2, 2], [4, 3, 1], [3, 2, 1]][i % 4]; return (i * 5 + 1) % 8 < 3 ? C.randomNet(...d, r) : C.randomWrong(...d, r); });
    const list = [['정육면체 전개도 11가지', C.CUBES.map((s) => C.normalize(C.fromText(s)))], ['직육면체', boxes], ['될까, 안 될까?', mix]]; if (S.recent.length) list.unshift(['최근에 접은 것', S.recent]);
    shelf = list.flatMap((l) => l[1]); let n = 0;
    $('book').innerHTML = list.map(([t, l]) => `<h3>${t}</h3><div class="grid">${l.map((f, i) => `<button data-n="${n++}" aria-label="${t} ${i + 1}번">${thumb(f)}</button>`).join('')}</div>`).join('');
    $('dBook').showModal(); $('book').scrollTop = 0;
  }
  $('bBook').onclick = openBook;
  $('book').onclick = (e) => { const b = e.target.closest('[data-n]'); if (b) { $('dBook').close(); put(shelf[+b.dataset.n]); } };

  // ── 사진 ──
  const cv = $('cv'), ov = $('ov'), cx = cv.getContext('2d', { willReadFrequently: true }); let ready = null, cands = [], pickd = null, area = null, k = 1, turn = 0, pic = null;
  function openPhoto() { reset(); $('dPhoto').showModal(); }
  function reset() { ready = null; pic = null; cands = []; pickd = null; $('pick').hidden = false; $('shot').hidden = true; $('shotBar').hidden = true; $('fCam').value = ''; $('fPic').value = ''; }
  $('bPhoto').onclick = openPhoto; $('sAgain').onclick = reset;
  const say = (t) => ($('shotSay').textContent = t), rest = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20)));
  async function readFile(file) {
    if (!file) return; const url = URL.createObjectURL(file), im = new Image();
    try { im.src = url; await im.decode(); } catch { URL.revokeObjectURL(url); return toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); }
    URL.revokeObjectURL(url); pic = im; turn = 0; await scan();
  }
  $('fCam').onchange = $('fPic').onchange = (e) => readFile(e.target.files[0]);
  $('sTurn').onclick = () => { turn = (turn + 1) % 4; scan(); };
  async function scan() {
    const s = Math.min(1, 1300 / Math.max(pic.naturalWidth, pic.naturalHeight)), w = Math.round(pic.naturalWidth * s), h = Math.round(pic.naturalHeight * s), side = turn % 2;
    cv.width = side ? h : w; cv.height = side ? w : h; cx.setTransform(1, 0, 0, 1, cv.width / 2, cv.height / 2); cx.rotate(turn * Math.PI / 2); cx.drawImage(pic, -w / 2, -h / 2, w, h); cx.setTransform(1, 0, 0, 1, 0, 0);
    $('pick').hidden = true; $('shot').hidden = false; $('shotBar').hidden = false; ready = null; cands = []; choose(null); size(); say('전개도를 찾고 있어요…'); await rest();
    ready = NetScan.prepare(cx.getImageData(0, 0, cv.width, cv.height)); cands = NetScan.findAll(ready);
    if (cands.length === 1) return take(cands[0]);
    say(cands.length ? `전개도 ${cands.length}개를 찾았어요. 접을 것을 누르세요. 빠진 것은 손가락으로 네모를 그려 감싸세요.` : '저절로 찾지 못했어요. 전개도 하나를 손가락으로 네모를 그려 감싸 주세요.'); drawOv();
  }
  function size() {
    if (!cv.width) return; const r = $('shotArea').getBoundingClientRect(); k = Math.min(r.width / cv.width, r.height / cv.height);
    for (const e of [cv, ov]) { e.style.width = cv.width * k + 'px'; e.style.height = cv.height * k + 'px'; } ov.setAttribute('viewBox', `0 0 ${cv.width} ${cv.height}`); drawOv();
  }
  async function take(c) { say('꼼꼼하게 보고 있어요…'); await rest(); choose(NetScan.refine(ready, c)); }
  function choose(r) {
    pickd = r; $('sUse').disabled = !r;
    if (r) { const l = C.normalize(r.faces); r.name = r.faces.map((f) => { const m = r.faces.map((q) => q), x = Math.min(...m.map((q) => q.x)), y = Math.min(...m.map((q) => q.y)); return l.findIndex((q) => q.x === f.x - x && q.y === f.y - y); });
      say(r.n === 6 ? '면 6개를 찾았어요. 파란 선이 사진과 맞으면 접어 보세요.' : `면 ${r.n}개를 찾았어요. 사진과 다르면 네모로 다시 감싸거나, 접은 뒤 '고치기'에서 바로잡으세요.`); }
    drawOv();
  }
  function drawOv() {
    const px = 1 / k, poly = (q, c, more = '') => `<polygon points="${q.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ')}" class="${c}" style="stroke-width:${3.5 * px}" ${more}/>`; let o = '';
    if (!pickd) cands.forEach((c, i) => (o += c.quads.map((q) => poly(q, 'cand', `data-n="${i}"`)).join('')));
    if (pickd) pickd.quads.forEach((q, i) => { const m = [0, 1].map((a) => (q[0][a] + q[1][a] + q[2][a] + q[3][a]) / 4); o += poly(q, 'on') + `<text x="${m[0]}" y="${m[1]}" font-size="${24 * px}">${C.NAMES[pickd.name[i]]}</text>`; });
    if (area) o += `<rect x="${area.x}" y="${area.y}" width="${area.w}" height="${area.h}" class="drag" style="stroke-width:${3 * px}"/>`;
    ov.innerHTML = o;
  }
  let from = null; const op = (e) => { const r = ov.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  ov.addEventListener('pointerdown', (e) => { if (!ready) return; from = { p: op(e), n: e.target.dataset.n }; ov.setPointerCapture(e.pointerId); });
  ov.addEventListener('pointermove', (e) => { if (!from) return; const p = op(e), q = from.p; if (Math.hypot(p[0] - q[0], p[1] - q[1]) * k < 12 && !area) return; area = { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), w: Math.abs(p[0] - q[0]), h: Math.abs(p[1] - q[1]) }; drawOv(); });
  ov.addEventListener('pointerup', async () => {
    if (!from) return; const f = from, a = area; from = null; area = null;
    if (a && a.w * k > 40 && a.h * k > 40) {
      choose(null); say('감싼 곳을 읽고 있어요…'); await rest(); const r = NetScan.readArea(ready, a);
      if (r && r.n >= 3) choose(r); else { say('여기서는 전개도를 찾지 못했어요. 전개도 하나만 넉넉하게 감싸거나, 더 가까이에서 똑바로 찍어 보세요.'); drawOv(); }
    } else if (f.n != null) take(cands[+f.n]);
    else if (pickd) { choose(null); say('접을 전개도를 누르거나, 손가락으로 네모를 그려 감싸세요.'); } else drawOv();
  });
  ov.addEventListener('pointercancel', () => { from = null; area = null; drawOv(); });
  $('sUse').onclick = () => { if (!pickd) return; const f = pickd.faces; $('dPhoto').close(); put(f); reset(); };

  // ── 나머지 ──
  let tt = 0; function toast(m) { const e = $('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2400); }
  document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
  $('bSet').onclick = () => { $('oAsk').checked = S.opt.ask; $('oName').checked = S.opt.name; $('oFull').hidden = !document.fullscreenEnabled; $('dSet').showModal(); };
  $('oAsk').onchange = (e) => { S.opt.ask = e.target.checked; if (!S.opt.ask && !S.guess) S.guess = 'skip'; drawSay(); drawBar(); save(); };
  $('oName').onchange = (e) => { S.opt.name = e.target.checked; drawNet(); build3d(); draw3d(); save(); };
  $('oFull').onclick = () => { $('dSet').close(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };
  const ro = new ResizeObserver(() => { if (!drag) box = null; drawNet(); draw3d(); if (!$('shot').hidden) size(); }); ro.observe(net); ro.observe(stage); ro.observe($('shotArea'));
  load(); front(); refresh();
}

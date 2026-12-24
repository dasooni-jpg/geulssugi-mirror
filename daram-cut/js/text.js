/* 글자 그리기 (Canvas 2D → 텍스처) · 글꼴 불러오기 */
(function (G) {
'use strict';
const DC = G.DC, seg = G.Intl && Intl.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
const chars = DC.chars = (s) => seg ? [...seg.segment(s)].map((x) => x.segment) : [...s];
const FB = `'Pretendard Variable','Pretendard','Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif`;
const fontCss = (t) => `${t.italic ? 'italic ' : ''}${t.bold ? 700 : 400} ${t.size}px '${t.font === 'Pretendard' ? 'Pretendard Variable' : t.font}',${FB}`;
const loaded = new Set(); let links = new Set();
/* 필요한 글꼴만 그때그때 내려받음 */
DC.loadFont = async (font, text = '가나다 ABC 123', bold) => {
  const d = DC.FONTS.find((f) => f[0] === font);
  if (d && d[2] !== 'p' && !links.has(font)) { links.add(font); const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}${d[2] ? ':wght@' + d[2] : ''}&display=swap`; const p = new Promise((r) => { l.onload = l.onerror = r; setTimeout(r, 6000); }); document.head.append(l); await p; }
  const fam = font === 'Pretendard' ? 'Pretendard Variable' : font, key = fam + (bold ? 'b' : ''), need = [...new Set(text)].filter((c) => !loaded.has(key + c)).join('');
  if (!need) return false; try { await Promise.race([document.fonts.load(`${bold ? 700 : 400} 40px '${fam}'`, need), new Promise((r) => setTimeout(r, 8000))]); } catch (e) {} for (const c of need) loaded.add(key + c); return true;
};
DC.loadFonts = (P) => Promise.all(DC.all(P).filter((c) => c.text).map((c) => DC.loadFont(c.text.font, c.text.s + (c.text.dyn ? '0123456789:' : ''), c.text.bold)));
let mctx; const mc = () => mctx || (mctx = new OffscreenCanvas(8, 8).getContext('2d'));
const cache = new Map();
/* 줄바꿈과 글자 위치 계산 (프로젝트 픽셀 단위) */
const layout = (P, t, s) => {
  const key = JSON.stringify([s, t.font, t.size, t.bold, t.italic, t.ls, t.lh, t.align, t.maxW, P.w, loaded.size]); let L = cache.get(key); if (L) return L;
  const x = mc(); x.font = fontCss(t); const ls = t.ls || 0, max = P.w * (t.maxW || .9), wd = (q) => x.measureText(q).width + ls * Math.max(0, chars(q).length - 1), lines = [];
  for (const para of s.split('\n')) { let cur = ''; for (const w of para.split(/(\s+)/)) { if (!w) continue; if (cur && wd(cur + w) > max && w.trim()) { lines.push(cur.replace(/\s+$/, '')); cur = ''; } if (wd(w) > max) { for (const c of chars(w)) { if (cur && wd(cur + c) > max) { lines.push(cur); cur = ''; } cur += c; } } else cur += cur || w.trim() ? w : ''; } lines.push(cur); }
  const m = x.measureText('가Ágy'), asc = Math.max(m.fontBoundingBoxAscent || 0, t.size * .8), desc = Math.max(m.fontBoundingBoxDescent || 0, t.size * .2), lh = t.size * (t.lh || 1.25), W = Math.max(1, ...lines.map(wd)), H = lh * lines.length, base = (lh - asc - desc) / 2 + asc, out = [];
  lines.forEach((l, i) => { const w = wd(l), x0 = t.align === 'left' ? 0 : t.align === 'right' ? W - w : (W - w) / 2; let pre = '', n = 0; for (const c of chars(l)) { const a = x.measureText(pre).width; pre += c; const b = x.measureText(pre).width; out.push({ c, x: x0 + a + ls * n, w: b - a, y: i * lh + base, l: i }); n++; } });
  L = { g: out, W, H, asc, desc, lh, lines: lines.length }; if (cache.size > 200) cache.clear(); cache.set(key, L); return L;
};
const dynText = (c, lt) => { const t = c.text, left = Math.max(0, c.dur - lt); if (t.dyn === 'down') return String(Math.max(1, Math.ceil(left - 1e-3))); if (t.dyn === 'timer') { const s = Math.ceil(left - 1e-3); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); } return t.s || ' '; };
const pads = (t) => { const st = t.stroke && t.stroke.on ? t.stroke.w : 0, sh = t.shadow && t.shadow.on ? Math.max(Math.abs(t.shadow.x || 0), Math.abs(t.shadow.y || 0)) + (t.shadow.blur || 0) * 1.6 : 0, gl = t.glow && t.glow.on ? t.glow.size * 2.2 : 0, bx = t.box && t.box.on ? (t.box.pad || 0) : 0; return Math.ceil(Math.max(st + 4, bx + 2) + Math.max(sh, gl) + t.size * .12); };
DC.textSize = (P, c, lt = 0) => { const s = dynText(c, lt), L = layout(P, c.text, s), a = pads(c.text); return { w: L.W + a * 2, h: L.H + a * 2, pad: a, inner: c.text.box && c.text.box.on ? a - (c.text.box.pad || 0) : a }; };
const perChar = (c) => { const a = c.anim || {}; return [a.in, a.out, a.loop].some((x) => x && x.id.startsWith('t-')); };
/* 같은 결과면 같은 버전 문자열 → 다시 그리지 않음 */
DC.textVer = (P, c, lt, k) => { const s = dynText(c, lt), a = c.anim || {}; let mv = ''; if ((a.in && a.in.id.startsWith('t-') && lt < a.in.dur) || (a.out && a.out.id.startsWith('t-') && lt > c.dur - a.out.dur) || (a.loop && a.loop.id.startsWith('t-'))) mv = lt.toFixed(3); else if (c.text.kara && c.text.kara.on) mv = lt.toFixed(2); return JSON.stringify([c.text, s, k, loaded.size, P.w, mv]); };
const E = DC.EASE;
DC.drawText = (P, c, lt, k, cv) => {
  const t = c.text, s = dynText(c, lt), L = layout(P, t, s), pd = pads(t), w = L.W + pd * 2, h = L.H + pd * 2; k = Math.min(k, 4096 / Math.max(w, h));
  cv = cv || new OffscreenCanvas(1, 1); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k)); const x = cv.getContext('2d'); x.scale(k, k); x.translate(pd, pd); x.lineJoin = 'round'; x.lineCap = 'round'; x.textBaseline = 'alphabetic';
  const b = t.box && t.box.on ? t.box : null, sh = t.shadow && t.shadow.on ? t.shadow : null, gl = t.glow && t.glow.on ? t.glow : null, st = t.stroke && t.stroke.on && t.stroke.w > 0 ? t.stroke : null;
  if (b) { x.save(); x.globalAlpha = b.op == null ? 1 : b.op; x.fillStyle = b.color; const p = b.pad || 0, py = Math.max(0, p - (L.lh - L.asc - L.desc) * .5) * .72; if (sh) { x.shadowColor = rgba(sh.color, sh.op); x.shadowOffsetX = (sh.x || 0) * k; x.shadowOffsetY = (sh.y || 0) * k; x.shadowBlur = (sh.blur || 0) * k; } x.beginPath(); x.roundRect(-p, -py, L.W + p * 2, L.H + py * 2, Math.min(b.r || 0, (L.H + py * 2) / 2)); x.fill(); x.restore(); }
  x.font = fontCss(t); const n = L.g.length, a = c.anim || {}, pc = perChar(c);
  const state = (i, g) => { // 글자 하나의 움직임
    const o = { dx: 0, dy: 0, s: 1, r: 0, op: 1, blur: 0, col: null }; if (!pc) return o;
    const ap = (id, p) => { if (id === 't-type') o.op *= p > 0 ? 1 : 0; else if (id === 't-fade') o.op *= p; else if (id === 't-pop') { o.s *= Math.max(.001, E.back(p)); o.op *= Math.min(1, p * 4); } else if (id === 't-up') { o.dy += t.size * .7 * (1 - E.out(p)); o.op *= p; } else if (id === 't-drop') { o.dy -= t.size * 1.6 * (1 - E.bounce(p)); o.op *= Math.min(1, p * 5); } else if (id === 't-spin') { o.r += (1 - E.out(p)) * -3; o.s *= Math.max(.001, E.out(p)); o.op *= p; } else if (id === 't-blur') { o.blur += (1 - p) * t.size * .25; o.op *= p; } };
    const stag = (an, tm, rev) => { const ch = an.id === 't-type' ? an.dur / n : Math.min(.45, an.dur * .6), gap = n > 1 ? (an.dur - ch) / (n - 1) : 0, j = rev ? n - 1 - i : i; return DC.clamp((tm - gap * j) / Math.max(.001, ch), 0, 1); };
    if (a.in && a.in.id.startsWith('t-') && lt < a.in.dur) ap(a.in.id, stag(a.in, lt + 1e-4)); if (a.out && a.out.id.startsWith('t-') && lt > c.dur - a.out.dur) ap(a.out.id, stag(a.out, c.dur - lt));
    const lp = a.loop && a.loop.id; if (lp === 't-wave') o.dy += Math.sin(lt * 5 - i * .55) * t.size * .09; else if (lp === 't-jump') o.dy -= Math.pow(Math.max(0, Math.sin(lt * 5 - i * .5)), 3) * t.size * .24; else if (lp === 't-rainbow') o.col = `hsl(${(i * 28 - lt * 140) % 360} 92% 60%)`; else if (lp === 't-jitter') { const q = Math.floor(lt * 7), R = (z) => { const v = Math.sin((i + 1) * 127.1 + q * 311.7 + z * 74.7) * 43758.5; return v - Math.floor(v) - .5; }; o.dx += R(1) * t.size * .035; o.dy += R(2) * t.size * .035; o.r += R(3) * .07; }
    return o;
  };
  const S = L.g.map((g, i) => state(i, g));
  const each = (f) => L.g.forEach((g, i) => { const o = S[i]; if (o.op <= .002 || !g.c.trim()) return; x.save(); x.globalAlpha = o.op; if (o.blur > .3) x.filter = `blur(${(o.blur * k).toFixed(1)}px)`; const cx = g.x + g.w / 2, cy = g.y - L.asc * .35; x.translate(cx + o.dx, cy + o.dy); if (o.r) x.rotate(o.r); if (o.s !== 1) x.scale(o.s, o.s); f(g, -g.w / 2, L.asc * .35, o); x.restore(); });
  if (gl) for (const q of [1, .5]) { each((g, gx, gy) => { x.shadowColor = gl.color; x.shadowBlur = gl.size * q * 1.6 * k; x.fillStyle = gl.color; x.fillText(g.c, gx, gy); }); }
  if (sh && !b) each((g, gx, gy) => { x.shadowColor = rgba(sh.color, sh.op); x.shadowOffsetX = ((sh.x || 0) + 20000) * k; x.shadowOffsetY = (sh.y || 0) * k; x.shadowBlur = (sh.blur || 0) * k; if (st) { x.lineWidth = st.w * 2; x.strokeStyle = '#000'; x.strokeText(g.c, gx - 20000, gy); } x.fillStyle = '#000'; if (!t.hollow) x.fillText(g.c, gx - 20000, gy); });
  if (st) each((g, gx, gy) => { x.lineWidth = st.w * 2; x.strokeStyle = st.color; x.strokeText(g.c, gx, gy); if (t.hollow) { x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillText(g.c, gx, gy); } });
  if (!t.hollow) {
    let done = -1; if (t.kara && t.kara.on) { if (c.words && c.words.length) { const total = c.words.reduce((q, w) => q + chars(w.w).length, 0); let q = 0; for (const w of c.words) { const l = chars(w.w).length; if (lt >= w.t + w.d) q += l; else if (lt >= w.t) { q += l * (lt - w.t) / Math.max(.01, w.d); break; } else break; } done = q / Math.max(1, total) * n; } else done = lt / Math.max(.1, c.dur * .92) * n; }
    each((g, gx, gy, o) => { let f = o.col || t.color; if (t.grad && !o.col) { f = x.createLinearGradient(0, gy - L.asc * .78, 0, gy + L.desc * .2); f.addColorStop(0, t.grad[0]); f.addColorStop(1, t.grad[1]); } if (done >= 0 && L.g.indexOf(g) < done) f = t.kara.color; x.fillStyle = f; x.fillText(g.c, gx, gy); });
    if (t.under) { x.fillStyle = t.color; for (let i = 0; i < L.lines; i++) { const q = L.g.filter((g) => g.l === i); if (q.length) x.fillRect(q[0].x, q[0].y + t.size * .12, q[q.length - 1].x + q[q.length - 1].w - q[0].x, t.size * .06); } }
  }
  return { cv, w, h };
};
const rgba = DC.rgba = (h, a) => { const c = DC.hex(h).map((v) => Math.round(v * 255)); return `rgba(${c.join(',')},${a == null ? 1 : a})`; };

/* 스티커 그림 */
const stk = new Map();
DC.sticker = (c, onload) => {
  const key = c.sticker.e || c.sticker.id + (c.sticker.c || []).join(); let r = stk.get(key); if (r) return r.cv ? r : null; r = { cv: null }; stk.set(key, r);
  if (c.sticker.e) { const cv = new OffscreenCanvas(512, 512), x = cv.getContext('2d'); x.font = `400px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.sticker.e.length === 1 ? c.sticker.e + '\uFE0F' : c.sticker.e, 256, 282); Object.assign(r, { cv, w: 512, h: 512 }); return r; }
  const d = DC.ST[c.sticker.id]; if (!d) return null; const im = new Image(), src = d.f(c.sticker.c || d.c), txt = [...src.matchAll(/<!--T(.*?)-->/g)].map((m) => JSON.parse(m[1]));
  r.p = new Promise((res) => {
    im.onload = async () => {
      if (txt.length) await DC.loadFont('Black Han Sans', txt.map((t) => t[0]).join(''));
      const k = Math.min(3.4, 1200 / Math.max(d.w, d.h)) * (d.w >= 320 ? 1.6 : 1), cv = new OffscreenCanvas(Math.round(d.w * k), Math.round(d.h * k)), x = cv.getContext('2d'); x.drawImage(im, 0, 0, cv.width, cv.height); x.scale(k, k);
      for (const [s, tx, ty, sz, f, st, rot] of txt) { x.save(); x.translate(d.w / 2, d.h / 2); x.rotate(rot * Math.PI / 180); x.translate(tx - d.w / 2, ty - d.h / 2); x.font = `${sz}px 'Black Han Sans','Malgun Gothic',sans-serif`; x.textAlign = 'center'; if (st) { x.lineWidth = 10; x.lineJoin = 'round'; x.strokeStyle = st; x.strokeText(s, 0, 0); } x.fillStyle = f; x.fillText(s, 0, 0); x.restore(); }
      Object.assign(r, { cv, w: cv.width, h: cv.height }); res(); onload && onload();
    };
    im.onerror = res;
  });
  im.src = 'data:image/svg+xml,' + encodeURIComponent(src.replace(/<!--[^]*?-->/g, '')); return null;
};
DC.stickerReady = async (c) => { DC.sticker(c); const r = stk.get(c.sticker.e || c.sticker.id + (c.sticker.c || []).join()); if (r && r.p) await r.p; };
})(globalThis);

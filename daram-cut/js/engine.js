/* 장면 만들기: 프레임 읽기 + 합성 + 내보내기 */
(function (G) {
'use strict';
const DC = G.DC, MB = G.MB;
DC.Engine = class {
  constructor(canvas, o = {}) { this.c = new DC.Compositor(canvas); this.rd = new Map(); this.o = o; this.fr = new Map(); this.tick = 0; this.tcv = new Map(); this.onlate = () => {}; }
  setSize(w, h) { this.c.resize(w, h); }
  reader(c, m) { let r = this.rd.get(c.id); if (r && r.m !== m) { r.close(); r = null; } if (!r) { r = new DC.VReader(m); this.rd.set(c.id, r); } r.used = this.tick; return r; }
  st(c, lt) { return (c.in || 0) + lt * (c.speed || 1); }
  /* 클립 → 텍스처 */
  tex(P, c, lt, vs) {
    const C = this.c;
    if (c.type === 'video') { const m = DC.Media.get(c.media); if (!m || !m.vtrack) return this.missing(c); const s = vs; if (!s) { const t = C.tex.get('v' + c.id); return t && t.meta ? Object.assign({}, t.meta, { t: t.t }) : null; }
      const r = ({ 0: 0, 90: 1, 180: 2, 270: 3 })[s.rotation] || 0, cw = s.codedWidth, ch = s.codedHeight, big = m.w / (P.w * C.k) > 1.7, t = C.upload('v' + c.id, () => s.toVideoFrame(), 'f' + m.id + s.timestamp, cw, ch, big); if (!t) return null; t.meta = { w: cw, h: ch, dw: m.w, dh: m.h, rot: r, flip: s.flip }; return { ...t.meta, t: t.t }; }
    if (c.type === 'image') { const m = DC.Media.get(c.media); if (!m) return this.missing(c); let b = m.bitmap, v = m.id; if (m.frames) { const q = lt % m.loopDur; let f = m.frames[0]; for (const x of m.frames) if (x.t <= q) f = x; b = f.bmp; v = m.id + f.t; } const t = C.upload((m.frames ? 'g' : 'i') + m.id, b, v, b.width, b.height, !m.frames); return { t: t.t, w: b.width, h: b.height, dw: m.w, dh: m.h }; }
    if (c.type === 'text') { const s = DC.val(c, 'scale', lt), k = Math.min(3, Math.max(.25, Math.ceil(C.k * Math.max(s, .5) * 4) / 4)), ver = DC.textVer(P, c, lt, k), key = 't' + c.id, old = C.tex.get(key); if (old && old.ver === ver && old.meta) { old.used = C.tick; return { ...old.meta, t: old.t }; } let cv = this.tcv.get(c.id); if (!cv) { cv = new OffscreenCanvas(1, 1); this.tcv.set(c.id, cv); if (this.tcv.size > 40) this.tcv.delete(this.tcv.keys().next().value); } const r = DC.drawText(P, c, lt, k, cv), t = C.upload(key, cv, ver, cv.width, cv.height); t.meta = { w: cv.width, h: cv.height, dw: r.w, dh: r.h }; return { ...t.meta, t: t.t }; }
    if (c.type === 'sticker') { const r = DC.sticker(c, () => this.onlate()); if (!r) return null; const t = C.upload('s' + (c.sticker.e || c.sticker.id + (c.sticker.c || []).join()), r.cv, 1, r.w, r.h, true); return { t: t.t, w: r.w, h: r.h }; }
    return null;
  }
  missing() { if (!this.mcv) { const c = this.mcv = new OffscreenCanvas(960, 540), x = c.getContext('2d'); x.fillStyle = '#3a1512'; x.fillRect(0, 0, 960, 540); x.fillStyle = '#ffb4a6'; x.font = '600 44px sans-serif'; x.textAlign = 'center'; x.fillText('원본 파일이 없음 — 미디어에서 다시 연결할 것', 480, 285); } const t = this.c.upload('missing', this.mcv, 1, 960, 540); return { t: t.t, w: 960, h: 540 }; }
  static vids(ops) { const a = []; for (const o of ops) { if (o.k === 'clip' && o.c.type === 'video') a.push([o.c, o.lt]); if (o.k === 'trans') { if (o.a.type === 'video') a.push([o.a, o.lta]); if (o.b.type === 'video') a.push([o.b, o.ltb]); } } return a; }
  /* 정확한 한 장면 (멈춤·내보내기) */
  async exact(P, T, ops) { this.tick++; ops = ops || DC.collect(P, T); const got = new Map(); await Promise.all(DC.Engine.vids(ops).map(async ([c, lt]) => { const m = DC.Media.get(c.media); if (!m || !m.vtrack) return; try { got.set(c.id, await this.reader(c, m).get(this.st(c, lt) + 1e-4)); } catch (e) { if (!/Dispos/.test(e && e.name || '')) console.warn('프레임 읽기 실패', e); } })); for (const [c] of DC.Engine.vids(ops)) { const r = this.rd.get(c.id), s = got.get(c.id); if (s && r && r.dead) got.delete(c.id); } this.c.render(P, ops, (c, lt) => this.tex(P, c, lt, got.get(c.id))); this.sweep(P, T); }
  /* 재생 중 한 장면: 이미 풀린 프레임으로 바로 그림 */
  live(P, T) { this.tick++; const ops = DC.collect(P, T); this.c.render(P, ops, (c, lt) => { let s = null; if (c.type === 'video') { const m = DC.Media.get(c.media); if (m && m.vtrack) { const r = this.reader(c, m), t = this.st(c, lt); s = r.peek(t); r.pump(t); } } return this.tex(P, c, lt, s); }); this.warm(P, T); this.sweep(P, T); }
  /* 곧 나올 클립을 미리 풀어 둠 */
  warm(P, T) { for (const tr of P.tracks) if (tr.kind !== 'audio' && !tr.hide) for (const c of tr.clips) if (c.type === 'video' && c.start > T && c.start - T < 1.2) { const m = DC.Media.get(c.media); if (m && m.vtrack) this.reader(c, m).pump(c.in, 3); } }
  sweep(P, T) { if (this.rd.size < 4 || this.tick % 20) return; for (const [id, r] of this.rd) if (r.used < this.tick - 90) { r.close(); this.rd.delete(id); } }
  drop() { for (const r of this.rd.values()) r.close(); this.rd.clear(); }
  async ready(P) { await DC.loadFonts(P); await Promise.all(DC.all(P).filter((c) => c.sticker).map((c) => DC.stickerReady(c))); }
  destroy() { this.drop(); const e = this.c.g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
};

/* ── 내보내기 ── */
DC.exportSize = (P, short) => { const k = short / Math.min(P.w, P.h), ev = (v) => Math.round(v * k / 2) * 2; return [ev(P.w), ev(P.h)]; };
DC.exportRate = (w, h, fps, q) => Math.round(w * h * fps * ({ low: .055, mid: .1, high: .17 })[q] * (fps > 40 ? .75 : 1) / 1000) * 1000;
let aac = false;
DC.exportVideo = async (P, o) => { // o: {short,fps,q,format,range,writable,onprogress,signal}
  P = DC.clone(P); const [w, h] = DC.exportSize(P, o.short), [t0, t1] = o.range || [0, DC.total(P)], fps = o.fps, N = Math.max(1, Math.round((t1 - t0) * fps)), mp4 = o.format !== 'webm', rate = DC.exportRate(w, h, fps, o.q);
  let vc = null; for (const c of mp4 ? ['avc', 'hevc', 'av1', 'vp9'] : ['vp9', 'vp8', 'av1']) if (await MB.canEncodeVideo(c, { width: w, height: h, bitrate: rate })) { vc = c; break; }
  if (!vc) throw new Error('이 컴퓨터가 이 크기의 영상을 만들지 못함. 해상도를 낮춰 볼 것');
  const sound = DC.audible(P, (id) => DC.Media.get(id)).some((x) => x.b > t0 && x.a < t1); let ac = null;
  if (sound) { if (mp4) { if (!(await MB.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 })) && !aac) { MB.registerAacEncoder(); aac = true; } ac = (await MB.canEncodeAudio('aac')) ? 'aac' : 'opus'; } else ac = 'opus'; }
  const cv = new OffscreenCanvas(w, h), en = new DC.Engine(cv); en.setSize(w, h); await en.ready(P); const mix = new DC.Mixer((id) => DC.Media.get(id));
  const target = o.writable ? new MB.StreamTarget(o.writable, { chunked: true }) : new MB.BufferTarget(), out = new MB.Output({ format: mp4 ? new MB.Mp4OutputFormat({ fastStart: o.writable ? false : 'in-memory' }) : new MB.WebMOutputFormat(), target });
  const vs = new MB.VideoSampleSource({ codec: vc, bitrate: rate, keyFrameInterval: 2, latencyMode: 'quality' }), as = ac ? new MB.AudioBufferSource({ codec: ac, bitrate: 192000 }) : null; out.addVideoTrack(vs, { frameRate: fps }); if (as) out.addAudioTrack(as);
  const total = Math.round((N / fps) * DC.SR), off = Math.round(t0 * DC.SR); let ap = 0; const CH = DC.SR / 2;
  const audio = async (until) => { while (as && ap < Math.min(total, until)) { const n = Math.min(CH, total - ap), [L, R] = await mix.chunk(P, off + ap, n), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: DC.SR }); b.copyToChannel(L, 0); b.copyToChannel(R, 1); await as.add(b); ap += n; } };
  try {
    await out.start(); const st = performance.now(); let last = 0;
    for (let i = 0; i < N; i++) {
      if (o.signal && o.signal.aborted) throw new DOMException('취소', 'AbortError');
      await audio((i / fps + .5) * DC.SR); const T = t0 + i / fps; await en.exact(P, T + 1e-5); if (en.c.lost) throw new Error('그래픽 장치가 멈춤. 다른 프로그램을 닫고 다시 해 볼 것');
      const s = new MB.VideoSample(cv, { timestamp: i / fps, duration: 1 / fps }); await vs.add(s); s.close();
      const now = performance.now(); if (now - last > 120 || i === N - 1) { last = now; o.onprogress && o.onprogress((i + 1) / N, (now - st) / (i + 1) * (N - i - 1) / 1000, cv); await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
    }
    await audio(total); await out.finalize();
    return { blob: o.writable ? null : new Blob([target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' }), w, h, vc, ac, secs: (performance.now() - st) / 1000 };
  } catch (e) { await out.cancel().catch(() => {}); throw e; } finally { mix.reset(); en.destroy(); }
};
DC.exportAudio = async (P, o = {}) => { P = DC.clone(P); const mix = new DC.Mixer((id) => DC.Media.get(id)), [t0, t1] = o.range || [0, DC.total(P)], n = Math.round((t1 - t0) * DC.SR), L = new Float32Array(n), R = new Float32Array(n), s0 = Math.round(t0 * DC.SR); for (let p = 0; p < n; p += DC.SR) { if (o.signal && o.signal.aborted) throw new DOMException('취소', 'AbortError'); const k = Math.min(DC.SR, n - p), [a, b] = await mix.chunk(P, s0 + p, k); L.set(a, p); R.set(b, p); o.onprogress && o.onprogress((p + k) / n, 0); } mix.reset(); return DC.toWav(L, R); };
DC.exportGif = async (P, o) => { P = DC.clone(P); const [w, h] = DC.exportSize(P, o.short), fps = o.fps, [t0, t1] = o.range || [0, DC.total(P)], N = Math.max(1, Math.round((t1 - t0) * fps)), cv = new OffscreenCanvas(w, h), en = new DC.Engine(cv); en.setSize(w, h); await en.ready(P); const g = G.GIFENC.GIFEncoder(), c2 = new OffscreenCanvas(w, h), x = c2.getContext('2d', { willReadFrequently: true }), st = performance.now();
  try { for (let i = 0; i < N; i++) { if (o.signal && o.signal.aborted) throw new DOMException('취소', 'AbortError'); await en.exact(P, t0 + i / fps + 1e-5); x.drawImage(cv, 0, 0); const d = x.getImageData(0, 0, w, h).data, pal = G.GIFENC.quantize(d, 256), ix = G.GIFENC.applyPalette(d, pal); g.writeFrame(ix, w, h, { palette: pal, delay: Math.round(1000 / fps) }); o.onprogress && o.onprogress((i + 1) / N, (performance.now() - st) / (i + 1) * (N - i - 1) / 1000, cv); await new Promise((r) => setTimeout(r)); } g.finish(); return new Blob([g.bytes()], { type: 'image/gif' }); } finally { en.destroy(); } };
/* 거꾸로 재생용 새 영상 만들기 */
DC.makeReverse = async (m, a, b, o = {}) => {
  const k = Math.min(1, 1920 / Math.max(m.w, m.h)), w = Math.round(m.w * k / 2) * 2, h = Math.round(m.h * k / 2) * 2, fps = Math.min(60, Math.max(12, Math.round(m.fps || 30))), rate = DC.exportRate(w, h, fps, 'high'); let vc = null; for (const c of ['avc', 'vp9', 'vp8']) if (await MB.canEncodeVideo(c, { width: w, height: h, bitrate: rate })) { vc = c; break; } if (!vc) throw new Error('거꾸로 만들기를 지원하지 않는 컴퓨터임');
  const webm = vc !== 'avc', target = new MB.BufferTarget(), out = new MB.Output({ format: webm ? new MB.WebMOutputFormat() : new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target }), vs = new MB.VideoSampleSource({ codec: vc, bitrate: rate, keyFrameInterval: 1 }), as = m.atrack ? new MB.AudioBufferSource({ codec: 'opus', bitrate: 160000 }) : null; out.addVideoTrack(vs, { frameRate: fps }); if (as) out.addAudioTrack(as);
  await out.start(); const sink = new MB.CanvasSink(m.vtrack, { width: w, height: h, fit: 'fill' }), N = Math.max(1, Math.round((b - a) * fps)), seg = Math.max(8, Math.round(Math.min(1, 16e6 / (w * h) / 8) * fps)); let i = 0, ap = 0; const rd = as && new DC.AReader(m), read = as && DC._audio.makeRead(rd, m, false), tot = Math.round((b - a) * DC.SR);
  const audio = async (until) => { while (as && ap < Math.min(tot, until)) { const n = Math.min(24000, tot - ap), [L, R] = await read(b - (ap + n) / DC.SR, 1, n), f = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: DC.SR }); f.copyToChannel(L.reverse(), 0); f.copyToChannel(R.reverse(), 1); await as.add(f); ap += n; } };
  while (i < N) { if (o.signal && o.signal.aborted) { await out.cancel(); throw new DOMException('취소', 'AbortError'); } const n = Math.min(seg, N - i), ts = []; for (let j = n - 1; j >= 0; j--) ts.push(Math.max(m.t0, b - (i + j + 1) / fps + 1e-3)); const fr = []; for await (const r of sink.canvasesAtTimestamps(ts)) fr.push(r && r.canvas); await audio((i + n) / fps * DC.SR + 24000); for (let j = 0; j < n; j++) { const c = fr[n - 1 - j]; if (c) { const s = new MB.VideoSample(c, { timestamp: (i + j) / fps, duration: 1 / fps }); await vs.add(s); s.close(); } } i += n; o.onprogress && o.onprogress(i / N); }
  await audio(tot); await out.finalize(); rd && rd.close(); return new File([target.buffer], '거꾸로 ' + m.name.replace(/\.\w+$/, '') + (webm ? '.webm' : '.mp4'), { type: webm ? 'video/webm' : 'video/mp4' });
};

/* ── 모자이크 자동 따라가기: 작은 화면에서 무늬를 찾아 키프레임을 찍음 ── */
DC.track = async (P, clipId, from, o = {}) => {
  P = DC.clone(P); const c0 = DC.clip(P, clipId), c = c0; if (!c) return null; const Q = DC.clone(P); for (const t of Q.tracks) t.clips = t.clips.filter((x) => x.type === 'video' || x.type === 'image'); Q.tracks = Q.tracks.filter((t) => t.clips.length || t.kind === 'main');
  const W = P.w >= P.h ? 384 : Math.round(384 * P.w / P.h), H = Math.round(W * P.h / P.w), cv = new OffscreenCanvas(W, H), en = new DC.Engine(cv); en.setSize(W, H); const x = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  const grab = async (T) => { await en.exact(Q, T + 1e-5); x.drawImage(cv, 0, 0); const d = x.getImageData(0, 0, W, H).data, g = new Float32Array(W * H); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; return g; };
  const S = 24, smp = (g, cx, cy, w, h) => { const o = new Float32Array(S * S); let m = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const px = DC.clamp(cx + ((i + .5) / S - .5) * w, 0, W - 1.01), py = DC.clamp(cy + ((j + .5) / S - .5) * h, 0, H - 1.01), a = px | 0, b = py | 0, fx = px - a, fy = py - b, k = b * W + a; const v = (g[k] * (1 - fx) + g[k + 1] * fx) * (1 - fy) + (g[k + W] * (1 - fx) + g[k + W + 1] * fx) * fy; o[j * S + i] = v; m += v; } m /= S * S; let e = 0; for (let i = 0; i < o.length; i++) { o[i] -= m; e += o[i] * o[i]; } e = Math.sqrt(e) + 1e-3; for (let i = 0; i < o.length; i++) o[i] /= e; return o; }, dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const lt0 = from - c.start; let cx = (.5 + DC.val(c, 'x', lt0)) * W, cy = (.5 + DC.val(c, 'y', lt0)) * H, sc = 1; const w0 = DC.val(c, 'rw', lt0) * DC.val(c, 'scale', lt0) * W * .92, h0 = DC.val(c, 'rh', lt0) * DC.val(c, 'scale', lt0) * H * .92, step = 1 / Math.min(15, P.fps), pts = [{ t: lt0, x: cx, y: cy, s: 1, v: 1 }];
  try {
    let g = await grab(from), base = smp(g, cx, cy, w0, h0), tp = base.slice(), vx = 0, vy = 0, lost = null; const end = DC.end(c) - 1 / P.fps;
    for (let T = from + step; T <= end + 1e-6; T += step) {
      if (o.signal && o.signal.aborted) throw new DOMException('취소', 'AbortError'); g = await grab(T); let best = -2, bx = cx + vx, by = cy + vy, bs = sc; const R = Math.max(10, Math.min(w0, h0) * .55);
      const tryAt = (X, Y, z) => { const q = smp(g, X, Y, w0 * z, h0 * z), v = dot(q, tp) * .6 + dot(q, base) * .4; if (v > best) { best = v; bx = X; by = Y; bs = z; } };
      const px = cx + vx, py = cy + vy, st = Math.max(1.5, R / 7); for (let dy = -R; dy <= R; dy += st) for (let dx = -R; dx <= R; dx += st) tryAt(px + dx, py + dy, sc); for (let q = st / 2; q >= .4; q /= 2) { const ox = bx, oy = by; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) tryAt(ox + i * q, oy + j * q, bs); } for (const z of [.95, .975, 1.025, 1.05]) tryAt(bx, by, DC.clamp(sc * z, .3, 3.5));
      if (best < .45) { lost = T; break; } vx = vx * .4 + (bx - cx) * .6; vy = vy * .4 + (by - cy) * .6; cx = bx; cy = by; sc = bs; const q = smp(g, cx, cy, w0 * sc, h0 * sc); if (best > .7) for (let i = 0; i < tp.length; i++) tp[i] = tp[i] * .85 + q[i] * .15;
      pts.push({ t: T - c.start, x: cx, y: cy, s: sc, v: best }); o.onprogress && o.onprogress((T - from) / (end - from));
    }
    return { pts: pts.map((p) => ({ t: p.t, x: p.x / W - .5, y: p.y / H - .5, s: p.s })), lost, scale0: DC.val(c, 'scale', lt0) };
  } finally { en.destroy(); }
};
})(globalThis);

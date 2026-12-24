/* 미디어 가져오기 · 프레임 읽기 · 기기 저장(IndexedDB) */
(function (G) {
'use strict';
const DC = G.DC, MB = G.MB;
const FORMATS = [MB.MP4, MB.QTFF, MB.MATROSKA, MB.WEBM, MB.MP3, MB.WAVE, MB.OGG, MB.ADTS, MB.FLAC, MB.MPEG_TS];

/* ── 기기 저장소 ── */
const Store = DC.Store = {
  db: null, mem: { projects: new Map(), media: new Map() }, ok: false,
  async open() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('daram-cut', 1);
        r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('projects', { keyPath: 'id' }); const m = d.createObjectStore('media', { keyPath: 'id' }); m.createIndex('pid', 'pid'); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
        setTimeout(() => rej(new Error('timeout')), 5000);
      });
      this.ok = true; navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
    } catch (e) { this.ok = false; }
  },
  _r(store, mode, f) { return new Promise((res, rej) => { const tx = this.db.transaction(store, mode), rq = f(tx.objectStore(store)); if (mode === 'readwrite') { tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error || new Error('저장 공간 부족')); } else { rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); } }); },
  put(s, v) { if (!this.ok) { this.mem[s].set(v.id, v); return Promise.resolve(); } return this._r(s, 'readwrite', (o) => o.put(v)); },
  get(s, id) { return this.ok ? this._r(s, 'readonly', (o) => o.get(id)) : Promise.resolve(this.mem[s].get(id)); },
  all(s) { return this.ok ? this._r(s, 'readonly', (o) => o.getAll()) : Promise.resolve([...this.mem[s].values()]); },
  del(s, id) { if (!this.ok) { this.mem[s].delete(id); return Promise.resolve(); } return this._r(s, 'readwrite', (o) => o.delete(id)); },
  mediaOf(pid) { return this.ok ? this._r('media', 'readonly', (o) => o.index('pid').getAll(pid)) : Promise.resolve([...this.mem.media.values()].filter((m) => m.pid === pid)); },
  async delProject(id) { for (const m of await this.mediaOf(id)) await this.del('media', m.id); await this.del('projects', id); },
};

/* ── 미디어 목록 ── */
const Media = DC.Media = {
  map: new Map(), onchange: () => {}, queue: Promise.resolve(), busy: 0, paused: () => false,
  get(id) { return this.map.get(id); },
  list() { return [...this.map.values()]; },
  clear() { for (const m of this.map.values()) closeMedia(m); this.map.clear(); },
  remove(id) { const m = this.map.get(id); if (m) { closeMedia(m); this.map.delete(id); } },
  /* 파일 하나를 읽어 미디어 항목으로 */
  async add(file, o = {}) {
    const m = { id: o.id || DC.uid('m'), name: o.name || file.name || '이름 없음', file, type: '', dur: 0, w: 0, h: 0, ...o.extra };
    const mime = file.type || '', ext = (m.name.split('.').pop() || '').toLowerCase();
    if (mime.startsWith('image/') || /^(png|jpe?g|webp|gif|bmp|svg|avif)$/.test(ext)) await openImage(m, mime, ext);
    else await openAV(m, ext);
    if (o.meta) { m.thumb = o.meta.thumb; if (o.meta.peaks) m.peaks = o.meta.peaks; }
    this.map.set(m.id, m); this.onchange(); this.analyze(m); return m;
  },
  /* 필름 띠·파형 만들기 (뒤에서 차례대로) */
  analyze(m) {
    if (m.type === 'image') return;
    this.busy++;
    this.queue = this.queue.then(async () => {
      try { if (m.vtrack && !m.strip) await makeStrip(m); if (m.atrack && !m.peaks) await makePeaks(m); }
      catch (e) { if (this.map.has(m.id)) console.warn('분석 실패', m.name, e); }
      this.busy--; if (this.map.has(m.id)) { m.ready = true; this.onchange(m); }
    });
  },
};
const closeMedia = (m) => { try { m.input && m.input.dispose(); } catch (e) {} if (m.bitmap && m.bitmap.close) m.bitmap.close(); if (m.frames) m.frames.forEach((f) => f.bmp.close()); };

async function openImage(m, mime, ext) {
  m.type = 'image'; let bmp;
  if (mime === 'image/svg+xml' || ext === 'svg') {
    const url = URL.createObjectURL(m.file), im = new Image(); im.src = url; await im.decode(); const k = Math.max(1, 1600 / Math.max(im.naturalWidth || 800, im.naturalHeight || 800));
    const c = new OffscreenCanvas(Math.round((im.naturalWidth || 800) * k), Math.round((im.naturalHeight || 800) * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); bmp = await createImageBitmap(c);
  } else {
    if ((mime === 'image/gif' || mime === 'image/webp' || (mime === 'image/png' && new TextDecoder('latin1').decode(await m.file.slice(0, 4096).arrayBuffer()).includes('acTL'))) && G.ImageDecoder) { // 움직이는 그림
      try {
        const d = new ImageDecoder({ data: await m.file.arrayBuffer(), type: mime }); await d.tracks.ready; const n = d.tracks.selectedTrack.frameCount;
        if (n > 1) { let t = 0; m.frames = []; for (let i = 0; i < Math.min(n, 400); i++) { const { image } = await d.decode({ frameIndex: i }); const s = Math.min(1, (n < 13 ? 1280 : 720) / Math.max(image.displayWidth, image.displayHeight)); const b = await createImageBitmap(image, { resizeWidth: Math.max(1, Math.round(image.displayWidth * s)), resizeHeight: Math.max(1, Math.round(image.displayHeight * s)) }); const du = (image.duration || 100000) / 1e6; m.frames.push({ t, bmp: b }); t += du; image.close(); } m.loopDur = t; }
        d.close();
      } catch (e) { m.frames = null; }
    }
    try { bmp = await createImageBitmap(m.file); } catch (e) { throw new Error('이 그림 형식은 브라우저가 열지 못함 (아이폰 HEIC 사진이면 JPG로 바꿔서 넣을 것)'); }
    const max = 4096; if (Math.max(bmp.width, bmp.height) > max) { const s = max / Math.max(bmp.width, bmp.height), b2 = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * s), resizeHeight: Math.round(bmp.height * s), resizeQuality: 'high' }); bmp.close(); bmp = b2; }
  }
  m.bitmap = bmp; m.w = bmp.width; m.h = bmp.height; m.dur = m.loopDur || 0; m.thumb = await shot(bmp, bmp.width, bmp.height);
}
async function shot(src, w, h) { const k = 180 / Math.max(w, h) * (w > h ? 1.4 : 1), c = new OffscreenCanvas(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); const b = await c.convertToBlob({ type: 'image/webp', quality: .8 }); return await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }

async function openAV(m, ext) {
  let input;
  try { input = new MB.Input({ source: new MB.BlobSource(m.file), formats: FORMATS }); if (!(await input.canRead())) throw 0; }
  catch (e) { throw new Error(/^(avi|wmv|flv|mpg|mpeg|rmvb|asf)$/.test(ext) ? `${ext.toUpperCase()} 파일은 브라우저가 열지 못함. MP4로 바꾼 뒤 넣을 것` : '영상·소리·그림 파일이 아니거나 파일이 손상됨'); }
  const v = await input.getPrimaryVideoTrack(), a = await input.getPrimaryAudioTrack();
  if (!G.VideoDecoder) throw new Error('이 브라우저는 영상 편집을 지원하지 않음. 최신 크롬이나 엣지에서 열 것');
  let vok = v && await v.canDecode(), aok = a && await a.canDecode();
  if (v && !vok) { const c = await v.getCodec(); throw new Error(c === 'hevc' ? '아이폰 고효율(HEVC) 영상인데 이 컴퓨터가 풀지 못함. 아이폰 설정 → 카메라 → 포맷 → "높은 호환성"으로 찍거나 MP4(H.264)로 바꿔 넣을 것' : `이 영상 코덱(${c || '알 수 없음'})은 지원하지 않음. MP4(H.264)로 바꿔 넣을 것`); }
  if (!vok && !aok) throw new Error('재생할 수 있는 영상이나 소리가 없음');
  m.input = input; m.type = vok ? 'video' : 'audio'; m.vtrack = vok ? v : null; m.atrack = aok ? a : null; m.silentCodec = !!(a && !aok);
  m.t0 = vok ? Math.max(0, await v.getFirstTimestamp()) : 0;
  const vd = vok ? await v.computeDuration() : 0, ad = aok ? await a.computeDuration() : 0; m.dur = vok ? (vd || ad) : ad;
  if (!(m.dur > 0.01)) throw new Error('길이가 0인 파일임');
  if (vok) { m.w = await v.getDisplayWidth(); m.h = await v.getDisplayHeight(); try { const s = await v.computePacketStats(60); m.fps = Math.round((s.averagePacketRate || 30) * 100) / 100; } catch (e) { m.fps = 30; } }
  if (aok) { m.sr = await a.getSampleRate(); m.ch = await a.getNumberOfChannels(); }
}
/* 필름 띠: 일정 간격 그림을 한 장의 판에 모음 */
async function makeStrip(m) {
  const H = 60, W = Math.max(24, Math.min(150, Math.round(H * m.w / m.h))), n = DC.clamp(Math.ceil(m.dur / 1), 1, 160), step = m.dur / n;
  const cols = Math.min(n, 32), cv = new OffscreenCanvas(W * cols, H * Math.ceil(n / cols)), x = cv.getContext('2d');
  m.strip = { cv, W, H, n, step, cols, got: 0 };
  const sink = new MB.CanvasSink(m.vtrack, { width: W * 2, height: H * 2, fit: 'cover', poolSize: 2 }), ps = new MB.EncodedPacketSink(m.vtrack);
  const times = []; for (let i = 0; i < n; i++) { const t = m.t0 + (i + .3) * step; let u = t; try { const k = await ps.getKeyPacket(t); if (k && t - k.timestamp < Math.max(step * 1.5, .5)) u = k.timestamp; } catch (e) {} times.push(u); }
  let i = 0, last = performance.now();
  for await (const r of sink.canvasesAtTimestamps(times)) {
    if (!Media.map.has(m.id) && i > 2) return;
    if (r) { x.drawImage(r.canvas, (i % cols) * W, Math.floor(i / cols) * H, W, H); if (i === Math.min(1, n - 1) && !m.thumb) m.thumb = await shot(r.canvas, W * 2, H * 2); }
    m.strip.got = ++i; if (performance.now() - last > 400) { last = performance.now(); Media.onchange(m); }
    while (Media.paused()) await new Promise((r) => setTimeout(r, 200));
  }
}
async function makePeaks(m) {
  const n = Math.ceil(m.dur * DC.PPS) + 2, pk = new Uint8Array(n), sink = new MB.AudioBufferSink(m.atrack); let last = performance.now(); m.peaksLive = pk;
  for await (const { buffer, timestamp } of sink.buffers()) {
    if (!Media.map.has(m.id)) return;
    const sr = buffer.sampleRate, L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
    for (let i = 0; i < L.length; i += 2) { const b = Math.floor((timestamp + i / sr) * DC.PPS); if (b < 0 || b >= n) continue; const v = Math.min(255, Math.max(Math.abs(L[i]), Math.abs(R[i])) * 255); if (v > pk[b]) pk[b] = v; }
    if (performance.now() - last > 500) { last = performance.now(); Media.onchange(m); await new Promise((r) => setTimeout(r)); }
    while (Media.paused()) await new Promise((r) => setTimeout(r, 200));
  }
  m.peaks = pk; delete m.peaksLive;
}

/* ── 영상 프레임 읽기: 앞으로 갈 때는 이어서 풀고, 멀리 뛰면 새로 시작 ── */
DC.VReader = class {
  constructor(m) { this.m = m; this.sink = new MB.VideoSampleSink(m.vtrack); this.ps = new MB.EncodedPacketSink(m.vtrack); this.q = []; this.it = null; this.done = false; this.chain = Promise.resolve(); this.jobs = 0; this.dead = false; this.used = 0; this.ver = 0; }
  _lock(f) { this.jobs++; const p = this.chain.then(() => this.dead ? null : f()); this.chain = p.catch(() => {}).then(() => { this.jobs--; }); return p; }
  _map(t) { return DC.clamp(t, 0, Math.max(0, this.m.dur - .001)) + 0; }
  async _pull() { const r = await this.it.next(); if (r.done) { this.done = true; return false; } if (this.dead) { r.value.close(); return false; } this.q.push(r.value); return true; }
  async _restart(t) { if (this.it) { const it = this.it; this.it = null; it.return && it.return().catch(() => {}); } this.q.forEach((s) => s.close()); this.q = []; this.done = false; this.it = this.sink.samples(Math.max(t, this.m.t0)); }
  _trim(t) { while (this.q.length > 1 && this.q[1].timestamp <= t + 1e-4) this.q.shift().close(); }
  async _need(t) {
    if (!this.it) return true; if (!this.q.length) return !this.done ? false : true;
    if (t < this.q[0].timestamp - 1e-3) return this.q[0].timestamp > this.m.t0 + 1e-3;
    const last = this.q[this.q.length - 1].timestamp; if (this.done || t < last + .35) return false;
    try { const k = await this.ps.getKeyPacket(t); return !k || k.timestamp > last + 1e-3; } catch (e) { return true; }
  }
  /* 정확한 프레임 (멈춤 화면·내보내기) */
  get(t) { t = this._map(t); return this._lock(async () => { if (await this._need(t)) await this._restart(t); while (!this.done && (!this.q.length || this.q[this.q.length - 1].timestamp <= t + 1e-4)) { if (!(await this._pull())) break; this._trim(t); } this._trim(t); return this.q[0] || null; }); }
  /* 지금 있는 것 중 가장 알맞은 프레임 (재생 중) */
  peek(t) { t = this._map(t); this._trim(t); let s = this.q[0]; for (const x of this.q) if (x.timestamp <= t + 1e-4) s = x; return s || null; }
  /* 미리 풀어 두기 */
  pump(t, n = 5) { if (this.jobs) return; t = this._map(t); this._lock(async () => { if (await this._need(t)) await this._restart(t); let c = 0; while (!this.done && c++ < 30 && (this.q.length < n || this.q[this.q.length - 1].timestamp <= t)) { if (!(await this._pull())) break; this._trim(t); } }); }
  close() { this.dead = true; this.chain.then(() => { if (this.it) this.it.return && this.it.return().catch(() => {}); this.q.forEach((s) => s.close()); this.q = []; }); }
};

/* ── 소리 읽기: 원본 샘플 번호로 구간을 꺼냄 ── */
DC.AReader = class {
  constructor(m) { this.m = m; this.sr = m.sr; this.sink = new MB.AudioBufferSink(m.atrack); this.b = []; this.it = null; this.done = false; this.small = m.dur < 90; }
  async block(i0, n) { // [L,R] 길이 n
    const L = new Float32Array(n), R = new Float32Array(n), i1 = i0 + n, max = Math.ceil((this.m.dur + .5) * this.sr); if (i1 <= 0 || i0 >= max) return [L, R];
    const s = Math.max(0, i0); let lastEnd = this.b.length ? this.b[this.b.length - 1].e : -1, first = this.b.length ? this.b[0].s : 1e15;
    if (!this.it || (s < first && !(this.b.length && this.head)) || (!this.done && s > lastEnd + this.sr * 2)) { if (this.it && this.it.return) this.it.return().catch(() => {}); this.b = []; this.done = false; this.head = this.small || s === 0; this.it = this.sink.buffers(this.small ? 0 : Math.max(0, s / this.sr - .05)); lastEnd = -1; }
    while (!this.done && lastEnd < i1) { const r = await this.it.next(); if (r.done) { this.done = true; break; } const { buffer: f, timestamp } = r.value, st = Math.round(timestamp * this.sr); this.b.push({ s: st, e: st + f.length, l: f.getChannelData(0), r: f.numberOfChannels > 1 ? f.getChannelData(1) : f.getChannelData(0) }); lastEnd = st + f.length; if (!this.small) while (this.b.length > 2 && this.b[0].e < i0 - this.sr) { this.b.shift(); this.head = false; } }
    for (const k of this.b) { if (k.e <= i0 || k.s >= i1) continue; const a = Math.max(i0, k.s), z = Math.min(i1, k.e); L.set(k.l.subarray(a - k.s, z - k.s), a - i0); R.set(k.r.subarray(a - k.s, z - k.s), a - i0); }
    return [L, R];
  }
  close() { if (this.it && this.it.return) this.it.return().catch(() => {}); this.b = []; }
};
})(globalThis);

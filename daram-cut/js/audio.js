/* 소리 섞기 · 빠르기(음높이 유지) · 목소리 바꾸기 · 잡음 줄이기 · 재생 예약 */
(function (G) {
'use strict';
const DC = G.DC, SR = DC.SR = 48000;
DC.VOICES = [['none', '원래 목소리'], ['child', '아이 목소리'], ['helium', '헬륨 가스'], ['deep', '굵은 목소리'], ['monster', '괴물'], ['robot', '로봇'], ['phone', '전화기'], ['radio', '교내 방송'], ['echo', '메아리'], ['hall', '강당 울림']];
const PITCH = { child: 1.28, helium: 1.7, deep: .8, monster: .6, robot: .95 };
const herm = (a, b, c, d, t) => { const p = (3 * (b - c) - a + d) * .5, q = a - 2.5 * b + 2 * c - .5 * d, r = (c - a) * .5; return ((p * t + q) * t + r) * t + b; };

/* 원본을 48kHz 로 읽는 함수 만들기 (pos: 원본 초) */
const makeRead = (rd, m, loop, rev) => async (pos, step, n) => {
  const sr = rd.sr, st = step * sr / SR; let p0 = pos * sr; const len = Math.floor(m.dur * sr);
  const L = new Float32Array(n), R = new Float32Array(n); let done = 0;
  while (done < n) {
    let base = p0 + done * st, cnt = n - done; if (loop && len > 0) { base = ((base % len) + len) % len; cnt = Math.min(cnt, Math.max(1, Math.ceil((len - base) / st))); }
    const i0 = Math.floor(base) - 1, need = Math.ceil(cnt * st) + 5, [a, b] = await rd.block(i0, need);
    for (let i = 0; i < cnt; i++) { const x = base + i * st - i0, j = Math.floor(x), f = x - j; if (f < 1e-6) { L[done + i] = a[j]; R[done + i] = b[j]; } else { L[done + i] = herm(a[j - 1], a[j], a[j + 1], a[j + 2] || 0, f); R[done + i] = herm(b[j - 1], b[j], b[j + 1], b[j + 2] || 0, f); } }
    done += cnt;
  }
  return [L, R];
};
/* WSOLA: 음높이를 지키며 빠르기 바꾸기 */
class Stretch {
  constructor(read, tempo, pos) { this.read = read; this.t = tempo; this.src = pos * SR; this.k = 0; this.prev = null; this.fL = []; this.have = 0; this.off = 0; }
  async frame() {
    const N = 2048, H = 1024, S = 480, nom = this.src + this.k * H * this.t; this.k++; let at = nom;
    if (this.prev) { // 앞 조각과 가장 자연스럽게 이어지는 자리 찾기
      const [a, b] = await this.read((nom - S) / SR, 1, H + S * 2), pl = this.prev[0], pr = this.prev[1], sc = (o, st) => { let s = 0, e = 1e-9; for (let i = 0; i < H; i += st) { const x = a[o + i] + b[o + i]; s += x * (pl[i] + pr[i]); e += x * x; } return s / Math.sqrt(e); };
      let best = S, bv = -1e9; for (let o = 0; o <= S * 2; o += 8) { const v = sc(o, 8); if (v > bv) { bv = v; best = o; } } let b2 = best, v2 = -1e9; for (let o = Math.max(0, best - 7); o <= Math.min(S * 2, best + 7); o++) { const v = sc(o, 3); if (v > v2) { v2 = v; b2 = o; } } at = nom - S + b2;
    }
    const [L, R] = await this.read(at / SR, 1, N), oL = new Float32Array(H), oR = new Float32Array(H);
    for (let i = 0; i < H; i++) { const w = .5 - .5 * Math.cos(Math.PI * i / H); oL[i] = this.prev ? this.prev[0][i] * (1 - w) + L[i] * w : L[i]; oR[i] = this.prev ? this.prev[1][i] * (1 - w) + R[i] * w : R[i]; }
    this.prev = [L.slice(H), R.slice(H)]; this.fL.push([oL, oR]); this.have += H;
  }
  async pull(n) { while (this.have - this.off < n) await this.frame(); const L = new Float32Array(n), R = new Float32Array(n); let d = 0; while (d < n) { const [a, b] = this.fL[0], c = Math.min(n - d, a.length - this.off); L.set(a.subarray(this.off, this.off + c), d); R.set(b.subarray(this.off, this.off + c), d); d += c; this.off += c; if (this.off >= a.length) { this.fL.shift(); this.have -= a.length; this.off = 0; } } return [L, R]; }
}
/* 흐름 중간에서 음높이 바꾸기(늘린 소리를 p 배속으로 읽기) */
class Pitch {
  constructor(st, p) { this.st = st; this.p = p; this.x = 1; this.bl = new Float32Array(1); this.br = new Float32Array(1); }
  async pull(n) { const need = Math.ceil(this.x + n * this.p) + 3 - this.bl.length; if (need > 0) { const [a, b] = await this.st.pull(need), L = new Float32Array(this.bl.length + need), R = new Float32Array(L.length); L.set(this.bl); L.set(a, this.bl.length); R.set(this.br); R.set(b, this.br.length); this.bl = L; this.br = R; }
    const o = new Float32Array(n), q = new Float32Array(n), a = this.bl, b = this.br; for (let i = 0; i < n; i++) { const x = this.x + i * this.p, j = Math.floor(x), f = x - j; o[i] = herm(a[j - 1], a[j], a[j + 1], a[j + 2], f); q[i] = herm(b[j - 1], b[j], b[j + 1], b[j + 2], f); }
    this.x += n * this.p; const cut = Math.floor(this.x) - 1; this.bl = a.slice(cut); this.br = b.slice(cut); this.x -= cut; return [o, q]; }
}
/* FFT */
const fft = DC.fft = (re, im, inv) => { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let l = 2; l <= n; l <<= 1) { const a = 2 * Math.PI / l * (inv ? 1 : -1), wr = Math.cos(a), wi = Math.sin(a), h = l >> 1; for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } };
/* 잡음 줄이기: 주파수마다 바닥 소음을 추적해 덜어 냄. 좌우를 한 번에 처리 */
class Denoise {
  constructor(amt) { this.a = amt; const N = this.N = 1024; this.H = 256; this.win = Float32Array.from({ length: N }, (_, i) => Math.sqrt(.5 - .5 * Math.cos(2 * Math.PI * i / N))); this.in = [new Float32Array(N), new Float32Array(N)]; this.out = [new Float32Array(N), new Float32Array(N)]; this.nf = new Float32Array(N / 2 + 1).fill(1e-9); this.sm = new Float32Array(N / 2 + 1); this.g = new Float32Array(N / 2 + 1).fill(1); this.min = []; this.cnt = 0; this.pos = 0; this.fr = 0; }
  get lat() { return this.N; }
  run() {
    const N = this.N, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) { re[i] = this.in[0][i] * this.win[i]; im[i] = this.in[1][i] * this.win[i]; } fft(re, im);
    const K = N / 2; if (!this.cur) this.cur = new Float32Array(K + 1).fill(1e9);
    for (let k = 0; k <= K; k++) { const j = (N - k) % N, p = (re[k] * re[k] + im[k] * im[k] + re[j] * re[j] + im[j] * im[j]) * .5; this.sm[k] = this.fr < 2 ? p : this.sm[k] * .8 + p * .2; if (this.sm[k] < this.cur[k]) this.cur[k] = this.sm[k]; }
    if (++this.cnt >= 40) { this.cnt = 0; this.min.push(this.cur); if (this.min.length > 6) this.min.shift(); this.cur = Float32Array.from(this.sm); }
    const fl = Math.pow(10, -(6 + this.a * 22) / 20); for (let k = 0; k <= K; k++) { let m = this.cur[k]; for (const q of this.min) if (q[k] < m) m = q[k]; const nz = m * 4.2 * (1 + this.a * 1.6), snr = this.sm[k] / (nz + 1e-12), t = DC.clamp(Math.sqrt(Math.max(0, 1 - 1 / Math.max(1e-6, snr))), fl, 1); this.g[k] += (t - this.g[k]) * (t > this.g[k] ? .7 : .25); }
    const hp = 80 * N / SR; for (let k = 0; k < N; k++) { const b = k <= K ? k : N - k, gn = this.g[b] * (b < hp ? .1 : 1); re[k] *= gn; im[k] *= gn; } fft(re, im, true);
    for (let i = 0; i < N; i++) { this.out[0][i] += re[i] * this.win[i] * .5; this.out[1][i] += im[i] * this.win[i] * .5; } this.fr++;
  }
  process(L, R) { const N = this.N, H = this.H, n = L.length; for (let i = 0; i < n; i++) { const q = N - H + this.pos; this.in[0][q] = L[i]; this.in[1][q] = R[i]; L[i] = this.out[0][this.pos]; R[i] = this.out[1][this.pos]; if (++this.pos === H) { this.pos = 0; this.out[0].copyWithin(0, H); this.out[1].copyWithin(0, H); this.out[0].fill(0, N - H); this.out[1].fill(0, N - H); this.run(); this.in[0].copyWithin(0, H); this.in[1].copyWithin(0, H); } } }
}
const biq = (type, f, q, gain = 0) => { const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), a = s / (2 * q); let b0, b1, b2, a0 = 1 + a, a1 = -2 * c, a2 = 1 - a; if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else { b1 = -(1 + c); b0 = b2 = -b1 / 2; } const z = [[0, 0], [0, 0]]; return (x, ch) => { const st = z[ch], y = b0 / a0 * x + st[0]; st[0] = b1 / a0 * x - a1 / a0 * y + st[1]; st[1] = b2 / a0 * x - a2 / a0 * y; return y; }; };
class Voice {
  constructor(id) { this.id = id; this.n = 0; if (id === 'phone') this.f = [biq('hp', 400, .8), biq('hp', 400, .8), biq('lp', 3000, .8), biq('lp', 3000, .8)]; if (id === 'radio') this.f = [biq('hp', 240, .7), biq('lp', 4200, 1.4)]; if (id === 'monster') this.f = [biq('lp', 3600, .7)]; if (id === 'echo' || id === 'hall' || id === 'radio') { this.d = (id === 'echo' ? [.32] : id === 'radio' ? [.11, .17] : [.0297, .0371, .0411, .0437, .0713, .0997]).map((t) => ({ l: new Float32Array(Math.round(t * SR)), r: new Float32Array(Math.round(t * SR * 1.03)), i: 0, j: 0, zl: 0, zr: 0 })); } }
  process(L, R) {
    const id = this.id, n = L.length; for (let i = 0; i < n; i++) {
      let a = L[i], b = R[i]; if (this.f) for (const f of this.f) { a = f(a, 0); b = f(b, 1); }
      if (id === 'phone') { a = Math.tanh(a * 3) * .6; b = Math.tanh(b * 3) * .6; } else if (id === 'robot') { const m = Math.sin(2 * Math.PI * 55 * this.n / SR); a = a * (.35 + .9 * m); b = b * (.35 + .9 * m); }
      if (this.d) { const fb = id === 'echo' ? .42 : id === 'radio' ? .25 : .78, wet = id === 'echo' ? .5 : id === 'radio' ? .3 : .13, damp = id === 'hall' ? .35 : .2; let x = 0, y = 0; for (const d of this.d) { const p = d.l[d.i], q = d.r[d.j]; d.zl = p * (1 - damp) + d.zl * damp; d.zr = q * (1 - damp) + d.zr * damp; d.l[d.i] = a + d.zl * fb; d.r[d.j] = b + d.zr * fb; if (++d.i >= d.l.length) d.i = 0; if (++d.j >= d.r.length) d.j = 0; x += p; y += q; } a += x * wet; b += y * wet; }
      L[i] = a; R[i] = b; this.n++;
    }
  }
}
/* 클립 하나의 소리 줄 */
class Lane {
  constructor(m) { this.m = m; this.rd = new DC.AReader(m); this.next = null; this.sig = ''; }
  static sig(c) { return [c.media, c.in.toFixed(4), c.start.toFixed(4), c.speed, c.keepPitch, c.voice, c.denoise, c.loop].join('|'); }
  async pull(c, o, n) { // o: 클립 시작부터의 샘플 위치
    const sig = Lane.sig(c), sp = c.speed || 1, pt = PITCH[c.voice] || 1;
    if (this.next !== o || this.sig !== sig) {
      this.sig = sig; const pos = c.in + o / SR * sp; this.read = makeRead(this.rd, this.m, c.loop); this.st = null;
      if ((sp !== 1 && c.keepPitch !== false) || pt !== 1) { const tempo = sp / pt; this.st = Math.abs(tempo - 1) < 1e-6 ? { pos, pull: async (k) => { const r = await this.read(this.st0, 1, k); this.st0 += k / SR; return r; } } : new Stretch(this.read, tempo, pos); this.st0 = pos; if (pt !== 1) this.st = new Pitch(this.st, pt); }
      this.dn = c.denoise > 0 ? new Denoise(c.denoise) : null; this.vo = c.voice && c.voice !== 'none' ? new Voice(c.voice) : null; this.lead = 0; this.o0 = o;
      if (this.dn) { const [a, b] = await this.raw(c, o, this.dn.lat); this.dn.process(a, b); this.lead = this.dn.lat; }
    }
    const [L, R] = await this.raw(c, o + this.lead, n); if (this.dn) this.dn.process(L, R); if (this.vo) this.vo.process(L, R); this.next = o + n; return [L, R];
  }
  raw(c, o, n) { return this.st ? this.st.pull(n) : this.read(c.in + o / SR * (c.speed || 1), c.speed || 1, n); }
  close() { this.rd.close(); }
}
/* 소리가 나는 클립과 구간·겹침(전환) */
DC.audible = (P, getM) => {
  const out = [];
  for (const tr of P.tracks) { if (tr.mute) continue; tr.clips.forEach((c, i) => {
    if ((c.type !== 'video' && c.type !== 'audio') || c.mute) return; const m = getM(c.media); if (!m || !m.atrack) return; let a = c.start, b = DC.end(c), xi = null, xo = null;
    if (tr.kind !== 'audio') { const p = i > 0 && DC.transOf(P, tr, i - 1), q = DC.transOf(P, tr, i); if (p) { xi = [p.cut - p.dur / 2, p.cut + p.dur / 2]; a = Math.max(xi[0], c.start - c.in / (c.speed || 1)); } if (q) { xo = [q.cut - q.dur / 2, q.cut + q.dur / 2]; b = Math.min(xo[1], c.start + (m.dur - c.in) / (c.speed || 1)); } }
    out.push({ c, m, a, b, xi, xo });
  }); } return out;
};
DC.Mixer = class {
  constructor(getM) { this.getM = getM; this.lanes = new Map(); this.duck = 1; this.lim = 1; }
  reset() { for (const l of this.lanes.values()) l.close(); this.lanes.clear(); this.duck = 1; this.lim = 1; }
  async chunk(P, s0, n) { // s0: 타임라인 샘플 번호
    const OL = new Float32Array(n), OR = new Float32Array(n), DL = new Float32Array(n), DR = new Float32Array(n), t0 = s0 / SR, t1 = (s0 + n) / SR; let hasDuck = false; const live = new Set();
    for (const { c, m, a, b, xi, xo } of DC.audible(P, this.getM)) {
      if (b <= t0 || a >= t1) continue; live.add(c.id); let ln = this.lanes.get(c.id); if (!ln || ln.m !== m) { ln && ln.close(); ln = new Lane(m); this.lanes.set(c.id, ln); }
      const cs = Math.round(c.start * SR), i0 = Math.max(0, Math.round(a * SR) - s0), i1 = Math.min(n, Math.round(b * SR) - s0); if (i1 <= i0) continue;
      let L, R; try { [L, R] = await ln.pull(c, s0 + i0 - cs, i1 - i0); } catch (e) { if (!/Dispos/.test(e && e.name || '')) console.warn('소리 읽기 실패', m.name, e); continue; }
      const g = (i) => { const T = (s0 + i0 + i) / SR, lt = T - c.start; let v = DC.val(c, 'vol', lt); if (c.fadeIn > 0 && lt < c.fadeIn) v *= DC.clamp(lt / c.fadeIn, 0, 1); if (c.fadeOut > 0 && lt > c.dur - c.fadeOut) v *= DC.clamp((c.dur - lt) / c.fadeOut, 0, 1); if (xi && T < xi[1]) v *= Math.sin(DC.clamp((T - xi[0]) / (xi[1] - xi[0]), 0, 1) * Math.PI / 2); if (xo && T > xo[0]) v *= Math.cos(DC.clamp((T - xo[0]) / (xo[1] - xo[0]), 0, 1) * Math.PI / 2); return v; };
      const A = c.duck ? DL : OL, B = c.duck ? DR : OR; if (c.duck) hasDuck = Math.max(+hasDuck, c.duck === true ? .78 : c.duck); const N = i1 - i0; let v0 = g(0); for (let i = 0; i < N; i += 64) { const e = Math.min(64, N - i), v1 = g(i + e); for (let j = 0; j < e; j++) { const v = v0 + (v1 - v0) * j / e; A[i0 + i + j] += L[i + j] * v; B[i0 + i + j] += R[i + j] * v; } v0 = v1; }
    }
    for (const [id, l] of this.lanes) if (!live.has(id)) { l.close(); this.lanes.delete(id); }
    if (hasDuck) for (let i = 0; i < n; i += 240) { let s = 0; const e = Math.min(n, i + 240); for (let j = i; j < e; j++) s += OL[j] * OL[j] + OR[j] * OR[j]; const r = Math.sqrt(s / 480), tg = r > .012 ? 1 - hasDuck * .97 : 1, d0 = this.duck; this.duck += (tg - this.duck) * (tg < this.duck ? .09 : .006); for (let j = i; j < e; j++) { const v = d0 + (this.duck - d0) * (j - i) / (e - i); OL[j] += DL[j] * v; OR[j] += DR[j] * v; } }
    const ms = P.master == null ? 1 : P.master; for (let i = 0; i < n; i++) { let a = OL[i] * ms, b = OR[i] * ms; const pk = Math.max(Math.abs(a), Math.abs(b)), t = pk > .97 ? .97 / pk : 1; this.lim = t < this.lim ? t : this.lim + (1 - this.lim) * .00008; if (this.lim < .9999) { a *= this.lim; b *= this.lim; } OL[i] = a; OR[i] = b; }
    return [OL, OR];
  }
};
/* 미리보기 재생 */
DC.Player = class {
  constructor(getM) { this.mix = new DC.Mixer(getM); this.on = false; this.run = 0; }
  ctx() { if (!this.ac) { this.ac = new AudioContext({ sampleRate: SR, latencyHint: 'interactive' }); this.an = this.ac.createAnalyser(); this.an.fftSize = 1024; this.gain = this.ac.createGain(); this.gain.connect(this.an); this.an.connect(this.ac.destination); this.buf = new Float32Array(1024); } return this.ac; }
  async start(P, t) { const ac = this.ctx(); if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 400))]); this.stop(); const run = ++this.run; this.on = true; this.nodes = new Set(); this.P = P; this.s0 = Math.round(t * SR); this.pos = this.s0; const first = await this.next(run); if (run !== this.run) return; this.at = ac.currentTime + .06; this.base = this.s0; this.play(first); this.loop(run); }
  async next(run) { const n = 9600, s = this.pos; this.pos += n; const [L, R] = await this.mix.chunk(this.P(), s, n); return { s, L, R }; }
  play({ s, L, R }) { const b = this.ac.createBuffer(2, L.length, SR); b.copyToChannel(L, 0); b.copyToChannel(R, 1); const q = this.ac.createBufferSource(); q.buffer = b; q.connect(this.gain); const w = this.at + (s - this.base) / SR; if (w < this.ac.currentTime) { const d = this.ac.currentTime - w; if (d < b.duration) q.start(0, d); else return; } else q.start(w); this.nodes.add(q); q.onended = () => this.nodes && this.nodes.delete(q); }
  async loop(run) { while (run === this.run) { if ((this.pos - this.base) / SR - (this.ac.currentTime - this.at) < .7) { const c = await this.next(run); if (run !== this.run) return; this.play(c); } else await new Promise((r) => setTimeout(r, 60)); } }
  time() { return this.at == null ? this.s0 / SR : Math.max(this.s0 / SR, this.base / SR + this.ac.currentTime - this.at - (this.ac.outputLatency || 0) * .8); }
  stop() { this.run++; this.on = false; this.at = null; if (this.nodes) { for (const q of this.nodes) { try { q.stop(); } catch (e) {} } this.nodes = null; } this.mix.reset(); }
  level() { if (!this.ac) return 0; this.an.getFloatTimeDomainData(this.buf); let m = 0; for (const v of this.buf) m = Math.max(m, Math.abs(v)); return m; }
};
DC.toWav = (L, R, sr = SR) => { const n = L.length, b = new ArrayBuffer(44 + n * 4), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 4, true); const o = new Int16Array(b, 44); for (let i = 0; i < n; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } return new Blob([b], { type: 'audio/wav' }); };
DC._audio = { Stretch, Pitch, Denoise, Voice, makeRead };
})(globalThis);

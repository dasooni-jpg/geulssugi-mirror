/* 소리 처리 시험: node daram-cut/test/audio.test.cjs */
const DC = require('../js/core.js'); require('../js/audio.js'); const assert = require('assert'); const { Stretch, Pitch, Denoise, Voice, makeRead } = DC._audio, SR = 48000;
const freq = (a) => { let z = 0; for (let i = 1; i < a.length; i++) if (a[i - 1] < 0 && a[i] >= 0) z++; return z / (a.length / SR); }, rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
const rd = (sr, f, dur = 20) => ({ sr, block: async (i0, n) => { const L = new Float32Array(n); for (let i = 0; i < n; i++) if (i0 + i >= 0 && i0 + i < dur * sr) L[i] = .5 * Math.sin(2 * Math.PI * f * (i0 + i) / sr); return [L, L.slice()]; } });
const cat = async (p, n, k) => { const o = new Float32Array(n * k); for (let i = 0; i < k; i++) o.set((await p.pull(n))[0], i * n); return o; };
const jump = (a) => { let m = 0; for (let i = 1; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - a[i - 1])); return m; };
(async () => {
  let r = makeRead(rd(44100, 440), { dur: 20 }, false), [L] = await r(1, 1, SR); assert(Math.abs(freq(L) - 440) < 2, '44.1k→48k 음높이'); assert(jump(L) < .035, '끊김 없음');
  for (const sp of [.5, 1.5, 2, 3]) { const o = await cat(new Stretch(r, sp, 0), 9600, 10); assert(Math.abs(freq(o) - 440) < 6, `배속 ${sp} 음높이 유지 ${freq(o)}`); assert(jump(o) < .06, `배속 ${sp} 끊김 ${jump(o)}`); assert(rms(o) > .3); }
  const p = await cat(new Pitch(new Stretch(r, 1 / 1.28, 0), 1.28), 9600, 10); assert(Math.abs(freq(p) - 563) < 9, '목소리 높이기 ' + freq(p)); assert(jump(p) < .08);
  r = makeRead(rd(48000, 480, 1), { dur: 1 }, true);[L] = await r(.5, 1, SR * 2); assert(Math.abs(rms(L) - .3535) < .01, '반복 재생'); assert(jump(L) < .04);
  const n = SR * 6, a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) { const s = i > SR * 3 ? .3 * Math.sin(2 * Math.PI * 600 * i / SR) * (Math.sin(i / 6000) > 0 ? 1 : 0) : 0; a[i] = b[i] = (Math.random() - .5) * .06 + s; }
  const n0 = rms(a.slice(SR * 2, SR * 2.9)), s0 = rms(a.slice(SR * 4, SR * 6)), t = Date.now(); new Denoise(.7).process(a, b); const n1 = rms(a.slice(SR * 2, SR * 2.9)), s1 = rms(a.slice(SR * 4, SR * 6)); console.log(`잡음 ${(20 * Math.log10(n1 / n0)).toFixed(1)}dB · 소리 ${(20 * Math.log10(s1 / s0)).toFixed(1)}dB · 6초 처리 ${Date.now() - t}ms`); assert(n1 < n0 * .25 && s1 > s0 * .8);
  for (const [id] of DC.VOICES) { const x = Float32Array.from({ length: SR }, (_, i) => .4 * Math.sin(i * .05)), y = x.slice(); new Voice(id).process(x, y); assert(x.every(Number.isFinite) && Math.max(...x.subarray(0, 40000)) < 2.2, id); }
  const w = DC.toWav(new Float32Array(100), new Float32Array(100)); assert.equal(w.size, 444);
  // 섞기: 페이드·전환·배경음악 줄이기
  const M = { a: { id: 'a', dur: 20, sr: SR, atrack: 1 } }; DC.AReader = class { constructor() { Object.assign(this, rd(SR, 440)); } close() {} };
  const P = DC.newProject(); DC.insertMain(P, DC.newClip('video', { media: 'a', in: 2, dur: 3, fadeIn: 1 }), 0); DC.insertMain(P, DC.newClip('video', { media: 'a', in: 6, dur: 3 }), 9); DC.main(P).clips[0].trans = { id: 'fade', dur: 1 }; DC.place(P, DC.newClip('audio', { media: 'a', dur: 9, duck: true, vol: .5 }));
  const mx = new DC.Mixer((id) => M[id]); let out = []; for (let i = 0; i < 45; i++) out.push(...(await mx.chunk(P, i * 9600, 9600))[0]); assert(out.every(Number.isFinite)); assert(out.every((v) => Math.abs(v) <= .99)); const e = rms(out.slice(SR * 6.2, SR * 6.4)), f = rms(out.slice(SR * 8, SR * 8.9)); assert(f > e * 1.6, `말이 끝나면 배경음악이 다시 커짐 ${e} ${f}`);
  console.log('소리 처리 시험 통과');
})().catch((e) => { console.error('실패:', e.message); process.exit(1); });

/*
 * 소리: 소리 파일 없이 브라우저가 그 자리에서 만들어 냄 (종이 스치는 소리, 접히는 소리, 결과 소리)
 *  - 화면을 처음 누르기 전에는 소리가 나지 않음 (브라우저 규칙)
 *  - 접는 소리는 접는 빠르기에 따라 커지고 작아짐
 */
(function (g) {
  let ac = null, out = null, noise = null, on = true, rub = null, last = 0, quiet = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function wake() {
    if (!on) return null;
    if (!ac) {
      const A = g.AudioContext || g.webkitAudioContext; if (!A) return null;
      try { ac = new A(); } catch { return null; }
      const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = ac.createGain(); out.gain.value = 0.8; out.connect(lim).connect(ac.destination);
      // 종이 소리의 재료: 고르지 않은 바스락거림 2초
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let grain = 0.4, left = 0;
      for (let i = 0; i < n; i++) { if (left-- <= 0) { left = ac.sampleRate * (0.002 + rnd() * 0.02); grain = rnd() ** 2.2; } d[i] = (rnd() * 2 - 1) * (0.18 + grain); }
      noise = b;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac.state === 'closed' ? null : ac;
  }
  function burst(t, len, freq, q, vol, type = 'bandpass') {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(v).connect(out); s.start(t, rnd() * 1.6, len + 0.02);
  }
  function tone(t, freq, len, vol, type = 'sine', to = 0) {
    const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  // 종이가 스치는 소리. speed: 1초에 접는 정도(0~)
  function fold(speed) {
    if (!wake()) return;
    if (!rub) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.7; v.gain.value = 0;
      s.connect(f).connect(v).connect(out); s.start(0, rnd()); rub = { s, f, v };
    }
    const t = ac.currentTime, k = Math.min(1, speed / 1.2); rub.v.gain.setTargetAtTime(0.12 + 0.5 * k, t, 0.03); rub.f.frequency.setTargetAtTime(1900 + 1700 * k, t, 0.05);
    clearTimeout(quiet); quiet = setTimeout(hush, 90);
  }
  // 멈추면 소리 재생기도 함께 끔 (켜 둔 화면이 일하지 않게)
  function hush() { if (!rub) return; const r = rub, t = ac.currentTime; rub = null; r.v.gain.setTargetAtTime(0, t, 0.035); r.s.stop(t + 0.3); }
  const PLAY = {
    tap: (t) => burst(t, 0.05, 2600, 0.8, 0.9),
    crease: (t) => { burst(t, 0.11, 1300, 0.6, 3.2); burst(t + 0.014, 0.08, 3800, 0.7, 2.2); tone(t, 210, 0.07, 0.16, 'sine', 120); },
    yes: (t) => { tone(t, 150, 0.16, 0.5, 'sine', 70); burst(t, 0.11, 900, 0.6, 2); [[0.1, 659.3], [0.2, 830.6], [0.3, 987.8], [0.42, 1318.5]].forEach(([d, f]) => { tone(t + d, f, 0.5, 0.2, 'triangle'); tone(t + d, f * 2, 0.22, 0.05); }); },
    no: (t) => { tone(t, 170, 0.2, 0.45, 'triangle', 105); tone(t + 0.19, 135, 0.3, 0.45, 'triangle', 78); burst(t, 0.12, 600, 0.7, 2); },
    shot: (t) => { burst(t, 0.05, 2600, 0.9, 2.6); burst(t + 0.085, 0.07, 1700, 0.8, 2.6); },
    found: (t) => { tone(t, 880, 0.14, 0.16, 'triangle'); tone(t + 0.09, 1174.7, 0.24, 0.18, 'triangle'); },
  };
  function play(name) { if (!wake()) return; const t = ac.currentTime; if (name === 'crease' && t - last < 0.05) return; last = t; PLAY[name](t + 0.005); }
  function set(v) { on = v; if (!v) { hush(); if (ac) ac.suspend().catch(() => {}); } }
  if (g.document) document.addEventListener('visibilitychange', () => { if (ac && document.hidden) { hush(); ac.suspend().catch(() => {}); } });
  g.NetSound = { fold, play, set, hush, wake, get state() { return ac ? ac.state : 'none'; }, get rubbing() { return !!rub; }, PLAY,
    // 시험용: 소리를 재생하지 않고 숫자로 뽑아 봄
    render: async (name) => { seed = 7; const O = new OfflineAudioContext(1, 48000 * 1.2, 48000), keep = [ac, out, noise]; ac = null; const real = g.AudioContext; g.AudioContext = function () { return O; }; on = true; wake(); g.AudioContext = real; PLAY[name](0.005); const b = await O.startRendering(); [ac, out, noise] = keep; return b.getChannelData(0); } };
})(typeof window !== 'undefined' ? window : globalThis);

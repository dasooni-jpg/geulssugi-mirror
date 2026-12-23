// 소리 — 배경 음악과 효과음. 소리 파일 없이 기기가 바로 연주함 (Web Audio)
// 직접 만든 곡으로 바꾸려면 public 폴더에 파일을 넣고 아래에 이름을 적음. 예) calm: 'bgm-1.m4a'. 비워 두면 기기가 연주함
const TRACKS = { wait: '', calm: '', tense: '', final: '', award: '' };

let ac = null, out = null, noise = null;
export function unlock() { // 브라우저는 화면을 한 번 누른 뒤에야 소리를 허락함
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  if (!ac) {
    ac = new A(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume();
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function env(to, at, vol, len) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(to); return g; }
function tone(to, at, note, len, type, vol, slide) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz(note), at); if (slide) o.frequency.exponentialRampToValueAtTime(hz(slide), at + len); o.connect(env(to, at, vol, len)); o.start(at); o.stop(at + len + .02); }
function hiss(to, at, len, vol, freq, kind) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = kind || 'highpass'; f.frequency.value = freq; s.connect(f); f.connect(env(to, at, vol, len)); s.start(at, Math.random() * .4); s.stop(at + len + .02); }

/* ── 효과음: [음 높이, 시작(초), 길이, 음색, 크기, 미끄러질 음] ── */
const SFX = {
  key: [[84, 0, .05, 'triangle', .12]],
  pick: [[72, 0, .08, 'triangle', .2], [79, .06, .12, 'triangle', .2]],
  no: [[55, 0, .12, 'triangle', .2]],
  right: [[76, 0, .14, 'triangle', .25], [83, .1, .28, 'triangle', .25]],
  wrong: [[62, 0, .18, 'triangle', .22], [57, .15, .3, 'triangle', .22]],
  rest: [[79, 0, .16, 'sine', .2]],
  take: [[67, 0, .1, 'sine', .22, 74]],
  steal: [[74, 0, .1, 'square', .07, 67], [79, .1, .2, 'square', .07]],
  explain: [[76, 0, .12, 'sine', .2], [76, .16, .12, 'sine', .2], [81, .32, .25, 'sine', .2]],
  star: [[72, 0, .12, 'triangle', .25], [76, .09, .12, 'triangle', .25], [79, .18, .12, 'triangle', .25], [84, .27, .4, 'triangle', .28], [88, .32, .4, 'sine', .14]],
  bonus: [[79, 0, .1, 'triangle', .22], [84, .1, .1, 'triangle', .22], [91, .2, .3, 'triangle', .2]],
  join: [[72, 0, .1, 'sine', .18], [76, .08, .16, 'sine', .18]],
  start: [[60, 0, .16, 'sawtooth', .1], [64, .16, .16, 'sawtooth', .1], [67, .32, .16, 'sawtooth', .1], [72, .48, .6, 'sawtooth', .12], [76, .48, .6, 'triangle', .16]],
  pause: [[72, 0, .14, 'sine', .2], [65, .14, .25, 'sine', .2]],
  resume: [[65, 0, .14, 'sine', .2], [72, .14, .25, 'sine', .2]],
  rally: [[67, 0, .14, 'sawtooth', .1], [67, .18, .14, 'sawtooth', .1], [74, .36, .5, 'sawtooth', .12]],
  tick: [[88, 0, .05, 'square', .07]],
  end: [[79, 0, .3, 'triangle', .25], [76, .25, .3, 'triangle', .25], [72, .5, .8, 'triangle', .28]],
  reveal: [[67, 0, .15, 'triangle', .25], [72, .12, .15, 'triangle', .25], [76, .24, .5, 'triangle', .28]],
  fanfare: [[67, 0, .14, 'sawtooth', .11], [67, .15, .1, 'sawtooth', .11], [67, .26, .1, 'sawtooth', .11], [72, .38, .4, 'sawtooth', .12], [76, .38, .4, 'triangle', .18], [74, .8, .2, 'sawtooth', .11], [79, 1.02, 1.1, 'sawtooth', .12], [72, 1.02, 1.1, 'triangle', .2], [84, 1.02, 1.1, 'triangle', .14]],
};
export function sfx(name) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime + .01;
  if (name === 'drum') { for (let i = 0; i < 40; i++) hiss(out, t + i * .055, .07, .05 + i * .006, 300, 'lowpass'); return; }
  SFX[name].forEach(function (n) { tone(out, t + n[1], n[0], n[2], n[3], n[4], n[5]); });
  if (name === 'star' || name === 'fanfare') hiss(out, t + (name === 'star' ? .27 : 1.02), .6, .05, 6000);
}

/* ── 배경 음악: 4마디씩 도는 화음 위에 가락·베이스·장단을 얹음 ── */
const MOOD = { // 빠르기, 화음(마디마다), 가락(반 박마다 화음의 몇째 음인지, - 는 쉼), 장단 세기
  wait: { bpm: 92, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], tune: ['0-2-1-3-', '0-2-3-1-', '0-1-2-3-', '3-2-1-2-'], beat: 0 },
  calm: { bpm: 104, chords: [[60, 64, 67, 72], [67, 71, 74, 79], [57, 60, 64, 69], [65, 69, 72, 77]], tune: ['0-12-1-3', '0-12-3-1', '2-10-1-2', '3-21-2-0'], beat: 1 },
  tense: { bpm: 122, chords: [[57, 60, 64, 69], [65, 69, 72, 77], [60, 64, 67, 72], [67, 71, 74, 79]], tune: ['01230123', '0121 321'.replace(' ', '-'), '01230321', '32123210'], beat: 2 },
  final: { bpm: 142, chords: [[62, 65, 69, 74], [58, 62, 65, 70], [65, 69, 72, 77], [60, 64, 67, 72]], tune: ['03132313', '03132321', '01231232', '32313213'], beat: 3 },
  award: { bpm: 116, chords: [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 76]], tune: ['0-1-2-33', '2-1-2-3-', '0-1-2-33', '3-3-3---'], beat: 2 },
};
let bus = null, mood = '', step = 0, next = 0, timer = 0, file = null; const loaded = {};
function plan() { // 조금 앞서 미리 적어 두면 화면이 바빠도 박자가 흔들리지 않음
  if (!bus || ac.state !== 'running') return; const m = MOOD[mood], half = 30 / m.bpm;
  if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + (document.hidden ? 1.6 : .5)) {
    const i = step % 8, bar = Math.floor(step / 8), c = m.chords[bar % 4], n = m.tune[bar % 4][i], up = Math.floor(bar / 4) % 2 ? 12 : 0;
    if (n !== '-') tone(bus, next, c[Number(n)] + up, half * 2.2, 'triangle', .16);
    if (i === 0 || (m.beat && i === 4) || (m.beat > 1 && (i === 3 || i === 6))) tone(bus, next, c[0] - 24 + (i === 6 ? 7 : 0), half * 1.7, 'triangle', .3);
    if (i === 0) c.slice(0, 3).forEach(function (k) { tone(bus, next, k, half * 7.5, 'sine', .05); });
    if (m.beat && i % 4 === 0) tone(bus, next, 45, .14, 'sine', .34, 28);
    if (m.beat > 1 && i % 4 === 2) hiss(bus, next, .1, .08, 1800, 'bandpass');
    if (m.beat && (m.beat > 2 || i % 2 === 1)) hiss(bus, next, .035, .03, 7000);
    step++; next += half;
  }
}
export function bgm(name) { // 같은 곡이면 그대로 이어 감. 빈 값이면 멈춤
  if (name === mood && (bus || !name)) return; mood = name || '';
  if (bus) { const b = bus, f = file; b.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(function () { if (f) f.stop(); b.disconnect(); }, 1200); bus = null; file = null; }
  clearInterval(timer); if (!mood || !ac) return;
  const b = bus = ac.createGain(); b.gain.value = .55; b.connect(out);
  if (TRACKS[mood]) { track(TRACKS[mood], b); return; }
  step = 0; next = ac.currentTime + .3; timer = setInterval(plan, 120); plan();
}
async function track(url, b) {
  try {
    if (!loaded[url]) loaded[url] = await new Promise(function (ok, no) { fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(function (a) { ac.decodeAudioData(a, ok, no); }).catch(no); });
    if (bus !== b) return; file = ac.createBufferSource(); file.buffer = loaded[url]; file.loop = true; file.connect(b); file.start();
  } catch (e) { if (bus === b) { TRACKS[mood] = ''; const m = mood; bus = null; mood = ''; bgm(m); } } // 파일을 못 읽으면 기기가 연주함
}
export const playing = () => (bus && ac.state === 'running' ? mood : '');
export const level = () => { if (!ac) return Promise.resolve(0); const a = ac.createAnalyser(), d = new Float32Array(2048); out.connect(a); return new Promise(function (ok) { let top = 0, n = 0; const t = setInterval(function () { a.getFloatTimeDomainData(d); d.forEach(function (v) { top = Math.max(top, Math.abs(v)); }); if (++n > 20) { clearInterval(t); out.disconnect(a); ok(top); } }, 50); }); }; // 검사용: 1초 동안 가장 큰 소리

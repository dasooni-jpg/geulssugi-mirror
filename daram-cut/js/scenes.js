/* 직접 그린 가을 숲 장면: 시작 화면 · 예시 영상 · 효과 견본에 씀 */
(function (G) {
'use strict';
const DC = G.DC, P2 = (s) => new Path2D(s), R = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const lin = (x, a, b, c, d, ...st) => { const g = x.createLinearGradient(a, b, c, d); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
const fill = (x, p, f) => { x.fillStyle = f; x.fill(typeof p === 'string' ? P2(p) : p); };
const SQ = { tail: 'M66 170C22 164 4 116 26 80 40 57 38 42 16 38 50 16 88 38 84 78 81 106 68 120 82 152Z', tail2: 'M62 158C34 148 24 114 41 86 53 66 53 51 41 44 68 45 76 64 71 84 66 107 58 124 68 150Z', body: 'M74 173C58 140 70 103 104 98c32-4 47 23 43 52-1 14-8 23-19 24Z', belly: 'M113 173c-9-22-5-50 13-61 19 7 24 28 20 45-2 10-9 16-18 17Z', leg: 'M74 160c-3-22 12-36 29-34 16 2 24 16 20 32-2 9-8 15-17 15H82c-4 0-7-6-8-13Z', foot: 'M94 175h42c2-7-4-11-11-11H98c-6 0-8 8-4 11Z', head: 'M97 80c0-25 21-37 42-31 18 4 30 21 26 34-4 13-24 23-42 21-17-2-26-11-26-24Z', cheek: 'M165 83c-4 13-22 22-37 21-2-13 12-25 37-21Z', ear: 'M106 60c-6-19 0-32 7-37 9 8 14 19 13 32Z', ear2: 'M111 56c-3-11 0-19 4-23 5 5 7 12 7 19Z', arm: 'M122 121c13-3 28 1 34 8-3 9-18 10-33 7Z' };
/* 다람쥐 (200×180, 오른쪽을 봄) */
DC.squirrel = (x, px, py, s, t = 0, o = {}) => {
  x.save(); x.translate(px, py); x.scale(o.flip ? -s : s, s); x.rotate(o.rot || 0); const sw = Math.sin(t * 2.2) * .05; x.translate(-100, -175);
  x.save(); x.translate(74, 168); x.rotate(sw); x.translate(-74, -168); fill(x, SQ.tail, lin(x, 20, 40, 80, 170, '#d9722f', '#8f3f17')); fill(x, SQ.tail2, '#f0a05a'); x.restore();
  fill(x, SQ.body, lin(x, 80, 100, 140, 170, '#d06a2c', '#a84d1c')); fill(x, SQ.belly, '#fbe3c0'); fill(x, SQ.foot, '#7d3813'); fill(x, SQ.leg, '#bd5a22');
  x.save(); x.translate(120, 100); x.rotate(Math.sin(t * 1.7 + 1) * .04 + (o.nod || 0)); x.translate(-120, -100); fill(x, SQ.ear, '#a84d1c'); fill(x, SQ.ear2, '#f2b98a'); fill(x, SQ.head, lin(x, 110, 45, 150, 105, '#df7a37', '#c4602a')); fill(x, SQ.cheek, '#fbe3c0');
  const bl = (t % 3.4) < .13; x.fillStyle = '#2a1509'; x.beginPath(); x.ellipse(143, 73, 5.4, bl ? .8 : 6.2, 0, 0, 7); x.fill(); if (!bl) { x.fillStyle = '#fff'; x.beginPath(); x.arc(145, 70.5, 1.9, 0, 7); x.fill(); } x.fillStyle = '#4a1d0a'; x.beginPath(); x.ellipse(165.5, 81, 3.6, 3, 0, 0, 7); x.fill(); x.restore();
  if (o.acorn !== false) DC.acorn(x, 158, 131, .5, .25); fill(x, SQ.arm, '#b7551f'); x.restore();
};
DC.acorn = (x, px, py, s, r = 0) => { x.save(); x.translate(px, py); x.rotate(r); x.scale(s, s); fill(x, 'M-19 0c0 20 9 31 19 38 10-7 19-18 19-38Z', lin(x, -18, 0, 18, 30, '#f0b45c', '#b8701f')); fill(x, 'M-11 4c0 12 3 19 7 24-7-5-11-13-12-24Z', '#ffe0a0'); fill(x, 'M-24 1c-2-14 10-21 24-21S26-13 24 1c0 3-2 4-5 4h-38c-3 0-5-1-5-4Z', '#7a4a20'); fill(x, 'M-3-19c0-6 1-9 4-12l4 2c-2 3-3 6-2 10Z', '#5c3514'); x.restore(); };
const hill = (x, y, amp, f, ph, c, w = 1280, h = 720) => { x.beginPath(); x.moveTo(-10, h); for (let i = -10; i <= w + 10; i += 20) x.lineTo(i, y + Math.sin(i * f + ph) * amp + Math.sin(i * f * 2.7 + ph * 2) * amp * .35); x.lineTo(w + 10, h); x.closePath(); x.fillStyle = c; x.fill(); };
const tree = (x, px, py, s, c, sh, tr = '#5b3420') => { x.save(); x.translate(px, py); x.scale(s, s); fill(x, 'M-9 0C-5-40-6-70-3-110h7c2 40 1 70 7 110Z', tr); const b = P2('M0-250c44 0 70 30 66 66 22 14 24 54-8 68-14 26-52 28-66 12-20 14-56 6-62-22-30-14-30-54-4-68-6-34 30-58 74-56Z'); x.fillStyle = c; x.fill(b); x.save(); x.clip(b); x.fillStyle = sh; x.beginPath(); x.ellipse(-44, -100, 92, 104, .5, 0, 7); x.fill(); x.restore(); x.restore(); };
const pine = (x, px, py, s, c) => { x.save(); x.translate(px, py); x.scale(s, s); fill(x, 'M0-190 28-130H16l32 56H24l36 74H-60l36-74h-24l32-56h-12Z', c); x.restore(); };
const leaf = (x, px, py, s, r, c) => { x.save(); x.translate(px, py); x.rotate(r); x.scale(s, s * (.45 + .55 * Math.abs(Math.cos(r * 1.7)))); fill(x, 'M0-14C12-10 14 6 0 16-14 6-12-10 0-14Z', c); x.restore(); };
const LC = ['#e8522a', '#f39a2e', '#ffcb52', '#c23c1c', '#f2783a'];
const leaves = (x, t, n, seed = 0, sp = 1) => { for (let i = 0; i < n; i++) { const a = R(i + seed), b = R(i * 3.1 + seed), c = R(i * 7.7 + seed), y = ((b * 900 + t * (60 + 70 * c) * sp) % 900) - 90, X = a * 1500 - 110 + Math.sin(t * (.8 + c) + i) * 60 - t * 12 % 200; leaf(x, X, y, .7 + c * 1.3, t * (1 + c) + i, LC[i % 5]); } };
DC.SCENES = {
  /* 아침: 해 뜨는 산과 가지 위의 다람쥐 */
  dawn(x, t) {
    x.fillStyle = lin(x, 0, 0, 0, 560, '#3f7f93', '#8fb9a8', '#f7cf8d', '#f79a5b'); x.fillRect(0, 0, 1280, 720); const sy = 372 - t * 7, g = x.createRadialGradient(880, sy, 20, 880, sy, 420); g.addColorStop(0, 'rgba(255,244,200,.95)'); g.addColorStop(.18, 'rgba(255,226,150,.5)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 1280, 720); x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(880, sy, 58, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,240,214,.55)'; for (const [cx, cy, s] of [[180, 130, 1], [620, 90, .7], [1060, 170, .9]]) { const X = (cx + t * 9 * s) % 1500 - 60; x.beginPath(); x.ellipse(X, cy, 120 * s, 16 * s, 0, 0, 7); x.ellipse(X + 50 * s, cy - 14 * s, 66 * s, 16 * s, 0, 0, 7); x.fill(); }
    hill(x, 430, 46, .0052, 1.2 + t * .004, '#c98a6c'); hill(x, 478, 38, .0064, 3 + t * .008, '#a4644c'); x.fillStyle = 'rgba(255,222,170,.3)'; x.fillRect(0, 486, 1280, 44); hill(x, 536, 26, .008, .4 + t * .014, '#7a4436');
    for (let i = 0; i < 17; i++) pine(x, i * 84 - 30 - t * 3, 590 + Math.sin(i * 2.1) * 16, .46 + R(i) * .3, i % 3 ? '#4d2f2c' : '#5e3831'); hill(x, 610, 14, .007, 2, '#34211f');
    x.strokeStyle = '#4d2f2c'; x.lineWidth = 3; x.lineCap = 'round'; for (let i = 0; i < 5; i++) { const X = 300 + i * 46 + t * 34, Y = 190 + (i % 2) * 26 + Math.sin(t + i) * 8, f = Math.sin(t * 7 + i) * 8; x.beginPath(); x.moveTo(X - 13, Y - f); x.quadraticCurveTo(X - 5, Y - 5, X, Y); x.quadraticCurveTo(X + 5, Y - 5, X + 13, Y - f); x.stroke(); }
    fill(x, 'M-20 640C160 596 300 610 470 572c36-8 62 2 44 14-120 60-330 60-534 104Z', '#241513'); fill(x, 'M300 600c40-40 60-80 110-96l6 8c-40 18-56 52-84 92Z', '#241513'); for (let i = 0; i < 15; i++) { const a = R(i + 3); leaf(x, 372 + a * 130 + Math.sin(t * 2 + i) * 3, 588 - a * 40 - R(i * 5) * 60, 1.1 + a * .7, i + Math.sin(t * 2 + i) * .2, LC[i % 5]); }
    DC.squirrel(x, 236, 626, 1.42, t); leaves(x, t, 14, 2, .7);
  },
  /* 낮: 단풍 숲길을 뛰어가는 다람쥐 */
  run(x, t) {
    x.fillStyle = lin(x, 0, 0, 0, 720, '#ffe7a8', '#ffd07a', '#f7a95a'); x.fillRect(0, 0, 1280, 720); const o = t * 210;
    const row = (n, gap, y, s, k, cs) => { for (let i = -1; i < n; i++) { const X = ((i * gap - o * k) % (n * gap) + n * gap) % (n * gap) - gap * .6, j = Math.floor(R(i + 40 + n) * cs.length); tree(x, X, y + R(i * 2 + n) * 14, s * (.86 + R(i + n) * .3), cs[j][0], cs[j][1]); } };
    x.globalAlpha = .5; row(12, 130, 480, 1.1, .12, [['#f6b765', '#ec9f4f'], ['#f9c97c', '#efb05f']]); x.globalAlpha = 1; hill(x, 470, 10, .006, o * .0012, '#efa04c'); row(9, 190, 556, 1.62, .34, [['#f0762c', '#d2551b'], ['#e4491f', '#bf3414'], ['#f7a92f', '#de841c']]); hill(x, 548, 12, .006, o * .0021, '#c9672a');
    x.fillStyle = lin(x, 0, 566, 0, 720, '#b1531f', '#6e2f13'); x.fillRect(0, 580, 1280, 140); fill(x, 'M0 640C300 614 900 624 1280 606V720H0Z', '#e2a05c'); fill(x, 'M0 706C400 676 900 690 1280 668V720H0Z', '#c98444'); for (let i = 0; i < 26; i++) { const X = ((i * 61 - o) % 1500 + 1500) % 1500 - 80; leaf(x, X, 600 + R(i) * 110, .9 + R(i * 2) * .8, i, LC[i % 5]); }
    const hop = Math.abs(Math.sin(t * 6)), X = 560 + Math.sin(t * .9) * 60; x.fillStyle = 'rgba(60,20,5,.28)'; x.beginPath(); x.ellipse(X, 664, 104 - hop * 30, 12 - hop * 4, 0, 0, 7); x.fill(); DC.squirrel(x, X, 662 - hop * 78, 1.36, t * 3, { rot: Math.cos(t * 6) * Math.sign(Math.sin(t * 6)) * -.13 });
    for (let i = 0; i < 2; i++) { const Y = ((i * 1100 + 700 - o * 1.7) % 2200 + 2200) % 2200 - 300; fill(x, `M${Y} 730C${Y + 30} 480 ${Y + 20} 240 ${Y - 10}-10H${Y + 130}C${Y + 120} 260 ${Y + 130} 500 ${Y + 190} 730Z`, '#4a2413'); } leaves(x, t, 26, 9, 1.3);
  },
  /* 밤: 달빛 아래 나무 집 */
  night(x, t) {
    x.fillStyle = lin(x, 0, 0, 0, 720, '#10243f', '#1f4a68', '#4f8390'); x.fillRect(0, 0, 1280, 720); for (let i = 0; i < 110; i++) { x.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * (.6 + R(i) * 1.6) + i)); x.fillStyle = '#fff3cf'; x.beginPath(); x.arc(R(i * 3) * 1280, R(i * 5) * 420, .8 + R(i) * 1.9, 0, 7); x.fill(); } x.globalAlpha = 1;
    const g = x.createRadialGradient(330, 180, 30, 330, 180, 330); g.addColorStop(0, 'rgba(255,240,196,.5)'); g.addColorStop(1, 'rgba(255,240,196,0)'); x.fillStyle = g; x.fillRect(0, 0, 1280, 720); x.fillStyle = '#ffeec0'; x.beginPath(); x.arc(330, 180, 76, 0, 7); x.fill(); x.fillStyle = '#f0d594'; for (const [a, b, r] of [[305, 160, 15], [352, 204, 20], [350, 146, 8]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    hill(x, 480, 40, .0055, 1, '#2f6373'); hill(x, 530, 30, .007, 4, '#1e4a59'); for (let i = 0; i < 14; i++) pine(x, i * 100 - 10, 612 + R(i) * 20, .6 + R(i * 4) * .34, i % 2 ? '#143542' : '#183e4c'); hill(x, 622, 12, .008, 2, '#0d2530');
    fill(x, 'M820 730C850 560 826 420 850 250 800 210 760 200 730 150l16-10c40 40 80 50 118 66 10-60 6-120 10-220h150c-6 120-4 210 6 290 40-30 90-50 120-100l18 8c-26 70-80 110-132 150 0 140 20 280 66 386Z', '#0b1d26'); fill(x, 'M872 730c20-160 8-330 22-480 14 150 6 330 30 480Z', '#102a35');
    const w = .86 + .14 * Math.sin(t * 5) * Math.sin(t * 3.1), l = x.createRadialGradient(955, 470, 10, 955, 470, 190); l.addColorStop(0, `rgba(255,186,84,${.6 * w})`); l.addColorStop(1, 'rgba(255,186,84,0)'); x.fillStyle = l; x.fillRect(740, 260, 430, 430); x.fillStyle = '#ffc65c'; x.beginPath(); x.ellipse(955, 470, 62, 76, 0, 0, 7); x.fill(); x.save(); x.beginPath(); x.ellipse(955, 470, 62, 76, 0, 0, 7); x.clip(); x.fillStyle = '#e28f33'; x.fillRect(890, 520, 130, 40); DC.squirrel(x, 948, 548, .74, t, { flip: true }); x.restore(); x.strokeStyle = '#3a2413'; x.lineWidth = 9; x.beginPath(); x.ellipse(955, 470, 64, 78, 0, 0, 7); x.stroke();
    for (let i = 0; i < 16; i++) { const X = 200 + R(i) * 900 + Math.sin(t * .7 + i * 2) * 40, Y = 420 + R(i * 9) * 220 + Math.cos(t * .9 + i) * 26, a = Math.max(0, Math.sin(t * 1.8 + i * 1.3)); x.fillStyle = `rgba(232,255,140,${a * .28})`; x.beginPath(); x.arc(X, Y, 13, 0, 7); x.fill(); x.fillStyle = `rgba(246,255,190,${a})`; x.beginPath(); x.arc(X, Y, 3, 0, 7); x.fill(); }
  },
};
DC.scene = (cv, id, t) => { const x = cv.getContext('2d'); x.save(); x.setTransform(cv.width / 1280, 0, 0, cv.height / 720, 0, 0); DC.SCENES[id](x, t); x.restore(); return cv; };
/* 장면 → 실제 영상 파일 */
DC.sceneVideo = async (id, name, secs, w = 960, h = 540, fps = 24, on) => {
  const MB = G.MB, rate = 2600000; let vc = null; for (const c of ['avc', 'vp9', 'vp8']) if (await MB.canEncodeVideo(c, { width: w, height: h, bitrate: rate })) { vc = c; break; } if (!vc) return null; const webm = vc !== 'avc', target = new MB.BufferTarget(), out = new MB.Output({ format: webm ? new MB.WebMOutputFormat() : new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target }), vs = new MB.VideoSampleSource({ codec: vc, bitrate: rate, keyFrameInterval: 1 }); out.addVideoTrack(vs, { frameRate: fps }); await out.start();
  const cv = new OffscreenCanvas(w, h), N = Math.round(secs * fps); for (let i = 0; i < N; i++) { DC.scene(cv, id, i / fps); const s = new MB.VideoSample(cv, { timestamp: i / fps, duration: 1 / fps }); await vs.add(s); s.close(); if (i % 6 === 0) { on && on(i / N); await new Promise((r) => setTimeout(r)); } }
  await out.finalize(); return new File([target.buffer], name + (webm ? '.webm' : '.mp4'), { type: webm ? 'video/webm' : 'video/mp4' });
};
})(globalThis);

/* =========================================================
 * 바이브코딩 놀이터 — 게임 엔진 (engine.js)
 * ---------------------------------------------------------
 * 설계도(spec) 한 장을 받아 캔버스에 게임을 돌림.
 * 6가지 게임: 받기 / 피하기 / 점프 / 쏘기 / 두더지 / 모으기
 * autoplay=true 이면 컴퓨터가 스스로 플레이함(미션 미리보기용).
 * 외부 라이브러리 없음. 학교망·오프라인에서도 동작함.
 * ========================================================= */
(function () {
  "use strict";
  const W = 480, H = 360;
  const V = () => window.VIBE;
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';
  const KFONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';

  // ── 소리 (WebAudio, 파일 없이 삑 소리) ──
  let actx = null;
  function beep(freq, dur, type, vol, delay) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const t0 = actx.currentTime + (delay || 0);
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol || 0.08, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* 소리가 안 나도 게임은 계속 */ }
  }
  const SFX = {
    good: () => { beep(880, 0.09, "triangle"); beep(1320, 0.08, "triangle", 0.06, 0.06); },
    bad: () => beep(150, 0.25, "square", 0.06),
    jump: () => beep(520, 0.1, "sine", 0.06),
    shoot: () => beep(1200, 0.05, "square", 0.03),
    win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.16, "triangle", 0.08, i * 0.11)),
    lose: () => [392, 330, 262].forEach((f, i) => beep(f, 0.22, "sawtooth", 0.05, i * 0.15)),
  };

  // ── 그림 그리기 ──
  const spriteCache = new Map();
  function emojiSprite(ch, size) {
    const k = ch + "|" + size;
    if (spriteCache.has(k)) return spriteCache.get(k);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = document.createElement("canvas");
    const S = Math.ceil(size * 1.3 * dpr);
    c.width = c.height = S;
    const x = c.getContext("2d");
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `${Math.round(size * dpr)}px ${EMOJI_FONT}`;
    x.fillText(ch, S / 2, S / 2 + size * dpr * 0.06);
    spriteCache.set(k, c);
    return c;
  }
  const SHAPE_DEFAULT = { circle: "#f59e0b", square: "#3b82f6", triangle: "#22c55e", star: "#facc15", coin: "#eab308", rock: "#8b8f98", block: "#b45309" };
  function colorHex(key) { const c = V().COLOR[key]; return c ? c.hex : null; }
  function drawEnt(ctx, ent, x, y, size, rot) {
    if (!ent) return;
    const pic = ent.pic || "❓";
    const col = ent.color ? colorHex(ent.color) : null;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (pic.startsWith("shape:")) {
      const sh = pic.slice(6);
      const c = col || SHAPE_DEFAULT[sh] || "#888";
      const r = size / 2;
      ctx.fillStyle = c; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2;
      ctx.beginPath();
      if (sh === "circle" || sh === "coin") ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      else if (sh === "square") ctx.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
      else if (sh === "block") { ctx.rect(-r * 0.9, -r * 0.8, r * 1.8, r * 1.6); }
      else if (sh === "triangle") { ctx.moveTo(0, -r * 0.95); ctx.lineTo(r * 0.95, r * 0.8); ctx.lineTo(-r * 0.95, r * 0.8); ctx.closePath(); }
      else if (sh === "star") { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); }
      else if (sh === "rock") { const pts = [[-0.9, 0.3], [-0.6, -0.6], [0, -0.85], [0.7, -0.5], [0.9, 0.35], [0.4, 0.8], [-0.5, 0.75]]; pts.forEach(([a, b], i) => (i ? ctx.lineTo(a * r, b * r) : ctx.moveTo(a * r, b * r))); ctx.closePath(); }
      ctx.fill(); ctx.stroke();
      if (sh === "coin") { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "#92400e"; ctx.font = `bold ${Math.round(r * 0.9)}px ${KFONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("₩", 0, 1); }
      if (sh === "block") { ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-r * 0.9, 0); ctx.lineTo(r * 0.9, 0); ctx.moveTo(0, -r * 0.8); ctx.lineTo(0, 0); ctx.moveTo(-r * 0.4, 0); ctx.lineTo(-r * 0.4, r * 0.8); ctx.moveTo(r * 0.45, 0); ctx.lineTo(r * 0.45, r * 0.8); ctx.stroke(); }
      if (sh === "square" || sh === "circle" || sh === "triangle") { ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.3, r * 0.18, 0, Math.PI * 2); ctx.fill(); }
    } else {
      if (col) { ctx.fillStyle = col; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      const sp = emojiSprite(pic, size);
      const s = size * 1.3;
      ctx.drawImage(sp, -s / 2, -s / 2, s, s);
    }
    ctx.restore();
  }

  // ── 배경 ──
  const BG_STYLE = {
    plain: { top: "#f8fafc", bot: "#e2e8f0", ground: "#cbd5e1" },
    sky: { top: "#60c5fa", bot: "#e0f4ff", ground: "#86d17a" },
    space: { top: "#070b1f", bot: "#2a1b5c", ground: "#4b4370" },
    beach: { top: "#7dd3fc", bot: "#bae6fd", ground: "#f4d58d" },
    underwater: { top: "#38bdf8", bot: "#0c4a6e", ground: "#d6b77a" },
    forest: { top: "#c7f0d2", bot: "#6fcf8a", ground: "#5b8c3a" },
    night: { top: "#0f0c3a", bot: "#3b3486", ground: "#2b2560" },
    desert: { top: "#fde9a8", bot: "#f8b85a", ground: "#e8a44a" },
    snow: { top: "#cfe8fb", bot: "#ffffff", ground: "#f1f5f9" },
    city: { top: "#fbcfe8", bot: "#fde2c7", ground: "#6b7280" },
    school: { top: "#fff7e0", bot: "#fdecc8", ground: "#c08a52" },
    volcano: { top: "#5b1010", bot: "#f97316", ground: "#3b1f1f" },
    field: { top: "#9fdcff", bot: "#e6f8ff", ground: "#6cc04a" },
    cave: { top: "#1c1917", bot: "#57534e", ground: "#3f3a36" },
    rainbow: { top: "#fbe7ff", bot: "#e0f2fe", ground: "#a7f3d0" },
    candyland: { top: "#ffd6ec", bot: "#fff1c7", ground: "#f9a8d4" },
    road: { top: "#bfe3ff", bot: "#eaf6ff", ground: "#4b5563" },
    castle: { top: "#c4b5fd", bot: "#fde7f3", ground: "#8b7fa8" },
    park: { top: "#93d5ff", bot: "#fff3d6", ground: "#7cc96a" },
    home: { top: "#fff6dd", bot: "#ffe9b8", ground: "#b7834a" },
  };
  function mkRng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function makeDeco(bg, seed) {
    const r = mkRng(seed);
    const d = { stars: [], clouds: [], bubbles: [], flakes: [], trees: [], buildings: [], flowers: [], embers: [] };
    for (let i = 0; i < 60; i++) d.stars.push({ x: r() * W, y: r() * H * 0.85, s: 0.6 + r() * 1.6, p: r() * 6 });
    for (let i = 0; i < 5; i++) d.clouds.push({ x: r() * W, y: 30 + r() * 110, s: 0.6 + r() * 0.8, v: 6 + r() * 10 });
    for (let i = 0; i < 18; i++) d.bubbles.push({ x: r() * W, y: r() * H, s: 2 + r() * 6, v: 15 + r() * 25 });
    for (let i = 0; i < 50; i++) d.flakes.push({ x: r() * W, y: r() * H, s: 1 + r() * 2.5, v: 15 + r() * 30, w: r() * 6 });
    for (let i = 0; i < 9; i++) d.trees.push({ x: i * 58 + r() * 30 - 10, h: 60 + r() * 60, w: 34 + r() * 20 });
    let bx = -10; while (bx < W) { const w = 36 + r() * 40; d.buildings.push({ x: bx, w, h: 70 + r() * 140, win: Math.floor(r() * 1000) }); bx += w + 4; }
    for (let i = 0; i < 26; i++) d.flowers.push({ x: r() * W, y: H - 40 + r() * 34, c: ["#f472b6", "#facc15", "#fb7185", "#ffffff", "#a78bfa"][Math.floor(r() * 5)] });
    for (let i = 0; i < 30; i++) d.embers.push({ x: r() * W, y: r() * H, s: 1 + r() * 2.5, v: 20 + r() * 40 });
    return d;
  }
  function drawBg(g) {
    const ctx = g.ctx, sp = g.spec, t = g.t, d = g.deco;
    const st = BG_STYLE[sp.bg] || BG_STYLE.plain;
    let top = st.top, bot = st.bot;
    if (sp.bg === "plain" && sp.bgColor) { const c = colorHex(sp.bgColor); top = c; bot = shade(c, -0.18); }
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top); gr.addColorStop(1, bot);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    const k = sp.bg;
    if (k === "space" || k === "night") {
      d.stars.forEach((s) => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.p); ctx.fillStyle = "#fff"; ctx.fillRect(s.x, s.y, s.s, s.s); });
      ctx.globalAlpha = 1;
      if (k === "night") { ctx.fillStyle = "#fef9c3"; ctx.beginPath(); ctx.arc(400, 62, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = top; ctx.beginPath(); ctx.arc(410, 55, 22, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillStyle = "#a78bfa"; ctx.beginPath(); ctx.arc(70, 80, 26, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#ddd6fe"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(70, 80, 42, 10, -0.3, 0, Math.PI * 2); ctx.stroke(); }
    }
    if (k === "sky" || k === "beach" || k === "field" || k === "rainbow" || k === "city" || k === "candyland") {
      if (k === "rainbow") { ["#f87171", "#fb923c", "#facc15", "#4ade80", "#60a5fa", "#a78bfa"].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(W / 2, H + 40, 260 - i * 9, Math.PI, 0); ctx.stroke(); }); ctx.globalAlpha = 1; }
      d.clouds.forEach((c) => { const x = ((c.x + t * c.v) % (W + 120)) - 60; cloud(ctx, x, c.y, c.s); });
    }
    if (k === "beach") { ctx.fillStyle = "#38bdf8"; ctx.fillRect(0, H * 0.62, W, H * 0.2); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); const yy = H * 0.66 + i * 8; for (let x = 0; x <= W; x += 10) ctx.lineTo(x, yy + Math.sin(x / 20 + t * 2 + i) * 2); ctx.stroke(); } ctx.fillStyle = st.ground; ctx.fillRect(0, H * 0.82, W, H * 0.18); ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(420, 50, 22, 0, Math.PI * 2); ctx.fill(); }
    if (k === "underwater") { d.bubbles.forEach((b) => { const y = ((b.y - t * b.v) % H + H) % H; ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x + Math.sin(t + b.y) * 4, y, b.s, 0, Math.PI * 2); ctx.stroke(); }); for (let i = 0; i < 9; i++) { ctx.strokeStyle = "#16a34a"; ctx.lineWidth = 5; ctx.beginPath(); const x0 = 20 + i * 55; ctx.moveTo(x0, H); for (let y = 0; y < 70; y += 8) ctx.lineTo(x0 + Math.sin(t * 1.5 + y / 12 + i) * 6, H - y); ctx.stroke(); } }
    if (k === "forest") { d.trees.forEach((tr) => { ctx.fillStyle = "#7c4a1e"; ctx.fillRect(tr.x + tr.w / 2 - 5, H - 40, 10, 40); ctx.fillStyle = "#2f9e44"; ctx.beginPath(); ctx.moveTo(tr.x, H - 36); ctx.lineTo(tr.x + tr.w / 2, H - 36 - tr.h); ctx.lineTo(tr.x + tr.w, H - 36); ctx.closePath(); ctx.fill(); }); }
    if (k === "desert") { ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(400, 60, 30, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#f2b55c"; ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(120, H - 90, 260, H - 30); ctx.quadraticCurveTo(380, H - 100, W, H - 40); ctx.lineTo(W, H); ctx.fill(); }
    if (k === "snow") { ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.moveTo(0, H - 30); ctx.lineTo(90, H - 120); ctx.lineTo(170, H - 40); ctx.lineTo(260, H - 140); ctx.lineTo(360, H - 50); ctx.lineTo(440, H - 110); ctx.lineTo(W, H - 60); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); d.flakes.forEach((f) => { const y = (f.y + t * f.v) % H; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(f.x + Math.sin(t + f.w) * 6, y, f.s, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "rgba(148,163,184,.4)"; ctx.stroke(); }); }
    if (k === "city") { d.buildings.forEach((b) => { ctx.fillStyle = "#475569"; ctx.fillRect(b.x, H - b.h, b.w, b.h); ctx.fillStyle = "#fde68a"; for (let yy = H - b.h + 10; yy < H - 14; yy += 18) for (let xx = b.x + 6; xx < b.x + b.w - 8; xx += 14) if (((xx * 7 + yy * 3 + b.win) % 5) > 1) ctx.fillRect(xx, yy, 7, 9); }); }
    if (k === "school") { ctx.fillStyle = "#2f5d3a"; ctx.fillRect(60, 40, 360, 130); ctx.strokeStyle = "#a16207"; ctx.lineWidth = 8; ctx.strokeRect(60, 40, 360, 130); ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = `bold 20px ${KFONT}`; ctx.textAlign = "center"; ctx.fillText("바이브코딩 시간 ✏️", 240, 108); ctx.fillStyle = st.ground; ctx.fillRect(0, H - 40, W, 40); ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 2; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, H - 40); ctx.lineTo(x, H); ctx.stroke(); } }
    if (k === "volcano") { ctx.fillStyle = "#3b1f1f"; ctx.beginPath(); ctx.moveTo(120, H); ctx.lineTo(220, 150); ctx.lineTo(270, 150); ctx.lineTo(380, H); ctx.fill(); ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.ellipse(245, 152, 26, 7, 0, 0, Math.PI * 2); ctx.fill(); d.embers.forEach((e) => { const y = ((e.y - t * e.v) % H + H) % H; ctx.fillStyle = "#fdba74"; ctx.fillRect(e.x, y, e.s, e.s); }); }
    if (k === "field") { ctx.fillStyle = "#86d17a"; ctx.beginPath(); ctx.moveTo(0, H - 60); ctx.quadraticCurveTo(160, H - 110, 300, H - 70); ctx.quadraticCurveTo(400, H - 40, W, H - 80); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill(); d.flowers.forEach((f) => { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, Math.PI * 2); ctx.fill(); }); }
    if (k === "cave") { ctx.fillStyle = "#292524"; for (let i = 0; i < 12; i++) { ctx.beginPath(); const x = i * 42; ctx.moveTo(x, 0); ctx.lineTo(x + 21, 30 + ((i * 37) % 40)); ctx.lineTo(x + 42, 0); ctx.fill(); } }
    if (k === "candyland") { for (let i = 0; i < 7; i++) { const x = 30 + i * 70; ctx.fillStyle = "#fff"; ctx.fillRect(x - 2, H - 90, 4, 60); ctx.fillStyle = ["#f472b6", "#60a5fa", "#facc15", "#34d399"][i % 4]; ctx.beginPath(); ctx.arc(x, H - 96, 14, 0, Math.PI * 2); ctx.fill(); } }
    if (k === "road") { ctx.fillStyle = "#86d17a"; ctx.fillRect(0, H * 0.42, W, H * 0.58); ctx.fillStyle = "#4b5563"; ctx.beginPath(); ctx.moveTo(W * 0.38, H * 0.42); ctx.lineTo(W * 0.62, H * 0.42); ctx.lineTo(W * 0.98, H); ctx.lineTo(W * 0.02, H); ctx.fill(); ctx.fillStyle = "#fde047"; for (let i = 0; i < 8; i++) { const f = ((i / 8 + t * 0.35) % 1); const y = H * 0.42 + f * f * H * 0.58, w = 2 + f * 8, h = 6 + f * 26; ctx.fillRect(W / 2 - w / 2, y, w, h); } }
    if (k === "castle") { ctx.fillStyle = "#a78bfa"; const cx = W / 2; ctx.fillRect(cx - 120, H - 170, 240, 170); [[-150, 200], [-40, 250], [100, 210]].forEach(([dx, h]) => { ctx.fillStyle = "#8b5cf6"; ctx.fillRect(cx + dx, H - h, 50, h); ctx.fillStyle = "#f472b6"; ctx.beginPath(); ctx.moveTo(cx + dx - 6, H - h); ctx.lineTo(cx + dx + 25, H - h - 46); ctx.lineTo(cx + dx + 56, H - h); ctx.fill(); }); ctx.fillStyle = "#4c1d95"; ctx.beginPath(); ctx.arc(cx, H - 50, 26, Math.PI, 0); ctx.fillRect(cx - 26, H - 50, 52, 50); ctx.fill(); ctx.fillStyle = "#fef3c7"; for (let i = 0; i < 4; i++) ctx.fillRect(cx - 95 + i * 56, H - 130, 14, 20); }
    if (k === "park") { d.clouds.forEach((c) => { const x = ((c.x + t * c.v) % (W + 120)) - 60; cloud(ctx, x, c.y, c.s); }); const fx = 360, fy = 150, R = 90; ctx.strokeStyle = "#f472b6"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(fx, fy, R, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 8; i++) { const a = t * 0.4 + (i * Math.PI) / 4; ctx.strokeStyle = "rgba(244,114,182,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(a) * R, fy + Math.sin(a) * R); ctx.stroke(); ctx.fillStyle = ["#facc15", "#60a5fa", "#34d399", "#fb923c"][i % 4]; ctx.fillRect(fx + Math.cos(a) * R - 8, fy + Math.sin(a) * R - 4, 16, 14); } ctx.strokeStyle = "#9d174d"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fx - 50, H - 40); ctx.lineTo(fx, fy); ctx.lineTo(fx + 50, H - 40); ctx.stroke(); ctx.fillStyle = st.ground; ctx.fillRect(0, H - 40, W, 40); }
    if (k === "home") { ctx.fillStyle = "#bae6fd"; ctx.fillRect(300, 50, 130, 100); ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 8; ctx.strokeRect(300, 50, 130, 100); ctx.beginPath(); ctx.moveTo(365, 50); ctx.lineTo(365, 150); ctx.moveTo(300, 100); ctx.lineTo(430, 100); ctx.stroke(); ctx.fillStyle = "#fca5a5"; ctx.fillRect(70, 70, 90, 70); ctx.strokeStyle = "#a16207"; ctx.lineWidth = 6; ctx.strokeRect(70, 70, 90, 70); ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(115, 105, 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = st.ground; ctx.fillRect(0, H - 44, W, 44); ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, H - 44); ctx.lineTo(x, H); ctx.stroke(); } }
    if (sp.bgColor && sp.bg !== "plain") { ctx.globalAlpha = 0.28; ctx.fillStyle = colorHex(sp.bgColor); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  function cloud(ctx, x, y, s) { ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.arc(x, y, 16 * s, 0, Math.PI * 2); ctx.arc(x + 18 * s, y - 8 * s, 20 * s, 0, Math.PI * 2); ctx.arc(x + 40 * s, y, 16 * s, 0, Math.PI * 2); ctx.fill(); }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.max(0, Math.min(255, Math.round(v + (amt < 0 ? v * amt : (255 - v) * amt))));
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }
  function isDarkBg(sp) { if (sp.bg === "plain" && sp.bgColor) return ["black", "navy", "purple", "blue", "brown", "gray", "red", "green"].includes(sp.bgColor); return ["space", "night", "underwater", "cave", "volcano"].includes(sp.bg); }

  // ── 게임 ──
  const PSIZE = { S: 32, M: 44, L: 62 }, ISIZE = { S: 24, M: 34, L: 48 };
  const SPEEDF = [0.6, 0.8, 1, 1.3, 1.7], DENSF = [0.55, 0.75, 1, 1.35, 1.8];

  class VibeGame {
    constructor(canvas, spec, opts) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.opts = opts || {};
      this.autoplay = !!this.opts.autoplay;
      this.running = false; this.raf = 0;
      this.keys = { left: false, right: false, up: false, down: false, action: false };
      this.ptr = { active: false, x: W / 2, y: H / 2, down: false, type: "mouse" };
      this.hint = null;
      this._resize();
      this._bind();
      this.setSpec(spec);
      VibeGame.all.add(this);
    }
    _resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.cv.width = W * dpr; this.cv.height = H * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setSpec(spec) {
      this.spec = spec;
      this.deco = makeDeco(spec.bg, (spec.bg || "x").length * 997 + 13);
      this.reset();
    }
    setAutoplay(on) { this.autoplay = on; this.reset(); }
    reset() {
      const sp = this.spec;
      this.state = this.autoplay ? "play" : "ready";
      this.t = 0; this.elapsed = 0; this.score = 0; this.bonus = 0;
      this.livesLeft = sp.lives || 0; this.inv = 0; this.shakeT = 0; this.flashT = 0;
      this.objs = []; this.shots = []; this.fx = []; this.spawnT = 0.6; this.goodSpawnT = 1.5; this.fireCd = 0; this.endT = 0;
      this.botT = 0; this.botTarget = null; this.hint = null; this.hintT = 0;
      const ps = PSIZE[sp.playerSize] || 44;
      this.p = { x: W / 2, y: H - 20 - ps / 2, vx: 0, vy: 0, size: ps, onGround: true, face: 1 };
      this.isz = ISIZE[sp.itemSize] || 34;
      if (sp.genre === "runner") { this.ground = H - 46; this.p.x = 90; this.p.y = this.ground - ps / 2; }
      if (sp.genre === "collect") { this.p.x = W / 2; this.p.y = H / 2 + 20; this._initCollect(); }
      if (sp.genre === "maze") this._initMaze();
      if (sp.genre === "memory") this._initMemory();
      if (sp.genre === "fly") { this.p.x = 110; this.p.y = H / 2; }
      if (sp.genre === "whack") { this.holes = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) this.holes.push({ x: 90 + c * 150, y: 120 + r * 85, busy: false }); this.cursor = 4; }
    }
    start() { if (this.running) return; this.running = true; this.last = performance.now(); const loop = (now) => { if (!this.running) return; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (!document.hidden) { this.update(dt); this.draw(); } this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
    stop() { this.running = false; cancelAnimationFrame(this.raf); }
    destroy() { this.stop(); this._unbind(); VibeGame.all.delete(this); if (VibeGame.active === this) VibeGame.active = null; }

    // 입력
    _bind() {
      const cv = this.cv;
      this._pd = (e) => { VibeGame.active = this; const p = this._pos(e); this.ptr.x = p.x; this.ptr.y = p.y; this.ptr.type = e.pointerType || "mouse"; if (this.state === "ready" && !this.autoplay) { this.state = "play"; if (actx && actx.state === "suspended") actx.resume(); return; } if (this.state === "win" || this.state === "lose") { if (!this.autoplay && this.endT > 0.6) this.reset(), (this.state = "play"); return; } if (this.autoplay) return; if (!this._ptrOk()) { this._needKeys(); return; } this.ptr.down = true; this.ptr.active = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { } this._tap(p.x, p.y); e.preventDefault(); };
      this._pm = (e) => { const p = this._pos(e); this.ptr.x = p.x; this.ptr.y = p.y; if (e.pointerType === "mouse" && this.state === "play" && !this.autoplay && this._ptrOk()) this.ptr.active = true; };
      this._pu = () => { this.ptr.down = false; if (this.ptr.type !== "mouse") this.ptr.active = false; };
      this._pl = () => { if (this.ptr.type === "mouse") this.ptr.active = false; };
      cv.addEventListener("pointerdown", this._pd); cv.addEventListener("pointermove", this._pm); cv.addEventListener("pointerup", this._pu); cv.addEventListener("pointercancel", this._pu); cv.addEventListener("pointerleave", this._pl);
    }
    _unbind() { const cv = this.cv; cv.removeEventListener("pointerdown", this._pd); cv.removeEventListener("pointermove", this._pm); cv.removeEventListener("pointerup", this._pu); cv.removeEventListener("pointercancel", this._pu); cv.removeEventListener("pointerleave", this._pl); }
    _pos(e) { const r = this.cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; }
    _ptrOk() { return this.spec.control !== "keys"; }
    _keysOk() { return this.spec.control !== "pointer"; }
    _needKeys() { this._hint("이 게임은 ‘방향키로’ 움직이게 만들었어요. 아래 버튼이나 키보드를 써 보세요!"); }
    _needPtr() { this._hint("이 게임은 ‘터치·마우스로’ 움직이게 만들었어요. 화면을 눌러 보세요!"); }
    _hint(s) { this.hint = s; this.hintT = 2.6; }
    // 화면 버튼/키보드 공통
    press(name, down, fromPad) {
      if (this.autoplay) return;
      if (down && this.state === "ready") { this.state = "play"; return; }
      if (down && (this.state === "win" || this.state === "lose")) { if (this.endT > 0.6) { this.reset(); this.state = "play"; } return; }
      if (!this._keysOk()) { if (down) this._needPtr(); return; }
      this.ptr.active = false;
      const wasDown = this.keys[name];
      this.keys[name] = down;
      if (down && !wasDown && name === "action") this._action();
      if (down && !wasDown && this.spec.genre === "memory" && this.cards) {
        const c = this.cursor, C = this.memCols, N = this.cards.length;
        if (name === "left" && c % C > 0) this.cursor--; if (name === "right" && c % C < C - 1 && c + 1 < N) this.cursor++;
        if (name === "up" && c - C >= 0) this.cursor -= C; if (name === "down" && c + C < N) this.cursor += C;
        this.showCursor = true;
      }
      if (down && !wasDown && this.spec.genre === "whack") {
        const c = this.cursor;
        if (name === "left" && c % 3 > 0) this.cursor--; if (name === "right" && c % 3 < 2) this.cursor++;
        if (name === "up" && c > 2) this.cursor -= 3; if (name === "down" && c < 6) this.cursor += 3;
      }
    }
    _action() {
      const g = this.spec.genre;
      if (g === "runner") this._jump();
      else if (g === "shooter") this._fire();
      else if (g === "whack") { const h = this.holes[this.cursor]; this._whackAt(h.x, h.y - 10); }
      else if (g === "memory") this._flipCard(this.cursor);
      else if (g === "fly") this._flap();
    }
    _tap(x, y) {
      const g = this.spec.genre;
      if (g === "runner") this._jump();
      else if (g === "shooter") this._fire();
      else if (g === "whack") this._whackAt(x, y);
      else if (g === "fly") this._flap();
      else if (g === "memory") { const i = (this.cards || []).findIndex((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); if (i >= 0) { this.cursor = i; this._flipCard(i); } }
    }

    // ── 업데이트 ──
    update(dt) {
      this.t += dt;
      if (this.hintT > 0) this.hintT -= dt;
      if (this.state === "ready") return;
      if (this.state === "win" || this.state === "lose") {
        this.endT += dt;
        this._updFx(dt);
        if (this.autoplay && this.endT > 2.2) this.reset();
        return;
      }
      const sp = this.spec;
      this.elapsed += dt;
      this.inv = Math.max(0, this.inv - dt); this.shakeT = Math.max(0, this.shakeT - dt); this.flashT = Math.max(0, this.flashT - dt);
      this.fireCd = Math.max(0, this.fireCd - dt);
      const acc = sp.accel ? 1 + Math.min(1.3, this.elapsed / 30) : 1;
      this.sf = SPEEDF[(sp.speed || 3) - 1] * acc;
      this.df = DENSF[(sp.density || 3) - 1] * (sp.more ? 1 + Math.min(1.6, this.elapsed / 20) : 1);
      if (this.autoplay) this._bot(dt);
      this["_" + sp.genre](dt);
      this._updFx(dt);
      // 이기고 지기
      if (sp.genre === "dodge") this.score = Math.floor(this.elapsed) + this.bonus;
      if (sp.lives > 0 && this.livesLeft <= 0) return this._end("lose");
      if (sp.goal > 0 && this.score >= sp.goal) return this._end("win");
      if (sp.timeLimit > 0 && this.elapsed >= sp.timeLimit) return this._end(sp.goal > 0 && this.score < sp.goal ? "lose" : "win");
      if (this.autoplay && !sp.timeLimit && !sp.goal && !sp.lives && this.elapsed > (sp.genre === "maze" || sp.genre === "memory" ? 90 : 30)) this.reset();
    }
    _end(r) {
      if (this.state !== "play") return;
      this.state = r; this.endT = 0;
      if (this.spec.sound && !this.autoplay) (r === "win" ? SFX.win : SFX.lose)();
      if (r === "win" && this.spec.effect) for (let i = 0; i < 40; i++) this._particle(W / 2, H / 2, ["#f472b6", "#facc15", "#60a5fa", "#4ade80"][i % 4], 260);
      if (this.opts.onEnd) this.opts.onEnd(r, this.score);
    }
    _good(o) {
      this.score += 1;
      if (this.spec.sound && !this.autoplay) SFX.good();
      this.fx.push({ kind: "text", x: o.x, y: o.y - 10, txt: "+1", c: "#16a34a", life: 0.8 });
      if (this.spec.effect) for (let i = 0; i < 12; i++) this._particle(o.x, o.y, ["#facc15", "#f472b6", "#60a5fa", "#fff"][i % 4], 150);
    }
    _hit(o) {
      if (this.inv > 0) return;
      const sp = this.spec;
      if (sp.lives > 0) this.livesLeft--; else { this.score = Math.max(0, this.score - 1); if (sp.genre === "dodge") this.bonus -= 1; }
      this.inv = 1.0; this.flashT = 0.25;
      if (sp.shake) this.shakeT = 0.35;
      if (sp.sound && !this.autoplay) SFX.bad();
      this.fx.push({ kind: "text", x: (o && o.x) || this.p.x, y: ((o && o.y) || this.p.y) - 14, txt: sp.lives > 0 ? "아야!" : "-1", c: "#dc2626", life: 0.9 });
    }
    _particle(x, y, c, sp) { const a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * sp; this.fx.push({ kind: "p", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: 0.6 + Math.random() * 0.4 }); }
    _updFx(dt) { this.fx.forEach((f) => { f.life -= dt; if (f.kind === "p") { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; } else f.y -= 30 * dt; }); this.fx = this.fx.filter((f) => f.life > 0); }
    _pickItem(badProb) {
      const sp = this.spec;
      const bad = sp.bads.length && (!sp.goods.length || Math.random() < badProb);
      const list = bad ? sp.bads : sp.goods;
      if (!list.length) return null;
      return { ent: list[Math.floor(Math.random() * list.length)], bad: !!bad };
    }
    _moveH(dt) {
      const p = this.p, sp = 300 * (p.size > 50 ? 0.9 : 1);
      let vx = 0;
      if (this.keys.left) vx -= sp; if (this.keys.right) vx += sp;
      if (this.ptr.active && (this._ptrOk() || this.autoplay)) { const dx = this.ptr.x - p.x; vx = Math.max(-900, Math.min(900, dx * 12)); }
      p.x = Math.max(p.size / 2, Math.min(W - p.size / 2, p.x + vx * dt));
      if (vx) p.face = vx > 0 ? 1 : -1;
    }
    _fallSpawn(dt, base, badProb) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (base / this.df) * (0.7 + Math.random() * 0.6);
        const it = this._pickItem(badProb);
        if (it) this.objs.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 95 * (0.85 + Math.random() * 0.3), ent: it.ent, bad: it.bad, rot: 0, vr: (Math.random() - 0.5) * 2 });
      }
    }
    _touch(o, extra) { const r = (this.p.size + this.isz) * 0.36 + (extra || 0); return Math.hypot(o.x - this.p.x, o.y - this.p.y) < r; }
    _catch(dt) {
      this._moveH(dt);
      this._fallSpawn(dt, 0.85, 0.32);
      this.objs.forEach((o) => { o.y += o.vy * this.sf * dt; o.rot += o.vr * dt; if (!o.dead && this._touch(o)) { o.dead = true; o.bad ? this._hit(o) : this._good(o); } if (o.y > H + 30) o.dead = true; });
      this.objs = this.objs.filter((o) => !o.dead);
    }
    _dodge(dt) {
      this._moveH(dt);
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (0.5 / this.df) * (0.7 + Math.random() * 0.6);
        const sp = this.spec;
        const list = sp.bads.length ? sp.bads : sp.goods;
        this.objs.push({ x: 15 + Math.random() * (W - 30), y: -20, vy: 120 * (0.8 + Math.random() * 0.5), ent: list[Math.floor(Math.random() * list.length)], bad: true, rot: 0, vr: (Math.random() - 0.5) * 3 });
      }
      if (this.spec.goods.length && this.spec.bads.length) {
        this.goodSpawnT -= dt;
        if (this.goodSpawnT <= 0) { this.goodSpawnT = 2.5 + Math.random() * 2; const g = this.spec.goods; this.objs.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: 90, ent: g[Math.floor(Math.random() * g.length)], bad: false, rot: 0, vr: 0 }); }
      }
      this.objs.forEach((o) => { o.y += o.vy * this.sf * dt; o.rot += o.vr * dt; if (!o.dead && this._touch(o, -4)) { o.dead = true; if (o.bad) this._hit(o); else { this.bonus += 3; this.fx.push({ kind: "text", x: o.x, y: o.y, txt: "+3", c: "#16a34a", life: 0.8 }); if (this.spec.sound && !this.autoplay) SFX.good(); if (this.spec.effect) for (let i = 0; i < 12; i++) this._particle(o.x, o.y, "#facc15", 150); } } if (o.y > H + 30) o.dead = true; });
      this.objs = this.objs.filter((o) => !o.dead);
    }
    _jump() { const p = this.p; if (p.onGround) { p.vy = -560; p.onGround = false; if (this.spec.sound && !this.autoplay) SFX.jump(); } }
    _runner(dt) {
      const p = this.p, sp = this.spec;
      if (this.keys.up) this._jump();
      p.vy += 1500 * dt; p.y += p.vy * dt;
      const gy = this.ground - p.size / 2;
      if (p.y >= gy) { p.y = gy; p.vy = 0; p.onGround = true; }
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (1.5 / Math.sqrt(this.df)) * (0.75 + Math.random() * 0.7) / Math.min(1.6, this.sf);
        if (sp.bads.length) { const e = sp.bads[Math.floor(Math.random() * sp.bads.length)]; this.objs.push({ x: W + 30, y: this.ground - this.isz / 2, ent: e, bad: true }); }
        if (sp.goods.length && Math.random() < 0.45) { const e = sp.goods[Math.floor(Math.random() * sp.goods.length)]; this.objs.push({ x: W + 30 + 60 + Math.random() * 60, y: this.ground - 110 - Math.random() * 40, ent: e, bad: false }); }
      }
      const vx = 220 * this.sf;
      this.objs.forEach((o) => {
        o.x -= vx * dt;
        if (!o.dead && this._touch(o, -6)) { o.dead = true; o.bad ? this._hit(o) : this._good(o); }
        if (o.bad && !o.passed && o.x < p.x - p.size / 2) { o.passed = true; if (!o.dead) { this.score += 1; this.fx.push({ kind: "text", x: o.x, y: o.y - 24, txt: "+1", c: "#16a34a", life: 0.6 }); } }
        if (o.x < -40) o.dead = true;
      });
      this.objs = this.objs.filter((o) => !o.dead || (o.bad && o.x > -40 && false));
      this.scroll = (this.scroll || 0) + vx * dt;
    }
    _fire() { if (this.fireCd > 0) return; this.fireCd = 0.22; this.shots.push({ x: this.p.x, y: this.p.y - this.p.size / 2 }); if (this.spec.sound && !this.autoplay) SFX.shoot(); }
    _shooter(dt) {
      this._moveH(dt);
      if (this.keys.action || (this.ptr.down && this._ptrOk())) this._fire();
      const sp = this.spec;
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (1.0 / this.df) * (0.7 + Math.random() * 0.6);
        const list = sp.bads.length ? sp.bads : sp.goods;
        if (list.length) this.objs.push({ x: 30 + Math.random() * (W - 60), y: -20, vy: 48 * (0.8 + Math.random() * 0.5), ent: list[Math.floor(Math.random() * list.length)], bad: true, ph: Math.random() * 6 });
      }
      this.shots.forEach((s) => { s.y -= 520 * dt; if (s.y < -10) s.dead = true; });
      this.objs.forEach((o) => {
        o.y += o.vy * this.sf * dt; o.x += Math.sin(this.t * 2 + o.ph) * 20 * dt;
        this.shots.forEach((s) => { if (!s.dead && !o.dead && Math.hypot(s.x - o.x, s.y - o.y) < this.isz * 0.6) { s.dead = true; o.dead = true; this._good(o); } });
        if (!o.dead && this._touch(o, -4)) { o.dead = true; this._hit(o); }
        if (!o.dead && o.y > H - 8) { o.dead = true; this._hit({ x: o.x, y: H - 30 }); }
      });
      this.objs = this.objs.filter((o) => !o.dead); this.shots = this.shots.filter((s) => !s.dead);
    }
    _whackAt(x, y) {
      let hit = null;
      this.objs.forEach((o) => { if (!o.dead && o.up > 0.4 && Math.hypot(o.x - x, o.y - 8 - y) < 46) hit = o; });
      this.fx.push({ kind: "hammer", x, y, life: 0.25 });
      if (hit) { hit.dead = true; hit.whacked = 0.3; if (hit.bad) this._hit(hit); else this._good(hit); }
    }
    _whack(dt) {
      const sp = this.spec;
      const maxUp = 1 + Math.floor((sp.density || 3) / 2) + (sp.more ? Math.floor(this.elapsed / 15) : 0);
      this.spawnT -= dt;
      const live = this.objs.filter((o) => !o.dead).length;
      if (this.spawnT <= 0 && live < maxUp) {
        this.spawnT = (0.75 / this.df) * (0.6 + Math.random() * 0.8);
        const free = this.holes.map((h, i) => i).filter((i) => !this.objs.some((o) => o.hole === i));
        if (free.length) {
          const i = free[Math.floor(Math.random() * free.length)];
          const it = this._pickItem(0.25);
          if (it) this.objs.push({ hole: i, x: this.holes[i].x, y: this.holes[i].y, ent: it.ent, bad: it.bad, age: 0, dur: 1.5 / this.sf, up: 0 });
        }
      }
      this.objs.forEach((o) => { o.age += dt; o.up = o.dead ? Math.max(0, o.up - dt * 5) : o.age < 0.15 ? o.age / 0.15 : o.age > o.dur - 0.15 ? Math.max(0, (o.dur - o.age) / 0.15) : 1; if (o.age > o.dur) o.gone = true; if (o.dead && o.up <= 0) o.gone = true; });
      this.objs = this.objs.filter((o) => !o.gone);
    }
    _initCollect() {
      const sp = this.spec;
      this.objs = [];
      const n = 3 + (sp.density || 3);
      for (let i = 0; i < n; i++) this._spawnGood();
      this.enemies = [];
      if (sp.bads.length) for (let i = 0; i < (sp.enemyCount || 2); i++) this.enemies.push(this._enemyAt(i));
    }
    _spawnGood() {
      const sp = this.spec; if (!sp.goods.length) return;
      let x, y, k = 0;
      do { x = 30 + Math.random() * (W - 60); y = 60 + Math.random() * (H - 90); k++; } while (k < 20 && Math.hypot(x - this.p.x, y - this.p.y) < 90);
      this.objs.push({ x, y, ent: sp.goods[Math.floor(Math.random() * sp.goods.length)], bad: false, ph: Math.random() * 6 });
    }
    _enemyAt(i) {
      const corners = [[30, 60], [W - 30, 60], [30, H - 30], [W - 30, H - 30], [W / 2, 60], [W / 2, H - 30], [30, H / 2], [W - 30, H / 2]];
      let best = corners[i % corners.length];
      if (i < 0) best = corners.slice().sort((a, b) => Math.hypot(b[0] - this.p.x, b[1] - this.p.y) - Math.hypot(a[0] - this.p.x, a[1] - this.p.y))[0];
      const sp = this.spec;
      return { x: best[0], y: best[1], ent: sp.bads[Math.abs(i) % sp.bads.length], wob: Math.random() * 6 };
    }
    _collect(dt) {
      const p = this.p, spd = 190;
      let vx = 0, vy = 0;
      if (this.keys.left) vx -= 1; if (this.keys.right) vx += 1; if (this.keys.up) vy -= 1; if (this.keys.down) vy += 1;
      if ((this.ptr.down || (this.ptr.active && this.ptr.type === "mouse" && false)) && this._ptrOk()) { const dx = this.ptr.x - p.x, dy = this.ptr.y - p.y, d = Math.hypot(dx, dy); if (d > 6) { vx = dx / d; vy = dy / d; } }
      if (this.autoplay && this.botV) { vx = this.botV.x; vy = this.botV.y; }
      const m = Math.hypot(vx, vy) || 1;
      p.x = Math.max(p.size / 2, Math.min(W - p.size / 2, p.x + (vx / m) * spd * dt * (vx || vy ? 1 : 0)));
      p.y = Math.max(40 + p.size / 2, Math.min(H - p.size / 2, p.y + (vy / m) * spd * dt * (vx || vy ? 1 : 0)));
      if (vx) p.face = vx > 0 ? 1 : -1;
      this.objs.forEach((o) => { if (!o.dead && this._touch(o)) { o.dead = true; this._good(o); } });
      const eaten = this.objs.filter((o) => o.dead).length;
      this.objs = this.objs.filter((o) => !o.dead);
      for (let i = 0; i < eaten; i++) this._spawnGood();
      const es = 62 * this.sf;
      (this.enemies || []).forEach((e) => {
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * es * dt + Math.sin(this.t * 3 + e.wob) * 18 * dt;
        e.y += (dy / d) * es * dt + Math.cos(this.t * 2.5 + e.wob) * 18 * dt;
        if (this.inv <= 0 && d < (p.size + this.isz) * 0.36) { this._hit(e); const n = this._enemyAt(-1); e.x = n.x; e.y = n.y; }
      });
    }

    // ── 미로 게임 ──
    _initMaze() {
      const sp = this.spec, [cw, ch] = { S: [6, 4], M: [8, 5], L: [11, 7] }[sp.mazeSize || "M"] || [8, 5];
      const TW = 2 * cw + 1, TH = 2 * ch + 1;
      const tile = Math.floor(Math.min((W - 16) / TW, (H - 52) / TH));
      const ox = Math.floor((W - tile * TW) / 2), oy = 44 + Math.floor((H - 48 - tile * TH) / 2);
      const g = []; for (let y = 0; y < TH; y++) { g.push([]); for (let x = 0; x < TW; x++) g[y].push(1); }
      const seen = {}, stack = [[0, 0]]; seen["0,0"] = 1; g[1][1] = 0;
      while (stack.length) {
        const [cx, cy] = stack[stack.length - 1];
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen[x + "," + y]);
        if (!nb.length) { stack.pop(); continue; }
        const [nx, ny, dx, dy] = nb[Math.floor(Math.random() * nb.length)];
        seen[nx + "," + ny] = 1; g[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0; g[ny * 2 + 1][nx * 2 + 1] = 0; stack.push([nx, ny]);
      }
      // 막다른 길만 있으면 술래를 피할 곳이 없어서 벽을 조금 뚫음
      for (let k = 0; k < Math.floor((cw * ch) / 5); k++) { const x = 1 + Math.floor(Math.random() * (TW - 2)), y = 1 + Math.floor(Math.random() * (TH - 2)); if ((x % 2) !== (y % 2)) g[y][x] = 0; }
      this.mz = { g, TW, TH, tile, ox, oy };
      this.p.size = tile * 0.9; this.isz = tile * 0.78;
      this.mp = { x: 1, y: 1, tx: 1, ty: 1 };
      this.exit = { tx: TW - 2, ty: TH - 2, ent: sp.goods[0] };
      const open = []; for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) if (!g[y][x] && !(x === 1 && y === 1) && !(x === TW - 2 && y === TH - 2)) open.push([x, y]);
      const extra = sp.goods.slice(1);
      this.objs = [];
      if (extra.length) for (let i = 0; i < 1 + (sp.density || 3); i++) { const [x, y] = open.splice(Math.floor(Math.random() * open.length), 1)[0] || [1, 1]; this.objs.push({ tx: x, ty: y, ent: extra[i % extra.length], bad: false }); }
      this.enemies = [];
      const far = open.filter(([x, y]) => x + y > (TW + TH) / 2);
      if (sp.bads.length) for (let i = 0; i < (sp.enemyCount || 2); i++) { const [x, y] = far[Math.floor(Math.random() * far.length)] || [TW - 2, 1]; this.enemies.push({ x, y, tx: x, ty: y, dx: 0, dy: 0, ent: sp.bads[i % sp.bads.length], wob: Math.random() * 6 }); }
      this._mzPix();
    }
    _mzOpen(x, y) { const m = this.mz; return x >= 0 && y >= 0 && x < m.TW && y < m.TH && !m.g[y][x]; }
    _mzPix() { const m = this.mz; this.p.x = m.ox + (this.mp.x + 0.5) * m.tile; this.p.y = m.oy + (this.mp.y + 0.5) * m.tile; this.objs.forEach((o) => { o.x = m.ox + (o.tx + 0.5) * m.tile; o.y = m.oy + (o.ty + 0.5) * m.tile; }); }
    _maze(dt) {
      const m = this.mz, mp = this.mp, sp = this.spec;
      const spd = Math.max(4, Math.min(10, 6.5 * this.sf));
      if (mp.x === mp.tx && mp.y === mp.ty) {
        let dx = 0, dy = 0;
        if (this.keys.left) dx = -1; else if (this.keys.right) dx = 1; else if (this.keys.up) dy = -1; else if (this.keys.down) dy = 1;
        if (this.ptr.down && this._ptrOk() && !this.autoplay) { const ddx = this.ptr.x - this.p.x, ddy = this.ptr.y - this.p.y; if (Math.hypot(ddx, ddy) > m.tile * 0.4) { if (Math.abs(ddx) > Math.abs(ddy)) { dx = Math.sign(ddx); dy = 0; } else { dy = Math.sign(ddy); dx = 0; } if (!this._mzOpen(mp.x + dx, mp.y + dy)) { const alt = Math.abs(ddx) > Math.abs(ddy) ? [0, Math.sign(ddy)] : [Math.sign(ddx), 0]; if (Math.abs(alt[0]) + Math.abs(alt[1]) && this._mzOpen(mp.x + alt[0], mp.y + alt[1])) { dx = alt[0]; dy = alt[1]; } } } }
        if (this.autoplay && this.botDir) { dx = this.botDir[0]; dy = this.botDir[1]; }
        if ((dx || dy) && this._mzOpen(mp.x + dx, mp.y + dy)) { mp.tx = mp.x + dx; mp.ty = mp.y + dy; if (dx) this.p.face = dx; }
      }
      const step = spd * dt;
      if (mp.x !== mp.tx) mp.x = Math.abs(mp.tx - mp.x) <= step ? mp.tx : mp.x + Math.sign(mp.tx - mp.x) * step;
      if (mp.y !== mp.ty) mp.y = Math.abs(mp.ty - mp.y) <= step ? mp.ty : mp.y + Math.sign(mp.ty - mp.y) * step;
      this._mzPix();
      this.objs.forEach((o) => { if (!o.dead && Math.hypot(o.tx - mp.x, o.ty - mp.y) < 0.5) { o.dead = true; this._good(o); } });
      this.objs = this.objs.filter((o) => !o.dead);
      const es = Math.max(1.2, Math.min(5, 2.4 * this.sf));
      this.enemies.forEach((e) => {
        if (e.x === e.tx && e.y === e.ty) {
          let dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => this._mzOpen(e.x + dx, e.y + dy));
          const fwd = dirs.filter(([dx, dy]) => !(dx === -e.dx && dy === -e.dy));
          if (fwd.length) dirs = fwd;
          const d = dirs[Math.floor(Math.random() * dirs.length)] || [0, 0];
          e.dx = d[0]; e.dy = d[1]; e.tx = e.x + d[0]; e.ty = e.y + d[1];
        }
        const st = es * dt;
        if (e.x !== e.tx) e.x = Math.abs(e.tx - e.x) <= st ? e.tx : e.x + Math.sign(e.tx - e.x) * st;
        if (e.y !== e.ty) e.y = Math.abs(e.ty - e.y) <= st ? e.ty : e.y + Math.sign(e.ty - e.y) * st;
        e.px = m.ox + (e.x + 0.5) * m.tile; e.py = m.oy + (e.y + 0.5) * m.tile;
        if (this.inv <= 0 && Math.hypot(e.x - mp.x, e.y - mp.y) < 0.6) {
          this._hit({ x: e.px, y: e.py });
          if (!sp.lives) { mp.x = mp.tx = 1; mp.y = mp.ty = 1; this._mzPix(); this._hint("술래에게 잡혀서 처음 자리로 돌아갔어요!"); }
        }
      });
      if (Math.abs(mp.x - this.exit.tx) < 0.3 && Math.abs(mp.y - this.exit.ty) < 0.3) { this.score += 5; if (this.spec.sound && !this.autoplay) SFX.good(); this._end("win"); }
    }
    _mazeBot() {
      const m = this.mz, mp = this.mp;
      if (mp.x !== mp.tx || mp.y !== mp.ty) return;
      const goals = this.objs.map((o) => [o.tx, o.ty]).concat([[this.exit.tx, this.exit.ty]]);
      const prev = {}, q = [[mp.x, mp.y]]; prev[mp.x + "," + mp.y] = null; let hit = null;
      while (q.length && !hit) { const [x, y] = q.shift(); if (goals.some(([gx, gy]) => gx === x && gy === y) && !(x === mp.x && y === mp.y)) { hit = [x, y]; break; } [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const k = (x + dx) + "," + (y + dy); if (this._mzOpen(x + dx, y + dy) && !(k in prev)) { prev[k] = [x, y]; q.push([x + dx, y + dy]); } }); }
      if (!hit) { this.botDir = null; return; }
      let cur = hit; while (prev[cur[0] + "," + cur[1]] && !(prev[cur[0] + "," + cur[1]][0] === mp.x && prev[cur[0] + "," + cur[1]][1] === mp.y)) cur = prev[cur[0] + "," + cur[1]];
      const dir = [cur[0] - mp.x, cur[1] - mp.y];
      const danger = (this.enemies || []).some((e) => Math.hypot(e.x - cur[0], e.y - cur[1]) < 1.3);
      this.botDir = danger && Math.random() < 0.85 ? null : dir;
    }
    _drawMaze(ctx) {
      const m = this.mz, sp = this.spec, st = BG_STYLE[sp.bg] || BG_STYLE.plain;
      ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(m.ox, m.oy, m.TW * m.tile, m.TH * m.tile);
      const wall = sp.bg === "plain" && sp.bgColor ? shade(colorHex(sp.bgColor), -0.45) : shade(st.ground, -0.15);
      ctx.fillStyle = wall;
      for (let y = 0; y < m.TH; y++) for (let x = 0; x < m.TW; x++) if (m.g[y][x]) ctx.fillRect(m.ox + x * m.tile, m.oy + y * m.tile, m.tile + 0.5, m.tile + 0.5);
      const ex = m.ox + (this.exit.tx + 0.5) * m.tile, ey = m.oy + (this.exit.ty + 0.5) * m.tile;
      ctx.fillStyle = `rgba(250,204,21,${0.35 + 0.25 * Math.sin(this.t * 5)})`; ctx.beginPath(); ctx.arc(ex, ey, m.tile * 0.65, 0, Math.PI * 2); ctx.fill();
      drawEnt(ctx, this.exit.ent, ex, ey, m.tile * 0.85, 0);
      ctx.fillStyle = "rgba(34,197,94,.35)"; ctx.fillRect(m.ox + m.tile, m.oy + m.tile, m.tile, m.tile);
      (this.enemies || []).forEach((e) => drawEnt(ctx, e.ent, e.px || 0, e.py || 0, m.tile * 0.85, Math.sin(this.t * 4 + e.wob) * 0.12));
    }

    // ── 짝 맞추기 게임 ──
    _initMemory() {
      const sp = this.spec;
      const faces = sp.goods.slice(0, sp.pairs || 6);
      const cards = [];
      faces.forEach((e) => { const key = e.key + "|" + (e.color || ""); cards.push({ ent: e, key }, { ent: e, key }); });
      sp.bads.slice(0, 2).forEach((e) => cards.push({ ent: e, key: "bad|" + e.key, bad: true }));
      for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
      const n = cards.length, cols = Math.min(6, Math.max(2, Math.ceil(Math.sqrt(n * 1.5)))), rows = Math.ceil(n / cols);
      const gap = 8, top = 48, aw = W - 24, ah = H - top - 10;
      let cw = (aw - gap * (cols - 1)) / cols, chh = (ah - gap * (rows - 1)) / rows;
      cw = Math.min(cw, chh * 0.85); chh = Math.min(chh, cw / 0.75);
      const ox = (W - (cw * cols + gap * (cols - 1))) / 2, oy = top + (ah - (chh * rows + gap * (rows - 1))) / 2;
      cards.forEach((c, i) => { c.x = ox + (i % cols) * (cw + gap); c.y = oy + Math.floor(i / cols) * (chh + gap); c.w = cw; c.h = chh; c.open = false; c.matched = false; c.flip = 0; });
      this.cards = cards; this.memCols = cols; this.opened = []; this.lock = 0; this.cursor = 0; this.seen = {}; this.showCursor = false;
    }
    _flipCard(i) {
      const c = this.cards && this.cards[i];
      if (!c || this.lock > 0 || c.open || c.matched || this.state !== "play") return;
      c.open = true;
      if (this.spec.sound && !this.autoplay) beep(660, 0.05, "triangle", 0.05);
      (this.seen[c.key] = this.seen[c.key] || []).includes(i) || this.seen[c.key].push(i);
      const pos = { x: c.x + c.w / 2, y: c.y + c.h / 2 };
      if (c.bad) { c.matched = true; c.trap = true; this.inv = 0; this._hit(pos); return; }
      this.opened.push(i);
      if (this.opened.length === 2) {
        const [a, b] = this.opened.map((k) => this.cards[k]);
        if (a.key === b.key) { a.matched = b.matched = true; this.opened = []; this._good({ x: b.x + b.w / 2, y: b.y + b.h / 2 }); if (this.cards.every((k) => k.matched || k.bad)) this._end("win"); }
        else { this.lock = 0.85; this.missPos = pos; }
      }
    }
    _memory(dt) {
      (this.cards || []).forEach((c) => { c.flip = Math.max(0, Math.min(1, c.flip + (c.open || c.matched ? 1 : -1) * dt * 7)); });
      if (this.lock > 0) {
        this.lock -= dt;
        if (this.lock <= 0) {
          this.opened.forEach((k) => (this.cards[k].open = false)); this.opened = [];
          if (this.spec.lives > 0) { this.inv = 0; this._hit(this.missPos); }
        }
      }
    }
    _memoryBot() {
      if (this.lock > 0) return;
      this.botT -= 1 / 60;
      if (this.botT > 0) return;
      this.botT = 0.55;
      const C = this.cards, avail = (i) => !C[i].open && !C[i].matched;
      const pairOf = (key, not) => (this.seen[key] || []).find((i) => i !== not && avail(i));
      let pickI = -1;
      if (this.opened.length === 1) { const f = C[this.opened[0]]; const k = pairOf(f.key, this.opened[0]); if (k != null && Math.random() < 0.85) pickI = k; }
      else { for (const key in this.seen) { const l = (this.seen[key] || []).filter(avail); if (!key.startsWith("bad") && l.length >= 2) { pickI = l[0]; break; } } }
      if (pickI < 0) {
        const seenSet = new Set([].concat(...Object.values(this.seen)));
        const unknown = C.map((c, i) => i).filter((i) => avail(i) && !seenSet.has(i));
        const any = C.map((c, i) => i).filter((i) => avail(i) && !(C[i].bad && seenSet.has(i)));
        const list = unknown.length ? unknown : any;
        if (list.length) pickI = list[Math.floor(Math.random() * list.length)];
      }
      if (pickI >= 0) this._flipCard(pickI);
    }
    _drawMemory(ctx) {
      const sp = this.spec;
      (this.cards || []).forEach((c, i) => {
        const sx = Math.abs(Math.cos(c.flip * Math.PI)) || 0.02, face = c.flip > 0.5;
        ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.scale(sx, 1);
        const r = Math.min(10, c.w * 0.15);
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, r); else ctx.rect(-c.w / 2, -c.h / 2, c.w, c.h);
        if (face) {
          ctx.fillStyle = c.trap ? "#fee2e2" : c.matched ? "#dcfce7" : "#ffffff"; ctx.fill();
          ctx.strokeStyle = c.trap ? "#ef4444" : c.matched ? "#22c55e" : "#c4b5fd"; ctx.lineWidth = 3; ctx.stroke();
          ctx.globalAlpha = c.matched && !c.trap ? 0.75 : 1;
          drawEnt(ctx, c.ent, 0, 0, Math.min(c.w, c.h) * 0.62, 0); ctx.globalAlpha = 1;
        } else {
          const gr = ctx.createLinearGradient(0, -c.h / 2, 0, c.h / 2); gr.addColorStop(0, "#8b7cf6"); gr.addColorStop(1, "#5b49d6");
          ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.font = `900 ${Math.round(c.h * 0.36)}px ${KFONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 0, 2); ctx.textBaseline = "alphabetic";
        }
        ctx.restore();
        if (!this.autoplay && this.showCursor && this.cursor === i) { ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.strokeRect(c.x - 3, c.y - 3, c.w + 6, c.h + 6); }
      });
    }

    // ── 날기 게임 ──
    _flap() { if (this.state !== "play") return; this.p.vy = -310; if (this.spec.sound && !this.autoplay) SFX.jump(); }
    _fly(dt) {
      const p = this.p, sp = this.spec;
      p.vy = Math.min(420, p.vy + 820 * dt); p.y += p.vy * dt;
      if (p.y < 44 + p.size / 2) { p.y = 44 + p.size / 2; p.vy = Math.max(0, p.vy); }
      if (p.y > H - p.size / 2) { p.y = H - p.size / 2; p.vy = 0; }
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnT = (1.3 / Math.sqrt(this.df)) * (0.7 + Math.random() * 0.6) / Math.min(1.6, this.sf);
        if (sp.bads.length) { const e = sp.bads[Math.floor(Math.random() * sp.bads.length)]; this.objs.push({ x: W + 30, y: 70 + Math.random() * (H - 100), ent: e, bad: true, ph: Math.random() * 6 }); }
        if (sp.goods.length && Math.random() < 0.4) { const e = sp.goods[Math.floor(Math.random() * sp.goods.length)]; this.objs.push({ x: W + 90, y: 70 + Math.random() * (H - 100), ent: e, bad: false, ph: 0 }); }
      }
      const vx = 175 * this.sf;
      this.objs.forEach((o) => {
        o.x -= vx * dt; if (o.bad) o.y += Math.sin(this.t * 2 + o.ph) * 14 * dt;
        if (!o.dead && this._touch(o, -6)) { o.dead = true; o.bad ? this._hit(o) : this._good(o); }
        if (o.bad && !o.passed && o.x < p.x - p.size / 2) { o.passed = true; if (!o.dead) { this.score += 1; this.fx.push({ kind: "text", x: o.x, y: o.y - 24, txt: "+1", c: "#16a34a", life: 0.6 }); } }
        if (o.x < -40) o.dead = true;
      });
      this.objs = this.objs.filter((o) => !o.dead);
    }
    _flyBot() {
      const p = this.p;
      this.botT -= 1 / 60;
      const ahead = this.objs.filter((o) => o.x > p.x - 20 && o.x < p.x + 220).sort((a, b) => a.x - b.x);
      let aim = H / 2;
      const bad = ahead.find((o) => o.bad), good = ahead.find((o) => !o.bad);
      if (good && (!bad || good.x < bad.x)) aim = good.y;
      else if (bad) aim = bad.y > H / 2 ? bad.y - 95 : bad.y + 95;
      if (p.y > aim + 6 && p.vy > -40 && this.botT <= 0) { this._flap(); this.botT = 0.16; }
    }

    // ── 자동 플레이(미리보기용 컴퓨터) ──
    _bot(dt) {
      const g = this.spec.genre, p = this.p;
      this.botT -= dt;
      this.ptr.active = false; this.ptr.down = false;
      const goTo = (x) => { this.ptr.active = true; this.ptr.x = x; this.ptr.forceOk = true; };
      if (g === "catch" || g === "dodge" || g === "shooter") {
        let tx = p.x;
        if (g === "catch") {
          const goods = this.objs.filter((o) => !o.bad && o.y < p.y).sort((a, b) => b.y - a.y);
          if (goods[0]) tx = goods[0].x;
          const danger = this.objs.filter((o) => o.bad && o.y > p.y - 140 && o.y < p.y && Math.abs(o.x - tx) < 40);
          if (danger.length) tx = danger[0].x + (tx > danger[0].x ? 60 : -60);
        } else if (g === "dodge") {
          let best = p.x, bs = -1e9;
          for (let x = 30; x <= W - 30; x += 30) {
            let s = -Math.abs(x - p.x) * 0.3;
            this.objs.forEach((o) => { if (o.y < p.y && o.y > p.y - 200) { const dd = Math.abs(o.x - x); if (dd < 50) s -= o.bad ? (200 - (p.y - o.y)) * 2 : -60; } });
            if (s > bs) { bs = s; best = x; }
          }
          tx = best;
        } else {
          const t = this.objs.slice().sort((a, b) => b.y - a.y)[0];
          if (t) { tx = t.x; if (Math.abs(t.x - p.x) < 18 && this.botT <= 0) { this._fire(); this.botT = 0.3; } }
        }
        goTo(Math.max(20, Math.min(W - 20, tx)));
        this._moveHBot(dt);
      } else if (g === "runner") {
        const o = this.objs.find((o) => o.bad && !o.passed && o.x > p.x && o.x - p.x < 70 + 40 * this.sf);
        if (o && p.onGround && Math.random() < 0.9) this._jump();
      } else if (g === "maze") { this._mazeBot();
      } else if (g === "memory") { this._memoryBot();
      } else if (g === "fly") { this._flyBot();
      } else if (g === "whack") {
        this.objs.forEach((o) => { if (!o.dead && !o.bad && o.up >= 1 && o.age > 0.35 && !o.tried) { o.tried = true; if (Math.random() < 0.85) this._whackAt(o.x, o.y - 8); } });
      } else if (g === "collect") {
        let tx = W / 2, ty = H / 2;
        const tgt = this.objs.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        if (tgt) { tx = tgt.x; ty = tgt.y; }
        let vx = tx - p.x, vy = ty - p.y; const d = Math.hypot(vx, vy) || 1; vx /= d; vy /= d;
        (this.enemies || []).forEach((e) => { const ex = p.x - e.x, ey = p.y - e.y, ed = Math.hypot(ex, ey) || 1; if (ed < 100) { vx += (ex / ed) * (100 - ed) / 40; vy += (ey / ed) * (100 - ed) / 40; } });
        this.botV = { x: vx, y: vy };
      }
    }
    _moveHBot(dt) { /* _moveH 가 ptr 로 처리함 */ }

    // ── 그리기 ──
    draw() {
      const ctx = this.ctx, sp = this.spec, p = this.p;
      ctx.save();
      if (this.shakeT > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
      drawBg(this);
      const g = sp.genre;
      if (g === "runner") {
        const st = BG_STYLE[sp.bg] || BG_STYLE.plain;
        ctx.fillStyle = sp.bg === "plain" && sp.bgColor ? shade(colorHex(sp.bgColor), -0.35) : st.ground;
        ctx.fillRect(0, this.ground, W, H - this.ground);
        ctx.fillStyle = "rgba(0,0,0,.12)";
        const off = (this.scroll || 0) % 40;
        for (let x = -off; x < W; x += 40) ctx.fillRect(x, this.ground + 10, 20, 4);
      }
      if (g === "maze") this._drawMaze(ctx);
      if (g === "memory") this._drawMemory(ctx);
      if (g === "whack") {
        this.holes.forEach((h, i) => {
          ctx.fillStyle = "rgba(60,35,20,.85)"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
          if (!this.autoplay && this._keysOk() && this.cursor === i && sp.control === "keys") { ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(h.x, h.y + 22, 52, 18, 0, 0, Math.PI * 2); ctx.stroke(); }
        });
        this.objs.forEach((o) => {
          const h = this.holes[o.hole];
          ctx.save(); ctx.beginPath(); ctx.rect(h.x - 60, h.y - 70, 120, 92); ctx.clip();
          drawEnt(ctx, o.ent, o.x, h.y + 22 - o.up * 40, this.isz * 1.25, o.dead ? 0.4 : 0);
          ctx.restore();
          ctx.fillStyle = "rgba(60,35,20,1)"; ctx.beginPath(); ctx.ellipse(h.x, h.y + 26, 46, 8, 0, 0, Math.PI); ctx.fill();
        });
      } else if (g !== "memory") {
        this.objs.forEach((o) => drawEnt(ctx, o.ent, o.x, o.y, this.isz, o.rot || 0));
      }
      if (g === "collect") (this.enemies || []).forEach((e) => drawEnt(ctx, e.ent, e.x, e.y, this.isz * 1.1, Math.sin(this.t * 4 + e.wob) * 0.12));
      this.shots.forEach((s) => { ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      // 주인공
      if (g !== "whack" && g !== "memory") {
        if (!(this.inv > 0 && Math.floor(this.t * 12) % 2 === 0)) {
          ctx.save();
          if (p.face < 0 && !(sp.player.pic || "").startsWith("shape:")) { ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.translate(-p.x, 0); }
          drawEnt(ctx, sp.player, p.x, p.y + (g === "runner" || g === "fly" || g === "maze" ? 0 : Math.sin(this.t * 6) * 1.5), p.size, g === "fly" ? Math.max(-0.5, Math.min(0.6, p.vy / 700)) * p.face : 0);
          ctx.restore();
        }
      } else if (g === "whack" && !this.autoplay && sp.control !== "keys" && this.ptr.active) {
        drawEnt(ctx, sp.player, this.ptr.x + 14, this.ptr.y - 14, 34, -0.4);
      }
      // 효과
      this.fx.forEach((f) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
        if (f.kind === "p") { ctx.fillStyle = f.c; ctx.fillRect(f.x - 2.5, f.y - 2.5, 5, 5); }
        else if (f.kind === "text") { ctx.fillStyle = f.c; ctx.font = `900 20px ${KFONT}`; ctx.textAlign = "center"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.strokeText(f.txt, f.x, f.y); ctx.fillText(f.txt, f.x, f.y); }
        else if (f.kind === "hammer") { drawEnt(ctx, sp.player, f.x + 10, f.y - 10, 40, -0.9 + (0.25 - f.life) * 4); }
        ctx.globalAlpha = 1;
      });
      if (this.flashT > 0) { ctx.fillStyle = `rgba(239,68,68,${this.flashT})`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
      this._hud();
      if (this.state === "ready") this._overlayReady();
      if (this.state === "win" || this.state === "lose") this._overlayEnd();
      if (this.hintT > 0 && this.hint) this._toast(this.hint);
      if (this.autoplay) { this._pill(W - 76, H - 26, 70, 20, "rgba(0,0,0,.45)"); ctx.fillStyle = "#fff"; ctx.font = `700 11px ${KFONT}`; ctx.textAlign = "center"; ctx.fillText("🤖 자동 시범", W - 41, H - 12); }
    }
    _pill(x, y, w, h, c) { const ctx = this.ctx; ctx.fillStyle = c; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h); ctx.fill(); }
    _hud() {
      const ctx = this.ctx, sp = this.spec;
      ctx.textBaseline = "middle";
      // 점수
      const scoreTxt = sp.genre === "memory" ? `🃏 ${Math.max(0, this.score)} / ${sp.pairs}` : sp.goal > 0 ? `⭐ ${Math.max(0, this.score)} / ${sp.goal}` : `⭐ ${Math.max(0, this.score)}`;
      this._pill(8, 8, 96 + (sp.goal > 0 || sp.genre === "memory" ? 28 : 0), 28, "rgba(255,255,255,.85)");
      ctx.fillStyle = "#1f2937"; ctx.font = `800 15px ${KFONT}`; ctx.textAlign = "left"; ctx.fillText(scoreTxt, 18, 23);
      let x = W - 8;
      if (sp.timeLimit > 0) {
        const left = Math.max(0, Math.ceil(sp.timeLimit - this.elapsed));
        this._pill(x - 70, 8, 70, 28, left <= 5 && this.state === "play" ? "rgba(254,202,202,.95)" : "rgba(255,255,255,.85)");
        ctx.fillStyle = "#1f2937"; ctx.textAlign = "center"; ctx.fillText(`⏱ ${left}`, x - 35, 23); x -= 78;
      }
      if (sp.lives > 0) {
        const n = Math.max(0, this.livesLeft);
        const txt = sp.lives <= 5 ? "❤️".repeat(n) + "🤍".repeat(Math.max(0, sp.lives - n)) : `❤️ × ${n}`;
        const w = sp.lives <= 5 ? 16 + sp.lives * 19 : 70;
        this._pill(x - w, 8, w, 28, "rgba(255,255,255,.85)");
        ctx.font = `14px ${EMOJI_FONT}`; ctx.textAlign = "center"; ctx.fillText(txt, x - w / 2, 23); x -= w + 8;
      }
      if (!sp.timeLimit && !sp.lives && !sp.goal && this.state === "play" && sp.genre !== "maze" && sp.genre !== "memory") {
        this._pill(8, H - 30, 168, 22, "rgba(0,0,0,.45)");
        ctx.fillStyle = "#fff"; ctx.font = `700 11px ${KFONT}`; ctx.textAlign = "left"; ctx.fillText("♾ 끝나는 규칙이 없는 게임이에요", 16, H - 19);
      }
      ctx.textBaseline = "alphabetic";
    }
    _wrap(text, x, y, maxW, lh) {
      const ctx = this.ctx; const words = String(text).split(" "); let line = "", yy = y;
      words.forEach((w) => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; } else line = t; });
      if (line) ctx.fillText(line, x, yy);
      return yy;
    }
    controlsText() {
      const sp = this.spec, g = sp.genre, c = sp.control;
      const K = c === "keys", P = c === "pointer";
      const mv = K ? "← → 방향키로 움직여요" : P ? "화면을 끌어서(마우스로) 움직여요" : "← → 방향키 또는 화면을 끌어서 움직여요";
      if (g === "catch" || g === "dodge") return mv;
      if (g === "shooter") return mv + " · " + (K ? "스페이스로 쏘기" : P ? "누르면 쏘기" : "스페이스나 화면 누르기로 쏘기");
      if (g === "runner") return K ? "스페이스·↑ 키로 점프" : P ? "화면을 눌러서 점프" : "스페이스·↑ 키 또는 화면을 눌러 점프";
      if (g === "whack") return K ? "방향키로 고르고 스페이스로 뿅!" : P ? "튀어나온 것을 눌러요" : "튀어나온 것을 누르거나, 방향키+스페이스";
      if (g === "maze") return K ? "방향키로 한 칸씩 움직여 출구로!" : P ? "가고 싶은 쪽 화면을 누르고 있어요" : "방향키 또는 가고 싶은 쪽 화면을 눌러요";
      if (g === "memory") return K ? "방향키로 고르고 스페이스로 뒤집어요" : P ? "카드를 눌러서 뒤집어요" : "카드를 누르거나, 방향키+스페이스로 뒤집어요";
      if (g === "fly") return K ? "스페이스·↑ 키를 누를 때마다 날아올라요" : P ? "화면을 누를 때마다 날아올라요" : "스페이스·↑ 키나 화면을 눌러 날아올라요";
      if (g === "collect") return K ? "방향키로 위아래·좌우 이동" : P ? "가고 싶은 곳을 누르고 있어요" : "방향키 또는 가고 싶은 곳을 눌러 이동";
      return "";
    }
    rulesText() {
      const sp = this.spec, R = window.LEX.ROLE_LABELS[sp.genre];
      const a = [];
      if (sp.goods.length && sp.genre !== "shooter") a.push(`${R.goods}: ${sp.goods.map((e) => V().pic(e)).join(" ")}`);
      if (sp.bads.length) a.push(`${R.bads}: ${sp.bads.map((e) => V().pic(e)).join(" ")}`);
      const r = [];
      if (sp.timeLimit) r.push(`⏱ ${sp.timeLimit}초`);
      if (sp.lives) r.push(`❤️ 목숨 ${sp.lives}`);
      if (sp.goal) r.push(`🎯 ${sp.goal}점이면 성공`);
      if (sp.genre === "maze") r.unshift("🚪 목표에 닿으면 성공");
      if (sp.genre === "memory") r.unshift(`🃏 ${sp.pairs}쌍을 다 찾으면 성공`);
      return { things: a.join("   "), rules: r.length ? r.join(" · ") : "♾ 끝나는 규칙 없음" };
    }
    _overlayReady() {
      const ctx = this.ctx, sp = this.spec;
      ctx.fillStyle = "rgba(15,23,42,.62)"; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = `900 26px ${KFONT}`; ctx.fillText(sp.title, W / 2, 92);
      ctx.font = `46px ${EMOJI_FONT}`;
      drawEnt(ctx, sp.player, W / 2, 140, 54, 0);
      const rt = this.rulesText();
      ctx.font = `700 15px ${KFONT}`; ctx.fillStyle = "#e0e7ff";
      this._wrap(rt.things, W / 2, 196, 420, 20);
      ctx.fillStyle = "#fde68a"; ctx.fillText(rt.rules, W / 2, 226);
      ctx.fillStyle = "#fff"; ctx.font = `600 13px ${KFONT}`; this._wrap("🎮 " + this.controlsText(), W / 2, 252, 430, 17);
      const pulse = 1 + Math.sin(this.t * 4) * 0.04;
      ctx.save(); ctx.translate(W / 2, 306); ctx.scale(pulse, pulse);
      this._pill(-96, -22, 192, 44, "#7c6cf0"); ctx.fillStyle = "#fff"; ctx.font = `900 18px ${KFONT}`; ctx.textBaseline = "middle"; ctx.fillText("▶ 눌러서 시작", 0, 1);
      ctx.restore(); ctx.textBaseline = "alphabetic";
    }
    _overlayEnd() {
      const ctx = this.ctx, sp = this.spec, win = this.state === "win";
      ctx.fillStyle = win ? "rgba(22,101,52,.55)" : "rgba(127,29,29,.55)"; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "#fff";
      ctx.font = `900 34px ${KFONT}`; ctx.fillText(win ? sp.winText : sp.loseText, W / 2, 150);
      ctx.font = `800 20px ${KFONT}`; ctx.fillText(`점수 ${Math.max(0, this.score)}점`, W / 2, 192);
      if (!this.autoplay && this.endT > 0.6) { ctx.font = `700 15px ${KFONT}`; ctx.fillStyle = "#fef3c7"; ctx.fillText("화면을 누르면 다시 시작해요", W / 2, 240); }
    }
    _toast(s) {
      const ctx = this.ctx; ctx.font = `700 13px ${KFONT}`;
      const w = Math.min(W - 20, ctx.measureText(s).width + 28);
      this._pill((W - w) / 2, H - 62, w, 30, "rgba(30,27,75,.88)");
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, W / 2, H - 47, W - 30); ctx.textBaseline = "alphabetic";
    }
  }
  VibeGame.all = new Set();
  VibeGame.active = null;
  VibeGame.W = W; VibeGame.H = H;

  // 키보드 → 마지막으로 만진 게임에 전달
  const KEYMAP = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down", Space: "action", Enter: "action" };
  function onKey(e, down) {
    const g = VibeGame.active;
    if (!g || g.autoplay || !g.running) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (e.repeat && down) return;
    if ((g.spec.genre === "runner" || g.spec.genre === "fly") && k === "up" && down) { g.press("action", true); g.press("action", false); return; }
    g.press(k, down);
  }
  document.addEventListener("keydown", (e) => onKey(e, true));
  document.addEventListener("keyup", (e) => onKey(e, false));
  window.addEventListener("blur", () => { VibeGame.all.forEach((g) => Object.keys(g.keys).forEach((k) => (g.keys[k] = false))); });

  window.VibeGame = VibeGame;
  window.VibeGame.isDarkBg = isDarkBg;
})();

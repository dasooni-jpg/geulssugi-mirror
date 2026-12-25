const KINDS = ['page', 'close', 'tabs', 'dims', 'dark', 'note'];
// 시험용 가짜 문제집 사진 (정답을 알고 있어 자동으로 채점할 수 있음)
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return ((s >>> 8) & 0xffffff) / 0x1000000; }; }
function sameNet(a, b) { // 배율만 다른 것은 같은 것으로 봄
  if (!a || !b) return false; // 다른 입체로 읽음
  a = NetCore.normalize(a); b = NetCore.normalize(b); if (a.length !== b.length) return false;
  const k = NetCore.extent(a).w / NetCore.extent(b).w;
  return a.every((f, i) => ['x', 'y', 'w', 'h'].every((q) => Math.abs(f[q] - b[i][q] * k) < 0.01 * k + 1e-6));
}
function makePhoto(style, seed, solid) {
  const R = rng(seed * 7919 + style.length * 104729); for (let i = 0; i < 5; i++) R();
  const W = 1400, H = 1050, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#222'; g.font = '30px sans-serif'; g.fillText('활동 3  직육면체의 전개도를 모두 찾아 기호를 써 보세요.', 90, 90);
  const nets = [], count = 1 + Math.floor(R() * 3), slot = (W - 160) / count;
  for (let k = 0; k < count; k++) {
    if (solid) { nets.push(drawSolid(g, R, 80 + slot * k, 200, slot, 640, 80, { ink: style === 'pencil' ? '#55565c' : '#1b1b1b', lw: style === 'pencil' ? 3.4 : 2.6, dash: style === 'solid' || style === 'pencil' ? [] : [9, 7], col: style === 'fill' ? '#ffe2b8' : null, wob: style === 'pencil' ? 3 : 0, max: 95 }, solid)); continue; }
    const dim = [0, 0, 0].map(() => 1 + Math.floor(R() * 4)), cube = R() < 0.25, d = cube ? [1, 1, 1] : dim;
    const faces = R() < 0.6 ? NetCore.randomNet(...d, R) : NetCore.randomWrong(...(cube ? [2, 2, 2] : d), R);
    const e = NetCore.extent(faces), u = Math.min((slot - 90) / e.w, 620 / e.h, cube ? 95 : 70), ox = 80 + slot * k + (slot - e.w * u) / 2, oy = 200 + (640 - e.h * u) / 2;
    g.fillStyle = '#222'; g.font = '28px sans-serif'; g.fillText('가나다'[k], 80 + slot * k + 4, 165);
    if (style === 'grid') { g.strokeStyle = '#c4d3df'; g.lineWidth = 1.5; const m = 1; for (let x = -m; x <= e.w + m; x++) line(ox + x * u, oy - m * u, ox + x * u, oy + (e.h + m) * u); for (let y = -m; y <= e.h + m; y++) line(ox - m * u, oy + y * u, ox + (e.w + m) * u, oy + y * u); }
    if (style === 'fill') { g.fillStyle = ['#ffe2b8', '#d5ecff', '#e3f3cf'][k]; faces.forEach((f) => g.fillRect(ox + f.x * u, oy + f.y * u, f.w * u, f.h * u)); }
    // 변을 칸 단위로 나눠, 두 면이 함께 쓰면 접는 선(점선)
    const cnt = new Map(); faces.forEach((f) => { for (let i = 0; i < f.w; i++) for (const y of [f.y, f.y + f.h]) add(`h${f.x + i},${y}`); for (let i = 0; i < f.h; i++) for (const x of [f.x, f.x + f.w]) add(`v${x},${f.y + i}`); });
    function add(q) { cnt.set(q, (cnt.get(q) || 0) + 1); }
    g.strokeStyle = style === 'pencil' ? '#55565c' : style === 'fill' ? '#2d5f9e' : '#1b1b1b'; g.lineWidth = style === 'pencil' ? 3.4 : 2.6; g.lineCap = 'butt';
    for (const [q, n] of cnt) {
      const [x, y] = q.slice(1).split(',').map(Number), hz = q[0] === 'h', x1 = ox + x * u, y1 = oy + y * u, x2 = x1 + (hz ? u : 0), y2 = y1 + (hz ? 0 : u);
      g.setLineDash(n > 1 && style !== 'solid' && style !== 'pencil' ? [9, 7] : []);
      if (style === 'pencil') { const j = () => (R() - 0.5) * 4; line(x1 + j(), y1 + j(), x2 + j(), y2 + j()); } else line(x1, y1, x2, y2);
    }
    g.setLineDash([]);
    if (R() < 0.6) { g.fillStyle = '#333'; g.font = '22px sans-serif'; faces.forEach((f, i) => g.fillText('ㄱㄴㄷㄹㅁㅂ'[i], ox + (f.x + f.w / 2) * u - 10, oy + (f.y + f.h / 2) * u + 8)); }
    if (R() < 0.5) { g.fillStyle = '#333'; g.font = '20px sans-serif'; g.fillText('4 cm', ox + e.w * u * 0.3, oy - 14); }
    nets.push({ faces, pts: faces.flatMap((f) => NetCore.corners(f).map(([x, y]) => [ox + x * u, oy + y * u])) });
  }
  function line(a, b, x, y) { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); }
  // 비스듬히 찍은 것처럼 원근 변환 + 그림자 + 흐림 + 잡티
  const an = (R() - 0.5) * 0.3, kx = (R() - 0.5) * 0.24, ky = (R() - 0.5) * 0.24, sc = 0.86, s = g.getImageData(0, 0, W, H).data, img = new ImageData(W, H), D = img.data;
  const fwd = (x, y) => { let u = (x - W / 2) / 700, v = (y - H / 2) / 700; const p = u * Math.cos(an) - v * Math.sin(an), q = u * Math.sin(an) + v * Math.cos(an), z = 1 + kx * p + ky * q; return [W / 2 + p / z * 700 * sc, H / 2 + q / z * 700 * sc]; };
  const bx = R(), by = R(), dim = 60 + R() * 60;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let p = (x - W / 2) / 700 / sc, q = (y - H / 2) / 700 / sc; const z = 1 / (1 - kx * p - ky * q); p *= z; q *= z;
    const u = p * Math.cos(an) + q * Math.sin(an), v = -p * Math.sin(an) + q * Math.cos(an), X = u * 700 + W / 2, Y = v * 700 + H / 2, o = (y * W + x) * 4;
    const sh = 1 - dim / 255 * (bx * x / W + by * y / H) / 1.3, ns = (R() - 0.5) * 14;
    for (let c = 0; c < 3; c++) {
      let val = 105 - c * 12; // 책상
      if (X >= 0 && Y >= 0 && X < W - 1 && Y < H - 1) { const a = X | 0, b = Y | 0, f = X - a, t = Y - b, i = (b * W + a) * 4 + c; val = (s[i] * (1 - f) + s[i + 4] * f) * (1 - t) + (s[i + W * 4] * (1 - f) + s[i + W * 4 + 4] * f) * t; }
      D[o + c] = val * sh + ns;
    }
    D[o + 3] = 255;
  }
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const g2 = c2.getContext('2d'); g2.putImageData(img, 0, 0);
  const c3 = document.createElement('canvas'); c3.width = W; c3.height = H; const g3 = c3.getContext('2d', { willReadFrequently: true }); g3.filter = 'blur(0.9px)'; g3.drawImage(c2, 0, 0);
  for (const n of nets) { const P = n.pts.map(([x, y]) => fwd(x, y)), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), t = Math.min(...ys), d = Math.max(...ys); n.cx = (a + b) / 2; n.cy = (t + d) / 2; n.area = { x: a - 22, y: t - 18, w: b - a + 40, h: d - t + 38 }; }
  return { img: g3.getImageData(0, 0, W, H), canvas: c3, nets };
}
function drawResult(style, seed) {
  const s = (KINDS.includes(style) ? makeReal : makePhoto)(style, seed), g = s.canvas.getContext('2d'); g.lineWidth = 4;
  for (const r of NetScan.findAll(NetScan.prepare(s.img))) { g.strokeStyle = 'rgba(230,60,30,.8)'; r.quads.forEach((q) => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }); g.fillStyle = 'red'; g.font = '24px sans-serif'; g.fillText(r.n + '면 ' + r.score.toFixed(2), r.box.x, r.box.y - 6); }
  return s.canvas.toDataURL('image/png');
}

// 각기둥·원기둥·각뿔·원뿔 전개도 하나를 문제집처럼 그림
function drawSolid(g, R, X0, Y0, sw, sh, m, o, shape) { // shape: 'horn' 이면 각뿔·원뿔
  const N = NetSolid, ok = R() < 0.6, net = shape === 'horn' ? (R() < 0.35 ? N.randomCone(R, ok) : N.randomPyr(R, ok)) : R() < 0.35 ? N.randomCyl(R, ok) : (() => { for (;;) { const q = N.randomPrism(R, ok); if (q.links.filter((l) => l[2] === Math.PI / 2).length === 2) return q; } })(), e = N.extent(net), u = Math.min((sw - m) / e.w, (sh - m) / e.h, o.max), ox = X0 + (sw - e.w * u) / 2, oy = Y0 + (sh - e.h * u) / 2, P = (p) => [ox + p[0] * u, oy + p[1] * u], w = () => (R() - 0.5) * 2 * o.wob, chk = N.check(net);
  const line = (a, b) => { g.beginPath(); g.moveTo(a[0] + w(), a[1] + w()); g.lineTo(b[0] + w(), b[1] + w()); g.stroke(); };
  net.faces.forEach((f) => { const pts = N.out(f).map(P); if (o.col) { g.fillStyle = o.col; g.beginPath(); pts.forEach((p) => g.lineTo(...p)); g.fill(); } });
  g.strokeStyle = o.ink; g.lineWidth = o.lw; const fold = (a, b) => chk.folds.some((q) => (N.len(a, q) + N.len(b, q.slice(2)) < 0.03) || (N.len(b, q) + N.len(a, q.slice(2)) < 0.03));
  net.faces.forEach((f) => { if (f.c) { const [x, y] = P(f.c); g.beginPath(); g.arc(x, y, f.rad * u, 0, 7); g.stroke(); } else if (f.arc) { g.beginPath(); f.p.map(P).forEach((p) => g.lineTo(...p)); g.closePath(); g.stroke(); } else f.p.forEach((_, k) => { const [a, b] = N.edge(f.p, k); if (!fold(a, b)) line(P(a), P(b)); }); });
  g.setLineDash(o.dash); for (const q of chk.folds) line(P(q), P(q.slice(2))); g.setLineDash([]);
  if (R() < 0.5) { g.fillStyle = '#333'; g.font = '22px sans-serif'; net.faces.forEach((f, i) => { const [x, y] = P(N.center(f)); g.fillText('가나다라마바사아자차'[i], x - 11, y + 8); }); }
  if (o.dims) { g.fillStyle = '#333'; g.font = '20px sans-serif'; const s = net.faces[0].p, [x, y] = P(s[s.length > 3 ? 3 : 0]); g.fillText('7 cm', x - 60, y - 30); }
  return { solid: net, pts: net.faces.flatMap((f) => N.out(f).map(P)) };
}
// 읽은 것이 맞는지: 입체 종류, 옆면 수, 되는지, 안 되는 까닭, 길이 비율(12% 안)
function sameSolid(a, b) {
  if (!a || a.kind !== b.kind || a.faces.length !== b.faces.length) return false; const w = (q) => (q.why ? q.why[0].type : ''); if (w(a) !== w(b)) return false;
  const ex = (q) => { const e = NetSolid.extent(q), l = [e.w, e.h].sort((x, y) => x - y); return l[1] / l[0]; }; return Math.abs(ex(a) / ex(b) - 1) < 0.12;
}

/*
 * 더 어려운 사진: 진짜 문제집 한 귀퉁이를 휴대폰으로 찍은 것처럼 만듦
 *  - 휜 종이, 손 그림자, 어두운 방, 누런 조명, JPEG 뭉개짐, 뒷면 비침
 *  - 옆에 붙은 글·표·보기 상자, 치수선(양쪽 화살표·둥근 점선)과 'cm' 글씨, 풀칠하는 날개, 면 안의 무늬·연필로 쓴 답
 *  kind: page(여러 문제가 있는 쪽) · close(하나만 크게) · tabs(풀칠 날개) · dims(치수선) · dark(어두운 방) · note(공책에 연필로 그림)
 */
function makeReal(kind, seed, solid) {
  const R = rng(seed * 6101 + kind.length * 7907 + kind.charCodeAt(0) * 31); for (let i = 0; i < 6; i++) R(); const pick = (l) => l[Math.floor(R() * l.length)], W = 1500, H = 1125, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = pick(['#fdfcf8', '#fbf8ee', '#f7f9fb']); g.fillRect(0, 0, W, H);
  const line = (a, b, x, y) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); }, text = (s, x, y, z = 26, col = '#2a2a2a') => { g.fillStyle = col; g.font = `${z}px sans-serif`; g.fillText(s, x, y); };
  if (R() < 0.6) { g.save(); g.scale(-1, 1); g.globalAlpha = 0.07; for (let i = 0; i < 14; i++) text('뒷면에 인쇄된 글이 비쳐 보임 전개도를 접었을 때', -W + 60 + R() * 200, 120 + i * 70, 30); g.restore(); }
  if (kind === 'note') { g.strokeStyle = '#c9d8e6'; g.lineWidth = 1.6; for (let x = 20; x < W; x += 46) line(x, 0, x, H); for (let y = 14; y < H; y += 46) line(0, y, W, y); }
  else if (kind !== 'close') { text('4', 60, 78, 44, '#e4572e'); text('다음 전개도를 접어서 만든 직육면체를 보고 물음에 답하세요.', 110, 74, 30); text('전개도가 바르면 ○표, 바르지 않으면 ×표 하고 그 까닭을 써 보세요.', 110, 116, 26);
    g.strokeStyle = '#8b8b8b'; g.lineWidth = 2; if (R() < 0.6) { g.strokeRect(70, H - 150, W - 140, 90); text('까닭', 92, H - 96, 26); } g.lineWidth = 1.4; for (let i = 0; i < 2; i++) line(110, H - 40 + i * 22, W - 120, H - 40 + i * 22); }
  const nets = [], count = kind === 'page' ? 2 + Math.floor(R() * 3) : kind === 'dims' || kind === 'tabs' ? 1 + Math.floor(R() * 2) : 1, two = count === 4, cols = two ? 2 : count, sw = (W - 140) / cols, sh = two ? 400 : 780;
  for (let k = 0; k < count; k++) {
    if (solid) { nets.push(drawSolid(g, R, 70 + sw * (k % cols), 150 + sh * Math.floor(k / cols), sw, sh, kind === 'close' ? 40 : 120, { ink: kind === 'note' ? '#5a5b62' : pick(['#1d1d1d', '#1d1d1d', '#2b5da8', '#5b4a3a']), lw: kind === 'note' ? 3.6 : 1.8 + R() * 2, dash: kind === 'note' ? [] : pick([[9, 6], [6, 5], [12, 7], [4, 4], []]), col: pick([null, null, '#ffe9c9', '#dcefff']), wob: kind === 'note' ? 3 : 0, max: kind === 'close' ? 300 : 90, dims: kind === 'dims' }, solid)); continue; }
    const cube = R() < 0.25, d = cube ? [2, 2, 2] : [1, 2, 3].map(() => 1 + Math.floor(R() * 5)), faces = R() < 0.6 ? NetCore.randomNet(...d, R) : NetCore.randomWrong(...d, R), e = NetCore.extent(faces), m = kind === 'close' ? 30 : 110;
    const X0 = 70 + sw * (k % cols), Y0 = 150 + sh * Math.floor(k / cols), u = kind === 'note' ? 46 * Math.max(1, Math.floor(Math.min(sw / e.w, sh / e.h) / 46 * 0.8)) : Math.min((sw - m) / e.w, (sh - m) / e.h, kind === 'close' ? 300 : 90) * (kind === 'close' ? 1 : 0.8 + R() * 0.2);
    let ox = X0 + (sw - e.w * u) / 2, oy = Y0 + (sh - e.h * u) / 2; if (kind === 'note') { ox = 20 + Math.round((ox - 20) / 46) * 46; oy = 14 + Math.round((oy - 14) / 46) * 46; }
    if (count > 1) { g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.arc(X0 + 24, Y0 + 26, 15, 0, 7); g.stroke(); text(String(k + 1), X0 + 17, Y0 + 34, 22); if (R() < 0.5) text('(        )', X0 + sw / 2 - 40, Y0 + sh - 8, 26); }
    const col = pick([null, null, '#ffe9c9', '#dcefff', '#e6f5d8', '#fde0e4']), ink = kind === 'note' ? '#5a5b62' : pick(['#1d1d1d', '#1d1d1d', '#2b5da8', '#5b4a3a', '#c0392b']), lw = kind === 'note' ? 3.6 : 1.8 + R() * 2, uni = new Map(), add = (q) => uni.set(q, (uni.get(q) || 0) + 1);
    if (col) { g.fillStyle = col; const some = R() < 0.4; faces.forEach((f, i) => { if (!some || i % 2) g.fillRect(ox + f.x * u, oy + f.y * u, f.w * u, f.h * u); }); }
    if (kind !== 'note' && R() < 0.3) { g.strokeStyle = '#cfd9e2'; g.lineWidth = 1.2; for (const f of faces) { for (let i = 1; i < f.w; i++) line(ox + (f.x + i) * u, oy + f.y * u, ox + (f.x + i) * u, oy + (f.y + f.h) * u); for (let i = 1; i < f.h; i++) line(ox + f.x * u, oy + (f.y + i) * u, ox + (f.x + f.w) * u, oy + (f.y + i) * u); } }
    faces.forEach((f) => { for (let i = 0; i < f.w; i++) for (const y of [f.y, f.y + f.h]) add(`h${f.x + i},${y}`); for (let i = 0; i < f.h; i++) for (const x of [f.x, f.x + f.w]) add(`v${x},${f.y + i}`); });
    const dash = R() < 0.85 ? pick([[9, 6], [6, 5], [12, 7], [4, 4]]) : []; g.strokeStyle = ink; const wob = () => (kind === 'note' ? (R() - 0.5) * 5 : 0);
    // 한 변을 이어서 그림 (점선 무늬가 칸마다 끊기지 않게)
    for (const hz of [true, false]) { const L = new Map(); for (const [q, n] of uni) if ((q[0] === 'h') === hz) { const [x, y] = q.slice(1).split(',').map(Number), key = (hz ? y : x) + (n > 1 ? 'f' : 'c'); (L.get(key) || L.set(key, []).get(key)).push(hz ? x : y); }
      for (const [key, l] of L) { l.sort((a, b) => a - b); const p = parseFloat(key), fold = key.endsWith('f'); let s = l[0]; for (let i = 1; i <= l.length; i++) if (l[i] !== l[i - 1] + 1) { const a = s, z = l[i - 1] + 1; s = l[i]; g.setLineDash(fold && kind !== 'note' ? dash : []); g.lineWidth = fold ? lw * 0.8 : lw; hz ? line(ox + a * u + wob(), oy + p * u + wob(), ox + z * u + wob(), oy + p * u + wob()) : line(ox + p * u + wob(), oy + a * u + wob(), ox + p * u + wob(), oy + z * u + wob()); } } }
    g.setLineDash([]);
    if (kind === 'tabs') for (const [q, n] of uni) if (n === 1 && R() < 0.35) { // 풀칠하는 날개(사다리꼴)
      const [x, y] = q.slice(1).split(',').map(Number), hz = q[0] === 'h', up = hz ? !faces.some((f) => x >= f.x && x < f.x + f.w && y - 0.5 > f.y && y - 0.5 < f.y + f.h) : !faces.some((f) => y >= f.y && y < f.y + f.h && x - 0.5 > f.x && x - 0.5 < f.x + f.w), t = (up ? -1 : 1) * 15, i = 10; g.lineWidth = lw * 0.8; g.beginPath();
      if (hz) { g.moveTo(ox + x * u, oy + y * u); g.lineTo(ox + x * u + i, oy + y * u + t); g.lineTo(ox + (x + 1) * u - i, oy + y * u + t); g.lineTo(ox + (x + 1) * u, oy + y * u); } else { g.moveTo(ox + x * u, oy + y * u); g.lineTo(ox + x * u + t, oy + y * u + i); g.lineTo(ox + x * u + t, oy + (y + 1) * u - i); g.lineTo(ox + x * u, oy + (y + 1) * u); } g.stroke(); }
    if (kind === 'dims' || (kind === 'page' && R() < 0.4)) for (const f of [faces[0], faces[Math.floor(R() * faces.length)]]) { // 치수: 둥근 점선 또는 양쪽 화살표
      const y = oy + f.y * u, x = ox + f.x * u, w = f.w * u, h = f.h * u; g.strokeStyle = '#666'; g.lineWidth = 1.4;
      if (R() < 0.5) { g.setLineDash([5, 4]); g.beginPath(); g.ellipse(x + w / 2, y, w / 2, 18, 0, Math.PI, 2 * Math.PI); g.stroke(); g.setLineDash([]); text(`${f.w * 2} cm`, x + w / 2 - 26, y - 22, 20); }
      else { line(x - 14, y, x - 14, y + h); for (const [a, s] of [[y, 1], [y + h, -1]]) { line(x - 14, a, x - 19, a + 8 * s); line(x - 14, a, x - 9, a + 8 * s); } text(`${f.h * 2} cm`, x - 84, y + h / 2 + 7, 20); } }
    const mark = pick(['', 'ㄱㄴㄷㄹㅁㅂ', '가나다라마바', '①②③④⑤⑥', 'pencil']); if (mark) faces.forEach((f, i) => { const x = ox + (f.x + f.w / 2) * u, y = oy + (f.y + f.h / 2) * u; if (mark !== 'pencil') text(mark[i], x - 13, y + 9, Math.min(28, u * 0.5)); else if (i < 3) { g.strokeStyle = '#77787e'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 7; a++) g.lineTo(x + Math.cos(a) * u * 0.22 + (R() - 0.5) * 6, y + Math.sin(a) * u * 0.22 + (R() - 0.5) * 6); g.stroke(); } });
    if (R() < 0.3) faces.slice(0, 2).forEach((f) => { g.fillStyle = '#222'; for (const [a, b, s] of [[f.x, f.y, 'ㄱ'], [f.x + f.w, f.y + f.h, 'ㅅ']]) text(s, ox + a * u + (s === 'ㄱ' ? -20 : 5), oy + b * u + (s === 'ㄱ' ? -5 : 20), 19); });
    nets.push({ faces, pts: faces.flatMap((f) => NetCore.corners(f).map(([x, y]) => [ox + x * u, oy + y * u])) });
  }
  // 찍기: 기울기·원근 + 종이 휨 + 조명 + 손 그림자 + 흐림 + 잡티 + JPEG
  const z0 = kind === 'close' ? 0.97 : 0.9, an = (R() - 0.5) * 0.34, kx = (R() - 0.5) * 0.26, ky = (R() - 0.5) * 0.3, bend = (R() - 0.5) * (kind === 'close' ? 0.03 : 0.045), s = g.getImageData(0, 0, W, H).data, img = new ImageData(W, H), D = img.data, Z = 750;
  const warp = (u, v) => v + bend * (u * u - 0.3), fwd = (x, y) => { let u = (x - W / 2) / Z, v = warp(u, (y - H / 2) / Z); const p = u * Math.cos(an) - v * Math.sin(an), q = u * Math.sin(an) + v * Math.cos(an), w = 1 + kx * p + ky * q; return [W / 2 + p / w * Z * z0, H / 2 + q / w * Z * z0]; };
  const dim = kind === 'dark' ? 0.42 : 0.72 + R() * 0.25, warm = R() * 0.22, sx = R() * W, sy = R() * H, sr = 220 + R() * 300, sd = 0.25 + R() * 0.3, nz = kind === 'dark' ? 26 : 9;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let p = (x - W / 2) / Z / z0, q = (y - H / 2) / Z / z0; const w = 1 / (1 - kx * p - ky * q); p *= w; q *= w; const u = p * Math.cos(an) + q * Math.sin(an), v0 = -p * Math.sin(an) + q * Math.cos(an), v = v0 - bend * (u * u - 0.3), X = u * Z + W / 2, Y = v * Z + H / 2, o = (y * W + x) * 4;
    const hand = 1 - sd / (1 + Math.exp((Math.hypot(x - sx, (y - sy) * 0.7) - sr) / 26)), li = dim * hand * (1 - 0.25 * Math.abs(u)), ns = (R() - 0.5) * nz;
    for (let k = 0; k < 3; k++) { let val = 120 - k * 18; if (X >= 0 && Y >= 0 && X < W - 1 && Y < H - 1) { const a = X | 0, b = Y | 0, f = X - a, t = Y - b, i = (b * W + a) * 4 + k; val = (s[i] * (1 - f) + s[i + 4] * f) * (1 - t) + (s[i + W * 4] * (1 - f) + s[i + W * 4 + 4] * f) * t; } D[o + k] = val * li * (1 - warm * k / 2) + ns; } D[o + 3] = 255;
  }
  const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; c2.getContext('2d').putImageData(img, 0, 0);
  const sc = 1300 / W, c3 = document.createElement('canvas'); c3.width = W * sc; c3.height = H * sc; const g3 = c3.getContext('2d', { willReadFrequently: true }); g3.filter = `blur(${0.6 + R() * 0.9}px)`; g3.drawImage(c2, 0, 0, c3.width, c3.height);
  for (const n of nets) { const P = n.pts.map(([x, y]) => fwd(x, y).map((v) => v * sc)), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), a = Math.min(...xs), b = Math.max(...xs), t = Math.min(...ys), d = Math.max(...ys); n.cx = (a + b) / 2; n.cy = (t + d) / 2; n.area = { x: a - 20, y: t - 18, w: b - a + 40, h: d - t + 36 }; }
  return { img: g3.getImageData(0, 0, c3.width, c3.height), canvas: c3, nets };
}

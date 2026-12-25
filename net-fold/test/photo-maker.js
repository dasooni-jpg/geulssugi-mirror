// 시험용 가짜 문제집 사진 (정답을 알고 있어 자동으로 채점할 수 있음)
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return ((s >>> 8) & 0xffffff) / 0x1000000; }; }
function sameNet(a, b) { // 배율만 다른 것은 같은 것으로 봄
  a = NetCore.normalize(a); b = NetCore.normalize(b); if (a.length !== b.length) return false;
  const k = NetCore.extent(a).w / NetCore.extent(b).w;
  return a.every((f, i) => ['x', 'y', 'w', 'h'].every((q) => Math.abs(f[q] - b[i][q] * k) < 0.01 * k + 1e-6));
}
function makePhoto(style, seed) {
  const R = rng(seed * 7919 + style.length * 104729); for (let i = 0; i < 5; i++) R();
  const W = 1400, H = 1050, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#222'; g.font = '30px sans-serif'; g.fillText('활동 3  직육면체의 전개도를 모두 찾아 기호를 써 보세요.', 90, 90);
  const nets = [], count = 1 + Math.floor(R() * 3), slot = (W - 160) / count;
  for (let k = 0; k < count; k++) {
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
  const s = makePhoto(style, seed), g = s.canvas.getContext('2d'); g.lineWidth = 4;
  for (const r of NetScan.findAll(NetScan.prepare(s.img))) { g.strokeStyle = 'rgba(230,60,30,.8)'; r.quads.forEach((q) => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); }); g.fillStyle = 'red'; g.font = '24px sans-serif'; g.fillText(r.n + '면 ' + r.score.toFixed(2), r.box.x, r.box.y - 6); }
  return s.canvas.toDataURL('image/png');
}

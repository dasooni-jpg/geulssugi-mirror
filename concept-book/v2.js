/* 6-2 2단원 소수의 나눗셈 */
{
const wide = 50;   // 자리 하나의 폭
const point = (x, y, f = INK, r = 6) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}"/>`;
// '7.35' → 숫자만 '735' 와 소수점 앞자리 수 1
const cut = (v) => { const [i, f = ''] = v.split('.'); return { d: i + f, at: i.length }; };
unit({
sem: 2, n: 2, t: '소수의 나눗셈', sub: '소수점을 함께 옮기면 자연수처럼',
pal: { a: '#d13a5e', at: '#b52a4c', b: '#1f5fae', al: '#fbdfe6', bl: '#dfeaf8', deep: '#1f62b5', on: '#fff' },
art: () => { let o = ''; const v = [['0', '#8fc0f4'], ['7', '#ffd84d'], ['5', '#ff9db2']]; for (let i = 0; i < 3; i++) o += `<text x="${[50, 128, 178][i]}" y="${[222, 238, 262][i]}" font-size="${[120, 96, 72][i]}" font-weight="850" text-anchor="middle" fill="${v[i][1]}">${v[i][0]}</text>`;
  o += `<circle cx="93" cy="219" r="11" fill="#fff"/><path d="M93 236q16 34 44 32" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 5"/><circle cx="153" cy="262" r="8" fill="#fff"/>`;
  for (let i = 0; i < 22; i++) o += `<path d="M${i * 10} 297v-${i % 10 === 5 ? 20 : i % 5 ? 9 : 14}" stroke="#8fc0f4" stroke-width="2"/>`; return o; },
motions: [
{
  title: '0.1이 몇 개인지 세기', sub: '소수를 자연수의 나눗셈으로', steps: 4, base: { q: '3.6 ÷ 0.4' },
  set: [{ k: 'q', name: '나눗셈 식', unit: '', list: ['1.5 ÷ 0.3', '2.4 ÷ 0.6', '3.6 ÷ 0.4', '3.5 ÷ 0.7', '4.8 ÷ 0.8'] }],
  say: (p) => { const [x, y] = p.q.split(' ÷ '), A = Math.round(x * 10), B = Math.round(y * 10); return [`${x}만큼의 띠가 있습니다. 한 줄의 길이가 1입니다.`, `0.1씩 자르면 0.1이 ${A}개입니다.`, `${eun(y)} 0.1이 ${B}개이므로 ${B}개씩 묶습니다.`, `${A / B}묶음이 되므로 몫은 ${A / B}입니다.`]; },
  ask: ['몫에 소수점을 찍지 않는 까닭은 무엇일까요?', '1.68 ÷ 0.24라면 무엇이 몇 개인지 세면 될까요?', '36 ÷ 4와 몫이 같은 소수의 나눗셈을 더 말해 볼까요?'],
  draw(s, p) {
    const [x, y] = p.q.split(' ÷ '), A = Math.round(x * 10), B = Math.round(y * 10), n = Math.ceil(A / 10), c = 40, x0 = 30, h = 46, gap = Math.min(76, 400 / n), y0 = 225 - (n * gap - (gap - h)) / 2, t = k(s, 1, 1.7), g = k(s, 2, 2.8); let o = '';
    for (let r = 0; r < n; r++) o += R(x0, y0 + r * gap, 10 * c, h, '#fff', { s: RULE, sw: 2, d: '6 5' });
    for (let i = 0; i < A; i++) { const m = Math.floor(i / B), f = g * (A / B) > m + .3; o += R(x0 + i % 10 * c, y0 + Math.floor(i / 10) * gap, c, h, f ? (m % 2 ? BASE : CMP) : CMP_L); }
    for (let r = 0; r < n; r++) { const m = Math.min(10, A - r * 10); for (let j = 1; j < m; j++) o += L(x0 + j * c, y0 + r * gap, x0 + j * c, y0 + r * gap + h * t, g > .02 ? '#fff' : CMP, 2); o += R(x0, y0 + r * gap, m * c, h, 'none', { s: INK, sw: 3 }); }
    for (let m = 0; m < A / B; m++) { const i = m * B; o += G(clamp(g * (A / B) - m), T(x0 + (i % 10 + .5) * c, y0 + Math.floor(i / 10) * gap + h / 2 + 8, m + 1, { z: 23, f: '#fff', w: 800 })); }
    const X = 474, line = (i, a, b) => G(k(s, i, i + .5), T(X, 84 + (i - 1) * 96, a, { a: 'start', z: 34, w: 700, f: SUB }), T(776, 84 + (i - 1) * 96, b, { a: 'end', z: 34, w: 800 }), L(X, 110 + (i - 1) * 96, 776, 110 + (i - 1) * 96, RULE));
    o += line(1, x, `0.1이 ${A}개`) + line(2, y, `0.1이 ${B}개`);
    return o + G(k(s, 3, 3.5), T(X, 288, p.q, { a: 'start', z: 32, f: SUB }), T(X, 342, `= ${A} ÷ ${B}`, { a: 'start', z: 38, w: 700 }), T(X, 408, `= ${A / B}`, { a: 'start', z: 58, w: 800, f: CMP }));
  },
},
{
  title: '소수점을 똑같이 옮기기', sub: '10배, 100배 해도 몫은 그대로', steps: 4, base: { q: '7.35 ÷ 2.1' },
  set: [{ k: 'q', name: '나눗셈 식', unit: '', list: ['1.96 ÷ 0.7', '2.52 ÷ 0.6', '3.64 ÷ 1.4', '4.32 ÷ 1.8', '7.35 ÷ 2.1'] }],
  say: (p) => { const [x, y] = p.q.split(' ÷ '); return ['나누는 수가 소수이면 바로 나누기 어렵습니다.', `두 수를 똑같이 10배 하면 ${num(x * 10)} ÷ ${num(y * 10)}입니다. 이제 나누는 수가 자연수입니다.`, `똑같이 100배 하면 ${num(x * 100)} ÷ ${num(y * 100)}입니다.`, `두 수에 같은 수를 곱했으므로 몫은 모두 ${num(x / y)}입니다.`]; },
  ask: ['한쪽만 옮기면 몫은 어떻게 될까요?', '둘 가운데 어느 식으로 계산하는 것이 편할까요?', '소수점은 어디까지 옮기면 될까요?'],
  draw(s, p) {
    const [x, y] = p.q.split(' ÷ ').map(cut), qv = num(p.q.split(' ÷ ')[0] / p.q.split(' ÷ ')[1]), ys = [88, 222, 356], w = 50; let o = '';
    // 숫자는 제자리에 두고 소수점만 k 자리 오른쪽으로
    const put = (v, x0, yy, step, t, f) => { let g = ''; const n = Math.max(v.d.length, v.at + step), first = [...v.d].findIndex((c, i) => c !== '0' || i >= v.at + step - 1);
      for (let i = 0; i < n; i++) if (i >= first) { const add = i >= v.d.length; g += G(add ? k(t, .6, 1) : 1, T(x0 + i * w, yy, add ? '0' : v.d[i], { z: 54, w: 800, f: add ? CMP : INK })); }
      const a = x0 + (v.at - .5) * w, b = x0 + (v.at + step - .5) * w, e = ease(t);
      if (step) { g += G(Math.min(1, t * 2), `<path d="M${a} ${yy + 12}q${(b - a) * e / 2} ${26 * Math.min(1, e * 2)} ${(b - a) * e} 0" fill="none" stroke="${f}" stroke-width="3"/>`, `<circle cx="${a}" cy="${yy - 1}" r="5" fill="#fff" stroke="${SUB}" stroke-width="2"/>`); if (v.at + step < v.d.length || t < .98) g += point(mix(a, b, e), yy - 1, f, 7); }
      else g += point(a, yy - 1, INK, 6); return g; };
    [0, 1, 2].forEach((i) => { const t = i ? clamp((s - i - .15) / .7) : 1, a = i ? k(s, i, i + .3) : k(s, 0, .3), yy = ys[i]; if (a <= 0) return;
      o += G(a, i ? T(24, yy - 9, `${10 ** i}배`, { a: 'start', z: 28, w: 800, f: i === 1 ? CMP : BASE }) + L(22, yy - 88, 778, yy - 88, RULE) : '', put(x, 150, yy, i, t, i === 1 ? CMP : BASE), T(342, yy - 4, '÷', { z: 48, w: 600 }), put(y, 402, yy, i, t, i === 1 ? CMP : BASE));
      o += G(k(s, 3 + i * .15, 3.4 + i * .15), T(600, yy - 4, '=', { z: 48, w: 600 }), T(700, yy, qv, { z: 60, w: 800, f: CMP })); });
    return o;
  },
},
{
  title: '세로로 계산하기', sub: '빈자리에 0을 붙이고 나누기', steps: 4, base: { q: '9 ÷ 0.75' },
  set: [{ k: 'q', name: '나눗셈 식', unit: '', list: ['6 ÷ 0.24', '9 ÷ 0.75', '18 ÷ 1.5', '21 ÷ 3.5', '34 ÷ 4.25'] }],
  say: (p) => { const [x, y] = p.q.split(' ÷ '), m = 10 ** (y.split('.')[1].length); return [`${p.q}의 계산을 세로로 씁니다. ${x}의 소수점은 일의 자리 뒤에 있습니다.`, `두 소수점을 똑같이 ${m === 10 ? '한' : '두'} 자리 옮기고, 빈자리에 0을 붙입니다.`, `${num(x * m)} ÷ ${num(y * m)}처럼 앞에서부터 나눕니다.`, `몫에 나누는 수를 곱해 ${i_(x)} 되는지 확인합니다.`]; },
  ask: ['자연수의 소수점은 어디에 숨어 있을까요?', '몫이 나누어지는 수보다 큰 까닭은 무엇일까요?', '계산이 맞았는지 어떻게 확인할까요?'],
  draw(s, p) {
    const [xs, ys] = p.q.split(' ÷ '), k0 = ys.split('.')[1].length, m = 10 ** k0, D = Math.round(xs * m), V = Math.round(ys * m), Q = D / V, ds = String(D), len = ds.length, w = wide, X = 214, y0 = 128; let o = '';
    const t = clamp((s - 1.1) / .7), e = ease(t), col = (i) => X + 30 + i * w, dv = ys.replace('.', ''), n = dv.length, vx = (i) => X - 34 - (n - 1 - i) * w, at = n - k0, first = [...dv].findIndex((c) => c !== '0');
    for (let i = 0; i < n; i++) o += G(i < first ? 1 - .8 * t : 1, T(vx(i), y0, dv[i], { z: 48, w: 800, f: BASE }));
    for (let i = 0; i < len; i++) { const add = i >= xs.length; o += G(add ? k(s, 1.6, 1.9) : 1, T(col(i), y0, ds[i], { z: 48, w: 800, f: add ? CMP : INK })); }
    o += `<path d="M${X - 14} ${y0 + 16}q17-28 5-62H${col(len - 1) + 34}" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
    const hop = (a, b, f, show) => (t > 0 ? `<circle cx="${a}" cy="${y0 - 1}" r="5" fill="#fff" stroke="${SUB}" stroke-width="2"/>` + G(1 - k(s, 2, 2.25), `<path d="M${a} ${y0 + 10}q${(b - a) * e / 2} ${22 * Math.min(1, e * 2)} ${(b - a) * e} 0" fill="none" stroke="${f}" stroke-width="3"/>`) : '') + G(show, point(mix(a, b, e), y0 - 1, f, 6.5));
    o += hop(vx(at) - w / 2, vx(n - 1) + w / 2, BASE, 1 - k(s, 1.9, 2)) + hop(col(xs.length) - w / 2, col(len) - w / 2, CMP, 1);
    // 앞에서부터 나누기
    let cur = 0, y = y0, st = 0; const steps = [], qs = String(Q); for (let i = 0; i < len; i++) { cur = cur * 10 + +ds[i]; const q = Math.floor(cur / V); if (steps.length || q) { steps.push({ i, q, pr: q * V, rest: cur - q * V, next: ds[i + 1] }); cur -= q * V; } }
    steps.forEach((v) => { const u = 2 + st * .9 / steps.length, d = .9 / steps.length; st++; const right = (num, i) => [...String(num)].reverse().map((c, j) => [c, i - j]);
      o += G(k(s, u, u + d * .3), T(col(v.i), y0 - 62, v.q, { z: 48, w: 800, f: CMP })); const a = k(s, u + d * .3, u + d * .6), b = k(s, u + d * .6, u + d);
      o += G(a, right(v.pr, v.i).map(([c, j]) => T(col(j), y + 52, c, { z: 42, w: 600, f: SUB })).join(''), L(col(v.i - String(v.pr).length + 1) - 22, y + 64, col(v.i) + 24, y + 64, INK, 2.5));
      o += G(b, right(v.rest || (v.next == null ? 0 : ''), v.i).map(([c, j]) => T(col(j), y + 110, c, { z: 42, w: 700 })).join(''), v.next == null ? '' : T(col(v.i + 1), y + 110, v.next, { z: 42, w: 700 })); y += 110; });
    const R0 = 510; o += G(k(s, 1, 1.5), T(R0, 84, '똑같이 옮기기', { a: 'start', z: 26, f: SUB }), T(R0, 134, `${D} ÷ ${V}`, { a: 'start', z: 40, w: 800 }));
    o += G(k(s, 2.7, 3), L(R0, 164, 776, 164, RULE), T(R0, 206, '몫', { a: 'start', z: 26, f: SUB }), T(R0, 266, Q, { a: 'start', z: 60, w: 800, f: CMP }));
    return o + G(k(s, 3.1, 3.5), L(R0, 296, 776, 296, RULE), T(R0, 338, '확인하기', { a: 'start', z: 26, f: SUB }), T(R0, 386, `${ys} × ${Q} = ${xs}`, { a: 'start', z: 34, w: 800 }));
  },
},
{
  title: '몫을 반올림하기', sub: '수직선을 당겨 가까운 쪽 찾기', steps: 4, base: { q: '8 ÷ 3' },
  set: [{ k: 'q', name: '나눗셈 식', unit: '', list: ['8 ÷ 3', '10 ÷ 7', '7 ÷ 6', '9 ÷ 7', '20 ÷ 9'] }],
  say: (p) => { const [a, b] = p.q.split(' ÷ '), v = a / b, d = String(v).slice(0, 5); return [`${p.q} = ${d}…로 나누어떨어지지 않습니다.`, `${wa(Math.floor(v))} ${Math.floor(v) + 1} 가운데 ${v.toFixed(0)}에 더 가깝습니다. 일의 자리까지 나타내면 ${v.toFixed(0)}입니다.`, `한 칸을 10배로 당겨 봅니다. 소수 첫째 자리까지 나타내면 ${v.toFixed(1)}입니다.`, `한 번 더 당기면 소수 둘째 자리까지 나타낸 값은 ${v.toFixed(2)}입니다.`]; },
  ask: ['한가운데 눈금은 무엇을 알려 줄까요?', '반올림하는 자리 바로 아래 숫자만 보아도 되는 까닭은 무엇일까요?', '어느 자리까지 나타내는 것이 가장 정확할까요?'],
  draw(s, p) {
    const [a, b] = p.q.split(' ÷ '), v = a / b, ds = String(v).slice(0, 5), x0 = 42, w = 480, ys = [122, 246, 370]; let o = row(x0, 36, 34, [a, '÷', b, '=', { t: `${ds}…`, f: CMP, w: 800 }]);
    const names = ['일의 자리까지', '소수 첫째 자리까지', '소수 둘째 자리까지'];
    ys.forEach((y, i) => {
      const u = 10 ** -i, lo = Math.floor(v / u + 1e-9) * u, pos = (v - lo) / u, a1 = i ? k(s, i + 1, i + 1.6) : k(s, 0, .4), r = k(s, i + 1.5, i + 1.9), X = x0 + pos * w, up = pos >= .5; if (a1 <= 0) return; let g = '';
      if (i) { const pu = u * 10, pl = Math.floor(v / pu + 1e-9) * pu, q0 = x0 + (lo - pl) / pu * w, q1 = q0 + w / 10, yy = ys[i - 1]; g += `<path d="M${q0.toFixed(1)} ${yy + 2}L${mix(q0, x0, a1).toFixed(1)} ${mix(yy, y, a1).toFixed(1)}H${mix(q1, x0 + w, a1).toFixed(1)}L${q1.toFixed(1)} ${yy + 2}z" fill="${BASE_L}" opacity=".75"/>` + R(q0, yy - 7, w / 10, 14, BASE, { o: .35 }); }
      const f = i ? k(a1, .6, 1) : 1; let l = L(x0, y, x0 + w, y, INK, 3.5); for (let j = 0; j <= 10; j++) { const z = j % 10 ? j === 5 ? 13 : 8 : 16; l += L(x0 + j * w / 10, y - z, x0 + j * w / 10, y + z, j === 5 ? BASE : INK, j % 10 ? 2 : 3.5); }
      l += T(x0, y + 42, lo.toFixed(i), { z: 27, w: 700 }) + T(x0 + w, y + 42, (lo + u).toFixed(i), { z: 27, w: 700 });
      const e = up ? x0 + w : x0, tip = mix(X, e, r); l += r > .03 ? `<path d="M${X.toFixed(1)} ${y - 16}Q${((X + tip) / 2).toFixed(1)} ${(y - 16 - Math.min(26, Math.abs(tip - X) * .4)).toFixed(1)} ${tip.toFixed(1)} ${y - 18}" fill="none" stroke="${CMP}" stroke-width="4" stroke-linecap="round"/>` : '';
      l += `<circle cx="${X.toFixed(1)}" cy="${y}" r="9" fill="${CMP}" stroke="#fff" stroke-width="3"/>`;
      o += g + G(f, l) + G(r, T(566, y - 16, names[i], { a: 'start', z: 24, f: SUB }), T(566, y + 32, v.toFixed(i), { a: 'start', z: 48, w: 800, f: CMP }));
    });
    return o;
  },
},
{
  title: '나누어 주고 남는 양', sub: '몫은 자연수까지만', steps: 4, base: { t: '10.7', n: 3 },
  set: [{ k: 't', name: '리본의 길이', unit: 'm', list: ['7.4', '8.3', '10.7', '12.5', '14.6'] }, { k: 'n', name: '한 명의 몫', unit: 'm', min: 2, max: 4, step: 1 }],
  say: (p) => { const q = Math.floor(p.t / p.n), r = num(p.t - q * p.n); return [`리본 ${p.t} m를 한 명에게 ${p.n} m씩 나누어 줍니다.`, `${p.n} m씩 자릅니다. 온전한 도막만 줄 수 있습니다.`, `${q}명에게 나누어 주고 ${r} m가 남습니다.`, '세로로 계산할 때 남는 양의 소수점은 나누어지는 수의 소수점 자리에 맞춥니다.']; },
  ask: ['남은 리본을 한 명이 더 가질 수 없는 까닭은 무엇일까요?', '남는 양은 나누는 수보다 클 수 있을까요?', '맞게 구했는지 어떻게 확인할까요?'],
  draw(s, p) {
    const n = p.n, q = Math.floor(p.t / n), r = num(p.t - q * n), x0 = 36, W1 = 728, S = W1 / p.t, y = 64, h = 74, t = k(s, 1, 1.7), g = 10; let o = '';
    const tight = (W1 - q * g) / p.t, sc = mix(S, tight, t);
    for (let i = 0; i < q; i++) { const x = x0 + i * (n * sc + g * t); o += R(x, y, n * sc, h, t > .5 ? CMP : CMP_L, { s: CMP, sw: 3, r: 2 }); for (let j = 1; j < n; j++) o += L(x + j * sc, y + h - 14, x + j * sc, y + h, t > .5 ? '#fff' : CMP, 2.5); o += G(k(s, 1.4, 1.9), T(x + n * sc / 2, y + h / 2 + 10, `${n} m`, { z: 28, f: '#fff', w: 800 }), T(x + n * sc / 2, y + h + 32, `${i + 1}명`, { z: 25, f: SUB })); }
    const xr = x0 + q * (n * sc + g * t), out = k(s, 2, 2.4); o += R(xr, y, r * sc, h, out > .5 ? BASE_L : CMP_L, { s: out > .5 ? BASE : CMP, sw: 3, r: 2, d: out > .5 ? '7 5' : '' });
    o += G(1 - t, brace(x0, x0 + W1, y - 16), T(400, y - 26, `${p.t} m`, { z: 28, w: 800 })) + G(out, T(Math.min(xr + r * sc / 2, 738), y - 14, `${r} m`, { z: 27, f: BASE, w: 800 }));
    // 세로셈: 일의 자리까지만 나눔
    const v = String(p.t), dg = v.replace('.', ''), it = v.split('.')[0].length, w = 46, X = 104, y0 = 288, col = (i) => X + 26 + i * w, dot = (yy, f) => point(col(it) - w / 2, yy - 1, f, 5), a = k(s, 3, 3.3), b = k(s, 3.3, 3.6), c = k(s, 3.6, 3.9), right = (num, i, yy, o2) => [...String(num)].reverse().map((ch, j) => T(col(i - j), yy, ch, o2)).join('');
    o += G(k(s, 2.6, 3), L(22, 200, 778, 200, RULE), T(X - 40, y0, n, { z: 38, w: 800, f: CMP }), [...dg].map((ch, i) => T(col(i), y0, ch, { z: 38, w: 800 })).join(''), dot(y0, INK), `<path d="M${X - 14} ${y0 + 12}q14-24 4-52H${col(dg.length - 1) + 28}" fill="none" stroke="${INK}" stroke-width="3"/>`);
    o += G(a, right(q, it - 1, y0 - 52, { z: 38, w: 800, f: CMP })) + G(b, right(q * n, it - 1, y0 + 48, { z: 38, w: 600, f: SUB }), L(col(0) - 22, y0 + 60, col(dg.length - 1) + 24, y0 + 60, INK, 2.5)) + G(c, right(String(r).replace('.', '').padStart(2, '0'), dg.length - 1, y0 + 106, { z: 38, w: 800, f: BASE }), dot(y0 + 106, BASE), `<path d="M${col(it) - w / 2} ${y0 + 16}V${y0 + 90}" stroke="${BASE}" stroke-width="2" stroke-dasharray="4 5"/>`);
    const R0 = 380; o += G(out, T(R0, 252, '나누어 줄 수 있는 사람', { a: 'start', z: 26, f: SUB }), T(776, 254, `${q}명`, { a: 'end', z: 40, w: 800, f: CMP }), L(R0, 276, 776, 276, RULE), T(R0, 322, '남는 리본', { a: 'start', z: 26, f: SUB }), T(776, 324, `${r} m`, { a: 'end', z: 40, w: 800, f: BASE }));
    return o + G(c, L(R0, 346, 776, 346, RULE), T(776, 396, `${n} × ${q} + ${r} = ${p.t}`, { a: 'end', z: 30, w: 700 }));
  },
},
],
pages: [
{ m: [1], t: '0.1이 몇 개인지로 나누기', q: '리본 3.6 m를 0.4 m씩 자르면 몇 도막이 될까요?', pen: '0.1을 세면 자연수!',
  def: '0.1 또는 0.01이 **몇 개인지**로 바꾸면 자연수의 나눗셈이 됩니다.',
  sec: () => box('자연수의 나눗셈으로 바꾸기', tb([['나눗셈', '3.6 ÷ 0.4', '9.2 ÷ 2.3', '1.68 ÷ 0.24'], ['세는 단위', '0.1', '0.1', '0.01'], ['몫', '36 ÷ 4 = 9', '92 ÷ 23 = 4', '168 ÷ 24 = 7']])),
  wrong: ['4.8 ÷ 0.6을 계산하면?', '0.8', '48 ÷ 6 = 8', '0.1이 48개 있고 6개씩 묶으면 8묶음입니다. 몫은 묶음의 수라서 0.1이 붙지 않습니다.'],
  tell: '3.6 ÷ 0.4와 36 ÷ 4의 몫이 같은 까닭을 ‘0.1’을 넣어 써 봅시다.', st: '3.6은 0.1이',
  easy: { fill: ['3.6은 0.1이 [[36]]개, 0.4는 0.1이 [[4]]개입니다.', '3.6 ÷ 0.4 = [[36]] ÷ [[4]] = [[9]]', '1.68 ÷ 0.24는 [[0.01]]이 몇 개인지로 바꾸어 [[168]] ÷ 24로 계산합니다.'], ex: '2.4 ÷ 0.3 = 24 ÷ 3 = 8', todo: ['5.6 ÷ 0.7 = [[56]] ÷ [[7]] = [[8]]', '1.44 ÷ 0.12 = [[144]] ÷ [[12]] = [[12]]'] },
  hard: { p: [['길이가 25.2 cm인 철사로 한 변이 0.7 cm인 정삼각형을 만듭니다. 정삼각형을 몇 개까지 만들 수 있을까요?', '12개 (하나에 2.1 cm)'], ['어떤 수를 0.8로 나눈 몫은 6입니다. 어떤 수를 0.6으로 나눈 몫은 얼마일까요?', '8 (어떤 수 4.8)']], make: '몫이 15가 되는 (소수) ÷ (소수) 문제를 만들어 봅시다.' } },
{ m: [2], t: '소수점을 똑같이 옮기기', q: '자릿수가 다른 소수는 어떻게 나눌까요?', pen: '두 수 모두 같은 만큼!',
  def: '나누어지는 수와 나누는 수를 **똑같이 10배, 100배** 해도 몫은 변하지 않습니다.',
  sec: () => two(['똑같이 10배 하기', '<span class="calc">7.35 ÷ 2.1 = 73.5 ÷ 21 = 3.5</span>'], ['똑같이 100배 하기', '<span class="calc">7.35 ÷ 2.1 = 735 ÷ 210 = 3.5</span>']),
  wrong: ['2.52 ÷ 0.6을 계산하면?', '252 ÷ 6 = 42', '25.2 ÷ 6 = 4.2', '앞의 수는 100배, 뒤의 수는 10배 했습니다. 두 소수점을 같은 만큼 옮겨야 몫이 변하지 않습니다.'],
  tell: '나누는 수가 자연수가 되도록 소수점을 옮기는 까닭을 써 봅시다.', st: '나누는 수가 자연수이면',
  easy: { fill: ['7.35와 2.1을 똑같이 10배 하면 [[73.5]]와 [[21]]입니다.', '7.35 ÷ 2.1 = 73.5 ÷ 21 = [[3.5]]', '두 수에 0이 아닌 같은 수를 곱해도 몫은 [[같습니다]].'], ex: '3.64 ÷ 1.4 = 36.4 ÷ 14 = 2.6', todo: ['4.32 ÷ 1.8 = [[43.2]] ÷ [[18]] = [[2.4]]', '1.96 ÷ 0.7 = [[19.6]] ÷ [[7]] = [[2.8]]'] },
  hard: { p: [['648 ÷ 27 = 24입니다. 이 식을 이용하여 6.48 ÷ 2.7과 64.8 ÷ 0.27의 몫을 구해 봅시다.', ['2.4', '240']], ['넓이가 8.64 cm²인 직사각형의 세로는 2.4 cm입니다. 이 직사각형의 둘레는 몇 cm일까요?', '12 cm (가로 3.6 cm)']], make: '몫은 같고 수는 다른 나눗셈식 세 개를 만들고, 그중 하나로 문제를 만들어 봅시다.' } },
{ m: [3], t: '(자연수) ÷ (소수)', q: '자연수에는 소수점이 보이지 않는데 어떻게 옮길까요?', pen: '빈자리는 0으로 채우기',
  def: '나누는 수의 소수점을 옮긴 만큼 자연수의 끝에 **0을 붙입니다**.',
  sec: () => box('0을 붙여 나누기', tb([['나눗셈', '21 ÷ 3.5', '9 ÷ 0.75', '34 ÷ 4.25'], ['옮긴 식', '210 ÷ 35', '900 ÷ 75', '3400 ÷ 425'], ['몫', '6', '12', '8']])),
  wrong: ['18 ÷ 1.5를 계산하면?', '18 ÷ 15 = 1.2', '180 ÷ 15 = 12', '나누는 수만 10배 했습니다. 18도 10배 하여 180으로 바꿉니다.'],
  tell: '12 ÷ 0.4의 몫이 12보다 큰지 작은지 계산하지 않고 아는 방법을 써 봅시다.', st: '0.4는 1보다',
  easy: { fill: ['0.75를 자연수로 만들려면 [[100]]배 합니다.', '9도 똑같이 100배 하면 [[900]]입니다.', '9 ÷ 0.75 = [[900]] ÷ [[75]] = [[12]]'], ex: '7 ÷ 0.5 = 70 ÷ 5 = 14', todo: ['21 ÷ 3.5 = [[210]] ÷ [[35]] = [[6]]', '6 ÷ 0.24 = [[600]] ÷ [[24]] = [[25]]'] },
  hard: { p: [['쌀 45 kg을 한 봉지에 2.5 kg씩 담아 한 봉지에 9,000원씩 모두 팔았습니다. 판 돈은 모두 얼마일까요?', '162,000원 (18봉지)'], ['수 카드 2, 6, 8을 한 번씩 모두 써서 (두 자리 수) ÷ 0.□를 만듭니다. 몫이 가장 클 때의 몫은 얼마일까요?', '430 (86 ÷ 0.2)']], make: '나누는 수가 1보다 작아서 몫이 커지는 나눗셈 문제를 만들어 봅시다.' } },
{ m: [4], t: '몫을 반올림하여 나타내기', q: '나누어떨어지지 않으면 몫을 어떻게 쓸까요?', pen: '한 자리 더 보고 결정!',
  def: '구하려는 자리 **바로 아래 자리**의 숫자가 5 이상이면 올리고, 4 이하이면 버립니다.',
  sec: () => box('어느 자리까지 나타낼까요', tb([['몫', '일의 자리까지', '소수 첫째 자리까지', '소수 둘째 자리까지'], ['2.666…', '3', '2.7', '2.67'], ['1.428…', '1', '1.4', '1.43']])),
  wrong: ['몫 2.666…을 소수 첫째 자리까지 나타내면?', '2.6', '2.7', '뒤의 숫자를 그냥 지우면 안 됩니다. 소수 둘째 자리 숫자 6을 보고 올립니다.'],
  tell: '2.666…이 2.6보다 2.7에 가까운 까닭을 수직선을 떠올리며 써 봅시다.', st: '2.6과 2.7의 한가운데는',
  easy: { fill: ['소수 첫째 자리까지 나타내려면 소수 [[둘째]] 자리 숫자를 봅니다.', '2.666…의 소수 둘째 자리 숫자는 [[6]]이므로 올립니다.', '8 ÷ 3의 몫을 소수 첫째 자리까지 나타내면 [[2.7]]입니다.'], ex: '1.428…을 소수 첫째 자리까지 → 1.4', todo: ['3.571…을 일의 자리까지 → [[4]]', '3.571…을 소수 둘째 자리까지 → [[3.57]]'] },
  hard: { p: [['번개가 친 곳에서 3 km 떨어진 곳에 천둥소리가 8.8초 뒤에 들렸습니다. 소리는 1초에 몇 km를 갔는지 반올림하여 소수 둘째 자리까지 나타내 봅시다.', '0.34 km'], ['몫을 반올림하여 소수 첫째 자리까지 나타냈더니 4.3이 되었습니다. 4.24, 4.25, 4.349, 4.35 가운데 몫이 될 수 있는 수를 모두 찾아봅시다.', '4.25, 4.349']], make: '몫을 반올림해야 하는 까닭이 드러나는 생활 속 문제를 만들어 봅시다.' } },
{ m: [5], t: '나누어 주고 남는 양', q: '리본 10.7 m를 한 명에게 3 m씩 주면 몇 명까지 줄 수 있을까요?', pen: '사람 수는 자연수!',
  def: '몫을 **자연수까지만** 구하고, 남는 양의 소수점은 나누어지는 수의 소수점 자리에 맞춥니다.',
  sec: () => two(['몇 명까지 줄 수 있을까', '10.7 ÷ 3의 몫을 자연수까지 구하면 3이므로 3명입니다.'], ['얼마가 남을까', '<span class="calc">10.7 − 3 × 3 = 1.7 (m)</span>']),
  wrong: ['물 10.7 L를 3 L씩 3병에 담았습니다. 남는 물은?', '17 L', '1.7 L', '남는 양은 나누는 수 3보다 작아야 합니다. 10.7의 소수점 자리에 맞추어 점을 찍습니다.'],
  tell: '나누어 줄 수 있는 사람 수를 3.5명처럼 쓰지 않는 까닭을 써 봅시다.', st: '사람 수는',
  easy: { fill: ['10.7 ÷ 3의 몫을 자연수까지 구하면 [[3]]입니다.', '나누어 준 리본은 3 × [[3]] = [[9]] (m)입니다.', '남는 리본은 10.7 − 9 = [[1.7]] (m)입니다.'], ex: '8.3 L를 2 L씩 → 4병, 0.3 L 남음', todo: ['14.6 kg을 4 kg씩 → [[3]]봉지, [[2.6]] kg 남음', '25.4 m를 6 m씩 → [[4]]명, [[1.4]] m 남음'] },
  hard: { p: [['모래 62.3 kg을 한 번에 8 kg까지 옮길 수 있는 수레로 모두 옮기려고 합니다. 적어도 몇 번 옮겨야 할까요?', '8번'], ['딸기 37.5 kg을 5 kg씩 상자에 담고, 남은 딸기를 0.5 kg씩 봉지에 담았습니다. 상자와 봉지는 각각 몇 개일까요?', ['상자 7개', '봉지 5개']]], make: '남는 양까지 답해야 하는 나눗셈 문제를 만들어 봅시다.' } },
],
sum: [['3.6 ÷ 0.4', '36 ÷ 4'], ['7.35 ÷ 2.1', '73.5 ÷ 21'], ['반올림한 몫', '2.67'], ['남는 양', '1.7 m']],
});
}

/* 2단원 공간과 입체 — 쌓기나무 건축소.  g[줄][칸]: 첫 줄이 맨 뒤 */
(function () {
  const INK = '#23415F';
  const front = (g) => g[0].map((_, c) => Math.max(...g.map(r => r[c])));
  const side = (g) => g.map(r => Math.max(...r)).reverse();      // 오른쪽 옆에서 보면 앞줄이 왼쪽
  const total = (g) => g.flat().reduce((a, b) => a + b, 0);
  const turn = (g) => g[0].map((_, c) => g.map(r => r[c]).reverse());
  // 등각 그림. gap 이 있으면 층을 벌려서 보여 줌
  function iso(g, k = 0, gap = 0) {
    for (let i = 0; i < k; i++) g = turn(g);
    const R = g.length, C = g[0].length, H = 3, s = 40, cx = Math.cos(Math.PI / 6) * s, P = (c, r, z) => `${((c - r) * cx).toFixed(1)},${((c + r) * s / 2 - z * s - Math.floor(z + .001) * 0).toFixed(1)}`;
    const has = (r, c, z) => r >= 0 && c >= 0 && r < R && c < C && g[r][c] > z; const L = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (let z = 0; z < g[r][c]; z++) L.push([r, c, z]);
    L.sort((a, b) => gap ? (a[2] - b[2]) || (a[0] + a[1] - b[0] - b[1]) : (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    const tints = [['#fff', '#CFE1F3', '#9FC1E3'], ['#FFF9EA', '#F9E3B0', '#EBC878'], ['#FDF0EE', '#F6C9C1', '#E69E92']];
    let o = '';
    const Q = (pts, f) => `<polygon points="${pts.join(' ')}" fill="${f}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
    const ground = Q([P(-.15, -.15, 0), P(C + .15, -.15, 0), P(C + .15, R + .15, 0), P(-.15, R + .15, 0)], '#E3ECE2').replace(INK, '#B7C7B4');
    for (const [r, c, z] of L) { const y = -z * gap, t = tints[z];
      const top = gap || !has(r, c, z + 1), f = !has(r + 1, c, z), e = !has(r, c + 1, z);
      o += `<g transform="translate(0 ${y})">` + (top ? Q([P(c, r, z + 1), P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c, r + 1, z + 1)], t[0]) : '') + (f ? Q([P(c, r + 1, z + 1), P(c + 1, r + 1, z + 1), P(c + 1, r + 1, z), P(c, r + 1, z)], t[1]) : '') + (e ? Q([P(c + 1, r, z + 1), P(c + 1, r + 1, z + 1), P(c + 1, r + 1, z), P(c + 1, r, z)], t[2]) : '') + '</g>'; }
    // 앞 표시: 돌린 만큼 자리가 바뀜 (0 왼쪽 아래, 1 왼쪽 위, 2 오른쪽 위, 3 오른쪽 아래)
    const m = [[C / 2, R + .75], [-.75, R / 2], [C / 2, -.75], [C + .75, R / 2]][k % 4], fx = (m[0] - m[1]) * cx, fy = (m[0] + m[1]) * s / 2;
    const x0 = -R * cx - 46, x1 = C * cx + 46, y0 = -(H * s + 2 * gap) - 6, y1 = (R + C) * s / 2 + 40;
    return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="img" aria-label="쌓기나무로 쌓은 모양">${ground}${o}<text x="${fx}" y="${fy + 6}" text-anchor="middle" class="t">앞</text></svg>`;
  }
  const grid = (rows, cell) => `<table class="vg">${rows.map((r, i) => `<tr>${r.map((v, j) => cell(v, i, j)).join('')}</tr>`).join('')}</table>`;
  const topHtml = (g, nums) => `<div class="vw"><b>위</b><div class="topw">${grid(g, v => v ? `<td class="on">${nums ? v : ''}</td>` : '<td class="no"></td>')}<span class="sd">← 옆</span></div><span class="fr2">↑ 앞</span></div>`;
  const viewHtml = (cols, name) => `<div class="vw"><b>${name}</b>${grid([2, 1, 0].map(z => cols.map(h => h > z)), v => `<td class="${v ? 'on fill' : 'em'}"></td>`)}</div>`;
  function gen(r, lo, hi) {
    return r.until(() => { const R = r.i(2, 3), C = r.i(2, 3); return Array.from({ length: R }, () => Array.from({ length: C }, () => r.pick([0, 1, 1, 2, 2, 3]))); }, g => {
      const t = total(g); if (t < lo || t > hi || Math.max(...g.flat()) < 2) return false;
      if (g.some(r => !r.some(Boolean)) || g[0].some((_, c) => !g.some(r => r[c]))) return false;
      const cells = []; g.forEach((r, i) => r.forEach((v, j) => v && cells.push(i + ',' + j))); const seen = new Set([cells[0]]), q = [cells[0]];
      while (q.length) { const [i, j] = q.pop().split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (cells.includes(k) && !seen.has(k)) { seen.add(k); q.push(k); } } }
      return seen.size === cells.length && cells.length >= 4; });
  }
  function model(el, g, extra = '') {
    let k = 0, gap = 0;
    el.innerHTML = `<div class="stagebox"><div class="duo"><div class="draw iso"></div>${extra}</div><div class="tool"><button data-a="l">↺ 돌려 보기</button><button data-a="r">돌려 보기 ↻</button></div><p class="say" aria-live="polite"></p></div>`;
    const box = el.querySelector('.iso'), draw = () => box.innerHTML = iso(g, k, gap);
    el.querySelector('[data-a=l]').onclick = () => { k = (k + 3) % 4; draw(); }; el.querySelector('[data-a=r]').onclick = () => { k = (k + 1) % 4; draw(); }; draw();
    return { set(h, d) { g = h; if (d !== undefined) gap = d; draw(); }, say: (t) => el.querySelector('.say').innerHTML = t };
  }
  const layer = (g) => [0, 1, 2].map(z => g.flat().filter(v => v > z).length).filter(Boolean);

  const s1 = { name: '몇 개로 쌓았을까?', goal: '쌓기나무의 개수 구하기',
    make(r) { const g = gen(r, 6, 13), n = total(g), L = layer(g); return { g, fields: [{ k: 'x', type: 'num', after: '개' }], ans: { x: n }, q: '쌓은 모양과 위에서 본 모양을 보고<br>쌓기나무가 몇 개인지 구해 보세요.', hint: '위에서 본 모양의 칸마다 몇 층인지 세어 모두 더해요. 모양을 돌려 보면 뒤쪽도 보여요.', sol: `층별로 세면 ${L.map((v, i) => `${i + 1}층 ${v}개`).join(', ')}예요. ${L.length > 1 ? L.join(' + ') + ' = ' : ''}${n}(개)` }; },
    scene(el, p) { const m = model(el, p.g, topHtml(p.g, false)); return { right() { m.set(p.g, 34); }, wrong(v) { m.say(v.x < p.ans.x ? '뒤에 숨은 쌓기나무가 있어요. 모양을 돌려 보세요.' : '같은 쌓기나무를 두 번 세지 않았는지 확인해 보세요.'); } }; },
    diag: () => '' };

  // 눌러서 층수를 칠하는 모눈
  function paint(cols, name) { const h = Array(cols).fill(0); const el = document.createElement('div'); el.className = 'vw paint';
    const draw = () => { el.innerHTML = `<b>${name}</b>` + grid([2, 1, 0].map(z => h.map(v => v > z)), (v, i, j) => `<td class="${v ? 'on fill' : 'em'}"><button data-z="${2 - i}" data-c="${j}" aria-label="${name}에서 본 모양 왼쪽에서 ${j + 1}번째 줄 ${3 - i}층" aria-pressed="${v}"></button></td>`); el.querySelectorAll('button').forEach(b => b.onclick = () => { const z = +b.dataset.z + 1, c = +b.dataset.c; h[c] = h[c] === z ? z - 1 : z; draw(); }); };
    draw(); return { el, h, set(a) { a.forEach((v, i) => h[i] = v); draw(); } }; }
  const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  const s2 = { name: '앞과 옆에서 보면?', goal: '위에서 본 모양의 수로 앞·옆 모양 그리기',
    make(r) { const g = r.until(() => gen(r, 6, 14), g => new Set(front(g)).size > 1 || new Set(side(g)).size > 1); return { g, kind: 'custom', ans: { f: front(g), s: side(g) }, q: '위에서 본 모양에 쌓은 개수를 썼어요.<br><b>앞</b>과 <b>옆</b>에서 본 모양을 칸을 눌러 칠해 보세요.', hint: '앞은 세로줄마다, 옆은 가로줄마다 가장 큰 수만큼 보여요. 옆에서 보면 <b>앞줄이 왼쪽</b>에 와요.', sol: `앞에서 본 모양은 왼쪽부터 ${front(g).join(', ')}층, 옆에서 본 모양은 왼쪽(앞줄)부터 ${side(g).join(', ')}층이에요.` }; },
    scene(el, p) {
      el.innerHTML = `<div class="stagebox"><div class="duo tri">${topHtml(p.g, true)}<div class="slot"></div></div><p class="say" aria-live="polite">칸을 누르면 그 높이까지 칠해져요. 한 번 더 누르면 한 층 줄어요.</p></div>`;
      const F = paint(p.ans.f.length, '앞'), S = paint(p.ans.s.length, '옆'); el.querySelector('.slot').append(F.el, S.el);
      return { value: () => ({ f: F.h.slice(), s: S.h.slice() }), fill(v) { F.set(v.f); S.set(v.s); }, right() { F.set(p.ans.f); S.set(p.ans.s); const d = document.createElement('div'); d.className = 'draw iso sm'; d.innerHTML = iso(p.g); el.querySelector('.duo').append(d); el.querySelector('.say').textContent = '이렇게 쌓은 모양이에요.'; } };
    },
    check(p, v) { const a = eq(v.f, p.ans.f), b = eq(v.s, p.ans.s); if (a && b) return { ok: true }; if (![...v.f, ...v.s].some(Boolean)) return { soft: true, msg: '앞과 옆의 칸을 눌러 칠해 보세요.' };
      if (a && eq(v.s, p.ans.s.slice().reverse())) return { msg: '앞은 맞았어요. 옆에서 본 모양의 왼쪽과 오른쪽이 바뀌었어요. 옆에서 보면 앞줄이 왼쪽이에요.' };
      return { msg: a ? '앞은 맞았어요. 옆에서 본 모양을 다시 살펴보세요.' : b ? '옆은 맞았어요. 앞에서 본 모양을 다시 살펴보세요.' : '줄마다 <b>가장 높은 층</b>만큼 보여요. 더한 수가 아니에요.' }; } };

  const s3 = { name: '설계도대로 쌓기', goal: '위·앞·옆 모양을 보고 쌓기',
    make(r) { const g = r.until(() => gen(r, 7, 14), g => g.flat().filter(v => v > 1).length >= 2); return { g, kind: 'custom', ans: { g }, q: '설계도의 <b>위·앞·옆</b> 모양이 모두 맞도록<br>쌓기나무를 쌓아 보세요.', hint: '앞이나 옆에서 1층으로 보이는 줄부터 정해요. 그 줄은 모두 1층이에요.', sol: '그림처럼 쌓으면 위·앞·옆 모양이 모두 맞아요. 세 모양만 맞으면 다르게 쌓아도 정답이에요.' }; },
    scene(el, p) {
      const h = p.g.map(r => r.map(v => v ? 1 : 0));
      const m = model(el, h, `<div class="plan"><p class="pt">설계도</p><div class="row">${viewHtml(front(p.g), '앞')}${viewHtml(side(p.g), '옆')}</div><p class="pt">칸을 눌러 층수 바꾸기 <span class="cnt"></span></p><div class="edit"></div></div>`);
      const ed = el.querySelector('.edit'), draw = () => { m.set(h); el.querySelector('.cnt').textContent = `(지금 ${total(h)}개)`; ed.innerHTML = `<div class="vw"><b>위</b><div class="topw">${grid(h, (v, i, j) => v ? `<td class="on"><button data-r="${i}" data-c="${j}" aria-label="뒤에서 ${i + 1}번째 줄 왼쪽에서 ${j + 1}번째 칸 ${v}층">${v}</button></td>` : '<td class="no"></td>')}<span class="sd">← 옆</span></div><span class="fr2">↑ 앞</span></div>`;
        ed.querySelectorAll('button').forEach(b => b.onclick = () => { const i = +b.dataset.r, j = +b.dataset.c; h[i][j] = h[i][j] % 3 + 1; draw(); }); }; draw();
      return { value: () => ({ g: h.map(r => r.slice()) }), fill(v) { v.g.forEach((r, i) => r.forEach((x, j) => h[i][j] = x)); draw(); }, right(ok) { if (!ok) { p.g.forEach((r, i) => r.forEach((x, j) => h[i][j] = x)); draw(); } } };
    },
    check(p, v) { const a = eq(front(v.g), front(p.g)), b = eq(side(v.g), side(p.g)); if (a && b) return { ok: true };
      const say = (n, x, y) => { const i = x.findIndex((h, k) => h !== y[k]); return `${n}에서 보면 왼쪽에서 ${['첫', '두', '세'][i]} 번째 줄이 ${x[i]}층이에요. 설계도에는 ${y[i]}층이에요.`; };
      return { msg: !a ? say('앞', front(v.g), front(p.g)) : say('옆', side(v.g), side(p.g)) }; } };
  MR.iso = iso; MR.views = { front, side, total };
  MR.add({ no: 2, name: '공간과 입체', shop: '쌓기나무 건축소', color: '#2B66A8', pale: '#EAF2FB', std: '6수03-09 · 6수03-10', about: '모양을 돌려 보고 직접 쌓으며 위·앞·옆 모양을 익혀요.', stages: [s1, s2, s3] });
})();

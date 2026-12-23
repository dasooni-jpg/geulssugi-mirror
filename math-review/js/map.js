/* 마을 지도. 바탕은 3D 그림(art/village.webp, 2200×1100), 그 위에 간판과 꾸밈을 얹음 */
(function () {
  // 간판 자리와 누르는 넓이 [간판 x, 간판 y, 왼쪽, 위, 너비, 높이]
  const pos = { 1: [585, 512, 430, 130, 310, 400], 2: [1085, 478, 940, 95, 300, 400], 3: [1612, 512, 1465, 110, 330, 420], 4: [540, 936, 400, 530, 300, 420], 5: [1125, 946, 975, 595, 330, 360], 6: [1675, 922, 1520, 580, 320, 360] };
  const names = ['가로등', '꽃밭', '분수대', '열기구', '풍차', '연', '불꽃놀이'];
  const im = (n, x, y, w, h, c = '') => `<image class="${c}" href="${MR.A(`art/${n}.webp`)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`, sh = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#1F5B2A" opacity=".28"/>`;
  const decor = [
    () => [[815, 640], [1395, 505]].map(([x, y]) => `<circle cx="${x}" cy="${y - 122}" r="48" fill="#FFE58A" opacity=".35"/>` + sh(x, y - 4, 26, 8) + im('d_lamp', x - 30, y - 150, 60, 150)).join(''),
    () => [[840, 700], [1945, 700]].map(([x, y]) => sh(x, y + 48, 96, 18) + im('d_flowers', x - 105, y - 50, 210, 120)).join(''),
    () => sh(1395, 772, 120, 22) + im('d_fountain', 1277, 600, 236, 185),
    () => sh(395, 420, 46, 13) + `<g class="bob">${im('d_balloon', 320, 120, 160, 224)}</g>`,
    () => sh(850, 418, 58, 16) + im('d_mill', 770, 190, 160, 249),
    () => `<g class="bob">${im('d_kite', 1290, 130, 108, 189)}</g>`,
    () => [[700, 110, '#FF5C93'], [1310, 90, '#FFD23F'], [1850, 150, '#B08CFF'], [300, 90, '#6EE7FF']].map(([x, y, c]) => `<g class="fire">${Array.from({ length: 14 }, (_, i) => { const a = i * 2 * Math.PI / 14; return `<line x1="${x + 18 * Math.cos(a)}" y1="${y + 18 * Math.sin(a)}" x2="${x + 58 * Math.cos(a)}" y2="${y + 58 * Math.sin(a)}" stroke="${c}" stroke-width="7" stroke-linecap="round"/><circle cx="${x + 74 * Math.cos(a)}" cy="${y + 74 * Math.sin(a)}" r="4" fill="#fff"/>`; }).join('')}</g>`).join('')
  ];
  MR.decor = names;
  MR.map = (starsOf, total) => {
    const nd = Math.min(decor.length, Math.floor(total / RULES.decorEvery));
    const spot = MR.UNITS.map(u => { const [x, y, hx, hy, hw, hh] = pos[u.no], n = starsOf(u.no);
      return `<g class="shop" data-u="${u.no}" tabindex="0" role="button" aria-label="${u.no}단원 ${u.name} ${u.shop}, 별 ${n}개"><ellipse class="halo" cx="${hx + hw / 2}" cy="${y - 62}" rx="${hw * .62}" ry="52" fill="#FFF7B0" style="mix-blend-mode:soft-light"/><rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" fill="transparent"/><g transform="translate(${x} ${y})"><g class="sg" filter="url(#fSoft)"><rect x="-140" y="-34" width="280" height="72" rx="18" fill="#fff" stroke="${u.color}" stroke-width="4"/><text x="0" y="-3" text-anchor="middle" class="sign">${u.no}. ${u.shop}</text><text x="0" y="26" text-anchor="middle" class="sub" fill="${u.color}">★ ${n} / 9</text></g></g></g>`; }).join('');
    return `<svg viewBox="330 70 1560 920" preserveAspectRatio="xMidYMid meet" class="village">${im('village', 0, 0, 2200, 1100)}${decor.slice(0, nd).map(d => `<g pointer-events="none">${d()}</g>`).join('')}${spot}</svg>`;
  };
})();

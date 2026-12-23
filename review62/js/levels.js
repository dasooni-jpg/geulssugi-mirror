/* 난이도(하·중·상). 선생님 설정에서 켜야 보임.
   하 = 어려운 원래 문제를 빼고 기초 문제를 더함, 중 = 원래 문제 + 기본 문제, 상 = 쉬운 원래 문제를 빼고 도전 문제를 더함 */
(function (G) {
const { conf, store, some, h } = G.CORE, W = G.W, { T } = G.FIG, L = G.LEVELS;
const ALL = ['하', '중', '상'], NAME = { 하: '기초 문제', 중: '기본 문제', 상: '도전 문제' }, SAY = { 하: '기초부터 차근차근', 중: '배운 만큼 골고루', 상: '깊이 생각하는 문제' };
const B = s => T(s).replace(/&lt;(\/?b)&gt;/g, '<$1>'); // 풀이의 굵은 글씨만 살림
const on = () => conf('난이도_고르기') === 1;
const last = v => { const s = store.get(); if (v) { s.lv = v; store.set(s); } return ALL.includes(s.lv) ? s.lv : '중'; };
/* 문항 하나를 { q, a, n, f, u, h, w, x, p } 꼴로 맞춤 */
const norm = it => { if (typeof it === 'function') return it(); const [q, a, hint, w] = it; return typeof a === 'string' ? { q, a, h: hint, w } : { q, n: a.n, u: a.u, h: hint, w }; };
const view = q => { const [a, b] = q.split('¶'); return b === undefined ? T(a) : `<div class="read">${T(a.trim())}</div>${T(b.trim())}`; };
const round = (it, lv) => {
  const o = norm(it), why = B(o.w), unit = o.u ? T(o.u) : '', q = view(o.q) + (o.p || '');
  return { tag: NAME[lv], q, hint: T(o.h), why, review: o.q, mount: o.a ? W.choice(o.a.split('|')) : o.f ? W.num(o.f, { frac: 1, unit }) : W.num(o.n, { unit }) };
};
/* 원래 문제 사이사이에 새 문제를 끼워 넣음. 뺀 만큼 더 넣어 문제 수를 맞춤 */
const mix = (id, lv, R) => {
  const b = L[id], sk = (b.skip || {})[lv] || [], keep = R.filter(r => !sk.some(s => r.tag.includes(s))), want = Math.min(b[lv].length, conf('난이도별_문제수') + R.length - keep.length), add = some(b[lv], want).map(x => round(x, lv)), out = [];
  const M = Math.max(keep.length, add.length); for (let i = 0; i < M; i++) { if (add[i]) out.push(add[i]); if (keep[i]) out.push(keep[i]); }
  return out;
};
const pickHtml = lv => `<div class="lv" role="group" aria-label="난이도">${ALL.map(l => `<button data-lv="${l}" aria-pressed="${l === lv}"><b>${l}</b><small>${SAY[l]}</small></button>`).join('')}</div>`;
G.LV = { ALL, on, last, norm, round, mix, pickHtml };
})(window);

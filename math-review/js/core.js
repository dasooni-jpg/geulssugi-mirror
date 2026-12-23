/* 셈 도구와 문제 만들기 공통 (화면 없이도 돌아감: tests 에서 그대로 불러 씀) */
(function (G) {
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const lcm = (a, b) => a * b / gcd(a, b);
  // 분수 [분자, 분모] — 항상 약분
  const F = (n, d = 1) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
  const mul = (a, b) => F(a[0] * b[0], a[1] * b[1]);
  const div = (a, b) => F(a[0] * b[1], a[1] * b[0]);
  const num = (a) => a[0] / a[1];
  const near = (a, b) => Math.abs(a - b) < 1e-7;
  const dec = (x) => String(+(+x).toFixed(6));                 // 0.30000000004 방지
  const won = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fr = (n, d) => `<span class="fr"><i>${n}</i><b>${d}</b></span>`;
  // 분수를 대분수 모양으로
  const mix = (a) => { const [n, d] = a; if (d === 1) return String(n); const w = Math.floor(n / d); return (w ? `<span class="wh">${w}</span>` : '') + fr(n - w * d, d); };
  const imp = (a) => a[1] === 1 ? String(a[0]) : fr(a[0], a[1]);
  // 받침에 따라 조사 고르기 (숫자·영어 단위 포함)
  const last = (s) => { s = String(s).replace(/<[^>]+>/g, '').trim(); const c = s[s.length - 1];
    if (/[0-9]/.test(c)) return /[013678]/.test(c) ? (/[178]/.test(c) ? 2 : 1) : 0;   // 2 = ㄹ받침
    const k = c.charCodeAt(0); if (k >= 0xAC00 && k <= 0xD7A3) { const t = (k - 0xAC00) % 28; return t === 8 ? 2 : t ? 1 : 0; } return 0; };
  const J = { eul: (s) => s + (last(s) ? '을' : '를'), i: (s) => s + (last(s) ? '이' : '가'), eun: (s) => s + (last(s) ? '은' : '는'), ro: (s) => s + (last(s) === 1 ? '으로' : '로'), wa: (s) => s + (last(s) ? '과' : '와') };
  // 씨앗 있는 무작위
  function rng(seed) {
    let s = seed >>> 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const r = { f, i: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: (a) => a[Math.floor(f() * a.length)], chance: (p) => f() < p,
      shuffle: (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
      until: (make, ok) => { for (let k = 0; k < 4000; k++) { const v = make(); if (ok(v)) return v; } throw new Error('조건에 맞는 문제를 만들지 못함'); } };
    return r;
  }
  // 답 비교: 칸마다 값이 같은지. v[k] 는 수, 빈 칸은 null
  function same(p, v) { return p.fields.every(f => v[f.k] !== null && near(v[f.k], p.ans[f.k])); }
  const UNITS = [];
  const A = (p) => (G.ART_INLINE || {})[p] || p;               // 한 파일로 묶었을 때는 안에 든 그림을 씀
  G.MR = { A, gcd, lcm, F, mul, div, num, near, dec, won, fr, mix, imp, J, rng, same, UNITS, add: (u) => UNITS.push(u), PI: (G.RULES || {}).pi || 3.14 };
})(typeof window !== 'undefined' ? window : globalThis);

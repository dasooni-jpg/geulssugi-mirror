/* 문제집형 추가 유형 — 공통 도구. 유형 하나는 Q(글, 답, 풀이 줄들, 잘못된 풀이) 를 돌려주는 함수임.
   - 답: 수, 분수 {n,d}, 고르기 {c:[정답, 오답…]}
   - 잘못된 풀이: [틀린 줄 번호(0부터), 틀린 줄…, 까닭]. 있으면 '틀린 풀이 찾기' 유형으로도 씀
   풀이의 '식 = 값' 은 tests/plus.cjs 가 모두 다시 계산함 */
(function (global) {
  'use strict';
  const S = global.DARAM_SVG, T = {}, WHY = {};
  const rnd = () => Math.random(), ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const some = (k, a, b) => { const s = new Set(); while (s.size < k) s.add(ri(a, b)); return [...s]; };
  const until = (make, ok) => { for (let i = 0; i < 20000; i++) { const v = make(); if (ok(v)) return v; } throw new Error('조건에 맞는 수가 없음: ' + ok); };
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }, lcm = (a, b) => a / gcd(a, b) * b;
  const r6 = v => Math.round(v * 1e6) / 1e6, c = v => r6(v).toLocaleString('en-US', { maximumFractionDigits: 6 });
  const fr = (n, d) => `<span class="fr"><span class="n">${n}</span><span class="d">${d}</span></span>`, mx = (w, n, d) => `<span class="mx">${w}${fr(n, d)}</span>`;
  const B = '<span class="blank">?</span>', PI = ' <span class="hint">(원주율: 3.14)</span>';
  /* 이름은 모두 받침 없이 끝나 '가·는·를·와'가 붙음 */
  const NAMES = ['지우', '민서', '하은이', '서준이', '도윤이', '예린이', '수아', '현우', '유나', '태호', '다온이', '시우', '채원이', '준호', '소미', '건우'];
  const who = (k = 1) => k === 1 ? pick(NAMES) : shuffle(NAMES).slice(0, k);
  /* 앞말에 맞는 조사. 숫자는 한자음, 분수는 분자, 단위는 읽는 소리로 판단 */
  function j(s, p) {
    const pair = { 은: ['은', '는'], 이: ['이', '가'], 을: ['을', '를'], 과: ['과', '와'], 으로: ['으로', '로'], 이라: ['이라', '라'], 이고: ['이고', '이고'] }[p];
    let t = String(s); const m = t.match(/class="n">(\d+)<\/span><span class="d">\d+<\/span><\/span>(<\/span>)?$/); t = m ? m[1] : t.replace(/<[^>]+>/g, '').trim();
    const e = t.slice(-1); let b, l = false;
    if (/[가-힣]/.test(e)) { const k = (e.charCodeAt(0) - 44032) % 28; b = k > 0; l = k === 8; }
    else if (/\d/.test(e)) { b = '013678'.includes(e); l = '178'.includes(e); }
    else b = /(kg|g)$/.test(t); // cm·m·L·mL·%·° 는 받침 없음, 그램은 있음
    return s + (p === '으로' && l ? '로' : pair[b ? 0 : 1]);
  }
  /* 분수·소수 계산 */
  const q = (n, d = 1) => { const g = gcd(n, d) * (d < 0 ? -1 : 1); return { n: n / g, d: d / g }; };
  const dec = v => q(Math.round(v * 1e4), 1e4), v = x => x.n / x.d;
  const add = (a, b) => q(a.n * b.d + b.n * a.d, a.d * b.d), sub = (a, b) => q(a.n * b.d - b.n * a.d, a.d * b.d), mul = (a, b) => q(a.n * b.n, a.d * b.d), div = (a, b) => q(a.n * b.d, a.d * b.n);
  /* 보기: 'd' 소수, 'f' 분수(가분수는 대분수로), 'i' 가분수 그대로 */
  const sh = (x, st) => st === 'd' || x.d === 1 ? (st === 'd' ? String(r6(v(x))) : String(x.n)) : st === 'i' || x.n < x.d ? fr(x.n, x.d) : mx(Math.floor(x.n / x.d), x.n % x.d, x.d);
  /* 분수 뒤 조사는 분자를 읽은 소리에 맞춤 (5분의 2를, 5분의 3을) */
  const JF = /((?:<span class="mx">\d+)?<span class="fr"><span class="n">\d+<\/span><span class="d">\d+<\/span><\/span>(?:<\/span>)?)(은|는|이|가|을|를|과|와|으로|로)(?=[ ,.<]|$)/g;
  const JP = { 은: '은', 는: '은', 이: '이', 가: '이', 을: '을', 를: '을', 과: '과', 와: '과', 으로: '으로', 로: '으로' };
  const josa = x => typeof x === 'string' ? x.replace(JF, (z, f, p) => j(f, JP[p])) : Array.isArray(x) ? x.map(josa) : x;
  const Q = (text, ans, sol, bad) => ({ text: josa(text), ans: ans && ans.c ? { ...ans, c: josa(ans.c) } : ans, sol: josa(sol), bad: josa(bad) });
  const box = (...a) => S.dataTable(...a), li = rows => `<br>${rows.map((r, i) => `<span class="bogi">${'㉠㉡㉢㉣㉤'[i]} ${r}</span>`).join('<br>')}`;
  /* 등록. ids 는 주제 하나나 여럿, spec 은 { b, h, t } 마다 유형 함수 목록. f(id) 가 아니라 이미 만들어진 함수 */
  function U(ids, spec) { for (const id of [].concat(ids)) { const t = T[id] = T[id] || { basic: [], hard: [], top: [], extra: [] }; for (const [k, kind] of [['b', 'basic'], ['h', 'hard'], ['t', 'top'], ['x', 'extra']]) t[kind].push(...(spec[k] || []).filter(Boolean)); } }
  /* 옳은 말·틀린 말로 만드는 세 유형: 옳은 것 고르기, 옳지 않은 것 고르기, 옳은 것의 수. F 는 [틀린 말, 까닭] */
  const get = x => typeof x === 'function' ? x() : x;
  const say = (T, F, head) => ({
    one: () => { const f = shuffle(F).slice(0, 3).map(get), t = get(pick(T)); return Q(`${head} 바르게 설명한 것을 고르세요.`, { c: [t, ...f.map(x => x[0])] }, [`'${t}'가 바른 설명입니다.`, ...f.map(x => `'${x[0]}' → ${x[1]}`)]); },
    not: () => { const f = get(pick(F)), t = shuffle(T).slice(0, 3).map(get); return Q(`${head} <u>잘못</u> 설명한 것을 고르세요.`, { c: [f[0], ...t] }, [`'${f[0]}'가 잘못된 설명입니다.`, f[1]]); },
    cnt: () => { const n = ri(1, 3), t = shuffle(T).slice(0, n).map(x => [get(x)]), f = shuffle(F).slice(0, 4 - n).map(get), a = shuffle([...t, ...f]), no = a.map((x, i) => x[1] ? null : '㉠㉡㉢㉣'[i]).filter(Boolean); return Q(`${head} 바르게 설명한 것은 모두 몇 개인가요?${li(a.map(x => x[0]))}`, n, [...a.map((x, i) => x[1] ? `${'㉠㉡㉢㉣'[i]} ${x[1]}` : null).filter(Boolean), `바르게 설명한 것은 ${no.join(', ')}이므로 모두 ${n}개입니다.`]); },
  });
  /* 두 말이 얼마나 비슷한지(두 글자씩 견줌). 틀린 말과 거의 같은 바른 말이 나란히 있으면 답이 드러나므로 뺌 */
  const like = (a, b) => { const g = x => { const t = String(x).replace(/<[^>]+>|\s/g, ''), o = new Set(); for (let i = 0; i + 1 < t.length; i++) o.add(t.slice(i, i + 2)); return o; }, x = g(a), y = g(b); let n = 0; for (const v of x) if (y.has(v)) n++; return n / Math.min(x.size, y.size); };
  /* 옳지 않은 말 하나가 섞인 정리 글. '틀린 풀이 찾기' 로 씀 */
  const note = (T, F, head) => () => { const f = get(pick(F)), t = shuffle(T.map(get)).map(x => [x, like(x, f[0])]).sort((a, b) => a[1] - b[1]).slice(0, Math.max(3, T.length - 2)).map(x => x[0]).sort(() => rnd() - .5).slice(0, 3), at = ri(0, 3); t.splice(at, 0, f[0]); return { note: 1, text: `${head} 정리한 내용입니다.`, lines: josa(t), at, why: josa(f[1]) }; };
  const ST = (id, head, T, F) => {
    const s = say(T, F, head); WHY[id] = F;
    U(id, { b: [s.one, () => { const a = shuffle(F).map(get), o = [...new Set(a.map(x => x[1]))]; return Q(`다음은 ${head} 잘못 설명한 것입니다. 잘못된 까닭으로 알맞은 것을 고르세요.<br><span class="bogi">${a[0][0]}</span>`, { c: o.slice(0, 4) }, [`'${a[0][0]}'에서 잘못된 곳을 찾습니다.`, a[0][1]]); }],
      h: [s.not, s.cnt, () => { const t = shuffle(T).slice(0, 2).map(x => [get(x)]), f = shuffle(F).slice(0, 2).map(get), a = shuffle([...t, ...f]), G = '㉠㉡㉢㉣', ok = a.map((x, i) => x[1] ? '' : G[i]).join(''), all = []; for (let i = 0; i < 4; i++) for (let k = i + 1; k < 4; k++) if (G[i] + G[k] !== ok) all.push(`${G[i]}, ${G[k]}`); return Q(`${head} 바르게 설명한 것끼리 짝 지은 것을 고르세요.${li(a.map(x => x[0]))}`, { c: [[...ok].join(', '), ...shuffle(all).slice(0, 3)] }, [...a.map((x, i) => x[1] ? `${G[i]} ${x[1]}` : null).filter(Boolean), `바르게 설명한 것은 ${[...ok].join(', ')}입니다.`]); }], x: [note(T, F, head)] });
  };
  global.PLUS = { get, WHY, josa, ST, S, T, rnd, ri, pick, shuffle, some, until, gcd, lcm, r6, c, fr, mx, B, PI, who, j, q, dec, v, add, sub, mul, div, sh, Q, box, li, U };
})(typeof window !== 'undefined' ? window : globalThis);

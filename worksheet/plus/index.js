/* 문제집형 추가 유형을 문제 은행(BANK)에 붙임.
   - 글이 겹치던 옛 유형의 자리(SLOTS)에 새 유형을 넣고, 남는 새 유형은 번호 맨 끝에 붙임. 겹치지 않는 옛 유형의 번호는 그대로임
   - BUGS: '틀린 풀이 찾기'로 쓸 수 있는 유형 [종류, 번호]. build-plus.mjs 가 뽑아 보고 정함 */
(function (global, SLOTS, BUGS, VER) {
  'use strict';
  const { T, WHY, shuffle, ri, get, josa } = PLUS, old = global.BANK, KIND = ['basic', 'hard', 'top'];
  const src = (id, k) => k === 'bug' ? (BUGS[id] || []).map(([a, i]) => T[id][a][i]) : ((T[id] || {})[k] || []);
  const map = {};
  for (const id in T) { map[id] = {}; for (const k of [...KIND, 'bug']) { const at = ((SLOTS[id] || {})[k] || []), n = old.typeCount(id, k), own = src(id, k); map[id][k] = { n: n + Math.max(0, own.length - at.length), to: new Map(own.map((f, i) => [i < at.length ? at[i] : n + i - at.length, f])) }; } }
  const plus = (id, k, y) => map[id] && map[id][k] ? map[id][k].to.get(y) : undefined;

  /* 까닭 보기: 맞는 까닭과 말이 많이 겹치면 둘 다 맞는 말이 될 수 있어 뺌 */
  const bi = s => { const t = String(s).replace(/<[^>]+>/g, ' ').replace(/(이므로|입니다|습니다|합니다|해야|않습니다|있습니다|없습니다|때문)/g, ' ').replace(/[^가-힣\s]/g, ' ').split(/\s+/), o = new Set(); for (const w of t) for (let i = 0; i + 1 < w.length; i++) o.add(w.slice(i, i + 2)); return o; };
  const near = (a, b) => { const x = bi(a), y = bi(b); let n = 0; for (const v of x) if (y.has(v)) n++; return n / Math.max(1, Math.min(x.size, y.size)); };
  const nums = s => (String(s).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/,(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) || []);
  function reasons(id, k, why, seen, self) {
    const pool = (WHY[id] || []).map(f => josa(get(f)[1])), has = new Set(nums(seen));
    const from = id => { for (const [a, i] of BUGS[id] || []) { const f = T[id][a][i]; if (f === self || a === 'extra') continue; for (let t = 0; t < 4; t++) { const q = f(); if (q && q.bad) { pool.push(q.bad[q.bad.length - 1]); break; } } } };
    /* 까닭이 모자라면 같은 단원, 그다음 같은 학기의 다른 주제에서 빌림 */
    from(id); for (const cut of [-1, -2]) for (const o of shuffle(Object.keys(BUGS))) if (new Set(pool.filter(x => x !== why)).size < 3 && o !== id && o.slice(0, cut) === id.slice(0, cut)) from(o);
    const uniq = [...new Set(pool)].filter(x => x !== why).map(x => ({ x, s: near(x, why) + (nums(x).every(n => has.has(n)) ? 0 : .35) + Math.random() * .12 })).sort((a, b) => a.s - b.s);
    const out = []; for (const u of uniq) { if (out.length === 3) break; if (out.every(o => near(o, u.x) < .6)) out.push(u.x); } for (const u of uniq) if (out.length < 3 && !out.includes(u.x)) out.push(u.x);
    return out;
  }
  function bug(id, f) {
    let q, lines, at, why, tail;
    for (let i = 0; i < 400; i++) {
      q = f(); if (!q || zero(q.ans)) continue; if (q.note) { lines = q.lines; at = q.at; why = q.why; tail = [`바르게 고치면: ${why}`]; break; } if (!q.bad) continue;
      const b = q.bad, m = b.slice(1, -1); at = b[0]; lines = [...q.sol.slice(0, at), ...m, ...q.sol.slice(at + m.length)]; why = b[b.length - 1]; tail = q.sol;
      if (lines[lines.length - 1] !== q.sol[q.sol.length - 1]) break;
    }
    const rs = shuffle([why, ...reasons(id, 'bug', why, q.text + lines.join(' '), f)]);
    return { text: q.note ? `${q.text} 잘못된 곳을 찾으세요.` : `다음 문제를 푼 과정에서 잘못된 곳을 찾으세요.<br>${q.text}`, input: { type: 'bug', lines, reasons: rs }, answer: { line: at, reason: rs.indexOf(why) }, solution: q.note ? [`${at + 1}번째 줄이 틀렸습니다. ${why}`] : [`${at + 1}번째 줄이 틀렸습니다. ${why}`, ...tail] };
  }
  const zero = a => a === 0 || !!(a && a.d && a.n === 0);
  function normal(id, f) {
    let q = f(); for (let i = 0; i < 40 && (!q || (zero(q.ans) && id !== 'g526c')); i++) q = f(); // 답이 0이 되는 수는 다시 뽑음. 가능성(g526c)은 0도 답임
    const a = q.ans, o = { text: q.text, solution: q.sol };
    if (a && a.c) { const w = a.c.map(String), c = shuffle(w); return { ...o, input: { type: 'choice', options: c }, answer: { i: c.indexOf(w[0]) } }; } // 화면은 보기가 글자일 때만 그릴 수 있음
    if (a && a.d && a.n % a.d) return { ...o, input: { type: 'frac' }, answer: { n: a.n, d: a.d } };
    return { ...o, input: { type: 'num' }, answer: { v: a && a.d ? a.n / a.d : a } };
  }
  const no = name => (id, k, y) => !plus(id, k, y) && y < old.typeCount(id, k) && old[name](id, k, y);
  global.BANK = Object.assign({}, old, {
    VERSION: VER, // 문제가 바뀌면 저절로 달라지는 번호. 저장한 학습지를 다른 브라우저로 옮길 때 같은 판인지 견줌
    typeCount: (id, k) => map[id] && map[id][k] ? map[id][k].n : old.typeCount(id, k),
    makeProblem(id, k, type = 0) { const f = plus(id, k, type); return f ? { topic: id, kind: k, type, ...(k === 'bug' ? bug(id, f) : normal(id, f)) } : old.makeProblem(id, k, type); },
    isPlusType: (id, k, y) => !!plus(id, k, y), isSuneungType: no('isSuneungType'), isStoryType: no('isStoryType'), isEliteType: no('isEliteType'), isExtVisualType: no('isExtVisualType'),
  });
})

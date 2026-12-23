/* 모둠 대결. 선생님 설정에서 켜야 보임. 기기 한 대(전자칠판·태블릿)로 모둠이 차례로 풀어 점수를 겨룸.
   차례가 된 모둠이 하·중·상을 고름 → 틀리면 다른 모둠이 힌트를 보고 한 번 더 도전 → 정답 확인.
   모둠은 번호로만 나타냄. 하던 대결은 이 기기의 브라우저에만 남아 이어서 할 수 있음. */
(function (G) {
const { ORDER, SUBJ, pic, conf, store, shuf, app, sfx, sndBtn, party, label, stop } = G.CORE, { T } = G.FIG, U = G.UNITS, LV = G.LV, L = G.LEVELS;
const on = () => conf('모둠_대결') === 1, clamp = (v, a, b) => Math.min(b, Math.max(a, Math.round(v))), TEAMS = [2, 3, 4, 5, 6], PER = [2, 3, 4, 5, 6, 8];
const name = i => `${i + 1}모둠`, point = lv => conf('대결_점수_' + lv), chance = lv => Math.round(point(lv) * conf('대결_기회점수') / 100);
const saved = v => { const s = store.get(); if (v !== undefined) { s.duel = v; store.set(s); } return s.duel; };
const badge = i => `<i class="gbd t${i}">${i + 1}</i>`;
const frame = (bg, html) => { document.title = '모둠 대결 · 다람이의 6학년 2학기 복습 게임'; app.innerHTML = `<main class="intro duel" style="background-image:url('${pic(bg)}')">${html}</main>`; scrollTo(0, 0); return app.firstElementChild; };
const board = (S, who) => `<ol class="tbd" aria-label="모둠 점수">${S.score.map((p, i) => `<li class="${i === who ? 'cur' : ''}"${i === who ? ' aria-current="true"' : ''}>${badge(i)}<span>${name(i)}</span><b>${p}</b></li>`).join('')}</ol>`;
/* 실수로 눌러도 끝나지 않게 두 번 눌러야 나감 */
const quit = b => { b.onclick = () => { if (b.dataset.sure) return ready(); b.dataset.sure = 1; b.textContent = '정말요? 한 번 더'; setTimeout(() => { delete b.dataset.sure; b.textContent = '그만하기'; }, 3000); }; };

/* ── 준비 화면 ── */
function ready() {
  stop(); G.__duel = { at: 'ready' }; document.body.className = 's-mat';
  const old = saved(), set = store.get().duelSet || {}, pickd = new Set((set.ids || []).filter(id => ORDER.includes(id)));
  let n = clamp(set.n || conf('대결_모둠수'), 2, 6), per = PER.includes(set.per) ? set.per : clamp(conf('대결_문제수'), 1, 10);
  const pers = PER.includes(per) ? PER : [...PER, per].sort((a, b) => a - b), seg = (k, A, v, u) => `<div class="opt2" role="group" data-seg="${k}">${A.map(x => `<button data-v="${x}" aria-pressed="${x === v}">${x}${u}</button>`).join('')}</div>`;
  const el = frame('hub', `<div class="ibar"><button class="ic" data-home>단원 고르기</button>${sndBtn()}</div><section class="icard wide"><h1>모둠 대결</h1><ul><li>차례가 된 모둠이 하·중·상 가운데 하나를 고릅니다. 어려울수록 점수가 큽니다.</li><li>틀리면 다른 모둠에게 기회가 넘어갑니다.</li><li>모둠 친구와 의논한 뒤 답을 누릅니다. 누르는 사람은 차례마다 바꿉니다.</li></ul>
  ${old ? `<div class="keep"><p><b>하던 대결이 있습니다.</b> ${old.n}모둠, ${old.turn} / ${old.n * old.per}번째 차례까지 마쳤습니다.</p><button class="big" data-keep>이어서 하기</button></div>` : ''}
  <h2>모둠 수</h2>${seg('n', TEAMS, n, '모둠')}<h2>한 모둠이 푸는 문제 수</h2>${seg('per', pers, per, '문제')}
  <h2>단원 <small>여러 개를 골라도 됩니다</small></h2>${Object.entries(SUBJ).map(([k, c]) => `<div class="us ${c}"><button class="all" data-all="${k}">${k} 모두</button>${ORDER.filter(id => U[id].subj === k).map(id => `<button data-u="${id}" aria-pressed="${pickd.has(id)}">${typeof U[id].no === 'number' ? U[id].no + '. ' : ''}${T(U[id].name)}</button>`).join('')}</div>`).join('')}
  <p class="sum" role="status"></p><div class="irow"><button class="big" data-start>대결 시작</button></div></section>`), $ = s => el.querySelector(s);
  const draw = () => { el.querySelectorAll('[data-u]').forEach(b => b.setAttribute('aria-pressed', pickd.has(b.dataset.u))); $('[data-start]').disabled = !pickd.size; $('.sum').textContent = !pickd.size ? '단원을 한 개 이상 고르면 시작할 수 있습니다.' : `단원 ${pickd.size}개, 모두 ${n * per}차례입니다.${n * per > pickd.size * 8 ? ' 같은 단계만 고르면 나왔던 문제가 다시 나올 수 있습니다. 단원을 더 고르면 줄어듭니다.' : ''}`; };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.home !== undefined) location.hash = '';
    else if (d.u) { sfx('tap'); pickd.has(d.u) ? pickd.delete(d.u) : pickd.add(d.u); draw(); }
    else if (d.all) { sfx('tap'); const A = ORDER.filter(id => U[id].subj === d.all), full = A.every(id => pickd.has(id)); A.forEach(id => full ? pickd.delete(id) : pickd.add(id)); draw(); }
    else if (d.v) { sfx('tap'); const g = b.parentElement; if (g.dataset.seg === 'n') n = +d.v; else per = +d.v; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }
    else if (d.keep !== undefined) { sfx('tap'); turn(saved()); }
    else if (d.start !== undefined) { sfx('tap'); const ids = ORDER.filter(id => pickd.has(id)), s = store.get(); s.duelSet = { n, per, ids }; store.set(s); begin(n, per, ids); } };
  draw();
}
function begin(n, per, ids) { const S = { n, per, ids, turn: 0, score: Array(n).fill(0), right: Array(n).fill(0), used: { 하: [], 중: [], 상: [] }, miss: [] }; saved(S); turn(S); }

/* 고른 단원의 문항을 겹치지 않게 뽑음. 다 쓰면 처음부터 다시 섞음 */
function drawItem(S, lv) {
  const all = S.ids.flatMap(id => L[id][lv].map((_, i) => id + ':' + i)); let left = all.filter(k => !S.used[lv].includes(k)); if (!left.length) { S.used[lv] = []; left = all; }
  /* 여러 단원이면 적게 나온 단원부터 */
  const cnt = id => S.used[lv].filter(k => k.startsWith(id + ':')).length, few = Math.min(...left.map(k => cnt(k.split(':')[0]))), k = shuf(left.filter(k => cnt(k.split(':')[0]) === few))[0], [id, i] = k.split(':'); S.used[lv].push(k); return { id, r: LV.round(L[id][lv][+i], lv) };
}

/* ── 차례 화면 ── */
function turn(S) {
  if (S.turn >= S.n * S.per) return result(S);
  const t = S.turn % S.n, round = Math.floor(S.turn / S.n); document.body.className = 's-mat';
  const el = frame('hub', `<div class="ibar"><button class="ic" data-quit>그만하기</button>${sndBtn()}</div>${board(S, t)}<section class="icard mid"><p class="ul">${round + 1}바퀴째 / 모두 ${S.per}바퀴</p><h1>${badge(t)} ${name(t)} 차례</h1><p>도전할 단계를 의논해서 고르세요.</p><div class="lv" role="group" aria-label="단계">${LV.ALL.map(l => `<button data-lv="${l}"><b>${l}</b><small>맞히면 ${point(l)}점</small></button>`).join('')}</div></section>`);
  G.__duel = { at: 'turn', t, turn: S.turn, S }; quit(el.querySelector('[data-quit]'));
  el.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { sfx('tap'); ask(S, t, round, b.dataset.lv); });
}

/* ── 문제 화면 ── */
function ask(S, t, round, lv) {
  const { id, r } = drawItem(S, lv), next2 = (t + 1 + round % (S.n - 1)) % S.n, sec = clamp(conf('대결_제한시간'), 0, 600); // 기회를 받는 모둠은 바퀴마다 바뀜
  let who = t, stage = 0, over = false, shown = false, clock = 0;
  document.body.className = SUBJ[U[id].subj]; document.title = '모둠 대결';
  app.innerHTML = `<main class="play duel" style="background-image:url('${pic(id)}')"><header class="hud"><button class="ic" data-quit>그만하기</button><div class="wh"></div><div class="dtm" role="timer"></div>${sndBtn()}</header><div class="bw"></div><section class="panel"><div class="ask"><img class="dm" alt="" src="${pic('p_hi')}"><div class="bub"><span class="tg">${label(U[id])} · ${lv} 단계</span><div class="qq">${r.q}</div></div></div><div class="box"></div><div class="fb" role="status" aria-live="polite"></div></section></main>`; scrollTo(0, 0);
  const el = app.firstElementChild, $ = s => el.querySelector(s), box = $('.box'), fb = $('.fb'), live = () => el.isConnected, face = n => { $('.dm').src = pic('p_' + n); };
  const top = () => { $('.wh').innerHTML = `${badge(who)} <b>${name(who)}</b> ${stage ? '기회' : '차례'} <span>${stage ? chance(lv) : point(lv)}점</span>`; $('.bw').innerHTML = board(S, who); };
  const halt = () => { clearInterval(clock); clock = 0; };
  const go = () => { halt(); if (!sec) return; let left = sec; const show = () => { $('.dtm').textContent = left + '초'; $('.dtm').classList.toggle('hot', left <= 5); }; show(); clock = setInterval(() => { if (!live()) return halt(); left--; show(); if (left <= 0) { halt(); miss('시간이 끝났습니다.'); } }, G.FAST ? 40 : 1000); };
  const miss = (say, msg) => {
    halt(); sfx('no'); face('no');
    if (stage === 0) {
      S.miss.push(`[${label(U[id])}] ${r.why}`); stage = 1; who = next2; box.inert = true; top();
      fb.className = 'fb bad'; fb.innerHTML = `<p><b>${say} ${name(who)}에게 기회가 넘어갑니다!</b> 힌트: ${msg || r.hint || '문제를 다시 읽어 보세요.'}</p><button class="big" data-take>${name(who)} 도전</button>`;
      const b = fb.querySelector('[data-take]'); b.onclick = () => { sfx('tap'); b.remove(); box.inert = false; if (box.querySelector('.num')) { box.innerHTML = ''; G.__duel.ctl = ctl = r.mount(box, done) || {}; } /* 앞 모둠이 쓴 수를 지움 */ face('think'); go(); }; b.focus({ preventScroll: true }); fb.scrollIntoView({ block: 'nearest' });
    } else { shown = true; box.inert = true; fb.className = 'fb bad'; fb.innerHTML = `<p><b>${say}</b> 정답을 함께 확인해요.</p>`; setTimeout(() => { if (live() && !over) ctl.solve(); }, G.FAST ? 5 : 900); }
  };
  const lock = e => { if (!live()) document.removeEventListener('keydown', lock, true); else if (box.inert) e.stopPropagation(); }; // 기회가 넘어가는 동안 숫자판이 글쇠를 가로채지 않게 함
  const done = {
    ok(msg) {
      if (over || !live()) return; over = true; halt(); box.inert = false; box.classList.add('end');
      const add = shown ? 0 : stage ? chance(lv) : point(lv); if (!shown) { S.score[who] += add; S.right[who]++; } S.turn++; saved(S); top(); sfx(shown ? 'tap' : 'ok'); face(shown ? 'think' : 'yes'); $('.dtm').textContent = '';
      fb.className = 'fb good'; fb.innerHTML = `<p><b>${shown ? '정답을 확인해 볼까요?' : `${name(who)} 정답! +${add}`}</b> ${msg || r.why}</p><button class="big" data-next>${S.turn < S.n * S.per ? '다음 차례' : '결과 보기'}</button>`;
      const b = fb.querySelector('[data-next]'); b.onclick = () => { sfx('tap'); turn(S); }; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' });
    },
    no(msg) { if (!over && !shown && !box.inert && live()) miss('아쉬워요.', msg); },
    note(msg) { if (!over && live() && !box.inert) { fb.className = 'fb'; fb.innerHTML = msg ? `<p>${msg}</p>` : ''; } }
  };
  quit($('[data-quit]')); top(); document.addEventListener('keydown', lock, true); let ctl = r.mount(box, done) || {}; G.__duel = { at: 'ask', t, next2, turn: S.turn, lv, id, ctl, S, r }; go();
}

/* ── 결과 화면 ── */
function result(S) {
  saved(null); document.body.className = 's-mat'; const rank = i => 1 + S.score.filter(p => p > S.score[i]).length, tie = i => S.score.filter(p => p === S.score[i]).length > 1, A = S.score.map((_, i) => i).sort((a, b) => S.score[b] - S.score[a] || a - b), W = A.filter(i => rank(i) === 1), max = Math.max(1, ...S.score), rv = [...new Set(S.miss)];
  const all = W.length === S.n; G.__duel = { at: 'end', S, W }; sfx('win'); party(70);
  const el = frame('hub', `<section class="icard mid res2"><img class="rm" alt="" src="${pic('p_win')}"><h1>${all ? '모든 모둠이 같은 점수입니다!' : `${W.map(name).join(', ')} ${W.length > 1 ? '공동 우승!' : '우승!'}`}</h1><ol class="rk">${A.map(i => `<li><em>${tie(i) ? '공동 ' : ''}${rank(i)}위</em>${badge(i)}<span>${name(i)}<small>맞힌 문제 ${S.right[i]}개</small></span><div class="gau"><i class="t${i}" style="width:${S.score[i] / max * 100}%"></i></div><b>${S.score[i]}점</b></li>`).join('')}</ol>${rv.length ? `<h2>함께 다시 볼 내용</h2><ul class="rv">${rv.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p>모든 모둠이 자기 차례의 문제를 맞혔습니다. 풀이 방법을 서로 설명해 보세요.</p>'}<div class="irow"><button class="big" data-again>같은 단원으로 다시</button><button class="sm" data-ready>대결 준비로</button><button class="sm" data-home>단원 고르기</button></div></section>`);
  el.querySelector('[data-again]').onclick = () => begin(S.n, S.per, S.ids); el.querySelector('[data-ready]').onclick = ready; el.querySelector('[data-home]').onclick = () => { location.hash = ''; };
}
G.DUEL = { on, ready };
})(window);

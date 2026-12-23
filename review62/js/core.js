/* 게임 공통 틀: 저장, 소리, 화면 전환, 채점.
   저장하는 것은 단원별 별·점수와 설정값뿐이며, 이 기기의 브라우저에만 남음. 이름 등 개인정보는 받지 않음. */
(function (G) {
const { T } = G.FIG, U = G.UNITS, C0 = G.CONFIG;
const ORDER = ['k0','k1','k2','k3','km','k4','k5','k6','m1','m2','m3','m4','m5','m6','s1','s2','s3','s4','o1','o2','o3'];
const SUBJ = { 국어: 's-kor', 수학: 's-mat', 과학: 's-sci', 사회: 's-soc' };
const GAMES = {};
const A = p => (G.R62_INLINE && G.R62_INLINE[p]) || p;
const pic = n => A('img/' + n + '.webp');
/* ── 저장 ── */
const KEY = 'review62-v1'; let mem = {};
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch (e) { return mem; } }, set(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 기기에서도 게임은 계속됨 */ } } };
const conf = k => { const s = store.get().conf || {}; return Number.isFinite(s[k]) ? s[k] : C0[k]; };
const setConf = o => { const s = store.get(); s.conf = o; store.set(s); };
const key = (id, lv) => lv && lv !== '중' ? id + '-' + lv : id; // 중 단계의 기록은 난이도가 없을 때의 기록과 함께 씀
const best = id => (store.get().best || {})[id] || { star: 0, score: 0 };
const saveBest = (id, star, score) => { const s = store.get(); s.best = s.best || {}; const b = best(id); const nw = score > b.score; s.best[id] = { star: Math.max(star, b.star), score: Math.max(score, b.score) }; store.set(s); return nw; };
/* ── 무작위 (주소에 ?seed=숫자 를 붙이면 같은 문제가 나옴: 시험용) ── */
const sd = /[?&]seed=(\d+)/.exec(location.search); let st = sd ? +sd[1] >>> 0 : 0;
const rnd = sd ? () => { st = (st + 0x6D2B79F5) >>> 0; let t = st; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; } : Math.random;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const some = (a, n) => shuf(a).slice(0, n);
/* ── 받침에 맞는 조사 ── */
const bat = w => { const c = w.replace(/[^가-힣0-9]/g, '').slice(-1); if (/\d/.test(c)) return '013678'.includes(c); return c ? (c.charCodeAt(0) - 0xAC00) % 28 > 0 : false; };
const J = (w, a, b) => w + (bat(w) ? a : b);
const N = n => String(n).replace(/\B(?=(\d{3})+$)/g, ','); // 큰 수에 쉼표
/* ── DOM ── */
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const app = document.getElementById('app');
const wait = ms => new Promise(r => setTimeout(r, G.FAST ? Math.min(ms, 5) : ms));
/* ── 소리 (파일 없이 바로 만듦) ── */
let ac = null;
const tone = (f, t, d, type = 'sine', v = .12) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, ac.currentTime + t); g.gain.linearRampToValueAtTime(v, ac.currentTime + t + .012); g.gain.exponentialRampToValueAtTime(.0008, ac.currentTime + t + d); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + d + .02); };
const soundOn = () => { const s = store.get().sound; return s === undefined ? !!conf('소리') : !!s; };
const sfx = k => { if (!soundOn()) return; try { ac = ac || new (G.AudioContext || G.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); ({ tap: () => tone(620, 0, .07, 'triangle', .07), ok: () => [660, 880, 1175].forEach((f, i) => tone(f, i * .08, .22, 'triangle')), no: () => { tone(260, 0, .16, 'sine', .12); tone(208, .13, .24, 'sine', .12); }, win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .11, .4, 'triangle')) }[k] || (() => {}))(); } catch (e) { /* 소리를 못 내는 기기는 조용히 진행 */ } };
const toggleSound = () => { const s = store.get(); s.sound = soundOn() ? 0 : 1; store.set(s); sfx('ok'); };
const sndBtn = () => `<button class="ic" data-snd aria-pressed="${soundOn()}">소리 ${soundOn() ? '켜짐' : '꺼짐'}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-snd]'); if (b) { toggleSound(); b.setAttribute('aria-pressed', soundOn()); b.textContent = '소리 ' + (soundOn() ? '켜짐' : '꺼짐'); } });
/* ── 종이 꽃가루 ── */
const calm = G.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function party(n = 46) { if (calm) return; const b = h('<div class="party" aria-hidden="true"></div>'); for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${['#ffc93c', '#ff6b81', '#4da3ff', '#3ecf8e', '#a78bfa'][i % 5]};animation-delay:${Math.random() * .5}s;animation-duration:${1.7 + Math.random() * 1.3}s;transform:rotate(${Math.random() * 360}deg)`; b.append(s); } document.body.append(b); setTimeout(() => b.remove(), 3600); }
const label = u => typeof u.no === 'number' ? `${u.subj} ${u.no}단원` : `${u.subj} ${u.no} 단원`;
const define = (id, g) => { GAMES[id] = g; };

/* ── 단원 게임 한 판 ── */
function intro(id) {
  const u = U[id], g = GAMES[id], on = G.LV.on(); let lv = on ? G.LV.last() : ''; const rec = () => { const b = best(key(id, lv)); return b.score ? `<span class="bst">${lv ? lv + ' 단계' : '내'} 최고 기록 ${b.score}점 ${stars(b.star)}</span>` : ''; };
  document.body.className = SUBJ[u.subj]; document.title = g.name + ' · ' + u.name;
  app.innerHTML = `<main class="intro" style="background-image:url('${pic(id)}')"><div class="ibar"><button class="ic" data-home>단원 고르기</button>${sndBtn()}</div><section class="icard"><p class="ul">${label(u)} ${T(u.name)}</p><h1>${g.name}</h1><p class="story">${T(g.story)}</p><ul>${g.how.map(x => `<li>${T(x)}</li>`).join('')}</ul>${on ? G.LV.pickHtml(lv) : ''}<div class="irow"><button class="big" data-go>시작하기</button><span data-rec>${rec()}</span></div></section></main>`;
  app.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { sfx('tap'); lv = b.dataset.lv; G.LV.last(lv); app.querySelectorAll('[data-lv]').forEach(x => x.setAttribute('aria-pressed', x === b)); app.querySelector('[data-rec]').innerHTML = rec(); });
  app.querySelector('[data-home]').onclick = () => { location.hash = ''; };
  app.querySelector('[data-go]').onclick = () => { sfx('tap'); play(id, lv); };
  scrollTo(0, 0);
}
const stars = n => `<span class="stars" role="img" aria-label="별 ${n}개">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}"><path d="M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.8l-6.1 3.3 1.2-6.9-5-4.8 6.9-.9z"/></svg>`).join('')}</span>`;
let token = 0;
async function play(id, lv = '') {
  const my = ++token, u = U[id], g = GAMES[id], W = G.W;
  let R = lv ? G.LV.mix(id, lv, g.rounds()) : g.rounds(); const nq = Math.min(8, Math.max(0, conf('마무리_낱말퀴즈')));
  R = R.concat(some(u.words, nq).map(w => ({ tag: '낱말 퀴즈', q: `<b class="def">${T(w[1])}</b>이 뜻에 맞는 낱말은 무엇일까요?`, why: `‘${T(w[1])}’에 알맞은 낱말은 <b>${T(w[0])}</b>입니다.`, review: w[0], mount: W.choice([w[0], ...some(u.words.filter(v => v !== w).map(v => v[0]), 3)]) })));
  let score = 0, combo = 0, first = 0; const miss = [];
  app.innerHTML = `<main class="play" style="background-image:url('${pic(id)}')"><header class="hud"><button class="ic" data-quit>그만하기</button><div class="bar" role="progressbar" aria-label="진행" aria-valuemin="0" aria-valuemax="${R.length}"><i></i></div><div class="cnt"></div><div class="sc" aria-live="off"><b>0</b>점</div>${sndBtn()}</header><section class="panel"><div class="ask"><img class="dm" alt="" src="${pic('p_hi')}"><div class="bub"><span class="tg"></span><div class="qq"></div></div></div><div class="box"></div><div class="fb" role="status" aria-live="polite"></div></section></main>`;
  const $ = s => app.querySelector(s), face = n => { $('.dm').src = pic('p_' + n); };
  $('[data-quit]').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말요? 한 번 더'; setTimeout(() => { delete b.dataset.sure; b.textContent = '그만하기'; }, 3000); return; } token++; intro(id); }; // 실수로 눌러도 끝나지 않게 두 번 눌러야 나감
  scrollTo(0, 0);
  for (let i = 0; i < R.length; i++) {
    const r = R[i]; if (my !== token) return;
    $('.bar i').style.width = i / R.length * 100 + '%'; $('.bar').setAttribute('aria-valuenow', i); $('.cnt').textContent = `${i + 1} / ${R.length}`;
    $('.tg').textContent = r.tag; $('.qq').innerHTML = r.q; face(r.tag === '낱말 퀴즈' ? 'think' : 'hi'); const fb = $('.fb'); fb.className = 'fb'; fb.innerHTML = ''; const box = $('.box'); box.className = 'box'; box.innerHTML = '';
    let wrong = 0, shown = false, over = false;
    await new Promise(next => {
      const done = {
        ok(msg) {
          if (over || my !== token) return; over = true; box.classList.add('end');
          const clean = !wrong && !shown; if (clean) { first++; combo++; } else { combo = 0; miss.push(r); }
          const add = r.free ? conf('점수_첫번에') : shown ? 0 : clean ? conf('점수_첫번에') + Math.min(conf('연속_보너스_최대'), conf('연속_보너스') * (combo - 1)) : conf('점수_다시');
          score += add; $('.sc b').textContent = score; sfx(shown ? 'tap' : 'ok'); face(shown ? 'think' : 'yes');
          fb.className = 'fb good'; fb.innerHTML = `<p><b>${shown ? '정답을 확인해 볼까요?' : clean ? (combo > 1 ? `${combo}번 연속 정답!` : '정답입니다!') : '다시 풀어 맞혔어요!'}${add ? ` +${add}` : ''}</b> ${msg || r.why || ''}</p><button class="big" data-next>${i + 1 < R.length ? '다음' : '결과 보기'}</button>`;
          const b = fb.querySelector('[data-next]'); b.onclick = () => { sfx('tap'); next(); }; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' });
        },
        no(msg) {
          if (over || my !== token) return; wrong++; combo = 0; sfx('no'); face('no');
          const can = wrong >= conf('정답보기_횟수'); fb.className = 'fb bad'; fb.innerHTML = `<p><b>다시 생각해 보세요.</b> ${msg || r.hint || ''}</p>${can ? '<button class="sm" data-show>정답 보기</button>' : ''}`;
          fb.classList.remove('jig'); void fb.offsetWidth; fb.classList.add('jig'); fb.scrollIntoView({ block: 'nearest' });
          const b = fb.querySelector('[data-show]'); if (b) b.onclick = async () => { b.disabled = true; shown = true; await ctl.solve(); };
        },
        note(msg) { if (!over && my === token) { fb.className = 'fb'; fb.innerHTML = msg ? `<p>${msg}</p>` : ''; } }
      };
      const ctl = r.mount(box, done) || {}; G.__ctl = { ...ctl, tag: r.tag, i, n: R.length, next: () => { const b = fb.querySelector('[data-next]'); if (b) b.click(); }, over: () => over };
    });
  }
  if (my !== token) return;
  const rate = Math.round(first / R.length * 100), star = rate >= conf('별3_기준') ? 3 : rate >= conf('별2_기준') ? 2 : 1, rec = saveBest(key(id, lv), star, score);
  const seen = new Set(), rv = miss.filter(r => { const k = r.review || r.why; if (!k || seen.has(k)) return false; seen.add(k); return true; });
  sfx('win'); party(star * 26); G.__ctl = { end: true, star, score, rate };
  app.innerHTML = `<main class="intro res" style="background-image:url('${pic(id)}')"><section class="icard"><img class="rm" alt="" src="${pic('p_win')}"><p class="ul">${label(u)} ${T(u.name)}${lv ? ` · ${lv} 단계` : ''}</p><h1>${g.end || g.name + ' 완료!'}</h1>${stars(star)}<p class="rs"><b>${score}</b>점 ${rec ? '<span class="new">새 기록</span>' : ''}</p><p>${R.length}문제 가운데 ${first}문제를 한 번에 맞혔습니다.</p>${rv.length ? `<h2>다시 볼 내용</h2><ul class="rv">${rv.map(r => `<li>${r.why}</li>`).join('')}</ul>` : '<p>모든 문제를 한 번에 해결했습니다. 친구에게 풀이 방법을 설명해 보세요.</p>'}<div class="irow"><button class="big" data-again>다시 하기</button>${lv ? '<button class="sm" data-level>난이도 바꾸기</button>' : ''}<button class="sm" data-home>단원 고르기</button></div></section></main>`;
  app.querySelector('[data-again]').onclick = () => play(id, lv); const lb = app.querySelector('[data-level]'); if (lb) lb.onclick = () => intro(id); app.querySelector('[data-home]').onclick = () => { location.hash = ''; };
  scrollTo(0, 0);
}
const stop = () => { token++; };
G.CORE = { N, ORDER, SUBJ, GAMES, define, pic, conf, setConf, store, best, key, rnd, ri, pick, shuf, some, J, h, app, wait, sfx, sndBtn, stars, party, label, intro, play, stop, calm };
})(window);

// 전자칠판 화면 — 별명과 개인 정답률은 서버가 아예 보내지 않음
import { $, el, tr, en, castle, button, fill, teamName, tag, mmss, api, left, since, connect, makeMap, problemView, solutionView, rankView, qr, store } from './common.js';
import { unlock, sfx, bgm, playing, level } from './audio.js';
import { fullButton } from './screen.js';
import { runAward, stopAward } from './award.js';

let S = null, news = 0, ended = false, count = 0, was = '', second = 0; const map = makeMap($('#map'));
const show = id => ['none', 'lobby', 'game', 'award', 'end'].forEach(function (k) { $('#' + k).hidden = k !== id; });
function ask(t) { show('none'); $('#msg').textContent = tr(t || ''); }
$('#find').onsubmit = async function (e) { e.preventDefault(); const r = $('#num').value.replace(/\D/g, ''), v = await api('/api/room?room=' + r); if (v.error) ask(v.error); else location.search = '?room=' + r + en; };

function draw() {
  if (S.phase === 'lobby') { show('lobby'); fill($('#lteams'), S.teams.map(function (t, i) { const d = el('div'), x = tag(i); x.textContent = tr(teamName(i) + ' ' + t.size + '명'); d.appendChild(castle(i)); d.appendChild(x); return d; })); return; }
  if (S.phase === 'end') { if (!ended) { ended = true; finish(); if (was && was !== 'end' && S.ranks.length) ceremony(); else show('end'); } return; }
  show('game'); map.draw(S);
  const max = Math.max.apply(null, S.teams.map(t => t.score).concat(20));
  fill($('#scores'), S.teams.map(function (t, i) { const r = el('div', 'sc'), b = el('div', 'bar'), f = el('i', 'tm' + i); f.style.width = t.score / max * 100 + '%'; b.appendChild(f); r.appendChild(castle(i)); r.appendChild(tag(i)); r.appendChild(b); r.appendChild(el('b', 'num', t.score)); return r; }));
  S.log.forEach(function (l) {
    if (l.id <= news) return; news = l.id;
    const t = l.kind === 'star' ? teamName(l.team) + '이 별 칸을 차지했어요 (+3칸)' : l.kind === 'explain' ? teamName(l.team) + '이 별 칸 풀이를 설명하고 있어요' : l.kind === 'comeback' ? teamName(l.team) + '이 역전 시간에 1칸을 더 얻었어요' : l.kind === 'bonus' ? teamName(l.team) + ' 모두 정답! 1칸을 더 얻었어요' : l.from >= 0 ? teamName(l.team) + '이 ' + teamName(l.from) + ' 땅을 빼앗았어요' : '';
    if (t) $('#news').textContent = tr(t);
  });
  const stop = tr('잠깐 멈췄어요'); if (S.phase === 'pause') $('#news').textContent = stop; else if (was === 'pause' && $('#news').textContent === stop) $('#news').textContent = '';
  tick();
}
function finish() {
  const r = rankView(S.ranks); r.classList.add('ranks'); fill($('#ranks'), [S.ranks.length ? r : el('p', '', '참가한 모둠이 없어요.')]); $('#again').hidden = !S.ranks.length;
  fill($('#review'), S.review.length ? S.review.map(function (v, i) {
    const c = el('article', 'card stack'), top = el('div', 'top'); top.appendChild(el('span', '', (i + 1) + '. ' + v.topic)); top.appendChild(el('span', 'num', '틀린 답 ' + v.wrong + '번 / 푼 답 ' + (v.right + v.wrong) + '번')); c.appendChild(top); c.appendChild(problemView(v.problem));
    const s = solutionView(v.problem, v.answer, v.solution); s.hidden = true; const b = button('풀이 보기', 'btn', function () { s.hidden = !s.hidden; b.textContent = tr(s.hidden ? '풀이 보기' : '풀이 숨기기'); }); c.appendChild(b); c.appendChild(s); return c;
  }) : [el('p', 'card', '틀린 문제가 하나도 없어요.')]);
}
function ceremony() { $('#skip').textContent = tr('건너뛰기'); show('award'); runAward($('#stage'), S.ranks, S.awards || [], () => on.sfx); music(); }
$('#skip').onclick = function () { stopAward(); show('end'); music(); }; $('#again').onclick = ceremony;

/* 소리: 처음에는 꺼져 있고, 선생님이 켜면 이 컴퓨터가 기억함 */
const on = store.get('localStorage', 'mathland-board') || { bgm: false, sfx: false };
const ring = n => { if (on.sfx) sfx(n); };
function mark() { [['bgm', '음악'], ['sfx', '효과음']].forEach(function (x) { const b = $('#' + x[0]); b.textContent = tr(x[1] + (on[x[0]] ? ' 끄기' : ' 켜기')); b.setAttribute('aria-pressed', on[x[0]]); }); }
function music() { // 남은 시간에 따라 차분 → 긴박 → 결승으로 바뀜
  let m = ''; if (on.bgm && S) { const p = S.limit ? left(S) / S.limit : 1; m = S.phase === 'lobby' ? 'wait' : S.phase === 'play' ? (p > .6 ? 'calm' : p > .2 ? 'tense' : 'final') : S.phase === 'end' && !$('#award').hidden ? 'award' : ''; } bgm(m);
}
['bgm', 'sfx'].forEach(function (k) { $('#' + k).onclick = function () { on[k] = !on[k]; store.set('localStorage', 'mathland-board', on); if (on[k]) unlock(); mark(); music(); if (k === 'sfx') setTimeout(function () { ring('pick'); }, 80); }; });
document.addEventListener('click', function () { if (on.bgm || on.sfx) { unlock(); music(); } }); // 새로고침한 뒤 첫 누름에 다시 소리가 남
mark(); fullButton($('#full'));
window.soundCheck = () => level().then(v => ({ mood: playing(), level: v }));
function sounds(b) {
  const n = b.teams.reduce((s, t) => s + t.size, 0);
  if (was && was !== b.phase) { if (was === 'lobby') ring('start'); else if (b.phase !== 'end') ring(b.phase === 'pause' ? 'pause' : 'resume'); }
  else if (b.phase === 'lobby' && was && n > count) ring('join');
  else { const l = b.log.filter(x => x.id > news), has = k => l.some(x => x.kind === k); if (was && l.length) ring(has('star') ? 'star' : has('explain') ? 'explain' : has('bonus') || has('comeback') ? 'bonus' : l.some(x => x.from >= 0 && x.from !== x.team) ? 'steal' : 'take'); }
  count = n;
}
function tick() {
  const s = Math.ceil(left(S) / 1000), rally = S.phase === 'play' && S.comebackMs > 0 && left(S) <= S.comebackMs, r = $('#rally'); if (rally && r.hidden) ring('rally'); r.hidden = !rally; r.textContent = tr('역전 시간! 칸이 가장 적은 모둠은 정답마다 1칸 더');
  if (S.phase === 'play' && s !== second && s <= 10 && s > 0) ring('tick'); second = s; music();
  const ms = left(S), t = $('#time'); t.textContent = mmss(ms); t.classList.toggle('hot', S.phase === 'play' && ms < 60000); }
setInterval(function () { if (!S || $('#game').hidden) return; tick(); if (S.phase === 'play' && since(S) > 400) map.tick(); }, 250);

const m = /[?&]room=(\d{6})/.exec(location.search);
if (!m) ask(); else { $('#code').textContent = m[1]; $('#addr').textContent = location.host; $('#lqr').appendChild(qr(location.origin + '/?room=' + m[1] + en)); connect(m[1], { role: 'board' }, { state(s) { S = s; sounds(s); draw(); was = s.phase; music(); }, gone() { ask('방을 찾을 수 없어요'); }, closed() { bgm(''); if (!ended) { S = null; ask('방이 닫혔어요'); } } }); }

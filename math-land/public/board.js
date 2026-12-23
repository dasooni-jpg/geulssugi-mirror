// 전자칠판 화면 — 별명과 개인 정답률은 서버가 아예 보내지 않음
import { $, el, button, fill, teamName, tag, mmss, api, left, since, connect, makeMap, problemView, solutionView, rankView } from './common.js';

let S = null, news = 0, ended = false; const map = makeMap($('#map'));
const show = id => ['none', 'lobby', 'game', 'end'].forEach(function (k) { $('#' + k).hidden = k !== id; });
function ask(t) { show('none'); $('#msg').textContent = t || ''; }
$('#find').onsubmit = async function (e) { e.preventDefault(); const r = $('#num').value.replace(/\D/g, ''), v = await api('/api/room?room=' + r); if (v.error) ask(v.error); else location.search = '?room=' + r; };

function draw() {
  if (S.phase === 'lobby') { show('lobby'); fill($('#lteams'), S.teams.map(function (t, i) { const x = tag(i); x.textContent = teamName(i) + ' ' + t.size + '명'; return x; })); return; }
  if (S.phase === 'end') { if (!ended) { ended = true; show('end'); finish(); } return; }
  show('game'); map.draw(S);
  const max = Math.max.apply(null, S.teams.map(t => t.score).concat(20));
  fill($('#scores'), S.teams.map(function (t, i) { const r = el('div', 'sc'), b = el('div', 'bar'), f = el('i', 'tm' + i); f.style.width = t.score / max * 100 + '%'; b.appendChild(f); r.appendChild(tag(i)); r.appendChild(b); r.appendChild(el('b', 'num', t.score)); return r; }));
  S.log.forEach(function (l) {
    if (l.id <= news) return; news = l.id;
    const t = l.kind === 'star' ? teamName(l.team) + '이 별 칸을 차지했어요 (+3칸)' : l.kind === 'explain' ? teamName(l.team) + '이 별 칸 풀이를 설명하고 있어요' : l.kind === 'bonus' ? teamName(l.team) + ' 모두 정답! 1칸을 더 얻었어요' : l.from >= 0 ? teamName(l.team) + '이 ' + teamName(l.from) + ' 땅을 빼앗았어요' : '';
    if (t) $('#news').textContent = t;
  });
  if (S.phase === 'pause') $('#news').textContent = '잠깐 멈췄어요';
  tick();
}
function finish() {
  const r = rankView(S.ranks); r.classList.add('ranks'); fill($('#ranks'), [r]);
  fill($('#review'), S.review.length ? S.review.map(function (v, i) {
    const c = el('article', 'card stack'), top = el('div', 'top'); top.appendChild(el('span', '', (i + 1) + '. ' + v.topic)); top.appendChild(el('span', 'num', '틀린 답 ' + v.wrong + '번 / 푼 답 ' + (v.right + v.wrong) + '번')); c.appendChild(top); c.appendChild(problemView(v.problem));
    const s = solutionView(v.problem, v.answer, v.solution); s.hidden = true; const b = button('풀이 보기', 'btn', function () { s.hidden = !s.hidden; b.textContent = s.hidden ? '풀이 보기' : '풀이 숨기기'; }); c.appendChild(b); c.appendChild(s); return c;
  }) : [el('p', 'card', '틀린 문제가 하나도 없어요.')]);
}
function tick() { const ms = left(S), t = $('#time'); t.textContent = mmss(ms); t.classList.toggle('hot', S.phase === 'play' && ms < 60000); }
setInterval(function () { if (!S || $('#game').hidden) return; tick(); if (S.phase === 'play' && since(S) > 400) map.tick(); }, 250);

const m = /[?&]room=(\d{6})/.exec(location.search);
if (!m) ask(); else { $('#code').textContent = m[1]; $('#addr').textContent = location.host; connect(m[1], { role: 'board' }, { state(s) { S = s; draw(); }, gone() { ask('방을 찾을 수 없어요'); }, closed() { if (!ended) ask('방이 닫혔어요'); } }); }

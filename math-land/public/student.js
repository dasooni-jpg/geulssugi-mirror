// 학생 화면
import { $, el, tr, own, castle, pet, html, button, fill, teamName, mmss, store, api, since, left, connect, makeMap, problemView, solutionView, rankView } from './common.js';
import { unlock, sfx } from './audio.js';
import { fullButton, goFull, touch, askLandscape } from './screen.js';
import { openGuide, closeGuide, guiding } from './guide.js';

const KIND = { basic: '기본 문제', hard: '도전 문제', bug: '수상한 풀이' };
let team = null, info = null, link = null, S = null, busy = false, last = null, entry = null, shown = '', msg = '', soundOn = false, resting = false; const opened = {};
const map = makeMap($('#map'), pick);

/* ── 들어가기 ── */
const say = t => { $('#joinMsg').textContent = tr(t || ''); };
let looked = '';
async function look() { // 방 번호를 다 적으면 모둠 고르기를 보여 줌
  const room = $('#room').value.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/\D/g, ''); $('#room').value = room;
  if (room.length !== 6) { info = null; looked = ''; $('#teamPick').hidden = true; return; }
  const first = looked !== room; looked = room;
  const r = await api('/api/room?room=' + room); if (looked !== room) return;
  if (r.error) { info = null; $('#teamPick').hidden = true; say(r.error); return; }
  if (first) { say(''); team = null; } info = r;
  if (r.phase === 'end') say('이미 끝난 게임이에요');
  $('#teamPick').hidden = !(r.assign === 'pick' && r.phase === 'lobby');
  fill($('#teams'), r.sizes.map(function (n, t) {
    const b = button(teamName(t), 'tm tm' + t, function () { team = t; Array.from($('#teams').children).forEach(function (x, i) { x.setAttribute('aria-pressed', i === t); }); say(''); });
    b.insertBefore(castle(t), b.firstChild); b.appendChild(el('small', '', n >= r.cap ? '자리 없음' : n + '명')); b.disabled = n >= r.cap; b.setAttribute('aria-pressed', team === t); return b;
  }));
}
$('#room').oninput = look;
let touched = Date.now(); ['pointerdown', 'keydown'].forEach(function (k) { document.addEventListener(k, function () { touched = Date.now(); }, true); });
setInterval(function () { if (!$('#join').hidden && info && !document.hidden && Date.now() - touched < 600000) look(); }, 4000); // 10분 동안 만지지 않은 화면은 묻기를 멈춤
$('#joinForm').onsubmit = async function (e) {
  e.preventDefault(); if (busy) return;
  const room = $('#room').value, name = $('#name').value.trim();
  if (room.length !== 6) return say('방 번호 6자리를 적어 주세요');
  if (!name) return say('별명이나 번호를 적어 주세요');
  if (!$('#teamPick').hidden && team === null) return say('모둠을 골라 주세요');
  if (touch()) goFull();
  busy = true; $('#enter').disabled = true; const r = await api('/api/join', { room, name, team }); busy = false; $('#enter').disabled = false;
  if (r.error) { say(r.error); look(); return; }
  enter({ room, token: r.token });
};
function enter(id) {
  store.set('sessionStorage', 'mathland', id); store.set('localStorage', 'mathland', id);
  $('#join').hidden = true; $('#play').hidden = false; S = null; last = null; shown = ''; msg = ''; busy = false;
  fill($('#panel'), [el('p', 'muted', '방에 들어가는 중이에요')]); if (touch()) askLandscape();
  link = connect(id.room, { role: 'student', token: id.token }, {
    state(s) { const before = S; S = s; sounds(before, s); draw(); if (s.phase === 'lobby' && store.get('sessionStorage', 'mathland-guide') !== id.room) { store.set('sessionStorage', 'mathland-guide', id.room); openGuide(); } },
    gone() { out('방에서 나왔어요. 다시 들어올 수 있어요'); },
    closed() { out('선생님이 방을 닫았어요'); },
  });
}
function out(text) { closeGuide(); S = null; looked = ''; team = null; store.set('sessionStorage', 'mathland-guide', null); store.set('sessionStorage', 'mathland-tall', null); const turn = $('#rotate'); if (turn) turn.remove(); store.set('sessionStorage', 'mathland', null); store.set('localStorage', 'mathland', null); $('#play').hidden = true; $('#join').hidden = false; $('#resume').hidden = true; $('#room').value = ''; info = null; $('#teamPick').hidden = true; say(text); }

/* ── 놀이 ── */
const act = async function (m) { if (busy) return null; busy = true; const r = await link.send(m); busy = false; return r; };
async function pick(cell) {
  if (!S || S.phase !== 'play' || S.me.aim) return;
  if (S.me.can.indexOf(cell) < 0) {
    const o = S.owner[cell]; msg = tr(o === S.me.team ? '이미 우리 땅이에요' : S.base.indexOf(cell) >= 0 ? '본부는 빼앗을 수 없어요' : S.star.indexOf(cell) >= 0 && o >= 0 ? '주인이 정해진 별 칸이에요' : '빛나는 칸을 골라 주세요'); ring('no'); draw(true); return;
  }
  const r = await act({ t: 'target', cell }); if (!r) return;
  if (r.error) { msg = r.error; draw(true); } else { msg = ''; last = null; ring('pick'); }
}
async function charge() { const r = await act({ t: 'target', cell: null }); if (!r) return; if (r.error) { msg = r.error; draw(true); } else { msg = ''; last = null; } }
async function tell(m) { const r = await act(m); if (r) { msg = r.error || ''; draw(true); } } // 안 되면 까닭을 보여 줌
async function submit() {
  const p = S.me.problem, a = entry; if (!p) return;
  const v = p.input.type === 'num' ? { v: a.v } : p.input.type === 'frac' ? { n: a.n, d: a.d } : p.input.type === 'choice' ? { i: a.i } : { line: a.line, reason: a.reason };
  const star = S.me.aim.kind === 'bug', r = await act({ t: 'answer', answer: v }); if (!r) return;
  if (r.error) { msg = r.error; draw(true); return; }
  msg = ''; last = r; last.star = star; last.until = performance.now() + (r.restMs || 0); ring(r.result === 'right' ? 'right' : 'wrong'); draw(true);
}
function rightText(r) {
  let t = tr(r.wait ? '맞았어요. 이제 모둠 친구에게 어디가 왜 틀렸는지 설명해 주세요.' : !r.got || r.got.cell === undefined ? '맞았어요. 지금은 더 얻을 땅이 없어요.'
    : !r.got.now ? '맞았어요. 보호 시간이 끝나면 그 칸을 차지해요.' : r.got.swap ? '맞았어요. 그 칸은 주인이 바뀌어서 맞닿은 다른 칸을 얻었어요.' : r.star ? '맞았어요. 별 칸을 차지해서 3칸을 얻었어요.' : '맞았어요. 1칸을 얻었어요.');
  if (r.comeback) t += ' ' + tr(r.comeback.now ? '역전 시간이라 1칸을 더 얻었어요.' : '역전 시간이라 보호가 끝나면 1칸을 더 차지해요.'); if (r.bonus !== undefined) t += ' ' + tr('모둠원이 모두 맞혀서 1칸을 더 얻었어요.');
  return t;
}

/* 답 넣는 곳 */
function newEntry(p) { return p.input.type === 'num' ? { v: '', on: 'v' } : p.input.type === 'frac' ? { n: '', d: '', on: 'n' } : p.input.type === 'choice' ? { i: null } : { line: null, reason: null }; }
function press(k) {
  if (!entry || !entry.on) return; const f = entry.on; let v = entry[f];
  if (k === 'del') v = v.slice(0, -1); else if (k === '.') { if (f === 'v' && v.indexOf('.') < 0) v += '.'; } else if (v.length < 10) v += k;
  entry[f] = v; msg = ''; ring('key'); paint();
}
function focusOn(f) { entry.on = f; paint(); }
function paint() { // 고른 것과 적은 것만 다시 그림
  Array.from(document.querySelectorAll('[data-f]')).forEach(function (b) { const f = b.dataset.f; b.textContent = entry[f]; b.classList.toggle('on', entry.on === f); });
  Array.from(document.querySelectorAll('[data-g]')).forEach(function (b) { const on = entry[b.dataset.g] === Number(b.dataset.i); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const two = document.querySelector('.bugged'); if (two) two.classList.toggle('two', entry.line !== null);
  const m = $('#pmsg'); if (m) { m.textContent = msg; m.hidden = !msg; }
}
function slot(f, name) { const b = button('', 'slot', function () { focusOn(f); }); b.dataset.f = f; b.dataset.hint = tr(name); b.setAttribute('aria-label', tr(name)); return b; }
const PHONE = window.matchMedia('(max-width: 520px), (max-height: 480px) and (min-aspect-ratio: 11/10)'); // student.css 와 같은 조건
function group(name, list, title) {
  const box = el('div', 'lines' + (list.length === 4 && list.every(function (t) { return t.indexOf('<span class="pic">') === 0; }) ? ' pics' : '')); box.setAttribute('role', 'group'); box.setAttribute('aria-label', tr(title));
  list.forEach(function (t, i) { const b = html('button', 'line', '<b class="i">' + (i + 1) + '</b>' + t); b.type = 'button'; b.dataset.g = name; b.dataset.i = i; b.onclick = function () {
    const step = name === 'line' && PHONE.matches; if (step && entry.line === i) { entry.line = null; entry.reason = null; } else entry[name] = i;
    msg = ''; ring('key'); paint(); if (step) { const p = $('#panel'); map.fit(); p.scrollTop = p.scrollHeight; }
  }; box.appendChild(b); }); return box;
}
function solveView() {
  const p = S.me.problem, aim = S.me.aim, box = el('div', 'solve'), typed = p.input.type === 'num' || p.input.type === 'frac', foot = typed ? el('div', 'keys') : box, meta = el('div', 'meta');
  meta.appendChild(el('span', 'kind ' + p.kind, aim.cell === null ? '힘 모으기' : KIND[p.kind])); meta.appendChild(el('span', 'small muted', p.topicName)); box.appendChild(meta);
  box.appendChild(html('div', 'q', p.text));
  if (p.input.type === 'bug') { // 휴대전화에서는 줄을 고르면 까닭이 나옴 (student.css 의 .two)
    const a = el('div', 'step pickLine'), b = el('div', 'step pickWhy'); box.classList.add('bugged');
    a.appendChild(el('b', 'ask', '틀린 줄을 하나 골라요')); a.appendChild(el('b', 'again', '고른 줄이에요. 누르면 다시 골라요')); a.appendChild(group('line', p.input.lines, '틀린 줄'));
    b.appendChild(el('b', '', '왜 틀렸나요?')); b.appendChild(group('reason', p.input.reasons, '틀린 까닭')); box.appendChild(a); box.appendChild(b);
  }
  else if (p.input.type === 'choice') box.appendChild(group('i', p.input.options, '보기'));
  else {
    const e = el('div', 'entry'); if (p.input.type === 'num') e.appendChild(slot('v', '답')); else { const f = el('div', 'fracIn'); f.appendChild(slot('n', '분자')); f.appendChild(el('hr')); f.appendChild(slot('d', '분모')); e.appendChild(f); } foot.appendChild(e);
    const pad = el('div', 'pad'); ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '.', 'del'].forEach(function (k) { const b = button(k === 'del' ? '지움' : k, '', function () { press(k); }); if (k === '.') { b.setAttribute('aria-label', tr('소수점')); b.disabled = p.input.type === 'frac'; if (b.disabled) b.style.visibility = 'hidden'; } if (k === 'del') b.style.fontSize = '17px'; pad.appendChild(b); }); foot.appendChild(pad);
  }
  const m = el('p', 'bad'); m.id = 'pmsg'; m.setAttribute('role', 'alert'); foot.appendChild(m);
  const acts = el('div', 'acts'); acts.appendChild(button('다른 칸 고르기', 'btn', function () { tell({ t: 'cancel' }); })); acts.appendChild(button('확인', 'btn go', submit)); foot.appendChild(acts);
  if (typed) box.appendChild(foot); return box;
}
document.addEventListener('keydown', function (e) {
  if ($('#play').hidden || guiding() || !S || !S.me.problem || S.phase !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
  // 지도 칸이나 숫자판에 초점이 남아 있으면 Enter 를 '확인'으로 봄
  const at = document.activeElement, own = at && at.closest && at.closest('.acts, .explain, .line, .bar');
  if (/^[0-9]$/.test(e.key)) { if (entry.on) press(e.key); }
  else if (e.key === '.') press('.');
  else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
  else if (e.key === '/' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (S.me.problem.input.type === 'frac') { e.preventDefault(); focusOn(entry.on === 'n' ? 'd' : 'n'); } }
  else if (e.key === 'Enter' && !own) { e.preventDefault(); if (S.me.problem.input.type === 'frac' && entry.on === 'n' && entry.n && !entry.d) focusOn('d'); else submit(); }
});

/* 모둠 친구가 푼 별 칸: 설명을 듣고 누름 */
function explainView(w) {
  const box = el('div', 'explain');
  if (w.mine) {
    box.appendChild(el('b', '', w.alone ? '모둠 친구가 없어서 바로 차지할 수 있어요.' : '모둠 친구에게 이 풀이를 설명해 주세요. 친구가 “설명 들었어요”를 누르면 별 칸을 차지해요.'));
    const d = el('details'); d.open = !!opened[w.cell]; d.ontoggle = function () { opened[w.cell] = d.open; }; d.appendChild(el('summary', '', '설명할 풀이 보기')); d.appendChild(problemView(w.problem)); d.appendChild(html('div', 'sol', '<p>' + w.solution[0] + '</p>')); box.appendChild(d);
    if (w.alone) box.appendChild(button('별 칸 차지하기', 'btn go wide', function () { tell({ t: 'heard', cell: w.cell }); }));
  } else {
    box.appendChild(el('b', '', w.name + ' 친구가 수상한 풀이를 찾았어요. 설명을 듣고 눌러 주세요.'));
    box.appendChild(button('설명 들었어요', 'btn go wide', function () { tell({ t: 'heard', cell: w.cell }); }));
  }
  return box;
}
function matesView() {
  const box = el('div'), row = el('div', 'mates'); box.appendChild(el('p', 'small muted', S.phase === 'lobby' ? '우리 모둠' : '모둠원이 모두 1문제씩 맞히면 1칸을 더 얻어요'));
  S.mates.forEach(function (m) { row.appendChild(own(el('span', 'mate' + (m.did ? ' did' : '') + (m.on ? '' : ' off')), m.name + (m.me ? ' ' + tr('(나)') : '') + (m.did ? ' ✓' : ''))); }); box.appendChild(row); return box;
}
const PET = ['여우예요', '펭귄이에요', '개구리예요', '병아리예요', '토끼예요', '곰이에요'];
function crest(title, text, party) { const c = el('div', 'crest'), d = el('div'); c.appendChild(pet(S.me.team, party ? 'party' : '')); d.appendChild(el('h2', '', title)); if (text) d.appendChild(el('p', 'muted', text)); c.appendChild(d); return c; }
function note(cls, text) { const n = el('div', 'note ' + cls); n.appendChild(el('p', '', text)); n.appendChild(pet(S.me.team)); return n; }
function panel() {
  const me = S.me, kids = [];
  if (S.phase === 'end') {
    const mine = S.ranks.filter(function (r) { return r.team === me.team; })[0];
    const win = !!mine && mine.rank === 1;
    return [crest(win ? '우리 모둠이 1위예요' : '게임이 끝났어요', '', win), rankView(S.ranks), el('p', '', '나는 ' + (me.right + me.wrong) + '문제를 풀어 ' + me.right + '문제를 맞혔어요.'), button('다른 방 들어가기', 'btn wide', function () { link.stop(); out(''); })];
  }
  if (S.phase === 'lobby') return [crest('곧 시작해요', '우리 모둠 친구는 ' + PET[me.team]), matesView(), fill(el('ul', 'rules'), ['우리 땅과 맞닿은 빛나는 칸을 골라 문제를 맞히면 우리 땅이 돼요.', '새로 얻은 칸은 20초 동안 빼앗기지 않아요.', '별 칸은 틀린 풀이를 찾고 친구에게 설명하면 3칸이 돼요.', '틀려도 땅은 줄지 않아요. 풀이를 읽고 다시 도전해요.'].map(t => el('li', '', t)))];
  if (S.phase === 'pause') return [el('h2', '', '잠깐 멈췄어요'), el('p', '', '선생님을 봐 주세요. 남은 시간은 그대로예요.'), matesView()];
  S.explain.forEach(function (w) { kids.push(explainView(w)); });
  if (me.problem) { kids.push(solveView()); return kids; }
  if (last && last.result === 'right') kids.push(note('ok', rightText(last)));
  if (last && last.result === 'wrong') { kids.push(note('no', '아쉬워요. 풀이를 읽고 다시 도전해요.')); kids.push(problemView(last.problem)); kids.push(solutionView(last.problem, last.answer, last.solution)); }
  const rest = el('p', 'rest num'); rest.id = 'rest'; kids.push(rest);
  const guide = el('p', 'rest', '빛나는 칸을 골라 주세요'); guide.id = 'guide'; kids.push(guide);
  const c = button('힘 모으기 문제 풀기', 'btn go wide', charge); c.id = 'charge'; kids.push(c);
  const m = el('p', 'bad'); m.id = 'pmsg'; kids.push(m); kids.push(matesView());
  return kids;
}
function draw(force) {
  if (!S) return; const me = S.me;
  const t = $('#myTeam'); t.className = 'tag tm tm' + me.team; t.textContent = tr(teamName(me.team)); $('#myScore').textContent = tr(S.teams[me.team].score + '칸'); $('#myName').textContent = me.name;
  map.draw(S);
  // 문제를 푸는 동안 다른 모둠 소식 때문에 적던 답이 지워지지 않도록, 내용이 바뀔 때만 다시 그림
  const key = JSON.stringify([S.phase, me.problem, me.aim, S.explain, me.problem ? 0 : [S.mates, last && last.id], S.ranks]);
  if (key !== shown || force === true) {
    const keep = entry && me.problem && entry.text === me.problem.text; if (me.problem && !keep) { entry = newEntry(me.problem); entry.text = me.problem.text; } if (!me.problem) entry = null;
    const same = key === shown, p = $('#panel'), top = p.scrollTop; shown = key; fill(p, panel()); $('#play').classList.toggle('solving', !!p.querySelector('.solve')); $('#play').classList.toggle('bugging', !!p.querySelector('.bugged')); map.fit(); p.scrollTop = same || keep ? top : 0; if (entry) paint();
  }
  tick();
}
function tick() {
  if (!S) return; const ms = left(S), t = $('#time'); t.textContent = mmss(ms); t.classList.toggle('hot', S.phase === 'play' && ms < 60000);
  const r = $('#rest'); if (!r) return;
  const rest = Math.max(0, S.me.restMs - since(S)); if (resting && rest <= 0 && S.phase === 'play') ring('rest'); resting = rest > 0; const gone = since(S), open = S.me.can.some(function (c) { return (S.safe[c] || 0) <= gone; });
  r.hidden = !(rest > 0); r.textContent = tr(Math.ceil(rest / 1000) + '초 뒤에 다시 고를 수 있어요');
  $('#guide').hidden = rest > 0 || !open; const c = $('#charge'); c.hidden = rest > 0 || open;
  const m = $('#pmsg'); m.textContent = msg; m.hidden = !msg || rest > 0;
}
setInterval(function () { if (!S || $('#play').hidden) return; tick(); if (S.phase === 'play' && Object.keys(S.safe).length) map.tick(); }, 250);

/* ── 소리 (처음에는 꺼져 있음) ── */
const ring = n => { if (soundOn) sfx(n); };
$('#sound').onclick = function () { soundOn = !soundOn; if (soundOn) unlock(); this.textContent = tr(soundOn ? '소리 켜짐' : '소리 꺼짐'); this.setAttribute('aria-pressed', soundOn); setTimeout(function () { ring('pick'); }, 80); };
$('#help').onclick = openGuide; fullButton($('#full'));
function sounds(a, b) { // 새 소식 가운데 우리 모둠 일만 소리로 알림
  if (!a) return; if (a.phase !== b.phase) { if (a.phase === 'lobby') { closeGuide(); ring('start'); } else ring({ end: 'end', pause: 'pause', play: 'resume' }[b.phase]); return; }
  const old = a.log.length ? a.log[a.log.length - 1].id : 0, t = b.me.team;
  if (b.explain.some(function (w) { return !w.mine && !a.explain.some(function (o) { return o.cell === w.cell; }); })) { ring('explain'); return; }
  const n = b.log.filter(function (l) { return l.id > old; }), my = n.filter(function (l) { return l.team === t; });
  if (my.some(l => l.kind === 'star')) ring('star'); else if (my.some(l => l.kind === 'bonus')) ring('bonus'); else if (n.some(l => l.from === t && l.team !== t)) ring('steal');
}

/* ── 처음 열 때 ── */
const now = store.get('sessionStorage', 'mathland'), old = store.get('localStorage', 'mathland'), link0 = /[?&]room=(\d{6})/.exec(location.search);
if (now && now.token && (!link0 || link0[1] === now.room)) enter(now); // 새로고침
else {
  if (link0) { $('#room').value = link0[1]; look(); }
  if (old && old.token) api('/api/room?room=' + old.room).then(function (r) { if (r.error || r.phase === 'end') { if (r.status === 404) store.set('localStorage', 'mathland', null); return; } fill($('#resume'), [button('하던 게임 이어서 하기 (방 ' + old.room + ')', 'btn go big wide', function () { if (touch()) goFull(); enter(old); })]); $('#resume').hidden = false; });
}

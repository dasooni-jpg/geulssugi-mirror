// 교사 화면 — 주제 고르기, 방 열기, 진행하기
import { $, el, tr, en, own, button, fill, teamName, tag, mmss, store, api, left, since, connect, makeMap, qr } from './common.js';
import { fullButton } from './screen.js';

let units = [], on = {}, set = { grade: 6, assign: 'pick', comeback: false, scenery: store.get('localStorage', 'mathland-scenery') !== false }, link = null, S = null, map = null, editing = null, code = '';
const show = id => { $('#setup').hidden = id !== 'setup'; $('#room').hidden = id !== 'room'; };

/* ── 방 열기 ── */
const GRADES = [3, 4, 5, 6]; // 고른 학년의 단원만 보이고, 다른 학년에서 고른 주제도 그대로 남음
const chosen = () => units.reduce(function (a, u) { return a.concat(u.topics.filter(t => on[t.id]).map(t => t.id)); }, []);
function mark() {
  Array.from($('#units').children).forEach(function (s) { s.hidden = Number(s.dataset.grade) !== set.grade; }); Array.from($('#grade').children).forEach(function (b, i) { b.classList.toggle('has', units.some(u => u.grade === GRADES[i] && u.topics.some(t => on[t.id]))); });
  units.forEach(function (u) { const n = u.topics.filter(t => on[t.id]).length, b = $('#u-' + u.id); b.checked = n === u.topics.length; b.indeterminate = n > 0 && n < u.topics.length; b.closest('.unit').classList.toggle('some', n > 0); u.topics.forEach(function (t) { $('#t-' + t.id).checked = !!on[t.id]; }); });
  const n = chosen().length; $('#count').textContent = tr(n ? '주제 ' + n + '개' + (set.comeback ? ' · 역전 시간: 마지막 ' + set.last + '분, 칸이 가장 적은 모둠은 정답마다 1칸 더' : '를 골랐어요') : '주제를 하나 이상 골라 주세요'); $('#open').disabled = !n;
}
function check(id, text, cls, fn) { const l = el('label', cls), i = el('input'); i.type = 'checkbox'; i.id = id; i.onchange = function () { fn(i.checked); mark(); }; l.appendChild(i); l.appendChild(el('span', '', text)); return l; }
function seg(id, list, key) { fill($('#' + id), list.map(function (o) { const b = button(o[1], '', function () { set[key] = o[0]; seg(id, list, key); mark(); }); b.setAttribute('aria-pressed', set[key] === o[0]); return b; })); }
const scenery = () => seg('scenery', [[true, '켜기'], [false, '끄기']], 'scenery');
function keep(on) { set.scenery = on; store.set('localStorage', 'mathland-scenery', on); } // 배·구름을 켰는지 이 컴퓨터가 기억함
async function setup(text) {
  show('setup'); $('#msg').textContent = tr(text || '');
  if (!units.length) {
    const r = await api('/api/units'); if (r.error) { $('#msg').textContent = r.error; setTimeout(function () { setup(r.error); }, 4000); return; }
    units = r.units; const R = r.rules; set.minutes = R.minutes; set.teams = R.teams; set.last = R.comebackSec / 60; $('#msg').textContent = tr(text || '');
    fill($('#units'), [].concat.apply([], GRADES.map(g => [[g, 1], [g, 2]])).map(function (gt) {
      const box = el('section'), g = gt[0], term = gt[1]; box.dataset.grade = g; box.appendChild(el('h2', '', g + '학년 ' + term + '학기'));
      units.filter(u => u.grade === g && u.term === term).forEach(function (u) { const c = el('div', 'unit'), ts = el('div', 'ts'); c.appendChild(check('u-' + u.id, u.no + '. ' + u.name, 'u', function (v) { u.topics.forEach(function (t) { on[t.id] = v; }); })); u.topics.forEach(function (t) { ts.appendChild(check('t-' + t.id, t.name, '', function (v) { on[t.id] = v; })); }); c.appendChild(ts); box.appendChild(c); });
      return box;
    }));
    const T = []; for (let i = R.teamMin; i <= R.teamMax; i++) T.push([i, String(i)]);
    seg('grade', GRADES.map(g => [g, g + '학년']), 'grade'); seg('minutes', R.minuteChoices.map(m => [m, m + '분']), 'minutes'); seg('teams', T, 'teams'); seg('assign', [['pick', '학생이 고르기'], ['auto', '자동으로 나누기']], 'assign'); seg('comeback', [[false, '끄기'], [true, '켜기']], 'comeback'); scenery();
  }
  mark();
}
Array.from(document.querySelectorAll('[data-term]')).forEach(function (b) { b.onclick = function () { const t = Number(b.dataset.term); if (!t) on = {}; units.filter(u => u.grade === set.grade && u.term === t).forEach(function (u) { u.topics.forEach(function (x) { on[x.id] = true; }); }); mark(); }; });
$('#open').onclick = async function () {
  keep(set.scenery); this.disabled = true; const r = await api('/api/rooms', { topics: chosen(), minutes: set.minutes, teams: set.teams, assign: set.assign, comeback: set.comeback, scenery: set.scenery }); this.disabled = false;
  if (r.error) { $('#msg').textContent = r.error; return; }
  store.set('localStorage', 'mathland-teacher', { room: r.room, key: r.key }); enter(r.room, r.key);
};

/* ── 진행하기 ── */
function enter(room, key) {
  code = room; S = null; groups = ''; $('#rmsg').textContent = ''; show('room'); window.scrollTo(0, 0); $('#code').textContent = room; $('#addr').textContent = location.host; $('#board').href = 'board?room=' + room + en;
  if (!map) map = makeMap($('#map'));
  const back = function (t) { S = null; shut(); $('#qrBox').hidden = true; store.set('localStorage', 'mathland-teacher', null); if (units.length) scenery(); setup(t); };
  link = connect(room, { role: 'teacher', key }, { state(s) { S = s; draw(); }, gone() { back('이 방을 조작할 수 없어요. 새로 열어 주세요'); }, closed() { back('방을 닫았어요. 기록은 모두 지워졌어요.'); } });
}
async function act(m) { const r = await link.send(m); $('#rmsg').textContent = r.error || ''; return r; }
$('#qrBig').onclick = function () { fill($('#qrPic'), [qr(location.origin + '/?room=' + code + en)]); $('#qrCode').textContent = tr('방 번호') + ' ' + code; $('#qrBox').hidden = false; $('#qrClose').focus(); };
$('#qrClose').onclick = function () { $('#qrBox').hidden = true; }; $('#qrBox').onclick = function (e) { if (e.target === this) this.hidden = true; }; fullButton($('#full'));
$('#copy').onclick = async function () {
  const url = location.origin + '/?room=' + code + en, b = this;
  try { await navigator.clipboard.writeText(url); b.textContent = tr('복사했어요'); } catch (e) { window.prompt(tr('이 주소를 복사해 주세요'), url); }
  setTimeout(function () { b.textContent = tr('학생 링크 복사'); }, 2000);
};
const STATE = { lobby: '학생을 기다리는 중', play: '진행 중', pause: '잠깐 멈춤', end: '끝남' };
function buttons() {
  const b = (t, m, c) => button(t, 'btn ' + (c || ''), function () { act({ t: m }); }), k = [];
  if (S.phase === 'lobby') { const s = b('시작', 'start', 'go'); s.disabled = !S.players.length; k.push(s); k.push(b('연습 로봇 넣기', 'bot')); }
  if (S.phase === 'play') k.push(b('잠깐 멈춤', 'pause')); if (S.phase === 'pause') k.push(b('이어서 하기', 'resume', 'go'));
  if (S.phase === 'play' || S.phase === 'pause') { k.push(b('3분 더하기', 'extend')); k.push(button('끝내기', 'btn danger', function () { if (window.confirm(tr('게임을 지금 끝낼까요?'))) act({ t: 'end' }); })); }
  if (S.phase !== 'end') k.push(button('배·구름 ' + (S.scenery ? '끄기' : '켜기'), 'btn', async function () { const on = !S.scenery, r = await act({ t: 'scenery', on }); if (!r.error) keep(on); }));
  if (S.phase !== 'play') k.push(button('방 닫기', 'btn danger', function () { if (window.confirm(tr('방을 닫으면 기록이 모두 지워지고 되돌릴 수 없어요. 닫을까요?'))) act({ t: 'close' }); }));
  return k;
}
let key = '', groups = '';
function draw() {
  map.draw(S); $('#state').textContent = tr(STATE[S.phase]); const people = S.players.filter(p => !p.bot), online = people.filter(p => p.on).length, bots = S.players.length - people.length;
  $('#who').textContent = tr('학생 ' + people.length + '명' + (bots ? ', 로봇 ' + bots : '') + (online < people.length ? ' (접속 ' + online + '명)' : ''));
  const k = S.phase + !S.players.length + S.scenery; if (k !== key) { key = k; fill($('#acts'), buttons()); }
  // 누르는 사이에 단추가 바뀌면 눌리지 않으므로, 학생이 들고 날 때만 새로 그리고 점수는 글자만 바꿈
  const who = JSON.stringify(S.players.map(p => [p.pid, p.name, p.team]));
  if (who !== groups) {
    groups = who; fill($('#groups'), S.teams.map(function (t, i) {
      const g = el('div', 'grp'), top = el('div', 'top'); top.appendChild(tag(i)); top.appendChild(el('span', 'num')); g.appendChild(top);
      S.players.filter(p => p.team === i).forEach(function (p) { const b = own(button('', 'st', function () { edit(p.pid); }), p.name); b.id = 'p-' + p.pid; b.appendChild(el('small', 'num')); g.appendChild(b); });
      if (!t.size) g.appendChild(el('p', 'small muted', '아직 없어요')); return g;
    }));
  }
  S.teams.forEach(function (t, i) { $('.num', $('#groups').children[i]).textContent = tr(t.score + '칸'); });
  S.players.forEach(function (p) { const b = document.getElementById('p-' + p.pid); b.classList.toggle('off', !p.on); b.lastChild.textContent = p.bot ? tr('연습용') : p.on ? (p.right + p.wrong ? p.right + '/' + (p.right + p.wrong) : '') : tr('끊김'); });
  const done = S.topics.slice().sort((a, b) => b.wrong - a.wrong);
  fill($('#topics'), done.map(function (t) { const r = el('div', 'tp'), n = t.right + t.wrong; r.appendChild(el('span', '', t.name)); r.appendChild(el('span', 'num', n ? t.right + '/' + n : '-')); return r; }));
  if (editing && !S.players.some(p => p.pid === editing)) shut();
  tick();
}
function tick() { if (S) $('#time').textContent = mmss(left(S)); }
setInterval(function () { if (!S || $('#room').hidden) return; tick(); if (S.phase === 'play' && since(S) > 900) map.tick(); }, 500);

/* 학생 한 명 고치기 */
function edit(pid) {
  const p = S.players.filter(x => x.pid === pid)[0]; if (!p) return; editing = pid; $('#ename').textContent = p.name; $('#enew').value = p.name;
  fill($('#emove'), S.teams.map(function (_, i) { const b = button(teamName(i), 'tm tm' + i, async function () { const r = await act({ t: 'move', pid, team: i }); if (!r.error) shut(); }); b.disabled = i === p.team; return b; }));
  $('#edit').hidden = false; $('#enew').focus();
}
function shut() { editing = null; $('#edit').hidden = true; }
$('#esave').onclick = async function () { const r = await act({ t: 'rename', pid: editing, name: $('#enew').value }); if (!r.error) shut(); };
$('#enew').onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing) $('#esave').click(); };
$('#ekick').onclick = async function () { if (!window.confirm(tr('이 학생을 내보낼까요?'))) return; const r = await act({ t: 'kick', pid: editing }); if (!r.error) shut(); };
$('#eclose').onclick = shut; $('#edit').onclick = function (e) { if (e.target === this) shut(); };
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { shut(); $('#qrBox').hidden = true; } });

const old = store.get('localStorage', 'mathland-teacher'); if (old && old.key) enter(old.room, old.key); else setup();

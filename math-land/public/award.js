// 시상식 — 3등부터 차례로 보여 주고, 특별상까지 함께 축하함
import { $, el, fill, tag, castle } from './common.js';
import { sfx } from './audio.js';
let timers = [];
export function stopAward() { timers.forEach(clearTimeout); timers = []; }
export function runAward(box, ranks, awards, loud) {
  stopAward(); const play = n => { if (loud()) sfx(n); }, at = (ms, f) => timers.push(setTimeout(f, ms));
  const places = [1, 2, 3].map(function (n) { return ranks.filter(r => r.rank === n); }), steps = {};
  const row = el('div', 'podium'); [2, 1, 3].forEach(function (n) { // 공동 순위는 한 단에 함께 섬
    const list = places[n - 1]; if (!list.length) return; const p = el('div', 'place p' + n), who = el('div', 'whoWon'); list.forEach(function (r) { const w = el('div', 'win' + (list.length > 2 ? ' many' : '')); w.appendChild(castle(r.team)); w.appendChild(tag(r.team)); who.appendChild(w); });
    p.appendChild(who); p.appendChild(el('b', 'num', list[0].score + '칸')); p.appendChild(el('div', 'step', n + '위')); row.appendChild(p); steps[n] = p;
  });
  const title = el('h1', '', '시상식'), extra = el('div', 'extras'), sky = el('div', 'sky'); fill(box, [sky, title, row, extra]);
  awards.forEach(function (a) { const c = el('div', 'extra card'), t = el('div', 'whoWon'); a.teams.forEach(function (i) { t.appendChild(tag(i)); }); const m = el('i', 'medal'), d = el('div'); m.style.setProperty('--i', ['꼼꼼상', '설명 나눔상', '도전상'].indexOf(a.name)); c.appendChild(m); d.appendChild(el('h2', '', a.name)); d.appendChild(t); d.appendChild(el('p', 'muted', a.why)); c.appendChild(d); extra.appendChild(c); });
  let t = 1300;
  [3, 2].forEach(function (n) { if (!steps[n]) return; at(t, function () { title.textContent = n + '위'; steps[n].classList.add('on'); play('reveal'); }); t += 2200; });
  at(t, function () { title.textContent = '1위는'; play('drum'); }); t += 2300;
  at(t, function () { title.textContent = '축하해요!'; steps[1].classList.add('on'); play('fanfare'); for (let i = 0; i < 70; i++) { const c = el('i', 'tm' + i % 6); c.style.cssText = 'left:' + Math.random() * 100 + '%;animation-delay:' + Math.random() * 1.6 + 's;animation-duration:' + (2.6 + Math.random() * 2) + 's'; sky.appendChild(c); } }); t += 2400;
  at(t, function () { extra.classList.add('on'); if (awards.length) play('bonus'); $('#skip').textContent = '다시 볼 문제 보기'; });
}

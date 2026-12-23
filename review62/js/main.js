/* 첫 화면(단원 고르기)과 선생님 설정 */
(function (G) {
const { ORDER, SUBJ, GAMES, pic, conf, setConf, store, best, key, app, sndBtn, stars, intro, stop } = G.CORE, U = G.UNITS, LV = G.LV, DUEL = G.DUEL;
function home() {
  document.body.className = 'home'; document.title = '다람이의 6학년 2학기 복습 게임';
  const top = id => Math.max(...(LV.on() ? LV.ALL : ['']).map(l => best(key(id, l)).star)), tot = ORDER.reduce((a, id) => a + top(id), 0); // 난이도를 켰으면 가장 높은 별을 보여 줌
  app.innerHTML = `<main class="hub"><header class="hero"><img src="${pic('hub')}" alt="네 가지 색 옷을 입은 다람이들"><div class="ht"><h1>다람이의 6학년 2학기 복습 게임</h1><p>단원을 하나 골라 게임으로 복습하세요. <b>모은 별 ${tot} / ${ORDER.length * 3}</b></p></div></header>
  <nav class="jump" aria-label="과목">${Object.entries(SUBJ).map(([k, c]) => `<button class="${c}" data-j="${c}">${k}</button>`).join('')}<span></span>${sndBtn()}<button class="ic" data-set>선생님 설정</button></nav>${DUEL.on() ? '<a class="dgo" href="#duel"><b>모둠 대결</b><span>모둠이 차례로 문제를 풀어 점수를 겨룹니다.</span></a>' : ''}
  ${Object.entries(SUBJ).map(([k, c]) => `<section class="sj ${c}" id="sj-${c}"><h2>${k}</h2><div class="cards">${ORDER.filter(id => U[id].subj === k).map(id => { const u = U[id]; return `<a class="card" href="#${id}"><img loading="lazy" src="${pic(id)}" alt=""><div><span class="un">${typeof u.no === 'number' ? u.no + '단원' : u.no + ' 단원'} · ${u.name}</span><b>${GAMES[id].name}</b>${stars(top(id))}</div></a>`; }).join('')}</div></section>`).join('')}
  <footer>별과 점수는 이 기기의 브라우저에만 저장됩니다. 이름은 입력하지 않습니다.</footer></main>`;
  app.querySelectorAll('[data-j]').forEach(b => b.onclick = () => document.getElementById('sj-' + b.dataset.j).scrollIntoView({ behavior: 'smooth' }));
  app.querySelector('[data-set]').onclick = settings; scrollTo(0, 0);
}
function settings() {
  const lab = { 점수_첫번에: '한 번에 맞힌 점수', 점수_다시: '다시 풀어 맞힌 점수', 연속_보너스: '연속 정답 보너스', 연속_보너스_최대: '연속 보너스 최대', 별3_기준: '별 3개 기준(%)', 별2_기준: '별 2개 기준(%)', 정답보기_횟수: '정답 보기가 나오는 오답 횟수', 마무리_낱말퀴즈: '마무리 낱말 퀴즈 수(0~8)', 난이도별_문제수: '난이도를 켰을 때 더 나오는 문제 수(0~8)' };
  const lim = { 별3_기준: [1, 100], 별2_기준: [1, 100], 정답보기_횟수: [1, 9], 마무리_낱말퀴즈: [0, 8], 난이도별_문제수: [0, 8], 대결_모둠수: [2, 6], 대결_문제수: [1, 10], 대결_기회점수: [0, 100], 대결_제한시간: [0, 600] };
  const dl = { 대결_모둠수: '처음 골라져 있는 모둠 수(2~6)', 대결_문제수: '한 모둠이 푸는 문제 수(1~10)', 대결_점수_하: '하 단계 점수', 대결_점수_중: '중 단계 점수', 대결_점수_상: '상 단계 점수', 대결_기회점수: '넘어온 기회에 받는 점수(%)', 대결_제한시간: '제한 시간(초, 0은 없음)' };
  const num = o => Object.keys(o).map(k => `<label><span>${o[k]}</span><input type="number" name="${k}" min="${(lim[k] || [0])[0]}" max="${(lim[k] || [0, 1000])[1]}" value="${conf(k)}" required></label>`).join('');
  const sw = (k, t, v) => `<div class="sw"><label><span>${t}</span><input type="checkbox" name="${k}" ${v ? 'checked' : ''}></label><small>${v ? '지금은 켜져 있어요. 끄려면 체크를 풀고 저장하세요.' : '지금은 꺼져 있어요. 켜려면 체크한 뒤 저장하세요. 켜기 전에는 학생 화면에 보이지 않습니다.'}</small></div>`;
  const d = document.createElement('dialog'); d.className = 'set';
  d.innerHTML = `<form method="dialog"><h2>선생님 설정</h2><p>바꾼 값은 이 기기에만 적용됩니다. 모든 기기에 적용하려면 config.js 파일의 숫자를 바꾸세요.</p>${sw('난이도_고르기', '난이도 고르기(하·중·상)', LV.on())}${sw('모둠_대결', '모둠 대결', DUEL.on())}${num(lab)}<details><summary>모둠 대결 점수와 시간</summary>${num(dl)}</details><div class="irow"><button class="big" value="save">저장</button><button class="sm" value="no" formnovalidate>닫기</button></div><hr><div class="irow"><button class="sm" type="button" data-def>처음 값으로</button><button class="sm warn" type="button" data-clr>별·점수 모두 지우기</button></div></form>`;
  document.body.append(d); d.showModal(); d.addEventListener('invalid', () => { d.querySelector('details').open = true; }, true); // 접힌 칸에 잘못 적은 값이 있으면 펼쳐 보여 줌
  d.querySelector('[data-def]').onclick = () => { setConf({}); d.close('no'); home(); };
  let sure = false; d.querySelector('[data-clr]').onclick = e => { if (!sure) { sure = true; e.target.textContent = '한 번 더 누르면 지워집니다'; return; } const s = store.get(); s.best = {}; store.set(s); d.close('no'); home(); };
  d.onclose = () => { if (d.returnValue === 'save') { const o = {}; for (const i of d.querySelectorAll('input')) o[i.name] = i.type === 'checkbox' ? +i.checked : +i.value; setConf(o); home(); } d.remove(); };
}
function route() { stop(); document.querySelectorAll('dialog').forEach(d => d.remove()); const id = location.hash.slice(1); if (GAMES[id]) intro(id); else if (id === 'duel' && DUEL.on()) DUEL.ready(); else home(); }
addEventListener('hashchange', route); route();
})(window);

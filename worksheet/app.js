/* 다람 학습지 — 단원과 문항 수를 고르면 기본·심화 문제로 A4 학습지와 정답지를 만듦.
   학생 정보는 받지 않음. 만든 학습지는 이 컴퓨터 브라우저에만 저장됨. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const KIND = { basic: '기본 문제', hard: '심화 문제', top: '최고 난도 문제', bug: '틀린 풀이 찾기' };
  const KINDS = Object.keys(KIND), MARK = ['①', '②', '③', '④', '⑤'];
  const PRESETS = [[15, 5, 0], [10, 10, 0], [20, 0, 0], [0, 10, 0], [10, 7, 3], [0, 0, 5]]; // 기본, 심화, 최고 난도
  const SHORT = ['기본', '심화', '최고'];
  const MAX = { basic: 60, hard: 60, top: 60, bug: 20 };
  const GAP = { s: { basic: 5, hard: 11, top: 18 }, m: { basic: 13, hard: 25, top: 38 }, l: { basic: 26, hard: 45, top: 62 } }; // 풀이 공간(mm)
  const KEY_SET = 'worksheet.set', KEY_SAVED = 'worksheet.saved', SAVE_MAX = 40;
  const ORDER = new Map(BANK.UNITS.flatMap(u => u.topics).map((t, i) => [t.id, i]));

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const set = Object.assign({ grade: 6, term: 1, topics: [], basic: 15, hard: 5, top: 0, bug: 0, title: '', space: 'm', cols: '2', size: 'm', order: 'unit', showTopic: false, showSol: true, showPic: true }, load(KEY_SET, {}));
  set.topics = set.topics.filter(BANK.isTopic);
  let sheet = null, before = null, opened = new Set();
  const keep = () => store(KEY_SET, set);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const btn = (label, fn) => { const b = el('button'); b.type = 'button'; b.textContent = label; b.onclick = fn; return b; };
  const say = t => { $('info').textContent = t; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ── 단원 고르기 ── */
  function drawUnits() {
    const tabs = (box, list, now, pick) => { box.replaceChildren(...list.map(([v, name]) => { const b = btn(name, () => { pick(v); keep(); drawUnits(); }); b.setAttribute('aria-pressed', v === now); return b; })); };
    tabs($('grades'), [3, 4, 5, 6].map(g => [g, g + '학년']), set.grade, v => { set.grade = v; });
    tabs($('terms'), [[1, '1학기'], [2, '2학기']], set.term, v => { set.term = v; });
    const units = BANK.UNITS.filter(u => u.grade === set.grade && u.term === set.term);
    /* 전체 선택 두 줄: 이 학년의 1·2학기 모두, 지금 보이는 학기만. 다른 곳에서 고른 것은 그대로 둠 */
    const pickAll = (id, name, note, list) => {
      const every = list.flatMap(u => u.topics.map(t => t.id)), got = every.filter(i => set.topics.includes(i)).length;
      const box = el('div', 'unit all'), row = el('div'), lab = el('label'), c = el('input');
      c.type = 'checkbox'; c.id = id; c.checked = got === every.length; c.indeterminate = got > 0 && got < every.length;
      c.onchange = () => { choose(every, c.checked); $(id).focus(); };
      lab.append(c, name); row.append(lab, el('span', 'more', `${note}${list.length}단원`)); box.append(row); return box;
    };
    const all = [pickAll('pick-grade', `${set.grade}학년 전체 선택`, '1·2학기 ', BANK.UNITS.filter(u => u.grade === set.grade)), pickAll('pick-all', `${set.term}학기 전체 선택`, '', units)];
    $('units').replaceChildren(...all, ...units.map(u => {
      const ids = u.topics.map(t => t.id), on = ids.filter(i => set.topics.includes(i)).length;
      const box = el('div', 'unit'), row = el('div'), lab = el('label'), c = el('input');
      c.type = 'checkbox'; c.checked = on === ids.length; c.indeterminate = on > 0 && on < ids.length;
      c.onchange = () => { choose(ids, c.checked); };
      lab.append(c, `${u.no}. ${u.name}`);
      const open = opened.has(u.id), more = btn(open ? '접기' : `주제 ${ids.length}개`, () => { open ? opened.delete(u.id) : opened.add(u.id); drawUnits(); });
      more.className = 'more'; more.setAttribute('aria-expanded', open); more.setAttribute('aria-label', `${u.name} 주제 ${open ? '접기' : '펼치기'}`);
      row.append(lab, more); box.append(row);
      if (open) {
        const ul = el('ul');
        u.topics.forEach(t => { const li = el('li'), l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = set.topics.includes(t.id); i.onchange = () => choose([t.id], i.checked); l.append(i, t.name); li.append(l); ul.append(li); });
        box.append(ul);
      }
      return box;
    }));
    const p = $('picked'); p.replaceChildren();
    if (!set.topics.length) p.textContent = '단원을 하나 이상 고르세요. 여러 학년·학기를 섞을 수 있습니다.';
    else { p.append(`고른 주제 ${set.topics.length}개: ${unitNames().join(', ')} `); p.append(btn('모두 지우기', () => { set.topics = []; keep(); drawUnits(); })); }
  }
  function choose(ids, on) { set.topics = set.topics.filter(i => !ids.includes(i)); if (on) set.topics.push(...ids); set.topics.sort((a, b) => ORDER.get(a) - ORDER.get(b)); keep(); drawUnits(); }
  const unitNames = () => BANK.UNITS.filter(u => u.topics.some(t => set.topics.includes(t.id))).map(u => `${u.grade}-${u.term} ${u.name}`);

  /* ── 문항 수 ── */
  function drawCounts() {
    KINDS.forEach(k => { $('n-' + k).value = set[k]; });
    $('presets').replaceChildren(...PRESETS.map(v => {
      const on = v.map((n, i) => [SHORT[i], n]).filter(x => x[1]);
      const x = btn(on.length > 1 ? on.map(o => o.join(' ')).join(' + ') : `${on[0][0]}만 ${on[0][1]}`, () => { [set.basic, set.hard, set.top] = v; set.bug = 0; keep(); drawCounts(); });
      x.setAttribute('aria-pressed', set.basic === v[0] && set.hard === v[1] && set.top === v[2] && !set.bug); return x;
    }));
    $('total').textContent = `모두 ${set.basic + set.hard + set.top + set.bug}문제`;
  }
  const setCount = (k, v) => { set[k] = Math.max(0, Math.min(MAX[k], Math.round(Number(v)) || 0)); keep(); drawCounts(); };

  /* ── 문제 뽑기 ── */
  /* 같은 문제인지 가리는 글. 보기 차례만 다른 것은 같은 문제로 봄 */
  const same = p => p.topic + p.kind + p.text + (p.input.options ? p.input.options[p.answer.i] : '') + (p.input.lines ? p.input.lines.join() : '');
  /* 한 주제의 여러 유형 중 이 학습지에서 덜 나온 것부터 뽑음. cnt: 주제·종류·유형마다 나온 횟수 */
  const tkey = (topic, kind, type) => `${topic}/${kind}/${type || 0}`;
  const pCat = (topic, kind, i) => BANK.isSuneungType && BANK.isSuneungType(topic, kind, i) ? 'suneung' : BANK.isStoryType && BANK.isStoryType(topic, kind, i) ? 'story' : BANK.isExtVisualType && BANK.isExtVisualType(topic, kind, i) ? 'visual' : 'orig';
  const pTier = (topic, kind, i) => { const c = pCat(topic, kind, i); return (c === 'suneung' || c === 'story') ? (BANK.isEliteType && BANK.isEliteType(topic, kind, i) ? 0 : 1) : 0; };
  /* 씨앗값(s)이 같으면 언제 어디서 만들어도 같은 문제가 나옴. 다른 인터넷 앱으로 학습지를 옮길 때 씀. y 는 뽑은 유형 번호 */
  function seeded(topic, kind, y, s) {
    const real = Math.random; let a = s | 0;
    const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    Math.random = rnd; BANK.setRng(rnd);
    try { const m = BANK.makeProblem(topic, kind, y); return { topic: m.topic, kind: m.kind, type: m.type, text: m.text, input: m.input, answer: m.answer, solution: m.solution, y, s }; }
    finally { Math.random = real; BANK.setRng(); }
  }
  function draw(topic, kind, used, cnt, catCnt) {
    const n = BANK.typeCount(topic, kind), order = shuffle(Array.from({ length: n }, (_, i) => i)).sort((a, b) => ((catCnt ? (catCnt[pCat(topic, kind, a)] || 0) - (catCnt[pCat(topic, kind, b)] || 0) : 0)) || ((cnt[tkey(topic, kind, a)] || 0) - (cnt[tkey(topic, kind, b)] || 0)) || (pTier(topic, kind, a) - pTier(topic, kind, b)));
    for (let i = 0; i < 200 * n; i++) {
      const p = seeded(topic, kind, order[Math.floor(i / 200)], Math.floor(Math.random() * 4294967296)), m = p;
      if (!used.has(same(p))) { used.add(same(p)); const k = tkey(topic, kind, m.type); cnt[k] = (cnt[k] || 0) + 1; if (catCnt) { const c = pCat(topic, kind, m.type); catCnt[c] = (catCnt[c] || 0) + 1; } return p; }
    }
    return null;
  }
  /* 주제마다 고르게 나눔. 한 주제의 문제가 바닥나면 다른 주제에서 채움 */
  function drawKind(kind, n, used) {
    const cnt = {}, catCnt = { suneung: 0, story: 0, visual: 0, orig: 0 };
    const out = []; let live = shuffle(set.topics);
    while (out.length < n && live.length) {
      const next = [];
      for (const t of live) { if (out.length >= n) break; const p = draw(t, kind, used, cnt, catCnt); if (p) { out.push(p); next.push(t); } }
      live = next;
    }
    return set.order === 'mix' ? shuffle(out) : out.sort((a, b) => ORDER.get(a.topic) - ORDER.get(b.topic));
  }
  function make() {
    if (!set.topics.length) return say('단원을 먼저 고르세요.');
    const want = set.basic + set.hard + set.top + set.bug;
    if (!want) return say('문항 수를 정하세요.');
    const used = new Set(), items = KINDS.flatMap(k => drawKind(k, set[k], used)), names = unitNames(), d = new Date();
    sheet = { id: `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase().padEnd(3, 'X')}`, when: d.getTime(), auto: names.length === 1 ? names[0] : names.length === 2 ? names.join(', ') : `${names[0]} 외 ${names.length - 1}단원`, title: set.title.trim(), items };
    before = null; view('q'); render(); document.querySelector('main').scrollTop = 0;
    say(items.length < want ? `이 단원에서는 겹치지 않는 문제가 ${items.length}개까지 나옵니다.` : '');
    if (innerWidth <= 860) document.querySelector('main').scrollIntoView();
  }
  function change(i, how) {
    const used = new Set(sheet.items.map(same)), old = sheet.items[i], items = sheet.items.slice();
    if (how === 'del') items.splice(i, 1);
    else {
      const cnt = {}; for (const q of sheet.items) { const k = tkey(q.topic, q.kind, q.type); cnt[k] = (cnt[k] || 0) + 1; }
      const p = draw(old.topic, old.kind, used, cnt); if (!p) return say('이 주제에는 더 뽑을 다른 문제가 없습니다.'); items.splice(i, 1, p);
    }
    before = sheet.items; sheet.items = items; render(); say(how === 'del' ? '문제를 뺐습니다.' : '다른 문제로 바꿨습니다.');
  }

  /* ── 종이에 놓기 ── */
  const MIXED = (n, d) => { const w = Math.floor(n / d), r = n % d; return BANK.mx(w, r, d); };
  const paper = html => html.replace(/<span class="blank">\?<\/span>/g, '<span class="blank"></span>');
  const list = (cls, arr) => `<ul class="${cls}${arr.every(o => o.includes('class="pic"')) ? ' pics' : ''}">${arr.map((o, i) => `<li><span>${MARK[i]}&nbsp;</span><span>${o}</span></li>`).join('')}</ul>`;
  function itemEl(p, i) {
    const e = el('div', 'item'), typed = p.input.type === 'num' || p.input.type === 'frac';
    let h = paper(p.text);
    if (p.input.type === 'frac') h = h.replace(/class="blank"/g, 'class="blank tall"');
    if (typed && !h.includes('class="blank')) h += ' <span class="blank"></span>';
    if (p.input.type === 'choice') h += list('opts', p.input.options);
    if (p.input.type === 'bug') h += `<ol class="lines">${p.input.lines.map((l, k) => `<li>${k + 1}번째 줄&nbsp; ${l}</li>`).join('')}</ol><p class="ask">처음으로 틀린 줄은 <span class="blank"></span>번째 줄이고, 까닭은 <span class="blank"></span></p>${list('opts', p.input.reasons)}`;
    e.style.setProperty('--gap', (typed ? GAP[set.space][p.kind] : 7) + 'mm');
    e.append(el('span', 'no', i + 1 + '.'));
    const t = el('div', 'txt', h); if (set.showTopic) t.prepend(el('span', 'topic', BANK.topicName(p.topic))); e.append(t);
    const tools = el('div', 'tools'); tools.append(btn('다른 문제로', () => change(i, 'new')), btn('빼기', () => change(i, 'del')));
    tools.children[0].setAttribute('aria-label', `${i + 1}번을 다른 문제로`); tools.children[1].setAttribute('aria-label', `${i + 1}번 빼기`);
    e.append(tools); return e;
  }
  function answerHtml(p) {
    const a = p.answer;
    if (p.input.type === 'num') return a.v.toLocaleString('en-US', { maximumFractionDigits: 6 });
    if (p.input.type === 'frac') return BANK.fr(a.n, a.d) + (a.n > a.d ? ` 또는 ${MIXED(a.n, a.d)}` : '');
    if (p.input.type === 'choice') return MARK[a.i];
    return `${a.line + 1}번째 줄, 까닭 ${MARK[a.reason]}`;
  }
  function answerEl(p, i) {
    const e = el('div', 'ans'); e.append(el('span', 'no', i + 1 + '.'));
    e.append(el('div', 'txt', `<b class="v">${answerHtml(p)}</b>` + (set.showSol ? p.solution.map(s => `<p>${s}</p>`).join('') : ''))); return e;
  }
  const kinds = () => KINDS.filter(k => sheet.items.some(p => p.kind === k));
  function blocks(fn) { const many = kinds().length > 1; let last = ''; return sheet.items.map((p, i) => { const b = [fn(p, i)]; if (many && p.kind !== last) b.unshift(el('div', 'sec', KIND[p.kind])); last = p.kind; return b; }); }

  function pages(box, groups, cols, answer) {
    const m = $('measure'), done = []; let page, body, col, room;
    const title = sheet.title || sheet.auto;
    const newPage = () => {
      page = el('div', `page s-${set.size}`);
      if (!done.length) {
        const h = el('div', 'head'), t = el('h3'); t.textContent = title + (answer ? ` (정답${set.showSol ? '과 풀이' : ''})` : ''); h.append(t);
        if (!answer) h.append(el('div', 'who', `<span><u></u> 학년 &nbsp;<u></u> 반 &nbsp;<u></u> 번 &nbsp; 이름 <u class="name"></u></span><span>맞힌 문제 <u></u> / ${sheet.items.length}</span>`));
        if (set.showPic) { const pic = $('logo').cloneNode(); pic.removeAttribute('id'); pic.className = 'mascot'; h.classList.add('pic-on'); h.append(pic); }
        page.append(h);
      }
      body = el('div', 'body' + (cols === 2 ? ' two' : '')); for (let i = 0; i < cols; i++) body.append(el('div', 'col'));
      page.append(body, el('div', 'foot')); done.push(page); m.append(page); col = 0; room = body.clientHeight;
    };
    /* 칸에 넣어 보고 넘치면 다음 칸으로 옮김. 빈 칸에도 넘치는 문제는 그대로 둠 */
    const used = c => Array.from(c.children).reduce((s, x) => { const cs = getComputedStyle(x); return s + x.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom); }, 0);
    newPage();
    for (const g of groups) {
      let c = body.children[col]; c.append(...g);
      /* 마지막 문제 아래 풀이 공간은 조금 줄어도 되므로 여유 2mm 를 둠 */
      if (used(c) > room + 1 && c.children.length > g.length) {
        g.forEach(x => x.remove()); if (!answer) c.classList.add('full');
        if (++col >= cols) newPage();
        body.children[col].append(...g);
      }
    }
    done.forEach((p, i) => { p.querySelector('.foot').innerHTML = `<span>학습지 번호 ${sheet.id}</span><span>${i + 1} / ${done.length}</span>`; });
    box.replaceChildren(...done);
  }
  function render() {
    $('empty').hidden = !!sheet; if (!sheet) return;
    pages($('pages-q'), blocks(itemEl), Number(set.cols), false);
    pages($('pages-a'), blocks(answerEl), 2, true);
    $('undo').hidden = !before; fit();
  }
  function fit() { const w = document.querySelector('main').clientWidth, mm = 794; document.documentElement.style.setProperty('--zoom', Math.min(1.15, Math.max(.35, (w - 28) / mm)).toFixed(3)); }
  function view(v) { $('pages-q').hidden = v !== 'q'; $('pages-a').hidden = v !== 'a'; $('view-q').setAttribute('aria-pressed', v === 'q'); $('view-a').setAttribute('aria-pressed', v === 'a'); }

  /* ── 저장·인쇄 ── */
  function save() {
    if (!sheet) return say('먼저 학습지를 만드세요.');
    let all = load(KEY_SAVED, []).filter(s => s.id !== sheet.id); all.unshift(sheet); all = all.slice(0, SAVE_MAX);
    let ok = store(KEY_SAVED, all); while (!ok && all.length > 1) { all.pop(); ok = store(KEY_SAVED, all); }
    drawSaved(); say(ok ? '저장했습니다. 왼쪽 아래 목록에서 다시 열 수 있습니다.' : '이 브라우저에는 저장할 수 없습니다.'); return ok;
  }
  function drawSaved() {
    const all = load(KEY_SAVED, []);
    if (!all.length) return $('saved').replaceChildren(el('li', 'note', '아직 없습니다. 저장하거나 인쇄하면 여기에 남습니다.'));
    $('saved').replaceChildren(...all.map(s => {
      const li = el('li'), b = btn(s.title || s.auto, () => { sheet = s; before = null; set.title = s.title; $('title').value = s.title; view('q'); render(); say(''); }), d = new Date(s.when);
      b.className = 'open'; const sm = el('small'); sm.textContent = `${d.getMonth() + 1}월 ${d.getDate()}일, ${s.items.length}문제, 번호 ${s.id}`; b.append(sm);
      li.append(b, btn('삭제', () => { store(KEY_SAVED, load(KEY_SAVED, []).filter(x => x.id !== s.id)); drawSaved(); })); return li;
    }));
  }
  /* 휴대전화의 카카오톡·네이버 같은 앱 안 화면에는 인쇄 기능이 없음. 이때는 학습지를 휴대전화의 인터넷 앱으로 옮겨 인쇄함 */
  const UA = navigator.userAgent, ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
  const KAKAO = /KAKAOTALK/i.test(UA);
  const INAPP = KAKAO || /NAVER\(|DaumApps|Instagram|FBAN|FBAV|BAND\/|everytimeApp|\bLine\//i.test(UA) || (ANDROID && /; wv\)/.test(UA));
  const PICK = { space: ['s', 'm', 'l'], cols: ['1', '2'], size: ['s', 'm', 'l'] }, SHOW = ['showTopic', 'showSol', 'showPic'];
  let job = [true, true], timer = 0;

  /* 학습지를 주소에 담음. 문제 글 대신 주제·유형·씨앗값만 담아 짧음. 예전에 저장한 학습지는 씨앗값이 없어 담지 못함 */
  function link() {
    if (!/^http/.test(location.protocol) || !sheet.items.every(p => p.s != null)) return '';
    const q = new URLSearchParams({ p: (job[0] ? 'q' : '') + (job[1] ? 'a' : ''), id: sheet.id, t: sheet.title, u: sheet.auto, w: sheet.when, o: Object.keys(PICK).map(k => set[k]).join('') + SHOW.map(k => +set[k]).join(''), n: sheet.items.map(p => [p.topic, KINDS.indexOf(p.kind), p.y, p.s.toString(36)].join('.')).join('_') });
    return `${location.origin}/?${q}`;
  }
  /* 주소에 담겨 온 학습지를 다시 만들고 인쇄 창을 띄움 */
  function receive() {
    const q = new URLSearchParams(location.search); if (!q.get('n')) return;
    history.replaceState(null, '', location.pathname);
    try {
      const items = q.get('n').split('_').slice(0, 200).map(x => {
        const [topic, k, y, s] = x.split('.'), kind = KINDS[k], type = Number(y), seed = parseInt(s, 36);
        if (!BANK.isTopic(topic) || !kind || !(Number.isInteger(type) && type >= 0 && type < BANK.typeCount(topic, kind)) || !(seed >= 0)) throw new Error('잘못된 주소');
        return seeded(topic, kind, type, seed);
      });
      if (!/^\d{4}-[A-Z0-9]{3}$/.test(q.get('id'))) throw new Error('잘못된 주소');
      const o = q.get('o') || ''; Object.keys(PICK).forEach((k, i) => { if (PICK[k].includes(o[i])) $(k).value = set[k] = o[i]; });
      SHOW.forEach((k, i) => { $(k).checked = set[k] = o[3 + i] === '1'; });
      sheet = { id: q.get('id'), when: Number(q.get('w')) || Date.now(), auto: (q.get('u') || '').slice(0, 80), title: (q.get('t') || '').slice(0, 40), items };
      set.title = $('title').value = sheet.title; keep();
    } catch (e) { sheet = null; return say('학습지를 옮기지 못했습니다. 다시 만들어 주세요.'); }
    const p = q.get('p') || 'qa'; view(p === 'a' ? 'a' : 'q'); render(); $('bar').scrollIntoView();
    const go = () => { render(); print(p.includes('q'), p.includes('a')); };
    document.fonts.load('700 16px Pretendard').then(go, go);
  }

  function help() {
    clearTimeout(timer);
    const url = link(), can = url && (KAKAO || ANDROID || IOS);
    $('out-text').textContent = can ? '지금 화면에서는 인쇄 창이 열리지 않습니다. 휴대전화의 인터넷 앱(크롬·삼성 인터넷·사파리)으로 이 학습지를 옮기면 인쇄 창이 바로 뜹니다.'
      : url ? '지금 화면에서는 인쇄 창이 열리지 않습니다. 주소를 복사해 크롬이나 사파리에 붙여 넣으면 인쇄 창이 뜹니다.'
      : '지금 화면에서는 인쇄 창이 열리지 않습니다. 크롬이나 사파리에서 worksheet.daramnote.com 을 열고 학습지를 새로 만들어 인쇄해 주세요.';
    $('out-go').hidden = !can; $('out-copy').hidden = !url;
    if (!$('out').open) $('out').showModal();
  }
  function outside() {
    const url = link(); if (!url) return help();
    if (KAKAO) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
    else if (ANDROID) location.href = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=${location.protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
    else if (IOS) location.href = 'x-safari-' + url;
  }
  async function copy() {
    const url = link(); let ok = true;
    try { await navigator.clipboard.writeText(url); }
    catch (e) { const t = el('textarea'); t.value = url; $('out').append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
    $('out-text').textContent = ok ? '주소를 복사했습니다. 크롬이나 사파리의 주소창에 붙여 넣으면 인쇄 창이 뜹니다.' : '주소를 복사하지 못했습니다. 화면 메뉴에서 [다른 브라우저로 열기]를 눌러 주세요.';
  }

  function print(q, a) {
    if (!sheet) return say('먼저 학습지를 만드세요.');
    if (!sheet.items.length) return say('문제가 없습니다. 학습지를 다시 만드세요.');
    save(); job = [q, a]; document.body.classList.toggle('print-q', q); document.body.classList.toggle('print-a', a);
    if (INAPP) { help(); return outside(); }
    /* 인쇄 창이 뜨면 beforeprint 가 옴. 휴대전화에서 오지 않으면 인쇄를 못 하는 화면이므로 옮기는 방법을 알려 줌 */
    clearTimeout(timer); if (ANDROID || IOS) timer = setTimeout(() => { if (!document.hidden) help(); }, 1500);
    try { window.print(); } catch (e) { help(); }
  }

  /* ── 연결 ── */
  document.querySelectorAll('[data-step]').forEach(b => { const [k, d] = b.dataset.step.split(','); b.onclick = () => setCount(k, set[k] + Number(d)); });
  KINDS.forEach(k => { $('n-' + k).onchange = e => setCount(k, e.target.value); });
  ['space', 'cols', 'size', 'order'].forEach(k => { $(k).value = set[k]; $(k).onchange = e => { set[k] = e.target.value; keep(); if (k === 'order') { if (sheet) say('문제 순서는 학습지를 새로 만들 때 적용됩니다.'); } else render(); }; });
  ['showTopic', 'showSol', 'showPic'].forEach(k => { $(k).checked = set[k]; $(k).onchange = e => { set[k] = e.target.checked; keep(); render(); }; });
  $('title').value = set.title; $('title').oninput = e => { set.title = e.target.value; keep(); if (sheet) { sheet.title = set.title.trim(); render(); } };
  $('make').onclick = make; $('save').onclick = save;
  $('undo').onclick = () => { sheet.items = before; before = null; render(); say('되돌렸습니다.'); };
  $('view-q').onclick = () => view('q'); $('view-a').onclick = () => view('a');
  $('print-q').onclick = () => print(true, false); $('print-a').onclick = () => print(false, true); $('print-all').onclick = () => print(true, true);
  document.body.classList.add('print-q'); window.addEventListener('resize', fit);
  window.addEventListener('beforeprint', () => { clearTimeout(timer); if ($('out').open) $('out').close(); });
  $('out-go').onclick = outside; $('out-copy').onclick = copy; $('out-close').onclick = () => $('out').close();
  drawUnits(); drawCounts(); drawSaved(); fit(); receive();
  document.fonts.load('700 16px Pretendard').then(() => { if (sheet) render(); });
})();

/* 다람 학습지 — 단원과 문항 수를 고르면 기본·심화 문제로 A4 학습지와 정답지를 만듦.
   학생 정보는 받지 않음. 만든 학습지는 이 컴퓨터 브라우저에만 저장됨. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const KIND = { basic: '기본 문제', hard: '심화 문제', top: '최고 난도 문제', bug: '틀린 풀이 찾기' };
  const KINDS = Object.keys(KIND), MARK = ['①', '②', '③', '④', '⑤'];
  const PRESETS = [[15, 5, 0], [10, 10, 0], [20, 0, 0], [0, 10, 0], [10, 7, 3], [0, 0, 5]]; // 기본, 심화, 최고 난도
  const SHORT = ['기본', '심화', '최고'], NAME = { basic: '기본', hard: '심화', top: '최고 난도', bug: '틀린 풀이' };
  const MAX = { basic: 60, hard: 60, top: 60, bug: 20 };
  /* 문제 구성: 갈래마다 뽑는 비중. 0 은 다른 갈래가 떨어졌을 때만 뽑음 */
  const MIX = { short: { orig: 8, visual: 2, story: 0, suneung: 0 }, even: { orig: 1, visual: 1, story: 1, suneung: 1 }, long: { orig: 1, visual: 1, story: 4, suneung: 4 } };
  const FIT_MAX = 6; // 정할 수 있는 가장 많은 쪽수
  const GAP = { s: { basic: 5, hard: 11, top: 18 }, m: { basic: 13, hard: 25, top: 38 }, l: { basic: 26, hard: 45, top: 62 } }; // 풀이 공간(mm)
  const KEY_KIT = 'worksheet.kits', KIT_MAX = 20;
  const KEY_SET = 'worksheet.set', KEY_SAVED = 'worksheet.saved', SAVE_MAX = 40;
  const ORDER = new Map(BANK.UNITS.flatMap(u => u.topics).map((t, i) => [t.id, i]));

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const set = Object.assign({ grade: 6, term: 1, topics: [], basic: 15, hard: 5, top: 0, bug: 0, title: '', space: 'm', cols: '2', size: 'm', order: 'unit', mix: 'even', fit: 0, how: 'count', showTopic: false, showSol: true, showPic: true }, load(KEY_SET, {}));
  set.topics = set.topics.filter(BANK.isTopic); if (!MIX[set.mix]) set.mix = 'even'; if (!(Number.isInteger(set.fit) && set.fit >= 0 && set.fit <= FIT_MAX)) set.fit = 0; if (set.how !== 'style') set.how = 'count';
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
    const on = KINDS.filter(k => set[k]);
    $('how-row').hidden = !set.fit; drawKits();
    $('total').textContent = !set.fit ? `모두 ${set.basic + set.hard + set.top + set.bug}문제` : !on.length ? '문항 수를 정하세요.' : set.how === 'style' ? `모두 ${on.reduce((s, k) => s + set[k], 0)}문제를 문제지 ${set.fit}쪽에 넣습니다. 풀이 공간은 저절로 정하고, 자리가 모자라면 글자도 줄입니다.` : on.length > 1 ? `문제지 ${set.fit}쪽을 채울 만큼 뽑습니다. 위 문항 수는 비율(${on.map(k => `${NAME[k]} ${set[k]}`).join(' : ')})로만 씁니다.` : `문제지 ${set.fit}쪽을 채울 만큼 ${NAME[on[0]]} 문제를 뽑습니다.`;
  }
  const setCount = (k, v) => { set[k] = Math.max(0, Math.min(MAX[k], Math.round(Number(v)) || 0)); keep(); drawCounts(); };

  /* ── 자주 쓰는 설정 ── 단원과 제목은 빼고 이름을 붙여 이 브라우저에 저장함 */
  const LAYOUT = { space: ['s', 'm', 'l'], cols: ['1', '2'], size: ['s', 'm', 'l'], order: ['unit', 'mix'], mix: Object.keys(MIX), how: ['count', 'style'] }, FLAG = ['showTopic', 'showSol', 'showPic'];
  const KIT = [...KINDS, 'fit', ...Object.keys(LAYOUT), ...FLAG];
  const kits = () => { const a = load(KEY_KIT, []); return Array.isArray(a) ? a.filter(k => k && typeof k.name === 'string' && k.set) : []; };
  const kitSay = t => { $('kit-note').textContent = t; };
  function drawKits() {
    const all = kits();
    $('kits').replaceChildren(...all.map(k => {
      const li = el('li'), b = btn(k.name, () => useKit(k)), x = btn('삭제', () => { store(KEY_KIT, kits().filter(v => v.name !== k.name)); drawKits(); kitSay(`'${k.name}' 설정을 지웠습니다.`); });
      b.className = 'open'; b.setAttribute('aria-pressed', KIT.every(i => k.set[i] === set[i])); x.setAttribute('aria-label', `${k.name} 설정 삭제`); li.append(b, x); return li;
    }));
    if (!all.length) kitSay('문항 수·구성·쪽수·모양을 정한 뒤 이름을 붙여 저장하면, 다음부터 한 번에 고를 수 있습니다. 단원과 제목은 저장하지 않습니다.');
  }
  function saveKit() {
    const name = $('kit-name').value.trim(); if (!name) { kitSay('설정 이름을 적으세요.'); return $('kit-name').focus(); }
    const all = kits(), at = all.findIndex(k => k.name === name), kit = { name, set: Object.fromEntries(KIT.map(k => [k, set[k]])) };
    if (at < 0 && all.length >= KIT_MAX) return kitSay(`설정은 ${KIT_MAX}개까지 저장합니다. 안 쓰는 것을 지우세요.`);
    if (at < 0) all.push(kit); else all[at] = kit;
    if (!store(KEY_KIT, all)) return kitSay('이 브라우저에는 저장할 수 없습니다.');
    $('kit-name').value = ''; drawKits(); kitSay(at < 0 ? `'${name}' 설정을 저장했습니다.` : `'${name}' 설정을 지금 값으로 바꿔 저장했습니다.`);
  }
  function useKit(k) {
    KINDS.forEach(i => { const n = Math.round(Number(k.set[i])); if (n >= 0) set[i] = Math.min(MAX[i], n); });
    Object.keys(LAYOUT).forEach(i => { if (LAYOUT[i].includes(k.set[i])) set[i] = k.set[i]; }); FLAG.forEach(i => { if (typeof k.set[i] === 'boolean') set[i] = k.set[i]; });
    if (Number.isInteger(k.set.fit) && k.set.fit >= 0 && k.set.fit <= FIT_MAX) set.fit = k.set.fit;
    keep(); showSet(); drawCounts(); if (sheet) restyle(); kitSay(`'${k.name}' 설정으로 바꿨습니다. ${set.topics.length ? '[학습지 만들기]를 누르세요.' : '단원을 고르고 [학습지 만들기]를 누르세요.'}`);
  }
  const showSet = () => { [...Object.keys(LAYOUT), 'fit'].forEach(k => { $(k).value = set[k]; }); FLAG.forEach(k => { $(k).checked = set[k]; }); };

  /* ── 문제 뽑기 ── */
  /* 같은 문제인지 가리는 글. 보기 차례만 다른 것은 같은 문제로 봄 */
  const same = p => p.topic + p.kind + p.text + (p.input.options ? p.input.options[p.answer.i] : '') + (p.input.lines ? p.input.lines.join() : '');
  /* 숫자만 바꾼 같은 문제인지 가리는 글. 다른 주제에 같은 문제가 들어 있기도 해서 유형 번호만으로는 가릴 수 없음 */
  const shape = p => '#' + p.text.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/[\d.,]+/g, '0').replace(/\s+/g, ' ').trim();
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
    /* 비중에 견주어 덜 나온 갈래부터 */
    const turn = y => { if (!catCnt) return 0; const c = pCat(topic, kind, y), w = MIX[set.mix][c], g = (catCnt[c] || 0) + 1; return w ? g / w : 1e6 + g; };
    const n = BANK.typeCount(topic, kind), order = shuffle(Array.from({ length: n }, (_, i) => i)).sort((a, b) => (turn(a) - turn(b)) || ((cnt[tkey(topic, kind, a)] || 0) - (cnt[tkey(topic, kind, b)] || 0)) || (pTier(topic, kind, a) - pTier(topic, kind, b)));
    const take = (p, y) => { used.add(same(p)); used.add(shape(p)); const k = tkey(topic, kind, y); cnt[k] = (cnt[k] || 0) + 1; if (catCnt) { const c = pCat(topic, kind, y); catCnt[c] = (catCnt[c] || 0) + 1; } return p; };
    const roll = y => seeded(topic, kind, y, Math.floor(Math.random() * 4294967296));
    /* 먼저 이 학습지에 없는 모양의 문제를 찾고, 없으면 숫자만 다른 문제라도 뽑음 */
    for (const y of order) { const p = roll(y); if (!used.has(same(p)) && !used.has(shape(p))) return take(p, y); }
    for (let i = 0; i < 200 * n; i++) { const y = order[Math.floor(i / 200)], p = roll(y); if (!used.has(same(p))) return take(p, y); }
    return null;
  }
  /* 주제마다 고르게 나눔. 한 주제의 문제가 바닥나면 다른 주제에서 채움 */
  function pool(kind, n, used) {
    const cnt = {}, catCnt = { suneung: 0, story: 0, visual: 0, orig: 0 };
    const out = []; let live = shuffle(set.topics);
    while (out.length < n && live.length) {
      const next = [];
      for (const t of live) { if (out.length >= n) break; const p = draw(t, kind, used, cnt, catCnt); if (p) { out.push(p); next.push(t); } }
      live = next;
    }
    return out;
  }
  const arrange = list => set.order === 'mix' ? shuffle(list) : list.slice().sort((a, b) => ORDER.get(a.topic) - ORDER.get(b.topic));
  /* n 문제를 문항 수 칸의 비율대로 종류별로 나눔 */
  function split(n) {
    const sum = KINDS.reduce((s, k) => s + set[k], 0), raw = KINDS.map(k => n * set[k] / sum), out = raw.map(Math.floor);
    raw.map((r, i) => [r - out[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, n - out.reduce((s, x) => s + x, 0)).forEach(([, i]) => { out[i]++; }); return out;
  }
  /* 정한 쪽수를 채울 만큼 뽑음. 넉넉히 뽑아 놓고, 들어가는 가장 많은 문항 수를 반씩 좁혀 가며 찾음 */
  function fitItems(used) {
    const top = Math.min(180, set.fit * 30), pools = split(top).map((n, i) => n ? pool(KINDS[i], Math.min(n + 8, MAX[KINDS[i]] * 3), used) : []);
    const pickN = n => split(n).map((c, i) => pools[i].slice(0, c)), flat = p => p.flatMap(arrange);
    const ok = items => { sheet = { ...sheet, items }; const box = el('div'); pages(box, blocks(itemEl), Number(set.cols), false); return box.children.length <= set.fit; };
    /* 한 쪽에 10문제쯤으로 어림해 시작하고, 재 본 쪽수에 맞춰 위아래로 좁힘 (많은 문제를 놓아 볼수록 느림) */
    let lo = 1, hi = top, mid = Math.min(top, set.fit * 10); if (ok(flat(pickN(mid)))) { lo = mid; mid = Math.min(top, Math.ceil(mid * 1.5)); while (lo < top) { if (ok(flat(pickN(mid)))) { lo = mid; if (mid === top) break; mid = Math.min(top, Math.ceil(mid * 1.5)); } else { hi = mid - 1; break; } } } else hi = mid - 1;
    while (lo < hi) { mid = Math.ceil((lo + hi) / 2); if (ok(flat(pickN(mid)))) lo = mid; else hi = mid - 1; }
    /* 다음 문제가 길어 안 들어가면, 뒤에 뽑아 둔 것 가운데 들어가는 것으로 빈 곳을 채움 */
    let best = pickN(lo);
    for (let n = lo + 1; n <= lo + 3; n++) {
      const want = split(n), i = want.findIndex((c, k) => c > best[k].length); if (i < 0) break;
      const rest = pools[i].filter(p => !best[i].includes(p)).slice(0, 8); let hit = false;
      for (const p of rest) { const next = best.map((b, k) => k === i ? [...b, p] : b); if (ok(flat(next))) { best = next; hit = true; break; } }
      if (!hit) break;
    }
    return flat(best);
  }
  function make() {
    if (!set.topics.length) return say('단원을 먼저 고르세요.');
    const want = set.basic + set.hard + set.top + set.bug;
    if (!want) return say('문항 수를 정하세요.');
    if (set.fit && !document.fonts.check('700 16px Pretendard')) return document.fonts.load('700 16px Pretendard').then(make, make); // 글꼴이 있어야 쪽수를 바르게 잼
    const used = new Set(), names = unitNames(), d = new Date();
    sheet = { id: `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.random().toString(36).slice(2, 5).toUpperCase().padEnd(3, 'X')}`, when: d.getTime(), auto: names.length === 1 ? names[0] : names.length === 2 ? names.join(', ') : `${names[0]} 외 ${names.length - 1}단원`, title: set.title.trim(), v: BANK.VERSION, items: [], fit: set.fit };
    const auto = set.fit && set.how === 'style', items = set.fit && !auto ? fitItems(used) : KINDS.flatMap(k => arrange(pool(k, set[k], used))); sheet = { ...sheet, items }; // fitItems 가 재는 동안 sheet 를 바꾸므로 다시 넣음
    const swapped = auto ? squeeze(used) : 0; if (auto) sheet.look = findLook();
    before = null; view('q'); render(); document.querySelector('main').scrollTop = 0;
    const count = $('pages-q').children.length;
    if (auto) say(lookSay(count) + (swapped ? ` 자리가 모자라 긴 문제 ${swapped}개를 짧은 문제로 바꿨습니다.` : '') + (items.length < want ? ` 겹치지 않는 문제가 ${items.length}개까지 나옵니다.` : ''));
    else if (set.fit) say(`${count}쪽에 ${items.length}문제를 넣었습니다. (${KINDS.filter(k => items.some(p => p.kind === k)).map(k => `${NAME[k]} ${items.filter(p => p.kind === k).length}`).join(', ')})${count < set.fit ? ' 이 단원에서는 문제를 더 뽑을 수 없습니다.' : ''}`);
    else say(items.length < want ? `이 단원에서는 겹치지 않는 문제가 ${items.length}개까지 나옵니다.` : '');
    if (innerWidth <= 860) document.querySelector('main').scrollIntoView();
  }
  function change(i, how) {
    const used = new Set(sheet.items.flatMap(p => [same(p), shape(p)])), old = sheet.items[i], items = sheet.items.slice();
    if (how === 'del') items.splice(i, 1);
    else {
      const cnt = {}; for (const q of sheet.items) { const k = tkey(q.topic, q.kind, q.y ?? q.type); cnt[k] = (cnt[k] || 0) + 1; }
      const cats = {}; sheet.items.forEach((q, k) => { if (k !== i && q.kind === old.kind) { const c = pCat(q.topic, q.kind, q.y ?? q.type); cats[c] = (cats[c] || 0) + 1; } });
      const p = draw(old.topic, old.kind, used, cnt, cats); if (!p) return say('이 주제에는 더 뽑을 다른 문제가 없습니다.'); items.splice(i, 1, p);
    }
    before = sheet.items; sheet.items = items; restyle(); say(how === 'del' ? '문제를 뺐습니다.' : '다른 문제로 바꿨습니다.'); if (how !== 'del') refit();
  }

  /* ── 종이에 놓기 ── */
  const MIXED = (n, d) => { const w = Math.floor(n / d), r = n % d; return BANK.mx(w, r, d); };
  const paper = html => html.replace(/<span class="blank">\?<\/span>/g, '<span class="blank"></span>');
  const list = (cls, arr) => `<ul class="${cls}${arr.every(o => o.includes('class="pic"')) ? ' pics' : ''}">${arr.map((o, i) => `<li><span>${MARK[i]}&nbsp;</span><span>${o}</span></li>`).join('')}</ul>`;
  /* 풀이 공간(mm). 모양을 저절로 맞춘 학습지(sheet.look)는 '보통'에 배율 f 를 곱함 */
  const gapOf = (kind, typed) => { const l = sheet.look; if (!l) return typed ? GAP[set.space][kind] : 7; return typed ? Math.min(90, GAP.m[kind] * l.f) : Math.min(40, Math.max(3, 7 * l.f)); };
  function itemEl(p, i) {
    const e = el('div', 'item'), typed = p.input.type === 'num' || p.input.type === 'frac';
    let h = paper(p.text);
    if (p.input.type === 'frac') h = h.replace(/class="blank"/g, 'class="blank tall"');
    if (typed && !h.includes('class="blank')) h += ' <span class="blank"></span>';
    if (p.input.type === 'choice') h += list('opts', p.input.options);
    if (p.input.type === 'bug') h += `<ol class="lines">${p.input.lines.map((l, k) => `<li>${k + 1}번째 줄&nbsp; ${l}</li>`).join('')}</ol><p class="ask">처음으로 틀린 줄은 <span class="blank"></span>번째 줄이고, 까닭은 <span class="blank"></span></p>${list('opts', p.input.reasons)}`;
    e.style.setProperty('--gap', gapOf(p.kind, typed) + 'mm');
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

  /* 삽화의 글자가 그림 칸 밖으로 나가면 칸을 그만큼 넓힘. 화면에 놓인 뒤에 재야 함 */
  function fitPics(root) {
    for (const s of root.querySelectorAll('svg')) {
      const v = s.viewBox.baseVal, at = s.getScreenCTM(); if (!v || !v.width || !at) continue;
      let x1 = v.x, y1 = v.y, x2 = v.x + v.width, y2 = v.y + v.height; const inv = at.inverse();
      for (const t of s.querySelectorAll('text')) {
        const r = t.getBBox(), m = t.getScreenCTM(); if (!r.width || !m) continue; const c = inv.multiply(m);
        for (const [x, y] of [[r.x, r.y], [r.x + r.width, r.y], [r.x, r.y + r.height], [r.x + r.width, r.y + r.height]]) { const q = new DOMPoint(x, y).matrixTransform(c); x1 = Math.min(x1, q.x - 1); x2 = Math.max(x2, q.x + 1); y1 = Math.min(y1, q.y); y2 = Math.max(y2, q.y); }
      }
      const w = x2 - x1, h = y2 - y1; if (w - v.width < .5 && h - v.height < .5) continue;
      const kw = w / v.width, kh = h / v.height, W = parseFloat(s.getAttribute('width')), H = parseFloat(s.getAttribute('height'));
      s.setAttribute('viewBox', [x1, y1, w, h].map(n => n.toFixed(1)).join(' ')); if (W) s.setAttribute('width', (W * kw).toFixed(1)); if (H) s.setAttribute('height', (H * kh).toFixed(1));
    }
  }
  window.fitPics = fitPics; // 검사(tests/pics.cjs)에서도 씀

  function pages(box, groups, cols, answer) {
    const m = $('measure'), done = []; let page, body, col, room;
    const title = sheet.title || sheet.auto;
    const newPage = () => {
      page = el('div', `page s-${sheet.look ? sheet.look.size : set.size}`);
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
      let c = body.children[col]; c.append(...g); g.forEach(fitPics);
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
    $('empty').hidden = !!sheet; document.body.classList.toggle('has-sheet', !!sheet); if (!sheet) return;
    pages($('pages-q'), blocks(itemEl), Number(set.cols), false);
    pages($('pages-a'), blocks(answerEl), 2, true);
    $('undo').hidden = !before; fit();
  }
  /* 문항 수는 그대로 두고 정한 쪽수에 들어가는 가장 넉넉한 모양을 찾음. 고른 글자 크기부터 해 보고, 풀이 공간이 너무 좁아질 때만 글자를 줄임 */
  function findLook() {
    const size = ['l', 'm', 's'], sizes = size.slice(size.indexOf(set.size)), was = sheet.look, box = el('div');
    const ok = (size, f) => { sheet.look = { size, f }; pages(box, blocks(itemEl), Number(set.cols), false); return box.children.length <= sheet.fit; };
    const widest = (size, lo, hi) => { if (ok(size, hi)) return { size, f: hi }; while (hi - lo > .02) { const m = Math.round((lo + hi) * 500) / 1000; if (ok(size, m)) lo = m; else hi = m; } return { size, f: lo }; };
    let out = null;
    for (const s of sizes) if (ok(s, .6)) { out = widest(s, .6, 4); break; }
    if (!out) out = ok('s', .3) ? widest('s', .3, .6) : { size: 's', f: .3 };
    sheet.look = was; return out;
  }
  /* 가장 좁게 해도 안 들어가면, 가장 긴 문제부터 같은 주제·종류의 짧은 문제로 바꿈. 바꾼 문제 수를 돌려줌 */
  function squeeze(used) {
    const box = el('div'), fits = f => { sheet.look = { size: 's', f }; pages(box, blocks(itemEl), Number(set.cols), false); return box.children.length <= sheet.fit; };
    if (fits(.3)) return 0;
    const page = el('div', 'page s-s'), body = el('div', 'body' + (set.cols === '2' ? ' two' : '')), col = el('div', 'col'); body.append(col); if (set.cols === '2') body.append(el('div', 'col')); page.append(body); $('measure').append(page);
    const tall = p => { const e = itemEl(p, 0); col.replaceChildren(e); fitPics(e); return e.offsetHeight; };
    const list = sheet.items.map(p => ({ p, h: tall(p), done: false, first: p })); let tries = 0;
    while (tries++ < 80) {
      const x = list.filter(i => !i.done).sort((m, n) => n.h - m.h)[0]; if (!x) break;
      x.done = true; let best = null;
      for (let i = 0; i < 6; i++) { const p = draw(x.p.topic, x.p.kind, used, {}); if (!p) break; const h = tall(p); if (h < x.h * .85 && (!best || h < best.h)) best = { p, h }; }
      if (!best) continue;
      x.p = best.p; x.h = best.h; sheet.items = list.map(i => i.p); if (fits(.45)) break;
    }
    page.remove(); return list.filter(i => i.p !== i.first).length;
  }
  function lookSay(n) {
    const l = sheet.look, c = sheet.items.length;
    if (n > sheet.fit) return `${c}문제는 ${sheet.fit}쪽에 다 들어가지 않습니다. 가장 좁게 해도 ${n}쪽입니다. 문항 수를 줄이거나 [문제 구성]을 짧은 문제 위주로 바꿔 보세요.`;
    if (n < sheet.fit) return `${c}문제는 풀이 공간을 가장 넓게 해도 ${n}쪽입니다.`;
    return `${n}쪽에 ${c}문제를 넣었습니다. (글자 ${{ s: '작게', m: '보통', l: '크게' }[l.size]}, 풀이 공간 ${l.f < .5 ? '아주 좁게' : l.f < .85 ? '좁게' : l.f < 1.3 ? '보통' : l.f < 2.2 ? '넓게' : '아주 넓게'})`;
  }
  /* 다시 그림. 모양을 저절로 맞춘 학습지는 쪽수가 지켜지도록 모양을 다시 찾음 */
  function restyle() { if (sheet && sheet.look && sheet.items.length) sheet.look = findLook(); render(); }

  /* 쪽수를 맞춘 뒤 모양이나 문제를 바꿔 쪽수가 달라지면 알려 줌 */
  function refit() { const n = $('pages-q').children.length; if (sheet && sheet.look) return say(lookSay(n)); if (sheet && sheet.fit && n !== sheet.fit) say(`바꾼 뒤 ${n}쪽이 됐습니다. ${sheet.fit}쪽에 맞추려면 [학습지 만들기]를 다시 누르세요.`); }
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
  let job = [true, true, false], timer = 0; // 문제지, 정답지, PDF 로 만들지

  /* 학습지를 주소에 담음. 문제 글 대신 주제·유형·씨앗값만 담아 짧음. 예전에 저장한 학습지는 씨앗값이 없어 담지 못함 */
  function link() {
    if (!/^http/.test(location.protocol) || sheet.v !== BANK.VERSION || !sheet.items.every(p => p.s != null)) return ''; // 문제 은행이 바뀌면 같은 씨앗값이라도 다른 문제가 나오므로 옮기지 않음
    const q = new URLSearchParams({ p: (job[0] ? 'q' : '') + (job[1] ? 'a' : '') + (job[2] ? 'f' : ''), v: sheet.v, id: sheet.id, t: sheet.title, u: sheet.auto, w: sheet.when, o: Object.keys(PICK).map(k => set[k]).join('') + SHOW.map(k => +set[k]).join(''), l: sheet.look ? sheet.look.size + sheet.look.f : '', f: sheet.fit || 0, n: sheet.items.map(p => [p.topic, KINDS.indexOf(p.kind), p.y, p.s.toString(36)].join('.')).join('_') });
    return `${location.origin}/?${q}`;
  }
  /* 주소에 담겨 온 학습지를 다시 만들고 인쇄 창을 띄움 */
  function receive() {
    const q = new URLSearchParams(location.search); if (!q.get('n')) return;
    history.replaceState(null, '', location.pathname);
    try {
      if (q.get('v') !== BANK.VERSION) throw new Error('문제 은행이 바뀜');
      const items = q.get('n').split('_').slice(0, 200).map(x => {
        const [topic, k, y, s] = x.split('.'), kind = KINDS[k], type = Number(y), seed = parseInt(s, 36);
        if (!BANK.isTopic(topic) || !kind || !(Number.isInteger(type) && type >= 0 && type < BANK.typeCount(topic, kind)) || !(seed >= 0)) throw new Error('잘못된 주소');
        return seeded(topic, kind, type, seed);
      });
      if (!/^\d{4}-[A-Z0-9]{3}$/.test(q.get('id'))) throw new Error('잘못된 주소');
      const o = q.get('o') || ''; Object.keys(PICK).forEach((k, i) => { if (PICK[k].includes(o[i])) $(k).value = set[k] = o[i]; });
      SHOW.forEach((k, i) => { $(k).checked = set[k] = o[3 + i] === '1'; });
      sheet = { id: q.get('id'), when: Number(q.get('w')) || Date.now(), auto: (q.get('u') || '').slice(0, 80), title: (q.get('t') || '').slice(0, 40), v: BANK.VERSION, items };
      const l = /^([sml])(\d(?:\.\d+)?)$/.exec(q.get('l') || ''), f = Number(q.get('f')); if (Number.isInteger(f) && f > 0 && f <= FIT_MAX) { sheet.fit = f; if (l) sheet.look = { size: l[1], f: Math.min(4, Math.max(.3, Number(l[2]))) }; }
      set.title = $('title').value = sheet.title; keep();
    } catch (e) { sheet = null; return say('학습지를 옮기지 못했습니다. 다시 만들어 주세요.'); }
    const p = q.get('p') || 'qa'; view(p.includes('q') ? 'q' : 'a'); render(); $('bar').scrollIntoView();
    const go = () => { render(); if (p.includes('f')) { save(); openPdf(p.replace('f', '')); makePdf(); } else print(p.includes('q'), p.includes('a')); };
    document.fonts.load('700 16px Pretendard').then(go, go);
  }

  function help() {
    clearTimeout(timer);
    const url = link(), can = url && (KAKAO || ANDROID || IOS);
    const what = job[2] ? 'PDF를 저장할 수 없습니다' : '인쇄 창이 열리지 않습니다', then = job[2] ? 'PDF가 바로 만들어집니다' : '인쇄 창이 바로 뜹니다';
    $('out-title').textContent = job[2] ? '인터넷 앱에서 PDF 만들기' : '인터넷 앱에서 인쇄하기'; $('out-go').textContent = job[2] ? '인터넷 앱으로 열기' : '인터넷 앱으로 열어 인쇄';
    $('out-text').textContent = `지금 화면에서는 ${what}. ` + (can ? `휴대전화의 인터넷 앱(크롬·삼성 인터넷·사파리)으로 이 학습지를 옮기면 ${then}.`
      : url ? `주소를 복사해 크롬이나 사파리에 붙여 넣으면 ${then}.`
      : '크롬이나 사파리에서 worksheet.daramnote.com 을 열고 학습지를 새로 만들어 주세요.');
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
    $('out-text').textContent = ok ? '주소를 복사했습니다. 크롬이나 사파리의 주소창에 붙여 넣으세요.' : '주소를 복사하지 못했습니다. 화면 메뉴에서 [다른 브라우저로 열기]를 눌러 주세요.';
  }

  function print(q, a) {
    if (!sheet) return say('먼저 학습지를 만드세요.');
    if (!sheet.items.length) return say('문제가 없습니다. 학습지를 다시 만드세요.');
    save(); job = [q, a, false]; document.body.classList.toggle('print-q', q); document.body.classList.toggle('print-a', a);
    if (INAPP) { help(); return outside(); }
    /* 인쇄 창이 뜨면 beforeprint 가 옴. 휴대전화에서 오지 않으면 인쇄를 못 하는 화면이므로 옮기는 방법을 알려 줌 */
    clearTimeout(timer); if (ANDROID || IOS) timer = setTimeout(() => { if (!document.hidden) help(); }, 1500);
    try { window.print(); } catch (e) { help(); }
  }

  /* ── PDF 저장·공유 ── 종이를 한 쪽씩 그림으로 바꿔 A4 PDF 로 묶음. 이 기기 안에서만 만들고 어디로도 보내지 않음 */
  const PW = 794, PH = 1123, DPI = 2.1; // A4 를 화면 점으로 센 크기, 200dpi 쯤으로 키우는 배율
  let part = 'qa', file = null, turn = 0;
  const dataUrl = async u => { const b = await (await fetch(u)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); };
  async function pageCss() {
    let css = [...document.styleSheets].flatMap(s => [...s.cssRules].filter(r => !(r instanceof CSSMediaRule)).map(r => r.cssText)).join('\n');
    const m = css.match(/url\("?([^")]+\.woff2)"?\)/); if (m) css = css.replace(m[0], `url("${await dataUrl(m[1])}")`);
    return css;
  }
  async function pageImage(page, css) {
    const c = page.cloneNode(true); c.querySelectorAll('.tools').forEach(x => x.remove()); c.style.margin = '0'; c.style.boxShadow = 'none';
    for (const i of c.querySelectorAll('img')) if (!i.src.startsWith('data:')) i.src = await dataUrl(i.src);
    const style = el('style'); style.textContent = css;
    const box = el('div'); box.style.cssText = 'font-family:Pretendard,sans-serif;font-size:16px;word-break:keep-all;overflow-wrap:break-word;background:#fff'; box.append(style, c);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(box)}</foreignObject></svg>`;
    const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('그림 실패')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    return img;
  }
  async function pageJpeg(page, css, canvas) {
    const img = await pageImage(page, css), g = canvas.getContext('2d', { willReadFrequently: true });
    const paint = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(img, 0, 0, canvas.width, canvas.height); };
    paint();
    /* 사파리는 글꼴과 그림을 늦게 읽어 첫 그림에서 빠질 수 있으므로 잠시 뒤 다시 그림 */
    if (IOS || !/Chrome|Firefox/.test(UA)) for (let i = 0; i < 2; i++) { await new Promise(ok => setTimeout(ok, 250)); paint(); }
    const d = g.getImageData(0, 0, canvas.width, canvas.height).data; let ink = 0;
    for (let i = 0; i < d.length; i += 28) if (d[i] < 128) ink++;
    if (ink < 50) throw new Error('빈 쪽');
    const b = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', .92)); return new Uint8Array(await b.arrayBuffer());
  }
  function pdfBlob(jpegs, w, h) {
    const out = [], at = []; let size = 0;
    const put = x => { const b = typeof x === 'string' ? new TextEncoder().encode(x) : x; out.push(b); size += b.length; };
    const obj = (n, head, data) => { at[n] = size; put(`${n} 0 obj\n${head}\n`); if (data) { put('stream\n'); put(data); put('\nendstream\n'); } put('endobj\n'); };
    put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
    jpegs.forEach((j, i) => {
      const n = 3 + i * 3, draw = new TextEncoder().encode('q 595.28 0 0 841.89 0 0 cm /P Do Q');
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
      obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>`, j);
      obj(n + 2, `<< /Length ${draw.length} >>`, draw);
    });
    const start = size; put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${at.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(out, { type: 'application/pdf' });
  }
  function drawPdf(text) {
    document.querySelectorAll('#pdf-part button').forEach(b => b.setAttribute('aria-pressed', b.dataset.part === part));
    $('pdf-make').hidden = !!file; $('pdf-save').hidden = !file; $('pdf-save').classList.toggle('main', !!file);
    const can = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); $('pdf-share').hidden = !can; if (can) $('pdf-save').classList.remove('main');
    $('pdf-text').textContent = text;
  }
  function openPdf(p) { part = p; file = null; turn++; $('pdf-make').disabled = false; drawPdf('무엇을 넣을지 고르고 [PDF 만들기]를 누르세요.'); if (!$('pdf-box').open) $('pdf-box').showModal(); }
  async function makePdf() {
    const me = ++turn, list = [...document.querySelectorAll(part === 'qa' ? '.pages .page' : `#pages-${part} .page`)], canvas = document.createElement('canvas'), jpegs = [];
    canvas.width = Math.round(PW * DPI); canvas.height = Math.round(PH * DPI); $('pdf-make').disabled = true;
    try {
      const css = await pageCss();
      for (const page of list) { drawPdf(`만드는 중입니다. ${jpegs.length + 1} / ${list.length}쪽`); const j = await pageJpeg(page, css, canvas); if (me !== turn) return; jpegs.push(j); }
      const name = `${(sheet.title || sheet.auto).replace(/[\\/:*?"<>|#%&\s]+/g, ' ').trim() || '학습지'}${part === 'q' ? ' 문제지' : part === 'a' ? ' 정답지' : ''} ${sheet.id}.pdf`;
      file = new File([pdfBlob(jpegs, canvas.width, canvas.height)], name, { type: 'application/pdf' });
      drawPdf(`다 만들었습니다. ${list.length}쪽, ${(file.size / 1048576).toFixed(1)}MB`);
    } catch (e) { if (me === turn) drawPdf('이 브라우저에서는 PDF를 만들지 못했습니다. [모두 인쇄]를 누르고 프린터 고르는 곳에서 [PDF로 저장]을 골라 주세요.'); }
    finally { if (me === turn) $('pdf-make').disabled = false; canvas.width = canvas.height = 0; }
  }
  function pdf() {
    if (!sheet) return say('먼저 학습지를 만드세요.');
    if (!sheet.items.length) return say('문제가 없습니다. 학습지를 다시 만드세요.');
    save(); if (INAPP) { job = [true, true, true]; help(); return outside(); }
    openPdf('qa');
  }
  async function sharePdf() {
    try { await navigator.share({ files: [file] }); }
    catch (e) { if (e.name !== 'AbortError') $('pdf-text').textContent = '공유 창을 열지 못했습니다. [기기에 저장]을 눌러 주세요.'; }
  }
  function savePdf() {
    const u = URL.createObjectURL(file), l = el('a'); l.href = u; l.download = file.name; $('pdf-box').append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    $('pdf-text').textContent = '저장했습니다. 휴대전화에서는 [다운로드]나 [파일]에 있습니다.';
  }

  /* ── 연결 ── */
  document.querySelectorAll('[data-step]').forEach(b => { const [k, d] = b.dataset.step.split(','); b.onclick = () => setCount(k, set[k] + Number(d)); });
  KINDS.forEach(k => { $('n-' + k).onchange = e => setCount(k, e.target.value); });
  ['space', 'cols', 'size', 'order'].forEach(k => { $(k).value = set[k]; $(k).onchange = e => { set[k] = e.target.value; keep(); drawKits(); if (k === 'order') { if (sheet) say('문제 순서는 학습지를 새로 만들 때 적용됩니다.'); } else { restyle(); refit(); } }; });
  ['showTopic', 'showSol', 'showPic'].forEach(k => { $(k).checked = set[k]; $(k).onchange = e => { set[k] = e.target.checked; keep(); drawKits(); restyle(); refit(); }; });
  $('mix').value = set.mix; $('mix').onchange = e => { set.mix = e.target.value; keep(); drawKits(); if (sheet) say('문제 구성은 학습지를 새로 만들 때 적용됩니다.'); };
  $('fit').value = set.fit; $('fit').onchange = e => { set.fit = Number(e.target.value); keep(); drawCounts(); if (sheet) say('쪽수는 학습지를 새로 만들 때 적용됩니다.'); };
  $('how').value = set.how; $('how').onchange = e => { set.how = e.target.value; keep(); drawCounts(); if (sheet) say('맞추는 방법은 학습지를 새로 만들 때 적용됩니다.'); };
  $('kit-save').onclick = saveKit; $('kit-name').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) saveKit(); };
  $('title').value = set.title; $('title').oninput = e => { set.title = e.target.value; keep(); if (sheet) { sheet.title = set.title.trim(); restyle(); } };
  $('make').onclick = make; $('save').onclick = save;
  $('undo').onclick = () => { sheet.items = before; before = null; restyle(); say('되돌렸습니다.'); };
  $('view-q').onclick = () => view('q'); $('view-a').onclick = () => view('a');
  $('print-q').onclick = () => print(true, false); $('print-a').onclick = () => print(false, true); $('print-all').onclick = () => print(true, true);
  document.body.classList.add('print-q'); window.addEventListener('resize', fit);
  window.addEventListener('beforeprint', () => { clearTimeout(timer); if ($('out').open) $('out').close(); });
  $('out-go').onclick = outside; $('out-copy').onclick = copy; $('out-close').onclick = () => $('out').close();
  $('pdf').onclick = pdf; $('pdf-make').onclick = makePdf; $('pdf-share').onclick = sharePdf; $('pdf-save').onclick = savePdf;
  $('pdf-close').onclick = () => $('pdf-box').close(); $('pdf-box').onclose = () => { turn++; file = null; };
  document.querySelectorAll('#pdf-part button').forEach(b => { b.onclick = () => openPdf(b.dataset.part); });
  drawUnits(); drawCounts(); drawSaved(); fit(); receive();
  document.fonts.load('700 16px Pretendard').then(() => { if (sheet) render(); });
})();

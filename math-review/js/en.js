/* 영어로 바꾸기 (처음에는 한국어. [English] 단추나 주소 뒤 ?lang=en 으로 켜고, 고른 언어는 이 기기에 기억함). 한국어 코드는 그대로 두고, 화면에 글을 넣는 길목에서 바꿈.
   숫자·식·분수를 # 으로 바꾼 '문장 틀'을 en-words.js 에서 찾음. 사전에 없으면 한국어가 그대로 보이고 window.__enMiss 에 쌓임(tests/en.js 가 봄) */
(function () {
  const HAN = /[가-힣ㄱ-ㅎ]/, KEY = 'dn_app_lang', q = (/[?&]lang=(en|ko)\b/.exec(location.search) || [])[1]; let saved = null;
  try { if (q) localStorage.setItem(KEY, q); saved = localStorage.getItem(KEY); } catch (e) { /* 저장을 막아 둔 기기 */ }
  const on = (q || saved) === 'en';
  window.EN = { on, swap() { const u = new URL(location.href); u.searchParams.set('lang', on ? 'ko' : 'en'); location.href = u; } };
  if (!on) return;
  const miss = window.__enMiss = new Map(), cache = new Map(), words = {}, COLOR = { 노랑: 'yellow', 빨강: 'red', 파랑: 'blue', 하양: 'white' };
  const FR = '(?:<span class="wh">[^<]*</span>)?<span class="fr"><i>[^<]*</i><b>[^<]*</b></span>', AT = '(?:' + FR + '|□|\\d+(?:,\\d{3})*(?:\\.\\d+)?…?)';
  const TOKEN = new RegExp(AT + '(?: ?[+−×÷=:→] ?' + AT + ')*|(?:노랑|빨강|파랑|하양)', 'g');
  // 숫자 뒤 조사는 읽는 소리에 따라 달라지므로 하나로 맞춤
  const norm = (f) => [['을|를', '를'], ['이|가', '가'], ['은|는', '는'], ['으로|로', '로'], ['과|와', '와'], ['이에요|예요', '예요'], ['이므로|므로', '므로'], ['이고|고', '고']].reduce((t, [a, b]) => t.replace(new RegExp('([#@](?:</b>)?)(?:' + a + ')(?=[ .,]|$)', 'g'), '$1' + b), f).replace(/\s+/g, ' ');
  function cut(s) { const v = []; return { f: norm(s.replace(TOKEN, t => { v.push(COLOR[t] || t); return COLOR[t] ? '@' : '#'; })), v }; }
  function say(t, v) {
    const r = t.replace(/\$(\d)/g, (_, i, at) => { const x = v[i - 1]; return /^[a-z]/.test(x) && (!at || /\. $/.test(t.slice(0, at))) ? x[0].toUpperCase() + x.slice(1) : x; });
    return r.replace(/(^|[^\d.,\/])(\d[\d.,]*) ((?:[a-z]+ )*[a-z]+)~/g, (_, a, n, w) => a + n + ' ' + w + (n === '1' ? '' : 's')).replace(/~/g, 's');
  }
  String(window.EN_WORDS || '').split('\n').forEach(l => { const k = l.indexOf(' ⇒'); if (k > 0) words[cut(l.slice(0, k).replace(/@/g, '노랑')).f.replace(/0을/g, '#를')] = l.slice(k + 3); });
  // 길이가 달라지는 글과 이름을 이어 붙인 글
  const one = (x) => { const r = find(x); return r === null ? x : r; }, list = (x) => x.split(', ').join('-');
  const RULES2 = [
    [/^앞에서 본 모양은 왼쪽부터 ([\d, ]+)층, 옆에서 본 모양은 왼쪽\(앞줄\)부터 ([\d, ]+)층이에요\.$/, (m) => `From the left, the front view is ${list(m[1])} high and the side view (front row first) is ${list(m[2])} high.`],
    [/^층별로 세면 (.+)개예요\. (.+)\(개\)$/, (m) => 'Layer by layer: ' + m[1].split('개, ').map(x => x.split('층 ')).map(([a, n]) => `${n} on layer ${a}`).join(', ') + '. ' + m[2]],
    [/^층별로 세면 (.+)개예요\.$/, (m) => 'Layer by layer: ' + m[1].split('개, ').map(x => x.split('층 ')).map(([a, n]) => `${n} on layer ${a}`).join(', ') + '.'],
    [/^(.+) (함께 )?1등!$/, (m) => { const n = m[1].split(', ').map(x => /^\d+모둠$/.test(x) ? 'Group ' + parseInt(x) : one(x)); return n.length > 1 ? n.join(', ') + ' tie for first!' : n[0] + ' wins!'; }],
    [/^([^가-힣]+|\S+) 답 칸$/, (m) => 'Answer box: ' + one(m[1])], [/^(원기둥|원뿔|구) 완성! 끌어서 돌려 볼 수 있어요\.$/, (m) => `${one(m[1])} done! Drag it to turn it.`],
    [/^(\d+)단원 (.+) (\S+ \S+), 별 (\d+)개$/, (m) => `Unit ${m[1]}, ${one(m[2])}, ${one(m[3])}, ${m[4]} star${m[4] === '1' ? '' : 's'}`],
    [/^(\d+)단원 (\S+ \S+) (\d)단계$/, (m) => `Unit ${m[1]} ${one(m[2])}, level ${m[3]}`],
    [/^(\S+ \S+) (\d)단계$/, (m) => `${one(m[1])}, level ${m[2]}`],
    [/^(\d+)단원 (.+)$/, (m) => `Unit ${m[1]} ${one(m[2])}`], [/^(\d+)\. (.+)$/, (m) => `${m[1]}. ${one(m[2])}`]];
  function find(t) {
    const c = cut(t); if (words[c.f] !== undefined) return say(words[c.f], c.v);
    for (const [re, f] of RULES2) { const m = re.exec(t); if (m) { const r = f(m); if (!HAN.test(r)) return r; } }
    const S = t.split(/(?<=[.?!)]) (?=[^ ])/); if (S.length > 1) { const r = S.map(x => HAN.test(x) ? find(x) : x); if (!r.includes(null)) return r.join(' '); }
    return HAN.test(c.f) ? null : c.f.replace(/[#@]/g, () => c.v.shift());
  }
  function seg(s) {   // 글 한 도막
    if (/^\s*<b>/.test(s) && !s.includes('</b>')) return s.replace(/^(\s*<b>)([\s\S]*)$/, (_, x, y) => x + seg(y));   // 안에 다른 꼬리표가 있어 잘린 굵은 글
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), t = m[2]; if (!HAN.test(t) || t === '한국어') return s;
    const un = /^<b>((?:(?!<\/?b>)[\s\S])*)<\/b>$/.exec(t); if (un && !/^<b>[^<]*#/.test(t)) { const r = find(t); return m[1] + (r !== null ? r : '<b>' + seg(un[1]) + '</b>') + m[3]; }
    const r = find(t); if (r !== null) return m[1] + r + m[3];
    miss.set(cut(t).f, t); return s;
  }
  const SPLIT = new RegExp('(' + FR + '|<\\/?b>)|(<[^>]+>)', 'g');
  function tr(h) {
    if (typeof h !== 'string' || !HAN.test(h)) return h; if (cache.has(h)) return cache.get(h);
    let out = '', buf = '', at = 0; const flush = () => { out += seg(buf); buf = ''; };
    h.replace(SPLIT, (m, keep, tag, i) => { buf += h.slice(at, i); at = i + m.length; if (keep) buf += keep; else { flush(); out += HAN.test(tag) ? tag.replace(/(aria-label|alt|placeholder)="([^"]*)"/g, (_, k, x) => `${k}="${seg(x)}"`) : tag; } });
    buf += h.slice(at); flush(); if (cache.size > 4000) cache.clear(); cache.set(h, out); return out;
  }
  EN.tr = tr; EN.cut = cut;
  const wrap = (P, k) => { const d = Object.getOwnPropertyDescriptor(P, k); Object.defineProperty(P, k, { configurable: true, enumerable: d.enumerable, get: d.get, set(x) { d.set.call(this, tr(x)); } }); };
  wrap(Element.prototype, 'innerHTML'); wrap(Node.prototype, 'textContent');
  const sa = Element.prototype.setAttribute; Element.prototype.setAttribute = function (k, x) { return sa.call(this, k, k === 'aria-label' ? tr(x) : x); };
  const cf = window.confirm.bind(window); window.confirm = (t) => cf(tr(t));
  const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { return ft.call(this, tr(String(t)), ...a); };
  document.documentElement.lang = 'en'; document.title = tr(document.title);
})();

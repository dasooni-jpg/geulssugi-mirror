// 영어로 바꾸기 — 숫자·식·분수 그림을 자리표(#)로 바꾼 '문장 틀'을 en-words.js 에서 찾아 옮김.
// 사전에 없는 글(별명 등)은 그대로 둠. 화면에서만 바꾸므로 방 서버와 채점은 한국어판과 똑같음
(function () {
  var HAN = /[가-힣]/, raw = window.mathEnWords, exact = {}, frame = {}, cache = {}, size = 0;
  var FR = '<span class="fr"><span class="n">[^<]*</span><span class="d">[^<]*</span></span>';
  var ATOM = '(?:<span class="mx">\\d+' + FR + '</span>|' + FR + '|<span class="blank">\\?</span>|□|\\d+(?:,\\d{3})*(?:\\.\\d+)?)';
  var TOKEN = new RegExp([
    '<span class="pic">.*?</svg></span>', '‘[가-힣]+’', // 3~5학년 그림과 따옴표 친 이름
    '<span class="cubeBox">.*?</table><span class="tvLab">앞</span></span></span>', '<span class="gbox.*</span></span></span>(?=띠|원)', '<span class="hint">.*?</span>',
    '직사각형|(?:직각|이등변|예각|둔각)삼각형', '정?[삼사오육칠팔구십]각(?:형|기둥|뿔)',
    '(?:축구|야구|농구|배구|사과|포도|딸기|귤|독서|운동|음악|게임)(?=의 비율)', '(?:[÷×] )?' + ATOM + '(?:(?: [+−×÷=:→] |… → |, )' + ATOM + ')*…?'].join('|'), 'g');
  var N = { 삼: ['triangle', 'triangular'], 사: ['quadrilateral', 'quadrilateral'], 오: ['pentagon', 'pentagonal'], 육: ['hexagon', 'hexagonal'], 칠: ['heptagon', 'heptagonal'], 팔: ['octagon', 'octagonal'], 구: ['nonagon', 'nonagonal'], 십: ['decagon', 'decagonal'] };
  var KEEP = /^(직사각형|(직각|이등변|예각|둔각)삼각형)$/, SHAPE = /^(정?)([삼사오육칠팔구십])각(형|기둥|뿔)$/;
  var NOUN = { 축구: 'Soccer', 야구: 'Baseball', 농구: 'Basketball', 배구: 'Volleyball', 사과: 'Apples', 포도: 'Grapes', 딸기: 'Strawberries', 귤: 'Tangerines', 독서: 'Reading', 운동: 'Exercise', 음악: 'Music', 게임: 'Games', 앞: 'Front', ㄱ: 'A', ㄴ: 'B' };
  var HINT = { '원주율 3.14': 'use 3.14 for π', '가분수로 적어요': 'write an improper fraction', '큰 그림 10명, 작은 그림 1명': 'big circle = 10 students, small circle = 1 student' };
  function piece(t) { // 자리표에 들어갈 조각
    var m = SHAPE.exec(t);
    if (m) return t === '정사각형' ? 'square' : t === '정삼각형' ? 'equilateral triangle' : m[3] === '형' ? (m[1] ? 'regular ' : '') + N[m[2]][0] : N[m[2]][1] + (m[3] === '뿔' ? ' pyramid' : ' prism');
    if ((m = /^<span class="hint">\((.*)\)<\/span>$/.exec(t))) return '<span class="hint">(' + (HINT[m[1]] || m[1]) + ')</span>';
    return /[ㄱ-힣]/.test(t) ? t.replace(/[가-힣]+|[ㄱ-ㅎ]/g, function (w) { return NOUN[w] || w; }) : t;
  }
  /* 문장 → 틀과 조각. 숫자 뒤 조사는 읽는 소리에 따라 달라지므로 하나로 맞춤 */
  function cut(s) {
    var v = [], f = s.replace(TOKEN, function (t) { if (KEEP.test(t)) return t; v.push(t); return '#'; });
    f = f.replace(/#(을\(를\)|을|를)(?= )/g, '#를').replace(/#(이\(가\)|이|가)(?= )/g, '#가').replace(/#(와|과)(?= |같)/g, '#와').replace(/#(은|는)(?= )/g, '#는').replace(/#(\(으\)로|으로|로)(?= )/g, '#로').replace(/\s+/g, ' ');
    return { f: f, v: v };
  }
  function say(t, v) {
    return t.replace(/\$([\dab])/g, function (_, i) { return piece(v[parseInt(i, 16) - 1]); })
      .replace(/(^|[^\d.,])(\d[\d.,]*) ([a-z]+(?: [a-z]+)?)~/g, function (_, a, n, w) { return a + n + ' ' + w + (n === '1' ? '' : 's'); }).replace(/~/g, 's') // 1 tile / 2 tiles
      .replace(/\b([Aa]) (?=(?:<[^>]*>)?(?:octa|equi|8\b|11\b|18\b))/g, '$1n ');
  }
  function cap(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
  function find(s) {
    if (exact[s] !== undefined) return exact[s];
    var c = cut(s), t = frame[c.f], m, a, b; if (t !== undefined) { m = say(t, c.v); return /^\$\d/.test(t) && SHAPE.test(c.v[t.charAt(1) - 1]) ? cap(m) : m; }
    if (SHAPE.test(s)) return cap(piece(s)); // 보기에 도형 이름만 있을 때
    if (!HAN.test(c.f)) return s.replace(TOKEN, piece); // 식만 있는 글
    if ((m = /^(.+) (<span class="hint">.*<\/span>)$/.exec(s)) && (a = find(m[1])) !== null) return a + ' ' + piece(m[2]);
    if ((m = /^(\d+)번째 줄이 틀렸어요\. (.+)$/.exec(s)) && (a = find(m[2])) !== null) return 'Line ' + m[1] + ' is wrong. ' + a;
    if ((m = /^(\d+)\. (.+)$/.exec(s)) && (a = find(m[2])) !== null) return m[1] + '. ' + a;
    for (var i = 0; i < raw.names.length; i++) if ((m = raw.names[i][0].exec(s))) return raw.names[i][1].replace('$1', function () { return m[1]; });
    if (s.indexOf(', ') > 0) { b = s.split(', ').map(find); if (b.indexOf(null) < 0) return b.join(', '); } // 쉼표로 이은 글은 나누어 찾음
    if ((m = /^([^:]+): (.+)$/.exec(s)) && (a = find(m[1])) !== null && (b = find(m[2])) !== null) return a + ': ' + b;
    return null;
  }
  window.mathTr = function (s) {
    if (typeof s !== 'string' || !HAN.test(s)) return s;
    if (cache[s] !== undefined) return cache[s];
    var t = s.trim(), r = find(t); r = r === null ? s : s.replace(t, function () { return r; });
    if (++size > 3000) { cache = {}; size = 0; }
    return (cache[s] = r);
  };
  /* html 에 적혀 있는 글을 한 번 옮기고, 감춰 두었던 화면을 보여 줌 (common.js 가 처음에 부름) */
  window.mathTr.page = function () {
    var w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, null, false), n;
    while ((n = w.nextNode())) if (HAN.test(n.nodeValue) && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) n.nodeValue = window.mathTr(n.nodeValue);
    ['placeholder', 'aria-label', 'alt'].forEach(function (k) { Array.prototype.forEach.call(document.querySelectorAll('[' + k + ']'), function (e) { e.setAttribute(k, window.mathTr(e.getAttribute(k))); }); });
    var d = document.querySelector('meta[name=description]'); if (d) d.content = window.mathTr(d.content);
    Array.prototype.forEach.call(document.querySelectorAll('.logo img'), function (e) { e.src = 'logo-en.webp?v=1'; });
    document.documentElement.classList.remove('wait-en');
  };
  document.documentElement.classList.add('wait-en');
  window.mathTr.cut = cut; window.mathTr.find = find; // 검사에서 씀
  Object.keys(raw.words).forEach(function (k) { (k.indexOf('#') < 0 ? exact : frame)[k] = raw.words[k]; });
  window.mathTr.frames = frame;
})();

/* 다람노트 앱 영어 모드 (공용) — 앱마다 사전·설정을 채워 /__dn_en.js 로 내보냄.
   · ?lang=en / ?lang=ko 로 바꾸고 기억(localStorage dn_app_lang). 처음 온 사람은 브라우저 언어가 한국어가 아니면 영어.
   · 화면 글자(텍스트·placeholder·title·aria-label·alt·버튼 value), 문서 제목, alert/confirm/prompt, 캔버스 글자를 사전으로 바꿈.
   · 사전에 없는 한국어(학생이 쓴 글·별명 등)는 그대로 둠 → 학생 글은 어디로도 보내지 않음. */
(function () {
  "use strict";
  var D = {"(이 기기의 기록이 삭제되며 되돌릴 수 없어요)":"(This device's record will be deleted and cannot be recovered)","0문장 완료":"0 sentences completed","@daramssam33333 · 새 앱 소식을 가장 먼저 받아 보세요":"@Daram-ssam33333 · Get the latest app news first","{0}를 모두 지울까요?":"Delete all {0}?","{0}문장 완료":"{0} sentences completed","{0}초":"{0} seconds","{3}점 · {4}타":"{3} points · {4} hits","⏸ 멈춤":"⏸ Pause","☔ 낱말 비":"☔ Word Rain","✍️ 문장 쓰기":"✍️ Sentence Writing","✨ 내 최고기록 갱신!":"✨ My best record updated!","가는 말이 고와야 오는 말이 곱다":"Beautiful words come after beautiful words","가는말이고와야오는말이곱다":"Beautiful words come after beautiful words","가방":"Backpack","강":"River","강아지":"Puppy","개":"Dog","게임 오버! 🎉":"Game Over! 🎉","게임을 골라요":"Choose a game","계속하기 ▶":"Continue ▶","계속하려면 아래 버튼을 누르거나 ESC를 눌러요.":"Press the button below or ESC to continue.","고생끝에낙이온다":"Good things come after hard work","고양이":"Cat","곰":"Bear","공":"Ball","공든 탑이 무너지랴":"A well-built tower won't fall","공을 힘껏 찬다.":"Kick the ball with all your might.","광합성":"Photosynthesis","구름":"Cloud","귀":"Ear","그대로":"Just like that","그림을 예쁘게 그린다.":"Draw a pretty picture.","그만하기":"Stop","김":"Seaweed","김밥":"Kimbap","꽃":"Flower","꾸준한 노력이 좋은 결과를 만든다.":"Consistent effort produces good results.","나는 매일 아침 운동을 한다.":"I exercise every morning.","나는 물을 마신다.":"I drink water.","나무":"Tree","난이도를 골라요":"Choose a level","남은시간":"Remaining time","낮말은 새가 듣고 밤말은 쥐가 듣는다":"Be careful what you say","낮말은새가듣고밤말은쥐가듣는다":"Be careful what you say","낱말 비 ☔":"Word Rain ☔","낱말 비 또는 문장 쓰기를 골라 타자를 연습해요!":"Choose Word Rain or Sentence mode to practice typing!","낱말을 입력하고":"Type the word","낱말을 입력하고 엔터(↵)!":"Type the word and press Enter!","노래":"Song","노래를 크게 부른다.":"Sing loudly","눈":"Snowflake","다 치면 자동으로 다음 문장 · 막히면 엔터로 건너뛰기":"Type it all, then next sentence. Stuck? Press Enter to skip","다 치면 자동으로 다음 문장!":"Type it all, then next sentence!","다 치면 자동으로 다음 문장! {0}초 동안 몇 문장이나 완성할까요?":"Type it all, then next sentence! How many can you finish in {0} seconds?","다각형":"Polygon","다람쌤":"Daram-ssam","다람쌤 인스타 팔로우하기 🐿️":"Follow Daram-ssam on Instagram 🐿️","다른 사람의 의견을 끝까지 듣는 태도가 필요하다.":"Listen to others' opinions carefully","다시하기 ▶":"Try again ▶","닫기":"Close","달":"Moon","달력":"Calendar","도서관":"Library","도전정신":"Challenge spirit","독립운동":"Independence movement","돌아가기":"Go back","등잔밑이어둡다":"It's dark under the lamp","딸기":"Strawberry","떡":"Rice cake","를 누르면 펑! 하고 사라져요.":"Press to make it disappear with a bang!","를 모두 지울까요?":"Delete all?","말":"Word","말 한마디에 천 냥 빚을 갚는다":"One word can pay off a thousand debts","무":"Dance","무중력":"Zero gravity","무지개":"Rainbow","문":"Door","문장 쓰기 ✍️":"Write a sentence ✍️","문장 완료":"Sentence complete","문장을 그대로 입력해요!":"Type the sentence exactly!","물":"Water","물은 온도에 따라 상태가 변한다.":"Water changes state with temperature.","민주주의":"Democracy","믿는 도끼에 발등 찍힌다":"A trusted axe can still hurt your foot.","바늘 도둑이 소도둑 된다":"A needle thief becomes a cattle thief.","바다":"Sea","바닥에 닿으면 생명이 줄어들어요. (생명 3개)":"If you touch the ground, your lives will decrease. (3 lives)","발":"Foot","발없는말이천리간다":"Even a legless word can travel a thousand li.","밤":"Night","밥":"Rice","밥을 맛있게 먹는다.":"Eating rice deliciously.","배":"Stomach","백분율":"Percentage","백지장도맞들면낫다":"Even a blank paper is helpful when held up.","별":"Star","별명":"Nickname","분수":"Fraction","분수는 전체 중 일부를 나타낸다.":"A fraction represents a part of the whole.","비":"Rain","비록 실수를 하더라도 다시 도전하는 용기가 중요하다.":"Even if you make a mistake, it's important to have the courage to try again.","사과":"Apple","산":"Mountain","새":"Bird","새로운 것을 배우는 즐거움을 잊지 않았으면 좋겠다.":"I hope you don't forget the joy of learning new things.","새로운 낱말을 공책에 적었다.":"I wrote a new word in my notebook.","생각을 정리해서 말하면 상대방이 더 잘 이해한다.":"When you organize your thoughts and speak, the other person understands better.","생명":"Life","생태계":"Ecosystem","선생님":"Teacher","선생님께서 문제를 설명해 주셨다.":"The teacher explained the problem.","세 살 버릇 여든까지 간다":"Habits formed at three last until seventy.","세종대왕":"King Sejong","세종대왕은 훈민정음을 만드셨다.":"King Sejong created the Hunminjeongeum.","소":"Cow","소화기관":"Digestive system","손":"Hand","쉬는 시간에 재미있게 놀았다.":"I had fun playing during recess.","시계":"Clock","시작하기 ▶":"Start ▶","식물은 광합성으로 양분을 만든다.":"Plants make food through photosynthesis.","아직 기록이 없어요. 첫 주자가 되어보세요!":"No records yet! Be the first!","어려운 문제일수록 차근차근 순서를 세워 풀어야 한다.":"The harder the problem, the more you need to solve it step by step.","엔터(↵)":"Enter (↵)","역사를 배우면 오늘을 이해할 수 있다.":"Learning history helps us understand today.","연필":"Pencil","열 번 찍어 안 넘어가는 나무 없다":"Even a small axe can fell a tree if used repeatedly.","예: 다람이":"Example: Darami","오늘 하늘이 맑다.":"The sky is clear today.","오늘은 도서관에서 책을 읽었다.":"I read a book at the library today.","우리 반은 함께 청소를 한다.":"Our class cleans up together.","우리는 서로 다름을 존중해야 한다.":"We must respect each other's differences.","우물안개구리":"Well-frog","우물을 파도 한 우물을 파라":"If you're going to dig a well, dig one well.","우산":"Umbrella","우유":"Milk","운동장":"Playground","운동장에서 신나게 뛰어놀았다.":"I had fun playing on the playground.","웃으며 인사를 한다.":"Greet with a smile.","원숭이도 나무에서 떨어질 때가 있다":"Even monkeys fall from trees sometimes.","위!":"Up!","의자":"Chair","이 기기(태블릿/PC)에만":"Only on this device (tablet/PC)","이 순위표는":"This ranking is","익명":"Anonymous","입":"Mouth","입력해요.":"Let's input!","자전거":"Bicycle","작은 습관이 쌓이면 큰 변화를 만들어 낼 수 있다.":"Small habits can lead to big changes.","작은고추가더맵다":"Small peppers are spicier.","잠깐 멈춤 ⏸":"Pause for a moment ⏸","재활용":"Recycle","저녁에는 가족과 산책을 한다.":"I take a walk with my family in the evening.","저장돼요 · 서버 전송 없음":"Saved · No server upload","점 ·":"Point ·","점수":"Score","정확도":"Accuracy","지구는 태양 주위를 돌고 있다.":"The Earth orbits the Sun.","지구를 지키려면 오늘부터 작은 실천을 시작해야 한다.":"To protect the Earth, start with small actions today.","지구온난화":"Global warming","지렁이도밟으면꿈틀한다":"Even a worm wriggles when stepped on","집":"Home","집중력":"Concentration","창문":"Window","창문을 활짝 연다.":"Open the window wide","창의력":"Creativity","책을 읽고 있다.":"Reading a book","처음으로":"For the first time","천 리 길도 한 걸음부터 시작된다":"A thousand-li journey starts with a single step","천리길도한걸음부터":"A long journey starts with one step","초":"Second","초 동안 몇 문장이나 완성할까요?":"How many sentences can you complete in {0} seconds?","최소공배수":"Least Common Multiple","축구":"Soccer","친구":"Friend","친구들과 함께 축구를 했다.":"Played soccer with friends","친구에게 고맙다고 말했다.":"Said thank you to a friend","친구와 함께 걷는다.":"Walking with a friend","친구의 마음을 헤아리는 것이 진정한 우정의 시작이다.":"Understanding a friend's heart is the start of true friendship","코":"Nose","코끼리":"Elephant","콤보":"Combo","콩":"Bean","타":"Type","타닥타닥 타자 — 낱말 비 · 문장 쓰기":"Typing Rain - Word and Sentence Writing","타닥타닥 타자 ⌨️":"Typing Rain ⌨️","타수":"Typing Speed","타수(CPM)":"Typing Speed (CPM)","태양계":"Solar System","토끼":"Rabbit","티끌모아태산":"Many grains make a mountain","파":"Green Onion","팔로우":"Follow","포기하지 않고 끝까지 해내는 사람이 결국 성장한다.":"Those who don't give up will grow in the end","하늘이 무너져도 솟아날 구멍이 있다":"Even if the sky falls, there's a hole to escape","학교":"School","함께 나누는 기쁨은 혼자 누리는 기쁨보다 크다.":"Sharing joy with others is greater than enjoying alone","해":"Sun","현미경":"Microscope","협동심":"Teamwork","협동하면 더 큰 힘을 낼 수 있다.":"We can be stronger when we work together.","호기심":"Curiosity","호랑이":"Tiger","호랑이도제말하면온다":"Even a tiger comes when you call its name.","화면의 문장을":"Sentence on the screen","화산활동":"Volcanic activity","환경을 지키는 것은 우리의 책임이다.":"Protecting the environment is our responsibility.","훈민정음":"Hunminjeongeum","🎉 우리 반":"🎉 Our class","🎉 우리 반 {0}{1}위!":"🎉 Our class is {0}{1}th!","🏆 낱말 비 순위표":"🏆 Word typing rank","🏆 문장 쓰기 순위표":"🏆 Sentence writing rank","🏆 반 1등 달성!":"🏆 Our class is 1st!","🏆 우리 반 순위표":"🏆 Our class rank","🏆 우리 반 순위표 보기":"🏆 View our class rank","🏆 전체 순위":"🏆 Overall rank","🏆 최고기록 갱신!":"🏆 New record!","🐉 매우 어려움":"🐉 Very hard","🐣 쉬움":"🐣 Easy","🐿️ 보통":"🐿️ Medium","🗑 순위표 지우기":"🗑 Clear rank","🥚 매우 쉬움":"🥚 Very easy","🦅 어려움":"🦅 Hard","타닥타닥 타자":"Typing Rain","낱말 비 · 문장 쓰기 타자 연습":"Word Rain · Sentence Typing Practice","게임 모드":"Game Mode","난이도 선택":"Difficulty","떨어지는 낱말을 빠르게 맞혀요":"Type falling words before they land","60초 동안 정확하게 문장을 쳐요":"Type sentences accurately in 60s","떨어지는 낱말을 입력하고":"Type the falling word and press","를 누르면 사라져요.":"to clear it.","초 동안 도전해요.":"seconds challenge!","기록은":"Records are saved","이 기기에만":"on this device only","효과음 켜기/끄기":"Toggle sound effects","전체 화면":"Fullscreen","최대 콤보":"Max Combo","시간 종료! 🎉":"Time Up! 🎉","↵ 입력":"↵ Enter","↵ 건너뛰기":"↵ Skip","입력 제출 / 건너뛰기":"Submit / Skip","다 치면 자동 통과 · 엔터 건너뛰기":"Auto-next on finish · Enter to skip","다음: {0}":"Next: {0}","매우 쉬움":"Very Easy","쉬움":"Easy","보통":"Normal","어려움":"Hard","매우 어려움":"Very Hard","나":"Me"}, CFG = {"skip":[],"btn":"bl","title":"Typing Rain — Typing game: falling-word rain and sentence typing","noButton":false};
  var HANGUL = /[가-힣ㄱ-ㆎ]/;
  document.documentElement.lang = "en";
  /* ── 사전 준비 ── */
  var exact = new Map(), pats = [], frags = [];
  Object.keys(D).forEach(function (k) {
    var v = D[k]; if (typeof v !== "string") return;
    if (/\{\d+\}/.test(k)) {
      var parts = k.split(/\{(\d+)\}/), re = "^", idx = [];
      for (var i = 0; i < parts.length; i++) {
        if (i % 2) { re += "([\\s\\S]+?)"; idx.push(+parts[i]); } else re += parts[i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }
      pats.push({ re: new RegExp(re + "$"), idx: idx, v: v });
    } else {
      exact.set(k, v);
      var h = (k.match(/[가-힣]/g) || []).length;
      if (h >= 2 && k.length <= 60) frags.push(k);
    }
  });
  frags.sort(function (a, b) { return b.length - a.length; });
  var fragRe = null;
  if (frags.length) fragRe = new RegExp(frags.map(function (f) { return f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|"), "g");
  var cache = new Map();

  function core(t) {
    var r = exact.get(t);
    if (r != null) return r;
    var w = t.replace(/s+/g, " ");
    if (w !== t && (r = exact.get(w)) != null) return r;
    for (var i = 0; i < pats.length; i++) {
      var m = pats[i].re.exec(t);
      if (m) { var out = pats[i].v; pats[i].idx.forEach(function (n, j) { out = out.split("{" + n + "}").join(tr(m[j + 1])); }); return out; }
    }
    var lines = t.split("\n");
    if (lines.length > 1) return lines.map(function (l) { return tr(l); }).join("\n");
    if (fragRe) {
      var o = t.replace(fragRe, function (f) { return " " + exact.get(f) + " "; }).replace(/ {2,}/g, " ").replace(/ ([.,!?:;)])/g, "$1").replace(/\( /g, "(");
      if (o !== t) return o.trim();
    }
    return t;
  }
  function tr(s) {
    if (s == null) return s;
    s = String(s);
    if (!HANGUL.test(s)) return s;
    var c = cache.get(s); if (c != null) return c;
    var t = s.trim(), lead = s.slice(0, s.indexOf(t)), tail = s.slice(s.indexOf(t) + t.length);
    var r = lead + core(t) + tail;
    if (cache.size > 20000) cache.clear();
    cache.set(s, r);
    return r;
  }
  window.__dnTr = tr;

  /* ── 화면 글자 바꾸기 ── */
  var SKIP_TAG = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1, PRE: 1 };
  var skipSel = (CFG.skip || []).concat(["[contenteditable]", "[translate=no]", ".notranslate"]).join(",");
  function skipped(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentElement) if (SKIP_TAG[e.tagName]) return true;
    return !!(el && el.closest && el.closest(skipSel));
  }
  var ATTRS = ["placeholder", "title", "aria-label", "alt", "data-tip", "data-tooltip"];
  function doEl(el) {
    if (skipped(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]);
      if (a && HANGUL.test(a)) { var n = tr(a); if (n !== a) el.setAttribute(ATTRS[i], n); }
    }
    if (el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type) && HANGUL.test(el.value)) el.value = tr(el.value);
    if (el.tagName === "OPTION" || el.tagName === "OPTGROUP") { var lb = el.getAttribute("label"); if (lb && HANGUL.test(lb)) el.setAttribute("label", tr(lb)); }
  }
  function doText(n) {
    var v = n.nodeValue;
    if (!v || !HANGUL.test(v) || skipped(n.parentElement)) return;
    var r = tr(v); if (r !== v) n.nodeValue = r;
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (SKIP_TAG[root.tagName]) return; doEl(root); }
    var it = document.createTreeWalker(root, 5 /* element + text */, null), n;
    while ((n = it.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n); }
  }
  function title() { if (HANGUL.test(document.title)) document.title = CFG.title || tr(document.title); }

  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") { if (m.target.nodeType === 1) doEl(m.target); }
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
    title();
  });
  function start() {
    walk(document.documentElement); title();
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(["value", "label"]) });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  if (document.documentElement) { walk(document.documentElement); }
  /* 그림자 영역(shadow DOM) 안 글자도 */
  var OPT = { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(["value", "label"]) };
  if (Element.prototype.attachShadow) {
    var oa = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function () {
      var sr = oa.apply(this, arguments);
      try { mo.observe(sr, OPT); setTimeout(function () { walk(sr); }, 0); } catch (e) {}
      return sr;
    };
  }

  /* ── 알림 창·캔버스 글자 ── */
  ["alert", "confirm", "prompt"].forEach(function (f) {
    var o = window[f]; if (!o) return;
    window[f] = function (m) { var a = [].slice.call(arguments); a[0] = tr(m); return o.apply(window, a); };
  });
  function patchCanvas(P) {
    if (!P) return;
    ["fillText", "strokeText", "measureText"].forEach(function (f) {
      var o = P[f]; if (!o) return;
      P[f] = function (t) { var a = [].slice.call(arguments); a[0] = tr(t); return o.apply(this, a); };
    });
  }
  patchCanvas(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype);
  patchCanvas(window.OffscreenCanvasRenderingContext2D && OffscreenCanvasRenderingContext2D.prototype);
  /* 화면 읽어 주기(TTS)는 한국어 글을 그대로 읽게 둠 — 앱이 직접 정함 */
})();

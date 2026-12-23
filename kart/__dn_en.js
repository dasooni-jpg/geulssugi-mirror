/* 다람노트 앱 영어 모드 (공용) — 앱마다 사전·설정을 채워 /__dn_en.js 로 내보냄.
   · ?lang=en / ?lang=ko 로 바꾸고 기억(localStorage dn_app_lang). 처음 온 사람은 브라우저 언어가 한국어가 아니면 영어.
   · 화면 글자(텍스트·placeholder·title·aria-label·alt·버튼 value), 문서 제목, alert/confirm/prompt, 캔버스 글자를 사전으로 바꿈.
   · 사전에 없는 한국어(학생이 쓴 글·별명 등)는 그대로 둠 → 학생 글은 어디로도 보내지 않음. */
(function () {
  "use strict";
  var D = {"(서버 없이도":"Even without a server","/ {1}명{2}":"/{1} players{2}","/* 살짝의 림 라이트로 저폴리 모양의 윤곽을 살림 */":"/* Soft rim light to enhance low-poly shape */","/* 위를 향한 면일수록 하늘빛, 아래를 향할수록 땅빛 (반구 조명) */":"/* Sky color for upward faces, ground color for downward faces (hemisphere lighting) */","1번 학생 · W A S D":"Student 1 · W A S D","1번 학생 · 위쪽 화면":"Student 1 · Top screen","1위":"1st place","2번":"2","2번 학생 · ↑ ← ↓ →":"Student 2 · ↑ ← ↓ →","2번 학생 · 아래쪽 화면":"Student 2 · Bottom screen","2위":"2nd place","6초 동안 무적 · 조금 빨라져요":"Invincible for 6 seconds · Speed up a bit","@daramssam33333 · 새 앱 소식을 가장 먼저 받아 보세요":"@Daram-ssam33333 · Get the latest app news first","[카트]":"[Kart]","[카트] {0} 준비 완료 · {1}m · {2}ms":"[Kart] {0} ready · {1}m · {2}ms","[카트] 준비 완료 — 즐겁게 달리세요! 🏎️":"[Kart] Ready — Have fun racing! 🏎️","float t = vUv.y * 0.5 + 0.5; /* 0=아래, 1=위 */":"float t = vUv.y * 0.5 + 0.5; /* 0=bottom, 1=top */","https://kart-rooms.계정이름.workers.dev":"https://kart-rooms.accountname.workers.dev","uniform vec2 uFog; /* x=시작 거리, y=끝 거리 */":"uniform vec2 uFog; /* x=start distance, y=end distance */","uniform vec2 uSunPos; /* 화면상의 해 위치(-1~1) */":"uniform vec2 uSunPos; /* sun position on screen (-1~1) */","uniform vec3 uAmbGround; /* 아래쪽에서 반사되는 환경광 */":"uniform vec3 uAmbGround; /* ambient light reflected from below */","uniform vec3 uAmbSky; /* 위쪽에서 오는 환경광 */":"uniform vec3 uAmbSky; /* ambient light from above */","uniform vec3 uLightDir; /* 빛이 오는 방향(정규화) */":"uniform vec3 uLightDir; /* light direction (normalized) */","uniform vec4 uTint; /* rgb=색 곱하기, a=투명도 */":"uniform vec4 uTint; /* rgb=color multiplier, a=transparency */","{0} · {1}바퀴":"{0} · {1} laps","{0} 을(를) 만드는 중…":"Creating {0}...","{0}{1}초":"{0}{1} seconds","{0}바퀴":"{0} laps","{0}위":"{0}th place","· 기록":"· Record","· 미완주":"· Did not finish","← 뒤로":"← Back","⌨️ 조작 방법":"⌨️ Controls","⏱️ 기록 도전":"⏱️ Time challenge","⏱️ 기록 도전 끝!":"⏱️ Time challenge finished!","⏸️ 잠깐 멈춤":"⏸️ Pause","⚙️ 세부 설정":"⚙️ Detailed settings","⚠️ 반대 방향이에요!":"⚠️ Wrong direction!","✅ 복사했어요!":"✅ Copied!","✅ 서버가 잘 응답합니다. 방을 만들어 보세요.":"✅ Server is responding well. Try creating a room.","가 없습니다. 아래 칸에 선생님이 알려 주신 주소를 넣고":"None. Enter the address your teacher told you in the box below","가 터집니다.":"will open","가장 길고 가파른 길. 좁은 오르내리막이 끝없이 이어져요.":"The longest and steepest road. Narrow ups and downs continue endlessly","경기 준비":"Race Preparation","경기 화면과 순위표에 이 별명이 보여요. 실명 대신":"This nickname will be shown on the game screen and ranking table instead of your real name","경기장:":"Track:","경기장: {0} · {1}바퀴":"Track: {0} · {1} laps","경기장마다 길이와 코너 모양이 달라요.":"Each track has a different length and corner shape","경기장을 만드는 중…":"Creating track...","그만하기":"Quit","기록":"Record","기록 도전":"Challenge Record","길 위로 되돌리기":"Return to the track","길 위의 상자를 지나가면 아이템이 하나 들어와요.":"An item will be given when you pass the box on the track","나":"Me","나보다 앞선 카트가 모두 휘청":"All karts ahead of me are shaken","난이도 ★★★ · 도전 코스":"Difficulty ★★★ · Challenge Course","난이도 ★★★★ · 가장 어려움":"Difficulty ★★★★ · Most Difficult","난이도 ★★☆ · 넓고 빠름":"Difficulty ★★☆ · Wide and Fast","난이도 ★★☆ · 코너 많음":"Difficulty ★★☆ · Many Corners","난이도 ★☆☆ · 초보 추천":"Difficulty ★☆☆ · Beginner Recommended","낮음":"Low","내 순위:":"My Rank:","내 최고 기록":"My Best Record","내 카트 색":"My Kart Color","넓고 시원한 타원 코스. 처음 달리기에 딱 좋아요.":"A wide and cool oval course. Perfect for your first race","넓고 평평한 해변 길. 길게 밟을 수 있어 가장 빨라요.":"A wide and flat beach road. You can step on it long, so it's the fastest","노란 불꽃이 모이고, 손을 떼는 순간":"Yellow sparks gather, and the moment you release","노랑":"Yellow","노랑벌":"Yellow Bee","노을 사막 협곡":"Desert Canyon at Sunset","높음":"High","눈꽃 스타디움":"Snowflake Stadium","는 그대로 됩니다.)":"will remain the same.","다람쌤 인스타 팔로우하기 🐿️":"Follow Daram-ssam on Instagram 🐿️","닫기":"Close","달리기":"Run","둘이 나눠 달리기":"Two people take turns racing","뒤에 깔아 미끄러뜨려요":"Lay it down behind and slip","뒤에 놓아 두어요":"Leave it behind","뒤쪽일수록 따라잡는 아이템":"Items to catch up from behind","드리프트":"Drift","드리프트 / 부스터":"Drift / Booster","들어가기":"Enter","를 길게 하면":"if you hold it longer","를 써 주세요.":"please use it.","마지막 바퀴!":"Last lap!","먼저 접속 서버 주소를 저장해 주세요.":"Please save the server address first.","명":"people","몇 바퀴 달릴까요?":"How many laps will we run?","모두 들어오면 출발 버튼을 눌러 주세요. 혼자여도 시작할 수 있습니다.":"Press the start button when everyone is in. You can start alone too.","미사일":"Missile","미완주":"Did not finish","민트여우":"Mint Fox","바나나":"Banana","바닷가 코코넛 서킷":"Beach Coconut Circuit","바퀴":"Wheel","방 나가기":"Leave room","방 만들고 번호 받기":"Create room and get number","방 번호":"Room number","방 번호:":"Room number:","방 번호: {0}":"Room number: {0}","방 번호는 숫자 6자리입니다.":"Room number is 6 digits.","방 번호를 공유해 최대 8명이 같은 경기장에서 실시간으로 달려요.":"Share the room number and up to 8 people can race in real-time.","방 번호를 받지 못했습니다.":"Failed to get room number.","방을 만든 사람이 경기장을 고르고 출발 신호를 줍니다.":"The room creator chooses the track and gives the start signal.","방을 만들지 못했습니다 (":"Failed to create room (","방을 만들지 못했습니다 ({0})":"Failed to create room ({0})","방장":"Room master","방장이 고르는 중입니다…":"The room master is choosing…","방장이 출발 버튼을 누르면 함께 시작합니다.":"When the room master presses the start button, everyone starts together.","방패":"Shield","방향 돌리기":"Turn direction","버튼":"Button","번개":"Lightning","번개다람쥐":"Daram-ssam","번호 복사하기":"Copy number","별":"Star","별명":"Nickname","별명 (최대 8글자)":"Nickname (max 8 characters)","별명만 있으면 바로 달릴 수 있어요 · 이름·사진·연락처는 받지 않습니다":"You can start racing right away with a nickname! We don't collect names, photos, or contact info.","보라":"Purple","보통":"Normal","부스터":"Booster","분홍":"Pink","불타는 화산 지대":"Burning Volcano Area","붕붕이":"Bungbungi","브라우저가":"Browser","브레이크":"Brake","브레이크·후진":"Brake · Reverse","빠른곰":"Fast Bear","빨강":"Red","새 최고 기록":"New Record","서버가 응답하지 않습니다 (":"Server is not responding (","서버가 응답하지 않습니다 ({0})":"Server is not responding ({0})","서버가 응답하지 않습니다. 주소를 확인해 주세요.":"Server is not responding. Please check the address.","서버와의 연결이 끊어졌습니다.":"Connection to server was lost.","서버와의 연결이 끊어졌습니다. 다시 들어와 주세요.":"Connection to server was lost. Please come back in.","선두":"First Place","선생님이 만든 Cloudflare 주소를 넣으면 그 뒤로는 자동으로 기억합니다.":"If you enter the Cloudflare address made by Daram-ssam, it will be remembered automatically from then on.","선수":"Player","셰이더 오류:":"Shader error:","순수 실력전":"Pure Skill Match","순위":"Rank","쉬움":"Easy","스페이스":"Space","시점 바꾸기":"Change View","아이템":"Item","아이템 사용":"Use Item","아이템 쓰기":"Use Item","아이템을 쓰지 않는":"Don't use item","아직":"Not yet","아직 아무도 없어요":"No one is here yet","앞쪽일수록 지키는 아이템":"Items to protect, the more you're in the front","앞차를 쫓아가 맞혀요":"Chase the car in front and hit it","어려움":"Hard","얼음":"Ice","없음":"None","연결 확인":"Check connection","30분 동안 쓰지 않아 방을 닫았습니다. 방 번호로 다시 들어가 주세요.":"The room was closed after 30 minutes without use. Please come back in with the room number.","연결이 끊어졌습니다. 방 번호로 다시 들어가 주세요.":"Connection was lost. Please come back in with the room number.","연결하는 중…":"Connecting…","예: 번개다람쥐":"Example: Beongae Daramjwi","와":"and","완주":"Finish","왼Shift":"Left Shift","우리 반 카트 그랑프리":"Our Class Kart Grand Prix","위":"Up","으로 조작합니다. 코너에서":"Control with this. On corners","으로도 달릴 수 있어요(경기 준비 화면에서 고릅니다).":"You can also drive with this (choose on the race prep screen).","을 눌러 주세요.":"Press this.","을 세웠어요! 다음에는 유령 카트와 함께 달립니다.":"Set! Next, you'll drive with a ghost kart.","을 지원하지 않습니다.":"Does not support this.","을 켠 뒤 다시 들어와 주세요.":"Turn it on and come back in.","을(를) 만드는 중…":"Creating…","이 경기장 최고 기록:":"This track's best record:","이 경기장 한 바퀴 내 최고 기록:":"This track's best lap record:","이 방은 이미 8명이 차 있습니다.":"This room is already full with 8 people.","이 잘 나옵니다.":"This looks good.","이,":"This,","이나":"or","이름없음":"No Name","이번 경기 한 바퀴 최고:":"This race's best lap:","이번 바퀴":"This lap","이번 바퀴 {0}":"This lap {0}","이어서 달리기":"Continue driving","잠깐 멈춤":"Pause for a moment","잠깐 아주 빨라져요":"It gets a bit faster for a moment","저장했습니다:":"Saved:","접속 서버 주소":"Server address","접속에 실패했습니다. 주소가 맞는지 확인해 주세요.":"Failed to connect. Check if the address is correct.","접속하지 못했습니다.":"Failed to connect.","접속할 수 없습니다.":"Cannot connect.","주소 저장":"Save address","주소가 비어 있습니다.":"Address is empty.","주소를 지웠습니다.":"Address deleted.","주황":"Orange","준비 완료 ·":"Ready ·","지금 들어온 친구":"Friend who just joined","처음 화면":"First screen","처음부터":"From the start","초":"First","초록":"Green","초록 언덕 서킷":"Green Hill Circuit","초코토끼":"Choco Rabbit","출발!":"Start!","출석번호":"Attendance Number","친구가 알려준 6자리 방 번호를 넣어 주세요.":"Enter the 6-digit room number your friend told you.","친구들과 함께 달리기":"Racing with Friends","친구들에게 이 번호를 알려 주세요. 모두 나가면 방은 저절로 사라집니다.":"Tell your friends this number. The room will disappear when everyone leaves.","카트":"Kart","컴퓨터 카트 7대와 3바퀴 대결. 인터넷 연결이 없어도 됩니다.":"Race 3 laps against 7 computer karts. No internet needed.","컴퓨터 카트 실력":"Computer Kart Skill","크롬(Chrome) 최신 버전으로 열거나, 브라우저 설정에서":"Open with the latest Chrome or check browser settings","파랑":"Blue","파랑상어":"Blue Shark","팔로우":"Follow","패드·휴대폰은 화면 아래":"Pad and phone are below the screen","프로그램 연결 오류:":"Program connection error:","하늘":"Sky","하늘고래":"Sky Whale","하드웨어 가속":"Hardware Acceleration","한 대의 노트북·PC를 화면 반씩 나눠 두 명이 대결해요. (키보드 필요)":"Two players compete on one laptop/PC, splitting the screen. (Keyboard needed)","한 명이 방을 만들고, 나머지는 방 번호를 받아 들어옵니다":"One person creates a room, and the others enter with the room number.","한 번 막아 줘요 (6초)":"Block once (6 seconds)","해 질 녘 좁고 구불구불한 길. 가장 어려워요.":"Narrow and winding road at sunset. The hardest one.","헤어핀과 오르막이 섞인 코스. 드리프트 연습에 좋아요.":"A course with hairpins and uphill sections. Great for drift practice.","혼자 달리기":"Racing Alone","혼자 최고 기록에 도전! 내 최고 기록이 유령 카트로 함께 달립니다.":"Challenge your best record alone! Your best record will be a ghost kart.","화면 품질 (기기가 느리면 낮춰 주세요)":"Screen quality (lower if device is slow)","확인하는 중…":"Checking...","🆕 방 만들기 (한 명만)":"🆕 Create Room (only one person)","🌐 친구들과 함께 달리기":"🌐 Racing with Friends","🎁 아이템 7가지":"🎁 7 Items","🏁 경기 끝!":"🏁 Race Over!","🏁 모두 출발!":"🏁 Everyone Start!","🏁 완주!":"🏁 Finished!","🏁 완주! {0}위":"🏁 Finished! {0}th place","🏁 출발 대기실":"🏁 Waiting Room","🏁 출발!":"🏁 Start!","🏎️ 우리 반 카트 그랑프리":"🏎️ Our Class Kart Grand Prix","🏠 대기실로":"🏠 Back to Lobby","🐿️ 다람쌤 교실 도구":"🐿️ Daram-ssam's Classroom Tools","👋 내 별명 정하기":"👋 Choose My Nickname","👥 둘이 나눠 달리기":"👥 Race with a Friend","👥 둘이 나눠 달리기 조작":"👥 Racing with a Friend: How to Play","🔁 한 번 더!":"🔁 Play Again!","🔇 소리 꺼짐":"🔇 Mute","🔊 소리 켜짐":"🔊 Unmute","🔒 별명 외에는 어떤 개인정보도 저장하지 않습니다. 최고 기록은 이 기기(브라우저)에만 남습니다.":"🔒 We don't store any personal info except nicknames. High scores are saved only on this device (browser).","🔧 접속 서버":"🔧 Connect to Server","🗺️ 경기장 · 바퀴 수 (방장만)":"🗺️ Track · Laps (Only for Room Host)","🗺️ 경기장 고르기":"🗺️ Choose a Track","🗺️ 오늘의 경기장":"🗺️ Today's Track","😢 이 기기에서는 3D 화면을 열 수 없어요":"😢 This device can't display 3D screens","🚪 방에 들어가기":"🚪 Enter Room","🤖 혼자 달리기":"🤖 Race Alone"}, CFG = {"skip":[],"btn":"bl","title":"Kart Grand Prix — 3D kart racing for the class using nicknames only","noButton":false};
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

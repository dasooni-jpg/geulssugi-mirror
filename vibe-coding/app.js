/* =========================================================
 * 바이브코딩 놀이터 — 화면 (app.js)
 * 만들기 / 도전 미션 / 비교 실험실 / 명령어 비법 / 내 작품
 * 저장은 이 기기(localStorage)에만 함. 개인정보 입력란 없음.
 * ========================================================= */
(function () {
  "use strict";
  const V = window.VIBE, L = window.LEX, Game = window.VibeGame;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 못 해도 계속 */ } },
  };
  let toastT = 0;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ── 설명 글 만들기 ──────────────────────────────────
  const SIZE_TXT = { S: "작게", M: "보통", L: "크게" };
  const SPEED_TXT = ["", "아주 느림", "느림", "보통", "빠름", "아주 빠름"];
  const CONTROL_TXT = { keys: "⌨️ 방향키(키보드)", pointer: "👆 터치·마우스", both: "⌨️ 방향키 + 👆 터치 둘 다" };
  const FIELD_LABEL = { genre: "게임 종류", player: "주인공", goods: "좋은 것", bads: "나쁜 것", bg: "배경", bgColor: "배경색", speed: "속도", density: "나오는 양", accel: "점점 빨라짐", more: "점점 많아짐", control: "조작", timeLimit: "제한 시간", lives: "목숨", goal: "목표 점수", playerSize: "주인공 크기", itemSize: "물건 크기", sound: "효과음", effect: "반짝 효과", shake: "화면 흔들림", title: "제목", winText: "이겼을 때 문구", loseText: "졌을 때 문구", enemyCount: "술래 수", pairs: "카드 짝 수", mazeSize: "미로 크기" };
  const colorName = (k) => (V.COLOR[k] ? V.COLOR[k].name : k);
  const bgName = (s) => (s.bg === "plain" ? "단색" : V.BG[s.bg] ? V.BG[s.bg].name : s.bg) + (s.bgColor ? ` (${colorName(s.bgColor)})` : "");
  function fieldText(s, k) {
    const v = s[k];
    switch (k) {
      case "genre": return `${L.GENRES[v].icon} ${L.GENRES[v].name}`;
      case "player": return V.entLabel(v);
      case "goods": case "bads": return v && v.length ? v.map(V.entLabel).join(", ") : "없음";
      case "bg": return bgName(s);
      case "bgColor": return v ? colorName(v) : "없음";
      case "speed": return `${v} (${SPEED_TXT[v]})`;
      case "density": return `${v}`;
      case "accel": case "more": case "sound": case "effect": case "shake": return v ? "켜짐" : "꺼짐";
      case "control": return CONTROL_TXT[v];
      case "timeLimit": return v ? `${v}초` : "없음";
      case "lives": return v ? `${v}개` : "없음";
      case "goal": return v ? `${v}점` : "없음";
      case "enemyCount": return `${v}마리`;
      case "pairs": return `${v}쌍 (카드 ${v * 2}장)`;
      case "mazeSize": return { S: "작게", M: "보통", L: "크게" }[v] || "보통";
      case "playerSize": case "itemSize": return SIZE_TXT[v];
      default: return String(v);
    }
  }
  function ruleTxt(s) {
    const r = [];
    if (s.timeLimit) r.push(`⏱ ${s.timeLimit}초`);
    if (s.lives) r.push(`❤️ 목숨 ${s.lives}개`);
    if (s.goal) r.push(`🎯 ${s.goal}점이면 성공`);
    return r.length ? r.join(" · ") : "끝나는 규칙 없음";
  }
  function thingsTxt(s) {
    const R = L.ROLE_LABELS[s.genre], a = [];
    if (s.goods.length) a.push(`${R.goods}: ${s.goods.map(V.entLabel).join(", ")}`);
    if (s.bads.length) a.push(`${R.bads}: ${s.bads.map(V.entLabel).join(", ")}${s.genre === "collect" || s.genre === "maze" ? ` × ${s.enemyCount}마리` : ""}`);
    if (s.genre === "memory") a.push(`${s.pairs}쌍`);
    return a.join(" / ") || "없음";
  }
  function styleTxt(s) {
    const a = [`속도 ${SPEED_TXT[s.speed]}`];
    if (s.density !== 3) a.push(`나오는 양 ${s.density}`);
    if (s.accel) a.push("점점 빨라짐");
    if (s.more) a.push("점점 많아짐");
    if (s.playerSize !== "M") a.push(`주인공 ${SIZE_TXT[s.playerSize]}`);
    if (s.itemSize !== "M") a.push(`물건 ${SIZE_TXT[s.itemSize]}`);
    if (s.sound) a.push("효과음");
    if (s.effect) a.push("반짝 효과");
    if (s.shake) a.push("흔들림");
    if (s.genre === "maze" && s.mazeSize !== "M") a.push(`미로 ${SIZE_TXT[s.mazeSize]}`);
    if (s.src.title === "prompt") a.push(`제목 ‘${s.title}’`);
    return a.join(" · ");
  }
  function groupSrc(s, keys) { const src = s.src || {}; if (keys.some((k) => src[k] === "prompt")) return "prompt"; if (keys.some((k) => src[k] === "guess")) return "guess"; return "default"; }
  const SRC_LABEL = { prompt: "🙋 내 명령어", guess: "🎲 AI 추측", default: "⚪ 기본값" };
  const ELEMENT_ROWS = [
    { id: "genre", keys: ["genre"], val: (s) => fieldText(s, "genre") },
    { id: "player", keys: ["player"], val: (s) => fieldText(s, "player") },
    { id: "things", keys: ["goods", "bads", "enemyCount", "pairs"], val: thingsTxt },
    { id: "control", keys: ["control"], val: (s) => CONTROL_TXT[s.control] },
    { id: "rule", keys: ["timeLimit", "lives", "goal"], val: ruleTxt },
    { id: "scene", keys: ["bg", "bgColor"], val: bgName },
    { id: "style", keys: ["speed", "density", "accel", "more", "playerSize", "itemSize", "sound", "effect", "shake", "title", "mazeSize"], val: styleTxt },
  ];

  // ── 하이라이트 ──
  function highlight(text, marks) {
    const keep = [];
    marks.slice().sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s)).forEach((m) => { if (!keep.some((k) => m.s < k.e && m.e > k.s)) keep.push(m); });
    keep.sort((a, b) => a.s - b.s);
    let out = "", i = 0;
    keep.forEach((m) => { out += esc(text.slice(i, m.s)); out += `<span class="mk mk-${m.cat}" title="${esc(m.tip)}">${esc(text.slice(m.s, m.e))}</span>`; i = m.e; });
    return out + esc(text.slice(i));
  }
  const LEGEND = `<div class="legend"><span class="mk-hero">주인공</span><span class="mk-thing">좋은 것</span><span class="mk-bad">나쁜 것</span><span class="mk-genre">할 일</span><span class="mk-rule">규칙</span><span class="mk-control">조작</span><span class="mk-style">배경·꾸미기</span><span class="mk-vague">모호한 말</span><span class="mk-unknown">AI가 모르는 말</span></div>`;

  // ── 코드 보기 ──
  function codeHTML(spec, v, prompt) {
    const lines = V.genCode(spec, v, prompt);
    const cnt = { prompt: 0, guess: 0, default: 0 };
    const body = lines.map((ln, i) => {
      if (cnt[ln.src] != null) cnt[ln.src]++;
      let c = esc(ln.code);
      if (/^\s*\/\//.test(ln.code)) c = `<span class="c">${c}</span>`;
      else c = c.replace(/(\/\/.*)$/, '<span class="c">$1</span>').replace(/(&quot;[^&]*?&quot;)/g, '<span class="s">$1</span>').replace(/\b(\d+)(?![^<]*>)/g, '<span class="n">$1</span>').replace(/^(\s*)(const|if|new)\b/, '$1<span class="k">$2</span>');
      return `<div class="ln ${ln.src}" title="${ln.src === "prompt" ? "내 명령어로 정해진 줄" : ln.src === "guess" ? "AI가 추측해서 쓴 줄" : ln.src === "default" ? "기본값으로 둔 줄" : ""}"><span class="no">${i + 1}</span>${c || " "}</div>`;
    }).join("");
    return `<div class="codestat"><span class="src prompt">🙋 내 명령어로 정한 줄 ${cnt.prompt}</span><span class="src guess">🎲 AI가 추측한 줄 ${cnt.guess}</span><span class="src default">⚪ 기본값 ${cnt.default}</span></div>
      <div class="code">${body}</div>
      <p class="small muted" style="margin:8px 0 0">💡 바이브코딩에서는 코드를 직접 쓰지 않아도 돼요. 하지만 <b>AI가 어떤 코드를 썼는지 살펴보고</b>, 추측한 줄(주황색)을 명령어로 바로잡는 것이 실력이에요.</p>`;
  }

  // ── 무대(게임 캔버스) 공통 ──
  const coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function renderPad(padEl, game) {
    const s = game.spec;
    const show = s.control === "keys" && !game.autoplay;
    padEl.classList.toggle("on", show);
    if (!show) { padEl.innerHTML = ""; return; }
    const g = s.genre;
    const btns = g === "runner" ? [["action", "⬆ 점프", "act"]]
      : g === "fly" ? [["action", "🕊️ 날기", "act"]]
      : g === "maze" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"]]
      : g === "memory" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"], ["action", "🃏 뒤집기", "act"]]
      : g === "shooter" ? [["left", "◀"], ["action", "💥 쏘기", "act"], ["right", "▶"]]
      : g === "whack" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"], ["action", "🔨 뿅", "act"]]
      : g === "collect" ? [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"]]
      : [["left", "◀"], ["right", "▶"]];
    padEl.innerHTML = btns.map(([k, t, c]) => `<button data-k="${k}" class="${c || ""}">${t}</button>`).join("");
    $$("button", padEl).forEach((b) => {
      const k = b.dataset.k;
      const dn = (e) => { e.preventDefault(); Game.active = game; game.press(k, true, true); };
      const up = (e) => { e.preventDefault(); game.press(k, false, true); };
      b.addEventListener("pointerdown", dn); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up);
    });
  }

  // ════════════════ 만들기 ════════════════
  const S = { chain: [], cur: -1, mode: "new", busy: false, game: null, skip: false };
  function curItem() { return S.chain[S.cur]; }
  function saveSession() { store.set("vibe.session.v1", { chain: S.chain.map((c) => ({ p: c.prompt, s: c.spec })), cur: S.cur }); }

  function setMode(m) {
    S.mode = m;
    $$("#mode-seg button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
    $("#mode-seg [data-mode=edit]").disabled = !S.chain.length;
    $("#btn-send").innerHTML = m === "edit" ? "🔧 고쳐 줘!" : "✨ 만들어 줘!";
    $("#prompt").placeholder = m === "edit" ? "예) 더 빠르게 해 줘 / 배경을 우주로 바꿔 줘 / 폭탄은 빼 줘 / 주인공을 크게 해 줘" : "예) 고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 하고 목숨은 3개야.";
    $("#chat-sub").textContent = m === "edit" && curItem() ? `지금 v${curItem().v}를 고치는 중` : "명령어를 쓰면 게임을 만들어 줘요";
    renderExamples(); updateLive();
  }

  // 실시간 체크(쓰는 동안 7가지 재료에 불이 켜짐)
  let liveT = 0;
  function updateLive() {
    clearTimeout(liveT);
    liveT = setTimeout(() => {
      const text = $("#prompt").value;
      const an = V.analyze(text);
      const base = S.mode === "edit" && curItem() ? curItem().spec : null;
      const r = V.buildSpec(an, base, () => 0.5);
      const sc = V.scoreSpec(r.spec);
      $("#live").innerHTML = sc.items.map((it) => `<span class="chip ${it.ok ? "ok" : ""}" title="${esc(it.tip)}">${it.icon} ${it.name.replace(/\(.+\)/, "")}${it.ok ? " ✔" : ""}</span>`).join("");
      $("#live-score").textContent = text.trim() ? (base ? `고친 뒤 예상 점수 ${sc.total}점` : `예상 명령어 점수 ${sc.total}점 ${sc.level.icon}`) : "쓰는 동안 재료 칸에 불이 켜져요";
    }, 120);
  }

  const EXAMPLES_NEW = [
    ["🥚", "게임 만들어 줘"],
    ["🐣", "고양이 게임"],
    ["🌿", "고양이가 생선을 받는 게임"],
    ["🌳", "고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 해. 목숨은 3개, 30초 동안 해."],
    ["🏆", "펭귄이 눈 내리는 겨울에서 물고기를 받는 게임. 폭탄에 닿으면 목숨이 줄어. 목숨은 3개, 1분 동안 하고 점점 빨라지게 해 줘. 방향키로 움직이고 효과음과 반짝 효과도 넣어 줘."],
    ["🦖", "공룡이 사막에서 선인장을 뛰어넘는 점프 게임. 화면을 눌러서 점프해. 선인장 10개를 뛰어넘으면 이겨."],
    ["🔨", "두더지 잡기 게임. 들판에서 두더지가 튀어나오면 눌러. 폭탄은 누르면 안 돼. 30초 동안 해."],
    ["🌰", "다람쥐가 숲에서 도토리를 모으는 게임. 여우 2마리가 쫓아와. 도토리 10개를 모으면 이겨."],
    ["🌀", "생쥐가 미로를 빠져나가 치즈를 찾는 게임. 고양이 1마리가 돌아다녀. 1분 안에 탈출해야 해."],
    ["🃏", "사과, 바나나, 포도, 딸기, 수박, 체리 카드로 짝 맞추기 게임. 3번 틀리면 끝."],
    ["🕊️", "앵무새가 하늘을 날며 번개를 피하는 날기 게임. 화면을 누르면 날아올라. 목숨은 3개."],
  ];
  const EXAMPLES_EDIT = [["⚡", "더 빠르게 해 줘"], ["🌌", "배경을 우주로 바꿔 줘"], ["🗑", "폭탄은 빼 줘"], ["🔍", "주인공을 크게 해 줘"], ["🔔", "효과음이랑 반짝 효과 넣어 줘"], ["⏱", "시간은 20초로 하고 점점 빨라지게 해 줘"], ["🦄", "주인공을 유니콘으로 바꿔 줘"], ["🏷", "제목은 '나의 첫 게임'으로 해 줘"]];
  function renderExamples() {
    const list = S.mode === "edit" ? EXAMPLES_EDIT : EXAMPLES_NEW;
    $("#examples").innerHTML = `<div class="small muted" style="font-weight:800">${S.mode === "edit" ? "🔧 고칠 때 쓰는 명령어 예시" : "💡 아래로 갈수록 자세한 명령어예요. 결과를 비교해 보세요!"}</div>` + list.map(([lv, t]) => `<button class="ex" data-t="${esc(t)}"><span class="lv">${lv}</span>${esc(t)}</button>`).join("");
    $$("#examples .ex").forEach((b) => b.addEventListener("click", () => { $("#prompt").value = b.dataset.t; $("#examples").classList.remove("on"); updateLive(); $("#prompt").focus(); }));
  }

  function addMsg(cls, html) { const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html; $("#chat").appendChild(d); scrollChat(); return d; }
  function scrollChat() { const c = $("#chat"); c.scrollTop = c.scrollHeight; }

  function thinkingLines(an, res, base) {
    const lines = [{ c: "", t: "📖 명령어를 읽고 있어요…" }];
    const seen = new Set();
    an.marks.filter((m) => ["hero", "thing", "bad", "remove", "genre", "rule", "control", "style"].includes(m.cat)).forEach((m) => {
      const w = an.text.slice(m.s, m.e), key = w + m.tip;
      if (seen.has(key) || seen.size > 12) return; seen.add(key);
      lines.push({ c: "ok", t: `✔ ‘${w}’ → ${m.tip}` });
    });
    if (seen.size === 0) lines.push({ c: "bad", t: "😵 알아들은 말이 하나도 없어요…" });
    an.warnings.forEach((w) => lines.push({ c: "warn", t: `🤔 ${w.text}` }));
    res.notes.forEach((n) => lines.push({ c: "warn", t: `🤔 ${n}` }));
    if (base) {
      res.changed.forEach((k) => {
        if (k === "title" && res.spec.src.title !== "prompt") return;
        const b = fieldText(base, k), a = fieldText(res.spec, k);
        if (b !== a) lines.push({ c: "ok", t: `🔧 ${FIELD_LABEL[k] || k}: ${b} → ${a}` });
      });
    }
    res.guessed.forEach((g) => lines.push({ c: "guess", t: `🎲 ${g.label}: ${g.why} → 제가 ‘${g.value}’(으)로 정했어요` }));
    const n = V.genCode(res.spec).length;
    lines.push({ c: "", t: `💻 코드 ${n}줄을 썼어요. 게임을 실행할게요!` });
    return lines;
  }

  async function send() {
    if (S.busy) return;
    const text = $("#prompt").value.trim();
    if (!text) { $("#prompt").focus(); toast("명령어를 먼저 써 주세요 ✏️"); return; }
    const editing = S.mode === "edit" && curItem();
    if (!editing && S.chain.length >= 2 && !S.saved) {
      if (!confirm("새로 만들면 지금 고치던 게임(v1~v" + S.chain.length + ")이 사라져요.\n먼저 💾 저장하고 싶으면 ‘취소’를 누르세요.")) return;
    }
    const an = V.analyze(text);
    const base = editing ? curItem().spec : null;
    const res = V.buildSpec(an, base);
    const vNum = editing ? S.chain.length + 1 : 1;
    if (editing && !res.changed.length && !res.guessed.length) {
      addMsg("me", `<span class="vtag">고치기</span>${esc(text)}`);
      addMsg("ai", `<div class="who">🤖 바이비</div><div class="line warn">🤔 무엇을 바꾸라는 건지 알아듣지 못했어요.</div>${an.warnings.map((w) => `<div class="line warn">🤔 ${esc(w.text)}</div>`).join("")}<div class="tipbox">이렇게 말해 보세요: ‘더 빠르게 해 줘’, ‘배경을 우주로 바꿔 줘’, ‘폭탄은 빼 줘’, ‘목숨은 5개로 해 줘’</div>`);
      $("#prompt").value = ""; updateLive();
      return;
    }
    S.busy = true; S.skip = false; $("#btn-send").disabled = true;
    addMsg("me", `<span class="vtag">${editing ? "v" + vNum + " 고치기" : "v1 새로"}</span>${esc(text)}`);
    const box = addMsg("ai", `<div class="who">🤖 바이비 <button class="skip">⏩ 건너뛰기</button></div><div class="lines"></div>`);
    $(".skip", box).addEventListener("click", () => (S.skip = true));
    const lines = thinkingLines(an, res, base);
    for (const ln of lines) {
      const d = document.createElement("div"); d.className = "line " + ln.c; d.textContent = ln.t;
      $(".lines", box).appendChild(d); scrollChat();
      if (!S.skip) await sleep(ln.c === "guess" ? 420 : ln.c === "warn" ? 520 : 170);
    }
    const skipBtn = $(".skip", box); if (skipBtn) skipBtn.remove();
    // 버전 기록
    if (editing) { S.chain = S.chain.slice(0, S.cur + 1); }
    else { S.chain = []; S.saved = false; }
    const item = { v: editing ? S.chain.length + 1 : 1, prompt: text, spec: res.spec, an, guessed: res.guessed };
    S.chain.push(item); S.cur = S.chain.length - 1; S.saved = false;
    const sc = V.scoreSpec(res.spec);
    const mine = sc.items.filter((x) => x.ok).length;
    const firstMiss = sc.items.find((x) => !x.ok);
    const done = document.createElement("div"); done.className = "done";
    done.innerHTML = `✅ <b>v${item.v} 완성!</b> 명령어 점수 <b>${sc.total}점</b> ${sc.level.icon} ${sc.level.name}<br>
      <span class="small">🙋 내가 정한 재료 ${mine}/7 · 🎲 이번에 AI가 추측한 것 ${res.guessed.length}개</span>
      ${firstMiss ? `<div class="tipbox">👉 <b>다음 도전:</b> ${esc(firstMiss.icon + " " + firstMiss.name)}을(를) 정해 보세요.<br><span class="muted">${esc(firstMiss.tip)}</span></div>` : `<div class="tipbox">🏆 7가지 재료를 모두 직접 정했어요! 이제 AI가 마음대로 정한 것이 거의 없어요.</div>`}
      <div style="margin-top:6px"><button class="btn ghost sm" data-go="und">🧠 AI가 이해한 것 보기</button> <button class="btn ghost sm" data-go="code">💻 코드 보기</button></div>`;
    box.appendChild(done);
    $$("[data-go]", done).forEach((b) => b.addEventListener("click", () => setStageTab(b.dataset.go)));
    scrollChat();
    loadVersion(S.cur);
    $("#prompt").value = "";
    setMode("edit");
    if (window.innerWidth <= 900) { setStageTab("game"); $(".stage-panel").scrollIntoView({ behavior: "smooth", block: "start" }); }
    S.busy = false; $("#btn-send").disabled = false;
    saveSession();
  }

  function loadVersion(i) {
    S.cur = i;
    const it = curItem();
    $("#empty-stage").style.display = "none";
    if (!S.game) { S.game = new Game($("#cv-make"), it.spec, {}); S.game.start(); }
    else S.game.setSpec(it.spec);
    Game.active = S.game;
    renderPad($("#pad-make"), S.game);
    renderUnderstand(); renderCode(); renderVersions();
    $("#chat-sub").textContent = S.mode === "edit" ? `지금 v${it.v}를 고치는 중` : "";
    updateLive();
  }
  function renderVersions() {
    if (!S.chain.length) { $("#versions").innerHTML = ""; return; }
    $("#versions").innerHTML = `<span class="lbl">버전 기록:</span>` + S.chain.map((c, i) => `<button class="vchip ${i === S.cur ? "on" : ""}" data-i="${i}" title="${esc(c.prompt)}">v${c.v}</button>`).join("") + `<span class="lbl" style="font-weight:600">· 예전 버전을 눌러 되돌아갈 수 있어요</span>`;
    $$("#versions .vchip").forEach((b) => b.addEventListener("click", () => { loadVersion(+b.dataset.i); setMode("edit"); toast(`v${curItem().v}로 돌아왔어요. 여기서부터 다시 고칠 수 있어요.`); }));
  }
  function renderUnderstand() {
    const it = curItem(); if (!it) return;
    const s = it.spec, sc = V.scoreSpec(s);
    const hist = S.chain.slice(0, S.cur + 1).map((c) => { const an = c.an || V.analyze(c.prompt); c.an = an; return `<div class="hl" style="margin-bottom:6px"><span class="vt">v${c.v}</span>${highlight(c.prompt, an.marks)}</div>`; }).join("");
    const rows = ELEMENT_ROWS.map((r) => { const el = sc.items.find((x) => x.id === r.id); const src = groupSrc(s, r.keys); return `<tr><td>${el.icon} <b>${el.name}</b></td><td>${esc(r.val(s))}</td><td><span class="src ${src}">${SRC_LABEL[src]}</span></td></tr>`; }).join("");
    const an = it.an || V.analyze(it.prompt);
    const warns = an.warnings.map((w) => `<div class="warn ${w.type}">${w.type === "vague" ? "🌫️ <b>모호한 말</b> " : w.type === "homonym" ? "🔀 <b>헷갈리는 말</b> " : "❓ <b>AI가 모르는 말</b> "}${esc(w.text)}</div>`).join("");
    const miss = sc.items.filter((x) => !x.ok);
    $("#st-und").innerHTML = `
      <h3 class="sec" style="margin-top:0">🔎 명령어 돋보기 — AI는 이 낱말들을 보고 알아들었어요</h3>
      ${hist}${LEGEND}
      <div class="scorebox"><div class="ring" style="--v:${sc.total}"><div><span>${sc.total}<small>점</small></span></div></div>
        <div><div class="lvname">${sc.level.icon} ${sc.level.name}</div><div class="small muted">명령어 점수는 ‘내가 직접 정한 재료’가 많을수록 올라가요.<br>AI가 추측한 것이 많으면 내 생각과 다른 게임이 나오기 쉬워요.</div></div></div>
      <table class="ut"><tr><th>재료</th><th>결과</th><th>누가 정했나?</th></tr>${rows}</table>
      ${warns ? `<div class="warnlist">${warns}</div>` : ""}
      ${miss.length ? `<div class="tips"><b>👉 이렇게 덧붙이면 점수가 올라가요</b><ul style="margin:6px 0 0;padding-left:18px">${miss.map((m) => `<li>${m.icon} <b>${esc(m.name)}</b> — ${esc(m.tip)}</li>`).join("")}</ul></div>` : ""}`;
  }
  function renderCode() { const it = curItem(); if (it) $("#st-code").innerHTML = codeHTML(it.spec, it.v, it.prompt); }
  function setStageTab(t) {
    $$("#stage-tabs .stab").forEach((b) => b.classList.toggle("on", b.dataset.st === t));
    $("#st-game").style.display = t === "game" ? "" : "none";
    $("#st-und").style.display = t === "und" ? "" : "none";
    $("#st-code").style.display = t === "code" ? "" : "none";
    if (t !== "game" && !curItem()) { $("#st-" + t).innerHTML = `<p class="muted">먼저 게임을 만들어 보세요.</p>`; }
  }

  function shareLink(chain) {
    const data = { c: chain.slice(-6).map((c) => ({ p: c.prompt, s: c.spec })) };
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return location.origin + location.pathname + "#w=" + b64;
  }
  function readShare(h) {
    try { const b = h.replace(/-/g, "+").replace(/_/g, "/"); const j = JSON.parse(decodeURIComponent(escape(atob(b)))); return j.c; } catch (e) { return null; }
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (_) { } ta.remove(); return ok; }
  }
  function loadChain(list, msg) {
    S.chain = list.map((c, i) => ({ v: i + 1, prompt: c.p, spec: c.s }));
    S.cur = S.chain.length - 1; S.saved = true;
    loadVersion(S.cur); setMode("edit");
    addMsg("ai", `<div class="who">🤖 바이비</div>${esc(msg)} (v${S.chain.length})`);
    saveSession();
  }

  function initMake() {
    $$("#mode-seg button").forEach((b) => b.addEventListener("click", () => { if (!b.disabled) setMode(b.dataset.mode); }));
    $("#prompt").addEventListener("input", updateLive);
    $("#prompt").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
    $("#btn-send").addEventListener("click", send);
    $("#btn-ex").addEventListener("click", () => $("#examples").classList.toggle("on"));
    $$("#stage-tabs .stab").forEach((b) => b.addEventListener("click", () => setStageTab(b.dataset.st)));
    $("#btn-restart").addEventListener("click", () => { if (S.game) { S.game.reset(); Game.active = S.game; } });
    $("#btn-save").addEventListener("click", () => {
      const it = curItem(); if (!it) return toast("먼저 게임을 만들어 주세요");
      const gal = store.get("vibe.gallery.v1", []);
      gal.unshift({ id: Date.now(), title: it.spec.title, chain: S.chain.slice(0, S.cur + 1).map((c) => ({ p: c.prompt, s: c.spec })), score: V.scoreSpec(it.spec).total, at: new Date().toLocaleDateString("ko-KR") });
      store.set("vibe.gallery.v1", gal.slice(0, 30)); S.saved = true;
      toast("💾 ‘내 작품’에 저장했어요");
    });
    $("#btn-share").addEventListener("click", async () => {
      if (!curItem()) return toast("먼저 게임을 만들어 주세요");
      const ok = await copy(shareLink(S.chain.slice(0, S.cur + 1)));
      toast(ok ? "🔗 링크를 복사했어요. 친구에게 붙여 넣어 보여 주세요!" : "복사가 안 됐어요. 주소창의 주소를 직접 복사해 주세요.");
      if (!ok) location.hash = shareLink(S.chain.slice(0, S.cur + 1)).split("#")[1];
    });
    renderExamples(); setMode("new");
    // 공유 링크 / 지난 기록 불러오기
    const h = location.hash.match(/#w=([\w-]+)/);
    if (h) { const c = readShare(h[1]); if (c && c.length) { loadChain(c, "공유 링크로 받은 게임을 불러왔어요. 고쳐서 나만의 게임으로 바꿔 보세요!"); history.replaceState(null, "", location.pathname); return; } }
    const ss = store.get("vibe.session.v1", null);
    if (ss && ss.chain && ss.chain.length) loadChain(ss.chain.slice(0, (ss.cur | 0) + 1), "지난번에 만들던 게임을 불러왔어요. 이어서 고치거나 ‘새로 만들기’를 눌러요.");
  }

  // ════════════════ 도전 미션 ════════════════
  const E = (k, c) => V.entObj(k, c);
  function mk(o) {
    const s = Object.assign({ goods: [], bads: [], bgColor: null, speed: 3, density: 3, accel: false, more: false, control: "both", playerSize: "M", itemSize: "M", sound: false, effect: false, shake: false, winText: "🎉 성공!", loseText: "💥 게임 끝!", enemyCount: 2, timeLimit: 0, lives: 0, goal: 0, pairs: 6, mazeSize: "M" }, o);
    s.title = s.title || "목표 게임"; s.src = {};
    return s;
  }
  const MISSIONS = [
    { id: "m1", icon: "🐟", name: "바닷가 고양이", lv: 1, spec: mk({ genre: "catch", player: E("cat"), goods: [E("fish")], bg: "beach", timeLimit: 30 }), checks: ["genre", "player", "goods", "bg"], hints: ["떨어지는 것을 어떻게 하는지 보세요. 받나요, 피하나요?", "배경에 모래와 바다가 보여요."] },
    { id: "m2", icon: "🚀", name: "우주 탈출", lv: 1, spec: mk({ genre: "dodge", player: E("rocket"), bads: [E("meteor")], bg: "space", lives: 3 }), checks: ["genre", "player", "bads", "bg", "lives"], hints: ["오른쪽 위의 하트 개수를 세어 보세요.", "떨어지는 것은 무엇인가요? (별똥별처럼 꼬리가 있어요)"] },
    { id: "m3", icon: "🦖", name: "공룡 점프", lv: 2, spec: mk({ genre: "runner", player: E("dino"), bads: [E("cactus")], bg: "desert", timeLimit: 30 }), checks: ["genre", "player", "bads", "bg", "timeLimit"], hints: ["주인공은 무엇을 하며 장애물을 넘나요?", "오른쪽 위 ⏱ 숫자가 처음에 몇이었는지 보세요."] },
    { id: "m4", icon: "🌰", name: "다람쥐의 도토리", lv: 2, spec: mk({ genre: "collect", player: E("squirrel"), goods: [E("acorn")], bads: [E("fox")], enemyCount: 2, bg: "forest", goal: 10 }), checks: ["genre", "player", "goods", "bads", "enemyCount", "bg", "goal"], hints: ["쫓아오는 동물이 몇 마리인지 세어 보세요.", "왼쪽 위 점수 옆의 ‘/ 숫자’가 목표 점수예요."] },
    { id: "m5", icon: "🎈", name: "풍선 터트리기", lv: 2, spec: mk({ genre: "shooter", player: E("robot"), bads: [E("balloon")], bg: "sky", speed: 2, timeLimit: 30 }), checks: ["genre", "player", "bads", "bg", "speed"], hints: ["풍선이 내려오는 속도가 빠른가요, 느린가요?", "주인공은 풍선을 받는 게 아니라 ○○서 터트려요."] },
    { id: "m6", icon: "🔨", name: "두더지 잡기", lv: 2, spec: mk({ genre: "whack", player: E("hammer"), goods: [E("mole")], bads: [E("bomb")], bg: "field", timeLimit: 30 }), checks: ["genre", "goods", "bads", "bg", "timeLimit"], hints: ["누르면 안 되는 것도 말해 주어야 해요.", "배경은 풀과 꽃이 있는 곳이에요."] },
    { id: "m7", icon: "🟥", name: "도형 나라", lv: 3, spec: mk({ genre: "catch", player: E("square", "red"), goods: [E("circle", "yellow")], bads: [E("triangle", "blue")], bg: "plain", bgColor: "black", lives: 3 }), checks: ["genre", "player", "goods", "bads", "bgColor", "lives"], hints: ["모양과 색깔을 함께 말해야 해요. 예) ○○색 네모", "배경색도 말해야 해요."] },
    { id: "m8", icon: "🐧", name: "눈밭 펭귄", lv: 3, spec: mk({ genre: "catch", player: E("penguin"), goods: [E("fish")], bads: [E("bomb")], bg: "snow", lives: 3, timeLimit: 60, accel: true }), checks: ["genre", "player", "goods", "bads", "bg", "lives", "timeLimit", "accel"], hints: ["시간이 지날수록 떨어지는 속도가 어떻게 변하나요?", "시간은 1분이에요. ‘60초’나 ‘1분’ 모두 알아들어요."] },
    { id: "m9", icon: "👻", name: "유령의 밤", lv: 3, spec: mk({ genre: "collect", player: E("wizard"), goods: [E("star")], bads: [E("ghost")], enemyCount: 3, bg: "night", goal: 15, speed: 4 }), checks: ["genre", "player", "goods", "bads", "enemyCount", "bg", "goal", "speed"], hints: ["유령이 움직이는 속도를 보세요. 보통보다 빠른가요?", "달이 떠 있는 하늘이에요."] },
    { id: "m11", icon: "🧀", name: "생쥐의 미로 탈출", lv: 2, spec: mk({ genre: "maze", player: E("mouse"), goods: [E("cheese")], bg: "field", timeLimit: 60 }), checks: ["genre", "player", "goods", "timeLimit"], hints: ["주인공은 길을 따라 무엇을 찾아가나요?", "오른쪽 위 ⏱ 숫자를 보세요. 1분은 60초예요."] },
    { id: "m12", icon: "🃏", name: "과일 짝 맞추기", lv: 3, spec: mk({ genre: "memory", player: E("hand"), goods: [E("apple"), E("banana"), E("grape"), E("strawberry")], pairs: 4, bg: "candyland", lives: 3 }), checks: ["genre", "goods", "pairs", "bg", "lives"], hints: ["카드에 나오는 그림을 하나도 빠짐없이 말해야 해요. ‘과일’이라고만 하면 AI가 마음대로 골라요!", "카드가 모두 몇 장인지 세어 보세요. ‘○쌍’ 또는 ‘카드 ○장’으로 말할 수 있어요.", "틀리면 하트가 줄어요. 하트가 몇 개인지 보세요."] },
    { id: "m13", icon: "🦜", name: "앵무새 비행", lv: 3, spec: mk({ genre: "fly", player: E("parrot"), bads: [E("lightning")], goods: [E("star")], bg: "sky", lives: 3 }), checks: ["genre", "player", "bads", "goods", "bg", "lives"], hints: ["주인공은 달리지 않고 하늘을 ○○요.", "피하는 것 말고 가끔 나오는 보너스도 있어요."] },
    { id: "m10", icon: "🐶", name: "교실 대소동", lv: 4, spec: mk({ genre: "dodge", player: E("dog"), playerSize: "L", bads: [E("poop")], goods: [E("bone")], bg: "school", timeLimit: 45, more: true }), checks: ["genre", "player", "playerSize", "bads", "goods", "bg", "timeLimit", "more"], hints: ["주인공의 크기를 잘 보세요.", "시간이 지날수록 떨어지는 개수가 어떻게 변하나요?", "가끔 떨어지는 좋은 것(보너스)도 있어요."] },
  ];
  MISSIONS.forEach((m) => { m.spec.title = m.name; });
  const sameSet = (a, b) => a.length === b.length && a.every((x) => b.some((y) => y.key === x.key && (y.color || null) === (x.color || null)));
  const CHECK = {
    genre: { lb: () => "🎯 게임 종류", ok: (s, t) => s.genre === t.genre, keys: ["genre"] },
    player: { lb: () => "🦸 주인공", ok: (s, t) => s.player.key === t.player.key && (s.player.color || null) === (t.player.color || null), keys: ["player"] },
    goods: { lb: (t) => "🍎 " + L.ROLE_LABELS[t.genre].goods, ok: (s, t) => sameSet(s.goods, t.goods), keys: ["goods"] },
    bads: { lb: (t) => "💣 " + L.ROLE_LABELS[t.genre].bads, ok: (s, t) => sameSet(s.bads, t.bads), keys: ["bads"] },
    bg: { lb: () => "🖼️ 배경", ok: (s, t) => s.bg === t.bg, keys: ["bg"] },
    bgColor: { lb: () => "🎨 배경색", ok: (s, t) => s.bgColor === t.bgColor, keys: ["bgColor"] },
    timeLimit: { lb: () => "⏱ 제한 시간", ok: (s, t) => s.timeLimit === t.timeLimit, keys: ["timeLimit"] },
    lives: { lb: () => "❤️ 목숨", ok: (s, t) => s.lives === t.lives, keys: ["lives"] },
    goal: { lb: () => "🏁 목표 점수", ok: (s, t) => s.goal === t.goal, keys: ["goal"] },
    speed: { lb: () => "💨 속도", ok: (s, t) => s.speed === t.speed, keys: ["speed"] },
    accel: { lb: () => "📈 점점 빨라짐", ok: (s, t) => s.accel === t.accel, keys: ["accel"] },
    more: { lb: () => "📈 점점 많아짐", ok: (s, t) => s.more === t.more, keys: ["more"] },
    enemyCount: { lb: () => "🔢 술래 수", ok: (s, t) => s.enemyCount === t.enemyCount, keys: ["enemyCount"] },
    playerSize: { lb: () => "🔍 주인공 크기", ok: (s, t) => s.playerSize === t.playerSize, keys: ["playerSize"] },
    pairs: { lb: () => "🃏 카드 짝 수", ok: (s, t) => s.pairs === t.pairs, keys: ["pairs"] },
    mazeSize: { lb: () => "🌀 미로 크기", ok: (s, t) => s.mazeSize === t.mazeSize, keys: ["mazeSize"] },
  };
  const M = { cur: null, target: null, mine: null, tries: 0, hintLv: 0 };
  function missionState() { return store.get("vibe.missions.v1", {}); }
  function renderMissionList() {
    const st = missionState();
    $("#mission-list").innerHTML = MISSIONS.map((m, i) => { const r = st[m.id]; return `<button class="mcard ${r && r.done ? "done" : ""}" data-i="${i}"><div class="ic">${m.icon}</div><div class="nm">${i + 1}. ${esc(m.name)}</div><div class="lv">${"⭐".repeat(m.lv)} · 맞출 것 ${m.checks.length}가지</div><div class="st">${r && r.done ? `✅ 성공! ${"🌟".repeat(r.stars)} (${r.tries}번 만에)` : r && r.tries ? `도전 ${r.tries}번째…` : "아직 도전 전"}</div></button>`; }).join("");
    $$("#mission-list .mcard").forEach((b) => b.addEventListener("click", () => openMission(+b.dataset.i)));
  }
  function stopMissionGames() { [M.target, M.mine].forEach((g) => g && g.destroy()); M.target = M.mine = null; }
  function openMission(i) {
    stopMissionGames();
    const m = MISSIONS[i]; M.cur = i; M.tries = (missionState()[m.id] || {}).tries || 0; M.hintLv = 0;
    $("#mission-home").style.display = "none";
    const d = $("#mission-detail"); d.style.display = "";
    d.innerHTML = `
      <div class="panel">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
          <button class="btn light sm" id="m-back">← 미션 목록</button>
          <b style="font-size:18px">${m.icon} 미션 ${i + 1}. ${esc(m.name)}</b><span class="small" style="color:var(--orange);font-weight:800">${"⭐".repeat(m.lv)}</span>
        </div>
        <p class="small" style="margin:0 0 10px">👀 왼쪽 <b>목표 게임</b>을 잘 관찰하세요. 똑같은 게임이 나오도록 명령어를 쓰면 성공! <span class="muted">(맞춰야 할 것 ${m.checks.length}가지)</span></p>
        <div class="duo">
          <div><h4>🎯 목표 게임 <button class="btn light sm" id="m-play-t">🎮 직접 해 보기</button></h4><div class="canvas-wrap"><canvas id="cv-target"></canvas></div><div class="pad" id="pad-t"></div></div>
          <div><h4>🙋 내 명령어로 만든 게임 <button class="btn light sm" id="m-play-m" style="display:none">🎮 직접 해 보기</button></h4><div class="canvas-wrap"><canvas id="cv-mine"></canvas><div class="empty-stage" id="m-empty"><div class="big">✏️</div><b>아직 비어 있어요</b><span>아래에 명령어를 쓰고 ‘확인하기’를 눌러요</span></div></div><div class="pad" id="pad-m"></div></div>
        </div>
        <textarea class="prompt" id="m-prompt" style="margin-top:12px" placeholder="목표 게임을 설명하는 명령어를 써 보세요"></textarea>
        <div class="composer-row" style="margin-top:8px">
          <button class="btn ghost sm" id="m-hint">💡 힌트</button>
          <span class="grow small muted" id="m-tries">${M.tries ? `지금까지 ${M.tries}번 도전` : ""}</span>
          <button class="btn primary" id="m-check">✅ 확인하기</button>
        </div>
        <div id="m-hintbox"></div>
        <div id="m-result"></div>
      </div>`;
    M.target = new Game($("#cv-target"), m.spec, { autoplay: true }); M.target.start();
    $("#m-back").addEventListener("click", closeMission);
    $("#m-check").addEventListener("click", checkMission);
    $("#m-prompt").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); checkMission(); } });
    $("#m-hint").addEventListener("click", () => {
      M.hintLv++;
      const list = m.checks.map((k) => CHECK[k].lb(m.spec)).join(", ");
      let h = `<div class="hintbox">🧩 <b>맞춰야 할 것:</b> ${esc(list)}</div>`;
      if (M.hintLv >= 2) h += m.hints.slice(0, M.hintLv - 1).map((x) => `<div class="hintbox">💡 ${esc(x)}</div>`).join("");
      if (M.hintLv > m.hints.length + 1) h += `<div class="hintbox muted">힌트를 모두 봤어요. 📘 명령어 비법의 ‘AI 사전’도 참고해 보세요.</div>`;
      $("#m-hintbox").innerHTML = h;
    });
    toggleBtn("#m-play-t", () => M.target, "#pad-t");
    toggleBtn("#m-play-m", () => M.mine, "#pad-m");
  }
  function toggleBtn(sel, getG, padSel) {
    $(sel).addEventListener("click", () => {
      const g = getG(); if (!g) return;
      g.setAutoplay(!g.autoplay); Game.active = g;
      $(sel).textContent = g.autoplay ? "🎮 직접 해 보기" : "🤖 자동 시범 보기";
      renderPad($(padSel), g);
    });
  }
  function closeMission() { stopMissionGames(); $("#mission-detail").style.display = "none"; $("#mission-home").style.display = ""; renderMissionList(); }
  function checkMission() {
    const m = MISSIONS[M.cur];
    const text = $("#m-prompt").value.trim();
    if (!text) { toast("명령어를 먼저 써 주세요 ✏️"); return; }
    M.tries++;
    const an = V.analyze(text);
    const res = V.buildSpec(an, null);
    const s = res.spec, t = m.spec;
    if (!M.mine) { M.mine = new Game($("#cv-mine"), s, { autoplay: true }); M.mine.start(); } else { M.mine.setSpec(s); M.mine.setAutoplay(true); }
    $("#m-empty").style.display = "none"; $("#m-play-m").style.display = ""; $("#m-play-m").textContent = "🎮 직접 해 보기"; renderPad($("#pad-m"), M.mine);
    const results = m.checks.map((k) => {
      const c = CHECK[k];
      const fromPrompt = c.keys.some((x) => s.src[x] === "prompt") || (k === "bg" && s.src.bgColor === "prompt" && t.bg === "plain") || (k === "pairs" && s.src.goods === "prompt");
      const ok = c.ok(s, t);
      const lb = c.lb(t);
      const cur = fieldText(s, k);
      if (fromPrompt && ok) return { st: "ok", html: `✔ <b>${esc(lb)}</b> — 맞았어요! (${esc(cur)})` };
      if (!fromPrompt) return { st: "miss", html: `✋ <b>${esc(lb)}</b> — 명령어에 없어요. 그래서 AI가 ‘${esc(cur)}’(으)로 ${s.src[c.keys[0]] === "guess" ? "추측" : "정"}했어요.` };
      let more = "";
      if (k === "goods" || k === "bads") { const tl = t[k], sl = s[k]; if (sl.length > tl.length) more = " 필요 없는 것이 섞여 있어요."; else if (sl.length < tl.length) more = " 빠진 것이 있어요."; else more = " 종류나 색깔이 달라요."; }
      return { st: "no", html: `✖ <b>${esc(lb)}</b> — 목표와 달라요. (지금: ${esc(cur)})${more}` };
    });
    const okN = results.filter((r) => r.st === "ok").length;
    const pct = Math.round((okN / results.length) * 100);
    const st = missionState(); const prev = st[m.id] || {};
    let banner = "";
    if (okN === results.length) {
      const stars = M.tries <= 1 ? 3 : M.tries <= 3 ? 2 : 1;
      if (!prev.done || stars > (prev.stars || 0)) st[m.id] = { done: true, stars, tries: M.tries }; else st[m.id] = Object.assign(prev, { tries: prev.tries });
      banner = `<div class="success">🎉 미션 성공! ${"🌟".repeat(stars)}<div class="small" style="font-weight:700;margin-top:4px">${M.tries}번 만에 목표 게임과 똑같이 만들었어요. 관찰한 것을 정확한 말로 바꾸는 것, 그게 바이브코딩이에요!</div>${M.cur < MISSIONS.length - 1 ? `<button class="btn primary sm" id="m-next" style="margin-top:8px">다음 미션 →</button>` : ""}</div>`;
      if (s.sound !== false) { /* 소리 없음 */ }
    } else st[m.id] = Object.assign(prev, { tries: M.tries });
    store.set("vibe.missions.v1", st);
    const warns = an.warnings.map((w) => `<div class="warn ${w.type}">${esc(w.text)}</div>`).join("");
    $("#m-result").innerHTML = `
      <div style="margin-top:12px;display:flex;align-items:center;gap:10px"><b style="white-space:nowrap">일치도 ${pct}%</b><div class="bar" style="flex:1"><i style="width:${pct}%"></i></div></div>
      ${banner}
      <div class="checklist">${results.map((r) => `<div class="ck ${r.st}">${r.html}</div>`).join("")}</div>
      ${warns ? `<div class="warnlist">${warns}</div>` : ""}
      <div class="hl" style="margin-top:10px">${highlight(text, an.marks)}</div>${LEGEND}`;
    $("#m-tries").textContent = `지금까지 ${M.tries}번 도전`;
    const nx = $("#m-next"); if (nx) nx.addEventListener("click", () => openMission(M.cur + 1));
  }

  // ════════════════ 비교 실험실 ════════════════
  const PRESETS = [
    { name: "🥚 짧게 vs 자세히", a: "게임 만들어 줘", b: "고양이가 바닷가에서 떨어지는 생선을 받는 게임. 폭탄은 피해야 하고 목숨은 3개야.", q: "왼쪽은 AI가 거의 모든 것을 추측했어요. 오른쪽은 무엇이 달라졌나요? ‘🎲 같은 명령어로 다시’를 여러 번 눌러 보세요. 어느 쪽 결과가 계속 바뀌나요?" },
    { name: "🌫️ 모호한 말", a: "빠르고 재밌는 게임", b: "운석이 아주 빠르게 떨어지는 우주 피하기 게임. 30초 버티면 성공. 점점 빨라지게 해 줘.", q: "‘재밌는’, ‘빠른’처럼 사람마다 뜻이 다른 말은 AI가 정확히 알 수 없어요. 오른쪽은 ‘무엇이’ ‘얼마나’ 빠른지 정해 주었어요." },
    { name: "🔀 헷갈리는 말(배)", a: "배를 모으는 게임", b: "배를 타고 바다를 다니며 물고기를 모으는 게임", q: "같은 ‘배’인데 왼쪽은 과일 🍐, 오른쪽은 타는 배 ⛵가 되었어요. AI는 앞뒤 말(문맥)을 보고 뜻을 짐작해요." },
    { name: "🎨 색과 모양", a: "공이 점프하는 게임", b: "빨간 공이 점프해서 파란 네모를 뛰어넘는 게임. 배경은 노란색. 목숨은 3개.", q: "색깔과 모양을 말해 주면 AI는 그대로 그려 줘요. 말하지 않은 부분은 어떻게 되었나요?" },
    { name: "🎮 조작 방법", a: "로봇이 사과를 받는 게임. 방향키로 움직여.", b: "로봇이 사과를 받는 게임. 화면을 끌어서 움직여.", q: "두 게임을 ‘직접 해 보기’로 바꿔서 화면을 눌러 보세요. 명령어에 쓴 조작 방법대로만 움직여요. 패드에서는 어떤 명령어가 더 알맞을까요?" },
    { name: "🧺 묶음 말(과일)", a: "과일 카드 짝 맞추기 게임", b: "사과, 바나나, 포도, 딸기 카드로 짝 맞추기 게임. 4쌍", q: "‘과일’이라고만 하면 어떤 과일인지는 AI가 골라요. 왼쪽을 ‘🎲 같은 명령어로 다시’로 여러 번 만들어 보세요. 카드 그림이 어떻게 되나요?" },
    { name: "🎲 같은 명령어 두 번", a: "동물이 나오는 게임", b: "동물이 나오는 게임", q: "똑같은 명령어인데 결과가 다를 수 있어요! 진짜 AI도 그래요. 결과를 내 마음대로 정하려면 어떻게 해야 할까요?" },
  ];
  const C = { a: null, b: null };
  function cmpCol(side, title) {
    const el = $("#cmp-" + side);
    el.innerHTML = `<h4>${title}</h4>
      <textarea class="prompt" id="cp-${side}" style="min-height:76px"></textarea>
      <div class="composer-row"><button class="btn primary sm" data-act="make">✨ 만들기</button><button class="btn ghost sm" data-act="again">🎲 같은 명령어로 다시</button><button class="btn light sm" data-act="play">🎮 직접 해 보기</button></div>
      <div class="canvas-wrap"><canvas id="cc-${side}"></canvas></div><div class="pad" id="cpad-${side}"></div>
      <div id="cinfo-${side}"></div>`;
    $$("[data-act]", el).forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.act === "play") { const g = C[side]; if (!g) return; g.setAutoplay(!g.autoplay); Game.active = g; b.textContent = g.autoplay ? "🎮 직접 해 보기" : "🤖 자동 시범"; renderPad($("#cpad-" + side), g); return; }
      cmpMake(side);
    }));
  }
  function cmpMake(side) {
    const text = $("#cp-" + side).value.trim(); if (!text) return toast("명령어를 써 주세요");
    const an = V.analyze(text), res = V.buildSpec(an, null), s = res.spec, sc = V.scoreSpec(s);
    if (!C[side]) { C[side] = new Game($("#cc-" + side), s, { autoplay: true }); C[side].start(); } else { C[side].setSpec(s); C[side].setAutoplay(true); }
    $(`#cmp-${side} [data-act=play]`).textContent = "🎮 직접 해 보기"; renderPad($("#cpad-" + side), C[side]);
    $("#cinfo-" + side).innerHTML = `<div class="cmp-score"><div class="ring" style="--v:${sc.total}"><div>${sc.total}</div></div><div><b>${sc.level.icon} ${sc.level.name}</b><div class="small muted">🙋 내가 정한 재료 ${sc.items.filter((x) => x.ok).length}/7</div></div></div>
      <div class="glist" style="margin-top:6px">${res.guessed.length ? res.guessed.map((g) => `<div>🎲 <b>${esc(g.label)}</b>: AI가 ‘${esc(g.value)}’(으)로 추측</div>`).join("") : `<div style="color:var(--green);font-weight:800">AI가 추측한 것이 없어요 👍</div>`}
      ${an.warnings.map((w) => `<div class="warn ${w.type}" style="margin-top:4px">${esc(w.text)}</div>`).join("")}</div>
      <div class="hl" style="margin-top:6px;font-size:14px">${highlight(text, an.marks)}</div>`;
  }
  function initCompare() {
    $("#presets").innerHTML = PRESETS.map((p, i) => `<button class="btn ${i ? "light" : "ghost"} sm" data-i="${i}">${p.name}</button>`).join("");
    cmpCol("a", "🅰 명령어 A"); cmpCol("b", "🅱 명령어 B");
    $$("#presets button").forEach((b) => b.addEventListener("click", () => {
      $$("#presets button").forEach((x) => (x.className = "btn light sm")); b.className = "btn ghost sm";
      const p = PRESETS[+b.dataset.i];
      $("#cp-a").value = p.a; $("#cp-b").value = p.b; $("#cmp-q").innerHTML = "🤔 <b>생각해 보기</b> — " + esc(p.q);
      if ($("#view-compare").classList.contains("on")) { cmpMake("a"); cmpMake("b"); }
    }));
    const p = PRESETS[0]; $("#cp-a").value = p.a; $("#cp-b").value = p.b; $("#cmp-q").innerHTML = "🤔 <b>생각해 보기</b> — " + esc(p.q);
  }

  // ════════════════ 명령어 비법 ════════════════
  function initGuide() {
    const groups = [["🦸 캐릭터", "char"], ["🍎 좋은 물건", "item"], ["💣 나쁜 물건", "hazard"], ["🔷 도형 (색을 붙여 보세요)", "shape"]];
    const ents = L.ENTITIES.filter((e) => e[4].length);
    const dict = groups.map(([t, ty]) => `<div class="dict-group">${t}</div><div class="dict">${ents.filter((e) => e[3] === ty).map((e) => `<button data-w="${esc(e[4][0])}">${V.pic({ pic: e[2] })} ${esc(e[4][0])}</button>`).join("")}</div>`).join("")
      + `<div class="dict-group">🧺 묶음 말 (이 안에서 AI가 골라요)</div><div class="dict">${L.CATEGORIES.map((c) => `<button data-w="${esc(c[3][0])}">${esc(c[3][0])} <span class="muted">(${c[4].slice(0, 3).map((k) => V.pic(V.ENT[k])).join("")}…)</span></button>`).join("")}</div>`
      + `<div class="dict-group">🖼️ 배경</div><div class="dict">${L.BACKGROUNDS.map((b) => `<button data-w="${esc(b[2][0])}">${esc(b[2][0])}</button>`).join("")}<button data-w="밤하늘">밤하늘</button></div>`
      + `<div class="dict-group">🎨 색깔</div><div class="dict">${L.COLORS.map((c) => `<button data-w="${esc(c[3][0])}"><span style="color:${c[2]};text-shadow:0 0 1px #000">●</span> ${esc(c[3][0])}</button>`).join("")}</div>`
      + `<div class="dict-group">🎯 게임 종류를 정하는 말</div><div class="dict">${Object.keys(L.GENRES).map((g) => `<button data-w="${esc(L.GENRES[g].name)}">${L.GENRES[g].icon} ${esc(L.GENRES[g].name)}</button>`).join("")}</div>`;
    const elements = V.ELEMENTS.map((e) => `<li><b>${e.icon} ${esc(e.name)}</b> <span class="muted small">(${e.pts}점)</span><br><span class="small">${esc(e.tip)}</span></li>`).join("");
    $("#guide").innerHTML = `
      <div class="panel gcard"><h3>🤖 바이브코딩이 뭐예요?</h3>
        <p>코드를 한 줄 한 줄 직접 쓰는 대신, <b>만들고 싶은 것을 말(명령어·프롬프트)로 설명</b>하면 AI가 코드를 써 주는 방법이에요.</p>
        <p>그래서 바이브코딩의 실력은 <b>“무엇을, 얼마나 정확하게 말하느냐”</b>예요.</p>
        <div class="formula"><span>① 말로 설명</span><i>→</i><span>② AI가 코드 작성</span><i>→</i><span>③ 실행해서 확인</span><i>→</i><span>④ 고쳐 달라고 말하기</span><i>↺</i></div></div>
      <div class="panel gcard"><h3>🧂 좋은 명령어의 7가지 재료</h3><ul style="padding-left:18px;margin:0">${elements}</ul></div>
      <div class="panel gcard"><h3>🧪 명령어 공식</h3>
        <div class="formula"><span>누가</span><i>+</i><span>어디서</span><i>+</i><span>무엇을 하는</span><i>+</i><span>어떻게 움직여</span><i>+</i><span>규칙</span><i>+</i><span>꾸미기</span></div>
        <p class="small" style="margin-top:10px">예) <b>펭귄이</b> <b>눈 내리는 겨울에서</b> <b>물고기를 받는 게임</b>. <b>방향키로 움직여</b>. <b>폭탄에 닿으면 목숨이 줄고, 목숨은 3개, 1분 동안 해</b>. <b>점점 빨라지게, 효과음도 넣어 줘</b>.</p></div>
      <div class="panel gcard"><h3>✏️ 이렇게 바꿔 보세요</h3><div class="bad-good">
        <div class="b">😕 재밌는 게임 만들어 줘</div><div class="g">😀 토끼가 들판에서 당근을 모으는 게임. 여우 2마리가 쫓아와. 30초 안에 10개 모으면 성공.</div>
        <div class="b">😕 빠르게 해 줘</div><div class="g">😀 운석이 떨어지는 속도를 아주 빠르게 해 줘</div>
        <div class="b">😕 이상해, 고쳐 줘</div><div class="g">😀 폭탄은 빼 주고, 목숨은 5개로 해 줘</div></div></div>
      <div class="panel gcard"><h3>🌫️ AI가 헷갈리는 말</h3>
        <p><b>① 모호한 말</b> — ‘재밌는’, ‘멋진’, ‘예쁜’, ‘적당히’, ‘알아서’는 사람마다 뜻이 달라서 AI가 정할 수 없어요. → 숫자·이름·색깔로 바꿔 말해요.</p>
        <p><b>② 뜻이 여러 개인 말</b> — ‘배’(🍐/⛵), ‘눈’(❄️/👀), ‘밤’(🌙/🌰)은 앞뒤 말을 보고 뜻을 짐작해요. → ‘배를 타고’, ‘알밤’처럼 분명하게!</p>
        <p><b>③ 묶음 말</b> — ‘과일’, ‘동물’처럼 종류만 말하면 그 안에서 <b>무엇을 고를지는 AI가 정해요</b>. 원하는 것이 있으면 ‘사과’, ‘토끼’처럼 이름으로!</p>
        <p><b>④ AI가 모르는 말</b> — AI는 <b>배운 말만</b> 알아들어요. 아래 ‘AI 사전’에 없는 말은 비슷한 말로 바꿔요.</p></div>
      <div class="panel gcard"><h3>🔧 고쳐 달라고 할 때</h3><ul style="padding-left:18px;margin:0">
        <li><b>한 번에 한두 가지씩</b> 고쳐 달라고 해요. 무엇이 바뀌었는지 확인하기 쉬워요.</li>
        <li><b>무엇을 어떻게</b> 바꿀지 말해요. ‘이상해’보다 ‘배경을 우주로 바꿔 줘’.</li>
        <li>잘못 고쳐졌으면 <b>버전 기록(v1, v2…)</b>을 눌러 예전으로 돌아가요.</li>
        <li>‘🧠 AI가 이해한 것’에서 <b>🎲 AI 추측</b>이 남아 있는 재료를 찾아 하나씩 정해 줘요.</li></ul></div>
      <div class="panel gcard"><h3>🤝 바이브코딩 약속</h3><ul style="padding-left:18px;margin:0">
        <li>AI가 만든 결과는 <b>꼭 직접 실행해서 확인</b>해요. AI도 틀려요.</li>
        <li>명령어에 <b>내 이름·전화번호·사진 같은 개인정보</b>는 쓰지 않아요.</li>
        <li>친구 작품을 고쳐서 쓸 때는 <b>처음 만든 친구를 밝혀요</b>.</li>
        <li>AI가 다 해 주는 게 아니라, <b>무엇을 만들지 정하는 사람은 나</b>예요.</li></ul></div>
      <div class="panel gcard" style="grid-column:1/-1"><h3>📖 AI 사전 — 바이비가 알아듣는 말</h3><p class="small muted" style="margin:0">낱말을 누르면 🛠 만들기의 명령어 칸에 들어가요.</p>${dict}</div>
      <div class="panel gcard" style="grid-column:1/-1"><details><summary style="cursor:pointer;font-weight:900">👩‍🏫 선생님께 (수업 운영 안내)</summary>
        <ul class="small" style="padding-left:18px">
          <li>이 앱의 AI는 <b>실제 생성형 AI가 아니라 규칙으로 동작하는 연습용 AI</b>임. 학생이 외부 AI를 직접 호출하지 않으므로 연령 약관·개인정보 문제가 없음. 인터넷이 끊겨도 동작함.</li>
          <li>명령어에 없는 부분은 AI가 <b>무작위로 추측</b>하도록 설계함. 같은 모호한 명령어를 여러 번 넣으면 결과가 달라지는 것을 학생이 직접 경험함(실제 생성형 AI의 비결정성 체험).</li>
          <li>추천 흐름(2차시): ① 비교 실험실 ‘짧게 vs 자세히’로 문제 제기 → ② 명령어 비법에서 7가지 재료 학습 → ③ 도전 미션 1~4로 관찰·설명 연습 → ④ 만들기에서 나만의 게임 제작·고치기 → ⑤ 공유 링크로 친구 작품 체험·피드백.</li>
          <li>학생 기록(미션 성공, 내 작품)은 <b>각 기기의 브라우저에만</b> 저장되며 서버로 전송하지 않음.</li></ul></details></div>`;
    $$("#guide .dict button").forEach((b) => b.addEventListener("click", () => {
      const ta = $("#prompt"); ta.value = (ta.value ? ta.value.replace(/\s*$/, " ") : "") + b.dataset.w; updateLive(); toast(`‘${b.dataset.w}’을(를) 명령어 칸에 넣었어요 (🛠 만들기)`);
    }));
  }

  // ════════════════ 내 작품 ════════════════
  function renderGallery() {
    const gal = store.get("vibe.gallery.v1", []);
    if (!gal.length) { $("#gal").innerHTML = `<div class="panel muted">아직 저장한 작품이 없어요. 🛠 만들기에서 게임을 만든 뒤 💾 저장을 눌러 보세요.</div>`; return; }
    $("#gal").innerHTML = gal.map((g, i) => { const s = g.chain[g.chain.length - 1].s; return `<div class="gitem"><div class="t">${V.pic(s.player)} ${esc(g.title)}</div><div class="small muted">${esc(g.at)} · v${g.chain.length} · 명령어 점수 ${g.score}점</div><div class="p">${g.chain.map((c, j) => `<b>v${j + 1}</b> ${esc(c.p)}`).join("<br>")}</div><div class="row"><button class="btn primary sm" data-open="${i}">▶ 열기</button><button class="btn light sm" data-link="${i}">🔗 링크</button><button class="btn light sm" data-del="${i}">🗑 삭제</button></div></div>`; }).join("");
    $$("[data-open]").forEach((b) => b.addEventListener("click", () => { const g = gal[+b.dataset.open]; showView("make"); loadChain(g.chain, `‘${g.title}’을(를) 불러왔어요.`); }));
    $$("[data-link]").forEach((b) => b.addEventListener("click", async () => { const g = gal[+b.dataset.link]; const ok = await copy(shareLink(g.chain.map((c, i) => ({ v: i + 1, prompt: c.p, spec: c.s })))); toast(ok ? "🔗 링크를 복사했어요" : "복사가 안 됐어요"); }));
    $$("[data-del]").forEach((b) => b.addEventListener("click", () => { if (!confirm("이 작품을 지울까요?")) return; gal.splice(+b.dataset.del, 1); store.set("vibe.gallery.v1", gal); renderGallery(); }));
  }

  // ════════════════ 탭 전환 ════════════════
  function showView(v) {
    $$("#tabs .tab").forEach((t) => t.classList.toggle("on", t.dataset.view === v));
    $$(".view").forEach((s) => s.classList.toggle("on", s.id === "view-" + v));
    // 보이지 않는 게임은 멈춰서 패드 배터리를 아낌
    if (S.game) (v === "make" ? S.game.start() : S.game.stop());
    if (v !== "mission") closeMissionQuiet(); else renderMissionList();
    ["a", "b"].forEach((k) => C[k] && (v === "compare" ? C[k].start() : C[k].stop()));
    if (v === "compare" && !C.a) { cmpMake("a"); cmpMake("b"); }
    if (v === "gallery") renderGallery();
    if (v === "make" && S.game) Game.active = S.game;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function closeMissionQuiet() { if (M.target || M.mine) { stopMissionGames(); $("#mission-detail").style.display = "none"; $("#mission-home").style.display = ""; } }

  $$("#tabs .tab").forEach((t) => t.addEventListener("click", () => showView(t.dataset.view)));
  initMake(); initCompare(); initGuide(); renderMissionList();
  window.__vibe = { S, M, C, MISSIONS, PRESETS, showView, send, openMission, checkMission };
})();

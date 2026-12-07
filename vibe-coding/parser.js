/* =========================================================
 * 바이브코딩 놀이터 — 명령어 해석기 (parser.js)
 * ---------------------------------------------------------
 * 학생이 쓴 명령어(프롬프트)를 읽어서 '게임 설계도(spec)'를 만듦.
 * 실제 생성형 AI가 아니라 규칙으로 동작하는 '흉내 AI'임.
 *   - 학생이 AI를 직접 호출하지 않음(연령 약관 문제 없음)
 *   - 인터넷이 없어도 동작함
 *   - 같은 명령어에는 같은 해석 → 수업에서 "왜 이렇게 나왔는지" 설명 가능
 * 명령어에 없는 부분은 AI가 '추측'으로 채우며, 추측은 매번 달라질 수 있음.
 * ========================================================= */
(function () {
  "use strict";
  const L = window.LEX;

  // ── 사전 준비 ─────────────────────────────────────────
  const ENT = {};
  L.ENTITIES.forEach(([key, name, pic, type, words]) => {
    ENT[key] = { key, name, pic, type, words };
  });
  // 동음이의어용 특수 낱말(해석기 안에서 문맥을 보고 정함)
  const HOMONYMS = ["배", "눈", "밤", "말"];
  // 다른 낱말 속에 숨어 있어 잘못 알아듣기 쉬운 말 → 먼저 자리를 차지해 막음
  const BLOCKERS = ["아이템", "특별", "불가능", "불가", "공부", "공간", "공격", "성공", "별로", "차례", "차가", "차이", "눈치", "배우", "종이", "종류", "나오는 양", "떨어지는 양", "양을 늘", "양을 줄", "양이 많", "공작", "약속", "약간", "문제", "새로", "용도", "산책", "원래", "원하", "가시오", "점점", "벌써", "말고", "말해", "말하", "돈다", "책상", "불러", "불편", "하트비트", "배열", "곰곰"];

  const TERMS = [];
  L.ENTITIES.forEach(([key, , , , words]) => words.forEach((w) => TERMS.push({ w, kind: "ent", ref: key })));
  L.BACKGROUNDS.forEach(([key, , words]) => words.forEach((w) => TERMS.push({ w, kind: "bg", ref: key })));
  L.COLORS.forEach(([key, , , words]) => words.forEach((w) => TERMS.push({ w, kind: "color", ref: key })));
  HOMONYMS.forEach((w) => TERMS.push({ w, kind: "homo", ref: w }));
  const CAT = {};
  L.CATEGORIES.forEach(([key, name, type, words, members]) => { CAT[key] = { key, name, type, members }; words.forEach((w) => TERMS.push({ w, kind: "cat", ref: key })); });
  BLOCKERS.forEach((w) => TERMS.push({ w, kind: "block", ref: null }));
  TERMS.push({ w: "배경", kind: "bgword", ref: null });
  TERMS.push({ w: "주인공", kind: "heroword", ref: null });
  TERMS.sort((a, b) => b.w.length - a.w.length);

  const COLOR = {};
  L.COLORS.forEach(([key, name, hex]) => (COLOR[key] = { key, name, hex }));
  const BG = {};
  L.BACKGROUNDS.forEach(([key, name]) => (BG[key] = { key, name }));

  const PARTICLE_START = "가이을를은는도와과랑만에의로으들처까부마께";
  const isSpaceOrPunct = (ch) => !ch || /[\s.,!?~'"“”‘’()\[\]{}…·:;\-]/.test(ch);
  const ADJ_TAIL = "간란은는운얀큰색";

  // ── 숫자 읽기 ───────────────────────────────────────────
  const KNUM = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 석: 3, 네: 4, 넷: 4, 다섯: 5, 여섯: 6, 일곱: 7, 여덟: 8, 아홉: 9, 열: 10, 스무: 20, 스물: 20, 서른: 30, 마흔: 40, 쉰: 50, 예순: 60 };
  const SINO = { 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9 };
  const NUM_RE = "(\\d+|열\\s?(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)|스물\\s?(?:한|두|세|네|다섯)|하나|한|두|둘|세|셋|석|네|넷|다섯|여섯|일곱|여덟|아홉|열|스무|스물|서른|마흔|쉰|예순|[일이삼사오육칠팔구]?십\\s?[일이삼사오육칠팔구]?)";
  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).replace(/\s/g, "");
    if (/^\d+$/.test(s)) return parseInt(s, 10);
    if (KNUM[s] != null) return KNUM[s];
    let m = s.match(/^열(.+)$/);
    if (m && KNUM[m[1]] != null) return 10 + KNUM[m[1]];
    m = s.match(/^스물(.+)$/);
    if (m && KNUM[m[1]] != null) return 20 + KNUM[m[1]];
    m = s.match(/^([일이삼사오육칠팔구]?)십([일이삼사오육칠팔구]?)$/);
    if (m) return (m[1] ? SINO[m[1]] : 1) * 10 + (m[2] ? SINO[m[2]] : 0);
    if (SINO[s] != null) return SINO[s];
    return NaN;
  }

  // ── 도우미 ─────────────────────────────────────────────
  function findAll(text, word) {
    const out = [];
    let i = text.indexOf(word);
    while (i >= 0) { out.push(i); i = text.indexOf(word, i + 1); }
    return out;
  }
  function overlaps(claimed, s, e) {
    for (let i = s; i < e; i++) if (claimed[i]) return true;
    return false;
  }
  function claim(claimed, s, e, v) { for (let i = s; i < e; i++) claimed[i] = v || true; }
  function firstCue(windowText, list) {
    let best = -1, word = null;
    list.forEach((c) => {
      const i = windowText.indexOf(c);
      if (i >= 0 && (best < 0 || i < best)) { best = i; word = c; }
    });
    return best < 0 ? null : { i: best, word };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ── 1단계: 명령어 읽기 ─────────────────────────────────
  // 반환: 명령어에서 '확실히 알아들은 것'만 담은 결과(found) + 하이라이트(marks) + 경고
  function analyze(raw) {
    const text = String(raw || "").replace(/\r/g, "");
    const n = text.length;
    const claimed = new Array(n).fill(false);
    const marks = []; // {s,e,cat,tip}
    const warnings = [];
    const found = {};
    const tokens = [];
    const mark = (s, e, cat, tip) => marks.push({ s, e, cat, tip });

    // (0) 따옴표 속 글자(제목·문구)는 따로 떼어 둠
    const quotes = [];
    const qre = /['"“‘「]([^'"”’」\n]{1,30})['"”’」]/g;
    let qm;
    while ((qm = qre.exec(text))) {
      quotes.push({ s: qm.index, e: qm.index + qm[0].length, inner: qm[1].trim() });
      claim(claimed, qm.index, qm.index + qm[0].length, "quote");
    }

    // (1) 규칙(숫자) 먼저 읽기 — '하트 3개'의 하트를 물건으로 착각하지 않도록
    const numUsed = new Array(n).fill(false);
    const takeRe = (re, fn) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        if (overlaps(numUsed, m.index, m.index + m[0].length)) continue;
        if (overlaps(claimed, m.index, m.index + m[0].length) && claimed.slice(m.index, m.index + m[0].length).includes("quote")) continue;
        const ok = fn(m);
        if (ok !== false) {
          claim(numUsed, m.index, m.index + m[0].length);
          claim(claimed, m.index, m.index + m[0].length, "rule");
        }
      }
    };
    // 카드 짝 수
    takeRe(new RegExp(NUM_RE + "\\s*(쌍|짝)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 2 && v <= 8)) return false;
      found.pairs = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `카드 ${v}쌍`);
    });
    takeRe(new RegExp("카드\\s*(?:를|가|는)?\\s*" + NUM_RE + "\\s*장", "g"), (m) => {
      const v = Math.round(parseNum(m[1]) / 2); if (!(v >= 2 && v <= 8)) return false;
      found.pairs = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `카드 ${v * 2}장(${v}쌍)`);
    });
    takeRe(new RegExp(NUM_RE + "\\s*번\\s*(?:까지)?\\s*(?:틀리|틀려|실수)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `기회 ${v}번`);
    });
    // 미로 크기
    takeRe(/(아주\s*|엄청\s*)?(큰|커다란|넓은|복잡한|어려운|거대한)\s*미로/g, (m) => {
      found.mazeSize = { value: "L", word: m[0] }; mark(m.index, m.index + m[0].length - 2, "style", "큰 미로");
    });
    takeRe(/(작은|쉬운|간단한|좁은|조그만)\s*미로/g, (m) => {
      found.mazeSize = { value: "S", word: m[0] }; mark(m.index, m.index + m[0].length - 2, "style", "작은 미로");
    });
    // 목숨
    takeRe(new RegExp("(목숨|생명|하트|라이프|기회|체력|실수)\\s*(?:은|는|이|가|을|를|도)?\\s*" + NUM_RE + "\\s*(개|번|칸|번의)?", "g"), (m) => {
      const v = parseNum(m[2]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `목숨 ${v}개`);
    });
    takeRe(new RegExp(NUM_RE + "\\s*(?:개의|개|번의)\\s*(목숨|생명|기회|하트)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `목숨 ${v}개`);
    });
    takeRe(/(한\s?번만|한\s?번이라도|한\s?번\s?만이라도)\s*(부딪|맞|닿)/g, (m) => {
      found.lives = { value: 1, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", "한 번 닿으면 끝(목숨 1개)");
    });
    takeRe(new RegExp(NUM_RE + "\\s*번\\s*(?:을|이)?\\s*(?:부딪|맞으|맞으면|닿으|닿으면|맞|닿)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 20)) return false;
      found.lives = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `목숨 ${v}개`);
    });
    takeRe(/(목숨|생명)\s*(은|는)?\s*(없이|없게|무한)/g, (m) => {
      found.lives = { value: 0, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", "목숨 없음");
    });
    // 시간
    takeRe(new RegExp(NUM_RE + "\\s*(분)\\s*(?:" + NUM_RE + "\\s*초)?(?!\\s*(?:마다|에\\s?한))", "g"), (m) => {
      const v = parseNum(m[1]) * 60 + (m[3] ? parseNum(m[3]) : 0);
      if (!(v >= 5 && v <= 600)) return false;
      found.timeLimit = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `제한 시간 ${v}초`);
    });
    takeRe(new RegExp(NUM_RE + "\\s*초(?!\\s*(?:마다|에\\s?한|에\\s?하나))", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 5 && v <= 600)) return false;
      found.timeLimit = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `제한 시간 ${v}초`);
    });
    takeRe(/(시간\s?제한|제한\s?시간)\s*(은|는|이|가)?\s*(없이|없게|없는|없어)|무제한/g, (m) => {
      found.timeLimit = { value: 0, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", "시간 제한 없음");
    });
    // 목표 점수
    takeRe(/목표\s*(?:점수)?\s*(?:는|은|를|을)?\s*(\d+)\s*(점|개)?/g, (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 500)) return false;
      found.goal = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `목표 ${v}점`);
    });
    // 목표 점수 (2)
    takeRe(new RegExp(NUM_RE + "\\s*(점|개|번)\\s*(?:을|를|이|가|만|을\\s?다|를\\s?다|모두|이상|넘게)?\\s*(?:이상)?\\s*(모으|모아|모이|되|넘|채우|받|먹|맞히|맞추|맞춰|터트|터뜨|누르|눌러|잡|얻|쏘|뛰어넘|피하|피해|달성|찾|줍|주우|주워)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 500)) return false;
      found.goal = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `목표 ${v}점`);
    });
    takeRe(new RegExp(NUM_RE + "\\s*(마리|명)\\s*(?:을|를|이|가|만|모두|이상)?\\s*(모으|모아|잡|맞히|맞추|터트|터뜨|찾|구하|구출)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 500)) return false;
      found.goal = { value: v, word: m[0] }; mark(m.index, m.index + m[0].length, "rule", `목표 ${v}점`);
    });
    // 술래(적) 수
    takeRe(new RegExp(NUM_RE + "\\s*(마리|명)", "g"), (m) => {
      const v = parseNum(m[1]); if (!(v >= 1 && v <= 8)) return false;
      found.enemyCount = { value: v, word: m[0], at: m.index }; mark(m.index, m.index + m[0].length, "rule", `${v}마리`);
    });

    // (2) 낱말 찾기(가장 긴 낱말부터 자리를 차지함)
    TERMS.forEach((t) => {
      findAll(text, t.w).forEach((s) => {
        const e = s + t.w.length;
        if (overlaps(claimed, s, e)) return;
        if (t.w.length === 1 || t.kind === "homo") {
          const prev = text[s - 1], next = text[e];
          const prevOk = s === 0 || isSpaceOrPunct(prev) || ADJ_TAIL.includes(prev);
          const nextOk = e >= n || isSpaceOrPunct(next) || PARTICLE_START.includes(next);
          if (!prevOk || !nextOk) return;
          // '두 배', '세 개'처럼 앞에 숫자가 오면 낱말이 아님
          const before = text.slice(Math.max(0, s - 4), s);
          if (/(\d|한|두|세|네|다섯|열)\s$/.test(before) && t.kind !== "color") return;
        }
        claim(claimed, s, e, t.kind);
        tokens.push({ s, e, w: t.w, kind: t.kind, ref: t.ref });
      });
    });
    tokens.sort((a, b) => a.s - b.s);

    // (3) 동음이의어 풀기
    const after = (tk, len) => text.slice(tk.e, Math.min(n, tk.e + (len || 10)));
    const beforeT = (tk, len) => text.slice(Math.max(0, tk.s - (len || 8)), tk.s);
    tokens.forEach((tk) => {
      if (tk.kind !== "homo") return;
      const a = after(tk, 10), b = beforeT(tk, 8);
      if (tk.w === "배") {
        if (/^\s*(를|을)?\s*타/.test(a) || /^\s*(가|는)\s*(떠|바다|항해|물)/.test(a) || /(바다|항구|돛|큰)\s*$/.test(b)) {
          tk.kind = "ent"; tk.ref = "boat"; tk.homo = "boat";
        } else {
          tk.kind = "ent"; tk.ref = "pear"; tk.homo = "pear";
          warnings.push({ type: "homonym", word: "배", text: "‘배’를 먹는 과일 🍐로 알아들었어요. 타는 배 ⛵를 말한 거라면 ‘배를 타고’ 또는 ‘보트’처럼 써 보세요." });
        }
      } else if (tk.w === "눈") {
        if (/^\s*(이|가)?\s*(펑펑\s*)?(내리|오는|와|오고|쌓|내려|온)/.test(a) || /^\s*(내리는|오는)/.test(a)) {
          tk.kind = "bg"; tk.ref = "snow"; tk.homo = "snow";
        } else {
          tk.kind = "ent"; tk.ref = "snowflake"; tk.homo = "snowflake";
          warnings.push({ type: "homonym", word: "눈", text: "‘눈’을 하늘에서 내리는 눈 ❄️으로 알아들었어요. 얼굴의 눈 👀이라면 AI가 헷갈릴 수 있으니 다른 말로 바꿔 보세요." });
        }
      } else if (tk.w === "밤") {
        if (/^\s*(을|를)/.test(a) || /^\s*(이|가)\s*(떨어|나무|열)/.test(a) || /^\s*(줍|주워|모으)/.test(a)) {
          tk.kind = "ent"; tk.ref = "chestnut"; tk.homo = "chestnut";
          warnings.push({ type: "homonym", word: "밤", text: "‘밤’을 먹는 열매 🌰로 알아들었어요. 깜깜한 밤 🌙을 말한 거라면 ‘밤하늘 배경’처럼 써 보세요." });
        } else {
          tk.kind = "bg"; tk.ref = "night"; tk.homo = "night";
          if (!/^\s*(에|의|하늘|배경|이\s*되|이\s*된|이야|처럼)/.test(a) && !/(깜깜한|어두운|캄캄한)\s*$/.test(b)) {
            warnings.push({ type: "homonym", word: "밤", text: "‘밤’을 깜깜한 밤 🌙(배경)으로 알아들었어요. 먹는 밤 🌰이라면 ‘알밤’이라고 써 보세요." });
          }
        }
      } else if (tk.w === "말") {
        if (/^\s*(을|를)\s*타/.test(a) || /^\s*(이|가)\s*(달리|뛰|히힝|점프)/.test(a)) {
          tk.kind = "ent"; tk.ref = "horse"; tk.homo = "horse";
        } else {
          tk.kind = "skip";
        }
      }
    });

    // (4) 색깔 → 바로 뒤 낱말에 붙이기
    tokens.forEach((tk, i) => {
      if (tk.kind !== "color") return;
      mark(tk.s, tk.e, "style", COLOR[tk.ref].name);
      const nx = tokens[i + 1];
      const gap = nx ? text.slice(tk.e, nx.s) : "";
      if (nx && gap.length <= 4 && /^(\s|색|의|색의|빛|빛의)*$/.test(gap)) {
        if (nx.kind === "ent") nx.color = tk.ref;
        else if (nx.kind === "bg" || nx.kind === "bgword") { found.bgColor = { value: tk.ref, word: text.slice(tk.s, nx.e) }; }
        else if (nx.kind === "heroword") nx.color = tk.ref;
        return;
      }
      // '배경은 파란색' 처럼 색이 뒤에 오는 경우
      const pv = tokens[i - 1];
      if (pv && (pv.kind === "bgword") && tk.s - pv.e <= 8) {
        found.bgColor = { value: tk.ref, word: text.slice(pv.s, tk.e) };
        return;
      }
      if (pv && pv.kind === "ent" && tk.s - pv.e <= 4 && /^(은|는|이|가)?\s*$/.test(text.slice(pv.e, tk.s))) {
        if (!pv.color) pv.color = tk.ref;
      }
    });

    // (5) 배경
    tokens.forEach((tk) => {
      if (tk.kind === "bg") {
        found.bg = { value: tk.ref, word: tk.w };
        mark(tk.s, tk.e, "style", "배경: " + BG[tk.ref].name);
      }
      if (tk.kind === "bgword") mark(tk.s, tk.e, "style", "배경");
      if (tk.kind === "heroword") mark(tk.s, tk.e, "hero", "주인공");
    });

    // (6) 캐릭터·물건마다 역할 정하기 (명사 뒤에 오는 말을 봄)
    const ents = tokens.filter((t) => t.kind === "ent");
    const isClauseEnd = (ch) => /[.!?\n]/.test(ch);
    ents.forEach((tk, i) => {
      const nx = ents[i + 1];
      let end = nx ? nx.s : n;
      // 문장 끝까지만 봄
      for (let j = tk.e; j < end; j++) if (isClauseEnd(text[j])) { end = j; break; }
      let win = text.slice(tk.e, Math.min(end, tk.e + 24));
      // 사이에 색깔 낱말이 끼면 그 앞까지만
      tk.win = win;
      tk.connector = /^\s*(와|과|랑|이랑|하고|,|및|또는|이나|나|그리고|도|)\s*,?\s*$/.test(win) && !!nx && !isClauseEnd(text[tk.e] || "");
      const pre = text.slice(Math.max(0, tk.s - 6), tk.s);
      tk.particle = (win.match(/^(이|가|은|는|을|를|도|와|과|랑)/) || [""])[0];
      // '짝 맞추기'의 '맞추'를 '쏘아 맞추기'로 착각하지 않도록 지움
      const winC = win.replace(/짝\s?맞추기|짝\s?맞추는|짝\s?찾기|짝\s?맞춰/g, (m) => " ".repeat(m.length));
      const cues = [
        ["remove", firstCue(winC, L.REMOVE_CUES)],
        ["target", firstCue(winC, L.TARGET_CUES)],
        ["bad", firstCue(winC, L.BAD_CUES)],
        ["good", firstCue(winC, L.GOOD_CUES)],
        ["ride", /^\s*(을|를)\s*타/.test(win) ? { i: 0, word: "타" } : null],
      ].filter((c) => c[1]);
      cues.sort((a, b) => a[1].i - b[1].i);
      tk.cue = cues.length ? cues[0][0] : null;
      tk.cueWord = cues.length ? cues[0][1].word : null;
      // "로봇이 출구를 찾아"처럼 '○○이/가 □□을/를 ~' 이면 ○○은 하는 쪽(주어)임
      if (/^(이|가)$/.test(tk.particle) && ["good", "target"].includes(tk.cue) && /(을|를)(\s|$)/.test(winC.slice(0, cues[0][1].i))) { tk.cue = null; tk.cueWord = null; }
      if (tk.cue !== "remove" && /(안\s?돼|안\s?되|면\s?안|지\s?마|말아야|금지)/.test(win)) { tk.cue = "bad"; tk.cueWord = "안 돼"; }
      if (L.BAD_PREFIX.some((p) => pre.includes(p))) { tk.cue = "bad"; tk.cueWord = L.BAD_PREFIX.find((p) => pre.includes(p)); }
      // "주인공은 고양이" / "고양이가 주인공"
      const heroBefore = /주인공\s*(은|는|이|을|를)?\s*(\S{0,4}\s)?$/.test(text.slice(Math.max(0, tk.s - 10), tk.s));
      const heroAfter = /^\s*(가|이|는|은)?\s*주인공/.test(win) || /^\s*(가|이)\s*(되어|돼서|되는|돼)/.test(win);
      tk.heroWord = heroBefore || heroAfter;
      tk.subject = /^(이|가|은|는)/.test(tk.particle);
    });
    // 나열(사과, 바나나를 받는)은 뒤 낱말의 역할을 이어받음
    for (let i = ents.length - 2; i >= 0; i--) {
      const tk = ents[i], nx = ents[i + 1];
      if (!tk.cue && tk.connector && nx.cue && nx.cue !== "ride") { tk.cue = nx.cue; tk.cueWord = nx.cueWord; }
    }

    // 역할 결정
    let player = null;
    const goods = [], bads = [], removed = [];
    const push = (arr, tk) => {
      const e = { key: tk.ref, color: tk.color || null, word: tk.w };
      if (!arr.some((x) => x.key === e.key && x.color === e.color)) arr.push(e);
    };
    // 주인공 먼저
    let playerHow = null;
    const pickPlayer = (tk, how) => { player = { key: tk.ref, color: tk.color || null, word: tk.w }; tk.role = "player"; playerHow = playerHow || how; };
    ents.forEach((tk) => { if (!player && tk.heroWord && tk.cue !== "remove") pickPlayer(tk, "hero"); });
    ents.forEach((tk) => { if (!player && tk.cue === "ride") pickPlayer(tk, "ride"); });
    ents.forEach((tk) => {
      if (player || tk.role) return;
      const t = ENT[tk.ref].type;
      if ((t === "char" || t === "shape") && tk.subject && !["bad", "target", "remove", "good"].includes(tk.cue)) {
        if (t === "char" && L.VILLAINS.includes(tk.ref) && /쫓|따라/.test(tk.win)) return;
        if (ents.some((o) => o !== tk && o.ref === tk.ref && ["good", "bad", "target"].includes(o.cue))) return;
        pickPlayer(tk, "subject");
      }
    });
    ents.forEach((tk) => {
      if (player || tk.role) return;
      if (ENT[tk.ref].type === "char" && !tk.cue && !L.VILLAINS.includes(tk.ref) && !ents.some((o) => o.ref === tk.ref && o.cue)) pickPlayer(tk, "fallback");
    });
    // 같은 낱말이 여러 번 나오면 처음 분명하게 정해진 역할을 따름
    const roleOf = {};
    ents.forEach((tk) => { if (!roleOf[tk.ref] && tk.cue && tk.cue !== "ride") roleOf[tk.ref] = tk.cue === "target" ? "bad" : tk.cue; });
    ents.forEach((tk) => { if (!tk.cue && !tk.role && roleOf[tk.ref]) tk.cue = roleOf[tk.ref]; });
    // 나머지 (주인공과 같은 낱말이 또 나오면 주인공으로 봄)
    ents.forEach((tk) => {
      if (player && !tk.role && tk.ref === player.key && tk.cue !== "remove" && tk.cue !== "bad" && tk.cue !== "target") tk.role = "player";
      if (tk.role === "player") return;
      const t = ENT[tk.ref].type;
      let role;
      if (tk.cue === "remove") role = "remove";
      else if (tk.cue === "bad" || tk.cue === "target") role = "bad";
      else if (tk.cue === "good") role = "good";
      else if (t === "hazard") role = "bad";
      else if (t === "char") role = L.VILLAINS.includes(tk.ref) ? "bad" : "good";
      else role = "good";
      tk.role = role;
      if (role === "remove") removed.push({ key: tk.ref, color: tk.color || null, word: tk.w });
      else push(role === "bad" ? bads : goods, tk);
    });
    ents.forEach((tk) => {
      const e = ENT[tk.ref];
      const tip = tk.role === "player" ? `주인공 ${pic(e)}` : tk.role === "bad" ? `나쁜 것 ${pic(e)}` : tk.role === "remove" ? `빼기 ${pic(e)}` : `좋은 것 ${pic(e)}`;
      mark(tk.s, tk.e, tk.role === "player" ? "hero" : tk.role === "bad" ? "bad" : tk.role === "remove" ? "remove" : "thing", tip);
    });
    // 묶음 낱말(과일·동물…) 역할
    tokens.filter((t) => t.kind === "cat").forEach((tk) => {
      const nxt = tokens.find((t) => t.s >= tk.e && (t.kind === "ent" || t.kind === "cat"));
      let end = nxt ? nxt.s : n;
      for (let j = tk.e; j < end; j++) if (isClauseEnd(text[j])) { end = j; break; }
      const win = text.slice(tk.e, Math.min(end, tk.e + 24)).replace(/짝\s?맞추기|짝\s?찾기|짝맞추기/g, (m) => " ".repeat(m.length));
      const c = CAT[tk.ref];
      const cs = [["remove", firstCue(win, L.REMOVE_CUES)], ["bad", firstCue(win, L.TARGET_CUES)], ["bad", firstCue(win, L.BAD_CUES)], ["good", firstCue(win, L.GOOD_CUES)]].filter((x) => x[1]).sort((a, b) => a[1].i - b[1].i);
      let role = cs.length ? cs[0][0] : null;
      const subj = /^\s*(이|가|들이)/.test(win);
      if (subj && role === "good" && /(을|를)(\s|$)/.test(win.slice(0, cs[0][1].i))) role = null;
      if (!role) role = c.type === "char" && subj && !player ? "player" : "good";
      if (role === "remove") return;
      const key = role === "player" ? "catPlayer" : role === "bad" ? "catBads" : "catGoods";
      found[key] = found[key] || [];
      if (!found[key].includes(tk.ref)) found[key].push(tk.ref);
      mark(tk.s, tk.e, role === "player" ? "hero" : role === "bad" ? "bad" : "thing", `${c.name} 중 하나(무엇인지는 AI가 고름)`);
    });
    if (player) { player.how = playerHow; found.player = player; }
    if (goods.length) found.goods = goods;
    if (bads.length) found.bads = bads;
    if (removed.length) found.removed = removed;
    if (/(나쁜\s?것|피할\s?것|장애물|방해물)\s*(은|는|이|가)?\s*(없이|없게|빼|없어)/.test(text)) found.noBads = true;

    // (7) 장르 점수 매기기
    const gScore = {}, gWords = {};
    Object.keys(L.GENRES).forEach((g) => { gScore[g] = 0; gWords[g] = []; });
    const cueList = [];
    Object.keys(L.GENRE_CUES).forEach((g) => L.GENRE_CUES[g].forEach(([w, sc]) => cueList.push({ g, w, sc })));
    cueList.sort((a, b) => b.w.length - a.w.length);
    const gClaim = new Array(n).fill(false);
    cueList.forEach((c) => {
      findAll(text, c.w).forEach((s) => {
        const e = s + c.w.length;
        if (overlaps(gClaim, s, e)) return;
        const cl = claimed.slice(s, e);
        if (cl.includes("quote") || cl.includes("ent") || cl.includes("bg")) return;
        claim(gClaim, s, e);
        gScore[c.g] += c.sc; gWords[c.g].push(c.w);
        mark(s, e, "genre", L.GENRES[c.g].name);
      });
    });
    const fall = L.FALL_CUES.filter((w) => findAll(text, w).some((s) => !overlaps(claimed, s, s + w.length)));
    fall.forEach((w) => findAll(text, w).forEach((s) => { if (!overlaps(claimed, s, s + w.length)) mark(s, s + w.length, "genre", "떨어지는 방향"); }));
    const strongCollect = /돌아다니|돌아다녀|쫓아|술래|수집 게임|모으기 게임|따라오|따라와/.test(text) || (!!found.enemyCount && bads.some((b) => ENT[b.key].type === "char"));
    if (fall.length && gScore.collect > 0 && !strongCollect) { gScore.catch += gScore.collect; gScore.collect = 0; }
    if (fall.length && !gScore.catch && !gScore.dodge && !gScore.shooter && !gScore.whack && !gScore.runner) {
      if (goods.length || !bads.length) gScore.catch += 2; else gScore.dodge += 2;
    }
    if (gScore.catch > 0 && gScore.dodge > 0) gScore.catch += 1;
    if (gScore.collect > 0 && gScore.dodge > 0 && strongCollect) gScore.collect += 2;
    if (gScore.runner > 0 && gScore.dodge > 0) gScore.runner += 1;
    if (gScore.whack > 0 && gScore.collect > 0 && !strongCollect) gScore.whack += 1;
    if (gScore.maze > 0) { gScore.maze += gScore.collect; gScore.collect = 0; }
    if (gScore.memory > 0 && gScore.whack > 0) gScore.memory += 1;
    if (gScore.fly > 0 && gScore.dodge > 0) gScore.fly += 1;
    const order = ["memory", "maze", "whack", "shooter", "fly", "runner", "catch", "dodge", "collect"];
    let best = null;
    order.forEach((g) => { if (gScore[g] >= 2 && (!best || gScore[g] > gScore[best])) best = g; });
    if (best) found.genre = { value: best, word: gWords[best].join(", ") || fall.join(", "), explicit: /게임|잡기/.test(gWords[best].join(" ")) };

    // (8) 속도·양·변화
    const take2 = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(text))) { if (overlaps(claimed, m.index, m.index + m[0].length) && claimed.slice(m.index, m.index + m[0].length).includes("quote")) continue; fn(m); } };
    take2(/(점점|갈수록|시간이\s?지날수록|점점\s?더|단계마다)\s*(더\s*)?(빨라|빠르|어려워|어렵|빠른)/g, (m) => { found.accel = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "점점 빨라짐"); claim(claimed, m.index, m.index + m[0].length, "rule"); });
    take2(/(점점|갈수록|시간이\s?지날수록)\s*(더\s*)?(많아|늘어|많이)/g, (m) => { found.more = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "점점 많아짐"); claim(claimed, m.index, m.index + m[0].length, "rule"); });
    let speedSet = false;
    take2(/속도\s*(?:는|를|은)?\s*(\d)/g, (m) => { found.speed = { value: clamp(+m[1], 1, 5), word: m[0] }; speedSet = true; mark(m.index, m.index + m[0].length, "style", "속도 " + m[1]); });
    const speedRules = [
      [/더\s*(빠르|빠른|빨리|빨라)/g, { rel: +1 }, "조금 더 빠르게"],
      [/더\s*(느리|느린|느릿|천천히)/g, { rel: -1 }, "조금 더 느리게"],
      [/(아주|엄청|매우|정말|완전|진짜|무척|너무|초|겁나|번개처럼)\s*(빠르|빠른|빨리|빨라)/g, { value: 5 }, "아주 빠르게(5)"],
      [/(아주|엄청|매우|정말|완전|진짜|무척|너무)\s*(느리|느린|느릿|천천히)/g, { value: 1 }, "아주 느리게(1)"],
      [/(빠르게|빠른|빨리|빠르)/g, { value: 4 }, "빠르게(4)"],
      [/(느리게|느린|느릿|천천히|느리)/g, { value: 2 }, "느리게(2)"],
      [/(보통\s?속도|중간\s?속도|속도는\s?보통)/g, { value: 3 }, "보통 속도(3)"],
      [/빨라지/g, { rel: +1, soft: true }, "빨라지게"],
    ];
    const spClaim = new Array(n).fill(false);
    speedRules.forEach(([re, v, tip]) => {
      take2(re, (m) => {
        if (speedSet && !v.rel) return;
        if (overlaps(spClaim, m.index, m.index + m[0].length)) return;
        const cl = claimed.slice(m.index, m.index + m[0].length);
        if (cl.includes("rule")) return;
        claim(spClaim, m.index, m.index + m[0].length);
        if (found.speed && !found.speed.soft) return;
        found.speed = Object.assign({ word: m[0] }, v);
        mark(m.index, m.index + m[0].length, "style", tip);
      });
    });
    take2(/(엄청|아주|정말|매우)\s*많이|우르르|잔뜩|가득|비처럼|폭포처럼/g, (m) => { if (!found.density) { found.density = { value: 5, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "아주 많이"); } });
    take2(/더\s*많이|더\s*자주/g, (m) => { found.density = { rel: +1, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "더 많이"); });
    take2(/더\s*적게|덜\s*나오|덜\s*떨어/g, (m) => { found.density = { rel: -1, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "더 적게"); });
    take2(/조금씩|가끔|드문드문|적게|띄엄띄엄/g, (m) => { if (!found.density) { found.density = { value: 2, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "조금씩"); } });
    take2(/많이\s*(떨어|나오|나타|내려|생기)/g, (m) => { if (!found.density) { found.density = { value: 4, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "많이"); } });

    // (9) 크기
    const sizeWords = [
      [/더\s*크게|더\s*큰/g, "up"], [/더\s*작게|더\s*작은/g, "down"],
      [/(아주|엄청|매우)\s*(큰|크게)|거대한|커다란|대왕|큰|크게/g, "L"],
      [/(아주|엄청|매우)\s*(작은|작게)|조그만|조그마한|작은|작게|미니/g, "S"],
    ];
    const szClaim = new Array(n).fill(false);
    sizeWords.forEach(([re, v]) => {
      take2(re, (m) => {
        if (overlaps(szClaim, m.index, m.index + m[0].length)) return;
        if (overlaps(claimed, m.index, m.index + m[0].length)) return;
        claim(szClaim, m.index, m.index + m[0].length);
        // 누구의 크기인가? 뒤 6자 안의 낱말 → 없으면 앞 10자 안의 낱말 → 없으면 주인공
        const nxt = ents.find((t) => t.s >= m.index + m[0].length && t.s - (m.index + m[0].length) <= 6);
        const prv = [...ents].reverse().find((t) => t.e <= m.index && m.index - t.e <= 10);
        const who = nxt || prv;
        const target = who && who.role !== "player" && who.role ? "item" : "player";
        const key = target === "player" ? "playerSize" : "itemSize";
        found[key] = v === "up" || v === "down" ? { rel: v === "up" ? 1 : -1, word: m[0] } : { value: v, word: m[0] };
        mark(m.index, m.index + m[0].length, "style", (target === "player" ? "주인공 크기 " : "물건 크기 ") + (v === "L" ? "크게" : v === "S" ? "작게" : v === "up" ? "+1" : "-1"));
      });
    });

    // (10) 조작 방법
    const keysRe = /방향키|화살표|키보드|wasd|WASD|스페이스바|스페이스/g, ptrRe = /마우스|터치로|터치해서|손가락|드래그|끌어서|끌면|손으로|화면을\s?눌러|화면을\s?끌/g;
    let usesKeys = false, usesPtr = false;
    take2(keysRe, (m) => { usesKeys = true; mark(m.index, m.index + m[0].length, "control", "키보드로 조작"); });
    take2(ptrRe, (m) => { usesPtr = true; mark(m.index, m.index + m[0].length, "control", "터치·마우스로 조작"); });
    if (usesKeys || usesPtr) found.control = { value: usesKeys && usesPtr ? "both" : usesKeys ? "keys" : "pointer", word: "" };

    // (11) 소리·효과
    take2(/(소리|효과음|음악|사운드)\s*(는|은|를|을)?\s*(없이|없게|끄|빼|말고|안\s?나)|조용히|조용한/g, (m) => { found.sound = { value: false, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "소리 끄기"); claim(claimed, m.index, m.index + m[0].length, "rule"); });
    take2(/효과음|소리|음악|사운드|뿅뿅|띠링/g, (m) => { if (overlaps(claimed, m.index, m.index + m[0].length)) return; if (!found.sound) { found.sound = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "효과음 켜기"); } });
    take2(/(효과|반짝)\s*(는|은)?\s*(없이|빼|끄)/g, (m) => { found.effect = { value: false, word: m[0] }; claim(claimed, m.index, m.index + m[0].length, "rule"); });
    take2(/반짝|폭죽|불꽃놀이|파티클|빛나|이펙트|효과(?!음)/g, (m) => { if (overlaps(claimed, m.index, m.index + m[0].length)) return; if (!found.effect) { found.effect = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "반짝 효과"); } });
    take2(/흔들|진동|덜컹/g, (m) => { found.shake = { value: true, word: m[0] }; mark(m.index, m.index + m[0].length, "style", "화면 흔들림"); });

    // (12) 제목·문구
    quotes.forEach((q) => {
      const b = text.slice(Math.max(0, q.s - 16), q.s);
      const a = text.slice(q.e, q.e + 14);
      let kind = null;
      if (/(제목|이름)\s*(은|는|을|를|이|가)?\s*$/.test(b) || /^\s*(이라는|라는)\s*(제목|이름)/.test(a)) kind = "title";
      else if (/(이기면|이겼을\s?때|성공하면|클리어하면|승리하면|다\s?모으면|끝까지\s?버티면|통과하면)/.test(b)) kind = "winText";
      else if (/(지면|졌을\s?때|실패하면|게임\s?오버|죽으면|끝나면|부딪히면|목숨이\s?다)/.test(b)) kind = "loseText";
      else if (!found.title && /^\s*(이라는|라는|이란|란)\s*(게임|제목)/.test(a)) kind = "title";
      if (kind && !found[kind]) { found[kind] = { value: q.inner.slice(0, 20), word: q.inner }; mark(q.s, q.e, "style", kind === "title" ? "제목" : kind === "winText" ? "이겼을 때 문구" : "졌을 때 문구"); }
    });
    if (!found.title) {
      const tm = text.match(/(?:제목|게임\s?이름)\s*(?:은|는|을|를)\s*([^\s,.!'"“”‘’]{1,14}(?:\s[^\s,.!'"“”‘’]{1,10})?)\s*(?:으로|로|이라고|라고|이야|야|입니다|예요|이에요)/);
      if (tm) { found.title = { value: tm[1], word: tm[1] }; mark(tm.index, tm.index + tm[0].length, "style", "제목"); }
    }

    // (13) 모호한 말
    L.VAGUE.forEach(([w, tip]) => {
      findAll(text, w).forEach((s) => {
        if (overlaps(claimed, s, s + w.length) && claimed.slice(s, s + w.length).includes("quote")) return;
        if (w === "많이" && (found.density || found.more)) return;
        mark(s, s + w.length, "vague", "모호한 말");
        if (!warnings.some((x) => x.type === "vague" && x.word === w)) warnings.push({ type: "vague", word: w, text: tip });
      });
    });

    // (14) AI가 모르는 말 찾기 (조사 '을/를/이/가'가 붙은 낱말 중 사전에 없는 것)
    const ure = /([가-힣]{2,6})(을|를|이|가)(?=[\s,.!?]|$)/g;
    let um;
    const markedAt = (s, e) => marks.some((m) => m.s < e && m.e > s);
    while ((um = ure.exec(text))) {
      const stem = um[1], s = um.index, e = s + stem.length;
      if (overlaps(claimed, s, e) || markedAt(s, e)) continue;
      if (L.COMMON_WORDS.includes(stem)) continue;
      if (/(기|음|것|거|함|게|지|히|리|이|니|면|서|고|며|도|만|에|던|까|데|요|죠|네|군|때|등|들)$/.test(stem)) continue;
      if (/^(그|이|저|어떤|무슨|모든|다른)/.test(stem) && stem.length <= 3) continue;
      if (!warnings.some((x) => x.type === "unknown" && x.word === stem)) {
        warnings.push({ type: "unknown", word: stem, text: `‘${stem}’은(는) 아직 AI 사전에 없는 말이에요. AI는 배운 말만 알아들어요. 📘 명령어 비법의 ‘AI 사전’에서 비슷한 말을 찾아 바꿔 보세요.` });
        mark(s, e, "unknown", "AI가 모르는 말");
      }
    }

    marks.sort((a, b) => a.s - b.s || b.e - a.e);
    return { text, found, marks, warnings, tokens };
  }

  // ── 2단계: 설계도(spec) 만들기 ─────────────────────────
  const PLAYER_POOL = ["cat", "dog", "squirrel", "rabbit", "penguin", "robot", "rocket", "dino", "frog", "bear", "unicorn", "kid", "chick", "panda"];
  const GOOD_POOL = ["apple", "star", "fish", "acorn", "coin", "gem", "candy", "strawberry", "heart", "carrot", "cookie", "flower", "donut", "banana"];
  const BAD_POOL = ["bomb", "meteor", "rock", "poop", "fire", "lightning", "bee", "cactus", "virus", "skull"];
  const ENEMY_POOL = ["ghost", "fox", "zombie", "monster", "bee", "alien", "spider"];
  const BG_POOL = ["sky", "space", "beach", "underwater", "forest", "night", "desert", "snow", "city", "school", "field", "candyland", "rainbow", "cave"];
  const GOOD_AFFINITY = { cat: "fish", dog: "bone", squirrel: "acorn", rabbit: "carrot", penguin: "fish", monkey: "banana", bear: "honey", mouse: "cheese", rocket: "star", dino: "meat", pig: "apple", panda: "leaf", chick: "corn", hamster: "peanut", frog: "drop", whale: "fish", unicorn: "star", robot: "coin", kid: "candy", lion: "meat", tiger: "meat", owl: "star" };
  const BG_AFFINITY = { penguin: "snow", rocket: "space", alien: "space", fish: "underwater", shark: "underwater", octopus: "underwater", whale: "underwater", dolphin: "underwater", dino: "desert", cactus: "desert", squirrel: "forest", acorn: "forest", ghost: "night", owl: "night", snowman: "snow", star: "night", meteor: "space", robot: "city", car: "city", bus: "city", kid: "school", pencil: "school", book: "school", boat: "beach", ship: "beach", candy: "candyland", unicorn: "rainbow", bat: "cave", monkey: "forest", frog: "field", rabbit: "field", carrot: "field", plane: "sky", heli: "sky", balloon: "sky", bee: "field", flower: "field" };
  const RUNNER_BADS = ["cactus", "rock", "block", "fire", "poop"];

  const DEFAULTS = { pairs: 6, mazeSize: "M", bgColor: null, density: 3, accel: false, more: false, control: "both", playerSize: "M", itemSize: "M", sound: false, effect: false, shake: false, winText: "🎉 성공!", loseText: "💥 게임 끝!", enemyCount: 2 };

  function pick(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
  function entObj(key, color) { const e = ENT[key]; return { key, name: e.name, pic: e.pic, type: e.type, color: color || null }; }
  function pic(e) { if (!e) return ""; return e.pic && e.pic.startsWith("shape:") ? shapeIcon(e.pic.slice(6)) : e.pic; }
  function shapeIcon(s) { return { circle: "⚪", square: "⬜", triangle: "🔺", star: "✴️", coin: "🟡", rock: "🪨", block: "🟫" }[s] || "⬜"; }
  function entLabel(e) {
    if (!e) return "";
    const c = e.color && COLOR[e.color] ? COLOR[e.color].name.replace("색", "") + " " : "";
    return `${pic(e)} ${c}${ENT[e.key] ? ENT[e.key].name : e.name}`;
  }
  const cloneSpec = (s) => JSON.parse(JSON.stringify(s));

  /**
   * analysis: analyze() 결과
   * base: 고치기 모드일 때 바로 전 설계도 (없으면 새로 만들기)
   * rng: 추측에 쓰는 난수(기본 Math.random) — 추측은 매번 달라질 수 있음
   * 반환: { spec, changed:[필드], guessed:[{field, label, why}], notes:[문장] }
   */
  function buildSpec(analysis, base, rng) {
    rng = rng || Math.random;
    const f = analysis.found;
    const edit = !!base;
    const spec = edit ? cloneSpec(base) : { src: {} };
    const src = spec.src;
    const changed = [], notes = [];
    let guessed = [];
    const set = (k, v) => { spec[k] = v; src[k] = "prompt"; changed.push(k); };

    // 장르
    if (f.genre && (!edit || f.genre.explicit || !spec.genre)) set("genre", f.genre.value);
    else if (f.genre && edit && f.genre.value !== spec.genre) notes.push(`게임 종류를 바꾸려면 ‘${L.GENRES[f.genre.value].name}으로 바꿔 줘’처럼 분명히 말해 주세요.`);

    // 주인공 (두더지 게임에서 '누르는 대상'을 주인공으로 착각한 경우 바로잡음)
    let fPlayer = f.player, fGoods = f.goods ? f.goods.slice() : null;
    const G0 = (f.genre && f.genre.value) || spec.genre;
    if ((G0 === "whack" || G0 === "memory") && fPlayer && fPlayer.how !== "hero" && !["hammer", "hand"].includes(fPlayer.key)) {
      fGoods = (fGoods || []).concat(fGoods && fGoods.some((g) => g.key === fPlayer.key) ? [] : [fPlayer]);
      fPlayer = null;
    }
    if (fPlayer) set("player", entObj(fPlayer.key, fPlayer.color));

    // 물건
    if (edit) {
      spec.goods = spec.goods || []; spec.bads = spec.bads || [];
      if (f.removed) {
        f.removed.forEach((r) => {
          const before = spec.goods.length + spec.bads.length;
          spec.goods = spec.goods.filter((x) => x.key !== r.key);
          spec.bads = spec.bads.filter((x) => x.key !== r.key);
          if (spec.goods.length + spec.bads.length < before) { changed.push("goods"); src.goods = src.goods || "prompt"; src.bads = src.bads || "prompt"; }
        });
      }
      if (fGoods) { fGoods.forEach((g) => { spec.bads = spec.bads.filter((x) => x.key !== g.key); if (!spec.goods.some((x) => x.key === g.key && x.color === g.color)) spec.goods.push(entObj(g.key, g.color)); }); if (src.goods === "guess" && changed.indexOf("goods") < 0) spec.goods = spec.goods.filter((x) => fGoods.some((g) => g.key === x.key)); src.goods = "prompt"; changed.push("goods"); }
      if (f.bads) { f.bads.forEach((g) => { spec.goods = spec.goods.filter((x) => x.key !== g.key); if (!spec.bads.some((x) => x.key === g.key && x.color === g.color)) spec.bads.push(entObj(g.key, g.color)); }); if (src.bads === "guess") spec.bads = spec.bads.filter((x) => f.bads.some((g) => g.key === x.key)); src.bads = "prompt"; changed.push("bads"); }
      if (f.noBads) { spec.bads = []; src.bads = "prompt"; changed.push("bads"); }
    } else {
      const removedKeys = (f.removed || []).map((r) => r.key);
      if (fGoods) set("goods", fGoods.filter((g) => !removedKeys.includes(g.key)).map((g) => entObj(g.key, g.color)));
      if (f.bads) set("bads", f.bads.filter((g) => !removedKeys.includes(g.key)).map((g) => entObj(g.key, g.color)));
      if (f.noBads) set("bads", []);
      spec._removed = removedKeys;
    }

    // 배경
    if (f.bg) set("bg", f.bg.value);
    if (f.bgColor) { set("bgColor", f.bgColor.value); if (!f.bg && !edit) { spec.bg = "plain"; src.bg = "prompt"; } }

    // 수치·켜고 끄기
    const relOrSet = (k, fv, lo, hi, fallback) => {
      if (!fv) return;
      if (fv.rel != null) {
        if (!edit && fv.soft) { set("accel", true); return; }
        const cur = spec[k] != null ? spec[k] : fallback;
        set(k, clamp(cur + fv.rel, lo, hi));
      } else set(k, fv.value);
    };
    relOrSet("speed", f.speed, 1, 5, 3);
    relOrSet("density", f.density, 1, 5, 3);
    ["accel", "more", "sound", "effect", "shake", "control", "title", "winText", "loseText"].forEach((k) => { if (f[k]) set(k, f[k].value); });
    const sizeStep = ["S", "M", "L"];
    ["playerSize", "itemSize"].forEach((k) => {
      if (!f[k]) return;
      if (f[k].rel != null) { const i = sizeStep.indexOf(spec[k] || "M"); set(k, sizeStep[clamp(i + f[k].rel, 0, 2)]); }
      else set(k, f[k].value);
    });
    if (f.enemyCount) set("enemyCount", f.enemyCount.value);
    if (f.pairs) set("pairs", f.pairs.value);
    if (f.mazeSize) set("mazeSize", f.mazeSize.value);

    // 규칙(시간·목숨·목표)
    const ruleFound = ["timeLimit", "lives", "goal"].filter((k) => f[k]);
    ruleFound.forEach((k) => set(k, f[k].value));
    if (edit) {
      if (/시간\s*(을|를)?\s*(늘려|더\s*길게|더\s*줘|늘리)/.test(analysis.text) && !f.timeLimit) set("timeLimit", (spec.timeLimit || 30) + 15);
      if (/시간\s*(을|를)?\s*(줄여|짧게|줄이)/.test(analysis.text) && !f.timeLimit) set("timeLimit", Math.max(10, (spec.timeLimit || 30) - 10));
      if (/(목숨|생명|하트)\s*(을|를)?\s*(늘려|하나\s*더|더\s*줘|많이)/.test(analysis.text) && !f.lives) set("lives", (spec.lives || 3) + 1);
    }

    // ── 명령어에 없는 부분 채우기 ──
    if (!edit) {
      // 장르
      if (!spec.genre) {
        let g = pick(Object.keys(L.GENRES), rng);
        if (f.bads && !f.goods) g = pick(["dodge", "runner", "shooter"], rng);
        if (f.goods && !f.bads) g = pick(["catch", "collect", "whack"], rng);
        spec.genre = g; src.genre = "guess";
        guessed.push({ field: "genre", label: "게임 종류", value: L.GENRES[g].name, why: "무엇을 하는 게임인지 명령어에 없어서" });
      }
      const G = spec.genre;
      // 주인공
      if (!spec.player && G === "whack") { spec.player = entObj("hammer"); src.player = "default"; }
      if (!spec.player && G === "memory") { spec.player = entObj("hand"); src.player = "default"; }
      if (!spec.player) {
        const pool = (spec.goods || []).concat(spec.bads || []).map((x) => x.key);
        let k = pick(PLAYER_POOL.filter((p) => !pool.includes(p)), rng);
        // 좋은 것에 어울리는 주인공 고르기(사람처럼 '그럴듯하게' 추측함)
        const g0 = spec.goods && spec.goods[0] && spec.goods[0].key;
        const fit = Object.keys(GOOD_AFFINITY).filter((p) => GOOD_AFFINITY[p] === g0 && PLAYER_POOL.includes(p));
        if (fit.length && rng() < 0.75) k = pick(fit, rng);
        if (f.catPlayer) k = pick(CAT[f.catPlayer[0]].members.filter((x) => !pool.includes(x)), rng);
        spec.player = entObj(k); src.player = "guess";
        guessed.push({ field: "player", label: "주인공", value: entLabel(spec.player), why: f.catPlayer ? `‘${CAT[f.catPlayer[0]].name}’이라고만 해서 그중 하나를` : "누가 주인공인지 명령어에 없어서" });
      }
      // 좋은 것
      const needGoods = ["catch", "whack", "collect", "maze", "memory"].includes(G);
      if (!spec.goods || (!spec.goods.length && needGoods && src.goods !== "prompt")) {
        spec.goods = [];
        if (G !== "memory" && (needGoods || (G !== "shooter" && rng() < 0.5))) {
          let k = GOOD_AFFINITY[spec.player.key];
          const catG = f.catGoods ? CAT[f.catGoods[0]] : null;
          if (!k || rng() < 0.3) k = G === "maze" && rng() < 0.6 ? "door" : pick(GOOD_POOL, rng);
          if ((spec._removed || []).includes(k)) k = pick(GOOD_POOL.filter((x) => !(spec._removed || []).includes(x)), rng);
          if (catG) k = pick(catG.members.filter((x) => x !== spec.player.key), rng);
          spec.goods = [entObj(k)];
          guessed.push({ field: "goods", label: L.ROLE_LABELS[G].goods, value: entLabel(spec.goods[0]), why: catG ? `‘${catG.name}’이라고만 해서 그중 하나를` : GOOD_AFFINITY[spec.player.key] === k ? `${spec.player.name}에게 어울릴 것 같아서` : "명령어에 없어서" });
        }
        src.goods = "guess";
      }
      if (G === "maze" && src.goods !== "prompt" && /출구|탈출구/.test(analysis.text) && !f.catGoods) { spec.goods = [entObj("door")]; src.goods = "prompt"; guessed = guessed.filter((g) => g.field !== "goods"); }
      // 나쁜 것
      const needBads = ["dodge", "runner", "shooter", "fly"].includes(G);
      if (G === "shooter" && (!spec.bads || !spec.bads.length) && spec.goods && spec.goods.length && src.goods === "prompt") {
        spec.bads = spec.goods; spec.goods = []; src.bads = "prompt"; src.goods = "default";
      }
      if (!spec.bads || (!spec.bads.length && needBads)) {
        spec.bads = [];
        if (needBads || (G !== "memory" && rng() < 0.55)) {
          let pool = G === "runner" ? RUNNER_BADS : G === "collect" || G === "maze" ? ENEMY_POOL : BAD_POOL;
          pool = pool.filter((x) => !(spec._removed || []).includes(x) && x !== spec.player.key);
          if (f.catBads) pool = CAT[f.catBads[0]].members.filter((x) => x !== spec.player.key);
          spec.bads = [entObj(pick(pool, rng))];
          guessed.push({ field: "bads", label: L.ROLE_LABELS[G].bads, value: entLabel(spec.bads[0]), why: needBads ? "이 게임에는 꼭 필요한데 명령어에 없어서" : "명령어에 없어서 넣어 봤어요" });
        }
        src.bads = "guess";
      }
      // 배경
      if (!spec.bg) {
        const hints = [spec.player.key].concat((spec.goods || []).map((x) => x.key), (spec.bads || []).map((x) => x.key));
        const fit = hints.map((h) => BG_AFFINITY[h]).filter(Boolean);
        const k = fit.length && rng() < 0.65 ? pick(fit, rng) : pick(BG_POOL, rng);
        spec.bg = k; src.bg = "guess";
        guessed.push({ field: "bg", label: "배경", value: BG[k].name, why: fit.includes(k) ? "등장하는 것들과 어울릴 것 같아서" : "명령어에 없어서" });
      }
      // 속도
      if (spec.speed == null) {
        spec.speed = 2 + Math.floor(rng() * 3); src.speed = "guess";
        guessed.push({ field: "speed", label: "속도", value: ["", "아주 느림", "느림", "보통", "빠름", "아주 빠름"][spec.speed], why: "얼마나 빠른지 명령어에 없어서" });
      }
      // 규칙
      if (!ruleFound.length) {
        const combos = G === "maze" ? [{ timeLimit: 60 }, { timeLimit: 90 }, { lives: 3 }]
          : G === "memory" ? [{ timeLimit: 60 }, { lives: 5 }, { timeLimit: 90 }, {}]
          : G === "fly" ? [{ lives: 3 }, { timeLimit: 30 }, { lives: 1 }, { goal: 10, lives: 3 }]
          : G === "dodge" ? [{ lives: 3 }, { timeLimit: 30 }, { lives: 1 }, { timeLimit: 20, lives: 3 }]
          : G === "runner" ? [{ lives: 3 }, { lives: 1 }, { goal: 10, lives: 3 }]
          : [{ timeLimit: 30 }, { lives: 3 }, { timeLimit: 30, goal: 10 }, { goal: 15, lives: 3 }, { timeLimit: 45 }];
        const c = pick(combos, rng);
        ["timeLimit", "lives", "goal"].forEach((k) => { spec[k] = c[k] || 0; src[k] = "guess"; });
        const txt = [c.timeLimit ? `${c.timeLimit}초` : "", c.lives ? `목숨 ${c.lives}개` : "", c.goal ? `${c.goal}점 모으면 성공` : ""].filter(Boolean).join(", ") || (G === "memory" ? "짝을 다 찾으면 끝" : "없음");
        guessed.push({ field: "rule", label: "규칙", value: txt, why: "언제 이기고 지는지 명령어에 없어서" });
      } else {
        ["timeLimit", "lives", "goal"].forEach((k) => { if (spec[k] == null) { spec[k] = 0; src[k] = "default"; } });
      }
      // 기본값
      Object.keys(DEFAULTS).forEach((k) => { if (spec[k] === undefined) { spec[k] = DEFAULTS[k]; src[k] = "default"; } });
      if ((G === "collect" || G === "maze") && spec.bads.length && src.enemyCount !== "prompt") spec.enemyCount = 2;
      delete spec._removed;
    } else {
      // 고치기: 장르를 바꿨는데 꼭 필요한 것이 없으면 채움
      const G = spec.genre;
      if (G === "shooter" && !spec.bads.length && spec.goods.length) { spec.bads = spec.goods; spec.goods = []; }
      if (["dodge", "runner", "shooter"].includes(G) && !spec.bads.length) {
        spec.bads = [entObj(pick(G === "runner" ? RUNNER_BADS : BAD_POOL, rng))]; src.bads = "guess";
        guessed.push({ field: "bads", label: L.ROLE_LABELS[G].bads, value: entLabel(spec.bads[0]), why: "바뀐 게임에 꼭 필요해서" });
      }
      if (["catch", "whack", "collect"].includes(G) && !spec.goods.length) {
        spec.goods = [entObj(GOOD_AFFINITY[spec.player.key] || pick(GOOD_POOL, rng))]; src.goods = "guess";
        guessed.push({ field: "goods", label: L.ROLE_LABELS[G].goods, value: entLabel(spec.goods[0]), why: "바뀐 게임에 꼭 필요해서" });
      }
    }
    // 짝 맞추기: 카드 그림 수와 짝 수를 맞춤
    if (spec.genre === "memory") {
      if (spec.pairs == null) { spec.pairs = 6; src.pairs = "default"; }
      if (src.pairs !== "prompt" && src.goods === "prompt" && spec.goods.length >= 2) spec.pairs = clamp(spec.goods.length, 2, 8);
      spec.pairs = clamp(spec.pairs, 2, 8);
      if (spec.goods.length > spec.pairs) spec.goods = spec.goods.slice(0, spec.pairs);
      if (spec.goods.length < spec.pairs) {
        const have = spec.goods.map((x) => x.key);
        const catPool = (f.catGoods || []).reduce((a, c) => a.concat(CAT[c].members), []).filter((k) => !have.includes(k));
        const pool = catPool.length >= spec.pairs - have.length ? catPool : catPool.concat(GOOD_POOL.concat(["grape", "cherry", "peach", "watermelon", "lemon", "pizza", "icecream", "cake"]).filter((k) => !have.includes(k) && !catPool.includes(k)));
        const add = [];
        while (spec.goods.length < spec.pairs && pool.length) { const k = pool.splice(Math.floor(rng() * pool.length), 1)[0]; spec.goods.push(entObj(k)); add.push(entLabel(entObj(k))); }
        if (src.goods !== "prompt") src.goods = "guess";
        guessed.push({ field: "goods", label: "카드 그림", value: add.join(" "), why: f.catGoods ? `‘${f.catGoods.map((c) => CAT[c].name).join("·")}’이라고만 해서 그중에서` : `카드가 ${spec.pairs}쌍인데 정해 준 그림이 ${spec.pairs - add.length}가지뿐이라서` });
      }
      if (spec.bads.length > 2) spec.bads = spec.bads.slice(0, 2);
    }
    // 제목 자동
    if (!spec.title || src.title !== "prompt") {
      spec.title = spec.genre === "memory" ? `${spec.goods[0] ? spec.goods[0].name.replace(/\(.+\)/, "") : "그림"} 카드 짝 맞추기` : spec.genre === "maze" ? `${spec.player.name.replace(/\(.+\)/, "")}의 미로 탈출` : spec.genre === "whack" && spec.player.key === "hammer" && spec.goods[0] ? `뿅뿅 ${spec.goods[0].name.replace(/\(.+\)/, "")} 잡기` : `${spec.player.name.replace(/\(.+\)/, "")}의 ${L.GENRES[spec.genre].name}`;
      if (!src.title || src.title !== "prompt") src.title = "default";
    }
    return { spec, changed: Array.from(new Set(changed)), guessed, notes };
  }

  // ── 3단계: 명령어 점수 (내가 정한 것이 얼마나 되나) ────────
  const ELEMENTS = [
    { id: "genre", icon: "🎯", name: "할 일(게임 종류)", pts: 20, ok: (s) => s.genre === "prompt", tip: "무엇을 하는 게임인지 써 보세요. 예) ‘떨어지는 것을 받는 게임’, ‘장애물을 뛰어넘는 점프 게임’" },
    { id: "player", icon: "🦸", name: "주인공", pts: 15, ok: (s) => s.player === "prompt", tip: "누가 주인공인지 써 보세요. 예) ‘펭귄이 주인공이야’, ‘빨간 네모가’" },
    { id: "things", icon: "🍎", name: "등장하는 것", pts: 15, ok: (s) => s.goods === "prompt" || s.bads === "prompt" || s.pairs === "prompt", tip: "무엇을 받거나 피하는지 써 보세요. 예) ‘물고기는 받고 폭탄은 피해’" },
    { id: "control", icon: "🎮", name: "조작 방법", pts: 10, ok: (s) => s.control === "prompt", tip: "어떻게 움직이는지 써 보세요. 예) ‘방향키로 움직여’, ‘화면을 끌어서 움직여’" },
    { id: "rule", icon: "🏁", name: "규칙(이기고 지기)", pts: 20, ok: (s) => s.timeLimit === "prompt" || s.lives === "prompt" || s.goal === "prompt", tip: "언제 이기고 지는지 써 보세요. 예) ‘30초 안에 10개 모으면 성공, 목숨은 3개’" },
    { id: "scene", icon: "🖼️", name: "배경", pts: 10, ok: (s) => s.bg === "prompt" || s.bgColor === "prompt", tip: "어디에서 하는지 써 보세요. 예) ‘배경은 우주’, ‘눈 내리는 겨울에서’" },
    { id: "style", icon: "✨", name: "꾸미기(속도·크기·효과)", pts: 10, ok: (s) => ["speed", "density", "accel", "more", "playerSize", "itemSize", "sound", "effect", "shake", "title", "mazeSize"].some((k) => s[k] === "prompt"), tip: "속도·크기·효과를 정해 보세요. 예) ‘점점 빨라지게’, ‘주인공은 크게’, ‘효과음 넣어 줘’" },
  ];
  const LEVELS = [
    { min: 0, icon: "🥚", name: "알" },
    { min: 25, icon: "🐣", name: "병아리 코더" },
    { min: 50, icon: "🌿", name: "새싹 코더" },
    { min: 75, icon: "🌳", name: "나무 코더" },
    { min: 95, icon: "🏆", name: "명령어 장인" },
  ];
  function scoreSpec(spec) {
    const s = spec.src || {};
    let total = 0;
    const items = ELEMENTS.map((el) => { const ok = el.ok(s); if (ok) total += el.pts; return { id: el.id, icon: el.icon, name: el.name, pts: el.pts, ok, tip: el.tip }; });
    const level = LEVELS.filter((l) => total >= l.min).pop();
    return { total, items, level };
  }

  // ── 4단계: 코드 만들기 (학생에게 보여 주는 '설계도 코드') ──
  function genCode(spec, version, prompt) {
    const s = spec.src || {};
    const lines = [];
    const L1 = (code, field, note) => lines.push({ code, src: field ? (Array.isArray(field) ? (field.some((x) => s[x] === "prompt") ? "prompt" : field.some((x) => s[x] === "guess") ? "guess" : "default") : s[field] || "default") : "fixed", note });
    const q = (v) => `"${String(v).replace(/"/g, "'")}"`;
    const yn = (v) => (v ? "예" : "아니오");
    const ent = (e) => `캐릭터(${q(pic(e) + " " + ENT[e.key].name.replace(/\(.+\)/, ""))}${e.color ? `, { 색: ${q(COLOR[e.color].name)} }` : ""})`;
    const R = L.ROLE_LABELS[spec.genre];
    L1(`// 🤖 바이비가 만든 게임 코드 v${version || 1}`, null);
    if (prompt) L1(`// 명령어: ${prompt.replace(/\n/g, " ").slice(0, 60)}${prompt.length > 60 ? "…" : ""}`, null);
    L1(`const 게임 = new 게임판({ 너비: 480, 높이: 360 });`, null);
    L1(``, null);
    L1(`게임.제목 = ${q(spec.title)};`, "title");
    L1(`게임.종류 = ${q(L.GENRES[spec.genre].name)};`, "genre", L.GENRES[spec.genre].desc);
    L1(`게임.배경 = ${q(spec.bg === "plain" ? "단색" : BG[spec.bg] ? BG[spec.bg].name : spec.bg)};`, "bg");
    if (spec.bgColor) L1(`게임.배경색 = ${q(COLOR[spec.bgColor].name)};`, "bgColor");
    L1(``, null);
    L1(`게임.주인공 = ${ent(spec.player)};`, "player");
    L1(`게임.주인공.크기 = ${q({ S: "작게", M: "보통", L: "크게" }[spec.playerSize])};`, "playerSize");
    L1(`게임.${R.goods.replace(/\s/g, "_")} = [${spec.goods.map(ent).join(", ")}];`, "goods");
    L1(`게임.${R.bads.replace(/\s/g, "_")} = [${spec.bads.map(ent).join(", ")}];`, "bads");
    if ((spec.genre === "collect" || spec.genre === "maze") && spec.bads.length) L1(`게임.술래수 = ${spec.enemyCount};`, "enemyCount");
    if (spec.genre === "memory") L1(`게임.카드짝수 = ${spec.pairs};       // 카드 ${spec.pairs * 2}장`, "pairs");
    if (spec.genre === "maze") L1(`게임.미로크기 = ${q({ S: "작게", M: "보통", L: "크게" }[spec.mazeSize || "M"])};`, "mazeSize");
    L1(`게임.물건크기 = ${q({ S: "작게", M: "보통", L: "크게" }[spec.itemSize])};`, "itemSize");
    L1(``, null);
    L1(`게임.속도 = ${spec.speed};          // 1(느림) ~ 5(빠름)`, "speed");
    L1(`게임.나오는양 = ${spec.density};       // 1(조금) ~ 5(아주 많이)`, "density");
    L1(`게임.점점빨라짐 = ${yn(spec.accel)};`, "accel");
    L1(`게임.점점많아짐 = ${yn(spec.more)};`, "more");
    L1(`게임.조작 = [${(spec.control === "keys" ? ["방향키"] : spec.control === "pointer" ? ["터치·마우스"] : ["방향키", "터치·마우스"]).map(q).join(", ")}];`, "control");
    L1(``, null);
    L1(`게임.제한시간 = ${spec.timeLimit ? spec.timeLimit + "초" : "없음"};`, "timeLimit");
    L1(`게임.목숨 = ${spec.lives ? spec.lives + "개" : "없음"};`, "lives");
    L1(`게임.목표점수 = ${spec.goal ? spec.goal + "점" : "없음"};`, "goal");
    L1(`게임.효과음 = ${yn(spec.sound)};`, "sound");
    L1(`게임.반짝효과 = ${yn(spec.effect)};`, "effect");
    L1(`게임.화면흔들기 = ${yn(spec.shake)};`, "shake");
    L1(`게임.이기면 = ${q(spec.winText)};`, "winText");
    L1(`게임.지면 = ${q(spec.loseText)};`, "loseText");
    L1(``, null);
    const rules = {
      catch: ["게임.매순간(() => {", "  위에서_떨어뜨리기(게임.받을_것, 게임.피할_것);", "  if (닿았다(주인공, 받을_것)) 점수 += 1;", "  if (닿았다(주인공, 피할_것)) 목숨 -= 1;", "});"],
      dodge: ["게임.매순간(() => {", "  위에서_떨어뜨리기(게임.피할_것);", "  점수 = 버틴_시간;", "  if (닿았다(주인공, 피할_것)) 목숨 -= 1;", "});"],
      runner: ["게임.매순간(() => {", "  오른쪽에서_다가오기(게임.장애물);", "  if (눌렀다(\"점프\")) 주인공.점프();", "  if (뛰어넘었다(장애물)) 점수 += 1;", "  if (닿았다(주인공, 장애물)) 목숨 -= 1;", "});"],
      shooter: ["게임.매순간(() => {", "  위에서_내려오기(게임.맞힐_것);", "  if (눌렀다(\"발사\")) 주인공.쏘기();", "  if (맞았다(총알, 맞힐_것)) 점수 += 1;", "  if (바닥에_닿았다(맞힐_것)) 목숨 -= 1;", "});"],
      whack: ["게임.매순간(() => {", "  구멍에서_튀어나오기(게임.누를_것, 게임.누르면_안_되는_것);", "  if (눌렀다(누를_것)) 점수 += 1;", "  if (눌렀다(누르면_안_되는_것)) 목숨 -= 1;", "});"],
      maze: ["게임.미로_만들기(게임.미로크기);", "게임.매순간(() => {", "  주인공.한칸씩_움직이기(방향키_또는_손가락);", "  if (닿았다(주인공, 출구)) 게임.이겼다();", "  if (닿았다(주인공, 술래)) 목숨 -= 1;", "});"],
      memory: ["게임.카드_섞어서_놓기(게임.카드_그림, 게임.카드짝수);", "게임.카드를_눌렀을때((카드1, 카드2) => {", "  if (같은그림(카드1, 카드2)) 점수 += 1;", "  else { 다시_뒤집기(카드1, 카드2); 목숨 -= 1; }", "  if (모든_짝_찾음()) 게임.이겼다();", "});"],
      fly: ["게임.매순간(() => {", "  주인공.떨어지기(중력);", "  if (눌렀다(\"날기\")) 주인공.날아오르기();", "  오른쪽에서_다가오기(게임.피할_것);", "  if (닿았다(주인공, 피할_것)) 목숨 -= 1;", "});"],
      collect: ["게임.매순간(() => {", "  주인공.움직이기(방향키_또는_손가락);", "  술래.주인공_쫓아가기();", "  if (닿았다(주인공, 모을_것)) 점수 += 1;", "  if (닿았다(주인공, 술래)) 목숨 -= 1;", "});"],
    };
    rules[spec.genre].forEach((c) => L1(c, "genre"));
    L1(``, null);
    L1(`게임.시작();`, null);
    return lines;
  }

  window.VIBE = { CAT, analyze, buildSpec, scoreSpec, genCode, ENT, BG, COLOR, ELEMENTS, entObj, entLabel, pic, shapeIcon, cloneSpec, parseNum };
})();

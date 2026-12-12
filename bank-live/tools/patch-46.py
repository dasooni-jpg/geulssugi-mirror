# 학급은행 46차: 🗼 초월의 탑 · 🗺️ 모둠 탐험 지도 · 🌟 초월 조각 · 📖 초월 도감
# 입력: 45차 배포본(new.js) → 출력: new46.js
import re, json, base64, gzip, io, sys, os
from PIL import Image

D = os.environ.get('BANK_WORK', '/tmp/bank-work/')   # 작업 폴더: new.js(45차) · canva/*.png
src = open(D + 'new.js', encoding='utf-8').read()
lines = src.split('\n')

def rep(s, old, new, cnt=1):
    n = s.count(old)
    if n != cnt:
        sys.exit(f'[실패] {n}회 발견 (기대 {cnt}): {old[:100]!r}')
    return s.replace(old, new)

def unpack(ln):
    m = re.match(r'(const \w+ = \{gz:")([^"]+)("\};?\s*)$', lines[ln - 1])
    return m, gzip.decompress(base64.b64decode(m.group(2))).decode('utf-8')
m_stu, stu = unpack(37)
m_tea, tea = unpack(38)
body = src

# ════════════ 1. 전투 규칙: 초월 조각 재료 ════════════
body = rep(body, '''    amber: { name: "공룡 호박", from: 17 }, dreamshard: { name: "꿈 조각", from: 18 },''',
 '''    amber: { name: "공룡 호박", from: 17 }, dreamshard: { name: "꿈 조각", from: 18 },
    // 46차: 🌟 초월 조각 — 초월 단계 장비가 켜져 있을 때 던전·상자·초월의 탑·탐험 지도에서만 (모으면 공방에서 8단 장비를 골라 만든다)
    tgshard: { name: "초월 조각", from: 12 },''')

# ════════════ 2. 서버 ════════════
# 기본값
body = rep(body, '''  if (!(Number(s.transcendGearRate) >= 0)) s.transcendGearRate = 3;''',
 '''  if (!(Number(s.transcendGearRate) >= 0)) s.transcendGearRate = 3;
  if (!(Number(s.tgShardNeed) >= 1)) s.tgShardNeed = 40;               // 🌟 46차: 8단 장비 하나를 만드는 데 드는 초월 조각
  if (!(Number(s.towerPerDay) >= 0)) s.towerPerDay = 3;                // 🗼 46차: 초월의 탑 하루 도전 횟수
  if (!(Number(s.exploreSteps) >= 0)) s.exploreSteps = 2;              // 🗺️ 46차: 모둠 탐험 지도 하루 탐험 횟수 (학생마다)''')
body = rep(body, '''  transcendGearEnabled: false,   // 45차''', '''  towerEnabled: false,   // 46차 🗼 초월의 탑 (선생님이 켜야)
  exploreEnabled: false,   // 46차 🗺️ 모둠 탐험 지도 (선생님이 켜야)
  transcendGearEnabled: false,   // 45차''')
body = rep(body, '''num("transcendGearRate", 0, 50, true);''', '''num("transcendGearRate", 0, 50, true); num("tgShardNeed", 5, 500, true); num("towerPerDay", 0, 10, true); num("exploreSteps", 0, 10, true);''')
body = rep(body, '''tgRate: tgRateOf(st), tgOn: tgOn(st),''', '''tgRate: tgRateOf(st), tgOn: tgOn(st), tgShardNeed: tgShardNeedOf(st), towerPerDay: towerPerDayOf(st), exploreSteps: exploreStepsOf(st),''')

# 전투 설정에 탑 층수
body = rep(body, '''  if (Number(b.hard) > 100) out.hard = Number(b.hard);
  return out;''', '''  if (Number(b.hard) > 100) out.hard = Number(b.hard);
  if (b.tower) out.tower = b.tower;   // 🗼 46차
  return out;''')
# 행동 연결
body = rep(body, '''  if (act === "transcend") return transcendAction(st, stu, d);   // ✨ 초월''',
 '''  if (act === "transcend") return transcendAction(st, stu, d);   // ✨ 초월
  if (act === "tower/start") return towerStart(st, stu, d);   // 🗼 46차
  if (act === "explore/step") return exploreStep(st, stu, d);   // 🗺️ 46차
  if (act === "tgdex/claim") return tgDexClaim(st, stu, d);   // 📖 46차''')
body = rep(body, '''    if (b.raid) return raidFinish(st, stu, a, b, res.st);
    const bst = res.st, dg''', '''    if (b.raid) return raidFinish(st, stu, a, b, res.st);
    if (b.tower) return towerFinish(st, stu, a, b, res.st);   // 🗼 46차
    const bst = res.st, dg''')
# 학생 화면 값
body = rep(body, '''    transcend: transcendView(st),   // ✨''', '''    transcend: transcendView(st),   // ✨
    tower: towerView(st, stu), explore: exploreView(st, stu), tgDex: tgDexView(st, a), tgShardNeed: tgOn(st) ? tgShardNeedOf(st) : 0,   // 46차''')

# 던전 보스: 8단이 안 나오면 초월 조각 +1 · 8단이면 도감에 적기
body = rep(body, '''      else { v.itemSeq = (Number(v.itemSeq) || 0) + 1; a.items.push({ id: v.itemSeq, type: item.type, grade: item.grade, equipped: false, from: dg.name, at: kst().datetime }); }
    }''', '''      else { v.itemSeq = (Number(v.itemSeq) || 0) + 1; a.items.push({ id: v.itemSeq, type: item.type, grade: item.grade, equipped: false, from: dg.name, at: kst().datetime }); tgDexAdd(a, item.type); }
    }
    let tgShard = 0;   // 🌟 46차: 시간 너머 던전 보스를 물리쳤는데 8단이 안 나왔으면 초월 조각 1
    if (bst.bossCleared && tgOn(st) && dn >= DEEP_FROM && !(item && BB.ITEMS[item.type] && BB.ITEMS[item.type].tg)) { tgShard = 1; matAdd(a, "tgshard", 1); }''')
body = rep(body, '''      hard: hardMul > 1, hardFirst, daily: dailyOn ? daily.label : null,''', '''      hard: hardMul > 1, hardFirst, tgShard, daily: dailyOn ? daily.label : null,''')
# 상자
body = rep(body, '''  const it = { id: v.itemSeq, type: roll.type, grade: roll.grade, equipped: false, from: EQ_BOXES[kind].name, at: kst().datetime };
  a.items.push(it);
  return { mutated: true, ...ok({ box: EQ_BOXES[kind].name, tier: roll.tier, item: itemDto(it) }) };''',
 '''  const it = { id: v.itemSeq, type: roll.type, grade: roll.grade, equipped: false, from: EQ_BOXES[kind].name, at: kst().datetime };
  a.items.push(it);
  let tgShard = 0;   // 🌟 46차: 8단이 안 나오면 전설 상자는 초월 조각 1, 고급 상자는 반반
  if (roll.tier === TG_TIER) tgDexAdd(a, roll.type);
  else if (tgOn(st) && (kind === "s" || (kind === "h" && Math.random() < 0.5))) { tgShard = 1; matAdd(a, "tgshard", 1); }
  return { mutated: true, ...ok({ box: EQ_BOXES[kind].name, tier: roll.tier, item: itemDto(it), tgShard }) };''')
# 공방: 조각으로 8단 장비 고르기
body = rep(body, '''function craftsOf(st) { return CRAFTS.filter(c => (!c.deep || deepOn(st)) && (!c.legendBox || legendBoxOn(st))); }''',
 '''function craftsOf(st) {
  const list = CRAFTS.filter(c => (!c.deep || deepOn(st)) && (!c.legendBox || legendBoxOn(st)));
  if (!tgOn(st)) return list;   // 🌟 46차: 초월 조각 → 고르는 8단 장비 (조각은 던전·상자·탑·지도에서만 나온다)
  const n = tgShardNeedOf(st);
  return list.concat(Object.keys(BB.ITEMS).filter(k => BB.ITEMS[k].tg).map(k => ({ key: "tg-" + k, name: "🌟 " + BB.ITEMS[k].name, img: "eq-" + k,
    need: { tgshard: n }, give: { item: k }, desc: "초월 조각으로 고르는 8단 장비 · 에픽 70%, 레전드 30%", tg: true })));
}''')
body = rep(body, '''    a.items.push(it); item = itemDto(it);''', '''    a.items.push(it); item = itemDto(it); tgDexAdd(a, c.give.item);''')
# 재료 목록·교사 지급
body = rep(body, '''  return Object.keys(BB.MATERIALS).filter(k => BB.MATERIALS[k].from < DEEP_FROM || deepOn(st) || matCount(a, k) > 0)''',
 '''  return Object.keys(BB.MATERIALS).filter(k => k === "tgshard" ? (tgOn(st) || matCount(a, k) > 0) : (BB.MATERIALS[k].from < DEEP_FROM || deepOn(st) || matCount(a, k) > 0))''')
body = rep(body, '''mats: Object.keys(BB.MATERIALS).filter(k => deepOn(st) || BB.MATERIALS[k].from < DEEP_FROM)''',
 '''mats: Object.keys(BB.MATERIALS).filter(k => k !== "tgshard" && (deepOn(st) || BB.MATERIALS[k].from < DEEP_FROM))''')
body = rep(body, '''  if (kind === "mat") {
    if (!BB.MATERIALS[key]) return fail("재료를 골라 주세요.");''', '''  if (kind === "mat") {
    if (!BB.MATERIALS[key]) return fail("재료를 골라 주세요.");
    if (key === "tgshard" && Number(d.qty) > 0) return fail("🌟 초월 조각은 던전·상자·초월의 탑·탐험 지도에서만 나와요.");''')
# 분해 재료에 조각은 없음 (BREAK_POOL 8 그대로)

NEW = r'''
// ══════════ 46차: 🗼 초월의 탑 · 🗺️ 모둠 탐험 지도 · 🌟 초월 조각 · 📖 초월 도감 ══════════
function tgShardNeedOf(st) { const v = Math.round(Number(st.settings.tgShardNeed)); return v >= 5 && v <= 500 ? v : 40; }
function towerOn(st) { return st.settings.towerEnabled === true && st.settings.dungeonEnabled !== false; }
function towerPerDayOf(st) { const v = Math.round(Number(st.settings.towerPerDay)); return v >= 0 && v <= 10 ? v : 3; }
function exploreOn(st) { return st.settings.exploreEnabled === true; }
function exploreStepsOf(st) { const v = Math.round(Number(st.settings.exploreSteps)); return v >= 0 && v <= 10 ? v : 2; }

// ── 📖 초월 도감: 8단 장비를 한 번이라도 가져 본 종류 ──
const TG_DEX_REWARDS = [
  { n: 4, title: "🌟 초월 탐험가", stones: 30, text: "강화석 30 · 칭호 🌟 초월 탐험가" },
  { n: 8, title: "🌟 초월 수집가", box: true, text: "전설 장비 상자 1 (꺼져 있으면 고급 상자 2) · 칭호 🌟 초월 수집가" },
];
function tgTypes() { return Object.keys(BB.ITEMS).filter(k => BB.ITEMS[k].tg); }
function tgDexAdd(a, type) {
  if (!BB.ITEMS[type] || !BB.ITEMS[type].tg) return;
  if (!Array.isArray(a.tgDex)) a.tgDex = [];
  if (!a.tgDex.includes(type)) a.tgDex.push(type);
}
function tgDexSet(a) {   // 적어 둔 것 + 지금 가방에 있는 것 (장터에서 산 것도 들어간다)
  const s = new Set(Array.isArray(a.tgDex) ? a.tgDex : []);
  for (const i of a.items) if (BB.ITEMS[i.type] && BB.ITEMS[i.type].tg) s.add(i.type);
  return s;
}
function tgDexView(st, a) {
  if (!tgOn(st) && !(Array.isArray(a.tgDex) && a.tgDex.length)) return null;
  const s = tgDexSet(a), got = Array.isArray(a.tgDexRw) ? a.tgDexRw : [];
  return { types: tgTypes().map(k => ({ key: k, name: BB.ITEMS[k].name, slot: BB.ITEMS[k].slot, have: s.has(k) })), n: s.size, total: tgTypes().length,
    rewards: TG_DEX_REWARDS.map(r => ({ n: r.n, text: r.text, done: got.includes(r.n), can: s.size >= r.n && !got.includes(r.n) })) };
}
function tgDexClaim(st, stu, d) {
  const a = advOf(st, stu.id), r = TG_DEX_REWARDS.find(z => z.n === Number(d.n));
  if (!r) return fail("보상을 골라 주세요.");
  const s = tgDexSet(a); a.tgDex = [...s];
  if (!Array.isArray(a.tgDexRw)) a.tgDexRw = [];
  if (a.tgDexRw.includes(r.n)) return fail("이미 받은 보상이에요.");
  if (s.size < r.n) return fail(`초월 장비를 ${r.n}종 모으면 받을 수 있어요. (지금 ${s.size}종)`);
  a.tgDexRw.push(r.n);
  if (r.stones) a.stones += r.stones;
  if (r.box) { if (legendBoxOn(st)) boxAdd(a, "s", 1); else boxAdd(a, "h", 2); }
  const x = decoOf(st, stu.id); x.titles.push(r.title); if (x.titles.length > 20) x.titles = x.titles.slice(-20);
  newsPush(st, stu.id, "📖", `초월 도감 ${r.n}종 보상: ${r.text}`);
  return { mutated: true, ...ok({ title: r.title, text: r.text }) };
}

// ── 🗼 초월의 탑: 한 주 동안 한 층씩 오른다 (월요일에 1층부터) ──
//  층 f 의 몬스터 = 던전 min(마지막, f+3) · 마지막 던전을 넘으면 한 층마다 8%씩 강해진다. 하루 도전 횟수는 선생님이 정함.
//  보상: 층을 넘을 때 강화석 · 5층마다 장비 상자 · (초월 장비가 켜져 있으면) 5층마다 초월 조각. 돈은 없음(물가 영향 없음).
const TOWER_MAX = 99;
function towerFloorSpec(st, f) {
  const list = dungeonsOf(st), L = list.length, idx = Math.min(L, f + 3), dg = list[idx - 1];
  const hard = 100 + Math.max(0, f + 3 - L) * 8;
  return { dg, hard, power: Math.round(dg.power * hard / 100) };
}
function towerOf(st, a) {
  const wk = weekStart(kst().date);
  if (!a.tower || typeof a.tower !== "object") a.tower = { wk, floor: 0, best: 0, day: { date: "", n: 0 } };
  const t = a.tower;
  if (t.wk !== wk) { t.prev = { wk: t.wk, floor: Number(t.floor) || 0 }; t.wk = wk; t.floor = 0; }
  if (!t.day || typeof t.day !== "object") t.day = { date: "", n: 0 };
  return t;
}
function towerLeft(st, t) { return Math.max(0, towerPerDayOf(st) - (t.day.date === kst().date ? Number(t.day.n) || 0 : 0)); }
function towerReward(st, f) {
  const r = { stones: 2 + Math.ceil(f / 2), box: null, shard: 0 };
  if (f % 5 === 0) { r.box = f % 10 === 0 && legendBoxOn(st) ? "s" : "h"; if (tgOn(st)) r.shard = f >= 10 ? 2 : 1; }
  return r;
}
function towerView(st, stu) {
  if (!towerOn(st)) return null;
  const a = advOf(st, stu.id), t = towerOf(st, a), wk = t.wk;
  const next = Math.min(TOWER_MAX, t.floor + 1), sp = towerFloorSpec(st, next), rw = towerReward(st, next);
  const rows = st.students.filter(x => x.active).map(x => { const b = st.village.adv[String(x.id)]; const tw = b && b.tower; return { id: x.id, nickname: x.nickname, floor: tw && tw.wk === wk ? Number(tw.floor) || 0 : 0, prev: tw ? (tw.wk === wk ? (tw.prev || {}) : { wk: tw.wk, floor: tw.floor }) : {} }; });
  const rank = rows.filter(r => r.floor > 0).sort((p, q) => q.floor - p.floor).slice(0, 5).map(r => ({ nickname: r.nickname, floor: r.floor, me: r.id === stu.id }));
  const lastWk = weekStart(kstDaysAgo(7).slice(0, 10));
  const champ = rows.filter(r => r.prev && r.prev.wk === lastWk && Number(r.prev.floor) > 0).sort((p, q) => q.prev.floor - p.prev.floor)[0];
  return { perDay: towerPerDayOf(st), left: towerLeft(st, t), floor: t.floor, best: Number(t.best) || 0, max: TOWER_MAX,
    next: { floor: next, dungeon: sp.dg.name, dungeonId: sp.dg.id, hard: sp.hard, power: sp.power, reward: rw },
    rank, champ: champ ? { nickname: champ.nickname, floor: champ.prev.floor } : null };
}
function towerStart(st, stu, d) {
  if (!towerOn(st)) return fail("지금은 초월의 탑이 쉬는 중이에요.");
  const s = st.settings, v = st.village, a = advOf(st, stu.id), t = towerOf(st, a);
  if (a.battle) return fail("진행 중인 전투를 먼저 끝내 주세요.");
  if (t.floor >= TOWER_MAX) return fail("이번 주 꼭대기까지 올랐어요! 다음 주에 다시 도전해요.");
  if (towerLeft(st, t) <= 0) return fail(`초월의 탑은 하루 ${towerPerDayOf(st)}번까지 도전할 수 있어요. 내일 다시 와요!`);
  const f = t.floor + 1, sp = towerFloorSpec(st, f), today = kst().date;
  if (t.day.date !== today) t.day = { date: today, n: 0 };
  t.day.n++;
  careSeen(st, stu.id, "dungeon");
  v.battleSeq = (Number(v.battleSeq) || 0) + 1;
  a.battle = { id: v.battleSeq, seed: randomSeed(), dungeonId: sp.dg.id, quiz: s.dungeonQuiz !== false, stats: advStats(a),
    potions: { hp: Number(a.potions.hp) || 0, power: Number(a.potions.power) || 0 }, maxPotions: ADV_MAX_POTIONS, startedAt: kst().datetime, room: 0, seenAt: Date.now(), tower: f };
  if (sp.hard > 100) a.battle.hard = sp.hard;
  return { mutated: true, ...ok({ battle: battleSetup(a.battle) }) };
}
function towerFinish(st, stu, a, b, bst) {
  for (const k of ["hp", "power"]) a.potions[k] = Math.max(0, (Number(a.potions[k]) || 0) - bst.used[k]);
  a.quiz.right += bst.quizRight; a.quiz.wrong += bst.quizWrong;
  const t = towerOf(st, a), f = Number(b.tower), normals = bst.cleared - (bst.bossCleared ? 1 : 0);
  let stones = normals, up = false;   // 일반 몬스터 한 마리마다 강화석 1
  const eqBoxes = [], mats = [];
  if (bst.bossCleared && f === t.floor + 1) {
    up = true; t.floor = f; t.best = Math.max(Number(t.best) || 0, f);
    const rw = towerReward(st, f); stones += rw.stones;
    if (rw.box) { boxAdd(a, rw.box, 1); eqBoxes.push({ key: rw.box, name: EQ_BOXES[rw.box].name, emoji: EQ_BOXES[rw.box].emoji, n: 1 }); }
    if (rw.shard) { matAdd(a, "tgshard", rw.shard); mats.push({ key: "tgshard", name: BB.MATERIALS.tgshard.name, n: rw.shard }); }
    if (f % 10 === 0) newsPush(st, stu.id, "🗼", `초월의 탑 ${f}층을 돌파했어요!`);
  }
  a.stones += stones;
  track(st, stu.id, "mobs", bst.cleared); track(st, stu.id, "quiz", bst.quizRight); if (bst.bossCleared) track(st, stu.id, "boss", 1);
  return { mutated: true, ...ok({ result: bst.result, cleared: bst.cleared, bossCleared: bst.bossCleared, money: 0, moneyCut: 0, stones, item: null,
    quizRight: bst.quizRight, quizWrong: bst.quizWrong, dungeon: `초월의 탑 ${f}층`, mats, eqBoxes,
    tower: { floor: f, up, now: t.floor, best: t.best, left: towerLeft(st, t) } }) };
}

// ── 🗺️ 모둠 탐험 지도: 모둠마다 한 주에 한 장 (5×5). 왼쪽 위에서 시작해 이웃 칸만 열 수 있다. 오른쪽 아래가 보스 칸 ──
const EXPLORE_N = 5;
const EXPLORE_CELLS = { start: { icon: "🚩", name: "출발" }, box: { icon: "🎁", name: "보물 상자" }, mats: { icon: "💎", name: "재료 더미" },
  stone: { icon: "🪨", name: "강화석 광맥" }, shop: { icon: "🏪", name: "떠돌이 상인" }, trap: { icon: "🪤", name: "함정" }, boss: { icon: "👑", name: "지도 보스" } };
const EXPLORE_DECK = [].concat(Array(3).fill("box"), Array(8).fill("mats"), Array(5).fill("stone"), Array(3).fill("shop"), Array(4).fill("trap"));   // 23칸
function exploreOf(st) {
  const v = st.village, wk = weekStart(kst().date);
  if (!v.explore || typeof v.explore !== "object" || v.explore.wk !== wk) v.explore = { wk, maps: {} };
  return v.explore;
}
function exploreMap(st, gno) {
  const ex = exploreOf(st), k = String(gno);
  if (!ex.maps[k]) {
    const r = BB.rng(randomSeed()), deck = EXPLORE_DECK.slice();
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
    const cells = ["start"].concat(deck, ["boss"]);
    ex.maps[k] = { cells, open: { 0: { by: "", at: kst().datetime, got: "" } }, done: false, log: [] };
  }
  return ex.maps[k];
}
function exploreNear(m) {   // 열 수 있는 칸 = 열린 칸의 위·아래·왼쪽·오른쪽
  const out = new Set(), N = EXPLORE_N;
  for (const key of Object.keys(m.open)) {
    const i = Number(key), x = i % N, y = Math.floor(i / N);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < N && ny < N && !m.open[ny * N + nx]) out.add(ny * N + nx); }
  }
  return out;
}
function exploreLeft(st, a) { const t = a.exploreDay; return Math.max(0, exploreStepsOf(st) - (t && t.date === kst().date ? Number(t.n) || 0 : 0)); }
function exploreView(st, stu) {
  if (!exploreOn(st)) return null;
  const a = advOf(st, stu.id), g = stu.group;
  if (g == null || String(g) === "") return { noGroup: true };
  const m = exploreMap(st, g), near = exploreNear(m);
  return { group: String(g), left: exploreLeft(st, a), perDay: exploreStepsOf(st), done: m.done, n: EXPLORE_N,
    cells: m.cells.map((c, i) => { const o = m.open[i]; return o ? { open: true, type: c, icon: EXPLORE_CELLS[c].icon, by: o.by, got: o.got } : { open: false, near: near.has(i) }; }),
    log: m.log.slice(-6).reverse(), members: groupMembers(st, g).length };
}
function exploreMats(st, a, n) {   // 내가 정복한 던전 재료 중에서
  const list = dungeonsOf(st), dg = list[Math.max(0, Math.min(list.length, a.cleared || 1) - 1)];
  const keys = [...new Set(dg.drops.mob.map(x => x[0]))], got = {};
  for (let i = 0; i < n; i++) { const k = keys[Math.floor(Math.random() * keys.length)]; got[k] = (got[k] || 0) + 1; }
  return got;
}
function exploreStep(st, stu, d) {
  if (!exploreOn(st)) return fail("지금은 모둠 탐험 지도가 쉬는 중이에요.");
  const g = stu.group;
  if (g == null || String(g) === "") return fail("아직 모둠이 없어요. 선생님께 모둠을 정해 달라고 해요.");
  const a = advOf(st, stu.id), m = exploreMap(st, g), idx = Math.round(Number(d.idx));
  if (!(idx >= 0 && idx < EXPLORE_N * EXPLORE_N)) return fail("칸을 골라 주세요.");
  if (m.open[idx]) return fail("이미 열린 칸이에요.");
  if (!exploreNear(m).has(idx)) return fail("열린 칸 바로 옆 칸만 열 수 있어요.");
  if (exploreLeft(st, a) <= 0) return fail(`탐험은 하루 ${exploreStepsOf(st)}번까지예요. 내일 또 와요!`);
  const today = kst().date;
  if (!a.exploreDay || a.exploreDay.date !== today) a.exploreDay = { date: today, n: 0 };
  a.exploreDay.n++;
  const type = m.cells[idx], c = EXPLORE_CELLS[type];
  let got = "";
  if (type === "box") { const k = (Number(a.cleared) || 0) >= 6 ? "h" : "n"; boxAdd(a, k, 1); got = EQ_BOXES[k].emoji + " " + EQ_BOXES[k].name + " 1"; }
  else if (type === "mats") { const ms = exploreMats(st, a, 3); for (const k of Object.keys(ms)) matAdd(a, k, ms[k]); got = Object.keys(ms).map(k => BB.MATERIALS[k].name + " " + ms[k]).join(" · "); }
  else if (type === "stone") { const n = 3 + Math.floor(Math.random() * 3); a.stones += n; got = "강화석 " + n; }
  else if (type === "shop") { a.potions.hp = (Number(a.potions.hp) || 0) + 1; a.potions.power = (Number(a.potions.power) || 0) + 1; got = "체력 물약 1 · 힘 물약 1"; }
  else if (type === "trap") got = "아무것도 없었어요";
  else if (type === "boss") {   // 👑 모둠 모두에게
    const mem = groupMembers(st, g), shard = tgOn(st) ? 3 : 0;
    for (const x of mem) { const b = advOf(st, x.id); boxAdd(b, "h", 1); b.stones += 10; if (shard) matAdd(b, "tgshard", shard); if (x.id !== stu.id) newsPush(st, x.id, "🗺️", `${stu.nickname}님이 모둠 지도 보스를 찾았어요! 💎 고급 상자 1 · 강화석 10${shard ? " · 초월 조각 " + shard : ""}`); }
    m.done = true; got = `모둠 모두 💎 고급 장비 상자 1 · 강화석 10${shard ? " · 🌟 초월 조각 " + shard : ""}`;
  }
  m.open[idx] = { by: stu.nickname, at: kst().datetime, got };
  m.log.push({ at: kst().datetime, by: stu.nickname, icon: c.icon, name: c.name, got }); if (m.log.length > 30) m.log = m.log.slice(-30);
  return { mutated: true, ...ok({ type, icon: c.icon, name: c.name, got, boss: type === "boss" }) };
}
'''
body = rep(body, '''function advTeacherRows(st) {''', NEW + '''function advTeacherRows(st) {''')

# ════════════ 3. 교사 화면 ════════════
tea = rep(tea, '''    ["transcendGearEnabled", "🌟 초월 단계(8단) 장비",''', '''    ["towerEnabled", "🗼 초월의 탑", "한 주 동안 한 층씩 오르는 도전 던전 · 월요일에 1층부터 · 반 순위 (돈 보상 없음)", "village:dg", "dungeonEnabled", 1],
    ["exploreEnabled", "🗺️ 모둠 탐험 지도", "모둠마다 한 주에 지도 한 장 · 하루 몇 칸씩 열고, 보스 칸을 찾으면 모둠 모두 보상 (모둠이 정해져 있어야 해요)", "village:dg", "dungeonEnabled", 1],
    ["transcendGearEnabled", "🌟 초월 단계(8단) 장비",''')
tea = rep(tea, '''<input id="tvDgTg" type="number" min="0" max="50"></label>''', '''<input id="tvDgTg" type="number" min="0" max="50"></label>
          <label>🌟 8단 장비 하나를 만드는 데 드는 초월 조각 (개, 기본 40) — 조각은 시간 너머 던전 보스·고급/전설 상자·초월의 탑·탐험 지도에서만<input id="tvDgTgShard" type="number" min="5" max="500"></label>
          <label>🗼 초월의 탑 하루 도전 횟수 (번, 기본 3)<input id="tvDgTower" type="number" min="0" max="10"></label>
          <label>🗺️ 모둠 탐험 지도 하루 탐험 횟수 (학생마다, 기본 2)<input id="tvDgExplore" type="number" min="0" max="10"></label>''')
tea = rep(tea, '''$("tvDgTg").value = dg.tgRate != null ? dg.tgRate : 3;''', '''$("tvDgTg").value = dg.tgRate != null ? dg.tgRate : 3; $("tvDgTgShard").value = dg.tgShardNeed != null ? dg.tgShardNeed : 40; $("tvDgTower").value = dg.towerPerDay != null ? dg.towerPerDay : 3; $("tvDgExplore").value = dg.exploreSteps != null ? dg.exploreSteps : 2;''')
tea = rep(tea, '''transcendGearRate:$("tvDgTg").value,''', '''transcendGearRate:$("tvDgTg").value, tgShardNeed:$("tvDgTgShard").value, towerPerDay:$("tvDgTower").value, exploreSteps:$("tvDgExplore").value,''')

# ════════════ 4. 학생 화면 ════════════
stu = rep(stu, '''    <div id="vAdv" class="hidden">
      <div id="vResume"></div>''', '''    <div id="vAdv" class="hidden">
      <div id="vResume"></div>
      <div id="vTower" class="card vtower hidden"></div>
      <div id="vExplore" class="card vexplore hidden"></div>''')
stu = rep(stu, '''      <div class="card">
        <h3>🎒 내 장비 <span id="vBagCount"''', '''      <div id="vTgDex" class="card hidden"></div>
      <div class="card">
        <h3>🎒 내 장비 <span id="vBagCount"''')
stu = rep(stu, '''function renderAdv(){
  const v = vill.d, a = v.adv; if(!a) return;''', '''function renderAdv(){
  const v = vill.d, a = v.adv; if(!a) return;
  try { vTowerRender(a); vExploreRender(a); vTgDexRender(a); } catch(e) { console.error(e); }   // 46차''')
STU_JS = r'''
// ══════════ 46차: 🗼 초월의 탑 · 🗺️ 모둠 탐험 지도 · 📖 초월 도감 ══════════
function vTowerRender(a){
  const el = $("vTower"), t = a.tower; if(!el) return;
  if(!t){ el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  const n = t.next, rw = n.reward, can = vCanAdv() && t.left > 0 && !a.battle && t.floor < t.max;
  const rws = ["💎 강화석 +" + rw.stones].concat(rw.box ? [(rw.box === "s" ? "👑 전설" : "💎 고급") + " 장비 상자"] : [], rw.shard ? ["🌟 초월 조각 +" + rw.shard] : []);
  el.innerHTML = `<div class="vtw-head"><img src="/tower.png" alt=""><div><h3>🗼 초월의 탑 <small>이번 주 ${t.floor}층 · 최고 ${t.best}층</small></h3>` +
    `<p class="vhint" style="margin:2px 0 0">월요일마다 1층부터! 보스를 물리치면 한 층 올라가요. 오늘 남은 도전 <b>${t.left}/${t.perDay}</b></p></div></div>` +
    `<div class="vtw-next"><b>${n.floor}층</b> · ${esc(n.dungeon)} 몬스터${n.hard > 100 ? " (" + n.hard + "% 강함)" : ""} · 추천 전투력 ${fmt(n.power)}${a.power >= n.power ? " 👍" : ""}<br><small>넘으면: ${rws.join(" · ")}</small></div>` +
    `<button class="vbig" onclick="vTowerGo()"${can ? "" : " disabled"}>${t.floor >= t.max ? "꼭대기 도착!" : t.left > 0 ? n.floor + "층 도전하기" : "오늘은 끝! 내일 또 와요"}</button>` +
    (t.rank.length ? `<div class="vtw-rank"><span>🏆 이번 주 순위</span>${t.rank.map((r,i)=>`<i class="${r.me ? "me" : ""}">${["🥇","🥈","🥉","4","5"][i]} ${esc(r.nickname)} <b>${r.floor}층</b></i>`).join("")}</div>` : "") +
    (t.champ ? `<p class="vhint" style="margin:6px 0 0">👑 지난주 탑의 왕: <b>${esc(t.champ.nickname)}</b> (${t.champ.floor}층)</p>` : "");
}
async function vTowerGo(){
  const t = vill.d.adv.tower; if(!t) return;
  if(!confirm(`🗼 초월의 탑 ${t.next.floor}층에 도전할까요? (오늘 ${t.left}번 남음 · 던전 행동력은 쓰지 않아요)`)) return;
  const r = await api("/api/student/village/adv/tower/start", {auth:auth()});
  if(vApply(r, null)) vbOpen(r.battle, []);
}
function vExploreRender(a){
  const el = $("vExplore"), x = a.explore; if(!el) return;
  if(!x){ el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  if(x.noGroup){ el.innerHTML = `<h3>🗺️ 모둠 탐험 지도</h3><p class="vhint">아직 모둠이 없어요. 선생님이 모둠을 정해 주면 모둠 친구들과 함께 지도를 탐험할 수 있어요.</p>`; return; }
  const can = vCanAdv() && x.left > 0;
  el.innerHTML = `<div class="vtw-head"><img src="/explore-map.png" alt=""><div><h3>🗺️ ${esc(x.group)}모둠 탐험 지도 ${x.done ? "<small>👑 보스 발견!</small>" : ""}</h3>` +
    `<p class="vhint" style="margin:2px 0 0">🚩에서 시작해 옆 칸을 열어요. 👑 보스 칸을 찾으면 모둠 친구 ${x.members}명 모두 보상! 오늘 남은 탐험 <b>${x.left}/${x.perDay}</b></p></div></div>` +
    `<div class="vexp-grid" style="grid-template-columns:repeat(${x.n},1fr)">` + x.cells.map((c,i)=> c.open
      ? `<div class="vexp-c open t-${c.type}" title="${esc((c.by ? c.by + " · " : "") + (c.got || ""))}">${c.icon}</div>`
      : c.near ? `<button class="vexp-c near" onclick="vExploreStep(${i})"${can ? "" : " disabled"}>❔</button>` : `<div class="vexp-c fog">🌫️</div>`).join("") + `</div>` +
    (x.log.length ? `<div class="vexp-log">${x.log.map(l=>`<div>${l.icon} <b>${esc(l.by)}</b> · ${esc(l.name)}${l.got ? " — " + esc(l.got) : ""}</div>`).join("")}</div>` : "");
}
async function vExploreStep(i){
  const r = await api("/api/student/village/adv/explore/step", {auth:auth(), idx:i});
  if(!vApply(r, null)) return;
  vModal(`<h3>${r.icon} ${esc(r.name)}</h3><p style="font-size:15px">${r.boss ? "🎉 모둠 지도 보스를 찾았어요!<br>" : ""}${esc(r.got)}</p><button class="vbig" onclick="vModalClose()">확인</button>`);
  if(r.boss) confetti();
}
function vTgDexRender(a){
  const el = $("vTgDex"), x = a.tgDex; if(!el) return;
  if(!x){ el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  el.innerHTML = `<h3>📖 초월 도감 <span style="color:var(--muted);font-weight:600;font-size:13px">${x.n}/${x.total}종</span></h3>` +
    `<div class="vtgdex">${x.types.map(t=>`<div class="${t.have ? "have" : ""}" title="${esc(t.name)}"><img src="/eq-${t.key}.png" alt=""><small>${t.have ? esc(t.name) : "???"}</small></div>`).join("")}</div>` +
    `<div class="vtgdex-rw">${x.rewards.map(r=>`<div><span>${r.n}종 모으면: ${esc(r.text)}</span><button onclick="vTgDexClaim(${r.n})"${r.can ? "" : " disabled"}>${r.done ? "받음 ✅" : "받기"}</button></div>`).join("")}</div>` +
    (a.tgShardNeed ? `<p class="vhint" style="margin:6px 0 0">🌟 초월 조각 ${vMatCount(a, "tgshard")}/${a.tgShardNeed}개 — 다 모으면 [🛠️ 공방]에서 원하는 8단 장비를 만들 수 있어요.</p>` : "");
}
async function vTgDexClaim(n){
  const r = await api("/api/student/village/adv/tgdex/claim", {auth:auth(), n});
  if(vApply(r, null)){ vModal(`<h3>📖 초월 도감 보상!</h3><p>${esc(r.text)}</p><button class="vbig" onclick="vModalClose()">확인</button>`); confetti(); }
}
'''
stu = rep(stu, '''function vIsTg(type){''', STU_JS + '''function vIsTg(type){''')
# 전투창 첫 줄 · 결과창
stu = rep(stu, '''  $("vbMeImg").src = vHeroSrc(vill.d && vill.d.adv ? vill.d.adv.hero : "hero");
  vbWear();''', '''  if(setup.tower && !actions.length) vb.log = [`🗼 <b>초월의 탑 ${setup.tower}층</b>에 올라왔어요! 보스를 물리치면 다음 층이 열려요.`];   // 46차
  $("vbMeImg").src = vHeroSrc(vill.d && vill.d.adv ? vill.d.adv.hero : "hero");
  vbWear();''')
stu = rep(stu, '''  const title = { win:"🎉 던전 정복!",''', '''  let title = { win:"🎉 던전 정복!",''')
stu = rep(stu, '''  const msg = r.result === "win" ? esc(r.dungeon) + " 던전의 보스까지 물리쳤어요!"''', '''  let msg = r.result === "win" ? esc(r.dungeon) + " 던전의 보스까지 물리쳤어요!"''')
stu = rep(stu, '''  const notes = [];
  if(r.petEgg)''', '''  const notes = [];
  if(r.tower){ title = r.tower.up ? "🗼 " + r.tower.floor + "층 돌파!" : title; msg = r.tower.up ? "초월의 탑 " + r.tower.floor + "층 보스를 물리쳤어요! (이번 주 " + r.tower.now + "층 · 최고 " + r.tower.best + "층)" : msg; notes.push("🗼 오늘 남은 탑 도전 " + r.tower.left + "번"); }
  if(r.tgShard) notes.push("🌟 초월 조각 +" + r.tgShard + " (모아서 [🛠️ 공방]에서 8단 장비를 만들어요)");
  if(r.petEgg)''')
# 상자 결과에 조각
stu = rep(stu, '''  if(["epic","legend","transcend"].includes(r.item.grade) || vIsTg(r.item.type)) confetti();''', '''  if(r.tgShard) toast("🌟 초월 조각 +1");
  if(["epic","legend","transcend"].includes(r.item.grade) || vIsTg(r.item.type)) confetti();''')
CSS = '''.vtower,.vexplore{background:linear-gradient(135deg,#fff7fc,#f4f0ff)}
.vtw-head{display:flex;gap:10px;align-items:center}.vtw-head img{width:56px;height:56px;flex:none}.vtw-head h3{margin:0}.vtw-head h3 small{font-size:12.5px;color:var(--muted);font-weight:600;margin-left:4px}
.vtw-next{margin:10px 0;padding:10px 12px;border-radius:12px;background:#fff;border:1.5px solid #ead9ff;font-size:14px;line-height:1.5}.vtw-next small{color:var(--muted)}
.vtw-rank{margin-top:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px}.vtw-rank span{font-weight:800}.vtw-rank i{font-style:normal;background:#fff;border-radius:10px;padding:3px 8px;border:1px solid #eee}.vtw-rank i.me{border-color:#e64980;color:#c2255c}
.vexp-grid{display:grid;gap:5px;margin:10px auto 6px;max-width:330px}.vexp-c{aspect-ratio:1;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:24px;border:0;padding:0}
.vexp-c.fog{background:#d9d4e8;opacity:.75}.vexp-c.open{background:#fff;border:1.5px solid #ead9ff}.vexp-c.t-boss{background:#fff3bf;border-color:#f59f00}.vexp-c.t-start{background:#e6fcf5}
.vexp-c.near{background:#b197fc;color:#fff;cursor:pointer;box-shadow:0 2px 0 #7950f2}.vexp-c.near:disabled{background:#cfc4f5;box-shadow:none;cursor:default}
.vexp-log{font-size:12.5px;color:var(--muted);line-height:1.6;margin-top:6px}
.vtgdex{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.vtgdex div{text-align:center;background:#f5f3fa;border-radius:12px;padding:6px 2px}.vtgdex img{width:52px;height:52px;filter:grayscale(1) brightness(.6);opacity:.45}
.vtgdex div.have{background:linear-gradient(135deg,#fff0f7,#f3edff)}.vtgdex div.have img{filter:none;opacity:1}.vtgdex small{display:block;font-size:11px;line-height:1.3}
.vtgdex-rw{margin-top:8px;display:flex;flex-direction:column;gap:6px;font-size:13px}.vtgdex-rw div{display:flex;gap:8px;align-items:center;justify-content:space-between}.vtgdex-rw button{flex:none;white-space:nowrap;min-width:64px;margin-right:2px}.vtgdex-rw span{flex:1;min-width:0}
'''
stu = stu.replace('</style>', CSS + '</style>', 1)

# ════════════ 5. 그림 ════════════
asset_line = lines[39]
pre, j = asset_line[:asset_line.index('{')], json.loads(asset_line[asset_line.index('{'):asset_line.rindex('}') + 1])
def put(name, path, size):
    im = Image.open(path).convert('RGBA')
    bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); im = im.crop(bb)
    side = max(im.size); sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    pad = max(2, size // 24); im = sq.resize((size - 2 * pad, size - 2 * pad), Image.LANCZOS); sq = Image.new('RGBA', (size, size), (0, 0, 0, 0)); sq.paste(im, (pad, pad))
    b = io.BytesIO(); sq.save(b, 'WEBP', quality=90, method=6)
    j[name] = {"type": "image/webp", "b64": base64.b64encode(b.getvalue()).decode()}
put('mat-tgshard.png', D + 'canva/tgshard.png', 64)
put('tower.png', D + 'canva/tower.png', 112)
put('explore-map.png', D + 'canva/explore-map.png', 112)
new_asset = pre + json.dumps(j, ensure_ascii=False, separators=(',', ':')) + asset_line[asset_line.rindex('}') + 1:]

def pack(m, html):
    return m.group(1) + base64.b64encode(gzip.compress(html.encode('utf-8'), 9, mtime=0)).decode() + m.group(3)
out = body.split('\n')
assert out[36].startswith('const STUDENT_HTML') and out[37].startswith('const TEACHER_HTML') and out[39].startswith('const BANK_ASSETS')
out[36] = pack(m_stu, stu); out[37] = pack(m_tea, tea); out[39] = new_asset
open(D + 'new46.js', 'w', encoding='utf-8', newline='').write('\n'.join(out))
open(D + 'student.46.html', 'w', encoding='utf-8').write(stu)
open(D + 'teacher.46.html', 'w', encoding='utf-8').write(tea)
print('OK', len('\n'.join(out)))

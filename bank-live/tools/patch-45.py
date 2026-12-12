# 학급은행 배포본(deployed.js)에 45차 변경을 적용해 new.js 를 만든다.
#  1) 꾸미기 재료 밸런스: 깃털 공급↑ · 물감 공급↓ · 물감→깃털 바꾸기 · 소모품 재료 조정
#  2) 🌟 초월 단계(8단) 장비 8종 — 던전(시간 너머 던전 보스)·장비 상자(고급·전설)에서만, 선생님 스위치
import re, json, base64, gzip, io, sys
from PIL import Image

import os
D = os.environ.get('BANK_WORK', '/tmp/bank-work/')   # 작업 폴더: deployed.js · canva/*.png 를 여기에 둔다
src = open(D + 'deployed.js', encoding='utf-8').read()
lines = src.split('\n')

def rep(s, old, new, cnt=1):
    n = s.count(old)
    if n != cnt:
        sys.exit(f'[실패] {n}회 발견 (기대 {cnt}): {old[:90]!r}')
    return s.replace(old, new)

# ── 화면 꺼내기 ──
def unpack(ln):
    m = re.match(r'(const \w+ = \{gz:")([^"]+)("\};?\s*)$', lines[ln - 1])
    return m, gzip.decompress(base64.b64decode(m.group(2))).decode('utf-8')
m_stu, stu = unpack(37)
m_tea, tea = unpack(38)

# 서버 코드 = 37·38·40번째 줄(화면·그림)을 뺀 나머지
body = src

# ════════════ 1. 전투 규칙(battle.js) ════════════
body = rep(body, '''{ key: "transcend", name: "초월", mult: 5.5, color: "#e64980", stones: 30 },   // ✨ 14차: 레전드를 초월시켜야만 얻음 (상자·던전에서는 안 나옴)''',
 '''{ key: "transcend", name: "초월", mult: 5.5, color: "#e64980", stones: 30 },   // ✨ 14차: 레전드를 초월시켜야만 얻음 (상자·던전에서는 안 나옴) · 45차 '8단 초월 장비'(아이템 단계)와는 다른 것''')

T8 = '''    gearcharm: { slot: "acc", name: "황금 톱니 부적", tier: 6, stats: { luck: 14, atk: 6, def: 2 } },
    // 45차: 🌟 8단 초월 장비 — 선생님이 '초월 단계 장비'를 켜면 시간 너머 던전 보스·고급/전설 장비 상자에서만 (뽑기·제작·가게·교사 지급 제외)
    prismblade: { slot: "weapon", name: "초월 프리즘 대검", tier: 8, dropOnly: true, tg: true, stats: { atk: 40, luck: 6 } },
    starchalk: { slot: "weapon", name: "별빛 분필 지팡이", tier: 8, dropOnly: true, tg: true, stats: { atk: 37, def: 6, hp: 10 } },
    angelmail: { slot: "body", name: "천사 날개 갑옷", tier: 8, dropOnly: true, tg: true, stats: { def: 24, hp: 96, luck: 4 } },
    galaxyrobe: { slot: "body", name: "은하수 로브", tier: 8, dropOnly: true, tg: true, stats: { def: 21, hp: 106, luck: 6 } },
    halocrown: { slot: "head", name: "천사 고리 왕관", tier: 8, dropOnly: true, tg: true, stats: { hp: 92, luck: 12, def: 3 } },
    sunhelm: { slot: "head", name: "태양 투구", tier: 8, dropOnly: true, tg: true, stats: { hp: 100, def: 6, atk: 3 } },
    infinitycharm: { slot: "acc", name: "무한의 목걸이", tier: 8, dropOnly: true, tg: true, stats: { luck: 20, atk: 12, def: 4 } },
    rainbowwing: { slot: "acc", name: "무지개 날개 브로치", tier: 8, dropOnly: true, tg: true, stats: { luck: 19, atk: 13, hp: 14 } },'''
body = rep(body, '''    gearcharm: { slot: "acc", name: "황금 톱니 부적", tier: 6, stats: { luck: 14, atk: 6, def: 2 } },''', T8)

# ── 재료 드롭 밸런스 (45차): 깃털 늘리고 물감 줄이기 ──
# 7 컴퓨터실: 몬스터 물감 0.3 → 깃털 0.3
body = rep(body, '''["glass", 0.3, 1, 1], ["paint", 0.3, 1, 1]], boss: [["crystal", 1, 1, 2], ["rainbow", 1, 1, 1], ["glass", 1, 1, 2]] } },''',
 '''["glass", 0.3, 1, 1], ["feather", 0.3, 1, 1]], boss: [["crystal", 1, 1, 2], ["rainbow", 1, 1, 1], ["glass", 1, 1, 2]] } },''')
# 9 미술실: 물감 몬스터 0.5×1~2 → 0.3×1, 깃털 0.35 추가 · 보스 물감 2~3 → 1, 깃털 1~2 추가
body = rep(body, '''["sand", 0.15, 1, 1], ["paint", 0.5, 1, 2]], boss: [["sand", 1, 1, 1], ["crystal", 1, 1, 2], ["paint", 1, 2, 3]] } },''',
 '''["sand", 0.15, 1, 1], ["paint", 0.3, 1, 1], ["feather", 0.35, 1, 1]], boss: [["sand", 1, 1, 1], ["crystal", 1, 1, 2], ["paint", 1, 1, 1], ["feather", 1, 1, 2]] } },''')
# 10 방송실: 몬스터 깃털 0.3 추가
body = rep(body, '''["sand", 0.25, 1, 1], ["glass", 0.4, 1, 1]], boss: [["sand", 1, 1, 2], ["rainbow", 1, 1, 2], ["glass", 1, 1, 2]] } },''',
 '''["sand", 0.25, 1, 1], ["glass", 0.4, 1, 1], ["feather", 0.3, 1, 1]], boss: [["sand", 1, 1, 2], ["rainbow", 1, 1, 2], ["glass", 1, 1, 2]] } },''')
# 15 용암 대장간: 몬스터 물감 0.4 → 깃털 0.4 + 물감 0.2
body = rep(body, '''["crystal", 0.7, 1, 2], ["paint", 0.4, 1, 1], ["lavacore", 0.5, 1, 1]]''',
 '''["crystal", 0.7, 1, 2], ["feather", 0.4, 1, 1], ["paint", 0.2, 1, 1], ["lavacore", 0.5, 1, 1]]''')
# 17 공룡 화석 박물관(뼈다귀 익룡): 몬스터 물감 0.4 → 깃털 0.4
body = rep(body, '''["plank", 0.4, 1, 1], ["paint", 0.4, 1, 1], ["amber", 0.5, 1, 1]]''',
 '''["plank", 0.4, 1, 1], ["feather", 0.4, 1, 1], ["amber", 0.5, 1, 1]]''')

# ════════════ 2. 서버 ════════════
# 기본 설정값
body = rep(body, '''  if (s.transcendEnabled == null) s.transcendEnabled = false;        // ✨ 초월 장비 (선생님이 켜야)''',
 '''  if (s.transcendEnabled == null) s.transcendEnabled = false;        // ✨ 초월 장비 (선생님이 켜야)
  if (s.transcendGearEnabled == null) s.transcendGearEnabled = false;   // 🌟 45차: 8단 초월 장비가 던전·상자에서 나오기 (선생님이 켜야)
  if (!(Number(s.transcendGearRate) >= 0)) s.transcendGearRate = 3;     // 🌟 45차: 초월 장비 확률 (%) — 전설 상자·던전 보스 장비는 이 값, 고급 상자는 절반''')
# 기능 스위치
body = rep(body, '''  enhanceExtraEnabled: false,   // 43차''', '''  transcendGearEnabled: false,   // 45차 🌟 8단 초월 장비 (던전·상자에서만, 선생님이 켜야)
  enhanceExtraEnabled: false,   // 43차''')
# 설정 저장 (숫자)
body = rep(body, '''num("legendBoxT7Rate", 0, 100, true); num("dungeonBoxRate", 0, 100, true);''',
 '''num("legendBoxT7Rate", 0, 100, true); num("transcendGearRate", 0, 50, true); num("dungeonBoxRate", 0, 100, true);''')
# 교사 화면으로 보내는 값
body = rep(body, '''      legendT7Rate: legendT7RateOf(st),''', '''      legendT7Rate: legendT7RateOf(st), tgRate: tgRateOf(st), tgOn: tgOn(st),''')

# 상자: 고급·전설 상자 단계 확률에 8단을 끼워 넣는다 (화면에 보이는 확률과 실제 굴림이 같은 표를 쓴다)
body = rep(body, '''function boxTierOdds(st, kind) {
  if (kind !== "s") return BOX_TIER_ODDS[kind];''', '''// 🌟 45차: 8단 초월 장비 — 선생님이 켜면 던전(시간 너머 던전 보스 장비)·장비 상자(고급·전설)에서만 나온다
const TG_TIER = 8;
function tgOn(st) { return st.settings.transcendGearEnabled === true; }
function tgRateOf(st) { const v = Number(st.settings.transcendGearRate); return Number.isFinite(v) && st.settings.transcendGearRate !== "" && st.settings.transcendGearRate != null ? Math.max(0, Math.min(50, v)) : 3; }
function tgBoxRate(st, kind) { return !tgOn(st) ? 0 : kind === "s" ? tgRateOf(st) : kind === "h" ? tgRateOf(st) / 2 : 0; }
function boxTierOdds(st, kind) {
  const base = boxTierOddsBase(st, kind), r = tgBoxRate(st, kind);
  if (!(r > 0)) return base;
  const o = {};   // 나머지(100-r)를 원래 비율대로 나눔
  for (const t of Object.keys(base)) { const p = Math.round(base[t] * (100 - r) / 100 * 10) / 10; if (p > 0) o[t] = p; }
  o[TG_TIER] = r;
  return o;
}
function boxTierOddsBase(st, kind) {
  if (kind !== "s") return BOX_TIER_ODDS[kind];''')
body = rep(body, '''//   초월(transcend)은 상자에서 나오지 않는다.''', '''//   초월 '등급'(transcend)은 상자에서 나오지 않는다. 45차 '8단 초월 장비'(아이템 단계)는 선생님이 켜면 고급·전설 상자에서 나온다.''')

# 던전 보스 장비: 시간 너머 던전(12~)에서 켜져 있으면 일정 확률로 8단
body = rep(body, '''        const tier = dg.tiers[Math.floor(rr() * dg.tiers.length)];
        const types = Object.keys(BB.ITEMS).filter(k => BB.ITEMS[k].tier === tier);''',
 '''        let tier = dg.tiers[Math.floor(rr() * dg.tiers.length)];
        if (tgOn(st) && dn >= DEEP_FROM && rr() * 100 < tgRateOf(st)) tier = TG_TIER;   // 🌟 45차: 초월 장비
        const types = Object.keys(BB.ITEMS).filter(k => BB.ITEMS[k].tier === tier);''')

# 교사 지급: 초월 장비는 던전·상자에서만 → 목록에서 빼고, 요청이 와도 거절
body = rep(body, '''items: Object.keys(BB.ITEMS).filter(k => deepOn(st) || BB.ITEMS[k].tier < DEEP_TIER).map(''',
 '''items: Object.keys(BB.ITEMS).filter(k => !BB.ITEMS[k].tg && (deepOn(st) || BB.ITEMS[k].tier < DEEP_TIER)).map(''')
body = rep(body, '''    if (it && it.tier >= DEEP_TIER && !deepOn(st)) return fail("시간 너머 던전을 켜야 7단 장비를 줄 수 있어요.");''',
 '''    if (it && it.tg) return fail("🌟 초월 장비는 던전과 장비 상자에서만 나와요.");
    if (it && it.tier >= DEEP_TIER && !deepOn(st)) return fail("시간 너머 던전을 켜야 7단 장비를 줄 수 있어요.");''')

# 분해: 8단 재료 묶음
body = re.sub(r'(const BREAK_POOL = \{[^\n]*\n[^\n]*?\] )\};', lambda m: m.group(1) + ''', 8: ["cloudpuff", "pearl", "icecore", "lavacore", "starpiece", "amber", "dreamshard", "crystal", "rainbow", "sand", "feather", "glass"] };''', body, count=1)
assert '8: ["cloudpuff"' in body, 'BREAK_POOL 8 실패'

# 학생 던전 화면: 초월 장비가 나올 수 있는 던전 표시
body = rep(body, '''      boxes: [...new Set(d.tiers.map(boxKey))].map(k => ({ key: k, name: EQ_BOXES[k].name, emoji: EQ_BOXES[k].emoji })),
      hardCleared''', '''      boxes: [...new Set(d.tiers.map(boxKey))].map(k => ({ key: k, name: EQ_BOXES[k].name, emoji: EQ_BOXES[k].emoji })),
      tg: tgOn(st) && d.id >= DEEP_FROM ? tgRateOf(st) : 0,   // 🌟 45차
      hardCleared''')

# ── 재료 소비처 (45차) ──
body = rep(body, '''  { key: "charm-pen", name: "🪶 깃털 펜", emoji: "🪶", need: { feather: 3, paint: 2 },''',
 '''  { key: "charm-pen", name: "🪶 깃털 펜", emoji: "🪶", need: { feather: 2, paint: 3 },''')
body = rep(body, '''  { key: "charm-box", name: "🧿 상자 부적", emoji: "🧿", need: { glass: 2, feather: 2, iron: 1 },''',
 '''  { key: "charm-box", name: "🧿 상자 부적", emoji: "🧿", need: { glass: 2, feather: 1, paint: 2, iron: 1 },''')
# 물감 → 깃털: 깃털 1 → (교환소 아래로) 판자 2 → 물감 4 이므로 물감 5 → 깃털 1 이면 돌려서 불어나지 않음
body = rep(body, '''  { key: "exchange-crystal", name: "강화석 2개",''',
 '''  // 🪶 45차: 남는 물감 → 깃털 (깃털 1을 교환소에서 내리면 물감 4 → 물감 5로 깃털 1이라 돌려도 불어나지 않음)
  { key: "exchange-feather", name: "깃털 1개", emoji: "🪶", need: { paint: 5 }, give: { mat: "feather", n: 1 }, desc: "남는 물감 방울을 깃털로 바꿔요.", exchange: true },
  { key: "exchange-crystal", name: "강화석 2개",''')

# ════════════ 3. 교사 화면 ════════════
tea = rep(tea, '''    ["transcendEnabled", "✨ 초월 장비", "레전드 +5 장비를 귀한 재료로 한 단계 위 '초월'로", "village:dg", "enhanceEnabled", 1],''',
 '''    ["transcendEnabled", "✨ 초월 장비", "레전드 +5 장비를 귀한 재료로 한 단계 위 '초월'로", "village:dg", "enhanceEnabled", 1],
    ["transcendGearEnabled", "🌟 초월 단계(8단) 장비", "8단 장비 8종이 던전(구름 정원부터 보스)·고급/전설 장비 상자에서만 나와요 · 확률은 [던전 설정]에서", "village:dg", "dungeonEnabled", 1],''')
tea = rep(tea, '''          <label>👑 전설 장비 상자에서 7단 장비가 나올 확률 (%, 기본 15 · 시간 너머 던전이 켜져 있을 때만)<input id="tvDgLegendT7" type="number" min="0" max="100"></label>''',
 '''          <label>👑 전설 장비 상자에서 7단 장비가 나올 확률 (%, 기본 15 · 시간 너머 던전이 켜져 있을 때만)<input id="tvDgLegendT7" type="number" min="0" max="100"></label>
          <label>🌟 초월 단계(8단) 장비 확률 (%, 기본 3 · 최대 50) — 전설 상자·구름 정원부터 보스 장비는 이 값, 고급 상자는 절반 · [기능 켜기]에서 켜야 나와요<input id="tvDgTg" type="number" min="0" max="50"></label>''')
tea = rep(tea, '''$("tvDgLegendT7").value = dg.legendT7Rate != null ? dg.legendT7Rate : 15;''',
 '''$("tvDgLegendT7").value = dg.legendT7Rate != null ? dg.legendT7Rate : 15; $("tvDgTg").value = dg.tgRate != null ? dg.tgRate : 3;''')
tea = rep(tea, '''legendBoxT7Rate:$("tvDgLegendT7").value,''', '''legendBoxT7Rate:$("tvDgLegendT7").value, transcendGearRate:$("tvDgTg").value,''')

# ════════════ 4. 학생 화면 ════════════
# 던전 카드: 🌟 표시
stu = rep(stu, '''${(d.boxes || []).length ? `<span class="vdg-seed" title="${d.boxes.map(x=>esc(x.name)).join(", ")}">${d.boxes.map(x=>esc(x.emoji)).join("")}</span>` : ""}</div></div>`''',
 '''${(d.boxes || []).length ? `<span class="vdg-seed" title="${d.boxes.map(x=>esc(x.name)).join(", ")}">${d.boxes.map(x=>esc(x.emoji)).join("")}</span>` : ""}${d.tg ? `<span class="vdg-seed vtg-badge" title="보스 장비가 ${d.tg}% 확률로 8단 초월 장비">🌟</span>` : ""}</div></div>`''')
# 전투 결과: 초월 장비면 강조
stu = rep(stu, '''<div style="font-size:12px;font-weight:800;color:${g.color}">✨ 새 장비! ${esc(g.name)}</div>''',
 '''<div style="font-size:12px;font-weight:800;color:${g.color}">${vIsTg(r.item.type) ? "🌟 초월 단계 장비! " : "✨ 새 장비! "}${esc(g.name)}</div>''')
# 상자 결과
stu = rep(stu, '''✨ ${r.tier ? r.tier + "단 · " : ""}${esc(g.name)}</div>''', '''${vIsTg(r.item.type) ? "🌟 초월 단계 · " : "✨ "}${r.tier ? r.tier + "단 · " : ""}${esc(g.name)}</div>''')
stu = rep(stu, '''  if(["epic","legend","transcend"].includes(r.item.grade)) confetti();''', '''  if(["epic","legend","transcend"].includes(r.item.grade) || vIsTg(r.item.type)) confetti();''')
# 가방 카드: 무지개 테두리
stu = rep(stu, '''${i.grade === "transcend" ? " trans" : ""}" style="border-color:${g.color}">''', '''${i.grade === "transcend" ? " trans" : ""}${vIsTg(i.type) ? " vtg" : ""}" style="border-color:${g.color}">''')
stu = rep(stu, '''function vDropIcons(id){''', '''function vIsTg(type){ const it = BBX.ITEMS[type]; return !!(it && it.tg); }   // 🌟 45차 8단 초월 장비
function vDropIcons(id){''')
# 스타일
stu = rep(stu, '</style>', '''.vitem.vtg{box-shadow:0 0 0 2px #fff,0 0 0 4px #ff8fc7,0 0 14px rgba(230,73,128,.45);background:linear-gradient(135deg,#fff0f7,#f3edff 50%,#eafaf3)}
.vtg-badge{background:linear-gradient(90deg,#ff8fc7,#ffd86b,#8fc8ff);border-radius:8px;padding:0 3px}
</style>''', cnt=2)

# ════════════ 5. 그림 ════════════
asset_line = lines[39]
pre, j = asset_line[:asset_line.index('{')], json.loads(asset_line[asset_line.index('{'):asset_line.rindex('}') + 1])
for k in ["prismblade", "starchalk", "angelmail", "galaxyrobe", "halocrown", "sunhelm", "infinitycharm", "rainbowwing"]:
    im = Image.open(D + 'canva/' + k + '.png').convert('RGBA')   # Canva 생성 → 배경 제거한 그림
    bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); im = im.crop(bb)
    side = max(im.size); sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    im = sq.resize((88, 88), Image.LANCZOS); sq = Image.new('RGBA', (96, 96), (0, 0, 0, 0)); sq.paste(im, (4, 4)); im = sq
    b = io.BytesIO(); im.save(b, 'WEBP', quality=90, method=6)
    j['eq-' + k + '.png'] = {"type": "image/webp", "b64": base64.b64encode(b.getvalue()).decode()}
new_asset = pre + json.dumps(j, ensure_ascii=False, separators=(',', ':')) + asset_line[asset_line.rindex('}') + 1:]

# ════════════ 다시 묶기 ════════════
def pack(m, html):
    return m.group(1) + base64.b64encode(gzip.compress(html.encode('utf-8'), 9, mtime=0)).decode() + m.group(3)
out = body.split('\n')
assert out[36].startswith('const STUDENT_HTML') and out[37].startswith('const TEACHER_HTML') and out[39].startswith('const BANK_ASSETS')
out[36] = pack(m_stu, stu); out[37] = pack(m_tea, tea); out[39] = new_asset
open(D + 'new.js', 'w', encoding='utf-8', newline='').write('\n'.join(out))
open(D + 'student.new.html', 'w', encoding='utf-8').write(stu)
open(D + 'teacher.new.html', 'w', encoding='utf-8').write(tea)
print('OK', len('\n'.join(out)))

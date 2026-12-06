# -*- coding: utf-8 -*-
"""
daramnote.com 첫 화면에 넣을 앱 목록(초기값)을 만드는 스크립트.
  python3 seed.py  → seed.json 생성
한 번 배포한 뒤에는 관리자 모드에서 고친 내용이 KV에 저장되므로,
이 파일은 '처음 상태'를 만들 때만 쓰임.
"""
import json

W = "https://{}.dasooni.workers.dev/"
GH = "https://dasooni-jpg.github.io/geulssugi-mirror/{}/"

apps = {}
def app(id, name, icon, color, url, **kw):
    apps[id] = dict(id=id, name=name, icon=icon, color=color, url=url, img="", badge="", adminOnly=False, **kw)
    return id

folders = {}
def folder(id, name, items, adminOnly=False):
    folders[id] = dict(id=id, name=name, items=items, adminOnly=adminOnly)
    return id

# ── 1쪽: 수업·학습 ──────────────────────────────
p1 = [
    app("geulssugi", "글쓰기 거울", "🪞", "blue", GH.format("app")),
    app("engvoca", "매일 영단어", "🔤", "gray", W.format("engvoca10")),
    app("hanja", "오늘의 한자", "漢", "red", W.format("hanja")),
    app("vocab40", "매일 어휘", "📖", "orange", W.format("vocab-40")),
    app("sudam", "수담", "💬", "indigo", W.format("sudam")),
    app("haru", "하루 한 장", "📔", "pink", W.format("haru")),
    app("timemachine", "타임머신 하루", "⏳", "violet", W.format("timemachine")),
    app("typing", "타닥타닥 타자", "⌨️", "teal", GH.format("typing-rain")),
    app("coding", "다람코딩", "🧩", "green", W.format("daram-coding")),
    app("vibe", "다람바이브", "✨", "dark", W.format("vibe-coding")),
    app("opic", "말하는 영어", "🗣️", "cyan", W.format("opic")),
    app("chin", "말하는 중국어", "🀄", "red", W.format("chin")),
]

# ── 2쪽: 학급 운영 · 업무 ──────────────────────────
teacher = folder("f-teacher", "교사용", [
    app("t-daram", "다람연산 교사", "🐿️", "orange", W.format("darammath2") + "teacher.html"),
    app("t-tamsu", "탐수학 교사", "탐", "dark", "https://tamsu.pinkdal1213.workers.dev/teacher.html"),
    app("t-bank", "학급은행 교사", "🏦", "teal", W.format("class-bank") + "teacher.html"),
    app("t-geul", "글쓰기 거울 교사", "🪞", "blue", GH.format("app") + "teacher.html"),
    app("t-vote", "라운드 좋아요 교사", "❤️", "pink", W.format("safety-edu-copier") + "vote/teacher"),
], adminOnly=True)
timetable = folder("f-timetable", "시간표", [
    app("timetable", "전담 시간표", "🗓️", "white", W.format("timetable")),
    app("timetable-b", "시간표(반송)", "🗓️", "white", W.format("timetable-bansong")),
    app("timetable-s", "시간표(신동)", "🗓️", "white", W.format("hssindong")),
])
artifacts = folder("f-artifacts", "클로드 앱", [
    app("pilsa", "오늘의 필사", "✍️", "white", "https://claude.ai/artifact/1x7qmvSovEc5MugFsA8JWH"),
    app("salary", "급여 계산기", "💰", "yellow", "https://claude.ai/artifact/PnnheirYyrYspsoymwSBGs"),
    app("news", "아침 뉴스", "📰", "gray", "https://claude.ai/artifact/7xPFcNXid2Zo4b5bZ68WPM"),
    app("aibrief", "AI 브리핑", "🤖", "indigo", "https://claude.ai/artifact/CAZdUJsCbP7R1jdbPT2Cth"),
])
p2 = [
    app("idea", "아이디어 보드", "💡", "yellow", W.format("lingering-salad-ade5idea-board")),
    app("classon", "교실ON", "📡", "blue", W.format("lingering-frost-5f87") + "#home"),
    app("daheat", "다했숲", "🌳", "green", W.format("daheat")),
    app("garden", "다람가든", "🌷", "pink", W.format("marble-garden")),
    app("mic", "마이크", "🎤", "dark", W.format("mic")),
    app("photo", "사진 편집실", "📷", "gray", W.format("class-photo-studio")),
    app("safety", "안전교육 문구", "🦺", "orange", W.format("safety-edu-copier")),
    app("vote", "라운드 좋아요", "❤️", "pink", W.format("safety-edu-copier") + "vote"),
    app("pdf", "PDF 편집기", "📄", "red", W.format("pdf")),
    app("factcheck", "사실 확인 노트", "🔍", "cyan", W.format("fact-check-note")),
    app("ebook", "e북 공방", "📚", "violet", W.format("ebook")),
    app("classdeco", "교실 꾸미기", "🏫", "teal", W.format("schoolgame")),
    app("eco", "친환경 농업", "🌱", "green", W.format("eco")),
    app("energy", "자원·에너지", "⚡", "yellow", "https://resources-energy-explorer.pages.dev/"),
    app("mindmap", "마인드맵", "🧠", "pink", "https://mind-map-66b.pages.dev/"),
    timetable,
    artifacts,
    teacher,
]

# ── 3쪽: 게임 ──────────────────────────────────
board = folder("f-board", "보드게임", [
    app("chess", "어린이 체스", "♟️", "white", W.format("chess")),
    app("janggi", "장기 한판", "🀄", "orange", W.format("janggi")),
    app("omok", "오목 대회", "⚫", "white", W.format("omok")),
    app("rumicube", "루미큐브", "🎲", "blue", W.format("rumicube")),
])
p3 = [
    board,
    app("kart", "카트 그랑프리", "🏎️", "red", GH.format("kart")),
    app("snake", "뱀 대격돌", "🐍", "green", W.format("snake-clash")),
    app("cathome", "고양이 게임", "🐱", "orange", W.format("cathome")),
    app("schooldash", "학교 대시", "🏃", "blue", W.format("schooldash")),
    app("bolt", "스카이볼트", "🔩", "gray", W.format("boltgame")),
    app("caravan", "컬러 캐러밴", "🎨", "violet", W.format("color-caravan")),
    app("pill", "알약 방어전", "💊", "pink", W.format("shy-dew-40e2")),
    app("pixel", "픽셀 아트", "🖌️", "indigo", W.format("pixel")),
    app("pet", "펫 키우기", "🐾", "yellow", W.format("pet")),
    app("drink", "음료수 합치기", "🥤", "cyan", W.format("drink-merge")),
    app("skysquad", "하늘편대", "✈️", "blue", W.format("skysquad")),
    app("bloodmoon", "핏빛 성역", "🌕", "dark", W.format("bloodmoon")),
    app("foodtycoon", "급식왕 타이쿤", "🍱", "orange", W.format("foodtycoon")),
    app("explore", "다람 탐험대", "🧭", "teal", W.format("daram-explore")),
    app("eggstar", "알에서 별까지", "🥚", "yellow", W.format("petgame")),
    app("ocean", "뗏목 표류기", "🌊", "cyan", W.format("ocean")),
    app("mergecafe", "머지 카페", "☕", "orange", W.format("merge-cafe")),
    app("archers", "성벽 궁수단", "🏹", "red", W.format("archers")),
    app("herb", "약초 치료소", "🌿", "green", W.format("forest")),
    app("daramteam", "다람 원정대", "🌰", "orange", W.format("daram-team")),
    app("castlewar", "파란 성의 주인", "🏰", "blue", W.format("castle-war")),
    app("bellcurve", "벨 커브", "🔔", "green", W.format("bellcurve-game")),
    app("trade", "무역왕 항해기", "⛵", "indigo", W.format("trade-voyage")),
    app("hidden", "시간도둑 박물관", "⌛", "violet", W.format("hidden")),
]

# ── 4쪽: 이름 확인이 필요한 앱 (주소만 알고 화면 제목을 확인하지 못함) ──
p4 = [
    folder("f-check", "확인 필요", [
        app("treasure", "school-treasure", "💎", "gray", W.format("school-treasure")),
        app("moasolo", "모아섬 모험", "🏝️", "teal", W.format("moa-solo")),  # Drive 'moa' 폴더 자료로 추정
        app("ebooknanum", "ebood-nanum", "📕", "gray", W.format("ebood-nanum")),
        app("forestnanum", "forest-nanum", "🌲", "gray", W.format("forest-nanum")),
        app("fallingmoon", "falling-moon", "🌙", "gray", W.format("falling-moon-43bc")),
    ]),
]

dock = [
    app("daram", "다람연산", "🐿️", "orange", W.format("darammath2")),
    app("tamsu", "탐수학", "탐", "dark", "https://tamsu.pinkdal1213.workers.dev/"),
    app("bank", "학급은행", "🏦", "teal", W.format("class-bank")),
    app("tool", "도구상자", "🧰", "indigo", W.format("tool")),
]

data = dict(
    v=1,
    title="다람노트",
    apps=apps,
    folders=folders,
    pages=[p1, p2, p3, p4],
    dock=dock,
    widget=dict(show=True, title="오늘", left=[dict(text="다람노트에 오신 것을 환영함")],
                rightTitle="알림", notes=[
        dict(text="앱을 누르면 새 탭으로 열림", sub="오른쪽 위 🔍로 이름 검색"),
        dict(text="짧은 주소로 바로 들어가기", sub="예: math.daramnote.com"),
    ]),
    pageNames=["📚 학습", "🏫 학급", "🎮 게임", "🧩 기타"],
    theme=dict(accent="sage"),
    # 체험판 문의 안내 (관리 → 설정에서 바꿀 수 있음)
    contact="인스타그램 DM @daramssam33333",
    contactUrl="https://ig.me/m/daramssam33333",
)

# 짧은 주소 (○○.daramnote.com)
SLUGS = dict(
    daram="math", tamsu="tamsu", bank="bank", tool="tool",
    geulssugi="geul", engvoca="voca", hanja="hanja", vocab40="word", sudam="sudam", haru="haru",
    timemachine="time", typing="typing", coding="coding", vibe="vibe", opic="opic", chin="chinese",
    idea="idea", classon="classon", daheat="daheat", garden="garden", mic="mic", photo="photo",
    safety="safety", vote="vote", pdf="pdf", factcheck="fact", ebook="ebook", classdeco="deco",
    eco="eco", energy="energy", mindmap="mindmap",
    timetable="timetable", **{"timetable-b": "timetable-b", "timetable-s": "timetable-s"},
    pilsa="pilsa", salary="salary", news="news", aibrief="ai",
    **{"t-daram": "math-t", "t-tamsu": "tamsu-t", "t-bank": "bank-t", "t-geul": "geul-t", "t-vote": "vote-t"},
    chess="chess", janggi="janggi", omok="omok", rumicube="rumicube",
    kart="kart", snake="snake", cathome="cat", schooldash="dash", bolt="bolt", caravan="caravan",
    pill="pill", pixel="pixel", pet="pet", drink="drink", skysquad="sky", bloodmoon="bloodmoon",
    foodtycoon="tycoon", explore="explore", eggstar="egg", ocean="ocean", mergecafe="cafe",
    archers="archers", herb="herb", daramteam="squad", castlewar="castle", bellcurve="bellcurve",
    trade="trade", hidden="museum", treasure="treasure", moasolo="moa", ebooknanum="ebook-nanum",
    forestnanum="forest-nanum", fallingmoon="moon",
)
# 캐릭터 아이콘 (icons/<id>.webp 가 있으면 자동 연결)
import os
# 1순위: 새 앱 아이콘 icons/<id>.webp, 2순위: 예전 다람쥐 아이콘 icons/sq-<id>.webp
for k, obj in list(apps.items()) + list(folders.items()):
    for name in (k, "sq-" + k):
        if os.path.exists(os.path.join("icons", name + ".webp")):
            obj["img"] = "/icon/" + name + ".webp"
            break

for k, v in SLUGS.items():
    apps[k]["slug"] = v
assert len(set(SLUGS.values())) == len(SLUGS)

# 체험판 앱 + 관리자 전용 탭 (migrate_trial.py)
import migrate_trial
migrate_trial.apply(data)

with open("seed.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)

placed = sum(len(p) for p in data["pages"]) + len(dock)
print("apps", len(apps), "folders", len(folders), "top-level items", placed)

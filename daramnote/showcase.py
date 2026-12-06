# -*- coding: utf-8 -*-
"""
실제 앱 화면 둘러보기 페이지 만들기:  python3 showcase.py
  shots/<앱>/NN-s.webp (학생 화면) · NN-t.webp (선생님 화면)  →  try/<앱>.html
  그림 파일은 워커에 넣지 않고 KV(NOTE) 의 'shot:<앱>/<파일>' 에 올려 /shot/<앱>/<파일> 로 내보냄
  (올리기: python3 upload_shots.py)
캡처는 실제 앱을 로컬에서 시험용 학생(번호 + 별명만)으로 돌려 찍은 것임. 실제 학생 정보 없음.
"""
import html, os, struct


def webp_size(path):
    # webp 가로·세로 읽기 (추가 설치 없이)
    b = open(path, "rb").read(40)
    kind = b[12:16]
    if kind == b"VP8X":
        return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
    if kind == b"VP8L":
        v = struct.unpack("<I", b[21:25])[0]
        return 1 + (v & 0x3FFF), 1 + ((v >> 14) & 0x3FFF)
    w, h = struct.unpack("<HH", b[26:30])
    return w & 0x3FFF, h & 0x3FFF

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)

APPS = {
    "math": {
        "title": "다람연산", "icon": "/icon/daram.webp",
        "sub": "6학년 연산을 게임처럼 · 캐릭터와 함께 자라는 연산 앱",
        "lead": "단원별 연산 연습부터 오답 원인 분석, 캐릭터 키우기·탐험·배틀까지. 선생님은 학습 분석과 진도·과제를 한 화면에서 관리함.",
        "points": ["1·2학기 전 단원 연산", "오답 원인 자동 분석", "캐릭터·탐험·배틀 보상", "학습 분석·진도 관리"],
        "shots": [
            ("홈", "캐릭터·레벨·오늘의 미션·출석 보상을 한눈에 봄"),
            ("개념 먼저 보기", "소단원마다 개념 설명과 예시를 먼저 보여 줌"),
            ("문제 풀이", "분수 전용 키패드, 연속 정답 콤보, 남은 시간 표시"),
            ("결과 · 오답 분석", "등급·정확도와 함께 계산 실수·개념 실수를 자동으로 나눠 알려 줌"),
            ("사고력 수학", "선생님이 사진으로 올린 심화 문제에 도전함"),
            ("탐험", "공부로 키운 캐릭터가 숲·바다·우주로 탐험을 떠남"),
            ("배틀", "다람이 코치와 리그 연습, 정확도·속도로 겨룸"),
            ("꾸미기", "레벨별 모습과 아이템으로 캐릭터를 꾸밈"),
            ("나 · 친구 · 랭킹", "내 기록, 친구 추가, 우리 반 레벨 랭킹"),
            ("상점", "출석 보석과 코인으로 모자·펫·날개를 삼"),
            ("게임", "모은 코인으로 이용권을 사서 즐기는 보상 게임"),
            ("학생 관리", "별명 + PIN 으로 계정을 만들고 상세·수정·PIN 초기화"),
            ("학습 분석", "오늘 공부한 학생, 푼 문제 수, 단원별 정답률"),
            ("과제 · 진도", "지금 배우는 단원 지정, 코인 배율, 과제 내기"),
            ("사고력 문제 올리기", "문제 사진과 정답만 올리면 학생 앱에 바로 보임"),
            ("랭킹 · 기록", "레벨 랭킹과 배틀 리그 랭킹"),
        ],
    },
    "bank": {
        "title": "학급은행", "icon": "/icon/bank.webp",
        "sub": "출근·직업·월급·세금·저축·주식까지 · 우리 반 경제 교육",
        "lead": "학생은 출근하고 일해서 번 돈으로 저축·투자·소비를 경험함. 선생님은 지급·세금·은행·상점 규칙을 우리 반에 맞게 정하고 기능을 켜고 끔.",
        "points": ["출근 · 직업 · 알바 · 주급", "적금 · 대출 · 주식", "상점 · 마을 · 피드", "기능 60여 개 켜기·끄기"],
        "shots": [
            ("내 돈", "잔액, 졸업까지 남은 날, 이번 주 급여·세금 미리보기"),
            ("출근", "출근 버튼으로 일급을 받음 · 마감 시간이 지나면 지각"),
            ("알바", "스스로 하는 일을 신청하면 선생님 확인 뒤 알바비를 받음"),
            ("상점 · 뽑기", "쿠폰 상점과 뽑기로 모은 돈을 씀"),
            ("은행", "적금·대출·기부로 저축과 이자를 배움"),
            ("주식", "우리 반 주식 시장에서 사고팔며 수익률을 확인함"),
            ("우리반 피드", "사진과 글을 올리고 좋아요·댓글을 남기는 학급 공간"),
            ("우리반 마을", "농장·상점을 꾸리며 함께 만드는 마을"),
            ("랭킹", "우리 반 전투력·재산 랭킹"),
            ("직업 고르기", "학생이 스스로 직업을 고르고 직업 현황을 봄"),
            ("대시보드", "이번 주 학급 소식, 총 유통량, 출근 현황"),
            ("학생 관리", "별명·PIN·모둠·직업과 재산을 한눈에 관리"),
            ("직업 관리", "직업 경력·승진과 주급 수당 설정"),
            ("알바 관리", "알바 확인 요청을 한꺼번에 승인·반려"),
            ("지급 관리", "주급 미리보기·일괄 지급, 모둠별 수동 지급·차감"),
            ("은행 관리", "적금 이자·대출 금리·기부 규칙 설정과 현황"),
            ("주식 관리", "학급 종목과 가격 조정, 실제 주가 연동도 가능"),
            ("세금", "소득세 자동 징수 시각과 학생별 낸 세금"),
            ("상점 관리", "이웃 나라 무역(환율)·경매·모둠 회사·쿠폰 등록"),
            ("우리반 마을 관리", "물가 경고판과 반 공동 프로젝트"),
            ("기능 켜기 · 끄기", "우리 반에 맞는 기능만 골라 켬"),
        ],
    },
    "idea": {
        "title": "아이디어 보드", "icon": "/icon/idea.webp",
        "sub": "반 전체가 함께 쓰는 실시간 생각 모으기 보드",
        "lead": "주제별 게시판에 글·사진·그림·파일로 생각을 올리고 좋아요·댓글로 이어 감. 선생님은 게시판과 학생 계정, 공지와 잠금을 관리함.",
        "points": ["실시간 보드", "그림 그리기 · 사진 · 파일", "좋아요 · 댓글 · 쪽지", "공지 고정 · 잠금 · PDF 저장"],
        "shots": [
            ("게시판 목록", "주제별 게시판을 골라 들어감"),
            ("아이디어 보드", "친구들의 생각이 카드로 모임 · 그림도 함께 보임"),
            ("아이디어 올리기", "글과 함께 사진·그림·파일을 붙임"),
            ("그림 그리기", "색·붓 굵기·지우개로 생각을 그림으로 표현"),
            ("좋아요 · 댓글", "친구 생각에 반응하고 의견을 덧붙임"),
            ("쪽지", "선생님께 고민이나 하고 싶은 말을 보냄"),
            ("선생님 홈", "게시판을 만들고 순서·고정을 관리"),
            ("보드 관리", "공지 고정, 글 잠금, 좋아요 조정, 삭제"),
            ("학생 관리", "번호 + PIN 계정과 닉네임 관리"),
        ],
    },
}

PAGE = r"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} · 실제 화면 둘러보기</title>
<meta name="theme-color" content="#f2f6f2">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css">
<style>
/* 실제 앱 화면 둘러보기 (다람노트 세이지 그린) */
:root{{--accent:#4f7758;--deep:#2e4d35;--soft:#e4efe6;--mid:#c2d7c6;--bg:#f2f6f2;--line:#dde7df;--text:#1c2920;--muted:#5c6f61}}
*{{box-sizing:border-box}}
html{{scroll-behavior:smooth}}
body{{margin:0;background:var(--bg);color:var(--text);font-family:"Pretendard Variable",Pretendard,-apple-system,system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;
  background-image:radial-gradient(ellipse 85% 40% at 50% -8%,rgba(79,119,88,.13),transparent 72%)}}
a{{color:inherit}}
.bar{{position:sticky;top:0;z-index:5;background:rgba(242,246,242,.88);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}}
.bar .in{{max-width:1080px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:10px 16px}}
.bar a.home{{text-decoration:none;font-weight:700;color:var(--deep);border:1px solid var(--mid);background:#fff;border-radius:999px;padding:8px 14px;font-size:14px}}
.bar .tabs{{margin-left:auto;display:flex;gap:6px}}
.bar .tabs a{{text-decoration:none;font-size:14px;font-weight:700;color:var(--muted);padding:8px 12px;border-radius:999px}}
.bar .tabs a:hover{{background:var(--soft);color:var(--deep)}}
main{{max-width:1080px;margin:0 auto;padding:18px 16px 60px}}
.hero{{display:flex;gap:16px;align-items:center;background:#fff;border:1px solid var(--mid);border-radius:26px;padding:20px;box-shadow:0 3.5px 0 rgba(194,215,198,.55),0 10px 22px rgba(46,77,53,.07)}}
.hero img{{width:84px;height:84px;border-radius:24px;flex:0 0 auto}}
.hero h1{{margin:0;font-size:27px;letter-spacing:-.5px;color:var(--deep)}}
.hero .sub{{margin:4px 0 0;color:var(--muted);font-size:15px}}
.tag{{display:inline-block;font-size:12px;font-weight:800;color:#fff;background:var(--accent);border-radius:999px;padding:3px 10px;vertical-align:middle;margin-left:6px}}
.lead{{font-size:16px;line-height:1.65;margin:16px 4px 10px;word-break:keep-all}}
.points{{display:flex;flex-wrap:wrap;gap:8px;margin:0 2px 8px;padding:0;list-style:none}}
.points li{{background:var(--soft);color:var(--deep);font-weight:700;font-size:14px;border-radius:999px;padding:7px 13px}}
.note{{color:var(--muted);font-size:13px;margin:6px 4px 0}}
h2{{font-size:21px;margin:34px 4px 4px;color:var(--deep);scroll-margin-top:70px}}
h2 small{{font-size:14px;color:var(--muted);font-weight:600;margin-left:6px}}
.hint{{color:var(--muted);font-size:14px;margin:0 4px 12px}}
/* 학생 화면: 가로로 넘겨 보기 */
.rail{{display:grid;grid-auto-flow:column;grid-auto-columns:min(72vw,250px);gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 4px 16px;scrollbar-width:thin}}
.rail figure{{scroll-snap-align:start}}
figure{{margin:0;background:#fff;border:1px solid var(--line);border-radius:22px;padding:10px;box-shadow:0 3px 0 rgba(210,224,213,.65),0 8px 20px rgba(34,58,40,.05)}}
figure button{{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;border-radius:14px;overflow:hidden}}
figure img{{display:block;width:100%;height:auto;border-radius:14px;background:#eef3ef}}
.rail figure img{{aspect-ratio:520/1088;object-fit:cover;object-position:top}}
figcaption{{padding:10px 4px 4px;font-size:13.5px;line-height:1.5;color:var(--muted);word-break:keep-all}}
figcaption b{{display:block;color:var(--text);font-size:15px;margin-bottom:2px}}
figcaption i{{font-style:normal;color:var(--accent);font-weight:800;margin-right:4px}}
/* 선생님 화면 */
.grid{{display:grid;grid-template-columns:1fr;gap:14px}}
@media (min-width:760px){{.grid{{grid-template-columns:1fr 1fr}}}}
.ask{{margin-top:34px;background:#fff6dc;border:1px solid #f0e2b0;border-radius:24px;padding:22px;text-align:center}}
.ask p{{margin:0 0 14px;font-size:16px;line-height:1.65;word-break:keep-all}}
.dm{{display:inline-block;font-weight:800;text-decoration:none;color:#fff;border-radius:14px;padding:13px 22px;background:linear-gradient(45deg,#f09433,#dc2743 50%,#bc1888)}}
.dm[hidden]{{display:none}}
/* 크게 보기 */
#lb{{position:fixed;inset:0;z-index:20;background:rgba(18,26,20,.92);display:none;flex-direction:column;align-items:center;justify-content:center;padding:14px}}
#lb.on{{display:flex}}
#lb img{{max-width:100%;max-height:calc(100vh - 120px);border-radius:12px;background:#fff}}
#lb .cap{{color:#fff;font-size:15px;margin-top:10px;text-align:center;word-break:keep-all;max-width:720px}}
#lb .cap b{{display:block;font-size:17px}}
#lb button{{position:absolute;border:0;background:rgba(255,255,255,.16);color:#fff;width:48px;height:48px;border-radius:50%;font-size:24px;cursor:pointer}}
#lb .x{{top:14px;right:14px}} #lb .pv{{left:10px;top:50%}} #lb .nx{{right:10px;top:50%}}
</style>
</head>
<body>
<div class="bar"><div class="in">
  <a class="home" href="/">← 다람노트</a>
  <nav class="tabs" aria-label="바로가기"><a href="#student">학생 화면</a><a href="#teacher">선생님 화면</a><a href="#ask">문의</a></nav>
</div></div>
<main>
  <section class="hero">
    <img src="{icon}" alt="">
    <div><h1>{title}<span class="tag">실제 화면</span></h1><p class="sub">{sub}</p></div>
  </section>
  <p class="lead">{lead}</p>
  <ul class="points">{points}</ul>
  <p class="note">※ 아래 화면은 실제 앱에 시험용 학생(번호 + 별명)을 넣어 찍은 것임. 실제 학생 정보는 없음.</p>

  <h2 id="student">🧑‍🎓 학생 화면 <small>{ns}장 · 옆으로 넘겨 보기</small></h2>
  <p class="hint">그림을 누르면 크게 볼 수 있음</p>
  <div class="rail">{student}</div>

  <h2 id="teacher">🧑‍🏫 선생님 화면 <small>{nt}장</small></h2>
  <div class="grid">{teacher}</div>

  <section class="ask" id="ask">
    <p>🐿️ 우리 반에서 <b>{title}</b>을(를) 쓰고 싶다면 연락 주세요<br><b id="contact"></b></p>
    <a class="dm" id="dmBtn" target="_blank" rel="noopener noreferrer" hidden>📩 인스타그램 DM 보내기</a>
  </section>
</main>
<div id="lb" role="dialog" aria-modal="true" aria-label="크게 보기">
  <img alt=""><div class="cap"></div>
  <button class="x" type="button" aria-label="닫기">✕</button>
  <button class="pv" type="button" aria-label="이전">‹</button>
  <button class="nx" type="button" aria-label="다음">›</button>
</div>
<script id="cfg" type="application/json">__TRY_CFG__</script>
<script>
(function () {{
  "use strict";
  let C = {{}}; try {{ C = JSON.parse(document.getElementById("cfg").textContent); }} catch (e) {{}}
  document.getElementById("contact").textContent = C.contact || "인스타그램 DM";
  const btn = document.getElementById("dmBtn");
  if (/^https:\/\/[^\s"'<>]+$/.test(C.contactUrl || "")) {{ btn.href = C.contactUrl; btn.hidden = false; }}
  // 방문 집계: 기기마다 무작위 번호만 보냄 (관리자 로그인 기기는 세지 않음)
  try {{
    if (!localStorage.getItem("dn_token")) {{
      let v = localStorage.getItem("dn_vid") || "";
      if (!/^[a-z0-9]{{12,40}}$/.test(v)) {{ v = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => (b % 36).toString(36)).join(""); localStorage.setItem("dn_vid", v); }}
      const body = JSON.stringify({{ v, k: "try:{app}" }});
      if (!(navigator.sendBeacon && navigator.sendBeacon("/api/hit", new Blob([body], {{ type: "text/plain" }})))) fetch("/api/hit", {{ method: "POST", body, keepalive: true }}).catch(() => {{}});
    }}
  }} catch (e) {{}}
  // 크게 보기
  const figs = [...document.querySelectorAll("figure")];
  const lb = document.getElementById("lb"), img = lb.querySelector("img"), cap = lb.querySelector(".cap");
  let cur = 0;
  const show = (i) => {{
    cur = (i + figs.length) % figs.length;
    const f = figs[cur];
    img.src = f.querySelector("img").src;
    cap.textContent = "";
    const b = document.createElement("b"); b.textContent = f.dataset.t;
    cap.append(b, document.createTextNode(f.querySelector("figcaption span").textContent));
    lb.classList.add("on");
  }};
  figs.forEach((f, i) => f.querySelector("button").addEventListener("click", () => show(i)));
  lb.querySelector(".x").onclick = () => lb.classList.remove("on");
  lb.querySelector(".pv").onclick = (e) => {{ e.stopPropagation(); show(cur - 1); }};
  lb.querySelector(".nx").onclick = (e) => {{ e.stopPropagation(); show(cur + 1); }};
  lb.addEventListener("click", (e) => {{ if (e.target === lb) lb.classList.remove("on"); }});
  document.addEventListener("keydown", (e) => {{
    if (!lb.classList.contains("on")) return;
    if (e.key === "Escape") lb.classList.remove("on");
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  }});
  let sx = null;
  lb.addEventListener("touchstart", (e) => {{ sx = e.touches[0].clientX; }}, {{ passive: true }});
  lb.addEventListener("touchend", (e) => {{ if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; }});
}})();
</script>
</body>
</html>
"""


def fig(app, fn, n, title, desc):
    w, h = webp_size(os.path.join("shots", app, fn))
    alt = html.escape(title + " 화면")
    return ('<figure data-t="%s"><button type="button" aria-label="%s 크게 보기"><img src="/shot/%s/%s" width="%d" height="%d" loading="lazy" decoding="async" alt="%s"></button>'
            '<figcaption><b><i>%d</i>%s</b><span>%s</span></figcaption></figure>') % (
        html.escape(title), html.escape(title), app, fn, w, h, alt, n, html.escape(title), html.escape(desc))


def build():
    out = {}
    for app, c in APPS.items():
        files = sorted(f for f in os.listdir(os.path.join("shots", app)) if f.endswith(".webp"))
        assert len(files) == len(c["shots"]), (app, len(files), len(c["shots"]))
        st, te = [], []
        for i, (fn, (title, desc)) in enumerate(zip(files, c["shots"])):
            (st if fn.endswith("-s.webp") else te).append(fig(app, fn, i + 1, title, desc))
        page = PAGE.format(app=app, title=html.escape(c["title"]), icon=c["icon"], sub=html.escape(c["sub"]), lead=html.escape(c["lead"]),
                           points="".join("<li>%s</li>" % html.escape(p) for p in c["points"]),
                           ns=len(st), nt=len(te), student="".join(st), teacher="".join(te))
        open(os.path.join("try", app + ".html"), "w", encoding="utf-8").write(page)
        out[app] = len(files)
    return out


if __name__ == "__main__":
    print(build())

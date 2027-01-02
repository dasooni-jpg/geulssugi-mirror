# 마추픽추 탐험 활동지(A4 한 장)를 hwpx 와 docx 백업본으로 만드는 스크립트
# 실행: python3 만들기.py
import copy, re, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
SKILL = HERE.parents[1] / ".claude/skills/hwpx"
sys.path.insert(0, str(SKILL / "scripts"))
from hwpx_helpers import next_id, xml_escape  # noqa: E402

MM = 283.465
W = 180  # 본문 폭(mm)
GREEN, INK, GRAY, PALE = "#2F5D46", "#222222", "#8A938D", "#EEF3EF"

# ── 글자·문단·테두리 정의 ──────────────────────────
CH = {  # 이름: (크기 pt, 색, 굵게)
    "title": (20, INK, 1), "sub": (10, GRAY, 0), "num": (15, "#FFFFFF", 1), "head": (13, GREEN, 1),
    "q": (11.5, INK, 1), "t": (11, INK, 0), "s": (9.5, GRAY, 0), "gap": (4, INK, 0), "big": (12, GREEN, 1),
}
PA = {"l": ("LEFT", 140), "c": ("CENTER", 140), "r": ("RIGHT", 140), "g": ("LEFT", 100)}
N, T, D = ("NONE", 0.1, "#000000"), ("SOLID", 0.12, "#AEB8B1"), ("SOLID", 0.4, GREEN)
DOT = ("DOT", 0.12, "#AEB8B1")
# 이름: (왼, 오른, 위, 아래, 바탕색)
BF = {
    "none": (N, N, N, N, None), "under": (N, N, N, D, None), "box": (T, T, T, T, None), "line": (N, N, N, T, None),
    "badge": (N, N, N, N, GREEN), "headc": (N, N, N, N, PALE), "tint": (T, T, T, T, PALE),
    "d1": (T, T, T, DOT, None), "d2": (T, T, DOT, DOT, None), "d3": (T, T, DOT, T, None),
}
BASE_CH, BASE_PA, BASE_BF = 7, 20, 3
ch = {k: BASE_CH + i for i, k in enumerate(CH)}
pa = {k: BASE_PA + i for i, k in enumerate(PA)}
bf = {k: BASE_BF + i for i, k in enumerate(BF)}


def header():
    s = (SKILL / "templates/base/Contents/header.xml").read_text(encoding="utf-8")

    def border(k, v):
        side = lambda n, b: f'<hh:{n}Border type="{b[0]}" width="{b[1]} mm" color="{b[2]}"/>'
        fill = f'<hc:fillBrush><hc:winBrush faceColor="{v[4]}" hatchColor="#999999" alpha="0"/></hc:fillBrush>' if v[4] else ""
        return (f'<hh:borderFill id="{bf[k]}" threeD="0" shadow="0" centerLine="NONE" breakCellSeparateLine="0">'
                '<hh:slash type="NONE" Crooked="0" isCounter="0"/><hh:backSlash type="NONE" Crooked="0" isCounter="0"/>'
                + side("left", v[0]) + side("right", v[1]) + side("top", v[2]) + side("bottom", v[3])
                + '<hh:diagonal type="SOLID" width="0.1 mm" color="#000000"/>' + fill + "</hh:borderFill>")

    c6 = re.search(r'<hh:charPr id="6".*?</hh:charPr>', s, re.S).group()
    p0 = re.search(r'<hh:paraPr id="0".*?</hh:paraPr>', s, re.S).group()

    def char(k, v):
        x = c6.replace('id="6" height="1100" textColor="#000000"', f'id="{ch[k]}" height="{int(v[0]*100)}" textColor="{v[1]}"')
        return x.replace("<hh:underline", "<hh:bold/><hh:underline") if v[2] else x

    def para(k, v):
        x = p0.replace('id="0"', f'id="{pa[k]}"', 1).replace('horizontal="JUSTIFY"', f'horizontal="{v[0]}"')
        return x.replace('breakNonLatinWord="BREAK_WORD"', 'breakNonLatinWord="KEEP_WORD"').replace('value="160"', f'value="{v[1]}"')

    for tag, d, f, n in (("borderFills", BF, border, BASE_BF - 1), ("charProperties", CH, char, BASE_CH), ("paraProperties", PA, para, BASE_PA)):
        s = s.replace(f'<hh:{tag} itemCnt="{n}">', f'<hh:{tag} itemCnt="{n+len(d)}">')
        s = s.replace(f"</hh:{tag}>", "".join(f(k, v) for k, v in d.items()) + f"</hh:{tag}>")
    return s


def p(runs, align="l"):
    """runs: [(글자모양, 글)]"""
    r = "".join(f'<hp:run charPrIDRef="{ch[c]}"><hp:t>{xml_escape(t)}</hp:t></hp:run>' for c, t in runs)
    return f'<hp:p id="{next_id()}" paraPrIDRef="{pa[align]}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0">{r}</hp:p>'


def table(widths, rows):
    """rows: [(높이mm, [칸])], 칸: dict(b=테두리, ps=[(runs, 정렬)], va, rs=세로합침, cs=가로합침, pad) 또는 None(합쳐진 자리)"""
    H = sum(h for h, _ in rows)
    u = lambda mm: round(mm * MM)
    out = [f'<hp:p id="{next_id()}" paraPrIDRef="{pa["g"]}" styleIDRef="0" pageBreak="0" columnBreak="0" merged="0"><hp:run charPrIDRef="{ch["gap"]}">'
           f'<hp:tbl id="{next_id()}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" '
           f'pageBreak="CELL" repeatHeader="0" rowCnt="{len(rows)}" colCnt="{len(widths)}" cellSpacing="0" borderFillIDRef="{bf["none"]}" noAdjust="0">'
           f'<hp:sz width="{sum(map(u, widths))}" widthRelTo="ABSOLUTE" height="{u(H)}" heightRelTo="ABSOLUTE" protect="0"/>'
           '<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>'
           '<hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="0" right="0" top="0" bottom="0"/>']
    for r, (h, cells) in enumerate(rows):
        out.append("<hp:tr>")
        for c, x in enumerate(cells):
            if x is None:
                continue
            rs, cs = x.get("rs", 1), x.get("cs", 1)
            hh = sum(rows[r + i][0] for i in range(rs))
            pad = u(x.get("pad", 2))
            body = "".join(p(*a) for a in (x.get("ps") or [([("t", "")], "l")]))
            out.append(f'<hp:tc name="" header="0" hasMargin="1" protect="0" editable="0" dirty="1" borderFillIDRef="{bf[x["b"]]}">'
                       f'<hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="{x.get("va", "CENTER")}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">'
                       f'{body}</hp:subList><hp:cellAddr colAddr="{c}" rowAddr="{r}"/><hp:cellSpan colSpan="{cs}" rowSpan="{rs}"/>'
                       f'<hp:cellSz width="{sum(u(widths[c+i]) for i in range(cs))}" height="{u(hh)}"/>'
                       f'<hp:cellMargin left="{pad}" right="{pad}" top="141" bottom="141"/></hp:tc>')
        out.append("</hp:tr>")
    out.append("</hp:tbl></hp:run></hp:p>")
    return "".join(out)


# ── 활동지 내용 (hwpx 와 docx 가 함께 씀) ───────────────
def head(n, title, hint):
    return ([9, W - 9], [(8.5, [dict(b="badge", ps=[([("num", n)], "c")], pad=0.5),
                               dict(b="headc", ps=[([("head", title), ("s", "   " + hint)], "l")], pad=3)])])


def q(text):
    return ([W], [(8.5, [dict(b="none", ps=[([("q", text)], "l")], pad=1)])])


def lines(n, h=9.5):
    return ([W], [(h, [dict(b="line")]) for _ in range(n)])


layer = lambda b, n, first=None: [first, dict(b=b, ps=[([("big", str(n))], "c")]), dict(b=b), dict(b=b)]
CONTENT = [
    ([90, 90], [(13, [dict(b="under", ps=[([("title", "마추픽추 탐험 활동지")], "l")], pad=1),
                       dict(b="under", ps=[([("t", "(      )번   별명 (                )")], "r")], pad=1, va="BOTTOM")])]),
    "gap",
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("비가 많이 오는 가파른 산비탈에 밭을 만들면 어떤 일이 생길까요?"), lines(1),
    q("잉카 사람들은 이 문제를 어떻게 풀었을까요?"), lines(2),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 마추픽추 도시는 한라산보다 얼마나 높은 곳에 있나요?"),
    ([60, 60, 60], [(10, [dict(b="box", ps=[([("t", "마추픽추  (            ) m")], "c")]), dict(b="box", ps=[([("t", "한라산  (            ) m")], "c")]),
                          dict(b="tint", ps=[([("q", "높이의 차  (          ) m")], "c")])])]),
    q("② 계단밭의 속을 보이는 대로 그리고, 층마다 이름과 하는 일을 쓰세요."),
    ([72, 12, 36, 60], [(7, [dict(b="tint", ps=[([("t", "내가 그린 계단밭의 속")], "c")]), dict(b="tint", ps=[([("t", "층")], "c")], pad=0.5),
                             dict(b="tint", ps=[([("t", "이름")], "c")]), dict(b="tint", ps=[([("t", "하는 일")], "c")])]),
                        (13, layer("d1", 1, dict(b="box", rs=4))), (13, layer("d2", 2)), (13, layer("d2", 3)), (13, layer("d3", 4))]),
    ([W], [(5.5, [dict(b="none", ps=[([("s", "맨 위층이 1번입니다. 하는 일은 아는 층만 써도 됩니다.")], "l")], pad=1)])]),
    q("③ 알맞은 문장에 ○표 하고, 핀에서 찾은 근거를 쓰세요."),
    ([90, 90], [(10, [dict(b="box", ps=[([("t", "(     ) 빙엄이 마추픽추를 발견했다.")], "c")]),
                      dict(b="box", ps=[([("t", "(     ) 빙엄이 마추픽추를 세계에 알렸다.")], "c")])])]),
    lines(2),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2),
    q("마추픽추에 \"잃어버린 도시\" 대신 어떤 별명을 붙이고 싶나요?"),
    ([60, 120], [(12, [dict(b="box", ps=[([("t", "별명 :")], "l")]), dict(b="box", ps=[([("t", "까닭 :")], "l")])])]),
]


def hwpx(out):
    base = (SKILL / "templates/base/Contents/section0.xml").read_text(encoding="utf-8")
    sec = re.search(r"<hp:secPr.*?</hp:secPr>", base, re.S).group()
    sec = re.sub(r"<hp:margin header[^>]*/>", f'<hp:margin header="0" footer="0" gutter="0" left="{round(15*MM)}" right="{round(15*MM)}" top="{round(12*MM)}" bottom="{round(10*MM)}"/>', sec, count=1)
    col = re.search(r"<hp:ctrl>.*?</hp:ctrl>", base, re.S).group()
    root = re.search(r"<hs:sec[^>]*>", base).group()
    parts = []
    for x in CONTENT:
        parts.append(p([("gap", "")], "g") if x == "gap" else table(*x))
    # 쪽 설정을 첫 문단에 넣음
    parts[0] = parts[0].replace(f'<hp:run charPrIDRef="{ch["gap"]}">', f'<hp:run charPrIDRef="{ch["gap"]}">{sec}{col}</hp:run><hp:run charPrIDRef="{ch["gap"]}">', 1)
    tmp = HERE / "_build"; tmp.mkdir(exist_ok=True)
    (tmp / "header.xml").write_text(header(), encoding="utf-8")
    (tmp / "section0.xml").write_text('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + root + "".join(parts) + "</hs:sec>", encoding="utf-8")
    run = lambda *a: subprocess.run([sys.executable, str(SKILL / "scripts" / a[0]), *map(str, a[1:])], check=True)
    run("build_hwpx.py", "--header", tmp / "header.xml", "--section", tmp / "section0.xml", "--title", "마추픽추 탐험 활동지", "--creator", "다람노트", "-o", out)
    run("fix_namespaces.py", out)
    run("finalize_hwpx.py", out, "--strip-linesegarray", "--layout")
    run("validate.py", out, "--layout")
    for f in tmp.iterdir(): f.unlink()
    tmp.rmdir()


def docx(out):
    from docx import Document
    from docx.enum.table import WD_ROW_HEIGHT_RULE, WD_CELL_VERTICAL_ALIGNMENT as VA
    from docx.enum.text import WD_ALIGN_PARAGRAPH as AL
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Mm, Pt, RGBColor
    d = Document(); s = d.sections[0]
    s.page_width, s.page_height = Mm(210), Mm(297)
    s.left_margin = s.right_margin = Mm(15); s.top_margin, s.bottom_margin = Mm(12), Mm(8)
    s.header_distance = s.footer_distance = Mm(4)
    al = {"l": AL.LEFT, "c": AL.CENTER, "r": AL.RIGHT, "g": AL.LEFT}

    def el(tag, **a):
        e = OxmlElement(tag)
        for k, v in a.items(): e.set(qn("w:" + k), str(v))
        return e

    def fill(par, runs, a):
        par.alignment = al[a]; f = par.paragraph_format
        f.space_before = f.space_after = Pt(0); f.line_spacing = 1.0
        for c, t in runs:
            r = par.add_run(t); r.font.size = Pt(CH[c][0]); r.bold = bool(CH[c][2]); r.font.color.rgb = RGBColor.from_string(CH[c][1][1:])
            r.font.name = "맑은 고딕"; r._r.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), "맑은 고딕")

    def spacer(pt):  # 표와 표가 붙지 않게 하는 얇은 문단
        q_ = d.add_paragraph(); f = q_.paragraph_format; f.space_before = f.space_after = Pt(0); f.line_spacing = Pt(pt)
        q_.add_run("").font.size = Pt(1)

    for x in CONTENT:
        if x == "gap": spacer(6); continue
        widths, rows = x
        t = d.add_table(rows=len(rows), cols=len(widths)); t.autofit = False
        for c, w in enumerate(widths): t.columns[c].width = Mm(w)
        t._tbl.tblPr.append(el("w:tblInd", w=0, type="dxa"))
        for r, (h, cells) in enumerate(rows):
            t.rows[r].height = Mm(h); t.rows[r].height_rule = WD_ROW_HEIGHT_RULE.EXACTLY
            for c, k in enumerate(cells):
                cell = t.cell(r, c); cell.width = Mm(widths[c])
                if k is None: continue
                if k.get("rs", 1) > 1: cell = cell.merge(t.cell(r + k["rs"] - 1, c))
                cell.vertical_alignment = {"CENTER": VA.CENTER, "BOTTOM": VA.BOTTOM, "TOP": VA.TOP}[k.get("va", "CENTER")]
                pr = cell._tc.get_or_add_tcPr(); L_, R_, T_, B_, bg = BF[k["b"]]
                bs = el("w:tcBorders")
                for side, b in (("top", T_), ("left", L_), ("bottom", B_), ("right", R_)):
                    bs.append(el(f"w:{side}", val={"NONE": "nil", "SOLID": "single", "DOT": "dotted"}[b[0]], sz=max(4, round(b[1] * 22)), color=b[2][1:]))
                pr.append(bs)
                if bg: pr.append(el("w:shd", val="clear", color="auto", fill=bg[1:]))
                mar = el("w:tcMar")
                for side in ("left", "right"): mar.append(el(f"w:{side}", w=round(k.get("pad", 2) * 56.7), type="dxa"))
                pr.append(mar)
                for i in range(1, k.get("rs", 1)):  # 세로로 합친 칸의 이어지는 자리에도 테두리를 넣음
                    t._tbl.tr_lst[r + i].tc_lst[c].get_or_add_tcPr().append(copy.deepcopy(bs))
                ps = k.get("ps") or []
                for i, (runs, a) in enumerate(ps): fill(cell.paragraphs[0] if i == 0 else cell.add_paragraph(), runs, a)
        spacer(1)
    d.core_properties.title = "마추픽추 탐험 활동지"; d.core_properties.author = "다람노트"
    d.save(out)


if __name__ == "__main__":
    hwpx(HERE / "마추픽추-탐험-활동지.hwpx")
    docx(HERE / "마추픽추-탐험-활동지-백업.docx")

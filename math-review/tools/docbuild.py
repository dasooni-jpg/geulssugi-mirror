"""같은 내용에서 한글(hwpx)과 워드(docx)를 함께 만드는 제작기.
글 속 표시: {3/4} 분수, {2_1/3} 대분수, **굵게**, ~~빨간 답~~
블록: dict(t='title'|'who'|'box'|'h'|'p'|'img'|'grid'|'table'|'lines'|'break')
"""
import re, os, zipfile, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.join(HERE, '..', '..', '.claude', 'skills', 'hwpx')
sys.path.insert(0, os.path.join(SKILL, 'scripts'))
NAVY, RED, GRAY = '#1F3A5F', '#C62828', '#5B6577'
PAGE_MM = 174
TOK = re.compile(r'\{(?:(\d+)_)?([^{}/_]+)/([^{}/]+)\}|\*\*(.+?)\*\*|~~(.+?)~~')

def runs(s, bold=False, color=None):
    """글 → [('t',글,굵게,색) | ('f',자연수,분자,분모,굵게,색)]"""
    out, i = [], 0
    for m in TOK.finditer(s):
        if m.start() > i: out.append(('t', s[i:m.start()], bold, color))
        if m[3]: out.append(('f', m[1] or '', m[2], m[3], bold, color))
        elif m[4]: out += runs(m[4], True, color)
        else: out += runs(m[5], True, RED)
        i = m.end()
    if i < len(s): out.append(('t', s[i:], bold, color))
    return out

# ════════ 워드 ════════
from docx import Document
from docx.shared import Pt, Mm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn
M = 'http://schemas.openxmlformats.org/officeDocument/2006/math'

class Docx:
    def __init__(self, footer, font='맑은 고딕'):
        d = self.d = Document(); s = d.sections[0]; self.font = font
        s.page_width, s.page_height = Mm(210), Mm(297)
        s.left_margin = s.right_margin = Mm(18); s.top_margin = Mm(14); s.bottom_margin = Mm(14); s.footer_distance = Mm(7); s.header_distance = Mm(6)
        st = d.styles['Normal']; st.font.name = font; st.font.size = Pt(11)
        st.element.rPr.rFonts.set(qn('w:eastAsia'), font)
        p = s.footer.paragraphs[0]; p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        self._runs(p, footer + '  ·  ', 8.5, GRAY); r = p.add_run(); r.font.size = Pt(8.5)
        for k, tx in (('begin', None), (None, 'PAGE'), ('end', None)):
            if k: e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), k)
            else: e = OxmlElement('w:instrText'); e.text = tx
            r._r.append(e)
        self.brk = False
    def _fmt(self, r, size, color, bold):
        r.font.size = Pt(size); r.bold = bold; r.font.name = self.font
        r._r.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'), self.font)
        if color: r.font.color.rgb = RGBColor.from_string(color.lstrip('#'))
    def _runs(self, p, s, size=11, color=None, bold=False):
        for x in runs(s, bold, color):
            if x[0] == 't': self._fmt(p.add_run(x[1]), size, x[3], x[2])
            else:
                _, w, n, d, b, c = x
                rp = (f'<w:rPr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/>'
                      f'<w:color w:val="{(c or "#000000").lstrip("#")}"/><w:sz w:val="{int(size*2.3)}"/></w:rPr>')
                R = lambda t: f'<m:r><m:rPr><m:sty m:val="p"/></m:rPr>{rp}<m:t>{t}</m:t></m:r>'
                p._p.append(parse_xml(f'<m:oMath xmlns:m="{M}">{R(w) if w else ""}<m:f><m:num>{R(n)}</m:num><m:den>{R(d)}</m:den></m:f></m:oMath>'))
    def _para(self, where, s='', size=11, color=None, bold=False, align='l', before=0, after=3, ls=1.15):
        p = where.add_paragraph(); f = p.paragraph_format
        f.space_before, f.space_after, f.line_spacing = Pt(before), Pt(after), ls
        p.alignment = {'l': WD_ALIGN_PARAGRAPH.LEFT, 'c': WD_ALIGN_PARAGRAPH.CENTER, 'r': WD_ALIGN_PARAGRAPH.RIGHT}[align]
        if self.brk and where is self.d: f.page_break_before = True; self.brk = False
        self._runs(p, s, size, color, bold)
        if not s: p._p.get_or_add_pPr().append(parse_xml(f'<w:rPr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:sz w:val="{int(size*2)}"/></w:rPr>'))
        return p
    def _img(self, where, im, align='c'):
        p = self._para(where, '', align=align, after=2, ls=1.0); p.add_run().add_picture(im['path'], width=Mm(im['mm'])); return p
    def _table(self, rows, cols, widths):
        if self.brk: self._para(self.d, '', 2, after=0, ls=.5)
        t = self.d.add_table(rows, cols); t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False
        pr = t._tbl.tblPr; lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed'); pr.append(lay)
        for i, w in enumerate(widths):
            t.columns[i].width = Mm(w)
            for r in t.rows: r.cells[i].width = Mm(w)
        return t
    def _cell(self, c, fill=None, line=None, pad=2.0, only=None):
        pr = c._tc.get_or_add_tcPr()
        if line:
            b = OxmlElement('w:tcBorders')
            for side in ('top', 'left', 'bottom', 'right'):
                e = OxmlElement('w:' + side); on = not only or side in only
                e.set(qn('w:val'), 'single' if on else 'nil'); e.set(qn('w:sz'), '6'); e.set(qn('w:color'), line.lstrip('#')); b.append(e)
            pr.append(b)
        if fill: e = OxmlElement('w:shd'); e.set(qn('w:val'), 'clear'); e.set(qn('w:fill'), fill.lstrip('#')); pr.append(e)
        m = OxmlElement('w:tcMar')
        for side, v in (('top', pad*.6), ('left', pad), ('bottom', pad*.6), ('right', pad)):
            e = OxmlElement('w:' + side); e.set(qn('w:w'), str(int(v*56.7))); e.set(qn('w:type'), 'dxa'); m.append(e)
        pr.append(m)
    def _fill(self, c, items, size=11):
        """칸 안에 블록 넣기"""
        first = c.paragraphs[0]
        for it in items:
            if isinstance(it, str): it = {'t': 'p', 's': it}
            if it['t'] == 'img': self._img(c, it['im'])
            elif it['t'] == 'space':
                for _ in range(it['n']): self._para(c, '', size, after=0, ls=1.0)
            else: self._para(c, it['s'], it.get('size', size), it.get('color'), it.get('bold', False), it.get('align', 'l'), after=it.get('after', 2))
        first._p.getparent().remove(first._p)
    def _gap(self, pt=4): self._para(self.d, '', 2, after=pt, ls=.5) if not self.brk else None
    def add(self, b):
        t = b['t']; d = self.d
        if t == 'break': self.brk = True
        elif t == 'title':
            T = self._table(1, 2, [28, PAGE_MM - 28]); a, c = T.rows[0].cells
            self._cell(a, NAVY, NAVY); self._cell(c, '#EEF3F9', NAVY)
            self._fill(a, [dict(t='p', s=b['tag'], size=15, bold=True, color='#FFFFFF', align='c')]); self._fill(c, [dict(t='p', s=b['s'], size=18, bold=True, color=NAVY)])
            for x in (a, c): x.vertical_alignment = 1
            self._gap(3)
        elif t == 'who': self._para(d, b['s'], 11, align='r', after=5)
        elif t == 'box':
            T = self._table(1, 1, [PAGE_MM]); self._cell(T.rows[0].cells[0], b.get('fill', '#F7F9FC'), '#9AA6BD', 2.6); self._fill(T.rows[0].cells[0], b['items']); self._gap(3)
        elif t == 'h': p = self._para(d, b['s'], 13, NAVY, True, before=5, after=4); p.paragraph_format.keep_with_next = True
        elif t == 'p': self._para(d, b['s'], b.get('size', 11), b.get('color'), b.get('bold', False), b.get('align', 'l'), after=b.get('after', 3))
        elif t == 'img': self._img(d, b['im'])
        elif t == 'grid':
            n = b['cols']; items = b['cells']; rows = -(-len(items)//n)
            T = self._table(rows, n, b.get('w', [PAGE_MM/n]*n))
            for i in range(rows*n):
                c = T.rows[i//n].cells[i%n]; self._cell(c, None, '#C3CCDA', 2.4); self._fill(c, items[i] if i < len(items) else [''])
            for r in T.rows: self._nosplit(r)
            self._gap(3)
        elif t == 'table':
            R = b['rows']; T = self._table(len(R), len(R[0]), b['w'])
            for i, row in enumerate(R):
                self._nosplit(T.rows[i])
                for j, s in enumerate(row):
                    c = T.rows[i].cells[j]; head = i == 0 and b.get('head', True); self._cell(c, '#DFE8F3' if head else None, '#8E9BB3', 1.8)
                    self._fill(c, [dict(t='p', s=x, bold=head, align='c' if head or j in b.get('center', []) else 'l', after=1) for x in s.split('\n')], b.get('size', 10.5)); c.vertical_alignment = 1
            self._gap(3)
        elif t == 'lines':
            T = self._table(b['n'], 1, [PAGE_MM])
            for i in range(b['n']): self._cell(T.rows[i].cells[0], None, '#9AA6BD', only=('bottom',)); T.rows[i].height = Mm(b.get('h', 8.5)); self._fill(T.rows[i].cells[0], [''])
            self._gap(3)
    def _nosplit(self, row):
        e = OxmlElement('w:cantSplit'); row._tr.get_or_add_trPr().append(e)
    def save(self, p, title):
        self.d.core_properties.title = title; self.d.core_properties.author = ''; self.d.save(p)

# ════════ 한글 ════════
from hwpx_helpers import xml_escape as X
U = 283.465
class Hwpx:
    def __init__(self, footer):
        base = os.path.join(SKILL, 'templates', 'base'); self.base = base
        self.h = open(os.path.join(base, 'Contents', 'header.xml'), encoding='utf8').read()
        self.sec = open(os.path.join(base, 'Contents', 'section0.xml'), encoding='utf8').read()
        g = lambda t: re.findall(r'<hh:%s .*?</hh:%s>' % (t, t), self.h, re.S)
        self.c0, self.p0, self.b0 = g('charPr')[0], g('paraPr')[0], g('borderFill')[0]
        self.nc, self.np, self.nb = len(g('charPr')), len(g('paraPr')), len(g('borderFill'))
        self.cs, self.ps, self.bs = {}, {}, {}; self.id = 1000; self.body = []; self.imgs = {}; self.brk = False; self.footer = footer
    def nid(self): self.id += 1; return self.id
    def ch(self, size=11, bold=False, color=None):
        k = (size, bold, color or '#000000')
        if k not in self.cs:
            x = self.c0.replace('id="0"', f'id="{self.nc+len(self.cs)}"', 1).replace('height="1000"', f'height="{int(size*100)}"').replace('textColor="#000000"', f'textColor="{k[2]}"', 1)
            x = re.sub(r'(hangul|latin|hanja|japanese|other|symbol|user)="1"', r'\1="0"', x)   # 함초롬돋움
            if bold: x = x.replace('<hh:underline', '<hh:bold/>\n        <hh:underline', 1)
            self.cs[k] = (self.nc + len(self.cs), x)
        return self.cs[k][0]
    def pa(self, align='l', before=0, after=3, ls=140, keep=0):
        k = (align, before, after, ls, keep)
        if k not in self.ps:
            x = self.p0.replace('id="0"', f'id="{self.np+len(self.ps)}"', 1).replace('horizontal="JUSTIFY"', 'horizontal="%s"' % {'l': 'LEFT', 'c': 'CENTER', 'r': 'RIGHT'}[align])
            x = x.replace('keepWithNext="0"', f'keepWithNext="{keep}"').replace('breakNonLatinWord="BREAK_WORD"', 'breakNonLatinWord="KEEP_WORD"')
            # 새 형식(case)은 HWPUNIT, 옛 형식(default)은 두 배 값을 씀
            a, z = x.split('<hp:default>')
            def m(y, f): return y.replace('<hc:prev value="0"', f'<hc:prev value="{int(before*100*f)}"').replace('<hc:next value="0"', f'<hc:next value="{int(after*100*f)}"').replace('value="160"', f'value="{ls}"')
            self.ps[k] = (self.np + len(self.ps), m(a, 1) + '<hp:default>' + m(z, 2))
        return self.ps[k][0]
    def bf(self, fill=None, line=None, only=None):
        k = (fill, line, only)
        if k not in self.bs:
            x = self.b0.replace('id="1"', f'id="{self.nb+1+len(self.bs)}"', 1)
            for s in ('left', 'right', 'top', 'bottom'):
                if line and (not only or s in only): x = x.replace(f'<hh:{s}Border type="NONE" width="0.1 mm" color="#000000"/>', f'<hh:{s}Border type="SOLID" width="0.2 mm" color="{line}"/>')
            if fill: x = x.replace('</hh:borderFill>', f'  <hc:fillBrush>\n          <hc:winBrush faceColor="{fill}" hatchColor="#999999" alpha="0"/>\n        </hc:fillBrush>\n      </hh:borderFill>')
            self.bs[k] = (self.nb + 1 + len(self.bs), x)
        return self.bs[k][0]
    def eq(self, w, n, d, size, color):
        unit = int(size*100); num = lambda s: sum(1.0 if ord(c) > 255 else .56 for c in s)
        wd = int((max(num(n), num(d)) + .22 + (num(w) + .12 if w else 0)) * unit); ht = int(2.35*unit)
        s = (f'{w} ' if w else '') + '{%s} over {%s}' % (n, d)
        return (f'<hp:equation id="{self.nid()}" zOrder="0" numberingType="EQUATION" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" version="Equation Version 60" baseLine="66" '
                f'textColor="{color or "#000000"}" baseUnit="{unit}" lineMode="CHAR" font="HancomEQN"><hp:sz width="{wd}" widthRelTo="ABSOLUTE" height="{ht}" heightRelTo="ABSOLUTE" protect="0"/>'
                '<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>'
                f'<hp:outMargin left="56" right="56" top="0" bottom="0"/><hp:script>{X(s)}</hp:script></hp:equation>')
    def P(self, inner, para, brk=False):
        return f'<hp:p id="{self.nid()}" paraPrIDRef="{para}" styleIDRef="0" pageBreak="{int(brk)}" columnBreak="0" merged="0">{inner}</hp:p>'
    def para(self, s, size=11, color=None, bold=False, align='l', before=0, after=3, ls=140, top=False, keep=0):
        r = ''
        for x in runs(s, bold, color) or [('t', '', bold, color)]:
            if x[0] == 't': r += f'<hp:run charPrIDRef="{self.ch(size, x[2], x[3])}"><hp:t>{X(x[1]).replace(chr(160), "<hp:nbSpace/>")}</hp:t></hp:run>'
            else: r += f'<hp:run charPrIDRef="{self.ch(size, x[4], x[5])}">{self.eq(x[1], x[2], x[3], size, x[5])}<hp:t/></hp:run>'
        return self.P(r, self.pa(align, before, after, ls, keep), self._b(top))
    def _b(self, top):
        if top and self.brk: self.brk = False; return True
        return False
    def img(self, im, align='c', top=False):
        from hwpx_helpers import make_image_para
        if im['path'] not in self.imgs: self.imgs[im['path']] = f'image{len(self.imgs)+1}'
        w = int(im['mm']*U); x = make_image_para(self.imgs[im['path']], w, int(w*im['ratio']), str(self.pa(align, 0, 2, 100)))
        for tag in ('hp:p id', 'hp:pic id', 'instid'): x = re.sub(tag + r'="\d+"', f'{tag}="{self.nid()}"', x, count=1)
        px = Image.open(im['path']).size
        x = re.sub(r'<hp:imgClip [^>]*/>', f'<hp:imgClip left="0" right="{px[0]*75}" top="0" bottom="{px[1]*75}"/>', x)
        x = re.sub(r'<hp:imgDim [^>]*/>', f'<hp:imgDim dimwidth="{px[0]*75}" dimheight="{px[1]*75}"/>', x)
        if self._b(top): x = x.replace('pageBreak="0"', 'pageBreak="1"', 1)
        return x
    def items(self, its, size=11):
        o = ''
        for it in its:
            if isinstance(it, str): it = dict(t='p', s=it)
            if it['t'] == 'img': o += self.img(it['im'])
            elif it['t'] == 'space': o += ''.join(self.para('', size, after=0, ls=130) for _ in range(it['n']))
            else: o += self.para(it['s'], it.get('size', size), it.get('color'), it.get('bold', False), it.get('align', 'l'), after=it.get('after', 2))
        return o
    def table(self, cells, widths, heights=None, pad=2.4):
        """cells[줄][칸] = (안쪽 xml, 테두리id, 세로정렬)"""
        W = [int(w*U) for w in widths]; pw, ph = int(pad*U), int(pad*.6*U); R = len(cells); rows = ''; tot = 0
        for r, row in enumerate(cells):
            h = int((heights[r] if heights else 6)*U); tot += h; rows += '<hp:tr>'
            for c, (inner, bf, va) in enumerate(row):
                rows += (f'<hp:tc name="" header="0" hasMargin="1" protect="0" editable="0" dirty="0" borderFillIDRef="{bf}"><hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="{va}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">{inner}</hp:subList>'
                         f'<hp:cellAddr colAddr="{c}" rowAddr="{r}"/><hp:cellSpan colSpan="1" rowSpan="1"/><hp:cellSz width="{W[c]}" height="{h}"/><hp:cellMargin left="{pw}" right="{pw}" top="{ph}" bottom="{ph}"/></hp:tc>')
            rows += '</hp:tr>'
        x = (f'<hp:tbl id="{self.nid()}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="CELL" repeatHeader="1" rowCnt="{R}" colCnt="{len(W)}" cellSpacing="0" borderFillIDRef="{self.bf()}" noAdjust="0">'
             f'<hp:sz width="{sum(W)}" widthRelTo="ABSOLUTE" height="{tot}" heightRelTo="ABSOLUTE" protect="0"/><hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>'
             f'<hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="{pw}" right="{pw}" top="{ph}" bottom="{ph}"/>{rows}</hp:tbl>')
        self.body.append(self.P(f'<hp:run charPrIDRef="{self.ch(2)}">{x}<hp:t/></hp:run>', self.pa('l', 0, 5, 100), self._b(True)))
    def add(self, b):
        t = b['t']
        if t == 'break': self.brk = True
        elif t == 'title':
            self.table([[(self.para(b['tag'], 15, '#FFFFFF', True, 'c', after=0), self.bf(NAVY, NAVY), 'CENTER'), (self.para(b['s'], 18, NAVY, True, after=0), self.bf('#EEF3F9', NAVY), 'CENTER')]], [28, PAGE_MM-28], [13])
        elif t == 'who': self.body.append(self.para(b['s'], 11, align='r', after=5, top=True))
        elif t == 'box': self.table([[(self.items(b['items']), self.bf(b.get('fill', '#F7F9FC'), '#9AA6BD'), 'TOP')]], [PAGE_MM])
        elif t == 'h': self.body.append(self.para(b['s'], 13, NAVY, True, before=5, after=4, top=True, keep=1))
        elif t == 'p': self.body.append(self.para(b['s'], b.get('size', 11), b.get('color'), b.get('bold', False), b.get('align', 'l'), after=b.get('after', 3), top=True))
        elif t == 'img': self.body.append(self.img(b['im'], top=True))
        elif t == 'grid':
            n = b['cols']; c = b['cells']; c = c + [['']]*(-len(c) % n); f = self.bf(None, '#C3CCDA')
            self.table([[(self.items(c[i+j]), f, 'TOP') for j in range(n)] for i in range(0, len(c), n)], b.get('w', [PAGE_MM/n]*n))
        elif t == 'table':
            out = []
            for i, row in enumerate(b['rows']):
                head = i == 0 and b.get('head', True)
                out.append([(self.items([dict(t='p', s=x, bold=head, align='c' if head or j in b.get('center', []) else 'l', after=0) for x in s.split('\n')], b.get('size', 10.5)), self.bf('#DFE8F3' if head else None, '#8E9BB3'), 'CENTER') for j, s in enumerate(row)])
            self.table(out, b['w'], pad=1.8)
        elif t == 'lines': self.table([[(self.para('', after=0), self.bf(None, '#9AA6BD', ('bottom',)), 'TOP')] for _ in range(b['n'])], [PAGE_MM], [b.get('h', 8.5)]*b['n'], pad=1)
    def save(self, path, title):
        s = re.sub(r'<hp:linesegarray>.*?</hp:linesegarray>', '', self.sec, flags=re.S)
        s = re.sub(r'<hp:margin [^>]*/>', f'<hp:margin header="1700" footer="2000" gutter="0" left="{int(18*U)}" right="{int(18*U)}" top="{int(8*U)}" bottom="{int(8*U)}"/>', s, count=1)
        s = s.replace('landscape="WIDELY"', 'landscape="WIDELY"')
        s = s.replace('</hp:ctrl>', '</hp:ctrl><hp:ctrl><hp:pageNum pos="BOTTOM_CENTER" formatType="DIGIT" sideChar="-"/></hp:ctrl>', 1)
        # 첫 문단은 구역 정보만 담고 높이를 거의 차지하지 않게 함
        tiny, tp = self.ch(1), self.pa('l', 0, 0, 100)
        s = re.sub(r'(<hp:p id="3121190098" paraPrIDRef=)"0"', rf'\1"{tp}"', s).replace('<hp:run charPrIDRef="0">', f'<hp:run charPrIDRef="{tiny}">')
        s = s.replace('</hs:sec>', ''.join(self.body) + '</hs:sec>')
        h = self.h
        for tag, plural, d, n in (('charPr', 'charProperties', self.cs, self.nc), ('paraPr', 'paraProperties', self.ps, self.np), ('borderFill', 'borderFills', self.bs, self.nb)):
            h = h.replace(f'</hh:{plural}>', '\n      '.join(x for _, x in d.values()) + f'</hh:{plural}>'); h, k = re.subn(rf'(<hh:{plural} itemCnt=)"\d+"', rf'\1"{n+len(d)}"', h); assert k == 1, plural
        hpf = open(os.path.join(self.base, 'Contents', 'content.hpf'), encoding='utf8').read().replace('<opf:title/>', f'<opf:title>{X(title)}</opf:title>')
        hpf = hpf.replace('</opf:manifest>', ''.join(f'<opf:item id="{i}" href="BinData/{i}.png" media-type="image/png" isEmbeded="1"/>' for i in self.imgs.values()) + '</opf:manifest>')
        text = re.sub(r'<[^>]+>', ' ', ''.join(self.body))[:900]
        with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
            z.write(os.path.join(self.base, 'mimetype'), 'mimetype', zipfile.ZIP_STORED)
            for f in ('version.xml', 'settings.xml', 'META-INF/container.xml', 'META-INF/container.rdf', 'META-INF/manifest.xml'): z.write(os.path.join(self.base, f), f)
            z.writestr('Contents/content.hpf', hpf); z.writestr('Contents/header.xml', h); z.writestr('Contents/section0.xml', s); z.writestr('Preview/PrvText.txt', text)
            for p, i in self.imgs.items(): z.write(p, f'BinData/{i}.png')

def build(blocks, out_noext, title, footer, docx_font='맑은 고딕', kinds=('docx', 'hwpx')):
    for K, ext in ((Docx, 'docx'), (Hwpx, 'hwpx')):
        if ext not in kinds: continue
        o = K(footer, docx_font) if K is Docx else K(footer)
        for b in blocks: o.add(b)
        o.save(f'{out_noext}.{ext}', title)

import sys,docx
from docx.shared import Pt,RGBColor,Mm; from docx.oxml.ns import qn; from docx.oxml import OxmlElement
d=docx.Document(sys.argv[1])
for s in d.sections: s.page_width,s.page_height=Mm(210),Mm(297); s.left_margin=s.right_margin=Mm(18); s.top_margin=s.bottom_margin=Mm(17)
for st in d.styles:
    if st.type in(1,2):
        r=st.element.get_or_add_rPr(); f=r.find(qn('w:rFonts'))
        if f is None: f=OxmlElement('w:rFonts'); r.insert(0,f)
        for k in list(f.attrib): del f.attrib[k]
        for k in('ascii','hAnsi','eastAsia','cs'): f.set(qn('w:'+k),'맑은 고딕')
for t in d.tables:
    p=t._tbl.tblPr; b=OxmlElement('w:tblBorders')
    for k in('top','left','bottom','right','insideH','insideV'):
        e=OxmlElement('w:'+k); [e.set(qn('w:'+a),v) for a,v in(('val','single'),('sz','4'),('color','A9B4CA'))]; b.append(e)
    p.append(b)
    n=len(t.columns); W={2:(52,122),3:(40,84,50),4:(14,54,34,72)}[n]; t.autofit=False
    for g,w in zip(t._tbl.tblGrid.findall(qn('w:gridCol')),W): g.set(qn('w:w'),str(int(w*56.7)))
    for i,r in enumerate(t.rows):
        for c,w in zip(r.cells,W):
            c.width=Mm(w)
            if i==0:
                s=OxmlElement('w:shd'); s.set(qn('w:val'),'clear'); s.set(qn('w:fill'),'E8F0FD'); c._tc.get_or_add_tcPr().append(s)
                for p_ in c.paragraphs:
                    for x in p_.runs: x.bold=True
            for p_ in c.paragraphs: p_.paragraph_format.space_before=p_.paragraph_format.space_after=Pt(2)
d.save(sys.argv[2])

# 제목용 굵은 글꼴 만들기: python logo_font.py <pretendard.woff2> <저장.ttf> <쓸 글자>
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont, OverlapMode
from fontTools import subset
f = TTFont(sys.argv[1]); s = subset.Subsetter(); s.populate(text=sys.argv[3] if len(sys.argv) > 3 else ''); s.subset(f)
f = instantiateVariableFont(f, {'wght': 900}, overlap=OverlapMode.REMOVE); f.flavor = None; f.save(sys.argv[2])

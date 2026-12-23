"""수준별 활동지 18장 + 정답과 풀이 제작.  실행: python3 make_levels.py"""
import os, shutil, subprocess, levels as l, docbuild as b, pymupdf as fitz
from concurrent.futures import ThreadPoolExecutor
OUT = os.path.join(b.HERE, '..', '활동지', '수준별'); os.makedirs(OUT, exist_ok=True); T = os.path.join(b.HERE, 'build', 'lpdf'); shutil.rmtree(T, ignore_errors=True); os.makedirs(T)
n, bad = l.lv_check(); print('검산', n, '개, 틀림', len(bad)); assert not bad, bad
# 한 쪽을 알맞게 채우도록 풀이 칸을 늘려 보고, 아래가 45mm 넘게(한글과 워드에서 줄이 조금 늘어나도 넘치지 않게) 남는 가장 큰 값을 고름
def pdf(names): subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', T] + [os.path.join(T, x + '.docx') for x in names], check=True, capture_output=True)
def bottom(p):
    x = fitz.open(os.path.join(T, p + '.pdf')); g = x[0]; foot = g.rect.height - 60
    return 9999 if len(x) > 1 else max([w[3] for w in g.get_text('words') if w[3] < foot] + [r['rect'].y1 for r in g.get_drawings() if r['rect'].y1 < foot] + [r.y1 for v in g.get_images() for r in g.get_image_rects(v[0])])
TUNE, tries = {}, []
for u in l.U:
    for i in range(3):
        for m in range(8): p = f"t{u['no']}{i}{m}"; tries.append((u['no'], i, m, p)); b.build(l.sheet(u['no'], i, {(u['no'], i): dict(more=m)}), os.path.join(T, p), '', '맞춤', 'NanumSquare', ('docx',))
pdf([x[3] for x in tries])
for no, i, m, p in tries:
    if bottom(p) < 841.9 - 45 / 25.4 * 72: TUNE[no, i] = dict(more=m)
TUNE[6, 2]['more'] = min(TUNE[6, 2]['more'], 1)   # 한글판에서 줄이 더 늘어남
print('늘린 칸', {f'{a}{l.LV[c]}': v['more'] for (a, c), v in TUNE.items()}); assert len(TUNE) == 18
k = l.GUIDE[:]; order = []
for u in l.U:
    k += [dict(t='break')] + l.level_key(u['no'])
    for i, lv in enumerate(l.LV):
        foot = f"6학년 2학기 수학  {u['no']}. {u['name']}"; doc = l.sheet(u['no'], i, TUNE); nm = u['name'].replace(', ', '·').replace(' ', '-')
        b.build(doc, os.path.join(OUT, f"{u['no']}단원-{nm}-{i+1}{lv}"), f"6-2 수학 {u['no']}단원 {u['name']} {lv} 활동지", foot)
        p = f"{u['no']}{i}"; order.append(p); b.build(doc, os.path.join(T, p), '', foot, 'NanumSquare', ('docx',))
b.build(k, os.path.join(OUT, '수준별-정답과-풀이(교사용)'), '6-2 수학 수준별 활동지 정답과 풀이', '6학년 2학기 수학 수준별 활동지 정답과 풀이'); b.build(k, os.path.join(T, 'key'), '', '6학년 2학기 수학 수준별 활동지 정답과 풀이', 'NanumSquare', ('docx',))
subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', T] + [os.path.join(T, x + '.docx') for x in order + ['key']], check=True, capture_output=True)
d = fitz.open(); long = []
for p in order:
    x = fitz.open(os.path.join(T, p + '.pdf')); d.insert_pdf(x)
    if len(x) != 1: long.append(p)
print('두 쪽으로 넘친 것', long or '없음'); d.save(os.path.join(OUT, '수준별-인쇄용(학생용-18쪽).pdf'), deflate=True, garbage=4); shutil.copy(os.path.join(T, 'key.pdf'), os.path.join(OUT, '수준별-정답과-풀이(교사용).pdf')); print('PDF', len(d), '쪽')

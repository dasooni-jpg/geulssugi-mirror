"""활동지 6종 + 정답과 풀이 제작.  실행: python3 make_sheets.py"""
import os, subprocess, sheets as s, docbuild as b
OUT = os.path.join(b.HERE, '..', '활동지'); os.makedirs(OUT, exist_ok=True)
n, bad = s.verify(); print('검산', n, '개, 틀림', len(bad), *bad, sep='\n' if bad else ' '); assert not bad
files = []
for u in s.U:
    f = os.path.join(OUT, f"{u['no']}단원-{u['name'].replace(', ', '·').replace(' ', '-')}-활동지"); files.append(f)
    b.build(s.student(u), f, f"6-2 수학 {u['no']}단원 {u['name']} 복습 활동지", f"6학년 2학기 수학  {u['no']}. {u['name']}")
k = []
for i, u in enumerate(s.U):
    if i: k.append(dict(t='break'))
    k += s.key(u)
f = os.path.join(OUT, '정답과-풀이(교사용)'); files.append(f); b.build(k, f, '6-2 수학 복습 활동지 정답과 풀이', '6학년 2학기 수학 복습 활동지 정답과 풀이')

# 인쇄용 PDF: 같은 내용을 나눔스퀘어 글꼴로 바꿔 뽑음 (글꼴이 PDF 안에 들어감)
import shutil, pymupdf as fitz
T = os.path.join(b.HERE, 'build', 'pdf'); shutil.rmtree(T, ignore_errors=True); os.makedirs(T)
for i, u in enumerate(s.U): b.build(s.student(u), os.path.join(T, str(u['no'])), '', f"6학년 2학기 수학  {u['no']}. {u['name']}", 'NanumSquare', ('docx',))
b.build(k, os.path.join(T, '9'), '', '6학년 2학기 수학 복습 활동지 정답과 풀이', 'NanumSquare', ('docx',))
subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', T] + [os.path.join(T, f'{i}.docx') for i in (1, 2, 3, 4, 5, 6, 9)], check=True, capture_output=True)
d = fitz.open()
for u in s.U:
    x = fitz.open(os.path.join(T, f"{u['no']}.pdf")); assert len(x) == 2, (u['no'], len(x)); d.insert_pdf(x)
d.save(os.path.join(OUT, '전체-인쇄용(학생용-12쪽).pdf'), deflate=True, garbage=4); shutil.copy(os.path.join(T, '9.pdf'), os.path.join(OUT, '정답과-풀이(교사용).pdf'))
print('PDF', len(d), '쪽')

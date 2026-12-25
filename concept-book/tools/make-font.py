"""글꼴 줄이기: 앱에 실제로 쓰인 글자만 담은 프리텐다드(OFL)를 만듦.
사용: python3 tools/make-font.py <PretendardVariable.ttf>   (pip install fonttools brotli)
글을 고친 뒤 새 글자가 다른 글꼴로 보이면 다시 실행함."""
import pathlib, subprocess, sys
here = pathlib.Path(__file__).resolve().parent.parent
text = ''.join((here / f).read_text('utf8') for f in ('index.html', 'motions.js', 'book.js', 'app.js'))
chars = ''.join(sorted(set(text) | set(map(chr, range(32, 127)))))
subprocess.run(['pyftsubset', sys.argv[1], f'--text={chars}', '--flavor=woff2', '--layout-features=*', f'--output-file={here / "pretendard-book.woff2"}'], check=True)
print(len(chars), 'chars', (here / 'pretendard-book.woff2').stat().st_size, 'bytes')

"""글꼴 줄이기: 앱에 실제로 쓰인 글자만 담음. 둘 다 OFL 글꼴.
사용: python3 tools/make-font.py <PretendardVariable.ttf> <NanumPen.ttf>   (pip install fonttools brotli)
글을 고친 뒤 새 글자가 다른 글꼴로 보이면 다시 실행함."""
import pathlib, subprocess, sys
base = pathlib.Path(__file__).resolve().parent.parent
for here in (base, base / 'en'):   # 한국어판과 영어판(build-en.mjs 로 먼저 만들어 둠)
  text = ''.join(f.read_text('utf8') for f in [here / 'index.html', *sorted(here.glob('*.js'))] if f.name != 'qrcode.js')
  chars = ''.join(sorted(set(text) | set(map(chr, range(32, 127)))))
  for src, out in zip(sys.argv[1:3], ('pretendard-book.woff2', 'pen-book.woff2')):
    subprocess.run(['pyftsubset', src, f'--text={chars}', '--flavor=woff2', '--layout-features=*', f'--output-file={here / out}'], check=True)
    print(here.name, out, len(chars), 'chars', (here / out).stat().st_size, 'bytes')

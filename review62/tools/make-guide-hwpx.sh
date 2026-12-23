#!/bin/bash
# 안내서 한글·워드판 제작 (make-guide.mjs 를 먼저 실행). pandoc, python-docx, 인터넷(kordoc) 필요
cd "$(dirname "$0")/../안내서" && t=$(mktemp -d)
sed -E 's/^## [0-9]\. /## /; s/^### (.*)$/**[\1]**/' 교사용-안내서.md > "$t/h.md"
npx -y kordoc@4.25.52 generate "$t/h.md" -o 교사용-안내서.hwpx --preset 통지 && npx -y kordoc@4.25.52 validate 교사용-안내서.hwpx
pandoc 교사용-안내서.md -o "$t/g.docx" && ${PY:-python3} ../tools/docx-style.py "$t/g.docx" 교사용-안내서.docx

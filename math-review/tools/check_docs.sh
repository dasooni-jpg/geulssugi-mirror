#!/bin/bash
# 문서 점검: hwpx 구조 검사, docx → pdf 변환, 쪽 수 세기, 미리보기 그림
cd "$(dirname "$0")/.."; T=tools/build/pre; rm -rf $T; mkdir -p $T/h $T/d
D=${1:-활동지}
( soffice --headless --convert-to pdf --outdir $T/d "$D"/*.docx >/dev/null 2>&1 ) &
for f in "$D"/*.hwpx; do ( b=$(basename "$f" .hwpx); kordoc render "$f" --format png --silent -d "$T/h/$b" >/dev/null 2>$T/h/$b.err; echo "$b: kordoc $(kordoc validate "$f" 2>&1 | tail -1 | cut -c1-90) / 한글판 $(ls "$T/h/$b" | wc -l)쪽 / 스킬검사 $(python3 ../.claude/skills/hwpx/scripts/validate.py "$f" 2>&1 | tail -1 | cut -c1-80)" ) & done
wait
for p in $T/d/*.pdf; do echo "$(basename "$p"): 워드판 $(pdfinfo "$p" | grep Pages | tr -s ' ')"; pdftoppm -r 70 -png "$p" "${p%.pdf}"; done

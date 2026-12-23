#!/bin/bash
# 수학 땅따먹기 올리기 (맥용) — 두 번 누르면 터미널이 열리고 진행됨
cd "$(dirname "$0")"
stop() { echo ""; echo " [!] $1"; read -n 1 -s -r -p " 아무 키나 누르면 닫힙니다..."; exit 1; }
echo ""; echo " 수학 땅따먹기 - 클라우드플레어에 올리기"; echo " 이 창은 끄지 마세요."; echo ""
command -v node >/dev/null 2>&1 || stop "Node.js 가 없습니다. https://nodejs.org 에서 LTS 를 설치한 뒤 다시 두 번 누르세요."
echo " [1/2] 로그인 창을 엽니다. 브라우저에서 파란 [Allow] 단추를 눌러 주세요."
npx --yes wrangler@4 login || stop "로그인에서 멈췄습니다. 이 창의 글자를 복사해 알려 주세요."
echo " [2/2] 올립니다. 1~2분 걸립니다. 계정을 고르라고 나오면 방향키로 고르고 엔터를 누르세요."
npx --yes wrangler@4 deploy || stop "올리는 중에 멈췄습니다. 이 창의 글자를 복사해 알려 주세요."
echo ""; echo " 끝났습니다! 위에 보이는 https://math-land.OOOO.workers.dev 주소 뒤에 /teacher 를 붙여 열어 보세요."
echo " \"수학 땅따먹기\"와 단원 목록이 보이면 성공입니다."
read -n 1 -s -r -p " 아무 키나 누르면 닫힙니다..."; echo ""

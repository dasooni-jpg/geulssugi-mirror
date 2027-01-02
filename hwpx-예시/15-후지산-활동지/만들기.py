# 후지산 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("조용해 보이는 후지산은 다시 터질 수 있을까요? 까닭도 쓰세요."), lines(2, 10),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 후지산의 높이는 한라산(1,947m)의 약 몇 배일까요? (1번 핀)"),
    ([60, 60, 60], [(10, [box("후지산 (            ) m"), box("(            ) ÷ 1,947"), tint("약 (          ) 배", "q")])]),
    q("② 산속을 잘라 본 모습을 그리고, 1707년에 터진 곳에 ○표 하세요. (2번 핀)"),
    ([90, 90], [(7, [tint("마그마가 모인 방과 올라오는 길"), tint("1707년에는 어디로 터졌나요?")]), (40, [dict(b="box"), dict(b="box")])]),
    q("③ 화산이 만든 것입니다. 어떻게 만들어졌는지 쓰세요."),
    ([54, 126], [(10.5, [tint("구멍 난 바위 (6번 핀)"), dict(b="box")]), (10.5, [tint("용암 동굴 (7번 핀)"), dict(b="box")]), (10.5, [tint("노란 바위 (11번 핀)"), dict(b="box")])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10),
    q("화산 가까이에 사는 사람들은 무엇을 준비하면 좋을까요?"), lines(2, 10),
]

make(HERE, "후지산", CONTENT)

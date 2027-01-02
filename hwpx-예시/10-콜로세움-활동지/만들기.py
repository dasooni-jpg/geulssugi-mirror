# 콜로세움 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("아치 아래에는 기둥이 없는데, 가운데 돌은 왜 떨어지지 않을까요?"), lines(2, 10),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 콜로세움의 높이는 아파트 몇 층 높이와 비슷할까요?"),
    ([60, 60, 60], [(10, [box("콜로세움  (            ) m"), box("아파트 한 층  약 3 m"), tint("약 (          ) 층", "q")])]),
    q("② 아치를 그리고, 이맛돌을 색칠한 뒤 힘이 가는 쪽을 화살표로 그리세요."),
    ([90, 90], [(7, [tint("내가 그린 아치"), tint("무거운 돌을 받칠 수 있는 까닭")]), (48, [dict(b="box"), dict(b="box")])]),
    q("③ 12번 핀을 읽고, 승강기가 움직이는 차례를 쓰세요."),
    ([60, 60, 60], [(7, [tint("1"), tint("2"), tint("3")]),
                    (20, [box("사람들이 막대를 민다."), dict(b="box"), dict(b="box")])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10),
    q("콜로세움에서 본받을 점과 되풀이하지 말아야 할 점을 까닭과 함께 쓰세요."),
    ([90, 90], [(7, [tint("본받을 점"), tint("되풀이하지 말아야 할 점")]), (24, [dict(b="box"), dict(b="box")])]),
]

make(HERE, "콜로세움", CONTENT)

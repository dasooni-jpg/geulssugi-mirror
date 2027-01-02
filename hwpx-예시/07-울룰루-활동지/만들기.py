# 울룰루 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("울룰루의 속은 무슨 색일까요? 그렇게 생각한 까닭도 쓰세요."), lines(2, 10.5),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 울룰루의 높이는 5층 학교를 몇 채 쌓은 높이와 비슷할까요?"),
    ([60, 60, 60], [(10, [box("울룰루  (            ) m"), box("5층 학교  약 18 m"), tint("약 (          ) 채", "q")])]),
    q("② 단면을 열어 바위의 속을 그리고, 색을 쓰세요."),
    ([72, 36, 72], [(7, [tint("내가 본 바위의 속"), tint("보이는 곳"), tint("색과 그 까닭")]),
                    (26, [dict(b="box", rs=2), dict(b="d1", ps=[([("t", "겉")], "c")]), dict(b="d1")]),
                    (26, [None, dict(b="d3", ps=[([("t", "속")], "c")]), dict(b="d3")])]),
    q("③ 3번 핀을 읽고, 그해에 있었던 일을 쓰세요."),
    ([36, 144], [(16, [tint("1985년"), dict(b="box")]), (16, [tint("2019년"), dict(b="box")])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10.5),
    q("울룰루를 오르는 대신 눈과 마음으로 지키는 까닭은 무엇일까요?"), lines(2, 10.5),
]

make(HERE, "울룰루", CONTENT)

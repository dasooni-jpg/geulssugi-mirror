# 페트라 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

PICK = "(     ) 보물창고     (     ) 궁전     (     ) 무덤"
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("비가 거의 오지 않는 사막에 많은 사람이 모여 살려면 무엇이 가장 필요할까요?"), lines(1),
    q("페트라 사람들은 그것을 어떻게 구했을까요?"), lines(2, 9),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 시크 협곡의 물길을 그리고, 물을 다룬 방법을 찾아 쓰세요."),
    ([72, 36, 72], [(7, [dict(b="tint", ps=[([("t", "내가 본 물길")], "c")]), dict(b="tint", ps=[([("t", "필요한 일")], "c")]),
                         dict(b="tint", ps=[([("t", "찾은 방법")], "c")])]),
                    (15, [dict(b="box", rs=2), dict(b="d1", ps=[([("t", "물을 끌어오기")], "c")]), dict(b="d1")]),
                    (15, [None, dict(b="d3", ps=[([("t", "큰비를 막기")], "c")]), dict(b="d3")])]),
    q("② 알 카즈네는 무엇을 하던 곳일까요? 알맞은 것에 ○표 하고, 근거를 쓰세요."),
    ([45, 135], [(8, [dict(b="tint", ps=[([("t", "핀을 읽기 전")], "c")]), dict(b="box", ps=[([("t", PICK)], "c")])]),
                 (8, [dict(b="tint", ps=[([("t", "핀을 읽은 뒤")], "c")]), dict(b="box", ps=[([("t", PICK)], "c")])])]),
    lines(2, 9),
    q("③ 페트라를 \"잃어버린 도시\"라고 불러도 될까요? 핀에서 찾은 근거를 쓰세요."), lines(2, 9),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 9),
    q("페트라의 지혜 가운데 우리 생활에 본받고 싶은 점은 무엇인가요?"), lines(2, 9),
]

make(HERE, "페트라", CONTENT)

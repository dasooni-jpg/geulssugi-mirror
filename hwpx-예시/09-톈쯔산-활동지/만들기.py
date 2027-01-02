# 톈쯔산 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("구름 위로 솟은 돌기둥은 어떻게 만들어졌을까요?"), lines(2, 10.5),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 높이가 200m인 돌기둥은 아파트 몇 층 높이와 비슷할까요?"),
    ([60, 60, 60], [(10, [box("돌기둥  200 m"), box("아파트 한 층  약 3 m"), tint("약 (          ) 층", "q")])]),
    q("② 7번과 8번 핀을 읽고, 돌기둥이 만들어진 차례를 그리세요."),
    ([60, 60, 60], [(7, [tint("1. 바다 밑에 모래가 쌓임"), tint("2. 땅이 솟고 틈이 생김"), tint("3. 기둥만 남음")]),
                    (46, [dict(b="box"), dict(b="box"), dict(b="box")])]),
    ([180], [(9, [box("바위의 틈을 깎고 벌린 것은  (                )  과  (                )  입니다.")])]),
    q("③ 절벽에 승강기를 세우는 데 찬성하나요, 반대하나요? 까닭을 두 가지 쓰세요."),
    ([36, 144], [(14, [dict(b="tint", ps=[([("t", "찬성  /  반대")], "c")], rs=2), dict(b="box", ps=[([("t", "1.")], "l")], pad=2)]),
                 (14, [None, dict(b="box", ps=[([("t", "2.")], "l")], pad=2)])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10.5),
    q("많은 사람이 톈쯔산을 보면서도 자연을 지킬 방법은 무엇일까요?"), lines(2, 10.5),
]

make(HERE, "톈쯔산", CONTENT)

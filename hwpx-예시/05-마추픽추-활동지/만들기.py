# 마추픽추 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import W, head, lines, make, q  # noqa: E402

layer = lambda b, n, first=None: [first, dict(b=b, ps=[([("big", str(n))], "c")]), dict(b=b), dict(b=b)]
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("비가 많이 오는 가파른 산비탈에 밭을 만들면 어떤 일이 생길까요?"), lines(1),
    q("잉카 사람들은 이 문제를 어떻게 풀었을까요?"), lines(2),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 마추픽추 도시는 한라산보다 얼마나 높은 곳에 있나요?"),
    ([60, 60, 60], [(10, [dict(b="box", ps=[([("t", "마추픽추  (            ) m")], "c")]), dict(b="box", ps=[([("t", "한라산  (            ) m")], "c")]),
                          dict(b="tint", ps=[([("q", "높이의 차  (          ) m")], "c")])])]),
    q("② 계단밭의 속을 보이는 대로 그리고, 층마다 이름과 하는 일을 쓰세요."),
    ([72, 12, 36, 60], [(7, [dict(b="tint", ps=[([("t", "내가 그린 계단밭의 속")], "c")]), dict(b="tint", ps=[([("t", "층")], "c")], pad=0.5),
                             dict(b="tint", ps=[([("t", "이름")], "c")]), dict(b="tint", ps=[([("t", "하는 일")], "c")])]),
                        (13, layer("d1", 1, dict(b="box", rs=4))), (13, layer("d2", 2)), (13, layer("d2", 3)), (13, layer("d3", 4))]),
    ([W], [(5.5, [dict(b="none", ps=[([("s", "맨 위층이 1번입니다. 하는 일은 아는 층만 써도 됩니다.")], "l")], pad=1)])]),
    q("③ 알맞은 문장에 ○표 하고, 핀에서 찾은 근거를 쓰세요."),
    ([90, 90], [(10, [dict(b="box", ps=[([("t", "(     ) 빙엄이 마추픽추를 발견했다.")], "c")]),
                      dict(b="box", ps=[([("t", "(     ) 빙엄이 마추픽추를 세계에 알렸다.")], "c")])])]),
    lines(2),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2),
    q("마추픽추에 \"잃어버린 도시\" 대신 어떤 별명을 붙이고 싶나요?"),
    ([60, 120], [(12, [dict(b="box", ps=[([("t", "별명 :")], "l")]), dict(b="box", ps=[([("t", "까닭 :")], "l")])])]),
]

make(HERE, "마추픽추", CONTENT)

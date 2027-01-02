# 아이슬란드 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("해변 절벽에 육각형 돌기둥이 서 있습니다. 어떻게 생겼을까요?"), lines(2, 10),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 빙산 전체가 10칸이라면 물속에 잠긴 만큼 색칠하세요. (3번 핀)"),
    ([18] * 10, [(10, [dict(b="box") for _ in range(10)])]),
    q("② 얼음 속을 잘라 본 모습을 그리고, 검은 띠가 무엇인지 쓰세요. (2번 핀)"),
    ([90, 90], [(7, [tint("위에서부터 차례로 그린 얼음 속"), tint("검은 띠는 무엇이고, 무엇을 알려 줄까요?")]), (46, [dict(b="box"), dict(b="box")])]),
    q("③ 화산이 사람에게 주는 위험과 도움을 하나씩 찾아 쓰세요."),
    ([90, 90], [(7, [tint("위험"), tint("도움")]), (22, [dict(b="box"), dict(b="box")])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10),
    q("불과 얼음이 만든 모습 중 가장 신기한 것은 무엇인가요? 까닭도 쓰세요."), lines(2, 10),
]

make(HERE, "아이슬란드", CONTENT)

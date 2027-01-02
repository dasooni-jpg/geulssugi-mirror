# 피라미드 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("피라미드는 누가 지었을까요? 그렇게 생각한 까닭도 쓰세요."), lines(2, 10),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 고대 복원 단추를 눌러 처음 모습과 지금 모습에서 달라진 점을 두 가지 쓰세요."),
    ([90, 90], [(7, [tint("달라진 점 1"), tint("달라진 점 2")]), (18, [dict(b="box"), dict(b="box")])]),
    q("② 왕의 방과 그 위의 빈칸을 그리고, 빈칸을 만든 까닭을 쓰세요."),
    ([72, 36, 72], [(7, [tint("내가 본 왕의 방"), tint("빈칸의 수"), tint("빈칸을 만든 까닭")]),
                    (46, [dict(b="box"), box("(         ) 개"), dict(b="box")])]),
    q("③ 8번 핀을 읽고 알맞은 문장에 ○표 한 뒤, 근거를 쓰세요."),
    ([90, 90], [(10, [box("(     ) 노예가 억지로 지었다."), box("(     ) 품삯과 음식을 받으며 지었다.")])]),
    lines(2, 10),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10),
    q("피라미드에서 가장 놀라웠던 사실은 무엇인가요? 그 까닭도 쓰세요."), lines(2, 10),
]

make(HERE, "피라미드", CONTENT)

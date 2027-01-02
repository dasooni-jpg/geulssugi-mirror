# 그랜드 캐니언 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("길이가 446km나 되는 이 큰 골짜기는 무엇이 만들었을까요?"), lines(2, 10),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 500만 년 동안 1,600m가 깎였다면, 1만 년에 평균 몇 m쯤 깎인 셈일까요?"),
    ([60, 60, 60], [(10, [box("500만 년 동안 1,600 m"), box("1만 년의 (        ) 배"), tint("1만 년에 약 (          ) m", "q")])]),
    q("② 바위 속을 잘라 본 모습을 그리고, 가장 오래된 층을 색칠하세요. (2번 핀)"),
    ([90, 90], [(7, [tint("잘라 본 바위층"), tint("물결선에서 기록이 비어 있는 까닭")]), (44, [dict(b="box"), dict(b="box")])]),
    q("③ 휘어진 강의 바깥쪽과 안쪽을 견주어 쓰세요. (12번 핀)"),
    ([36, 72, 72], [(7, [tint(" "), tint("바깥쪽"), tint("안쪽")]), (10, [tint("물의 빠르기"), dict(b="box"), dict(b="box")]), (14, [tint("일어나는 일"), dict(b="box"), dict(b="box")])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10),
    q("가장 기억에 남는 바위층은 무엇인가요? 어떻게 생겼는지도 쓰세요."), lines(2, 10),
]

make(HERE, "그랜드 캐니언", CONTENT)

# 그레이트 배리어 리프(산호초) 탐험 활동지(A4 한 장) 만들기. 실행: python3 만들기.py
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from 활동지_도구 import head, lines, make, q  # noqa: E402

tint = lambda t, k="t": dict(b="tint", ps=[([(k, t)], "c")])
box = lambda t, k="t": dict(b="box", ps=[([(k, t)], "c")])
CONTENT = [
    head("1", "보기 전 내 예상", "영상을 보기 전에 씁니다."),
    q("산호는 돌일까요, 식물일까요, 동물일까요? 그렇게 생각한 까닭도 쓰세요."), lines(2, 10),
    "gap",
    head("2", "화면에서 찾은 근거", "3D 화면과 핀에서 찾아 씁니다."),
    q("① 산호초의 길이를 찾고, 400km의 몇 배인지 구하세요. (1번 핀)"),
    ([60, 60, 60], [(10, [box("산호초 약 (          ) km"), box("(          ) ÷ 400"), tint("약 (          ) 배", "q")])]),
    q("② 바닷물이 뜨거워지기 전과 뒤의 산호를 그리고, 까닭을 쓰세요. (2번 핀)"),
    ([60, 60, 60], [(7, [tint("알맞은 물"), tint("뜨거워진 물"), tint("산호가 하얘진 까닭")]), (40, [dict(b="box"), dict(b="box"), dict(b="box")])]),
    q("③ 바닷속 동굴이 만들어진 차례를 완성하세요. (7번 핀)"),
    ([60, 60, 60], [(7, [tint("1. 빙하기"), tint("2. 아주 오랫동안"), tint("3. 빙하기가 끝난 뒤")]), (20, [box("바닷물이 낮아져 땅이었다."), dict(b="box"), dict(b="box")])]),
    "gap",
    head("3", "바뀐 내 생각", "처음 예상과 견주어 봅니다."),
    q("처음 예상에서 달라지거나 더 알게 된 점은 무엇인가요?"), lines(2, 10),
    q("산호와 바다거북을 지키려고 내가 할 수 있는 일은 무엇인가요?"), lines(2, 10),
]

make(HERE, "산호초", CONTENT)

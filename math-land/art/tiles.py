# 칸 그림: 빈 땅 6종, 별 칸, 모둠별 땅·별 땅·본부. 사용: python tiles.py <저장 폴더> [이름 앞글자]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
out = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else ''; os.makedirs(out, exist_ok=True)
D = DEEP
def begin():
    reset(336, 448, 40); sun(); ortho(2, up=.3); catcher()
def grass(c='#8fd06a'):
    box(0, 0, -.05, .955, .955 * D, .05, mat('#c79a62', .85), .02); box(0, 0, 0, .955, .955 * D, .075, mat(c, .75), .035)
def slab(t):
    c = TEAM[t]; box(0, 0, 0, .97, .97 * D, .15, mat(c, .4, 0, .3), .05); box(0, 0, .135, .84, .84 * D, .035, pattern(t), .015)
def n0(): grass()
def n1():
    grass('#97d571')
    for x, y, c in ((-.25, .2, '#ffffff'), (.2, .3, '#ffd84a'), (.28, -.2, '#ff9ec0'), (-.1, -.3, '#ffffff'), (-.32, -.1, '#ffd84a')): ball(x, y, .09, .035, mat(c), .7); ball(x, y, .11, .014, mat('#f39a1f'))
def n2(): grass('#89cb66'); tree(-.18, .25, .07, 1.05); tree(.2, .1, .07, .8, '#4aa84d')
def n3(): grass('#83c665'); pine(-.22, .3, .07, 1); pine(.18, .32, .07, 1.2); pine(.0, -.02, .07, .85, '#3dab6c')
def n4(): grass('#93cf6f'); rock(-.12, .2, .12, .17, mat('#b9c2c9', .85), 3); rock(.16, .08, .1, .11, mat('#a5b0b8', .85), 5); tree(.24, .36, .07, .7)
def n5():   # 연못
    grass('#93d16c'); o = cyl(0, .02, .03, .33, .055, mat('#f0d9a0', .9)); o.scale.y = 1.05; o = cyl(0, .02, .04, .28, .055, mat('#38b6e0', .1, 0, 1)); o.scale.y = 1.05
    cyl(-.1, .1, .09, .06, .012, mat('#3fae5a')); cyl(.1, -.06, .09, .05, .012, mat('#3fae5a')); ball(.1, -.06, .115, .025, mat('#ff9ec0')); rock(.3, .22, .1, .07, mat('#b9c2c9', .85), 2)
def st(z):
    cyl(0, .1, z, .27, .06, mat('#fff3d6', .5)); cyl(0, .1, z + .06, .19, .05, mat('#ffe2a0', .5)); star(0, .06, z + .43, .43)
def s0(): grass('#fff3d0'); box(0, 0, .06, .8, .8 * D, .03, mat('#ff9d2e', .5), .012); box(0, 0, .07, .72, .72 * D, .03, mat('#fff8e4', .6), .012); st(.09)
jobs = {'n%d' % i: f for i, f in enumerate((n0, n1, n2, n3, n4, n5))}; jobs['s'] = s0
def team(t):
    def land(): slab(t); house(-.24, .34, .17, .95, TEAM[t]); animal(t, .2, .2, .17, .4, .45)
    def gold(): slab(t); st(.17)
    def home(): slab(t); castle(TEAM[t], .98, 0, -.04, .17)   ; animal(t, -.33, -.34, .17, .34, .45)   # 윗칸 번호를 가리지 않는 크기
    jobs['o%d' % t] = land; jobs['g%d' % t] = gold; jobs['h%d' % t] = home
for t in range(6): team(t)
for n, f in jobs.items():
    if n.startswith(tuple(only.split(','))): begin(); f(); shot('%s/%s.png' % (out, n))

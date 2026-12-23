# 단원별 장면 21장 + 첫 화면 + 표정. 실행: T=2 FONT=글꼴.ttf python scenes.py <결과 폴더> <이름,이름|all>
import sys; sys.path.insert(0, '.'); from kit import *
C = lambda c, r=.45, **k: mat(c, r, **k)
RED, BLUE, GREEN, YEL, PUR, TEAL, PINK, ORG, NAVY, GRAY = '#f2555a', '#3f86f0', '#3fb868', '#ffcb3d', '#9a6bf0', '#25b8b0', '#ff8fb3', '#ff9a3d', '#2c3a63', '#9aa7bd'
LIQ = lambda c: mat(c, .15, 0, .6, .25)
GLASS = lambda: mat('#eaf7ff', .04, 0, .5, 0, .95, 0, .35)
def book(x, y, z, w, d, h, c, rz=0):
    def f(): box(0, 0, 0, w, d, h * .16, C(c), .02); box(0, 0, h * .84, w, d, h * .16, C(c), .02); box(.03, 0, h * .14, w * .94, d * .92, h * .72, mat('#fff6e3', .8), .01); box(-w / 2 + .03, 0, 0, .07, d, h, C(c), .03)
    return group(f, (x, y, z), 1, (0, 0, R(rz)))
def bottle(x, y, z, s, c, lv=.7):
    def f(): egg(0, 0, .42, .42, .42, .42, GLASS()); egg(0, 0, .39, .37, .37, .36, LIQ(c)); cyl(0, 0, .74, .15, .42, GLASS()); ring(0, 0, 1.14, .16, .04, GLASS()); cyl(0, 0, 1.08, .13, .2, mat('#c98d55', .8)); [ball(a, -.3, b, r, mat('#ffffff', .3, 0, 0, .6)) for a, b, r in ((-.12, .5, .035), (.1, .4, .05), (.02, .6, .025))]
    return group(f, (x, y, z), s)
def gear(x, y, z, r, c, n=12, t=.2):
    pts = []
    for i in range(n * 4): a = i * math.tau / (n * 4); q = r * (1 if i % 4 in (1, 2) else .82); pts.append((math.cos(a) * q, math.sin(a) * q))
    poly(pts, t, C(c, .35, metal=.3), (x, y, z), bev=.02); cyl(x, y - .02, z - .16, r * .3, .3, C('#ffffff', .4), rot=(R(90), 0, 0))
def bubble(x, y, z, w, h, c, body=None):
    box(x, y, z, w, .14, h, C(c), .13); poly([(-.12, 0), (.12, 0), (-.05, -.24)], .12, C(c), (x - w * .2, y, z + .03)); body and text(body, x, y - .1, z + h / 2, h * .55, WHITE(), depth=.03)
def globe(x, y, z, r, tilt=23.5, stand=False):
    def f():
        ball(0, 0, 0, r, mat('#4aa8ff', .3, 0, .5))
        rnd = random.Random(5); g = mat('#62c765', .7)
        for lon, lat, sz in ((-60, 5, .5), (-75, 38, .45), (-38, 42, .4), (-20, -5, .42), (-12, -25, .28), (10, 25, .3), (30, 45, .5), (45, 20, .42), (62, 38, .5), (70, -25, .34), (-100, 50, .4), (110, 10, .5), (150, 30, .5), (200, 20, .5)):
            a, b = R(lon - 90), R(lat); p = Vector((math.cos(b) * math.cos(a), math.cos(b) * math.sin(a), math.sin(b)))
            for k in range(3):
                q = (p + Vector((rnd.uniform(-.16, .16), rnd.uniform(-.16, .16), rnd.uniform(-.16, .16)))).normalized(); o = egg(*(q * r * .975), r * sz * .52, r * sz * .42, r * .055, g); o.rotation_euler = q.to_track_quat('Z', 'Y').to_euler()
        for i in (-1, 1): o = egg(0, 0, i * r * .965, r * .3, r * .3, r * .06, WHITE())
        cyl(0, 0, -r * 1.3, .025, r * 2.6, C(RED))
    o = group(f, (x, y, z), 1, (0, R(tilt), 0))
    if stand: cyl(x, y, 0, r * .6, .1, C(NAVY)); cyl(x, y, .05, .06, z - r, C(NAVY))
    return o
def candle(x, y, z, r, h, c='#fff4dc'):
    cyl(x, y, z, r, h, mat(c, .4, 0, .3), bev=.05); cyl(x, y, z + h, .015, .1, C('#222222')); egg(x, y, z + h + .28, .1, .1, .22, mat('#ff7a0a', .5, 0, 0, 1.3)); egg(x, y - .075, z + h + .19, .055, .055, .1, mat('#ffd84a', .5, 0, 0, 1.6)); light('POINT', (x, y - .3, z + h + .4), 14, .15, '#ffb45a')
def battery(x, y, z, s, rot=(0, 0, 0)):
    def f(): cyl(0, 0, 0, .3, .9, C('#2e3440', .35)); cyl(0, 0, .9, .3, .32, mat('#ff9f2e', .3, .5)); cyl(0, 0, 1.22, .12, .1, mat('#d7dde6', .25, .8)); text('+', 0, -.31, 1.05, .32, WHITE(), depth=.02); text('−', 0, -.31, .3, .32, WHITE(), depth=.02)
    return group(f, (x, y, z), s, rot)
def coin(x, y, z, r=.22, flat=True):
    cyl(x, y, z, r, .07, GOLD(), bev=.02) if flat else (cyl(x, y, z, r, .08, GOLD(), rot=(R(90), 0, 0)))
def house(x, y, z, s, wall, roof):
    box(x, y, z, .7 * s, .6 * s, .5 * s, C(wall, .7), .03); poly([(-.46 * s, 0), (.46 * s, 0), (0, .4 * s)], .74 * s, C(roof), (x, y, z + .48 * s), bev=.03); box(x, y - .3 * s, z, .17 * s, .04, .28 * s, WOOD(), .02); [box(x + i * .21 * s, y - .3 * s, z + .24 * s, .12 * s, .03, .13 * s, mat('#8fdcff', .1), .01) for i in (-1, 1)]
def S_(bg, bg2, **k): reset(W, H, SP, bg=bg, bg2=bg2, **k)
def k0():
    S_('#ffe9c9', '#ffd49a'); daram((.15, .1, .62), 1.05, 0, 'hold', 'happy'); book(0, .1, 0, 2.1, 1.5, .32, TEAL, 4); book(.05, .1, .32, 1.8, 1.35, .3, RED, -5)
    for i in (-1, 1): box(i * .27, -.62, 1.42, .52, .05, .62, mat('#fffaf0', .8), .02, (R(-18), 0, R(i * -14))); box(i * .28, -.66, 1.4, .56, .04, .66, C(BLUE), .02, (R(-18), 0, R(i * -14)))
    for x, cs in ((-2.9, (PUR, YEL, GREEN, RED, BLUE)), (2.9, (ORG, TEAL, PINK, NAVY))): [book(x + (i % 2) * .1, .3, i * .34, 1.5 - (i % 3) * .12, 1.1, .33, c, (i * 37) % 17 - 8) for i, c in enumerate(cs)]
    [box(-1.75 + i * .2, .9, 0, .18, .7, 1 + (i * 7 % 4) * .14, C(c), .03) for i, c in enumerate((RED, BLUE, YEL))]; bubble(-1.75, .3, 2.5, .95, .6, PINK, '?'); bubble(1.8, .3, 2.55, .95, .6, TEAL, '!')
def k1():
    S_('#d9f0ff', '#a6d5ff')
    for i, (c, t) in enumerate(((RED, '발단'), (YEL, '전개'), (BLUE, '절정'), (GREEN, '결말'))):
        x = -1.2 + i * 1.5; box(x, 0, .3, 1.3, 1, .75, C(c), .1); text(t, x, -.54, .68, .38, WHITE(), depth=.03); [cyl(x + j * .36, -.55, .03, .25, .12, C(NAVY), rot=(R(90), 0, 0)) for j in (-1, 1)]; i < 3 and box(x + .75, 0, .42, .3, .15, .12, C(GRAY), .02)
    box(-3, 0, .3, 1.5, 1, .55, C(PUR), .1); cyl(-3.35, 0, .85, .33, .1, C(PUR)); cyl(-3.4, 0, .8, .18, .62, C(NAVY), .26); box(-2.65, 0, .8, .7, .95, .75, C(PUR), .08); box(-2.65, 0, 1.55, .85, 1.1, .1, C(YEL), .04); [cyl(-3 + j * .45, -.55, .05, .28, .14, C(NAVY), rot=(R(90), 0, 0)) for j in (-1, 1)]; cloud(-3.2, 0, 2.05, .6); cloud(-2.4, .5, 2.65, .8)
    daram((-1.15, 0, 1.0), .78, 6, 'hi', 'wink'); star(.35, 0, 1.4, .3); poly([(-.35, 0), (.35, 0), (0, .8)], .12, C(ORG), (1.75, 0, 1.05)); heart(3.3, 0, 1.45, .32, C(PINK)); [box(0, y, -.02, 12, .1, .05, C(GRAY, .3, metal=.6), .01) for y in (-.45, .45)]; [tree(x, 2.4, 0, 1.3) for x in (-4, .4, 3.6)]
def k2():
    S_('#ffe3ec', '#ffbdd0'); daram((-1.35, 0, 0), 1.12, 18, 'pointL', 'smile', 'press'); daram((1.45, 0, 0), 1.12, -18, 'hi', 'happy', 'chef', '#4aa3df')
    cyl(0, -.5, 0, .3, .06, C(NAVY)); cyl(0, -.5, 0, .035, 1.05, C(GRAY, .3, metal=.7)); cyl(0, -.5, 1.02, .1, .25, C(NAVY), .13); ball(0, -.5, 1.4, .19, mat('#c9d1dd', .4, .7)); bubble(-.75, .8, 2.75, 1.0, .62, BLUE, '?'); bubble(.75, .8, 3.0, 1.0, .62, ORG, '!')
    box(-3, -.2, 0, .9, .1, 1.2, C(YEL), .04, (R(-14), 0, R(18))); [box(-3.02, -.27, .25 + i * .2, .6, .03, .04, C(NAVY), .01, (R(-14), 0, R(18))) for i in range(4)]; tree(3.3, .9, 0, 1.4); cyl(2.95, -.5, 0, .3, .5, C(TEAL))
def k3():
    S_('#e4e6ff', '#b9c0ff'); cyl(1.35, .1, 0, .75, .14, WOOD()); cyl(1.35, .1, .1, .09, 2.3, GOLD()); ball(1.35, .1, 2.5, .16, GOLD()); tube([(.05, .1, 2.12), (1.35, .1, 2.35), (2.65, .1, 2.58)], .06, GOLD())
    for x, z, c, t in ((.05, 2.12, GREEN, 'O'), (2.65, 2.58, RED, 'X')): [tube([(x, .1, z), (x + d * .5, .1, z - 1.05)], .015, GOLD()) for d in (-1, 1)]; cyl(x, .1, z - 1.14, .34, .12, GOLD(), .56); box(x, .1, z - 1.02, .52, .52, .52, C(c), .09); text(t, x, -.19, z - .76, .42, WHITE(), depth=.03)
    daram((-1.75, 0, 0), 1.25, 12, 'think', 'smile', 'grad'); cyl(-.35, -.9, .02, .16, .5, WOOD(), rot=(0, R(90), 0)); box(-3.3, .4, 0, 1, .7, .3, C(PUR), .04); book(-3.3, .4, .3, .9, .62, .24, YEL, 8); book(-3.25, .4, .54, .8, .6, .24, TEAL, -6)
def km():
    S_('#d8f7f2', '#9fe6dc'); box(1.35, .1, 0, 1.55, .2, 2.75, C(NAVY, .25), .14); box(1.35, -.01, .18, 1.32, .03, 2.38, mat('#eaf6ff', .3, 0, .2, .35), .06)
    for i, c in enumerate((RED, YEL, BLUE, GREEN, PUR, ORG)): box(1 + (i % 2) * .7, -.05, 1.75 - (i // 2) * .68, .5, .06, .5, C(c), .1)
    poly([(-.1, -.14), (.16, 0), (-.1, .14)], .05, WHITE(), (1, -.1, 2.0), bev=.01); heart(1.7, -.1, 2.0, .16, WHITE()); star(1, -.1, 1.32, .16, WHITE())
    daram((-1.2, 0, 0), 1.25, 10, 'think'); cyl(-3.05, .1, .55, .62, .12, GOLD(), rot=(R(90), 0, 0)); cyl(-3.05, -.0, .57, .53, .08, WHITE(), rot=(R(90), 0, 0)); poly([(-.08, 0), (.08, 0), (0, .42)], .05, C(RED), (-3.05, -.08, .62), (R(90), R(30), 0), .01); poly([(-.08, 0), (.08, 0), (0, -.42)], .05, C(BLUE), (-3.05, -.08, .62), (R(90), R(30), 0), .01)
    box(3.1, -.1, 0, 1.0, .6, .75, C(ORG), .1); [cyl(3.1 + i * .24, -.42, .3, .17, .04, C(NAVY), rot=(R(90), 0, 0)) for i in (-1, 1)]; tube([(3.4, -.1, .7), (3.7, -.1, 1.5)], .02, C(GRAY, .3, metal=.7)); box(-2.6, .9, 0, .9, .5, .1, mat('#fffaf0', .8), .02)
def k4():
    S_('#fff1cf', '#ffc98a'); 
    for i, (t, c, x, z, r) in enumerate((('ㄱ', RED, -3.1, 0, 8), ('ㄴ', BLUE, -2.15, 0, -6), ('ㄷ', GREEN, -2.65, .82, 5), ('ㅏ', YEL, 2.2, 0, 6), ('ㅎ', PUR, 3.1, 0, -8), ('ㅣ', TEAL, 2.65, .82, 4))): group(lambda: (box(0, 0, 0, .8, .8, .8, C(c), .1), text(t, 0, -.41, .4, .6, WHITE(), depth=.03)), (x, .1, z), 1, (0, 0, R(r)))
    daram((0, .1, 0), 1.28, 0, 'cheer', 'happy'); bubble(-1.5, .7, 2.3, 1.1, .68, PINK, '말'); bubble(1.55, .7, 2.45, 1.1, .68, BLUE, '글'); [ring(0, .1, .02, 1.1 + i * .42, .025, mat('#8fd8ff', .2)) for i in range(3)]
    ball(3.6, 3, 3.6, .55, mat('#ffdf6b', .5, 0, 0, 1.2))
def k5():
    S_('#e2ecff', '#a9c4ff'); daram((-1.2, 0, 0), 1.22, 12, 'pointL', 'smile', 'press')
    for i in range(5): box(1.6 + (i % 2) * .06, .2, i * .13, 1.6, 1.15, .12, mat('#fdfcf6', .8), .02, (0, 0, R(i * 5 - 9)))
    group(lambda: (box(0, 0, 0, 1.5, .06, 1.95, mat('#fffdf6', .8), .02), text('다람 신문', 0, -.05, 1.68, .27, C(NAVY), depth=.01), box(-.36, -.04, .72, .62, .03, .68, C(BLUE), .03), star(-.36, -.08, 1.05, .2), [box(.36, -.04, .78 + i * .15, .6, .03, .06, C(GRAY), .01) for i in range(5)], [box(0, -.04, .15 + i * .14, 1.3, .03, .06, C(GRAY), .01) for i in range(4)]), (1.6, .1, .68), 1, (R(-10), 0, R(-8)))
    group(lambda: (cyl(0, 0, 0, .14, .85, C(RED), .5), cyl(0, 0, -.25, .16, .3, WHITE()), ring(0, 0, .85, .5, .05, WHITE())), (-3.15, -.1, 1.0), .95, (0, R(-62), 0)); cyl(-3.0, -.1, 0, .06, .95, C(NAVY)); cyl(-3, -.1, 0, .35, .07, C(NAVY))
    box(3.35, -.4, 0, .75, .4, .5, C(NAVY), .08); cyl(3.35, -.68, .1, .19, .2, C(GRAY, .3, metal=.7), rot=(R(90), 0, 0)); cyl(3.35, -.8, .13, .13, .04, mat('#7fc7ff', .1, 0, 1), rot=(R(90), 0, 0)); box(3.2, -.4, .5, .2, .2, .1, C(RED), .03)
def k6():
    S_('#4a3a8a', '#2e2566'); cyl(0, .6, 0, 3.1, .32, WOOD(), bev=.06); 
    for i in (-1, 1): [cyl(i * (2.55 + j * .27), 1.6, .3, .19, 3.4, mat('#d63b52', .8, sheen=.6), bev=.08) for j in range(5)]
    [egg(-3 + i * .75, 1.55, 3.65, .46, .2, .36, mat('#d63b52', .8, sheen=.6)) for i in range(9)]; light('SPOT', (-1, -4, 6.5), 900, .3, '#fff0c0', (0, .3, 1)); daram((-.2, .3, .32), 1.05, 0, 'cheer', 'happy')
    group(lambda: (cyl(0, 0, .45, .19, 1.65, C(YEL), n=6), cyl(0, 0, 0, .02, .45, mat('#ffe2b8', .7), .19, n=6), cyl(0, 0, 2.1, .2, .14, C(GRAY, .3, metal=.7)), cyl(0, 0, 2.24, .19, .2, C(PINK))), (1.55, .1, .34), .95, (0, R(14), 0))
    box(-1.75, .2, .32, .95, .08, .7, mat('#fffaf0', .8), .02, (R(-12), 0, R(12))); [box(-1.75, .13, .5 + i * .14, .6, .02, .035, C(NAVY), .01, (R(-12), 0, R(12))) for i in range(3)]; [star(x, 1.3, z, r) for x, z, r in ((-1.4, 2.9, .2), (1.3, 3.05, .26), (.1, 3.3, .16), (-2, 2.2, .13), (2, 2.3, .15))]; [ball(x, -1.3, .1, .1, mat('#ffe9a0', .5, 0, 0, 4)) for x in (-2, -1, 0, 1, 2)]
def m1():
    S_('#e5dcff', '#b7a2f5'); cyl(.95, 0, 0, .1, .1, C(NAVY)); egg(1.0, 0, .68, .85, .85, .72, C(NAVY, .3, metal=.4)); cyl(1.0, 0, 1.15, .74, .1, mat('#58e0a0', .2, 0, .8, 1)); ring(1.0, 0, 1.24, .76, .09, C(NAVY, .3, metal=.4)); [ball(1 + a, b, 1.3 + c, r, mat('#7df0b8', .2, 0, .8, 1)) for a, b, c, r in ((-.3, -.1, .06, .15), (.2, .1, .1, .19), (.3, -.3, .04, .1), (-.05, -.2, .45, .09), (.15, 0, .75, .07))]
    daram((-1.1, 0, 0), 1.18, 14, 'point', 'smile', 'wizard'); [bottle(x, y, 0, s, c) for x, y, s, c in ((-2.95, .1, 1, PINK), (-3.7, .6, .85, YEL), (2.65, -.1, 1.02, BLUE), (3.5, .4, .9, ORG), (2.35, -1.05, .5, GREEN), (-2.5, -.95, .5, PUR))]; box(0, 1.7, 2.35, 7, .5, .12, WOOD(), .03); [bottle(-2.9 + i * .95, 1.7, 2.47, .5, c) for i, c in enumerate((RED, TEAL, YEL, PUR, GREEN, PINK, BLUE))]
def m2():
    S_('#ffe8d1', '#ffc899'); h = [[3, 2, 1], [2, 0, 1], [1, 0, 0]]; cs = (RED, YEL, BLUE); 
    def f(): [box(c * .66, -r * .66, z * .66, .64, .64, .64, C(cs[z]), .06) for r in range(3) for c in range(3) for z in range(h[r][c])]
    group(f, (.75, .75, 0), 1, (0, 0, R(-26))); daram((-1.55, 0, 0), 1.25, 16, 'point', 'happy', 'helmet'); box(-3.35, .2, 0, .64, .64, .64, C(GREEN), .06, (0, 0, R(20))); box(-3.2, -.75, 0, .5, .5, .5, C(PUR), .06, (0, 0, R(-12)))
    cyl(3.65, 1.4, 0, .1, 3.6, C(ORG)); box(2.5, 1.4, 3.45, 3, .16, .16, C(ORG), .03); tube([(1.5, 1.4, 3.45), (1.5, 1.4, 2.75)], .02, C(NAVY)); box(1.5, 1.4, 2.25, .5, .5, .5, C(TEAL), .06)
def m3():
    S_('#3a4a9a', '#141c4d', ); 
    def f(): cyl(0, 0, .5, .5, 1.3, WHITE(), .46, .04); egg(0, 0, 1.8, .46, .46, .85, C(RED)); cyl(0, 0, .3, .36, .25, C(NAVY), .46); ring(0, -.47, 1.35, .2, .05, C(YEL), (R(90), 0, 0)); cyl(0, -.44, 1.3, .19, .1, mat('#8fe0ff', .08, 0, 1, .3), rot=(R(90), 0, 0)); [poly([(0, 0), (.55, -.35), (.55, .1), (0, .75)], .1, C(RED), (.38 * math.cos(a), .38 * math.sin(a), .5), (R(90), 0, a)) for a in (0, R(180), R(270))]; egg(0, 0, .12, .24, .24, .5, mat('#ffa42e', .5, 0, 0, 6)); egg(0, -.05, .15, .13, .13, .3, mat('#fff1b0', .5, 0, 0, 9))
    group(f, (1.3, 0, .75), 1.08, (0, R(9), 0)); [ball(1.1 + a, b, c, r, mat('#ffffff', .9)) for a, b, c, r in ((0, 0, .15, .42), (-.55, .1, .1, .34), (.55, 0, .12, .38), (-1, .2, .05, .24), (1.05, .2, .06, .28), (.2, -.5, .05, .25))]
    daram((-1.5, 0, 0), 1.22, 14, 'point', 'happy', 'goggle'); ball(3.6, 3, 3.3, .55, C(ORG)); ring(3.6, 3, 3.3, .85, .07, C(YEL), (R(70), R(20), 0)); ball(-3.6, 3, 3.2, .4, C(TEAL)); rnd = random.Random(3); [ball(rnd.uniform(-6, 6), 5.2, rnd.uniform(1.5, 5.5), rnd.uniform(.02, .045), mat('#ffffff', .5, 0, 0, 6)) for _ in range(50)]; cyl(3.2, -.2, 0, .32, .85, C(GREEN)); text('3.6', 3.2, -.53, .45, .26, WHITE(), depth=.02)
def glass(x, y, z, s, c, lv):
    def f(): cyl(0, 0, 0, .3, .95, GLASS(), .4); cyl(0, 0, .04, .27, .88 * lv, LIQ(c), .27 + .1 * lv); tube([(.05, 0, .3), (.18, 0, 1.15), (.38, 0, 1.3)], .035, C(RED)); cyl(-.33, 0, .75, .2, .05, C(c), rot=(R(90), 0, 0)); cyl(-.33, -.01, .75, .15, .06, mat('#fff2c0', .5), rot=(R(90), 0, 0))
    return group(f, (x, y, z), s)
def m4():
    S_('#fff3c4', '#ffd873'); box(0, -.3, 0, 7.4, .9, .95, WOOD(), .06); box(0, -.32, .95, 7.7, 1.05, .12, C('#fff7e6'), .05); daram((0, .55, .35), 1.12, 0, 'cheer', 'happy', 'chef')
    [glass(x, -.4, 1.06, s, c, l) for x, s, c, l in ((-2.75, 1, RED, .9), (-1.75, .92, PUR, .7), (1.8, .92, YEL, .75), (2.8, 1, ORG, .9))]; [ball(x, -.5, 1.22, .16, C(c)) for x, c in ((-1.05, ORG), (1.08, YEL))]
    for i in range(9): egg(-3.6 + i * .9, .2, 3.45, .46, .55, .32, C(RED if i % 2 else '#ffffff'))
    [cyl(x, .5, 0, .07, 3.4, WHITE()) for x in (-3.9, 3.9)]; text('2 : 3', 0, -.78, .48, .55, WHITE(), depth=.04)
def wheel(x, y, z, r, c):
    ring(x, y, z, r, .12, C(NAVY, .7), (R(90), 0, 0)); ring(x, y, z, r * .86, .05, C(c, .3, metal=.3), (R(90), 0, 0)); [tube([(x, y, z), (x + math.cos(a) * r * .85, y, z + math.sin(a) * r * .85)], .022, C('#e8edf5', .3, metal=.6)) for a in [k * math.tau / 10 for k in range(10)]]; cyl(x, y, z - .1, .13, .2, C(c), rot=(R(90), 0, 0))
def m5():
    S_('#d6f5dd', '#97dfab'); wheel(1.25, 0, 1.12, 1.0, RED); box(0, -.1, 0, 14, 1.3, .03, C('#5b6780', .9), .01); [box(-5 + i * 1.1, -.1, .03, .5, .08, .01, WHITE(), .002) for i in range(10)]; tube([(-.1, -.6, .06), (3.9, -.6, .06)], .03, C(YEL)); daram((-1.3, 0, .03), 1.22, 14, 'point', 'happy')
    for i in range(6): a = i * math.tau / 6 + .1; q = 1.0; group(lambda: (poly([(0, 0)] + [(math.cos(t) * .72, math.sin(t) * .72) for t in [R(-28 + k * 8) for k in range(8)]], .1, C('#ffd166'), (0, 0, 0), (0, 0, 0), .02), tube([(math.cos(t) * .74, math.sin(t) * .74, .02) for t in [R(-27 + k * 11) for k in range(6)]], .075, C('#d98d3f', .7)), cyl(.42, .05, .03, .1, .04, C(RED)), cyl(.6, -.13, .03, .07, .04, C(GREEN))), (-3.2 + math.cos(a) * .07, -.1 + math.sin(a) * .07, .95), .95, (R(58), 0, a * 1) if 0 else (0, 0, a))
    cyl(-3.2, -.1, 0, .1, .88, WOOD()); cyl(-3.2, -.1, 0, .5, .08, WOOD()); cyl(-3.2, -.1, .86, .85, .05, WHITE()); [tree(x, 2.6, 0, 1.4) for x in (-2.2, .2, 3.8)]
def m6():
    S_('#d5ecff', '#94c4f5'); box(0, .2, 0, 9, 1.3, .42, C(NAVY), .08); box(0, .2, .42, 9, 1.1, .06, C(GRAY), .02); [cyl(-4 + i * .8, -.5, .08, .13, .08, C(YEL), rot=(R(90), 0, 0)) for i in range(11)]
    cyl(-2.95, .1, .48, .42, 1.05, C(RED)); cyl(-2.95, .1, .7, .43, .55, WHITE()); cyl(1.35, .1, .48, .55, 1.25, C(YEL), .005, .01); ball(2.7, .1, 1.0, .52, C(BLUE)); cyl(3.85, .1, .48, .42, 1.0, C(GREEN)); text('원', -2.95, -.34, .97, .32, C(RED), depth=.02)
    daram((-.75, .2, .48), 1.12, 6, 'cheer', 'happy', 'helmet'); box(-2.2, 2, 1.5, 1.6, .05, .85, mat('#fff6da', .7), .02); [cyl(-2.2, 1.95, z - .16, .24, .05, mat('#ffd0d5', .7), rot=(R(90), 0, 0)) for z in (2.62, 1.22)]; gear(2.1, 2.1, 2.7, .7, ORG); gear(3.15, 2.1, 2.05, .5, TEAL, 9)
def s1():
    S_('#2f3f86', '#10173f'); ball(.35, 1.9, 2.75, .62, mat('#ffa400', .5, 0, 0, .8)); light('POINT', (.35, -.6, 1.6), 200, .5, '#ffd98a'); globe(1.75, -.1, 1.25, .92); daram((-1.55, -.1, 0), 1.18, 16, 'point'); [ring(0, 1.3, .75, 3.5, .014, mat('#a9b8ff', .5, 0, 0, 1), (R(6), 0, 0))]
    for x, c, s in ((-3.45, PINK, 1), (3.4, '#58c25a', 1)): tree(x, .3, 0, s * 1.1, c)
    tree(-2.7, 1.5, 0, 1, ORG); pine(3.0, 1.6, 0, 1.2, '#e9f3ff'); rnd = random.Random(8); [ball(rnd.uniform(-6, 6), 5.2, rnd.uniform(1.8, 5.5), rnd.uniform(.02, .045), mat('#ffffff', .5, 0, 0, 6)) for _ in range(50)]
def s2():
    S_('#5b4a94', '#2c2358'); candle(.75, 0, 0, .26, 1.0); candle(1.95, .1, 0, .22, .7, '#ffd4d4'); 
    def dome(): cyl(0, 0, 0, .62, 1.5, GLASS()); egg(0, 0, 1.5, .62, .62, .35, GLASS()); ball(0, 0, 1.88, .1, GLASS())
    group(dome, (1.95, .1, .0), .95); daram((-1.3, 0, 0), 1.24, 14, 'point', 'smile', 'goggle')
    group(lambda: (cyl(0, 0, 0, .55, .85, GLASS(), .16), cyl(0, 0, .03, .5, .42, LIQ(TEAL), .33), cyl(0, 0, .85, .16, .4, GLASS()), ring(0, 0, 1.25, .18, .035, GLASS())), (3.2, .1, 0), 1.1); [cyl(-3.3 + i * .3, .2, 0, .09, 1.0, GLASS()) or cyl(-3.3 + i * .3, .2, .02, .075, .5 + i * .12, LIQ(c)) for i, c in enumerate((RED, YEL, BLUE))]; box(-3, .2, .55, 1.15, .32, .08, WOOD(), .02); box(-3, .2, 0, 1.15, .42, .08, WOOD(), .02)
    cyl(-2.5, -.9, .05, .06, .75, WOOD(), rot=(0, R(80), 0)); egg(-2.05, -.9, .5, .09, .09, .1, C(RED))
def s3():
    S_('#dbeeff', '#8fbdf0'); 
    def bulb(): egg(0, 0, 1.15, .62, .62, .66, mat('#fff0a8', .08, 0, .6, 1.6)); cyl(0, 0, .35, .3, .35, mat('#cfd6e0', .3, .8), .3); [ring(0, 0, .4 + i * .1, .3, .035, mat('#aab4c2', .3, .8)) for i in range(3)]; cyl(0, 0, .2, .34, .18, C(NAVY))
    group(bulb, (1.35, .1, 0), 1.15); light('POINT', (1.35, -.9, 1.6), 60, .5, '#ffe9a0'); battery(2.95, 0, .3, .95, (0, R(-90), 0)); tube([(3.0, 0, .3), (3.5, -.5, .05), (2.2, -.85, .05), (1.35, -.4, .12)], .035, C(RED)); tube([(1.7, 0, .3), (2, .7, .05), (1.5, .8, .05), (1.35, .4, .2)], .035, C(BLUE)); daram((-1.3, 0, 0), 1.24, 12, 'cheer', 'happy', 'goggle')
    group(lambda: (tube([(-.42, 0, 0), (-.42, 0, .55), (0, 0, 1.0), (.42, 0, .55), (.42, 0, 0)], .17, C(RED)), [cyl(i * .42, 0, -.28, .172, .3, mat('#dfe5ee', .3, .6)) for i in (-1, 1)]), (-3.2, .1, 1.25), .95, (R(180), 0, 0)); [tube([(-3.4 + a, -.3, b), (-3.3 + a, -.3, b + .22), (-3.2 + a, -.3, b), (-3.27 + a, -.3, b - .1), (-3.33 + a, -.3, b)], .018, C(GRAY, .2, metal=.9)) for a, b in ((0, .15), (.35, .2), (-.3, .3), (.15, .5))]
def s4():
    S_('#dff7ff', '#9fdcf0')
    def robo(): box(0, 0, .35, .85, .65, .8, WHITE(), .16); box(0, 0, 1.25, 1.05, .75, .75, WHITE(), .2); box(0, -.36, 1.38, .8, .08, .46, C(NAVY, .15), .1); [ball(i * .2, -.42, 1.62, .08, mat('#6ff0ff', .3, 0, 0, 3)) for i in (-1, 1)]; cyl(0, 0, 2.0, .025, .25, C(GRAY)); ball(0, 0, 2.3, .09, C(RED, emit=.5)); [tube([(i * .45, 0, .95), (i * .72, -.1, .75), (i * .78, -.3, 1.0 if i > 0 else .55)], .09, C(TEAL)) for i in (-1, 1)]; [cyl(i * .24, 0, 0, .16, .4, C(TEAL)) for i in (-1, 1)]; heart(0, -.36, .78, .15, C(RED))
    group(robo, (1.3, 0, 0), 1.08, (0, 0, R(-12))); daram((-1.15, 0, 0), 1.2, 10, 'hi', 'happy', 'grad'); cyl(2.95, .1, 0, .5, .35, C(ORG), .55); cyl(2.95, .1, .3, .5, .06, mat('#6b4526', .9)); tube([(2.95, .1, .3), (2.97, .1, .75), (2.93, .1, 1.05)], .04, C(GREEN)); [egg(2.95 + i * .2, .1, .9 + (i > 0) * .15, .22, .08, .1, C(GREEN), (0, -i * .5, 0)) for i in (-1, 1)]; cyl(2.95, .1, .32, .52, 1.0, GLASS()); egg(2.95, .1, 1.32, .52, .52, .35, GLASS())
    cyl(-3.1, .3, 0, .07, 2.4, WHITE()); [poly([(-.05, 0), (.07, .1), (.03, 1.05), (-.02, 1.05)], .04, WHITE(), (-3.1, .2, 2.4), (R(90), R(a), 0), .01) for a in (15, 135, 255)]; ball(-3.1, .18, 2.4, .11, C(GRAY)); box(-2.6, 1.3, .3, 1.2, .06, .8, mat('#2b4fa8', .15, .3, 1), .02, (R(-35), 0, 0))
def o1():
    S_('#cdefff', '#83c9f5'); cyl(0, .5, -.25, 4.1, .3, mat('#54b6ea', .2, 0, .8)); cyl(-2.6, .4, 0, 1.15, .13, mat('#f1d08a', .9)); cyl(2.55, .4, 0, 1.2, .13, mat('#f4fbff', .7)); cyl(0, .3, 0, 1.3, .16, mat('#7bcf6a', .9))
    cyl(-2.9, .6, .12, .75, .95, mat('#e2b154', .9), .01, .01, 4, (0, 0, R(45))); 
    def palm(x, y, s): tube([(x, y, .1), (x + .08 * s, y, .6 * s), (x + .2 * s, y, 1.15 * s)], .06 * s, WOOD()); [poly([(0, -.03), (.25, -.1), (.62, 0), (.25, .1), (0, .03)], .03, C('#3fae5a'), (x + .2 * s, y, 1.17 * s), (0, R(24), k * math.tau / 7), .005) for k in range(7)]
    palm(-1.95, .1, 1.05); egg(2.75, .5, .13, .55, .55, .5, WHITE()); cyl(2.75, .0, .1, .2, .3, WHITE(), rot=(R(90), 0, 0)); cyl(2.75, -.13, .13, .14, .06, C(NAVY), rot=(R(90), 0, 0)); pine(3.45, .9, .1, .9, '#e9f3ff'); pine(1.85, .8, .1, .85); cyl(.75, 1.5, .1, .9, 1.7, C('#8c93a8', .9), .02, .02, 7); cyl(.75, 1.5, 1.28, .3, .53, WHITE(), .01, .02, 7); daram((-.2, .1, .16), 1.0, 0, 'cheer', 'happy', 'press')
    group(lambda: (egg(0, 0, 0, .68, .68, .74, C(RED)), [egg(0, 0, 0, .69, .2, .745, C(YEL), (0, 0, R(a))) for a in (30, 90, 150)], box(0, 0, -1.25, .36, .36, .28, WOOD(), .04), [tube([(i * .16, -.1, -1.0), (i * .4, -.1, -.6)], .012, C(NAVY)) for i in (-1, 1)]), (-1.75, 2, 3.2), .85); cloud(2.2, 3, 3.4, 1); cloud(-3.8, 3, 2.9, .8)
def o2():
    S_('#fff0d9', '#ffcf94'); box(-.9, .1, 0, 3.0, .9, .85, WOOD(), .05); box(-.9, .1, .85, 3.2, 1.05, .1, C('#fff7e6'), .04); daram((-.9, .75, .3), 1.05, 0, 'cheer', 'happy', 'chef'); [cyl(x, .1, 0, .05, 3.05, WHITE()) for x in (-2.4, .6)]
    for i in range(7): egg(-2.4 + i * .5, -.05, 3.05, .26, .6, .24, C(RED if i % 2 else '#ffffff'))
    [ball(-1.95 + (i % 4) * .22, -.2, 1.06 + (i // 4) * .18, .12, C(c)) for i, c in enumerate((RED, ORG, RED, ORG, GREEN, RED))]; [box(.1 + (i % 2) * .3, -.15, .95 + (i // 2) * .26, .27, .3, .25, C(c), .03) for i, c in enumerate((BLUE, TEAL, PUR))]
    for x, n in ((1.45, 4), (1.95, 7), (2.45, 10)): [coin(x, -.6, i * .075) for i in range(n)]
    group(lambda: (poly([(-1.3, .45), (1.4, .45), (1.05, -.1), (-1.1, -.1)], .7, C(NAVY), (0, 0, .1)), box(-.85, 0, .55, .4, .5, .65, WHITE(), .05), [box(-.3 + (i % 3) * .5, 0, .55 + (i // 3) * .3, .47, .5, .29, C(c), .02) for i, c in enumerate((RED, YEL, GREEN, BLUE, ORG, PUR))]), (2.7, 2, .1), 1.05); box(2.9, 2.2, -.03, 4.2, 2.2, .1, mat('#5fc0ee', .2, 0, .8), .04)
    house(-3.55, .9, 0, 1.3, '#ffe9c9', BLUE)
def o3():
    S_('#d4f4e6', '#8fdcc0'); globe(0, .5, 1.0, 1.02, 12); [daram((x, y, 0), .92, t, p, f, None, h) for x, y, t, p, f, h in ((-1.75, 0, 14, 'point', 'happy', '#b566cc'), (1.75, 0, -14, 'pointL', 'happy', '#3f9be0'))]; daram((0, .55, 1.98), .62, 0, 'cheer', 'happy', None, '#f0a030')
    house(-3.3, .6, 0, 1.1, '#fff0d8', RED); house(3.35, .6, 0, 1.1, '#e8f4ff', GREEN); cyl(-2.6, 1.8, 0, .06, 2.2, WHITE()); [poly([(-.05, 0), (.07, .1), (.03, .9), (-.02, .9)], .04, WHITE(), (-2.6, 1.7, 2.2), (R(90), R(a), 0), .01) for a in (35, 155, 275)]; tree(2.6, 1.8, 0, 1.3); [heart(x, .2, z, .2, C(RED)) for x, z in ((-1.05, 2.75), (1.05, 2.75))]; cloud(-3.6, 3, 3.3, .9); cloud(3.4, 3, 3.5, .9)
def hub():
    reset(1600, 640, SP, bg='#bfe6ff', bg2='#7dbdf7'); cam((0, -10.5, 3.2), (0, 0, 1.45), 42)
    [daram((x, 0, 0), 1.12, t, p, f, h, c) for x, t, p, f, h, c in ((-3.6, 12, 'hi', 'happy', 'press', '#f07a8c'), (-1.25, 5, 'cheer', 'wink', 'wizard', '#b566cc'), (1.25, -5, 'cheer', 'happy', 'goggle', '#3f9be0'), (3.6, -12, 'hi', 'happy', 'chef', '#46b87a'))]
    for i, c in enumerate((RED, YEL, BLUE)): book(-5.3, .4, i * .33, 1.4, 1, .32, c, i * 9 - 9)
    box(-2.45, .5, 0, .6, .6, .6, C(YEL), .06, (0, 0, R(20))); box(-2.45, .5, .6, .6, .6, .6, C(RED), .06, (0, 0, R(8))); globe(5.3, .3, .95, .75, 23, True); group(lambda: (egg(0, 0, .8, .42, .42, .45, mat('#fff0a8', .08, 0, .6, 1.4)), cyl(0, 0, .15, .2, .3, mat('#cfd6e0', .3, .8))), (2.45, .4, 0), 1)
    cloud(-5.6, 3.5, 3.6, 1.1); cloud(5.2, 3.5, 3.9, 1.1); cloud(.2, 4, 4.4, .9); [star(x, 1, z, r) for x, z, r in ((-2.4, 3.1, .2), (0, 3.4, .26), (2.4, 3.15, .2))]
def face(name, pose, f, hat=None):
    def g(): reset(420, 480, SP, clear=True); cam((0, -7.6, 2.1), (.12, 0, 1.12), 72); daram((0, 0, 0), 1, 0, pose, f, hat)
    return g
ALL = {n: globals()[n] for n in 'k0 k1 k2 k3 km k4 k5 k6 m1 m2 m3 m4 m5 m6 s1 s2 s3 s4 o1 o2 o3 hub'.split()}
ALL.update(p_hi=face('hi', 'hi', 'wink'), p_yes=face('yes', 'cheer', 'happy'), p_no=face('no', 'oops', 'oops'), p_think=face('think', 'think', 'smile'), p_win=face('win', 'cheer', 'happy', 'grad'))
if __name__ == '__main__':
    W, H, SP = (640, 384, 12) if os.environ.get('DRAFT') else (1200, 720, 56); out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in (ALL if sys.argv[2] == 'all' else sys.argv[2].split(',')):
        try:
            ALL[n]()
            if not bpy.context.scene.camera: cam()
            shot(f'{out}/{n}.png'); print('OK', n, flush=True)
        except Exception as e: import traceback; traceback.print_exc(); print('FAIL', n, e, flush=True)

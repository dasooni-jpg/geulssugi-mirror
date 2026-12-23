# 큰 그림: 섬 지도판, 표지 풍경, 시상대, 큰 성, 상 그림, 제목. 사용: python scenes.py <저장 폴더> <글꼴> [이름 앞글자들]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import noise
out, font = sys.argv[1], sys.argv[2]; only = sys.argv[3] if len(sys.argv) > 3 else ''; os.makedirs(out, exist_ok=True)
SAND, GRASS, CLIFF = '#f6dfa6', '#79bf58', '#c79a62'
def blob(rx, ry, sq, seed, amp, n=160):   # 울퉁불퉁한 섬 테두리
    p = []
    for i in range(n):
        a = i * math.tau / n; c, s = math.cos(a), math.sin(a); k = (abs(c) ** sq + abs(s) ** sq) ** (-1 / sq); w = 1 + amp * noise.noise((c * 2.4 + seed, s * 2.4, seed))
        p.append((rx * c * k * w, ry * s * k * w))
    return p
def island():
    reset(1704, 1344, 40); sun(); ortho(14.2); D = DEEP
    poly(blob(6.62, 5.12 * D, 9, 1.3, .035), .16, mat(SAND, .9), (0, 0, -.27), bev=.07); poly(blob(6.36, 4.84 * D, 11, 4.2, .02), .16, mat(CLIFF, .9), (0, 0, -.17), bev=.03); poly(blob(6.36, 4.84 * D, 11, 4.2, .02), .08, mat(GRASS, .85), (0, 0, -.055), bev=.03)
    R = random.Random(4)
    for x, y in ((-6.45, 4.2), (6.4, -4.3), (6.42, 3.0), (-6.42, -3.3)): palm(x, y * D, -.2, 1.15)
    for i in range(22):
        a = R.random() * math.tau; c, s = math.cos(a), math.sin(a); k = (abs(c) ** 9 + abs(s) ** 9) ** (-1 / 9); rock(6.5 * c * k, 5.0 * D * s * k, -.15, R.uniform(.05, .13), mat(R.choice(['#b9c2c9', '#d3c3a4', '#a5b0b8']), .9), i)
def front(w, h, scale, up, tilt=66, samples=64):
    reset(w, h, samples); sun(3.4, (50, 4, -32)); c = ortho(scale); c.rotation_euler = (math.radians(tilt), 0, 0); c.location = c.rotation_euler.to_matrix() @ Vector((0, up, 30))
def big(t):
    def f(): front(480, 600, 1.96, .655, 60); castle(TEAM[t], 1.25); animal(t, .44, -.52, 0, .52, .2)
    return f
def pet(t):
    def f(): front(440, 520, 1.5, .61, 76); animal(t)
    return f
def ship(): front(400, 400, 1.0, .22, 60); boat(0, 0, .1, 1.05, '#ff9d2e')
def step(n):
    def f():
        h = {1: 1.0, 2: .72, 3: .5}[n]; c = {1: '#ffc83a', 2: '#dfe7ee', 3: '#e2a06a'}[n]; l = {1: '#ffdc72', 2: '#f4f8fb', 3: '#f3bd90'}[n]; k = {1: '#f09a10', 2: '#93a5b5', 3: '#b56a35'}[n]
        front(720, round(720 * (h * .98 + .34) / 1.3), 1.3, 0, 78); cam = bpy.context.scene.camera; cam.location = cam.rotation_euler.to_matrix() @ Vector((0, h * .49, 30))
        box(0, 0, 0, 1.2, .7, h - .08, mat(c, .3, 0, .5), .04); box(0, -.35, .13, 1.0, .03, h - .3, mat(l, .3, 0, .5), .012); box(0, 0, h - .1, 1.26, .76, .1, mat(k, .4, 0, .4), .03); box(0, 0, 0, 1.26, .76, .07, mat(k, .4, 0, .4), .03)
    return f
def medal_a(): # 꼼꼼상: 돋보기
    front(420, 420, 1.3, 0, 90); bpy.ops.mesh.primitive_torus_add(major_radius=.3, minor_radius=.055, location=(-.08, 0, .1), rotation=(math.pi / 2, 0, 0), major_segments=64); done(bpy.context.object, GOLD()); c = cyl(0, 0, 0, .28, .03, mat('#a9e2f7', .08, 0, 1)); c.rotation_euler.x = math.pi / 2; c.location = (-.08, .02, .1)
    b = box(0, 0, 0, .12, .12, .42, mat('#e5484d', .35, 0, .5), .05); b.location = (.29, 0, -.29); b.rotation_euler.y = -math.pi / 4
    m = mat('#2e9e5b', .3); poly([(-.15, .02), (-.05, -.1), (.17, .14), (.12, .19), (-.05, .01), (-.1, .07)], .05, m, (-.09, -.06, .08), (math.pi / 2, 0, 0), .015)
def medal_b(): # 설명 나눔상: 말풍선
    front(420, 420, 1.3, 0, 90)
    def bub(x, y, z, s, c): b = box(0, 0, 0, .72 * s, .16, .5 * s, mat(c, .35, 0, .5), .075 * s); b.location = (x, y, z); poly([(0, 0), (.2 * s, 0), (-.04 * s, -.2 * s)], .12, mat(c, .35, 0, .5), (x - .12 * s, y, z - .22 * s), (math.pi / 2, 0, 0), .02)
    bub(.14, .15, .2, .95, '#0f9fb0'); bub(-.12, -.1, -.08, 1.05, '#ffffff')
    for i in range(3): ball(-.33 + i * .21, -.2, -.08, .06, mat(('#e5484d', '#f2b705', '#2f6fde')[i], .3, 0, .5))
def medal_c(): # 도전상: 산꼭대기 깃발
    front(420, 420, 1.3, 0, 84); cyl(-.05, 0, -.5, .46, .78, mat('#7fb7a0', .7), .03, .02, 7); cyl(-.05, -.0, .02, .165, .27, mat('#ffffff', .6), .032, .02, 7); cyl(.3, .1, -.5, .28, .42, mat('#5f9d86', .7), .03, .02, 7); flag(-.05, 0, .24, .34, '#e5484d', 1.5)
def text(ch, x, z, size, color):   # 흰 테두리는 pack.py 가 둘러 줌
    c = bpy.data.curves.new('t', 'FONT'); c.body = ch; c.font = FONT; c.size = size; c.align_x = 'CENTER'; c.extrude = .1; c.bevel_depth = .02; c.bevel_resolution = 3
    o = bpy.data.objects.new('t', c); o.location = (x, 0, z); o.rotation_euler = (math.pi / 2, 0, 0); bpy.context.collection.objects.link(o); c.materials.append(mat(color, .3, 0, .6)); return o
def logo():
    global FONT; front(1500, 700, 5.5, .06, 80); FONT = bpy.data.fonts.load(font)
    for i, ch in enumerate('땅따먹기'): text(ch, -1.92 + i * 1.28, -.9 + (.07 if i % 2 else 0), 1.2, (TEAM[0], '#f59a0c', TEAM[2], TEAM[1])[i])
    for i, ch in enumerate('수학'): text(ch, -.4 + i * .8, .45, .74, '#14304a')
    star(-1.12, 0, .72, .27, tilt=90); star(1.12, 0, .72, .27, tilt=90)
def logo_en(): # 영어 제목
    global FONT; front(1500, 700, 5.5, .06, 80); FONT = bpy.data.fonts.load(font); bpy.context.view_layer.update()
    def word(w, z, size, colors): # 글자 너비대로 나란히 놓음
        os_ = [text(ch, 0, z, size, colors[i % len(colors)]) for i, ch in enumerate(w)]; bpy.context.view_layer.update(); gap = size * .05; ws = [o.dimensions.x for o in os_]; x = -(sum(ws) + gap * (len(w) - 1)) / 2
        for i, (o, d) in enumerate(zip(os_, ws)): c = [v[0] for v in o.bound_box]; o.location.x = x - min(c); o.location.z += .05 if i % 2 else 0; x += d + gap
    word('Math', .42, .86, ('#14304a',)); word('LandGrab', -.86, 1.0, (TEAM[0], '#f59a0c', TEAM[2], TEAM[1]))
    star(-1.62, 0, .72, .27, tilt=90); star(1.62, 0, .72, .27, tilt=90)
def land(x, y, r, seed, color, extra=()):
    poly([(px * 1.0, py) for px, py in blob(r * 1.22, r * 1.22, 2, seed, .22)], .3, mat(SAND, .9), (x, y, .02), bev=.12); poly(blob(r, r, 2, seed, .22), .34, mat(CLIFF, .9), (x, y, .22), bev=.05); poly(blob(r * 1.01, r * 1.01, 2, seed, .22), .12, mat('#7cc95a', .85), (x, y, .42), bev=.05)
    if color: castle(color, r * 1.05, x, y + r * .12, .47)
    R = random.Random(int(seed * 10))
    for i in range(int(r * 7)):
        a = R.uniform(0, math.tau); d = r * R.uniform(.62, .84); (pine if R.random() < .5 else tree)(x + math.cos(a) * d, y + math.sin(a) * d, .46, R.uniform(.9, 1.5) * (r ** .4))
def sign(k, x, y, z, s, color, a=0):
    m = mat(color, .3, 0, .6); n0 = set(bpy.data.objects); b = lambda x, z, w, h: setattr(box(0, 0, 0, w, .24, h, m, .07), 'location', (x, 0, z))
    if k in '+x': b(0, 0, .8, .24); b(0, 0, .24, .8)
    if k in '/=-': b(0, .16 if k == '=' else 0, .8, .22)
    if k == '=': b(0, -.18, .8, .22)
    if k == '/': ball(0, 0, .32, .15, m); ball(0, 0, -.32, .15, m)
    r = bpy.data.objects.new('s', None); bpy.context.collection.objects.link(r)
    for o in set(bpy.data.objects) - n0 - {r}: o.parent = r
    r.location = (x, y, z); r.scale = (s, s, s); r.rotation_euler = (0, math.radians(45 if k == 'x' else 0) + a, .15)
def cloud(x, y, z, s):
    m = mat('#ffffff', 1, 0, 0, .12)
    for dx, dz, r in ((-1.1, 0, .55), (-.4, .22, .8), (.45, .15, .7), (1.15, -.05, .48), (0, -.1, .7)): ball(x + dx * s, y, z + dz * s, r * s, m, .8)
def hero():
    s = reset(1920, 1080, 80, False); s.render.image_settings.color_mode = 'RGB'; sun(3.6, (52, 6, -34))
    nt = s.world.node_tree; bg = nt.nodes['Background']; bg.inputs[1].default_value = .95; g = nt.nodes.new('ShaderNodeTexGradient'); r = nt.nodes.new('ShaderNodeValToRGB'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, math.pi / 2, 0)
    nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; e[0].position = 0; e[0].color = lin('#d8f3ff'); e[1].position = .55; e[1].color = lin('#4aa9ee')
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 100, 0)); w = mat('#22b5d3', .12, 0, .3); done(bpy.context.object, w, smooth=False); nt = w.node_tree; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 260; n.inputs['Detail'].default_value = 3; b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .16; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Generated'], n.inputs['Vector']); nt.links.new(n.outputs[0], b.inputs['Height']); nt.links.new(b.outputs[0], nt.nodes['Principled BSDF'].inputs['Normal'])
    c = bpy.data.cameras.new('c'); c.lens = 34; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, -12, 6.2); o.rotation_euler = (math.radians(74), 0, 0); s.camera = o
    land(-6.1, -.2, 2.0, 1.1, TEAM[0]); land(6.3, .1, 2.0, 2.3, TEAM[1]); land(-9.6, 9, 2.3, 3.1, TEAM[2]); land(9.6, 9.5, 2.3, 4.7, TEAM[3]); land(-4.2, 18, 2.4, 5.9, TEAM[4]); land(5.0, 19, 2.4, 6.2, TEAM[5]); land(0, 26, 2, 7.7, None)
    palm(-4.3, -1.5, .15, 2.4); palm(8.4, -1.5, .15, 2.2); boat(-1.9, 4.5, .05, 1.3, TEAM[3], .3); boat(3.1, 7.5, .05, 1.3, TEAM[0], -.35); boat(-3.2, 10, .05, 1.2, TEAM[1], .1)
    sign('+', -4.05, -3.4, .32, .75, TEAM[3], .2); sign('/', 3.9, -3.5, .3, .75, TEAM[4], -.15); sign('x', 6.0, -4.2, .28, .55, TEAM[2], .1); sign('=', -6.2, -4.0, .28, .6, TEAM[5], -.1)
    for q in ((-13, 30, 12, 1.7), (12, 34, 14.5, 2), (-3, 40, 16.5, 1.6), (22, 30, 9, 1.4), (-24, 34, 9.5, 1.6)): cloud(*q)
jobs = dict(island=island, hero=hero, logo=logo, logo_en=logo_en, m0=medal_a, m1=medal_b, m2=medal_c, **{'p%d' % n: step(n) for n in (1, 2, 3)}, a_ship=ship, **{'a%d' % t: pet(t) for t in range(6)}, **{'c%d' % t: big(t) for t in range(6)})
for n, f in jobs.items():
    if n.startswith(tuple(only.split(','))): f(); shot('%s/%s.png' % (out, n))

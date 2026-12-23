# 수학 땅따먹기 그림 부품 — 블렌더(bpy)로 성·땅·나무·별을 만듦. 모두 직접 만든 모양이라 저작권 걱정이 없음
import bpy, math, random
from mathutils import Vector
TEAM = ['#e5484d', '#2f6fde', '#2e9e5b', '#f2b705', '#8e4ec6', '#0f9fb0']
TILT = math.radians(35); DEEP = 1 / math.cos(TILT)   # 비스듬히 내려다봐도 칸이 정사각형으로 보이게 앞뒤를 늘림
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
def reset(w, h, samples=64, clear=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = clear
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = lin('#cfe6ff'); wd.node_tree.nodes['Background'].inputs[1].default_value = .75
    _m.clear(); return s
def sun(power=3.6, rot=(30, 4, -34), size=.14, color='#fff1d8'):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.angle = size; l.color = lin(color)[:3]; o = bpy.data.objects.new('sun', l); o.rotation_euler = [math.radians(a) for a in rot]; bpy.context.collection.objects.link(o); return o
def ortho(scale, at=(0, 0, 0), up=0):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = scale; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    o.rotation_euler = (TILT, 0, 0); m = o.rotation_euler.to_matrix(); o.location = Vector(at) + m @ Vector((0, up, 30)); bpy.context.scene.camera = o; return o
_m = {}
def mat(color, rough=.55, metal=0, coat=0, emit=0):
    k = (color, rough, metal, coat, emit)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(color); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Coat Weight'].default_value = coat
    if emit: b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    _m[k] = m; return m
def pattern(t):   # 색만으로 구별하지 않도록 모둠마다 다른 무늬
    n = 128; img = bpy.data.images.new('p%d' % t, n, n); a, base = [], lin(TEAM[t]); px = []
    srgb = [int(TEAM[t][i:i + 2], 16) / 255 for i in (1, 3, 5)]
    for y in range(n):
        for x in range(n):
            on = [False, (x + y) % 32 < 12, ((x % 32) - 16) ** 2 + ((y % 32) - 16) ** 2 < 46, y % 32 < 10, x % 32 < 10, (x - y) % 24 < 9][t]
            k = .24 if on else 0; k = -.10 if on and t == 3 else k
            px += [min(1, c + (1 - c) * k) if k >= 0 else c * (1 + k) for c in srgb] + [1]
    img.pixels = px; img.pack()
    m = bpy.data.materials.new('pat%d' % t); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .4; b.inputs['Coat Weight'].default_value = .3
    tc = nt.nodes.new('ShaderNodeTexCoord'); tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img; nt.links.new(tc.outputs['Generated'], tx.inputs['Vector']); nt.links.new(tx.outputs['Color'], b.inputs['Base Color']); return m
def done(o, m, bev=0, seg=3, smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
    if smooth: bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40)); o.select_set(False)
    return o
def box(x, y, z, w, d, h, m, bev=.03, rot=0):   # z 는 바닥 높이
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(0, 0, rot)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return done(o, m, bev)
def cyl(x, y, z, r, h, m, r2=None, bev=.015, n=40):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2)); return done(bpy.context.object, m, bev)
def ball(x, y, z, r, m, sq=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale.z = sq; return done(o, m)
def rock(x, y, z, r, m, seed=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, y, z)); o = bpy.context.object; R = random.Random(seed)
    for v in o.data.vertices: v.co *= R.uniform(.82, 1.12)
    o.scale.z = .75; return done(o, m, .02, 2)
def poly(pts, thick, m, loc, rot=(0, 0, 0), bev=.03):   # 납작한 모양을 두껍게
    me = bpy.data.meshes.new('p'); n = len(pts); me.from_pydata([(x, y, -thick / 2) for x, y in pts] + [(x, y, thick / 2) for x, y in pts], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
    o = bpy.data.objects.new('p', me); o.location = loc; o.rotation_euler = rot; bpy.context.collection.objects.link(o); return done(o, m, bev)
GOLD = lambda: mat('#ffc21a', .24, .35, .6)
STONE = lambda: mat('#f1e7d6', .7)
def star(x, y, z, r, m=None, tilt=62, thick=None):
    pts = [(math.sin(i * math.pi / 5) * r * (1 if i % 2 == 0 else .52), math.cos(i * math.pi / 5) * r * (1 if i % 2 == 0 else .52)) for i in range(10)]
    return poly(pts, thick or r * .5, m or GOLD(), (x, y, z), (math.radians(tilt), 0, 0), r * .13)
def flag(x, y, z, h, color, s=1):
    cyl(x, y, z, .014 * s, h, mat('#7a5230'), bev=0); ball(x, y, z + h, .028 * s, GOLD())
    me = bpy.data.meshes.new('f'); n = 10; vs = []; fs = []; L, H = .27 * s, .17 * s
    for i in range(n + 1):
        u = i / n; yy = math.sin(u * 5.2) * .035 * s * u
        vs += [(u * L, yy, -H * (1 - .12 * u)), (u * L, yy, -.02 * s)]
    for i in range(n): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new('f', me); o.location = (x, y, z + h); bpy.context.collection.objects.link(o); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .012 * s; return done(o, mat(color, .5))
def top(style, x, y, z, r, h, color):   # 모둠마다 다른 지붕. r 처마 반지름, h 높이
    m = mat(color, .38, 0, .4); tip = z + h
    if style == 0: cyl(x, y, z, r, h, m, .002, .008)                                   # 1모둠 고깔
    elif style == 1:                                                                    # 2모둠 둥근 지붕
        ball(x, y, z + r * .25, r * 1.02, m, 1.1); cyl(x, y, z, r * 1.08, r * .22, m); tip = z + r * 1.35; cyl(x, y, tip - r * .1, r * .16, r * .5, GOLD(), .002, 0); tip += r * .4
    elif style == 2:                                                                    # 3모둠 네모 지붕
        o = cyl(x, y, z, r * 1.3, h * .85, m, .002, .008, 4); o.rotation_euler.z = math.pi / 4; tip = z + h * .85
    elif style == 3:                                                                    # 4모둠 왕관
        cyl(x, y, z, r * 1.05, r * .5, m)
        for i in range(8): a = i * math.tau / 8 + .39; cyl(x + math.cos(a) * r * .86, y + math.sin(a) * r * .86, z + r * .45, r * .3, r * .75, m, .004, .004, 12); ball(x + math.cos(a) * r * .86, y + math.sin(a) * r * .86, z + r * 1.22, r * .13, GOLD())
        tip = z + r * .5
    elif style == 4: cyl(x, y, z, r * .92, h * 1.55, m, .002, .008); cyl(x, y, z, r * 1.12, r * .2, GOLD()); tip = z + h * 1.55   # 5모둠 뾰족탑
    else:                                                                               # 6모둠 층층 지붕
        for i, k in enumerate((1.12, .82, .52)): cyl(x, y, z + h * .3 * i, r * k, h * .36, m, r * k * .45, .008)
        tip = z + h * .95
    return tip
def tower(x, y, z, r, h, color, style=0):
    cyl(x, y, z, r, h, STONE(), r * .93); cyl(x, y, z + h, r * 1.2, r * .32, mat('#dccdb4', .7)); t = top(style, x, y, z + h + r * .32, r * 1.32, r * 1.875, color)
    if style != 3: ball(x, y, t, r * .15, GOLD())
def castle(color, s=1, x=0, y=0, z=0):
    style = TEAM.index(color)
    n0 = set(bpy.data.objects); st = STONE(); dk = mat('#dccdb4', .7)
    box(0, 0, 0, .74, .62, .07, mat('#c9b795', .8), .03)
    box(0, .03, .05, .5, .4, .36, st, .02)
    for i in range(4): box(-.19 + i * .127, -.15, .41, .075, .07, .07, dk, .012)
    for i in (-1, 1):
        for j in (0, 1): box(i * .225, -.02 + j * .13, .41, .06, .075, .07, dk, .012)
    box(0, .1, .3, .26, .22, .42, st, .02); tip = top(style, 0, .1, .72, .215, .3, color); ball(0, .1, tip, .022, GOLD())
    for i in (-1, 1): tower(i * .28, -.16, .05, .105, .42, color, style); tower(i * .27, .22, .05, .1, .56, color, style)
    cyl(0, -.172, .05, .075, .05, mat('#6b4526', .7), bev=0).rotation_euler.x = 0
    door = mat('#6b4526', .6); box(0, -.175, .05, .15, .04, .14, door, .01); c = cyl(0, -.175, .17, .075, .046, door, bev=0); c.rotation_euler.x = math.pi / 2; c.location = (0, -.175, .19)
    for i in (-1, 1): box(i * .15, -.172, .25, .05, .02, .085, mat('#39597a', .2), .01)
    box(0, -.013, .5, .06, .02, .1, mat('#39597a', .2), .01); flag(0, .1, tip - .04, .32, color)
    root = bpy.data.objects.new('castle', None); bpy.context.collection.objects.link(root)
    for o in set(bpy.data.objects) - n0 - {root}:
        if o.parent is None: o.parent = root
    root.scale = (s, s, s); root.location = (x, y, z); return root
def pine(x, y, z, s=1, c='#2f9b61'):
    cyl(x, y, z, .035 * s, .12 * s, mat('#8a5a34', .8), bev=0)
    for i, (r, h) in enumerate(((.16, .2), (.13, .19), (.095, .18))): cyl(x, y, z + (.09 + i * .11) * s, r * s, h * s, mat(c, .65), .004, .012)
def tree(x, y, z, s=1, c='#58b74d'):
    cyl(x, y, z, .035 * s, .18 * s, mat('#8a5a34', .8), bev=0); m = mat(c, .7); ball(x, y, z + .28 * s, .15 * s, m); ball(x - .09 * s, y - .02, z + .22 * s, .1 * s, m); ball(x + .09 * s, y - .03, z + .23 * s, .11 * s, m)
def palm(x, y, z, s=1):
    for i in range(6): cyl(x + .012 * i * i * s * .5, y, z + i * .075 * s, .035 * s, .085 * s, mat('#a8733f', .8), .028 * s, 0)
    tx, tz = x + .15 * s, z + .46 * s
    for k in range(7):
        a = k * math.tau / 7; pts = [(0, -.02), (.12, -.06), (.3, 0), (.12, .06), (0, .02)]; o = poly([(p[0] * s, p[1] * s) for p in pts], .012 * s, mat('#3fae5a', .6), (tx, y, tz), (0, math.radians(22), a), 0)
def house(x, y, z, s, color):
    box(x, y, z, .24 * s, .2 * s, .16 * s, mat('#fff3df', .7), .012); roof = poly([(-.16 * s, 0), (.16 * s, 0), (0, .14 * s)], .26 * s, mat(color, .45), (x, y, z + .155 * s), (math.pi / 2, 0, 0), .012); box(x, y - .102 * s, z, .055 * s, .012, .09 * s, mat('#6b4526'), .004)
def boat(x, y, z, s, color, a=0):
    n0 = set(bpy.data.objects); h = poly([(-.3, .1), (.3, .1), (.2, -.08), (-.2, -.08)], .2, mat('#a8693a', .6), (0, 0, .06), (math.pi / 2, 0, 0), .03); cyl(0, 0, .1, .015, .56, mat('#7a5230'), bev=0)
    poly([(.02, 0), (.3, .02), (.02, .42)], .015, mat('#ffffff', .6), (0, 0, .2), (math.pi / 2, 0, 0), 0); poly([(-.02, .02), (-.2, .04), (-.02, .36)], .015, mat(color, .5), (0, 0, .2), (math.pi / 2, 0, 0), 0)
    r = bpy.data.objects.new('boat', None); bpy.context.collection.objects.link(r)
    for o in set(bpy.data.objects) - n0 - {r}: o.parent = r
    r.location = (x, y, z); r.scale = (s, s, s); r.rotation_euler.z = a
def egg(x, y, z, rx, ry, rz, m, turn=0):
    o = ball(0, 0, 0, 1, m); o.scale = (rx, ry, rz); o.location = (x, y, z); o.rotation_euler.y = turn; return o
def animal(t, x=0, y=0, z=0, s=1, lean=0):   # 모둠 동물: 여우·펭귄·개구리·병아리·토끼·곰. 키 약 1, 앞은 -y
    n0 = set(bpy.data.objects); M = lambda c, r=.6: mat(c, r, 0, .15); ink = mat('#1d2430', .15, 0, 1); white = M('#ffffff')
    main = M(('#f27f35', '#2d4468', '#63c44d', '#ffd23f', '#f6efff', '#b0764a')[t]); pale = M(('#fff1e0', '#ffffff', '#dff5c0', '#fff0a8', '#ffffff', '#efd2ae')[t]); beak = M('#ff9a2e')
    egg(0, 0, .24, .24, .2, .25, main); egg(0, -.09, .22, .165, .14, .19, pale); egg(0, -.02, .64, .32, .28, .28, main)
    bpy.ops.mesh.primitive_torus_add(major_radius=.2, minor_radius=.05, location=(0, -.01, .42), major_segments=48); done(bpy.context.object, mat(TEAM[t], .5)); e = egg(.12, -.22, .34, .045, .03, .1, mat(TEAM[t], .5), -.2)
    for i in (-1, 1):
        egg(i * .12, -.1, .03, .085, .12, .05, beak if t in (1, 3) else main)
        egg(i * .24, -.03, .27, .06, .08, .14, main, -i * .5)
        ex, ez = (i * .125, .66) if t != 2 else (i * .16, .9); ey = -.262 if t != 2 else -.13
        if t == 2: egg(i * .16, -.03, .88, .11, .11, .11, main); egg(i * .16, -.075, .895, .08, .08, .08, white); ey = -.14
        egg(ex, ey, ez, .04, .03, .052, ink); egg(ex + .012, ey - .025, ez + .02, .013, .01, .015, mat('#ffffff', .2, 0, 0, 1)); egg(i * .2, -.215 if t != 2 else -.24, .57, .045, .02, .028, M('#ff9aa2'))
        if t == 0: c = cyl(0, 0, 0, .115, .24, main, .01, .01, 24); c.location = (i * .19, .02, .94); c.rotation_euler.y = i * .22; c = cyl(0, 0, 0, .06, .14, M('#3b2a26'), .006, 0, 24); c.location = (i * .195, -.05, .93); c.rotation_euler.y = i * .22; egg(i * .1, -.2, .55, .13, .1, .1, pale)
        if t == 1: egg(i * .1, -.13, .63, .15, .16, .19, pale)
        if t == 4: egg(i * .11, .02, 1.05, .07, .05, .24, main, i * .14); egg(i * .112, -.03, 1.05, .036, .03, .17, M('#ffb3c7'), i * .14)
        if t == 5: egg(i * .23, .0, .87, .1, .06, .1, main); egg(i * .23, -.045, .87, .06, .04, .06, pale)
    if t == 1 or t == 3: c = cyl(0, 0, 0, .065, .13, beak, .008, .008, 20); c.location = (0, -.32, .58); c.rotation_euler.x = math.pi / 2
    elif t == 2: egg(0, -.27, .575, .11, .02, .014, M('#3c7a30'))
    else:
        if t != 0: egg(0, -.24, .56, .1, .07, .075, pale)
        egg(0, -.3, .59, .038, .03, .028, M('#ff7f9c') if t == 4 else ink)
    if t == 3:
        for i in (-1, 0, 1): egg(i * .04, 0, .95, .022, .02, .07, main, i * .5)
    if t == 0: egg(.26, .16, .26, .11, .12, .22, main, .6); egg(.37, .16, .42, .07, .08, .09, pale, .6)
    r = bpy.data.objects.new('a', None); bpy.context.collection.objects.link(r)
    for o in set(bpy.data.objects) - n0 - {r}:
        if o.parent is None: o.parent = r
    r.location = (x, y, z); r.scale = (s, s, s); r.rotation_euler.x = -lean; return r
def catcher(z=0):
    bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, z)); bpy.context.object.is_shadow_catcher = True
def shot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

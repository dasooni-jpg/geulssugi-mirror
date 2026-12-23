# 6-2 복습 그림 부품 — 블렌더(bpy)로 다람쌤 마스코트와 소품을 만듦. 모두 직접 만든 모양
import bpy, math, random, os
from mathutils import Vector
R = math.radians
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
_m = {}
def mat(c, rough=.5, metal=0, coat=.15, emit=0, glass=0, sheen=0, alpha=1):
    k = (c, rough, metal, coat, emit, glass, sheen, alpha)
    if k in _m: return _m[k]
    m = bpy.data.materials.new(c); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = lin(c); I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat
    if emit: I['Emission Color'].default_value = lin(c); I['Emission Strength'].default_value = emit
    if glass: I['Transmission Weight'].default_value = glass; I['IOR'].default_value = 1.2
    if sheen: I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .4
    if alpha < 1: I['Alpha'].default_value = alpha
    _m[k] = m; return m
def reset(w, h, samples=48, clear=False, shadow=False, bg='#bfe3ff', bg2=None, floor=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 6
    s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .03; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', '4'))
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = clear
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; b.inputs[0].default_value = lin('#e8f1ff'); b.inputs[1].default_value = .55
    light('AREA', (-4.5, -5, 7), 620, 4, '#fff0d6'); light('AREA', (5.5, -4, 4), 230, 4, '#dfe9ff'); light('AREA', (0, 4.5, 6), 380, 3, '#ffffff')
    if floor and not clear:   # 둥글게 이어진 배경지
        n = 24; vs = []; fs = []; prof = [(-14, 0)] + [(4 + 3 * math.sin(a * math.pi / 2 / 10), 3 - 3 * math.cos(a * math.pi / 2 / 10)) for a in range(11)] + [(7, 16)]
        for y, z in prof: vs += [(-22, y, z), (22, y, z)]
        for i in range(len(prof) - 1): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        me = bpy.data.meshes.new('bg'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('bg', me); bpy.context.collection.objects.link(o)
        m = bpy.data.materials.new('bg'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9
        tc = nt.nodes.new('ShaderNodeNewGeometry'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 7; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
        nt.links.new(tc.outputs['Position'], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = lin(bg); mx.inputs[7].default_value = lin(bg2 or bg); nt.links.new(mx.outputs[2], b.inputs['Base Color']); me.materials.append(m)
        for p in me.polygons: p.use_smooth = True
    if clear and shadow:
        bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.is_shadow_catcher = True
    return s
def light(kind, at, power, size, color, to=(0, 0, 1)):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = lin(color)[:3]
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def cam(at=(0, -9.6, 3.1), to=(0, 0, 1.25), lens=41):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; return o
def done(o, m, bev=0, seg=3):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=R(40)); o.select_set(False); return o
def box(x, y, z, w, d, h, m, bev=.05, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler = rot; return done(o, m, bev)
def cyl(x, y, z, r, h, m, r2=None, bev=.03, n=64, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, y, z + h / 2)); o = bpy.context.object; o.rotation_euler = rot; return done(o, m, bev)
def egg(x, y, z, rx, ry, rz, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=(x, y, z)); o = bpy.context.object; o.scale = (rx, ry, rz); o.rotation_euler = rot; return done(o, m)
def ball(x, y, z, r, m): return egg(x, y, z, r, r, r, m)
def ring(x, y, z, r, t, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, location=(x, y, z), rotation=rot, major_segments=64, minor_segments=16); return done(bpy.context.object, m)
def tube(pts, r, m, radii=None, cyclic=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 8; cu.use_fill_caps = True; sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        q = sp.bezier_points[i]; q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'; q.radius = radii[i] if radii else 1
    sp.use_cyclic_u = cyclic; sp.resolution_u = 16; o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); cu.materials.append(m); return o
def poly(pts, thick, m, loc, rot=(R(90), 0, 0), bev=.03):
    me = bpy.data.meshes.new('p'); n = len(pts); me.from_pydata([(x, y, -thick / 2) for x, y in pts] + [(x, y, thick / 2) for x, y in pts], [], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)])
    o = bpy.data.objects.new('p', me); o.location = loc; o.rotation_euler = rot; bpy.context.collection.objects.link(o); return done(o, m, bev)
def text(s, x, y, z, size, m, rot=(R(90), 0, 0), depth=.06):
    cu = bpy.data.curves.new('x', 'FONT'); cu.body = s; cu.font = bpy.data.fonts.load(os.environ['FONT'], check_existing=True); cu.size = size; cu.extrude = depth; cu.bevel_depth = .004; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    o = bpy.data.objects.new('x', cu); o.location = (x, y, z); o.rotation_euler = rot; bpy.context.collection.objects.link(o); cu.materials.append(m); return o
def star(x, y, z, r, m=None, rot=(R(90), 0, 0)):
    return poly([(math.sin(i * math.pi / 5) * r * (1 if i % 2 == 0 else .5), math.cos(i * math.pi / 5) * r * (1 if i % 2 == 0 else .5)) for i in range(10)], r * .35, m or GOLD(), (x, y, z), rot, r * .1)
def heart(x, y, z, r, m):
    pts = [(.062 * r * 16 * math.sin(t) ** 3, .062 * r * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [i * math.tau / 40 for i in range(40)]]; return poly(pts[::-1], r * .4, m, (x, y, z), bev=r * .1)
GOLD = lambda: mat('#ffc21a', .22, .4, .6)
WHITE = lambda: mat('#ffffff', .45)
WOOD = lambda: mat('#b97a45', .6)
def group(fn, at=(0, 0, 0), s=1, rot=(0, 0, 0)):
    n0 = set(bpy.data.objects); fn(); r = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(r)
    for o in set(bpy.data.objects) - n0 - {r}:
        if o.parent is None: o.parent = r
    r.location = at; r.scale = (s, s, s); r.rotation_euler = rot; return r
# ── 다람쌤 (보라색 후드 다람쥐). 키 약 2, 앞은 -y ──
def limb(a, b, r, m): return tube([a, tuple((Vector(a) + Vector(b)) / 2), b], r, m, [1, .97, .92])
POSE = {   # (왼손, 오른손) 끝 위치
    'hi': ((-.78, -.25, 1.52), (.62, -.38, .72)), 'cheer': ((-.72, -.15, 1.72), (.72, -.15, 1.72)), 'think': ((-.55, -.42, .62), (.2, -.62, 1.02)),
    'point': ((-.58, -.35, .66), (.95, -.42, 1.12)), 'hold': ((-.34, -.66, .82), (.34, -.66, .82)), 'oops': ((-.5, -.42, 1.12), (.5, -.42, 1.12)), 'pointL': ((-.95, -.42, 1.12), (.58, -.35, .66)) }
def daram(at=(0, 0, 0), s=1, turn=0, pose='hi', face='smile', hat=None, hood='#b566cc'):
    def f():
        fur = mat('#f2ad4e', .75, 0, 0, sheen=.6); cream = mat('#ffe7c2', .75, 0, 0, sheen=.6); brown = mat('#b8701f', .75, 0, 0, sheen=.5); hd = mat(hood, .85, 0, 0, sheen=.5); hd2 = mat('#9a4fb3', .85, 0, 0, sheen=.5); ink = mat('#17131a', .12, 0, 1); pink = mat('#ffa3c4', .8, 0, 0)
        # 꼬리: 뒤에서 위로 크게 말림
        P = [(.3, .5, .3), (.78, .62, .5), (1.12, .64, 1.0), (1.14, .62, 1.55), (.86, .6, 1.86), (.62, .58, 1.66), (.76, .56, 1.46)]
        tube(P, .34, fur, [.5, .9, 1.1, 1.05, .82, .56, .3]); tube([(x + .03, y + .17, z + .03) for x, y, z in P[:5]], .2, brown, [.5, 1, 1.25, 1.1, .5]); tube([(x - .13, y - .14, z) for x, y, z in P[1:5]], .24, cream, [.35, 1, .95, .3]); ball(P[4][0] - .13, P[4][1] - .14, P[4][2], .072, cream)
        # 몸통(후드티), 발
        egg(0, 0, .62, .47, .4, .5, hd); ring(0, .02, 1.03, .3, .105, hd2, (R(-8), 0, 0)); egg(0, .3, 1.02, .3, .16, .2, hd2)
        box(0, -.385, .36, .44, .06, .24, hd2, .06, (R(-12), 0, 0)); ring(0, 0, .27, .33, .07, hd2)
        for i in (-1, 1):
            egg(i * .22, -.12, .1, .17, .25, .11, fur); tube([(i * .1, -.36, .96), (i * .115, -.43, .82), (i * .1, -.43, .7)], .018, WHITE()); ball(i * .1, -.435, .69, .03, WHITE())
        # 머리
        egg(0, 0, 1.52, .62, .52, .5, fur); egg(-.23, -.2, 1.38, .33, .33, .28, cream); egg(.23, -.2, 1.38, .33, .33, .28, cream); egg(0, -.33, 1.36, .24, .2, .17, cream)
        for i, k in ((-1, .8), (0, 1), (1, .8)): tube([(i * .15, -.44 + abs(i) * .02, 1.76), (i * .165, -.3, 1.93), (i * .17, -.05, 2.03 - abs(i) * .015), (i * .165, .2, 1.98)], .042, brown, [.4, k, k, .4])
        for i in (-1, 1):
            egg(i * .44, .06, 1.95, .185, .1, .2, fur, (0, i * .25, 0)); egg(i * .44, -.015, 1.945, .115, .06, .13, cream, (0, i * .25, 0)); egg(i * .41, -.425, 1.36, .105, .04, .07, pink, (0, 0, i * .55))
            if face == 'wink' and i == 1: tube([(.13, -.535, 1.55), (.215, -.52, 1.6), (.3, -.475, 1.55)], .022, ink)
            elif face == 'happy': tube([(i * .13, -.535, 1.53), (i * .215, -.525, 1.61), (i * .3, -.475, 1.53)], .024, ink)
            else: egg(i * .215, -.485, 1.555, .07, .045, .092, ink); ball(i * .215 + .022, -.532, 1.592, .021, mat('#ffffff', .3, 0, 0, 1.5)); ball(i * .215 - .02, -.528, 1.525, .011, mat('#ffffff', .3, 0, 0, 1.2))
            if face == 'oops': tube([(i * .1, -.5, 1.74), (i * .3, -.45, 1.69)], .018, brown)
        egg(0, -.535, 1.445, .042, .03, .03, ink)
        if face == 'oops': egg(0, -.522, 1.335, .04, .02, .03, mat('#c0394b', .5))
        else: tube([(-.09, -.518, 1.375), (-.045, -.535, 1.35), (0, -.54, 1.375), (.045, -.535, 1.35), (.09, -.518, 1.375)], .011, ink); egg(0, -.522, 1.325, .05, .02, .042, mat('#e2526a', .5))
        for i, h in zip((-1, 1), POSE[pose]):
            sh = (i * .4, -.04, .86); limb(sh, h, .135, hd); ball(*sh, .137, hd); d = (Vector(h) - Vector(sh)).normalized(); w = Vector(h) + d * .02; ball(*w, .135, hd2); p = Vector(h) + d * .13; ball(*p, .125, fur)
        if hat == 'grad': cyl(0, 0, 1.93, .36, .2, mat('#2c3a63', .6), .33); box(0, 0, 2.13, .95, .95, .05, mat('#2c3a63', .6), .02, (0, 0, R(45))); tube([(0, 0, 2.2), (.4, -.2, 2.2), (.48, -.26, 1.95)], .018, GOLD())
        if hat == 'helmet': egg(0, 0, 1.86, .56, .5, .34, mat('#ffcf33', .3, 0, .6)); cyl(0, -.08, 1.8, .64, .05, mat('#ffcf33', .3, 0, .6)); box(0, -.05, 2.05, .12, .7, .18, mat('#f0b400', .3, 0, .6), .05)
        if hat == 'chef': cyl(0, 0, 1.92, .33, .26, WHITE()); [ball(math.cos(a) * .22, math.sin(a) * .22, 2.3, .22, WHITE()) for a in [k * math.tau / 6 for k in range(6)]]; ball(0, 0, 2.4, .25, WHITE())
        if hat == 'wizard': cyl(0, 0, 1.9, .62, .05, mat('#4a4fc4', .7)); cyl(0, 0, 1.93, .4, .85, mat('#4a4fc4', .7), .02); star(0, -.31, 2.2, .13)
        if hat == 'press': cyl(0, 0, 1.92, .58, .05, mat('#8a6a48', .8)); cyl(0, 0, 1.95, .38, .26, mat('#8a6a48', .8), .34); cyl(0, 0, 1.97, .39, .08, mat('#3b2a20', .8)); box(.28, -.27, 2.0, .2, .02, .2, WHITE(), .01, (0, 0, R(40)))
        if hat == 'goggle': [ring(i * .2, -.44, 1.82, .13, .04, mat('#38465e', .4)) or None for i in ()]; [ring(i * .19, -.4, 1.86, .13, .035, mat('#38465e', .4), (R(72), 0, 0)) and cyl(i * .19, -.4, 1.85, .12, .02, mat('#9fe4ff', .1, 0, 1), rot=(R(72), 0, 0)) for i in (-1, 1)]; ring(0, .0, 1.84, .56, .035, mat('#38465e', .5))
    return group(f, at, s, (0, 0, R(turn)))
def tree(x, y, z=0, s=1, c='#5dbb53'):
    cyl(x, y, z, .09 * s, .5 * s, WOOD()); m = mat(c, .8, 0, 0); [ball(x + a * s, y + b * s, z + h * s, r * s, m) for a, b, h, r in ((0, 0, .85, .38), (-.24, -.05, .7, .27), (.25, -.04, .72, .29), (0, -.2, .68, .26))]
def pine(x, y, z=0, s=1, c='#2f8f5b'):
    cyl(x, y, z, .08 * s, .3 * s, WOOD()); [cyl(x, y, z + (.22 + i * .3) * s, r * s, .5 * s, mat(c, .8, 0, 0), .01) for i, r in enumerate((.46, .36, .25))]
def cloud(x, y, z, s=1): [ball(x + a * s, y, z + b * s, r * s, mat('#ffffff', .9, 0, 0)) for a, b, r in ((0, 0, .34), (-.36, -.07, .24), (.37, -.06, .26), (.16, .16, .24))]
def shot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

# 다람 수학 마을 3D 그림. 사용: python village.py <저장 폴더> [이름 앞글자] [빠르게면 숫자 샘플]
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from mathutils import noise
from bpy_extras.object_utils import world_to_camera_view as proj
out = sys.argv[1]; only = sys.argv[2] if len(sys.argv) > 2 else ''; SM = int(sys.argv[3]) if len(sys.argv) > 3 else 96; os.makedirs(out, exist_ok=True)
WOOD = lambda: mat('#a9703f', .6); DARK = lambda: mat('#5d3a20', .6); CREAM = lambda: mat('#fff0d6', .6)
def glass(c='#eaf7ff', a=.14):
    k = ('glass', c)
    if k in _m: return _m[k]
    m = bpy.data.materials.new('glass'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(c); b.inputs['Roughness'].default_value = .05; b.inputs['Alpha'].default_value = a; b.inputs['Coat Weight'].default_value = 1; _m[k] = m; return m
from kit import _m
def rcyl(x, y, z, r, l, m, axis='y', **k):   # 누운 원기둥, 가운데 기준
    o = cyl(0, 0, 0, r, l, m, **k); o.location = (x, y, z); o.rotation_euler = (math.pi / 2, 0, 0) if axis == 'y' else (0, math.pi / 2, 0); return o
def torus(x, y, z, R, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=(x, y, z), rotation=rot, major_segments=64, minor_segments=16); return done(bpy.context.object, m)
def bar(a, b, r, m):
    a, b = Vector(a), Vector(b); o = cyl(0, 0, 0, r, (b - a).length, m, bev=0, n=12); o.location = (a + b) / 2; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (b - a).to_track_quat('Z', 'Y'); return o
def door(x, y, z, w, h, c):
    box(x, y, z, w + .1, .05, h + .06, mat('#ffffff', .5), .015); box(x, y - .03, z, w, .05, h, mat(c, .4, 0, .3), .02); ball(x + w * .32, y - .075, z + h * .48, .028, GOLD())
def window(x, y, z, w, h, frame='#ffffff'):
    box(x, y, z, w + .1, .05, h + .1, mat(frame, .5), .015); box(x, y - .02, z + .05, w, .04, h, mat('#ffe9a6', .3, 0, .6, .55), .005); box(x, y - .045, z + .05, .03, .02, h, mat(frame, .5), 0); box(x, y - .045, z + .05 + h / 2 - .015, w, .02, .03, mat(frame, .5), 0); box(x, y - .06, z - .02, w + .18, .1, .05, mat(frame, .5), .01)
def orange(x, y, z, r=.1): ball(x, y, z, r, mat('#ff9417', .5, 0, .3)); cyl(x, y, z + r * .92, r * .12, r * .2, mat('#4b8b3b'), bev=0)
def cup(x, y, z, s, c='#ff7a0a', lv=.72):
    cyl(x, y, z, .34 * s, 1.0 * s, glass(), .46 * s, .01, 64); cyl(x, y, z + .02 * s, .325 * s, lv * s, mat(c, .3, 0, .4), (.325 + .118 * lv) * s, .02 * s, 64)
    torus(x, y, z + 1.0 * s, .46 * s, .022 * s, mat('#ffffff', .2, 0, 1))
def shop1():
    box(0, 0, 0, 2.5, 1.5, .1, mat('#e9d2ac', .8)); box(0, .05, .1, 2.2, 1.25, 1.2, CREAM(), .04); box(0, .05, .1, 2.24, 1.29, .2, mat('#e8772e', .5), .02)
    door(0, -.59, .1, .42, .78, '#a84a12'); window(-.7, -.59, .5, .5, .42); window(.7, -.59, .5, .5, .42)
    for i in range(9):
        m = mat('#ef7a27' if i % 2 == 0 else '#ffffff', .5); x = -1.12 + i * .28
        o = box(0, 0, 0, .28, .62, .045, m, .01); o.location = (x, -.84, 1.17); o.rotation_euler.x = math.radians(28); rcyl(x, -1.11, 1.02, .14, .045, m, n=24)
    box(0, .05, 1.3, 2.4, 1.42, .12, mat('#d2601a', .45, 0, .3), .04); cyl(0, .05, 1.42, .62, .08, mat('#ffffff', .4), n=64)
    cup(0, .05, 1.5, 1.05); bar((.1, .05, 1.7), (.42, -.02, 3.0), .045, mat('#ef4b3a', .3, 0, .5)); s = rcyl(-.42, -.12, 2.55, .27, .07, mat('#ffa52e', .4, 0, .5), n=48); rcyl(-.42, -.16, 2.55, .225, .05, mat('#ffd07a', .4), n=48)
    for k in range(4): a = k * math.pi / 4; bar((-.42 - .2 * math.cos(a), -.19, 2.55 - .2 * math.sin(a)), (-.42 + .2 * math.cos(a), -.19, 2.55 + .2 * math.sin(a)), .009, mat('#fff3da'))
    box(-.92, -1.0, .1, .5, .36, .2, WOOD(), .02); [orange(-1.07 + (i % 3) * .15, -1.07 + (i // 3) * .14, .34) for i in range(6)]
def cube(x, y, z, s, c): return box(x, y, z, s, s, s, mat(c, .45, 0, .35), .05 * s)
def shop2():
    box(0, 0, 0, 2.7, 1.6, .1, mat('#cfd6dc', .8)); box(-.55, .1, .1, 1.35, 1.0, .95, mat('#e3eefa', .55), .03); box(-.55, .1, 1.05, 1.5, 1.14, .13, mat('#2b66a8', .4, 0, .4), .04)
    door(-.88, -.41, .1, .36, .68, '#2b66a8'); window(-.28, -.41, .42, .46, .36)
    y = mat('#f7b51c', .4, 0, .4); cx, cy = .25, .45
    for dx in (-.1, .1):
        for dy in (-.1, .1): bar((cx + dx, cy + dy, .1), (cx + dx, cy + dy, 2.9), .025, y)
    for i in range(12):
        z = .2 + i * .23; k = 1 if i % 2 else -1; bar((cx - .1 * k, cy - .1, z), (cx + .1 * k, cy - .1, z + .23), .013, y); bar((cx + .1, cy - .1 * k, z), (cx + .1, cy + .1 * k, z + .23), .013, y)
    for dz in (0, .16): bar((-.9, cy, 2.75 + dz), (1.45, cy, 2.75 + dz * .6), .026, y)
    for i in range(12): x = -.9 + i * .195; bar((x, cy, 2.75), (x + .1, cy, 2.89), .012, y); bar((x + .1, cy, 2.89), (x + .195, cy, 2.75), .012, y)
    box(cx, cy - .16, 2.45, .3, .3, .3, mat('#e4572e', .4, 0, .4), .04); box(-.78, cy, 2.5, .3, .22, .26, mat('#7f8b96', .6), .03); bar((cx, cy, 3.3), (-.8, cy, 2.86), .008, DARK()); bar((cx, cy, 3.3), (1.3, cy, 2.86), .008, DARK()); bar((cx, cy, 2.9), (cx, cy, 3.3), .03, y)
    bar((1.05, cy, 2.75), (1.05, cy, 2.05), .012, DARK()); cube(1.05, cy, 1.62, .42, '#f2705a'); s = .42
    for q in ((.6, -.35, 0, '#7fb2ea'), (1.03, -.35, 0, '#ffffff'), (.6, .08, 0, '#ffd45e'), (1.03, .08, 0, '#7fb2ea'), (.6, -.35, 1, '#ffd45e'), (.6, .08, 1, '#ffffff')): cube(q[0], q[1], .1 + q[2] * s, s * .985, q[3])
def spool(x, y, z, r, w, c, axis='y'):
    rcyl(x, y, z, r, w, mat(c, .3, 0, .6), axis, n=64); o = w / 2 + .03; [rcyl(x + (0 if axis == 'y' else i * o), y + (i * o if axis == 'y' else 0), z, r * .7, .06, mat('#fff0dc', .5), axis, n=64) for i in (-1, 1)]; dk = mat('#c98a58', .6); [rcyl(x + math.cos(a) * r * .43 * q, y - o - .03, z + math.sin(a) * r * .43 * q, r * (.12 if q else .1), .03, dk, axis, n=24, bev=0) for a, q in [(0, 0)] + [(k * math.tau / 5 + .3, 1) for k in range(5)]]
def ribbon(pts, w, m, t=.02):
    vs, fs = [], []; n = len(pts)
    for x, y, z in pts: vs += [(x, y - w / 2, z), (x, y + w / 2, z)]
    for i in range(n - 1): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    me = bpy.data.meshes.new('r'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(o); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = t; return done(o, m)
def shop3():
    box(0, 0, 0, 2.7, 1.6, .1, mat('#e6cdd9', .8)); box(0, .1, .1, 2.4, 1.2, 1.0, mat('#fde4ef', .6), .03); box(0, .1, .1, 2.44, 1.24, .18, mat('#b52b72', .5), .02)
    for i in range(4): poly([(0, 0), (.6, 0), (0, .5)], 1.26, mat('#c9337f', .4, 0, .4), (-1.2 + i * .6, .1, 1.1), (math.pi / 2, 0, 0), .015); b = box(0, 0, 0, .03, 1.0, .3, mat('#ffe9a6', .3, 0, .6, .5), .005); b.location = (-1.215 + i * .6, .1, 1.32)
    door(0, -.51, .1, .44, .72, '#8e1f58'); window(-.72, -.51, .45, .56, .36); window(.72, -.51, .45, .56, .36)
    cyl(.95, .45, 1.1, .17, 1.35, mat('#f3a6c8', .5), .14, .02); cyl(.95, .45, 2.3, .17, .12, mat('#ffffff', .5)); [ball(.95 + i * .13, .45, 2.62 + i * .2, .15 + i * .05, mat('#ffffff', 1, 0, 0, .2)) for i in range(3)]
    spool(-.55, -.1, 2.12, .52, .42, '#f0559c'); p = [(-.55 + .52 * math.sin(a), -.1, 2.12 + .52 * math.cos(a)) for a in [i * .12 for i in range(14)]]; x0, _, z0 = p[-1]; p += [(x0 + i * .055, -.1 - i * .01, z0 - .12 + .12 * math.cos(i * .42) - i * .012) for i in range(1, 30)]; ribbon(p, .36, mat('#ff74b1', .25, 0, .7)); box(-.55, -.1, 1.42, .5, .5, .12, mat('#f3d9b0', .5))
    spool(-.98, -.85, .33, .19, .2, '#5aa9e6'); spool(-.5, -.92, .3, .16, .2, '#ffcf3f'); spool(.95, -.85, .33, .19, .22, '#6cc28a')
def flask(x, y, z, s, c):
    ball(x, y, z + .32 * s, .32 * s, glass()); cyl(x, y, z + .55 * s, .1 * s, .4 * s, glass(), n=32); torus(x, y, z + .95 * s, .11 * s, .025 * s, mat('#ffffff', .2, 0, 1)); o = ball(x, y, z + .29 * s, .285 * s, mat(c, .12, 0, 1), .86)
def can(x, y, z, r, h, c):
    cyl(x, y, z, r, h, mat('#dfe5ea', .25, .7), n=48); cyl(x, y, z + h * .15, r * 1.02, h * .6, mat(c, .4, 0, .4), n=48); cyl(x, y, z + h * .97, r * .9, h * .06, mat(c, .1, 0, 1), n=48); torus(x, y, z + h, r * .97, r * .06, mat('#dfe5ea', .25, .7))
def shop4():
    cyl(0, 0, 0, 1.4, .1, mat('#d8d0ea', .8), n=64); cyl(0, .05, .1, 1.12, .95, mat('#efe8ff', .55), n=64); cyl(0, .05, .1, 1.15, .18, mat('#5e45a8', .5), n=64); cyl(0, .05, 1.02, 1.22, .13, mat('#5e45a8', .4, 0, .4), n=64); d = ball(0, .05, 1.1, 1.1, mat('#8465d6', .3, 0, .6), .82)
    for k in range(6): a = k * math.pi / 3 + .52; o = torus(0, .05, 1.1, 1.1, .02, mat('#b79df2', .4), (math.pi / 2, 0, a)); o.scale.y = .82
    door(0, -1.1, .1, .42, .72, '#4b3590'); [torus(i * .62, -.94, .62, .2, .04, mat('#ffffff', .4), (math.pi / 2, 0, i * .62)) for i in (-1, 1)]; [setattr(rcyl(i * .62, -.92, .62, .19, .05, mat('#ffe9a6', .3, 0, .6, .55), n=48), 'rotation_euler', (math.pi / 2, 0, i * .62)) for i in (-1, 1)]
    cyl(0, .05, 1.95, .3, .1, mat('#5e45a8', .4, 0, .4), n=48); flask(0, .05, 2.02, 1.05, '#3fc27a'); [ball(.12 * i, 0, 3.05 + .14 * i, .05 + .02 * i, mat('#7fe3a8', .2, 0, 1)) for i in range(3)]
    can(-1.02, -.86, .1, .2, .34, '#f2c200'); can(-.62, -1.2, .1, .17, .28, '#e8404f'); can(1.0, -.9, .1, .21, .36, '#2f7de1'); cyl(1.2, -1.15, .1, .25, .012, mat('#2f7de1', .1, 0, 1), n=32)
def hoop(x, y, z, R, rot=0, k=1):
    torus(x, y, z, R, .055 * k, mat('#b9692a', .4, 0, .4), (math.pi / 2, 0, rot)); torus(x, y, z, R * .93, .02 * k, mat('#ffd9a0', .4), (math.pi / 2, 0, rot))
    for i in range(4): a = i * math.pi / 4; c, s = math.cos(a) * R, math.sin(a) * R; bar((x - c * math.cos(rot), y - c * math.sin(rot), z - s), (x + c * math.cos(rot), y + c * math.sin(rot), z + s), .018 * k, mat('#e6b27a', .5))
    rcyl(x, y, z, .07 * k, .12 * k, GOLD())
def shop5():
    cyl(0, .1, 0, 1.5, .08, mat('#e7dcc0', .8), n=64)
    for i, (r, h) in enumerate(((1.42, .75), (1.2, .98), (.98, 1.2))): o = cyl(0, .3, .08, r, h, mat(('#e9f7ee', '#8fd3ae', '#2a9b74')[i], .5), n=64, bev=.03); o.scale.y = .72
    o = cyl(0, .3, .84, 1.46, .07, mat('#14795b', .4, 0, .4), n=64); o.scale.y = .72
    box(0, -.82, .08, 1.15, .34, .95, mat('#ffffff', .5), .04); rcyl(0, -.82, 1.02, .575, .33, mat('#ffffff', .5), n=64); rcyl(0, -.86, .72, .33, .34, mat('#0f5b45', .6), n=48, bev=0); box(0, -.862, .08, .66, .34, .64, mat('#0f5b45', .6), 0); star(0, -1.02, 1.3, .17, tilt=90)
    hoop(0, -.35, 2.2, .72); bar((0, -.35, 1.2), (0, -.35, 1.5), .06, GOLD())
    for x, c in ((-1.25, '#e4572e'), (1.25, '#2f7de1'), (-.85, '#ffc42e'), (.85, '#e4572e')): flag(x, .05 - (abs(x) > 1) * .1, .8 if abs(x) > 1 else 1.05, 1.0, c, 1.7)
def shop6():
    for i in range(3): box(0, 0, i * .08, 2.8 - i * .18, 1.7 - i * .18, .08, mat('#efdcb2', .7), .015)
    box(0, .2, .24, 2.1, .95, 1.05, mat('#fff4d8', .6), .02); door(0, -.29, .24, .44, .76, '#7e4f0a'); window(-.6, -.29, .55, .3, .4); window(.6, -.29, .55, .3, .4)
    for x in (-1.05, -.36, .36, 1.05): cyl(x, -.55, .24, .15, .07, mat('#e5c98d', .6)); cyl(x, -.55, .3, .105, .92, mat('#fff8e6', .5), .09, n=32); box(x, -.55, 1.2, .3, .3, .09, mat('#e5c98d', .6), .02)
    box(0, .02, 1.29, 2.6, 1.42, .15, mat('#d3a24a', .5, 0, .2), .03); poly([(-1.34, 0), (1.34, 0), (0, .55)], 1.42, mat('#ecc87e', .5, 0, .2), (0, .02, 1.44), (math.pi / 2, 0, 0), .02); poly([(-1.0, .06), (1.0, .06), (0, .45)], .04, mat('#fff4d8', .6), (0, -.7, 1.45), (math.pi / 2, 0, 0), .005); torus(0, -.74, 1.62, .1, .03, GOLD(), (math.pi / 2, 0, 0))
    cyl(-.95, .02, 1.55, .27, .62, mat('#f08b47', .35, 0, .6), n=64); cyl(0, .02, 1.95, .36, .85, mat('#e4572e', .35, 0, .6), .004, .01, 64); ball(.95, .02, 1.88, .32, mat('#ffb347', .3, 0, .7)); cyl(.95, .02, 1.5, .16, .1, mat('#d3a24a'))
SHOPS = [shop1, shop2, shop3, shop4, shop5, shop6]
def group(f, x, y, s, a=0):
    n0 = set(bpy.data.objects); f(); r = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(r)
    for o in set(bpy.data.objects) - n0 - {r}:
        if o.parent is None: o.parent = r
    r.location = (x, y, 0); r.scale = (s, s, s); r.rotation_euler.z = a; return r
def cam(loc, tilt, lens, target=None):
    c = bpy.data.cameras.new('c'); c.lens = lens; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (math.radians(tilt), 0, 0); bpy.context.scene.camera = o; return o
def sky(s, a, b, p=.6, k=.9):
    nt = s.world.node_tree; bg = nt.nodes['Background']; bg.inputs[1].default_value = k; r = nt.nodes.new('ShaderNodeValToRGB'); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], r.inputs[0]); nt.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; e[0].color = lin(a); e[1].position = p; e[1].color = lin(b)
def noisy(c1, c2, scale, name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = lin(c1); r.color_ramp.elements[1].color = lin(c2); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
    g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color']); u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .35; nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal']); return m
def H(x, y):  # 뒤쪽으로 갈수록 언덕
    k = max(0, y - 9) / 10; e = max(0, abs(x) - 11) / 10; return min(k, 1.3) ** 1.5 * (2.0 + 2.6 * noise.noise((x * .12, y * .1, 3.3))) + e * e * 1.2
def strip(pts, w, m, z=.02):
    vs, fs = [], []; P = [Vector(p) for p in pts]; C = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for t in [k / 14 for k in range(14)]: C.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    C.append(P[-1])
    for i, p in enumerate(C):
        d = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized(); n = Vector((-d.y, d.x)); ww = w * (1 + .1 * noise.noise((p.x, p.y, 1)))
        for q in (p + n * ww / 2, p - n * ww / 2): vs.append((q.x, q.y, z + H(q.x, q.y)))
    for i in range(len(C) - 1): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); me.materials.append(m); return C
def proto(f):   # 본보기를 만들어 화면 밖에 두고, 복사할 때는 모양을 함께 씀
    n0 = set(bpy.data.objects); f(); bpy.context.view_layer.update(); L = []
    for o in set(bpy.data.objects) - n0: L.append((o.data, o.matrix_world.copy(), [(m.type, m.width, m.segments) for m in o.modifiers if m.type == 'BEVEL'])); bpy.data.objects.remove(o)
    return L
def put(L, x, y, z, s, a=0):
    from mathutils import Matrix
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Scale(s, 4)
    for d, m, _ in L: o = bpy.data.objects.new('i', d); bpy.context.collection.objects.link(o); o.matrix_world = M @ m
SPOT = [(-6.6, 5.0), (-.2, 5.8), (6.6, 5.0), (-5.6, -3.3), (.25, -3.5), (5.7, -3.3)]
def village():
    s = reset(2200, 1100, SM, False); s.render.image_settings.color_mode = 'RGB'; sun(3.5, (48, 8, -36), .1); sky(s, '#e6f6ff', '#63b4ee', .45, .85); W, D, n = 60, 46, 150
    vs = [((i / n - .5) * W, -14 + j / n * D, H((i / n - .5) * W, -14 + j / n * D)) for j in range(n + 1) for i in range(n + 1)]; fs = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new('g'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('g', me); bpy.context.collection.objects.link(o); me.materials.append(noisy('#74b84f', '#98d06a', .55, 'grass')); [setattr(p, 'use_smooth', True) for p in me.polygons]
    pm = noisy('#ecd6a4', '#f8e9c4', 1.6, 'path'); edge = mat('#d8bd84', .9); paths = [[(-16, 2.4), (-9, 1.0), (-4, 1.5), (0, 1.8), (4, 1.4), (9, 1.0), (16, 2.4)], [(-.2, 5), (-.1, 3.4), (0, 1.8), (.1, 0), (.25, -2.0)], [(-6.6, 4), (-6.4, 2.4), (-5.9, .4), (-5.6, -2.0)], [(6.6, 4), (6.4, 2.4), (6.0, .4), (5.7, -2.0)], [(-.2, 7), (1.6, 9.5), (-1, 13), (2.5, 17), (1, 23)]]
    P = []; [strip(p, w + .22, edge, .012 + q * .003) for q, (p, w) in enumerate(zip(paths, (1.5, 1.0, .9, .9, .9)))]
    for q, (p, w) in enumerate(zip(paths, (1.5, 1.0, .9, .9, .9))): P += strip(p, w, pm, .036 + q * .004)
    SC = [.98, .9, .94, .95, .93, .95]
    for i, f in enumerate(SHOPS): group(f, *SPOT[i], SC[i] * (1.3 if i in (0, 1, 2) else 1), (.1, 0, -.1, .1, 0, -.1)[i])
    R = random.Random(8); busy = lambda x, y, r: any(abs(x - a) < 2.2 and -3.4 < y - b < 1 for a, b in SPOT[3:]) or any(math.hypot(x - a, y - b) < r for a, b in SPOT) or any((Vector((x, y)) - p).length < .95 for p in P)
    k = 0; TR = {(f, c): proto(lambda: f(0, 0, 0, 1, c)) for f in (pine, tree) for c in ('#4fae52', '#63bb52', '#3f9f5d', '#7cc65a')}
    for _ in range(900):
        x, y = R.uniform(-19, 19), R.uniform(-6.5, 24)
        if busy(x, y, 2.35) or (abs(x) < 9.5 and y < 8 and R.random() < .8) or (y > 3 and any(abs(x - a) < 2 and 0 < b - y < 3 for a, b in SPOT[:3])): continue
        if y < -4.8 and abs(x) < 10: continue
        q = R.uniform(2.3, 3.5) if y > 6 else R.uniform(1.8, 2.7); put(TR[(pine if R.random() < .4 else tree, R.choice(['#4fae52', '#63bb52', '#3f9f5d', '#7cc65a']))], x, y, H(x, y) - .03, q, R.uniform(0, 6)); k += 1
        if k > 95: break
    # 풀, 꽃, 돌
    tuft = cyl(0, 0, -5, .035, .16, mat('#5fa843', .9), .002, 0, 5).data
    for _ in range(2600):
        x, y = R.uniform(-13, 13), R.uniform(-8, 9)
        if busy(x, y, 1.75): continue
        o = bpy.data.objects.new('t', tuft); o.location = (x, y, H(x, y) + .05); o.rotation_euler = (R.uniform(-.4, .4), R.uniform(-.4, .4), 0); z = R.uniform(.6, 1.3); o.scale = (z, z, z); bpy.context.collection.objects.link(o)
    def fl(c):
        bar((0, 0, 0), (0, 0, .17), .01, mat('#4b9a3c')); [ball(.045 * math.cos(a), .045 * math.sin(a), .18, .034, mat(c, .6), .6) for a in (0, 1.26, 2.5, 3.77, 5.03)]; ball(0, 0, .19, .03, mat('#ffb02e', .6))
    FL = [proto(lambda: fl(c)) for c in ('#ffffff', '#ff8fb5', '#ffd23f', '#b79df2')]
    for _ in range(170):
        x, y = R.uniform(-12, 12), R.uniform(-7, 8)
        if busy(x, y, 1.75): continue
        put(R.choice(FL), x, y, 0, R.uniform(1, 1.5), R.uniform(0, 6))
    for i in range(26):
        x, y = R.uniform(-12, 12), R.uniform(-7, 8)
        if not busy(x, y, 1.9): rock(x, y, .02, R.uniform(.07, .18), mat('#c9ccc4', .9), i)
    c = cam((0, -21.5, 14.2), 58.5, 37); cl = mat('#ffffff', 1, 0, 0, .25)
    for x, y, z, q in ((-15, 40, 11.5, 2.1), (12, 44, 13, 2.4), (-2, 48, 14.6, 1.7), (25, 46, 10.5, 1.6), (-29, 46, 10.8, 1.7)):
        for dx, dz, r in ((-1.1, 0, .55), (-.4, .22, .8), (.45, .15, .7), (1.15, -.05, .48), (0, -.1, .7)): ball(x + dx * q, y, z + dz * q, r * q, cl, .8)
    bpy.context.view_layer.update(); r = [[round(v, 4) for v in (lambda q: (q.x, 1 - q.y))(proj(s, c, Vector((x, y - (1.25 if i > 2 else 1.4), 0))))] for i, (x, y) in enumerate(SPOT)]; print('자리', json.dumps(r))
def one(i):
    def f():
        s = reset(640, 640, SM); sun(3.5, (48, 8, -36), .12); sky(s, '#ffffff', '#d5ebff', .6, .9); f0 = group(SHOPS[i], 0, 0, 1, .22); o = ortho(4.15 if i != 1 else 4.3); o.rotation_euler = (math.radians(72), 0, 0); o.location = o.rotation_euler.to_matrix() @ Vector((0, 1.32, 30)); catcher()
    return f
def item(w, h, scale, up, tilt=80):
    s = reset(w, h, SM); sun(3.4, (50, 4, -32), .12); sky(s, '#ffffff', '#d5ebff', .6, .9); o = ortho(scale); o.rotation_euler = (math.radians(tilt), 0, 0); o.location = o.rotation_euler.to_matrix() @ Vector((0, up, 30))
def d_lamp(): item(160, 400, 2.6, 1.2); cyl(0, 0, 0, .16, .12, mat('#39465a', .5)); cyl(0, 0, .1, .05, 1.8, mat('#39465a', .5)); torus(0, 0, .5, .06, .03, GOLD()); cyl(0, 0, 1.88, .13, .06, mat('#39465a', .5)); cyl(0, 0, 1.94, .13, .3, mat('#ffe58a', .3, 0, 0, 2.2), .2); cyl(0, 0, 2.22, .26, .2, mat('#39465a', .5), .03); ball(0, 0, 2.44, .04, GOLD())
def d_flowers():
    item(420, 240, 2.4, .36, 66); cyl(0, 0, 0, 1, .12, mat('#c98f5a', .7), n=48).scale.y = .55; cyl(0, 0, .06, .92, .1, mat('#7a5230', .9), n=48).scale.y = .55; R = random.Random(3)
    for i in range(34):
        a, d = R.uniform(0, 6.28), R.uniform(0, .84) ** .6; x, y = d * math.cos(a) * .92, d * math.sin(a) * .5; h = R.uniform(.28, .5); bar((x, y, .1), (x, y, h), .014, mat('#4b9a3c')); c = R.choice(['#ff6f9f', '#ffd23f', '#ffffff', '#9b7ede', '#ff8a3c']); [ball(x + .07 * math.cos(q), y - .01, h + .07 * math.sin(q), .05, mat(c, .5), 1) for q in (0, 1.26, 2.5, 3.77, 5.03)]; ball(x, y - .05, h, .042, mat('#ffb02e', .5))
def d_fountain():
    item(460, 360, 2.6, .55, 66); st = mat('#dfe7ee', .5); w = mat('#5cc3ee', .06, 0, 1); cyl(0, 0, 0, 1.15, .28, st, 1.2, .03, 64); cyl(0, 0, .2, 1.05, .1, w, n=64); cyl(0, 0, .2, .14, .7, st, .1); cyl(0, 0, .82, .2, .16, st, .52, .02, 48); cyl(0, 0, .92, .46, .07, w, n=48); cyl(0, 0, .95, .07, .25, st)
    g = mat('#e4f7ff', .05, 0, 1)
    for k in range(10):
        a = k * math.tau / 10; [ball(math.cos(a) * (.05 + t * .62), math.sin(a) * (.05 + t * .62), 1.2 + .55 * t - 1.35 * t * t, .035 - t * .008, g) for t in [i / 12 for i in range(13)]]
def d_balloon(cs=('#ef5b57', '#ffffff', '#ffb52e')):
    item(300, 420, 3.1, 0, 84); n = 72; vs, fs, mi = [], [], []; rows = 26
    prof = [(math.sin(t * math.pi * .86) ** .9, math.cos(t * math.pi * .86)) for t in [j / rows for j in range(rows + 1)]]
    for r, z in prof: vs += [(r * (1 + .02 * abs(math.sin(i / n * math.pi * 12))) * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), z) for i in range(n)]
    for j in range(rows):
        for i in range(n): fs.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n)); mi.append((i // 6) % 3)
    me = bpy.data.meshes.new('b'); me.from_pydata(vs, [], fs); [me.materials.append(mat(c, .45, 0, .3)) for c in cs]
    for p, k in zip(me.polygons, mi): p.material_index = k; p.use_smooth = True
    o = bpy.data.objects.new('b', me); o.location.z = .35; bpy.context.collection.objects.link(o); [bar((.38 * a, .38 * b, -.52), (.16 * a, .16 * b, -1.0), .01, DARK()) for a in (-1, 1) for b in (-.7, .7)]; box(0, 0, -1.27, .42, .36, .28, WOOD(), .05); torus(0, 0, -.98, .2, .03, DARK())
def d_mill():
    item(360, 560, 3.6, 1.55, 78); cyl(0, 0, 0, .72, .14, mat('#c9ccc4', .8), n=48); cyl(0, 0, .12, .62, 1.7, mat('#fff6e4', .6), .42, .02, 48); cyl(0, 0, 1.8, .52, .5, mat('#d9553f', .4, 0, .4), .04, .02, 48); door(0, -.6, .14, .3, .5, '#8a5a34'); window(0, -.52, 1.0, .22, .24)
    for k in range(4):
        a = k * math.pi / 2 + .4; c, s = math.cos(a), math.sin(a); bar((0, -.68, 1.75), (1.12 * c, -.68, 1.75 + 1.12 * s), .03, WOOD()); o = box(0, 0, 0, .78, .03, .3, mat('#ffffff', .5), .01); o.location = (.7 * c - .13 * s, -.67, 1.75 + .7 * s + .13 * c); o.rotation_euler.y = -a
    rcyl(0, -.66, 1.75, .1, .2, GOLD())
def d_kite():
    item(240, 420, 2.3, 0, 90)
    for a, c in (((0, .62), '#3f9be8'), ((0, -.7), '#ffcf3f')): poly([(-.5, 0), a, (0, 0)], .03, mat(c, .4, 0, .4), (0, 0, .35), (math.pi / 2, 0, -.2), 0); poly([(0, 0), a, (.5, 0)], .03, mat('#6cb8f5' if c == '#3f9be8' else '#ff8a3c', .4, 0, .4), (0, 0, .35), (math.pi / 2, 0, .2), 0)
    p = [(.1 * math.sin(i * .5), 0, -.35 - i * .028) for i in range(26)]; [bar(p[i], p[i + 1], .012, DARK()) for i in range(25)]
    for i, c in ((7, '#ef5b57'), (14, '#6cc28a'), (21, '#9b7ede')): x, _, z = p[i]; [poly([(0, 0), (k * .16, .08), (k * .16, -.08)], .03, mat(c, .4), (x, -.02, z), (math.pi / 2, 0, 0), 0) for k in (-1, 1)]
def wheel(): item(360, 360, 1.62, 0, 90); hoop(0, 0, 0, .74); ball(0, -.05, -.74, .06, mat('#ff4d2e', .3, 0, .6))
# 문제 풀이 배경: 가게 안. 가운데는 그림판이 덮으므로 위 선반과 아래 탁자에 소품을 둠
def room(i):
    wall, table, shelf = [('#ffe9cc', '#d9935a', '#c47a3e'), ('#dcebfa', '#a9b9c8', '#5f8fc4'), ('#fde1ed', '#d58fb0', '#c25a8b'), ('#e8e0fa', '#9b86cf', '#7b60c8'), ('#dcf1e5', '#8cc3a2', '#2f8f6d'), ('#fbeccb', '#d3a963', '#b98435')][i]
    def f():
        s = reset(1200, 1100, SM, False); s.render.image_settings.color_mode = 'RGB'; sun(2.6, (46, 10, -30), .35); sky(s, '#ffffff', '#ffffff', .6, .8); o = box(0, 1.0, -3, 14, .2, 12, mat(wall, .9), 0); box(0, -.6, -1.2, 14, 3.2, .3, mat(table, .55, 0, .3), .03); box(0, .7, 5.05, 14, .6, .12, mat(shelf, .5, 0, .3), .02)
        for x in range(-6, 7): box(x * .95, .89, -1, .02, .02, 8, mat(shelf, .9), 0) if i in (0, 5) else None
        B, T = -.9, 5.17
        if i == 0:
            for x in (-3.0, 3.0): cup(x, -.7, B, .95)
            [orange(x, y, B + .2, .2) for x, y in ((-2.2, -1.1), (-1.8, -.8), (2.2, -1.2), (1.75, -.9), (.4, -1.3), (-.6, -1.2))]; [cup(x, .7, T, .62, c) for x, c in ((-2.7, '#ffcf3f'), (-1.7, '#ff6f61'), (1.5, '#8ed081'), (2.6, '#ff8f1f'))]; [orange(x, .65, T + .16, .16) for x in (-.6, -.2, .3)]
        if i == 1: [cube(x, y, B + z * .52, .51, c) for x, y, z, c in ((-3.1, -.8, 0, '#7fb2ea'), (-2.58, -.8, 0, '#ffd45e'), (-3.1, -.8, 1, '#ffffff'), (2.6, -.8, 0, '#f2705a'), (3.12, -.8, 0, '#7fb2ea'), (3.12, -.8, 1, '#ffd45e'), (-.9, -1.1, 0, '#ffffff'), (1.0, -1.2, 0, '#7fb2ea'))]; [cube(x, .7, T + z * .4, .39, c) for x, z, c in ((-2.6, 0, '#ffd45e'), (-2.2, 0, '#f2705a'), (-2.4, 1, '#ffffff'), (.2, 0, '#7fb2ea'), (2.0, 0, '#ffffff'), (2.4, 0, '#ffd45e'), (2.8, 0, '#f2705a'), (2.4, 1, '#7fb2ea'))]
        if i == 2:
            [spool(x, -.8, B + r, r, .4, c) for x, r, c in ((-3.0, .5, '#f0559c'), (-1.9, .3, '#5aa9e6'), (3.0, .48, '#ffcf3f'), (1.9, .32, '#6cc28a'))]; [spool(x, .7, T + .25, .25, .3, c) for x, c in ((-2.6, '#9b7ede'), (-1.8, '#ff8a3c'), (0, '#f0559c'), (1.6, '#5aa9e6'), (2.5, '#6cc28a'))]; ribbon([(-1.4 + k * .07, -1.4, B + .06 + .05 * math.sin(k * .5)) for k in range(42)], .3, mat('#ff74b1', .25, 0, .7))
        if i == 3: [can(x, -.8, B, r, r * 1.7, c) for x, r, c in ((-3.1, .42, '#e8404f'), (-2.15, .34, '#f2c200'), (3.05, .44, '#2f7de1'), (2.1, .33, '#3fc27a'), (-.2, .24, '#ffffff'))]; [flask(x, .7, T, .8, c) for x, c in ((-2.7, '#f2c200'), (-1.8, '#e8404f'), (0, '#3fc27a'), (1.7, '#2f7de1'), (2.6, '#9b7ede'))]
        if i == 4: hoop(-2.9, -.5, B + .72, .66, .3); hoop(3.0, -.5, B + .62, .56, -.3); [flag(x, .7, T, .8, c, 1.6) for x, c in ((-2.8, '#e4572e'), (-1.6, '#ffc42e'), (1.2, '#2f7de1'), (2.4, '#e4572e'))]; [(cyl(x, .7, T, .16, .1, GOLD()), cyl(x, .7, T + .1, .05, .15, GOLD()), cyl(x, .7, T + .25, .1, .3, GOLD(), .22)) for x in (-.3, .3)]; [ball(x, -1.1, B + .2, .2, mat(c, .4, 0, .5)) for x, c in ((-1.7, '#ffffff'), (1.8, '#ffc42e'))]
        if i == 5: cyl(-3.0, -.8, B, .42, 1.0, mat('#f08b47', .35, 0, .6), n=64); cyl(3.0, -.8, B, .5, 1.15, mat('#e4572e', .35, 0, .6), .004, .01, 64); ball(-1.9, -1.0, B + .35, .35, mat('#ffb347', .3, 0, .7)); ball(1.9, -1.1, B + .28, .28, mat('#5aa9e6', .3, 0, .7)); [cyl(x, .7, T, .25, .55, mat(c, .4, 0, .5), k, .01, 48) for x, c, k in ((-2.6, '#ffb347', .004), (-1.6, '#6cc28a', .25), (1.5, '#f08b47', .004), (2.6, '#9b7ede', .25))]; ball(0, .7, T + .28, .28, mat('#e4572e', .3, 0, .7))
        c = cam((0, -13.5, 3.0), 88, 58); c.data.dof.use_dof = True; c.data.dof.focus_distance = 12.6; c.data.dof.aperture_fstop = .9
    return f
# 대결용: 모둠마다 색이 다른 열기구 여섯 개와 하늘 배경
DUEL = [('#e5484d', '#ff8f8a'), ('#2f6fde', '#8db8ff'), ('#2e9e5b', '#93dba9'), ('#f2b705', '#ffe48a'), ('#8e4ec6', '#cfa6f2'), ('#0f9fb0', '#8fe0e8')]
def duel(i): return lambda: d_balloon((DUEL[i][0], '#ffffff', DUEL[i][1]))
def skyland():
    s = reset(2000, 1125, SM, False); s.render.image_settings.color_mode = 'RGB'; sun(3.4, (52, 6, -34), .12); sky(s, '#dff3ff', '#57aef0', .55, .95); W, n = 90, 150
    hill = lambda x, y: 1.5 * math.sin(x * .13 + 1) * math.sin(y * .1) + 1.3 * noise.noise((x * .1, y * .1, 5)) + max(0, y - 22) * .05
    vs = [((i / n - .5) * W, j / n * 60, hill((i / n - .5) * W, j / n * 60)) for j in range(n + 1) for i in range(n + 1)]; fs = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new('g'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('g', me); bpy.context.collection.objects.link(o); me.materials.append(noisy('#74b84f', '#a2d873', .3, 'grass')); [setattr(p, 'use_smooth', True) for p in me.polygons]
    R = random.Random(4); C = ['#4fae52', '#63bb52', '#3f9f5d', '#7cc65a']; TR = {(f, c): proto(lambda: f(0, 0, 0, 1, c)) for f in (pine, tree) for c in C}
    for _ in range(170):
        x, y = R.uniform(-34, 34), R.uniform(9, 52)
        if abs(x) < 9 and y < 20: continue
        put(TR[(pine if R.random() < .45 else tree, R.choice(C))], x, y, hill(x, y) - .05, R.uniform(3.4, 5.2), R.uniform(0, 6))
    for x, y, q, c in ((-13, 26, 5, '#d9693a'), (14, 30, 5.5, '#2b66a8'), (4, 38, 5, '#b52b72'), (-5, 42, 5, '#5e45a8')): house(x, y, hill(x, y), q, c)
    cl = mat('#ffffff', 1, 0, 0, .55)
    for x, z, q in ((-21, 17, 2.2), (-7, 23, 2.0), (9, 18.5, 1.6), (22, 23, 2.5), (31, 14.5, 1.5), (-33, 25, 1.8)):
        for dx, dz, r in ((-1.25, 0, .55), (-.45, .28, .85), (.45, .18, .72), (1.2, -.03, .48), (0, -.12, .7)): ball(x + dx * q, 52, z + dz * q, r * q, cl, .8)
    cam((0, -14, 6.2), 97, 34)
jobs = dict(village=village, **{f's{i + 1}': one(i) for i in range(6)}, **{f'r{i + 1}': room(i) for i in range(6)}, d_lamp=d_lamp, d_flowers=d_flowers, d_fountain=d_fountain, d_balloon=d_balloon, d_kite=d_kite, d_mill=d_mill, wheel=wheel, skyland=skyland, **{f't{i + 1}': duel(i) for i in range(6)})
for n, f in jobs.items():
    if n.startswith(only): f(); shot(os.path.join(os.path.abspath(out), n + '.png'))

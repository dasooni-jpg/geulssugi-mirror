"""활동지 그림 제작 (SVG → PNG). 치수는 모두 실제 문제 값에서 계산함."""
import math, os, cairosvg
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', 'fig')
os.makedirs(OUT, exist_ok=True)
INK, LINE, SOFT, PALE = '#1f2a44', '#44506b', '#9fc3ea', '#e6f0fb'
F = "font-family='NanumSquareRound'"

def save(name, w, h, body, mm):
    """w,h 는 그림 좌표, mm 는 문서에 놓을 너비"""
    svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='{w}' height='{h}'>{body}</svg>"
    p = os.path.join(OUT, name + '.png')
    cairosvg.svg2png(bytestring=svg.encode(), write_to=p, output_width=int(mm / 25.4 * 260))
    return {'path': p, 'mm': mm, 'ratio': h / w}

def txt(x, y, s, size=16, anchor='middle', color=INK, weight='bold'):
    return f"<text x='{x}' y='{y}' {F} font-size='{size}' font-weight='{weight}' text-anchor='{anchor}' fill='{color}'>{s}</text>"

def line(x1, y1, x2, y2, w=1.6, c=LINE, dash=''):
    d = f" stroke-dasharray='{dash}'" if dash else ''
    return f"<line x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}' stroke='{c}' stroke-width='{w}'{d}/>"

def rect(x, y, w, h, fill='none', c=LINE, sw=1.6, extra=''):
    return f"<rect x='{x}' y='{y}' width='{w}' height='{h}' fill='{fill}' stroke='{c}' stroke-width='{sw}' {extra}/>"

def poly(pts, fill='none', c=LINE, sw=1.4):
    return f"<polygon points='{' '.join(f'{x:.2f},{y:.2f}' for x, y in pts)}' fill='{fill}' stroke='{c}' stroke-width='{sw}' stroke-linejoin='round'/>"

def dim(x1, y1, x2, y2, label, dx=0, dy=0, size=16):
    """양쪽 화살표 치수선"""
    a = math.atan2(y2 - y1, x2 - x1); s = ''
    for (x, y, d) in ((x1, y1, a), (x2, y2, a + math.pi)):
        for t in (.45, -.45):
            s += line(x, y, x + 7 * math.cos(d + t), y + 7 * math.sin(d + t), 1.4)
    return line(x1, y1, x2, y2, 1.4) + s + txt((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, label, size)

# ── 1단원 막대 ──
def bar(name, den, num, group, mm=120):
    w, x0, y0, bh = 560, 20, 16, 46; u = w / den; b = ''
    for i in range(den):
        fill = (SOFT if (i // group) % 2 == 0 else '#cfe2f6') if i < num else '#fff'
        b += rect(x0 + i * u, y0, u, bh, fill)
    b += rect(x0, y0, w, bh, sw=2.6, c=INK)
    b += dim(x0, y0 + bh + 14, x0 + w, y0 + bh + 14, '전체 1', dy=18, size=15)
    return save(name, 600, 100, b, mm)

# ── 2단원 쌓기나무 g[줄][칸], 첫 줄이 맨 뒤 ──
C30, S30 = math.cos(math.radians(30)), .5
def cubes(g, s=34):
    """등각 그림. 왼쪽 아래가 앞쪽. 돌려주는 값: (그림, 너비, 높이, 보이는 개수)"""
    R, C = len(g), len(g[0]); H = max(map(max, g))
    # 앞쪽(줄 번호가 큰 쪽)이 왼쪽 아래, 칸 번호가 큰 쪽이 오른쪽 아래
    def P(c, r, z): return ((c - r) * C30 * s, (c + r) * S30 * s - z * s)
    faces, seen = [], 0
    has = lambda r, c, z: 0 <= r < R and 0 <= c < C and g[r][c] > z
    for r in range(R):
        for c in range(C):
            for z in range(g[r][c]):
                faces.append((r + c + z, r, c, z))
    faces.sort()
    b = ''
    for _, r, c, z in faces:
        # 시선 방향 (1,1,1) 으로 가리는 나무가 있으면 안 보임 (면 단위로 판정)
        vis = False
        if not has(r, c, z + 1): b += poly([P(c, r, z+1), P(c+1, r, z+1), P(c+1, r+1, z+1), P(c, r+1, z+1)], '#ffffff', INK)
        if not has(r + 1, c, z): b += poly([P(c, r+1, z+1), P(c+1, r+1, z+1), P(c+1, r+1, z), P(c, r+1, z)], '#d5e4f5', INK)
        if not has(r, c + 1, z): b += poly([P(c+1, r, z+1), P(c+1, r+1, z+1), P(c+1, r+1, z), P(c+1, r, z)], '#a9c6e6', INK)
        seen += cube_visible(g, r, c, z)
    minx, maxx = -R * C30 * s, C * C30 * s
    miny, maxy = -H * s - 2, (R + C) * S30 * s
    return b, minx, maxx, miny, maxy, seen

def cube_visible(g, r, c, z):
    """시선 (1,1,1) 을 따라가며 세 면의 반쪽(삼각형)마다 가려지는지 검사"""
    R, C = len(g), len(g[0])
    has = lambda r, c, z: 0 <= r < R and 0 <= c < C and z >= 0 and g[r][c] > z
    # 각 면을 둘로 나눈 삼각형은, 그 면에 닿은 칸과 그다음 칸들을 지나며 가려짐
    order = {'t': 'z', 'f': 'r', 's': 'c'}
    axes = ['r', 'c', 'z']
    for first in axes:
        for second in [a for a in axes if a != first]:
            third = [a for a in axes if a not in (first, second)][0]
            p = {'r': r, 'c': c, 'z': z}; blocked = False; seq = [first, second, third]
            for k in range(3 * 6):
                p[seq[k % 3]] += 1
                if has(p['r'], p['c'], p['z']): blocked = True; break
            if not blocked: return True
    return False

def top_view(g, x, y, s, nums=False, label='위', arrows=True):
    b = ''
    for r, row in enumerate(g):
        for c, v in enumerate(row):
            if v: b += rect(x + c*s, y + r*s, s, s, '#fff') + (txt(x + c*s + s/2, y + r*s + s*.68, v, s*.55) if nums else '')
    C, R = len(g[0]), len(g)
    b += txt(x + C*s/2, y - 10, label, 15)
    if arrows:
        b += txt(x + C*s/2, y + R*s + 24, '↑ 앞', 15) + txt(x + C*s + 8, y + R*s/2 + 5, '← 옆', 15, 'start')
    return b

def fig_cubes(name, g, mm=78, nums=False, with_top=True, s=34):
    b, x0, x1, y0, y1, seen = cubes(g, s)
    pad = 26; W = x1 - x0 + pad*2; H = max(y1 - y0 + pad*2, 170)
    body = f"<g transform='translate({pad - x0:.1f},{(H - (y1 - y0))/2 - y0:.1f})'>{b}</g>"
    fx, fy = pad - x0, (H - (y1 - y0))/2 - y0
    R, C = len(g), len(g[0])
    # 앞 표시: 왼쪽 아래 면 가운데 아래
    ax = fx + (C/2 - R) * C30 * s; ay = fy + (C/2 + R) * S30 * s
    body += txt(ax - 24, ay + 22, '앞 ↗', 15)
    if with_top:
        t = 30; tx = W + 14
        body += top_view(g, tx, (H - R*t)/2, t, nums)
        W = tx + C*t + 62
    return save(name, round(W), round(H), body, mm), seen

def grid_view(cols, H, x, y, s, label, fill=True, blank=False):
    b = ''
    for c, h in enumerate(cols):
        for z in range(H):
            on = (z < h) and not blank
            if blank: b += rect(x + c*s, y + (H-1-z)*s, s, s, '#fff', '#9aa6bd', 1.1)
            elif on: b += rect(x + c*s, y + (H-1-z)*s, s, s, '#dce9f7')
    return b + txt(x + len(cols)*s/2, y - 10, label, 15)

def front(g): return [max(row[c] for row in g) for c in range(len(g[0]))]
def side(g): return [max(row) for row in g][::-1]      # 오른쪽 옆에서 보면 앞줄이 왼쪽

def fig_views(name, g, mm, mode):
    """mode: 'top+blank' 위(수)+빈 앞·옆 모눈 / 'three' 위(빈칸)·앞·옆 / 'answer'"""
    s = 30; H = 3; R, C = len(g), len(g[0]); y = 36; W = 0; b = ''
    b += top_view(g, 14, y, s, nums=mode != 'three'); W = 14 + C*s + 70
    b += grid_view(front(g), H, W, y, s, '앞', blank=mode == 'top+blank'); W += C*s + 44
    b += grid_view(side(g), H, W, y, s, '옆', blank=mode == 'top+blank'); W += R*s + 14
    return save(name, W, y + max(R, H)*s + 34, b, mm)

def fig_topfront(name, C, R, fr, mm):
    s = 30; y = 36; b = top_view([[1]*C]*R, 14, y, s); x = 14 + C*s + 74
    return save(name, x + C*s + 14, y + 3*s + 34, b + grid_view(fr, 3, x, y, s, '앞'), mm)

def fig_layers(name, layers, mm):
    s = 28; x = 14; b = ''
    R, C = len(layers[0]), len(layers[0][0])
    for i, L in enumerate(layers):
        for r in range(R):
            for c in range(C):
                b += rect(x + c*s, 34 + r*s, s, s, '#a9c6e6' if L[r][c] else '#fff', '#7f8ca6' if not L[r][c] else LINE)
        b += txt(x + C*s/2, 24, f'{i+1}층', 15); x += C*s + 34
    return save(name, x - 20, 34 + R*s + 12, b, mm)

def fig_blankgrid(name, mm=130):
    s = 34; b = ''; x = 14
    for lab in ('위 (수를 써넣기)', '앞', '옆'):
        for r in range(3):
            for c in range(3): b += rect(x + c*s, 34 + r*s, s, s, '#fff', '#9aa6bd', 1.1)
        b += txt(x + 1.5*s, 24, lab, 15); x += 3*s + 70
    return save(name, x - 56, 34 + 3*s + 12, b, mm)

# ── 5단원 원 ──
def circle(cx, cy, r, fill='#e6f0fb'): return f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='{fill}' stroke='{INK}' stroke-width='2'/>"
def fig_sectors(name, mm=140, n=16):
    r = 74; cx, cy = 92, 96; b = ''
    for i in range(n):
        a0, a1 = 2*math.pi*i/n, 2*math.pi*(i+1)/n
        b += f"<path d='M{cx} {cy}L{cx+r*math.cos(a0):.2f} {cy+r*math.sin(a0):.2f}A{r} {r} 0 0 1 {cx+r*math.cos(a1):.2f} {cy+r*math.sin(a1):.2f}Z' fill='{SOFT if i < n/2 else '#fff'}' stroke='{INK}' stroke-width='1.2'/>"
    b += txt(212, 102, '→', 30)
    half = math.pi / n; w = 2 * r * math.sin(half); hh = r * math.cos(half); x = 262; y = 96 - hh/2
    for i in range(n):
        up = i % 2 == 0; k = i * w / 2
        px = x + k
        if up: d = f"M{px+w/2:.2f} {y:.2f}L{px:.2f} {y+hh:.2f}A{r} {r} 0 0 0 {px+w:.2f} {y+hh:.2f}Z"
        else: d = f"M{px+w/2:.2f} {y+hh:.2f}L{px:.2f} {y:.2f}A{r} {r} 0 0 1 {px+w:.2f} {y:.2f}Z"
        b += f"<path d='{d}' fill='{SOFT if up else '#fff'}' stroke='{INK}' stroke-width='1.2'/>"
    W = n * w / 2
    b += dim(x + w/2, y + hh + 20, x + w/2 + W, y + hh + 20, '㉠', dy=20) + dim(x + W + w/2 + 16, y, x + W + w/2 + 16, y + hh, '㉡', dx=16, dy=5)
    return save(name, 600, 190, b, mm)

def fig_circle(name, r_label=None, d_label=None, mm=34):
    b = circle(80, 80, 62) + f"<circle cx='80' cy='80' r='3' fill='{INK}'/>"
    if r_label: b += line(80, 80, 142, 80, 2, INK) + txt(111, 72, r_label, 17)
    if d_label: b += line(18, 80, 142, 80, 2, INK) + txt(80, 70, d_label, 17)
    return save(name, 160, 160, b, mm)

def fig_half(name, label, mm=44):
    b = f"<path d='M20 100A80 80 0 0 1 180 100Z' fill='{PALE}' stroke='{INK}' stroke-width='2'/>" + dim(20, 114, 180, 114, label, dy=20, size=17)
    return save(name, 200, 142, b, mm)

def fig_square_circle(name, label, mm=38):
    b = rect(16, 10, 140, 140, SOFT, INK, 2) + circle(86, 80, 70, '#fff') + dim(16, 164, 156, 164, label, dy=20, size=17)
    return save(name, 172, 194, b, mm)

def fig_track(name, mm=74):
    b = f"<path d='M80 20H230A60 60 0 0 1 230 140H80A60 60 0 0 1 80 20Z' fill='{PALE}' stroke='{INK}' stroke-width='2.4'/>"
    b += line(80, 20, 80, 140, 1.4, dash='5 4') + line(230, 20, 230, 140, 1.4, dash='5 4')
    b += dim(80, 156, 230, 156, '30 m', dy=20, size=17) + txt(102, 86, '20 m', 17, 'start') + dim(94, 22, 94, 138, '')
    return save(name, 310, 186, b, mm)

# ── 6단원 입체 ──
def ell(cx, cy, rx, ry, fill='none', half=None, dash=False):
    if half == 'back': d = f"M{cx-rx} {cy}A{rx} {ry} 0 0 1 {cx+rx} {cy}"
    elif half == 'front': d = f"M{cx-rx} {cy}A{rx} {ry} 0 0 0 {cx+rx} {cy}"
    else: return f"<ellipse cx='{cx}' cy='{cy}' rx='{rx}' ry='{ry}' fill='{fill}' stroke='{INK}' stroke-width='2'/>"
    return f"<path d='{d}' fill='none' stroke='{INK}' stroke-width='2' {'stroke-dasharray=\"5 4\"' if dash else ''}/>"
def cyl(cx, top, rx, h, ry=None):
    ry = ry or rx * .28
    return (f"<path d='M{cx-rx} {top}V{top+h}A{rx} {ry} 0 0 0 {cx+rx} {top+h}V{top}Z' fill='{PALE}' stroke='none'/>" + ell(cx, top+h, rx, ry, half='back', dash=True)
        + ell(cx, top+h, rx, ry, half='front') + line(cx-rx, top, cx-rx, top+h, 2, INK) + line(cx+rx, top, cx+rx, top+h, 2, INK) + ell(cx, top, rx, ry, '#fff'))
def cone(cx, top, rx, h, ry=None):
    ry = ry or rx * .28; b = top + h
    return (f"<path d='M{cx} {top}L{cx-rx} {b}A{rx} {ry} 0 0 0 {cx+rx} {b}Z' fill='{PALE}' stroke='none'/>" + ell(cx, b, rx, ry, half='back', dash=True) + ell(cx, b, rx, ry, half='front')
        + line(cx, top, cx-rx, b, 2, INK) + line(cx, top, cx+rx, b, 2, INK))
def ball(cx, cy, r):
    return circle(cx, cy, r, PALE) + ell(cx, cy, r, r*.28, half='back', dash=True) + ell(cx, cy, r, r*.28, half='front') + f"<circle cx='{cx}' cy='{cy}' r='3' fill='{INK}'/>"

def lead(x1, y1, x2, y2, s, anchor='start'):
    return line(x1, y1, x2, y2, 1.2) + txt(x2 + (5 if anchor == 'start' else -5), y2 + 5, s, 16, anchor)

def fig_three(name, mm=150):
    b = cyl(110, 40, 52, 110) + lead(110, 40, 186, 30, '㉠') + lead(140, 96, 186, 96, '㉡') + dim(44, 40, 44, 150, '㉢', dx=-16, dy=5)
    b += cone(330, 34, 58, 118) + lead(330, 34, 384, 26, '㉣') + lead(359, 93, 404, 84, '㉤') + line(330, 34, 330, 152, 1.4, dash='5 4') + lead(330, 110, 256, 100, '㉥', 'end')
    b += ball(530, 96, 60) + line(530, 96, 572, 53, 2, INK) + lead(530, 96, 606, 150, '㉦') + lead(556, 69, 608, 62, '㉧')
    b += txt(110, 194, '(가)', 16) + txt(330, 194, '(나)', 16) + txt(530, 194, '(다)', 16)
    return save(name, 650, 204, b, mm)

def fig_cyl(name, r, h, mm=40):
    b = cyl(90, 34, 52, 100) + line(90, 34, 142, 34, 2, INK) + txt(112, 24, f'{r} cm', 15) + dim(156, 34, 156, 134, f'{h} cm', dx=30, dy=5, size=15)
    return save(name, 220, 162, b, mm)

def fig_cone(name, sl, h, d, mm=46):
    b = cone(110, 14, 66, 112) + line(110, 14, 110, 126, 1.6, dash='5 4') + txt(106, 90, f'{h} cm', 15, 'end') + txt(152, 66, f'{sl} cm', 15, 'start') + dim(44, 160, 176, 160, f'{d} cm', dy=19, size=15)
    return save(name, 220, 186, b, mm)

def fig_spin(name, kind, a, bb, mm=34):
    ax = f"<line x1='50' y1='6' x2='50' y2='150' stroke='{LINE}' stroke-width='1.5' stroke-dasharray='7 4'/>"
    if kind == 'tri': b = poly([(50, 24), (50, 130), (106, 130)], PALE, INK, 2) + txt(44, 84, f'{bb} cm', 15, 'end') + txt(80, 150, f'{a} cm', 15)
    else: b = f"<path d='M50 20A56 56 0 0 1 50 132Z' fill='{PALE}' stroke='{INK}' stroke-width='2'/>" + txt(44, 82, f'{a} cm', 15, 'end')
    return save(name, 150, 160, ax + b, mm)

def fig_net(name, r, h, mm=62, ask=True):
    s = 9; w = 2*3.14*r*s; hh = h*s; x = 14; R = r*s; cx = x + w*.45
    b = rect(x, 14 + 2*R, w, hh, PALE, INK, 2) + circle(cx, 14 + R, R, '#fff') + circle(cx, 14 + 2*R + hh + R, R, '#fff')
    b += line(cx, 14+R, cx+R, 14+R, 1.8, INK) + txt(cx + R + 8, 14 + R + 5, f'{r} cm', 15, 'start')
    b += txt(x + w/2, 14 + 2*R + hh - 9, '㉠', 16) + txt(x + w - 16, 14 + 2*R + hh/2 + 5, '㉡', 16)
    return save(name, round(w + 28), round(28 + 4*R + hh), b, mm)

def fig_nets3(name, mm=150):
    def one(x, w, h, r, same=False):
        cy1 = 44; top = cy1 + r
        b = rect(x, top, w, h, PALE, INK, 2)
        if same: return b + circle(x + w*.28, cy1, r, '#fff') + circle(x + w*.72, cy1, r, '#fff')
        return b + circle(x + w/2, cy1, r, '#fff') + circle(x + w/2, top + h + r, r, '#fff')
    r = 24; ok = 2*math.pi*r
    b = one(20, ok*.55, 50, r) + one(180, ok, 50, r) + one(410, ok, 50, r, True)
    b += txt(20 + ok*.275, 190, '(가)', 16) + txt(180 + ok/2, 190, '(나)', 16) + txt(410 + ok/2, 190, '(다)', 16)
    return save(name, 580, 200, b, mm)

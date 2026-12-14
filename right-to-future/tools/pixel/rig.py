"""Простой «пиксельный» риг: скелет -> карта частей -> автоматические свет/тень/контур. Рисуем СРАЗУ в родном разрешении,
без масштабирования и сглаживания. Лицо смотрит вправо (в игре отражается зеркально)."""
import math
from PIL import Image, ImageDraw
import pal

FW = FH = 64          # размер кадра
GROUND = 62           # линия ступней в кадре
CX = 32               # ось персонажа

def rad(d): return d * math.pi / 180

def pt(x, y, ang, ln):
    """точка на расстоянии ln от (x,y), угол от «вниз», + вперёд (вправо)"""
    return (x + math.sin(rad(ang)) * ln, y + math.cos(rad(ang)) * ln)

class Fig:
    """Рисует части в карту идентификаторов; порядок вызова = порядок слоёв (кто позже — тот спереди)."""
    def __init__(self):
        self.ids = Image.new('L', (FW, FH), 0); self.d = ImageDraw.Draw(self.ids); self.parts = {}; self.n = 0; self.decals = []
    def part(self, name, mat):
        self.n += 1; self.parts[self.n] = (name, mat); return self.n
    def disc(self, x, y, r, pid):
        r2 = r * r
        for yy in range(int(y - r - 1), int(y + r + 2)):
            for xx in range(int(x - r - 1), int(x + r + 2)):
                if (xx + .5 - x) ** 2 + (yy + .5 - y) ** 2 <= r2 + .25 and 0 <= xx < FW and 0 <= yy < FH:
                    self.ids.putpixel((xx, yy), pid)
    def limb(self, a, b, w, pid):
        steps = max(2, int(math.hypot(b[0] - a[0], b[1] - a[1]) * 2))
        for i in range(steps + 1):
            t = i / steps; self.disc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, w / 2, pid)
    def poly(self, pts, pid):
        self.d.polygon([(round(x), round(y)) for x, y in pts], fill=pid)
    def ell(self, box, pid):
        self.d.ellipse([round(v) for v in box], fill=pid)
    def rect(self, x0, y0, x1, y1, pid):
        self.d.rectangle([round(x0), round(y0), round(x1), round(y1)], fill=pid)
    def px(self, x, y, color):
        self.decals.append((int(round(x)), int(round(y)), color))

def bake(fig, mats, outline=None, ids=None):
    """карта частей -> RGBA. Свет сверху-слева: блик на верхнем/левом краю, тень на нижнем/правом; тёмная линия там,
    где часть закрыта другой (передней); снаружи — 1px контур.
    ids — словарь {материал: номер}: тогда дополнительно возвращается маска (R — материал, G — оттенок 0..4, B — 1 для дальней стороны,
    R=254 — декаль (глаза, рот), R=0 — внешний контур). По маске игра перекрашивает героя без новых рисунков."""
    ids_ = fig.ids; W, H = ids_.size; P = ids_.load(); out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); O = out.load()
    mask = Image.new('RGBA', (W, H), (0, 0, 0, 0)); M = mask.load()
    def g(x, y): return P[x, y] if 0 <= x < W and 0 <= y < H else 0
    def run(x, y, dx, dy, i, lim=3):
        n = 0
        while n < lim and g(x + dx * (n + 1), y + dy * (n + 1)) == i: n += 1
        return n
    def put(x, y, r, k, m):
        O[x, y] = r[k] + (255,)
        if ids is not None:
            base = m[:-2] if m.endswith('_f') else m
            M[x, y] = (ids[base], k, 1 if m.endswith('_f') else 0, 255)
    for y in range(H):
        for x in range(W):
            i = P[x, y]
            if not i: continue
            name, m = fig.parts[i]; r = mats[m]
            nb = [g(x, y - 1), g(x - 1, y), g(x, y + 1), g(x + 1, y)]
            if any(n > i for n in nb): put(x, y, r, 0, m); continue
            u, l, d, rt = run(x, y, 0, -1, i), run(x, y, -1, 0, i), run(x, y, 0, 1, i), run(x, y, 1, 0, i)
            if u == 0 and l == 0: k = 4
            elif u == 0 or l == 0: k = 3
            elif d == 0 and rt == 0: k = 1
            elif d <= 1 or rt <= 1: k = 1
            else: k = 2
            put(x, y, r, k, m)
    for (x, y, c) in fig.decals:
        if 0 <= x < W and 0 <= y < H and O[x, y][3]:
            O[x, y] = c + (255,)
            if ids is not None: M[x, y] = (254, 0, 0, 255)
    res = out.copy(); R = res.load()
    for y in range(H):
        for x in range(W):
            if O[x, y][3]: continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H and O[xx, yy][3]:
                    R[x, y] = (outline or pal.OUTLINE) + (255,)
                    if ids is not None: M[x, y] = (0, 0, 0, 255)
                    break
    return (res, mask) if ids is not None else res

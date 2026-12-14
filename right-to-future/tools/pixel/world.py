"""Локация «Двор у дома, вечер» (Ульяновск) + задира + мелкие предметы + пиксельный шрифт.
Внутреннее разрешение 320×180. Запуск: python3 world.py"""
import random, json, sys, math
from PIL import Image, ImageDraw, ImageFont
import pal, rig, hero
from rig import FW, FH

OUT = sys.argv[1] if len(sys.argv) > 1 else '../../demo16/assets'
H = 180
C = pal.hexc
def new(w, h, bg=None): return Image.new('RGBA', (w, h), (bg + (255,)) if bg else (0, 0, 0, 0))
class Pen:
    def __init__(s, im, wrap=None): s.im, s.px, s.w, s.h, s.wrap = im, im.load(), im.width, im.height, wrap
    def p(s, x, y, c):
        x, y = int(x), int(y)
        if s.wrap: x %= s.w
        if 0 <= x < s.w and 0 <= y < s.h: s.px[x, y] = (c if len(c) == 4 else c + (255,))
    def r(s, x, y, w, h, c):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)): s.p(xx, yy, c)
    def line(s, x0, y0, x1, y1, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1): s.p(x0 + (x1 - x0) * i / max(n, 1), y0 + (y1 - y0) * i / max(n, 1), c)
    def disc(s, cx, cy, r, c):
        for yy in range(int(cy - r - 1), int(cy + r + 2)):
            for xx in range(int(cx - r - 1), int(cx + r + 2)):
                if (xx + .5 - cx) ** 2 + (yy + .5 - cy) ** 2 <= r * r: s.p(xx, yy, c)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
def grad(pen, y0, y1, stops, x0=0, x1=None):
    """вертикальный градиент между цветами stops с упорядоченным дизерингом (классика 16 bit)"""
    x1 = x1 or pen.w
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1) * (len(stops) - 1); i = min(int(t), len(stops) - 2); f = t - i
        a, b = stops[i], stops[i + 1]
        for x in range(x0, x1):
            pen.p(x, y, b if BAYER[y % 4][x % 4] / 16 < f else a)

# ---------- палитра сцены (вечер, закат) ----------
SK = [C('#2b1f5c'), C('#4a2a7a'), C('#8c3a8c'), C('#d4546c'), C('#f08a54'), C('#ffc064')]
FAR = [C('#4a2e78'), C('#3a2468')]
def panel_house(pen, x, base, w, floors, rng, tone, lit=.45, roof=True):
    """панельная пятиэтажка. tone = рампа 5 оттенков"""
    fh = 17; h = floors * fh + 4; top = base - h
    pen.r(x, top, w, h, tone[2]); pen.r(x, top, w, 2, tone[3]); pen.r(x + w - 2, top, 2, h, tone[1]); pen.r(x, top, 1, h, tone[3])
    pen.r(x, top - 2, w, 2, tone[1]); pen.r(x, top - 3, w, 1, tone[3])           # парапет
    for sx in range(x + 16, x + w - 2, 16): pen.r(sx, top + 2, 1, h - 2, tone[1])  # панельные швы
    for fy in range(floors): pen.r(x + 1, top + 2 + fy * fh + fh - 1, w - 3, 1, tone[1])
    for fy in range(floors):
        for wx in range(x + 4, x + w - 8, 16):
            wy = top + 5 + fy * fh; on = rng.random() < lit
            pen.r(wx - 1, wy - 1, 8, 10, tone[0]); pen.r(wx, wy, 6, 8, C('#ffcf5c') if on else C('#3a3a74'))
            if on:
                pen.r(wx, wy, 6, 3, C('#ffe9a0')); pen.r(wx + (2 if rng.random() < .5 else 0), wy + 4, 2, 4, C('#d4843a'))
            else: pen.r(wx, wy, 6, 2, C('#5a5a9c')); pen.p(wx + 1, wy + 3, C('#7a7ab4'))
            pen.r(wx - 1, wy + 8, 8, 1, tone[3])                                  # подоконник
            if rng.random() < .25 and fy: pen.r(wx + 7, wy - 1, 6, 11, tone[1]); pen.r(wx + 7, wy - 1, 6, 1, tone[3])  # балкон
    return top

def build_sky():
    im = new(320, H); pen = Pen(im); grad(pen, 0, 120, SK[::-1][::-1] and [SK[0], SK[1], SK[2], SK[3], SK[4], SK[5]])
    rng = random.Random(3)
    for _ in range(26): pen.p(rng.randrange(320), rng.randrange(0, 52), C('#e8e0ff') if rng.random() < .5 else C('#9a8ad0'))
    # солнце у горизонта
    pen.disc(236, 104, 15, C('#ffe9a0')); pen.disc(236, 104, 12, C('#fff4c8'))
    for y in range(120, H): pen.r(0, y, 320, 1, SK[5] if y < 123 else C('#4a2a7a'))
    # облака (полосы)
    for (cx, cy, w) in ((50, 40, 70), (180, 28, 90), (270, 62, 60), (120, 72, 80)):
        for i in range(3): pen.r(cx + i * 6, cy + i * 3, w - i * 12, 2, C('#b0548c') if i < 2 else C('#f0846c'))
        pen.r(cx + 4, cy - 1, w - 18, 1, C('#e06c7c'))
    im.save(OUT + '/bg_sky.png')

def build_far():   # 640 повторяется: дальний силуэт города + Волга-мост + телебашня
    W = 640; im = new(W, H); pen = Pen(im, wrap=True); rng = random.Random(7); base = 132
    pen.r(0, base - 2, W, 40, FAR[0])
    x = 0
    while x < W:
        w = rng.choice([22, 28, 34, 40]); h = rng.choice([22, 30, 38, 46, 28])
        pen.r(x, base - h, w, h + 4, FAR[0]); pen.r(x, base - h, w, 1, C('#6a3a90'))
        for _ in range(w * h // 70):
            wx, wy = x + 2 + rng.randrange(w - 4), base - h + 3 + rng.randrange(h - 6)
            if rng.random() < .35: pen.p(wx, wy, C('#f0a048'))
        x += w + rng.choice([0, 2, 6])
    # телебашня
    tx = 420; pen.r(tx, base - 96, 2, 96, FAR[0]); pen.r(tx - 3, base - 60, 8, 3, FAR[0]); pen.r(tx - 1, base - 80, 4, 2, FAR[0]); pen.p(tx, base - 98, C('#ff5a5a'))
    # трубы
    for tx2 in (90, 250): pen.r(tx2, base - 58, 4, 30, FAR[0]); pen.r(tx2, base - 58, 4, 2, C('#6a3a90'))
    im.save(OUT + '/bg_far.png')

def build_mid():   # 640 повторяется: дома
    W = 640; im = new(W, H); pen = Pen(im, wrap=True); rng = random.Random(11); base = 129
    tones = [pal.ramp('#a86a8c'), pal.ramp('#8a7aa8'), pal.ramp('#b88a78')]
    xs = [(-8, 120, 5), (136, 96, 4), (246, 144, 5), (404, 80, 3), (498, 142, 5)]
    for i, (x, w, f) in enumerate(xs): panel_house(pen, x, base, w, f, rng, tones[i % 3])
    # подъезды
    for (x, w, f) in xs:
        dx = x + w // 2 - 6; pen.r(dx, base - 18, 14, 18, C('#3a2a5c')); pen.r(dx + 1, base - 17, 12, 17, C('#5a4a8c')); pen.r(dx + 6, base - 17, 1, 17, C('#3a2a5c')); pen.r(dx - 1, base - 21, 16, 3, C('#d4543a')); pen.r(dx - 1, base - 21, 16, 1, C('#f08a54'))
    pen.r(0, base, W, 3, C('#3a2a5c'))
    im.save(OUT + '/bg_mid.png')

def tree(pen, x, base, h, rng, leaf):
    pen.r(x - 1, base - h * .75, 4, h * .75, C('#5a3a3c')); pen.r(x, base - h * .75, 1, h * .75, C('#8a5a4c')); pen.r(x - 4, base - 3, 9, 3, C('#5a3a3c'))
    pen.line(x, base - h * .6, x - 8, base - h * .85, C('#5a3a3c')); pen.line(x, base - h * .6, x + 9, base - h * .8, C('#5a3a3c'))
    blobs = [(x, base - h + 3, 12), (x - 10, base - h * .78, 9), (x + 10, base - h * .76, 9), (x - 1, base - h * .7, 10)]
    for (cx, cy, r) in blobs: pen.disc(cx, cy, r, leaf[1])
    for (cx, cy, r) in blobs: pen.disc(cx - 1.5, cy - 1.5, r * .75, leaf[2])
    for _ in range(26):
        a = rng.random() * 6.28; rr = rng.random() * 12; pen.p(x + math.cos(a) * rr * 1.2, base - h * .78 + math.sin(a) * rr * .8, leaf[3] if rng.random() < .6 else leaf[0])

def lamp(pen, x, base):
    pen.r(x, base - 58, 3, 58, C('#2a2048')); pen.r(x, base - 58, 1, 58, C('#5a4a8c')); pen.r(x - 3, base - 3, 9, 3, C('#2a2048'))
    pen.r(x, base - 60, 12, 2, C('#2a2048')); pen.r(x + 8, base - 59, 8, 3, C('#3a3060')); pen.r(x + 9, base - 57, 6, 2, C('#fff0b0'))

def build_near():  # 1280 × 180: двор
    W = 1280; im = new(W, H); pen = Pen(im); rng = random.Random(21); GY = 134
    # газон-полоса и бордюр
    pen.r(0, GY - 8, W, 9, C('#3a4a5c')); pen.r(0, GY - 8, W, 1, C('#5a7a6c'))
    for _ in range(300): x, y = rng.randrange(W), rng.randrange(GY - 7, GY); pen.p(x, y, C('#5a7a6c') if rng.random() < .5 else C('#2a3a52'))
    # тротуар
    pave = [C('#9a8ab0'), C('#8a7aa8'), C('#7a6a98')]
    pen.r(0, GY + 1, W, 37, pave[1]); pen.r(0, GY + 1, W, 2, C('#b4a4c8'))
    for y in range(GY + 4, GY + 38, 8):
        pen.r(0, y, W, 1, pave[2])
        for x in range((y // 8 % 2) * 12, W, 24): pen.r(x, y, 1, 8, pave[2])
    for _ in range(260): pen.p(rng.randrange(W), rng.randrange(GY + 3, GY + 37), pave[0] if rng.random() < .5 else pave[2])
    # бордюр и дорога
    pen.r(0, GY + 38, W, 3, C('#d0c4dc')); pen.r(0, GY + 41, W, 1, C('#4a3a68'))
    pen.r(0, GY + 42, W, H - GY - 42, C('#3a3458')); pen.r(0, GY + 42, W, 1, C('#2a2448'))
    for x in range(0, W, 40): pen.r(x + 6, GY + 44, 22, 1, C('#d8b85c'))
    for _ in range(120): pen.p(rng.randrange(W), rng.randrange(GY + 43, H), C('#4a4468') if rng.random() < .6 else C('#2a2448'))
    # деревья, фонари, киоск, скамейка, урна — по координатам мира (сохраняются в json для логики)
    leafs = [pal.ramp('#d88a2c'), pal.ramp('#c45a2c'), pal.ramp('#c8a838')]
    objs = {'lamps': [90, 430, 800, 1150], 'trees': [30, 250, 520, 700, 960, 1230], 'bench': [330, 1010], 'kiosk': 610, 'bin': [160, 880]}
    for i, x in enumerate(objs['trees']): tree(pen, x, GY - 2, 54 + (i % 3) * 6, rng, leafs[i % 3])
    for x in objs['lamps']: lamp(pen, x, GY + 6)
    # скамейки
    for bx in objs['bench']:
        pen.r(bx - 14, GY - 6, 3, 8, C('#2a2048')); pen.r(bx + 12, GY - 6, 3, 8, C('#2a2048'))
        pen.r(bx - 16, GY - 8, 33, 3, C('#a85a3c')); pen.r(bx - 16, GY - 8, 33, 1, C('#d88a54'))
        pen.r(bx - 16, GY - 14, 33, 3, C('#a85a3c')); pen.r(bx - 16, GY - 14, 33, 1, C('#d88a54')); pen.r(bx - 14, GY - 14, 2, 7, C('#2a2048')); pen.r(bx + 12, GY - 14, 2, 7, C('#2a2048'))
    # киоск
    kx = objs['kiosk']; kw, kh = 52, 36
    pen.r(kx - 26, GY - 36, kw, kh, C('#2f7a8c')); pen.r(kx - 26, GY - 36, kw, 2, C('#5aaabc')); pen.r(kx + 24, GY - 36, 2, kh, C('#1f5a6c'))
    pen.r(kx - 29, GY - 40, kw + 6, 5, C('#d4543a')); pen.r(kx - 29, GY - 40, kw + 6, 1, C('#f08a54'))
    for i in range(0, kw + 6, 6): pen.r(kx - 29 + i, GY - 35, 3, 2, C('#f4f0e4'))
    pen.r(kx - 20, GY - 26, 40, 14, C('#ffcf5c')); pen.r(kx - 20, GY - 26, 40, 3, C('#ffe9a0')); pen.r(kx - 20, GY - 12, 40, 2, C('#1f5a6c'))
    for i in range(5): pen.r(kx - 17 + i * 8, GY - 22, 4, 8, [C('#d4543a'), C('#3a9a6c'), C('#8c3a8c'), C('#2f7a8c'), C('#d88a2c')][i])
    im.save(OUT + '/bg_near.png'); objs['groundY'] = GY; objs['walk'] = [GY + 8, GY + 36]
    json.dump(objs, open(OUT + '/street.json', 'w'), ensure_ascii=False)

def build_fore():  # передний план: кусты и ограждение, 1280
    W = 1600; im = new(W, H); pen = Pen(im); rng = random.Random(5)
    for x in range(30, W, 210 + rng.randrange(60)):
        w = rng.randrange(40, 60)
        for i in range(w // 5): pen.disc(x + i * 5, H - 7 + rng.randrange(-2, 3), 7, C('#1a2a3a'))
        for i in range(w // 5): pen.disc(x + i * 5 - 1, H - 9, 4, C('#2a4a4c'))
    for x in range(0, W, 8): pen.r(x, H - 3, 5, 3, C('#14102a'))
    im.save(OUT + '/fg.png')

def build_glow():   # свет фонаря: дизеринг-круг 3 уровня
    im = new(96, 96); pen = Pen(im)
    for y in range(96):
        for x in range(96):
            d = math.hypot(x - 48, (y - 48) * 1.1) / 48
            if d < 1:
                v = (1 - d) ** 1.4 * 16
                if BAYER[y % 4][x % 4] < v: pen.p(x, y, (255, 206, 116, 255))
    im.save(OUT + '/glow.png')

def build_props():
    # мусор: бутылка, пакет, банка + урна (пустая/полная), стрелка-подсказка, иконки UI
    im = new(160, 32); pen = Pen(im)
    # бутылка 0..15
    pen.r(6, 20, 4, 8, C('#3a9a6c')); pen.r(7, 16, 2, 4, C('#3a9a6c')); pen.r(7, 14, 2, 2, C('#f4f0e4')); pen.p(7, 21, C('#8ad8a0')); pen.r(6, 26, 4, 1, C('#1f5a3c'))
    # пакет 16..31
    pen.r(20, 22, 9, 6, C('#f4f0e4')); pen.r(21, 21, 2, 1, C('#f4f0e4')); pen.r(26, 20, 2, 2, C('#f4f0e4')); pen.r(20, 27, 9, 1, C('#b4a4c8')); pen.p(23, 24, C('#d4543a'))
    # банка 32..47
    pen.r(37, 22, 6, 6, C('#d4543a')); pen.r(37, 22, 6, 1, C('#f08a54')); pen.r(37, 27, 6, 1, C('#8c2a3c')); pen.r(37, 24, 6, 2, C('#f4f0e4'))
    # урна 48..79 (пустая) / 80..111 (с мусором)
    for off, full in ((48, 0), (80, 1)):
        pen.r(off + 8, 12, 16, 17, C('#3a5a6c')); pen.r(off + 8, 12, 2, 17, C('#6a9aac')); pen.r(off + 22, 12, 2, 17, C('#1f3a4c'))
        pen.r(off + 6, 10, 20, 3, C('#2a4a5c')); pen.r(off + 6, 10, 20, 1, C('#6a9aac'))
        for i in range(4): pen.r(off + 11 + i * 4, 15, 1, 11, C('#1f3a4c'))
        pen.r(off + 8, 28, 16, 2, C('#14102a'))
        if full: pen.r(off + 10, 7, 4, 3, C('#f4f0e4')); pen.r(off + 16, 6, 5, 4, C('#3a9a6c')); pen.r(off + 19, 8, 4, 3, C('#d4543a'))
    # стрелка-подсказка 112..127
    pen.r(116, 8, 8, 5, C('#ffe9a0')); pen.r(118, 13, 4, 2, C('#ffe9a0')); pen.p(120, 15, C('#ffe9a0')); pen.r(116, 8, 8, 1, C('#ffffff'))
    # звезда-иконка 128..143
    for (x, y) in ((135, 8), (134, 9), (135, 9), (136, 9), (131, 10), (132, 10), (133, 10), (134, 10), (135, 10), (136, 10), (137, 10), (138, 10), (139, 10), (133, 11), (134, 11), (135, 11), (136, 11), (137, 11), (134, 12), (135, 12), (136, 12), (133, 13), (134, 13), (136, 13), (137, 13), (133, 14), (137, 14)): pen.p(x, y, C('#ffcf5c'))
    # сердечко 144..159
    for (x, y) in ((146, 10), (147, 10), (149, 10), (150, 10), (145, 11), (146, 11), (147, 11), (148, 11), (149, 11), (150, 11), (151, 11), (145, 12), (146, 12), (147, 12), (148, 12), (149, 12), (150, 12), (151, 12), (146, 13), (147, 13), (148, 13), (149, 13), (150, 13), (147, 14), (148, 14), (149, 14), (148, 15)): pen.p(x, y, C('#ff5a6c'))
    im.save(OUT + '/props.png')

def build_thug():
    mats = dict(hero.MAT)
    mats.update({'jacket': pal.ramp('#a8343c'), 'hood': pal.ramp('#6a2a4c'), 'hair': pal.ramp('#14102a', light=(160, 160, 200)), 'pants': pal.ramp('#4a4a5c'),
                 'shoe': pal.ramp('#3a3a4c'), 'sole': pal.ramp('#f4f0e4'), 'skin': pal.ramp('#d49a74'), 'pack': pal.ramp('#a8343c'), 'strap': pal.ramp('#a8343c'), 'tee': pal.ramp('#3a3a4c')})
    for k in list(mats):
        if not k.endswith('_f'): mats[k + '_f'] = [pal.mix(c, (20, 12, 40), .38) for c in mats[k]]
    hero.MAT = mats
    names = ['idle', 'walk', 'attack', 'hit', 'defeat']; maxf = max(len(hero.ANIMS[n]['frames']) for n in names)
    sheet = new(FW * maxf, FH * len(names)); meta = {'frame': [FW, FH], 'anchor': [rig.CX, rig.GROUND], 'anims': {}}
    for r, n in enumerate(names):
        a = hero.ANIMS[n]
        for i, p in enumerate(a['frames']):
            p = dict(p); 
            if n == 'idle': p['mouth'] = 0
            sheet.paste(hero.build(p), (i * FW, r * FH))
        meta['anims'][n] = {'row': r, 'n': len(a['frames']), 'fps': a['fps'], 'loop': a['loop']}
    sheet.save(OUT + '/thug.png'); json.dump(meta, open(OUT + '/thug.json', 'w'), indent=1)

def build_font():
    """пиксельный шрифт 1-бит из DejaVu Sans Bold (лицензия Bitstream Vera/DejaVu разрешает свободное использование)"""
    chars = ''.join(chr(c) for c in range(32, 127)) + 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя—«»·…№'
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 10)
    cell = 12; cols = 32; rows = (len(chars) + cols - 1) // cols
    atlas = Image.new('RGBA', (cols * cell, rows * cell), (0, 0, 0, 0)); widths = {}
    d = ImageDraw.Draw(atlas); d.fontmode = '1'
    for i, ch in enumerate(chars):
        x, y = (i % cols) * cell, (i // cols) * cell
        d.text((x, y - 1), ch, font=f, fill=(255, 255, 255, 255))
        w = max(3, int(round(f.getlength(ch))))
        widths[ch] = min(w, cell - 1)
    atlas.save(OUT + '/font.png'); json.dump({'chars': chars, 'cell': cell, 'cols': cols, 'w': widths, 'lh': 11}, open(OUT + '/font.json', 'w'), ensure_ascii=False)

if __name__ == '__main__':
    import os; os.makedirs(OUT, exist_ok=True)
    for fn in (build_sky, build_far, build_mid, build_near, build_fore, build_glow, build_props, build_thug, build_font): fn(); print(fn.__name__)

"""Локация 2: «Школьный двор · утро». Запуск: python3 world2.py (использует помощники из world.py)"""
import random, json, math, sys
from PIL import Image, ImageDraw, ImageFont
import pal, hero, rig
import world as Wd
from world import new, Pen, grad, C, H, BAYER, OUT, panel_house, tree, build_glow

GY = 134
def text_px(pen, s, x, y, col, size=10):
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', size); tmp = Image.new('L', (200, 16), 0); d = ImageDraw.Draw(tmp); d.fontmode = '1'; d.text((0, -1), s, font=f, fill=255)
    for yy in range(16):
        for xx in range(200):
            if tmp.getpixel((xx, yy)): pen.p(x + xx, y + yy, col)
    return int(f.getlength(s))

def sky():
    im = new(320, H); pen = Pen(im)
    grad(pen, 0, 125, [C('#5a9ae0'), C('#78b4e8'), C('#9ccaf0'), C('#c4e0f0'), C('#fcdcb0'), C('#fce8c8')])
    pen.r(0, 125, 320, 55, C('#fce8c8'))
    pen.disc(70, 96, 10, C('#fff4c8')); pen.disc(70, 96, 7, C('#ffffff'))
    rng = random.Random(8)
    for (cx, cy, w) in ((40, 30, 56), (170, 22, 70), (260, 52, 52), (110, 62, 44), (300, 20, 30)):
        for i in range(3):
            pen.r(cx + 4 + i * 3, cy - i * 2, w - 8 - i * 6, 3, C('#ffffff')); pen.r(cx + i * 3, cy + 3 - i * 2, w - i * 6, 3, C('#ffffff'))
        pen.r(cx, cy + 6, w, 2, C('#c4e0f0'))
    im.save(OUT + '/bg_sky2.png')

def far():
    W = 640; im = new(W, H); pen = Pen(im, wrap=True); rng = random.Random(4); base = 132; col = [C('#a8b8d8'), C('#98a8cc')]
    x = 0
    while x < W:
        w = rng.choice([24, 30, 38, 44]); h = rng.choice([20, 28, 36, 44]); pen.r(x, base - h, w, h + 4, col[rng.randrange(2)]); pen.r(x, base - h, w, 1, C('#c4d0e8'))
        for _ in range(w * h // 90): pen.p(x + 2 + rng.randrange(w - 4), base - h + 3 + rng.randrange(h - 6), C('#e8f0f8'))
        x += w + rng.choice([0, 3, 8])
    for tx in range(10, W, 70):  # кроны вдали
        pen.disc(tx, base - 4, 9, C('#789c88')); pen.disc(tx + 9, base - 2, 7, C('#6c9080'))
    im.save(OUT + '/bg_far2.png')

def mid():
    W = 704; im = new(W, H); pen = Pen(im); rng = random.Random(12); base = 129
    houses = [(-6, 96, 5, pal.ramp('#b8a8c8')), (590, 118, 5, pal.ramp('#c8b090'))]
    for (x, w, f, tone) in houses: panel_house(pen, x, base, w, f, rng, tone, lit=.12)
    # школа
    x0, w = 130, 420; floors = 3; fh = 22; h = floors * fh + 8; top = base - h; br = [C('#e8b878'), C('#d8a060'), C('#b88048'), C('#f4d098'), C('#8a5a30')]
    pen.r(x0, top, w, h, br[0]); pen.r(x0, top, w, 2, br[3]); pen.r(x0, top, 2, h, br[3]); pen.r(x0 + w - 3, top, 3, h, br[1]); pen.r(x0 - 3, top - 4, w + 6, 4, br[4]); pen.r(x0 - 3, top - 4, w + 6, 1, br[2])
    for y in range(top + 2, base, 4):
        for xx in range(x0 + ((y // 4) % 2) * 4, x0 + w, 8): pen.p(xx, y, br[1])     # кирпичная кладка точками
    for fl in range(floors):
        for wx in range(x0 + 10, x0 + w - 12, 22):
            if x0 + w // 2 - 28 < wx < x0 + w // 2 + 20 and fl == floors - 1: continue
            wy = top + 8 + fl * fh
            pen.r(wx - 1, wy - 1, 17, 15, C('#f4f0e4')); pen.r(wx, wy, 15, 13, C('#5a9ac8')); pen.r(wx, wy, 15, 4, C('#9ccaf0')); pen.r(wx + 7, wy, 1, 13, C('#f4f0e4')); pen.r(wx, wy + 6, 15, 1, C('#f4f0e4'))
            pen.r(wx - 2, wy + 14, 19, 2, C('#d8a060'))
    # центральный вход с козырьком и колоннами
    cx = x0 + w // 2; pen.r(cx - 26, top + 40, 52, base - top - 40, br[2]); pen.r(cx - 22, base - 26, 44, 26, C('#3a4a6c')); pen.r(cx - 22, base - 26, 21, 26, C('#5a7aa8')); pen.r(cx + 1, base - 26, 21, 26, C('#5a7aa8')); pen.r(cx, base - 26, 1, 26, C('#f4f0e4'))
    pen.r(cx - 30, top + 36, 60, 5, C('#f4f0e4')); pen.r(cx - 30, top + 41, 60, 1, br[4])
    for sx in (cx - 26, cx - 8, cx + 8, cx + 24): pen.r(sx, top + 42, 3, base - top - 42, C('#f4f0e4'))
    # вывеска
    pen.r(cx - 34, top + 18, 68, 14, C('#2f5aa0')); pen.r(cx - 34, top + 18, 68, 1, C('#78a8e0')); pen.r(cx - 34, top + 31, 68, 1, C('#1f3a68'))
    tw = text_px(Pen(Image.new('RGBA', (1, 1))), 'ШКОЛА 7', 0, 0, (0, 0, 0))
    text_px(pen, 'ШКОЛА 7', cx - tw // 2, top + 19, C('#ffffff'))
    pen.r(x0 + 12, top - 14, 1, 14, C('#8a8aa0'))                # флагшток и флаг
    pen.r(x0 + 13, top - 14, 10, 6, C('#d4543a')); pen.r(x0 + 13, top - 14, 10, 1, C('#f08a54'))
    pen.r(0, base, W, 3, C('#7a7a8c'))
    im.save(OUT + '/bg_mid2.png')

def near():
    W = 1280; im = new(W, H); pen = Pen(im); rng = random.Random(33)
    pen.r(0, GY - 8, W, 9, C('#78a860')); pen.r(0, GY - 8, W, 1, C('#a8d088'))
    for _ in range(260): pen.p(rng.randrange(W), rng.randrange(GY - 7, GY), C('#a8d088') if rng.random() < .5 else C('#5a8a48'))
    # забор: зелёные секции с пиками
    for x in range(0, W, 6):
        pen.r(x + 1, GY - 22, 2, 18, C('#3a7a5c')); pen.r(x + 1, GY - 24, 2, 2, C('#78c8a0'))
    pen.r(0, GY - 18, W, 2, C('#2a5a44')); pen.r(0, GY - 8, W, 2, C('#2a5a44')); pen.r(0, GY - 18, W, 1, C('#5aa888'))
    for x in range(0, W, 90): pen.r(x, GY - 28, 4, 24, C('#2a5a44')); pen.r(x, GY - 28, 4, 1, C('#78c8a0'))
    # асфальт двора
    asp = [C('#a4a4b8'), C('#9494a8'), C('#84849c')]
    pen.r(0, GY + 1, W, H - GY - 1, asp[1]); pen.r(0, GY + 1, W, 2, C('#b4b4c8'))
    for _ in range(520): pen.p(rng.randrange(W), rng.randrange(GY + 3, H), asp[0] if rng.random() < .5 else asp[2])
    for _ in range(40): x = rng.randrange(W); y = rng.randrange(GY + 6, H - 4); pen.line(x, y, x + rng.randrange(6, 16), y + rng.randrange(-2, 3), asp[2])   # трещины
    # разметка: площадка и «классики»
    for x in range(0, W, 48): pen.r(x + 6, H - 8, 26, 1, C('#f4f0e4'))
    pen.r(740, GY + 10, 150, 1, C('#f4f0e4')); pen.r(740, GY + 40, 150, 1, C('#f4f0e4')); pen.r(740, GY + 10, 1, 31, C('#f4f0e4')); pen.r(889, GY + 10, 1, 31, C('#f4f0e4')); pen.r(814, GY + 10, 1, 31, C('#f4f0e4'))
    for i in range(6): pen.r(300 + i * 14, GY + 28, 12, 12, C('#e8b83c')); pen.r(301 + i * 14, GY + 29, 10, 10, asp[1])
    leaf = [pal.ramp('#58a848'), pal.ramp('#6cb858'), pal.ramp('#c8c040')]
    for i, x in enumerate([40, 270, 560, 840, 1100, 1250]): tree(pen, x, GY - 2, 56 + (i % 3) * 5, rng, leaf[i % 3] if i != 4 else leaf[2])
    objs = {'lamps': [], 'trees': [40, 270, 560, 840, 1100, 1250], 'bench': [430, 1000], 'bin': [210, 1040], 'groundY': GY, 'walk': [GY + 8, GY + 36], 'thugX': 790, 'hoop': 1190}
    for bx in objs['bench']:
        pen.r(bx - 14, GY - 6, 3, 8, C('#3a4a6c')); pen.r(bx + 12, GY - 6, 3, 8, C('#3a4a6c')); pen.r(bx - 16, GY - 8, 33, 3, C('#3a7ac8')); pen.r(bx - 16, GY - 8, 33, 1, C('#78b4f0'))
        pen.r(bx - 16, GY - 14, 33, 3, C('#3a7ac8')); pen.r(bx - 16, GY - 14, 33, 1, C('#78b4f0')); pen.r(bx - 14, GY - 14, 2, 7, C('#3a4a6c')); pen.r(bx + 12, GY - 14, 2, 7, C('#3a4a6c'))
    # баскетбольный щит
    hx = objs['hoop']; pen.r(hx, GY - 52, 3, 54, C('#3a4a6c')); pen.r(hx - 12, GY - 58, 22, 14, C('#f4f0e4')); pen.r(hx - 12, GY - 58, 22, 1, C('#ffffff')); pen.r(hx - 6, GY - 54, 10, 7, C('#d4543a')); pen.r(hx - 5, GY - 53, 8, 5, C('#f4f0e4')); pen.r(hx - 14, GY - 44, 12, 1, C('#e8843a'))
    for i in range(4): pen.p(hx - 13 + i * 3, GY - 43 + i % 2, C('#f4f0e4'))
    # стойка для велосипедов
    for bx in (640,):
        for i in range(5): pen.r(bx + i * 7, GY - 10, 2, 11, C('#6a6a80')); pen.r(bx + i * 7, GY - 10, 5, 1, C('#6a6a80'))
        pen.r(bx - 2, GY - 1, 34, 2, C('#4a4a60'))
    im.save(OUT + '/bg_near2.png'); json.dump(objs, open(OUT + '/street2.json', 'w'), ensure_ascii=False)

def fore():
    W = 1600; im = new(W, H); pen = Pen(im); rng = random.Random(9)
    for x in range(40, W, 260 + rng.randrange(60)):
        for i in range(8): pen.disc(x + i * 5, H - 6 + rng.randrange(-2, 3), 6, C('#3a6a48'))
        for i in range(8): pen.disc(x + i * 5 - 1, H - 8, 3, C('#58a060'))
    im.save(OUT + '/fg2.png')

def peer():
    """одноклассник-«приятель»: те же скелет и анимации, другая одежда (синяя куртка, кепка-цвет волос светлее)"""
    mats = dict(hero.MAT); mats.update({'jacket': pal.ramp('#3a7ac8'), 'hood': pal.ramp('#1f4a88'), 'hair': pal.ramp('#d1ad66', light=(255, 240, 200)), 'pants': pal.ramp('#5a5a52'), 'shoe': pal.ramp('#d4543a'), 'sole': pal.ramp('#f4f0e4'), 'skin': pal.ramp('#dcb597'), 'pack': pal.ramp('#3a7ac8'), 'strap': pal.ramp('#1f4a88'), 'tee': pal.ramp('#f4f0e4')})
    for k in list(mats):
        if not k.endswith('_f'): mats[k + '_f'] = [pal.mix(c, (20, 12, 40), .38) for c in mats[k]]
    hero.MAT = mats; names = ['idle', 'walk', 'attack', 'hit', 'defeat']; maxf = max(len(hero.ANIMS[n]['frames']) for n in names)
    sheet = new(rig.FW * maxf, rig.FH * len(names)); meta = {'frame': [rig.FW, rig.FH], 'anchor': [rig.CX, rig.GROUND], 'anims': {}}
    for r, n in enumerate(names):
        a = hero.ANIMS[n]
        for i, p in enumerate(a['frames']): p = dict(p); p['mouth'] = 0 if n == 'idle' else p.get('mouth'); sheet.paste(hero.build(p), (i * rig.FW, r * rig.FH))
        meta['anims'][n] = {'row': r, 'n': len(a['frames']), 'fps': a['fps'], 'loop': a['loop']}
    sheet.save(OUT + '/peer.png'); json.dump(meta, open(OUT + '/peer.json', 'w'), indent=1)

if __name__ == '__main__':
    for fn in (sky, far, mid, near, fore, peer): fn(); print(fn.__name__)

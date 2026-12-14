"""Герой «Право на будущее» — 64×64 кадр, 10 анимаций. Запуск: python3 hero.py -> ../../demo16/assets/hero.png + hero.json"""
import math, json, sys
from PIL import Image
import pal, rig
from rig import Fig, bake, pt, FW, FH, GROUND, CX

C = pal.hexc
MAT = {
  'skin': pal.ramp('#d4a384'), 'hair': pal.ramp('#6b4a30', light=(255,200,140)),
  'jacket': pal.ramp('#27a79a'), 'hood': pal.ramp(pal.mix(pal.hexc('#27a79a'), (22, 12, 48), .3)), 'tee': pal.ramp('#f0e6c8'),
  'pants': pal.ramp('#3a4a8c'), 'shoe': pal.ramp('#f4f0e4'), 'sole': pal.ramp('#d9483b'), 'pack': pal.ramp('#e5a431'),
  'strap': pal.ramp('#a8652c'),
}
for k in list(MAT):   # дальняя сторона темнее
    MAT[k + '_f'] = [pal.mix(c, (20, 12, 40), .38) for c in MAT[k]]

L_THIGH, L_SHIN, L_UP, L_FORE, L_TORSO = 9.0, 9.0, 7.0, 7.0, 13.0

IDS = {'skin': 1, 'hair': 2, 'jacket': 3, 'hood': 4, 'tee': 5, 'pants': 6, 'shoe': 7, 'sole': 8, 'pack': 9, 'strap': 10}

def build(p, want_mask=False):
    f = Fig(); P = lambda n, m: f.part(n, m)
    lean = rig.rad(p.get('lean', 0))
    lowest = 0
    for key in ('legN', 'legF'):
        a, b = p[key]; lowest = max(lowest, math.cos(rig.rad(a)) * L_THIGH + math.cos(rig.rad(b)) * L_SHIN)
    hx = CX + p.get('dx', 0)
    hy = p['hipy'] if 'hipy' in p else GROUND - lowest - 3 + p.get('dy', 0)
    hip = (hx, hy)
    sh = (hx + math.sin(lean) * L_TORSO, hy - math.cos(lean) * L_TORSO)
    hd = p.get('head', 0)
    head = (sh[0] + math.sin(lean + rig.rad(hd)) * 6.5, sh[1] - math.cos(lean + rig.rad(hd)) * 6.5)
    def leg(key, suf):
        a, b = p[key]; knee = pt(hip[0], hip[1] + 1, a, L_THIGH); ank = pt(knee[0], knee[1], b, L_SHIN)
        f.limb((hip[0], hip[1] + 1), knee, 5.2, P('thigh', 'pants' + suf)); f.limb(knee, ank, 4.6, P('shin', 'pants' + suf))
        fa = p.get('foot_' + key, b * .3 + 80)   # носок вперёд
        toe = (ank[0] + math.sin(rig.rad(fa)) * 5.5, ank[1] + math.cos(rig.rad(fa)) * 5.5 + .5)
        f.limb((ank[0] - .5, ank[1] - 1), toe, 4.4, P('shoe', 'shoe' + suf))
        f.limb((ank[0] - 1.5, ank[1] + 1.4), (toe[0], toe[1] + 1.2), 1.6, P('sole', 'sole' + suf))
    def arm(key, suf, near):
        a, b = p[key]; s = (sh[0] + (0 if near else -1), sh[1] + 1.5)
        el = pt(s[0], s[1], a, L_UP); wr = pt(el[0], el[1], b, L_FORE)
        f.limb(s, el, 4.4, P('uarm', 'jacket' + suf)); f.limb(el, wr, 3.8, P('farm', 'jacket' + suf))
        f.disc(wr[0] + math.sin(rig.rad(b)) * 1.2, wr[1] + math.cos(rig.rad(b)) * 1.2, 2.0, P('hand', 'skin' + suf))
        return wr
    # --- порядок слоёв ---
    leg('legF', '_f'); arm('armF', '_f', False)
    # рюкзак (за спиной)
    bx = sh[0] - math.cos(lean) * 4.5 - math.sin(lean) * 0.5; by = sh[1] + math.cos(lean) * 5.5 - math.sin(lean) * 3
    f.limb((bx, by - 3), (bx - math.sin(lean) * 1, by + 4), 6.2, P('pack', 'pack'))
    leg('legN', '')
    f.limb((hip[0],hip[1]-2.2), (sh[0],sh[1]+1), 9.0, P('torso', 'jacket'))
    # футболка в вырезе + капюшон на шее
    f.limb((sh[0] + 1.5, sh[1] + 1), (sh[0] + 2.5, sh[1] + 3), 2.4, P('tee', 'tee'))
    f.limb((sh[0] - 3, sh[1] - .5), (sh[0] + 1, sh[1] - .5), 4.5, P('hood', 'hood'))
    # голова
    f.disc(head[0], head[1], 5.7, P('head', 'skin'))
    f.disc(head[0] - 1.6, head[1] - 2.2, 5.6, P('hair', 'hair'))
    f.limb((head[0] - 5, head[1] - 1.5), (head[0] - 4.5, head[1] + 3), 2.6, P('hair', 'hair'))
    f.disc(head[0] + 2.7, head[1] + 1.0, 3.3, P('face', 'skin'))
    f.limb((head[0] + 0.5, head[1] - 3.8), (head[0] + 4.2, head[1] - 2.8), 2.2, P('fringe', 'hair'))
    # лицо
    ex, ey = round(head[0] + 3), round(head[1] + .2)
    eye = p.get('eye', 'open')
    f.px(ex, ey, pal.OUTLINE) if eye == 'open' else (f.px(ex, ey, pal.OUTLINE), f.px(ex - 1, ey, pal.OUTLINE))
    f.px(ex, ey - 1, MAT['hair'][1]) if eye == 'open' else None
    if p.get('mouth'): f.px(ex + 1, ey + 3, C('#7a2a2a')); f.px(ex, ey + 3, C('#7a2a2a'))
    wr = arm('armN', '', True)
    # лямка рюкзака
    f.limb((sh[0] - 1.5, sh[1] + 0), (sh[0] - 1.0, sh[1] + 6), 1.6, P('strap', 'strap'))
    return bake(f, MAT, ids=IDS) if want_mask else bake(f, MAT)

def cyc(n, fn): return [fn(i / n * 2 * math.pi) for i in range(n)]

def walk(ph, A=30, B=40, arm=26, dy=0, lean=5):
    a, c = A * math.sin(ph), math.cos(ph)
    a2, c2 = A * math.sin(ph + math.pi), math.cos(ph + math.pi)
    return dict(legN=(a, a - B * max(0, c)), legF=(a2, a2 - B * max(0, c2)),
                armN=(-arm * math.sin(ph) * 1.0, -arm * math.sin(ph) + 28), armF=(arm * math.sin(ph), arm * math.sin(ph) + 28),
                lean=lean, dy=dy + (-1.5 * abs(math.sin(ph * 1.0)) if True else 0), head=-3)

ANIMS = {}
# idle — «дыхание»: корпус чуть оседает/поднимается, голова кивает
ANIMS['idle'] = dict(fps=5, loop=True, frames=[dict(legN=(10, 6), legF=(-8, -4), armN=(8, 30), armF=(-6, 18), lean=3 + k * .5, dy=dy, head=-2, eye=e) for k, dy, e in
    [(0, 0, 'open'), (1, .6, 'open'), (2, 1.0, 'open'), (1, .6, 'open'), (0, 0, 'open'), (0, 0, 'blink'), (0, 0, 'open'), (1, .6, 'open')]])
ANIMS['walk'] = dict(fps=10, loop=True, frames=cyc(8, lambda ph: walk(ph)))
ANIMS['run'] = dict(fps=13, loop=True, frames=cyc(8, lambda ph: dict(
    legN=(48 * math.sin(ph), 48 * math.sin(ph) - 75 * max(0, math.cos(ph))), legF=(48 * math.sin(ph + math.pi), 48 * math.sin(ph + math.pi) - 75 * max(0, math.cos(ph + math.pi))),
    armN=(-55 * math.sin(ph), -55 * math.sin(ph) + 75), armF=(55 * math.sin(ph), 55 * math.sin(ph) + 75), lean=17, head=-10, dy=-2.5 * abs(math.cos(ph)) - 1.5)))
ANIMS['jump'] = dict(fps=8, loop=False, frames=[
    dict(legN=(25, 40), legF=(5, 15), armN=(-30, 20), armF=(-45, 0), lean=12, dy=4, head=-4),            # присел
    dict(legN=(-20, -50), legF=(18, -8), armN=(95, 130), armF=(120, 150), lean=-3, dy=-6, head=2),       # толчок
    dict(legN=(55, -20), legF=(25, -70), armN=(70, 100), armF=(95, 120), lean=3, dy=-8, head=-2),        # апекс
    dict(legN=(18, 6), legF=(-5, -22), armN=(30, 60), armF=(50, 80), lean=6, dy=-3, head=-2)])           # спуск
ANIMS['attack'] = dict(fps=14, loop=False, frames=[
    dict(legN=(-30, -22), legF=(35, 22), armN=(-70, -20), armF=(40, 100), lean=-6, dy=1, head=2),        # замах
    dict(legN=(25, 20), legF=(-35, -25), armN=(92, 92), armF=(-20, 40), lean=16, dy=1, head=-6, mouth=1),   # удар
    dict(legN=(30, 22), legF=(-38, -30), armN=(96, 96), armF=(-30, 30), lean=20, dy=1.5, head=-8, mouth=1), # пик
    dict(legN=(20, 12), legF=(-22, -16), armN=(55, 80), armF=(0, 40), lean=8, dy=0, head=-3)])
ANIMS['hit'] = dict(fps=8, loop=False, frames=[
    dict(legN=(-15, -5), legF=(25, 18), armN=(-60, -30), armF=(-80, -50), lean=-20, dy=0, head=14, eye='hurt', mouth=1),
    dict(legN=(-20, -8), legF=(22, 14), armN=(-70, -40), armF=(-60, -40), lean=-26, dy=.5, head=18, eye='hurt', mouth=1),
    dict(legN=(-5, 0), legF=(12, 8), armN=(-20, 10), armF=(-30, 0), lean=-12, dy=0, head=8, eye='hurt')])
ANIMS['dodge'] = dict(fps=10, loop=False, frames=[   # уклон-перекат вперёд
    dict(legN=(40, 70), legF=(60, 85), armN=(30, 80), armF=(10, 60), lean=45, dy=0, head=-25),
    dict(legN=(65, 110), legF=(85, 125), armN=(60, 120), armF=(40, 100), lean=75, hipy=48, head=-40),
    dict(legN=(70, 130), legF=(90, 145), armN=(10, 70), armF=(0, 60), lean=100, hipy=52, head=-55),
    dict(legN=(40, 80), legF=(55, 95), armN=(20, 60), armF=(10, 50), lean=40, dy=2, head=-20)])
ANIMS['guard'] = dict(fps=14, loop=False, frames=[   # блок: руки подняты перед лицом, лёгкий присед; последний кадр удерживается
    dict(legN=(16, 8), legF=(-12, -6), armN=(50, 100), armF=(40, 90), lean=4, dy=.5, head=-4),
    dict(legN=(20, 12), legF=(-16, -8), armN=(60, 160), armF=(50, 150), lean=8, dy=1, head=-8),
    dict(legN=(20, 12), legF=(-16, -8), armN=(65, 170), armF=(55, 160), lean=10, dy=1.5, head=-10)])
ANIMS['interact'] = dict(fps=6, loop=False, frames=[
    dict(legN=(12, 6), legF=(-8, -4), armN=(30, 60), armF=(0, 20), lean=6, dy=0, head=-4),
    dict(legN=(16, 8), legF=(-12, -6), armN=(85, 95), armF=(0, 25), lean=12, dy=.5, head=-8),
    dict(legN=(16, 8), legF=(-12, -6), armN=(95, 100), armF=(0, 25), lean=14, dy=.5, head=-8, mouth=1),
    dict(legN=(12, 6), legF=(-8, -4), armN=(40, 70), armF=(0, 20), lean=6, dy=0, head=-4)])
ANIMS['victory'] = dict(fps=6, loop=True, frames=[
    dict(legN=(10, 4), legF=(-8, -2), armN=(150, 165), armF=(-20, 20), lean=-5, dy=0, head=-12, mouth=1),
    dict(legN=(-8, -30), legF=(10, 4), armN=(165, 175), armF=(-30, 10), lean=-8, dy=-5, head=-14, mouth=1),
    dict(legN=(10, 4), legF=(-8, -2), armN=(150, 165), armF=(150, 165), lean=-4, dy=0, head=-12, mouth=1),
    dict(legN=(-8, -30), legF=(10, 4), armN=(170, 175), armF=(170, 175), lean=-6, dy=-5, head=-14, mouth=1)])
ANIMS['defeat'] = dict(fps=5, loop=False, frames=[
    dict(legN=(-15, 40), legF=(15, 30), armN=(-20, 10), armF=(0, 20), lean=-15, dy=3, head=20, eye='hurt'),
    dict(legN=(-30, 80), legF=(10, 70), armN=(-30, 0), armF=(-10, 10), lean=-35, hipy=54, head=25, eye='hurt'),
    dict(legN=(60, 100), legF=(75, 95), armN=(-100, -80), armF=(-90, -70), lean=-80, hipy=57, head=15, eye='hurt'),
    dict(legN=(75, 100), legF=(85, 100), armN=(-110, -100), armF=(-100, -90), lean=-88, hipy=58, head=10, eye='hurt')])

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '../../demo16/assets'
    rows = list(ANIMS); maxf = max(len(a['frames']) for a in ANIMS.values())
    sheet = Image.new('RGBA', (FW * maxf, FH * len(rows)), (0, 0, 0, 0)); msheet = Image.new('RGBA', sheet.size, (0, 0, 0, 0)); meta = {'frame': [FW, FH], 'anchor': [CX, GROUND], 'anims': {}, 'roles': IDS}
    for r, name in enumerate(rows):
        a = ANIMS[name]
        for i, p in enumerate(a['frames']):
            im, mk = build(p, True); sheet.paste(im, (i * FW, r * FH)); msheet.paste(mk, (i * FW, r * FH))
        meta['anims'][name] = {'row': r, 'n': len(a['frames']), 'fps': a['fps'], 'loop': a['loop']}
    sheet.save(out + '/hero.png'); msheet.save(out + '/hero_mask.png'); json.dump(meta, open(out + '/hero.json', 'w'), ensure_ascii=False, indent=1)
    # лист для просмотра
    s = sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST); bg = Image.new('RGBA', s.size, (60, 62, 90, 255)); bg.alpha_composite(s); bg.convert('RGB').save('/home/user/tmp/hero_sheet.png')
    print('ok', sheet.size, len(set(sheet.getdata())) - 1, 'цветов')

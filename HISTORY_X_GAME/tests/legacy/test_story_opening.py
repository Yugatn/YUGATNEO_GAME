from playwright.sync_api import sync_playwright
import json, sys
from pathlib import Path as _Path
_ROOT = _Path(__file__).resolve().parents[2]
ARTIFACTS = _ROOT / 'tests' / 'artifacts'
ARTIFACTS.mkdir(parents=True, exist_ok=True)

URL = (_ROOT / 'index.html').as_uri() + '?debug=1'
results = []
def check(name, cond, detail=''):
    print(('OK  ' if cond else 'FAIL'), name, detail)
    results.append((name, bool(cond), detail))

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL); page.wait_for_timeout(900)
    page.evaluate('__SX.startNewGame()'); page.wait_for_timeout(3400)
    check('game boots without errors', not errs, json.dumps(errs))

    # Первое препятствие: разрыв должен быть проходимым обычным прыжком.
    geo = page.evaluate('''() => ({
      gap: Level.solids[1].x - (Level.solids[0].x + Level.solids[0].w),
      firstPlatformY: Level.plats[0].y,
      jump: Math.abs(Player.doJump ? -150 : 0),
    })''')
    check('first gap is jumpable', geo['gap'] <= 32, str(geo))
    check('first platform is reachable', geo['firstPlatformY'] <= 144, str(geo))
    for start_x in (560, 600, 620):
        page.evaluate('''x => { G.mode='play'; Input.reset(); Player.reset(x,176); Player.onGround=true; Player.invuln=0; G.camX=0; }''', start_x)
        page.keyboard.down('ArrowRight')
        jumped = False
        for _ in range(100):
            page.wait_for_timeout(20)
            if not jumped and page.evaluate('Player.x') >= 640:
                page.keyboard.down('Space'); jumped = True
            if page.evaluate('Player.dead'): break
        page.wait_for_timeout(350)
        st = page.evaluate('({x:Player.x,y:Player.y,ground:Player.onGround,dead:Player.dead})')
        check(f'jump across first gap from x={start_x}', jumped and st['x'] > 720 and st['ground'] and not st['dead'], str(st))
        page.keyboard.up('ArrowRight'); page.keyboard.up('Space')
    page.evaluate('__SX.startLevel(0)'); page.wait_for_timeout(3400)
    page.screenshot(path=str(ARTIFACTS / 'story_01_first_gap.png'))

    # Крестик прицела удалён, общая геометрия выстрела сохранена.
    page.evaluate('G.matrix=false; G.shake=0; G.shakeX=G.shakeY=0; Player.invuln=0;')
    for aim in ('f','u','du','dd','ddown'):
        page.evaluate('''a => { G.mode='play'; Player.x=G.camX+130; Player.y=150; Player.onGround=false; Player.facing=1; Player.aim=a; Player.angle=Player.aimAngle(); bullets.length=0; particles.length=0; }''', aim)
        page.wait_for_timeout(120)
    no_cross = page.evaluate('''() => {
      const data = ctx.getImageData(0,0,W,G.viewH).data;
      let cyan = 0;
      for (let i=0;i<data.length;i+=4) if (data[i]===143 && data[i+1]===234 && data[i+2]===255) cyan++;
      return {method: typeof Player.drawAim, cyan};
    }''')
    check('crosshair removed from renderer', no_cross['method'] == 'undefined' and no_cross['cyan'] == 0, json.dumps(no_cross))
    # Пуля по-прежнему летит из дула в направлении ствола.
    shot = page.evaluate('''() => {
      G.matrix=false; Player.weapon='N'; Player.facing=-1; Player.aim='du'; Player.onGround=false;
      Player.x=700; Player.y=130; bullets.length=0; Player.fireCd=0; Player.shoot();
      const a=Player.aimSolution(), b=bullets[0];
      const d=Math.atan2(b.vy,b.vx)-a.angle;
      return {origin:Math.hypot(b.x-a.x,b.y-a.y), angle:Math.atan2(Math.sin(d),Math.cos(d))};
    }''')
    check('shot geometry preserved without crosshair', shot['origin'] < 1e-8 and abs(shot['angle']) < 1e-8, str(shot))

    # Пролог: 7 сцен с говорящими и конкретной завязкой.
    intro = page.evaluate('INTRO.map(p => ({who:p.who, lines:p.lines}))')
    check('expanded prologue', len(intro) >= 7 and all(x['who'] and len(x['lines']) >= 2 for x in intro), str(len(intro)))
    check('prologue has nuclear inciting incident', '03:17' in intro[0]['who'] and any('ВОЗМЕЗДИЕ' in x for x in intro[0]['lines']), str(intro[0]))
    page.evaluate("G.mode='intro'; SCENES.introPage=0; SCENES.introT=0;")
    page.wait_for_timeout(600)
    page.screenshot(path=str(ARTIFACTS / 'story_00_prologue.png'))
    for _ in range(len(intro)):
        page.evaluate('Input.pressed.jump=1'); page.wait_for_timeout(550)
    check('prologue advances into game', page.evaluate("G.mode==='brief' || G.mode==='play'"), page.evaluate('G.mode'))

    # Сюжетные реплики во время уровня.
    page.evaluate('__SX.startLevel(0)'); page.wait_for_timeout(3400)
    page.evaluate('Player.x=650')
    page.wait_for_timeout(300)
    tr = page.evaluate('({cur:G.transmission, queue:G.transQueue})')
    all_lines = ([tr['cur']] if tr['cur'] else []) + tr['queue']
    check('gameplay story transmission', any(x and 'разрыв' in x['text'] for x in all_lines), json.dumps(tr, ensure_ascii=False))
    page.screenshot(path=str(ARTIFACTS / 'story_02_gameplay_dialogue.png'))

    # Между уровнями — диалоги, а не только экран бонуса.
    inter = page.evaluate('({pages:INTERLUDES[0].pages.length, title:INTERLUDES[0].title, speakers:INTERLUDES[0].pages.flat().map(x=>x.who)})')
    check('interlude after first level', inter['pages'] >= 2 and 'МИРА' in inter['speakers'] and 'ЗЕЛЕНИН · ПОМЕХИ' in inter['speakers'], str(inter))
    page.evaluate('showInterlude(0)'); page.wait_for_timeout(700)
    check('interlude mode opens', page.evaluate("G.mode==='interlude'"), page.evaluate('G.mode'))
    page.screenshot(path=str(ARTIFACTS / 'story_03_interlude.png'))
    page.evaluate('Input.pressed.jump=1'); page.wait_for_timeout(600)
    check('interlude page advances', page.evaluate('SCENES.interludePage===1'), str(page.evaluate('SCENES.interludePage')))
    # Пролог/интерлюдии расширяются: идём до конца независимо от числа страниц.
    for _ in range(max(0, inter['pages'] - 1)):
        page.evaluate('Input.pressed.jump=1'); page.wait_for_timeout(700)
    check('interlude leads to next level', page.evaluate("G.stage===1 && (G.mode==='brief'||G.mode==='play')"), page.evaluate("({mode:G.mode,stage:G.stage})"))

    # Эпилоги различаются и не ломают цикл.
    page.evaluate("showEnding('peace')"); page.wait_for_timeout(500)
    check('peace ending', page.evaluate("G.mode==='ending' && G.endingType==='peace' && save.peace===true"), page.evaluate('G.endingType'))
    page.screenshot(path=str(ARTIFACTS / 'story_04_peace_epilogue.png'))
    page.evaluate("showEnding('power')"); page.wait_for_timeout(500)
    check('power ending', page.evaluate("G.mode==='ending' && G.endingType==='power'"), page.evaluate('G.endingType'))
    page.screenshot(path=str(ARTIFACTS / 'story_05_power_epilogue.png'))
    check('no JS errors throughout', not errs, json.dumps(errs))
    check('no caught frame errors', page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    browser.close()

print('\nTOTAL', sum(1 for _,c,_ in results if c), '/', len(results))
if not all(c for _,c,_ in results):
    print(json.dumps([r for r in results if not r[1]], ensure_ascii=False, indent=2))
    sys.exit(1)

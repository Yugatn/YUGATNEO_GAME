from playwright.sync_api import sync_playwright
import json
import sys
from pathlib import Path as _Path

_ROOT = _Path(__file__).resolve().parents[2]
ARTIFACTS = _ROOT / 'tests' / 'artifacts'
ARTIFACTS.mkdir(parents=True, exist_ok=True)
URL = (_ROOT / 'index.html').as_uri() + '?debug=1'
res = []


def ck(name, cond, detail=''):
    res.append(bool(cond))
    print(('OK  ' if cond else 'FAIL'), name, detail)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errs = []
    page.on('pageerror', lambda e: errs.append('PAGE: ' + str(e)))
    page.on('console', lambda m: errs.append('CON: ' + m.text) if m.type == 'error' else None)
    page.goto(URL)
    page.wait_for_timeout(800)

    # --- Выбор героя: экран должен реально рисоваться, а не только менять mode.
    page.evaluate("""() => {
      window.__heroText = [];
      const original = Font.draw;
      Font.draw = function(s) { window.__heroText.push(String(s)); return original.apply(this, arguments); };
    }""")
    page.keyboard.press('Enter')
    page.wait_for_timeout(450)
    rendered = page.evaluate("""() => {
      const d = ctx.getImageData(0, 0, W, G.viewH).data;
      let nonblack = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] || d[i + 1] || d[i + 2]) nonblack++;
      return {mode:G.mode, sel:SCENES.heroSel, nonblack,
        text:window.__heroText.join(' | '), err:_errCount};
    }""")
    ck('hero screen opens from title', rendered['mode'] == 'heroSelect', json.dumps(rendered, ensure_ascii=False)[:400])
    ck('hero selection is visible on canvas', rendered['nonblack'] > 1000, str(rendered['nonblack']))
    ck('both hero names and silhouettes are announced', all(x in rendered['text'] for x in ['ВЫБОР ГЕРОЯ', 'ЮГАТН', 'БРОЦКИЙ', 'БОРОДА', 'БЕЗ БОРОДЫ']), rendered['text'][-800:])
    page.screenshot(path=str(ARTIFACTS / 'hero_select_yugatn.png'))

    page.keyboard.press('ArrowRight')
    page.wait_for_timeout(120)
    ck('selection moves to BROtsky', page.evaluate('SCENES.heroSel') == 1, page.evaluate('SCENES.heroSel'))
    page.keyboard.press('Enter')
    page.wait_for_timeout(450)
    chosen = page.evaluate("({hero:save.hero,chosen:save.heroChosen,g:G.hero,mode:G.mode})")
    ck('BROtsky is saved and becomes current hero', chosen['hero'] == 'brotsky' and chosen['chosen'] is True and chosen['g'] == 'brotsky', json.dumps(chosen))
    page.screenshot(path=str(ARTIFACTS / 'hero_select_brotsky.png'))

    # Пиксельная внешность: Югатн — борода + круглые очки, БРОцкий — очки без бороды.
    pixels = page.evaluate("""() => {
      const px = (key,x,y) => Array.from(Sprites.heroFrame(key,'0').f['aim:f'].getContext('2d').getImageData(x,y,1,1).data);
      const a = Sprites.heroFrame('N','0').f['aim:f'].getContext('2d').getImageData(0,0,32,52).data;
      const b = Sprites.heroFrame('R','0').f['aim:f'].getContext('2d').getImageData(0,0,32,52).data;
      let different = 0;
      for (let i=0;i<a.length;i+=4) if (a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2] || a[i+3]!==b[i+3]) different++;
      return {yBeard:px('N',1,26), bSkin:px('R',1,26), yLens:px('N',2,24), bLens:px('R',2,24), different};
    }""")
    ck('Yugatn sprite has a real beard', pixels['yBeard'][0] < 90 and pixels['yBeard'][0] + 50 < pixels['bSkin'][0], json.dumps(pixels))
    ck('both sprites have dark round glasses', pixels['yLens'][0] < 20 and pixels['bLens'][0] < 20, json.dumps(pixels))
    ck('hero sprites are distinct silhouettes, not one recolor', pixels['different'] > 100, json.dumps(pixels))

    game = page.evaluate("""() => {
      __SX.startNewGame(); G.mode='play';
      return {hero:G.hero, key:heroPalKey('normal'), frame:!!Sprites.heroFrame(heroPalKey('normal'),'0')};
    }""")
    ck('chosen BROtsky is used by gameplay renderer', game['hero'] == 'brotsky' and game['key'] == 'R' and game['frame'], json.dumps(game))

    # В одном и том же игровом кадре замена героя должна менять пиксели тела.
    frame_diff = page.evaluate("""() => {
      startLevel(0); G.mode='play'; G.tick=0; G.time=0; G.camX=0; G.camY=0;
      G.matrix=false; G.flash=0; G.wipeR=0; G.shake=0; G.shakeX=0; G.shakeY=0;
      Enemies.reset(); bullets.length=0; ebullets.length=0; particles.length=0;
      Player.x=120; Player.y=176; Player.vx=0; Player.vy=0; Player.onGround=true;
      Player.dead=false; Player.invuln=0; Player.barrier=0; Player.facing=1;
      Player.aim='f'; Player.weapon='N'; Player.holstered=false; Player.stealth=false;
      const snap = () => { render(); return ctx.getImageData(96,128,48,52).data; };
      __SX.hero('yugatn'); const a = snap();
      __SX.hero('brotsky'); const b = snap();
      let different = 0;
      for (let i=0;i<a.length;i+=4) if (a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2]) different++;
      return different;
    }""")
    ck('selected hero changes real gameplay pixels', frame_diff > 40, str(frame_diff))

    page.reload()
    page.wait_for_timeout(800)
    restored = page.evaluate("""() => { __SX.startNewGame(); return {saved:save.hero, hero:G.hero, key:heroPalKey('normal')}; }""")
    ck('hero choice persists through reload', restored['saved'] == 'brotsky' and restored['hero'] == 'brotsky' and restored['key'] == 'R', json.dumps(restored))

    # --- Москва: поездка, тюрьма в прошлом, встреча до митинга, присутствие.
    moscow = page.evaluate("""() => {
      startLevel(11); G.mode='play';
      return {id:Level.def.id, name:Level.def.name, sub:Level.def.sub,
        travel:Level.def.travel, rally:Level.rally,
        beats:Level.def.beats.map(b=>b.text),
        interlude:INTERLUDES[10].pages.map(p=>p.map(e=>e.text).join(' ')).join(' ')};
    }""")
    ck('Moscow is the twelfth campaign level', moscow['id'] == 'main-13' and moscow['name'] == 'УРОВЕНЬ 12', json.dumps(moscow, ensure_ascii=False)[:300])
    ck('electric train actually travels', moscow['travel'] and moscow['travel']['speed'] > 0, json.dumps(moscow['travel']))
    ck('trip happens before the rally', any('ДО НАЧАЛА МИТИНГА' in x.upper() or 'ДО НАЧАЛА МИТИНГА' in x for x in [moscow['sub'] + ' ' + ' '.join(moscow['beats']) + ' ' + moscow['interlude']]), '')
    ck('Podvalny prison past is part of the story', any('уже сидел в тюрьме' in x for x in moscow['beats']) and 'уже был в тюрьме' in moscow['interlude'], json.dumps(moscow['beats'], ensure_ascii=False)[:800])

    d0 = page.evaluate('Level.trainDistance')
    page.wait_for_timeout(500)
    moving = page.evaluate('({d:Level.trainDistance,vx:Player.vx})')
    ck('Moscow background moves while hero stands still', moving['d'] > d0 and abs(moving['vx']) < 0.01, json.dumps({'before':d0,'after':moving}))

    # Все девять разрывов московского маршрута проходятся обычным бегом и прыжком.
    gaps = page.evaluate("""() => {
      const out=[];
      for (let i=0;i<Level.def.grounds.length-1;i++) {
        const a=Level.def.grounds[i], b=Level.def.grounds[i+1];
        out.push({edge:a[1], next:b[0], gap:b[0]-a[1]});
      }
      return out;
    }""")
    traversal=[]
    for g in gaps:
        page.evaluate("""g => {
          Player.x=g.edge-18; Player.y=176; Player.vx=0; Player.vy=0;
          Player.onGround=true; Player.dead=false; Player.hp=99;
          Player.invuln=99; G.camX=Math.max(0,Player.x-W*0.36);
          Level.spawnStates.forEach(s=>s.done=true); Enemies.reset();
          G.bossDefeated=true; Boss.reset(); G.bossDefeated=true;
        }""", g)
        page.keyboard.down('ArrowRight')
        started=__import__('time').time()
        while __import__('time').time()-started < 0.5:
            page.wait_for_timeout(8)
            if page.evaluate('Player.x') >= g['edge']-11:
                break
        page.keyboard.down('Space')
        page.wait_for_timeout(560)
        page.keyboard.up('Space')
        landed=False
        started=__import__('time').time()
        while __import__('time').time()-started < 1.4:
            page.wait_for_timeout(25)
            st=page.evaluate("({x:Player.x,ground:Player.onGround,dead:Player.dead})")
            if st['ground'] or st['dead']:
                landed=True
                break
        page.keyboard.up('ArrowRight')
        page.wait_for_timeout(80)
        state=page.evaluate("({x:Player.x,y:Player.y,ground:Player.onGround,dead:Player.dead})")
        traversal.append({'gap':g['gap'], **state})
    ck('all Moscow platform gaps are cleared by real keyboard jumps',
       len(traversal)==9 and all(x['gap']>0 and x['x']>gaps[i]['next']+4 and x['ground'] and not x['dead'] for i,x in enumerate(traversal)),
       json.dumps(traversal))

    page.evaluate("startLevel(11);G.mode='play';__SX.god();")
    page.wait_for_timeout(120)
    # Real bullets must damage the Herald's node, not only debug bossDie().
    page.evaluate("""() => {
      Level.spawnStates.forEach(s=>s.done=true); Enemies.reset();
      G.bossDefeated=false; Boss.reset();
      Player.x=4380;Player.y=176;Player.onGround=true;Boss.spawn();
    }""")
    page.keyboard.down('KeyX')
    page.wait_for_timeout(1600)
    page.keyboard.up('KeyX')
    hit=page.evaluate("({hp:Boss.hp,nodeHp:Boss.nodes.map(n=>n.hp),active:Boss.active})")
    ck('Herald nodes take damage from real player bullets', hit['active'] and min(hit['nodeHp']) < 18, json.dumps(hit))
    page.evaluate("startLevel(11);G.mode='play';__SX.god();")
    page.wait_for_timeout(120)

    # Реальная победа над Глашатаем открывает площадь, но не завершает уровень.
    page.evaluate("""() => {
      __SX.god(); Player.x=Level.bossDef.x-120; Player.y=176; Player.onGround=true;
      Boss.spawn(); Boss.hp=1; bossDie();
    }""")
    page.wait_for_timeout(3700)
    opened = page.evaluate("({defeated:G.bossDefeated,active:Boss.active,camLock:G.camLock,mode:G.mode,joined:Level.rally.joined})")
    ck('Herald defeat opens the square without auto-clear', opened['defeated'] and not opened['active'] and opened['camLock'] == 0 and opened['mode'] == 'play' and not opened['joined'], json.dumps(opened))

    page.evaluate("Player.x=Level.rally.x-180;Player.y=176;Player.onGround=true;Level.update(0.016);")
    ck('crowd support cannot be triggered from far away', page.evaluate('Level.tryInteract()') is False and page.evaluate('Level.rally.joined') is False)
    page.evaluate("Player.x=Level.rally.x;Player.y=Level.rally.y;Player.onGround=true;Level.update(0.016);")
    ck('standing in the crowd offers interaction', page.evaluate('!!(Level.interaction && Level.interaction.rally)'), page.evaluate('Level.interaction'))
    joined = page.evaluate("""() => {
      Input.pressed.up = 1; Player.update(0.016); Input.pressed.up = 0;
      return {joined:Level.rally.joined, branch:SX.getBranch('moscowRally'),
        podvalny:SX.getBranch('podvalny'), who:G.transmission && G.transmission.who};
    }""")
    ck('UP in the crowd joins and supports Podvalny', joined['joined'] and joined['branch'] == 'present' and joined['podvalny'] == 'supported' and joined['who'] == 'ПОДВАЛЬНЫЙ', json.dumps(joined, ensure_ascii=False))
    page.screenshot(path=str(ARTIFACTS / 'moscow_crowd.png'))
    page.wait_for_timeout(5800)
    ck('presence completes the Moscow level', page.evaluate("G.mode === 'clear'"), page.evaluate('G.mode'))
    ck('main final remains after Moscow', page.evaluate("LEVELS[LEVELS.length-1].id === 'main-11' && LEVELS[LEVELS.length-1].final"))

    # Touch: карточка другого героя выбирается касанием, повторное касание
    # подтверждает; низкие landscape-карточки не заходят под кнопки.
    for label, vw, vh in [('portrait', 390, 844), ('landscape', 844, 390)]:
        ctx = browser.new_context(viewport={'width': vw, 'height': vh}, has_touch=True, is_mobile=True, device_scale_factor=2)
        tp = ctx.new_page()
        tp.on('pageerror', lambda e: errs.append('TOUCH ' + label + ': ' + str(e)))
        tp.on('console', lambda m: errs.append('TOUCH CON: ' + m.text) if m.type == 'error' else None)
        tp.goto(URL)
        tp.wait_for_timeout(650)
        tp.evaluate("openHeroSelect('start')")
        tp.wait_for_timeout(350)
        lay = tp.evaluate("""() => {
          const r=canvas.getBoundingClientRect();
          return {cards:SCENES.heroCards.map(c=>({...c})), w:W, vh:G.viewH,
            controlsTop:G.viewH-touchBottomReserve()+30,
            rect:{left:r.left,top:r.top,width:r.width,height:r.height}};
        }""")
        ck(label + ' hero cards stay above touch controls',
           len(lay['cards'])==2 and all(c['y']+c['h'] <= lay['controlsTop']+0.5 for c in lay['cards']), json.dumps(lay))
        c=lay['cards'][1]
        tx=lay['rect']['left']+(c['x']+c['w']/2)*lay['rect']['width']/lay['w']
        ty=lay['rect']['top']+(c['y']+c['h']/2)*lay['rect']['height']/lay['vh']
        tp.touchscreen.tap(tx, ty)
        tp.wait_for_timeout(250)
        picked=tp.evaluate("({sel:SCENES.heroSel,mode:G.mode})")
        ck(label + ' tap selects BROtsky without immediate start', picked['sel']==1 and picked['mode']=='heroSelect', json.dumps(picked))
        tp.touchscreen.tap(tx, ty)
        tp.wait_for_timeout(400)
        confirmed=tp.evaluate("({hero:save.hero,chosen:save.heroChosen,mode:G.mode})")
        ck(label + ' second tap confirms and saves hero', confirmed['hero']=='brotsky' and confirmed['chosen'] is True and confirmed['mode']=='intro', json.dumps(confirmed))
        tp.screenshot(path=str(ARTIFACTS / ('hero_' + label + '.png')))
        ctx.close()

    ck('no JavaScript errors in hero/Moscow run', not errs, json.dumps(errs, ensure_ascii=False)[:1600])
    ck('no caught frame errors in hero/Moscow run', page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    browser.close()

print('\nTOTAL', sum(res), '/', len(res))
if not all(res):
    sys.exit(1)
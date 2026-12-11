from playwright.sync_api import sync_playwright
import json, sys
from pathlib import Path as _Path
_ROOT = _Path(__file__).resolve().parents[2]
ARTIFACTS = _ROOT / 'tests' / 'artifacts'
ARTIFACTS.mkdir(parents=True, exist_ok=True)
URL = (_ROOT / 'index.html').as_uri() + '?debug=1'
res=[]
def ck(name, cond, extra=''):
    res.append(bool(cond)); print(('OK  ' if cond else 'FAIL'), name, extra)
def wait(page, fn, ms=8000, step=250):
    t=0
    while t<ms:
        if page.evaluate(fn): return True
        page.wait_for_timeout(step); t+=step
    return False
with sync_playwright() as p:
    b=p.chromium.launch()
    page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
    errs=[]
    page.on('pageerror', lambda e: errs.append('PAGE: '+str(e)))
    page.on('console', lambda m: errs.append('CON: '+m.text) if m.type=='error' else None)
    page.goto(URL); page.wait_for_timeout(1300)
    ck('title', page.evaluate("G.mode==='title'"))
    ck('new prologue', page.evaluate("INTRO.length>=7 && INTRO.some(p => p.who.includes('ТРАНСПЕРСОНАЛЬНОЕ'))"))
    # stage 0 + Mira
    page.evaluate('__SX.god(); __SX.startNewGame()'); page.wait_for_timeout(3500)
    ck('stage 1 brief/play', page.evaluate("G.mode==='play' && Level.def.objective.includes('МИРА')"))
    page.evaluate('__SX.goto(__SX.Portal.x)')
    ck('portal 1', wait(page, "G.matrix && G.mode==='play'", 6000), page.evaluate('__SX.state()').__str__())
    ck('Mira in field', page.evaluate("activeAllies().join(',')==='mira'"))
    page.screenshot(path=str(ARTIFACTS / 'v2_final_01_mira.png'))
    # stage 1 + Zelenin
    page.evaluate('__SX.startLevel(1)'); page.wait_for_timeout(3500)
    ck('Zelenin in field', page.evaluate("activeAllies().join(',')==='mira'"))
    page.evaluate('__SX.goto(__SX.Portal.x)')
    ck('portal 2', wait(page, "G.matrix && G.mode==='play' && activeAllies().join(',')==='mira,zelenin'", 6000))
    # stage 2 portal + BROtsky
    page.evaluate('__SX.startLevel(2)'); page.wait_for_timeout(3500)
    ck('BROtsky in field', page.evaluate("activeAllies().join(',')==='mira,zelenin'"))
    page.evaluate('__SX.goto(__SX.Portal.x)')
    ck('portal 3', wait(page, "G.matrix && G.mode==='play' && activeAllies().join(',')==='mira,zelenin,brotsky'", 6000))
    page.screenshot(path=str(ARTIFACTS / 'v2_final_02_field.png'))
    # final level
    page.evaluate('__SX.startLevel(LEVELS.length-1)'); page.wait_for_timeout(3500)
    st=page.evaluate('__SX.state()')
    ck('final starts in limit', page.evaluate("G.matrix && Level.def.final && Player.weapon==='L' && G.nukeTimer>140"), str(st))
    ck('final objective', page.evaluate("Level.def.objective.includes('ПРОТОКОЛА')"))
    page.screenshot(path=str(ARTIFACTS / 'v2_final_03_final_level.png'))
    # Zelenin time
    page.evaluate('__SX.Input.pressed.time=1'); page.wait_for_timeout(300)
    ck('Zelenin time', page.evaluate('G.slow>3.5 && G.timeCd>7 && G.timeCd<=8'), page.evaluate('({s:G.slow,cd:G.timeCd})').__str__())
    page.evaluate('G.slow=0; G.timeCd=0')
    # BROtsky damage
    dmg0=page.evaluate("(() => { bullets.length=0; Player.weapon='N'; Player.fireBullet(0,0,0,100,1,'N',false); return bullets[0].dmg; })()")
    ck('BROtsky damage', dmg0>=2.9, str(dmg0))  # matrix x2 * brotsky x1.5
    # wave heals and resets time
    page.evaluate("Player.hp=3; G.timeCd=8; G.wave=100; Input.pressed.x=1")
    page.wait_for_timeout(300)
    ck('transpersonal wave', page.evaluate('Player.hp===4 && G.timeCd===0 && G.wave<100'), page.evaluate('({hp:Player.hp,cd:G.timeCd,w:G.wave})').__str__())
    page.screenshot(path=str(ARTIFACTS / 'v2_final_04_wave.png'))
    # boss and choice
    page.evaluate('__SX.goto(__SX.Level.bossDef.x-100)')
    ck('final boss', wait(page, "Boss.active && Boss.name.includes('ВОЗМЕЗДИЕ')", 4000))
    page.screenshot(path=str(ARTIFACTS / 'v2_final_05_boss.png'))
    page.evaluate('__SX.win()')
    ck('choice opens', wait(page, "G.mode==='choice'", 3000), page.evaluate('G.mode'))
    page.screenshot(path=str(ARTIFACTS / 'v2_final_06_choice.png'))
    # bad ending
    page.wait_for_timeout(500)
    page.keyboard.press('ArrowDown'); page.wait_for_timeout(150); page.keyboard.press('Enter'); page.wait_for_timeout(900)
    ck('power ending', page.evaluate("G.mode==='ending' && G.endingType==='power' && !save.peace"), page.evaluate('({m:G.mode,t:G.endingType,p:save.peace})').__str__())
    page.screenshot(path=str(ARTIFACTS / 'v2_final_07_power.png'))
    # true ending
    page.evaluate('__SX.startLevel(LEVELS.length-1)'); page.wait_for_timeout(3500)
    page.evaluate('__SX.goto(__SX.Level.bossDef.x-100)'); page.wait_for_timeout(1000)
    page.evaluate('__SX.win()')
    ck('peace choice opens after law integration', wait(page, "G.mode==='choice'", 5000), page.evaluate('G.mode'))
    page.wait_for_timeout(400)
    page.keyboard.press('Enter'); page.wait_for_timeout(900)
    ck('peace ending', page.evaluate("G.mode==='ending' && G.endingType==='peace' && save.peace===true && save.wins===1"), page.evaluate('({m:G.mode,t:G.endingType,p:save.peace,w:save.wins})').__str__())
    page.screenshot(path=str(ARTIFACTS / 'v2_final_08_peace.png'))
    # nuke timeout
    page.evaluate('__SX.startLevel(LEVELS.length-1)'); page.wait_for_timeout(3500)
    page.evaluate("G.nukeTimer=0.01"); page.wait_for_timeout(1200)
    ck('nuke strike', page.evaluate("G.rebirthReason.includes('ПУСК')"), page.evaluate('G.rebirthReason'))
    ck('rebirth reason shown', wait(page, "G.mode==='rebirth'", 4000))
    page.screenshot(path=str(ARTIFACTS / 'v2_final_09_nuke.png'))
    page.evaluate('__SX.Input.startPressed=true'); page.wait_for_timeout(1000)
    ck('restart after nuke', wait(page, "G.mode==='play' && G.nukeTimer>140", 8000), page.evaluate('__SX.state()').__str__())
    # landscape
    page.set_viewport_size({'width':844,'height':390}); page.wait_for_timeout(700)
    ck('landscape', page.evaluate('G.viewH===224 && W>=400'), page.evaluate('({w:W,h:G.viewH})').__str__())
    page.screenshot(path=str(ARTIFACTS / 'v2_final_10_land.png'))
    ck('no js errors', len(errs)==0, json.dumps(errs, ensure_ascii=False)[:2000])
    ck('no caught frame errors', page.evaluate('_errCount===0'), page.evaluate('_lastErr'))
    b.close()
print('TOTAL', sum(res), '/', len(res))
if not all(res): sys.exit(1)

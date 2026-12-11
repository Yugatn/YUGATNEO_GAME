from playwright.sync_api import sync_playwright
import json, sys
from pathlib import Path as _Path
_ROOT = _Path(__file__).resolve().parents[2]
ARTIFACTS = _ROOT / 'tests' / 'artifacts'
ARTIFACTS.mkdir(parents=True, exist_ok=True)
URL = (_ROOT / 'index.html').as_uri() + '?debug=1'
res=[]
def ck(name, cond, detail=''):
    res.append(bool(cond)); print(('OK  ' if cond else 'FAIL'), name, detail)

with sync_playwright() as p:
    b=p.chromium.launch()
    page=b.new_page(viewport={'width':960,'height':540})
    errs=[]; page.on('pageerror',lambda e:errs.append(str(e)))
    page.goto(URL); page.wait_for_timeout(800)
    page.evaluate("startLevel(0);G.mode='play';")
    page.wait_for_timeout(200)

    ck('fresh save starts with pistol', page.evaluate('weaponUnlocked("N") && !weaponUnlocked("S")'))
    page.evaluate("unlockWeapon('S',90,true); unlockWeapon('L',90,true); Player.selectWeapon('S')")
    ck('unlock and select weapon', page.evaluate('Player.weapon==="S" && Player.ammo===90'))
    page.evaluate('Player.toggleHolster()')
    ck('holster removes visible weapon', page.evaluate('Player.holstered && Player.visualWeapon()==="0" && !!Sprites.hero["N:0"]'))
    page.evaluate('bullets.length=0;Player.fireCd=0;Player.shoot()')
    ck('unarmed does not fire bullets', page.evaluate('bullets.length===0'))
    page.evaluate('Player.toggleHolster()')
    ck('draw weapon restores sprite', page.evaluate('!Player.holstered && Player.visualWeapon()==="S"'))
    page.evaluate('Player.setStealth(true)')
    ck('stealth auto-holsters', page.evaluate('Player.stealth && Player.holstered && Stealth.used'))
    page.evaluate('Player.setStealth(false)')
    ck('leaving stealth restores prior weapon state', page.evaluate('!Player.stealth && !Player.holstered'))

    page.evaluate("Enemies.reset();Enemies.spawn({x:700,t:'soldier'});let e=Enemies.list[0];e.dir=1;Player.x=620;Player.y=176;Player.setStealth(true);Player.setCrouch(true);")
    page.wait_for_timeout(700)
    behind=page.evaluate('Enemies.list[0].alert')
    ck('enemy does not see player behind', behind < 40, str(behind))
    page.evaluate("let e=Enemies.list[0];e.dir=-1;Player.x=620;Player.y=176;")
    page.wait_for_timeout(1600)
    front=page.evaluate('Enemies.list[0].alert')
    ck('front view raises alert', front > behind, json.dumps([behind,front]))
    ck('alert HUD is driven by real detection', page.evaluate('Stealth.globalAlert()>0'))

    page.evaluate("Enemies.reset();Enemies.spawn({x:700,t:'soldier'});let e=Enemies.list[0];e.dir=1;e.alert=0;Player.x=676;Player.y=176;Player.stealth=true;Player.holstered=true;")
    ck('silent takedown frees from behind', page.evaluate('Stealth.tryTakedown() && Enemies.list[0].freed && Stealth.levelFreed===1'))

    page.evaluate("Enemies.reset();Enemies.spawn({x:650,t:'soldier'});let e=Enemies.list[0];e.dir=1;e.alert=0;Player.x=620;Player.y=176;Player.stealth=false;Player.holstered=false;")
    target=page.evaluate('Hack.findTarget()')
    ck('enemy is hackable', bool(target and target.get('kind')=='enemy'), str(target and target.get('kind')))
    page.evaluate("Hack.start(Hack.findTarget());Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();")
    ck('two recognitions free a human', page.evaluate('Enemies.list[0].freed && G.hacks===1'), page.evaluate('({freed:Enemies.list[0].freed,hacks:G.hacks,mode:G.mode})'))

    page.evaluate("Enemies.reset();Enemies.spawn({x:650,t:'turret'});")
    page.evaluate("Hack.start(Hack.findTarget());Hack.need=1;Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();")
    ck('machine is rewritten temporarily', page.evaluate('Enemies.list[0].hacked>0'), page.evaluate('Enemies.list[0].hacked'))

    page.evaluate("Player.x=Level.terminals[0].x;Player.y=Level.terminals[0].y;")
    ck('terminal is hackable', page.evaluate('Hack.findTarget() && Hack.findTarget().kind==="terminal"'))
    page.evaluate("Hack.start(Hack.findTarget());Hack.need=1;Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();")
    ck('terminal blinds protocol', page.evaluate('Stealth.blind>0 && Level.terminals[0].hacked'), str(page.evaluate('Stealth.blind')))

    # Three missed resonance windows close the hack and hurt the hero.
    page.evaluate("Enemies.reset();Enemies.spawn({x:Player.x+50,t:'soldier'});Player.hp=4;Player.invuln=0;Hack.start(Hack.findTarget());")
    page.evaluate("for(let i=0;i<3;i++){Hack.pos=Hack.winStart>0.5?0:1;Hack.attempt();}")
    ck('failed hack has a cost', page.evaluate('!Hack.active && G.mode==="play" && Player.hp<4'), page.evaluate('({mode:G.mode,hp:Player.hp})'))

    # Final core: nodes must be answered first, then the Protocol itself.
    page.evaluate("startLevel(LEVELS.length-1);G.mode='play';__SX.god();Player.x=Level.bossDef.x-160;Player.y=100;")
    page.wait_for_timeout(1000)
    ck('final boss active', page.evaluate('Boss.active'))
    page.evaluate("for(const n of Boss.nodes)n.dead=true;Player.x=Boss.x-70;Player.y=Boss.y-20;")
    ck('protocol core is hackable after nodes', page.evaluate('Hack.findTarget() && Hack.findTarget().kind==="boss"'))
    page.evaluate("Hack.start(Hack.findTarget());Hack.need=1;Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();")
    ck('hacked protocol opens choice', page.evaluate('G.protocolHacked && G.mode==="choice"'), page.evaluate('({hacked:G.protocolHacked,mode:G.mode})'))
    ck('fourth ending appears only after hack', page.evaluate('endingOptions().some(o=>o.id==="liberate")'))
    page.evaluate("showEnding('liberate')")
    ck('liberation epilogue plays', page.evaluate('G.endingType==="liberate" && save.liberated'))

    page.evaluate("G.mode='weapon';SCENES.weaponSel=0")
    page.wait_for_timeout(200)
    ck('weapon scene renders', page.evaluate('_errCount===0'), page.evaluate('_lastErr'))

    # Touch layout: the new controls exist, are on screen and do not overlap.
    touch=b.new_context(has_touch=True, viewport={'width':390,'height':844})
    tp=touch.new_page(); tp.goto(URL); tp.wait_for_timeout(700)
    tp.evaluate("startLevel(0);G.mode='play';")
    tp.wait_for_timeout(300)
    boxes=tp.evaluate("""() => { const out={}; for(const id of ['bW','bH','bU','bK','bSel','bSt']) { const r=document.getElementById(id).getBoundingClientRect(); out[id]={l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}; } return out; }""")
    ck('touch buttons have visible boxes', all(v['w']>0 and v['h']>0 for v in boxes.values()), json.dumps(boxes))
    ids=list(boxes)
    overlap=False
    for i in range(len(ids)):
        for j in range(i+1,len(ids)):
            ra,rb=boxes[ids[i]],boxes[ids[j]]
            if ra['l']<rb['r'] and ra['r']>rb['l'] and ra['t']<rb['b'] and ra['b']>rb['t']: overlap=True
    ck('touch button rows do not overlap', not overlap, json.dumps(boxes))
    ck('touch buttons stay inside viewport', all(v['l']>=0 and v['r']<=390 and v['t']>=0 and v['b']<=844 for v in boxes.values()))
    tp.screenshot(path=str(ARTIFACTS / 'infiltration_touch.png'))
    tp.set_viewport_size({'width':844,'height':390}); tp.wait_for_timeout(300)
    tp.screenshot(path=str(ARTIFACTS / 'infiltration_land.png'))
    tp.evaluate("G.mode='weapon';SCENES.weaponSel=1")
    tp.wait_for_timeout(200)
    tp.screenshot(path=str(ARTIFACTS / 'infiltration_weapon.png'))
    touch.close()

    ck('no JS errors', not errs, json.dumps(errs))
    ck('no caught frame errors', page.evaluate('_errCount===0'), page.evaluate('_lastErr'))
    b.close()

print('\nTOTAL',sum(res),'/',len(res))
if not all(res): sys.exit(1)

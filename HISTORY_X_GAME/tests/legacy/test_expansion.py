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
    errs=[]
    page.on('pageerror',lambda e:errs.append('PAGE: '+str(e)))
    page.on('console',lambda m:errs.append('CON: '+m.text) if m.type=='error' else None)
    page.goto(URL); page.wait_for_timeout(900)
    ck('campaign has 13 levels', page.evaluate('LEVELS.length')==13, str(page.evaluate('LEVELS.map(l=>l.sub)')))
    ck('archive has 17 memories', page.evaluate('MEMORIES.length')==17, str(page.evaluate('MEMORIES.length')))
    ck('train and Moscow precede the renamed final 13', page.evaluate("LEVELS[10].id==='main-12' && LEVELS[11].id==='main-13' && LEVELS[12].name==='УРОВЕНЬ 13' && LEVELS[12].final"))
    ck('interludes cover every non-final transition', page.evaluate('Array.from({length:LEVELS.length-1},(_,i)=>!!INTERLUDES[i]).every(Boolean)'))
    # Layer mechanic.
    page.evaluate("startLevel(7);G.mode='play';__SX.god();")
    ck('layer platforms follow current layer', page.evaluate("""() => {
      const a=Level.plats.find(p=>p.x===656), b=Level.plats.find(p=>p.x===1200);
      Level.layer=0; const a0=Level.platActive(a), b0=Level.platActive(b);
      Level.layer=1; const a1=Level.platActive(a), b1=Level.platActive(b);
      return a0 && !b0 && !a1 && b1;
    }"""))
    page.evaluate("Level.layer=0;ebullets.push({x:Player.x,y:Player.y,vx:0,vy:0,type:'bullet',r:1,dmg:1,life:5});Level.shiftLayer(false)")
    ck('shift changes layer and clears hostile prescriptions', page.evaluate("Level.layer===1 && ebullets.every(b=>b.dead) && Level.layerName()==='СОН'"))
    # Boss Weaver changes layer with its laser pattern.
    page.evaluate("Player.x=Level.bossDef.x-100;Player.y=100;Boss.spawn();Level.layer=0;Boss.pattern=2;Boss.cd=0;Boss.update(0.05)")
    ck('weaver boss moves fight between layers', page.evaluate("Level.layer===1"))
    # Chase mechanic.
    page.evaluate("startLevel(8);G.mode='play';__SX.god();")
    x0=page.evaluate('Level.chaseX')
    page.wait_for_timeout(400)
    ck('dream collapse advances behind player', page.evaluate('Level.chaseX')>x0, str((x0,page.evaluate('Level.chaseX'))))
    page.evaluate("Player.x=1000;Player.y=176;Player.onGround=true;Level.chaseX=Player.x-5;")
    page.wait_for_timeout(100)
    ck('collapse is a solid pressure wall', page.evaluate('Player.x>=Level.chaseX+23'), page.evaluate('({x:Player.x,c:Level.chaseX,hp:Player.hp})'))
    page.evaluate("Player.x=Level.bossDef.x-100;Player.y=100;Boss.spawn();")
    c0=page.evaluate('Level.chaseX'); page.wait_for_timeout(300)
    ck('collapse stops at boss arena', page.evaluate('Level.chaseX')==c0)
    # Beacon interaction cannot start across a pit.
    page.evaluate("startLevel(9);G.mode='play';__SX.god();Portal.active=false;Player.x=669;Player.y=176;Player.onGround=true;Level.update(0.016);")
    ck('resonance does not start across a gap', page.evaluate('Level.interaction===null'), page.evaluate('Level.interaction'))
    page.evaluate("Player.x=700;Player.y=176;Player.onGround=true;G.camX=500;Level.update(0.016);")
    ck('voice offers resonance on same ground', page.evaluate('Level.interaction && Level.interaction.beacon && Level.interaction.beacon.idx===0'))
    page.evaluate('Level.tryInteract()')
    page.wait_for_timeout(4600)
    ck('resonance completes while defended', page.evaluate('Level.beacons[0].active && Level.beaconCount()===1 && Level.channeling===null'), page.evaluate('Level.beacons.map(b=>b.active)'))
    page.evaluate('for(const b of Level.beacons)b.active=true;')
    ck('all voices remove choir shield', page.evaluate('Level.allBeacons()'))
    page.evaluate("Player.x=Level.bossDef.x-100;Player.y=100;Boss.spawn();for(const n of Boss.nodes)n.dead=true;Boss.hp=Boss.maxHp;")
    ck('choir vulnerable after voices', page.evaluate('!Boss.shielded()'))
    page.evaluate('Boss.hit(20)')
    ck('choir takes damage after voices', page.evaluate('Boss.hp===Boss.maxHp-20'), page.evaluate('Boss.hp'))
    page.evaluate('Level.beacons[2].active=false;Boss.hp=Boss.maxHp;Boss.hit(20)')
    ck('choir shield returns if voice is lost', page.evaluate('Boss.shielded() && Boss.hp===Boss.maxHp'))
    # Every boss pattern can execute without script errors.
    for st in range(page.evaluate('LEVELS.length')):
        page.evaluate(f"startLevel({st});G.mode='play';__SX.god();__SX.matrix();Player.x=Level.bossDef.x-100;Player.y=100;G.camX=Math.max(0,Player.x-200);Boss.spawn();")
        for pat in range(4):
            page.evaluate(f"Boss.cd=0;Boss.pattern={pat};Boss.update(0.05);")
            page.wait_for_timeout(30)
    ck('all boss styles execute', True)
    page.evaluate("save.memories={};for(const m of MEMORIES){save.memories[m.id]=true;}")
    ck('all memories unlock true ending', page.evaluate("allMemories() && memoryCount()===17 && endingOptions().some(o=>o.id==='true')"))
    ck('no JS errors', len(errs)==0, json.dumps(errs,ensure_ascii=False)[:2000])
    ck('no caught frame errors', page.evaluate('_errCount===0'), page.evaluate('_lastErr'))
    b.close()
print('TOTAL',sum(res),'/',len(res))
if not all(res): sys.exit(1)

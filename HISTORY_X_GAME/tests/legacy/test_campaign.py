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
    errs=[]; page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL); page.wait_for_timeout(800)
    ck('boot', page.evaluate("G.mode==='title'"))

    # 1. Реальный старт: до первого разрыва не телепортируемся.
    page.evaluate('__SX.startNewGame()'); page.wait_for_timeout(3400)
    page.keyboard.down('ArrowRight')
    jumped=False; samples=[]
    for _ in range(1000):
        st=page.evaluate('({x:Player.x,y:Player.y,hp:Player.hp,dead:Player.dead,mode:G.mode})')
        samples.append(st)
        if not jumped and st['x'] >= 620:
            page.keyboard.down('Space'); jumped=True
        if st['x'] > 790 or st['dead'] or st['mode'] != 'play': break
        page.wait_for_timeout(20)
    page.keyboard.up('Space'); page.keyboard.up('ArrowRight'); page.wait_for_timeout(300)
    end=page.evaluate('({x:Player.x,y:Player.y,hp:Player.hp,dead:Player.dead,ground:Player.onGround,mode:G.mode})')
    ck('opening gap crossed by real keyboard run', jumped and end['x']>790 and end['ground'] and not end['dead'] and end['hp']==4, json.dumps(end))
    page.screenshot(path=str(ARTIFACTS / 'latest_opening.png'))

    # 2. Все шесть типов врагов реально выполняют свою логику (раньше type затирался таймером).
    kinds=page.evaluate('''() => {
      const out=[];
      G.mode='play'; Player.invuln=99; G.cycle=1;
      for (const kind of ['soldier','runner','agent','turret','drone','tank']) {
        Enemies.reset(); ebullets.length=0;
        const s={x:Player.x+120,t:kind};
        if (kind==='turret') s.y=6;
        Enemies.spawn(s);
        const e=Enemies.list[0];
        e.active=true; e.holdUntil=0;
        const before={x:e.x,y:e.y,cd:e.cd,state:e.state,burst:e.burst,phase:e.phase,kind:e.kind};
        out.push(before);
      }
      return out;
    }''')
    ck('enemy kind is not overwritten', all(k['kind']==n for k,n in zip(kinds,['soldier','runner','agent','turret','drone','tank'])), json.dumps(kinds))
    behavior=page.evaluate('''() => {
      const out=[];
      for (const kind of ['soldier','runner','agent','turret','drone','tank']) {
        Enemies.reset(); ebullets.length=0;
        const s={x:Player.x+100,t:kind};
        if (kind==='turret') s.y=6;
        Enemies.spawn(s);
        const e=Enemies.list[0]; e.active=true; e.holdUntil=0;
        const b={x:e.x,y:e.y,cd:e.cd,state:e.state,burst:e.burst,phase:e.phase,t:e.t};
        const start=performance.now();
        while (performance.now()-start<700) { /* waiting is done in browser timers below */ break; }
        out.push({kind,b});
      }
      return out;
    }''')
    # Give each spawned enemy time, then inspect observable state.
    for i,kind in enumerate(['soldier','runner','agent','turret','drone','tank']):
        page.evaluate('''kind => {
          Enemies.reset(); ebullets.length=0;
          const s={x:Player.x+100,t:kind}; if(kind==='turret') s.y=6;
          Enemies.spawn(s); const e=Enemies.list[0]; e.active=true; e.holdUntil=0;
          window.__before={x:e.x,y:e.y,cd:e.cd,state:e.state,burst:e.burst,phase:e.phase,t:e.t};
        }''', kind)
        page.wait_for_timeout(650)
        obs=page.evaluate('''() => {
          const e=Enemies.list[0],b=window.__before;
          if(!e) return {gone:true};
          return {kind:e.kind,dx:Math.abs(e.x-b.x),dy:Math.abs(e.y-b.y),dcd:Math.abs(e.cd-b.cd),state:e.state!==b.state,burst:e.burst>b.burst,dphase:Math.abs(e.phase-b.phase),bullets:ebullets.length,dead:e.dead};
        }''')
        changed = obs.get('gone') or any(obs.get(k,0) for k in ('dx','dy','dcd','state','burst','dphase','bullets'))
        ck('enemy AI active: '+kind, bool(changed), json.dumps(obs))
    # Boss-spawned drones also keep their kind.
    page.evaluate('''() => {
      startLevel(0); G.mode='play'; Enemies.reset(); Boss.spawn(); Boss.pattern=1; Boss.cd=0; Boss.hp=Boss.maxHp;
    }''')
    page.wait_for_timeout(250)
    minions=page.evaluate("Enemies.list.filter(e=>e.kind==='drone').length")
    ck('boss summons retain drone type', minions>=1, str(minions))

    # 3. Визира нет, геометрия выстрела осталась.
    no=page.evaluate("({drawAim:typeof Player.drawAim, aim:typeof Player.aimSolution})")
    ck('crosshair removed, shot geometry kept', no['drawAim']=='undefined' and no['aim']=='function', json.dumps(no))

    # 4. Сюжет: пролог, память и три разных финала.
    intro=page.evaluate('INTRO.map(p=>({who:p.who,lines:p.lines}))')
    ck('expanded prologue with antagonist', len(intro)>=9 and any('СИСТЕМЫ' in x['who'] for x in intro) and any('НЕИЗВЕСТНЫЙ' in x['who'] for x in intro), str(len(intro)))
    ck('prologue lines are complete', all(len(x['lines'])>=2 for x in intro))
    ck('memory fragments defined', page.evaluate('MEMORIES.length')==17)
    page.evaluate("save.memories={}; startLevel(LEVELS.length-1); showFinalChoice(); SCENES.choiceT=1")
    page.wait_for_timeout(150)
    ck('two choices before field is whole', page.evaluate('endingOptions().length')==2)
    page.evaluate("for(const m of MEMORIES)save.memories[m.id]=true; showFinalChoice(); SCENES.choiceT=1")
    page.wait_for_timeout(150)
    ck('third path opens with all voices', page.evaluate("endingOptions().map(o=>o.id).join(',')")=='peace,power,true')
    # A short tap must not be lost between fixed-step frames.
    page.keyboard.press('ArrowDown'); page.wait_for_timeout(120)
    ck('quick menu tap registers', page.evaluate('G.choiceSel')==1, str(page.evaluate('G.choiceSel')))
    page.keyboard.press('ArrowDown'); page.wait_for_timeout(120)
    ck('third option reachable by keyboard', page.evaluate('G.choiceSel')==2, str(page.evaluate('G.choiceSel')))
    page.keyboard.press('Enter'); page.wait_for_timeout(500)
    ck('true ending plays', page.evaluate("G.mode==='ending' && G.endingType==='true' && save.trueEnding===true"), page.evaluate('G.endingType'))
    page.screenshot(path=str(ARTIFACTS / 'latest_true_ending.png'))
    page.evaluate("showEnding('power')"); page.wait_for_timeout(200)
    ck('power ending differs', page.evaluate("G.endingType==='power' && G.mode==='ending'"))
    page.evaluate("showEnding('peace')"); page.wait_for_timeout(200)
    ck('peace ending differs', page.evaluate("G.endingType==='peace' && save.peace===true"))

    # 5. Boss dialogue phases.
    page.evaluate("startLevel(LEVELS.length-1); G.mode='play'; __SX.god(); Boss.spawn(); Boss.hp=Boss.maxHp*0.65; Boss.storyPhase=0")
    page.wait_for_timeout(350)
    tr1=page.evaluate('G.transmission && G.transmission.who')
    ck('boss first argument', tr1=='ПРОТОКОЛ', str(tr1))
    page.evaluate("Boss.hp=Boss.maxHp*0.3; Boss.storyPhase=1")
    page.wait_for_timeout(350)
    tr2=page.evaluate('G.transmission && G.transmission.who')
    ck('Mira answers boss', tr2=='МИРА', str(tr2))

    # 6. Все цитаты перерождения — массивы строк (не посимвольный вывод).
    ck('rebirth quotes well-formed', page.evaluate('REBIRTH_QUOTES.every(q=>Array.isArray(q)&&q.length>0&&q.every(x=>typeof x==="string"))'))
    page.evaluate("G.mode='rebirth';SCENES.rebirthT=2;save.rebirths=1")
    page.wait_for_timeout(200)
    ck('no JS errors', not errs, json.dumps(errs))
    ck('no caught frame errors', page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    b.close()

print('\nTOTAL',sum(res),'/',len(res))
if not all(res):
    print(json.dumps([i for i,x in enumerate(res) if not x],indent=2)); sys.exit(1)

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

def boot(browser, vp, touch=False):
    ctx=browser.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
    page=ctx.new_page(); errs=[]
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL); page.wait_for_timeout(700)
    return ctx,page,errs

with sync_playwright() as p:
    b=p.chromium.launch()
    ctx,page,errs=boot(b, {'width':960,'height':540})
    page.evaluate('__SX.startNewGame(); G.mode="play";')

    # Гарантированные тайники: оружие реально встречается в кампании.
    caches=[]
    for stage,w in enumerate(['S','F','L','M','X']):
        got=page.evaluate('''({stage,w}) => { startLevel(stage); const it=items.find(i=>i.cache&&i.kind==='w'); return it?{w:it.w,x:it.x,y:it.y,gy:Level.groundTopAt(it.x),on:it.onGround}:null; }''', {'stage':stage,'w':w})
        caches.append(got)
    ck('five guaranteed weapon caches exist', all(caches) and all(c['w']==w for c,w in zip(caches,['S','F','L','M','X'])), json.dumps(caches))
    ck('caches stand on reachable ground', all(c and c['on'] and abs(c['y']-(c['gy']-2))<1 for c in caches), json.dumps(caches))

    # Арсенал: клавиши, цифры, сенсорная смена, один и тот же ствол.
    page.evaluate("startLevel(0);G.mode='play';unlockWeapon('S',30,true);unlockWeapon('L',30,true);Player.selectWeapon('S');")
    page.keyboard.press('KeyE'); page.wait_for_timeout(80)
    ck('E cycles to next weapon', page.evaluate('Player.weapon')=='L', page.evaluate('Player.weapon'))
    page.keyboard.press('KeyQ'); page.wait_for_timeout(80)
    ck('Q cycles back', page.evaluate('Player.weapon')=='S', page.evaluate('Player.weapon'))
    page.keyboard.press('Digit3'); page.wait_for_timeout(80)
    ck('number keys select exact slot', page.evaluate('Player.weapon')=='L', page.evaluate('Player.weapon'))
    page.evaluate('Player.ammo=10;Player.ammoStock.L=10;Player.collectWeapon("L")')
    ck('same-weapon pickup adds ammo', page.evaluate('Player.ammo')==100, page.evaluate('({ammo:Player.ammo,stock:Player.ammoStock.L})'))
    page.evaluate("Player.selectWeapon('S');Input.pressButton('weapon')")
    page.wait_for_timeout(100)
    ck('touch weapon command cycles', page.evaluate('Player.weapon')=='L', page.evaluate('Player.weapon'))

    # Отдельное убирание оружия — не обязательно включать стелс.
    page.evaluate('Player.holstered=false;Player.stealth=false;')
    page.keyboard.press('KeyU'); page.wait_for_timeout(100)
    st=page.evaluate('({h:Player.holstered,s:Player.stealth,v:Player.visualWeapon()})')
    ck('U holsters without enabling stealth', st['h'] and not st['s'] and st['v']=='0', json.dumps(st))
    page.evaluate('bullets.length=0;Player.fireCd=0;Player.shoot()')
    ck('holstered weapon cannot shoot', page.evaluate('bullets.length')==0)
    page.evaluate("Input.pressButton('holster')"); page.wait_for_timeout(100)
    ck('touch УБРАТЬ draws weapon back', not page.evaluate('Player.holstered') and page.evaluate('Player.visualWeapon()')=="L", page.evaluate('({h:Player.holstered,v:Player.visualWeapon()})'))

    # Шум: обычный шаг слышен, пригнувшийся герой — нет. Враг реагирует.
    page.evaluate("""Enemies.reset();Stealth.resetLevel();Player.setStealth(true);Player.crouch=false;
      Player.x=100;Player.y=176;Player.onGround=true;Player.vx=0;Player.vy=0;
      Enemies.spawn({x:185,t:'soldier'});let e=Enemies.list[0];e.active=true;e.dir=1;e.alert=0;e.searchT=0;""")
    page.keyboard.down('ArrowRight'); page.wait_for_timeout(350); page.keyboard.up('ArrowRight')
    heard=page.evaluate('({a:Enemies.list[0].alert,s:Enemies.list[0].alertState,n:Stealth.noise})')
    ck('running makes functional noise', heard['a']>=30, json.dumps(heard))
    page.evaluate("""Input.reset();Stealth.resetLevel();Player.setStealth(true);Player.crouch=true;
      Player.x=100;Player.y=176;Player.onGround=true;Player.vx=0;Player.vy=0;
      Enemies.reset();Enemies.spawn({x:185,t:'soldier'});let e=Enemies.list[0];e.active=true;e.dir=1;e.alert=0;e.searchT=0;""")
    page.keyboard.down('ArrowDown'); page.keyboard.down('ArrowRight'); page.wait_for_timeout(350); page.keyboard.up('ArrowRight'); page.keyboard.up('ArrowDown')
    quiet=page.evaluate('({a:Enemies.list[0].alert,s:Enemies.list[0].alertState,n:Stealth.noise,c:Player.crouch})')
    ck('crouched movement stays quiet', quiet['a']<1 and quiet['n']<0.3, json.dumps(quiet))
    page.evaluate("""Enemies.reset();Stealth.resetLevel();Player.crouch=false;Player.stealth=false;
      Enemies.spawn({x:Player.x+180,t:'soldier'});let e=Enemies.list[0];e.active=true;e.alert=100;e.searchT=0;
      Player.setStealth(true);""")
    mem=page.evaluate('({a:Enemies.list[0].alert,s:Enemies.list[0].searchT})')
    ck('alerted enemy remembers last position', mem['a']>=100 and mem['s']>=2.4, json.dumps(mem))

    # Терминал глушит предписание даже в обычном бою.
    page.evaluate("""Stealth.resetLevel();Player.setStealth(false);Player.holstered=false;Enemies.reset();
      Enemies.spawn({x:Player.x+100,t:'soldier'});let e=Enemies.list[0];e.active=true;e.alert=100;e.searchT=4;
      Stealth.blind=3;ebullets.length=0;""")
    page.wait_for_timeout(1100)
    blind=page.evaluate('({a:Enemies.list[0].alert,s:Enemies.list[0].alertState,vx:Enemies.list[0].vx,b:Stealth.blind,bul:ebullets.length})')
    ck('blinded enemy stops combat', blind['a']<70 and blind['s']!='alert' and blind['bul']==0, json.dumps(blind))

    # Сюжетный взлом для всех 11 рубежей.
    stories=[]
    for stage in range(page.evaluate('LEVELS.length')):
        stories.append(page.evaluate('''stage => { startLevel(stage);G.mode='play';let t=Level.terminals[0];Player.x=t.x;Player.y=t.y;Hack.tryStart();
          return {story:Hack.story&&Hack.story.who,prompt:Hack.subtitle}; }''', stage))
    ck('every level has a story-specific hack', all(s and s['story'] and s['prompt'] for s in stories), json.dumps(stories))
    page.evaluate('Hack.need=1;Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();')
    first=page.evaluate('({who:G.transmission&&G.transmission.who,text:G.transmission&&G.transmission.text})')
    ck('first hack advances level story', first['who']==stories[-1]['story'], json.dumps(first))
    page.evaluate("startLevel(LEVELS.length-1);G.mode='play';let t=Level.terminals[0];Player.x=t.x;Player.y=t.y;Hack.tryStart();Hack.need=3;Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();Hack.pos=Hack.winStart+Hack.winW/2;Hack.attempt();")
    ck('three-step resonance reaches final recognition', page.evaluate('Hack.step')==2 and page.evaluate('Hack.active'), page.evaluate('({step:Hack.step,active:Hack.active})'))

    # Финальный выбор: четыре пути не должны выходить за экран.
    page.evaluate("startLevel(LEVELS.length-1);for(const m of MEMORIES)save.memories[m.id]=true;G.protocolHacked=true;showFinalChoice();SCENES.choiceT=2;")
    ck('hacked protocol adds fourth path', page.evaluate('endingOptions().length')==4, page.evaluate('endingOptions().map(o=>o.id)'))

    # Помощь и сенсорная панель: все страницы/кнопки влезают.
    layouts=[]
    for vp in [{'width':844,'height':390},{'width':390,'height':844},{'width':320,'height':568},{'width':960,'height':540}]:
        c,pg,er=boot(b,vp,touch=(vp['width'] in (844,390,320)))
        pg.evaluate('__SX.startNewGame();G.mode="play";')
        pg.wait_for_timeout(150)
        boxes=pg.evaluate("""() => {const out={};for(const id of ['bW','bH','bU','bK','bSel','bSt']){const r=document.getElementById(id).getBoundingClientRect();out[id]={l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height};}return out;}""")
        touch_case=(vp['width'] in (844,390,320))
        ok=True
        if touch_case:
            for id,r in boxes.items():
                if r['w']<=0 or r['l']<0 or r['r']>vp['width'] or r['t']<0 or r['b']>vp['height']: ok=False
        else:
            ok=all(r['w']==0 for r in boxes.values())
        ids=list(boxes); overlap=[]
        for i in range(len(ids)):
            for j in range(i+1,len(ids)):
                a,d=boxes[ids[i]],boxes[ids[j]]
                if a['l']<d['r'] and a['r']>d['l'] and a['t']<d['b'] and a['b']>d['t']: overlap.append([ids[i],ids[j]])
        layouts.append({'vp':vp,'ok':ok,'overlap':overlap,'boxes':boxes})
        c.close()
    ck('touch toolbar fits all tested viewports', all(x['ok'] and not x['overlap'] for x in layouts), json.dumps([{k:v for k,v in x.items() if k!='boxes'} for x in layouts]))

    # Overflow-аудит финального выбора и всех страниц помощи.
    overflow=[]
    for vp in [{'width':844,'height':390},{'width':390,'height':844},{'width':320,'height':568},{'width':960,'height':540}]:
        c,pg,er=boot(b,vp,touch=(vp['width'] in (844,390,320)))
        pg.evaluate('''() => {window.__ov=[];const orig=Font.draw;Font.draw=function(s,x,y,col,o){o=o||{};const sc=o.scale||1,w=Font.width(s,sc);let xx=x;if(o.align==='center')xx-=Math.floor(w/2);else if(o.align==='right')xx-=w;if(xx<0||xx+w>W||y<0||y+7*sc>G.viewH+0.5)__ov.push({s:String(s),x:xx,y,w,h:7*sc});return orig.call(this,s,x,y,col,o);};}''')
        pg.evaluate("startLevel(LEVELS.length-1);for(const m of MEMORIES)save.memories[m.id]=true;G.protocolHacked=true;showFinalChoice();SCENES.choiceT=2;")
        pg.wait_for_timeout(180)
        ov=pg.evaluate('__ov')
        overflow.append({'vp':vp,'scene':'choice','ov':ov})
        for hp in range(4):
            pg.evaluate('window.__ov=[];G.mode="help";SCENES.helpPage='+str(hp))
            pg.wait_for_timeout(120)
            overflow.append({'vp':vp,'scene':'help'+str(hp),'ov':pg.evaluate('__ov')})
        c.close()
    bad=[o for o in overflow if o['ov']]
    ck('choice and help text stay inside canvas', not bad, json.dumps(bad[:4],ensure_ascii=False))
    ck('no JS errors in deep audit', not errs, json.dumps(errs))
    ctx.close(); b.close()

print('\nTOTAL',sum(res),'/',len(res))
if not all(res): sys.exit(1)

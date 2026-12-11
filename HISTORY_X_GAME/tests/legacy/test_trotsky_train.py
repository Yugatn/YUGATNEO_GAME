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
    stage=page.evaluate("LEVELS.findIndex(l=>l.id==='main-12')")
    ck('train level is registered before Moscow and the final', stage==10 and page.evaluate('LEVELS.length')==13, str(stage))
    page.evaluate('startLevel(%d); G.mode="play"; __SX.god();' % stage)
    page.wait_for_timeout(200)
    data=page.evaluate("""() => ({
      identity:G.identity, body:Level.def.identity, phone:Level.def.phone,
      train:Level.def.train, ladders:Level.ladders.length,
      roofs:Level.plats.filter(p=>p.y<=96).length,
      books:items.filter(i=>i.kind==='book').length,
      rescue:Level.rescue && Level.rescue.x,
      boss:Level.bossDef.name,
      zSprite:!!Sprites.hero['Z:N'],
    })""")
    ck('Yugatn wakes in Zelenin body in moving train', data['identity']=='zelenin' and data['body']=='zelenin' and data['zSprite'] and data['train']['speed']>0, json.dumps(data,ensure_ascii=False))
    ck('level has roofs, hatches, books and Trotsky in head train', data['ladders']>=8 and data['roofs']>=8 and data['books']>=5 and data['rescue']==4820, json.dumps(data,ensure_ascii=False))
    ck('captor opposes transpersonal revolution', 'ЕДИНОГО СУБЪЕКТА' in data['boss'], data['boss'])

    # Фон движется даже при неподвижном игроке и камере.
    motion=page.evaluate("""() => {
      Enemies.reset(); Player.x=48; Player.y=176; Player.vx=0; G.camX=0; G.camY=-(G.viewH-H)/2;
      G.tick=1; G.time=1; Level.trainDistance=0; render();
      const a=ctx.getImageData(0,0,W,G.viewH).data;
      Level.trainDistance=260; render();
      const b=ctx.getImageData(0,0,W,G.viewH).data;
      let n=0; for(let i=0;i<a.length;i+=4) if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]) n++;
      return {pixels:n, distance:Level.trainDistance};
    }""")
    ck('moving train is visible in background pixels', motion['pixels']>0, json.dumps(motion))
    auto=page.evaluate("""() => {
      Level.trainDistance=0; const x=Player.x; G.mode='play';
      return {d0:Level.trainDistance, x0:Player.x};
    }""")
    page.wait_for_timeout(350)
    moved=page.evaluate("({distance:Level.trainDistance,x:Player.x})")
    ck('train advances while player stands still', moved['distance']>0 and abs(moved['x']-auto['x0'])<2, json.dumps(moved))

    # Обязательная заслонка обходится только через крышу.
    page.evaluate("""Player.x=920;Player.y=176;Player.vx=0;Player.vy=0;Player.onGround=true;
      Level.tryInteract();""")
    page.wait_for_timeout(250)
    roof=page.evaluate("({x:Player.x,y:Player.y,ground:Player.onGround})")
    ck('hatch lifts player onto the roof', abs(roof['y']-96)<2, json.dumps(roof))
    page.evaluate("Player.x=1160;Player.y=96;Player.onGround=true;Level.tryInteract();")
    page.wait_for_timeout(250)
    down=page.evaluate("({x:Player.x,y:Player.y})")
    ck('second hatch returns into the wagon', abs(down['y']-176)<2, json.dumps(down))
    blocked=page.evaluate("!!Level.rectSolid({x:1040,y:130,w:4,h:20})")
    ck('fire gate really blocks the lower route', blocked)
    widths=page.evaluate("Level.blocks.map(b=>b.w)")
    ck('fire gates keep authored width and do not fill the wagon', widths==[18,18,18], json.dumps(widths))

    # Тот же маршрут проходится обычным вводом, без debug-телепортов:
    # разгон, люк на крышу, бег над огнём, спуск и прыжок через разрыв.
    page.evaluate("""startLevel(%d);G.mode='play';__SX.god();
      Level.spawnStates.forEach(s=>s.done=true);Enemies.reset();
      Player.x=860;Player.y=176;Player.onGround=true;""" % stage)
    def run_to(target, timeout=5):
        page.keyboard.down('ArrowRight')
        started=__import__('time').time()
        while __import__('time').time()-started < timeout:
            page.wait_for_timeout(30)
            if page.evaluate('Player.x') >= target:
                break
        page.keyboard.up('ArrowRight')
        page.wait_for_timeout(80)
        return page.evaluate("({x:Player.x,y:Player.y,g:Player.onGround,dead:Player.dead})")
    approach=run_to(912)
    page.keyboard.press('ArrowUp'); page.wait_for_timeout(150)
    roof=page.evaluate("({x:Player.x,y:Player.y,g:Player.onGround})")
    cross=run_to(1152)
    page.keyboard.press('ArrowUp'); page.wait_for_timeout(150)
    down=page.evaluate("({x:Player.x,y:Player.y,g:Player.onGround})")
    page.keyboard.down('ArrowRight')
    started=__import__('time').time()
    while __import__('time').time()-started < 3:
        page.wait_for_timeout(20)
        if page.evaluate('Player.x') >= 1168:
            break
    page.keyboard.press('Space')
    page.wait_for_timeout(900)
    page.keyboard.up('ArrowRight')
    after_gap=page.evaluate("({x:Player.x,y:Player.y,g:Player.onGround,dead:Player.dead})")
    ck('keyboard traversal crosses fire gate by roof and clears next gap',
       abs(roof['y']-96)<2 and abs(cross['y']-96)<2 and abs(down['y']-176)<2 and
       after_gap['x']>1212 and after_gap['g'] and not after_gap['dead'],
       json.dumps({'approach':approach,'roof':roof,'cross':cross,'down':down,'after_gap':after_gap}))

    # Книги собираются и на полу, и на крыше.
    got=page.evaluate("""() => {
      const out=[];
      for (const it of items.filter(i=>i.kind==='book')) {
        Player.x=it.x; Player.y=it.y+4; Player.dead=false;
        updateItems(0.016);
        out.push(Level.booksRead);
      }
      return {read:Level.booksRead,total:Level.def.books.length,out};
    }""")
    ck('all path books can be picked up and read', got['read']==got['total'] and got['total']>=5, json.dumps(got))

    # Смартфон: открыть, позвонить, спросить БРОцкого и получить сюжетный ответ.
    page.evaluate("G.mode='play';Phone.reset();")
    page.keyboard.press('KeyO'); page.wait_for_timeout(160)
    ck('O opens smartphone', page.evaluate("G.mode==='phone' && Phone.openFlag"))
    page.keyboard.press('Enter'); page.wait_for_timeout(200)
    call=page.evaluate("({calling:Phone.calling,done:Phone.callDone,branch:SX.getBranch('trainCall'),question:Phone.script[0].text})")
    ck('call starts with question how are you', call['calling'] and call['done'] and call['branch']=='done' and 'КАК У ТЕБЯ ДЕЛА' in call['question'], json.dumps(call,ensure_ascii=False))
    page.evaluate('Phone.t=20')
    answer=page.evaluate("Phone.script.map(x=>x.who+': '+x.text).join(' | ')")
    ck('BROtsky answers with train capture and Trotsky location', 'БРОНЕПОЕЗД БРОЦКОГО ЗАХВАЧЕН' in answer and 'ГОЛОВНОМ ПОЕЗДЕ' in answer and 'ЕДИНОГО СУБЪЕКТА' in answer, answer)
    page.keyboard.press('KeyO'); page.wait_for_timeout(160)
    ck('phone closes back to play', page.evaluate("G.mode==='play' && !Phone.openFlag"))
    page.evaluate("G.mode='play';Phone.reset();Phone.open();")
    ck('Telegram Back closes smartphone instead of opening pause', page.evaluate("() => { onBackButton(); return G.mode==='play' && !Phone.openFlag; }"))

    # Победа над Комиссаром открывает замок, но не завершает уровень сама.
    page.evaluate("""startLevel(%d);G.mode='play';__SX.god();
      Player.x=Level.bossDef.x-120;Player.y=176;Boss.spawn();
      Boss.dying=true;Boss.deathT=3.25;Boss.update(0.1);""" % stage)
    page.wait_for_timeout(200)
    lock=page.evaluate("({defeated:G.bossDefeated,mode:G.mode,rescue:Level.rescue.done})")
    ck('boss defeat opens head train instead of auto-clear', lock['defeated'] and lock['mode']=='play' and not lock['rescue'], json.dumps(lock))
    page.evaluate("Player.x=Level.rescue.x;Player.y=176;Player.onGround=true;Level.tryInteract();")
    page.wait_for_timeout(250)
    rescued=page.evaluate("({done:Level.rescue.done,branch:SX.getBranch('trainTrotsky'),who:G.transmission&&G.transmission.who})")
    ck('Trotsky is rescued by interaction', rescued['done'] and rescued['branch']=='rescued' and rescued['who']=='ТРОЦКИЙ', json.dumps(rescued,ensure_ascii=False))
    page.wait_for_timeout(4500)
    ck('rescue completes the level', page.evaluate("G.mode==='clear'"), page.evaluate('G.mode'))
    page.screenshot(path=str(ARTIFACTS / 'trotsky_train_desktop.png'))
    transition=page.evaluate("""() => {
      advanceAfterLevel();
      const title=INTERLUDES[10].title;
      startLevel(11); G.mode='play';
      const moscow=Level.def.id;
      const memory=G.toast.some(t=>t.text.includes('ПАМЯТЬ 1918-ГО'));
      startLevel(12); G.mode='play';
      return {mode:G.mode, title, stage:G.stage, moscow, final:!!Level.def.final, memory};
    }""")
    ck('rescue returns to present and opens Moscow before the final', transition['title']=='ВОЗВРАЩЕНИЕ · ДОРОГА В МОСКВУ' and transition['moscow']=='main-13' and transition['stage']==12 and transition['final'], json.dumps(transition,ensure_ascii=False))

    # Touch: отдельная кнопка телефона доступна, не перекрывает панель и звонит.
    touch=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=2)
    tp=touch.new_page()
    tp.on('pageerror',lambda e:errs.append('TOUCH PAGE: '+str(e)))
    tp.goto(URL); tp.wait_for_timeout(800)
    tp.evaluate('startLevel(%d);G.mode="play";' % stage)
    tp.wait_for_timeout(400)
    boxes=tp.evaluate("""() => { const out={}; for(const id of ['bP','bW','bH','bU','bK']) { const r=document.getElementById(id).getBoundingClientRect(); out[id]={l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}; } return out; }""")
    ck('touch phone button visible and inside viewport', boxes['bP']['w']>0 and boxes['bP']['l']>=0 and boxes['bP']['r']<=390 and boxes['bP']['t']>=0 and boxes['bP']['b']<=844, json.dumps(boxes))
    ids=list(boxes); overlap=[]
    for i in range(len(ids)):
        for j in range(i+1,len(ids)):
            a,d=boxes[ids[i]],boxes[ids[j]]
            if a['l']<d['r'] and a['r']>d['l'] and a['t']<d['b'] and a['b']>d['t']: overlap.append([ids[i],ids[j]])
    ck('phone button does not overlap toolbar', not overlap, json.dumps(overlap))
    tp.evaluate("Input.pressButton('phone')"); tp.wait_for_timeout(180)
    ck('touch phone opens smartphone', tp.evaluate("G.mode==='phone'"))
    tp.evaluate("Input.pressButton('phone')"); tp.wait_for_timeout(180)
    ck('touch phone closes smartphone', tp.evaluate("G.mode==='play'"))
    tp.evaluate("Input.pressButton('phone')"); tp.wait_for_timeout(100)
    ba=tp.evaluate("(() => { const r=document.getElementById('bA').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()")
    tp.touchscreen.tap(ba['x'], ba['y']); tp.wait_for_timeout(250)
    ck('touch A calls BROtsky', tp.evaluate('Phone.calling'))
    tp.evaluate("Input.pressButton('phone')")
    trail=tp.evaluate("""() => { __SX.startLevel(10);G.mode='play';G.matrix=false;G.tick=0;G.time=0;
      G.flash=0;G.wipeR=0;G.waveAnim=0;G.shake=0;G.shakeX=G.shakeY=0;G.slow=0;
      Level.trainDistance=123;G.camX=500;G.camY=-(G.viewH-H)/2;
      Player.invuln=0;Player.dead=false;Player.x=980;Player.y=96;Player.onGround=true;
      Player.facing=1;Player.aim='f';bullets.length=0;ebullets.length=0;particles.length=0;
      G.pops.length=0;Enemies.list.length=0;Player.weapon='L';Player.ammo=10;
      const snap=()=>ctx.getImageData(0,0,W,G.viewH).data;
      const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
      render();const base=snap();Player.x=1000;render();const moved=snap();
      Player.x=980;render();const clean=snap();Player.fireCd=0;Player.muzzleT=0;
      Player.shoot();render();const shot=snap();bullets.length=0;ebullets.length=0;
      particles.length=0;G.pops.length=0;Player.muzzleT=0;Player.weapon='L';Player.ammo=10;
      render();const cleanShot=snap();
      return {motionResidual:diff(base,clean),shotPixels:diff(clean,shot),shotResidual:diff(clean,cleanShot),w:W,h:G.viewH};
    }""")
    ck('train portrait clears movement and shots without Milky Way trails',
       trail['motionResidual']==0 and trail['shotPixels']>0 and trail['shotResidual']==0, json.dumps(trail))
    touch.close()

    # Landscape Telegram: кнопка телефона остаётся отдельной от панели и A/B.
    land=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=2)
    lp=land.new_page()
    lp.on('pageerror',lambda e:errs.append('LAND PAGE: '+str(e)))
    lp.goto(URL); lp.wait_for_timeout(700)
    lp.evaluate('startLevel(%d);G.mode="play";' % stage); lp.wait_for_timeout(350)
    lboxes=lp.evaluate("""() => { const out={}; for(const id of ['bP','bW','bH','bU','bK','bSel','bSt','dpad','bA','bB','bX','bT']) { const r=document.getElementById(id).getBoundingClientRect(); out[id]={l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}; } return out; }""")
    ck('landscape phone button visible in viewport', lboxes['bP']['w']>0 and lboxes['bP']['l']>=0 and lboxes['bP']['r']<=844 and lboxes['bP']['t']>=0 and lboxes['bP']['b']<=390, json.dumps(lboxes))
    p=lboxes['bP']; lov=[]
    for key,a in lboxes.items():
        if key=='bP' or a['w']<=0: continue
        if p['l']<a['r'] and p['r']>a['l'] and p['t']<a['b'] and p['b']>a['t']: lov.append(['bP',key])
    ck('landscape phone button has no control overlap', not lov, json.dumps(lov))
    land_trail=lp.evaluate("""() => { __SX.startLevel(10);G.mode='play';G.tick=0;G.time=0;
      G.flash=0;G.wipeR=0;G.waveAnim=0;G.shake=0;G.shakeX=G.shakeY=0;
      Level.trainDistance=50;G.camX=300;G.camY=-(G.viewH-H)/2;
      Player.invuln=0;Player.dead=false;Player.x=1000;Player.y=96;Player.onGround=true;
      bullets.length=0;ebullets.length=0;particles.length=0;G.pops.length=0;Enemies.list.length=0;
      const snap=()=>ctx.getImageData(0,0,W,G.viewH).data;
      const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n;};
      render();const base=snap();Player.x=1020;render();Player.x=1000;render();
      return diff(base,ctx.getImageData(0,0,W,G.viewH).data);
    }""")
    ck('train landscape leaves no residual frame', land_trail==0, str(land_trail))
    land.close()

    ck('no JS errors in train level', not errs, json.dumps(errs,ensure_ascii=False)[:2000])
    ck('no caught frame errors', page.evaluate('_errCount===0'), page.evaluate('_lastErr'))
    b.close()
print('TOTAL',sum(res),'/',len(res))
if not all(res): sys.exit(1)

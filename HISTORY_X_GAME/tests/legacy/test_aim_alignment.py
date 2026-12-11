from playwright.sync_api import sync_playwright
import math, json, sys
from pathlib import Path as _Path
_ROOT = _Path(__file__).resolve().parents[2]
ARTIFACTS = _ROOT / 'tests' / 'artifacts'
ARTIFACTS.mkdir(parents=True, exist_ok=True)

URL = (_ROOT / 'index.html').as_uri() + '?debug=1'
failures = []

def check(name, cond, detail=''):
    print(('OK  ' if cond else 'FAIL'), name, detail)
    if not cond: failures.append((name, detail))

def angle_delta(a, b):
    return abs((a - b + math.pi) % (2 * math.pi) - math.pi)

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 960, 'height': 540})
    errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(URL); page.wait_for_timeout(900)
    page.evaluate('__SX.startNewGame()'); page.wait_for_timeout(3300)
    check('game starts in play', page.evaluate("G.mode") == 'play')

    # Все состояния: обе стороны, 5 углов, земля/воздух, бег, 6 стволов, Матрица.
    page.evaluate('window.__origPlayerUpdate = Player.update; Player.update = function(){};')
    geo = page.evaluate('''() => {
      const out = [];
      const aims = ['f','u','du','dd','ddown'];
      const weapons = ['N','S','L','F','M','X'];
      for (const matrix of [false, true]) {
        for (const weapon of weapons) {
          for (const facing of [1,-1]) {
            for (const ground of [false,true]) {
              for (const aim of aims) {
                for (const moving of [false,true]) {
                  G.matrix = matrix; G.shake = 0; G.shakeX = G.shakeY = 0;
                  Player.weapon = weapon; Player.ammo = 99;
                  Player.facing = facing; Player.aim = aim;
                  Player.onGround = ground; Player.crouch = false;
                  Player.vx = moving ? 60 * facing : 0; Player.vy = 0;
                  Player.x = 700; Player.y = ground ? 176 : 120;
                  Player.dead = false; Player.fireCd = 0;
                  bullets.length = 0;
                  const sol = Player.aimSolution();
                  const fr = Sprites.hero[(matrix ? 'M' : 'N') + ':' + weapon];
                  const meta = fr && fr.m[sol.frame];
                  const expectedFrame = ground
                    ? ((aim === 'f' && moving) ? 'wk:' + (Math.floor(Player.animT) % 4) : 'aim:' + aim)
                    : 'jmp:' + aim;
                  Player.shoot();
                  const b = bullets[0];
                  const mainAng = Player.angle;
                  const mainBulletAng = b ? Math.atan2(b.vy, b.vx) : mainAng;
                  out.push({
                    matrix, weapon, facing, ground, aim, moving,
                    frame: sol.frame, expectedFrame, hasMeta: !!meta,
                    metaErr: meta ? Math.hypot(sol.muzzleX - (meta.x - SW / 2), sol.muzzleY - meta.y) : 999,
                    rayErr: Math.hypot((sol.tx - sol.x) - Math.cos(sol.angle) * 42, (sol.ty - sol.y) - Math.sin(sol.angle) * 42),
                    originErr: b ? Math.hypot(b.x - sol.x, b.y - sol.y) : 999,
                    angErr: b ? Math.abs(Math.atan2(Math.sin(Math.atan2(b.vy,b.vx) - mainAng), Math.cos(Math.atan2(b.vy,b.vx) - mainAng))) : 999,
                    muzzleFlashFrame: Player.muzzle.frame,
                    bulletCount: bullets.length,
                    sideErr: (matrix && bullets.length >= 3) ? Math.max(
                      Math.abs(Math.atan2(Math.sin(Math.atan2(bullets[1].vy,bullets[1].vx) - (mainBulletAng - 0.1 * facing)), Math.cos(Math.atan2(bullets[1].vy,bullets[1].vx) - (mainBulletAng - 0.1 * facing)))),
                      Math.abs(Math.atan2(Math.sin(Math.atan2(bullets[2].vy,bullets[2].vx) - (mainBulletAng + 0.1 * facing)), Math.cos(Math.atan2(bullets[2].vy,bullets[2].vx) - (mainBulletAng + 0.1 * facing))))
                    ) : 0,
                    spread: (WEAPONS[weapon].spread || 0) * Math.PI / 180,
                  });
                }
              }
            }
          }
        }
      }
      return out;
    }''')
    bad_frame = [r for r in geo if r['frame'] != r['expectedFrame'] or not r['hasMeta'] or r['metaErr'] > 1e-8]
    bad_ray = [r for r in geo if r['rayErr'] > 1e-8]
    bad_origin = [r for r in geo if r['originErr'] > 1e-8]
    bad_angle = [r for r in geo if r['angErr'] > r['spread'] + 1e-8]
    bad_side = [r for r in geo if r['sideErr'] > 1e-8]
    bad_flash = [r for r in geo if r['muzzleFlashFrame'] != r['frame']]
    check('shared frame: sprite, muzzle, flash', not bad_frame, f'{len(geo)} states, bad={len(bad_frame)} ' + json.dumps(bad_frame[:2]))
    check('weapon ray is geometrically consistent', not bad_ray, f'bad={len(bad_ray)}')
    check('bullet starts exactly at muzzle', not bad_origin, f'bad={len(bad_origin)}')
    check('bullet direction follows the barrel', not bad_angle, f'bad={len(bad_angle)} ' + json.dumps(bad_angle[:2]))
    check('Matrix side streams follow barrel', not bad_side, f'bad={len(bad_side)}')
    check('muzzle flash uses visible frame', not bad_flash, f'bad={len(bad_flash)}')

    # Прицельная сетка удалена: никакого отдельного визира/крестика нет.
    no_reticle = page.evaluate('''() => {
      const data = ctx.getImageData(0,0,W,G.viewH).data;
      let cyan = 0, green = 0;
      for (let i=0;i<data.length;i+=4) {
        if (data[i]===143 && data[i+1]===234 && data[i+2]===255) cyan++;
        if (data[i]===125 && data[i+1]===255 && data[i+2]===142) green++;
      }
      return {method:typeof Player.drawAim, cyan, green};
    }''')
    check('no crosshair renderer or marker pixels', no_reticle['method']=='undefined' and no_reticle['cyan']==0, json.dumps(no_reticle))
    page.screenshot(path=str(ARTIFACTS / 'aimfix_01_no_crosshair.png'))

    # Клавиатура: бег, диагональ, прыжок и стрельба вниз.
    page.evaluate('Player.update = window.__origPlayerUpdate; __SX.startNewGame();')
    page.wait_for_timeout(3300)
    def key_case(name, keys, setup=None, wait=220):
        page.evaluate('Input.reset(); bullets.length=0; G.matrix=false; Player.fireCd=0;')
        if setup: page.evaluate(setup)
        else: page.evaluate('Player.x=G.camX+W*0.45; Player.y=176; Player.onGround=true; Player.vy=0;')
        for k in keys: page.keyboard.down(k)
        page.wait_for_timeout(wait)
        r = page.evaluate('''() => {
          const a = Player.aimSolution();
          const b = bullets[0];
          return {facing:Player.facing, aim:Player.aim, frame:Player.frameName(), onGround:Player.onGround,
                  angle:a.angle, crossX:a.tx-a.x, crossY:a.ty-a.y,
                  bulletAngle:b ? Math.atan2(b.vy,b.vx) : null,
                  bulletCount:bullets.length};
        }''')
        for k in reversed(keys): page.keyboard.up(k)
        page.wait_for_timeout(100)
        return r

    r = key_case('run-right-fire', ['ArrowRight','KeyX'])
    check('keyboard run right', r['facing']==1 and r['aim']=='f' and r['bulletCount']>0 and abs(r['bulletAngle'])<1e-8, str(r))
    r = key_case('run-right-up-fire', ['ArrowRight','ArrowUp','KeyX'])
    check('keyboard diagonal right-up', r['facing']==1 and r['aim']=='du' and abs(r['bulletAngle']+math.pi/4)<1e-8, str(r))
    r = key_case('run-left-up-fire', ['ArrowLeft','ArrowUp','KeyX'])
    check('keyboard diagonal left-up', r['facing']==-1 and r['aim']=='du' and abs(abs(r['bulletAngle'])-3*math.pi/4)<1e-8, str(r))
    r = key_case('air-down-fire', ['Space'], wait=100)
    # отдельный прыжок с удержанием вниз/вправо
    page.evaluate('Input.reset(); bullets.length=0; G.matrix=false; Player.fireCd=0; Player.doJump();')
    page.keyboard.down('ArrowRight'); page.keyboard.down('ArrowDown'); page.keyboard.down('KeyX')
    page.wait_for_function('bullets.length > 0', timeout=1500)
    r = page.evaluate('''() => {const a=Player.aimSolution(),b=bullets[0];return {aim:Player.aim,frame:Player.frameName(),ground:Player.onGround,angle:a.angle,ba:b?Math.atan2(b.vy,b.vx):null,n:bullets.length};}''')
    check('keyboard air down-right uses jump-aim sprite', r['aim']=='dd' and r['frame']=='jmp:dd' and not r['ground'] and r['n']>0 and abs(r['ba']-math.pi/4)<1e-8, str(r))
    page.keyboard.up('ArrowRight'); page.keyboard.up('ArrowDown'); page.keyboard.up('KeyX')
    page.evaluate('Input.reset(); bullets.length=0; G.matrix=false; Player.fireCd=0; Player.doJump();')
    page.keyboard.down('ArrowUp'); page.keyboard.down('KeyX')
    page.wait_for_function('bullets.length > 0', timeout=1500)
    r = page.evaluate('''() => {const a=Player.aimSolution(),b=bullets[0];return {aim:Player.aim,frame:Player.frameName(),ground:Player.onGround,angle:a.angle,ba:b?Math.atan2(b.vy,b.vx):null,n:bullets.length};}''')
    check('keyboard air up uses jump-up sprite', r['aim']=='u' and r['frame']=='jmp:u' and not r['ground'] and r['n']>0 and abs(r['ba']+math.pi/2)<1e-8, str(r))
    page.keyboard.up('ArrowUp'); page.keyboard.up('KeyX')
    page.evaluate('Input.reset();')
    page.screenshot(path=str(ARTIFACTS / 'aimfix_02_keyboard_air.png'))

    # Телефон: одна диагональ на D-pad даёт движение + прицел, вторая кнопка — огонь.
    touch = browser.new_page(viewport={'width':844,'height':390}, has_touch=True, is_mobile=True)
    touch_errs = []
    touch.on('pageerror', lambda e: touch_errs.append(str(e)))
    touch.goto(URL); touch.wait_for_timeout(900)
    touch.evaluate('__SX.startNewGame()'); touch.wait_for_timeout(3300)
    touch.evaluate('G.matrix=false; bullets.length=0; Input.reset();')
    def touch_diag(dx, dy, name):
        touch.evaluate('Input.reset(); bullets.length=0;')
        touch.evaluate('''({dx,dy}) => {
          const d = document.getElementById('dpad');
          const r = d.getBoundingClientRect();
          const t = new Touch({identifier:21,target:d,clientX:r.left+r.width*dx,clientY:r.top+r.height*dy});
          d.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[t],targetTouches:[t],changedTouches:[t]}));
        }''', {'dx':dx,'dy':dy})
        touch.evaluate('''() => {
          const b = document.getElementById('bB'); const r=b.getBoundingClientRect();
          const d = document.getElementById('dpad'); const dr=d.getBoundingClientRect();
          const old = new Touch({identifier:21,target:d,clientX:dr.left+dr.width*0.5,clientY:dr.top+dr.height*0.5});
          const f = new Touch({identifier:22,target:b,clientX:r.left+r.width*0.5,clientY:r.top+r.height*0.5});
          b.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[old,f],targetTouches:[],changedTouches:[f]}));
        }''')
        touch.wait_for_timeout(220)
        r = touch.evaluate('''() => {const a=Player.aimSolution(),b=bullets[0];return {held:{...Input.held},facing:Player.facing,aim:Player.aim,frame:Player.frameName(),angle:a.angle,ba:b?Math.atan2(b.vy,b.vx):null,n:bullets.length};}''')
        touch.evaluate('''() => {
          const d=document.getElementById('dpad'), b=document.getElementById('bB');
          const dr=d.getBoundingClientRect(), br=b.getBoundingClientRect();
          const t1=new Touch({identifier:21,target:d,clientX:dr.left+dr.width*0.5,clientY:dr.top+dr.height*0.5});
          const t2=new Touch({identifier:22,target:b,clientX:br.left+br.width*0.5,clientY:br.top+br.height*0.5});
          d.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true,touches:[],targetTouches:[],changedTouches:[t1,t2]}));
        }''')
        return r
    r = touch_diag(0.78, 0.22, 'right-up')
    check('touch diagonal right-up + fire', r['held']['right'] and r['held']['up'] and r['held']['fire'] and r['facing']==1 and r['aim']=='du' and r['n']>0 and abs(r['ba']+math.pi/4)<1e-8, str(r))
    r = touch_diag(0.22, 0.22, 'left-up')
    check('touch diagonal left-up + fire', r['held']['left'] and r['held']['up'] and r['facing']==-1 and r['aim']=='du' and r['n']>0 and abs(abs(r['ba'])-3*math.pi/4)<1e-8, str(r))
    touch.screenshot(path=str(ARTIFACTS / 'aimfix_03_touch_diagonal.png'))
    touch.evaluate('__SX.G.matrix=true; __SX.Player.weapon="L"; __SX.Player.x=__SX.G.camX+160; __SX.Player.y=120; __SX.Player.onGround=false; __SX.Player.aim="du"; __SX.Player.facing=1; __SX.Player.angle=__SX.Player.aimAngle();')
    touch.wait_for_timeout(250)
    touch.screenshot(path=str(ARTIFACTS / 'aimfix_04_matrix.png'))
    check('touch controls produce no JS errors', not touch_errs, json.dumps(touch_errs))
    touch.close()

    check('desktop no JS errors', not errs, json.dumps(errs))
    check('no caught frame errors', page.evaluate('_errCount === 0'), page.evaluate('_lastErr'))
    browser.close()

print('\nGEOMETRY STATES', len(geo))
print('TOTAL FAILURES', len(failures))
if failures:
    print(json.dumps(failures, ensure_ascii=False, indent=2))
    sys.exit(1)

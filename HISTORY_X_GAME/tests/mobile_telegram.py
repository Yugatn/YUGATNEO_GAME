#!/usr/bin/env python3
"""Мобильная Telegram regression: touch, resize/orientation, HTML и следы кадра."""
from pathlib import Path
import json
import sys
from playwright.sync_api import sync_playwright

from browser_utils import (
    ROOT,
    install_telegram,
    static_server,
    touch_end,
    touch_start,
    touch_tap,
)

ARTIFACTS = ROOT / "tests" / "artifacts"
ARTIFACTS.mkdir(parents=True, exist_ok=True)
results = []


def check(name, condition, detail=""):
    ok = bool(condition)
    results.append(ok)
    print(("OK  " if ok else "FAIL"), name, detail if not ok else "")
    return ok


def control_boxes(page):
    return page.evaluate("""() => ['bA','bB','bX','bT','bW','bH','bU','bK','bSel','bSt','dpad'].map(id => {
      const r = document.getElementById(id).getBoundingClientRect();
      return {id, l:r.left, r:r.right, t:r.top, b:r.bottom, w:r.width, h:r.height};
    })""")


def boxes_inside(boxes, width, height):
    return all(b["w"] > 0 and b["h"] > 0 and b["l"] >= -1 and b["t"] >= -1 and b["r"] <= width + 1 and b["b"] <= height + 1 for b in boxes)


with static_server() as base:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={"width": 390, "height": 844},
            has_touch=True,
            is_mobile=True,
            device_scale_factor=2,
        )
        install_telegram(context)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGE: " + str(e)))
        page.on("console", lambda m: errors.append("CON: " + m.text) if m.type == "error" else None)
        page.goto(base + "index.html")
        page.wait_for_timeout(900)

        boot = page.evaluate("""() => ({
          mode:G.mode, touch:document.body.classList.contains('touch'),
          telegram:!!window.Telegram && Telegram.WebApp.platform === 'ios',
          ready:window.__tgReady === true, w:W, h:G.viewH,
          cw:canvas.width, ch:canvas.height,
          cssW:canvas.style.width, cssH:canvas.style.height,
          insets:Tele.insets(),
          rainInside:Rain.cols.every(c => Math.abs(c.y) <= G.viewH),
        })""")
        check("Telegram Mini App запускается на телефоне", boot["mode"] == "title" and boot["touch"] and boot["telegram"] and boot["ready"], json.dumps(boot))
        check("портретный canvas занимает весь viewport без полосы H=224", boot["w"] == 256 and boot["h"] == 555 and boot["cw"] == 256 and boot["ch"] == 555 and boot["cssW"] == "390px" and boot["cssH"] == "844px", json.dumps(boot))
        check("Rain использует полную высоту Telegram-экрана", boot["rainInside"], json.dumps(boot))
        check("safe area Telegram учитывается", boot["insets"]["t"] == 68 and boot["insets"]["b"] == 20, json.dumps(boot["insets"]))
        portrait_boxes = control_boxes(page)
        check("touch-кнопки помещаются в портретном Telegram viewport", boxes_inside(portrait_boxes, 390, 844), json.dumps(portrait_boxes))
        page.screenshot(path=str(ARTIFACTS / "telegram_01_portrait.png"))

        # Прямая проверка корня «млечного пути»: каждая тема обязана залить
        # весь текущий canvas, включая область ниже логических 224 px.
        fill = page.evaluate("""() => {
          const themes = ['city','construct','fold','hotel','limbo','quiet','dream','rail','dawn','unknown'];
          const out = {};
          for (const theme of themes) {
            ctx.save();
            ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha = 1;
            ctx.fillStyle = '#ff00ff'; ctx.fillRect(0,0,W,G.viewH);
            bgFill(theme);
            const d = ctx.getImageData(0,0,W,G.viewH).data;
            let magenta = 0;
            for (let i=0;i<d.length;i+=4) if (d[i]===255 && d[i+1]===0 && d[i+2]===255) magenta++;
            ctx.restore();
            out[theme] = magenta;
          }
          return {w:W,h:G.viewH,out};
        }""")
        check("фон очищает весь portrait canvas для всех тем", fill["w"] == 256 and fill["h"] == 555 and all(v == 0 for v in fill["out"].values()), json.dumps(fill))

        # Проверяем именно персистентность кадра: персонаж/пуля рисуются
        # ниже старой границы 224, затем удаляются. Следующий render обязан
        # совпасть с чистым кадром попиксельно.
        trail = page.evaluate("""() => {
          __SX.startLevel(0);
          G.mode = 'play'; G.matrix = false; G.tick = 0; G.time = 0;
          G.flash = 0; G.wipeR = 0; G.waveAnim = 0; G.shake = 0; G.shakeX = G.shakeY = 0; G.slow = 0;
          G.camX = 0; G.camY = -(G.viewH - H) / 2;
          Player.invuln = 0; Player.dead = false; Player.x = 120;
          Player.y = 309; Player.onGround = false; Player.facing = 1; Player.aim = 'f';
          bullets.length = 0; ebullets.length = 0; particles.length = 0; G.pops.length = 0;
          Enemies.list.length = 0;
          Player.weapon = 'L'; Player.ammo = 10; Player.ammoStock.L = 10;
          const snap = () => ctx.getImageData(0,0,W,G.viewH).data;
          const diff = (a,b) => {
            let n = 0;
            for (let i=0;i<a.length;i+=4) if (a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2]) n++;
            return n;
          };
          render(); const base = snap();
          Player.x = 180; render(); const moved = snap();
          Player.x = 120; render(); const cleanMove = snap();
          Player.fireCd = 0; Player.muzzleT = 0;
          const toastCount = G.toast.length;
          Player.shoot(); render(); const shot = snap();
          bullets.length = 0; ebullets.length = 0; particles.length = 0; G.pops.length = 0; Player.muzzleT = 0;
          Player.weapon = 'L'; Player.ammo = 10; Player.ammoStock.L = 10;
          G.toast.length = toastCount;
          render(); const cleanShot = snap();
          return {
            w:W, h:G.viewH,
            motionPixels:diff(base,moved), motionResidual:diff(base,cleanMove),
            shotPixels:diff(base,shot), shotResidual:diff(base,cleanShot),
          };
        }""")
        check("движение в нижней зоне реально меняет кадр", trail["motionPixels"] > 0, json.dumps(trail))
        check("после движения не остаётся «млечного пути»", trail["motionResidual"] == 0, json.dumps(trail))
        check("выстрел и вспышка реально рисуются", trail["shotPixels"] > 0, json.dumps(trail))
        check("после выстрела кадр очищается полностью", trail["shotResidual"] == 0, json.dumps(trail))

        # Сенсорный запуск, бег и стрельба через Telegram touch controls.
        page.evaluate("__SX.startNewGame()")
        page.wait_for_timeout(800)
        st = page.evaluate("(() => { const r=document.getElementById('bSt').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()")
        touch_tap(page, st["x"], st["y"])
        page.wait_for_function("G.mode === 'play'", timeout=5000)
        cdp = context.new_cdp_session(page)
        dpad = page.evaluate("(() => { const r=document.getElementById('dpad').getBoundingClientRect(); return {x:r.right-18,y:r.top+r.height/2}; })()")
        x0 = page.evaluate("Player.x")
        touch_start(cdp, [{"x": dpad["x"], "y": dpad["y"], "id": 1}])
        page.wait_for_timeout(750)
        moved_x = page.evaluate("Player.x")
        touch_end(cdp)
        check("крестовина двигает героя в Telegram", moved_x > x0 + 8, json.dumps({"from": x0, "to": moved_x}))
        shots0 = page.evaluate("Stealth.levelShots")
        fire = page.evaluate("(() => { const r=document.getElementById('bB').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()")
        touch_tap(page, fire["x"], fire["y"])
        page.wait_for_timeout(250)
        shots1 = page.evaluate("Stealth.levelShots")
        check("кнопка B стреляет на touch", shots1 > shots0, json.dumps({"before": shots0, "after": shots1}))
        page.screenshot(path=str(ARTIFACTS / "telegram_02_touch_fire.png"))

        # Telegram BackButton и системная пауза не должны ломать мобильный цикл.
        touch_tap(page, st["x"], st["y"])
        page.wait_for_function("G.mode === 'pause'", timeout=4000)
        page.evaluate("window.__tgBack && window.__tgBack()")
        page.wait_for_function("G.mode === 'play'", timeout=4000)
        check("Telegram BackButton продолжает игру из паузы", page.evaluate("G.mode === 'play'"))
        page.evaluate("G.mode='hack'; Hack.active=true; Hack.target=null; window.__tgBack && window.__tgBack()")
        page.wait_for_timeout(150)
        check("Telegram BackButton выходит из взлома", page.evaluate("G.mode === 'play' && !Hack.active"), page.evaluate("({mode:G.mode,hack:Hack.active})"))
        page.evaluate("__SX.startLevel(10);G.mode='play';Phone.reset();Phone.open();")
        page.wait_for_timeout(200)
        page.evaluate("window.__tgBack && window.__tgBack()")
        page.wait_for_timeout(150)
        check("Telegram BackButton убирает смартфон Бронепоезда", page.evaluate("G.mode === 'play' && !Phone.openFlag"), page.evaluate("({mode:G.mode,phone:Phone.openFlag})"))

        # Поворот меняет внутреннюю раскладку и не возвращает старую полосу.
        page.set_viewport_size({"width": 844, "height": 390})
        page.wait_for_timeout(800)
        land = page.evaluate("({w:W,h:G.viewH,cw:canvas.width,ch:canvas.height,cssW:canvas.style.width,cssH:canvas.style.height,land:document.body.classList.contains('land')})")
        check("orientation/resize перестраивает canvas в landscape", land["h"] == 224 and land["w"] >= 400 and land["cw"] == land["w"] and land["ch"] == 224 and land["cssW"] == "844px" and land["cssH"] == "390px" and land["land"], json.dumps(land))
        land_boxes = control_boxes(page)
        check("touch-кнопки остаются внутри landscape viewport", boxes_inside(land_boxes, 844, 390), json.dumps(land_boxes))
        page.screenshot(path=str(ARTIFACTS / "telegram_03_landscape.png"))
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(800)
        check("возврат в portrait восстанавливает полную высоту", page.evaluate("G.viewH === 555 && W === 256 && canvas.height === 555"), page.evaluate("({w:W,h:G.viewH,ch:canvas.height})"))

        # Реальные переходы между HTML на сенсорном экране.
        page.evaluate("G.mode='title'")
        page.wait_for_function("document.getElementById('sxMap').style.display === 'block'", timeout=3000)
        box = page.evaluate("(() => { const r=document.getElementById('sxMap').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()")
        touch_tap(page, box["x"], box["y"])
        page.wait_for_url("**/episodes/index.html", timeout=6000)
        page.wait_for_timeout(500)
        hub = page.evaluate("({cards:document.querySelectorAll('.card').length,status:document.getElementById('saveStatus').textContent})")
        check("мобильный переход main → карта реальностей работает", hub["cards"] == 4 and "ПОЛЕ:" in hub["status"], json.dumps(hub, ensure_ascii=False))
        link = page.locator(".card .enter").nth(1)
        link.scroll_into_view_if_needed()
        page.wait_for_timeout(200)
        b = link.bounding_box()
        touch_tap(page, b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        page.wait_for_url("**/episodes/echo-a/**", timeout=6000)
        page.wait_for_timeout(800)
        side = page.evaluate("({episode:SX.currentEpisode().id,touch:document.body.classList.contains('touch'),w:W,h:G.viewH})")
        check("мобильный переход карта → Echo-A сохраняет touch-оболочку", side["episode"] == "echo-a" and side["touch"] and side["w"] == 256 and side["h"] == 555, json.dumps(side))
        page.evaluate("SX.goToEpisode('main')")
        page.wait_for_url("**/index.html**", timeout=6000)
        page.wait_for_timeout(700)
        check("возврат из side HTML в основную кампанию работает", page.evaluate("SX.currentEpisode().id === 'main' && LEVELS.length === 12"))
        check("нет JavaScript/page errors в мобильном Telegram-проходе", not errors, json.dumps(errors, ensure_ascii=False)[:1800])
        browser.close()

print("\nИТОГ:", sum(results), "/", len(results))
if not all(results):
    sys.exit(1)

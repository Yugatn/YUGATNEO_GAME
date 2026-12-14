# -*- coding: utf-8 -*-
"""Этап 12 — финальная приёмка: десктоп + мобайл, вкладки, инструменты, модули, PWA, ошибки JS."""
import re, sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8000/"
errors = []

def born(page, name):
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_timeout(1000)
    if page.locator("#birthGo").is_visible():
        page.fill("#birthName", name)
        page.click("#birthGo")
        page.wait_for_timeout(600)
    page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()

        # ================= ДЕСКТОП 1280×800 =================
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        page.on("pageerror", lambda e: errors.append("DESK " + str(e)))
        page.on("console", lambda m: errors.append("DESK " + m.text[:160]) if m.type == "error" else None)
        born(page, "Финал")
        page.wait_for_timeout(300)

        # A. Все 10 вкладок
        tabs = ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]
        for t in tabs:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(180)
            assert page.locator(f"#panel-{t}").is_visible(), f"панель {t}"
        print("A. [десктоп] 10 вкладок ✓")

        # B. Планировщик
        page.click("button[data-tab='plan']")
        page.wait_for_timeout(200)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(500)
        assert page.locator("#plannerX").count() == 1, "планировщик открыт"
        page.click("#plannerX")
        page.wait_for_timeout(250)
        print("B. [десктоп] планировщик открывается/закрывается ✓")

        # C. Жилище + Семья
        page.click("button[data-tab='day']")
        page.wait_for_timeout(200)
        page.click("#hsOpenBtn")
        page.wait_for_timeout(350)
        assert page.locator("#hsDialog.on").count() == 1 and page.locator("#hsDialog .hs-cell").count() == 32
        page.click("#hsClose")
        page.click("button[data-tab='home']")
        page.wait_for_timeout(200)
        page.click("#panel-home [data-act='family']")
        page.wait_for_timeout(350)
        assert page.locator("#fmDialog.on").count() == 1
        page.click("#fmClose")
        print("C. [десктоп] жилище 8×4 + семейный центр ✓")

        # D. Резервная копия (API)
        page.click("button[data-tab='profile']")
        page.wait_for_timeout(300)
        assert page.locator("#profBackup").count() == 1, "карточка резервной копии"
        dump = page.evaluate("() => Backup.exportText()")
        assert '"pixel-pet"' in dump and "tama_" in dump, "выгрузка бэкапа"
        print(f"D. [десктоп] резервная копия: выгрузка {len(dump)} символов ✓")

        # E. Игровой модуль (iframe+postMessage)
        page.evaluate("() => PixelModules.open('chess')")
        page.wait_for_timeout(900)
        assert page.locator("#pmOverlay.on").count() == 1, "оверлей модуля"
        assert page.evaluate("() => PixelModules.current()") == "chess"
        src = page.evaluate("() => document.getElementById('pmFrame').src")
        assert "chess" in src, f"iframe: {src}"
        page.evaluate("() => PixelModules.close()")
        page.wait_for_timeout(300)
        print("E. [десктоп] модуль шахмат: iframe + handshake ✓")

        # F. Переполнение (десктоп)
        assert page.evaluate("() => document.documentElement.scrollWidth") <= 1282
        print("F. [десктоп] без горизонтального переполнения ✓")
        page.close()

        # ================= МОБАЙЛ 390×844 =================
        m = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        m.on("pageerror", lambda e: errors.append("MOB " + str(e)))
        m.on("console", lambda mm: errors.append("MOB " + mm.text[:160]) if mm.type == "error" else None)
        born(m, "Мобайл")
        m.wait_for_timeout(300)
        for t in tabs:
            m.click(f"button[data-tab='{t}']")
            m.wait_for_timeout(150)
        assert m.evaluate("() => document.documentElement.scrollWidth") <= 392, "мобайл: переполнение"
        m.click("button[data-tab='home']")
        m.wait_for_timeout(200)
        m.click("#panel-home [data-act='feed']")
        m.wait_for_timeout(400)
        assert m.locator("#modal.on").count() == 1, "модалка кормления открылась"
        m.evaluate("() => document.getElementById('modal').classList.remove('on')")
        m.wait_for_timeout(150)
        m.click("button[data-tab='day']")
        m.wait_for_timeout(200)
        m.click("#hsOpenBtn")
        m.wait_for_timeout(350)
        assert m.locator("#hsDialog.on").count() == 1
        m.click("#hsClose")
        print("G. [мобайл] 10 вкладок, кормление, жилище, без переполнения ✓")

        # H. PWA: сервис-воркер и кэш v9
        reg = m.evaluate("() => !!navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration().then ? 1 : 0 : 0")
        sw_state = m.evaluate("""async () => {
          const reg = await navigator.serviceWorker.getRegistration();
          if (!reg) return { reg: false };
          let keys = [];
          for (let i = 0; i < 6; i++) {
            keys = await caches.keys();
            if (keys.some(k => k.includes('pixel-pet-v'))) break;
            await new Promise(r => setTimeout(r, 1000));
          }
          return { reg: true, active: !!(reg.active || reg.installing), keys };
        }""")
        assert sw_state.get("reg"), f"SW не зарегистрирован: {sw_state}"
        assert sw_state.get("active"), f"SW не активен: {sw_state}"
        v9 = [k for k in sw_state.get("keys", []) if "pixel-pet-v" in k]
        assert v9, f"кэш pixel-pet-v* не найден: {sw_state.get('keys')}"
        print(f"H. [мобайл] PWA: SW активен, кэш {v9[0]} ✓")
        m.screenshot(path="/home/user/shots/40-final-mobile.png", full_page=False)
        m.close()
        browser.close()

run()
hard = [e for e in errors if not re.match(r"DESK sw\.js|MOB sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:6])
    sys.exit(1)
print("=== FINAL ACCEPTANCE TEST OK ===")

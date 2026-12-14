# -*- coding: utf-8 -*-
"""Тест модуля «Русские шашки»: обязательное взятие, серии, победа, ИИ, регресс."""
import os, re, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("PP_URL", "http://127.0.0.1:8000/")
SHOTS = os.environ.get("PP_SHOTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots"))
os.makedirs(SHOTS, exist_ok=True)
errors = []

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(900)
        if page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Шашист")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("() => { const p = TamaHooks.getPet(); p.born = Date.now() - 500*3600e3; p.xp = 999999; TamaHooks.save(); TamaHooks.renderAll(); }")
        page.wait_for_timeout(500)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("""() => { window.__results = [];
          window.addEventListener('message', e => { if (e.data && e.data.v === 1 && e.data.type === 'RESULT') window.__results.push(e.data.payload); }); }""")

        # === A. Карточка «Шашки» → модуль ===
        page.click("button[data-tab='skills']")
        page.wait_for_timeout(400)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        card = page.locator("#skillsWrap [data-game='checkers']")
        assert card.count() == 1, "карточка шашек"
        card.click()
        page.wait_for_timeout(1500)
        assert page.locator("#pmOverlay.on").count() == 1
        assert page.locator("#pmOverlay.pm-ready").count() == 1, "handshake READY"
        frame = next(f for f in page.frames if "checkers" in f.url)
        assert frame.locator(".sq").count() == 64, "доска 8×8"
        assert frame.evaluate("() => document.documentElement.scrollWidth") <= 391, "нет переполнения"
        print("A. Карточка → iframe-модуль шашек, доска 8×8, READY ✓")

        # === B. Обязательное взятие (2 игрока) ===
        frame.click("#mode2p")
        page.wait_for_timeout(200)
        # ходы: c3-d4 (18→27), f6-e5 (45→36); далее белые ОБЯЗАНЫ бить d4xf6
        frame.locator(".sq").nth(18).click(); frame.locator(".sq").nth(27).click()
        page.wait_for_timeout(150)
        frame.locator(".sq").nth(45).click(); frame.locator(".sq").nth(36).click()
        page.wait_for_timeout(200)
        st = frame.locator("#status").inner_text()
        assert "бей" in st, f"подсказка про взятие: {st}"
        # попытка тихого хода b2 (у неё есть тихие ходы) — отказ: бить обязан d4
        frame.locator(".sq").nth(9).click()
        page.wait_for_timeout(150)
        st2 = frame.locator("#status").inner_text()
        assert "обязательное взятие" in st2, f"отказ при наличии взятия: {st2}"
        # правильное взятие d4:e5 → f6
        frame.locator(".sq").nth(27).click()
        page.wait_for_timeout(120)
        frame.locator(".sq").nth(45).click()
        page.wait_for_timeout(250)
        hist = frame.evaluate("() => document.getElementById('hist').textContent")
        assert "d4:f6" in hist, f"запись взятия: {hist}"
        print(f"B. Обязательное взятие: отказ тихого хода + бой d4:f6 ✓")

        # === C. Победа + RESULT (отладочный хук: одна шашка против одной) ===
        frame.evaluate("""() => window.__ckDebug.loadPos(['w c3', 'b b2'], 'w')""")
        page.wait_for_timeout(200)
        frame.locator(".sq").nth(18).click()   # c3
        frame.locator(".sq").nth(0).click()    # a1 — взятие b2
        page.wait_for_timeout(400)
        st3 = frame.locator("#status").inner_text()
        assert "Победа" in st3, f"статус победы: {st3}"
        res = page.evaluate("() => window.__results")
        assert res and res[-1]["gameId"] == "checkers" and res[-1]["result"] == "win" and res[-1]["moves"] == 1, f"RESULT: {res}"
        print(f"C. Победа взятием: {st3!r}, RESULT {res[-1]['result']} ✓")

        # === D. Партия против ИИ: ход + ответ ===
        frame.click("#modeAi")
        page.wait_for_timeout(250)
        frame.evaluate("""() => window.__ckDebug.loadPos(['w c3','w b2','w a1','b f6','b g7','b h8'], 'w')""")
        page.wait_for_timeout(150)
        frame.locator(".sq").nth(18).click()
        frame.locator(".sq").nth(27).click()  # c3-d4
        page.wait_for_timeout(2500)
        hist2 = frame.evaluate("() => document.getElementById('hist').textContent")
        rows = frame.evaluate("() => document.getElementById('hist').querySelectorAll('.hrow').length")
        assert rows >= 2 and "d4" in hist2, f"ИИ ответил: {hist2}"
        print(f"D. Ход + ответ ИИ (история: {hist2.strip()[:40]!r}) ✓")

        # === E. Закрытие + регресс ===
        page.click("#pmClose")
        page.wait_for_timeout(300)
        assert page.locator("#pmOverlay.on").count() == 0
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(200)
        page.click("button[data-tab='home']")
        page.wait_for_timeout(200)
        page.click("#panel-home [data-act='feed']")
        page.wait_for_timeout(400)
        print("E. Закрытие + регресс 10 вкладок + кормление ✓")

        # === F. Модуль автономно ===
        errs2 = []
        p2 = browser.new_page(viewport={"width": 390, "height": 844})
        p2.on("pageerror", lambda e: errs2.append(str(e)))
        p2.on("console", lambda m: errs2.append(m.text[:160]) if m.type == "error" else None)
        p2.goto(URL + "modules/games/checkers/index.html", wait_until="domcontentloaded")
        p2.wait_for_timeout(800)
        assert p2.locator(".sq").count() == 64
        p2.evaluate("() => window.__ckDebug.loadPos(['w c3', 'b b2'], 'w')")
        p2.locator(".sq").nth(18).click(); p2.locator(".sq").nth(0).click()
        p2.wait_for_timeout(300)
        assert "Победа" in p2.locator("#status").inner_text(), "автономная победа"
        assert not errs2, f"ошибки автономного режима: {errs2}"
        print("F. Модуль автономно: партия, 0 ошибок ✓")

        page.screenshot(path=os.path.join(SHOTS, "34-checkers.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== CHECKERS TEST OK ===")

# -*- coding: utf-8 -*-
"""Тест модуля «Цветные шарики»: путь BFS, линия 5+, новые шары, game over + RESULT."""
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
            page.fill("#birthName", "Линии")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("() => { const p = TamaHooks.getPet(); p.born = Date.now() - 500*3600e3; p.xp = 999999; TamaHooks.save(); TamaHooks.renderAll(); }")
        page.wait_for_timeout(500)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("""() => { window.__results = [];
          window.addEventListener('message', e => { if (e.data && e.data.v === 1 && e.data.type === 'RESULT') window.__results.push(e.data.payload); }); }""")

        # === A. Карточка → модуль ===
        page.click("button[data-tab='skills']")
        page.wait_for_timeout(400)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        card = page.locator("#skillsWrap [data-game='color-balls']")
        assert card.count() == 1, "карточка цветных шариков"
        card.click()
        page.wait_for_timeout(1500)
        assert page.locator("#pmOverlay.on").count() == 1
        assert page.locator("#pmOverlay.pm-ready").count() == 1, "handshake READY"
        frame = next(f for f in page.frames if "color-balls" in f.url)
        assert frame.locator(".cell").count() == 81, "поле 9×9"
        assert frame.evaluate("() => document.documentElement.scrollWidth") <= 391, "нет переполнения"
        print("A. Карточка → iframe-модуль, поле 9×9, READY ✓")

        # === B. Линия из 5: шарик (8,0) → (0,5) завершает ряд ===
        frame.evaluate("""() => {
          window.__bbDebug.setPerTurn(2);
          window.__bbDebug.loadBoard([[72,0],[1,0],[2,0],[3,0],[4,0]], [1,2]);
        }""")
        page.wait_for_timeout(200)
        frame.locator(".cell").nth(72).click()
        page.wait_for_timeout(150)
        assert frame.locator(".cell.reach").count() > 50, "BFS подсвечивает достижимые клетки"
        frame.locator(".cell").nth(5).click()
        page.wait_for_timeout(300)
        st = frame.locator("#status").inner_text()
        assert "Линия" in st and "+10" in st, f"статус линии: {st}"
        state = frame.evaluate("() => window.__bbDebug.state()")
        assert state["score"] == 10 and state["empties"] == 81, f"счёт и очистка: {state}"
        assert frame.locator(".ball").count() == 0, "все шары линии удалены"
        print(f"B. Линия 5+: {st!r}, счёт 10, поле очищено ✓")

        # === C. Новые шары после тихого хода ===
        frame.evaluate("""() => window.__bbDebug.loadBoard([[40,2]], [1,3])""")
        page.wait_for_timeout(150)
        frame.locator(".cell").nth(40).click()
        frame.locator(".cell").nth(41).click()
        page.wait_for_timeout(250)
        state2 = frame.evaluate("() => window.__bbDebug.state()")
        assert state2["empties"] == 78, f"+2 шара после хода: {state2}"
        assert frame.locator(".ball").count() == 3
        print(f"C. Тихий ход → +2 шара (пустых: {state2['empties']}) ✓")

        # === D. Переполнение поля → game over + RESULT ===
        frame.evaluate("""() => {
          window.__bbDebug.setSize(9);
          const cells = [];
          for (let r = 0; r < 9; r++)
            for (let c = 0; c < 9; c++) {
              const i = r * 9 + c;
              if (i !== 40) cells.push([i, (2 * r + c) % 4]);  // без линий из 5
            }
          window.__bbDebug.loadBoard(cells, [0,1]);
          window.__bbDebug.setPerTurn(2);
        }""")
        page.wait_for_timeout(150)
        frame.locator(".cell").nth(41).click()  # шарик рядом с единственной пустой клеткой 40
        frame.locator(".cell").nth(40).click()
        page.wait_for_timeout(400)
        st3 = frame.locator("#status").inner_text()
        assert "Игра окончена" in st3, f"game over: {st3}"
        res = page.evaluate("() => window.__results")
        assert res and res[-1]["gameId"] == "color-balls" and res[-1]["moves"] == 1, f"RESULT: {res}"
        print(f"D. Game over + RESULT {res[-1]['result']} ✓")

        # === E. Настройки: размер 7×7 ===
        frame.evaluate("() => window.__bbDebug.loadBoard([], [])")
        frame.locator(".chip.sz[data-sz='7']").click()
        page.wait_for_timeout(250)
        assert frame.locator(".cell").count() == 49, "поле 7×7"
        print("E. Настройки: размер 7×7 ✓")

        # === F. Закрытие + регресс ===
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
        print("F. Закрытие + регресс 10 вкладок + кормление ✓")

        # === G. Модуль автономно ===
        errs2 = []
        p2 = browser.new_page(viewport={"width": 390, "height": 844})
        p2.on("pageerror", lambda e: errs2.append(str(e)))
        p2.on("console", lambda m: errs2.append(m.text[:160]) if m.type == "error" else None)
        p2.goto(URL + "modules/games/color-balls/index.html", wait_until="domcontentloaded")
        p2.wait_for_timeout(800)
        assert p2.locator(".cell").count() == 81
        p2.evaluate("() => window.__bbDebug.loadBoard([[72,0],[1,0],[2,0],[3,0],[4,0]], [1,2])")
        p2.locator(".cell").nth(72).click(); p2.locator(".cell").nth(5).click()
        p2.wait_for_timeout(250)
        assert "Линия" in p2.locator("#status").inner_text(), "автономная линия"
        assert not errs2, f"ошибки автономного режима: {errs2}"
        print("G. Модуль автономно: линия, 0 ошибок ✓")

        page.screenshot(path=os.path.join(SHOTS, "35-balls.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== BALLS TEST OK ===")

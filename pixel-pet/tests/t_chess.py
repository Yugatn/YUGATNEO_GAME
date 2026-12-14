# -*- coding: utf-8 -*-
"""Тест модуля «Шахматы»: карточка→iframe, дурацкий мат вдвоём, задачи, ИИ, подсказка."""
import os, re, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("PP_URL", "http://127.0.0.1:8000/")
SHOTS = os.environ.get("PP_SHOTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots"))
os.makedirs(SHOTS, exist_ok=True)
errors = []

FILES = "abcdefgh"
def sq_i(sq):
    f = FILES.index(sq[0]); r = int(sq[1]) - 1
    return (7 - r) * 8 + f  # не перевёрнутая доска

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(900)
        if page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Гроссмейстер")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")

        # взрослим питомца до школьного периода (шахматы открываются в 'school')
        page.evaluate("""() => {
          const p = TamaHooks.getPet();
          p.born = Date.now() - 500 * 3600e3;
          p.xp = 999999;
          TamaHooks.save(); TamaHooks.renderAll();
        }""")
        page.wait_for_timeout(500)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); if (window.Helper) Helper.suggestTour = () => {}; }")
        page.evaluate("""() => { window.__results = [];
          window.addEventListener('message', e => { if (e.data && e.data.v === 1 && e.data.type === 'RESULT') window.__results.push(e.data.payload); }); }""")

        # === A. Карточка «Шахматы» разблокирована и открывает модуль ===
        page.click("button[data-tab='skills']")
        page.wait_for_timeout(400)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        card = page.locator("#skillsWrap [data-game='chess']")
        assert card.count() == 1, "карточка шахмат в сетке"
        card.click()
        page.wait_for_timeout(1500)
        assert page.locator("#pmOverlay.on").count() == 1, "оверлей открыт"
        assert page.locator("#pmOverlay.pm-ready").count() == 1, "handshake READY"
        frame = next(f for f in page.frames if "chess" in f.url and "index.html" in f.url)
        assert frame.locator(".sq").count() == 64, "доска 8×8"
        assert frame.evaluate("() => document.documentElement.scrollWidth") <= 391, "нет переполнения"
        print("A. Карточка → iframe-модуль шахмат, доска 8×8, READY ✓")

        # === B. Дурацкий мат вдвоём (детерминированно) ===
        frame.click("#mode2p")
        page.wait_for_timeout(200)
        for mv in ["f2f3", "e7e5", "g2g4", "d8h4"]:
            frame.locator(".sq").nth(sq_i(mv[:2])).click()
            page.wait_for_timeout(120)
            frame.locator(".sq").nth(sq_i(mv[2:])).click()
            page.wait_for_timeout(200)
        st = frame.locator("#status").inner_text()
        assert "Мат" in st and "чёрных" in st.lower(), f"статус мата: {st}"
        page.wait_for_timeout(300)
        res = page.evaluate("() => window.__results")
        assert res and res[-1]["result"] == "win" and res[-1]["moves"] == 4, f"RESULT: {res}"
        hist = frame.locator("#hist .hrow").count()
        assert hist >= 2, f"история ходов: {hist}"
        print(f"B. Дурацкий мат: {st!r}, RESULT moves=4 ✓")

        # === C. Задача №1: мат в 1 (Ra8#) ===
        frame.click("#modePuz")
        page.wait_for_timeout(250)
        frame.locator(".sq").nth(sq_i("a1")).click()
        page.wait_for_timeout(120)
        frame.locator(".sq").nth(sq_i("a8")).click()
        page.wait_for_timeout(300)
        st2 = frame.locator("#status").inner_text()
        assert "Верно" in st2, f"статус задачи: {st2}"
        res2 = page.evaluate("() => window.__results")
        assert res2[-1]["mode"] == "puzzle" and res2[-1]["result"] == "win", f"RESULT задачи: {res2[-1]}"
        print(f"C. Задача Ra8#: {st2!r} ✓")

        # неверный ход в задаче → откат
        frame.click("#btnNextPuz")
        page.wait_for_timeout(250)
        frame.locator(".sq").nth(sq_i("a1")).click()
        frame.locator(".sq").nth(sq_i("a3")).click()  # заведомо не мат
        page.wait_for_timeout(800)
        assert "Не туда" in frame.locator("#status").inner_text(), "реакция на неверный ход"
        print("C2. Неверный ход в задаче → откат + подсказка ✓")

        # === D. Партия против ИИ: e4, ответ ИИ, отмена хода, подсказка ===
        frame.click("#modeAi")
        frame.locator(".chip.lvl[data-lvl='1']").click()
        page.wait_for_timeout(200)
        frame.locator(".sq").nth(sq_i("e2")).click()
        frame.locator(".sq").nth(sq_i("e4")).click()
        page.wait_for_timeout(2500)  # воркер отвечает
        rows = frame.evaluate("() => document.getElementById('hist').querySelectorAll('.hrow').length")
        txt = frame.evaluate("() => document.getElementById('hist').textContent")
        assert "e4" in txt, f"история после e4: {txt}"
        assert rows >= 1 and "Соперник думает" not in frame.locator("#status").inner_text(), "ИИ ответил"
        print(f"D. Ход e4 + ответ ИИ (история: {txt.strip()[:40]!r}) ✓")

        frame.click("#btnUndo")
        page.wait_for_timeout(300)
        txt2 = frame.evaluate("() => document.getElementById('hist').textContent")
        assert "e4" not in txt2, f"отмена хода: {txt2}"
        print("D2. Отмена хода (откат на 2 полухода) ✓")

        frame.click("#btnHint")
        page.wait_for_timeout(2500)
        assert frame.locator(".sq.sel").count() == 1, "подсказка подсвечивает клетку"
        print("D3. Подсказка от ИИ ✓")

        # === E. Закрытие и регресс ===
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
        p2.goto(URL + "modules/games/chess/index.html", wait_until="domcontentloaded")
        p2.wait_for_timeout(800)
        assert p2.locator(".sq").count() == 64, "автономный режим: доска"
        p2.click("#mode2p")
        for mv in ["f2f3", "e7e5", "g2g4", "d8h4"]:
            p2.locator(".sq").nth(sq_i(mv[:2])).click(); p2.wait_for_timeout(80)
            p2.locator(".sq").nth(sq_i(mv[2:])).click(); p2.wait_for_timeout(120)
        assert "Мат" in p2.locator("#status").inner_text(), "автономный дурацкий мат"
        assert not errs2, f"ошибки автономного режима: {errs2}"
        print("F. Модуль автономно: партия, 0 ошибок ✓")

        page.screenshot(path=os.path.join(SHOTS, "33-chess.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== CHESS TEST OK ===")

# -*- coding: utf-8 -*-
"""Тест Модульной системы: ядро (анти-фарм) + модуль «Крестики-нолики» + регресс."""
import os, re, time, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("PP_URL", "http://127.0.0.1:8000/")
SHOTS = os.environ.get("PP_SHOTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots"))
os.makedirs(SHOTS, exist_ok=True)
MOD_URL = URL + "modules/games/tic-tac-toe/index.html"
errors, results = [], []

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        # свежий профиль
        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(1000)
        if page.locator("#birthGo").count() > 0 and page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Модуль")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.wait_for_timeout(300)

        # === A. ЯДРО: анти-фарм reportSession ===
        page.evaluate("() => { window.__coinLog = []; const h = TamaHooks; const orig = h.addCoins; h.addCoins = (c) => { window.__coinLog.push(c); orig(c); }; }")
        coef_log = page.evaluate("""() => {
          const out = [];
          for (let i = 0; i < 7; i++) {
            const r = PixelCore.reportSession({ gameId: 'tic-tac-toe', mode: 'ai', difficulty: 3,
              result: 'win', moves: 9, mistakes: 0, durationSec: 40, score: 130 });
            out.push(r.coef);
          }
          return out;
        }""")
        assert coef_log == [1, 1, 1, 0.5, 0.5, 0.5, 0.25], f"коэффициенты анти-фарма {coef_log}"
        short = page.evaluate("() => PixelCore.reportSession({ gameId: 'tic-tac-toe', mode: 'ai', difficulty: 3, result: 'win', moves: 0, durationSec: 5 }).reason")
        assert short == 'too_short', f"анти-фарм коротких сессий: {short}"
        print("A. Ядро: анти-фарм коэффициенты [1,1,1,.5,.5,.5,.25], too_short ✓")

        # === B. Открытие модуля из сетки игр ===
        page.evaluate("""() => { window.__results = [];
          window.addEventListener('message', e => { if (e.data && e.data.v === 1 && e.data.type === 'RESULT') window.__results.push(e.data.payload); }); }""")
        page.click("button[data-tab='skills']")
        page.wait_for_timeout(400)
        assert page.locator("#skillsWrap [data-game='ttt']").count() == 1, "карточка ttt в сетке игр"
        page.click("#skillsWrap [data-game='ttt']")
        page.wait_for_timeout(1200)
        assert page.locator("#pmOverlay.on").count() == 1, "оверлей модуля открыт"
        assert page.locator("#pmOverlay.pm-ready").count() == 1, "handshake READY"
        print("B. Карточка в сетке игр → iframe-модуль, handshake READY ✓")

        frame = next(f for f in page.frames if "tic-tac-toe" in f.url)
        assert frame.locator(".cell").count() == 9, "поле 3×3"
        ov = frame.evaluate("() => document.documentElement.scrollWidth")
        assert ov <= 391, f"горизонтальное переполнение модуля: {ov}"

        # === C. Партия вдвоём: победа ✕ по верхней линии ===
        frame.click("#mode2p")
        for i in (0, 3, 1, 4, 2):
            frame.locator(".cell").nth(i).click()
            page.wait_for_timeout(120)
        st = frame.locator("#status").inner_text()
        assert "Победил" in st, f"статус победы: {st}"
        assert frame.locator(".cell.win").count() == 3, "подсветка победной линии"
        page.wait_for_timeout(300)
        res = page.evaluate("() => window.__results")
        assert len(res) >= 1 and res[-1]["result"] == "win" and res[-1]["moves"] == 5, f"RESULT: {res}"
        print(f"C. Партия вдвоём: победа ✕, линия подсвечена, RESULT {res[-1]} ✓")

        # статистика и сохранение через SAVE-протокол
        sg = frame.locator("#sWins").inner_text()
        assert sg == "1", f"счётчик побед: {sg}"
        page.wait_for_timeout(300)
        saved = page.evaluate("() => localStorage.getItem('tama_mod_tic-tac-toe_stats')")
        assert saved and '"wins":1' in saved, f"SAVE-протокол: {saved}"
        print("C2. Статистика и SAVE-протокол (localStorage tama_mod_tic-tac-toe_stats) ✓")

        # === D. Партия против ИИ (уровень 1) до конца ===
        frame.click("#modeAi")
        frame.locator(".chip.lvl[data-lvl='1']").click()
        frame.click("#firstMe")
        page.wait_for_timeout(200)
        for _ in range(9):
            over = frame.evaluate("() => !!document.querySelector('.status.win, .status.lose') || /Ничья/.test(document.getElementById('status').textContent)")
            if over:
                break
            # кликаем первую свободную клетку
            for i in range(9):
                txt = frame.locator(".cell").nth(i).inner_text()
                if txt.strip() == "":
                    frame.locator(".cell").nth(i).click()
                    break
            page.wait_for_timeout(850)
        res2 = page.evaluate("() => window.__results")
        assert len(res2) >= 2 and res2[-1]["mode"] == "ai", f"RESULT vs ИИ: {res2}"
        st2 = frame.locator("#status").inner_text()
        print(f"D. Партия vs ИИ (уровень 1): {st2!r}, RESULT {res2[-1]} ✓")

        # подсказка
        frame.click("#btnNew")
        page.wait_for_timeout(200)
        frame.click("#btnHint")
        assert frame.locator(".cell.hint").count() == 1, "подсказка подсвечивает клетку"
        print("D2. Подсказка (обучение) ✓")

        # закрытие модуля
        page.click("#pmClose")
        page.wait_for_timeout(300)
        assert page.locator("#pmOverlay.on").count() == 0, "оверлей закрыт"
        print("E. Закрытие модуля ✓")

        # === F. Регресс главного экрана (реальные вкладки) ===
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(250)
        page.click("button[data-tab='home']")
        page.wait_for_timeout(250)
        page.click("#panel-home [data-act='feed']")
        page.wait_for_timeout(400)
        print("F. Регресс: 10 вкладок + кормление ✓")

        # === G. Модуль автономно (без ядра) ===
        page2_errors = []
        page2 = browser.new_page(viewport={"width": 390, "height": 844})
        page2.on("pageerror", lambda e: page2_errors.append(str(e)))
        page2.on("console", lambda m: page2_errors.append(m.text[:160]) if m.type == "error" else None)
        page2.goto(MOD_URL, wait_until="domcontentloaded")
        page2.wait_for_timeout(700)
        assert page2.locator(".cell").count() == 9, "автономный режим: поле есть"
        page2.click("#mode2p")
        for i in (0, 3, 1, 4, 2):
            page2.locator(".cell").nth(i).click()
            page2.wait_for_timeout(80)
        assert "Победил" in page2.locator("#status").inner_text(), "автономная партия"
        assert not page2_errors, f"ошибки автономного режима: {page2_errors}"
        print("G. Модуль автономно (file-режим): партия без ядра, 0 ошибок ✓")

        page.screenshot(path=os.path.join(SHOTS, "30-module-ttt.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== MODULE TEST OK ===")

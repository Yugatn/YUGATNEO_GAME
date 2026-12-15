# -*- coding: utf-8 -*-
"""Тест режима сна: без меню выбора игр, случайный запуск мечты, завершение сна."""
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
        page.wait_for_timeout(1000)
        if page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Соня")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.wait_for_timeout(200)

        def close_game_overlay():
            # сон мог заснуть Тетрисом: игра (z-85) перекрывает кнопки сна (z-70) — закрываем игру
            page.evaluate("""() => {
              try { if (window.TetrisGame && TetrisGame.isRunning && TetrisGame.isRunning()) TetrisGame.close(); } catch(e) {}
              const g = document.getElementById('gameOverlay'); if (g) g.classList.remove('on');
            }""")
            page.wait_for_timeout(150)

        # === A. Вход в сон: БЕЗ меню, случайная игра ===
        page.evaluate("() => { SleepRitual.play({}); SleepRitual.skip(); }")
        page.wait_for_timeout(400)
        assert page.locator("#sleepOverlay.on").count() == 1, "оверлей сна открыт"
        assert page.locator("#daBody .da-menu").count() == 0, "меню выбора игр НЕ показывается"
        assert page.locator("#daBody .da-splash").count() == 1, "заставка случайной мечты"
        name1 = page.locator("#daBody .da-sub b").inner_text()
        assert name1, "имя случайной игры показано"
        page.wait_for_timeout(900)
        assert page.locator("#daBody .da-splash").count() == 0, "заставка сменилась игрой"
        is_runner = page.locator("#drCanvas").is_visible()
        if not is_runner:
            assert page.locator("#daBody .da-top").count() >= 1, "игровой экран"
            gtitle = page.locator("#daBody .da-gtitle").first.inner_text()
        else:
            gtitle = "Забег"
        print(f"A. Без меню ✓ — снится «{name1}» → игра «{gtitle}» ✓")

        # === B. «🎲 Другая мечта» → другая случайная игра (не повторяется) ===
        close_game_overlay()
        if is_runner:
            page.click("#drClose")
        else:
            page.click("#daBack")
        page.wait_for_timeout(350)
        assert page.locator("#daBody .da-menu").count() == 0, "снова без меню"
        assert page.locator("#daBody .da-splash").count() == 1, "заставка следующей мечты"
        name2 = page.locator("#daBody .da-sub b").inner_text()
        assert name2 != name1, f"мечта не повторяется подряд: {name1} → {name2}"
        print(f"B. Следующая мечта «{name2}» ≠ «{name1}» ✓")

        # === C. Случайность: 12 запусков → разные игры ===
        names = page.evaluate("""() => {
          const out = [];
          for (let i = 0; i < 12; i++) {
            DreamArcade.open();
            const t = document.querySelector('#daBody .da-sub b');
            out.push(t ? t.textContent : '?');
          }
          return out;
        }""")
        distinct = len(set(names))
        assert distinct >= 3, f"случайный выбор разнообразен: {distinct} из 12 — {set(names)}"
        print(f"C. Случайность: {distinct} разных игр из 12 запусков ✓")

        # === D. Завершение сна из игры (😴 в игровом экране) ===
        close_game_overlay()
        page.evaluate("() => DreamArcade.start('math')")
        page.wait_for_timeout(300)
        assert page.locator("#daEndSleep").count() >= 1, "кнопка завершения сна в игре"
        page.click("#daBody #daEndSleep")
        page.wait_for_timeout(400)
        assert page.locator("#sleepOverlay.on").count() == 0, "сон завершён"
        print("D. Завершение сна из игры (😴) ✓")

        # === D2. «😴» доступен ПОВЕРХ игры (Тетрис перекрывает сон z-85 > z-70) ===
        page.evaluate("() => { SleepRitual.play({}); SleepRitual.skip(); }")
        page.wait_for_timeout(350)
        page.evaluate("() => DreamArcade.start('tetris')")
        page.wait_for_timeout(400)
        assert page.locator("#gameOverlay.on").count() == 1, "игровой оверлей открыт"
        assert page.locator("#daEndFloat").count() == 1, "«😴 завершить сон» поверх игры"
        page.click("#daEndFloat")
        page.wait_for_timeout(400)
        assert page.locator("#sleepOverlay.on").count() == 0, "сон завершён из-под игры"
        assert page.locator("#daEndFloat").count() == 0, "плавающая кнопка убрана"
        print("D2. «😴» поверх игры (Тетрис) завершает сон ✓")

        # === E. Завершение сна с заставки ===
        # заставка живёт ~650 мс (дальше игра): кликаем после анимации, но до автозапуска
        page.evaluate("() => { SleepRitual.play({}); SleepRitual.skip(); }")
        page.wait_for_timeout(350)
        page.click("#daExit", timeout=3500, force=True)
        page.wait_for_timeout(400)
        assert page.locator("#sleepOverlay.on").count() == 0, "сон завершён с заставки"
        print("E. Завершение сна с заставки ✓")

        # === F. Регресс: вкладки + кормление + переполнение ===
        assert page.evaluate("() => document.documentElement.scrollWidth") <= 392
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(180)
        page.click("button[data-tab='home']")
        page.wait_for_timeout(200)
        page.click("#panel-home [data-act='feed']")
        page.wait_for_timeout(400)
        page.evaluate("() => document.getElementById('modal').classList.remove('on')")
        print("F. Регресс: 10 вкладок + кормление ✓")

        page.screenshot(path=os.path.join(SHOTS, "41-sleep.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== SLEEP DREAM TEST OK ===")

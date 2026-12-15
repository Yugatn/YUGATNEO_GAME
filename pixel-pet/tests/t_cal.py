# -*- coding: utf-8 -*-
"""Тест Google-сетки календаря: миграция v1, создание, drag, resize, повторы, статусы."""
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
            page.fill("#birthName", "Планировщик")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")

        # === A. Планировщик → «📅 Сетка»: пустое расписание (как календарь), затем миграция шаблона ===
        page.evaluate("() => Planner.open()")
        page.wait_for_timeout(600)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(500)
        assert page.locator("#plannerBody .cg-col").count() == 7, "7 колонок недели"
        evs0 = page.locator("#plannerBody .cg-ev").count()
        assert evs0 == 0, f"расписание пустое изначально (без автозасева): {evs0}"
        page.evaluate("() => Planner.seed(2)")   # шаблон — только по явному запросу
        page.evaluate("() => Planner.render()")
        page.wait_for_timeout(500)
        evs = page.locator("#plannerBody .cg-ev").count()
        assert evs >= 10, f"миграция шаблона v1 → события: {evs}"
        assert page.locator("#plannerBody .cg-hours .cg-hour").count() == 18, "шкала 6:00–24:00"
        print(f"A. Сетка: пусто изначально; 7 колонок, 18 часов, миграция {evs} событий ✓")

        # === B. Создание кликом по интервалу 14:00 + запись в v1 ===
        col0 = page.locator("#plannerBody .cg-col").first
        col0.click(position={"x": 20, "y": 362})   # ~14:00
        page.wait_for_timeout(300)
        assert page.locator("#cgDialog.on").count() == 1, "диалог события открылся"
        page.fill("#evTitle", "Тестовая встреча")
        page.select_option("#evCategory", "walk")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(400)
        assert page.locator("#plannerBody .cg-ev", has_text="Тестовая встреча").count() == 1, "карточка создана"
        v1 = page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.title === 'Тестовая встреча');
          const plan = Planner.state.plan[ev.date] || { items: {} };
          return { startMin: ev.startMin, slot: plan.items[Math.floor(ev.startMin / 60)] };
        }""")
        assert v1["startMin"] == 840, f"начало 14:00: {v1}"
        assert v1["slot"] and v1["slot"]["kind"] == "walk", f"запись в слот v1: {v1}"
        print(f"B. Создание: 14:00–15:00, слот v1 = walk ✓")

        # === C. Перетаскивание вверх на час ===
        card = page.locator("#plannerBody .cg-ev", has_text="Тестовая встреча")
        box = card.bounding_box()
        cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        page.mouse.move(cx, cy)
        page.mouse.down()
        page.mouse.move(cx, cy - 44, steps=5)
        page.mouse.up()
        page.wait_for_timeout(400)
        t = page.evaluate("() => CalendarGrid.state.events.find(e => e.title === 'Тестовая встреча').startMin")
        assert t == 780, f"перетаскивание: startMin {t} (ожидалось 780 = 13:00)"
        print("C. Drag: событие 14:00 → 13:00 ✓")

        # === D. Растяжение за нижний край (+1 час) ===
        card = page.locator("#plannerBody .cg-ev", has_text="Тестовая встреча")
        box = card.bounding_box()
        cx, cy2 = box["x"] + box["width"] / 2, box["y"] + box["height"] - 3
        page.mouse.move(cx, cy2)
        page.mouse.down()
        page.mouse.move(cx, cy2 + 44, steps=5)
        page.mouse.up()
        page.wait_for_timeout(400)
        t2 = page.evaluate("() => { const e = CalendarGrid.state.events.find(x => x.title === 'Тестовая встреча'); return [e.startMin, e.endMin]; }")
        assert t2 == [780, 900], f"ресайз: {t2} (ожидалось [780, 900])"
        print("D. Resize: 13:00–15:00 ✓")

        # === E. Статус «выполнено» + карточка приглушена ===
        page.locator("#plannerBody .cg-ev", has_text="Тестовая встреча").click()
        page.wait_for_timeout(300)
        page.select_option("#evStatus", "done")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(400)
        assert page.locator("#plannerBody .cg-ev.st-done", has_text="Тестовая встреча").count() == 1, "карточка выполнена"
        saved = page.evaluate("() => localStorage.getItem('tama_planner_v2')")
        assert '"status":"done"' in saved, "статус сохранён"
        print("E. Статус done + сохранение ✓")

        # === F. Повторение ежедневно → карточка в нескольких колонках ===
        page.locator("#plannerBody .cg-ev", has_text="Тестовая встреча").first.click()
        page.wait_for_timeout(300)
        page.select_option("#evRepeat", "daily")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(400)
        n = page.locator("#plannerBody .cg-ev", has_text="Тестовая встреча").count()
        assert n >= 2, f"повтор ежедневно виден в {n} колонках"
        print(f"F. Повтор daily: карточка в {n} колонках ✓")

        # === G. Вид «День» и «3 дня», индикатор «сейчас», переполнение ===
        page.click("#plannerBody [data-gview='day']")
        page.wait_for_timeout(300)
        assert page.locator("#plannerBody .cg-col").count() == 1, "вид День"
        page.click("#plannerBody [data-gview='d3']")
        page.wait_for_timeout(300)
        assert page.locator("#plannerBody .cg-col").count() == 3, "вид 3 дня"
        assert page.evaluate("() => document.documentElement.scrollWidth") <= 392, "нет переполнения страницы"
        print("G. Виды День/3 дня, без переполнения ✓")

        # === H. Закрытие планировщика + регресс ===
        page.click("#plannerX")
        page.wait_for_timeout(300)
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(200)
        page.click("button[data-tab='home']")
        page.wait_for_timeout(200)
        page.click("#panel-home [data-act='feed']")
        page.wait_for_timeout(400)
        print("H. Регресс: 10 вкладок + кормление ✓")

        page.screenshot(path=os.path.join(SHOTS, "36-calendar-grid.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== CALENDAR GRID TEST OK ===")

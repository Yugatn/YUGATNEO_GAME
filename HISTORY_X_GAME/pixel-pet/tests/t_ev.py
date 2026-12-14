# -*- coding: utf-8 -*-
"""Тест Этапа 4: создание событий — 4 типа, каталог действий, параметры, длительность."""
import re, sys, datetime
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8000/"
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
            page.fill("#birthName", "Планировщик")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")

        # каталог действий загружен
        nacts = page.evaluate("() => PlannerActions.ACTS.length")
        ncats = page.evaluate("() => PlannerActions.CATS.length")
        assert nacts >= 30 and ncats == 9, f"каталог: {nacts} действий, {ncats} категорий"

        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)

        today = datetime.date.today()
        tomorrow = today + datetime.timedelta(days=1)
        week = today + datetime.timedelta(days=7)
        iso = lambda d: d.strftime("%Y-%m-%d")

        # === A. Задача на сегодня: действие «Прогулка», параметр, длительность 45 ===
        # клик по СВОБОДНОМУ слоту (11:00) — шаблон дня уже занял остальные
        col0 = page.locator("#plannerBody .cg-col").first
        col0.click(position={"x": 55, "y": 240})
        page.wait_for_timeout(350)
        assert page.locator("#cgDialog.on").count() == 1
        page.select_option("#evType", "task")
        page.select_option("#evAction", "walk")
        page.wait_for_timeout(250)
        assert page.input_value("#evTitle") == "Прогулка", "название подставлено из каталога"
        assert page.input_value("#evDurMin") == "30", "длительность по умолчанию 30"
        assert page.input_value("#evCategory") == "walk", "категория синхронизирована"
        assert page.locator("#evParams [data-pid='goal']").count() == 1, "параметр «цель» показан"
        page.fill("#evTitle", "Утренняя прогулка")
        page.fill("#evParams [data-pid='goal']", "к парку")
        page.click("#cgDialog [data-dur='45']")
        page.wait_for_timeout(150)
        start = page.input_value("#evStart")
        end = page.input_value("#evEnd")
        sh, sm = map(int, start.split(":"))
        eh, em = map(int, end.split(":"))
        assert (eh * 60 + em) - (sh * 60 + sm) == 45, f"длительность 45: {start}–{end}"
        page.click("#evSave")
        page.wait_for_timeout(350)
        assert page.locator("#plannerBody .cg-ev", has_text="Утренняя прогулка").count() == 1, "карточка задачи"
        print("A. Задача «сегодня»: действие, параметр, длительность 45 ✓")

        # === B. Задача на завтра и через неделю (дата) ===
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Завтрашнее дело")
        page.fill("#evDate", iso(tomorrow))
        page.click("#evSave")
        page.wait_for_timeout(300)
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Дело через неделю")
        page.fill("#evDate", iso(week))
        page.click("#evSave")
        page.wait_for_timeout(300)
        dates = page.evaluate("""() => {
          const out = {};
          CalendarGrid.state.events.forEach(e => { out[e.title] = e.date; });
          return out;
        }""")
        assert dates.get("Завтрашнее дело") == f"{tomorrow.year}-{tomorrow.month}-{tomorrow.day}", f"завтра: {dates}"
        assert dates.get("Дело через неделю") == f"{week.year}-{week.month}-{week.day}", f"неделя: {dates}"
        print("B. Задачи на завтра и через неделю ✓")

        # === C. Произвольное время + своя длительность ===
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Своё время")
        page.fill("#evStart", "14:25")
        page.fill("#evDurMin", "15")
        page.dispatch_event("#evDurMin", "input")
        page.wait_for_timeout(150)
        page.click("#evSave")
        page.wait_for_timeout(300)
        ev = page.evaluate("() => CalendarGrid.state.events.find(e => e.title === 'Своё время')")
        assert ev["startMin"] == 865 and ev["durationMin"] == 15, f"14:25 + 15 мин: {ev['startMin']}, {ev['durationMin']}"
        print("C. Произвольное время 14:25, длительность 15 ✓")

        # === D. Заметка без времени — не на сетке, в заметках ===
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.select_option("#evType", "note")
        page.fill("#evTitle", "Проверить энергию")
        page.click("#evSave")
        page.wait_for_timeout(300)
        assert page.locator("#plannerBody .cg-ev", has_text="Проверить энергию").count() == 0, "заметка не на сетке"
        page.click("[data-ptab='notes']")
        page.wait_for_timeout(250)
        assert page.locator("#plannerBody .pnote-row", has_text="Проверить энергию").count() == 1, "заметка в списке"
        print("D. Заметка без времени ✓")

        # === E. Напоминание ===
        page.click("[data-ptab='cal']")
        page.wait_for_timeout(250)
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.select_option("#evType", "reminder")
        page.fill("#evTitle", "Пора кормить")
        page.fill("#evStart", "18:00")
        page.click("#evSave")
        page.wait_for_timeout(300)
        ev = page.evaluate("() => CalendarGrid.state.events.find(e => e.title === 'Пора кормить')")
        assert ev["type"] == "reminder", f"тип напоминания: {ev['type']}"
        page.click("[data-ptab='tasks']")
        page.wait_for_timeout(250)
        assert page.locator("#plannerBody .ptask-row", has_text="Пора кормить").count() == 1, "напоминание в списке задач"
        print("E. Напоминание создано и видно в задачах ✓")

        # === F. «▶ Выполнить»: каталог вызывает существующий обработчик ===
        page.click("[data-ptab='cal']")
        page.wait_for_timeout(250)
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.select_option("#evType", "task")
        page.select_option("#evAction", "pet")
        page.wait_for_timeout(250)
        assert page.locator("#evRun").is_visible(), "кнопка «Выполнить»"
        page.evaluate("""() => {
          window.__actRuns = [];
          const orig = PlannerActions.run;
          PlannerActions.run = (id, p) => { window.__actRuns.push(id); return orig(id, p); };
        }""")
        page.click("#evRun")
        page.wait_for_timeout(350)
        runs = page.evaluate("() => window.__actRuns")
        assert runs == ["pet"], f"обработчик вызван: {runs}"
        assert page.locator("#cgDialog.on").count() == 0, "диалог закрылся после запуска"
        print("F. «▶ Выполнить» → обработчик действия вызван ✓")

        # === G. Предмет: «Посмотреть фильм» без телевизора — отказ, задача остаётся ===
        miss = page.evaluate("() => PlannerActions.missingRequires('film').map(m => m.item)")
        assert miss == ["tv"], f"требование «телевизор»: {miss}"
        page.click("#pAdd")
        page.wait_for_timeout(300)
        page.select_option("#evAction", "film")
        page.wait_for_timeout(250)
        page.click("#evRun")
        page.wait_for_timeout(300)
        assert page.locator("#cgDialog.on").count() == 1, "диалог остался — действие не запущено"
        page.click("#evClose")
        page.wait_for_timeout(200)
        print("G. Действие без предмета блокируется (ТЗ §7.2) ✓")

        # === H. Сохранение после перезагрузки (§23-19/20) ===
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(1200)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        ev = page.evaluate("() => CalendarGrid.state.events.find(e => e.title === 'Утренняя прогулка')")
        assert ev and ev["type"] == "task" and ev["actionId"] == "walk", f"миграция/сохранность: {ev and ev['actionId']}"
        assert ev["params"]["goal"] == "к парку" and ev["durationMin"] == 45, f"параметры и длительность: {ev['params']}, {ev['durationMin']}"
        print("H. Всё сохраняется после перезагрузки (тип/действие/параметры/длительность) ✓")

        page.screenshot(path="/home/user/shots/43-event-editor.png", full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== EVENT EDITOR (Этап 4) TEST OK ===")

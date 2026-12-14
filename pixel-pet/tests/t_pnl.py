# -*- coding: utf-8 -*-
"""Тест Этапа 3: оболочка панели-планировщика — вкладки, док-режим, задачи/заметки/статистика."""
import os, re, sys
from playwright.sync_api import sync_playwright

URL = os.environ.get("PP_URL", "http://127.0.0.1:8000/")
SHOTS = os.environ.get("PP_SHOTS", os.path.join(os.path.dirname(os.path.abspath(__file__)), "shots"))
os.makedirs(SHOTS, exist_ok=True)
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

        # ===== мобильный: вкладки и списки =====
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MOB " + str(e)))
        page.on("console", lambda m: errors.append("MOB " + m.text[:160]) if m.type == "error" else None)
        born(page, "Панель")
        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(400)

        # A. Вкладки панели
        assert page.locator("#plannerBody .ptabs").count() == 1, "строка вкладок"
        assert page.locator("#plannerBody .ptab").count() == 4, "4 вкладки"
        assert page.locator("#pAdd").count() == 1, "кнопка +"
        print("A. Панель: 4 вкладки + кнопка «＋» ✓")

        # B. Заметки: добавить → строка → удалить
        page.click("[data-ptab='notes']")
        page.wait_for_timeout(250)
        page.fill("#pnTitle", "Купить корм")
        page.click("#pnAdd")
        page.wait_for_timeout(300)
        assert page.locator("#plannerBody .pnote-row").count() == 1, "заметка создана"
        assert "Купить корм" in page.locator("#plannerBody").inner_text()
        page.click("[data-note-del]")
        page.wait_for_timeout(250)
        assert page.locator("#plannerBody .pnote-row").count() == 0, "заметка удалена"
        print("B. Заметки: создание и удаление ✓")

        # C. «＋» → редактор события → задача в списке
        page.click("#pAdd")
        page.wait_for_timeout(350)
        assert page.locator("#cgDialog.on").count() == 1, "редактор события"
        page.fill("#evTitle", "Тест-панель")
        page.click("#evSave")
        page.wait_for_timeout(350)
        page.click("[data-ptab='tasks']")
        page.wait_for_timeout(250)
        assert page.locator("#plannerBody .ptask-row", has_text="Тест-панель").count() == 1, "задача в списке"
        print("C. «＋» → событие → задача в списке ✓")

        # D. Действия задачи: выполнить → вернуть → отменить
        page.click("[data-task-done]")
        page.wait_for_timeout(300)
        assert page.locator("#plannerBody .ptask-row.st-done", has_text="Тест-панель").count() == 1, "статус done"
        page.click("[data-task-undo]")
        page.wait_for_timeout(300)
        assert page.locator("#plannerBody .ptask-row.st-done", has_text="Тест-панель").count() == 0, "возврат planned"
        page.click("[data-task-edit]")
        page.wait_for_timeout(300)
        assert page.locator("#cgDialog.on").count() == 1, "редактирование из списка"
        page.click("#evClose")
        page.wait_for_timeout(200)
        page.click("[data-task-cancel]")
        page.wait_for_timeout(300)
        txt = page.locator("#plannerBody").inner_text()
        assert "Тест-панель" not in txt, "отменённая задача скрыта из списка"
        print("D. Задачи: done/↺/✎/отмена ✓")

        # E. Статистика (живые цифры)
        page.click("[data-ptab='stats']")
        page.wait_for_timeout(250)
        txt = page.locator("#plannerBody").inner_text()
        assert "Сегодня" in txt and "Неделя" in txt, "сводка план/факт"
        print("E. Статистика: сводка план/факт ✓")

        # F. Календарная вкладка: сетка и навигация на месте
        page.click("[data-ptab='cal']")
        page.wait_for_timeout(250)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)
        assert page.locator("#plannerBody .cg-col").count() == 7, "сетка: 7 колонок"
        page.click("#cgPrev")
        page.wait_for_timeout(250)
        page.click("#cgToday")
        page.wait_for_timeout(250)
        assert page.locator("#plannerBody .cg-col").count() == 7
        print("F. Календарь: сетка + навигация ✓")
        page.close()

        # ===== десктоп: док-режим =====
        d = browser.new_page(viewport={"width": 1280, "height": 800})
        d.on("pageerror", lambda e: errors.append("DESK " + str(e)))
        d.on("console", lambda m: errors.append("DESK " + m.text[:160]) if m.type == "error" else None)
        born(d, "Док")
        d.click("button[data-tab='plan']")
        d.wait_for_timeout(250)
        d.click("#plannerOpenBtn")
        d.wait_for_timeout(450)
        assert d.evaluate("() => document.body.classList.contains('planner-docked')"), "док-класс"
        margin = d.evaluate("() => getComputedStyle(document.querySelector('#app .wrap')).marginRight")
        assert margin == "380px", f"сцена сдвинута, margin-right={margin}"
        d.click("#plannerX")
        d.wait_for_timeout(350)
        assert not d.evaluate("() => document.body.classList.contains('planner-docked')"), "док-класс снят"
        margin = d.evaluate("() => getComputedStyle(document.querySelector('#app .wrap')).marginRight")
        assert margin == "0px", f"сцена назад, margin-right={margin}"
        print("G. Десктоп: док-режим (сцена не перекрыта) ✓")

        # H. Регресс вкладок + кормление
        d.evaluate("() => document.querySelectorAll('.cg-dialog, .pdrawer').forEach(x => x.classList.remove('on'))")
        assert d.evaluate("() => document.documentElement.scrollWidth") <= 1282
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            d.click(f"button[data-tab='{t}']")
            d.wait_for_timeout(180)
        d.click("button[data-tab='home']")
        d.wait_for_timeout(200)
        d.click("#panel-home [data-act='feed']")
        d.wait_for_timeout(400)
        d.evaluate("() => document.getElementById('modal').classList.remove('on')")
        print("H. Регресс: 10 вкладок + кормление ✓")

        d.screenshot(path=os.path.join(SHOTS, "42-planner-panel.png"), full_page=False)
        d.close()
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MOB sw\.js|DESK sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== PLANNER PANEL (Этап 3) TEST OK ===")

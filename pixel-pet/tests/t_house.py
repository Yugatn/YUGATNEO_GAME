# -*- coding: utf-8 -*-
"""Тест Этапа 10 (Жилище): каталог, покупка/размещение/перемещение/продажа, ремонт, новые комнаты, бонусы."""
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
            page.fill("#birthName", "Домосед")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("() => TamaHooks.addCoins(2000)")
        page.wait_for_timeout(200)

        # === A. Каталог загрузился (data/furniture.json), карточка «Жилище» ===
        ncat = page.evaluate("() => Housing.catalog.items.length")
        assert ncat == 21, f"каталог: {ncat} предметов"
        page.click("button[data-tab='day']")
        page.wait_for_timeout(400)
        assert page.locator("#hsOpenBtn").count() == 1, "кнопка жилища в «Доме»"
        page.click("#hsOpenBtn")
        page.wait_for_timeout(400)
        assert page.locator("#hsDialog.on").count() == 1, "редактор жилища"
        assert page.locator("#hsDialog .hs-cell").count() == 32, "сетка 8×4"
        print(f"A. Каталог {ncat} предметов, редактор 8×4 открыт ✓")

        # === B. Покупка и размещение кровати ===
        coins0 = page.evaluate("() => TamaHooks.getPet().coins")
        page.click("#hsCatalog")
        page.wait_for_timeout(300)
        page.click("#hsCatalogDlg .hs-buy[data-id='bed2']")
        page.wait_for_timeout(300)
        page.click("#hsDialog .hs-cell[data-x='2'][data-y='1']")
        page.wait_for_timeout(400)
        items = page.evaluate("() => Housing.ensureHousing().rooms.room.items")
        assert len(items) == 1 and items[0]["id"] == "bed2" and items[0]["x"] == 2, f"размещение: {items}"
        coins1 = page.evaluate("() => TamaHooks.getPet().coins")
        assert coins0 - coins1 == 120, f"списание 120◉: {coins0} → {coins1}"
        assert page.locator("#hsDialog .hs-cell.filled").count() == 1
        print(f"B. Куплена кровать 120◉ и размещена (монеты {coins0}→{coins1}) ✓")

        # === C. Перемещение ===
        page.click("#hsDialog .hs-cell.filled")
        page.wait_for_timeout(250)
        page.click("#hsDialog .hs-cell[data-x='5'][data-y='2']")
        page.wait_for_timeout(350)
        items = page.evaluate("() => Housing.ensureHousing().rooms.room.items")
        assert items[0]["x"] == 5 and items[0]["y"] == 2, f"перемещение: {items}"
        print("C. Мебель перемещена 2×1 → 5×2 ✓")

        # === D. Продажа (возврат 50%) ===
        page.click("#hsDialog .hs-cell.filled")
        page.wait_for_timeout(250)
        coins2 = page.evaluate("() => TamaHooks.getPet().coins")
        page.click("#hsSell")
        page.wait_for_timeout(350)
        coins3 = page.evaluate("() => TamaHooks.getPet().coins")
        assert coins3 - coins2 == 60, f"возврат 60◉: {coins2} → {coins3}"
        assert page.evaluate("() => Housing.ensureHousing().rooms.room.items.length") == 0
        print(f"D. Продажа: +60◉ ✓")

        # === E. Ремонт: комфорт +5 ===
        page.click("#hsReno")
        page.wait_for_timeout(350)
        st = page.evaluate("() => Housing.roomStats('room')")
        assert st["comfort"] == 5 and st["level"] == 1, f"после ремонта: {st}"
        print(f"E. Ремонт: комфорт {st['comfort']}, уровень {st['level']} ✓")

        # === F. Новая комната: Спортзал → вкладка + generic-сцена + мебель ===
        page.click("#hsBuyRoom")
        page.wait_for_timeout(300)
        page.click("#hsRoomsDlg .hs-buyroom[data-id='gym']")
        page.wait_for_timeout(500)
        owned = page.evaluate("() => Housing.ensureHousing().ownedRooms.includes('gym')")
        assert owned, "спортзал куплен"
        assert page.locator("#hsRoomsDlg.on").count() == 0, "диалог комнат закрылся"
        # переключиться на спортзал и сделать ремонт ×2 (комфорт ≥8 = условие бонусов)
        page.click("#hsDialog .hs-tab[data-room='gym']")
        page.wait_for_timeout(250)
        page.click("#hsReno"); page.wait_for_timeout(250)
        page.click("#hsReno"); page.wait_for_timeout(250)
        # закрыть редактор и перейти в спортзал
        page.click("#hsClose")
        page.wait_for_timeout(300)
        tab = page.locator("#roomTabs button[data-room='gym']")
        assert tab.count() == 1, "вкладка спортзала появилась"
        tab.click()
        page.wait_for_timeout(400)
        assert page.locator(".room[data-room='gym']").is_visible(), "generic-сцена видна"
        # мебель в спортзал
        page.click("#hsOpenBtn")
        page.wait_for_timeout(300)
        page.click("#hsDialog .hs-tab[data-room='gym']")
        page.wait_for_timeout(250)
        page.click("#hsCatalog")
        page.wait_for_timeout(250)
        page.click("#hsCatalogDlg .hs-buy[data-id='plant2']")
        page.wait_for_timeout(250)
        page.click("#hsDialog .hs-cell[data-x='1'][data-y='1']")
        page.wait_for_timeout(400)
        furn = page.locator(".room[data-room='gym'] .room-furn .hs-furn").count()
        assert furn == 1, f"мебель в сцене комнаты: {furn}"
        print("F. Спортзал: куплен, вкладка, сцена, мебель в комнате ✓")

        # === G. Бонусы и пассивный эффект ===
        bon = page.evaluate("() => Housing.bonuses()")
        assert bon["sport"] >= 1.15 and bon["mood"] > 1.0, f"бонусы: {bon}"
        mood0 = page.evaluate("() => TamaHooks.getPet().stats.mood")
        page.evaluate("() => Housing.applyTick(2)")
        mood1 = page.evaluate("() => TamaHooks.getPet().stats.mood")
        assert mood1 > mood0, f"настроение растёт от уюта: {mood0} → {mood1}"
        print(f"G. Бонусы: спорт ×{bon['sport']}, настроение ×{bon['mood']:.2f}; tick: mood {mood0:.1f}→{mood1:.1f} ✓")

        # === H. Переполнение + регресс ===
        page.evaluate("() => document.querySelectorAll('.cg-dialog').forEach(d => d.classList.remove('on'))")
        assert page.evaluate("() => document.documentElement.scrollWidth") <= 392
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(200)
        page.click("button[data-tab='home']")
        page.wait_for_timeout(200)
        page.click("#panel-home [data-act='feed']")
        page.wait_for_timeout(400)
        print("H. Регресс: 10 вкладок + кормление ✓")

        page.screenshot(path=os.path.join(SHOTS, "38-housing.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== HOUSING (Этап 10) TEST OK ===")

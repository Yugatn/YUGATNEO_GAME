# -*- coding: utf-8 -*-
"""Тест Этапов 8-9: шаблоны дня, анализ выполнения, экспорт/импорт, достижения игр."""
import os, re, sys, json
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
            page.fill("#birthName", "Тест")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { if (Helper) Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")

        # === A. Шаблон «Спорт» применён к сегодня ===
        page.evaluate("() => Planner.open()")
        page.wait_for_timeout(500)
        page.click("#plannerTpls")
        page.wait_for_timeout(300)
        assert page.locator("#tplDialog.on").count() == 1, "диалог шаблонов"
        page.locator("#tplDialog .tpl-preset[data-id='sport']").click()
        page.wait_for_timeout(400)
        st = page.locator("#tplStatus").inner_text()
        assert "применён" in st, f"статус шаблона: {st}"
        day0 = page.evaluate("() => Planner.itemsFor(0).map(i => i.hour + ':' + i.kind)")
        assert "9:fitness" in day0 and "10:yoga" in day0 and "17:fitness" in day0, f"день после шаблона: {day0}"
        print(f"A. Шаблон «Спорт» → день ({len(day0)} дел) ✓")

        # === B. Сохранение своего шаблона + применение ===
        page.fill("#tplName", "Мой ритм")
        page.click("#tplSave")
        page.wait_for_timeout(300)
        assert "сохранён" in page.locator("#tplStatus").inner_text()
        n = page.evaluate("() => PlannerExt.userTemplates().length")
        assert n == 1, f"пользовательских шаблонов: {n}"
        page.locator("#tplDialog .tpl-user").first.click()
        page.wait_for_timeout(300)
        assert "применён" in page.locator("#tplStatus").inner_text()
        print("B. Свой шаблон: сохранён и применён ✓")

        # === C. Применение ко всей неделе ===
        page.check("#tplWeek")
        page.locator("#tplDialog .tpl-preset[data-id='morning']").click()
        page.wait_for_timeout(500)
        weeks = page.evaluate("""() => {
          const out = [];
          for (let i = 0; i < 7; i++) out.push(Planner.itemsFor(i).some(x => x.hour === 8 && x.kind === 'breakfast'));
          return out;
        }""")
        assert all(weeks), f"неделя: {weeks}"
        print("C. Шаблон «Утро» → вся неделя ✓")

        # === D. Анализ выполнения ===
        page.click("#tplDialog [data-close]")
        page.wait_for_timeout(200)
        page.click("#plannerStats")
        page.wait_for_timeout(300)
        assert page.locator("#anDialog.on").count() == 1, "диалог анализа"
        rows = page.locator("#anDialog .an-row").count()
        assert rows >= 10, f"строк анализа: {rows}"
        txt = page.locator("#anDialog .dlg-body").inner_text()
        assert "Серия" in txt and "%" in txt and "Лучший день" in txt
        a = page.evaluate("() => PlannerExt.analysis()")
        assert "pct" in a and "streak" in a and len(a["days"]) == 7
        print(f"D. Анализ: 7 дней, итог {a['done']}/{a['total']} ({a['pct']}%), серия {a['streak']} ✓")

        # === E. Резервная копия: экспорт + импорт ===
        page.keyboard.press("Escape")
        page.evaluate("() => document.querySelectorAll('.cg-dialog').forEach(d => d.classList.remove('on'))")
        page.click("button[data-tab='profile']")
        page.wait_for_timeout(400)
        assert page.locator("#profBackup").count() == 1, "карточка «Данные» в профиле"
        page.click("#profBackup")
        page.wait_for_timeout(300)
        assert page.locator("#bkDialog.on").count() == 1, "диалог бэкапа"
        dump = page.evaluate("() => Backup.collect()")
        assert dump["app"] == "pixel-pet" and "tama_planner_v2" in dump["keys"] and "tama_pet_v1" in dump["keys"], f"дамп: {dump['count']} ключей"
        r = page.evaluate("""() => {
          const before = localStorage.getItem('tama_mod_farm_v1');
          const res = Backup.importText(JSON.stringify({ app: 'pixel-pet', v: 1, keys: { 'tama_mod_farm_v1': '{"probe":42}' } }));
          const probe = localStorage.getItem('tama_mod_farm_v1');
          if (before !== null) localStorage.setItem('tama_mod_farm_v1', before);
          else localStorage.removeItem('tama_mod_farm_v1');
          return { res, probe };
        }""")
        assert r["res"]["ok"] and r["res"]["count"] == 1 and r["probe"] == '{"probe":42}', f"импорт: {r}"
        bad = page.evaluate("() => Backup.importText('не json')")
        assert not bad["ok"], "мусор отклонён"
        print(f"E. Бэкап: {dump['count']} ключей tama_*, экспорт/импорт работают ✓")

        # === F. Достижения модулей ===
        got = page.evaluate("""() => {
          localStorage.setItem('tama_mod_chess_stats', JSON.stringify({ wins: 1, games: 1 }));
          Badges.check(TamaHooks.getPet());
          const pet = TamaHooks.getPet();
          return Object.keys(pet.badges && pet.badges.got ? pet.badges.got : {});
        }""")
        assert "m-chess1" in got, f"бейдж «Дебют»: {got}"
        print(f"F. Достижения: «Дебют» открыт за победу в шахматах ✓")

        # === G. Регресс ===
        page.evaluate("() => document.querySelectorAll('.cg-dialog').forEach(d => d.classList.remove('on'))")
        page.wait_for_timeout(200)
        for t in ["home", "care", "skills", "friend", "strategy", "profile", "life", "style", "plan", "day"]:
            page.click(f"button[data-tab='{t}']")
            page.wait_for_timeout(200)
        page.click("button[data-tab='home']")
        page.wait_for_timeout(200)
        page.click("#panel-home [data-act='feed']")
        page.wait_for_timeout(400)
        print("G. Регресс: 10 вкладок + кормление ✓")

        page.screenshot(path=os.path.join(SHOTS, "37-templates.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== EXT (Этапы 8-9) TEST OK ===")

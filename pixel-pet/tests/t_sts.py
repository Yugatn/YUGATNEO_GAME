# -*- coding: utf-8 -*-
"""Тест Этапа 8: статистика план-факт (день/неделя/месяц) + распределение,
информативно БЕЗ давления. A–F: сводки и срезы, переключение периодов,
распределение по категориям, нейтральность формулировок, совместимость
с прежним блоком анализа (t_ext). Время — часы движка."""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8000/"
errors = []

SEED = """(ev) => {
  const g = window.CalendarGrid;
  if (g.state.events.some(x => x.id === ev.id)) return 'dup';
  g.state.events.push(ev);
  g.save();
  return 'ok';
}"""

def bkey(page, plus=0):
    return page.evaluate("(p) => { const d = new Date(PlannerSchedule.getClockMs() + p * 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }", plus)

def bnow_min(page):
    return page.evaluate("() => { const d = new Date(PlannerSchedule.getClockMs()); return d.getHours() * 60 + d.getMinutes(); }")

def mk(page, **kw):
    sm = bnow_min(page) if kw.get("start") is None else kw["start"]
    ev = {
        "id": kw["id"], "type": kw.get("type", "task"), "title": kw["title"],
        "icon": kw.get("icon", "📌"), "desc": "", "actionId": kw.get("action", None),
        "params": {}, "date": kw.get("date") or bkey(page, 0),
        "startMin": sm, "endMin": sm + kw.get("dur", 30), "durationMin": kw.get("dur", 30),
        "category": kw.get("cat", "free"), "priority": "normal", "status": "planned",
        "repeat": {"freq": "none", "every": 1, "days": [], "until": None, "exdates": []},
        "reminder": False, "reminderMin": None,
        "color": "#8ee6ff", "source": "custom",
        "actual": {"startedAt": None, "endedAt": None, "result": None},
    }
    page.evaluate(SEED, ev)
    return ev

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(900)
        if page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Стат")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("() => { const p = TamaHooks.getPet(); p.sleeping = false; p.stats.energy = 80; window.__psDebug.resetClock(); }")

        # ---------- данные: план 30+45 мин, факт 30 мин, один пропуск ----------
        n0 = bnow_min(page)
        mk(page, id="ev-s1", title="Рисование", action="art", cat="art", start=n0 - 120, dur=30)
        mk(page, id="ev-s2", title="Чтение", action="read", cat="read", start=n0 - 90, dur=45)
        page.evaluate("""() => {
          PlannerSchedule.hist('done', { id: 'ev-s1', title: 'Рисование', icon: '🎨', actionId: 'art', durationMin: 30 }, { factMin: 30 });
          PlannerSchedule.hist('missed', { id: 'ev-s2', title: 'Чтение', icon: '📕', actionId: 'read', durationMin: 45 });
        }""")

        # ---------- A. открытие + API ----------
        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)
        page.click("#plannerStats")
        page.wait_for_timeout(350)
        assert page.locator("#anDialog.on").count() == 1, "A: диалог анализа открыт"
        assert page.locator("#anDialog .an-period").count() == 3, "A: три периода (день/неделя/месяц)"
        a = page.evaluate("() => typeof PlannerExt.planFact === 'function'")
        assert a, "A: API planFact"
        print("A. Диалог: план-факт + переключатель периодов ✓")

        # ---------- B. сводка «день»: план/факт/пропуски ----------
        b = page.evaluate("() => PlannerExt.planFact('day')")
        assert b["totalPlanMin"] == 75, f"B: план дня = 75 (слоты «Распорядка» не в счёте): {b['totalPlanMin']}"
        assert b["totalFactMin"] == 30, f"B: факт = 30 (только подтверждённое): {b['totalFactMin']}"
        assert b["doneCount"] >= 1 and b["missedCount"] >= 1, f"B: выполнено и пропуск учтены: {b['doneCount']}/{b['missedCount']}"
        print(f"B. День: план {b['totalPlanMin']} мин · факт {b['totalFactMin']} мин, пропуски не факт ✓")

        # ---------- C. периоды: день/неделя/месяц ----------
        c = page.evaluate("() => ({ w: PlannerExt.planFact('week').days.length, m: PlannerExt.planFact('month').days.length })")
        assert c["w"] == 7 and c["m"] == 28, f"C: срезы 7/28 дней: {c}"
        page.locator("#anDialog .an-period[data-period='month']").click()
        page.wait_for_timeout(300)
        txt = page.locator("#anDialog .dlg-body").inner_text()
        assert "по неделям" in txt and "Месяц" in txt, "C: месяц — бары по неделям"
        page.locator("#anDialog .an-period[data-period='day']").click()
        page.wait_for_timeout(300)
        txt = page.locator("#anDialog .dlg-body").inner_text()
        assert "План: 75 мин" in txt and "Факт: 30 мин" in txt, f"C: день — сводка на месте: {txt[:120]}"
        print("C. День/Неделя/Месяц переключаются, цифры совпадают ✓")

        # ---------- D. распределение по категориям ----------
        d = page.evaluate("""() => {
          const cats = PlannerExt.planFact('day').byCat;
          const get = (id) => cats.find(c => c.id === id) || null;
          return { art: get('art'), read: get('read'), n: cats.length };
        }""")
        assert d["art"] and d["art"]["planMin"] == 30 and d["art"]["factMin"] == 30, f"D: категория «рисование»: {d}"
        assert d["read"] and d["read"]["planMin"] == 45, f"D: категория «чтение»: {d}"
        dtxt = page.locator("#anDialog .dlg-body").inner_text()
        assert "Распределение" in dtxt, "D: блок распределения"
        print("D. Распределение: категории с планом и фактом ✓")

        # ---------- E. без давления ----------
        low = dtxt.lower()
        for bad in ["провал", "отстаё", "хуже", "стыд", "штраф", "наказ", "ленив", "ужас"]:
            assert bad not in low, f"E: давящее слово «{bad}»"
        assert "без оценок" in low or "без давления" in low, f"E: нет нейтральной подписи: {dtxt[:150]}"
        assert "пропуски ничего не стоят" in low, f"E: пропуски без наказания: {dtxt[:150]}"
        print("E. Формулировки нейтральны, без давления ✓")

        # ---------- F. совместимость со старым анализом (t_ext) ----------
        rows = page.locator("#anDialog .an-row").count()
        assert rows >= 10, f"F: строки старого блока целы: {rows}"
        assert "Серия" in dtxt and "Лучший день" in dtxt, "F: прежние итоги целы"
        fa = page.evaluate("() => PlannerExt.analysis()")
        assert "pct" in fa and "streak" in fa and len(fa["days"]) == 7, f"F: analysis() цел: {list(fa.keys())}"
        print("F. Прежний анализ (7 дней, серия, лучший день) цел ✓")

        assert page.evaluate("() => document.documentElement.scrollWidth") <= 392, "переполнение страницы"
        assert not errors, "JS-ошибки: " + " | ".join(errors[:5])
        print("=== STATS (Этап 8) TEST OK ===")
        browser.close()

if __name__ == "__main__":
    try:
        run()
    except AssertionError as e:
        print("FAIL:", e)
        sys.exit(1)

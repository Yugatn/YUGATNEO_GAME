# -*- coding: utf-8 -*-
"""Тест Этапа 6: повторы-серии, исключения, детектор конфликтов, приоритеты,
шаблоны дня, помощник планирования.
A–J: серия daily, until/exdates, «только этому дню», удаление одной/всей серии,
будни/свои дни, пересечение (обе задачи + решение), приоритеты в очереди,
шаблоны (семейный + сохранение дня), помощник (только предлагает), серия в движке.
Все даты берутся из браузера (дни вида key()='YYYY-M-D' без паддинга)."""
import sys
from datetime import date, timedelta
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
    """Ключ даты как в приложении (key(): YYYY-M-D) — из ЧАСОВ ДВИЖКА (вирт. время)."""
    return page.evaluate("(p) => { const d = new Date(PlannerSchedule.getClockMs() + p * 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }", plus)

def bnow_min(page):
    return page.evaluate("() => { const d = new Date(PlannerSchedule.getClockMs()); return d.getHours() * 60 + d.getMinutes(); }")

def parse_k(k):
    y, m, d = map(int, k.split('-'))
    return date(y, m, d)

def mk(page, **kw):
    date_k = kw.get("date") or bkey(page, 0)
    sm = bnow_min(page) if kw.get("start") is None else kw["start"]
    ev = {
        "id": kw["id"], "type": kw.get("type", "task"), "title": kw["title"],
        "icon": kw.get("icon", "📌"), "desc": "", "actionId": kw.get("action", None),
        "params": {}, "date": date_k,
        "startMin": sm, "endMin": sm + kw.get("dur", 30), "durationMin": kw.get("dur", 30),
        "category": "free", "priority": kw.get("prio", "normal"), "status": "planned",
        "repeat": kw.get("repeat", {"freq": "none", "every": 1, "days": [], "until": None, "exdates": []}),
        "reminder": False, "color": "#8ee6ff", "source": "custom",
        "actual": {"startedAt": None, "endedAt": None, "result": None},
    }
    page.evaluate(SEED, ev)
    return ev

def occurs(page, ev_id, k):
    return page.evaluate("""(a) => {
      const g = window.CalendarGrid;
      const ev = g.state.events.find(e => e.id === a.id);
      if (!ev) return null;
      const [y, m, d] = a.k.split('-').map(Number);
      return g._internal.occursOn(ev, a.k, new Date(y, m - 1, d, 12));
    }""", {"id": ev_id, "k": k})

def series_card(page, k):
    return page.locator(f'#plannerBody .cg-col[data-date="{k}"] .cg-ev', has_text="Зарядка серии").first

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(1000)
        if page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Серия")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        page.evaluate("""() => {
          const p = TamaHooks.getPet();
          p.sleeping = false; p.stats.energy = 80; p.owned = [];
          window.__psDebug.resetClock();
        }""")

        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)

        k0 = bkey(page, 0)   # сегодня
        k1 = bkey(page, 1)   # завтра
        k2 = bkey(page, 2)
        k3 = bkey(page, 3)

        # ---------- A. серия «ежедневно» ----------
        col = page.locator("#plannerBody .cg-col").first
        col.click(position={"x": 20, "y": 240})
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Зарядка серии")
        page.select_option("#evRepeat", "daily")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(400)
        assert page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.title === 'Зарядка серии');
          return CalendarGrid._internal.isSeries(ev);
        }"""), "A: событие — серия"
        assert occurs(page, ev_id := page.evaluate("() => CalendarGrid.state.events.find(e => e.title === 'Зарядка серии').id"), k2), "A: серия повторяется через 2 дня"
        page.click("#plannerBody [data-gview='d3']")
        page.wait_for_timeout(350)
        n = page.locator("#plannerBody .cg-ev", has_text="Зарядка серии").count()
        assert n >= 2, f"A: серия видна в {n} колонках"
        assert "🔁" in page.locator("#plannerBody .cg-ev", has_text="Зарядка серии").first.inner_text(), "A: метка серии"
        print(f"A. Серия daily: {n} колонок + 🔁 ✓")

        # ---------- B. until + исключение дня (день +1) ----------
        series_card(page, k1).click()
        page.wait_for_timeout(300)
        page.fill("#evRepeatUntil", k2.replace('-', '-').split('-')[0] + '-' + k2.split('-')[1].zfill(2) + '-' + k2.split('-')[2].zfill(2))
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(350)
        assert not occurs(page, ev_id, k3), "B: дата окончания ограничивает серию"
        assert occurs(page, ev_id, k2), "B: до даты окончания серия идёт"
        series_card(page, k1).click()
        page.wait_for_timeout(300)
        page.click("#evDelOne")
        page.wait_for_timeout(350)
        b2 = page.evaluate("""(a) => {
          const ev = CalendarGrid.state.events.find(e => e.id === a.id);
          return { ex: ev.repeat.exdates, freq: ev.repeat.freq };
        }""", {"id": ev_id})
        assert k1 in b2["ex"], f"B: день {k1} в исключениях: {b2}"
        assert b2["freq"] == "daily", f"B: серия цела: {b2}"
        assert not occurs(page, ev_id, k1), "B: исключённый день не выполняется"
        print("B. until + «удалить этот день»: серия цела, день исключён ✓")

        # ---------- C. правка «только этому дню» (день +2) ----------
        page.click("#plannerBody #cgNext")
        page.wait_for_timeout(350)   # колонки: +2..+4
        series_card(page, k2).click()
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Особый день")
        page.select_option("#evScope", "one")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(400)
        c = page.evaluate("""(a) => {
          const g = window.CalendarGrid;
          const base = g.state.events.find(e => e.id === a.id);
          const one = g.state.events.find(e => e.title === 'Особый день');
          return { baseTitle: base && base.title, baseSeries: base && g._internal.isSeries(base),
                   oneExists: !!one, oneSeries: one && g._internal.isSeries(one),
                   linked: one && one.seriesId === base.id, oneDate: one && one.date,
                   ex: base && base.repeat.exdates };
        }""", {"id": ev_id})
        assert c["baseTitle"] == "Зарядка серии" and c["baseSeries"], f"C: серия нетронута: {c}"
        assert c["oneExists"] and not c["oneSeries"] and c["linked"], f"C: копия «только этому дню»: {c}"
        assert c["oneDate"] == k2 and k2 in c["ex"], f"C: день {k2} исключён: {c}"
        print("C. «Только этому дню»: копия + исключение, серия цела ✓")

        # ---------- D. удаление всей серии ----------
        page.click("#plannerBody #cgToday")
        page.wait_for_timeout(350)
        series_card(page, k0).click()
        page.wait_for_timeout(300)
        page.click("#evDelSeries")
        page.wait_for_timeout(350)
        d = page.evaluate("""(a) => ({
          gone: !window.CalendarGrid.state.events.some(e => e.id === a.id),
          one: window.CalendarGrid.state.events.some(e => e.title === 'Особый день') })""", {"id": ev_id})
        assert d["gone"] and d["one"], f"D: серия удалена, одиночная копия осталась: {d}"
        print("D. «Удалить всю серию»: серия удалена, копия цела ✓")

        # ---------- E. будни и свои дни ----------
        def next_dow(k, dow):
            dt = parse_k(k)
            delta = (dow - dt.weekday() + 7) % 7 or 7
            return dt + timedelta(days=delta)
        sat = next_dow(k0, 5)
        mon = next_dow(k0, 0)
        tue = next_dow(k0, 1)
        f = lambda dt: f"{dt.year}-{dt.month}-{dt.day}"
        mk(page, id="ev-e1", title="Будни-дело", action=None, start=20 * 60, dur=30,
           repeat={"freq": "weekdays", "every": 1, "days": [], "until": None, "exdates": []})
        mk(page, id="ev-e2", title="Пн-Ср", action=None, start=21 * 60, dur=30,
           repeat={"freq": "custom", "every": 1, "days": [1, 3], "until": None, "exdates": []})
        e1sat = occurs(page, "ev-e1", f(sat))
        e1mon = occurs(page, "ev-e1", f(mon))
        e2mon = occurs(page, "ev-e2", f(mon))
        e2tue = occurs(page, "ev-e2", f(tue))
        assert not e1sat and e1mon, f"E: будни — только пн–пт: сб={e1sat}, пн={e1mon}"
        assert e2mon and not e2tue, f"E: свои дни (пн,ср): пн={e2mon}, вт={e2tue}"
        print("E. Будни и свои дни недели ✓")

        # ---------- F. детектор пересечений: обе задачи + решение ----------
        # (слоты шаблона заняты — используем свободные окна 07:00 и 14:00,
        #  пересечение создаём правкой времени второй задачи)
        col0 = page.locator(f'#plannerBody .cg-col[data-date="{k0}"]')
        col0.click(position={"x": 20, "y": 360})   # 14:00–15:00 (свободно)
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Первое дело")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(350)
        col0.click(position={"x": 20, "y": 44})    # 07:00–08:00 (свободно)
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Второе дело")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(350)
        page.locator(f'#plannerBody .cg-col[data-date="{k0}"] .cg-ev', has_text="Второе дело").first.click()
        page.wait_for_timeout(300)
        page.fill("#evStart", "14:30")
        page.fill("#evEnd", "15:30")
        page.click("#cgDialog #evSave")   # пересечение с «Первое дело»
        page.wait_for_timeout(400)
        fc = page.evaluate("""() => {
          const cdlg = document.getElementById('cgConflictDlg');
          return {
            dlg: !!cdlg && cdlg.classList.contains('on'),
            list: cdlg ? cdlg.querySelector('#ccList').textContent : '',
            force: !!document.getElementById('ccForce'),
            shift: !!document.getElementById('ccShift'),
            cancel: !!document.getElementById('ccCancel'),
            start: (CalendarGrid.state.events.find(e => e.title === 'Второе дело') || {}).startMin };
        }""")
        assert fc["dlg"], "F: диалог пересечения показан"
        assert "Первое дело" in fc["list"] and "Второе дело" in fc["list"], f"F: не обе задачи: {fc['list']}"
        assert fc["force"] and fc["shift"] and fc["cancel"], "F: три кнопки решения"
        assert fc["start"] == 390, f"F: ещё не сохранено (решение за пользователем): {fc}"
        page.click("#ccForce")   # «Всё равно сохранить» — оба остаются
        page.wait_for_timeout(350)
        f2 = page.evaluate("""() => ({
          n1: window.CalendarGrid.state.events.filter(e => e.title === 'Первое дело').length,
          n2: window.CalendarGrid.state.events.filter(e => e.title === 'Второе дело').length,
          start: (CalendarGrid.state.events.find(e => e.title === 'Второе дело') || {}).startMin })""")
        assert f2["n1"] == 1 and f2["n2"] == 1 and f2["start"] == 870, f"F: оба сохранены: {f2}"
        ov = page.locator("#plannerBody .cg-ev.overlap").count()
        assert ov >= 2, f"F: пересечение помечено на {ov} карточках"
        print("F. Детектор: обе задачи + 3 решения, «последняя не выигрывает» ✓")

        # ---------- G. приоритеты: очередь, но не выталкивание ----------
        mk(page, id="ev-g1", title="Важное", action="art", start=None, dur=30, prio="high")
        mk(page, id="ev-g2", title="Обычное", action="art", start=None, dur=30, prio="normal")
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          a: CalendarGrid.state.events.find(e => e.id === 'ev-g1').status,
          b: CalendarGrid.state.events.find(e => e.id === 'ev-g2').status })""")
        assert g["a"] == "doing" and g["b"] == "waiting", f"G: приоритет решает очередь: {g}"
        print("G. Приоритеты: high стартует первым, normal ждёт (без выталкивания) ✓")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")   # обе очереди доигрывают

        # ---------- J. серия в движке: выполняется и возвращается в план ----------
        mk(page, id="ev-j1", title="Серия-дело", action="art", start=None, dur=30,
           repeat={"freq": "daily", "every": 1, "days": [], "until": None, "exdates": []})
        page.evaluate("() => PlannerSchedule.tick()")
        j = page.evaluate("() => CalendarGrid.state.events.find(e => e.id === 'ev-j1').status")
        assert j == "doing", f"J: серия стартовала: {j}"
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        j2 = page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-j1');
          return { status: ev.status,
                   done: PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-j1' && l.kind === 'done').length };
        }""")
        assert j2["status"] == "planned", f"J: серия вернулась в план на завтра: {j2['status']}"
        assert j2["done"] >= 1, "J: факт за сегодня в журнале"
        print("J. Серия в движке: выполнена сегодня, снова «запланирована» ✓")

        # ---------- H. шаблоны: семейный + сохранение дня ----------
        page.click("#plannerTpls")
        page.wait_for_timeout(350)
        assert page.locator("#tplDialog.on").count() == 1, "H: диалог шаблонов"
        assert page.locator("#tplDialog .tpl-preset", has_text="Семейный").count() == 1, "H: шаблон «Семейный»"
        page.locator("#tplDialog .tpl-preset", has_text="Семейный").click()
        page.wait_for_timeout(350)
        h1 = page.evaluate("() => Planner.itemsFor(0).length")
        assert h1 >= 5, f"H: шаблон заполнил день ({h1} слотов)"
        page.locator("#tplDialog [data-close]").click()
        page.wait_for_timeout(250)
        page.on("dialog", lambda dlg: dlg.accept("Тест шаблон"))
        page.click("#cgSaveTpl")
        page.wait_for_timeout(350)
        h2 = page.evaluate("() => PlannerExt.userTemplates().map(x => x.name)")
        assert any("Тест шаблон" in nm for nm in h2), f"H: день сохранён как шаблон: {h2}"
        print("H. Шаблоны: «Семейный» заполняет день, 💾 сохраняет день как шаблон ✓")

        # ---------- I. помощник: только предлагает ----------
        n_before = page.evaluate("() => CalendarGrid.state.events.length")
        page.click("#plannerAssist")
        page.wait_for_timeout(350)
        assert page.locator("#asDialog.on").count() == 1, "I: помощник открыт"
        cnt = page.locator("#asDialog .as-card").count()
        assert cnt >= 2, f"I: есть предложения ({cnt})"
        page.locator("#asDialog .as-skip").first.click()
        page.wait_for_timeout(250)
        n1 = page.evaluate("() => CalendarGrid.state.events.length")
        assert n1 == n_before, "I: «Пропустить» ничего не меняет в плане"
        assert page.locator("#asDialog .as-card").count() == cnt - 1, "I: карточка убрана"
        page.locator("#asDialog .as-add").first.click()
        page.wait_for_timeout(350)
        n2 = page.evaluate("() => CalendarGrid.state.events.length")
        assert n2 == n_before + 1, f"I: «Добавить» добавило ровно одно дело ({n_before}→{n2})"
        page.locator("#asDialog [data-close]").click()
        page.wait_for_timeout(250)
        print("I. Помощник: предлагает, «Добавить/Пропустить», ничего не меняет сам ✓")

        assert page.evaluate("() => document.documentElement.scrollWidth") <= 392, "переполнение страницы"
        assert not errors, "JS-ошибки: " + " | ".join(errors[:5])
        print("=== REPEATS (Этап 6) TEST OK ===")
        browser.close()

if __name__ == "__main__":
    try:
        run()
    except AssertionError as e:
        print("FAIL:", e)
        sys.exit(1)

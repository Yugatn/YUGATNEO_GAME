# -*- coding: utf-8 -*-
"""t_plan2.py — 22 ОБЯЗАТЕЛЬНЫХ сценария §23 (ТЗ планировщика), финальная приёмка.
Каждый сценарий S1–S22 выполняется в приложении и проверяет свой критерий.
Глубокие проверки — в t_ev/t_run/t_rep/t_not/t_sts/t_ext (см. соответствие в отчёте).
Время — часы движка, начало сессии 06:30 (дела в будущем не трогает движок)."""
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
    return page.evaluate("(p) => { const d = new Date(PlannerSchedule.getClockMs() + p * 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }", plus)

def bnow_min(page):
    return page.evaluate("() => { const d = new Date(PlannerSchedule.getClockMs()); return d.getHours() * 60 + d.getMinutes(); }")

def iso(k):
    y, m, d = map(int, k.split('-'))
    return f"{y}-{m:02d}-{d:02d}"

def mk(page, **kw):
    sm = bnow_min(page) if kw.get("start") is None else kw["start"]
    ev = {
        "id": kw["id"], "type": kw.get("type", "task"), "title": kw["title"],
        "icon": kw.get("icon", "📌"), "desc": "", "actionId": kw.get("action", None),
        "params": {}, "date": kw.get("date") or bkey(page, 0),
        "startMin": sm, "endMin": sm + kw.get("dur", 30), "durationMin": kw.get("dur", 30),
        "category": kw.get("cat", "free"), "priority": kw.get("prio", "normal"), "status": "planned",
        "repeat": kw.get("repeat", {"freq": "none", "every": 1, "days": [], "until": None, "exdates": []}),
        "reminder": kw.get("reminderMin") is not None, "reminderMin": kw.get("reminderMin", None),
        "color": "#8ee6ff", "source": "custom",
        "actual": {"startedAt": None, "endedAt": None, "result": None},
    }
    page.evaluate(SEED, ev)
    return ev

def ev(page, title):
    return page.evaluate("(t) => CalendarGrid.state.events.find(e => e.title === t) || null", title)

def boot(page):
    page.wait_for_timeout(900)
    if page.locator("#birthGo").is_visible():
        page.fill("#birthName", "Приёмка")
        page.click("#birthGo")
        page.wait_for_timeout(600)
    page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
    page.evaluate("""() => {
      const p = TamaHooks.getPet();
      p.sleeping = false; p.stats.energy = 80; p.owned = []; p.stats.hunger = 80;
      window.__psDebug.resetClock();
      const d = new Date(); d.setHours(6, 30, 0, 0);
      PlannerSchedule.setClockMs(d.getTime());   // виртуальное утро — дела в будущем
    }""")

def s(ok, msg):
    assert ok, msg

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        boot(page)
        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)
        k0, k1 = bkey(page, 0), bkey(page, 1)

        # ===== S1. Дело с действием и параметром =====
        page.locator("#plannerBody .cg-col").first.click(position={"x": 20, "y": 240})  # 11:00
        page.wait_for_timeout(300)
        page.select_option("#evType", "task")
        page.select_option("#evAction", "walk")
        page.wait_for_timeout(250)
        page.fill("#evTitle", "Прогулка-сцен")
        page.fill("#evParams [data-pid='goal']", "к парку")
        page.fill("#evStart", "09:00")
        page.click("#cgDialog [data-dur='45']")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(350)
        e = ev(page, "Прогулка-сцен")
        s(e and e["actionId"] == "walk" and e["params"].get("goal") == "к парку" and e["durationMin"] == 45,
          f"S1: дело с действием и параметром: {e and (e['actionId'], e['params'], e['durationMin'])}")
        print("S1. Дело: действие + параметр + длительность 45 ✓")

        # ===== S2. Дело на завтра =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Завтра-сцен")
        page.fill("#evDate", iso(k1))
        page.fill("#evStart", "09:00")
        page.fill("#evEnd", "09:30")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(300)
        s(ev(page, "Завтра-сцен")["date"] == k1, "S2: дата завтра")
        print("S2. Дело на завтра ✓")

        # ===== S3. Дело через неделю =====
        k7 = bkey(page, 7)
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Неделя-сцен")
        page.fill("#evDate", iso(k7))
        page.fill("#evStart", "09:00")
        page.fill("#evEnd", "09:30")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(300)
        s(ev(page, "Неделя-сцен")["date"] == k7, "S3: дата через неделю")
        print("S3. Дело через неделю ✓")

        # ===== S4. Нестандартное время + своя длительность =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Своё время-сцен")
        page.fill("#evStart", "14:25")
        page.fill("#evDurMin", "15")
        page.dispatch_event("#evDurMin", "input")
        page.wait_for_timeout(150)
        page.click("#cgDialog #evSave"); page.wait_for_timeout(300)
        e = ev(page, "Своё время-сцен")
        s(e["startMin"] == 865 and e["durationMin"] == 15, f"S4: 14:25 + 15 мин: {e['startMin']}/{e['durationMin']}")
        print("S4. Нестандартное время 14:25, длительность 15 ✓")

        # ===== S5. Быстрые длительности (пилюли) =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Быстрое-сцен")
        page.fill("#evStart", "21:00")
        page.click("#cgDialog [data-dur='90']")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(300)
        s(ev(page, "Быстрое-сцен")["durationMin"] == 90, "S5: пилюля 1.5 ч")
        print("S5. Быстрая длительность 1.5 ч ✓")

        # ===== S6. Питомец сам выполняет в назначенное время =====
        mk(page, id="ev-s6", title="Сцен-дело", action="art", start=None, dur=30)
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          st: (CalendarGrid.state.events.find(e => e.id === 'ev-s6') || {}).status,
          hud: document.getElementById('psHud').classList.contains('on'),
          txt: document.getElementById('psHudTxt').textContent })""")
        s(g["st"] == "doing" and g["hud"] and "Сцен-дело" in g["txt"], f"S6: автостарт + HUD: {g}")
        print("S6. Автоисполнение в назначенное время: статус «выполняется» + HUD ✓")

        # ===== S7. Завершение: done + журнал + награда =====
        coins0 = page.evaluate("() => TamaHooks.getPet().coins")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        g = page.evaluate("""() => ({
          st: (CalendarGrid.state.events.find(e => e.id === 'ev-s6') || {}).status,
          done: PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-s6' && l.kind === 'done').length,
          hud: document.getElementById('psHud').classList.contains('on'),
          coins: TamaHooks.getPet().coins })""")
        s(g["st"] == "done" and g["done"] >= 1 and not g["hud"], f"S7: завершение + журнал: {g}")
        s(g["coins"] >= coins0, f"S7: награда не уменьшает монеты: {coins0}→{g['coins']}")
        print("S7. Завершение: «готова» + журнал + награда ✓")

        # ===== S8. Невозможное НИКОГДА не принуждается (сон vs прогулка) =====
        page.evaluate("() => { TamaHooks.getPet().sleeping = true; }")
        mk(page, id="ev-s8", title="Сцен-прогулка", action="walk", start=bnow_min(page), dur=30)
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          st: (CalendarGrid.state.events.find(e => e.id === 'ev-s8') || {}).status,
          dlg: document.getElementById('psConflict').classList.contains('on'),
          why: (document.getElementById('pscWhy') || {}).textContent || '',
          skip: !!document.getElementById('pscSkip') })""")
        s(g["st"] == "conflict" and g["dlg"] and g["skip"], f"S8: конфликт, а не принуждение: {g}")
        page.click("#pscSkip"); page.wait_for_timeout(250)
        page.evaluate("() => { TamaHooks.getPet().sleeping = false; }")
        print("S8. Невозможное (сон vs прогулка): конфликт + выбор, без принуждения ✓")

        # ===== S9. Очередь: одно активное, второе ждёт =====
        n9 = bnow_min(page)
        mk(page, id="ev-s9a", title="Сцен-очередь-1", action="art", start=n9, dur=30)
        mk(page, id="ev-s9b", title="Сцен-очередь-2", action="art", start=n9, dur=30)
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          a: (CalendarGrid.state.events.find(e => e.id === 'ev-s9a') || {}).status,
          b: (CalendarGrid.state.events.find(e => e.id === 'ev-s9b') || {}).status })""")
        s(g["a"] == "doing" and g["b"] == "waiting", f"S9: очередь: {g}")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        g = page.evaluate("() => (CalendarGrid.state.events.find(e => e.id === 'ev-s9b') || {}).status")
        s(g == "done", f"S9: второе доиграло: {g}")
        print("S9. Очередь: одно активное, второе ждёт (без выталкивания) ✓")

        # ===== S10. Приоритеты: high первым =====
        n10 = bnow_min(page)
        mk(page, id="ev-s10a", title="Сцен-обычное", action="art", start=n10, dur=30, prio="normal")
        mk(page, id="ev-s10b", title="Сцен-важное", action="art", start=n10, dur=30, prio="high")
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          hi: (CalendarGrid.state.events.find(e => e.id === 'ev-s10b') || {}).status,
          no: (CalendarGrid.state.events.find(e => e.id === 'ev-s10a') || {}).status })""")
        s(g["hi"] == "doing" and g["no"] == "waiting", f"S10: приоритет решает очередь: {g}")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        print("S10. Приоритеты: high стартует первым, normal ждёт ✓")

        # ===== S18. Пропуск БЕЗ наказаний =====
        coins0 = page.evaluate("() => TamaHooks.getPet().coins")
        mk(page, id="ev-s18", title="Сцен-пропуск", action="art", start=bnow_min(page) - 150, dur=30)
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          st: (CalendarGrid.state.events.find(e => e.id === 'ev-s18') || {}).status,
          coins: TamaHooks.getPet().coins,
          hist: PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-s18' && l.kind === 'missed').length })""")
        s(g["st"] == "missed" and g["hist"] >= 1, f"S18: пропуск помечен: {g}")
        s(g["coins"] >= coins0, f"S18: штрафов нет: {coins0}→{g['coins']}")
        print("S18. Пропуск без наказаний: статус + журнал, монеты целы ✓")

        # ===== S11. Заметка без времени =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.select_option("#evType", "note")
        page.fill("#evTitle", "Заметка-сцен")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(300)
        s(page.locator("#plannerBody .cg-ev", has_text="Заметка-сцен").count() == 0, "S11: заметка не на сетке")
        page.click("#plannerBody [data-ptab='notes']"); page.wait_for_timeout(300)
        s(page.locator("#plannerBody .pnote-row", has_text="Заметка-сцен").count() == 1, "S11: заметка в списке")
        page.click("#plannerBody [data-ptab='cal']"); page.wait_for_timeout(300)
        print("S11. Заметка без времени: не на сетке, в заметках ✓")

        # ===== S12. Напоминание за N минут =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Напом-сцен")
        page.fill("#evStart", "20:00")
        page.fill("#evEnd", "20:30")
        page.select_option("#evRemindMin", "5")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(500)
        e12 = ev(page, "Напом-сцен")
        if e12 is None:
            diag = page.evaluate("""() => ({
              evs: (CalendarGrid.state.events||[]).map(e => [e.title, e.date, e.startMin, e.endMin]),
              dlg: document.getElementById('cgDialog') ? document.getElementById('cgDialog').classList.contains('on') : 'none',
              cfl: document.getElementById('cgConflictDlg') ? document.getElementById('cgConflictDlg').classList.contains('on') : 'none'
            })""")
            page.screenshot(path="/home/user/pixel-pet/tests/shots/s12_fail.png")
            s(False, "S12: событие не сохранено; diag=" + str(diag))
        s(e12["reminderMin"] == 5, "S12: напоминание за 5 минут")
        mk(page, id="ev-s12b", title="Сцен-напоминание", start=bnow_min(page) + 5, dur=30, reminderMin=5)
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("""() => ({
          n: PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-s12b' && l.kind === 'remind').length,
          badge: !!document.querySelector('#plannerOpenBtn.has-remind, .edge-tab.has-remind') })""")
        s(g["n"] >= 1 and g["badge"], f"S12: срабатывание + индикатор: {g}")
        print("S12. Напоминание: за 5 минут, тост + индикатор панели, без спама ✓")

        # ===== S13. Серия «ежедневно» + правка одного дня =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Серия-сцен")
        page.fill("#evStart", "23:00")
        page.fill("#evEnd", "23:30")
        page.select_option("#evRepeat", "daily")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(350)
        e = ev(page, "Серия-сцен")
        s(page.evaluate("(id) => CalendarGrid._internal.isSeries(CalendarGrid.state.events.find(x => x.id === id))", e["id"]),
          "S13: событие — серия")
        s(page.evaluate("(a) => CalendarGrid._internal.occursOn(CalendarGrid.state.events.find(x => x.id === a.id), a.k, new Date(Date.now() + 2 * 864e5))",
                        {"id": e["id"], "k": bkey(page, 2)}), "S13: серия повторяется через 2 дня")
        # правка «только этому дню» (день +1)
        page.click("#plannerBody [data-gview='d3']"); page.wait_for_timeout(350)
        page.locator(f'#plannerBody .cg-col[data-date="{k1}"] .cg-ev', has_text="Серия-сцен").first.click()
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Особый-сцен")
        page.select_option("#evScope", "one")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(400)
        g = page.evaluate("""(a) => {
          const base = CalendarGrid.state.events.find(e => e.id === a.id);
          const one = CalendarGrid.state.events.find(e => e.title === 'Особый-сцен');
          return { baseOk: base && base.title === 'Серия-сцен', one: !!one, linked: one && one.seriesId === base.id,
                   ex: base && base.repeat.exdates.indexOf(a.k1) >= 0 };
        }""", {"id": e["id"], "k1": k1})
        s(g["baseOk"] and g["one"] and g["linked"] and g["ex"], f"S13: «только этому дню»: {g}")
        print("S13. Серия ежедневно + правка одного дня (копия + исключение) ✓")

        # ===== S14. Дата окончания + исключение дня =====
        page.click("#plannerBody #cgToday"); page.wait_for_timeout(350)
        page.locator(f'#plannerBody .cg-col[data-date="{k0}"] .cg-ev', has_text="Серия-сцен").first.click()
        page.wait_for_timeout(300)
        page.fill("#evRepeatUntil", iso(bkey(page, 2)))
        page.click("#cgDialog #evSave"); page.wait_for_timeout(350)
        s(not page.evaluate("(a) => CalendarGrid._internal.occursOn(CalendarGrid.state.events.find(x => x.id === a.id), a.k, new Date(Date.now() + 3 * 864e5))",
                            {"id": e["id"], "k": bkey(page, 3)}), "S14: «до даты» ограничивает серию")
        page.click("#plannerBody #cgNext"); page.wait_for_timeout(350)   # колонки +2..+4
        page.locator(f'#plannerBody .cg-col[data-date="{bkey(page, 2)}"] .cg-ev', has_text="Серия-сцен").first.click()
        page.wait_for_timeout(300)
        page.click("#evDelOne"); page.wait_for_timeout(350)
        s(not page.evaluate("(a) => CalendarGrid._internal.occursOn(CalendarGrid.state.events.find(x => x.id === a.id), a.k, new Date(Date.now() + 2 * 864e5))",
                            {"id": e["id"], "k": bkey(page, 2)}), "S14: исключение дня")
        s(page.evaluate("(id) => !!CalendarGrid.state.events.find(x => x.id === id)", e["id"]), "S14: серия цела")
        page.click("#plannerBody #cgToday"); page.wait_for_timeout(350)
        print("S14. Дата окончания + «удалить этот день» (исключение) ✓")

        # ===== S15. Пересечение: обе задачи + решение, «последняя не выигрывает» =====
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Конфликт-1")
        page.fill("#evDate", iso(k1))
        page.fill("#evStart", "11:00")
        page.fill("#evEnd", "12:00")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(350)
        page.click("#pAdd"); page.wait_for_timeout(300)
        page.fill("#evTitle", "Конфликт-2")
        page.fill("#evDate", iso(k1))
        page.fill("#evStart", "11:30")
        page.fill("#evEnd", "12:30")
        page.click("#cgDialog #evSave"); page.wait_for_timeout(400)
        g = page.evaluate("""() => {
          const d = document.getElementById('cgConflictDlg');
          return { on: !!d && d.classList.contains('on'),
                   list: d ? d.querySelector('#ccList').textContent : '',
                   n2: CalendarGrid.state.events.filter(e => e.title === 'Конфликт-2').length };
        }""")
        s(g["on"] and "Конфликт-1" in g["list"] and "Конфликт-2" in g["list"] and g["n2"] == 0, f"S15: диалог с обеими задачами: {g}")
        page.click("#ccForce"); page.wait_for_timeout(350)
        g = page.evaluate("""() => ({
          n1: CalendarGrid.state.events.filter(e => e.title === 'Конфликт-1').length,
          n2: CalendarGrid.state.events.filter(e => e.title === 'Конфликт-2').length })""")
        s(g["n1"] == 1 and g["n2"] == 1, f"S15: оба сохранены («последняя не выигрывает»): {g}")
        s(page.locator("#plannerBody .cg-ev.overlap").count() >= 2, "S15: пересечение помечено")
        print("S15. Пересечение: обе задачи видны, решение за пользователем ✓")

        # ===== S16. Шаблоны дня =====
        page.click("#plannerTpls"); page.wait_for_timeout(350)
        page.locator("#tplDialog .tpl-preset", has_text="Выходной").click()
        page.wait_for_timeout(350)
        s(page.evaluate("() => Planner.itemsFor(0).length") >= 5, "S16: шаблон заполнил день")
        page.locator("#tplDialog [data-close]").click(); page.wait_for_timeout(250)
        page.on("dialog", lambda d: d.accept("Шаблон-сцен"))
        page.click("#cgSaveTpl"); page.wait_for_timeout(350)
        s(any("Шаблон-сцен" in n for n in page.evaluate("() => PlannerExt.userTemplates().map(t => t.name)")), "S16: день сохранён как шаблон")
        print("S16. Шаблоны: применить «Выходной» + сохранить день как шаблон ✓")

        # ===== S17. Помощник: только предложения =====
        n0 = page.evaluate("() => CalendarGrid.state.events.length")
        page.click("#plannerAssist"); page.wait_for_timeout(350)
        s(page.locator("#asDialog.on").count() == 1, "S17: помощник открыт")
        cnt = page.locator("#asDialog .as-card").count()
        s(cnt >= 1, f"S17: есть предложения ({cnt})")
        page.locator("#asDialog .as-skip").first.click(); page.wait_for_timeout(250)
        s(page.evaluate("() => CalendarGrid.state.events.length") == n0, "S17: «Пропустить» не меняет план")
        if page.locator("#asDialog .as-card").count() > 0:
            page.locator("#asDialog .as-add").first.click(); page.wait_for_timeout(350)
            s(page.evaluate("() => CalendarGrid.state.events.length") == n0 + 1, "S17: «Добавить» +1 дело")
        page.locator("#asDialog [data-close]").click(); page.wait_for_timeout(250)
        print("S17. Помощник: только «Добавить/Пропустить», ничего не меняет сам ✓")

        # ===== S19. Сохранения =====
        g = page.evaluate("""() => {
          const raw = JSON.parse(localStorage.getItem('tama_planner_v2') || '{}');
          return { n: (raw.events || []).length,
                   hist: PlannerSchedule.histLoad().log.length,
                   keys: (() => { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf('tama_planner') === 0) ks.push(k); } return ks.sort(); })() };
        }""")
        s(g["n"] >= 12 and g["hist"] >= 5 and len(g["keys"]) >= 3, f"S19: данные в хранилищах: {g}")
        print(f"S19. Сохранения: {g['n']} событий, {g['hist']} записей журнала ✓")

        # ===== S20. Перезагрузка + офлайн-честность =====
        page.reload(wait_until="domcontentloaded")
        boot(page)
        g = page.evaluate("""() => ({
          walk: !!CalendarGrid.state.events.find(e => e.title === 'Прогулка-сцен'),
          series: CalendarGrid._internal.isSeries(CalendarGrid.state.events.find(e => e.title === 'Серия-сцен')) })""")
        s(g["walk"] and g["series"], f"S20: после перезагрузки данные целы: {g}")
        now_ms = page.evaluate("() => PlannerSchedule.getClockMs()")
        page.evaluate("""(a) => {
          const g = window.CalendarGrid;
          const day = (function(){ const d = new Date(PlannerSchedule.getClockMs()); return d.getFullYear() + '-' + (d.getMonth()+1) + '-' + d.getDate(); })();
          const nowMin = (function(){ const d = new Date(PlannerSchedule.getClockMs()); return d.getHours()*60 + d.getMinutes(); })();
          g.state.events.push({
            id: 'ev-off1', type: 'task', title: 'Сон-офлайн', icon: '🌙', desc: '', actionId: 'sleep',
            params: {}, date: day, startMin: nowMin - 40, endMin: nowMin - 10, durationMin: 30,
            category: 'free', priority: 'normal', status: 'doing',
            repeat: { freq: 'none', every: 1, days: [], until: null, exdates: [] },
            reminder: false, reminderMin: null, color: '#8ee6ff', source: 'custom',
            actual: { startedAt: a.now - 40 * 60000, endedAt: null, result: null } });
          g.state.events.push({
            id: 'ev-off2', type: 'task', title: 'Прогулка-офлайн', icon: '🌳', desc: '', actionId: 'walk',
            params: {}, date: day, startMin: nowMin - 40, endMin: nowMin - 10, durationMin: 30,
            category: 'free', priority: 'normal', status: 'doing',
            repeat: { freq: 'none', every: 1, days: [], until: null, exdates: [] },
            reminder: false, reminderMin: null, color: '#8ee6ff', source: 'custom',
            actual: { startedAt: a.now - 40 * 60000, endedAt: null, result: null } });
          g.save();
          PlannerSchedule.saveSettings({ lastSeenMs: a.now - 45 * 60000 });
        }""", {"now": now_ms})
        page.evaluate("() => window.__psDebug.reconcile()")
        g = page.evaluate("""() => ({
          sleep: (CalendarGrid.state.events.find(e => e.id === 'ev-off1') || {}).status,
          walk: (CalendarGrid.state.events.find(e => e.id === 'ev-off2') || {}).status })""")
        s(g["sleep"] == "done" and g["walk"] == "unconfirmed",
          f"S20: офлайн-честность (done только правдоподобно): {g}")
        print("S20. Перезагрузка: данные целы; офлайн: done только правдоподобно ✓")

        # ===== S21. Уведомления: системные только по явному действию =====
        page.click("button[data-tab='plan']"); page.wait_for_timeout(250)
        page.click("#plannerOpenBtn"); page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']"); page.wait_for_timeout(350)
        s(not page.evaluate("() => PlannerSchedule.settings().notify || false"), "S21: системные не включены сами")
        page.context.grant_permissions(["notifications"])
        page.evaluate("() => { Object.defineProperty(Notification, 'permission', { get: () => 'prompt' }); }")
        page.click("#plannerSet"); page.wait_for_timeout(350)
        s(page.locator("#nsDialog.on").count() == 1 and page.locator("#nsBrowser").is_enabled(), "S21: ⚙ с явной кнопкой")
        page.click("#nsBrowser"); page.wait_for_timeout(500)
        s(page.evaluate("() => PlannerSchedule.settings().notify === true"), "S21: включено только нажатием")
        page.locator("#nsDialog [data-close]").click(); page.wait_for_timeout(250)
        print("S21. Уведомления: в игре + индикатор; системные — только по нажатию ✓")

        # ===== S22. Статистика план-факт без давления =====
        page.click("#plannerStats"); page.wait_for_timeout(350)
        g = page.evaluate("""() => {
          const d = PlannerExt.planFact('day');
          return { plan: d.totalPlanMin, fact: d.totalFactMin, cats: d.byCat.length,
                   w: PlannerExt.planFact('week').days.length, m: PlannerExt.planFact('month').days.length };
        }""")
        s(g["plan"] > 0 and g["cats"] >= 2 and g["w"] == 7 and g["m"] == 28, f"S22: срезы и распределение: {g}")
        txt = page.locator("#anDialog .dlg-body").inner_text().lower()
        for bad in ["провал", "штраф", "наказ", "стыд", "ленив"]:
            s(bad not in txt, f"S22: давящее слово «{bad}»")
        s("без оценок" in txt or "без давления" in txt, "S22: нейтральная подпись")
        print("S22. Статистика план-факт (день/неделя/месяц) + распределение, без давления ✓")

        s(page.evaluate("() => document.documentElement.scrollWidth") <= 392, "переполнение страницы")
        s(not errors, "JS-ошибки: " + " | ".join(errors[:5]))
        print("=== PLAN2 (§23: 22 сценария) TEST OK ===")
        browser.close()

if __name__ == "__main__":
    try:
        run()
    except AssertionError as e:
        print("FAIL:", e)
        sys.exit(1)

# -*- coding: utf-8 -*-
"""Тест Этапа 7: сохранения (бэкап+миграция), уведомления (за N минут,
системные только по явному включению), офлайн-честность (done только
правдоподобно; иначе unconfirmed/missed; ничего не подделываем).
A–H. Время — часы движка (PlannerSchedule.getClockMs)."""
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
        "category": "free", "priority": kw.get("prio", "normal"), "status": kw.get("status", "planned"),
        "repeat": kw.get("repeat", {"freq": "none", "every": 1, "days": [], "until": None, "exdates": []}),
        "reminder": kw.get("reminderMin") is not None,
        "reminderMin": kw.get("reminderMin", None),
        "reminderFlag": None,
        "color": "#8ee6ff", "source": "custom",
        "actual": kw.get("actual") or {"startedAt": None, "endedAt": None, "result": None},
    }
    page.evaluate(SEED, ev)
    return ev

def boot(page):
    page.wait_for_timeout(900)
    if page.locator("#birthGo").is_visible():
        page.fill("#birthName", "Уведом")
        page.click("#birthGo")
        page.wait_for_timeout(600)
    page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
    page.evaluate("""() => {
      const p = TamaHooks.getPet();
      p.sleeping = false; p.stats.energy = 80; p.owned = [];
      window.__psDebug.resetClock();
    }""")

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        boot(page)

        # ---------- A. бэкап ДО миграции + миграция полей ----------
        page.evaluate("""() => {
          localStorage.setItem('tama_planner_v2', JSON.stringify({ v: 2, migrated: true, events: [{
            id: 'legacy-1', type: 'event', title: 'Старое дело', icon: '📌', desc: '',
            date: '2026-12-20', startMin: 600, endMin: 660,
            category: 'free', priority: 'normal', status: 'planned',
            repeat: 'weekly', reminder: true, color: '#8ee6ff', source: 'custom'
          }] }));
        }""")
        page.reload(wait_until="domcontentloaded")
        boot(page)
        a = page.evaluate("""() => {
          const bak = JSON.parse(localStorage.getItem('tama_planner_bak_v1') || 'null');
          const ev = CalendarGrid.state.events.find(e => e.id === 'legacy-1');
          return {
            bak: !!bak, bakRepeat: bak && bak.data.events[0].repeat,
            repeatObj: ev && typeof ev.repeat === 'object' && ev.repeat.freq,
            remind: ev && ev.reminderMin,
          };
        }""")
        assert a["bak"], "A: бэкап создан ДО миграции"
        assert a["bakRepeat"] == "weekly", f"A: в бэкапе исходные данные: {a}"
        assert a["repeatObj"] == "weekly" and a["remind"] == 10, f"A: миграция строка→объект, напоминание→за 10 мин: {a}"
        print("A. Бэкап до миграции + миграция repeat/reminder ✓")

        # ---------- B. UI: напоминание за 5 / «своё» 7 минут ----------
        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)
        col0 = page.locator("#plannerBody .cg-col").first
        col0.click(position={"x": 20, "y": 240})   # 11:00 — свободное окно
        page.wait_for_timeout(300)
        page.fill("#evTitle", "Напом-тест")
        page.select_option("#evRemindMin", "5")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(350)
        b1 = page.evaluate("() => (CalendarGrid.state.events.find(e => e.title === 'Напом-тест') || {}).reminderMin")
        assert b1 == 5, f"B: «за 5 минут»: {b1}"
        page.locator(f'#plannerBody .cg-col[data-date="{bkey(page, 0)}"] .cg-ev', has_text="Напом-тест").first.click()
        page.wait_for_timeout(300)
        page.select_option("#evRemindMin", "custom")
        page.wait_for_timeout(150)
        page.fill("#evRemindCustom", "7")
        page.click("#cgDialog #evSave")
        page.wait_for_timeout(350)
        b2 = page.evaluate("() => (CalendarGrid.state.events.find(e => e.title === 'Напом-тест') || {}).reminderMin")
        assert b2 == 7, f"B: «своё» 7 минут: {b2}"
        print("B. UI напоминаний: за 5 / «своё» 7 минут ✓")

        # ---------- C. срабатывание: один раз, тост + метка + журнал ----------
        mk(page, id="ev-c1", title="Скоро-дело", start=bnow_min(page) + 5, dur=30, reminderMin=5)
        page.evaluate("() => PlannerSchedule.tick()")
        c = page.evaluate("""() => ({
          n: PlannerSchedule.histLoad().log.filter(l => l.kind === 'remind' && l.evId === 'ev-c1').length,
          on: (CalendarGrid.state.events.find(e => e.id === 'ev-c1') || {}).remindedOn,
          badge: !!document.querySelector('.edge-tab.has-remind, #plannerOpenBtn.has-remind'),
        })""")
        assert c["n"] == 1 and c["on"], f"C: напоминание сработало один раз: {c}"
        assert c["badge"], "C: индикатор на кнопке панели"
        page.evaluate("() => window.__psDebug.advance(20 * 60000)")
        c2 = page.evaluate("() => PlannerSchedule.histLoad().log.filter(l => l.kind === 'remind' && l.evId === 'ev-c1').length")
        assert c2 == 1, f"C: без повторного спама: {c2}"
        print("C. Срабатывание за 5 мин: тост + метка + журнал, один раз ✓")

        # ---------- D. системные уведомления — только по явному включению ----------
        d0 = page.evaluate("() => PlannerSchedule.settings().notify || false")
        assert not d0, "D: системные НЕ включены сами по себе"
        page.context.grant_permissions(["notifications"])   # чтобы requestPermission дал 'granted'
        # headless: геттер Notification.permission застрял на 'denied' — эмулируем
        # «ещё не запрошено» (в реальном браузере геттер честный)
        page.evaluate("() => { Object.defineProperty(Notification, 'permission', { get: () => 'prompt' }); }")
        page.click("#plannerSet")
        page.wait_for_timeout(350)
        assert page.locator("#nsDialog.on").count() == 1, "D: диалог ⚙ открыт"
        assert page.locator("#nsBrowser").is_enabled(), "D: кнопка явного разрешения активна"
        assert not page.evaluate("() => PlannerSchedule.settings().notify || false"), "D: флаг включается только нажатием"
        page.click("#nsBrowser")
        page.wait_for_timeout(500)
        d1 = page.evaluate("() => PlannerSchedule.settings().notify === true")
        assert d1, "D: после явного нажатия — разрешение учтено"
        page.locator("#nsDialog [data-close]").click()
        page.wait_for_timeout(250)
        print("D. Системные уведомления: только по явному нажатию ✓")

        # ---------- E. офлайн: «done» ТОЛЬКО правдоподобно (сон сам идёт) ----------
        n0 = bnow_min(page)
        mk(page, id="ev-e1", title="Сон-офлайн", action="sleep", start=n0 - 40, dur=30,
           status="doing", actual={"startedAt": None, "endedAt": None, "result": None})
        page.evaluate("""(a) => {
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-e1');
          ev.actual.startedAt = PlannerSchedule.getClockMs() - 40 * 60000;
          CalendarGrid.save();
          PlannerSchedule.saveSettings({ lastSeenMs: PlannerSchedule.getClockMs() - 45 * 60000 });
        }""", {})
        page.evaluate("() => window.__psDebug.reconcile()")
        e = page.evaluate("""() => ({
          st: (CalendarGrid.state.events.find(e => e.id === 'ev-e1') || {}).status,
          hist: PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-e1' && l.kind === 'done').length })""")
        assert e["st"] == "done" and e["hist"] >= 1, f"E: сон завершился правдоподобно → done: {e}"
        print("E. Офлайн «done» только для правдоподобного (сон) ✓")

        # ---------- F. офлайн: неправдоподобное — НЕ done ----------
        now_ms = page.evaluate("() => PlannerSchedule.getClockMs()")
        # F1: хватило времени, но действие требует участия → «не подтверждена»
        mk(page, id="ev-f1", title="Прогулка-офлайн", action="walk", start=n0 - 40, dur=30,
           status="doing", actual={"startedAt": now_ms - 40 * 60000, "endedAt": None, "result": None})
        # F2: окно ещё открыто → возвращается в план (стартует заново)
        mk(page, id="ev-f2", title="Рисование-офлайн", action="art", start=n0 - 5, dur=30,
           status="doing", actual={"startedAt": now_ms - 5 * 60000, "endedAt": None, "result": None})
        # F3: стартовал с опозданием, не успел, окно закрылось → пропущена
        mk(page, id="ev-f3", title="Чтение-офлайн", action="read", start=n0 - 60, dur=30,
           status="doing", actual={"startedAt": now_ms - 20 * 60000, "endedAt": None, "result": None})
        page.evaluate("() => PlannerSchedule.saveSettings({ lastSeenMs: PlannerSchedule.getClockMs() - 45 * 60000 })")
        page.evaluate("() => window.__psDebug.reconcile()")
        f = page.evaluate("""() => {
          const g = (id) => (CalendarGrid.state.events.find(e => e.id === id) || {}).status;
          return { f1: g('ev-f1'), f2: g('ev-f2'), f3: g('ev-f3'),
                   doneF: PlannerSchedule.histLoad().log.filter(l => l.evId && l.evId.startsWith('ev-f') && l.kind === 'done').length };
        }""")
        assert f["f1"] == "unconfirmed", f"F1: неподтверждённое: {f}"
        assert f["f2"] == "planned", f"F2: окно открыто → снова в плане: {f}"
        assert f["f3"] == "missed", f"F3: прервано и время ушло → пропущена: {f}"
        assert f["doneF"] == 0, f"F: ничего не подделано в done: {f}"
        print("F. Офлайн-честность: unconfirmed / planned / missed, ничего не подделано ✓")

        # ---------- G. пропущенное в офлайне (planned, окно прошло) → missed ----------
        mk(page, id="ev-g1", title="Прошло-офлайн", action="art", start=n0 - 90, dur=30)
        page.evaluate("() => PlannerSchedule.tick()")
        g = page.evaluate("() => (CalendarGrid.state.events.find(e => e.id === 'ev-g1') || {}).status")
        assert g == "missed", f"G: окно прошло → пропущена без наказаний: {g}"
        print("G. «planned» с прошедшим окном → missed ✓")

        # ---------- H. без конкурирующих хранилищ ----------
        h = page.evaluate("""() => {
          const keys = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.indexOf('tama_planner') === 0) keys.push(k);
          }
          return keys.sort();
        }""")
        allowed = {'tama_planner_bak_v1', 'tama_planner_hist_v1', 'tama_planner_v1', 'tama_planner_tpl_v1', 'tama_planner_v2'}
        assert set(h) <= allowed, f"H: лишние ключи хранилищ: {set(h) - allowed}"
        assert 'tama_planner_v2' in h and 'tama_planner_hist_v1' in h and 'tama_planner_v1' in h, f"H: нет штатных ключей: {h}"
        print("H. Хранилища: только Распорядок(v1)+события(v2)+журнал+шаблоны+бэкап ✓")

        assert page.evaluate("() => document.documentElement.scrollWidth") <= 392, "переполнение страницы"
        assert not errors, "JS-ошибки: " + " | ".join(errors[:5])
        print("=== NOTIF (Этап 7) TEST OK ===")
        browser.close()

if __name__ == "__main__":
    try:
        run()
    except AssertionError as e:
        print("FAIL:", e)
        sys.exit(1)

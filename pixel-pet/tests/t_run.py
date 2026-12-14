# -*- coding: utf-8 -*-
"""Тест Этапа 5: питомец сам выполняет дела по расписанию.
A–I: автостарт, завершение, пропуск без наказаний, конфликт «сон vs дело»,
очередь (последняя не выигрывает), «нужен предмет», фоновые параллельно,
визуально различимые статусы, сохранение ручного решения."""
import re, sys, datetime
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8000/"
errors = []

SEED = """(ev) => {
  const g = window.CalendarGrid;
  if (g.state.events.some(x => x.id === ev.id)) return 'dup';
  g.state.events.push(ev);
  g.save();
  window.PlannerSchedule.tick();
  return 'ok';
}"""

def clock(page):
    """текущее «виртуальное» время движка (с учётом смещения тестов)"""
    ms = page.evaluate("() => PlannerSchedule.getClockMs()")
    d = datetime.datetime.fromtimestamp(ms / 1000)
    return d

def mk(page, **kw):
    """создать событие относительно ВИРТУАЛЬНЫХ часов движка"""
    d = clock(page)
    date = f"{d.year}-{d.month}-{d.day}"
    nmin = d.hour * 60 + d.minute
    sm = nmin if kw.get("start") is None else kw["start"]
    ev = {
        "id": kw["id"], "type": kw.get("type", "task"), "title": kw["title"],
        "icon": kw.get("icon", "📌"), "desc": "", "actionId": kw.get("action", None),
        "params": kw.get("params", {}), "date": date,
        "startMin": sm, "endMin": sm + kw.get("dur", 30), "durationMin": kw.get("dur", 30),
        "category": "free", "priority": "normal", "status": kw.get("status", "planned"),
        "repeat": "none", "reminder": False, "color": "#8ee6ff", "source": "custom",
        "actual": {"startedAt": None, "endedAt": None, "result": None},
    }
    page.evaluate(SEED, ev)
    return ev, nmin

def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
        page.on("pageerror", lambda e: errors.append("MAIN " + str(e)))
        page.on("console", lambda m: errors.append("MAIN " + m.text[:160]) if m.type == "error" else None)

        page.goto(URL, wait_until="domcontentloaded")
        page.wait_for_timeout(1000)
        if page.locator("#birthGo").is_visible():
            page.fill("#birthName", "Расписание")
            page.click("#birthGo")
            page.wait_for_timeout(600)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")

        # питомец бодр, с полными силами; движок подписан на tick()
        page.evaluate("""() => {
          const p = TamaHooks.getPet();
          p.sleeping = false; p.stats.energy = 80; p.owned = ['tv', 'stereo'];
          window.__psDebug.resetClock();
        }""")

        # ---------- A. автостарт + HUD + журнал ----------
        ev1, nmin = mk(page, id="ev-t1", title="Прогулка", icon="🌳", action="walk",
                       params={"goal": "парк"}, start=None, dur=30)
        st_a = page.evaluate("() => CalendarGrid.state.events.find(e => e.id === 'ev-t1').status")
        assert st_a == "doing", f"A: статус после наступления времени: {st_a}"
        assert page.locator("#psHud.on").is_visible(), "A: HUD прогресса не показан"
        hud = page.locator("#psHudTxt").inner_text()
        assert "Прогулка" in hud, f"A: подпись HUD: {hud}"
        started = page.evaluate("() => PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-t1' && l.kind === 'started').length")
        assert started >= 1, "A: журнал: нет записи started"
        print("A. Автостарт: статус doing, HUD «Прогулка», журнал started ✓")

        # ---------- B. завершение по длительности ----------
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        b = page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-t1');
          const done = PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-t1' && l.kind === 'done');
          return { status: ev.status, ended: ev.actual.endedAt, fact: done.length && done[done.length - 1].factMin,
                   hud: document.getElementById('psHud').classList.contains('on') };
        }""")
        assert b["status"] == "done", f"B: статус: {b['status']}"
        assert b["ended"], "B: нет actual.endedAt"
        assert b["fact"] is not None and b["fact"] >= 30, f"B: factMin: {b['fact']}"
        assert not b["hud"], "B: HUD не скрыт после завершения"
        print("B. Завершение: done, factMin в журнале, HUD скрыт ✓")

        # ---------- C. пропуск БЕЗ наказаний ----------
        ev3, _ = mk(page, id="ev-t3", title="Творчество", icon="🎨", action="art",
                    start=clock(page).hour * 60 + clock(page).minute - 60, dur=30)
        c = page.evaluate("""() => {
          const before = JSON.stringify(TamaHooks.getPet().stats);
          PlannerSchedule.tick();
          const after = JSON.stringify(TamaHooks.getPet().stats);
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-t3');
          return { status: ev.status, same: before === after,
                   missed: PlannerSchedule.histLoad().log.filter(l => l.evId === 'ev-t3' && l.kind === 'missed').length };
        }""")
        assert c["status"] == "missed", f"C: статус: {c['status']}"
        assert c["same"], "C: пропуск изменил потребности (наказание запрещено)"
        assert c["missed"] >= 1, "C: журнал: нет записи missed"
        print("C. Пропуск: missed, потребности не тронуты, журнал ✓")

        # ---------- D. конфликт «сон vs прогулка»: обе задачи + решение ----------
        page.evaluate("() => { TamaHooks.getPet().sleeping = true; }")
        ev4, nmin4 = mk(page, id="ev-t4", title="Вечерняя прогулка", icon="🌳", action="walk",
                        start=None, dur=30)
        d = page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-t4');
          return { status: ev.status, dlg: document.getElementById('psConflict').classList.contains('on'),
                   why: document.getElementById('pscWhy').textContent,
                   both: document.getElementById('pscBoth').textContent,
                   n: CalendarGrid.state.events.length };
        }""")
        assert d["status"] == "conflict", f"D: статус: {d['status']}"
        assert d["dlg"], "D: диалог конфликта не показан"
        assert "спит" in d["why"], f"D: причина: {d['why']}"
        assert "Вечерняя прогулка" in d["both"] and "Сон" in d["both"], f"D: не обе задачи: {d['both']}"
        n_before = d["n"]
        for bid in ("pscPostpone", "pscSkip", "pscManual", "pscLater"):
            assert page.locator(f"#{bid}").is_visible(), f"D: нет кнопки #{bid}"
        page.click("#pscPostpone")   # «Перенести на 30 минут»
        d2 = page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-t4');
          return { status: ev.status, start: ev.startMin, n: CalendarGrid.state.events.length };
        }""")
        assert d2["status"] == "postponed", f"D: после переноса: {d2['status']}"
        assert d2["start"] == nmin4 + 30, f"D: время не +30: {d2['start']} vs {nmin4 + 30}"
        assert d2["n"] == n_before, "D: дело удалилось (запрещено)"
        print("D. Конфликт: обе задачи, 4 кнопки, перенос +30, ничего не удалено ✓")

        # ---------- I. ручное решение сохраняется после перезагрузки ----------
        page.reload(wait_until="domcontentloaded")
        page.wait_for_timeout(1200)
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        i = page.evaluate("""() => {
          const raw = JSON.parse(localStorage.getItem('tama_planner_v2') || '{}');
          const ev4 = (raw.events || []).find(e => e.id === 'ev-t4');
          const ev1 = (raw.events || []).find(e => e.id === 'ev-t1');
          return { s4: ev4 && ev4.status, st4: ev4 && ev4.startMin, s1: ev1 && ev1.status };
        }""")
        assert i["s4"] == "postponed", f"I: перенос не сохранился: {i['s4']}"
        assert i["st4"] == nmin4 + 30, f"I: время переноса: {i['st4']} vs {nmin4 + 30}"
        assert i["s1"] == "done", f"I: завершённое дело: {i['s1']}"
        print("I. Перезагрузка: перенос и завершения сохранены ✓")

        # ---------- E. очередь: «последняя выигрывает» запрещено ----------
        page.evaluate("() => { TamaHooks.getPet().sleeping = false; TamaHooks.getPet().stats.energy = 80; }")
        mk(page, id="ev-e1", title="Прогулка1", icon="🌳", action="walk", start=None, dur=30)
        mk(page, id="ev-e2", title="Зарядка2", icon="💪", action="fitness", start=None, dur=30)
        e1 = page.evaluate("""() => ({
          a: CalendarGrid.state.events.find(e => e.id === 'ev-e1').status,
          b: CalendarGrid.state.events.find(e => e.id === 'ev-e2').status })""")
        assert e1["a"] == "doing", f"E: первая: {e1['a']}"
        assert e1["b"] == "waiting", f"E: вторая ждёт очередь: {e1['b']}"
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")
        e2 = page.evaluate("""() => ({
          a: CalendarGrid.state.events.find(e => e.id === 'ev-e1').status,
          b: CalendarGrid.state.events.find(e => e.id === 'ev-e2').status })""")
        assert e2["a"] == "done", f"E: первая завершилась: {e2['a']}"
        assert e2["b"] == "doing", f"E: вторая стартовала из очереди: {e2['b']}"
        print("E. Очередь: первая выполняется, вторая ждёт и стартует после ✓")

        # ---------- F. невозможное: нужен предмет ----------
        page.evaluate("() => { TamaHooks.getPet().owned = []; }")
        mk(page, id="ev-f1", title="Кино", icon="🎬", action="film", start=None, dur=60)
        f = page.evaluate("""() => {
          const ev = CalendarGrid.state.events.find(e => e.id === 'ev-f1');
          return { status: ev.status, dlg: document.getElementById('psConflict').classList.contains('on'),
                   why: document.getElementById('pscWhy').textContent };
        }""")
        assert f["status"] == "conflict" and f["dlg"], "F: нет конфликта по предмету"
        assert "Телевизор" in f["why"], f"F: причина: {f['why']}"
        page.click("#pscLater")   # «Решу позже» — остаётся ждать решения
        f2 = page.evaluate("() => CalendarGrid.state.events.find(e => e.id === 'ev-f1').status")
        assert f2 == "conflict", f"F: после «Решу позже»: {f2}"
        print("F. Нужен предмет: конфликт «Нужен предмет: Телевизор», ждёт решения ✓")

        # ---------- G. фоновые идут параллельно ----------
        page.evaluate("() => { TamaHooks.getPet().owned = ['tv', 'stereo']; }")
        page.evaluate("() => CalendarGrid.setStatus('ev-t4', 'cancelled')")  # отмена — решение пользователя
        page.evaluate("() => window.__psDebug.advance(31 * 60000)")  # завершить «Зарядка2» из E
        mk(page, id="ev-g1", title="Музыка", icon="🎵", action="music", start=None, dur=30)
        mk(page, id="ev-g2", title="Чтение", icon="📕", action="read", start=None, dur=30)
        g = page.evaluate("""() => ({
          a: CalendarGrid.state.events.find(e => e.id === 'ev-g1').status,
          b: CalendarGrid.state.events.find(e => e.id === 'ev-g2').status })""")
        assert g["a"] == "doing" and g["b"] == "doing", f"G: параллельность: музыка={g['a']}, чтение={g['b']}"
        print("G. Фоновые: музыка и чтение выполняются параллельно ✓")

        # ---------- H. статусы визуально различимы ----------
        statuses = ["planned", "waiting", "doing", "done", "missed", "postponed", "cancelled", "conflict", "unconfirmed"]
        d = clock(page) + datetime.timedelta(days=1)
        tdate = f"{d.year}-{d.month}-{d.day}"
        for s in statuses:
            page.evaluate("""(o) => {
              const g = window.CalendarGrid;
              g.state.events.push({ id: 'ev-st-' + o.s, type: 'event', title: 'Статус ' + o.s, icon: '📌', desc: '',
                actionId: null, params: {}, date: o.date, startMin: 600, endMin: 630, durationMin: 30,
                category: 'free', priority: 'normal', status: o.s, repeat: 'none', reminder: false,
                color: '#8ee6ff', source: 'custom', actual: { startedAt: null, endedAt: null, result: null } });
              g.save();
            }""", {"s": s, "date": tdate})
        page.click("button[data-tab='plan']")
        page.wait_for_timeout(250)
        page.click("#plannerOpenBtn")
        page.wait_for_timeout(350)
        page.click("#plannerBody [data-view='grid']")
        page.wait_for_timeout(350)
        page.evaluate("() => { CalendarGrid.state.gview = 'd3'; CalendarGrid.state.startOffset = 0; Planner.render(); }")
        page.wait_for_timeout(350)
        h = page.evaluate("""() => {
          const out = {};
          ['planned','waiting','doing','done','missed','postponed','cancelled','conflict','unconfirmed'].forEach(s => {
            const el = document.querySelector('.cg-ev.st-' + s);
            if (!el) { out[s] = null; return; }
            const cs = getComputedStyle(el);
            out[s] = { opacity: parseFloat(cs.opacity), shadow: cs.boxShadow, border: cs.borderTopStyle,
                       anim: cs.animationName, bg: cs.backgroundColor };
          });
          return out;
        }""")
        for s in statuses:
            assert h[s] is not None, f"H: нет карточки st-{s}"
        op = {s: h[s]["opacity"] for s in statuses}
        assert op["planned"] == 1.0, f"H: planned {op['planned']}"
        assert op["done"] > op["missed"] > op["cancelled"], f"H: прозрачности done/missed/cancelled: {op}"
        assert len(set(op.values())) >= 4, f"H: статусы не различимы: {op}"
        assert h["doing"]["anim"] == "psPulse" and h["doing"]["shadow"] != "none", "H: doing без анимации/подсветки"
        assert h["conflict"]["shadow"] != "none", "H: conflict без подсветки"
        assert h["waiting"]["border"] == "dashed" and h["unconfirmed"]["border"] == "dashed", "H: пунктир не на месте"
        assert h["postponed"]["bg"] != h["planned"]["bg"], "H: postponed цветом не отличается"
        print("H. Статусы: 9 карточек, прозрачность/анимация/пунктир/цвета различаются ✓")

        assert not errors, "JS-ошибки: " + " | ".join(errors[:5])
        print("=== SCHEDULE (Этап 5) TEST OK ===")
        browser.close()

if __name__ == "__main__":
    try:
        run()
    except AssertionError as e:
        print("FAIL:", e)
        sys.exit(1)

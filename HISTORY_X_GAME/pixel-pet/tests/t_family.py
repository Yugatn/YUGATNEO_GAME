# -*- coding: utf-8 -*-
"""Тест Этап 11 (Семья, §19): отношения, дети, наследование, древо поколений."""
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
            page.fill("#birthName", "Семьянин")
            page.click("#birthGo")
            page.wait_for_timeout(600)

        # взросление до «Взрослый» (periodOf: adult = 260ч + 800xp)
        page.evaluate("() => { const p = TamaHooks.getPet(); p.xp = 850; p.born = Date.now() - 270*3600e3; TamaHooks.renderAll(); }")
        page.evaluate("() => { Helper.suggestTour = () => {}; const m=document.getElementById('modal'); if (m) m.classList.remove('on'); TamaHooks.addCoins(500); }")
        page.wait_for_timeout(300)

        # === A. Семейный центр открывается, без друга — подсказка ===
        page.click("#panel-home [data-act='family']")
        page.wait_for_timeout(400)
        assert page.locator("#fmDialog.on").count() == 1, "семейный центр открыт"
        assert "познакомьтесь" in page.locator("#fmDialog .dlg-body").inner_text().lower(), "подсказка про друга"
        page.click("#fmClose")
        page.wait_for_timeout(200)
        print("A. Семейный центр открыт, подсказка про друга ✓")

        # === B. Друг → создание семьи (порог доверия 55%) ===
        page.click("#panel-home [data-act='meet']")
        page.wait_for_timeout(500)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        fname = page.evaluate("() => TamaHooks.getPet().friendCtx.friend.name")
        page.evaluate("() => { TamaHooks.getPet().friendCtx.friend.trust = 60; }")
        page.click("#panel-home [data-act='family']")
        page.wait_for_timeout(300)
        assert page.locator("#fmCreate").is_enabled(), "кнопка создания семьи активна"
        page.click("#fmCreate")
        page.wait_for_timeout(400)
        fam = page.evaluate("() => TamaHooks.getPet().family")
        assert fam["partner"] == fname and fam["status"] == "married" and fam["love"] == 50, f"семья: {fam}"
        print(f"B. Семья с {fname} создана (love 50) ✓")

        # === C. Отношения: ужин ×2 + подарок ×2 (предел любви 30/день) ===
        coins0 = page.evaluate("() => TamaHooks.getPet().coins")
        page.click("#fmDinner"); page.wait_for_timeout(250)
        page.click("#fmDinner"); page.wait_for_timeout(250)
        page.click("#fmGift"); page.wait_for_timeout(250)
        page.click("#fmGift"); page.wait_for_timeout(250)
        fam = page.evaluate("() => TamaHooks.getPet().family")
        coins1 = page.evaluate("() => TamaHooks.getPet().coins")
        assert fam["love"] == 80 and fam["loveDay"] == 30, f"любовь с пределом: love {fam['love']}, день {fam['loveDay']}"
        assert coins0 - coins1 == 70, f"траты 70◉: {coins0} → {coins1}"
        print(f"C. Любовь 50→80 (предел 30/день), монеты {coins0}→{coins1} ✓")

        # === D. Ребёнок: имя, черта, забота, навыки родителя ===
        page.click("#fmDialog .fm-tab[data-t='kids']")
        page.wait_for_timeout(250)
        page.click("#fmAddChild")
        page.wait_for_timeout(400)
        page.evaluate("() => { const m=document.getElementById('modal'); if (m) m.classList.remove('on'); }")
        child = page.evaluate("() => TamaHooks.getPet().family.children[0]")
        assert child["name"] and child["trait"]["id"] and child["care"] == 10, f"ребёнок: {child}"
        legacy = page.evaluate("() => TamaHooks.getPet().family.child")
        assert legacy == child["name"], "легаси-поле child синхронизировано"
        sk0 = page.evaluate("() => Object.assign({}, TamaHooks.getPet().skills)")
        page.click("[data-play='0']"); page.wait_for_timeout(250)
        page.click("[data-teach='0']"); page.wait_for_timeout(250)
        child = page.evaluate("() => TamaHooks.getPet().family.children[0]")
        sk1 = page.evaluate("() => TamaHooks.getPet().skills")
        assert child["care"] == 26, f"забота 10+8+8: {child['care']}"
        assert sk1["empathy"] - sk0["empathy"] == 2 and sk1["focus"] - sk0["focus"] == 2, "навыки родителя +2/+2"
        print(f"D. Ребёнок {child['name']} ({child['trait']['icon']}): забота {child['care']}%, навыки родителя +2 ✓")

        # === E. Древо: текущее поколение (питомец + партнёр + ребёнок) ===
        page.click("#fmDialog .fm-tab[data-t='tree']")
        page.wait_for_timeout(250)
        nodes = page.locator("#fmDialog .fm-node").count()
        assert nodes == 3, f"узлы текущего поколения: {nodes}"
        assert "Семьянин" in page.locator("#fmDialog .dlg-body").inner_text()
        print("E. Древо: питомец + партнёр + ребёнок ✓")

        # === F. Наследие: забота 50%+ → бонус; перерождение с наследником ===
        page.click("#fmDialog .fm-tab[data-t='heir']")
        page.wait_for_timeout(250)
        txt = page.locator("#fmDialog .dlg-body").inner_text()
        assert "станет доступно" in txt, "бонус пока недоступен (забота 26%)"
        page.evaluate("() => { TamaHooks.getPet().family.children[0].care = 60; }")
        page.click("#fmDialog .fm-tab[data-t='tree']")
        page.wait_for_timeout(150)
        page.click("#fmDialog .fm-tab[data-t='heir']")
        page.wait_for_timeout(250)
        txt = page.locator("#fmDialog .dlg-body").inner_text()
        assert "+10%" in txt and "✅" in txt, "бонус наследника активен"
        page.click("#fmClose")
        page.wait_for_timeout(200)
        trait_id = child["trait"]["id"]
        page.evaluate("() => { TamaHooks.getPet().coins = 1000; }")
        sk0 = page.evaluate("() => TamaHooks.getPet().skills[%r] || 0" % trait_id)
        exp_sk = page.evaluate("() => { const p = TamaHooks.getPet(); const r = Strategy.legacyRatio(p); return Math.round((p.skills[%r] || 0) * r) + 5; }" % trait_id)
        # достижения могут выдать монеты при renderAll — глушим для точной арифметики
        page.evaluate("() => { if (window.Badges) Badges.check = () => {}; }")
        page.evaluate("() => { const d = Birth.random(); d.name = 'Наследник'; TamaHooks.reincarnate(d); }")
        page.wait_for_timeout(500)
        after = page.evaluate("() => { const p = TamaHooks.getPet(); return { coins: p.coins, gen: p.generation, tree: p.tree.length, fam: !!p.family, sk: p.skills[%r] || 0 }; }" % trait_id)
        assert after["gen"] == 2, f"поколение 2: {after}"
        assert after["coins"] == 520 + 52, f"520 наследства + 52 бонус: {after['coins']}"
        assert after["sk"] == exp_sk, f"черта +5 к навыку: {sk0} → {after['sk']} (ожидалось {exp_sk})"
        assert after["tree"] >= 3 and after["fam"], "древо сохранено, семья пережила перерождение"
        print(f"F. Наследие: пок. 2, монеты {after['coins']} (520+52), черта +5, древо {after['tree']} узлов ✓")

        # === G. Пассивный эффект любви ===
        page.evaluate("() => { TamaHooks.getPet().family.love = 85; }")
        mood0 = page.evaluate("() => TamaHooks.getPet().stats.mood")
        page.evaluate("() => Family.applyTick(2)")
        mood1 = page.evaluate("() => TamaHooks.getPet().stats.mood")
        assert mood1 > mood0, f"настроение от любви: {mood0} → {mood1}"
        print(f"G. Любовь 85% греет настроение: {mood0:.1f}→{mood1:.1f} ✓")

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

        page.screenshot(path=os.path.join(SHOTS, "39-family.png"), full_page=False)
        browser.close()

run()
hard = [e for e in errors if not re.match(r"MAIN sw\.js|Failed to load resource|Manifest|telegram|fonts", e)]
if hard:
    print("ЖЁСТКИЕ ОШИБКИ:", hard[:5])
    sys.exit(1)
print("=== FAMILY (Этап 11) TEST OK ===")

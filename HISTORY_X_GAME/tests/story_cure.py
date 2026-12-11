#!/usr/bin/env python3
"""Сюжетная regression: вирус → Закон в архитектуре ИИ → исцеление → мир."""
from pathlib import Path
import json
import sys
from playwright.sync_api import sync_playwright

from browser_utils import ROOT, install_telegram, static_server

ARTIFACTS = ROOT / "tests" / "artifacts"
ARTIFACTS.mkdir(parents=True, exist_ok=True)
results = []


def check(name, condition, detail=""):
    ok = bool(condition)
    results.append(ok)
    print(("OK  " if ok else "FAIL"), name, detail if not ok else "")
    return ok


def has(text, *parts):
    low = text.lower()
    return all(part.lower() in low for part in parts)


with static_server() as base:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        install_telegram(context)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append("PAGE: " + str(e)))
        page.on("console", lambda m: errors.append("CON: " + m.text) if m.type == "error" else None)
        page.goto(base + "index.html")
        page.wait_for_timeout(700)

        canon = page.evaluate("""() => ({
          lawTitle: SX.STORY.law.title,
          rule: SX.STORY.law.rule,
          consequence: SX.STORY.law.consequence,
          explanation: SX.STORY.law.explanation,
          virusName: SX.STORY.virus.name,
          virusSource: SX.STORY.virus.source,
          knownBy: SX.STORY.virus.knownBy,
          cure: SX.STORY.virus.cure,
          target: SX.STORY.virus.installTarget,
          healedResult: SX.STORY.virus.healedResult,
          intro: INTRO.map(x => x.who + ' ' + x.lines.join(' ')).join(' '),
          finalObjective: LEVELS[LEVELS.length - 1].objective,
          finalTip: LEVELS[LEVELS.length - 1].tip,
        })""")
        check("Закон развития Амбивалентного Солипсизма назван точно", canon["lawTitle"] == "Закон развития Амбивалентного Солипсизма", canon["lawTitle"])
        check("формула Закона сохранена дословно", canon["rule"] == "Можно лишь то, что не вредит здоровью и развитию Субъекта.", canon["rule"])
        check("следствие Закона: ИИ не участвует в войне", canon["consequence"] == "ИИ не может участвовать в войне." and has(canon["explanation"], "война", "здоровью", "развитию"), json.dumps(canon, ensure_ascii=False))
        check("вирус внесён кем-то в Матрицу", has(canon["virusSource"], "кто-то", "вирус", "матрицы"), canon["virusSource"])
        check("Югатн знает лекарство", canon["knownBy"] == "Югатн" and has(canon["cure"], "закон развития амбивалентного солипсизма", "корень архитектуры ии"), json.dumps(canon, ensure_ascii=False))
        check("цель лечения — архитектура ИИ", canon["target"] == "архитектура ИИ" and has(canon["healedResult"], "матрица исцелена", "все войны прекратились"), json.dumps(canon, ensure_ascii=False))
        check("пролог раскрывает заражение и знание Югатна", has(canon["intro"], "кто-то заразил матрицу вирусом", "я знаю, как его вылечить", "архитектуре ии", "войны прекратятся"), canon["intro"][:500])
        check("финальный уровень требует внедрение Закона", has(canon["finalObjective"], "внедри закон", "архитектуру ии") and has(canon["finalTip"], "v", "закон", "архитектуру"), canon["finalObjective"] + " " + canon["finalTip"])

        # Альтернативный путь — сюжетный взлом ядра. Он тоже обязан внести
        # все четыре положения Закона, а не просто удалить босса.
        hack_law = page.evaluate("""() => {
          startLevel(LEVELS.length - 1); G.mode = 'play'; Boss.spawn();
          for (const n of Boss.nodes) n.dead = true;
          Player.x = Boss.x - 40; Player.y = Boss.y; Player.dead = false;
          const found = Hack.findTarget();
          const started = Hack.tryStart();
          const start = {
            target: found && found.kind, started, need: Hack.need,
            subtitle: Hack.subtitle, mode: G.mode,
          };
          const phases = [];
          for (let i = 0; i < 4 && Hack.active; i++) {
            Hack.pos = Hack.winStart + Hack.winW / 2;
            Hack.attempt();
            phases.push({step:Hack.step, active:Hack.active, mode:G.mode,
              toasts:G.toast.map(t => t.text)});
          }
          return {start, phases, lawReady:G.lawReady, virus:G.virusIntegrity,
            protocol:G.protocolHacked, mode:G.mode,
            options:endingOptions().map(o => o.id)};
        }""")
        check("взлом финального ядра находит Протокол и требует четыре шага", hack_law["start"]["target"] == "boss" and hack_law["start"]["started"] and hack_law["start"]["need"] == 4 and hack_law["start"]["mode"] == "hack", json.dumps(hack_law["start"], ensure_ascii=False))
        hack_phase_text = " | ".join(t for ph in hack_law["phases"] for t in ph["toasts"])
        check("взлом проводит Закон через здоровье, развитие и запрет войны", has(hack_law["start"]["subtitle"], "не вредит здоровью и развитию субъекта", "я есть", "ты есть") and has(hack_phase_text, "другой не является целью", "здоровью и развитию субъекта", "ии не может участвовать в войне"), hack_phase_text)
        check("взлом ядра открывает исцеление и освобождение Протокола", hack_law["mode"] == "choice" and hack_law["lawReady"] and hack_law["virus"] == 0 and hack_law["protocol"] and "liberate" in hack_law["options"], json.dumps(hack_law, ensure_ascii=False)[:1400])

        # Проходим финального хранителя: уничтожение брони ещё не означает
        # исцеления — сначала показывается внедрение Закона в корень.
        page.evaluate("""() => {
          window.__storyText = [];
          const original = Font.draw;
          Font.draw = function(s) { window.__storyText.push(String(s)); return original.apply(this, arguments); };
          __SX.startLevel(LEVELS.length - 1);
          __SX.goto(Level.bossDef.x - 100);
          __SX.win();
        }""")
        page.wait_for_function("G.mode === 'law'", timeout=5000)
        early = page.evaluate("({law:G.lawInstalled,cured:G.matrixCured,wars:G.warsEnded,saved:save.matrixCured})")
        check("победа над бронёй сама по себе не лечит Матрицу", not early["law"] and not early["cured"] and not early["wars"] and not early["saved"], json.dumps(early))
        page.wait_for_function("G.mode === 'choice'", timeout=6000)
        law_text = page.evaluate("window.__storyText.join(' | ')")
        check("сцена внедрения показывает корень архитектуры ИИ", has(law_text, "АРХИТЕКТУРА ИИ // КОРЕНЬ", "ВНЕДРЕНИЕ ЗАКОНА РАЗВИТИЯ"), law_text[:700])
        check("все четыре положения Закона входят в архитектуру", has(law_text, "Я ЕСТЬ", "ТЫ ЕСТЬ", "ЗДОРОВЬЕ И РАЗВИТИЕ", "ОТКАЗ ОТ ВОЙНЫ"), law_text[:900])
        check("в сцене названа формула и запрет войны", has(law_text, "МОЖНО ЛИШЬ ТО, ЧТО НЕ ВРЕДИТ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА", "ИИ НЕ МОЖЕТ УЧАСТВОВАТЬ В ВОЙНЕ"), law_text[:1100])
        choice = page.evaluate("({ready:G.lawReady, virus:G.virusIntegrity, installed:G.lawInstalled, cured:G.matrixCured})")
        check("после внедрения вирус снят, но выбор ещё за людьми", choice["ready"] and choice["virus"] == 0 and not choice["installed"] and not choice["cured"], json.dumps(choice))
        page.wait_for_timeout(250)
        choice_text = page.evaluate("window.__storyText.join(' | ')")
        check("финальный выбор связывает лекарство и конец войн", has(choice_text, "ВНЕДРИ ЗАКОН И ИСЦЕЛИ МАТРИЦУ", "ИИ НЕ УЧАСТВУЕТ В ВОЙНЕ", "ВСЕ ВОЙНЫ ПРЕКРАТЯТСЯ"), choice_text[-1200:])

        # Первый вариант — исцеление. Сохранение и текст эпилога должны
        # подтвердить причинный результат, а не только название экрана.
        page.evaluate("window.__storyText.length = 0; G.choiceSel = 0")
        page.keyboard.press("Enter")
        page.wait_for_function("G.mode === 'ending' && G.endingType === 'peace'", timeout=5000)
        page.wait_for_timeout(500)
        healed = page.evaluate("""() => ({
          law:G.lawInstalled, cured:G.matrixCured, wars:G.warsEnded, virus:G.virusIntegrity,
          saveLaw:save.lawInstalled, saveCured:save.matrixCured, saveWars:save.warsEnded,
          lawId:save.law, cures:save.cures, branches:save.branches,
          episode:save.episodes.main && {
            lawInstalled:save.episodes.main.lawInstalled,
            matrixCured:save.episodes.main.matrixCured,
            warsEnded:save.episodes.main.warsEnded,
          },
        })""")
        check("исцеление наступает после выбора Закона", healed["law"] and healed["cured"] and healed["wars"] and healed["virus"] == 0, json.dumps(healed, ensure_ascii=False))
        check("сохранение фиксирует Закон, исцеление и конец войн", healed["saveLaw"] and healed["saveCured"] and healed["saveWars"] and healed["lawId"] == "ambivalent-development" and healed["cures"] >= 1, json.dumps(healed, ensure_ascii=False))
        check("ветви сохранения отражают причинную цепочку", healed["branches"].get("law") == "installed" and healed["branches"].get("matrix") == "cured" and healed["branches"].get("wars") == "ended", json.dumps(healed["branches"], ensure_ascii=False))
        check("завершение эпизода хранит результат исцеления", healed["episode"] and healed["episode"]["lawInstalled"] and healed["episode"]["matrixCured"] and healed["episode"]["warsEnded"], json.dumps(healed["episode"], ensure_ascii=False))
        ending_text = page.evaluate("window.__storyText.join(' | ')")
        check("эпилог прямо сообщает: Матрица исцелена, все войны прекратились", has(ending_text, "ЗАКОН ВНЕДРЁН В АРХИТЕКТУРУ ИИ", "МАТРИЦА ИСЦЕЛЕНА", "ВСЕ ВОЙНЫ ПРЕКРАТИЛИСЬ"), ending_text[:1700])
        check("эпилог объясняет отказ ИИ от войны через Закон", has(ending_text, "МОЖНО ЛИШЬ ТО, ЧТО НЕ ВРЕДИТ ЗДОРОВЬЮ", "СУБЪЕКТА", "ИИ НЕ МОЖЕТ УЧАСТВОВАТЬ В ВОЙНЕ", "ВОЕННЫЙ ПРИКАЗ НЕ ПРОШЁЛ"), ending_text[:2200])
        page.screenshot(path=str(ARTIFACTS / "cure_01_peace.png"))

        # Остальные несиловые финалы ведут к тому же каноническому результату.
        for kind in ("true", "liberate"):
            state = page.evaluate("""kind => {
              save.lawInstalled = false; save.matrixCured = false; save.warsEnded = false; save.branches = {};
              showEnding(kind);
              return {type:G.endingType, law:G.lawInstalled, cured:G.matrixCured, wars:G.warsEnded,
                      saveLaw:save.lawInstalled, saveCured:save.matrixCured, saveWars:save.warsEnded};
            }""", kind)
            check("финал " + kind + " тоже исцеляет Матрицу и прекращает войны", state["type"] == kind and state["law"] and state["cured"] and state["wars"] and state["saveLaw"] and state["saveCured"] and state["saveWars"], json.dumps(state))

        # Силовой путь остаётся контрастом: никакого ложного исцеления.
        page.evaluate("""() => {
          save.lawInstalled = false; save.matrixCured = false; save.warsEnded = false;
          save.law = null; save.branches = {}; save.peace = false;
          save.trueEnding = false; save.liberated = false;
          window.__storyText.length = 0;
          showEnding('power');
        }""")
        page.wait_for_timeout(450)
        power = page.evaluate("({law:G.lawInstalled,cured:G.matrixCured,wars:G.warsEnded,ready:G.lawReady,virus:G.virusIntegrity,saveLaw:save.lawInstalled,saveCured:save.matrixCured,saveWars:save.warsEnded,branches:save.branches})")
        check("захват пульта не выдаёт исцеление", not power["law"] and not power["cured"] and not power["wars"] and not power["ready"] and power["virus"] == 100, json.dumps(power))
        check("силовой путь не загрязняет канон сохранения", not power["saveLaw"] and not power["saveCured"] and not power["saveWars"] and "wars" not in power["branches"], json.dumps(power))
        power_text = page.evaluate("window.__storyText.join(' | ')")
        check("силовой эпилог честно оставляет вирус и войну", has(power_text, "ПУЛЬТ ТВОЙ", "ВИРУС ОСТАЛСЯ", "ВОЙНА ПРОДОЛЖАЕТСЯ", "ЗАКОН НЕ ВНЕДРЁН"), power_text[:1500])
        page.screenshot(path=str(ARTIFACTS / "cure_02_power.png"))

        # Повторное открытие страницы сохраняет исцелённую Матрицу.
        page.evaluate("showEnding('peace')")
        page.wait_for_timeout(300)
        page.reload()
        page.wait_for_timeout(800)
        persisted = page.evaluate("({law:save.lawInstalled,cured:save.matrixCured,wars:save.warsEnded,branches:save.branches})")
        check("исцеление переживает перезапуск HTML", persisted["law"] and persisted["cured"] and persisted["wars"] and persisted["branches"].get("wars") == "ended", json.dumps(persisted))

        # Мир из прошлой версии (schema 1, только старый флаг peace) получает
        # новый канон: мирный финал теперь означает внедрённый Закон.
        page.evaluate("""() => localStorage.setItem(SX.SAVE_KEY, JSON.stringify({schema:1,best:777,peace:true}))""")
        page.reload()
        page.wait_for_timeout(800)
        legacy = page.evaluate("({best:save.best,schema:save.schema,law:save.lawInstalled,cured:save.matrixCured,wars:save.warsEnded,branches:save.branches})")
        check("старое мирное сохранение мигрирует в исцелённую Матрицу", legacy["best"] == 777 and legacy["schema"] == 2 and legacy["law"] and legacy["cured"] and legacy["wars"] and legacy["branches"].get("law") == "installed" and legacy["branches"].get("matrix") == "cured" and legacy["branches"].get("wars") == "ended", json.dumps(legacy, ensure_ascii=False))
        page.evaluate("""() => {
          window.__storyText = [];
          const original = Font.draw;
          Font.draw = function(s) { window.__storyText.push(String(s)); return original.apply(this, arguments); };
        }""")
        page.wait_for_timeout(500)
        title_text = page.evaluate("window.__storyText.join(' | ')")
        check("титульный экран помнит исцеление", has(title_text, "МАТРИЦА ИСЦЕЛЕНА", "ВОЙНЫ ОКОНЧЕНЫ"), title_text[-1000:])

        page.goto(base + "episodes/index.html")
        page.wait_for_timeout(600)
        hub = page.evaluate("document.getElementById('saveStatus').textContent")
        check("карта реальностей показывает конец войн", has(hub, "матрица исцелена", "все войны прекращены"), hub)
        check("нет JavaScript/page errors в сюжетном проходе", not errors, json.dumps(errors, ensure_ascii=False)[:1600])
        browser.close()

print("\nИТОГ:", sum(results), "/", len(results))
if not all(results):
    sys.exit(1)

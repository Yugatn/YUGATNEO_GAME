#!/usr/bin/env python3
"""«Двор-96»: браузерная проверка. Сервер: python3 -m http.server 8140 из корня репозитория игры.
Проходит все 7 глав через реальный интерфейс, проверяет сохранение/загрузку и отсутствие ошибок."""
import asyncio, random, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8140'
res = []
def check(name, ok, info=''):
    res.append(ok); print(('OK  ' if ok else 'FAIL'), name, info if not ok else '')
STATE = """(()=>{const S=__SX.Street,G=__SX.G;if(G.mode!=='talk')return {mode:G.mode};
const f=S.runner.frame;return {mode:'talk',type:f.type,en:f.options?f.options.map(o=>o.enabled):[],ch:S.chapterIdx}})()"""
async def play(pg, until_ch=None, seed=3):
    random.seed(seed); steps = 0
    while steps < 1500:
        st = await pg.evaluate(STATE)
        if st['mode'] != 'talk' or (until_ch is not None and st['ch'] >= until_ch): return st, steps
        if st['en']:
            await pg.evaluate("__SX.Street.sel=%d" % random.choice([i for i, e in enumerate(st['en']) if e]))
        await pg.wait_for_timeout(240); await pg.keyboard.press('Enter'); steps += 1
    return st, steps
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 420, 'height': 760})
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto(URL + '/episodes/yard96/index.html?debug&play=1'); await pg.wait_for_timeout(800)
        st = await pg.evaluate(STATE)
        check('режим talk, первая глава', st['mode'] == 'talk' and st['ch'] == 0, json.dumps(st))
        st, _ = await play(pg, until_ch=2)
        saved = await pg.evaluate("__SX.save.street && __SX.save.street.ch")
        check('глава 2 пройдена, сохранение содержит street.ch=2', saved == 2, str(saved))
        await pg.reload(); await pg.wait_for_timeout(900)
        raw = await pg.evaluate("JSON.parse(localStorage.getItem('syuzhet_x_v1')).street.ch")
        check('после перезагрузки сохранение читается', raw == 2, str(raw))
        await pg.evaluate("__SX.startNewGame()"); await pg.wait_for_timeout(300)
        st = await pg.evaluate(STATE)
        check('«продолжить» открывает главу 3', st['mode'] == 'talk' and st['ch'] == 2, json.dumps(st))
        st, steps = await play(pg)
        end = await pg.evaluate("({m:__SX.G.mode, e:__SX.save.street.ending, b:__SX.save.branches.yard96, done:(__SX.save.episodes.yard96||{}).completed})")
        check('все 7 глав пройдены, финал записан', end['m'] == 'episodeComplete' and end['e'] and end['b'] == end['e'] and end['done'], json.dumps(end))
        check('нет JS-ошибок', not errs, str(errs[:3]))
        b2 = await b.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True)
        e2 = []
        b2.on('pageerror', lambda e: e2.append(str(e)))
        await b2.goto(URL + '/episodes/yard96/index.html?debug&play=1'); await b2.wait_for_timeout(800)
        st = await b2.evaluate(STATE)
        check('ландшафт/touch: сцена отрисована без ошибок', st['mode'] == 'talk' and not e2, str(e2[:2]))
        await b.close()
    print('ИТОГ: %d / %d' % (sum(res), len(res)))
    sys.exit(0 if all(res) else 1)
asyncio.run(main())

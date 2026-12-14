#!/usr/bin/env python3
"""Город (P3): браузерная проверка вертикального среза. Сервер: python3 -m http.server 8140 из корня игры.
Ходьба, действие у ларька, смена времени суток, переход улица↔двор, меню, сохранение/загрузка,
старое сохранение без city и мусорное city, отсутствие ошибок консоли."""
import asyncio, sys, json
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8140'
PAGE = URL + '/episodes/city96/index.html?debug&play=1'
res = []
def check(name, ok, info=''):
    res.append(ok); print(('OK  ' if ok else 'FAIL'), name, info if not ok else '')
DBG = "JSON.stringify(__SX.City.debug())"
async def dbg(pg): return json.loads(await pg.evaluate(DBG))
async def walk(pg, key, ms):
    await pg.keyboard.down(key); await pg.wait_for_timeout(ms); await pg.keyboard.up(key)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 420, 'height': 760})
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        # 1. старое сохранение без city + мусорное city
        await pg.goto(URL + '/episodes/city96/index.html'); await pg.wait_for_timeout(300)
        await pg.evaluate("localStorage.setItem('syuzhet_x_v1', JSON.stringify({schema:2,best:5,episodes:{},branches:{},hero:'yugatn'}))")
        await pg.goto(PAGE); await pg.wait_for_timeout(1000)
        d = await dbg(pg)
        check('старое сохранение без city: вход в город, вечер 17:00', d['mode'] == 'city' and d['loc'] == 'vs1-street' and d['phase'] == 'evening', json.dumps(d))
        check('сохранённое прочее (best) не потеряно', await pg.evaluate("__SX.save.best") == 5)
        await pg.evaluate("localStorage.setItem('syuzhet_x_v1', JSON.stringify({schema:2,city:{pos:{loc:'нет-такой',x:'a'},clock:{min:'abc'},flags:[1,2],tram:{}}}))")
        await pg.goto(PAGE); await pg.wait_for_timeout(1000)
        d = await dbg(pg)
        check('мусорное/устаревшее city: игра стартует на улице среза', d['mode'] == 'city' and d['loc'] == 'vs1-street', json.dumps(d))
        # 2. ходьба
        await pg.evaluate("localStorage.clear()")
        await pg.goto(PAGE); await pg.wait_for_timeout(900)
        x0 = (await dbg(pg))['x']
        await walk(pg, 'ArrowRight', 800)
        x1 = (await dbg(pg))['x']
        check('ходьба вправо', x1 > x0 + 30, '%s→%s' % (x0, x1))
        await walk(pg, 'ArrowUp', 600)
        check('ходьба по дорожкам (вверх)', (await dbg(pg))['lane'] < 3)
        # 3. ларёк и сообщение
        await pg.evaluate("__SX.City.x=700;__SX.City.ly=3"); await pg.wait_for_timeout(150)
        d = await dbg(pg); check('рядом ларёк', d['near'] == 'kiosk', json.dumps(d))
        await pg.keyboard.press('z'); await pg.wait_for_timeout(200)
        d = await dbg(pg); check('действие у ларька показывает реплику', 'Ларёк' in d['msg'], d['msg'])
        # 4. время суток: T = +1 час; ночь
        m0 = (await dbg(pg))['min']
        await pg.keyboard.press('t'); await pg.wait_for_timeout(150)
        m1 = (await dbg(pg))['min']
        check('клавиша T сдвигает время на час', 58 <= (m1 - m0) % 1440 <= 62, '%s→%s' % (m0, m1))
        for _ in range(4): await pg.keyboard.press('t'); await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(200)
        d = await dbg(pg); check('после +5 часов — ночь', d['phase'] == 'night' and d['daylight'] < 0.05, json.dumps(d))
        night = await pg.evaluate("document.querySelector('canvas').toDataURL().length")
        check('на ночной кадр можно отрисовать (canvas не пуст)', night > 1000)
        # 5. время идёт само
        mA = (await dbg(pg))['min']; await pg.wait_for_timeout(3200); mB = (await dbg(pg))['min']
        check('время течёт (1 мин = 1.5 с)', 1.3 <= (mB - mA) <= 3.6, '%s→%s' % (mA, mB))
        # 6. переход во двор и обратно
        await pg.evaluate("__SX.City.x=300;__SX.City.ly=1"); await pg.wait_for_timeout(150)
        await walk(pg, 'ArrowLeft', 1700); await pg.wait_for_timeout(700)
        d = await dbg(pg); check('арка ведёт во двор', d['loc'] == 'vs1-yard', json.dumps(d))
        check('посещённое запомнено', set(d['visited']) == {'vs1-street', 'vs1-yard'}, json.dumps(d['visited']))
        await pg.wait_for_timeout(500)
        await walk(pg, 'ArrowRight', 1200)
        d = await dbg(pg); check('вход во двор не вызывает обратный выход (нет петли)', d['loc'] == 'vs1-yard', json.dumps(d))
        # 7. сохранение/загрузка
        raw = await pg.evaluate("JSON.parse(localStorage.getItem('syuzhet_x_v1')).city")
        check('save.city записан', raw and raw['pos']['loc'] == 'vs1-yard' and raw['v'] == 1 and 'vs1-street' in raw['visited'], json.dumps(raw)[:200])
        await pg.reload(); await pg.wait_for_timeout(1000)
        d = await dbg(pg); check('после перезагрузки: продолжение во дворе', d['loc'] == 'vs1-yard' and d['mode'] == 'city', json.dumps(d))
        # 8. меню
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        check('Esc открывает меню', (await dbg(pg))['menu'] is True)
        mm = (await dbg(pg))['min']; await pg.wait_for_timeout(1500)
        check('в меню время стоит', abs((await dbg(pg))['min'] - mm) < 0.05)
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(120); await pg.keyboard.press('ArrowUp'); await pg.wait_for_timeout(120)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        check('Esc закрывает меню', (await dbg(pg))['menu'] is False)
        # 9. «начать заново»
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(150)
        for _ in range(2): await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(130)
        await pg.keyboard.press('z'); await pg.wait_for_timeout(900)
        d = await dbg(pg); check('«Начать заново» → улица, вечер, посещена только улица', d['loc'] == 'vs1-street' and d['phase'] == 'evening' and d['visited'] == ['vs1-street'], json.dumps(d))
        check('нет ошибок консоли', not errs, str(errs[:3]))
        # 10. другие эпизоды не затронуты
        pg2 = await ctx.new_page(); e2 = []
        pg2.on('pageerror', lambda e: e2.append(str(e)))
        await pg2.goto(URL + '/index.html?debug&play=1'); await pg2.wait_for_timeout(900)
        m = await pg2.evaluate("__SX.G.mode"); check('основная игра стартует как раньше (брифинг/play)', m in ('play', 'brief'), m)
        check('в основной игре нет SX.city', await pg2.evaluate("typeof SX.city") == 'undefined')
        check('ошибок нет (основная игра)', not e2, str(e2[:2]))
        await b.close()
    ok = all(res); print('\n%d/%d' % (sum(res), len(res))); sys.exit(0 if ok else 1)
asyncio.run(main())

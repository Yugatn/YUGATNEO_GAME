# Управление демо: Q удар, E блок (идеальный/удержание), F действие, русская раскладка, старые клавиши. Сервер: python3 -m http.server 8124 из папки right-to-future.
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':960,'height':540}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        ev=pg.evaluate
        await pg.goto('http://localhost:8124/demo16/index.html'); await pg.wait_for_timeout(700)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        # боевая ситуация
        await ev("(()=>{var h=P16.game.debug.hero;h.x=640;h.y=158;})()"); await pg.wait_for_timeout(600)
        await pg.keyboard.press('q'); await pg.wait_for_timeout(150)   # выбрать «Дать отпор»
        await pg.keyboard.press('q'); await pg.wait_for_timeout(300)   # подтвердить
        S="[P16.game.debug.thug.st, P16.game.debug.hero.st, P16.game.debug.hero.hp|0, P16.game.dodges, P16.game.debug.hero.inv>0]"
        print('start', await ev(S))
        async def wait_windup():
            for i in range(200):
                t=await ev(S)
                if t[0]=='windup': return t
                await pg.wait_for_timeout(25)
        await wait_windup(); await pg.wait_for_timeout(330); await pg.keyboard.down('e'); await pg.wait_for_timeout(120); await pg.screenshot(path='/home/user/tmp/g1.png')
        await pg.wait_for_timeout(500); print('perfect?', await ev(S)); await pg.keyboard.up('e'); await pg.wait_for_timeout(300)
        await wait_windup(); await pg.wait_for_timeout(700); print('no block', await ev(S))
        # русская раскладка: key=у/й/а, code KeyE/KeyQ/KeyF
        await ev("P16.Input.down={};")
        await pg.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{key:'у',code:'KeyE'}))")
        await pg.wait_for_timeout(100); print('ru E down ->', await ev("[P16.Input.down.block, P16.game.debug.hero.st]"))
        await pg.evaluate("window.dispatchEvent(new KeyboardEvent('keyup',{key:'у',code:'KeyE'}))")
        await pg.wait_for_timeout(500); print('ru E up ->', await ev("P16.game.debug.hero.st"))
        await pg.evaluate("window.dispatchEvent(new KeyboardEvent('keydown',{key:'й',code:'KeyQ'}))"); await pg.wait_for_timeout(60)
        print('ru Q ->', await ev("P16.game.debug.hero.st")); await pg.evaluate("window.dispatchEvent(new KeyboardEvent('keyup',{key:'й',code:'KeyQ'}))")
        # старые клавиши больше не действуют
        await pg.wait_for_timeout(600)
        for k in ['j','k','t']:
            await pg.keyboard.press(k); await pg.wait_for_timeout(80)
        print('old keys', await ev("P16.game.debug.hero.st"))
        # touch-кнопка «Блок»
        print('btn', await ev("!!document.querySelector('[data-btn=block]')"), await ev("document.querySelector('[data-btn=block]').textContent"))
        print(errs); await b.close()
asyncio.run(main())

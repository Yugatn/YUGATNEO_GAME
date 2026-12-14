# Дымовой тест демо 16-bit (Playwright). Сервер: python3 -m http.server 8124 из папки right-to-future. Запуск: python3 tests/demo16-smoke.py
# Скриншоты пишутся в /home/user/tmp (измените пути при необходимости).
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':960,'height':540})
        errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('http://localhost:8124/demo16/index.html'); await pg.wait_for_timeout(800)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        ev = lambda s: pg.evaluate(s)
        # сбор мусора: телепорт к первому предмету
        await ev("(()=>{var h=P16.game.debug.hero,it=P16.game.debug.items()[0];h.x=it.x;h.y=it.y;})()"); await pg.wait_for_timeout(100)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(250); await pg.screenshot(path='/home/user/tmp/d_pick.png'); await pg.wait_for_timeout(700)
        print('carried', await ev("P16.game.debug.hero.carried"), await ev("P16.game.debug.hero.st"))
        # урна
        await ev("(()=>{var h=P16.game.debug.hero,b=P16.game.debug.bins()[0];h.x=b.x;h.y=b.y+4;})()"); await pg.wait_for_timeout(100)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(900)
        print('karma', await ev("P16.game.debug.hero.karma"), await ev("P16.game.debug.hero.points"))
        # прыжок
        await pg.keyboard.press(' '); await pg.wait_for_timeout(250); print('z', await ev("P16.game.debug.hero.z|0")); await pg.screenshot(path='/home/user/tmp/d_jump.png'); await pg.wait_for_timeout(700)
        # встреча
        await ev("(()=>{var h=P16.game.debug.hero;h.x=640;h.y=158;})()"); await pg.wait_for_timeout(500)
        print('dialog', await ev("!!P16.game.dialog || !!P16.game.debug.thug && P16.game.state"), await ev("JSON.stringify(P16.game.debug.thug.st)"))
        await pg.screenshot(path='/home/user/tmp/d_dialog.png')
        await pg.keyboard.press('j'); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/user/tmp/d_dialog2.png')
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300)
        # бой
        for i in range(60):
            t = await ev("[P16.game.debug.thug.st, P16.game.debug.thug.hp, P16.game.debug.hero.hp|0, P16.game.debug.hero.x|0, P16.game.debug.thug.x|0]")
            if i%6==0: print(t)
            if t[0]=='windup':
                await pg.keyboard.press('k')
            elif abs(t[3]-t[4])<34:
                d='ArrowRight' if t[4]>t[3] else 'ArrowLeft'
                await pg.keyboard.down(d); await pg.wait_for_timeout(40); await pg.keyboard.up(d); await pg.keyboard.press('j')
            else:
                d='ArrowRight' if t[4]>t[3] else 'ArrowLeft'
                await pg.keyboard.down(d); await pg.wait_for_timeout(120); await pg.keyboard.up(d)
            if i==8: await pg.screenshot(path='/home/user/tmp/d_fight.png')
            await pg.wait_for_timeout(110)
            if t[0]=='defeat' or t[2]<=0: break
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/home/user/tmp/d_win.png')
        print(await ev("[P16.game.state,P16.game.outcome,P16.game.debug.hero.st,P16.game.debug.hero.hp|0,P16.game.hits,P16.game.dodges]"))
        await pg.wait_for_timeout(3000); await pg.screenshot(path='/home/user/tmp/d_result.png')
        print(await ev("P16.game.state"), 'emit', await ev("P16.game.debug.emitCount()"))
        print('errors', errs)
        await b.close()
asyncio.run(main())

# Проход по меню, экрану героя и обоим уровням демо (Playwright). Сервер: python3 -m http.server 8124 из папки right-to-future.
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':960,'height':540}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        ev=pg.evaluate
        await pg.goto('http://localhost:8124/demo16/index.html'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/home/user/tmp/e_menu.png')
        async def goto_menu(n):
            for _ in range(5):
                if await ev("P16.game.menu.sel")==n: break
                await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(120)
        async def goto_row(n):
            for _ in range(8):
                if await ev("P16.game.hsel")==n: break
                await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(120)
        await goto_menu(1); print('level', await ev("P16.game.level")); await pg.screenshot(path='/home/user/tmp/e_menu2.png')
        await goto_menu(2); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400); print('state', await ev("P16.game.state"))
        for r,k in ((0,1),(1,2),(2,1),(3,2),(4,1)):
            await goto_row(r)
            for _ in range(k): await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(600); await pg.screenshot(path='/home/user/tmp/e_hero.png')
        print('sel', await ev("JSON.stringify(P16.Wardrobe.sel)"), await ev("localStorage.getItem('right-to-future-16bit-hero')"))
        await ev("localStorage.setItem('right-to-future-appearance-v1', JSON.stringify({skin:'dark',hairColor:'#a2422a',topColor:'#d3a53c',bottomColor:'#1f2428',shoesColor:'#478fbd'}))")
        await goto_row(5); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        print('import', await ev("JSON.stringify(P16.Wardrobe.sel)"), await ev("P16.game.hmsg")); await pg.screenshot(path='/home/user/tmp/e_hero2.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); print('state', await ev("P16.game.state"))
        await goto_menu(1); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(600)
        print('state', await ev("P16.game.state"), 'level', await ev("P16.game.level"), 'music', await ev("P16.Audio.want&&P16.Audio.want.name"))
        await pg.screenshot(path='/home/user/tmp/e_l2.png')
        await ev("(()=>{var h=P16.game.debug.hero;h.x=700;h.y=158;})()"); await pg.wait_for_timeout(700)
        await pg.screenshot(path='/home/user/tmp/e_l2dlg.png'); print('dialog music', await ev("P16.Audio.want.name"))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200); await pg.keyboard.press('f'); await pg.wait_for_timeout(1000)
        print('outcome', await ev("P16.game.outcome"), await ev("P16.game.debug.hero.points"), await ev("P16.game.debug.thug.st"))
        await pg.wait_for_timeout(4500); print('state', await ev("P16.game.state")); await pg.screenshot(path='/home/user/tmp/e_l2res.png')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
        await ev("(()=>{var h=P16.game.debug.hero;h.x=700;h.y=158;})()"); await pg.wait_for_timeout(700)
        await pg.keyboard.press('q'); await pg.wait_for_timeout(200); await pg.keyboard.press('f'); await pg.wait_for_timeout(800)
        print('outcome', await ev("P16.game.outcome"), 'hp', await ev("P16.game.debug.hero.hp"), 'karma', await ev("P16.game.debug.hero.karma"), await ev("P16.Audio.want.name"))
        await pg.wait_for_timeout(4200); print('state', await ev("P16.game.state")); await pg.screenshot(path='/home/user/tmp/e_l2res2.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400); print('menu', await ev("P16.game.state"))
        print(errs); await b.close()
asyncio.run(main())

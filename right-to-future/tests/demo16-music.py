# Проверка смены MIDI-треков в демо (Playwright). Сервер: python3 -m http.server 8124 из папки right-to-future.
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':960,'height':540}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        ev=pg.evaluate
        await pg.goto('http://localhost:8124/demo16/index.html'); await pg.wait_for_timeout(700)
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1200)
        st="[P16.Audio.cur&&P16.Audio.cur.name, P16.Audio.ctx.state, P16.Audio.player.song&&P16.Audio.player.song.length|0, +P16.Audio.player.position().toFixed(1), P16.Audio.player.active, P16.Audio.musBus.gain.value.toFixed(2)]"
        print('play', await ev(st))
        await ev("(()=>{var h=P16.game.debug.hero;h.x=640;h.y=158;})()"); await pg.wait_for_timeout(1200); print('dialog', await ev(st))
        await pg.keyboard.press('q'); await pg.keyboard.press('f'); await pg.wait_for_timeout(1200); print('fight', await ev(st))
        mx=0
        for i in range(25):
            a=await ev("P16.Audio.player.active"); mx=max(mx,a); await pg.wait_for_timeout(200)
        print('max active voices', mx)
        # победа
        await ev("(()=>{var t=P16.game.debug.thug;t.hp=1;})()")
        await ev("(()=>{var h=P16.game.debug.hero,t=P16.game.debug.thug;t.x=h.x+20;t.y=h.y;t.st='approach';t.cool=5;})()")
        await pg.keyboard.press('q'); await pg.wait_for_timeout(900); print('win', await ev(st), await ev("P16.game.outcome"))
        await pg.wait_for_timeout(5200); print('after jingle', await ev(st)); print('state', await ev('P16.game.state'))
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1200); print('restart', await ev(st))
        # пауза: прослушать трек
        await pg.keyboard.press('p'); await pg.wait_for_timeout(300)
        await pg.select_option('#trackSel','tension'); await pg.click('#bPlayTrack'); await pg.wait_for_timeout(900); print('audition', await ev(st))
        await pg.click('#bResume'); await pg.wait_for_timeout(900); print('resume', await ev(st))
        await pg.keyboard.press('m'); await pg.wait_for_timeout(100); print('muted gain', await ev("P16.Audio.musBus.gain.value"))
        print(errs); await b.close()
asyncio.run(main())

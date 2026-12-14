#!/usr/bin/env python3
"""Browser E2E: multi-HTML навигация, ветки, слияние, сохранения и deep links.

Запуск: python3 tests/e2e_multihmtl.py
Нужен Playwright: pip install playwright && playwright install chromium
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parent.parent


def free_port():
    s = socket.socket()
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
    s.close()
    return port


PORT = free_port()
BASE = f'http://127.0.0.1:{PORT}/'
server = subprocess.Popen(
    [sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', str(ROOT)],
    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)
results = []


def check(name, condition, detail=''):
    results.append(bool(condition))
    print(('OK  ' if condition else 'FAIL'), name, detail)


def wait_mode(page, mode, timeout=20000):
    page.wait_for_function('(mode) => typeof G !== "undefined" && G.mode === mode', arg=mode, timeout=timeout)


def finish_side_episode(page):
    # Для проверки HTML-графа не ждём анимацию смерти: вызываем тот же
    # levelClear(), который Boss.update() вызывает после победы.
    page.evaluate('''() => {
      startLevel(0); G.mode = 'play';
      levelClear(); SCENES.clearT = 5;
    }''')
    wait_mode(page, 'episodeComplete')
    page.wait_for_timeout(350)


def confirm(page):
    page.keyboard.down('Enter')
    page.wait_for_timeout(100)
    page.keyboard.up('Enter')


try:
    for _ in range(60):
        try:
            urllib.request.urlopen(BASE, timeout=0.3).read()
            break
        except Exception:
            time.sleep(0.1)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(viewport={'width': 960, 'height': 540})
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)

        page.goto(BASE + 'index.html')
        page.wait_for_timeout(800)
        main = page.evaluate("({ep:SX.currentEpisode().id, levels:LEVELS.length, bosses:LEVELS.filter(x=>x.boss).length, mode:G.mode, map:document.getElementById('sxMap').href})")
        check('main HTML boots with 13 levels / 13 bosses', main['ep'] == 'main' and main['levels'] >= 13 and main['bosses'] >= 13 and main['mode'] == 'title', json.dumps(main, ensure_ascii=False))
        check('main links to reality hub', main['map'].endswith('/episodes/index.html'), main['map'])

        # Старая схема 1 мигрирует без потери рекорда и получает новые поля.
        page.evaluate("""() => {
          localStorage.setItem(SX.SAVE_KEY, JSON.stringify({best:12345, memories:{legacy:true}}));
        }""")
        page.reload()
        page.wait_for_timeout(800)
        migrated = page.evaluate("({best:save.best,schema:save.schema,memories:save.memories,branches:save.branches,episodes:save.episodes})")
        check('schema 1 save migrates to schema 2', migrated['best'] == 12345 and migrated['schema'] >= 2 and migrated['memories'].get('legacy') is True and isinstance(migrated['branches'], dict) and isinstance(migrated['episodes'], dict), json.dumps(migrated))
        page.evaluate("showEnding('peace')")
        page.wait_for_timeout(250)
        check('main finale marks main episode complete', page.evaluate("SX.isEpisodeComplete('main') && SX.readSave().episodes.main.ending === 'peace'"))
        page.evaluate("localStorage.setItem(SX.SAVE_KEY, JSON.stringify({schema:'broken', best:7}))")
        page.reload()
        page.wait_for_timeout(700)
        repaired = page.evaluate('({schema:save.schema,best:save.best})')
        check('broken save schema is repaired without losing progress', repaired['schema'] == 2 and repaired['best'] == 7, json.dumps(repaired))
        page.evaluate('localStorage.removeItem(SX.SAVE_KEY)')

        page.goto(BASE + 'episodes/echo-a/index.html?debug=1')
        page.wait_for_timeout(700)
        echo = page.evaluate("({ep:SX.currentEpisode().id,levels:LEVELS.length,name:LEVELS[0].name,mode:G.mode})")
        check('deep link opens Echo-A with its own level', echo['ep'] == 'echo-a' and echo['levels'] == 1 and echo['name'] == 'ЭХО-А' and echo['mode'] == 'title', json.dumps(echo, ensure_ascii=False))
        page.keyboard.press('Enter')
        page.wait_for_timeout(400)
        check('side episode offers hero choice before start', page.evaluate("G.mode === 'heroSelect' && SX.currentEpisode().id === 'echo-a'"), page.evaluate('G.mode'))
        page.keyboard.press('Enter')
        page.wait_for_timeout(600)
        check('side episode starts after hero choice without main prologue', page.evaluate("G.mode === 'brief' && SX.currentEpisode().id === 'echo-a'"), page.evaluate('G.mode'))
        finish_side_episode(page)
        check('Echo-A completion persists before navigation', page.evaluate("SX.isEpisodeComplete('echo-a')") is True)
        confirm(page)
        page.wait_for_url('**/episodes/echo-b/**')
        page.wait_for_timeout(700)
        check('branch A→B transfers state', page.evaluate("SX.currentEpisode().id === 'echo-b' && SX.getBranch('echoA') === 'opened' && SX.isEpisodeComplete('echo-a')"))

        finish_side_episode(page)
        confirm(page)
        page.wait_for_url('**/episodes/echo-bridge/**')
        page.wait_for_timeout(700)
        bridge = page.evaluate("({ep:SX.currentEpisode().id,branch:SX.getBranch('bridge'),boss:LEVELS[0].boss.name})")
        check('fork merges in a separate bridge HTML', bridge['ep'] == 'echo-bridge' and bridge['branch'] == 'linked' and 'АРХИВАРИУС' in bridge['boss'], json.dumps(bridge, ensure_ascii=False))

        finish_side_episode(page)
        confirm(page)
        page.wait_for_url('**/index.html**')
        page.wait_for_timeout(800)
        returned = page.evaluate("({ep:SX.currentEpisode().id,levels:LEVELS.length,merged:SX.getBranch('merged'),bridge:SX.getBranch('bridge'),echoA:SX.getBranch('echoA')})")
        check('merge returns to 13-level main campaign', returned['ep'] == 'main' and returned['levels'] >= 13 and returned['merged'] == 'linked' and returned['bridge'] == 'linked' and returned['echoA'] == 'opened', json.dumps(returned))
        page.evaluate('startNewGame()')
        page.wait_for_timeout(350)
        echo_effect = page.evaluate("G.toast.some(t => t.text.includes('ПАМЯТЬ МОСТА'))")
        check('returned branch changes main-campaign opening', echo_effect is True)

        page.goto(BASE + 'episodes/index.html')
        page.wait_for_timeout(700)
        hub = page.evaluate("""() => ({
          status:document.getElementById('saveStatus').textContent,
          cards:document.querySelectorAll('.card').length,
          edges:document.querySelectorAll('.edge').length,
          open:document.querySelectorAll('.edge.open').length,
          locked:document.querySelectorAll('.card.locked').length,
          schema:SX.readSave().schema
        })""")
        check('hub renders five HTML episodes (incl. Двор-96) and six graph edges', hub['cards'] == 5 and hub['edges'] == 6, json.dumps(hub, ensure_ascii=False))
        check('hub reads cross-page completions and open merge', hub['open'] == 6 and hub['locked'] == 0 and '3/5' in hub['status'], json.dumps(hub, ensure_ascii=False))
        check('hub reads schema 2 save', hub['schema'] == 2, str(hub['schema']))

        # Тот же shell обязан давать рабочую сенсорную раскладку в side HTML.
        touch = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        touch.on('pageerror', lambda e: errors.append('touch: ' + str(e)))
        touch.goto(BASE + 'episodes/echo-a/index.html?debug=1')
        touch.wait_for_timeout(700)
        touch.evaluate('__SX.startNewGame()')
        touch.wait_for_timeout(600)
        touch_state = touch.evaluate("""() => ({
          touch:document.body.classList.contains('touch'),
          mode:G.mode,
          boxes:['bA','bB','bW','bH','bU','bK','dpad'].map(id => {
            const r=document.getElementById(id).getBoundingClientRect();
            return {id,l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height};
          })
        })""")
        check('touch controls work inside side episode HTML', touch_state['touch'] and touch_state['mode'] == 'brief' and all(x['w'] > 0 and x['h'] > 0 and x['l'] >= 0 and x['r'] <= 390 and x['t'] >= 0 and x['b'] <= 844 for x in touch_state['boxes']), json.dumps(touch_state))
        touch.close()

        # Все HTML доступны напрямую, а не только кликом по карте.
        for path in ['index.html', 'episodes/index.html', 'episodes/echo-a/index.html', 'episodes/echo-b/index.html', 'episodes/echo-bridge/index.html']:
            response = page.goto(BASE + path)
            check('HTTP 200 · ' + path, response is not None and response.status == 200, str(response.status if response else None))
        check('no JavaScript/page errors during multi-HTML run', not errors, json.dumps(errors, ensure_ascii=False)[:1500])
        browser.close()
finally:
    server.terminate()
    try:
        server.wait(timeout=3)
    except subprocess.TimeoutExpired:
        server.kill()

print('\nИТОГ:', sum(results), '/', len(results))
if not all(results):
    sys.exit(1)

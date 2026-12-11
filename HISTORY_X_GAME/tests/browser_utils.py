"""Общие helpers для браузерных regression-тестов «Сюжет Икс»."""
from contextlib import contextmanager
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parent.parent

TELEGRAM_FAKE = r"""
(() => {
  const handlers = {};
  const noop = () => {};
  const wa = {
    platform: 'ios',
    version: '8.0',
    isExpanded: false,
    isFullscreen: false,
    initDataUnsafe: { user: { id: 7, first_name: 'Тест', username: 'tester' } },
    safeAreaInset: { top: 24, bottom: 20, left: 0, right: 0 },
    contentSafeAreaInset: { top: 44, bottom: 0, left: 0, right: 0 },
    isVersionAtLeast: () => true,
    ready: () => { window.__tgReady = true; },
    expand() { this.isExpanded = true; },
    disableVerticalSwipes: noop,
    enableClosingConfirmation: noop,
    disableClosingConfirmation: noop,
    setHeaderColor: noop,
    setBackgroundColor: noop,
    setBottomBarColor: noop,
    onEvent(name, cb) { (handlers[name] = handlers[name] || []).push(cb); },
    offEvent(name, cb) {
      const a = handlers[name] || [];
      const i = a.indexOf(cb);
      if (i >= 0) a.splice(i, 1);
    },
    BackButton: {
      show: noop,
      hide: noop,
      onClick(cb) { window.__tgBack = cb; },
    },
    HapticFeedback: { impactOccurred: noop, notificationOccurred: noop },
    CloudStorage: {
      getItem(key, cb) {
        try { cb(null, localStorage.getItem(key)); } catch (e) { cb(e); }
      },
      setItem(key, value, cb) {
        try { localStorage.setItem(key, value); if (cb) cb(null); } catch (e) { if (cb) cb(e); }
      },
      removeItem(key, cb) {
        try { localStorage.removeItem(key); if (cb) cb(null); } catch (e) { if (cb) cb(e); }
      },
    },
    openTelegramLink: noop,
    requestFullscreen() { this.isFullscreen = true; },
    exitFullscreen() { this.isFullscreen = false; },
  };
  window.Telegram = { WebApp: wa };
  window.__tgHandlers = handlers;
})();
"""


def free_port():
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()
    return port


@contextmanager
def static_server(root=ROOT):
    port = free_port()
    base = f"http://127.0.0.1:{port}/"
    proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", str(root)],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(80):
            try:
                urllib.request.urlopen(base, timeout=0.25).read()
                break
            except Exception:
                time.sleep(0.05)
        yield base
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()


def install_telegram(context):
    """Эмулирует Telegram Mini App, не давая внешнему SDK подменить объект."""
    context.route(
        "https://telegram.org/js/telegram-web-app.js",
        lambda route: route.fulfill(status=200, content_type="application/javascript", body=""),
    )
    context.add_init_script(TELEGRAM_FAKE)


def touch_start(cdp, points):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": points})


def touch_move(cdp, points):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": points})


def touch_end(cdp):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def touch_tap(page, x, y):
    page.touchscreen.tap(x, y)

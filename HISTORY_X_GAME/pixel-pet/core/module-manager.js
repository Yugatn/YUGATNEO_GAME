/* PIXEL PET · core/module-manager.js
 * window.PixelModules — реестр модулей, iframe-хост-оверлей, postMessage-роутер.
 * Протокол: shared/module-protocol.js (v1). Проверяются event.source, v, тип, структура.
 * Модуль подключается iframe-ом из modules/<kind>/<id>/index.html и работает изолированно.
 */
(function () {
  'use strict';
  const P = () => window.PIXEL_MODULE_PROTOCOL;
  const CORE = () => window.PixelCore;

  const defs = new Map(); // id -> def
  let overlay = null, iframe = null, currentId = null, currentDef = null;
  let readyTimeout = 0;
  let onReadyCb = null; // для тестов

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'pmOverlay';
    overlay.className = 'pm-overlay';
    overlay.innerHTML =
      '<div class="pm-frame-wrap"><div class="pm-top"><div class="pm-title" id="pmTitle"></div>' +
      '<button class="pm-close" id="pmClose" aria-label="Закрыть">✕</button></div>' +
      '<iframe id="pmFrame" class="pm-frame" title="Игровой модуль" sandbox="allow-scripts allow-same-origin"></iframe></div>';
    document.body.appendChild(overlay);
    overlay.querySelector('#pmClose').onclick = () => PixelModules.close();
    return overlay;
  }

  function postToModule(msg) {
    if (iframe && iframe.contentWindow) iframe.contentWindow.postMessage(msg, '*');
  }

  function onMessage(e) {
    // Строгая проверка источника: только наш iframe
    if (!iframe || e.source !== iframe.contentWindow) return;
    const msg = e.data;
    const valid = window.pixelProtocolValid || (m => !!m && m.v === 1 && typeof m.type === 'string');
    if (!valid(msg)) return;
    const protocol = P();
    if (msg.type === protocol.READY) {
      // handshake завершён — шлём INIT с публичным состоянием питомца
      const pet = (CORE() && CORE().getPetPublic) ? CORE().getPetPublic() : null;
      postToModule({
        v: 1, type: protocol.INIT,
        payload: {
          gameId: currentId,
          mode: (currentDef && currentDef.defaultMode) || 'ai',
          difficulty: (currentDef && currentDef.defaultDifficulty) || 1,
          locale: 'ru',
          host: { pet },
        },
      });
      if (readyTimeout) { clearTimeout(readyTimeout); readyTimeout = 0; }
      overlay && overlay.classList.add('pm-ready');
      if (onReadyCb) { onReadyCb(); onReadyCb = null; }
      return;
    }
    if (msg.type === protocol.CLOSE) { PixelModules.close(); return; }
    if (CORE() && CORE().onModuleMessage) {
      const reply = CORE().onModuleMessage(e.source, msg);
      if (reply !== undefined) {
        postToModule({ v: 1, type: msg.type === protocol.SAVE ? protocol.SAVED : protocol.LOADED, payload: reply });
      }
    }
  }

  const PixelModules = {
    /** def: {id, kind:'games', title, src, defaultMode, defaultDifficulty} */
    register(def) {
      if (!def || typeof def.id !== 'string' || typeof def.src !== 'string') {
        console.warn('[PixelModules] некорректное описание модуля', def);
        return;
      }
      defs.set(def.id, def);
      window.PixelBus && window.PixelBus.emit(window.PixelEvents.GAME_REGISTERED, { id: def.id });
    },
    has(id) { return defs.has(id); },
    list() { return Array.from(defs.values()); },

    open(id, opts) {
      const def = defs.get(id);
      if (!def) { console.warn('[PixelModules] модуль не зарегистрирован:', id); return false; }
      ensureOverlay();
      currentId = id;
      currentDef = Object.assign({}, def, opts || {});
      overlay.querySelector('#pmTitle').textContent = (def.icon || '🎮') + ' ' + (def.title || id);
      overlay.classList.add('on');
      overlay.classList.remove('pm-ready');
      document.documentElement.style.overflow = 'hidden';
      iframe = overlay.querySelector('#pmFrame');
      iframe.src = def.src; // каждый модуль — свой документ
      window.PixelBus && window.PixelBus.emit(window.PixelEvents.GAME_STARTED, { id, mode: currentDef.defaultMode });
      // Таймаут handshake: модуль должен ответить READY
      readyTimeout = setTimeout(() => {
        if (overlay.classList.contains('on') && !overlay.classList.contains('pm-ready')) {
          const t = overlay.querySelector('#pmTitle');
          if (t) t.textContent = '⚠️ Модуль не отвечает. Попробуйте ещё раз.';
        }
      }, 8000);
      return true;
    },

    close() {
      if (readyTimeout) { clearTimeout(readyTimeout); readyTimeout = 0; }
      if (iframe) {
        try { postToModule({ v: 1, type: P().CLOSE, payload: {} }); } catch (e) { /* noop */ }
        iframe.src = 'about:blank';
      }
      if (overlay) overlay.classList.remove('on', 'pm-ready');
      document.documentElement.style.overflow = '';
      currentId = null; currentDef = null;
    },

    current() { return currentId; },
    /** Для тестов: дождаться handshake. */
    whenReady(cb) {
      if (overlay && overlay.classList.contains('pm-ready')) cb();
      else onReadyCb = cb;
    },
    _post: postToModule,
  };

  window.addEventListener('message', onMessage, false);
  window.PixelModules = PixelModules;
})();

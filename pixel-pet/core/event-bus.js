/* PIXEL PET · core/event-bus.js
 * window.PixelBus — лёгкая шина событий. Подписчики изолированы:
 * ошибка в одном не рушит остальных.
 * Формат события: {v:1, type, payload, ts}
 */
(function () {
  'use strict';
  const subs = new Map(); // type -> Set<fn>

  const PixelBus = {
    on(type, fn) {
      if (typeof fn !== 'function') return () => {};
      if (!subs.has(type)) subs.set(type, new Set());
      subs.get(type).add(fn);
      return () => PixelBus.off(type, fn);
    },
    off(type, fn) {
      const s = subs.get(type);
      if (s) s.delete(fn);
    },
    emit(type, payload) {
      const evt = { v: 1, type, payload: payload || {}, ts: Date.now() };
      const s = subs.get(type);
      if (s) {
        s.forEach(fn => {
          try { fn(evt); }
          catch (e) { console.warn('[PixelBus] подписчик ' + type + ':', e); }
        });
      }
      const all = subs.get('*');
      if (all) {
        all.forEach(fn => {
          try { fn(evt); }
          catch (e) { console.warn('[PixelBus] wildcard:', e); }
        });
      }
      return evt;
    },
    clear() { subs.clear(); },
  };

  window.PixelBus = PixelBus;
})();

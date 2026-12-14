/* СЮЖЕТ ИКС · город · шина событий (EventBus).
 * Чистая логика без DOM. Подписчики: квесты, карта, звук, сохранение.
 * События: time:phase, weather:change, loc:enter, loc:exit, npc:talk, tram:board,
 *          tram:arrive, quest:update, rep:change, map:discover. */
(function (global) {
  'use strict';
  const SX = global.SX = global.SX || {};
  const C = SX.city = SX.city || {};
  C.API = 1;
  const subs = Object.create(null);
  C.errors = [];                       // ошибки обработчиков (для тестов и отладки)

  C.on = function (evt, fn) {
    if (typeof fn !== 'function') throw new Error('SX.city.on: нужен обработчик');
    (subs[evt] = subs[evt] || []).push(fn);
    return () => C.off(evt, fn);
  };
  C.off = function (evt, fn) {
    const list = subs[evt]; if (!list) return;
    const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1);
  };
  C.emit = function (evt, payload) {
    const list = (subs[evt] || []).slice();
    for (const fn of list) {
      try { fn(payload, evt); } catch (e) { C.errors.push({ evt, message: String(e && e.message || e) }); }
    }
    return list.length;
  };
  C.clearEvents = function () { for (const k in subs) delete subs[k]; C.errors.length = 0; };
})(typeof window !== 'undefined' ? window : globalThis);

/* PIXEL PET · shared/module-protocol.js
 * Версия протокола обмена «ядро ↔ модуль» (postMessage).
 * Подключается И ядром, И каждым модулем-iframe (автономный режим тоже работает).
 * (c) Pixel Pet · Модульная архитектура, протокол v1
 */
(function () {
  'use strict';
  const PIXEL_MODULE_PROTOCOL = {
    v: 1,
    // core → module
    INIT: 'INIT',       // payload: {gameId, mode, difficulty, locale, host: {pet: {age, period, skills}}}
    RESIZE: 'RESIZE',   // payload: {height}
    CLOSE: 'CLOSE',
    // module → core
    READY: 'READY',     // payload: {gameId, version}
    RESULT: 'RESULT',   // payload: {gameId, mode, difficulty, result, moves, mistakes, durationSec, score}
    LOG: 'LOG',         // payload: {message}
    SAVE: 'SAVE',       // payload: {key, data} — ключ префиксуется ядром tama_mod_<gameId>_
    LOAD: 'LOAD',       // payload: {key}
    // core → module (ответ)
    SAVED: 'SAVED',
    LOADED: 'LOADED',   // payload: {key, data|null}
  };

  /** Проверка структуры сообщения протокола; true если валидно. */
  function isValidMessage(msg) {
    return !!msg && typeof msg === 'object' && msg.v === 1 &&
      typeof msg.type === 'string' && msg.type.length > 0 &&
      (msg.payload === undefined || typeof msg.payload === 'object' || msg.payload === null);
  }

  window.PIXEL_MODULE_PROTOCOL = PIXEL_MODULE_PROTOCOL;
  window.pixelProtocolValid = isValidMessage;
})();

/* rtf.js — ядро: пространство имён, реестры контента, события, хранилище. */
(function () {
  'use strict';
  var RTF = window.RTF;
  RTF.VERSION = RTF.VERSION || '2.0.0';   // обычно задаётся loader.js
  RTF.API = RTF.API || 2;
  RTF.W = 960; RTF.H = 400;
  RTF.$ = function (id) { return document.getElementById(id); };

  /* ---------- утилиты ---------- */
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  RTF.util = {
    clamp: clamp,
    lerp: function (a, b, t) { return a + (b - a) * t; },
    smooth: function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); },
    dist: function (a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) * 1.5); },
    shade: function (hex, amt) { // amt −1…1: темнее/светлее
      var h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
      var n = parseInt(h, 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
      var f = function (c) { return clamp(Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt), 0, 255); };
      return '#' + [f(r), f(g), f(b)].map(function (c) { return c.toString(16).padStart(2, '0'); }).join('');
    }
  };

  /* ---------- события ---------- */
  var handlers = {};
  RTF.events = {
    on: function (name, fn) { (handlers[name] = handlers[name] || []).push(fn); return fn; },
    off: function (name, fn) { handlers[name] = (handlers[name] || []).filter(function (f) { return f !== fn; }); },
    emit: function (name, a, b) { (handlers[name] || []).slice().forEach(function (f) { try { f(a, b); } catch (e) { RTF.log.error('событие «' + name + '»', e); } }); }
  };

  /* ---------- диагностика и защита от сбоев модулей ---------- */
  var logBuf = [];
  RTF.log = {
    buf: logBuf,
    push: function (level, where, e) {
      var msg = e && e.message ? e.message : String(e || '');
      logBuf.push({ t: Date.now(), level: level, where: where, msg: msg }); if (logBuf.length > 80) logBuf.shift();
      try { (level === 'error' ? console.error : console.warn)('[RTF] ' + where + ': ' + msg, e && e.stack ? e.stack : ''); } catch (x) {}
    },
    error: function (where, e) { RTF.log.push('error', where, e); },
    warn: function (where, e) { RTF.log.push('warn', where, e); },
    errors: function () { return logBuf.filter(function (a) { return a.level === 'error'; }); }
  };
  /** Вызвать функцию так, чтобы её сбой не остановил игру. Возвращает результат или fallback. */
  RTF.safe = function (where, fn, fallback) { try { return fn(); } catch (e) { RTF.log.error(where, e); return fallback; } };
  /** Вызвать метод системы с карантином: 3 ошибки подряд — система отключается до перезагрузки страницы. */
  RTF.guard = function (sys, method, a, b) {
    if (sys.quarantined || typeof sys[method] !== 'function') return;
    try { sys[method](a, b); sys._fails = 0; }
    catch (e) {
      sys._fails = (sys._fails || 0) + 1; RTF.log.error('система «' + sys.name + '».' + method, e);
      if (sys._fails >= 3) { sys.quarantined = true; RTF.log.warn('карантин', 'система «' + sys.name + '» отключена после повторных ошибок'); RTF.events.emit('system:quarantine', sys); }
    }
  };
  /** Бонус навыка (1 = нет бонуса). Безопасно, если модуль навыков не загружен. */
  RTF.perk = function (name) { return RTF.skills && !RTF.skills.quarantined ? RTF.safe('perk', function () { return RTF.skills.mod(name); }, 1) : 1; };
  RTF.compatible = function (req) { return !req || !req.api || req.api <= RTF.API; };

  /* ---------- безопасное хранилище (работает и без localStorage) ---------- */
  var mem = {}, memS = {};
  function wrap(kind, memory) {
    return {
      get: function (k) { try { var v = window[kind].getItem(k); return v === null ? (memory[k] === undefined ? null : memory[k]) : v; } catch (e) { return memory[k] === undefined ? null : memory[k]; } },
      set: function (k, v) { memory[k] = v; try { window[kind].setItem(k, v); } catch (e) {} },
      remove: function (k) { delete memory[k]; try { window[kind].removeItem(k); } catch (e) {} }
    };
  }
  RTF.store = wrap('localStorage', mem);
  RTF.sessionStore = wrap('sessionStorage', memS);
  RTF.json = function (raw, fallback) { try { var v = JSON.parse(raw); return v === null || v === undefined ? fallback : v; } catch (e) { return fallback; } };

  /* ---------- реестры контента ---------- */
  var reg = RTF.registry = { levels: [], levelById: {}, locations: {}, missions: {}, themes: {}, systems: [], packs: {}, tvPrograms: {} };

  /** Уровень (глава) кампании. Порядок регистрации = порядок глав. Только добавляйте в конец. */
  RTF.missions = reg.missions;
  RTF.registerLevel = function (def) {
    if (!def || !def.id) throw new Error('registerLevel: нужен id');
    if (reg.levelById[def.id]) { console.warn('[RTF] глава уже есть: ' + def.id); return; }
    def.index = reg.levels.length; reg.levels.push(def); reg.levelById[def.id] = def; return def;
  };
  /** Локация (помещение/город). Может открываться внутри игры или отдельной HTML-страницей. */
  RTF.registerLocation = function (def) {
    if (!def || !def.id) throw new Error('registerLocation: нужен id');
    def.entry = def.entry || 'inline';
    if (def.entry === 'page' && !def.page) def.page = 'locations/' + def.id + '.html';
    reg.locations[def.id] = def; return def;
  };
  /** Тип миссии (магазин, экзамен, …). Уровень ссылается на неё через mission:'kind'. */
  RTF.registerMission = function (kind, impl) { impl.kind = kind; reg.missions[kind] = impl; return impl; };
  /** Тема уличного фона. */
  RTF.registerTheme = function (id, def) { reg.themes[id] = def; return def; };
  /** Система — модуль, участвующий в игровом цикле (update/draw/reset). */
  RTF.registerSystem = function (name, impl) {
    impl.name = name;
    if (!RTF.compatible(impl.requires)) { RTF.log.warn('совместимость', 'система «' + name + '» требует API ' + impl.requires.api + ', доступен ' + RTF.API); impl.quarantined = true; }
    reg.systems.push(impl); RTF[name] = impl; return impl;
  };
  /** Пакет — группа глав, локаций и миссий, подключаемая одним файлом. */
  RTF.registerPack = function (pack) {
    if (!RTF.compatible(pack.requires)) { RTF.log.warn('совместимость', 'пакет «' + pack.id + '» требует API ' + pack.requires.api + ', доступен ' + RTF.API); return pack; }
    reg.packs[pack.id] = pack;
    (pack.themes ? Object.keys(pack.themes) : []).forEach(function (k) { RTF.registerTheme(k, pack.themes[k]); });
    (pack.missions ? Object.keys(pack.missions) : []).forEach(function (k) { RTF.registerMission(k, pack.missions[k]); });
    (pack.levels || []).forEach(RTF.registerLevel);
    (pack.locations || []).forEach(RTF.registerLocation);
    if (pack.init) RTF.events.on('boot', pack.init);
    (pack.systems || []).forEach(function (s) { RTF.registerSystem(s.name, s); });
    return pack;
  };

  /* ---------- общее изменяемое состояние забега ---------- */
  RTF.S = {
    n: 0, level: null, life: null, p: null, state: 'intro', sceneId: 'street', t: 0, anim: 0, cam: 0,
    points: 0, encounters: 0, notice: 0, stamina: 100, impair: 0, choice: null, eventSeen: false,
    conflict: null, mission: null, news: [], visited: new Set(), orcMode: false, training: null,
    sport: { pull: 0, push: 0, rested: false }, tvState: {}, loc: null, shake: 0, standalone: false
  };
})();

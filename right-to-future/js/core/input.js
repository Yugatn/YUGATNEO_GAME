/* input.js — клавиатура (с переназначением), экранные кнопки, мультитач. */
(function () {
  'use strict';
  var RTF = window.RTF, $ = RTF.$, S = RTF.S;
  var defaults = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', Shift: 'ShiftLeft', c: 'KeyC', j: 'KeyQ', k: 'KeyE', e: 'KeyR', jump: 'Space', f: 'KeyF', t: 'KeyT', Escape: 'Escape' };
  var names = { ArrowUp: 'Вверх', ArrowDown: 'Вниз', ArrowLeft: 'Влево', ArrowRight: 'Вправо', Shift: 'Бег', c: 'Стелс', j: 'Удар', k: 'Блок', e: 'Диалог / помощь', jump: 'Прыжок', f: 'Взаимодействие', t: 'Телефон', Escape: 'Пауза' };
  var STORE = 'right-to-future-controls-v2';
  var keys = new Set(), pointerKeys = new Map(), physical = new Map(), bindings = Object.assign({}, defaults), capturing = null;

  function validCode(c) { return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Enter|Escape|Tab|Backspace|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Minus|Equal)$/.test(c) && c !== 'Tab'; }
  function migrate(old) {
    var merged = Object.assign({}, defaults); if (!old || typeof old !== 'object') return merged;
    var used = new Set(['KeyQ', 'KeyE', 'Space', 'KeyR']);
    Object.keys(defaults).forEach(function (k) {
      if (['j', 'k', 'e', 'jump'].indexOf(k) >= 0) return;
      var c = old[k]; if (validCode(c) && !used.has(c)) { merged[k] = c; used.add(c); } else merged[k] = null;
    });
    Object.keys(merged).forEach(function (k) {
      if (merged[k] !== null) return;
      var ch = [defaults[k], 'KeyP', 'KeyG', 'KeyH', 'KeyU', 'KeyI', 'KeyO', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
      merged[k] = ch.filter(function (c) { return !used.has(c); })[0]; used.add(merged[k]);
    });
    return merged;
  }
  function load() {
    var v = RTF.json(RTF.store.get(STORE), null);
    if (v && Object.keys(defaults).every(function (k) { return validCode(v[k]); }) && new Set(Object.values(v)).size === Object.keys(defaults).length) bindings = Object.assign({}, defaults, v);
    else bindings = migrate(RTF.json(RTF.store.get('right-to-future-controls-v1'), null));
  }
  function store() { RTF.store.set(STORE, JSON.stringify(bindings)); }
  function label(c) { if (c === 'Space') return 'Пробел'; return c.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'Shift L').replace('ShiftRight', 'Shift R').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→'); }
  function actionFor(code) {
    var exact = Object.keys(bindings).filter(function (k) { return bindings[k] === code; })[0]; if (exact) return exact;
    var al = { KeyW: 'ArrowUp', KeyS: 'ArrowDown', KeyA: 'ArrowLeft', KeyD: 'ArrowRight', ShiftRight: 'Shift' }, k = al[code];
    return k && bindings[k] === defaults[k] ? k : null;
  }
  function renderVirtual() {
    var buttons = Array.from(document.querySelectorAll('[data-key]')).concat(['interact', 'help', 'phone', 'pause'].map($));
    var extra = { interact: 'f', help: 'e', phone: 't', pause: 'Escape' }, arrows = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }, al = { ArrowUp: 'W', ArrowDown: 'S', ArrowLeft: 'A', ArrowRight: 'D' };
    buttons.forEach(function (b) {
      if (!b) return; var k = b.dataset.key || extra[b.id]; if (!bindings[k]) return;
      var nm = arrows[k] || names[k], alias = al[k] && actionFor('Key' + al[k]) === k ? ' / ' + al[k] : '', key = label(bindings[k]) + alias;
      b.replaceChildren(); var t = document.createElement('span'); t.textContent = nm; var h = document.createElement('kbd'); h.textContent = key; b.append(t, h);
      b.setAttribute('aria-label', names[k] + ': ' + key); b.title = names[k] + ' — ' + key;
    });
  }
  function renderKeys() {
    renderVirtual(); var box = $('keygrid'); if (!box) return; box.replaceChildren();
    Object.keys(names).forEach(function (k) {
      var row = document.createElement('label'), l = document.createElement('span'); l.textContent = names[k];
      var b = document.createElement('button'); b.textContent = capturing === k ? 'Нажмите…' : label(bindings[k]); b.setAttribute('aria-pressed', String(capturing === k));
      b.onclick = function () { if (S.state === 'playing') RTF.actions.pause(); capturing = k; keys.clear(); physical.clear(); $('keymsg').textContent = 'Назначение: ' + names[k]; renderKeys(); };
      row.append(l, b); box.append(row);
    });
  }
  function assign(action, code) {
    if (!validCode(code)) return 'Эта клавиша недоступна.';
    if (Object.keys(bindings).some(function (k) { return k !== action && bindings[k] === code; })) return 'Клавиша уже назначена другому действию.';
    bindings[action] = code; store(); return '';
  }
  function clearAll() { keys.clear(); pointerKeys.clear(); physical.clear(); }
  function held() { var a = arguments; for (var i = 0; i < a.length; i++) { if (keys.has(a[i])) return true; var vs = Array.from(pointerKeys.values()); if (vs.indexOf(a[i]) >= 0) return true; } return false; }

  function bind() {
    window.addEventListener('keydown', function (e) {
      if (capturing) { e.preventDefault(); if (e.repeat) return; var er = assign(capturing, e.code); $('keymsg').textContent = er || 'Клавиша сохранена.'; if (!er) capturing = null; renderKeys(); return; }
      var k = actionFor(e.code); if (!k) return;
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].indexOf(e.target.tagName) >= 0) return;
      if (e.target && e.target.tagName === 'BUTTON' && ['Enter', 'Space'].indexOf(e.code) >= 0 && S.state !== 'playing') return;
      if (S.state !== 'playing' && k !== 'Escape') return;
      e.preventDefault(); var A = RTF.actions;
      if (k === 'Escape' && !e.repeat) { A.pause(); return; }
      if (k === 'e' && !e.repeat) { A.help(); return; }
      if (k === 'f' && !e.repeat) { A.interact(); return; }
      if (k === 't' && !e.repeat) { A.phone(); return; }
      if (S.state === 'playing') { physical.set(e.code, k); keys.add(k); }
    });
    window.addEventListener('keyup', function (e) {
      var k = physical.get(e.code); physical.delete(e.code);
      if (k && Array.from(physical.values()).indexOf(k) < 0) keys.delete(k);
    });
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', function () { if (document.hidden && S.state === 'playing') RTF.actions.pause(); });
    document.querySelectorAll('[data-key]').forEach(function (b) {
      b.onpointerdown = function (e) { e.preventDefault(); if (S.state === 'playing') { pointerKeys.set(e.pointerId, b.dataset.key); b.setPointerCapture(e.pointerId); } };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = function (e) { pointerKeys.delete(e.pointerId); };
    });
    $('keyreset').onclick = function () { bindings = Object.assign({}, defaults); capturing = null; keys.clear(); physical.clear(); store(); renderKeys(); $('keymsg').textContent = 'Стандартное управление восстановлено.'; };
    $('settings').addEventListener('toggle', function () { if (!$('settings').open) { capturing = null; renderKeys(); } });
    $('phone').onclick = function () { RTF.actions.phone(); }; $('interact').onclick = function () { RTF.actions.interact(); };
    $('help').onclick = function () { RTF.actions.help(); }; $('pause').onclick = function () { RTF.actions.pause(); };
  }

  RTF.input = { keys: keys, pointerKeys: pointerKeys, physical: physical, held: held, clearAll: clearAll, label: label, bind: bind, load: load, render: renderKeys,
    get bindings() { return bindings; }, names: names };
  RTF.labelKey = function (a) { return label(bindings[a]); };
})();

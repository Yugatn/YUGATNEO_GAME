/* music.js — подключает музыкальный движок (js/audio/music-engine.js) к игре:
 *   • выбирает настроение по месту и обстановке: утро/день, закат, ночь на улице; комната; библиотека; спортзал; клуб; поездка;
 *     Ханой; пауза-дыхание; орк; финал;
 *   • напряжение растёт (стресс ≥ 70, выбор, конфликт, громкий ТВ) — музыка становится собраннее и быстрее;
 *   • у каждой главы своя тональность и «зерно» мелодии;
 *   • включается только после первого нажатия (правило браузеров); пауза, когда вкладка скрыта;
 *   • настройки: «⚙ Настройки» (вкл/выкл, громкость), кнопка 🎵 в шапке.
 * API: RTF.music.mood() · .refresh() · .toggle() · .pick() (настроение, которое выбрала бы игра сейчас). */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine;
  if (!window.RTFMusic) return;
  var M = RTFMusic.create({ volume: .55 }); if (!M) return;
  var KEYS = [0, 2, -2, 3, -3, 5, -5, 1, -1, 4, -4, 2, 0, -2, 3, -3, 0], unlocked = false, finale = false;
  var LOC = { club: 'club', gym: 'gym', library: 'library', station: 'travel', 'airport-svo': 'travel', hanoi: 'hanoi' };
  function cfg(k, d) { return RTF.settings ? RTF.settings.value(k) : d; }
  function enabled() { return cfg('music', true) !== false; }

  function pick() {
    var life = S.life || {}, scene = E.sceneName, mood, tension = 0;
    var hd = document.querySelector('#modal h2'), open = document.querySelector('#modal .orb') || (hd && /Пауза/.test(hd.textContent));
    if (S.orcMode || life.orc) mood = 'orc';
    else if (open) mood = 'breath';
    else if (finale) mood = 'finale';
    else if (scene === 'ride') mood = 'travel';
    else if (scene === 'book') mood = 'library';
    else if (scene === 'room') mood = (S.loc && LOC[S.loc.id]) || 'room';
    else { var env = RTF.fx && RTF.fx.env ? RTF.fx.env() : { time: 'day' }; mood = env.time === 'dusk' ? 'dusk' : env.time === 'night' ? 'night' : 'day'; }
    if (mood !== 'orc' && mood !== 'breath') {
      var stress = life.stress == null ? 15 : life.stress;
      if (stress >= 70) tension = Math.max(tension, .6 + Math.min(.3, (stress - 70) / 100));
      if (S.state === 'decision') tension = Math.max(tension, .45);
      if (S.conflict) tension = Math.max(tension, .9);
      if (RTF.tv && RTF.tv.exposure >= 50) tension = Math.max(tension, .55);
    }
    var n = S.n || 0; return { mood: mood, tension: tension, seed: n + 1, key: KEYS[n % KEYS.length] };
  }
  function refresh() {
    var on = enabled() && unlocked && !document.hidden;
    if (!on) { if (M.running()) M.pause(); updateBtn(); return; }
    var p = RTF.safe('музыка: выбор настроения', pick, null); if (!p) return;
    M.setVolume(cfg('musicVol', 55) / 100); M.setMood(p.mood, p); if (!M.running() || !started) { started = true; M.start(); } else M.resume();
    updateBtn();
  }
  var started = false, btn = null;
  function updateBtn() { if (!btn) return; var on = enabled(); btn.textContent = on ? '🎵' : '🔇'; btn.title = on ? 'Музыка включена (нажмите, чтобы выключить)' : 'Музыка выключена (нажмите, чтобы включить)'; btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }

  var music = {
    pick: pick, refresh: refresh, mood: function () { return M.mood(); }, running: function () { return M.running(); },
    toggle: function () { if (RTF.settings) RTF.settings.set('music', !enabled()); unlocked = true; refresh(); }
  };
  RTF.registerSystem('music', music);

  function unlock() { if (unlocked) return; unlocked = true; refresh(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, unlock, { once: false, passive: true, capture: true }); });
  /* iOS/Safari разблокирует звук только на click/touchend: повторяем попытку на каждом таком событии, пока звук не пошёл */
  ['click', 'touchend'].forEach(function (ev) { document.addEventListener(ev, function () { unlocked = true; if (enabled() && !M.running()) { refresh(); M.resume(); } }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', refresh);
  RTF.events.on('level:load', function () { finale = false; setTimeout(refresh, 0); });
  RTF.events.on('level:finished', function (ctx) { if (ctx && ctx.n === RTF.registry.levels.length - 1) { finale = true; refresh(); } });
  RTF.events.on('boot', function () {
    var top = document.querySelector('.topbtns');
    if (top && !document.getElementById('musicBtn')) { btn = document.createElement('button'); btn.id = 'musicBtn'; btn.onclick = music.toggle; top.appendChild(btn); updateBtn(); }
    setInterval(refresh, 1000);
  });
})();

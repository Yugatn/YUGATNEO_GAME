/* boot.js — запуск: режим «campaign» (index.html) или «location:ID» (отдельная страница локации). */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine, ui = RTF.ui, $ = RTF.$, reg = RTF.registry;

  function freshPlayer(hp) { return { x: 85, y: 320, hp: hp || 100, dir: 1, flash: 0, moving: false, pose: 'idle', z: 0, vz: 0, jumpHeld: false }; }
  function validRun(run) { return run && run.ts && Date.now() - run.ts < 6 * 3600 * 1000; }

  function wire(mode) {
    $('restart').onclick = function () { E.loadLevel(S.n); };
    $('reset').onclick = function () { if (confirm('Сбросить локальный прогресс?')) { RTF.save.reset(); E.loadLevel(0); } };
    $('full').onclick = function () { var d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(function () { ui.msg('Полноэкранный режим недоступен в этом браузере.'); }); };
    $('appearanceBtn').onclick = function () { RTF.appearance.openFromHeader(); };
    $('healthBtn').onclick = function () { RTF.health.openGuide(); };
    $('mapBtn').onclick = function () { RTF.travel.openMap(); };
    if (mode === 'location') {
      var b = document.createElement('button'); b.textContent = '← К кампании'; b.onclick = function () { if (S.state === 'playing') E.returnToStreet(); else ui.msg('Сначала закрой текущее окно.'); };
      document.querySelector('.topbtns').prepend(b);
    }
  }

  function boot() {
    var spec = RTF.startSpec || 'campaign', mode = /^location:/.test(spec) ? 'location' : 'campaign';
    E.pageMode = mode;
    ui.mount(mode); RTF.input.load(); RTF.input.bind(); RTF.input.render();
    RTF.save.load(); RTF.save.loadAppearance();
    var save = RTF.save.data;
    S.n = Math.min(save.unlocked, reg.levels.length - 1); S.level = reg.levels[S.n]; S.life = Object.assign({}, save.life); S.p = freshPlayer(); S.mission = E.makeMission(S.level);
    RTF.events.emit('boot'); wire(mode); ui.renderModules(); ui.renderLevels();
    var qs = new URLSearchParams(location.search), run = RTF.save.session.load(); if (!validRun(run)) run = null;

    if (mode === 'campaign') {
      if (qs.get('resume') && run) {
        E.restoreRun(run);
        if (run.street) {
          RTF.Street.begin(S.n, { enemyCount: run.street.enemyCount }); RTF.Street.restore(run.street); E.setScene('street'); S.sceneId = 'street';
          $('objective').textContent = S.level.area + ' · ' + S.level.brief + ' Цель: ' + S.level.goal; ui.renderLevels(); S.state = 'playing'; RTF.Street.afterReturn(run.opts || {});
        } else E.returnToStreet(run.opts || { spawnAt: 'station' });
        RTF.save.session.clear();
      } else E.loadLevel(save.unlocked);
      history.replaceState && history.replaceState(null, '', location.pathname);
    } else {
      var id = spec.slice(9), loc = reg.locations[id];
      if (!loc) { $('app').insertAdjacentHTML('afterbegin', '<p style="color:#f99;padding:16px">Неизвестная локация: ' + id + '</p>'); return; }
      if (run && run.target === id) { E.restoreRun(run); S.standalone = false; } else { S.standalone = true; E.carried = null; }
      S.life.orc = S.life.orc; S.orcMode = !!S.life.orc;
      var opts = (run && run.target === id && run.opts) || {};
      if (opts.final) S.homeFinal = true;
      E.sceneName = 'room'; RTF.Room.enter(loc, Object.assign({ inline: true }, opts));
      $('objective').textContent = '';
      ui.msg(S.standalone ? 'Отдельная страница локации. Выход ведёт в кампанию.' : 'Ты вошёл: ' + (loc.title || id) + '.');
    }
    E.start();
  }
  RTF.boot = boot;
  boot();
})();

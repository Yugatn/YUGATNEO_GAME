/* mg.js — общий каркас мини-игр: шапка, рекорды, экран результата и награды для основной игры.
 *
 *   MG.init('reaction');                   // строит шапку, возвращает запись каталога
 *   MG.finish({ stars:2, headline:'…', lines:['…'], again: function(){…}, best:'1.2 с' });
 *
 * Награды (за каждую НОВУЮ звезду): здоровье мозга +3, очки +20 и бонусы игры (catalog.fx). Они записываются в
 * сохранение основной игры и в «сессию» (чтобы при возврате в клуб прогресс не терялся). Если игра открыта сама по себе,
 * записываются только рекорды. */
(function () {
  'use strict';
  var RKEY = 'right-to-future-minigames-v1', SAVE = 'right-to-future-v2', SESS = 'right-to-future-session-v1';
  var me = document.currentScript, ROOT = me.src.replace(/shared\/mg\.js(\?.*)?$/, ''), GAME_ROOT = ROOT.replace(/minigames\/$/, '');
  function st(kind) { try { return window[kind]; } catch (e) { return null; } }
  function get(s, k) { try { var v = s && s.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function put(s, k, v) { try { s && s.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var LABEL = { brain: 'здоровье мозга', focus: 'внимание', education: 'образование', karma: 'карма', support: 'поддержка', risk: 'риск', stress: 'напряжение' };

  var MG = window.MG = {
    ROOT: ROOT, game: null,
    records: function () { return get(st('localStorage'), RKEY) || {}; },
    record: function (id) { return MG.records()[id] || { stars: 0, plays: 0, best: '' }; },
    inClub: function () { var run = get(st('sessionStorage'), SESS) || get(st('localStorage'), SESS); return !!(run && run.target === 'club' && run.ts && Date.now() - run.ts < 6 * 3600 * 1000); },
    backUrl: function () { return MG.inClub() ? GAME_ROOT + 'locations/club.html' : ROOT + 'index.html'; },
    starsHtml: function (n) { var s = ''; for (var i = 1; i <= 3; i++) s += '<span class="' + (i <= n ? '' : 'off') + '">★</span>'; return '<span class="stars">' + s + '</span>'; },
    rnd: function (n) { return Math.floor(Math.random() * n); },
    pick: function (a) { return a[MG.rnd(a.length)]; },
    shuffle: function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = MG.rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
    fmt: function (ms) { var s = ms / 1000, m = Math.floor(s / 60); return (m ? m + ':' + ('0' + Math.floor(s % 60)).slice(-2) : s.toFixed(1) + ' с'); },
    $: function (id) { return document.getElementById(id); },
    h: function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; },
    beep: function (f, d) { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; MG._ac = MG._ac || new C(); var o = MG._ac.createOscillator(), g = MG._ac.createGain(); o.frequency.value = f; g.gain.value = .06; o.connect(g); g.connect(MG._ac.destination); o.start(); o.stop(MG._ac.currentTime + (d || .15)); } catch (e) {} },

    init: function (id) {
      try {   // настройки доступности из основной игры (js/systems/settings.js)
        var pr = JSON.parse(localStorage.getItem('right-to-future-settings-v1') || 'null') || {};
        if (pr.calm === undefined && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) pr.calm = true;
        ['calm', 'big', 'contrast'].forEach(function (k) { document.body.classList.toggle('pref-' + k, !!pr[k]); });
        if (pr.music !== false && window.AudioContext) {   // музыка (генеративная), как в основной игре; стартует после первого нажатия
          var sc = document.createElement('script'); sc.src = '../js/audio/music-engine.js';
          sc.onload = function () {
            var m = window.RTFMusic && RTFMusic.create({ volume: (pr.musicVol == null ? 55 : pr.musicVol) / 100 * .7 }); if (!m) return;
            m.setMood(id === 'calm' ? 'breath' : 'puzzle', { seed: id.length + 1 });
            var go = function () { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); m.start(); };
            document.addEventListener('pointerdown', go, true); document.addEventListener('keydown', go, true);
            document.addEventListener('visibilitychange', function () { if (document.hidden) m.pause(); else if (m.running() || m.ctx()) m.resume(); });
          };
          document.head.appendChild(sc);
        }
      } catch (e) {}
      var game = (window.MG_CATALOG || []).filter(function (g) { return g.id === id; })[0] || { id: id, title: id, icon: '🎮', skills: '', desc: '', fx: {} };
      MG.game = game; document.title = game.title + ' — Игровой клуб';
      var app = document.querySelector('.mg-app'), head = MG.h('header', 'mg-head');
      head.innerHTML = '<a class="btn" id="mgBack" href="' + MG.backUrl() + '">← ' + (MG.inClub() ? 'В клуб' : 'К списку игр') + '</a>' +
        '<div class="grow"><h1>' + game.icon + ' ' + game.title + '</h1><p class="sk">Тренирует: ' + game.skills + '</p></div><div class="mg-best" id="mgBest"></div>';
      app.insertBefore(head, app.firstChild);
      var d = MG.h('div', 'card'); d.innerHTML = '<p>' + game.desc + '</p>'; app.insertBefore(d, head.nextSibling);
      var ov = MG.h('div', 'overlay'); ov.id = 'mgOverlay'; ov.hidden = true; ov.innerHTML = '<div class="modal" id="mgModal"></div>'; document.body.appendChild(ov);
      MG.refreshBest(); return game;
    },
    refreshBest: function () {
      var r = MG.record(MG.game.id), el = MG.$('mgBest');
      if (el) el.innerHTML = MG.starsHtml(r.stars) + '<br>' + (r.plays ? 'Лучшее: ' + (r.best || '—') + ' · партий: ' + r.plays : 'Ещё не играл');
    },
    reward: function (fx, pts) {
      var apply = function (l) {
        if (!l) return; Object.keys(fx).forEach(function (k) {
          var min = k === 'karma' ? -100 : 0, v = (l[k] == null ? (k === 'brain' || k === 'repro' ? 100 : 0) : l[k]) + fx[k];
          if (k === 'brain') v = Math.min(v, l.brainCap == null ? 100 : l.brainCap);
          l[k] = Math.max(min, Math.min(100, v));
        });
      };
      var s = get(st('localStorage'), SAVE); if (s && s.life) { apply(s.life); put(st('localStorage'), SAVE, s); }
      [st('sessionStorage'), st('localStorage')].forEach(function (store) { var run = get(store, SESS); if (run && run.life) { apply(run.life); run.points = (run.points || 0) + pts; run.life.mgPlays = (run.life.mgPlays || 0) + 1; put(store, SESS, run); } });
    },
    finish: function (res) {
      var g = MG.game, recs = MG.records(), rec = recs[g.id] || { stars: 0, plays: 0, best: '' }, stars = Math.max(0, Math.min(3, res.stars | 0));
      var gained = Math.max(0, stars - rec.stars);
      rec.plays++; if (stars > rec.stars || (stars === rec.stars && res.best && !rec.best)) { rec.best = res.best || rec.best; } rec.stars = Math.max(rec.stars, stars);
      recs[g.id] = rec; put(st('localStorage'), RKEY, recs);
      var fx = {}, text = '';
      if (gained > 0) { fx.brain = 3 * gained; Object.keys(g.fx || {}).forEach(function (k) { fx[k] = g.fx[k] * gained; }); MG.reward(fx, 20 * gained);
        text = 'Новые звёзды: +' + gained + '. Награда: ' + Object.keys(fx).map(function (k) { return (fx[k] > 0 ? '+' : '') + fx[k] + ' ' + LABEL[k]; }).join(', ') + ', +' + (20 * gained) + ' очков.'; }
      else if (stars > 0) { MG.reward({ brain: 1 }, 0); text = 'Повтор: +1 к здоровью мозга. Большая награда — только за новые звёзды.'; }
      else text = 'Без звёзд награда не начисляется. Попробуй ещё раз!';
      if (!MG.inClub()) text += ' (Игра открыта отдельно: награда сохранена только в рекордах.)';
      MG.refreshBest();
      var m = MG.$('mgModal'); m.innerHTML = '<h2>' + (res.headline || (stars ? 'Готово!' : 'Не получилось')) + '</h2>' + MG.starsHtml(stars) +
        (res.lines || []).map(function (l) { return '<p>' + l + '</p>'; }).join('') + '<p class="reward">' + text + '</p>' +
        '<div class="row"><button class="btn primary" id="mgAgain">Играть снова</button><a class="btn" href="' + MG.backUrl() + '">' + (MG.inClub() ? 'Вернуться в клуб' : 'К списку игр') + '</a></div>';
      MG.$('mgOverlay').hidden = false;
      MG.$('mgAgain').onclick = function () { MG.$('mgOverlay').hidden = true; if (res.again) res.again(); else location.reload(); };
      MG.$('mgAgain').focus();
    },
    hideResult: function () { MG.$('mgOverlay').hidden = true; }
  };
})();

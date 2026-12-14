/* sound.js — мягкие звуки интерфейса, синтезируются прямо в браузере (файлов нет, размер игры не растёт).
 * По умолчанию ВЫКЛЮЧЕНЫ: включаются в «⚙ Настройки» (браузеры разрешают звук только после действия пользователя).
 * Дыхательная пауза получает звуковую подсказку: вдох — нота плавно растёт, выдох — плавно опускается.
 *
 * API: RTF.sound.play('good'|'ok'|'soft'|'bad'|'click')   RTF.sound.cue('inhale'|'exhale')   RTF.sound.on() */
(function () {
  'use strict';
  var RTF = window.RTF, ac = null;
  function on() { return !!(RTF.settings && RTF.settings.get('sound')); }
  function ctx() { try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = ac || new C(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } }
  /* нота: from → to Гц за dur секунд, громкость vol, задержка delay */
  function tone(from, to, dur, vol, delay, type) {
    var a = ctx(); if (!a) return; var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.linearRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.08, dur / 3)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .05);
  }
  var SOUNDS = {
    good: function () { tone(523, 523, .16, .07, 0); tone(659, 659, .16, .07, .13); tone(784, 784, .3, .07, .26); },
    ok:   function () { tone(523, 523, .14, .06, 0); tone(659, 659, .24, .06, .12); },
    soft: function () { tone(440, 440, .22, .05, 0); },
    bad:  function () { tone(220, 196, .3, .06, 0, 'triangle'); },
    click: function () { tone(660, 660, .05, .04, 0); }
  };
  var snd = {
    on: on,
    play: function (n) { if (!on() || !SOUNDS[n]) return; try { SOUNDS[n](); } catch (e) {} },
    cue: function (k) {
      if (!on()) return; try { if (k === 'inhale') tone(220, 330, 4, .05, 0); else if (k === 'exhale') tone(330, 196, 6, .05, 0); } catch (e) {}
    }
  };
  RTF.registerSystem('sound', snd);
  var ev = RTF.events;
  ev.on('achievement', function () { snd.play('good'); });
  ev.on('quest:done', function () { snd.play('ok'); });
  ev.on('theory:quiz', function (r) { snd.play(r && r.pass ? 'good' : 'soft'); });
  ev.on('review:done', function (r) { snd.play(r && r.score >= 4 ? 'good' : 'soft'); });
  ev.on('calm', function () { snd.play('soft'); });
  ev.on('level:finished', function () { snd.play('good'); });
})();

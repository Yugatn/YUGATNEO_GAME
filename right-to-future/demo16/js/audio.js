/* audio.js — AudioManager демо: три независимые громкости (общая/музыка/эффекты), библиотека синтезированных эффектов в духе FM-чипа,
 * музыка — MIDI-файлы (assets/music) через js/midi.js. Без пользовательского жеста звук не стартует. */
(function (root) {
  'use strict';
  var P16 = root.P16;
  var KEY = 'right-to-future-16bit-audio';
  var A = P16.Audio = {
    vol: { master: .8, music: .55, sfx: .8 }, muted: false, ctx: null, sfxBus: null, player: null, musBus: null, songs: {}, want: null, cur: null, pausedPos: 0, started: false, TRACKS: ['title', 'street', 'tension', 'road', 'waltz', 'win', 'lose'],
    load: function () { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { ['master', 'music', 'sfx'].forEach(function (k) { if (typeof s[k] === 'number') A.vol[k] = Math.max(0, Math.min(1, s[k])); }); A.muted = !!s.muted; } } catch (e) {} },
    save: function () { try { localStorage.setItem(KEY, JSON.stringify({ master: A.vol.master, music: A.vol.music, sfx: A.vol.sfx, muted: A.muted })); } catch (e) {} },
    start: function () {            // вызывать из обработчика жеста
      if (A.started) { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); return; }
      var C = root.AudioContext || root.webkitAudioContext; if (!C) return; A.started = true;
      A.ctx = new C(); A.sfxBus = A.ctx.createGain(); A.sfxBus.connect(A.ctx.destination);
      A.musBus = A.ctx.createGain(); A.musBus.connect(A.ctx.destination);
      if (P16.Midi) A.player = new P16.Midi.Player(A.ctx, A.musBus);
      A.apply(); if (A.want) A.track(A.want.name, A.want.o);
    },
    apply: function () {
      var m = A.muted ? 0 : A.vol.master;
      if (A.sfxBus) A.sfxBus.gain.value = m * A.vol.sfx;
      if (A.musBus) A.musBus.gain.value = m * A.vol.music * .9;
    },
    set: function (k, v) { A.vol[k] = Math.max(0, Math.min(1, v)); A.apply(); A.save(); },
    toggleMute: function () { A.muted = !A.muted; A.apply(); A.save(); return A.muted; },
    /* ----- музыка: MIDI-треки (assets/music/*.mid) ----- */
    loadSong: function (name) {
      if (A.songs[name]) return Promise.resolve(A.songs[name]);
      return fetch('assets/music/' + name + '.mid').then(function (r) { if (!r.ok) throw new Error('нет трека ' + name); return r.arrayBuffer(); }).then(function (b) { return (A.songs[name] = P16.Midi.parse(b)); });
    },
    /* track('street') — зациклить; track('win', {loop:false, then:'title'}) — сыграть один раз и перейти к другому */
    track: function (name, o) {
      o = o || {}; A.want = { name: name, o: o }; if (!A.player) return;
      var tok = {}; A._tok = tok;
      A.loadSong(name).then(function (song) {
        if (A._tok !== tok) return;
        var go = function () {
          if (A._tok !== tok) return; A.cur = { name: name, o: o };
          A.player.play(song, { loop: o.loop !== false, from: o.from || 0, onend: function () { if (o.then) A.track(o.then, o.thenOpts); } });
        };
        if (A.player.song) { A.player.fadeOut(.25); setTimeout(go, 270); } else go();
      }).catch(function (e) { if (root.console) console.warn('Музыка: ' + e.message); });
    },
    pause: function () { if (A.player && A.player.song) { A.pausedPos = A.player.position(); A.player.fadeOut(.12); var p = A.player; setTimeout(function () { if (A.paused) p.stop(); }, 140); } A.paused = true; },
    resume: function () { A.paused = false; if (A.player && A.want) A.track(A.want.name, Object.assign({}, A.want.o, { from: A.pausedPos })); },

    /* ----- библиотека эффектов: ноты/шум с огибающими ----- */
    tone: function (o) {
      if (!A.ctx || A.ctx.state !== 'running') return; var t = A.ctx.currentTime + (o.at || 0), osc = A.ctx.createOscillator(), g = A.ctx.createGain();
      osc.type = o.type || 'square'; osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + o.d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .25, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + o.d);
      osc.connect(g); g.connect(A.sfxBus); osc.start(t); osc.stop(t + o.d + .03);
    },
    noise: function (o) {
      if (!A.ctx || A.ctx.state !== 'running') return; var t = A.ctx.currentTime + (o.at || 0), n = Math.floor(A.ctx.sampleRate * o.d), buf = A.ctx.createBuffer(1, n, A.ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); s.buffer = buf; f.type = o.ft || 'bandpass'; f.frequency.value = o.f || 1200;
      g.gain.setValueAtTime(o.v || .3, t); g.gain.exponentialRampToValueAtTime(.001, t + o.d); s.connect(f); f.connect(g); g.connect(A.sfxBus); s.start(t);
    },
    sfx: function (name) { var f = A.lib[name]; if (f) f(); },
    lib: {}
  };
  var L = A.lib;
  L.step = function () { A.noise({ d: .05, f: 500, v: .08 }); };
  L.jump = function () { A.tone({ f: 260, f2: 640, d: .16, v: .16 }); };
  L.land = function () { A.noise({ d: .08, f: 300, v: .14 }); };
  L.whoosh = function () { A.noise({ d: .14, f: 1800, v: .14 }); A.tone({ f: 500, f2: 200, d: .1, v: .05, type: 'sawtooth' }); };
  L.hit = function () { A.noise({ d: .12, f: 900, v: .35 }); A.tone({ f: 180, f2: 60, d: .14, v: .3 }); };
  L.hurt = function () { A.tone({ f: 300, f2: 90, d: .26, v: .24, type: 'sawtooth' }); A.noise({ d: .1, f: 700, v: .2 }); };
  L.block = function () { A.noise({ d: .09, f: 1800, v: .1, ft: 'bandpass' }); A.tone({ f: 220, f2: 150, d: .1, v: .09 }); };
  L.dodge = function () { A.noise({ d: .18, f: 900, v: .12, ft: 'highpass' }); A.tone({ f: 420, f2: 840, d: .12, v: .06 }); };
  L.pick = function () { A.tone({ f: 660, d: .08, v: .18 }); A.tone({ f: 990, d: .12, v: .18, at: .07 }); };
  L.talk = function () { A.tone({ f: 330, d: .06, v: .12, type: 'triangle' }); A.tone({ f: 392, d: .06, v: .12, type: 'triangle', at: .07 }); A.tone({ f: 523, d: .1, v: .12, type: 'triangle', at: .14 }); };
  L.good = function () { [523, 659, 784, 1047].forEach(function (f, i) { A.tone({ f: f, d: .16, v: .16, at: i * .08 }); }); };
  L.bad = function () { [330, 262, 196].forEach(function (f, i) { A.tone({ f: f, d: .22, v: .18, at: i * .12, type: 'sawtooth' }); }); };
  L.alert = function () { A.tone({ f: 880, d: .07, v: .14 }); A.tone({ f: 880, d: .07, v: .14, at: .1 }); };
  L.menu = function () { A.tone({ f: 740, d: .05, v: .12 }); };
  L.start = function () { [262, 330, 392, 523].forEach(function (f, i) { A.tone({ f: f, d: .14, v: .16, at: i * .06, type: 'triangle' }); }); };
})(window);

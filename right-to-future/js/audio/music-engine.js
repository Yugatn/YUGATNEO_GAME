/* music-engine.js — процедурная (генеративная) музыка на Web Audio. Никаких аудиофайлов: ноты, тембры и ритм создаются кодом,
 * поэтому не нужны лицензии, а размер игры не растёт. Автономный файл: работает и в игре, и на страницах мини-игр.
 *
 *   var m = RTFMusic.create();            // AudioContext создаётся лениво
 *   m.start();                            // вызывать из обработчика действия пользователя (политика автовоспроизведения)
 *   m.setMood('dusk', { seed: 3, key: 0, tension: 0 });   // плавный переход между настроениями
 *   m.setVolume(0.6); m.stop();
 *   RTFMusic.moods                         // список настроений: day, dusk, night, room, library, gym, club, travel, hanoi, breath, orc, finale, puzzle
 *   RTFMusic.render(mood, seconds, opts)  // → Promise<{ left, right, rate }> — офлайн-рендер (для проверки и превью)
 *
 * Как устроено: у каждого настроения — тональность, темп, гамма, последовательность аккордов и набор слоёв (пэд, бас, арпеджио,
 * мелодия, колокольчики, ударные). Мелодия и арпеджио выбираются псевдослучайно по «зерну» (seed): одна и та же глава звучит похоже,
 * разные главы — по-разному. Напряжение (tension 0…1) добавляет пульс баса, мягкий бас-барабан и ускоряет темп. */
(function (root) {
  'use strict';
  var LOOK = 0.45;   // на сколько секунд вперёд планируем ноты
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  var CH = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], sus2: [0, 2, 7], add9: [0, 4, 7, 14], dim: [0, 3, 6], dom7: [0, 4, 7, 10] };
  var PENT = [0, 2, 4, 7, 9], MINP = [0, 3, 5, 7, 10], MAJ = [0, 2, 4, 5, 7, 9, 11];

  /* root — полутонов выше до (C3 = 48); prog: [смещение аккорда, тип]; barsPer — тактов на аккорд.
   * Слои: pad, bass ('long'|'pulse'|'walk'|0), arp, mel (плотность 0…1), bell, kick (0|1 лоуфай|2 четыре четверти|3 мягкий), hat (0…1), snare (0|1), lead ('chip'|'saw'|0), swing */
  var MOODS = {
    day:     { bpm: 76, root: 0, scale: PENT, prog: [[0, 'add9'], [9, 'min7'], [5, 'maj7'], [7, 'sus2']], barsPer: 1, pad: .9, bass: 'long', arp: .5, mel: .32, bell: .15, kick: 0, hat: 0, vol: 1 },
    dusk:    { bpm: 66, root: 9, scale: MINP, prog: [[0, 'min7'], [8, 'maj7'], [3, 'add9'], [10, 'maj']], barsPer: 1, pad: 1, bass: 'long', arp: .42, mel: .28, bell: .2, kick: 0, hat: 0, vol: 1 },
    night:   { bpm: 58, root: 2, scale: MINP, prog: [[0, 'min'], [8, 'maj7'], [3, 'maj'], [10, 'sus2']], barsPer: 1, pad: 1, bass: 'long', arp: .22, mel: .14, bell: .38, kick: 0, hat: 0, vol: .95 },
    room:    { bpm: 70, root: 5, scale: PENT, prog: [[0, 'maj7'], [9, 'min7'], [2, 'min7'], [7, 'sus2']], barsPer: 1, pad: .6, bass: 'walk', arp: .3, mel: .3, bell: .12, kick: 1, hat: .5, snare: 1, swing: .12, vol: 1 },
    library: { bpm: 60, root: 7, scale: PENT, prog: [[0, 'maj7'], [9, 'min7'], [5, 'maj7'], [2, 'sus2']], barsPer: 1, pad: .9, bass: 'long', arp: .12, mel: .18, bell: .4, kick: 0, hat: 0, vol: .9 },
    gym:     { bpm: 118, root: 9, scale: MINP, prog: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']], barsPer: 1, pad: .35, bass: 'pulse', arp: .65, mel: .25, bell: 0, kick: 2, hat: .9, snare: 1, lead: 'saw', vol: 1.15 },
    club:    { bpm: 108, root: 0, scale: PENT, prog: [[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'maj']], barsPer: 1, pad: .0, bass: 'pulse', arp: .8, mel: .6, bell: 0, kick: 2, hat: .7, snare: 1, lead: 'chip', vol: 1.15 },
    travel:  { bpm: 96, root: 2, scale: PENT, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']], barsPer: 1, pad: .6, bass: 'walk', arp: .55, mel: .35, bell: .1, kick: 3, hat: .6, swing: .2, vol: 1 },
    hanoi:   { bpm: 88, root: 7, scale: PENT, prog: [[0, 'maj'], [5, 'maj'], [7, 'sus2'], [0, 'add9']], barsPer: 1, pad: .55, bass: 'walk', arp: .5, mel: .45, bell: .3, kick: 3, hat: .45, swing: .15, vol: 1 },
    breath:  { bpm: 24, root: 0, scale: PENT, prog: [[0, 'sus2'], [5, 'maj7']], barsPer: 1, pad: 1, bass: 0, arp: 0, mel: 0, bell: 0, kick: 0, hat: 0, swell: true, vol: 1.1 },
    orc:     { bpm: 50, root: 1, scale: [0, 1, 3, 6, 7], prog: [[0, 'dim'], [6, 'dim']], barsPer: 2, pad: .8, bass: 'long', arp: 0, mel: 0, bell: .1, kick: 0, hat: 0, dark: true, vol: .9 },
    finale:  { bpm: 72, root: 0, scale: PENT, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj7']], barsPer: 1, pad: 1, bass: 'long', arp: .6, mel: .5, bell: .4, kick: 0, hat: 0, vol: 1 },
    puzzle:  { bpm: 84, root: 2, scale: PENT, prog: [[0, 'maj7'], [7, 'maj'], [9, 'min7'], [5, 'maj7']], barsPer: 1, pad: .5, bass: 'walk', arp: .3, mel: .3, bell: .15, kick: 3, hat: .4, swing: .1, vol: .8 }
  };

  function Engine(ctx, opts) {
    opts = opts || {};
    var self = this, offline = !!opts.offline;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = .02; comp.release.value = .3;
    var master = ctx.createGain(); master.gain.value = 0; master.connect(comp); comp.connect(ctx.destination);
    var verbIn = ctx.createGain(), conv = ctx.createConvolver(), verbOut = ctx.createGain(); verbOut.gain.value = .55;
    (function () { var len = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(2, len, ctx.sampleRate), r = rng(7);
      for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < len; i++) { var t = i / len; d[i] = (r() * 2 - 1) * Math.pow(1 - t, 3.2); } }
      conv.buffer = b; })();
    verbIn.connect(conv); conv.connect(verbOut); verbOut.connect(master);
    var noiseBuf = (function () { var len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), r = rng(11); for (var i = 0; i < len; i++) d[i] = r() * 2 - 1; return b; })();

    var volume = opts.volume == null ? .6 : opts.volume, st = { mood: null, M: null, bus: null, step: 0, next: 0, rand: rng(1), seed: 0, key: 0, tension: 0, arpI: 0, melI: 4, last: 0 };
    var timer = null;

    /* ----- инструменты ----- */
    function env(g, t, a, hold, rel, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + Math.max(0, hold)); g.gain.exponentialRampToValueAtTime(0.0001, t + a + Math.max(0, hold) + rel); }
    function osc(type, f, t, end, dest, detune) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune; o.connect(dest); o.start(t); o.stop(end); return o; }
    function route(bus, filt, g) { g.connect(filt); filt.connect(bus); }
    function mkFilter(type, f, q) { var x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q || .7; return x; }

    function pad(bus, t, f, dur, peak, o) {
      o = o || {}; var g = ctx.createGain(), fl = mkFilter('lowpass', o.cut || 1100, .5), a = o.attack || Math.min(1.4, dur * .35), rel = o.release || 1.6, end = t + a + Math.max(0, dur - a) + rel + .1;
      env(g, t, a, Math.max(0, dur - a), rel, peak); route(bus, fl, g);
      osc('triangle', f, t, end, g, -5); osc('sine', f, t, end, g, 4); osc(o.dark ? 'sawtooth' : 'triangle', f * (o.dark ? 1 : 2), t, end, g, o.dark ? 7 : 3);
    }
    function pluck(bus, t, f, peak, o) {
      o = o || {}; var g = ctx.createGain(), fl = mkFilter('lowpass', o.cut || 2800, .8), d = o.decay || .9; env(g, t, .006, 0, d, peak); route(bus, fl, g);
      osc('triangle', f, t, t + d + .1, g); osc('sine', f * 2, t, t + d * .5 + .1, g, 2);
    }
    function bell(bus, t, f, peak) {
      var g = ctx.createGain(), d = 3; env(g, t, .004, 0, d, peak); g.connect(bus);
      osc('sine', f, t, t + d + .1, g); var g2 = ctx.createGain(); g2.gain.value = .35; g2.connect(g); osc('sine', f * 2.76, t, t + d * .6 + .1, g2); var g3 = ctx.createGain(); g3.gain.value = .12; g3.connect(g); osc('sine', f * 5.4, t, t + d * .3 + .1, g3);
    }
    function bass(bus, t, f, dur, peak, type) {
      var g = ctx.createGain(), fl = mkFilter('lowpass', type === 'square' ? 520 : 380, .8); env(g, t, .02, Math.max(0, dur - .12), .25, peak); route(bus, fl, g);
      osc(type || 'sine', f, t, t + dur + .4, g); if (!type) osc('triangle', f, t, t + dur + .4, g);
    }
    function lead(bus, t, f, dur, peak, kind) {
      var g = ctx.createGain(), fl = mkFilter('lowpass', kind === 'saw' ? 2000 : 3600, 1); env(g, t, .008, Math.max(0, dur - .05), .12, peak); route(bus, fl, g);
      osc(kind === 'saw' ? 'sawtooth' : 'square', f, t, t + dur + .3, g, kind === 'saw' ? 4 : 0);
      if (kind === 'saw') osc('sawtooth', f, t, t + dur + .3, g, -6);
    }
    function kick(bus, t, peak) { var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .28); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .3); }
    function noise(bus, t, dur, type, f, peak) { var s = ctx.createBufferSource(); s.buffer = noiseBuf; var fl = mkFilter(type, f, type === 'bandpass' ? 1.2 : .7), g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }

    /* ----- расписание ----- */
    function chordAt(M, bar) {
      var p = M.prog[Math.floor(bar / M.barsPer) % M.prog.length], base = 48 + st.key + M.root + p[0], iv = CH[p[1]] || CH.maj;
      return { base: base, iv: iv, tones: iv.map(function (i) { return base + i; }) };
    }
    function stepDur() { return 60 / (st.M.bpm * (1 + st.tension * .08)) / 4; }
    function scheduleStep(step, t) {
      var M = st.M, bus = st.bus, r = st.rand, pos = step % 16, bar = Math.floor(step / 16), sd = stepDur(), barDur = sd * 16, V = M.vol, tn = st.tension;
      var ch = chordAt(M, bar), chordStart = bar % M.barsPer === 0 && pos === 0;
      var swing = (M.swing || 0) * sd, ts = (pos % 2 === 1) ? t + swing : t;
      if (chordStart) {
        var dur = barDur * M.barsPer;
        if (M.pad > 0) ch.tones.forEach(function (n, i) { pad(bus, t, hz(n + 12), dur, .05 * M.pad * V / Math.max(2, ch.tones.length * .6), M.swell ? { attack: 4, release: 6, cut: 900 } : { dark: M.dark, cut: M.dark ? 380 : 1100 }); });
        if (M.pad > 0) pad(bus, t, hz(ch.base - 12 + 12 * 0), dur, .06 * M.pad * V, { cut: 400, dark: M.dark });
        if (M.bass === 'long') bass(bus, t, hz(ch.base - 12), dur * .96, .16 * V);
        if (M.dark) noise(bus, t, dur, 'lowpass', 140, .05);
      }
      if (M.bass === 'walk' && (pos === 0 || pos === 10 || pos === 14 && r() < .4)) bass(bus, ts, hz(ch.base - 12 + (pos === 10 ? ch.iv[2] : 0)), sd * (pos === 0 ? 8 : 3), .15 * V);
      if (M.bass === 'pulse' && pos % 2 === 0) bass(bus, t, hz(ch.base - 12 + (pos % 8 === 6 ? 12 : 0)), sd * 1.6, .13 * V, M.lead === 'chip' ? 'square' : undefined);
      if (tn > .35 && M.bass !== 'pulse' && pos % 2 === 0) bass(bus, t, hz(ch.base - 12), sd * 1.5, .07 * tn * V);
      /* ударные */
      var kp = M.kick, kfire = (kp === 2 && pos % 4 === 0) || (kp === 1 && (pos === 0 || pos === 10)) || (kp === 3 && (pos === 0 || pos === 8)) || (tn > .5 && !kp && (pos === 0 || pos === 8));
      if (kfire) kick(bus, t, (kp === 2 ? .38 : kp === 1 ? .3 : .22) * V * (kp ? 1 : tn));
      if (M.snare && (pos === 4 || pos === 12)) noise(bus, ts, .16, 'bandpass', 1800, .07 * V);
      if (M.hat > 0) { var hp = (M.hat > .8) ? pos % 2 === 0 : pos % 4 === 2; if (M.hat > .85 && pos % 2 === 1 && r() < .25) hp = true; if (hp && r() < .5 + M.hat * .5) noise(bus, ts, .045, 'highpass', 7200, (.025 + .02 * M.hat) * V * (pos % 4 === 2 ? 1.2 : .8)); }
      /* арпеджио */
      if (M.arp > 0 && pos % 2 === 0 && r() < M.arp * (pos % 4 === 0 ? 1 : .7)) {
        var ext = ch.tones.concat(ch.tones.map(function (n) { return n + 12; })), seq = [0, 1, 2, 3, 2, 1, 4, 2], idx = seq[st.arpI++ % seq.length] % ext.length;
        var f = hz(ext[idx] + 12 + (M.lead === 'chip' ? 12 : 0)); if (M.lead === 'chip') lead(bus, ts, f, sd * 1.4, .035 * V, 'chip'); else pluck(bus, ts, f, .06 * V * (.7 + r() * .5), { decay: M.lead === 'saw' ? .3 : 1 });
      }
      /* мелодия */
      if (M.mel > 0 && (pos % 4 === 0 || pos % 2 === 0 && r() < .4) && r() < M.mel * (pos % 4 === 0 ? 1 : .6) * (1 - tn * .5)) {
        var sc = M.scale, len = sc.length, tonic = 60 + st.key + M.root;
        st.melI = Math.max(0, Math.min(len * 2 - 1, st.melI + Math.round((r() - .5) * 3.2)));
        var deg = st.melI, note = tonic + sc[deg % len] + 12 * Math.floor(deg / len);
        if (pos === 0) { var best = ch.tones.map(function (n) { var m = n; while (m < note - 6) m += 12; while (m > note + 6) m -= 12; return m; }).sort(function (a, b) { return Math.abs(a - note) - Math.abs(b - note); })[0]; note = best; }
        var md = sd * (r() < .35 ? 6 : r() < .5 ? 3 : 2);
        if (M.lead) lead(bus, ts, hz(note + (M.lead === 'chip' ? 12 : 0)), md, (M.lead === 'saw' ? .05 : .04) * V, M.lead); else pluck(bus, ts, hz(note), .07 * V, { decay: 1.4, cut: 3400 });
      }
      if (M.bell > 0 && pos % 4 === 0 && r() < M.bell * .35) { var bn = ch.tones[Math.floor(r() * ch.tones.length)] + 24; bell(bus, ts, hz(bn), .035 * V); }
    }
    function tick(now) {
      if (!st.M) return;
      var until = (now == null ? ctx.currentTime : now) + LOOK;
      while (st.next < until) { scheduleStep(st.step, st.next); st.next += stepDur(); st.step++; }
    }

    /* ----- управление ----- */
    function applyVol() { master.gain.setTargetAtTime(volume * .8, ctx.currentTime, .15); }
    self.setMood = function (name, o) {
      o = o || {}; var M = MOODS[name]; if (!M) return false;
      st.tension = Math.max(0, Math.min(1, o.tension || 0));
      if (st.mood === name && (o.seed == null || o.seed === st.seed) && (o.key == null || o.key === st.key)) return true;
      var now = ctx.currentTime, old = st.bus;
      if (old) { old.gain.cancelScheduledValues(now); old.gain.setValueAtTime(old.gain.value, now); old.gain.linearRampToValueAtTime(0.0001, now + (offline ? .01 : 2.6)); setTimeout(function () { try { old.disconnect(); } catch (e) {} }, 9000); }
      var bus = ctx.createGain(), wet = ctx.createGain(); wet.gain.value = M.dark ? .6 : .38; bus.connect(master); bus.connect(wet); wet.connect(verbIn);
      bus.gain.setValueAtTime(0.0001, now); bus.gain.linearRampToValueAtTime(1, now + (offline ? .01 : 3));
      st.mood = name; st.M = M; st.bus = bus; st.seed = o.seed || 0; st.key = o.key || 0; st.rand = rng(1000 + st.seed * 7919 + name.length * 131 + name.charCodeAt(0));
      st.step = 0; st.next = now + .08; st.arpI = 0; st.melI = 4; return true;
    };
    self.setTension = function (v) { st.tension = Math.max(0, Math.min(1, v || 0)); };
    self.setVolume = function (v) { volume = Math.max(0, Math.min(1, v)); if (!offline) applyVol(); };
    self.mood = function () { return st.mood; };
    self.start = function () {
      if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      applyVol(); if (!timer && !offline) timer = setInterval(function () { tick(); }, 120);
    };
    self.stop = function () { if (timer) { clearInterval(timer); timer = null; } master.gain.setTargetAtTime(0, ctx.currentTime, .2); };
    self.pause = function () { if (timer) { clearInterval(timer); timer = null; } master.gain.setTargetAtTime(0, ctx.currentTime, .1); setTimeout(function () { if (!timer && ctx.suspend && ctx.state === 'running') ctx.suspend(); }, 600); };
    self.tick = tick; self._master = master;
    if (offline) master.gain.value = volume * .8;
  }

  var RTFMusic = {
    moods: Object.keys(MOODS), MOODS: MOODS, Engine: Engine,
    create: function (opts) {
      var C = root.AudioContext || root.webkitAudioContext; if (!C) return null;
      var ctx = null, eng = null, pendingMood = null, vol = (opts && opts.volume != null) ? opts.volume : .6;
      return {
        supported: true,
        ensure: function () { if (!ctx) { ctx = new C(); eng = new Engine(ctx, { volume: vol }); } return eng; },
        start: function () { var e = this.ensure(); if (pendingMood) { e.setMood(pendingMood[0], pendingMood[1]); pendingMood = null; } e.start(); },
        setMood: function (n, o) { if (eng) eng.setMood(n, o); else pendingMood = [n, o]; },
        setTension: function (v) { if (eng) eng.setTension(v); },
        setVolume: function (v) { vol = v; if (eng) eng.setVolume(v); },
        stop: function () { if (eng) eng.stop(); }, pause: function () { if (eng) eng.pause(); },
        resume: function () { if (eng) eng.start(); },
        mood: function () { return eng ? eng.mood() : (pendingMood && pendingMood[0]); },
        running: function () { return !!ctx && ctx.state === 'running'; }, ctx: function () { return ctx; }
      };
    },
    /* офлайн-рендер: проверка и превью без звуковой карты */
    render: function (mood, seconds, opts) {
      opts = opts || {}; var OC = root.OfflineAudioContext || root.webkitOfflineAudioContext, rate = opts.rate || 44100, ctx = new OC(2, Math.floor(rate * seconds), rate), eng = new Engine(ctx, { offline: true, volume: opts.volume == null ? .6 : opts.volume });
      eng.setMood(mood, opts); var t = 0; while (t < seconds) { eng.tick(t); t += .25; }
      return ctx.startRendering().then(function (b) { return { left: b.getChannelData(0), right: b.getChannelData(1), rate: rate }; });
    }
  };
  root.RTFMusic = RTFMusic;
})(typeof window !== 'undefined' ? window : this);

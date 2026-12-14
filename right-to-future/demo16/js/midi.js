/* midi.js — MidiPlayer: читает стандартные MIDI-файлы (SMF 0/1) и играет их на встроенном синтезаторе Web Audio
 * с «чиповыми» тембрами (пиано, щипок, бас, струнные, лид, пэд, ударные). Файлы не содержат звуков — только ноты,
 * поэтому треки весят 1–7 КБ и редактируются в любом MIDI-редакторе. */
(function (root) {
  'use strict';
  var P16 = root.P16;

  function parse(buf) {
    var d = new DataView(buf), p = 0;
    function str(n) { var s = ''; for (var i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(p++)); return s; }
    function vlq() { var v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 127); } while (b & 128); return v; }
    if (str(4) !== 'MThd') throw new Error('Это не MIDI-файл'); p += 4;
    var fmt = d.getUint16(p); p += 2; var nt = d.getUint16(p); p += 2; var ppq = d.getUint16(p); p += 2;
    var evs = [], tempos = [{ tick: 0, mpqn: 500000 }], programs = {}, endTick = 0;
    for (var t = 0; t < nt; t++) {
      if (str(4) !== 'MTrk') throw new Error('Повреждён трек'); var len = d.getUint32(p); p += 4; var end = p + len, tick = 0, run = 0;
      while (p < end) {
        tick += vlq(); var st = d.getUint8(p);
        if (st === 0xff) { p++; var type = d.getUint8(p++), l = vlq(); if (type === 0x51) tempos.push({ tick: tick, mpqn: (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2) }); p += l; }
        else if (st === 0xf0 || st === 0xf7) { p++; p += vlq(); }
        else {
          if (st & 128) { run = st; p++; } else st = run; var hi = st >> 4, ch = st & 15;
          if (hi === 0xc) { programs[ch] = d.getUint8(p++); }
          else if (hi === 0xd) p++;
          else { var a = d.getUint8(p++), b = d.getUint8(p++); if (hi === 9 && b > 0) evs.push({ tick: tick, on: 1, ch: ch, p: a, v: b }); else if (hi === 9 || hi === 8) evs.push({ tick: tick, on: 0, ch: ch, p: a, v: 0 }); }
        }
        if (tick > endTick) endTick = tick;
      }
      p = end;
    }
    tempos.sort(function (a, b) { return a.tick - b.tick; });
    function sec(tick) { var s = 0, lt = 0, m = tempos[0].mpqn; for (var i = 1; i < tempos.length && tempos[i].tick <= tick; i++) { s += (tempos[i].tick - lt) * m / ppq / 1e6; lt = tempos[i].tick; m = tempos[i].mpqn; } return s + (tick - lt) * m / ppq / 1e6; }
    evs.sort(function (a, b) { return a.tick - b.tick || a.on - b.on; });
    // пары нота-вкл/выкл → ноты с длительностью
    var open = {}, notes = [];
    evs.forEach(function (e) {
      var k = e.ch + ':' + e.p;
      if (e.on) { var n = { t: sec(e.tick), ch: e.ch, p: e.p, v: e.v, d: .2 }; (open[k] = open[k] || []).push(n); notes.push(n); }
      else if (open[k] && open[k].length) { var n2 = open[k].shift(); n2.d = Math.max(.03, sec(e.tick) - n2.t); }
    });
    return { notes: notes, programs: programs, length: sec(endTick), ppq: ppq };
  }

  function kind(ch, prog) {
    if (ch === 9) return 'drum'; if (prog < 8) return 'piano'; if (prog >= 24 && prog < 32) return 'pluck'; if (prog >= 32 && prog < 40) return 'bass';
    if (prog >= 40 && prog < 56) return 'strings'; if (prog >= 56 && prog < 80) return 'lead'; if (prog >= 80 && prog < 88) return 'lead2'; if (prog >= 88 && prog < 96) return 'pad'; return 'piano';
  }
  var hz = function (p) { return 440 * Math.pow(2, (p - 69) / 12); };

  function Player(ctx, dest) {
    this.ctx = ctx; this.out = ctx.createGain(); this.out.gain.value = .7;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .005; comp.release.value = .2;
    this.out.connect(comp); comp.connect(dest || ctx.destination); this.song = null; this.timer = null; this.noise = null; this.active = 0;
    var n = ctx.sampleRate * 1, b = ctx.createBuffer(1, n, ctx.sampleRate), x = b.getChannelData(0); for (var i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; this.noise = b;
  }
  Player.prototype._env = function (g, t, a, peak, d, sus, rel, dur) {
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak * sus), t + a + d);
    var off = t + Math.max(dur, a + .02); g.gain.setValueAtTime(Math.max(.0002, peak * sus), off); g.gain.exponentialRampToValueAtTime(.0002, off + rel); return off + rel;
  };
  Player.prototype._osc = function (type, f, t, stop, det, to) { var o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(stop + .02); return o; };
  Player.prototype.voice = function (n, kindName, t) {
    var c = this.ctx, v = n.v / 127, f = hz(n.p), g = c.createGain(), end, lp;
    g.connect(this.out);
    switch (kindName) {
      case 'piano': end = this._env(g, t, .004, .22 * v, 1.1 + (84 - n.p) / 60, .12, .18, n.d); this._osc('triangle', f, t, end, 0, g); this._osc('sine', f * 2, t, end, 3, g); break;
      case 'pluck': lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2800, t); lp.frequency.exponentialRampToValueAtTime(500, t + .35); lp.connect(g); end = this._env(g, t, .003, .17 * v, .5, .05, .12, n.d); this._osc('sawtooth', f, t, end, 0, lp); break;
      case 'bass': lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.connect(g); end = this._env(g, t, .006, .3 * v, .25, .55, .08, n.d); this._osc('square', f, t, end, 0, lp); this._osc('sine', f, t, end, 0, g); break;
      case 'strings': lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(g); end = this._env(g, t, .22, .09 * v, .3, .8, .45, n.d); this._osc('sawtooth', f, t, end, -7, lp); this._osc('sawtooth', f, t, end, 7, lp); break;
      case 'lead': end = this._env(g, t, .02, .14 * v, .15, .7, .15, n.d); var o = this._osc('square', f, t, end, 0, g); var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(7, t + .35); l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(end + .02); break;
      case 'lead2': lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 4; lp.connect(g); end = this._env(g, t, .01, .15 * v, .2, .6, .12, n.d); this._osc('sawtooth', f, t, end, 0, lp); break;
      case 'pad': end = this._env(g, t, .6, .07 * v, .5, .8, .7, n.d); this._osc('triangle', f, t, end, -6, g); this._osc('triangle', f, t, end, 6, g); break;
    }
    this.active++; var self = this; setTimeout(function () { self.active--; }, Math.max(0, (end - c.currentTime) * 1000));
  };
  Player.prototype.drum = function (n, t) {
    var c = this.ctx, v = n.v / 127, g = c.createGain(); g.connect(this.out); var p = n.p;
    if (p === 36 || p === 35) { var o = c.createOscillator(); o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(.55 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); o.start(t); o.stop(t + .25); }
    else if (p === 38 || p === 40 || p === 37) { this._noise(g, t, .18, 'bandpass', 1900, .32 * v); var o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(220, t); o2.frequency.exponentialRampToValueAtTime(120, t + .08); var g2 = c.createGain(); g2.gain.setValueAtTime(.2 * v, t); g2.gain.exponentialRampToValueAtTime(.001, t + .1); o2.connect(g2); g2.connect(this.out); o2.start(t); o2.stop(t + .12); }
    else if (p === 42 || p === 44) this._noise(g, t, .05, 'highpass', 7500, .16 * v);
    else if (p === 46) this._noise(g, t, .3, 'highpass', 6500, .16 * v);
    else if (p === 49 || p === 57) this._noise(g, t, 1.3, 'highpass', 4500, .22 * v);
    else this._noise(g, t, .12, 'bandpass', 800, .2 * v);
  };
  Player.prototype._noise = function (g, t, d, ft, f, vol) {
    var c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = this.noise; fl.type = ft; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(fl); fl.connect(g); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  };
  Player.prototype._sched = function (a, b, when0) {   // ноты с t∈[a,b) → время контекста when0 + t
    var S = this.song; if (!S) return;
    for (var i = 0; i < S.notes.length; i++) {
      var n = S.notes[i]; if (n.t < a || n.t >= b) continue;
      if (!this.offline && this.active > 56 && n.ch !== 9) continue;
      var kd = kind(n.ch, S.programs[n.ch] || 0), when = when0 + n.t; if (kd === 'drum') this.drum(n, when); else this.voice(n, kd, when);
    }
  };
  /* ----- управление ----- */
  Player.prototype.play = function (song, opts) {
    opts = opts || {}; this.stop(); this.song = song; this.loop = opts.loop !== false; this.onend = opts.onend;
    this.cursor = opts.from || 0; this.base = this.ctx.currentTime + .08 - this.cursor; this.out.gain.cancelScheduledValues(0); this.out.gain.setValueAtTime(.7, this.ctx.currentTime);
    var self = this; this._tick(); this.timer = setInterval(function () { self._tick(); }, 40);
  };
  Player.prototype._tick = function () {
    var S = this.song; if (!S) return; var L = S.length, now = this.ctx.currentTime - this.base, ahead = now + .25;
    while (this.cursor < ahead) {
      if (!this.loop && this.cursor >= L) { if (now > L + 1.4) { var cb = this.onend; this.stop(); if (cb) cb(); } return; }
      var k = Math.floor(this.cursor / L) * L, a = this.cursor - k, b = Math.min(ahead - k, L);
      this._sched(a, b, this.base + k); this.cursor = k + b; if (b >= L) this.cursor = k + L + 1e-6;
    }
  };
  Player.prototype.position = function () { return this.song ? Math.max(0, (this.ctx.currentTime - this.base) % this.song.length) : 0; };
  Player.prototype.stop = function () { if (this.timer) clearInterval(this.timer); this.timer = null; this.song = null; };
  Player.prototype.fadeOut = function (s) { var t = this.ctx.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setValueAtTime(this.out.gain.value, t); this.out.gain.linearRampToValueAtTime(0, t + s); };
  /* офлайн: вся песня сразу в OfflineAudioContext (для проверки и предпрослушивания) */
  Player.renderOffline = function (song, seconds, rate) {
    var OC = root.OfflineAudioContext || root.webkitOfflineAudioContext, ctx = new OC(2, Math.floor(rate * seconds), rate), pl = new Player(ctx);
    pl.offline = true; pl.song = song; var loops = Math.ceil(seconds / song.length); for (var k = 0; k < loops; k++) pl._sched(0, song.length, k * song.length + .05);
    return ctx.startRendering().then(function (b) { return { left: b.getChannelData(0), right: b.getChannelData(1) }; });
  };
  P16.Midi = { parse: parse, Player: Player, kind: kind };
})(window);

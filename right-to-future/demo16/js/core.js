/* core.js — независимые системы демо 16-bit: Renderer, SpriteManager, AnimationManager, CameraManager, Input, BitmapFont.
 * Никаких зависимостей от основной игры. Внутреннее разрешение 320×180, целочисленное масштабирование. */
(function (root) {
  'use strict';
  var P16 = root.P16 = { W: 320, H: 180 };

  /* ---------- Renderer: внутренний холст + вывод без сглаживания ---------- */
  function Renderer(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false });
    this.buf = document.createElement('canvas'); this.buf.width = P16.W; this.buf.height = P16.H;
    this.g = this.buf.getContext('2d', { alpha: false }); this.g.imageSmoothingEnabled = false;
    this.scale = 1; this.scanlines = false; this.resize(); var self = this;
    root.addEventListener('resize', function () { self.resize(); });
    if (root.visualViewport) root.visualViewport.addEventListener('resize', function () { self.resize(); });
  }
  Renderer.prototype.resize = function () {
    var wrap = this.canvas.parentNode, dpr = root.devicePixelRatio || 1;
    var cw = wrap.clientWidth, ch = wrap.clientHeight;
    var s = Math.max(1, Math.floor(Math.min(cw * dpr / P16.W, ch * dpr / P16.H)));   // только целые коэффициенты
    this.scale = s; this.canvas.width = P16.W * s; this.canvas.height = P16.H * s;
    this.canvas.style.width = (P16.W * s / dpr) + 'px'; this.canvas.style.height = (P16.H * s / dpr) + 'px';
    this.ctx.imageSmoothingEnabled = false;
  };
  Renderer.prototype.present = function () {
    var c = this.ctx, s = this.scale; c.imageSmoothingEnabled = false;
    c.drawImage(this.buf, 0, 0, P16.W, P16.H, 0, 0, P16.W * s, P16.H * s);
    if (this.scanlines && s >= 3) { c.fillStyle = 'rgba(0,0,0,.16)'; for (var y = s - 1; y < P16.H * s; y += s) c.fillRect(0, y, P16.W * s, 1); }
  };

  /* ---------- SpriteManager: загрузка PNG/JSON, кэш ---------- */
  var SpriteManager = {
    imgs: {}, json: {},
    load: function (base, list) {
      var self = this;
      return Promise.all(list.map(function (n) {
        if (/\.json$/.test(n)) return fetch(base + n).then(function (r) { return r.json(); }).then(function (j) { self.json[n.replace('.json', '')] = j; });
        return new Promise(function (ok, bad) { var im = new Image(); im.onload = function () { self.imgs[n.replace('.png', '')] = im; ok(); }; im.onerror = function () { bad(new Error('Не загружен ' + n)); }; im.src = base + n; });
      }));
    },
    img: function (n) { return this.imgs[n]; }
  };

  /* ---------- AnimationManager: листы кадров → состояния ---------- */
  function Sheet(name) { this.img = SpriteManager.img(name); this.meta = SpriteManager.json[name]; }
  function Animator(sheet) { this.sheet = sheet; this.name = null; this.t = 0; this.done = false; }
  Animator.prototype.play = function (name, force) {
    if (this.name === name && !force) return; this.name = name; this.t = 0; this.done = false;
  };
  Animator.prototype.update = function (dt) {
    var a = this.sheet.meta.anims[this.name]; this.t += dt * a.fps;
    if (!a.loop && this.t >= a.n) { this.t = a.n - 0.001; this.done = true; }
  };
  Animator.prototype.frame = function () { var a = this.sheet.meta.anims[this.name]; return Math.floor(this.t) % a.n; };
  /* рисует кадр: (x,y) — точка ступней на экране, flip — отражение по горизонтали */
  Animator.prototype.draw = function (g, x, y, flip, alpha) {
    var m = this.sheet.meta, a = m.anims[this.name], fw = m.frame[0], fh = m.frame[1], f = this.frame();
    var dx = Math.round(x - m.anchor[0]), dy = Math.round(y - m.anchor[1]);
    if (alpha != null && alpha < 1) g.globalAlpha = alpha;
    if (flip) { g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1); g.drawImage(this.sheet.img, f * fw, a.row * fh, fw, fh, -m.anchor[0], dy, fw, fh); g.restore(); }
    else g.drawImage(this.sheet.img, f * fw, a.row * fh, fw, fh, dx, dy, fw, fh);
    g.globalAlpha = 1;
  };

  /* ---------- CameraManager ---------- */
  function Camera(worldW) { this.x = 0; this.worldW = worldW; this.shakeT = 0; this.shakeA = 0; this.sx = 0; this.sy = 0; }
  Camera.prototype.follow = function (tx, dt, lead) {
    var want = Math.max(0, Math.min(this.worldW - P16.W, tx - P16.W * .42 + (lead || 0)));
    this.x += (want - this.x) * Math.min(1, dt * 6);
    if (Math.abs(want - this.x) < .3) this.x = want;
    if (this.shakeT > 0) { this.shakeT -= dt; this.sx = Math.round((Math.random() * 2 - 1) * this.shakeA); this.sy = Math.round((Math.random() * 2 - 1) * this.shakeA); } else { this.sx = this.sy = 0; }
  };
  Camera.prototype.shake = function (a, t) { this.shakeA = a; this.shakeT = t; };
  Camera.prototype.ix = function () { return Math.round(this.x); };

  /* ---------- Input: клавиатура + экранные кнопки (pointer events) ---------- */
  var Input = {
    down: {}, pressed: {},
    /* по физическим клавишам: работает в любой раскладке (Q — удар, E — блок, F — действие) */
    _code: { KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right', KeyQ: 'attack', KeyE: 'block', KeyF: 'act', KeyP: 'pause', KeyM: 'mute', Digit1: 'talk', Digit2: 'fight', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run' },
    key: function (e) { return this._code[e.code] || this._map[e.key.length === 1 ? e.key.toLowerCase() : e.key]; },
    _map: { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down',
      ф: 'left', в: 'right', ц: 'up', ы: 'down', ' ': 'jump', Shift: 'run', q: 'attack', й: 'attack', e: 'block', у: 'block', f: 'act', а: 'act',
      '1': 'talk', '2': 'fight', p: 'pause', з: 'pause', Escape: 'pause', Enter: 'start', m: 'mute', ь: 'mute' },
    init: function () {
      var self = this;
      root.addEventListener('keydown', function (e) { var k = self.key(e); if (!k) return; if (!self.down[k]) self.pressed[k] = true; self.down[k] = true; if (e.key === ' ' || e.key.indexOf('Arrow') === 0 || e.code === 'KeyF') e.preventDefault(); });
      root.addEventListener('keyup', function (e) { var k = self.key(e); if (k) self.down[k] = false; });
      root.addEventListener('blur', function () { self.down = {}; });
      var btns = document.querySelectorAll('[data-btn]');
      Array.prototype.forEach.call(btns, function (b) {
        var k = b.getAttribute('data-btn'), ids = {};
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} if (!self.down[k]) self.pressed[k] = true; self.down[k] = true; b.classList.add('on'); });
        var up = function (e) { self.down[k] = false; b.classList.remove('on'); };
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
        b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      });
    },
    take: function (k) { var v = this.pressed[k]; this.pressed[k] = false; return !!v; },
    endFrame: function () { this.pressed = {}; }
  };

  /* ---------- BitmapFont: пиксельный текст из атласа ---------- */
  var Font = {
    ready: false, init: function () { this.img = SpriteManager.img('font'); this.m = SpriteManager.json.font; this.ready = true; this.tint = {}; },
    _tinted: function (color) {
      if (this.tint[color]) return this.tint[color];
      var c = document.createElement('canvas'); c.width = this.img.width; c.height = this.img.height; var g = c.getContext('2d');
      g.drawImage(this.img, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return (this.tint[color] = c);
    },
    width: function (s) { var w = 0, m = this.m; for (var i = 0; i < s.length; i++) w += (m.w[s[i]] || 6) + 0; return w; },
    draw: function (g, s, x, y, color, shadow) {
      if (!this.ready) return; var m = this.m, cell = m.cell;
      var paint = function (col, ox, oy) {
        var im = Font._tinted(col), cx = x + ox;
        for (var i = 0; i < s.length; i++) { var ch = s[i], idx = m.chars.indexOf(ch); if (idx < 0) idx = m.chars.indexOf('?'); g.drawImage(im, (idx % m.cols) * cell, Math.floor(idx / m.cols) * cell, cell, cell, Math.round(cx), Math.round(y + oy), cell, cell); cx += (m.w[ch] || 6); }
      };
      if (shadow !== false) paint(shadow || '#000034', 1, 1);
      paint(color || '#ffffce', 0, 0);
    },
    center: function (g, s, y, color, shadow) { this.draw(g, s, Math.round((P16.W - this.width(s)) / 2), y, color, shadow); },
    wrap: function (s, maxW) {
      var words = s.split(' '), lines = [], cur = '';
      words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (Font.width(t) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
      if (cur) lines.push(cur); return lines;
    }
  };

  P16.Renderer = Renderer; P16.SpriteManager = SpriteManager; P16.Sheet = Sheet; P16.Animator = Animator; P16.Camera = Camera; P16.Input = Input; P16.Font = Font;
})(window);

/* fx.js — «атмосфера»: небо и время суток, облака, силуэт города, погода, свет фонарей, виньетка, фасады зданий.
 * Модуль НЕОБЯЗАТЕЛЬНЫЙ: если его убрать из манифеста, игра рисуется по-старому (street.js проверяет наличие RTF.fx).
 *
 * Окружение главы задаётся данными: RTF.storyData.env[levelId] = { time:'morning|day|dusk|night', season:'autumn|winter|spring|summer',
 *   weather:'clear|rain|snow|leaves|fog' } (см. js/content/story-data.js) или полем level.env. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, U = RTF.util, clamp = U.clamp, D = RTF.draw, W = RTF.W, H = RTF.H;
  var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var PAL = {
    morning: { top: '#6f9fd0', mid: '#e9c9a0', bot: '#f6e3bf', far: '#8fa3b8', sun: [.2, 62], tint: 'rgba(255,214,160,.07)' },
    day:     { top: '#4f93d6', mid: '#8cc3ea', bot: '#cfe8f3', far: '#8aa6ba', sun: [.62, 34], tint: null },
    dusk:    { top: '#303a78', mid: '#c4647a', bot: '#f6a468', far: '#4d4a73', sun: [.82, 98], tint: 'rgba(255,126,60,.11)' },
    night:   { top: '#070d26', mid: '#16224b', bot: '#2c3b68', far: '#131c3f', moon: [.74, 50], tint: 'rgba(14,26,80,.36)' }
  };
  var DEFAULT_ENV = { time: 'day', season: 'autumn', weather: 'clear' };
  var fx = RTF.fx = { PAL: PAL };

  fx.env = function (lv) {
    lv = lv || S.level || {}; var sd = RTF.storyData && RTF.storyData.env && RTF.storyData.env[lv.id];
    return Object.assign({}, DEFAULT_ENV, lv.env || {}, sd || {});
  };
  var isDark = function (e) { return e.time === 'night' || e.time === 'dusk'; };

  /* ---------- статичное небо (кэшируется по времени суток) ---------- */
  var skyCache = {};
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function skyCanvas(time) {
    if (skyCache[time]) return skyCache[time];
    var c = document.createElement('canvas'); c.width = W; c.height = 200; var g = c.getContext('2d'), p = PAL[time] || PAL.day;
    var gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, p.top); gr.addColorStop(.55, p.mid); gr.addColorStop(1, p.bot); g.fillStyle = gr; g.fillRect(0, 0, W, 200);
    if (time === 'night') { for (var i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,255,255,' + (.25 + hash(i) * .6) + ')'; g.fillRect(Math.floor(hash(i + 9) * W), Math.floor(hash(i + 31) * 120), hash(i + 5) > .85 ? 2 : 1, hash(i + 5) > .85 ? 2 : 1); } }
    var s = p.sun || p.moon;
    if (s) {
      var sx = s[0] * W, sy = s[1], night = !!p.moon, rr = night ? 62 : 90, rg = g.createRadialGradient(sx, sy, 4, sx, sy, rr);
      rg.addColorStop(0, night ? 'rgba(200,220,255,.35)' : 'rgba(255,240,190,.75)'); rg.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = rg; g.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
      g.fillStyle = night ? '#e9eefc' : (time === 'dusk' ? '#ffd9a0' : '#fff6cf'); g.beginPath(); g.arc(sx, sy, night ? 13 : 16, 0, Math.PI * 2); g.fill();
      if (night) { g.fillStyle = p.mid; g.beginPath(); g.arc(sx + 6, sy - 3, 11, 0, Math.PI * 2); g.fill(); }
    }
    return (skyCache[time] = c);
  }
  var cloudDef = []; for (var ci = 0; ci < 7; ci++) cloudDef.push({ x: hash(ci) * 1300, y: 14 + hash(ci + 3) * 80, s: .7 + hash(ci + 7) * .9, v: 4 + hash(ci + 11) * 6 });

  fx.sky = function (g, lv, cam, t) {
    var e = fx.env(lv), p = PAL[e.time] || PAL.day;
    g.drawImage(skyCanvas(e.time), 0, 0);
    // облака (параллакс + дрейф)
    var heavy = e.weather === 'rain' || e.weather === 'snow' || e.weather === 'fog';
    var col = e.time === 'night' ? '58,72,118' : e.time === 'dusk' ? '255,196,160' : heavy ? '200,208,214' : '255,255,255';
    var n = heavy ? 7 : 4;
    for (var i = 0; i < n; i++) {
      var c = cloudDef[i], x = ((c.x + t * c.v - cam * .06) % (W + 260) + W + 260) % (W + 260) - 130, y = c.y;
      g.fillStyle = 'rgba(' + col + ',' + (heavy ? .72 : e.time === 'night' ? .5 : .62) + ')';
      g.beginPath(); g.ellipse(x, y, 46 * c.s, 11 * c.s, 0, 0, Math.PI * 2); g.ellipse(x - 26 * c.s, y + 4, 28 * c.s, 8 * c.s, 0, 0, Math.PI * 2); g.ellipse(x + 28 * c.s, y + 3, 30 * c.s, 9 * c.s, 0, 0, Math.PI * 2); g.fill();
    }
    // дальний город (медленный параллакс)
    g.fillStyle = p.far;
    for (var j = -1; j < W / 64 + 2; j++) {
      var k = j + Math.floor(cam * .22 / 64), bx = k * 64 - cam * .22, bh = 34 + hash(k) * 62, bw = 44 + hash(k + 4) * 22;
      g.fillStyle = p.far; g.fillRect(Math.round(bx), 150 - bh, Math.round(bw), bh + 40);
      if (e.time === 'night' || e.time === 'dusk') { g.fillStyle = 'rgba(255,214,130,.55)'; for (var w = 0; w < 6; w++) if (hash(k * 7 + w) > .55) g.fillRect(Math.round(bx) + 6 + (w % 3) * 13, 150 - bh + 8 + Math.floor(w / 3) * 14, 5, 6); }
    }
  };

  /* ---------- земля: фактура, лужи, снег, листья ---------- */
  fx.ground = function (g, cam, world, lv) {
    var e = fx.env(lv), x0 = Math.floor(cam / 24) * 24;
    g.fillStyle = 'rgba(0,0,0,.07)'; for (var x = x0; x < x0 + W + 24; x += 24) for (var r = 0; r < 5; r++) { var h = hash(x * .13 + r * 7.1); if (h > .55) g.fillRect(Math.round(x - cam + h * 20), 222 + Math.floor(hash(x + r) * 150), 3, 2); }
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, 214, W, 2);                 // бордюр
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 216, W, 3);
    if (e.weather === 'rain') { for (var i = 0; i < 9; i++) { var px = ((hash(i + 2) * (world || W) - cam) % (W + 200) + W + 200) % (W + 200) - 100, py = 250 + hash(i + 9) * 120; g.fillStyle = 'rgba(150,190,230,.28)'; g.beginPath(); g.ellipse(px, py, 30 + hash(i) * 20, 5, 0, 0, Math.PI * 2); g.fill(); } }
    if (e.season === 'winter' || e.weather === 'snow') { g.fillStyle = 'rgba(240,246,252,.85)'; for (x = x0; x < x0 + W + 40; x += 40) { var hh = hash(x * .07); g.fillRect(Math.round(x - cam), 190, 40, 3 + Math.floor(hh * 3)); if (hh > .5) g.fillRect(Math.round(x - cam + 6), 372 + Math.floor(hh * 20), 14 + Math.floor(hh * 10), 3); } }
    if (e.season === 'autumn' || e.weather === 'leaves') { var cs = ['#c8742b', '#a8472a', '#d3a53c']; for (x = x0; x < x0 + W + 30; x += 30) { var q = hash(x * .31); if (q > .5) { g.fillStyle = cs[Math.floor(q * 10) % 3]; g.fillRect(Math.round(x - cam + q * 20), 224 + Math.floor(hash(x) * 150), 4, 3); } } }
  };

  /* ---------- здания ---------- */
  fx.lit = function (a, b, j) { var e = fx.env(); return isDark(e) ? (a * 3 + b * 5 + j) % 3 !== 0 : (a + b + j) % 5 === 0; };
  /** Фасад здания-входа. q: { label, color }. x — экранная координата центра. */
  fx.building = function (g, x, q, goal) {
    var e = fx.env(), dark = isDark(e), col = q.color || '#5b655e', R = function (a, b, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(a), Math.round(b), w, h); };
    var w = goal ? 92 : 96, top = goal ? 135 : 137;
    R(x - w / 2 - 3, top - 7, w + 6, 8, U.shade(col, -.35)); R(x - w / 2 - 3, top - 7, w + 6, 2, U.shade(col, .2));          // карниз
    R(x - w / 2, top, w, 214 - top, col); R(x - w / 2, top, 3, 214 - top, U.shade(col, .14)); R(x + w / 2 - 4, top, 4, 214 - top, U.shade(col, -.22));
    // окна второго этажа (на вывеске — подпись)
    R(x - w / 2, top + 6, w, 17, '#1b2a22'); R(x - w / 2, top + 6, w, 2, U.shade('#1b2a22', .25));
    for (var i = 0; i < 3; i++) { var wx = x - w / 2 + 8 + i * 29; R(wx, top + 28, 20, 20, '#27353a'); R(wx + 1, top + 29, 18, 18, dark ? '#e8c36f' : '#9fc3cf'); R(wx + 9, top + 29, 2, 18, '#27353a'); R(wx + 1, top + 38, 18, 2, '#27353a'); if (!dark) R(wx + 2, top + 30, 6, 4, 'rgba(255,255,255,.5)'); }
    // дверь с козырьком
    R(x - 21, 168, 42, 5, '#1c2b24'); R(x - 21, 168, 42, 1, U.shade('#2e463a', .3));
    R(x - 17, 173, 34, 41, '#1f3a2e'); R(x - 15, 175, 30, 39, dark ? '#e8c36f' : '#2b5a45'); R(x - 1, 175, 2, 39, '#1f3a2e'); R(x + 5, 193, 3, 3, '#dacd9a');
    D.txt(q.label, x, top + 19, goal ? '#a0f4b0' : '#b9e5bc', q.label.length > 12 ? 9 : 10, 'center', g);
    R(x - 13, 219, 26, 4, '#96d7a3');
    if (dark) { g.save(); g.globalCompositeOperation = 'lighter'; var gr = g.createRadialGradient(x, 200, 3, x, 200, 60); gr.addColorStop(0, 'rgba(255,200,110,.35)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gr; g.fillRect(x - 60, 140, 120, 120); g.restore(); }
  };

  /* ---------- погода ---------- */
  var parts = [], partKey = '', lastT = 0;
  function seed(kind) {
    parts = []; var n = reduce ? .5 : 1;
    if (kind === 'rain') for (var i = 0; i < 130 * n; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, v: 420 + Math.random() * 200, l: 8 + Math.random() * 8 });
    else if (kind === 'snow') for (i = 0; i < 100 * n; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, v: 24 + Math.random() * 40, r: 1 + Math.random() * 1.8, ph: Math.random() * 6 });
    else if (kind === 'leaves') for (i = 0; i < 26 * n; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, v: 26 + Math.random() * 30, ph: Math.random() * 6, c: ['#c8742b', '#a8472a', '#d3a53c', '#8c5a2a'][i % 4] });
    else if (kind === 'fog') for (i = 0; i < 6; i++) parts.push({ x: Math.random() * W, y: 120 + Math.random() * 230, v: 6 + Math.random() * 8, w: 360 + Math.random() * 300 });
  }
  var vig = null;
  function vignette() {
    if (vig) return vig; vig = document.createElement('canvas'); vig.width = W; vig.height = H; var g = vig.getContext('2d');
    var gr = g.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, W * .62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); return vig;
  }

  fx.drawOverlay = function (g) {
    var scene = RTF.engine.sceneName, now = performance.now() / 1000, dt = Math.min(.05, now - lastT || .016); lastT = now;
    if (scene !== 'street' && scene !== 'room') return;
    if (S.state === 'orc') return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (scene === 'room') {
      var gr = g.createLinearGradient(0, 28, 0, H); gr.addColorStop(0, 'rgba(255,238,200,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = gr; g.fillRect(0, 28, W, H - 28);
      g.drawImage(vignette(), 0, 0); g.restore(); return;
    }
    var e = fx.env(), p = PAL[e.time] || PAL.day, d = RTF.Street.data, cam = S.cam;
    if (p.tint) { g.fillStyle = p.tint; g.fillRect(0, 28, W, H - 28); }
    if (e.weather === 'rain' || e.weather === 'fog') { g.fillStyle = 'rgba(70,86,110,' + (e.weather === 'fog' ? .16 : .12) + ')'; g.fillRect(0, 28, W, H - 28); }
    if (isDark(e) && d) {   // свет фонарей
      g.globalCompositeOperation = 'lighter';
      for (var j = 0; j < d.world / 260; j++) {
        var lx = 95 + j * 260 - cam + 12; if (lx < -80 || lx > W + 80) continue;
        var lg = g.createRadialGradient(lx, 196, 2, lx, 196, 96); lg.addColorStop(0, 'rgba(255,214,140,.5)'); lg.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = lg; g.fillRect(lx - 96, 100, 192, 192);
        g.fillStyle = 'rgba(255,230,170,.9)'; g.fillRect(lx - 8, 187, 8, 4);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (RTF.settings && RTF.settings.get('calm')) { g.drawImage(vignette(), 0, 0); g.restore(); return; }   // спокойный режим: без осадков
    var key = e.weather; if (key !== partKey) { partKey = key; seed(key); }
    var wind = e.weather === 'rain' ? 70 : 18;
    if (e.weather === 'rain') {
      g.strokeStyle = 'rgba(190,215,245,.55)'; g.lineWidth = 1; g.beginPath();
      parts.forEach(function (a) { a.y += a.v * dt; a.x -= wind * dt; if (a.y > H) { a.y = -10; a.x = Math.random() * (W + 80); } g.moveTo(a.x, a.y); g.lineTo(a.x + wind * .02 * a.l, a.y - a.l); }); g.stroke();
    } else if (e.weather === 'snow') {
      g.fillStyle = 'rgba(255,255,255,.9)';
      parts.forEach(function (a) { a.y += a.v * dt; a.x += Math.sin(now * 1.3 + a.ph) * 14 * dt + 6 * dt; if (a.y > H) { a.y = -4; a.x = Math.random() * W; } if (a.x > W) a.x = 0; g.beginPath(); g.arc(a.x, a.y, a.r, 0, Math.PI * 2); g.fill(); });
    } else if (e.weather === 'leaves') {
      parts.forEach(function (a) { a.y += a.v * dt; a.x += (22 + Math.sin(now + a.ph) * 24) * dt; if (a.y > H) { a.y = -6; a.x = Math.random() * W; } if (a.x > W) a.x = -4; g.fillStyle = a.c; g.save(); g.translate(a.x, a.y); g.rotate(now * 2 + a.ph); g.fillRect(-2, -1, 5, 3); g.restore(); });
    } else if (e.weather === 'fog') {
      parts.forEach(function (a) { a.x += a.v * dt; if (a.x - a.w > W) a.x = -a.w; var fg = g.createLinearGradient(a.x - a.w, 0, a.x + a.w, 0); fg.addColorStop(0, 'rgba(225,232,238,0)'); fg.addColorStop(.5, 'rgba(225,232,238,.2)'); fg.addColorStop(1, 'rgba(225,232,238,0)'); g.fillStyle = fg; g.fillRect(a.x - a.w, a.y - 40, a.w * 2, 80); });
    }
    g.drawImage(vignette(), 0, 0);
    g.restore();
  };
  RTF.registerSystem('fx', fx);
})();

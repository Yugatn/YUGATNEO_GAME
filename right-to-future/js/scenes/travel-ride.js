/* travel-ride.js — анимация поездки (поезд / самолёт). Пропуск — клавиша действия. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, D = RTF.draw, ui = RTF.ui, E = RTF.engine, W = RTF.W, H = RTF.H;
  var cur = null;
  var Ride = RTF.RideScene = {
    start: function (route, done) {
      cur = { route: route, done: done, t: 0, dur: route.ride && route.ride.duration || 7, prev: E.sceneName };
      E.setScene('ride'); S.state = 'playing'; ui.hide(); ui.msg(route.title + '. ' + RTF.labelKey('f') + ' — пропустить.');
    },
    update: function (dt) { cur.t += dt; if (cur.t >= cur.dur) Ride.end(); },
    interact: function () { Ride.end(); },
    end: function () { var c = cur; if (!c || c.finishing) return; c.finishing = true; ui.msg('Прибытие: ' + c.route.title); RTF.input.clearAll(); c.done(); },
    help: function () { },
    draw: function (g) {
      D.g = g; var c = cur, r = c.route, R = D.rect, t = c.t, prog = Math.min(1, t / c.dur), mode = r.mode, night = r.ride && r.ride.night, facts = (r.ride && r.ride.facts) || [];
      var sky = g.createLinearGradient(0, 0, 0, 260); if (night) { sky.addColorStop(0, '#0b1230'); sky.addColorStop(1, '#2d3a63'); } else if (mode === 'plane') { sky.addColorStop(0, '#4f8fd0'); sky.addColorStop(1, '#bfe0f2'); } else { sky.addColorStop(0, '#6fa6d8'); sky.addColorStop(1, '#cfe6ee'); }
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      if (night) { for (var i = 0; i < 60; i++) R((i * 151) % W, (i * 67) % 200, 2, 2, '#cfd8f5'); g.fillStyle = '#f1ecc8'; g.beginPath(); g.arc(780, 70, 24, 0, 7); g.fill(); g.fillStyle = '#0b1230'; g.beginPath(); g.arc(790, 64, 22, 0, 7); g.fill(); }
      if (mode === 'plane') {
        for (var k = 0; k < 7; k++) { var cx = ((k * 220 - t * (120 + k * 14)) % (W + 300) + W + 300) % (W + 300) - 150, cy = 60 + (k * 53) % 260; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(cx, cy, 70, 16, 0, 0, 7); g.ellipse(cx + 34, cy - 8, 40, 14, 0, 0, 7); g.fill(); }
        R(0, 330, W, 70, '#3f7a48'); // земля далеко внизу
        var by = 170 + Math.sin(t * 2) * 4; g.save(); g.translate(480, by); g.fillStyle = '#eef1f4'; g.beginPath(); g.ellipse(0, 0, 130, 22, -.04, 0, 7); g.fill();
        g.fillStyle = '#c93c3c'; g.fillRect(-60, 4, 150, 4); g.fillStyle = '#7ba3c9'; for (var w = -70; w < 80; w += 16) g.fillRect(w, -8, 8, 6);
        g.fillStyle = '#d8dde2'; g.beginPath(); g.moveTo(-20, 8); g.lineTo(40, 8); g.lineTo(-30, 52); g.lineTo(-52, 52); g.closePath(); g.fill();
        g.fillStyle = '#c93c3c'; g.beginPath(); g.moveTo(-110, -6); g.lineTo(-135, -48); g.lineTo(-96, -6); g.closePath(); g.fill(); g.restore();
      } else {
        var sp = r.ride && r.ride.speed || 380;
        for (var j = 0; j < 9; j++) { var hx = ((j * 190 - t * sp * .25) % (W + 200) + W + 200) % (W + 200) - 100; R(hx, 170, 120, 90, night ? '#1a2238' : '#8c9aa0'); }
        R(0, 255, W, 145, night ? '#16301f' : '#59804f');
        for (var m = 0; m < 14; m++) { var tx = ((m * 90 - t * sp * .6) % (W + 120) + W + 120) % (W + 120) - 60, th = 40 + (m % 3) * 14; R(tx - 4, 255 - th, 8, th, '#3f2f22'); g.fillStyle = night ? '#173a22' : '#2f6b3b'; g.beginPath(); g.arc(tx, 255 - th, 26, 0, 7); g.fill(); }
        R(0, 300, W, 8, '#4b4b4b'); for (var q = 0; q < 40; q++) R(((q * 40 - t * sp) % (W + 40) + W + 40) % (W + 40) - 20, 308, 20, 5, '#3a2f26'); R(0, 306, W, 3, '#9aa0a3');
        var off = Math.sin(t * 20) * 1.2;
        for (var cI = 0; cI < 4; cI++) { var x = 90 + cI * 200, y = 236 + off; R(x, y, 192, 62, cI === 0 ? '#3b4b6b' : '#a63b3b'); R(x, y + 40, 192, 6, '#d8d8d0'); for (var wI = 0; wI < 5; wI++) R(x + 14 + wI * 36, y + 10, 24, 18, night ? '#f3d98a' : '#a8d3e8'); R(x, y + 62, 192, 6, '#222'); }
        R(30, 252 + off, 66, 46, '#2b3550'); R(40, 240 + off, 30, 14, '#2b3550');
      }
      R(0, 0, W, 34, '#0c1715d9'); D.txt(r.title, 14, 23, '#e4eedb', 16);
      R(W - 240, 12, 220, 8, '#31473b'); R(W - 240, 12, 220 * prog, 8, '#9be9a8');
      if (facts.length) { var f = facts[Math.min(facts.length - 1, Math.floor(prog * facts.length))]; R(0, H - 44, W, 44, '#0c1715e6'); D.txt(f, W / 2, H - 17, '#f1ebd2', 15, 'center'); }
    }
  };
  E.registerScene('ride', Ride);
})();

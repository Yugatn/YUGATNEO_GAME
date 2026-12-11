/* draw.js — минимальные примитивы рисования (логический холст 960×400). */
(function () {
  'use strict';
  var RTF = window.RTF;
  var D = RTF.draw = { g: null };
  D.rect = function (x, y, w, h, c, g) { g = g || D.g; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  D.txt = function (s, x, y, c, size, align, g) {
    g = g || D.g; g.fillStyle = c || '#edf6ef'; g.font = 'bold ' + (size || 15) + 'px monospace'; g.textAlign = align || 'left'; g.fillText(s, x, y); g.textAlign = 'left';
  };
  D.ellipse = function (x, y, rx, ry, c, g) { g = g || D.g; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  D.limb = function (g, x1, y1, x2, y2, w, c) {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  D.poly = function (g, pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); };
  /** Двухзвенная кинематика: положение локтя/колена по плечу и кисти. sign = сторона сгиба. */
  D.ik = function (sx, sy, hx, hy, l1, l2, sign) {
    var dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 0.0001, dd = Math.min(d, l1 + l2 - 0.01);
    var a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    var ux = dx / d, uy = dy / d;
    return { x: sx + ux * a - uy * h * sign, y: sy + uy * a + ux * h * sign, hx: sx + ux * dd, hy: sy + uy * dd };
  };
})();

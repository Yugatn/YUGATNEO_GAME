/* wardrobe.js — CharacterManager (часть): перекраска листа героя по маске (hero_mask.png) в палитре Genesis.
 * Не нужно рисовать новые спрайты: в маске у каждого пикселя записаны «материал» и «оттенок», цвет считается заново.
 * Формулы совпадают с tools/pixel/pal.py (проверено: с цветами по умолчанию результат совпадает с hero.png пиксель в пиксель). */
(function (root) {
  'use strict';
  var P16 = root.P16, SM = P16.SpriteManager, KEY = 'right-to-future-16bit-hero';
  var LV = [0, 52, 87, 116, 144, 172, 206, 255];
  function snap(c) { return c.map(function (v) { var b = LV[0], bd = 1e9; LV.forEach(function (l) { var d = Math.abs(l - v); if (d < bd) { bd = d; b = l; } }); return b; }); }
  function hex(h) { h = h.replace('#', ''); return snap([parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]); }
  function mix(a, b, t) { return snap([0, 1, 2].map(function (i) { return Math.trunc(a[i] + (b[i] - a[i]) * t); })); }
  function ramp(base, light) { var b = typeof base === 'string' ? hex(base) : base, d = [22, 12, 48], l = light || [255, 238, 190]; return [mix(b, d, .72), mix(b, d, .38), b, mix(b, l, .28), mix(b, l, .55)]; }
  function far(r) { return r.map(function (c) { return mix(c, [20, 12, 40], .38); }); }

  /* каталог — те же цвета, что в основной игре (js/render/wardrobe-data.js) */
  var CAT = {
    skin: [['light', 'Светлая', '#e8c4a8'], ['tan', 'Нейтральная', '#d4a384'], ['warm', 'Тёплая', '#dcb597'], ['olive', 'Оливковая', '#b98b6f'], ['brown', 'Смуглая', '#8d5e44'], ['dark', 'Тёмная', '#5e3b2b']],
    hair: [['#1f1a18', 'Чёрные'], ['#3d362c', 'Тёмно-кашт.'], ['#6b4a30', 'Каштановые'], ['#a9773f', 'Русые'], ['#d1ad66', 'Светлые'], ['#a2422a', 'Рыжие'], ['#9a9a9a', 'Седые']],
    jacket: [['#27a79a', 'Бирюзовая'], ['#478fbd', 'Синяя'], ['#3f7d5a', 'Зелёная'], ['#b5523f', 'Красная'], ['#d3a53c', 'Жёлтая'], ['#7a5aa6', 'Фиолетовая'], ['#e8e6dc', 'Белая'], ['#4a4f57', 'Серая'], ['#1f2428', 'Чёрная'], ['#d98a4a', 'Оранжевая'], ['#c77d9b', 'Розовая']],
    pants: [['#3a4a8c', 'Синие'], ['#34475e', 'Тёмно-синие'], ['#3b6ea0', 'Джинсовые'], ['#1f2428', 'Чёрные'], ['#5a5a52', 'Серые'], ['#6b5a3c', 'Хаки'], ['#7c3b3b', 'Бордовые'], ['#2f5d4a', 'Зелёные']],
    shoe: [['#f4f0e4', 'Белые'], ['#171e27', 'Чёрные'], ['#b5523f', 'Красные'], ['#478fbd', 'Синие'], ['#6b4a30', 'Коричневые'], ['#d3a53c', 'Жёлтые'], ['#3f7d5a', 'Зелёные']]
  };
  var DEF = { skin: 1, hair: 2, jacket: 0, pants: 0, shoe: 0 };
  var W = P16.Wardrobe = {
    CAT: CAT, ROWS: [['skin', 'Кожа'], ['hair', 'Волосы'], ['jacket', 'Куртка'], ['pants', 'Брюки'], ['shoe', 'Кроссовки']], sel: Object.assign({}, DEF), fromGame: false,
    /* значения по умолчанию совпадают с исходным hero.png */
    colorOf: function (k) { var c = CAT[k][W.sel[k]]; return k === 'skin' ? c[2] : c[0]; },
    save: function () { try { localStorage.setItem(KEY, JSON.stringify(W.sel)); } catch (e) {} },
    load: function () { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) Object.keys(DEF).forEach(function (k) { if (typeof s[k] === 'number' && s[k] >= 0 && s[k] < CAT[k].length) W.sel[k] = s[k]; }); } catch (e) {} },
    /* внешность из основной игры (тот же сайт → тот же localStorage); возвращает число найденных полей */
    importFromGame: function () {
      var a; try { a = JSON.parse(localStorage.getItem('right-to-future-appearance-v1') || 'null'); } catch (e) {} if (!a) return 0; var n = 0;
      function near(k, hexv) { // ближайший цвет из каталога
        var t = hex(hexv), best = -1, bd = 1e9; CAT[k].forEach(function (c, i) { var h = hex(k === 'skin' ? c[2] : c[0]), d = 0; for (var j = 0; j < 3; j++) d += Math.pow(h[j] - t[j], 2); if (d < bd) { bd = d; best = i; } }); return best; }
      if (a.skin) { var i = CAT.skin.findIndex(function (c) { return c[0] === a.skin; }); if (i >= 0) { W.sel.skin = i; n++; } }
      if (a.hairColor) { W.sel.hair = near('hair', a.hairColor); n++; }
      if (a.topColor) { W.sel.jacket = near('jacket', a.topColor === 'auto' ? '#478fbd' : a.topColor); n++; }
      if (a.bottomColor) { W.sel.pants = near('pants', a.bottomColor); n++; }
      if (a.shoesColor) { W.sel.shoe = near('shoe', a.shoesColor); n++; }
      if (n) { W.fromGame = true; W.save(); } return n;
    },
    roles: function () {
      var jb = hex(W.colorOf('jacket')), R = {
        1: ramp(W.colorOf('skin')), 2: ramp(W.colorOf('hair'), [255, 200, 140]), 3: ramp(jb), 4: ramp(mix(jb, [22, 12, 48], .3)), 5: ramp('#f0e6c8'),
        6: ramp(W.colorOf('pants')), 7: ramp(W.colorOf('shoe')), 8: ramp('#d9483b'), 9: ramp('#e5a431'), 10: ramp('#a8652c') };
      return R;
    },
    /* строит перекрашенный лист и кладёт его в SpriteManager под именем 'hero' (оригинал — 'hero_orig') */
    apply: function () {
      var src = SM.imgs.hero_orig || (SM.imgs.hero_orig = SM.imgs.hero), mk = SM.imgs.hero_mask, w = src.width, h = src.height;
      var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.drawImage(src, 0, 0); var d = g.getImageData(0, 0, w, h);
      var c2 = document.createElement('canvas'); c2.width = w; c2.height = h; var g2 = c2.getContext('2d'); g2.drawImage(mk, 0, 0); var m = g2.getImageData(0, 0, w, h).data;
      var R = W.roles(), F = {}; Object.keys(R).forEach(function (k) { F[k] = [R[k], far(R[k])]; });
      var px = d.data;
      for (var i = 0; i < px.length; i += 4) {
        if (!m[i + 3]) continue; var role = m[i]; if (role === 0 || role === 254) continue;
        var col = F[role][m[i + 2] ? 1 : 0][m[i + 1]]; px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2];
      }
      g.putImageData(d, 0, 0); SM.imgs.hero = c; return c;
    },
    _hex: function (h) { return 'rgb(' + hex(h).join(',') + ')'; }, _snap: snap, _ramp: ramp
  };
})(window);

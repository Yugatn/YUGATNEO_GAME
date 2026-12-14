/* cleanup.js — «Чистый город»: сбор мусора и утилизация. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, D = RTF.draw, ui = RTF.ui, E = RTF.engine, dist = RTF.util.dist, $ = RTF.$;
  var R = function (x, y, w, h, c) { D.rect(x, y, w, h, c); };
  var sys = {
    init: function (i, length) {
      var d = RTF.Street.data, count = 6 + (i % 3) * 2;
      d.cleanup = { bag: 0, disposed: 0, bottles: 0, butts: 0, bonus: false };
      d.litter = Array.from({ length: count }, function (_, j) { return { id: 'litter-' + j, kind: 'litter', type: j % 3 === 0 ? 'bottle' : 'butt', x: 110 + j * (length - 240) / (count - 1), y: [366, 239, 365, 247][j % 4], label: j % 3 === 0 ? 'Пустая бутылка' : 'Окурок', taken: false }; });
      d.bins = [.13, .44, .82, .95].map(function (f, j) { return { id: 'bin-' + j, kind: 'bin', x: Math.min(length - 105, length * f), y: 218, label: 'Урна' }; });
    },
    collect: function (o) {
      var d = RTF.Street.data;
      if (S.state !== 'playing' || S.conflict || d.police || S.p.z > 0 || d.litter.indexOf(o) < 0 || o.taken || dist(S.p, o) >= 35) return false;
      o.taken = true; d.cleanup.bag++; if (o.type === 'bottle') d.cleanup.bottles++; else d.cleanup.butts++; ui.msg('В пакет: ' + o.label + '. Найди урну: за выброшенный мусор растёт карма.'); sys.hud();
      var save = RTF.save.data; if (!save.flags.cleanupIntro) { save.flags.cleanupIntro = true; RTF.save.persist(); S.state = 'activity'; RTF.input.clearAll(); ui.show('Чистый город и карма', ['Ты поднял мусор. Если донести его до урны и выбросить (клавиша действия рядом с урной), вырастут карма и репутация: +1 карма за каждый предмет и +5 за полностью очищенную улицу.', 'Бутылки и окурки вредят городу: стекло ранит людей и животных, а окурки годами отравляют почву и воду. Твоя забота делает среду безопаснее для всех.', 'Значение кармы видно в верхней панели.'], [['Понятно', E.resume]]); }
      return true;
    },
    dispose: function () {
      var d = RTF.Street.data, c = d.cleanup, life = S.life;
      if (S.state !== 'playing' || S.conflict || d.police || S.p.z > 0 || !d.bins.some(function (b) { return dist(S.p, b) < 76; })) return false;
      if (!c.bag) { ui.msg('Пакет пуст. Собери мусор с улицы.'); return false; }
      var count = c.bag; c.bag = 0; c.disposed += count; life.cleanupTotal = (life.cleanupTotal || 0) + count; S.points += count * 10; life.karma += count; life.reputation += count;
      var extra = 0; if (c.disposed === d.litter.length && !c.bonus) { c.bonus = true; extra = 50; S.points += extra; life.karma += 5; life.reputation += 3; }
      E.limitLife(); ui.hud(); ui.msg('Мусор в урне: ' + count + ' · карма +' + (count + (extra ? 5 : 0)) + ' · +' + (count * 10 + extra) + ' очков' + (extra ? ' · Улица очищена!' : '')); return true;
    },
    hud: function () {
      var d = RTF.Street.data, el = $('cleanupHud'); if (!el || !d) return;
      var text = 'Чистый город · В пакете: ' + d.cleanup.bag + ' · Утилизировано: ' + d.cleanup.disposed + '/' + d.litter.length + ' · За кампанию: ' + (S.life.cleanupTotal || 0) + (d.cleanup.bonus ? ' · Улица очищена!' : '') + ' · Выбросил в урну — карма +1';
      if (el.textContent !== text) el.textContent = text;
    },
    drawLitter: function (o) {
      var x = o.x - S.cam, y = o.y; R(x - 9, y - 2, 18, 4, '#303c37');
      if (o.type === 'bottle') { R(x - 8, y - 7, 13, 6, '#6aa590'); R(x + 5, y - 6, 5, 4, '#a0c6b2'); R(x - 4, y - 7, 5, 6, '#d6c7a0'); R(x - 8, y - 8, 12, 1, '#a1cbb4'); }
      else { R(x - 6, y - 5, 12, 3, '#e1ded1'); R(x + 3, y - 5, 4, 3, '#ae8257'); R(x - 7, y - 5, 2, 3, '#85827b'); }
      if (dist(S.p, o) < 35) D.txt('+', x - 3, y - 14, '#bce8ba', 12);
    },
    drawBin: function (o) {
      var x = o.x - S.cam, y = o.y; R(x - 13, y - 3, 26, 5, '#29332d'); R(x - 10, y - 29, 20, 28, '#446954'); R(x - 12, y - 31, 24, 4, '#a3c5a4'); R(x - 8, y - 23, 16, 5, '#172c22'); R(x - 5, y - 15, 10, 8, '#c4d9b8'); D.txt('У', x - 4, y - 8, '#365b43', 10);
    }
  };
  RTF.cleanup = sys;
  RTF.events.on('hud', function () { if (RTF.Street.ready && E.sceneName === 'street') sys.hud(); });
})();

/* escort.js — миссия «Проводить подругу». */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, clamp = RTF.util.clamp, dist = RTF.util.dist;
  var escort = {
    create: function () { return { kind: 'escort', agreed: false, arrived: false, result: null }; },
    ready: function (m) { return m.arrived; },
    hint: function (m) { return m.arrived ? 'Подруга добралась домой.' : 'Поговори с подругой, договоритесь о сопровождении и дойдите до дома вместе.'; },
    spawnStreet: function (d) { d.escort = { id: 'escort', x: 125, y: 320, label: 'Подруга', phase: 1, variant: 2, dir: 1, pose: 'idle', alert: 0 }; d.places.push(d.escort); },
    talk: function () {
      var d = RTF.Street.data, m = S.mission; if (!d.escort || !m || m.kind !== 'escort') return; S.state = 'activity';
      ui.show('Подруга', m.agreed ? '«Спасибо, что идёшь рядом. Давай не будем торопиться».' : '«Мне пора домой. Можешь проводить меня?»',
        m.agreed ? [['Продолжить вместе', E.resume]] : [['Договориться и идти вместе', function () { m.agreed = true; E.resume(); }], ['Пока попрощаться', E.resume]]);
    },
    update: function (dt) {
      var d = RTF.Street.data, m = S.mission, p = S.p, e = d.escort; if (!e || !m || !m.agreed || m.arrived || S.conflict) return;
      var tx = clamp(p.x - 36, 24, d.world - 20), ty = clamp(p.y + 12, 220, 372), dx = tx - e.x, dy = ty - e.y, dd = Math.hypot(dx, dy);
      if (dd > 4) { var k = Math.min(1, 125 * dt / dd); e.x += dx * k; e.y += dy * k; e.dir = Math.sign(dx) || e.dir; e.pose = 'walk'; } else e.pose = 'idle';
      if (p.x >= d.world - 85 && e.x >= d.world - 155 && dist(p, e) < 90) { m.arrived = true; m.result = 'Сопровождение завершено'; E.once('escort', function () { S.life.support += 8; S.life.reputation += 5; S.life.karma += 5; S.points += 60; }); }
    }
  };
  RTF.registerMission('escort', escort);
})();

/* social.js — группировка, телефон, полиция, разговоры с жителями. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, clamp = RTF.util.clamp, dist = RTF.util.dist;
  var SD = function () { return RTF.Street.data; };
  var social = RTF.social = {
    join: function () { var l = S.life; if (l.member) return; l.member = true; l.rank = Math.max(l.rank, 30); l.reputation -= 12; l.quality -= 8; l.karma -= 10; l.risk += 8; E.limitLife(); ui.hud(); },
    leave: function () { var l = S.life; if (!l.member) return; l.member = false; l.rank = 0; if (SD()) SD().companions = []; l.support += 8; l.risk -= 8; l.karma += 5; E.limitLife(); ui.hud(); },
    conflictTalk: function () {
      var e = S.conflict, life = S.life; S.state = 'activity';
      var actions = [['Договориться без драки', function () { RTF.Street.resolve(e, true); life.reputation += 2; life.karma += 2; E.limitLife(); E.resume(); }],
        ['Обратиться за помощью', function () { RTF.Street.resolve(e, true); life.support += 5; E.limitLife(); E.resume(); }]];
      if (!life.member) actions.push(['Вступить в компанию', function () { RTF.Street.resolve(e, false); social.join(); E.resume(); }]);
      else actions.push(['Напомнить о принадлежности к компании', function () { RTF.Street.resolve(e, false); E.resume(); }]);
      actions.push(['Вернуться в игру', E.resume]);
      ui.show('Разговор с компанией', 'Участники требуют принять правила группы. Можно договориться или сохранить самостоятельность.', actions);
    },
    phone: function () {
      var life = S.life; S.state = 'activity';
      var actions = [['Позвонить близкому', function () { E.once('phone-support', function () { life.support += 5; life.karma += 2; }); E.resume(); }],
        ['Позвонить наставнику', function () { E.once('phone-mentor', function () { life.education += 3; life.support += 3; }); E.resume(); }]];
      if (life.member) actions.push(['Позвонить знакомым из компании', function () {
        if (E.sceneName === 'street' && !S.conflict) SD().companions = [0, 1].map(function (i) { return { x: clamp(S.p.x - 45 - i * 35, 24, SD().world - 20), y: clamp(S.p.y + 15 + i * 14, 220, 372), phase: i, variant: i, dir: 1, pose: 'walk', alert: 0 }; });
        E.resume(); ui.msg('Знакомые появились для общения; они не участвуют в нападениях.');
      }], ['Выйти из группировки', function () { social.leave(); E.resume(); }]);
      actions.push(['Закрыть', E.resume]);
      ui.show('Телефон', 'Кому позвонить?', actions);
    },
    recordOffence: function (kind) {
      var d = SD(), life = S.life; if (d.police || !life.member) return false;
      var ok = E.once('offence-' + kind, function () { life.offences++; life.reputation -= 22; life.quality -= 12; life.karma -= 20; life.rank += 8; life.risk += 15; S.news.push({ chapter: S.n, kind: kind, read: false }); });
      if (ok) { d.companions = []; d.police = { x: clamp(S.p.x + 220, 30, d.world - 30), y: S.p.y, elapsed: 0 }; ui.msg('Вызвана полиция. Сюжет остановится для разбирательства.'); }
      return ok;
    },
    policeScene: function () {
      var d = SD(); if (!d.police) return; d.police = null; S.state = 'activity';
      ui.show('Полиция', 'Произошло правонарушение. Возможны правовые последствия, возмещение ущерба и участие законных представителей несовершеннолетнего.',
        [['Принять ответственность', function () { S.life.support += 3; S.life.karma += 3; E.limitLife(); E.resume(); }], ['Получить поддержку и выйти из группы', function () { social.leave(); E.resume(); }]]);
    },
    step: function (dt) {
      var d = SD(); if (!d) return false;
      if (d.police) { d.police.elapsed += dt; d.police.x += (S.p.x - d.police.x) * Math.min(1, dt * 2); if (d.police.elapsed >= 2.4) social.policeScene(); return true; }
      d.companions.forEach(function (a, i) {
        var tx = clamp(S.p.x - 48 - i * 32, 24, d.world - 20), ty = clamp(S.p.y + 16 + i * 13, 220, 372);
        a.dir = Math.sign(tx - a.x) || a.dir; a.x += (tx - a.x) * Math.min(1, dt * 4); a.y += (ty - a.y) * Math.min(1, dt * 4);
      });
      return false;
    },
    talkTown: function (o) {
      S.state = 'activity'; var life = S.life;
      var scripts = {
        neighbor: ['Сосед', '«Добрый день! Как дела в школе или на работе? Если нужна помощь, скажи».', 'Поговорить о своих планах', function () { life.support += 4; life.reputation += 3; life.karma += 2; }],
        mentor: ['Наставник', '«Какой навык ты хотел бы освоить? Можно начать с небольшого занятия сегодня».', 'Обсудить обучение', function () { life.education += 5; life.focus += 3; life.support += 3; }],
        friend: ['Друг', '«Давай вместе проведём время: почитаем, прогуляемся или сыграем в шахматы».', 'Договориться о совместном занятии', function () { life.support += 5; life.quality += 3; life.karma += 2; }]
      };
      var s = scripts[o.id], line = RTF.story && RTF.story.talk && RTF.story.talk(o.id);
      if (line) s = [line.name || s[0], '«' + line.text.replace(/^«|»$/g, '') + '»', s[2], s[3]];
      var actions = [[s[2], function () { E.once('talk-' + o.id, function () { s[3](); RTF.events.emit('talk', o.id); }); E.resume(); ui.msg('Разговор завершён. Поддержка и доверие развиваются постепенно.'); }], ['Попрощаться', E.resume]];
      if (life.member) actions.splice(1, 0, ['Рассказать о трудностях в компании', function () { E.once('trust-' + o.id, function () { life.support += 4; life.risk -= 4; }); E.resume(); }]);
      ui.show(s[0], s[1], actions);
    }
  };
})();

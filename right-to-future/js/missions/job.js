/* job.js — миссия «Первая работа / новая профессия». */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, C = function () { return RTF.careers; };
  var job = {
    create: function () { return { kind: 'job', selected: '', done: false, result: null }; },
    ready: function (m) { return m.done; },
    hint: function (m) { return m.done ? 'Смена завершена. Продолжи путь.' : 'Зайди в рабочее помещение, выбери профессию и выполни задание.'; },
    menu: function () {
      var m = S.mission; if (!m || m.kind !== 'job') return; if (m.done) { ui.msg('Смена уже завершена.'); return; } S.state = 'activity';
      var actions = C().jobOptions().map(function (j) { return [j, function () { m.selected = j; job.work(); }]; });
      if (S.level.allowSchoolChange) actions.push(['Выбрать другое направление обучения', function () { C().chooseSchool(job.menu); }]);
      actions.push(['Вернуться', E.resume]);
      ui.show('Выбор профессии', 'Доступные игровые должности: ' + C().summary() + '. Реальные лицензии, аккредитации и требования работодателей не моделируются.', actions);
    },
    work: function () {
      var m = S.mission; S.state = 'activity';
      ui.show(m.selected, 'Первое задание: выбрать ответственный способ работы. Это условная смена, а не профессиональная инструкция.', [['Уточнить задачу и проверить результат', function () { job.complete(true); }], ['Поспешить и не проверить результат', function () { job.complete(false); }], ['Выбрать другую должность', job.menu]]);
    },
    complete: function (ok) {
      var m = S.mission; if (!m || m.kind !== 'job' || m.done || C().jobOptions().indexOf(m.selected) < 0) return;
      if (!ok) { ui.show('Задание требует доработки', 'Ошибка не лишает тебя профессии. Уточни задачу и попробуй снова.', [['Повторить', job.work], ['Перерыв', E.resume]]); return; }
      S.life.job = m.selected; m.done = true; m.result = S.life.job;
      E.once('work-complete', function () { S.life.earned += 100; S.life.reputation += 4; S.points += 80; });
      E.resume(); ui.msg('Смена завершена. +100 условных денежных единиц.');
    }
  };
  RTF.registerMission('job', job);
})();

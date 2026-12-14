/* psych-data.js — дополнение к quest-data.js: задания и достижения «психологической» линии (дыхание, названные чувства, планы, опора на людей).
 * Пример модульного расширения: файл только добавляет данные в уже существующие структуры и ничего не меняет в ядре. */
(function () {
  'use strict';
  var RTF = window.RTF, QD = RTF.questData;
  if (!QD) return;
  var kinds = {
    breath: ['Сделай дыхательную паузу (кнопка 🫁 или клавиша B)', 'breath', { points: 30, brain: 1 }],
    label:  ['Назови своё чувство в сцене выбора', 'label', { points: 30, focus: 1 }],
    plan:   ['Выбери план «если — то» после сцены выбора', 'plan', { points: 30, education: 2 }],
    ally:   ['Попроси поддержки у близкого человека', 'ally', { points: 30, support: 2 }]
  };
  var order = ['label', 'breath', 'plan', 'label', 'breath', 'plan', 'label', 'ally', 'plan', 'breath', 'label', 'plan', 'breath', 'ally', 'label', 'breath', 'plan'];
  RTF.events.on('boot', function () {   // главы регистрируются позже файлов контента — добавляем задания при запуске
    RTF.registry.levels.forEach(function (lv, i) {
      var list = QD.chapters[lv.id]; if (!list || list.some(function (q) { return q.id === 'psy' + i; })) return; var k = kinds[order[i % order.length]];
      list.push({ id: 'psy' + i, text: k[0], metric: k[1], goal: 1, reward: k[2] });
    });
  });

  QD.achievements.push(
    { id: 'first_breath', icon: '🫁', title: 'Первый выдох', text: 'Сделай дыхательную паузу или другую технику.', check: function (s) { return s.breaths >= 1; } },
    { id: 'breath_5', icon: '🌬️', title: 'Ритм дыхания', text: 'Сделай 5 техник саморегуляции.', check: function (s) { return s.breaths >= 5; } },
    { id: 'name_it', icon: '🏷️', title: 'Назвать чувство', text: 'Назови чувство в сценах выбора 5 раз.', check: function (s) { return s.reflections >= 5; } },
    { id: 'planner', icon: '📝', title: 'План есть', text: 'Составь планы «если — то» для 3 приёмов давления.', check: function (s) { return s.plans >= 3; } },
    { id: 'see_trick', icon: '🧩', title: 'Вижу приём', text: 'Встреться с 6 разными приёмами давления.', check: function (s) { return s.tacticsSeen >= 6; } },
    { id: 'trusted', icon: '🤝', title: 'Есть на кого опереться', text: 'Доверие к любому близкому человеку — 50.', check: function (s) { return s.bondMax >= 50; } },
    { id: 'firm_no', icon: '🙅', title: 'Уверенное «нет»', text: 'Откажись или предложи своё 5 раз.', check: function (s) { return s.refusals >= 5; } },
    { id: 'ask_help', icon: '🆘', title: 'Не молчать', text: 'Попроси поддержки 3 раза.', check: function (s) { return s.allies >= 3; } },
    { id: 'own_goal', icon: '🎯', title: 'Свой путь', text: 'Выбери цель.', check: function (s) { return !!s.goal; } },
    { id: 'quiet_day', icon: '☁️', title: 'Спокойный день', text: 'Закончи 3 главы с напряжением не выше 25.', check: function (s) { return s.calmChapters >= 3; } },
    { id: 'self_master', icon: '🧘', title: 'Хозяин состояния', text: 'Саморегуляция — 50 и выше.', check: function (s) { return s.skills.self >= 50; } }
  );

  if (RTF.achievements) RTF.achievements.addStats(function () {
    var m = RTF.mind ? RTF.mind.state() : { plans: {}, tactics: {}, bonds: {} }, bonds = RTF.mind ? RTF.mind.bonds() : {};
    return { breaths: m.breaths || 0, reflections: m.reflections || 0, plans: Object.keys(m.plans).length, tacticsSeen: Object.keys(m.tactics).length, bondMax: Math.max.apply(null, Object.keys(bonds).map(function (k) { return bonds[k]; }).concat([0])),
      refusals: m.refusals || 0, allies: m.allies || 0, goal: m.goal || '', calmChapters: m.calmChapters || 0 };
  });
  if (RTF.quests) {
    var mt = RTF.quests.metrics; mt.breath = function () { return RTF.mind ? RTF.mind.run.breaths : 0; }; mt.label = function () { return RTF.mind ? RTF.mind.run.labels : 0; };
    mt.plan = function () { return RTF.mind ? RTF.mind.run.plans : 0; }; mt.ally = function () { return RTF.mind ? RTF.mind.run.allies : 0; };
  }
})();

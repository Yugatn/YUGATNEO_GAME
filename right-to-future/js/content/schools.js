/* schools.js — учебные заведения, направления и карьерные треки. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine;
  var schools = [
    { id: 'ulsu', name: 'Ульяновский государственный университет', short: 'УлГУ', url: 'https://abiturient.ulsu.ru/info/29', routes: [['psy', '37.03.01 Психология', 'Психолог (начальная позиция)', 'psy', 55], ['med', '31.05.01 Лечебное дело', 'Стажёр медицинской сферы', 'med', 65], ['law', '40.03.01 Юриспруденция', 'Помощник юриста', 'law', 55]] },
    { id: 'ulstu', name: 'Ульяновский государственный технический университет', short: 'УлГТУ', url: 'https://ulstu.ru/bachelor-and-specialist-directions/', routes: [['code', '09.03.04 Программная инженерия', 'Программист', 'tech', 55], ['build', '08.03.01 Строительство', 'Инженер-строитель (начальная позиция)', 'tech', 55], ['machine', '15.03.01 Машиностроение', 'Инженер-технолог (начальная позиция)', 'tech', 55], ['media', '42.03.05 Медиакоммуникации', 'Специалист по медиакоммуникациям', 'media', 55]] },
    { id: 'ulspu', name: 'Ульяновский государственный педагогический университет имени И. Н. Ульянова', short: 'УлГПУ', url: 'https://www.ulspu.ru/sveden/departments/kafedry/detail.php?ID=44549', routes: [['teach', 'Педагогическое образование', 'Педагог (начальная позиция)', 'teach', 55]] },
    { id: 'uiga', name: 'Ульяновский институт гражданской авиации имени Б. П. Бугаева', short: 'УИ ГА', url: 'https://www.uvauga.ru/20-podrazdeleniya/prorektor/unr/fle?template=avio4', routes: [['pilot', '25.03.03 Аэронавигация — лётная эксплуатация гражданских ВС', 'Курсант / кандидат в пилоты', 'air', 65], ['airport', '25.03.04 Эксплуатация аэропортов и обеспечение полётов ВС', 'Специалист аэропортовой деятельности', 'air', 55]] },
    { id: 'uac', name: 'Ульяновский авиационный колледж', short: 'УАК (СПО)', url: 'https://uaviak.ru/pages/obrazovatelnye-standarty/', routes: [['weld', '15.01.05 Сварщик', 'Сварщик', 'trade', 40], ['auto', '23.02.07 Техническое обслуживание и ремонт автомобилей', 'Автомеханик', 'trade', 40], ['assembly', '24.01.01 Слесарь-сборщик авиационной техники', 'Слесарь-сборщик', 'trade', 40]] }
  ];
  var tracks = []; schools.forEach(function (s) { s.routes.forEach(function (r) { tracks.push({ id: r[0], program: r[1], job: r[2], field: r[3], threshold: r[4], school: s.id, schoolName: s.short }); }); });
  var basicJobs = ['Грузчик', 'Подсобный рабочий', 'Комплектовщик', 'Курьер'];

  var C = RTF.careers = {
    schools: schools, tracks: tracks,
    track: function () { return tracks.filter(function (a) { return a.id === S.life.route; })[0] || null; },
    summary: function () { var a = C.track(); return a ? a.schoolName + ' · ' + a.program + ' · учебные этапы ' + S.life.credits + '/3' : 'Направление ещё не выбрано'; },
    profession: function () { var a = C.track(), l = S.life; return a && l.credits >= 3 && l.education >= a.threshold ? a.job : l.education >= 35 ? 'Стажировка / профессиональное обучение' : 'Работа без требований к квалификации; доступно переобучение'; },
    jobOptions: function () { var a = C.track(), l = S.life, jobs = basicJobs.slice(); if (l.education >= 35) jobs.unshift('Стажёр / ученик специалиста'); if (a && l.credits >= 3 && l.education >= a.threshold) jobs.unshift(a.job); return jobs; },
    chooseSchool: function (next) {
      S.state = 'activity';
      ui.show('Выбор учебного заведения', 'Реальные учебные заведения Ульяновска. Игровые задания и пороги условны, не правила приёма.', schools.map(function (a) { return [a.short + ' — ' + a.name, function () { C.chooseProgram(a.id, next); }]; }).concat([['Отложить выбор', E.resume]]));
    },
    chooseProgram: function (id, next) {
      var a = schools.filter(function (x) { return x.id === id; })[0]; if (!a) return; S.state = 'activity';
      ui.show(a.name, 'Выбери направление подготовки. Источник: ' + a.url, tracks.filter(function (x) { return x.school === id; }).map(function (x) {
        return [x.program + ' → ' + x.job, function () { if (S.life.route !== x.id) { S.life.route = x.id; S.life.credits = 0; } ui.hud(); next(); }];
      }).concat([['Назад к списку', function () { C.chooseSchool(next); }], ['Отложить', E.resume]]));
    }
  };
})();

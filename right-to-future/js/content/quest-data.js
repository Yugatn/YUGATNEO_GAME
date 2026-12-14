/* quest-data.js — задания глав и достижения (данные). Логика — js/systems/quests.js и achievements.js.
 *
 * Задание: { id, text, metric, goal, reward:{ points, education, focus, brain, karma… } }
 *   metric — имя счётчика из RTF.quests.metrics: litter (мусор в урну), pull / push (повторения),
 *   books (найденные книги), mg (партии в мини-играх клуба), theoryRead / theoryPass (статьи теории),
 *   talk (разговоры с жителями), visits (посещённые здания), sober (1 — отказался или ушёл), peace (1 — без столкновений, проверяется в конце).
 * Достижение: { id, icon, title, text, check(stats) } — stats собирает RTF.achievements.stats(). */
(function () {
  'use strict';
  var RTF = window.RTF;
  var q = function (id, text, metric, goal, reward) { return { id: id, text: text, metric: metric, goal: goal, reward: reward || { points: 30, education: 2 } }; };
  RTF.questData = {
    chapters: {
      'first-choice':    [q('litter', 'Выброси в урну 3 предмета мусора', 'litter', 3), q('talk', 'Поговори с кем-то из знакомых', 'talk', 1, { points: 30, karma: 1 }), q('read', 'Прочитай статью «Давление группы» (журнал → Теория)', 'theoryRead', 1, { points: 40, education: 3 })],
      'road-to-school':  [q('peace', 'Дойди до цели без столкновений', 'peace', 1, { points: 40, focus: 2 }), q('books', 'Найди на улице книгу', 'books', 1), q('visit', 'Зайди в любое здание', 'visits', 1)],
      'shop-trip':       [q('litter', 'Выброси в урну 5 предметов мусора', 'litter', 5, { points: 40, karma: 1 }), q('talk', 'Поговори с двумя людьми', 'talk', 2, { points: 30, karma: 1 }), q('books', 'Найди книгу', 'books', 1)],
      'birthday':        [q('sober', 'Откажись от алкоголя или уйди с праздника', 'sober', 1, { points: 50, brain: 2 }), q('litter', 'Выброси 3 предмета мусора', 'litter', 3), q('read', 'Прочитай статью про мозг и алкоголь', 'theoryRead', 1, { points: 40, education: 3 })],
      'visit-friend':    [q('talk', 'Поговори с двумя людьми', 'talk', 2, { points: 30, karma: 1 }), q('read', 'Прочитай статью про тревогу и стресс', 'theoryRead', 1, { points: 40, education: 3 }), q('sober', 'Не «для храбрости»: откажись от алкоголя', 'sober', 1, { points: 40, brain: 2 })],
      'walk-together':   [q('peace', 'Пройди путь без драк', 'peace', 1, { points: 50, focus: 2, karma: 1 }), q('sober', 'Сохрани ясность: откажись от провокации', 'sober', 1, { points: 40, karma: 1 }), q('read', 'Прочитай статью «Права и ответственность»', 'theoryRead', 1, { points: 40, education: 3 })],
      'library':         [q('visit', 'Зайди в библиотеку', 'visits', 1), q('read', 'Прочитай две статьи', 'theoryRead', 2, { points: 50, education: 4 }), q('books', 'Найди две книги на улице', 'books', 2)],
      'sport-section':   [q('pull', 'Сделай 4 подтягивания', 'pull', 4, { points: 40, focus: 2 }), q('push', 'Сделай 5 отжиманий', 'push', 5, { points: 40, focus: 2 }), q('litter', 'Выброси 5 предметов мусора', 'litter', 5, { points: 30, karma: 1 })],
      'graduation':      [q('sober', 'Выбери безалкогольный вариант', 'sober', 1, { points: 50, brain: 2 }), q('quiz', 'Сдай один тест по теории', 'theoryPass', 1, { points: 50, education: 4 }), q('talk', 'Поговори с кем-то из знакомых', 'talk', 1)],
      'applicant':       [q('mg', 'Сыграй в 2 мини-игры клуба', 'mg', 2, { points: 50, education: 3, brain: 1 }), q('read', 'Прочитай статью «Как учиться»', 'theoryRead', 1, { points: 40, education: 3 }), q('litter', 'Выброси 4 предмета мусора', 'litter', 4)],
      'beach-day':       [q('sober', 'Откажись от алкоголя у воды', 'sober', 1, { points: 50, brain: 2 }), q('litter', 'Убери пляж: 6 предметов мусора', 'litter', 6, { points: 50, karma: 2 }), q('read', 'Прочитай про безопасность на воде', 'theoryRead', 1, { points: 40, education: 3 })],
      'exam':            [q('mg', 'Разомни мозг: 3 партии в клубе', 'mg', 3, { points: 50, education: 3, brain: 1 }), q('quiz', 'Сдай тест по теории', 'theoryPass', 1, { points: 50, education: 4 }), q('pull', 'Сделай 3 подтягивания', 'pull', 3, { points: 30, focus: 2 })],
      'student':         [q('peace', 'Дойди до цели без столкновений', 'peace', 1, { points: 40, focus: 2 }), q('books', 'Найди две книги', 'books', 2), q('read', 'Прочитай статью про нейропластичность', 'theoryRead', 1, { points: 40, education: 3 })],
      'first-job':       [q('talk', 'Познакомься с двумя людьми', 'talk', 2, { points: 30, karma: 1 }), q('push', 'Сделай 8 отжиманий', 'push', 8, { points: 40, focus: 2 }), q('read', 'Прочитай про права работника', 'theoryRead', 1, { points: 40, education: 3 })],
      'home-after-work': [q('sober', 'Вернись домой без алкоголя', 'sober', 1, { points: 50, brain: 3 }), q('litter', 'Выброси 5 предметов мусора', 'litter', 5, { points: 30, karma: 1 }), q('read', 'Прочитай статью про восстановление', 'theoryRead', 1, { points: 40, education: 3 })],
      'new-profession':  [q('read', 'Прочитай статью про профессии', 'theoryRead', 1, { points: 40, education: 3 }), q('mg', 'Сыграй в 2 мини-игры', 'mg', 2, { points: 40, education: 2, brain: 1 }), q('quiz', 'Сдай тест по теории', 'theoryPass', 1, { points: 50, education: 4 })],
      'future':          [q('litter', 'Приведи двор в порядок: 6 предметов мусора', 'litter', 6, { points: 50, karma: 2 }), q('quiz', 'Сдай тест по теории', 'theoryPass', 1, { points: 50, education: 4 }), q('talk', 'Поговори с тремя людьми', 'talk', 3, { points: 50, karma: 2 })]
    },
    achievements: [
      { id: 'first_step', icon: '👣', title: 'Первый шаг', text: 'Заверши первую главу.', check: function (s) { return s.chapters >= 1; } },
      { id: 'clean_hands', icon: '🧤', title: 'Чистые руки', text: 'Выброси в урны 10 предметов мусора.', check: function (s) { return s.litter >= 10; } },
      { id: 'city_cleaner', icon: '🧹', title: 'Санитар города', text: 'Выброси в урны 50 предметов мусора.', check: function (s) { return s.litter >= 50; } },
      { id: 'karma_plus', icon: '🌿', title: 'Хорошая карма', text: 'Набери карму 10.', check: function (s) { return s.karma >= 10; } },
      { id: 'first_rep', icon: '💪', title: 'Первое повторение', text: 'Сделай первое упражнение.', check: function (s) { return s.training >= 1; } },
      { id: 'iron', icon: '🏋️', title: 'Сталь', text: 'Сделай 50 повторений.', check: function (s) { return s.training >= 50; } },
      { id: 'rhythm', icon: '🥁', title: 'В ритме', text: 'Сделай 5 повторений подряд в ритме.', check: function (s) { return s.streak >= 5; } },
      { id: 'gamer', icon: '🎮', title: 'Игрок клуба', text: 'Сыграй в любую мини-игру клуба.', check: function (s) { return s.mgPlays >= 1; } },
      { id: 'three_stars', icon: '🌟', title: 'Звёздный час', text: 'Получи 3 звезды в любой мини-игре.', check: function (s) { return s.maxStars >= 3; } },
      { id: 'collector', icon: '⭐', title: 'Коллекционер', text: 'Набери 20 звёзд в мини-играх.', check: function (s) { return s.stars >= 20; } },
      { id: 'chess', icon: '♟️', title: 'Шахматист', text: 'Выиграй партию в шахматы.', check: function (s) { return s.rec.chess >= 1; } },
      { id: 'sudoku', icon: '🔟', title: 'Судокист', text: 'Реши судоку.', check: function (s) { return s.rec.sudoku >= 1; } },
      { id: 'reader', icon: '📖', title: 'Читатель', text: 'Прочитай 5 статей теории.', check: function (s) { return s.theoryRead >= 5; } },
      { id: 'scholar', icon: '🎓', title: 'Знаток', text: 'Сдай 8 тестов по теории.', check: function (s) { return s.theoryPass >= 8; } },
      { id: 'encyclopedist', icon: '📚', title: 'Энциклопедист', text: 'Сдай все тесты по теории.', check: function (s) { return s.theoryPass >= s.theoryTotal && s.theoryTotal > 0; } },
      { id: 'clear_head', icon: '☀️', title: 'Ясная голова', text: 'Пройди 8 глав и ни разу не выпить.', check: function (s) { return s.chapters >= 8 && s.exposures === 0; } },
      { id: 'brain_guard', icon: '🛡️', title: 'Страж мозга', text: 'Сохрани здоровье мозга от 95 после пяти глав.', check: function (s) { return s.chapters >= 5 && s.brain >= 95; } },
      { id: 'peacemaker', icon: '🕊️', title: 'Миротворец', text: 'Пройди 5 глав без единого конфликта.', check: function (s) { return s.chapters >= 5 && s.conflicts === 0; } },
      { id: 'questor', icon: '🗒️', title: 'Исполнитель', text: 'Выполни 10 заданий глав.', check: function (s) { return s.quests >= 10; } },
      { id: 'side_master', icon: '🏆', title: 'Мастер заданий', text: 'Выполни 30 заданий глав.', check: function (s) { return s.quests >= 30; } },
      { id: 'traveller', icon: '🧳', title: 'Путешественник', text: 'Соверши первую поездку.', check: function (s) { return s.trips >= 1; } },
      { id: 'vietnam', icon: '🌴', title: 'Вьетнам!', text: 'Доберись до Ханоя.', check: function (s) { return s.hanoi; } },
      { id: 'recovered', icon: '🌱', title: 'Возвращение', text: 'После алкогольного эпизода восстанови здоровье мозга до 80.', check: function (s) { return s.exposures >= 1 && s.brain >= 80 && s.chapters >= 8; } },
      { id: 'graduate', icon: '🎒', title: 'Выпускник', text: 'Заверши главу «Выпускной».', check: function (s) { return s.done[8]; } },
      { id: 'future', icon: '🌅', title: 'Будущее', text: 'Заверши последнюю главу.', check: function (s) { return s.done[16]; } },
      { id: 'allrounder', icon: '🧩', title: 'Универсал', text: 'Подними все навыки минимум до 25.', check: function (s) { return s.skillMin >= 25; } },
      { id: 'critic', icon: '🕵️', title: 'Критик', text: 'Критическое мышление — 50 и выше.', check: function (s) { return s.skills.critical >= 50; } },
      { id: 'lightning', icon: '⚡', title: 'Молниеносный', text: 'Реакция — 50 и выше.', check: function (s) { return s.skills.reaction >= 50; } }
    ]
  };
})();

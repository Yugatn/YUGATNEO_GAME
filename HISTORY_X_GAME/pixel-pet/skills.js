/* =========================================================
   ГИБКИЕ НАВЫКИ + ИГРЫ + ВИРТУАЛЬНЫЙ ДРУГ
   window.Skills  — навыки и мини-игры (загадки и др.)
   window.Friend  — знакомства, чат, звонок
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;

  /* ================= НАВЫКИ ================= */
  const SKILLS = [
    { id: 'logic',      name: 'Логика',        icon: '🧠', color: '#6bc7ff' },
    { id: 'memory', minPeriod: 'school',     name: 'Память',        icon: '💡', color: '#ffd166' },
    { id: 'comm',       name: 'Общение',       icon: '🗣', color: '#7ce38b' },
    { id: 'empathy',    name: 'Эмпатия',       icon: '🤝', color: '#ff9ecd' },
    { id: 'creativity', name: 'Креативность',  icon: '🎨', color: '#c9a0ff' },
    { id: 'focus',      name: 'Саморегуляция', icon: '🧘', color: '#7ce3d8' },
  ];

  const LEVEL_STEP = 20; // 20 очков = 1 уровень навыка
  const skillLevel = v => Math.floor((v || 0) / LEVEL_STEP) + 1;

  function ensureSkills(pet) {
    if (!pet.skills) pet.skills = {};
    SKILLS.forEach(s => { if (typeof pet.skills[s.id] !== 'number') pet.skills[s.id] = 0; });
    return pet.skills;
  }

  function addSkill(pet, id, amount) {
    ensureSkills(pet);
    // путь развития и дисциплина ускоряют профильные навыки
    if (window.Strategy) amount = amount * Strategy.skillMult(pet, id);
    const before = skillLevel(pet.skills[id]);
    // навык не может уйти ниже нуля, даже при штрафах
    pet.skills[id] = Math.max(0, Math.min(100, (pet.skills[id] || 0) + amount));
    pet.skills[id] = Math.round(pet.skills[id] * 10) / 10;
    const after = skillLevel(pet.skills[id]);
    if (after > before) {
      const s = SKILLS.find(x => x.id === id);
      H().toast(`Навык «${s.name}» вырос до уровня ${after}!`);
      H().logSay(`Навык «${s.name}» — уровень ${after}.`);
      H().melody([880, 1046, 1318]);
    }
    return pet.skills[id];
  }

  /* ================= ИГРОВОЙ БАНК ================= */
  const RIDDLES = [
    { q: 'Что можно сломать, не прикасаясь?', a: ['Тишину', 'Обещание', 'Стекло'], ok: 0, hint: 'Её легко нарушить словом' },
    { q: 'Чем больше берёшь — тем больше становится. Что это?', a: ['Яма', 'Слова', 'Знания'], ok: 2, hint: 'Это то, что растёт от учёбы' },
    { q: 'Всегда идёт, а с места не сходит.', a: ['Время', 'Дождь', 'Поезд'], ok: 0, hint: 'Его не остановить' },
    { q: 'Не имеет рук, а рисует узоры на стекле.', a: ['Художник', 'Мороз', 'Ветер'], ok: 1, hint: 'Бывает зимой' },
    { q: 'Что тяжелее: килограмм ваты или килограмм железа?', a: ['Вата', 'Железо', 'Одинаково'], ok: 2, hint: 'Вес — это масса' },
    { q: 'Его можно услышать, но нельзя увидеть.', a: ['Эхо', 'Тень', 'Запах'], ok: 0, hint: 'Отвечает в горах' },
    { q: 'У чего есть зубы, но нет рта?', a: ['У пилы', 'У расчёски', 'У вилки'], ok: 1, hint: 'Ею расчёсывают волосы' },
    { q: 'Что становится больше, если его перевернуть?', a: ['Число 6', 'Число 9', 'Слово «он»'], ok: 0, hint: 'Посмотрите на цифру вверх ногами' },
    { q: 'Он есть у каждого, но его не купить за деньги.', a: ['Характер', 'Телефон', 'Билет'], ok: 0, hint: 'Формируется поступками' },
    { q: 'Что нужно сделать с задачей, чтобы её решить?', a: ['Отложить', 'Понять', 'Забыть'], ok: 1, hint: 'Сначала разберитесь в условии' },
    { q: 'Чем больше отдаёшь, тем больше остаётся. Что это?', a: ['Доброта', 'Деньги', 'Еда'], ok: 0, hint: 'Это качество человека' },
    { q: 'Ночью тише, чем днём, потому что...', a: ['Птицы спят', 'Город спит', 'Оба варианта'], ok: 2, hint: 'Подумайте шире' },
    { q: 'У трёх братьев по одной сестре. Сколько всего детей?', a: ['3', '4', '6'], ok: 1, hint: 'Сестра одна на всех' },
    { q: 'Что невозможно положить в кастрюлю, хотя оно туда поместится?', a: ['Свет', 'Ложку', 'Воду'], ok: 0, hint: 'Его не поймать руками' },
    { q: 'Сколько месяцев в году имеют 28 дней?', a: ['Один', 'Все', 'Два'], ok: 1, hint: 'В каждом есть хотя бы 28' },
  ];

  const ODD = [
    { items: ['яблоко', 'груша', 'морковь', 'слива'], ok: 2, why: 'морковь — овощ, остальное фрукты' },
    { items: ['квадрат', 'круг', 'треугольник', 'куб'], ok: 3, why: 'куб — объёмное тело' },
    { items: ['скрипка', 'гитара', 'барабан', 'виолончель'], ok: 2, why: 'барабан — ударный, остальные струнные' },
    { items: ['Москва', 'Париж', 'Волга', 'Берлин'], ok: 2, why: 'Волга — река, остальные города' },
    { items: ['бежать', 'прыгать', 'думать', 'плавать'], ok: 2, why: 'думать — действие ума, не тела' },
    { items: ['злость', 'радость', 'грусть', 'стол'], ok: 3, why: 'стол — предмет, остальное эмоции' },
    { items: ['дождь', 'снег', 'град', 'ветер'], ok: 3, why: 'ветер не падает с неба' },
    { items: ['сутки', 'час', 'минута', 'километр'], ok: 3, why: 'километр — длина, не время' },
    { items: ['градусник', 'линейка', 'весы', 'термометр'], ok: 3, why: 'термометр = градусник, дубль' },
    { items: ['Иван', 'Пётр', 'Мария', 'Сидоров'], ok: 3, why: 'Сидоров — фамилия' },
  ];

  const SEQS = [
    { q: '2, 4, 8, 16, ?', a: ['20', '24', '32'], ok: 2, why: 'каждое число ×2' },
    { q: '1, 3, 5, 7, ?', a: ['8', '9', '10'], ok: 1, why: 'нечётные числа' },
    { q: '3, 6, 12, 24, ?', a: ['48', '36', '30'], ok: 0, why: 'каждое ×2' },
    { q: '1, 4, 9, 16, ?', a: ['20', '25', '36'], ok: 1, why: 'квадраты чисел: 5² = 25' },
    { q: '20, 17, 14, 11, ?', a: ['8', '9', '10'], ok: 0, why: 'минус 3' },
    { q: '1, 1, 2, 3, 5, ?', a: ['7', '8', '10'], ok: 1, why: 'числа Фибоначчи: 3+5' },
    { q: 'А, В, Д, Ё, ?', a: ['И', 'З', 'Й'], ok: 0, why: 'через две буквы алфавита' },
    { q: '100, 50, 25, ?', a: ['12', '12,5', '10'], ok: 1, why: 'делим на 2' },
    { q: '2, 3, 5, 7, 11, ?', a: ['12', '13', '15'], ok: 1, why: 'следующее простое число' },
    { q: '1, 8, 27, 64, ?', a: ['125', '100', '81'], ok: 0, why: 'кубы чисел: 5³ = 125' },
    { q: 'Б, Г, Е, З, ?', a: ['Й', 'И', 'К'], ok: 0, why: 'через одну букву' },
    { q: '5, 10, 9, 18, 17, ?', a: ['34', '26', '16'], ok: 0, why: '+5, −1, ×2 … продолжаем ×2' },
  ];

  const WORDS = [
    { word: 'ЛОГИКА', hint: 'умение рассуждать' },
    { word: 'ДРУЖБА', hint: 'то, что связывает людей' },
    { word: 'ШКОЛА', hint: 'там учатся' },
    { word: 'ЗАГАДКА', hint: 'её разгадывают' },
    { word: 'ПАМЯТЬ', hint: 'хранит события' },
    { word: 'ЭМПАТИЯ', hint: 'умение чувствовать другого' },
    { word: 'КОМАНДА', hint: 'группа, которая действует вместе' },
    { word: 'ТЕХНИКУМ', hint: 'учебное заведение после школы' },
    { word: 'КАРЬЕРА', hint: 'рост в профессии' },
    { word: 'ОБЩЕНИЕ', hint: 'обмен словами и смыслами' },
    { word: 'ВНИМАНИЕ', hint: 'способность замечать' },
    { word: 'ТВОРЧЕСТВО', hint: 'создание нового' },
  ];

  const EMOTIONS = [
    { s: 'Друг не ответил на три сообщения.', a: ['Обида', 'Восторг', 'Скука'], ok: 0 },
    { s: 'Ты провалил экзамен, но понял, где ошибся.', a: ['Досада и надежда', 'Только паника', 'Равнодушие'], ok: 0 },
    { s: 'Тебя похвалили при всех.', a: ['Гордость', 'Стыд', 'Страх'], ok: 0 },
    { s: 'Друг рассказывает о своей проблеме.', a: ['Сочувствие', 'Смех', 'Гнев'], ok: 0 },
    { s: 'Тебя перебили в середине фразы.', a: ['Раздражение', 'Восторг', 'Покой'], ok: 0 },
    { s: 'Ты помог, и человек улыбнулся.', a: ['Тепло', 'Зависть', 'Страх'], ok: 0 },
    { s: 'Друг получил то, о чём ты мечтал.', a: ['Смешанные чувства', 'Только злость', 'Ничего'], ok: 0 },
    { s: 'Тебя не позвали на встречу.', a: ['Грусть', 'Восторг', 'Облегчение'], ok: 0 },
    { s: 'Ты не успел, но извинился и всё объяснил.', a: ['Облегчение', 'Паника', 'Стыд навсегда'], ok: 0 },
    { s: 'Друг боится выступать.', a: ['Поддержка', 'Насмешка', 'Игнор'], ok: 0 },
  ];

  const DIALOGS = [
    {
      s: 'Друг пишет: «Я провалил собеседование…»',
      a: [
        { t: 'Да ладно, ерунда, забей', ok: 1, why: 'обеспечивает, но обесценивает чувства' },
        { t: 'Сочувствую. Что именно спросили?', ok: 3, why: 'эмпатия + интерес к деталям' },
        { t: 'Я же говорил, готовиться надо', ok: 0, why: 'упрёк вместо поддержки' },
      ],
      skills: { empathy: 4, comm: 3 },
    },
    {
      s: 'Друг зовёт гулять, а у тебя дедлайн.',
      a: [
        { t: 'Не могу сегодня, давай в субботу?', ok: 3, why: 'честный отказ + альтернатива' },
        { t: 'Молча не отвечать', ok: 0, why: 'игнор разрушает доверие' },
        { t: 'Ладно, всё равно всё сдать не успею', ok: 1, why: 'себе в ущерб' },
      ],
      skills: { comm: 4, focus: 4 },
    },
    {
      s: 'Друг рассказывает длинную историю, тебе скучно.',
      a: [
        { t: 'Перебить и сменить тему', ok: 0, why: 'перебивать — терять контакт' },
        { t: 'Дослушать и задать вопрос по сути', ok: 3, why: 'внимание + уважение' },
        { t: 'Смотреть в телефон', ok: 0, why: 'показывает незаинтересованность' },
      ],
      skills: { empathy: 3, focus: 4 },
    },
    {
      s: 'Тебе сделали замечание при других.',
      a: [
        { t: 'Спокойно уточнить и обсудить наедине', ok: 3, why: 'саморегуляция + конструктив' },
        { t: 'Ответить грубостью', ok: 0, why: 'эскалация конфликта' },
        { t: 'Промолчать и обидеться надолго', ok: 1, why: 'чувство осталось непроговорённым' },
      ],
      skills: { focus: 4, comm: 3 },
    },
    {
      s: 'Друг просит денег в долг, ты не уверен.',
      a: [
        { t: 'Дать всё, что просит, без вопросов', ok: 1, why: 'щедро, но без границ' },
        { t: 'Сказать прямо, сколько можешь дать', ok: 3, why: 'честность + границы' },
        { t: 'Соврать, что денег нет', ok: 0, why: 'ложь разрушает доверие' },
      ],
      skills: { comm: 4, empathy: 3 },
    },
    {
      s: 'Ты не понял задание, но стесняешься спросить.',
      a: [
        { t: 'Спросить и уточнить примером', ok: 3, why: 'вопрос — это сила, а не слабость' },
        { t: 'Сделать наугад', ok: 1, why: 'риск переделывать' },
        { t: 'Списать у соседа', ok: 0, why: 'навык не формируется' },
      ],
      skills: { comm: 3, focus: 4 },
    },
  ];

  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const scramble = w => {
    let s = shuffle(w.split('')).join('');
    return s === w ? scramble(w) : s;
  };

  /* ================= ДВИЖОК ИГР ================= */
  // minPeriod — с какого периода жизни игра доступна
  const GAMES = [
    { id: 'riddle', minPeriod: 'infancy',  name: 'Загадки',        icon: '🧩', desc: 'Классические загадки на сообразительность', skills: ['logic', 'creativity'], rounds: 5, cost: 4, coins: 8 },
    { id: 'odd', minPeriod: 'early',     name: 'Что лишнее',     icon: '🔍', desc: 'Найдите предмет, который не подходит', skills: ['logic', 'memory'], rounds: 5, cost: 3, coins: 7 },
    { id: 'seq', minPeriod: 'school',     name: 'Последовательности', icon: '🔢', desc: 'Продолжите ряд чисел и букв', skills: ['logic', 'focus'], rounds: 5, cost: 4, coins: 9 },
    { id: 'word', minPeriod: 'early',    name: 'Собери слово',   icon: '🔤', desc: 'Из перемешанных букв выберите верное слово', skills: ['creativity', 'memory'], rounds: 4, cost: 3, coins: 7 },
    { id: 'memory',  name: 'Повтори узор',   icon: '🎛', desc: 'Запомните и повторите мигающую последовательность', skills: ['memory', 'focus'], rounds: 4, cost: 5, coins: 10 },
    { id: 'emotion', minPeriod: 'early', name: 'Угадай эмоцию',  icon: '😊', desc: 'Что чувствует человек в этой ситуации', skills: ['empathy', 'comm'], rounds: 5, cost: 3, coins: 8 },
    { id: 'dialog', minPeriod: 'school',  name: 'Разговор',       icon: '💬', desc: 'Выберите лучший ответ другу', skills: ['comm', 'empathy', 'focus'], rounds: 4, cost: 3, coins: 10 },
    { id: 'ttt', minPeriod: 'infancy', name: 'Крестики-нолики', icon: '❎', desc: 'Классика 3×3: победи компьютер или друга', skills: ['logic', 'focus'], rounds: 1, cost: 2, coins: 6, module: 'tic-tac-toe' },
    { id: 'color-balls', minPeriod: 'early', name: 'Цветные шарики', icon: '🟣', desc: 'Lines: собери линию из 5 шаров по свободному пути', skills: ['logic', 'creativity'], rounds: 1, cost: 3, coins: 8, module: 'color-balls' },
    { id: 'chess', minPeriod: 'school',   name: 'Шахматы',        icon: '♟', desc: 'Полные шахматы: против компьютера, вдвоём и задачи', skills: ['logic', 'focus'], rounds: 5, cost: 5, coins: 14, module: 'chess' },
    { id: 'checkers', minPeriod: 'school',name: 'Шашки',          icon: '⚫', desc: 'Русские шашки: против компьютера и вдвоём', skills: ['logic', 'memory'], rounds: 5, cost: 4, coins: 12, module: 'checkers' },
    { id: 'sudoku', minPeriod: 'school',  name: 'Судоку',         icon: '🔢', desc: 'Какое число встанет в клетку', skills: ['logic', 'focus'], rounds: 4, cost: 5, coins: 13 },
    { id: 'strategy', minPeriod: 'teen',name: 'Стратегия',      icon: '🏛', desc: 'Планирование и приоритеты', skills: ['logic', 'focus', 'creativity'], rounds: 4, cost: 4, coins: 12 },
    { id: 'work', minPeriod: 'youth',    name: 'Рабочий день',   icon: '💼', desc: 'Вопросы по профессии', skills: ['logic', 'comm', 'focus'], rounds: 5, cost: 5, coins: 16 },
  ];

  /* ---------- БАНКИ ЗАДАНИЙ ДЛЯ НОВЫХ ИГР ---------- */
  const CHESS = [
    { q: 'В позиции 1.e4 e5 — какой ход развивает фигуру?', a: ['2.Nf3', '2.h4', '2.a4'], ok: 0, why: 'конь развивается к центру' },
    { q: 'Сколько клеток у шахматной доски?', a: ['32', '64', '100'], ok: 1, why: '8×8 = 64' },
    { q: 'Какая фигура может перепрыгивать через другие?', a: ['Слон', 'Конь', 'Ладья'], ok: 1, why: 'ход коня буквой Г' },
    { q: 'Что такое рокировка?', a: ['Ход короля и ладьи', 'Ход пешки', 'Обмен ферзями'], ok: 0, why: 'король уходит под укрытие' },
    { q: 'Какой ход берёт центр?', a: ['e4', 'h3', 'a3'], ok: 0, why: 'контроль центра' },
    { q: 'Что означает «вилка» коня?', a: ['Конь берёт две фигуры', 'Пешка вперёд', 'Мат'], ok: 0, why: 'двойное нападение' },
  ];

  const CHECKERS = [
    { q: 'Сколько шашек у каждого игрока?', a: ['8', '12', '16'], ok: 1, why: '12 на 64 клетках' },
    { q: 'В каком направлении бьёт простая шашка?', a: ['Только вперёд', 'В любую сторону', 'Только назад'], ok: 0, why: 'дамка бьёт во все стороны' },
    { q: 'Что нужно для превращения в дамку?', a: ['Дойти до последней линии', 'Взять 3 шашки', 'Занять центр'], ok: 0, why: 'шашка становится дамкой' },
    { q: 'Можно ли бить назад простой шашкой?', a: ['Нет', 'Да', 'Только дамкой нет'], ok: 0, why: 'только вперёд' },
    { q: 'Главная цель в шашках?', a: ['Съесть все шашки или запереть', 'Занять центр', 'Стоять на месте'], ok: 0, why: 'победа также при блокаде' },
  ];

  const SUDOKU = [
    { q: 'В строке 1 2 3 . 5 6 7 8 9 — какое число пропущено?', a: ['4', '2', '9'], ok: 0, why: 'цифры 1–9 без повторов' },
    { q: 'Сколько клеток в судоку 9×9?', a: ['64', '81', '72'], ok: 1, why: '9×9 = 81' },
    { q: 'Сколько чисел в каждом блоке 3×3?', a: ['9', '6', '12'], ok: 0, why: 'по одному разу от 1 до 9' },
    { q: 'В столбце 1,2,3,4,5,6,7,8,. — что в последней клетке?', a: ['9', '1', '8'], ok: 0, why: 'сумма 1–9 = 45' },
    { q: 'Можно ли повторять число в строке?', a: ['Нет', 'Да', 'Только в центре'], ok: 0, why: 'каждое число ровно один раз' },
  ];

  const STRATEGY = [
    { q: 'Три дела: срочное, важное, приятное. С чего начать?', a: ['Важное', 'Приятное', 'Срочное всегда'], ok: 0, why: 'важное — редко срочно, но даёт результат' },
    { q: 'Что делать, если дел больше, чем времени?', a: ['Расставить приоритеты', 'Делать всё сразу', 'Отложить всё'], ok: 0, why: 'приоритеты экономят силы' },
    { q: 'Почему отдых — часть плана?', a: ['Силы восстанавливаются', 'Так принято', 'Не нужен'], ok: 0, why: 'без отдыха страдает качество' },
    { q: 'Лучший способ не забыть дело?', a: ['Записать', 'Держать в голове', 'Надеяться'], ok: 0, why: 'внешняя память надёжнее' },
    { q: 'Что значит «разбить задачу на шаги»?', a: ['Дробить на маленькие части', 'Бросить', 'Ускорить'], ok: 0, why: 'маленькие шаги легче начать' },
  ];

  // вопросы по профессиям
  const WORK = {
    tech: [
      { q: 'Что делает компилятор?', a: ['Переводит код в машинный', 'Пишет код', 'Ищет баги'], ok: 0 },
      { q: 'Что такое баг?', a: ['Ошибка в программе', 'Тип данных', 'Фича'], ok: 0 },
      { q: 'Что делает тест?', a: ['Проверяет поведение кода', 'Ускоряет код', 'Удаляет код'], ok: 0 },
      { q: 'Зачем нужен git?', a: ['Хранить историю изменений', 'Рисовать', 'Играть'], ok: 0 },
      { q: 'Что такое API?', a: ['Способ общения программ', 'Тип базы', 'Язык'], ok: 0 },
    ],
    social: [
      { q: 'Что важнее в разговоре с клиентом?', a: ['Услышать проблему', 'Сразу спорить', 'Молчать'], ok: 0 },
      { q: 'Как вести переговоры?', a: ['Искать общее решение', 'Идти на конфликт', 'Уходить'], ok: 0 },
      { q: 'Что такое активное слушание?', a: ['Уточнять и переспрашивать', 'Кивать и отвлекаться', 'Писать'], ok: 0 },
      { q: 'Зачем надо задавать вопросы?', a: ['Понять другого', 'Ускорить', 'Замолчать'], ok: 0 },
      { q: 'Что делать при жалобе?', a: ['Спокойно разобрать', 'Игнорировать', 'Спорить'], ok: 0 },
    ],
    maker: [
      { q: 'С чего начинается проект?', a: ['Идея и эскиз', 'Сразу финал', 'Публикация'], ok: 0 },
      { q: 'Зачем нужна палитра?', a: ['Единый стиль', 'Скорость', 'Размер'], ok: 0 },
      { q: 'Что такое прототип?', a: ['Первая версия для проверки', 'Готовый продукт', 'Отчёт'], ok: 0 },
      { q: 'Как улучшить рисунок?', a: ['Смотреть и править', 'Не менять', 'Копировать'], ok: 0 },
      { q: 'Что важнее: идея или подача?', a: ['Обе работают вместе', 'Только идея', 'Только подача'], ok: 0 },
    ],
    health: [
      { q: 'Сколько воды полезно пить в день?', a: ['1–2 литра', '200 мл', '5 литров'], ok: 0 },
      { q: 'Что снижает стресс?', a: ['Дыхание и прогулка', 'Кофеин', 'Крик'], ok: 0 },
      { q: 'Зачем нужен режим сна?', a: ['Для восстановления', 'Для красоты', 'Не нужен'], ok: 0 },
      { q: 'Что разрушают сигареты?', a: ['ДНК и лёгкие', 'Только голос', 'Ничего'], ok: 0 },
    ],
  };

  let session = null;
  let memoryTimers = [];

  function clearTimers() {
    memoryTimers.forEach(t => clearTimeout(t));
    memoryTimers = [];
  }

  /* ---------- UI оверлея ---------- */
  function overlay() {
    let ov = document.getElementById('skillOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'skillOverlay';
    ov.className = 'overlay skill';
    ov.innerHTML = `
      <div class="skill-box">
        <div class="sk-top">
          <div class="sk-title" id="skTitle">Игра</div>
          <div class="sk-score" id="skScore"></div>
        </div>
        <div class="sk-progress"><b id="skProgress"></b></div>
        <div class="sk-body" id="skBody"></div>
        <div class="sk-foot">
          <button class="btn" id="skQuit">Выйти</button>
        </div>
      </div>`;
    document.getElementById('app').appendChild(ov);
    return ov;
  }

  function openOverlay(title) {
    const ov = overlay();
    ov.classList.add('on');
    document.getElementById('skTitle').textContent = title;
    document.getElementById('skScore').textContent = '';
    document.getElementById('skProgress').style.width = '0%';
    document.getElementById('skBody').innerHTML = '';
    document.getElementById('skQuit').onclick = () => finishGame(true);
    return ov;
  }

  function closeOverlay() {
    const ov = document.getElementById('skillOverlay');
    if (ov) ov.classList.remove('on');
    clearTimers();
  }

  /* ---------- запуск игры ---------- */
  function startGame(gameId) {
    const game = GAMES.find(g => g.id === gameId);
    const pet = H().getPet();
    if (!game || !pet) return;
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    if (pet.stats.energy < game.cost + 5) { H().toast('Мало энергии — пусть питомец отдохнёт 🌙'); return; }
    if (window.Growth && !Growth.gameAllowed(game.id, pet)) {
      const per = Growth.periodOf(pet);
      H().toast(`«${game.name}» откроется позже (сейчас ${per.icon} ${per.name})`);
      return;
    }

    // Модульные игры (Модульная система) — запуск в изолированном iframe
    if (game.module) {
      if (window.PixelModules && PixelModules.open(game.module, { defaultDifficulty: 3 })) {
        H().addStat('energy', -game.cost);
        H().save();
        H().renderAll();
      } else {
        H().toast('Модуль игры не загрузился 😔');
      }
      return;
    }

    session = { game, round: 0, total: game.rounds, correct: 0, skills: {}, wrong: 0, memorySeq: [], memoryStep: 0, memoryInput: 0 };
    openOverlay(game.icon + ' ' + game.name);
    nextRound();
  }

  // простой раунд: вопрос + варианты + пояснение
  function roundSimple(bank, icon) {
    const t = bank[(session.round - 1) % bank.length];
    session.current = t;
    const body = document.getElementById('skBody');
    body.innerHTML = `
      <div class="sk-q">${icon} ${t.q}</div>
      <div class="sk-opts">${t.a.map((a, i) => `<button class="sk-opt" data-i="${i}">${a}</button>`).join('')}</div>
      <div class="sk-why" id="skWhy"></div>`;
    body.querySelectorAll('.sk-opt').forEach(b => {
      b.onclick = () => {
        const i = Number(b.dataset.i);
        const ok = i === t.ok;
        if (ok) session.correct++;
        body.querySelectorAll('.sk-opt').forEach(x => {
          x.disabled = true;
          if (Number(x.dataset.i) === t.ok) x.classList.add('right');
          else if (x === b) x.classList.add('wrong');
        });
        const why = document.getElementById('skWhy');
        if (why) why.textContent = t.why || '';
        H().beep(ok ? 880 : 220, ok ? .06 : .12, ok ? 'square' : 'sawtooth');
        setTimeout(() => nextRound(), 900);
      };
    });
  }

  // раунд по профессии
  function roundWork() {
    const pet = H().getPet();
    const path = (pet.strategy && pet.strategy.path) || 'tech';
    const bank = WORK[path] || WORK.tech;
    roundSimple(bank, '💼');
  }

  function nextRound() {
    if (!session) return;
    if (session.round >= session.total) return finishGame(false);
    session.round++;
    updateProgress();

    const { game } = session;
    if (game.id === 'chess') return roundSimple(CHESS, '♟');
    if (game.id === 'checkers') return roundSimple(CHECKERS, '⚫');
    if (game.id === 'sudoku') return roundSimple(SUDOKU, '🔢');
    if (game.id === 'strategy') return roundSimple(STRATEGY, '🏛');
    if (game.id === 'work') return roundWork();
    if (game.id === 'riddle') roundRiddle();
    else if (game.id === 'odd') roundOdd();
    else if (game.id === 'seq') roundSeq();
    else if (game.id === 'word') roundWord();
    else if (game.id === 'memory') roundMemory();
    else if (game.id === 'emotion') roundEmotion();
    else if (game.id === 'dialog') roundDialog();
  }

  function updateProgress() {
    if (!session) return;
    const p = (session.round - 1) / session.total * 100;
    const el = document.getElementById('skProgress');
    if (el) el.style.width = Math.max(3, p) + '%';
    const sc = document.getElementById('skScore');
    if (sc) sc.textContent = `${session.round}/${session.total} · ✓ ${session.correct}`;
  }

  function showQuestion(text, options, correctIndex, onAnswer, extraClass) {
    const body = document.getElementById('skBody');
    body.innerHTML = '';
    const q = document.createElement('div');
    q.className = 'sk-q';
    q.textContent = text;
    body.appendChild(q);

    const wrap = document.createElement('div');
    wrap.className = 'sk-opts' + (extraClass ? ' ' + extraClass : '');
    options.forEach((opt, i) => {
      const b = document.createElement('button');
      b.className = 'sk-opt';
      b.textContent = opt;
      b.onclick = () => {
        if (wrap.dataset.done) return;
        wrap.dataset.done = '1';
        const ok = i === correctIndex;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) wrap.children[correctIndex].classList.add('good');
        H().beep(ok ? 880 : 240, .09);
        if (ok) session.correct++; else session.wrong++;
        const note = document.createElement('div');
        note.className = 'sk-note ' + (ok ? 'good' : 'bad');
        note.textContent = ok ? 'Верно!' : 'Не совсем.';
        body.appendChild(note);
        setTimeout(() => onAnswer(ok), 700);
      };
      wrap.appendChild(b);
    });
    body.appendChild(wrap);
  }

  /* ---------- раунды ---------- */
  function roundRiddle() {
    const r = pick(RIDDLES);
    const opts = shuffle(r.a.map((t, i) => ({ t, i })));
    const correct = opts.findIndex(o => o.i === r.ok);
    showQuestion(r.q, opts.map(o => o.t), correct, ok => {
      if (ok) addSkill(H().getPet(), 'logic', 3);
      else addSkill(H().getPet(), 'creativity', 1);
      nextRound();
    });
  }

  function roundOdd() {
    const r = pick(ODD);
    const opts = shuffle(r.items.map((t, i) => ({ t, i })));
    const correct = opts.findIndex(o => o.i === r.ok);
    showQuestion('Что здесь лишнее?', opts.map(o => o.t), correct, ok => {
      if (ok) { addSkill(H().getPet(), 'logic', 2); addSkill(H().getPet(), 'memory', 1); }
      nextRound();
    });
  }

  function roundSeq() {
    const r = pick(SEQS);
    const opts = shuffle(r.a.map((t, i) => ({ t, i })));
    const correct = opts.findIndex(o => o.i === r.ok);
    showQuestion('Продолжите ряд: ' + r.q, opts.map(o => o.t), correct, ok => {
      if (ok) { addSkill(H().getPet(), 'logic', 2); addSkill(H().getPet(), 'focus', 2); }
      nextRound();
    });
  }

  function roundWord() {
    const w = pick(WORDS);
    const scrambled = scramble(w.word);
    const wrong1 = scramble(w.word);
    const wrong2 = scramble(w.word);
    const opts = shuffle([
      { t: w.word, i: 0 },
      { t: wrong1, i: 1 },
      { t: wrong2, i: 2 },
    ]);
    const correct = opts.findIndex(o => o.i === 0);
    const body = document.getElementById('skBody');
    body.innerHTML = '';
    const q = document.createElement('div');
    q.className = 'sk-q';
    q.innerHTML = `<span class="sk-letters">${scrambled.split('').join(' ')}</span><br><span class="sk-hint">${w.hint}</span>`;
    body.appendChild(q);
    const wrap = document.createElement('div');
    wrap.className = 'sk-opts';
    opts.forEach((o, idx) => {
      const b = document.createElement('button');
      b.className = 'sk-opt';
      b.textContent = o.t;
      b.onclick = () => {
        if (wrap.dataset.done) return;
        wrap.dataset.done = '1';
        const ok = idx === correct;
        b.classList.add(ok ? 'good' : 'bad');
        if (!ok) wrap.children[correct].classList.add('good');
        if (ok) { session.correct++; addSkill(H().getPet(), 'creativity', 2); addSkill(H().getPet(), 'memory', 2); }
        H().beep(ok ? 880 : 240, .09);
        setTimeout(nextRound, 750);
      };
      wrap.appendChild(b);
    });
    body.appendChild(wrap);
  }

  function roundEmotion() {
    const r = pick(EMOTIONS);
    const opts = shuffle(r.a.map((t, i) => ({ t, i })));
    const correct = opts.findIndex(o => o.i === r.ok);
    showQuestion('Что скорее всего чувствует человек?\n«' + r.s + '»', opts.map(o => o.t), correct, ok => {
      if (ok) { addSkill(H().getPet(), 'empathy', 3); addSkill(H().getPet(), 'comm', 1); }
      nextRound();
    });
  }

  function roundDialog() {
    const d = pick(DIALOGS);
    const opts = shuffle(d.a.map((o, i) => ({ o, i })));
    const best = d.a.reduce((m, o) => (o.ok > m.ok ? o : m), d.a[0]);
    const correct = opts.findIndex(x => x.o === best);
    showQuestion(d.s, opts.map(x => x.o.t), correct, ok => {
      const pet = H().getPet();
      if (ok) {
        Object.entries(d.skills).forEach(([k, v]) => addSkill(pet, k, v));
      } else {
        addSkill(pet, 'empathy', 1);
      }
      nextRound();
    });
  }

  /* ---------- «Повтори узор» (Simon) ---------- */
  const PADS = [
    { c: '#ff6b6b', f: 392 },
    { c: '#6bc7ff', f: 494 },
    { c: '#7ce38b', f: 587 },
    { c: '#ffd166', f: 784 },
  ];

  function roundMemory() {
    const body = document.getElementById('skBody');
    body.innerHTML = '';
    const len = 2 + session.round; // 3,4,5,6
    session.memorySeq = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
    session.memoryInput = 0;

    const q = document.createElement('div');
    q.className = 'sk-q';
    q.textContent = 'Смотрите и запоминайте…';
    body.appendChild(q);

    const grid = document.createElement('div');
    grid.className = 'sk-pads';
    const cells = PADS.map((p, i) => {
      const c = document.createElement('button');
      c.className = 'sk-pad';
      c.style.setProperty('--pad', p.c);
      c.onclick = () => padPress(i, cells);
      grid.appendChild(c);
      return c;
    });
    body.appendChild(grid);

    if (navigator.vibrate) navigator.vibrate(10);
    // проигрываем последовательность
    let t = 500;
    session.memorySeq.forEach((idx, i) => {
      memoryTimers.push(setTimeout(() => {
        const cell = cells[idx];
        cell.classList.add('flash');
        H().beep(PADS[idx].f, .14);
        memoryTimers.push(setTimeout(() => cell.classList.remove('flash'), 300));
      }, t));
      t += 520;
    });
    memoryTimers.push(setTimeout(() => {
      q.textContent = 'Теперь повторите:';
      session.memoryReady = true;
    }, t));
  }

  function padPress(i, cells) {
    if (!session || !session.memoryReady) return;
    const cell = cells[i];
    cell.classList.add('flash');
    H().beep(PADS[i].f, .12);
    setTimeout(() => cell.classList.remove('flash'), 220);

    if (session.memorySeq[session.memoryInput] === i) {
      session.memoryInput++;
      if (session.memoryInput >= session.memorySeq.length) {
        session.memoryReady = false;
        session.correct++;
        addSkill(H().getPet(), 'memory', 3);
        addSkill(H().getPet(), 'focus', 3);
        const q = document.querySelector('#skBody .sk-q');
        if (q) q.textContent = 'Точно! ✔';
        H().melody([784, 988, 1175]);
        setTimeout(nextRound, 900);
      }
    } else {
      session.memoryReady = false;
      addSkill(H().getPet(), 'focus', 1);
      const q = document.querySelector('#skBody .sk-q');
      if (q) q.textContent = 'Упс, не та кнопка. Ничего, тренируемся!';
      H().beep(200, .16, 'sawtooth');
      setTimeout(nextRound, 1000);
    }
  }

  /* ---------- финал игры ---------- */
  function finishGame(quit) {
    clearTimers();
    if (!session) { closeOverlay(); return; }
    const s = session;
    const pet = H().getPet();
    const ratio = s.correct / s.total;
    const done = quit ? s.round - 1 : s.total;

    if (done <= 0) { session = null; closeOverlay(); return; }

    const coins = Math.round(s.game.coins * (s.correct / s.total) + s.correct);
    const bonus = window.Strategy ? Strategy.careBonus(pet).xpGame : 1;
    const xp = Math.round((4 + s.correct * 2.2) * bonus);
    if (window.Strategy) Strategy.progress('train');
    if (window.Strategy) {
      const st = Strategy.ensureStrategy(pet);
      st.totals.games = (st.totals.games || 0) + 1;
      const gid = s.game.id;
      st.gameCount[gid] = (st.gameCount[gid] || 0) + 1;
    }
    H().addCoins(coins);
    H().addXp(xp);
    const makerPath = window.Strategy && Strategy.pathOf(Strategy.ensureStrategy(pet).path)?.id === 'maker';
    H().addStat('energy', -(makerPath ? Math.max(1, s.game.cost - 2) : s.game.cost));
    H().addStat('mood', Math.min(14, 3 + s.correct * 2));
    H().addStat('hunger', -2);

    if (ratio >= 0.8) H().setFace('happy', 1800);
    if (window.Praise) Praise.afterGame(pet, s.correct, s.total);

    const body = document.getElementById('skBody');
    body.innerHTML = `
      <div class="sk-final">
        <div class="sk-final-emoji">${ratio >= 0.8 ? '🏆' : ratio >= 0.5 ? '👏' : '💪'}</div>
        <div class="sk-final-title">${quit ? 'Тренировка завершена' : 'Игра окончена!'}</div>
        <div class="sk-final-line">Верных ответов: <b>${s.correct}</b> из ${done}</div>
        <div class="sk-final-line">+${coins}◉ &nbsp; +${xp} опыта</div>
        <div class="sk-final-skills">${s.game.skills.map(k => {
          const sk = SKILLS.find(x => x.id === k);
          return `<span class="sk-chip" style="--c:${sk.color}">${sk.icon} ${sk.name} +${skillLevel(pet.skills[k]) - 1 >= 1 ? '' : ''}${Math.round(pet.skills[k])}</span>`;
        }).join('')}</div>
      </div>`;

    const foot = document.querySelector('.sk-foot');
    foot.innerHTML = '';
    const again = document.createElement('button');
    again.className = 'btn primary';
    again.textContent = 'Ещё раз';
    again.onclick = () => { session = null; startGame(s.game.id); };
    const close = document.createElement('button');
    close.className = 'btn';
    close.textContent = 'Готово';
    close.onclick = () => { session = null; closeOverlay(); foot.innerHTML = '<button class="btn" id="skQuit">Выйти</button>'; H().renderAll(); };
    foot.appendChild(again);
    foot.appendChild(close);

    H().logSay(`Игра «${s.game.name}»: ${s.correct}/${done}, +${coins}◉.`);
    H().questProgress && H().questProgress('play');
    H().save(true);
    H().renderAll();
    session = null;
  }

  /* ================= ВИРТУАЛЬНЫЙ ДРУГ ================= */
  const PLACES = [
    { id: 'yard', name: 'Двор', stage: 0, icon: '🏡', text: 'во дворе' },
    { id: 'street', name: 'Улица', stage: 1, icon: '🚸', text: 'на улице' },
    { id: 'school', name: 'Школа', stage: 2, icon: '🏫', text: 'в школе' },
    { id: 'college', name: 'Техникум', stage: 3, icon: '🎓', text: 'в техникуме' },
    { id: 'university', name: 'Университет', stage: 4, icon: '🏛', text: 'в университете' },
    { id: 'work', name: 'Работа', stage: 5, icon: '💼', text: 'на работе' },
  ];

  const NAMES = ['Аня', 'Марк', 'Лена', 'Тимур', 'Соня', 'Кир', 'Мила', 'Ян', 'Ника', 'Артём'];
  const PALETTES = [
    { body: '#ff9ecd', accent: '#ff6b9d' },
    { body: '#6bc7ff', accent: '#3d8fdb' },
    { body: '#ffd166', accent: '#ffb347' },
    { body: '#c9a0ff', accent: '#8b5cf6' },
    { body: '#7ce38b', accent: '#5bbf5b' },
    { body: '#f4f4f4', accent: '#a3a8c9' },
  ];

  function currentPlace() {
    const st = H().stageIndex();
    let best = PLACES[0];
    PLACES.forEach(p => { if (st >= p.stage) best = p; });
    return best;
  }

  function ensureFriendData(pet) {
    if (!pet.friendCtx) pet.friendCtx = { met: false, friend: null, invites: 0, callsTotal: 0, chatsTotal: 0 };
    return pet.friendCtx;
  }

  function makeFriend(pet) {
    const place = currentPlace();
    const pal = pick(PALETTES);
    return {
      name: pick(NAMES),
      colors: pal,
      place: place.id,
      placeName: place.name,
      metAt: Date.now(),
      trust: 12,
      history: [],
      lastTalk: 0,
      mood: 'хорошее',
    };
  }

  function meet() {
    const pet = H().getPet();
    const ctx = ensureFriendData(pet);
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    if (pet.stats.energy < 6) { H().toast('Нет сил знакомиться — нужен отдых'); return; }

    const place = currentPlace();
    ctx.friend = makeFriend(pet);
    ctx.met = true;
    pet.friendCtx = ctx;

    H().addStat('energy', -4);
    H().addStat('mood', 10);
    H().addStat('hunger', -2);
    H().addXp(6);
    addSkill(pet, 'comm', 4);
    addSkill(pet, 'empathy', 2);
    H().setFace('happy', 2000);
    H().melody([660, 880, 1046]);
    H().logSay(`Познакомился(ась) с ${ctx.friend.name} ${place.text}.`);

    H().modal(
      'Новый друг! 🎉',
      `Ты познакомился(ась) с <b>${ctx.friend.name}</b> ${place.text}.<br>
       Можно написать в чат или позвонить — от этого растут навыки общения и эмпатии.`,
      [{ label: 'Отлично!', primary: true, onClick: () => H().renderAll() }]
    );
    H().save(true);
    H().renderAll();
  }

  /* ---------- чат ---------- */
  const FRIEND_LINES = [
    'Привет! Как дела? Чем сегодня занимаешься?',
    'Слушай, я тут думаю про одну задачку — поможешь?',
    'Как настроение? У меня был долгий день.',
    'Хочешь поболтать? Мне что-то скучно.',
    'Расскажи, что нового у тебя?',
    'Я нашёл классную загадку, хочешь попробовать?',
  ];

  function friendReply(text, pet) {
    const ctx = ensureFriendData(pet);
    const trust = ctx.friend ? ctx.friend.trust : 0;
    if (trust < 15) return 'Приятно поболтать! Давай узнавать друг друга ближе 🙂';
    if (trust < 40) return pick([
      'Спасибо, что выслушал(а). Мне правда важно.',
      'С тобой легко общаться!',
      'А ты как думаешь? Интересно твоё мнение.',
    ]);
    return pick([
      'Ты классный друг. Серьёзно.',
      'Рад(а), что мы познакомились. Даже спустя время.',
      'Если что — я всегда на связи.',
    ]);
  }

  /* ---------- телефонный разговор ---------- */
  function callFriend() {
    const pet = H().getPet();
    const ctx = ensureFriendData(pet);
    if (!ctx.friend) { H().toast('Сначала нужно с кем-то познакомиться 👋'); return; }
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }

    let ov = document.getElementById('callOverlay');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'callOverlay';
    ov.className = 'overlay call';
    ov.innerHTML = `
      <div class="call-box">
        <div class="call-avatar" id="callAvatar"></div>
        <div class="call-name" id="callName">Друг</div>
        <div class="call-state" id="callState">набираем номер…</div>
        <div class="call-lines" id="callLines"></div>
        <div class="call-actions" id="callActions">
          <button class="call-hang" id="callHang">Завершить</button>
        </div>
      </div>`;
    document.getElementById('app').appendChild(ov);
    ov.classList.add('on');

    document.getElementById('callName').textContent = ctx.friend.name;
    const av = document.getElementById('callAvatar');
    av.textContent = ctx.friend.name.slice(0, 1).toUpperCase();
    av.style.background = `linear-gradient(135deg, ${ctx.friend.colors.body}, ${ctx.friend.colors.accent})`;

    document.getElementById('callHang').onclick = () => endCall(true);

    // гудки
    let ringCount = 0;
    const ring = () => {
      if (ringCount++ > 2) return;
      H().beep(425, .35, 'sine', .05);
      setTimeout(() => H().beep(480, .35, 'sine', .05), 400);
    };
    ring();
    const ringTimer = setInterval(ring, 1600);

    setTimeout(() => {
      clearInterval(ringTimer);
      const state = document.getElementById('callState');
      if (!state) return;
      state.textContent = 'на связи';
      H().beep(660, .12);
      runCallDialog(0);
    }, 2400);
  }

  const CALL_ROUNDS = [
    {
      friend: 'Привет! Как раз думал(а) тебе позвонить. Как ты?',
      options: [
        { t: 'Спасибо, что позвонил(а). Я в порядке, а ты?', gain: { comm: 4, empathy: 3 }, trust: 3 },
        { t: 'Чего звонишь? Я занят(а).', gain: {}, trust: -2 },
        { t: 'Нормально.', gain: { comm: 1 }, trust: 0 },
      ],
    },
    {
      friend: 'Хочу спросить: как ты решаешь, когда не понимаешь задание?',
      options: [
        { t: 'Спрашиваю и уточняю на примере', gain: { comm: 3, focus: 4 }, trust: 3 },
        { t: 'Делаю наугад и надеюсь', gain: { creativity: 1 }, trust: 0 },
        { t: 'Откладываю до последнего', gain: {}, trust: -1 },
      ],
    },
    {
      friend: 'Мне нужно с тобой поделиться — у меня неприятность.',
      options: [
        { t: 'Расскажи, я слушаю. И чем могу помочь?', gain: { empathy: 5, comm: 3 }, trust: 4 },
        { t: 'Ой, да у всех проблемы', gain: {}, trust: -3 },
        { t: 'Давай потом, сейчас неудобно', gain: { comm: 1 }, trust: -1 },
      ],
    },
  ];

  function runCallDialog(i) {
    const ctx = ensureFriendData(H().getPet());
    if (!ctx.friend) return;
    const lines = document.getElementById('callLines');
    const actions = document.getElementById('callActions');
    if (!lines || !actions) return;

    if (i >= CALL_ROUNDS.length) {
      endCall(false);
      return;
    }
    const round = CALL_ROUNDS[i];
    lines.innerHTML += `<div class="call-line them">${round.friend}</div>`;

    actions.innerHTML = '';
    round.options.forEach(o => {
      const b = document.createElement('button');
      b.className = 'call-opt';
      b.textContent = o.t;
      b.onclick = () => {
        lines.innerHTML += `<div class="call-line me">${o.t}</div>`;
        actions.innerHTML = '';
        const pet = H().getPet();
        Object.entries(o.gain).forEach(([k, v]) => addSkill(pet, k, v));
        const tm2 = window.Strategy ? Strategy.trustMult(pet) : 1;
        ctx.friend.trust = Math.max(0, Math.min(100, ctx.friend.trust + Math.round(o.trust * tm2)));
        if (window.Strategy) {
          const st2 = Strategy.ensureStrategy(pet);
          st2.totals.calls = (st2.totals.calls || 0) + 1;
          Strategy.progress('talk');
        }
        ctx.callsTotal = (ctx.callsTotal || 0) + 1;
        H().beep(700, .05);
        H().save(true);
        setTimeout(() => runCallDialog(i + 1), 500);
      };
      actions.appendChild(b);
    });
    const hang = document.createElement('button');
    hang.className = 'call-hang';
    hang.textContent = 'Завершить';
    hang.onclick = () => endCall(true);
    actions.appendChild(hang);
  }

  function endCall(early) {
    clearTimers();
    const ov = document.getElementById('callOverlay');
    const pet = H().getPet();
    const ctx = ensureFriendData(pet);
    if (ctx.friend) {
      H().addStat('mood', early ? 4 : 8);
      H().addXp(6);
      H().addCoins(4);
      H().logSay(`Созвонились с ${ctx.friend.name}.`);
    }
    H().questProgress && H().questProgress('pet');
    if (ov) ov.classList.remove('on');
    H().beep(300, .1);
    H().save(true);
    H().renderAll();
  }

  /* ---------- Telegram ---------- */
  function inviteInTelegram() {
    const tg = window.Telegram && window.Telegram.WebApp;
    const url = location.href.split('?')[0];
    const text = 'Смотри, мой питомец учится гибким навыкам 🐣 Заходи знакомиться!';
    const share = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
    if (tg && tg.openTelegramLink) tg.openTelegramLink(share);
    else window.open(share, '_blank');
  }

  /* ================= РЕНДЕР ПАНЕЛЕЙ ================= */
  function renderSkillsPanel() {
    const host = document.getElementById('skillsWrap');
    if (!host) return;
    const pet = H().getPet();
    ensureSkills(pet);

    const rows = SKILLS.map(s => {
      const v = Math.round(pet.skills[s.id] || 0);
      const lvl = skillLevel(v);
      const next = lvl * LEVEL_STEP;
      const pct = Math.min(100, (v % LEVEL_STEP) / LEVEL_STEP * 100);
      return `<div class="skill-row">
        <span class="skill-ic">${s.icon}</span>
        <div class="skill-meta">
          <div class="skill-name">${s.name}<b>ур. ${lvl}</b></div>
          <div class="skill-bar"><b style="width:${Math.max(3, pct)}%;background:${s.color}"></b></div>
        </div>
        <span class="skill-val">${v}</span>
      </div>`;
    }).join('');

    const games = GAMES.map(g => {
      const tired = pet.stats.energy < g.cost + 5;
      const ageLock = window.Growth && !Growth.gameAllowed(g.id, pet);
      if (ageLock) {
        const per = window.Growth ? Growth.gameUnlockPeriod(g.id) : null;
        return `<button class="game-card off" data-locked="1">
          <span class="game-ic">🔒</span>
          <span class="game-name">${g.name}</span>
          <span class="game-desc">Откроется в периоде «${per ? per.name : 'позже'}»</span>
          <span class="game-rewards">${per ? per.icon : '🔒'}</span>
        </button>`;
      }
      return `<button class="game-card${tired ? ' off' : ''}" data-game="${g.id}">
        <span class="game-ic">${g.icon}</span>
        <span class="game-name">${g.name}</span>
        <span class="game-desc">${g.desc}</span>
        <span class="game-rewards">${g.skills.map(k => SKILLS.find(x => x.id === k).icon).join(' ')} · ⚡${g.cost} · ◉${g.coins}</span>
      </button>`;
    }).join('');

    host.innerHTML = `
      <div class="card">
        <div class="h">Гибкие навыки</div>
        <div class="skills-list">${rows}</div>
      </div>
      <div class="card">
        <div class="h">Тренировки и загадки</div>
        <div class="games-grid">${games}</div>
        <div class="muted small">Каждая игра тратит энергию и повышает связанные навыки. Навыки влияют на то, как ладит питомец с друзьями.</div>
      </div>`;

    host.querySelectorAll('[data-game]').forEach(b => {
      b.onclick = () => startGame(b.dataset.game);
    });
    host.querySelectorAll('[data-locked]').forEach(b => {
      b.onclick = () => { H().toast('Игры открываются с возрастом 🎓'); };
    });
  }

  function renderFriendPanel() {
    const host = document.getElementById('friendWrap');
    if (!host) return;
    const pet = H().getPet();
    const ctx = ensureFriendData(pet);
    const place = currentPlace();

    if (!ctx.friend) {
      host.innerHTML = `
        <div class="card">
          <div class="h">Друзья</div>
          <div class="friend-empty">
            <div class="friend-empty-ic">👋</div>
            <div class="friend-empty-t">Пока ни с кем не знакомы</div>
            <div class="muted small">Сейчас питомец бывает: <b>${place.icon} ${place.text}</b>.
              Возраст и этап роста открывают новые места — школу, техникум, университет и работу.</div>
            <button class="btn primary" id="meetBtn">Познакомиться ${place.icon}</button>
          </div>
        </div>
        <div class="card">
          <div class="h">Где можно встретить друга</div>
          <div class="places">${PLACES.map(p => {
            const st = H().stageIndex();
            const open = st >= p.stage;
            return `<div class="place${open ? ' open' : ''}">
              <span class="place-ic">${p.icon}</span>
              <span class="place-name">${p.name}</span>
              <span class="place-lvl">${open ? 'доступно' : 'с этапа ' + H().stageName(p.stage)}</span>
            </div>`;
          }).join('')}</div>
        </div>`;
      const btn = document.getElementById('meetBtn');
      if (btn) btn.onclick = meet;
      return;
    }

    const f = ctx.friend;
    const trustPct = Math.min(100, f.trust);
    const history = (f.history || []).slice(-40).map(m =>
      `<div class="msg ${m.from === 'me' ? 'me' : 'them'}">${m.text}</div>`).join('');

    host.innerHTML = `
      <div class="card friend-card">
        <div class="friend-head">
          <div class="friend-av" style="background:linear-gradient(135deg,${(f.colors && f.colors.body) || '#8ce38c'},${(f.colors && f.colors.accent) || '#5bbf5b'})">${(f.name || 'Д').slice(0, 1)}</div>
          <div class="friend-info">
            <div class="friend-name">${f.name}</div>
            <div class="muted small">познакомились ${f.placeName ? '· ' + f.placeName.toLowerCase() : ''}</div>
            <div class="friend-trust"><b style="width:${trustPct}%"></b></div>
            <div class="muted small">доверие ${Math.round(trustPct)}% · звонков ${ctx.callsTotal || 0}</div>
          </div>
        </div>
        <div class="friend-actions">
          <button class="btn primary" id="chatOpen">💬 Написать</button>
          <button class="btn" id="callBtn">📞 Позвонить</button>
        </div>
      </div>

      <div class="card">
        <div class="h">Чат</div>
        <div class="chat" id="chatBox">${history || '<div class="chat-empty">Пока сообщений нет — напишите первым 🙂</div>'}</div>
        <div class="chat-replies" id="chatReplies"></div>
        <div class="chat-input">
          <input type="text" id="chatText" maxlength="120" placeholder="Сообщение…">
          <button class="btn primary" id="chatSend">➤</button>
        </div>
      </div>

      <div class="card">
        <div class="h">Пригласить в Telegram</div>
        <div class="muted small">Друг виртуальный, но можно позвать настоящего друга в приложение.</div>
        <button class="btn" id="inviteTg">📨 Позвать друга</button>
      </div>`;

    const chatBox = document.getElementById('chatBox');
    if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

    document.getElementById('chatOpen').onclick = () => {
      const ta = document.getElementById('chatText');
      if (ta) ta.focus();
    };
    document.getElementById('callBtn').onclick = callFriend;
    document.getElementById('inviteTg').onclick = inviteInTelegram;

    const quick = [
      'Привет! Как ты?',
      'Спасибо, что поддерживаешь',
      'Давай поиграем в загадки?',
      'Что нового у тебя?',
      'Мне нужен совет',
    ];
    const repliesHost = document.getElementById('chatReplies');
    if (repliesHost) {
      repliesHost.innerHTML = '';
      quick.forEach(q => {
        const b = document.createElement('button');
        b.className = 'chip';
        b.textContent = q;
        b.onclick = () => sendMessage(q);
        repliesHost.appendChild(b);
      });
    }

    const input = document.getElementById('chatText');
    const send = () => {
      const v = (input.value || '').trim();
      if (!v) return;
      sendMessage(v);
      input.value = '';
    };
    document.getElementById('chatSend').onclick = send;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
  }

  function sendMessage(text) {
    const pet = H().getPet();
    const ctx = ensureFriendData(pet);
    if (!ctx.friend) return;
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }

    ctx.friend.history = ctx.friend.history || [];
    ctx.friend.history.push({ from: 'me', text, t: Date.now() });

    const warm = /спасибо|люблю|класс|молодец|поддерж|друг/i.test(text);
    const ask = /\?/.test(text);
    H().addStat('mood', warm ? 3 : 1);
    H().addXp(1);
    addSkill(pet, 'comm', warm ? 3 : 2);
    if (warm) addSkill(pet, 'empathy', 3);
    const tm = window.Strategy ? Strategy.trustMult(pet) : 1;
    ctx.friend.trust = Math.min(100, ctx.friend.trust + Math.round((warm ? 3 : 1) * tm));
    ctx.chatsTotal = (ctx.chatsTotal || 0) + 1;
    if (window.Strategy) {
      const st = Strategy.ensureStrategy(pet);
      st.totals.chats = (st.totals.chats || 0) + 1;
      if (ctx.chatsTotal === 1 || ctx.chatsTotal % 3 === 0) Strategy.progress('talk');
    }

    setTimeout(() => {
      let reply = friendReply(text, pet);
      if (ask) reply = pick(['Хороший вопрос! Думаю, стоит попробовать 🙂', 'Отвечу честно: мне кажется, ты справишься.']) + ' ' + reply;
      ctx.friend.history.push({ from: 'them', text: reply, t: Date.now() });
      if (ctx.friend.history.length > 60) ctx.friend.history = ctx.friend.history.slice(-60);
      H().beep(620, .05);
      H().save(true);
      renderFriendPanel();
    }, 700);

    renderFriendPanel();
    H().save(true);
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.Skills = {
    list: SKILLS,
    games: GAMES,
    ensureSkills,
    addSkill,
    skillLevel,
    renderSkillsPanel,
    startGame,
    openGame: (id) => startGame(id),
    close: closeOverlay,
  };

  window.Friend = {
    places: PLACES,
    currentPlace,
    ensureFriendData,
    meet,
    callFriend,
    renderFriendPanel,
    inviteInTelegram,
  };
})();

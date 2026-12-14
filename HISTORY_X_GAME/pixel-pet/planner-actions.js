/* ============================================================
   planner-actions.js — Этапы 4–5 «Единый каталог действий питомца»
   window.PlannerActions: реестр действий для планировщика.
   Описание + правила выполнения (ТЗ §6, §19.2). Новые действия
   добавляются через register() — без переписывания календаря.
   run() вызывает СУЩЕСТВУЮЩИЕ обработчики игры (не параллельную логику).
   Этап 5: ctx {auto, scale} — автоисполнение питомцем (мягкие сценарии
   для действий с интерфейсом), масштабирование эффектов (ТЗ §13),
   классы конфликтов modeOf() (ТЗ §12).
   ============================================================ */
(function () {
  const H = () => window.TamaHooks;

  /* ---------- категории (ТЗ §6.1) ---------- */
  const CATS = [
    { id: 'food', name: 'Питание', icon: '🍽' },
    { id: 'care', name: 'Уход', icon: '🫧' },
    { id: 'rest', name: 'Отдых', icon: '🌙' },
    { id: 'edu', name: 'Образование', icon: '📚' },
    { id: 'grow', name: 'Развитие', icon: '🧩' },
    { id: 'sport', name: 'Физическая активность', icon: '💪' },
    { id: 'social', name: 'Социальная жизнь', icon: '👥' },
    { id: 'work', name: 'Работа и быт', icon: '💼' },
    { id: 'leisure', name: 'Досуг', icon: '🎬' },
  ];

  /* ---------- мягкие действия (без готового обработчика / авто-режим)
     Разные эффекты (ТЗ §13): без одинаковых бонусов, без наказаний. */
  let SC = 1; // масштаб эффекта (длительность/состояние, ТЗ §13)
  function soft(id, scale) {
    SC = scale || 1;
    try {
      const S = {
        water:  () => { st('hunger', 3); st('clean', 2); say('выпил(а) воды 💧'); },
        rest:   () => { st('energy', 8); st('mood', 3); say('отдохнул(а) на диване 🛋'); },
        bath:   () => { st('clean', 12); st('mood', 6); st('energy', 4); say('расслабился(ась) в ванне 🛁'); },
        art:    () => { skill('creativity', 2); st('mood', 5); say('занялся(ась) творчеством 🎨'); },
        errands:() => { st('energy', -4); skill('focus', 1.5); xp(3); say('выполнил(а) поручения 📮'); },
        film:   () => { st('mood', 6); st('energy', 3); say('посмотрел(а) фильм 🎬'); },
        music:  () => { st('mood', 5); skill('creativity', 1); say('послушал(а) музыку 🎵'); },
        fairytale: () => { skill('memory', 1.5); skill('empathy', 1); st('mood', 4); say('почитал(а) сказку 📖'); },
        /* --- Этап 5: авто-сценарии действий с интерфейсом --- */
        feed:   () => { st('hunger', 26); st('clean', -2); say('поел(а) 🍽'); },
        cook:   () => { st('hunger', 8); skill('focus', 0.6); xp(2); say('приготовил(а) еду 🍳'); },
        school: () => { skill('focus', 2); st('energy', -6); st('mood', -1); xp(5); say('пошёл(а) в школу 🎒'); },
        homework: () => { skill('focus', 1.5); st('energy', -4); xp(3); say('сделал(а) уроки ✏️'); },
        study:  () => { skill('memory', 1.5); xp(2); say('позанимался(ась) 📖'); },
        words:  () => { skill('memory', 1.2); say('учил(а) слова 🔤'); },
        logic:  () => { skill('logic', 2); say('решал(а) задачи 🧩'); },
        memory: () => { skill('memory', 2); say('тренировал(а) память 🧠'); },
        chess:  () => { skill('logic', 2); xp(3); say('сыграл(а) в шахматы ♟️'); },
        checkers: () => { skill('logic', 1.5); xp(2); say('сыграл(а) в шашки ⚫'); },
        minigame: () => { st('mood', 5); skill('focus', 0.8); say('поиграл(а) в мини-игру 🕹'); },
        play:   () => { st('mood', 8); st('energy', -5); say('поиграл(а) 🎮'); },
        fitness:() => { st('energy', -8); st('mood', 5); st('clean', -4); skill('focus', 0.5); say('сделал(а) зарядку 💪'); },
        yoga:   () => { st('energy', -3); st('mood', 6); skill('focus', 1); say('занимался(ась) йогой 🧘'); },
        train:  () => { st('energy', -10); st('mood', 6); st('clean', -5); xp(4); say('потренировался(ась) 🏋'); },
        meet:   () => { st('mood', 8); skill('comm', 2); say('пообщался(ась) с другом 👋'); },
        family: () => { st('mood', 7); skill('empathy', 2); say('встретился(ась) с семьёй 👪'); },
        child:  () => { st('mood', 6); skill('empathy', 1.5); say('поиграл(а) с ребёнком 👶'); },
        partner:() => { st('mood', 8); skill('empathy', 1.5); skill('comm', 1); say('провёл(а) время с партнёром 💞'); },
        famtime:() => { st('mood', 8); skill('empathy', 2); skill('comm', 1); say('семейное занятие 🏠'); },
        work:   () => { xp(6); st('energy', -8); st('mood', -1); say('поработал(а) 💼'); },
        chores: () => { st('clean', 6); st('energy', -4); skill('focus', 0.8); say('занялся(ась) домашними делами 🧺'); },
        project:() => { skill('focus', 1.5); xp(5); st('energy', -5); say('занимался(ась) проектом 💻'); },
        library:() => { skill('memory', 1.5); st('mood', 3); say('сходил(а) в библиотеку 🏛'); },
        groom:  () => { st('clean', 8); st('mood', 3); say('привёл(а) себя в порядок 💄'); },
      };
      return S[id] ? (S[id](), { ok: true }) : { ok: false, why: 'нет обработчика' };
    } finally { SC = 1; }
  }
  function st(k, v) { const h = H(); if (h && h.addStat) h.addStat(k, v * SC); }
  function skill(k, v) { const h = H(); const p = h && h.getPet && h.getPet(); if (p && window.Skills) Skills.addSkill(p, k, v * SC); }
  function xp(v) { const h = H(); if (h && h.addXp) h.addXp(Math.max(1, Math.round(v * SC))); }
  function say(t) { const h = H(); if (h && h.logSay) h.logSay(t); if (h && h.save) h.save(true); }

  function act(name) {
    const h = H();
    return h && h.actions && h.actions[name] ? h.actions[name] : null;
  }

  /* Этап 5: действия, открывающие интерфейс. В авто-режиме (ctx.auto)
     питомец выполняет мягкий сценарий — без захвата экрана.
     Ручное «▶ Выполнить» всегда открывает настоящий интерфейс. */
  function amb(id, ctx, real) {
    if (ctx && ctx.auto) return soft(id, ctx.scale);
    return real();
  }

  /* ---------- классы действий (ТЗ §12) ----------
     sleep — сон; active — несовместимы между собой (питомец один);
     passive — совместимы с другими; bg — фоновые (параллельно);
     social — требуют участника. */
  const MODE_IDS = {
    sleep: ['sleep'],
    bg: ['film', 'music'],
    social: ['meet', 'family', 'child', 'partner', 'famtime'],
    passive: ['rest', 'bath', 'water', 'snack', 'fairytale', 'read', 'groom', 'pet', 'meditate', 'wake'],
  };
  const MODE_OF = {};
  Object.keys(MODE_IDS).forEach(m => MODE_IDS[m].forEach(id => { MODE_OF[id] = m; }));
  function modeOf(id) { return MODE_OF[id] || 'active'; }

  /* ---------- параметры действий (ТЗ §6.3) ---------- */
  const P = {
    dish:    { id: 'dish', label: 'Блюдо', type: 'select', options: ['Каша', 'Суп', 'Салат', 'Десерт', 'Фрукты'] },
    book:    { id: 'book', label: 'Книга', type: 'text' },
    pages:   { id: 'pages', label: 'Страниц', type: 'number' },
    subject: { id: 'subject', label: 'Предмет', type: 'select', options: ['Математика', 'Чтение', 'Письмо', 'Мир вокруг', 'Английский', 'Труд'] },
    goal:    { id: 'goal', label: 'Цель', type: 'text' },
    opponent:{ id: 'opponent', label: 'Соперник', type: 'select', options: ['Компьютер', 'Друг'] },
    mode:    { id: 'mode', label: 'Режим', type: 'select', options: ['Быстрая', 'Задачи', 'Турнир'] },
    program: { id: 'program', label: 'Программа', type: 'select', options: ['Зарядка', 'Кардио', 'Силовая', 'Растяжка'] },
    wake:    { id: 'wake', label: 'Проснуться в', type: 'time' },
    room:    { id: 'room', label: 'Помещение', type: 'select', options: ['Комната', 'Кухня', 'Ванная', 'Гостиная'] },
    who:     { id: 'who', label: 'Кто', type: 'select', options: ['Друг', 'Семья', 'Ребёнок', 'Партнёр'] },
  };

  /* ---------- каталог действий ----------
     def = длительность по умолчанию, min/max, quick; kind = id слота v1 для синхронизации */
  const ACTS = [
    // Питание
    { id: 'feed',    name: 'Покормить',        icon: '🍽', cat: 'food',  def: 5,  min: 5, max: 60,  kind: 'breakfast', params: [P.dish],
      run: (p, ctx) => amb('feed', ctx, () => { const f = act('feed'); return f ? (f(), { ok: true }) : { ok: false }; }) },
    { id: 'cook',    name: 'Приготовить еду',  icon: '🍳', cat: 'food',  def: 20, min: 5, max: 120, kind: 'cook',
      run: (p, ctx) => amb('cook', ctx, () => (window.Food ? (Food.openCook(), { ok: true }) : { ok: false })) },
    { id: 'snack',   name: 'Перекусить',       icon: '🥪', cat: 'food',  def: 5,  min: 5, max: 30,  kind: 'free',      run: () => { const f = act('snack'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'water',   name: 'Выпить воды',      icon: '💧', cat: 'food',  def: 5,  min: 5, max: 15,  kind: 'free',      run: (p, ctx) => soft('water', ctx && ctx.scale) },
    // Уход
    { id: 'pet',     name: 'Погладить',        icon: '🫶', cat: 'care',  def: 5,  min: 5, max: 30,  kind: 'free',      run: () => { const f = act('pet'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'wash',    name: 'Искупаться',       icon: '🫧', cat: 'care',  def: 15, min: 5, max: 60,  kind: 'wash',      run: () => { const f = act('clean'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'cleanup', name: 'Убрать комнату',   icon: '🧹', cat: 'care',  def: 15, min: 5, max: 90,  kind: 'clean',     params: [P.room],
      run: (p, ctx) => amb('chores', ctx, () => (window.House ? (House.open(), { ok: true }) : { ok: false })) },
    { id: 'groom',   name: 'Привести себя в порядок', icon: '💄', cat: 'care', def: 10, min: 5, max: 45, kind: 'free',
      run: (p, ctx) => amb('groom', ctx, () => { const f = act('dresser') || act('mirror'); return f ? (f(), { ok: true }) : { ok: false }; }) },
    // Отдых
    { id: 'sleep',   name: 'Лечь спать',       icon: '🌙', cat: 'rest',  def: 480, min: 30, max: 720, kind: 'sleep',    params: [P.wake],
      run: (p, ctx) => {
        const h = H(); const pet = h && h.getPet && h.getPet();
        if (ctx && ctx.auto) {
          if (pet && pet.sleeping) return { ok: true, skipped: 'уже спит' };
          const f = act('sleepToggle'); return f ? (f(), { ok: true }) : { ok: false };
        }
        const f = act('sleepPrompt') || act('sleepToggle'); return f ? (f(), { ok: true }) : { ok: false };
      } },
    { id: 'wake',    name: 'Проснуться',       icon: '⏰', cat: 'rest',  def: 5,  min: 5, max: 30,  kind: 'free',
      run: (p, ctx) => {
        const h = H(); const pet = h && h.getPet && h.getPet();
        if (ctx && ctx.auto) {
          if (pet && !pet.sleeping) return { ok: true, skipped: 'не спит' };
          const f = act('sleepToggle'); return f ? (f(), { ok: true }) : { ok: false };
        }
        const f = act('sleepToggle'); return f ? (f(), { ok: true }) : { ok: false };
      } },
    { id: 'rest',    name: 'Отдохнуть',        icon: '🛋', cat: 'rest',  def: 30, min: 5, max: 180, kind: 'free',      run: (p, ctx) => soft('rest', ctx && ctx.scale) },
    { id: 'bath',    name: 'Расслабляющая ванна', icon: '🛁', cat: 'rest', def: 30, min: 10, max: 90, kind: 'free',     requires: [{ item: 'jacuzzi', label: 'Джакузи' }], run: (p, ctx) => soft('bath', ctx && ctx.scale) },
    // Образование
    { id: 'school',  name: 'Пойти в школу',    icon: '🎒', cat: 'edu',   def: 60, min: 15, max: 240, kind: 'school',   params: [P.subject],
      run: (p, ctx) => amb('school', ctx, () => (window.School ? (School.open(), { ok: true }) : { ok: false })) },
    { id: 'study',   name: 'Заниматься',       icon: '📖', cat: 'edu',   def: 30, min: 10, max: 120, kind: 'free',
      run: (p, ctx) => amb('study', ctx, () => (window.Skills ? (Skills.startGame('riddle'), { ok: true }) : { ok: false })) },
    { id: 'read',    name: 'Читать книгу',     icon: '📕', cat: 'edu',   def: 30, min: 5, max: 180, kind: 'free',     params: [P.book, P.pages], run: (p, ctx) => soft('fairytale', ctx && ctx.scale) },
    { id: 'words',   name: 'Учить новые слова', icon: '🔤', cat: 'edu',  def: 15, min: 5, max: 60,  kind: 'free',
      run: (p, ctx) => amb('words', ctx, () => (window.Skills ? (Skills.startGame('word'), { ok: true }) : { ok: false })) },
    { id: 'homework',name: 'Учебное задание',  icon: '✏️', cat: 'edu',   def: 30, min: 10, max: 120, kind: 'school',   params: [P.subject],
      run: (p, ctx) => amb('homework', ctx, () => (window.School ? (School.open(), { ok: true }) : { ok: false })) },
    // Развитие
    { id: 'play',    name: 'Играть',           icon: '🎮', cat: 'grow',  def: 30, min: 5, max: 120, kind: 'play',
      run: (p, ctx) => amb('play', ctx, () => { const f = act('play'); return f ? (f(), { ok: true }) : { ok: false }; }) },
    { id: 'logic',   name: 'Логические задачи', icon: '🧩', cat: 'grow', def: 20, min: 5, max: 90,  kind: 'free',
      run: (p, ctx) => amb('logic', ctx, () => (window.Skills ? (Skills.startGame('riddle'), { ok: true }) : { ok: false })) },
    { id: 'chess',   name: 'Играть в шахматы', icon: '♟️', cat: 'grow',  def: 30, min: 10, max: 120, kind: 'free',     params: [P.opponent, P.mode],
      run: (p, ctx) => amb('chess', ctx, () => (window.PixelModules ? (PixelModules.open('chess'), { ok: true }) : { ok: false })) },
    { id: 'checkers',name: 'Играть в шашки',   icon: '⚫', cat: 'grow',  def: 30, min: 10, max: 120, kind: 'free',     params: [P.opponent],
      run: (p, ctx) => amb('checkers', ctx, () => (window.PixelModules ? (PixelModules.open('checkers'), { ok: true }) : { ok: false })) },
    { id: 'art',     name: 'Творчество',       icon: '🎨', cat: 'grow',  def: 30, min: 5, max: 120, kind: 'free',      run: (p, ctx) => soft('art', ctx && ctx.scale) },
    { id: 'memory',  name: 'Развивать память', icon: '🧠', cat: 'grow',  def: 15, min: 5, max: 60,  kind: 'free',
      run: (p, ctx) => amb('memory', ctx, () => (window.Skills ? (Skills.startGame('memory'), { ok: true }) : { ok: false })) },
    // Физическая активность
    { id: 'fitness', name: 'Зарядка',          icon: '💪', cat: 'sport', def: 15, min: 5, max: 90,  kind: 'fitness',  params: [P.program],
      run: (p, ctx) => amb('fitness', ctx, () => (window.Fitness ? (Fitness.open(), { ok: true }) : { ok: false })) },
    { id: 'yoga',    name: 'Йога',             icon: '🧘', cat: 'sport', def: 20, min: 5, max: 90,  kind: 'yoga',
      run: (p, ctx) => amb('yoga', ctx, () => (window.Fitness ? (Fitness.openYoga(), { ok: true }) : { ok: false })) },
    { id: 'meditate',name: 'Медитация',        icon: '🧘', cat: 'sport', def: 10, min: 5, max: 60,  kind: 'meditate', run: () => { const f = act('meditate'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'walk',    name: 'Прогулка',         icon: '🌳', cat: 'sport', def: 30, min: 5, max: 180, kind: 'walk',     params: [P.goal], run: () => { const f = act('walk'); return f ? (f(), { ok: true }) : { ok: false }; } },
    { id: 'train',   name: 'Спортивная тренировка', icon: '🏋', cat: 'sport', def: 45, min: 10, max: 120, kind: 'fitness', params: [P.program],
      run: (p, ctx) => amb('train', ctx, () => (window.Fitness ? (Fitness.open(), { ok: true }) : { ok: false })) },
    // Социальная жизнь
    { id: 'meet',    name: 'Пообщаться с другом', icon: '👋', cat: 'social', def: 30, min: 5, max: 120, kind: 'friend', params: [P.who],
      run: (p, ctx) => amb('meet', ctx, () => (window.Friend ? (Friend.meet(), { ok: true }) : { ok: false })) },
    { id: 'family',  name: 'Встретиться с семьёй', icon: '👪', cat: 'social', def: 30, min: 10, max: 180, kind: 'family', params: [P.who],
      run: (p, ctx) => amb('family', ctx, () => (window.Family ? (Family.open(), { ok: true }) : { ok: false })) },
    { id: 'child',   name: 'Поиграть с ребёнком', icon: '👶', cat: 'social', def: 20, min: 5, max: 90, kind: 'family',  params: [P.who],
      run: (p, ctx) => amb('child', ctx, () => (window.Family ? (Family.open(), { ok: true }) : { ok: false })) },
    { id: 'partner', name: 'Время с партнёром', icon: '💞', cat: 'social', def: 30, min: 10, max: 180, kind: 'family', params: [P.who],
      run: (p, ctx) => amb('partner', ctx, () => (window.Family ? (Family.open(), { ok: true }) : { ok: false })) },
    { id: 'famtime', name: 'Семейное занятие',  icon: '🏠', cat: 'social', def: 40, min: 10, max: 180, kind: 'family', params: [P.who],
      run: (p, ctx) => amb('famtime', ctx, () => (window.Family ? (Family.open(), { ok: true }) : { ok: false })) },
    // Работа и быт
    { id: 'work',    name: 'Работать',         icon: '💼', cat: 'work',  def: 60, min: 15, max: 240, kind: 'work',
      run: (p, ctx) => amb('work', ctx, () => (window.Career ? (Career.startWork(), { ok: true }) : { ok: false })) },
    { id: 'chores',  name: 'Домашние дела',    icon: '🧺', cat: 'work',  def: 20, min: 5, max: 90,  kind: 'clean',   params: [P.room],
      run: (p, ctx) => amb('chores', ctx, () => (window.House ? (House.open(), { ok: true }) : { ok: false })) },
    { id: 'errands', name: 'Поручения',        icon: '📮', cat: 'work',  def: 15, min: 5, max: 60,  kind: 'free',    run: (p, ctx) => soft('errands', ctx && ctx.scale) },
    { id: 'project', name: 'Заниматься проектом', icon: '💻', cat: 'work', def: 45, min: 10, max: 180, kind: 'net',
      run: (p, ctx) => amb('project', ctx, () => (window.NetJob ? (NetJob.open(), { ok: true }) : { ok: false })) },
    // Досуг
    { id: 'film',    name: 'Посмотреть фильм', icon: '🎬', cat: 'leisure', def: 60, min: 15, max: 180, kind: 'free', requires: [{ item: 'tv', label: 'Телевизор' }], run: (p, ctx) => soft('film', ctx && ctx.scale) },
    { id: 'music',   name: 'Послушать музыку', icon: '🎵', cat: 'leisure', def: 20, min: 5, max: 90,  kind: 'free', requires: [{ item: 'stereo', label: 'Музыкальный центр' }], run: (p, ctx) => soft('music', ctx && ctx.scale) },
    { id: 'library', name: 'Посетить библиотеку', icon: '🏛', cat: 'leisure', def: 30, min: 10, max: 120, kind: 'free',
      run: (p, ctx) => amb('library', ctx, () => (window.Textbook && Textbook.open ? (Textbook.open(), { ok: true }) : soft('fairytale'))) },
    { id: 'fairytale', name: 'Почитать сказку', icon: '🧚', cat: 'leisure', def: 15, min: 5, max: 60, kind: 'free',  run: (p, ctx) => soft('fairytale', ctx && ctx.scale) },
    { id: 'minigame',name: 'Поиграть в мини-игру', icon: '🕹', cat: 'leisure', def: 15, min: 5, max: 60, kind: 'play',
      run: (p, ctx) => amb('minigame', ctx, () => (window.Skills ? (Skills.startGame('odd'), { ok: true }) : { ok: false })) },
  ];

  /* ---------- API ---------- */
  const byId = {};
  ACTS.forEach(a => { byId[a.id] = a; });

  function register(def) {
    if (!def || !def.id || byId[def.id]) return false;
    byId[def.id] = def;
    ACTS.push(def);
    return true;
  }

  function get(id) { return byId[id] || null; }

  function list(cat) {
    return cat ? ACTS.filter(a => a.cat === cat) : ACTS.slice();
  }

  /** запустить действие сейчас (params — объект из формы; ctx — {auto, scale} Этап 5) */
  function run(id, params, ctx) {
    const a = byId[id];
    if (!a) return { ok: false, why: 'нет действия ' + id };
    if (a.run) {
      try { return a.run(params || {}, ctx) || { ok: true }; }
      catch (e) { return { ok: false, why: String(e) }; }
    }
    return { ok: false, why: 'у действия нет run()' };
  }

  /** требуемые предметы: вернуть отсутствующие */
  function missingRequires(id) {
    const a = byId[id];
    if (!a || !a.requires) return [];
    const h = H();
    const pet = h && h.getPet && h.getPet();
    const owned = (pet && pet.owned) || [];
    return a.requires.filter(r => owned.indexOf(r.item) < 0);
  }

  window.PlannerActions = { CATS, ACTS, register, get, list, run, missingRequires, modeOf };
})();

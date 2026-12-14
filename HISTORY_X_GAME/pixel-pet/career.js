/* =========================================================
   ВЗРОСЛАЯ ЖИЗНЬ: профессии, работа-викторина, магазин,
   семья, уроки о вреде привычек
   window.Career — профессии и работа
   window.Family — отношения и ребёнок
   window.Lessons — обучение здоровью
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  const JOB_LEVELS = ['стажёр', 'специалист', 'старший', 'ведущий', 'руководитель'];
  const SALARY = [12, 20, 30, 42, 58];

  /* ---------- ПРОФЕССИИ ---------- */
  const JOBS = [
    { id: 'dev',     name: 'Разработчик',   icon: '💻', path: 'tech',
      perks: ['удалённая работа', 'заказ еды на дом', '+логика'], skill: 'logic',
      bank: [
        { q: 'Что делает функция?', a: ['Выполняет действие', 'Рисует', 'Хранит файл'], ok: 0 },
        { q: 'Что такое баг?', a: ['Ошибка', 'Настройка', 'Шаблон'], ok: 0 },
        { q: 'Зачем нужны тесты?', a: ['Проверять код', 'Ускорять', 'Красота'], ok: 0 },
        { q: 'Что такое репозиторий?', a: ['Хранилище кода', 'Программа', 'Сервер'], ok: 0 },
        { q: 'Что делает код-ревью?', a: ['Ищет проблемы до релиза', 'Удаляет код', 'Платит'], ok: 0 },
      ] },
    { id: 'teacher', name: 'Учитель',       icon: '📚', path: 'social',
      perks: ['уважение в школе', '+общение', 'награды за успехи учеников'], skill: 'comm',
      bank: [
        { q: 'Как начать урок?', a: ['С интересного вопроса', 'С крика', 'С теста'], ok: 0 },
        { q: 'Что важнее в обучении?', a: ['Понять, а не выучить', 'Зубрить', 'Скорость'], ok: 0 },
        { q: 'Как помочь отстающему?', a: ['Разобрать шаг за шагом', 'Ругать', 'Игнорировать'], ok: 0 },
        { q: 'Что развивает вопрос ученика?', a: ['Мышление', 'Слух', 'Память только'], ok: 0 },
        { q: 'Как проверить понимание?', a: ['Попросить объяснить', 'Дать ещё текст', 'Молчать'], ok: 0 },
      ] },
    { id: 'designer',name: 'Дизайнер',      icon: '🎨', path: 'maker',
      perks: ['фриланс', 'красивая квартира скидка', '+креативность'], skill: 'creativity',
      bank: [
        { q: 'Что такое контраст?', a: ['Различие элементов', 'Одинаковость', 'Отступ'], ok: 0 },
        { q: 'Зачем сетка?', a: ['Порядок и ритм', 'Красота только', 'Скорость'], ok: 0 },
        { q: 'Что важнее в иконке?', a: ['Узнаваемость', 'Детали', 'Цвет'], ok: 0 },
        { q: 'Как проверить макет?', a: ['Показать людям', 'Спрятать', 'Оставить'], ok: 0 },
        { q: 'Что такое прототип?', a: ['Черновая версия', 'Финал', 'Отчёт'], ok: 0 },
      ] },
    { id: 'physician',name: 'Врач',         icon: '🩺', path: 'social',
      perks: ['здоровье семьи', 'бесплатная аптечка', '+эмпатия'], skill: 'empathy',
      bank: [
        { q: 'Первое при боли в груди?', a: ['Скорую помощь', 'Ждать', 'Обезболивающее'], ok: 0 },
        { q: 'Сколько воды в день?', a: ['1–2 литра', '200 мл', '5 литров'], ok: 0 },
        { q: 'Что разрушает алкоголь?', a: ['Кору мозга', 'Только печень', 'Ничего'], ok: 0 },
        { q: 'Зачем режим сна?', a: ['Восстановление', 'Мода', 'Не нужен'], ok: 0 },
        { q: 'Что важно при разговоре с пациентом?', a: ['Выслушать', 'Спорить', 'Торопиться'], ok: 0 },
      ] },
    { id: 'analyst', name: 'Аналитик',      icon: '📊', path: 'tech',
      perks: ['удалённая работа', 'бонусы за точность', '+логика'], skill: 'logic',
      bank: [
        { q: 'Что такое метрика?', a: ['Измеримый показатель', 'Мнение', 'Отчёт'], ok: 0 },
        { q: 'Зачем нужна гипотеза?', a: ['Проверяемое предположение', 'Факт', 'Идея'], ok: 0 },
        { q: 'Что делает выборка?', a: ['Представляет группу', 'Ускоряет', 'Украшает'], ok: 0 },
        { q: 'Что важнее: данные или мнение?', a: ['Данные, но с контекстом', 'Мнение', 'Ничего'], ok: 0 },
        { q: 'Как показать результат?', a: ['Просто и наглядно', 'Сложно', 'Молча'], ok: 0 },
      ] },
  ];

  const jobById = id => JOBS.find(j => j.id === id) || null;

  function ensureCareer(pet) {
    if (!pet.career) pet.career = { job: null, level: 0, shifts: 0, salary: 0, remote: false, lastShift: 0, rewards: [] };
    if (!Array.isArray(pet.career.rewards)) pet.career.rewards = [];
    if (!pet.food) pet.food = { stock: 4, lastShop: 0 };
    return pet.career;
  }

  function canWork(pet) {
    const g = window.Growth ? Growth.periodOf(pet) : null;
    return !!pet.career.job && g && ['youth', 'adult', 'maturity'].includes(g.id);
  }

  /* ---------- ВЫБОР ПРОФЕССИИ ---------- */
  function openCareerChoice() {
    const pet = H().getPet();
    const cur = pet.strategy && pet.strategy.path;
    const body = el('careerBody');
    if (!body) return;
    el('careerOverlay').classList.add('on');
    const items = JOBS.map(j => {
      const match = cur === j.path;
      const lvl = pet.skills && pet.skills[j.skill] ? Math.round(pet.skills[j.skill]) : 0;
      return `<button class="job-card${match ? ' match' : ''}" data-job="${j.id}">
        <span class="job-ic">${j.icon}</span>
        <span class="job-name">${j.name}</span>
        <span class="job-perks">${j.perks.map(p => `<span class="job-perk">${p}</span>`).join('')}</span>
        <span class="job-stat">${match ? 'совпадает с путём · ' : ''}${H().skillIcon(j.skill)} ${lvl}</span>
      </button>`;
    }).join('');
    body.innerHTML = `
      <div class="career-head">Выберите профессию. Преимущества у каждого направления свои.
        <button class="fit-close career-x" id="careerX">✕</button></div>
      <div class="job-grid">${items}</div>
      <div class="career-actions"><button class="btn" id="careerClose">Закрыть</button></div>`;
    body.querySelectorAll('[data-job]').forEach(b => {
      b.onclick = () => pickJob(b.dataset.job);
    });
    el('careerClose').onclick = () => el('careerOverlay').classList.remove('on');
    const x = el('careerX');
    if (x) x.onclick = () => el('careerOverlay').classList.remove('on');
  }

  function pickJob(id) {
    const pet = H().getPet();
    const job = jobById(id);
    if (!job) return;
    ensureCareer(pet);
    const g = window.Growth ? Growth.periodOf(pet) : null;
    if (!g || !['youth', 'adult', 'maturity'].includes(g.id)) {
      H().toast('Профессию выбирают в юности');
      return;
    }
    const prev = pet.career.job;
    pet.career.job = id;
    pet.career.level = prev === id ? pet.career.level : 0;
    H().melody([523, 659, 784]);
    H().logSay(`Выбрана профессия: ${job.name}.`);
    H().modal(`${job.icon} ${job.name}`,
      `Профессия выбрана!<br><br>
       <b>Преимущества:</b><br>${job.perks.map(p => '• ' + p).join('<br>')}<br><br>
       <span class="muted small">Зарплата растёт с уровнем: ${JOB_LEVELS.join(' → ')}. Работа — это викторина по направлению.</span>`,
      [{ label: 'Начать', primary: true, onClick: () => { el('careerOverlay').classList.remove('on'); H().renderAll(); } }]);
    H().save(true);
    H().renderAll();
  }

  /* ---------- РАБОТА ---------- */
  const work = { session: null };

  function startWork() {
    const pet = H().getPet();
    ensureCareer(pet);
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    if (!pet.career.job) {
      if (window.Growth && ['youth', 'adult', 'maturity'].includes(Growth.periodOf(pet).id)) {
        openCareerChoice();
      } else {
        H().toast('Работа появится в юности — сначала школа и учёба');
      }
      return;
    }
    if (pet.stats.energy < 12) { H().toast('Слишком устал для смены 😴'); return; }
    const job = jobById(pet.career.job);
    const picks = job.bank.slice().sort(() => Math.random() - 0.5).slice(0, 4);
    work.session = { picks, i: 0, correct: 0, job };
    renderWork();
  }

  function renderWork() {
    const s = work.session;
    const body = el('careerBody');
    if (!s || !body) return;
    el('careerOverlay').classList.add('on');
    if (s.i >= s.picks.length) return finishWork();
    const t = s.picks[s.i];
    body.innerHTML = `
      <div class="career-head">${s.job.icon} ${s.job.name} · рабочий день ${s.i + 1}/${s.picks.length}</div>
      <div class="school-q">${t.q}</div>
      <div class="school-opts">${t.a.map((a, i) => `<button class="school-opt" data-i="${i}">${a}</button>`).join('')}</div>`;
    body.querySelectorAll('.school-opt').forEach(b => {
      b.onclick = () => {
        const ok = Number(b.dataset.i) === t.ok;
        if (ok) { s.correct++; H().beep(880, .06); } else H().beep(220, .12, 'sawtooth');
        body.querySelectorAll('.school-opt').forEach(x => {
          x.disabled = true;
          if (Number(x.dataset.i) === t.ok) x.classList.add('right');
          else if (x === b) x.classList.add('wrong');
        });
        setTimeout(() => { s.i++; renderWork(); }, 650);
      };
    });
  }

  function finishWork() {
    const s = work.session;
    const pet = H().getPet();
    if (!s) return;
    work.session = null;
    ensureCareer(pet);

    const quality = s.correct / s.picks.length;
    const lvl = pet.career.level;
    let pay = Math.round(SALARY[lvl] * (0.5 + quality) * (pet.career.remote ? 1.15 : 1));
    // преимущества профессии
    const job = jobById(pet.career.job);
    H().addCoins(pay);
    H().addXp(10 + s.correct * 4);
    H().addStat('energy', -12);
    H().addStat('mood', quality >= 0.75 ? 6 : 1);
    if (window.Skills && job) Skills.addSkill(pet, job.skill, 2 + s.correct);
    if (window.Growth) { Growth.healthy(pet, 0, 4); Growth.touchAttention(pet, 1); }

    pet.career.shifts++;
    pet.career.salary = pay;
    pet.career.lastShift = Date.now();
    // рост уровня каждые 3 успешные смены
    if (quality >= 0.75) {
      pet.career.wins = (pet.career.wins || 0) + 1;
      if (pet.career.wins % 3 === 0 && pet.career.level < JOB_LEVELS.length - 1) {
        pet.career.level++;
        H().toast(`Повышение: ${JOB_LEVELS[pet.career.level]} 🎉`);
        H().logSay(`На работе повысили до «${JOB_LEVELS[pet.career.level]}».`);
      }
    }
    // награды
    const reward = rewardFor(pet, job, quality);
    el('careerOverlay').classList.remove('on');
    H().modal(`${job.icon} Смена окончена`,
      `Верных ответов: <b>${s.correct} из ${s.picks.length}</b><br>
       Оплата: <b>+${pay}◉</b> · уровень: <b>${JOB_LEVELS[pet.career.level]}</b>
       ${reward ? '<br><br>🎁 ' + reward.text : ''}
       <br><br><span class="muted small">Зарплата растёт с уровнем и качеством ответов.</span>`,
      [{ label: 'Готово', primary: true }]);
    if (reward) {
      pet.career.rewards.push({ id: reward.id, t: Date.now() });
    }
    H().logSay(`Работа: ${s.correct} из ${s.picks.length}, +${pay}◉.`);
    if (window.Praise && quality >= 0.5) Praise.fire('work', pet);
    H().save(true);
    H().renderAll();
  }

  function rewardFor(pet, job, quality) {
    if (quality < 1) return null;
    const pool = {
      dev: { id: 'laptop', text: 'Подарили новый ноутбук: +3 логики', fn: () => Skills.addSkill(pet, 'logic', 3) },
      teacher: { id: 'gratitude', text: 'Благодарность от учеников: +5 настроения', fn: () => H().addStat('mood', 5) },
      designer: { id: 'palette', text: 'Премия за проект: +20◉', fn: () => H().addCoins(20) },
      physician: { id: 'health', text: 'Профосмотр: +8 здоровья', fn: () => Growth.healthy(pet, 8, -5) },
      analyst: { id: 'insight', text: 'Инсайт из данных: +3 памяти', fn: () => Skills.addSkill(pet, 'memory', 3) },
    }[job.id];
    if (!pool) return null;
    pool.fn && pool.fn();
    return pool;
  }

  /* ---------- ЕДА И МАГАЗИН ---------- */
  const FOOD_ITEMS = [
    { id: 'bread', name: 'Хлеб',   icon: '🍞', price: 6,  hunger: 18 },
    { id: 'apple', name: 'Яблоко', icon: '🍎', price: 4,  hunger: 10 },
    { id: 'milk',  name: 'Молоко', icon: '🥛', price: 8,  hunger: 14 },
    { id: 'soup',  name: 'Суп',    icon: '🍲', price: 14, hunger: 30 },
  ];

  function ensureFood(pet) {
    if (!pet.food) pet.food = { stock: 4, lastShop: 0 };
    return pet.food;
  }

  function openShop() {
    const pet = H().getPet();
    ensureFood(pet);
    const body = el('careerBody');
    el('careerOverlay').classList.add('on');
    body.innerHTML = `
      <div class="career-head">🛒 Магазин · в доме еды: <b>${pet.food.stock}</b></div>
      <div class="shop-grid">${FOOD_ITEMS.map(f => `
        <button class="food-card" data-food="${f.id}">
          <span class="food-ic">${f.icon}</span>
          <span class="food-name">${f.name}</span>
          <span class="food-price">${f.price}◉ · +${f.hunger}</span>
        </button>`).join('')}</div>
      <div class="career-actions">
        <button class="btn primary" id="shopBuyAll">Купить набор (30◉)</button>
        <button class="btn" id="careerClose">Закрыть</button>
      </div>`;
    body.querySelectorAll('[data-food]').forEach(b => {
      b.onclick = () => {
        const f = FOOD_ITEMS.find(x => x.id === b.dataset.food);
        if (pet.coins < f.price) { H().toast('Мало монет'); return; }
        H().addCoins(-f.price);
        pet.food.stock++;
        H().beep(760, .05);
        H().toast(`Куплено: ${f.name}`);
        openShop();
        H().save(true);
      };
    });
    el('shopBuyAll').onclick = () => {
      if (pet.coins < 30) { H().toast('Мало монет: нужно 30◉'); return; }
      H().addCoins(-30);
      pet.food.stock += 5;
      H().toast('Набор из 5 продуктов куплен 🛍');
      openShop();
      H().save(true);
      H().renderAll();
    };
    el('careerClose').onclick = () => el('careerOverlay').classList.remove('on');
  }

  // заказ еды на дом — только с IT-навыками
  function orderDelivery() {
    const pet = H().getPet();
    ensureFood(pet);
    const it = Math.round(((pet.skills.logic || 0) + (pet.skills.focus || 0)) / 2);
    if (it < 35) {
      H().toast('Нужны IT-навыки (логика и фокус) от 35, чтобы заказать доставку');
      return;
    }
    if (pet.coins < 18) { H().toast('Доставка стоит 18◉'); return; }
    H().addCoins(-18);
    pet.food.stock += 3;
    H().funcToast && H().funcToast();
    H().logSay('Заказал(а) еду на дом через приложение (+3 продукта).');
    H().toast('Доставка приехала 📦 +3 продукта');
    H().melody([660, 880]);
    orderDelivery.count = (orderDelivery.count || 0) + 1;
    H().save(true);
    H().renderAll();
  }

  // поесть из запасов
  function eatFromStock() {
    const pet = H().getPet();
    ensureFood(pet);
    if (pet.food.stock <= 0) {
      H().modal('🍽 Еда закончилась', 'В доме пусто. Сходите в магазин или закажите доставку.',
        [{ label: 'В магазин', primary: true, onClick: openShop }]);
      return;
    }
    pet.food.stock--;
    H().addStat('hunger', 26);
    H().addStat('mood', 3);
    H().addXp(3);
    H().beep(620, .06);
    H().toast('Поел(а) из запасов 🍽');
    H().logSay(`Съел(а) из запасов. Осталось продуктов: ${pet.food.stock}.`);
    H().save(true);
    H().renderAll();
  }

  /* ---------- СЕМЬЯ ---------- */
  function ensureFamily(pet) {
    if (pet.family === undefined) pet.family = null;
    return pet.family;
  }

  function openFamily() {
    const pet = H().getPet();
    const g = window.Growth ? Growth.periodOf(pet) : null;
    if (!g || !['adult', 'maturity'].includes(g.id)) {
      H().toast('Семью создают во взрослости (этап «Взрослый»)');
      return;
    }
    const friend = pet.friendCtx && pet.friendCtx.friend;
    if (!pet.family) {
      if (!friend || friend.trust < 55) {
        H().toast('Сначала нужен близкий друг с доверием 55%+');
        return;
      }
      H().modal('💍 Создать семью?', `Питомец и ${friend.name} давно вместе. Создать семью?`,
        [{ label: 'Позже' }, { label: 'Создать семью', primary: true, onClick: () => {
          pet.family = { partner: friend.name, child: null, since: Date.now() };
          H().melody([523, 659, 784, 1046]);
          H().logSay(`Создана семья с ${friend.name}.`);
          H().addStat('mood', 20);
          H().save(true);
          H().renderAll();
        } }]);
      return;
    }
    if (!pet.family.child) {
      H().modal('👶 Ребёнок', 'В семье может появиться ребёнок. Завести?',
        [{ label: 'Позже' }, { label: 'Завести ребёнка', primary: true, onClick: () => {
          const names = ['Малыш', 'Пиксель-мл.', 'Крошка', 'Пуговка'];
          pet.family.child = names[Math.floor(Math.random() * names.length)];
          pet.family.childBorn = Date.now();
          H().melody([784, 988, 1175]);
          H().logSay(`В семье появился ребёнок: ${pet.family.child}.`);
          H().addStat('mood', 25);
          H().modal('👶 Пополнение!', `В семье появился ${pet.family.child}.<br><br>
            <span class="muted small">Ребёнок растёт вместе с питомцем и добавляет забот.</span>`,
            [{ label: 'Ура!', primary: true }]);
          H().save(true);
          H().renderAll();
        } }]);
      return;
    }
    H().modal('👨‍👩‍👧 Семья',
      `Партнёр: <b>${pet.family.partner}</b><br>Ребёнок: <b>${pet.family.child}</b>`,
      [{ label: 'Хорошо', primary: true }]);
  }

  /* ---------- УРОКИ О ВРЕДЕ ---------- */
  const HARM_LESSONS = [
    { id: 'alcohol', title: 'Алкоголь', icon: '🍷',
      text: 'Алкоголь разрушает кору головного мозга: страдают память, внимание и самоконтроль. Он также вредит репродуктивной системе.' },
    { id: 'smoking', title: 'Сигареты', icon: '🚬',
      text: 'Табачный дым повреждает ДНК клеток и лёгкие. Это повышает риск болезней и сокращает жизнь.' },
    { id: 'sleep',   title: 'Сон',      icon: '😴',
      text: 'Сон — время восстановления мозга. Регулярный режим улучшает память и настроение.' },
  ];

  function openLessons() {
    const pet = H().getPet();
    if (!pet.harmLessons) pet.harmLessons = {};
    const body = el('careerBody');
    el('careerOverlay').classList.add('on');
    body.innerHTML = `
      <div class="career-head">📚 Здоровье: важные знания</div>
      <div class="lesson-list">${HARM_LESSONS.map(l => `
        <div class="lesson-card${pet.harmLessons[l.id] ? ' done' : ''}">
          <div class="lesson-h">${l.icon} ${l.title} ${pet.harmLessons[l.id] ? '✓' : ''}</div>
          <div class="lesson-t">${l.text}</div>
          ${pet.harmLessons[l.id] ? '' : `<button class="btn" data-lesson="${l.id}">Запомнить</button>`}
        </div>`).join('')}</div>
      <div class="career-actions"><button class="btn" id="careerClose">Закрыть</button></div>`;
    body.querySelectorAll('[data-lesson]').forEach(b => {
      b.onclick = () => {
        pet.harmLessons[b.dataset.lesson] = true;
        H().addXp(4);
        if (window.Skills) Skills.addSkill(pet, 'focus', 2);
        H().toast('Запомнили 💡');
        openLessons();
        H().save(true);
        H().renderAll();
      };
    });
    el('careerClose').onclick = () => el('careerOverlay').classList.remove('on');
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.Career = {
    jobs: JOBS,
    levels: JOB_LEVELS,
    salary: SALARY,
    ensureCareer, ensureFood,
    openCareerChoice, pickJob, startWork,
    openShop, orderDelivery, eatFromStock,
    isWorking: () => !!work.session,
    jobById,
  };

  window.Family = {
    open: openFamily,
    ensure: ensureFamily,
  };

  window.Lessons = {
    open: openLessons,
    list: HARM_LESSONS,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const c = el('careerClose2');
    if (c) c.onclick = () => el('careerOverlay').classList.remove('on');
  });
})();

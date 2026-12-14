/* =========================================================
   ДНЕВНИК РАЗВИТИЯ, ЭМОЦИИ, ДОСТИЖЕНИЯ, ПОМОЩЬ
   window.Journal    — дневник и открытки-вехи
   window.Feelings   — настроения, потребности, ласка
   window.Badges     — достижения и награды
   window.Helper     — экскурсия по игре и словарик
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);
  const KEY_J = 'tama_journal_v1';
  const KEY_B = 'tama_badges_v1';

  /* =========================================================
     ЭМОЦИИ И ПОТРЕБНОСТИ
     ========================================================= */
  const NEEDS = [
    { id: 'hunger', need: 'hunger', needName: 'голоден', icon: '🍎', weight: 1.25, act: 'feed', hint: 'покорми или приготовь' },
    { id: 'sleep',  need: 'energy', needName: 'устал',   icon: '⚡', weight: 1.15, act: 'sleep', hint: 'пора спать' },
    { id: 'dirt',   need: 'clean',  needName: 'грязный', icon: '🫧', weight: 1.0, act: 'clean', hint: 'нужно помыться' },
  ];

  const EMOTIONS = [
    { id: 'hungry',   name: 'голодный',    icon: '🍽', face: 'sad' },
    { id: 'tired',    name: 'сонный',      icon: '😴', face: 'sleepy' },
    { id: 'sad',      name: 'грустный',    icon: '🙁', face: 'sad' },
    { id: 'sick',     name: 'нехорошо',    icon: '🤒', face: 'sad' },
    { id: 'bored',    name: 'скучает',     icon: '🫠', face: 'idle' },
    { id: 'lonely',   name: 'одинокий',    icon: '🫥', face: 'sad' },
    { id: 'overloaded', name: 'перегружен', icon: '😵', face: 'idle' },
    { id: 'proud',    name: 'гордится',    icon: '😌', face: 'happy' },
    { id: 'curious',  name: 'любопытный',  icon: '🤩', face: 'happy' },
    { id: 'playful',  name: 'игривый',     icon: '😄', face: 'happy' },
    { id: 'calm',     name: 'спокойный',   icon: '😊', face: 'happy' },
    { id: 'full',     name: 'сытый',       icon: '😊', face: 'idle' },
  ];

  function ensure(pet) {
    if (!pet.feelings) {
      pet.feelings = { lastPetted: 0, streakPet: 0, lastMood: 60, log: [] };
    }
    if (!Array.isArray(pet.feelings.log)) pet.feelings.log = [];
    return pet.feelings;
  }

  function current(pet) {
    const st = pet.stats;
    const f = ensure(pet);
    const b = pet.balance || { addiction: 0 };
    const h = pet.health || { stress: 0 };
    const res = [];
    if (st.hunger < 25) res.push('hungry');
    if (st.energy < 22) res.push('tired');
    if (b.sickUntil && b.sickUntil > Date.now()) res.push('sick');
    if (st.mood < 25) res.push('sad');
    if (pet.temperament && pet.temperament.lonely > 2) res.push('lonely');
    if (h.stress > 70) res.push('overloaded');
    if (st.mood > 82 && st.hunger > 55) res.push('proud');
    if (Date.now() - (f.lastPetted || 0) < 60000) res.push('playful');
    if (h.stress < 25 && st.hunger > 40) res.push('calm');
    if (!res.length) res.push(st.hunger > 70 ? 'full' : (f.lastMood > 55 ? 'calm' : 'bored'));
    return res.map(id => EMOTIONS.find(e => e.id === id)).filter(Boolean);
  }

  function primary(pet) {
    const list = current(pet);
    const bad = ['sick', 'hungry', 'tired', 'sad', 'lonely', 'overloaded', 'bored'];
    return list.sort((a, b) => {
      const ia = bad.indexOf(a.id), ib = bad.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })[0] || EMOTIONS.find(e => e.id === 'calm');
  }

  // настроение одной строкой
  function moodLine(pet) {
    const p = primary(pet);
    const f = ensure(pet);
    const likes = ['любит', 'нравится', 'приятно'].filter(() => true);
    const phrases = {
      hungry: 'Хочет есть — живот урчит',
      tired: 'Слишком мало сил, глаза слипаются',
      sad: 'Приуныл: не хватает внимания',
      sick: 'Телу плохо после еды — нужна мера',
      bored: 'Скучно, нужны новые впечатления',
      lonely: 'Давно без общения — можно погладить',
      overloaded: 'Слишком много всего сразу',
      proud: 'Гордится собой — всё получается',
      curious: 'Любопытно: хочется узнать новое',
      playful: 'Весёлый и игривый, готов к играм',
      calm: 'Спокойно и уютно',
      full: 'Сытый и довольный',
    };
    return { ...p, line: phrases[p.id] || 'Всё хорошо' };
  }

  function pet(pet) {         // погладить: мягко повышает сытость настроения
    const f = ensure(pet);
    const now = Date.now();
    f.lastPetted = now;
    f.streakPet = (f.streakPet || 0) + 1;
    H().addStat('mood', 3);
    if (f.streakPet % 5 === 0) { H().addStat('mood', 4); H().toast('Питомец мурчит 💗'); }
    return f.streakPet;
  }

  function renderCard() {
    const host = el('feelCard');
    if (!host) return;
    const p = H().getPet();
    const m = moodLine(p);
    const list = current(p).slice(0, 3);
    host.innerHTML = `
      <div class="feel-main">
        <span class="feel-ic">${m.icon}</span>
        <div class="feel-meta">
          <div class="feel-t">${m.name}</div>
          <div class="muted small">${m.line}</div>
        </div>
      </div>
      <div class="feel-chips">${list.map(e => `<span class="feel-chip">${e.icon} ${e.name}</span>`).join('')}</div>`;
  }

  /* =========================================================
     ДНЕВНИК РАЗВИТИЯ
     ========================================================= */
  const MILESTONES = [
    { id: 'first-play',  icon: '🎮', name: 'Первая игра',        hint: 'сыграть в любую игру' },
    { id: 'first-cook',  icon: '🍳', name: 'Первый обед',        hint: 'приготовить блюдо' },
    { id: 'first-clean', icon: '🧹', name: 'Первый порядок',     hint: 'убрать комнату' },
    { id: 'first-job',   icon: '💼', name: 'Первая смена',       hint: 'сходить на работу' },
    { id: 'first-project', icon: '💻', name: 'Первый продукт',   hint: 'сделать онлайн-проект' },
    { id: 'first-friend', icon: '👋', name: 'Первый друг',       hint: 'познакомиться' },
    { id: 'first-plan',  icon: '🗓', name: 'Свой план',          hint: 'собрать план дня' },
    { id: 'school-day',  icon: '🎒', name: 'Школьный день',      hint: 'заниматься в школе' },
  ];

  function ensureJournal(pet) {
    if (!pet.journal) pet.journal = { entries: [], marks: {} };
    if (!Array.isArray(pet.journal.entries)) pet.journal.entries = [];
    if (!pet.journal.marks) pet.journal.marks = {};
    return pet.journal;
  }

  function add(text, opt = {}) {
    const pet = H().getPet();
    const j = ensureJournal(pet);
    const last = j.entries[j.entries.length - 1];
    if (last && last.text === text && Date.now() - last.at < 30000) return;
    j.entries.push({ text, at: Date.now(), icon: opt.icon || '•' });
    if (j.entries.length > 60) j.entries = j.entries.slice(-60);
    H().save(true);
  }

  function mark(id) {
    const pet = H().getPet();
    const j = ensureJournal(pet);
    if (j.marks[id]) return false;
    j.marks[id] = Date.now();
    add(`Открыта веха: ${nameOf(id)}`, { icon: '🏵' });
    if (window.Badges) Badges.unlock('milestone-' + id, { silent: true });
    return true;
  }
  const nameOf = id => (MILESTONES.find(m => m.id === id) || { name: id }).name;

  // вызов из действий игры
  function touch(action) {
    const map = {
      play: 'first-play', game: 'first-play', cook: 'first-cook', clean: 'first-clean', cleanup: 'first-clean',
      work: 'first-job', netjob: 'first-project', meet: 'first-friend', planner: 'first-plan', school: 'school-day',
    };
    const id = map[action];
    if (id) mark(id);
  }

  // недельная сводка по счётчикам и привычкам
  function weekReport(pet) {
    const sk = pet.skills || {};
    const top = Object.entries(sk).sort((a, b) => b[1] - a[1])[0] || ['logic', 0];
    const plans = window.Planner ? Planner.weekStats() : { pct: 0 };
    const house = window.House ? House.ensure(pet) : null;
    return {
      topSkill: top,
      planPct: plans.pct,
      cleanups: house ? house.total : 0,
      discipline: Math.round((pet.habits && pet.habits.discipline) || 0),
      coins: pet.coins,
      period: window.Growth ? Growth.periodOf(pet).name : '',
    };
  }

  function renderPanel() {
    const host = el('journalWrap');
    if (!host) return;
    const pet = H().getPet();
    const j = ensureJournal(pet);
    const r = weekReport(pet);
    const ICON = { logic: '🧠', memory: '💡', comm: '🗣', empathy: '🤝', creativity: '🎨', focus: '🧘' };

    host.innerHTML = `
      <div class="card">
        <div class="h">Портрет и настроение</div>
        <div class="mood-line">${moodLine(pet).icon} ${moodLine(pet).line}</div>
        <div class="jr-grid">
          <div class="jr-box"><b>${r.period}</b><span class="muted small">период</span></div>
          <div class="jr-box"><b>${ICON[r.topSkill[0]] || '✨'} ${Math.round(r.topSkill[1])}</b><span class="muted small">сильная сторона</span></div>
          <div class="jr-box"><b>${r.planPct}%</b><span class="muted small">план недели</span></div>
          <div class="jr-box"><b>🧹 ${r.cleanups}</b><span class="muted small">уборок</span></div>
        </div>
      </div>

      <div class="card">
        <div class="h">Открытки-вехи <span class="muted small">${Object.keys(j.marks).length}/${MILESTONES.length}</span></div>
        <div class="marks">${MILESTONES.map(m => `
          <div class="mark${j.marks[m.id] ? ' on' : ''}">
            <span class="mark-ic">${m.icon}</span>
            <span class="mark-nm">${m.name}</span>
            <span class="mark-h">${j.marks[m.id] ? 'открыто' : m.hint}</span>
          </div>`).join('')}</div>
      </div>

      <div class="card">
        <div class="h">Что я умею</div>
        <div class="jr-skills">${Object.entries(pet.skills || {}).map(([k, v]) => `
          <div class="jr-skill">
            <span>${ICON[k] || '✨'} ${k}</span>
            <div class="jr-bar"><b style="width:${Math.round(v)}%"></b></div>
            <b class="jr-v">${Math.round(v)}</b>
          </div>`).join('')}</div>
      </div>

      <div class="card">
        <div class="h">Записи <span class="muted small">последние ${Math.min(j.entries.length, 12)}</span></div>
        <ul class="j-entries">${j.entries.slice(-12).reverse().map(e => `
          <li><span class="j-ic">${e.icon}</span><span>${e.text}</span>
          <span class="muted small j-time">${timeAgo(e.at)}</span></li>`).join('') || '<li class="muted small">Пока пусто — живём дальше</li>'}</ul>
      </div>`;
  }

  function timeAgo(at) {
    const m = Math.round((Date.now() - at) / 60000);
    if (m < 1) return 'сейчас';
    if (m < 60) return m + ' мин';
    const h = Math.round(m / 60);
    if (h < 24) return h + ' ч';
    return Math.round(h / 24) + ' дн';
  }

  /* =========================================================
     ДОСТИЖЕНИЯ
     ========================================================= */
  const BADGES = [
    { id: 'm-games10', name: 'Игрок',        icon: '🎮', desc: '10 игр пройдено', coins: 15, goal: 10, metric: 'games' },
    { id: 'm-games50', name: 'Гроссмейстер', icon: '♟',  desc: '50 игр пройдено', coins: 40, goal: 50, metric: 'games' },
    { id: 'm-skill300', name: 'Умник',       icon: '🧠', desc: '300 суммарных навыков', coins: 30, goal: 300, metric: 'skills' },
    { id: 'm-skill500', name: 'Эрудит',      icon: '🎓', desc: '500 суммарных навыков', coins: 60, goal: 500, metric: 'skills' },
    { id: 'm-coins300', name: 'Копилка',     icon: '💰', desc: 'Накопить 300 монет', coins: 25, goal: 300, metric: 'coins' },
    { id: 'm-coins800', name: 'Богач',       icon: '💎', desc: 'Накопить 800 монет', coins: 60, goal: 800, metric: 'coins' },
    { id: 'm-days5',   name: 'Спутник',      icon: '🌱', desc: '5 дней вместе', coins: 20, goal: 5, metric: 'days' },
    { id: 'm-days20',  name: 'Неразлучные',  icon: '🌳', desc: '20 дней вместе', coins: 50, goal: 20, metric: 'days' },
    { id: 'm-clean10', name: 'Хозяюшка',     icon: '🧹', desc: '10 уборок', coins: 20, goal: 10, metric: 'cleanups' },
    { id: 'm-work5',   name: 'Трудяга',      icon: '💼', desc: '5 рабочих смен', coins: 30, goal: 5, metric: 'shifts' },
    { id: 'm-plan7',   name: 'Распорядок',  icon: '🗓', desc: '7 выполненных дел по плану', coins: 20, goal: 7, metric: 'planned' },
    { id: 'm-chess1',  name: 'Дебют',       icon: '♞', desc: 'Первая победа в шахматах', coins: 15, goal: 1, metric: 'chessWins' },
    { id: 'm-chess5',  name: 'Шахматист',   icon: '♟', desc: '5 побед в шахматах', coins: 35, goal: 5, metric: 'chessWins' },
    { id: 'm-check5',  name: 'Дамщик',      icon: '⚫', desc: '5 побед в русских шашках', coins: 30, goal: 5, metric: 'checkersWins' },
    { id: 'm-balls100', name: 'Линейный',   icon: '🟣', desc: '100 очков в «Цветных шариках»', coins: 25, goal: 100, metric: 'ballsBest' },
    { id: 'm-grid5',   name: 'Планировщик', icon: '📅', desc: '5 дел выполнено по сетке календаря', coins: 20, goal: 5, metric: 'gridDone' },
    { id: 'm-habits3', name: 'Характер',     icon: '🧘', desc: '3 привычки закреплены', coins: 40, goal: 3, metric: 'habits' },
    { id: 'm-pet50',   name: 'Добряк',       icon: '💗', desc: '50 поглаживаний', coins: 25, goal: 50, metric: 'pets' },
    { id: 'm-friend',  name: 'Не один',      icon: '🤝', desc: 'Близкий друг', coins: 20, goal: 1, metric: 'friends' },
    { id: 'm-family',  name: 'Семьянин',     icon: '💍', desc: 'Создать семью', coins: 40, goal: 1, metric: 'family' },
    { id: 'm-cook5',   name: 'Повар',        icon: '🍳', desc: '5 приготовленных блюд', coins: 20, goal: 5, metric: 'cooked' },
  ];

  function ensureBadges(pet) {
    if (!pet.badges) pet.badges = { got: {}, progress: {} };
    if (!pet.badges.got) pet.badges.got = {};
    return pet.badges;
  }

  function metrics(pet) {
    const sk = pet.skills || {};
    const skillsSum = Object.values(sk).reduce((a, b) => a + b, 0);
    const days = Math.floor((H().ageHours ? H().ageHours() : 0) / 24);
    const habitsDone = Object.values(pet.habits || {}).filter(v => v >= 40).length;
    const j = ensureJournal(pet);
    // модульная статистика игр (Этап 9: достижения за модули)
    const modStats = (key) => {
      try { return JSON.parse(localStorage.getItem(key)) || {}; }
      catch (e) { return {}; }
    };
    const chess = modStats('tama_mod_chess_stats');
    const checkers = modStats('tama_mod_checkers_stats');
    const balls = modStats('tama_mod_balls_stats');
    let gridDone = 0;
    try {
      const cal = JSON.parse(localStorage.getItem('tama_planner_v2')) || {};
      gridDone = (cal.events || []).filter(e => e.status === 'done').length;
    } catch (e) { /* noop */ }
    return {
      games: (pet.counters && pet.counters.gamesPlayed) || (pet.gameLog ? pet.gameLog.length : 0),
      skills: Math.round(skillsSum),
      coins: pet.coins,
      days,
      cleanups: pet.house ? pet.house.total : 0,
      shifts: pet.career ? pet.career.shifts : 0,
      planned: j.marks.planCount ? j.marks.planCount : (Planner ? 0 : 0),
      habits: habitsDone,
      pets: ensure(pet).streakPet || 0,
      friends: pet.friendCtx && pet.friendCtx.friend ? 1 : 0,
      family: pet.family ? 1 : 0,
      cooked: pet.cooked || 0,
      chessWins: chess.wins || 0,
      checkersWins: checkers.wins || 0,
      ballsBest: balls.best || 0,
      gridDone,
    };
  }

  let checkBudget = 0;
  function check(pet, opt = {}) {
    const b = ensureBadges(pet);
    const m = metrics(pet);
    const got = [];
    BADGES.forEach(badge => {
      if (b.got[badge.id]) return;
      const v = m[badge.metric] || 0;
      b.progress[badge.id] = Math.min(badge.goal, v);
      if (v >= badge.goal) {
        b.got[badge.id] = Date.now();
        b.got[badge.id + '_at'] = Date.now();
        H().addCoins(badge.coins);
        H().addXp(10);
        got.push(badge);
      }
    });
    // празднуем: не чаще раза в 8 секунд, чтобы не заваливать модалками
    const canShow = !opt.silent && Date.now() - (window.__badgeShownAt || 0) > 8000;
    if (canShow) window.__badgeShownAt = Date.now();
    if (got.length && canShow) {
      H().melody([880, 1046, 1318]);
      H().modal(`${got[0].icon} Достижение: ${got[0].name}!`,
        got.slice(0, 3).map(bd => `${bd.icon} <b>${bd.name}</b> — ${bd.desc}<br><span class="muted small">+${bd.coins}◉ +10xp</span>`).join('<br><br>'),
        [{ label: 'Здорово!', primary: true }]);
      got.forEach(bd => add(`Достижение: ${bd.name} (+${bd.coins}◉)`, { icon: bd.icon }));
    } else if (got.length) {
      got.forEach(bd => add(`Достижение: ${bd.name} (+${bd.coins}◉)`, { icon: bd.icon }));
    }
    return got;
  }

  function unlock(id, opt) {
    const pet = H().getPet();
    const b = ensureBadges(pet);
    if (b.got[id]) return false;
    b.got[id] = Date.now();
    if (window.Badges && window.Badges.list) add(`Достижение открыто`, { icon: '🏆' });
    return true;
  }

  function renderBadges() {
    const host = el('badgeWrap');
    if (!host) return;
    const pet = H().getPet();
    const b = ensureBadges(pet);
    const m = metrics(pet);
    const gotCount = BADGES.filter(x => b.got[x.id]).length;
    host.innerHTML = `
      <div class="h">Достижения <span class="muted small">${gotCount}/${BADGES.length}</span></div>
      <div class="badge-grid">${BADGES.map(bd => {
        const on = !!b.got[bd.id];
        const v = Math.min(bd.goal, m[bd.metric] || 0);
        const pct = Math.round(v / bd.goal * 100);
        return `<div class="badge-card${on ? ' on' : ''}">
          <div class="bd-ic">${on ? bd.icon : '🔒'}</div>
          <div class="bd-nm">${bd.name}</div>
          <div class="bd-ds">${bd.desc}</div>
          <div class="bd-bar"><b style="width:${pct}%"></b></div>
          <div class="bd-p">${on ? 'получено' : v + '/' + bd.goal}</div>
        </div>`;
      }).join('')}</div>`;
  }

  /* =========================================================
     ПОМОЩЬ: экскурсия и словарик
     ========================================================= */
  const TOUR = [
    { t: 'Здравствуйте!', tx: 'Это питомец. Полоски сверху — его потребности: сытость, энергия, настроение и чистота.', acts: [] },
    { t: 'Покормить', tx: 'Кнопка «Покормить» даёт готовую еду, а «Готовить» — кухня, где из ингредиентов получаются блюда. Сладкое повышает сытость, но вредит здоровью.', acts: ['feed', 'cook'] },
    { t: 'Развитие', tx: 'Игры, школа, интернет, зарядка и йога растут навыки. Помни: больше 4 игр в день — формируется зависимость.', acts: ['play', 'school', 'fitness'] },
    { t: 'Жизнь', tx: 'Гулять, дружить, работать. Дисциплина растёт от уборки и порядка в плане.', acts: ['walk', 'meet', 'cleanup'] },
    { t: 'План и таймеры', tx: 'Вкладка «План» — планировщик дня: календарь дня, 3 дней и недели. Дела, напоминания и серии отмечаются сами, в назначенное время.', acts: ['planner'] },
    { t: 'Планировщик: порядок без давления', tx: 'Статусы показывают, что происходит с делом (готова, пропущена, ждёт решения…). Невозможное не навязывается: при конфликте планировщик спросит, а пропуск никогда не наказывает. В «Статистике» — план-факт без оценок.', acts: [] },
    { t: 'Подсказки', tx: 'Карточка «Что важно сейчас» всегда подскажет, что делать. А здесь, на «Дне», — достижения и помощь.', acts: [] },
  ];
  const GLOSSARY = [
    { q: 'Что такое привычка?', a: 'Повторяющееся полезное действие. После 40 очков питомец делает его сам: зарядку, йогу, чтение.' },
    { q: 'Почему портится здоровье?', a: 'Сладкое, переедание и вредные привычки снижают здоровье и обмен веществ. Зарядка, йога и сон — восстанавливают.' },
    { q: 'Сколько игр в день — норма?', a: 'До 4. Каждая следующая растит зависимость и снижает интеллект.' },
    { q: 'Как заработать монеты?', a: 'Прогулки, игры, уборка, работа по профессии и онлайн-проекты (игры и приложения).' },
    { q: 'Что даёт планировщик?', a: 'Порядок: дела дня по часам, напоминания, серии, отметки выполнения и план-факт недели. Без давления: пропуск не наказывает.' },
    { q: 'Что значит ❓ «не подтверждена»?', a: 'Дело могло не состояться, пока вас не было. Мы не подделываем результат: ставим вопрос и предлагаем отметить вручную.' },
    { q: 'Что делать, если дела пересекаются?', a: 'Планировщик покажет обе задачи и предложит выбрать: сдвинуть, пропустить или сделать вручную. Решение всегда за вами.' },
    { q: 'Как настроить напоминания?', a: 'У дела выберите «напомнить за 5–30 минут». Системные уведомления включаются только по кнопке в настройках плана — никогда сами.' },
    { q: 'Почему питомец интроверт?', a: 'Если долго не общаться и не гладить, общительность падает. Видно в профиле.' },
    { q: 'Как открыть йогу?', a: 'Пройти уроки в «Интернете». Потом появится коврик и занятия йогой.' },
    { q: 'Что будет, если переесть?', a: 'Питомцу станет плохо на время: упадёт настроение и здоровье. Мера во всём.' },
  ];

  let tourIdx = 0;

  function tourStart() {
    tourIdx = 0;
    el('helpOverlay').classList.add('on');
    renderTour();
  }

  function renderTour() {
    const body = el('helpBody');
    const step = TOUR[tourIdx];
    body.innerHTML = `
      <div class="cook-head">🎓 Экскурсия <span class="muted small">${tourIdx + 1}/${TOUR.length}</span>
        <button class="fit-close" id="helpX">✕</button></div>
      <div class="tour-card">
        <div class="tour-t">${step.t}</div>
        <div class="tour-tx">${step.tx}</div>
        ${step.acts.length ? `<div class="tour-acts">${step.acts.map(a => {
          const k = (window.Planner && Planner.kinds[a]) || null;
          const btn = el('actGroups') ? document.querySelector(`[data-act="${a}"]`) : null;
          const label = (btn && btn.textContent.trim()) || (k ? k.icon + ' ' + k.name : a);
          return `<button class="pill-s" data-tour-act="${a}">${label}</button>`;
        }).join('')}</div>` : ''}
      </div>
      <div class="tour-nav">
        <button class="btn" id="tourPrev" ${tourIdx === 0 ? 'disabled' : ''}>← Назад</button>
        <button class="btn primary" id="tourNext">${tourIdx === TOUR.length - 1 ? 'Понятно!' : 'Дальше →'}</button>
      </div>`;
    el('helpX').onclick = () => closeHelp();
    el('tourPrev').onclick = () => { if (tourIdx > 0) { tourIdx--; renderTour(); } };
    el('tourNext').onclick = () => {
      if (tourIdx < TOUR.length - 1) { tourIdx++; renderTour(); }
      else { closeHelp(); H().toast('Приятной игры! 🎈'); }
    };
    body.querySelectorAll('[data-tour-act]').forEach(b => {
      b.onclick = () => {
        const a = b.dataset.tourAct;
        closeHelp();
        if (window.Hints) Hints.run(a);
      };
    });
  }

  function renderGlossary() {
    const body = el('helpBody');
    body.innerHTML = `
      <div class="cook-head">📖 Словарик <span class="muted small">кратко о главном</span>
        <button class="fit-close" id="helpX">✕</button></div>
      <div class="gloss">${GLOSSARY.map((g, i) => `
        <details class="gloss-item"${i === 0 ? ' open' : ''}>
          <summary>${g.q}</summary>
          <div class="muted small">${g.a}</div>
        </details>`).join('')}</div>
      <div class="cook-actions"><button class="btn primary" id="helpTour">🎓 Пройти экскурсию</button></div>`;
    el('helpX').onclick = () => closeHelp();
    el('helpTour').onclick = tourStart;
  }

  function closeHelp() { el('helpOverlay').classList.remove('on'); }

  function openHelp(mode) {
    el('helpOverlay').classList.add('on');
    if (mode === 'tour') tourStart();
    else renderGlossary();
  }

  /* ---------- первый запуск ---------- */
  function suggestTour() {
    const pet = H().getPet();
    if (!pet.created || pet.tourSeen) return;
    setTimeout(() => {
      H().modal('Первый шаг 🐣',
        'Хотите короткую экскурсию по игре? Это 6 экранов — и всё понятно.',
        [
          { label: 'Показать', primary: true, onClick: () => { pet.tourSeen = true; openHelp('tour'); } },
          { label: 'Сам разберусь', onClick: () => { pet.tourSeen = true; save(true); } },
        ]);
      save(true);
    }, 400);
  }

  /* ---------- ПУБЛИЧНОЕ API ---------- */
  window.Feelings = {
    emotions: EMOTIONS,
    current, primary, moodLine, ensure, pet, renderCard,
  };
  window.Journal = {
    milestones: MILESTONES,
    ensure: ensureJournal, add, mark, touch, renderPanel, weekReport, timeAgo,
  };
  window.Badges = {
    list: BADGES,
    ensure: ensureBadges,
    check, unlock, renderBadges, metrics,
  };
  window.Helper = {
    tour: TOUR, glossary: GLOSSARY, openHelp, closeHelp, tourStart, suggestTour,
  };
})();

/* =========================================================
   СТРАТЕГИЯ ЖИЗНИ: путь развития, специализация, план дня, дисциплина
   window.Strategy — новые механики поверх Skills/Friend
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;

  /* ---------------- ПУТИ РАЗВИТИЯ ---------------- */
  // 3 ветки по 2 навыка: специализация растит профильные навыки и даёт пассивку
  const PATHS = [
    {
      id: 'tech', name: 'Аналитик', icon: '🛠', color: '#6bc7ff',
      skills: ['logic', 'memory'],
      tagline: 'логика и память',
      perk: 'Игры «Загадки», «Что лишнее» и «Последовательности» дают +30% к профильным навыкам',
      perkKey: 'gameSkills',
      ending: 'инженер-изобретатель',
    },
    {
      id: 'social', name: 'Коммуникатор', icon: '🤝', color: '#7ce38b',
      skills: ['comm', 'empathy'],
      tagline: 'общение и эмпатия',
      perk: 'Доверие друга растёт быстрее (+50%), чат и звонок дают больше навыков',
      perkKey: 'trust',
      ending: 'наставник и друг для всех',
    },
    {
      id: 'maker', name: 'Творец', icon: '🎨', color: '#c9a0ff',
      skills: ['creativity', 'focus'],
      tagline: 'креативность и саморегуляция',
      perk: 'Творческие игры дают +30% навыков, а расход энергии на них меньше на 2',
      perkKey: 'energy',
      ending: 'художник и исследователь',
    },
  ];

  const pathOf = id => PATHS.find(p => p.id === id) || null;
  const skillById = id => (window.Skills ? Skills.list.find(s => s.id === id) : null);

  /* ---------------- ДАННЫЕ ---------------- */
  function ensureStrategy(pet) {
    if (!pet.strategy) {
      pet.strategy = {
        path: null,
        pathChosenAt: 0,
        day: dayKey(),
        plan: null,
        streak: 0,
        bestStreak: 0,
        lastPlanDay: '',
        gameCount: {},
        totals: { games: 0, chats: 0, calls: 0, walks: 0 },
        log: [],
      };
    }
    const st = pet.strategy;
    if (!st.totals) st.totals = { games: 0, chats: 0, calls: 0, walks: 0 };
    if (!st.gameCount) st.gameCount = {};
    if (!st.log) st.log = [];
    return st;
  }

  function dayKey(d = new Date()) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------------- ПЛАН ДНЯ ---------------- */
  const PLAN_TASKS = [
    { id: 'train',  icon: '🧩', text: 'Потренировать навык (любая игра)',     coins: 18, xp: 14 },
    { id: 'talk',   icon: '💬', text: 'Поговорить с другом (чат или звонок)',  coins: 14, xp: 10 },
    { id: 'care',   icon: '🫧', text: 'Искупать питомца',                      coins: 12, xp: 8 },
    { id: 'outside',icon: '🌳', text: 'Погулять на улице',                     coins: 12, xp: 8 },
    { id: 'rest',   icon: '🌙', text: 'Уложить спать по расписанию',           coins: 15, xp: 12 },
  ];

  function makePlan(pet) {
    const st = ensureStrategy(pet);
    // профильные задачи под выбранный путь: 3 из 5, ядро пути всегда внутри
    const path = pathOf(st.path);
    const core = path ? (path.id === 'social' ? 'talk' : 'train') : 'train';
    const pool = PLAN_TASKS.filter(t => t.id !== core);
    const picks = [PLAN_TASKS.find(t => t.id === core)];
    while (picks.length < 3 && pool.length) {
      picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    st.plan = picks.map(t => ({ id: t.id, done: false }));
    st.day = dayKey();
    st.lastPlanDay = st.day;
    return st.plan;
  }

  function planTaskState(pet, id) {
    const st = ensureStrategy(pet);
    if (!st.plan) return null;
    return st.plan.find(t => t.id === id) || null;
  }

  function planAllDone(pet) {
    const st = ensureStrategy(pet);
    return !!st.plan && st.plan.length > 0 && st.plan.every(t => t.done);
  }

  // вызывается из действий: игра / чат / звонок / купание / прогулка / сон по режиму
  function progress(id) {
    const pet = H().getPet();
    const st = ensureStrategy(pet);
    if (st.day !== dayKey() || !st.plan) return;
    const t = st.plan.find(x => x.id === id);
    if (!t || t.done) return;
    const def = PLAN_TASKS.find(x => x.id === id);
    t.done = true;
    H().addCoins(def.coins);
    H().addXp(def.xp);
    H().logSay(`План дня: «${def.text}» выполнено (+${def.coins}◉).`);
    H().toast(`${def.icon} Пункт плана: +${def.coins}◉ +${def.xp}xp`);

    if (planAllDone(pet) && st.lastPlanDay !== st.day + '-rdone') {
      st.lastPlanDay = st.day + '-rdone';
      st.streak = (st.streak || 0) + 1;
      st.bestStreak = Math.max(st.bestStreak || 0, st.streak);
      H().addCoins(25);
      H().addXp(20);
      H().melody([659, 784, 988, 1318]);
      H().modal('🔥 План дня выполнен!',
        `Все три пункта закрыты. Серия: <b>${st.streak}</b> ${dayWord(st.streak)} подряд.<br>Бонус +25◉ +20 опыта.` +
        (st.streak >= 3 ? '<br><br>Дисциплина растёт — это ускоряет развитие навыков.' : ''),
        [{ label: 'Отлично!', primary: true }]);
    }
    H().save(true);
    H().renderAll();
  }

  function dayWord(n) {
    if (n % 10 === 1 && n % 100 !== 11) return 'день';
    if ([2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100)) return 'дня';
    return 'дней';
  }

  /* ---------------- ДИСЦИПЛИНА И ЭФФЕКТЫ НАВЫКОВ ---------------- */
  function disciplineOf(pet) {
    const st = ensureStrategy(pet);
    return Math.min(30, (st.streak || 0) * 4);
  }

  // ускорение прокачки от пути и дисциплины
  function skillMult(pet, skillId) {
    const st = ensureStrategy(pet);
    const path = pathOf(st.path);
    let m = 1;
    if (path && path.skills.includes(skillId)) m += 0.3;
    m += disciplineOf(pet) / 100; // до +30%
    return m;
  }

  // прочие бонусы от навыков на уход
  function careBonus(pet) {
    const s = pet.skills || {};
    return {
      // логика не даёт просрочить расписание: напоминание появляется раньше
      moodGain: 1 + Math.round((s.focus || 0) / 25) / 10,   // саморегуляция: +0..0.4 к настроению
      cleanKeep: 1 - Math.min(0.25, (s.memory || 0) / 200), // память: аккуратнее ест, меньше грязи
      xpGame: 1 + Math.min(0.3, (s.logic || 0) / 150),      // логика: больше опыта из игр
    };
  }

  function trustMult(pet) {
    const path = pathOf(ensureStrategy(pet).path);
    return path && path.id === 'social' ? 1.5 : 1;
  }

  /* ---------------- СМЕНА ПУТИ ---------------- */
  function choosePath(id) {
    const pet = H().getPet();
    const st = ensureStrategy(pet);
    const path = pathOf(id);
    if (!path) return;
    const cost = st.path ? 40 : 0;
    if (cost && pet.coins < cost) { H().toast('Смена пути стоит 40◉'); return; }
    if (cost) H().addCoins(-cost);
    st.path = id;
    st.pathChosenAt = Date.now();
    H().melody([523, 659, 784]);
    H().logSay(`Выбран путь развития: «${path.name}» (${path.tagline}).`);
    H().modal(`${path.icon} Путь: ${path.name}`,
      `Питомец будет развиваться как <b>${path.ending}</b>.<br><br>${path.perk}<br><br>Профильные навыки: ` +
      path.skills.map(k => { const s = skillById(k); return `${s.icon} ${s.name}`; }).join(', ') +
      (cost ? '' : '<br><br>Путь можно поменять позже за 40◉ (профильные бонусы переключатся сразу).'),
      [{ label: 'Идём!', primary: true }]);
    ensurePlan(pet);
    H().save(true);
    H().renderAll();
  }

  function ensurePlan(pet) {
    const st = ensureStrategy(pet);
    if (st.day !== dayKey() || !st.plan) makePlan(pet);
    return st.plan;
  }

  /* ---------------- ЦЕЛИ ЖИЗНИ (долгая стратегия) ---------------- */
  const GOALS = [
    { id: 'g_skill60', icon: '🎯', text: 'Довести любой навык до 60', coins: 60, xp: 40,
      prog: p => Math.round(Math.max(0, ...Object.values(p.skills || {}))), need: 60 },
    { id: 'g_all30',   icon: '🌱', text: 'Все шесть навыков до 30', coins: 80, xp: 50,
      prog: p => Math.round(Math.min(...Object.values(p.skills || {}))), need: 30 },
    { id: 'g_games20', icon: '🧩', text: 'Сыграть 20 тренировок', coins: 50, xp: 30,
      prog: p => ensureStrategy(p).totals.games || 0, need: 20 },
    { id: 'g_chats15', icon: '💬', text: 'Поговорить с другом 15 раз', coins: 50, xp: 30,
      prog: p => (ensureStrategy(p).totals.chats || 0) + (ensureStrategy(p).totals.calls || 0), need: 15 },
    { id: 'g_trust70', icon: '🤝', text: 'Доверие друга 70%', coins: 70, xp: 45,
      prog: p => Math.round(p.friendCtx && p.friendCtx.friend ? p.friendCtx.friend.trust : 0), need: 70 },
    { id: 'g_streak3', icon: '🔥', text: 'Серия планов 3 дня', coins: 60, xp: 40,
      prog: p => ensureStrategy(p).streak || 0, need: 3 },
  ];

  // профессия = путь + этап роста: итоговое звание рода
  const JOBS = {
    tech:    ['🔧 подмастерье', '🧪 лаборант', '🛠 инженер', '🤖 изобретатель', '🏛 главный конструктор', '📜 почётный инженер', '🌙 старый мастер'],
    social:  ['🙋 знакомый', '🗣 переговорщик', '🤝 медиатор', '👩‍🏫 наставник', '🎤 голос общины', '🏅 посол доброй воли', '🌙 мудрый хранитель'],
    maker:   ['✏️ новичок', '🎨 художник', '🎭 автор', '🖼 мастер', '🎬 творец', '🏆 легенда сцены', '🌙 старый сказитель'],
  };

  function jobOf(pet) {
    const st = ensureStrategy(pet);
    if (!st.path) return null;
    const arr = JOBS[st.path] || JOBS.tech;
    const idx = Math.min(arr.length - 1, H().stageIndex ? H().stageIndex() : 0);
    return { title: arr[idx], path: st.path };
  }

  function ensureGoals(pet) {
    const st = ensureStrategy(pet);
    if (!st.goals || !st.goals.length) {
      const shuffled = GOALS.slice().sort(() => Math.random() - 0.5).slice(0, 2);
      st.goals = shuffled.map(g => ({ id: g.id, done: false }));
    }
    return st.goals;
  }

  // проверка выполнения целей — вызывается из renderAll и после действий
  function checkGoals() {
    const pet = H().getPet();
    const st = ensureStrategy(pet);
    ensureGoals(pet);
    let changed = false;
    st.goals.forEach(g => {
      if (g.done) return;
      const def = GOALS.find(x => x.id === g.id);
      if (def && def.prog(pet) >= def.need) {
        g.done = true;
        changed = true;
        H().addCoins(def.coins);
        H().addXp(def.xp);
        H().logSay(`Цель жизни достигнута: «${def.text}» (+${def.coins}◉).`);
        setTimeout(() => H().toast(`${def.icon} Цель жизни: +${def.coins}◉ +${def.xp}xp`), 400);
      }
    });
    if (changed) H().save(true);
    return changed;
  }

  /* ---------------- ЖИЗНЕННЫЙ ИТОГ ---------------- */
  function lifeScore(pet) {
    const st = ensureStrategy(pet);
    const skills = pet.skills || {};
    const avg = Object.values(skills).reduce((a, b) => a + b, 0) / 6;
    const peak = Math.max(0, ...Object.values(skills));
    const trust = pet.friendCtx && pet.friendCtx.friend ? pet.friendCtx.friend.trust : 0;
    const score = Math.round(avg * 1.6 + peak * 0.6 + (st.streak || 0) * 6 + trust * 0.5 + (pet.fullLives || 0) * 10);
    let rank = 'начинающий';
    if (score >= 60) rank = 'растущий';
    if (score >= 110) rank = 'уверенный';
    if (score >= 170) rank = 'мастер';
    if (score >= 240) rank = 'легенда рода';
    return { score, rank, avg: Math.round(avg), peak: Math.round(peak), trust: Math.round(trust) };
  }

  /* ---------------- РЕНДЕР ПАНЕЛИ ---------------- */
  function renderStrategyPanel() {
    const host = document.getElementById('strategyWrap');
    if (!host) return;
    const pet = H().getPet();
    const st = ensureStrategy(pet);
    ensurePlan(pet);

    const path = pathOf(st.path);
    const skills = pet.skills || {};
    const disc = disciplineOf(pet);
    const ls = lifeScore(pet);

    const pathCards = PATHS.map(p => {
      const on = st.path === p.id;
      const score = p.skills.reduce((a, k) => a + (skills[k] || 0), 0);
      return `<button class="path-card${on ? ' on' : ''}" data-path="${p.id}" style="--pc:${p.color}">
        <span class="path-ic">${p.icon}</span>
        <span class="path-name">${p.name}${on ? ' ✓' : ''}</span>
        <span class="path-tag">${p.tagline}</span>
        <span class="path-score">${Math.round(score / 2)} очк. профиля</span>
      </button>`;
    }).join('');

    const planRows = st.plan.map(t => {
      const def = PLAN_TASKS.find(d => d.id === t.id);
      return `<div class="plan-row${t.done ? ' done' : ''}">
        <span class="plan-ic">${def.icon}</span>
        <span class="plan-t">${def.text}</span>
        <span class="plan-r">${t.done ? '✓' : `+${def.coins}◉`}</span>
      </div>`;
    }).join('');

    ensureGoals(pet);
    const goalsDone = st.goals.filter(g => g.done).length;
    const goalRows = st.goals.map(g => {
      const def = GOALS.find(x => x.id === g.id);
      const cur = Math.min(def.need, def.prog(pet));
      const pct = Math.round(cur / def.need * 100);
      return `<div class="goal-row${g.done ? ' done' : ''}">
        <span class="goal-ic">${def.icon}</span>
        <div class="goal-meta">
          <div class="goal-t">${def.text}</div>
          <div class="goal-bar"><b style="width:${pct}%"></b></div>
        </div>
        <span class="goal-r">${g.done ? '✓' : cur + '/' + def.need}</span>
      </div>`;
    }).join('');

    const job = jobOf(pet);
    const profSkills = path
      ? path.skills.map(k => {
        const s = skillById(k);
        const lvl = window.Skills ? Skills.skillLevel(skills[k] || 0) : 1;
        return `<span class="prof-chip" style="--c:${s.color}">${s.icon} ${s.name} · ур.${lvl}</span>`;
      }).join('')
      : '<span class="muted small">Выберите путь — профильные навыки будут расти на 30% быстрее.</span>';

    host.innerHTML = `
      <div class="card">
        <div class="h">Путь развития</div>
        <div class="path-grid">${pathCards}</div>
        <div class="prof-row">${profSkills}</div>
        <div class="muted small">${path ? path.perk : 'У каждого пути своя пассивка и своё влияние на концовку жизни.'}${job ? `<br><b>Профессия: ${job.title}</b> — растёт вместе с этапом роста.` : ''}</div>
      </div>

      <div class="card">
        <div class="h">План дня <span class="muted small">серия ${st.streak || 0} ${dayWord(st.streak || 0)}</span></div>
        <div class="plan-list">${planRows}</div>
        <div class="plan-foot">
          <button class="btn" id="planReroll">🎲 Новый план (−5◉)</button>
          <span class="muted small">${planAllDone(pet) ? 'План выполнен — приходи завтра!' : 'Закройте 3 пункта и получите бонус +25◉'}</span>
        </div>
      </div>

      <div class="card">
        <div class="h">Цели жизни <span class="muted small">${goalsDone}/${st.goals.length}</span></div>
        <div class="goal-list">${goalRows}</div>
      </div>

      <div class="card">
        <div class="h">Дисциплина и итог жизни</div>
        <div class="disc-row">
          <div class="disc-bar"><b style="width:${Math.min(100, disc / 30 * 100)}%"></b></div>
          <span class="muted small">+${disc}% к росту навыков</span>
        </div>
        <div class="life-grid">
          <div><span class="life-v">${ls.score}</span><span class="life-l">очков жизни</span></div>
          <div><span class="life-v">${ls.rank}</span><span class="life-l">звание</span></div>
          <div><span class="life-v">${ls.avg}</span><span class="life-l">средний навык</span></div>
          <div><span class="life-v">${ls.peak}</span><span class="life-l">лучший навык</span></div>
        </div>
        <div class="muted small">Очки жизни: навыки, серия планов, доверие друга и прожитые поколения. Звание видно в итогах старости.</div>
      </div>`;

    host.querySelectorAll('[data-path]').forEach(b => {
      b.onclick = () => choosePath(b.dataset.path);
    });
    const rr = document.getElementById('planReroll');
    if (rr) rr.onclick = () => {
      if (pet.coins < 5) { H().toast('Нужно 5◉'); return; }
      H().addCoins(-5);
      makePlan(pet);
      H().save(true);
      H().renderAll();
      H().toast('Новый план дня 🎲');
    };
  }

  /* ---------------- НАСЛЕДИЕ ---------------- */
  // чем выше очки жизни, тем больше навыка перейдёт в новое поколение (40% … 55%)
  function legacyRatio(pet) {
    const sc = lifeScore(pet).score;
    return Math.min(0.55, 0.4 + sc / 1200);
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.Strategy = {
    paths: PATHS,
    tasks: PLAN_TASKS,
    ensureStrategy,
    ensurePlan,
    progress,
    choosePath,
    skillMult,
    careBonus,
    trustMult,
    disciplineOf,
    lifeScore,
    jobOf,
    goals: GOALS,
    ensureGoals,
    checkGoals,
    legacyRatio,
    pathOf,
    renderStrategyPanel,
    dayKey,
  };
})();

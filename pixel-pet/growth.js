/* =========================================================
   ВЗРОСЛЕНИЕ: периоды жизни по возрастной психологии,
   привычки, здоровье, склад характера, профиль
   window.Growth
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  /* ---------- ПЕРИОДЫ РАЗВИТИЯ (по возрастной психологии) ---------- */
  // age — часы жизни, xp — дополнительный порог
  const PERIODS = [
    { id: 'infancy',   name: 'Младенчество', icon: '🍼', age: 0,   xp: 0,
      psych: 'доверие к миру, привязанность',
      task: 'Много обнимать и кормить — формируется базовая безопасность',
      games: ['riddle'] },
    { id: 'early',     name: 'Раннее детство', icon: '🧸', age: 8,   xp: 40,
      psych: 'автономия и инициатива',
      task: 'Игры и прогулки — учится действовать сам',
      games: ['riddle', 'odd', 'word'] },
    { id: 'school',    name: 'Школьный возраст', icon: '🎒', age: 26,  xp: 140,
      psych: 'трудолюбие и компетентность (Эриксон)',
      task: 'Школа: задачи и вопросы — интеллект держим в тонусе',
      games: ['riddle', 'odd', 'seq', 'word', 'memory', 'emotion', 'dialog', 'chess', 'checkers', 'sudoku'] },
    { id: 'teen',      name: 'Подростковый', icon: '🛹', age: 60,  xp: 260,
      psych: 'идентичность и принадлежность',
      task: 'Друзья и спорт: формируются привычки и характер',
      games: ['odd', 'seq', 'word', 'memory', 'emotion', 'dialog', 'chess', 'checkers', 'sudoku', 'strategy'] },
    { id: 'youth',     name: 'Юность', icon: '🎓', age: 130, xp: 480,
      psych: 'близость и выбор пути',
      task: 'Учёба и профессия: выбирается жизненный путь',
      games: ['seq', 'memory', 'emotion', 'dialog', 'chess', 'checkers', 'sudoku', 'strategy', 'work'] },
    { id: 'adult',     name: 'Взрослость', icon: '🏠', age: 260, xp: 800,
      psych: 'продуктивность и забота',
      task: 'Работа, семья, забота о здоровье',
      games: ['emotion', 'dialog', 'chess', 'checkers', 'sudoku', 'strategy', 'work'] },
    { id: 'maturity',  name: 'Зрелость', icon: '🌳', age: 400, xp: 1250,
      psych: 'целостность и передача опыта',
      task: 'Наставничество и мудрость',
      games: ['chess', 'sudoku', 'strategy', 'work'] },
  ];

  function periodOf(pet) {
    const hours = H().ageHours ? H().ageHours() : 0;
    const xp = pet.xp || 0;
    let cur = PERIODS[0];
    PERIODS.forEach(p => { if (hours >= p.age && xp >= p.xp) cur = p; });
    return cur;
  }

  function periodIndex(pet) {
    const cur = periodOf(pet);
    return PERIODS.findIndex(p => p.id === cur.id);
  }

  function gameAllowed(gameId, pet) {
    const p = periodOf(pet);
    const idx = PERIODS.findIndex(x => x.id === p.id);
    const games = (window.Skills && Skills.games) || [];
    const g = games.find(x => x.id === gameId);
    const min = g && g.minPeriod ? PERIODS.findIndex(x => x.id === g.minPeriod) : 0;
    return idx >= min;
  }

  function gameUnlockPeriod(gameId) {
    const games = (window.Skills && Skills.games) || [];
    const g = games.find(x => x.id === gameId);
    const min = g && g.minPeriod ? g.minPeriod : 'infancy';
    return PERIODS.find(x => x.id === min) || PERIODS[0];
  }

  function canBuyClothes(pet, item) {
    // одежда: ограничение по периоду (а не только по этапу)
    const st = stageIndexSafe(pet);
    return st >= (item.stage || 0);
  }

  function stageIndexSafe(pet) {
    return H().stageIndex ? H().stageIndex() : 0;
  }

  /* ---------- ХАРАКТЕР: интроверт / экстраверт ---------- */
  function ensureTemperament(pet) {
    if (!pet.temperament) {
      pet.temperament = {
        social: 50,     // 0 — замкнутый, 100 — открытый
        attention: 0,   // сколько внимания получил
        lonely: 0,      // часов без внимания
        labelAt: 0,
      };
    }
    return pet.temperament;
  }

  function touchAttention(pet, amount) {
    const t = ensureTemperament(pet);
    t.attention += amount;
    t.lonely = Math.max(0, t.lonely - amount * 0.4);
    t.social = Math.min(100, t.social + amount * 0.5);
  }

  // вызывается из тика: если питомца долго не замечают — он замыкается
  function tickLoneliness(pet, dtSec) {
    const t = ensureTemperament(pet);
    if (pet.sleeping) return;
    const idleMin = (Date.now() - (pet.lastAttention || Date.now())) / 60000;
    if (idleMin > 4) {
      t.lonely += dtSec / 3600;
      t.social = Math.max(0, t.social - dtSec / 3600 * 1.6);
    }
  }

  function temperamentLabel(pet) {
    const t = ensureTemperament(pet);
    if (t.social >= 70) return { id: 'extravert', name: 'Экстраверт', icon: '🎉', desc: 'легко идёт на контакт, любит новое и шумные компании' };
    if (t.social >= 42) return { id: 'ambivert', name: 'Амбиверт', icon: '🙂', desc: 'уютно и с друзьями, и в тишине' };
    if (t.social >= 22) return { id: 'introvert', name: 'Интроверт', icon: '🌙', desc: 'ценует тишину и глубокие разговоры' };
    return { id: 'closed', name: 'Замкнутый', icon: '🐚', desc: 'долго был без внимания — нужно время, чтобы открыться' };
  }

  /* ---------- ЗДОРОВЬЕ И ПРИВЫЧКИ ---------- */
  const HABITS = [
    { id: 'fitness',  name: 'Физкультура', icon: '💪', good: true,  desc: 'зарядка и упражнения' },
    { id: 'yoga',     name: 'Йога',        icon: '🧘', good: true,  desc: 'дыхание и растяжка' },
    { id: 'reading',  name: 'Чтение',      icon: '📚', good: true,  desc: 'игры и задачи' },
    { id: 'social',   name: 'Общительность', icon: '🗣', good: true, desc: 'друзья и разговоры' },
    { id: 'discipline', name: 'Дисциплинированность', icon: '🧹', good: true, desc: 'уборка и план дня' },
    { id: 'smoking',  name: 'Курение',     icon: '🚬', good: false, desc: 'разрушает лёгкие и ДНК' },
    { id: 'alcohol',  name: 'Алкоголь',    icon: '🍷', good: false, desc: 'бьёт по коре головного мозга' },
  ];

  function ensureHealth(pet) {
    if (!pet.health) pet.health = { hp: 92, stress: 10, fitness: 0, lastNote: 0 };
    if (!pet.habits) pet.habits = {};
    HABITS.forEach(h => { if (typeof pet.habits[h.id] !== 'number') pet.habits[h.id] = 0; });
    return pet.health;
  }

  // привычка формируется после 4–5 повторений (психология привычки)
  function addHabit(pet, id, amount) {
    ensureHealth(pet);
    const before = pet.habits[id] || 0;
    pet.habits[id] = Math.min(100, before + amount);
    const THRESHOLD = 40;
    if (before < THRESHOLD && pet.habits[id] >= THRESHOLD) {
      const h = HABITS.find(x => x.id === id);
      if (h && h.good) {
        H().logSay(`Сформировалась привычка: ${h.name}! Теперь питомец делает это сам.`);
        H().toast(`${h.icon} Привычка сформирована: ${h.name}`);
        H().modal(`${h.icon} Новая привычка`,
          `Питомец привык к «${h.name}» — теперь будет заниматься этим сам, без напоминаний.<br><br>
           <span class="muted small">Привычки растут от регулярности, а не от одного раза.</span>`,
          [{ label: 'Здорово!', primary: true }]);
        H().melody([659, 880, 1046]);
      }
    }
    return pet.habits[id];
  }

  function habitStage(pet, id) {
    const v = (pet.habits || {})[id] || 0;
    if (v >= 80) return 'привычка';
    if (v >= 40) return 'формируется';
    if (v > 0) return 'начало';
    return 'нет';
  }

  // полезное действие = минус стресс, плюс здоровье
  function healthy(pet, hp, stress) {
    ensureHealth(pet);
    pet.health.hp = Math.max(0, Math.min(100, pet.health.hp + (hp || 0)));
    pet.health.stress = Math.max(0, Math.min(100, pet.health.stress + (stress || 0)));
  }

  // вредная привычка разрушает здоровье и навыки
  function harm(pet, what) {
    ensureHealth(pet);
    if (what === 'smoking') {
      pet.health.hp = Math.max(0, pet.health.hp - 7);
      pet.health.stress -= 4;
      H().logSay('Отказ от курения: так разрушается кора, лёгкие и ДНК — здоровье −7.');
    }
    if (what === 'alcohol') {
      pet.health.hp = Math.max(0, pet.health.hp - 9);
      if (window.Skills) Skills.addSkill(pet, 'memory', -3);
      H().logSay('Отказ от алкоголя: он вредит коре мозга и репродуктивной системе — здоровье −9, память −3.');
    }
    H().save && H().save(true);
  }

  // здоровье восстанавливается от сна и привычек
  function tickHealth(pet, dtSec) {
    ensureHealth(pet);
    const h = pet.health;
    const hrs = dtSec / 3600;
    const fit = (pet.habits.fitness || 0) / 100;
    const yoga = (pet.habits.yoga || 0) / 100;
    if (pet.sleeping) h.hp = Math.min(100, h.hp + hrs * 2.2);
    else h.hp = Math.max(0, h.hp - hrs * 0.35);
    h.hp = Math.min(100, h.hp + hrs * (fit * 0.9 + yoga * 0.7));
    h.stress = Math.max(0, Math.min(100, h.stress + hrs * 0.9 - hrs * (yoga * 2.4 + fit * 0.4)));
  }

  /* ---------- ПРОФИЛЬ ---------- */
  function profileData(pet) {
    const per = periodOf(pet);
    const temp = temperamentLabel(pet);
    ensureHealth(pet);
    const habits = HABITS.map(h => ({
      ...h, value: Math.round(pet.habits[h.id] || 0), state: habitStage(pet, h.id),
    }));
    return { period: per, temperament: temp, habits, health: pet.health,
      career: pet.career || null, family: pet.family || null,
      generation: pet.generation || 1, name: pet.name };
  }

  function renderProfile() {
    const host = el('profileWrap');
    if (!host) return;
    const pet = H().getPet();
    const d = profileData(pet);
    const skills = pet.skills || {};
    const top = Object.entries(skills).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const icon = k => (H().skillIcon ? H().skillIcon(k) : '✨');
    const hpPct = Math.round(d.health.hp);
    const stress = Math.round(d.health.stress);
    const ageDays = Math.floor((H().ageHours ? H().ageHours() : 0) / 24);
    const friends = pet.friendCtx && pet.friendCtx.friend ? pet.friendCtx.friend : null;
    const fam = pet.family;

    host.innerHTML = `
      <div class="card">
        <div class="h">Профиль <span class="muted small">пок. ${d.generation}</span></div>
        <div class="prof-head">
          <div class="prof-avatar">${d.temperament.icon}</div>
          <div class="prof-meta">
            <div class="prof-name">${pet.name || 'Питомец'}</div>
            <div class="muted small">${d.period.icon} ${d.period.name} · ${ageDays} дн.</div>
            <div class="prof-temp">${d.temperament.name}</div>
          </div>
        </div>
        <div class="muted small">${d.temperament.desc}</div>
        <div class="prof-social"><b style="width:${Math.round(d.temperament ? 0 : 0) + (pet.temperament?.social ?? 50)}%"></b></div>
        <div class="muted small">общительность</div>
      </div>

      <div class="card">
        <div class="h">Здоровье</div>
        <div class="hp-row"><span>❤️ Здоровье</span><b>${hpPct}%</b></div>
        <div class="hp-bar"><b style="width:${hpPct}%;background:linear-gradient(90deg,#ff6b6b,#ff9ecd)"></b></div>
        <div class="hp-row"><span>😮‍💨 Стресс</span><b>${stress}%</b></div>
        <div class="hp-bar"><b style="width:${stress}%;background:linear-gradient(90deg,#ffd166,#ff6b6b)"></b></div>
        <div class="muted small">Здоровье растёт от сна, зарядки и йоги; падает от стресса и вредных привычек.</div>
      </div>

      <div class="card">
        <div class="h">Забота владельца</div>
        <div class="hp-row"><span>🫶 Чувство заботы</span><b>${Math.round((pet.care && pet.care.score) || 0)}%</b></div>
        <div class="hp-bar"><b style="width:${Math.round((pet.care && pet.care.score) || 0)}%;background:linear-gradient(90deg,#ff9ecd,#ffd166)"></b></div>
        <div class="muted small">проверок: ${(pet.care && pet.care.checks) || 0} · подряд дней: ${(pet.care && pet.care.streak) || 0}. Частые проверки — это тепло, а не контроль.</div>
      </div>

      <div class="card">
        <div class="h">Привычки</div>
        <div class="habit-list">${d.habits.map(h => `
          <div class="habit-row${h.value >= 40 ? ' on' : ''}${h.good ? '' : ' bad'}">
            <span class="habit-ic">${h.icon}</span>
            <div class="habit-meta">
              <div class="habit-name">${h.name} <span class="muted small">${h.state}</span></div>
              <div class="habit-bar"><b style="width:${h.value}%"></b></div>
            </div>
            <span class="habit-v">${h.value}</span>
          </div>`).join('')}</div>
        <div class="muted small">Привычка закрепляется после 4–5 повторений и дальше работает сама.</div>
      </div>

      <div class="card">
        <div class="h">Социальный круг</div>
        <div class="soc-row">
          <span class="soc-ic">${friends ? '👋' : '🫥'}</span>
          <div class="soc-meta">
            <div>${friends ? friends.name : 'Пока никого нет'}</div>
            <div class="muted small">${friends ? 'доверие ' + Math.round(friends.trust) + '%' : 'знакомства открываются с этапом роста'}</div>
          </div>
        </div>
        <div class="soc-row">
          <span class="soc-ic">${fam ? '👨‍👩‍👧' : '🏠'}</span>
          <div class="soc-meta">
            <div>${fam ? fam.partner + (fam.child ? ' и ' + fam.child : '') : 'Семья пока не создана'}</div>
            <div class="muted small">${fam ? 'семья' : 'можно создать во взрослости'}</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="h">Сильные стороны</div>
        <div class="prof-top">${top.map(([k, v]) =>
          `<span class="prof-chip">${icon(k)} ${Math.round(v)}</span>`).join('') || '<span class="muted small">—</span>'}</div>
        <div class="muted small">${d.period.psych}. ${d.period.task}.</div>
      </div>`;

    // Этап 9: резервная копия данных (backup.js)
    if (window.Backup) Backup.injectProfileCard(host);
  }

  /* ---------- ДЕТСКИЕ ЗНАНИЯ О ВРЕДЕ ---------- */
  function teachHarm() {
    const pet = H().getPet();
    if (pet.taughtHarm) return;
    pet.taughtHarm = true;
    H().logSay('Питомец знает с детства: алкоголь и сигареты разрушают кору мозга, репродуктивную систему и ДНК.');
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.Growth = {
    periods: PERIODS,
    habits: HABITS,
    periodOf,
    periodIndex,
    gameAllowed,
    gameUnlockPeriod,
    canBuyClothes,
    ensureTemperament,
    touchAttention,
    tickLoneliness,
    temperamentLabel,
    ensureHealth,
    addHabit,
    habitStage,
    healthy,
    harm,
    tickHealth,
    profileData,
    renderProfile,
    teachHarm,
  };
})();

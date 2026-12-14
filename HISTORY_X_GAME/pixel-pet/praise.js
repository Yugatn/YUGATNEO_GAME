/* =========================================================
   ПОХВАЛА И УСПЕХИ
   Когда питомец делает всё правильно — его хвалят:
   искры, конфетти, тёплые слова и рост уверенности
   window.Praise
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  // что хвалим: подпись, реплики, награда
  const KINDS = {
    clean: {
      icon: '🧹', title: 'Чисто и уютно!',
      lines: ['Смотри, как блестит! Ты настоящий хозяин.', 'Порядок — это забота. Спасибо!', 'Пол блестит, и на душе легче.'],
      confetti: 'sparkle', mood: 4, xp: 3, care: 2,
    },
    bigclean: {
      icon: '✨', title: 'Генеральная уборка!',
      lines: ['Весь дом сияет — как же приятно!', 'Столько сил вложено — и сразу видно.'],
      confetti: 'confetti', mood: 6, xp: 6, care: 3,
    },
    growth: {
      icon: '🌟', title: 'Питомец вырос!',
      lines: ['Новый этап жизни — как быстро растёт!', 'Время летит, а питомец взрослеет.', 'Каждый этап — новые возможности!'],
      confetti: 'confetti', mood: 8, xp: 5, care: 2,
    },
    poop: {
      icon: '🧽', title: 'Мусор собран',
      lines: ['Фух, теперь чисто!', 'Спасибо, что заметил(а).'],
      confetti: 'sparkle', mood: 2, xp: 1, care: 1,
    },
    game: {
      icon: '🎮', title: 'Отличная игра!',
      lines: ['Умница! Так держать.', 'Ловко получилось — прямо герой.', 'С каждым разом всё лучше!'],
      confetti: 'sparkle', mood: 4, xp: 2, care: 1,
    },
    school: {
      icon: '🎒', title: 'Школьный успех!',
      lines: ['Горжусь тобой — все задания решены!', 'Вот это умная голова!'],
      confetti: 'confetti', mood: 5, xp: 4, care: 2,
    },
    lesson: {
      icon: '📚', title: 'Урок пройден!',
      lines: ['Учиться — это суперсила. Ты молодец!', 'Знание останется с тобой.'],
      confetti: 'sparkle', mood: 3, xp: 2, care: 1,
    },
    work: {
      icon: '💼', title: 'Смена закрыта!',
      lines: ['Отличная работа — покупатели в восторге.', 'Ты растёшь как профессионал.'],
      confetti: 'confetti', mood: 4, xp: 3, care: 1,
    },
    project: {
      icon: '💻', title: 'Проект готов!',
      lines: ['Ты сделал(а) это сам(а) — я горжусь.', 'Такой продукт приятно показать людям.'],
      confetti: 'confetti', mood: 5, xp: 3, care: 1,
    },
    cook: {
      icon: '🍳', title: 'Блюдо готово!',
      lines: ['Пахнет вкусно — настоящий повар!', 'Еда из своих продуктов — самая тёплая.'],
      confetti: 'sparkle', mood: 3, xp: 2, care: 1,
    },
    plan: {
      icon: '🗓', title: 'Всё по плану!',
      lines: ['Сделал(а) по плану — вот что такое дисциплина.', 'Спланировал(а) и выполнил(а) — браво!'],
      confetti: 'sparkle', mood: 4, xp: 2, care: 2,
    },
    fitness: {
      icon: '💪', title: 'Зарядка сделана!',
      lines: ['Тело говорит спасибо!', 'Ещё немного — и станет привычкой.'],
      confetti: 'sparkle', mood: 3, xp: 2, care: 1,
    },
    yoga: {
      icon: '🧘', title: 'Дыхание и тишина',
      lines: ['Как спокойно стало — ты умеешь!', 'Голова ясная, тело мягкое.'],
      confetti: 'sparkle', mood: 3, xp: 2, care: 1,
    },
    care: {
      icon: '🫶', title: 'Как хорошо, что ты зашёл(ла)',
      lines: ['Я чувствую заботу — спасибо.', 'С тобой теплее.'],
      confetti: 'hearts', mood: 3, xp: 1, care: 1,
    },
    homework: {
      icon: '✅', title: 'Верно!',
      lines: ['Точно в цель!', 'Вот это точность!', 'Верный ответ — здорово!'],
      confetti: 'sparkle', mood: 1, xp: 1, care: 0,
    },
    streak: {
      icon: '🔥', title: 'Так держать!',
      lines: ['Ты на верном пути — продолжай!', 'Каждый день по шагу — и вот результат.'],
      confetti: 'confetti', mood: 5, xp: 3, care: 2,
    },
  };

  function ensure(pet) {
    if (!pet.praise) pet.praise = { count: 0, streak: 0, lastAt: 0, lastKind: '', kinds: {} };
    if (!pet.praise.kinds) pet.praise.kinds = {};
    return pet.praise;
  }

  let lastFxAt = 0;

  // сама похвала: анимация + слова + награда
  function fire(kindId, petArg, opt = {}) {
    const pet = petArg || H().getPet();
    if (!pet) return null;
    const kind = KINDS[kindId];
    if (!kind) return null;
    // не чаще, чем раз в 1.2 с — чтобы не спамить
    if (!opt.force && Date.now() - lastFxAt < 1200) return null;
    lastFxAt = Date.now();

    const p = ensure(pet);
    p.count++;
    p.lastAt = Date.now();
    p.lastKind = kindId;
    p.kinds[kindId] = (p.kinds[kindId] || 0) + 1;

    // серия успехов подряд (по времени): 3 успеха за 10 минут
    if (Date.now() - (p.streakAt || 0) < 10 * 60000) p.streak++;
    else p.streak = 1;
    p.streakAt = Date.now();

    const line = kind.lines[Math.floor(Math.random() * kind.lines.length)];

    if (window.Growth) Growth.healthy(pet, 1, -2);
    H().addStat('mood', kind.mood);
    H().addXp(kind.xp);
    if (p.streak >= 3) { H().addCoins(2); }
    H().setFace('happy', 2400);
    H().bubble(line);

    showFx(kind.confetti);
    showCard(kind, line, p.streak >= 3);

    H().logSay(`Похвала: ${kind.title} — ${line}`);
    if (window.Journal) Journal.add(`${kind.icon} ${kind.title}`, { icon: '🌟' });
    if (p.streak === 3) {
      setTimeout(() => fire('streak', pet, { force: true }), 1400);
    }
    H().save(true);
    return kind;
  }

  /* ---------- визуал ---------- */
  function showFx(type) {
    const host = document.getElementById('praiseFx');
    if (!host) return;
    host.innerHTML = '';
    host.classList.remove('on');
    void host.offsetWidth;
    host.classList.add('on');

    const count = type === 'confetti' ? 26 : type === 'hearts' ? 10 : 16;
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'pf-bit ' + type;
      s.style.left = (10 + Math.random() * 80) + '%';
      s.style.animationDelay = (Math.random() * 380) + 'ms';
      s.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
      s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      s.textContent = type === 'hearts' ? ['💗', '💖', '💕'][i % 3]
        : type === 'confetti' ? ['▮', '▯', '◆'][i % 3] : '✨';
      host.appendChild(s);
    }
    setTimeout(() => host.classList.remove('on'), 1700);
  }

  function showCard(kind, line, boosted) {
    const host = el('praiseCard');
    if (!host) return;
    host.className = 'praise-card on';
    host.innerHTML = `
      <div class="pc-ic">${kind.icon}</div>
      <div class="pc-meta">
        <div class="pc-t">${kind.title}${boosted ? ' <span class="pc-streak">серия!</span>' : ''}</div>
        <div class="pc-l">${line}</div>
      </div>`;
    clearTimeout(host._t);
    host._t = setTimeout(() => host.classList.remove('on'), 3400);
  }

  /* ---------- похвала за успех в игре ---------- */
  // вызывается после завершения викторины
  function afterGame(pet, score, total) {
    const pct = total ? score / total : 0;
    if (pct >= 0.6) fire('game', pet);
    return pct;
  }

  /* ---------- ачивка-статистика ---------- */
  function stats(pet) {
    const p = ensure(pet || H().getPet());
    return { count: p.count, streak: p.streak, kinds: p.kinds };
  }

  window.Praise = {
    kinds: KINDS,
    fire,
    afterGame,
    stats,
    ensure,
    showFx,
    showCard,
  };
})();

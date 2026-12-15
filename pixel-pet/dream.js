/* =========================================================
   МИР СНА (DreamArcade)
   Во сне можно: решать творческие задачки, математику,
   разгадывать загадки, играть в лабиринт (загадки дают
   подсказку направления, чудище можно обойти), прыгать
   на этажи и играть в тетрис.
   ========================================================= */
(function () {
  const el = id => document.getElementById(id);
  const H = () => window.TamaHooks;

  let cleanups = [];
  let ending = false;
  function onCleanup(fn) { cleanups.push(fn); }
  function runCleanup() { cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = []; }

  function body() { return el('daBody'); }
  function backBtn(label) {
    return `<button class="da-back" id="daBack">🎲 ${label || 'Другая мечта'}</button>` +
      `<button class="da-back da-end" id="daEndSleep" title="Завершить сон">😴</button>`;
  }
  function endSleepNow() {
    // onEnd игр может синхронно вызвать open() — не даём «висячему» таймеру заставки
    // угнать следующий сон (t_sleep.E: заставка исчезала через 650 мс)
    ending = true;
    runCleanup();
    if (window.SleepRitual) SleepRitual.close();
    ending = false;
  }
  function bindBack(fn) {
    const b = el('daBack');
    if (b) b.onclick = fn || open;
    const e2 = el('daEndSleep');
    if (e2) e2.onclick = endSleepNow;
  }

  /* ================= НАГРАДЫ ================= */
  function reward(res) {
    const pet = H().getPet();
    const coins = res.coins || 0, xp = res.xp || 0;
    H().addCoins(coins);
    H().addXp(xp);
    H().addStat('mood', Math.min(10, 2 + Math.round((res.score || 0) / 25)));
    if (window.Skills && res.skills) {
      Object.entries(res.skills).forEach(([k, v]) => Skills.addSkill(pet, k, v));
    }
    H().logSay(`Сон: ${res.title} — ${res.extra || (res.score + ' очк.')}, +${coins}◉.`);
    if (window.Journal) Journal.add(`${res.title}: ${res.extra || (res.score + ' очк.')}`, { icon: '💤' });
    H().save(true);
    H().renderAll();
  }

  /* ================= СЛУЧАЙНАЯ МЕЧТА (без меню выбора) ================= */
  const GAMES = [
    { id: 'math', ic: '➗', nm: 'Математика', ds: 'примеры и числа во сне' },
    { id: 'riddles', ic: '🧩', nm: 'Загадки', ds: 'на сообразительность' },
    { id: 'creative', ic: '🎨', nm: 'Творческие задачки', ds: 'фантазия и выдумки' },
    { id: 'maze', ic: '🌀', nm: 'Лабиринт', ds: 'выход, загадки и чудище' },
    { id: 'jumps', ic: '🪜', nm: 'Прыжки', ds: 'запрыгни выше на этажи' },
    { id: 'run', ic: '🏃', nm: 'Забег', ds: 'быстрый сон-раннер' },
    { id: 'tetris', ic: '🟥', nm: 'Тетрис', ds: 'собирай линии' },
  ];
  let lastGameId = null;

  function pickRandomGame() {
    const pool = GAMES.filter(g => g.id !== lastGameId);
    const list = pool.length ? pool : GAMES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function open() {
    if (ending) return; // сон завершается — мечту не возобновляем
    runCleanup();
    const b = body();
    if (!b) return;
    // меню выбора убрано (ТЗ-пожелание): снится случайная игра
    const g = pickRandomGame();
    b.innerHTML = `
      <div class="da-splash">
        <div class="da-splash-ic">${g.ic}</div>
        <div class="da-title">🌌 Мир сна</div>
        <div class="da-sub">снится случайная мечта — <b>${g.nm}</b></div>
        <button class="da-exit" id="daExit">😴 Завершить сон</button>
      </div>`;
    const ex = el('daExit');
    if (ex) ex.onclick = endSleepNow;
    const t = setTimeout(() => start(g.id), 650);
    onCleanup(() => clearTimeout(t));
  }

  function start(id) {
    runCleanup();
    lastGameId = id;
    if (id === 'math') startQuiz(makeMathQuiz());
    else if (id === 'riddles') startQuiz(makeRiddleQuiz());
    else if (id === 'creative') startQuiz(makeCreativeQuiz());
    else if (id === 'maze') startMaze();
    else if (id === 'jumps') startJumps();
    else if (id === 'run') {
      // забег живёт на сцене сна (srStageDream): убираем заставку аркады,
      // чтобы она не оставалась в DOM после перехода
      const b = body();
      if (b) b.innerHTML = '';
      if (window.SleepRitual) SleepRitual.runner();
    }
    else if (id === 'tetris') startTetris();
  }

  /* ================= ОБЩИЙ КВИЗ ================= */
  function startQuiz(cfg) {
    const b = body();
    let idx = 0, score = 0, answered = 0;

    function renderQuestion() {
      const q = cfg.questions[idx];
      b.innerHTML = `
        <div class="da-top">${backBtn()}<div class="da-gtitle">${cfg.icon} ${cfg.title}</div>
          <div class="da-score">${score} очк.</div></div>
        <div class="da-quiz">
          <div class="da-progress">${cfg.questions.map((_, i) =>
            `<i class="${i < idx ? 'done' : i === idx ? 'on' : ''}"></i>`).join('')}</div>
          <div class="da-q">${q.q}</div>
          <div class="da-opts">${q.options.map((o, i) =>
            `<button class="da-opt" data-i="${i}">${o}</button>`).join('')}</div>
          <div class="da-fb" id="daFb">${q.hint || ''}</div>
        </div>`;
      bindBack();
      b.querySelectorAll('.da-opt').forEach(btn => {
        btn.onclick = () => {
          const i = +btn.dataset.i;
          const right = i === q.answer;
          answered++;
          if (right) score += q.worth != null ? q.worth : 10;
          else if (q.soft) score += 3; // творческие: любой ответ имеет ценность
          b.querySelectorAll('.da-opt').forEach((x, xi) => {
            x.disabled = true;
            if (xi === q.answer) x.classList.add('right');
            else if (xi === i) x.classList.add('wrong');
            else x.classList.add('dim');
          });
          const fb = el('daFb');
          if (fb) fb.textContent = (right ? '✅ ' : (q.soft ? '💡 ' : '❌ ')) + (q.comment || '');
          if (right && H()) H().beep(760, .05);
          else if (H()) H().beep(220, .08);
          setTimeout(() => {
            idx++;
            if (idx < cfg.questions.length) renderQuestion();
            else renderResult();
          }, right ? 650 : 1100);
        };
      });
    }

    function renderResult() {
      const total = cfg.questions.length * 10;
      const pct = Math.round(score / total * 100);
      const res = {
        title: cfg.icon + ' ' + cfg.title,
        score, extra: `правильных: ${answered} из ${cfg.questions.length}`,
        coins: cfg.coins + Math.round(score / 10),
        xp: cfg.xp + Math.round(score / 8),
        skills: cfg.skills,
      };
      reward(res);
      b.innerHTML = `
        <div class="da-top">${backBtn()}<div class="da-gtitle">${cfg.icon} ${cfg.title}</div></div>
        <div class="da-result">
          <div class="big">${score}</div>
          <div class="line">очков · ${pct}%</div>
          <div class="line">+${res.coins}◉ · +${res.xp} опыта</div>
          <div class="hint">${cfg.endHint || 'Сон становится ярче, когда разумаешь во сне.'}</div>
          ${backBtn('Ещё мечта')}
        </div>`;
      const backs = b.querySelectorAll('#daBack');
      backs.forEach(x => x.onclick = open);
      b.querySelectorAll('#daEndSleep').forEach(x => x.onclick = endSleepNow);
      if (H()) { H().melody([523, 659, 784, 1046]); }
    }

    renderQuestion();
  }

  /* ================= МАТЕМАТИКА ================= */
  function makeMathQuiz() {
    const qs = [];
    for (let i = 0; i < 6; i++) {
      const kind = i % 3;
      let q, a;
      if (kind === 0) {
        const x = 12 + Math.floor(Math.random() * 60), y = 5 + Math.floor(Math.random() * 40);
        q = `${x} + ${y} = ?`; a = x + y;
      } else if (kind === 1) {
        const x = 30 + Math.floor(Math.random() * 60), y = 4 + Math.floor(Math.random() * 25);
        q = `${x} − ${y} = ?`; a = x - y;
      } else {
        const x = 3 + Math.floor(Math.random() * 7), y = 3 + Math.floor(Math.random() * 7);
        q = `${x} × ${y} = ?`; a = x * y;
      }
      const opts = new Set([a]);
      while (opts.size < 4) opts.add(Math.max(0, a + (Math.floor(Math.random() * 11) - 5) || a + 3));
      const options = [...opts].sort(() => Math.random() - .5);
      qs.push({ q, options: options.map(String), answer: options.indexOf(a), comment: `Ответ: ${a}`, worth: 10 });
    }
    return { title: 'Математика', icon: '➗', questions: qs, coins: 6, xp: 8,
      skills: { logic: 3, memory: 1.5 }, endHint: 'Числа во сне становятся послушнее — мозг тренируется даже ночью.' };
  }

  /* ================= ЗАГАДКИ ================= */
  const RIDDLES = [
    { q: '🌲 Зимой и летом одним цветом?', options: ['Ёлка', 'Клён', 'Берёза', 'Тополь'], answer: 0, comment: 'У хвойных иголки не меняются круглый год.' },
    { q: '🔒 Не лает, не кусает, а в дом не пускает?', options: ['Собака', 'Замок', 'Кот', 'Дверь'], answer: 1, comment: 'Замок охраняет вход без единого звука.' },
    { q: '👁 Что можно увидеть с закрытыми глазами?', options: ['Тьму', 'Сон', 'Нос', 'Свет'], answer: 1, comment: 'С закрытыми глазами видят сны.' },
    { q: '⬇ Что растёт вниз?', options: ['Дерево', 'Трава', 'Корень', 'Цветок'], answer: 2, comment: 'Корень уходит вниз, а стебель — вверх.' },
    { q: '📅 Сколько месяцев в году имеют 28 дней?', options: ['Один', 'Два', 'Все', 'Ни одного'], answer: 2, comment: 'У всех месяцев есть хотя бы 28 дней.' },
    { q: '🕳 Что станет больше, если его перевернуть?', options: ['Яма', 'Стакан', 'Дом', 'Котёл'], answer: 0, comment: 'Перевёрнутая яма — это холм.' },
    { q: '💧 Где вода стоит столбом?', options: ['В реке', 'В стакане', 'В облаке', 'В луже'], answer: 1, comment: 'В стакане вода держится столбиком.' },
    { q: '🫁 Что можно удержать, но нельзя подержать долго?', options: ['Шар', 'Дыхание', 'Мыло', 'Ветер'], answer: 1, comment: 'Дыхание не удержишь надолго.' },
    { q: '☸ Какое колесо не крутится, когда машина едет?', options: ['Переднее', 'Заднее', 'Запасное', 'Левое'], answer: 2, comment: 'Запасное колесо лежит в багажнике.' },
    { q: '⏳ Что идёт, но никогда не приходит?', options: ['Поезд', 'Время', 'Дождь', 'Тень'], answer: 1, comment: 'Время только уходит вперёд.' },
    { q: '♟ Кто ходит сидя?', options: ['Шахматист', 'Водитель', 'Улитка', 'Ребёнок'], answer: 0, comment: 'Шахматист ходит фигурами, сидя за доской.' },
    { q: '📚 Что можно приготовить, но нельзя съесть?', options: ['Суп', 'Урок', 'Пирог', 'Торт'], answer: 1, comment: 'Урок готовят к занятиям, а не к столу.' },
  ];

  function makeRiddleQuiz() {
    const picked = [...RIDDLES].sort(() => Math.random() - .5).slice(0, 5);
    return { title: 'Загадки', icon: '🧩', questions: picked, coins: 5, xp: 7,
      skills: { logic: 3, creativity: 1.5 }, endHint: 'Каждая разгаданная загадка подсвечивает путь во сне.' };
  }

  /* ================= ТВОРЧЕСКИЕ ЗАДАЧКИ ================= */
  const CREATIVE = [
    { q: '☁ Если бы облака были вкусными, из чего они были бы?', options: ['Из камней', 'Из зефира', 'Из пластика', 'Из железа'], answer: 1, soft: true, comment: 'Зефир — самое «облачное» лакомство.' },
    { q: '📦 Что можно сделать с пустой коробкой?', options: ['Выбросить', 'Домик для питомца', 'Раздавить', 'Сжечь'], answer: 1, soft: true, comment: 'Коробка — это готовый домик и космический корабль!' },
    { q: '🌉 Как переправить игрушку через «реку» на полу?', options: ['Кинуть через комнату', 'Мост из книг', 'Попросить взрослых', 'Протолкнуть шваброй'], answer: 1, soft: true, comment: 'Мост из книг — инженерия в чистом виде.' },
    { q: '🐾 Что будет, если у зверей вырастут крылья?', options: ['Ничего не изменится', 'Небо станет зоопарком', 'Все спрячутся', 'Исчезнут леса'], answer: 1, soft: true, comment: 'Небо с летающими зверями — отличный сюжет!' },
    { q: '🎨 Как украсить комнату без денег?', options: ['Никак', 'Рисунками и оригами', 'Только убраться', 'Выключить свет'], answer: 1, soft: true, comment: 'Рисунки и оригами делают комнату уютнее любых покупок.' },
    { q: '📖 Если бы сны можно было записывать, что получилось бы?', options: ['Скучная тетрадь', 'Книга приключений', 'Список дел', 'Рецепты'], answer: 1, soft: true, comment: 'Каждый сон — готовая глава приключений.' },
    { q: '🌧 Что интересного можно найти в луже?', options: ['Только грязь', 'Отражение неба', 'Ничего', 'Камень'], answer: 1, soft: true, comment: 'В луже — целое небо вниз головой.' },
    { q: '🧦 Придумай применение старому носку?', options: ['Выбросить', 'Кукла-носок', 'Тряпка', 'Подставка'], answer: 1, soft: true, comment: 'Носок-кулак — классический герой домашнего театра.' },
  ];

  function makeCreativeQuiz() {
    const picked = [...CREATIVE].sort(() => Math.random() - .5).slice(0, 5);
    return { title: 'Творческие задачки', icon: '🎨', questions: picked, coins: 5, xp: 8,
      skills: { creativity: 3, focus: 1 }, endHint: 'Фантазия во сне работает свободнее — пользуйся этим!' };
  }

  /* ================= ПРЫЖКИ НА ЭТАЖИ ================= */
  function startJumps() {
    const b = body();
    b.innerHTML = `
      <div class="da-top">${backBtn()}<div class="da-gtitle">🪜 Прыжки: как можно выше!</div>
        <div class="da-score" id="jpScore">этаж 1</div></div>
      <div class="da-field"><canvas id="jpCanvas"></canvas></div>
      <div class="da-pad">
        <button class="da-btn jump" id="jpJump">⤒ ПРЫЖОК</button>
      </div>
      <div class="da-msg" id="jpMsg">беги по этажу и жми ПРЫЖОК, чтобы запрыгнуть наверх</div>`;
    bindBack();

    const cv = el('jpCanvas'), ctx = cv.getContext('2d');
    let W = 320, Hh = 420, dpr = 1, raf = 0, over = false, scoreFloor = 0, msgT = 0;

    function resize() {
      const box = cv.parentElement.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(240, Math.round(box.width));
      Hh = Math.max(220, Math.round(box.height));
      cv.width = W * dpr; cv.height = Hh * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // этажи: y уменьшается вверх
    const floors = [];
    function buildFloors() {
      floors.length = 0;
      let y = Hh - 40, w = W * 0.62;
      floors.push({ x: W / 2 - w / 2, w, y, dir: 0, speed: 0 });
      for (let i = 1; i < 60; i++) {
        y -= 74 + (i % 3) * 10;
        w = Math.max(64, W * 0.62 - i * 3.4);
        const moving = i >= 3 && i % 2 === 0;
        floors.push({
          x: 20 + Math.random() * Math.max(10, W - w - 40), w, y,
          dir: moving ? (Math.random() < .5 ? -1 : 1) : 0,
          speed: moving ? 42 + i * 2.4 : 0,
        });
      }
    }

    const hero = { x: W / 2, y: 0, vy: 0, w: 14, h: 18, floor: 0, state: 'run', dir: 1, speed: 84 };
    let camY = 0;

    function reset() {
      resize(); buildFloors();
      hero.floor = 0; hero.state = 'run'; hero.vy = 0;
      hero.x = W / 2; hero.y = floors[0].y - hero.h; hero.dir = 1;
      camY = 0; scoreFloor = 0; over = false;
      const s = el('jpScore'); if (s) s.textContent = 'этаж 1';
    }

    function jump() {
      if (over) return;
      if (hero.state === 'run') {
        hero.state = 'jump';
        hero.vy = -620;
        if (H()) H().beep(520, .05);
      }
    }

    function step(dt) {
      if (over) return;
      // движение по этажу
      const f = floors[hero.floor];
      if (hero.state === 'run') {
        hero.x += hero.dir * hero.speed * dt;
        if (hero.x < f.x + 8) { hero.x = f.x + 8; hero.dir = 1; }
        if (hero.x > f.x + f.w - 8) { hero.x = f.x + f.w - 8; hero.dir = -1; }
        if (f.dir) {
          f.x += f.dir * f.speed * dt;
          if (f.x < 8) { f.x = 8; f.dir = 1; }
          if (f.x + f.w > W - 8) { f.x = W - 8 - f.w; f.dir = -1; }
        }
      } else {
        // полёт
        hero.vy += 1500 * dt;
        hero.y += hero.vy * dt;
        // этажи тоже едут, если подвижные
        floors.forEach(ff => {
          if (ff.dir) {
            ff.x += ff.dir * ff.speed * dt;
            if (ff.x < 8) { ff.x = 8; ff.dir = 1; }
            if (ff.x + ff.w > W - 8) { ff.x = W - 8 - ff.w; ff.dir = -1; }
          }
        });
        if (hero.vy > 0) {
          // падение: ищем этаж под ногами
          for (let i = 0; i < floors.length; i++) {
            const ff = floors[i];
            const feet = hero.y + hero.h;
            if (feet >= ff.y && feet <= ff.y + 16 &&
                hero.x + hero.w / 2 > ff.x && hero.x - hero.w / 2 < ff.x + ff.w) {
              hero.y = ff.y - hero.h;
              hero.vy = 0;
              hero.state = 'run';
              if (i > hero.floor) {
                hero.floor = i;
                if (i > scoreFloor) {
                  scoreFloor = i;
                  const s = el('jpScore'); if (s) s.textContent = 'этаж ' + (i + 1);
                  if (H()) H().beep(680 + Math.min(400, i * 12), .05);
                }
              } else if (i < hero.floor - 1) {
                hero.floor = i; // сорвался вниз
              } else hero.floor = i;
              break;
            }
          }
          if (hero.y - camY > Hh + 60) {
            over = true;
            finish();
          }
        }
      }
      // камера
      const target = Math.min(0, hero.y - Hh * 0.55);
      camY += (target - camY) * Math.min(1, dt * 6);
    }

    function draw() {
      ctx.fillStyle = '#0b1030';
      ctx.fillRect(0, 0, W, Hh);
      // звёзды-полоски фона
      ctx.fillStyle = '#141c40';
      for (let i = 0; i < 26; i++) {
        const y = ((i * 61 + camY * 0.25) % (Hh + 40)) - 20;
        ctx.fillRect((i * 97) % W, y, 2, 8);
      }
      floors.forEach((f, i) => {
        const y = f.y - camY;
        if (y < -30 || y > Hh + 30) return;
        ctx.fillStyle = i === 0 ? '#27407a' : f.dir ? '#3a2c6e' : '#222a4d';
        ctx.fillRect(f.x, y, f.w, 12);
        ctx.fillStyle = i === 0 ? '#3a5aa0' : f.dir ? '#5b45a0' : '#33406e';
        ctx.fillRect(f.x, y, f.w, 3);
        ctx.fillStyle = '#8b93b8';
        ctx.font = '8px monospace';
        ctx.fillText(String(i + 1), f.x + 3, y + 10);
      });
      // герой
      const hx = hero.x - hero.w / 2, hy = hero.y - camY;
      ctx.fillStyle = '#7ce38b';
      ctx.fillRect(hx, hy, hero.w, hero.h);
      ctx.fillStyle = '#0b1030';
      const eye = hero.dir > 0 ? 1 : -1;
      ctx.fillRect(hx + (eye > 0 ? 8 : 3), hy + 4, 3, 3);
      ctx.fillRect(hx + (eye > 0 ? 3 : 8), hy + 4, 3, 3);
      if (over) {
        ctx.fillStyle = '#04060fbb';
        ctx.fillRect(0, 0, W, Hh);
        ctx.fillStyle = '#ffd166';
        ctx.font = '13px monospace';
        ctx.fillText('Итог: этаж ' + (scoreFloor + 1), W / 2 - 62, Hh / 2);
      }
    }

    let lastTs = 0;
    function loop(ts) {
      const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
      lastTs = ts;
      step(dt);
      draw();
      if (!over) raf = requestAnimationFrame(loop);
    }

    function finish() {
      cancelAnimationFrame(raf);
      const floor = scoreFloor + 1;
      const res = {
        title: '🪜 Прыжки', score: floor * 10, extra: `достигнут этаж ${floor}`,
        coins: 4 + floor * 2, xp: 5 + floor * 2,
        skills: { focus: 2 + floor * 0.3, memory: 1 },
      };
      reward(res);
      const m = el('jpMsg');
      if (m) m.textContent = `Этаж ${floor}! +${res.coins}◉ · +${res.xp} опыта — «В меню», чтобы попробовать снова`;
      if (H()) H().melody([660, 784, 880]);
      draw();
    }

    const btn = el('jpJump');
    if (btn) btn.onclick = jump;
    const cvp = cv;
    cvp.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
    window.__jumpState = () => ({
      floor: hero.floor, x: hero.x, state: hero.state, over,
      nextFloor: floors[hero.floor + 1] ? { x: floors[hero.floor + 1].x, w: floors[hero.floor + 1].w } : null,
    });
    const keyH = e => {
      if (!el('srStageArcade') || !el('srStageArcade').classList.contains('on')) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); }
    };
    window.addEventListener('keydown', keyH);
    onCleanup(() => {
      over = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', keyH);
    });

    reset();
    raf = requestAnimationFrame(loop);
  }

  /* ================= ЛАБИРИНТ ================= */
  function startMaze() {
    const b = body();
    b.innerHTML = `
      <div class="da-top">${backBtn()}<div class="da-gtitle">🌀 Лабиринт: найди выход!</div>
        <div class="da-score" id="mzScore">0 очк.</div></div>
      <div class="da-field"><canvas id="mzCanvas"></canvas>
        <div class="da-pop" id="mzPop" style="display:none">
          <div class="da-pop-box">
            <div class="da-pop-q" id="mzPopQ"></div>
            <div class="da-opts" id="mzPopOpts"></div>
            <div class="da-fb" id="mzPopFb"></div>
          </div>
        </div>
      </div>
      <div class="da-pad">
        <div class="da-dpad">
          <div class="da-btn hole"></div>
          <button class="da-btn" id="mzUp">▲</button>
          <div class="da-btn hole"></div>
          <button class="da-btn" id="mzLeft">◀</button>
          <button class="da-btn acc" id="mzMap">🗺</button>
          <button class="da-btn" id="mzRight">▶</button>
          <div class="da-btn hole"></div>
          <button class="da-btn" id="mzDown">▼</button>
          <div class="da-btn hole"></div>
        </div>
        <div style="flex:1">
          <div class="da-msg" id="mzMsg">ищи ❓ — загадки подскажут направление к выходу 🚪</div>
          <div class="da-msg" id="mzHint" style="color:#7ce38b"></div>
        </div>
      </div>`;
    bindBack();

    const cv = el('mzCanvas'), ctx = cv.getContext('2d');
    const COLS = 15, ROWS = 19;
    let cell = 18, offX = 0, offY = 0, W = 320, Hh = 420, dpr = 1;
    let grid, player, exitCell, riddles, monster, score, steps, solved, hints, stun, hintDir, hintUntil, riddleLeft;
    let paused = false, won = false;

    function resize() {
      const box = cv.parentElement.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(240, Math.round(box.width));
      Hh = Math.max(220, Math.round(box.height - 2));
      cv.width = W * dpr; cv.height = Hh * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = Math.floor(Math.min(W / COLS, Hh / ROWS));
      offX = Math.floor((W - cell * COLS) / 2);
      offY = Math.floor((Hh - cell * ROWS) / 2);
    }

    function genMaze() {
      grid = Array.from({ length: ROWS }, () => Array(COLS).fill(1));
      const stack = [[1, 1]];
      grid[1][1] = 0;
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => {
          const nx = x + dx, ny = y + dy;
          return nx > 0 && ny > 0 && nx < COLS - 1 && ny < ROWS - 1 && grid[ny][nx] === 1;
        });
        if (!dirs.length) { stack.pop(); continue; }
        const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
        grid[y + dy / 2][x + dx / 2] = 0;
        grid[y + dy][x + dx] = 0;
        stack.push([x + dx, y + dy]);
      }
    }

    function pathCells() {
      const out = [];
      for (let y = 1; y < ROWS - 1; y++)
        for (let x = 1; x < COLS - 1; x++)
          if (grid[y][x] === 0) out.push({ x, y });
      return out;
    }

    function farFrom(p, minD) {
      const cells = pathCells().filter(c => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) >= minD);
      return cells.length ? cells[Math.floor(Math.random() * cells.length)] : null;
    }

    function reset() {
      resize();
      genMaze();
      player = { x: 1, y: 1 };
      exitCell = { x: COLS - 2, y: ROWS - 2 };
      grid[exitCell.y][exitCell.x] = 0;
      riddles = [];
      riddleLeft = [...RIDDLES].sort(() => Math.random() - .5);
      for (let i = 0; i < 4; i++) {
        const c = farFrom(player, 5);
        if (c && !(c.x === exitCell.x && c.y === exitCell.y) && !riddles.some(r => r.x === c.x && r.y === c.y)) {
          riddles.push({ x: c.x, y: c.y, done: false });
        }
      }
      const m = farFrom(player, 8);
      monster = m ? { x: m.x, y: m.y } : { x: COLS - 2, y: 1 };
      score = 0; steps = 0; solved = 0; hints = 0; stun = 0;
      hintDir = null; hintUntil = 0; won = false; paused = false;
      const s = el('mzScore'); if (s) s.textContent = '0 очк.';
      const h = el('mzHint'); if (h) h.textContent = '';
      draw();
    }

    function dirWord(dx, dy) {
      if (dy < 0) return 'вверх ⬆';
      if (dy > 0) return 'вниз ⬇';
      if (dx > 0) return 'вправо ➡';
      return 'влево ⬅';
    }

    function bfsNextDir(from, to) {
      const q = [from];
      const prev = new Map();
      prev.set(from.y * COLS + from.x, null);
      while (q.length) {
        const c = q.shift();
        if (c.x === to.x && c.y === to.y) {
          let cur = c;
          while (prev.get(cur.y * COLS + cur.x)) cur = prev.get(cur.y * COLS + cur.x);
          return { dx: cur.x - from.x, dy: cur.y - from.y };
        }
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = c.x + dx, ny = c.y + dy;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || grid[ny][nx] === 1) return;
          const key = ny * COLS + nx;
          if (prev.has(key)) return;
          prev.set(key, c);
          q.push({ x: nx, y: ny });
        });
      }
      return null;
    }

    function move(dx, dy) {
      if (paused || won || stun > 0) {
        if (stun > 0) stun--;
        return;
      }
      const nx = player.x + dx, ny = player.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || grid[ny][nx] === 1) return;
      if (monster && monster.x === nx && monster.y === ny) { bumpMonster(); return; }
      player.x = nx; player.y = ny; steps++;
      score = Math.max(0, score - 0.2);
      // загадка?
      const r = riddles.find(rr => rr.x === nx && rr.y === ny && !rr.done);
      if (r) { askRiddle(r); draw(); return; }
      // выход?
      if (player.x === exitCell.x && player.y === exitCell.y) { win(); return; }
      moveMonster();
      draw();
    }

    function bumpMonster() {
      score = Math.max(0, score - 4);
      stun = 2;
      if (H()) { H().beep(160, .12, 'sawtooth', .05); }
      const m = el('mzMsg');
      if (m) m.textContent = '👹 Чудище преградило путь! Обойди его другим коридором';
      // чудище отходит в другую часть лабиринта — его можно обойти
      const c = farFrom(player, 8);
      if (c) { monster.x = c.x; monster.y = c.y; }
      draw();
    }

    function moveMonster() {
      if (!monster || Math.random() < 0.35) return;
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: monster.x + dx, y: monster.y + dy }))
        .filter(c => c.x > 0 && c.y > 0 && c.x < COLS - 1 && c.y < ROWS - 1 && grid[c.y][c.x] === 0 &&
          !(c.x === player.x && c.y === player.y));
      if (!opts.length) return;
      const dist = c => Math.abs(c.x - player.x) + Math.abs(c.y - player.y);
      opts.sort((a, c) => dist(a) - dist(c));
      const pick = Math.random() < 0.55 ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
      monster.x = pick.x; monster.y = pick.y;
    }

    function askRiddle(r) {
      paused = true;
      const q = riddleLeft.pop() || RIDDLES[0];
      window.__curRiddle = q;
      const pop = el('mzPop'), pq = el('mzPopQ'), po = el('mzPopOpts'), pf = el('mzPopFb');
      pop.style.display = 'flex';
      pq.textContent = '❓ ' + q.q;
      pf.textContent = '';
      po.innerHTML = q.options.map((o, i) => `<button class="da-opt" data-i="${i}">${o}</button>`).join('');
      po.querySelectorAll('.da-opt').forEach(btn => {
        btn.onclick = () => {
          const i = +btn.dataset.i;
          const right = i === q.answer;
          po.querySelectorAll('.da-opt').forEach((x, xi) => {
            x.disabled = true;
            if (xi === q.answer) x.classList.add('right');
            else if (xi === i) x.classList.add('wrong');
            else x.classList.add('dim');
          });
          r.done = true;
          if (right) {
            solved++;
            score += 12;
            const d = bfsNextDir(player, exitCell);
            if (d) {
              hintDir = d; hintUntil = Date.now() + 14000; hints++;
              pf.textContent = '✅ Подсказка: выход — ' + dirWord(d.dx, d.dy) + '!';
              const h = el('mzHint');
              if (h) h.textContent = '🧭 Выход: ' + dirWord(d.dx, d.dy);
            }
            if (H()) H().beep(760, .06);
          } else {
            pf.textContent = '❌ ' + q.comment + ' Продолжай поиск!';
            if (H()) H().beep(220, .08);
          }
          setTimeout(() => {
            pop.style.display = 'none';
            paused = false;
            if (player.x === exitCell.x && player.y === exitCell.y) { win(); return; }
            moveMonster();
            draw();
          }, right ? 900 : 1400);
        };
      });
    }

    function win() {
      won = true;
      const res = {
        title: '🌀 Лабиринт', score: Math.round(score + 30),
        extra: `шагов: ${steps}, загадок решено: ${solved}`,
        coins: 10 + solved * 4, xp: 12 + solved * 3,
        skills: { logic: 3 + solved, memory: 1.5, focus: 1.5 },
      };
      reward(res);
      const m = el('mzMsg');
      if (m) m.textContent = `🚪 Выход найден! +${res.coins}◉ · +${res.xp} опыта`;
      if (H()) H().melody([523, 659, 784, 1046, 1318]);
      draw();
    }

    function draw() {
      ctx.fillStyle = '#0b1030';
      ctx.fillRect(0, 0, W, Hh);
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = offX + x * cell, py = offY + y * cell;
          if (grid[y][x] === 1) {
            ctx.fillStyle = '#222a4d';
            ctx.fillRect(px, py, cell, cell);
            ctx.fillStyle = '#2c3762';
            ctx.fillRect(px, py, cell, 2);
          } else {
            ctx.fillStyle = '#0e1533';
            ctx.fillRect(px, py, cell, cell);
          }
        }
      }
      // выход
      const ex = offX + exitCell.x * cell, ey = offY + exitCell.y * cell;
      const glow = 0.5 + 0.5 * Math.sin(Date.now() / 300);
      ctx.fillStyle = `rgba(124,227,139,${0.25 + glow * 0.35})`;
      ctx.fillRect(ex - 2, ey - 2, cell + 4, cell + 4);
      ctx.fillStyle = '#7ce38b';
      ctx.fillRect(ex + 2, ey + 2, cell - 4, cell - 4);
      ctx.fillStyle = '#0b1030';
      ctx.font = Math.round(cell * 0.7) + 'px serif';
      ctx.fillText('🚪', ex + 1, ey + cell - 3);

      // загадки
      riddles.forEach(r => {
        if (r.done) return;
        const px = offX + r.x * cell, py = offY + r.y * cell;
        ctx.fillStyle = '#ffd166';
        ctx.font = Math.round(cell * 0.75) + 'px serif';
        ctx.fillText('❓', px + 1, py + cell - 3);
      });

      // подсказка-стрелка
      if (hintDir && Date.now() < hintUntil) {
        const px = offX + player.x * cell + cell / 2, py = offY + player.y * cell + cell / 2;
        ctx.strokeStyle = '#7ce38b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + hintDir.dx * cell * 0.9, py + hintDir.dy * cell * 0.9);
        ctx.stroke();
        const h = el('mzHint');
        if (h && Date.now() >= hintUntil - 100) h.textContent = '';
      } else if (hintDir && Date.now() >= hintUntil) {
        hintDir = null;
        const h = el('mzHint'); if (h) h.textContent = '';
      }

      // чудище
      if (monster) {
        const mx = offX + monster.x * cell, my = offY + monster.y * cell;
        ctx.fillStyle = '#b44fd6';
        ctx.fillRect(mx + 1, my + 1, cell - 2, cell - 2);
        ctx.fillStyle = '#fff';
        ctx.fillRect(mx + cell * 0.2, my + cell * 0.25, cell * 0.18, cell * 0.18);
        ctx.fillRect(mx + cell * 0.6, my + cell * 0.25, cell * 0.18, cell * 0.18);
      }

      // игрок
      const px = offX + player.x * cell, py = offY + player.y * cell;
      ctx.fillStyle = stun > 0 ? '#ffd166' : '#6bc7ff';
      ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
      ctx.fillStyle = '#0b1030';
      ctx.fillRect(px + cell * 0.25, py + cell * 0.3, 2, 2);
      ctx.fillRect(px + cell * 0.6, py + cell * 0.3, 2, 2);

      if (won) {
        ctx.fillStyle = '#04060fbb';
        ctx.fillRect(0, 0, W, Hh);
        ctx.fillStyle = '#7ce38b';
        ctx.font = '14px monospace';
        ctx.fillText('🚪 Ты выбрался!', W / 2 - 66, Hh / 2);
      }
    }

    // управление
    const bind = (id, dx, dy) => {
      const btn = el(id);
      if (btn) btn.onclick = () => move(dx, dy);
    };
    bind('mzUp', 0, -1); bind('mzDown', 0, 1); bind('mzLeft', -1, 0); bind('mzRight', 1, 0);
    const mapBtn = el('mzMap');
    if (mapBtn) mapBtn.onclick = () => {
      const d = bfsNextDir(player, exitCell);
      const m = el('mzMsg');
      if (m) m.textContent = d ? '🗺 Похоже, выход — ' + dirWord(d.dx, d.dy) : '🗺 выход где-то рядом…';
      if (H()) H().beep(520, .05);
    };

    // свайпы
    let tsx = 0, tsy = 0;
    const tStart = e => { tsx = e.clientX; tsy = e.clientY; };
    const tEnd = e => {
      const dx = e.clientX - tsx, dy = e.clientY - tsy;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
      else move(0, dy > 0 ? 1 : -1);
    };
    cv.addEventListener('pointerdown', tStart);
    cv.addEventListener('pointerup', tEnd);

    const keyH = e => {
      if (!el('srStageArcade') || !el('srStageArcade').classList.contains('on')) return;
      const map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (map[e.key]) { e.preventDefault(); move(...map[e.key]); }
    };
    window.addEventListener('keydown', keyH);
    onCleanup(() => window.removeEventListener('keydown', keyH));

    // лёгкая анимация (свечение выхода)
    let raf = 0;
    const loop = () => { if (!won) draw(); raf = requestAnimationFrame(loop); };
    onCleanup(() => cancelAnimationFrame(raf));

    // отладочный доступ к состоянию (для автотестов)
    window.__mazeState = () => ({
      grid, player: { ...player }, exit: { ...exitCell },
      monster: monster ? { ...monster } : null,
      riddles: riddles.map(r => ({ ...r })), won, score, steps, solved,
    });

    reset();
    raf = requestAnimationFrame(loop);
  }

  /* ================= ТЕТРИС ВО СНЕ ================= */
  function startTetris() {
    const b = body();
    b.innerHTML = `
      <div class="da-top">${backBtn()}<div class="da-gtitle">🟥 Тетрис во сне</div></div>
      <div class="da-result">
        <div class="line">Запускаем тетрис…</div>
        <div class="hint">Играй как обычно: линии собираются, сон становится ярче.<br>
        «Закончить» вернёт в Мир сна.</div>
      </div>`;
    bindBack();
    const ov = el('gameOverlay');
    const fin = el('tgFinish');
    const oldFin = fin ? fin.onclick : null;
    if (ov) ov.classList.add('on');
    // «😴» ПОВЕРХ игры: оверлей игры (z-index 85) перекрывает кнопки сна (ov сна z-70).
    if (ov && !el('daEndFloat')) {
      const fl = document.createElement('button');
      fl.id = 'daEndFloat';
      fl.className = 'da-end-float';
      fl.title = 'Завершить сон';
      fl.textContent = '😴';
      fl.onclick = () => endSleepNow();
      ov.appendChild(fl);
    }
    const dropFloat = () => { const f = el('daEndFloat'); if (f) f.remove(); };
    if (fin) fin.onclick = () => { if (window.TetrisGame) TetrisGame.close(); };
    if (!window.TetrisGame) {
      dropFloat();
      if (ov) ov.classList.remove('on');
      open();
      return;
    }
    TetrisGame.open({
      onScore: () => {},
      onEnd: (res) => {
        dropFloat();
        if (fin) fin.onclick = oldFin;
        if (ov) ov.classList.remove('on');
        const sc = (res && res.score) || 0, ln = (res && res.lines) || 0;
        reward({
          title: '🟥 Тетрис во сне', score: sc, extra: `линий собрано: ${ln}`,
          coins: 4 + Math.floor(sc / 60), xp: 5 + Math.floor(sc / 120),
          skills: { logic: 1.5 + ln * 0.4, focus: 1.5 + ln * 0.3 },
        });
        const so = el('sleepOverlay');
        if (so && so.classList.contains('on')) open();
      },
    });
    onCleanup(() => {
      dropFloat();
      if (window.TetrisGame && TetrisGame.isRunning && TetrisGame.isRunning()) TetrisGame.close();
    });
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.DreamArcade = {
    open,
    start,
    _state: () => ({ cleanups: cleanups.length }),
    _maze: () => window.__mazeState ? window.__mazeState() : null,
  };
})();

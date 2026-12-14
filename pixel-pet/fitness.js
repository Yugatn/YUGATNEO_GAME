/* =========================================================
   ЗДОРОВЬЕ: зарядка, йога (движения + викторина), школа
   window.Fitness — зарядка и йога
   window.School  — задания и вопросы по возрасту
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  /* ================= ОБЩЕЕ ================= */
  const EX = [
    { id: 'jumping',  name: 'Прыжки на месте', icon: '🤸', move: 'jump',  reps: 10, note: 'разогревает мышцы и суставы' },
    { id: 'squats',   name: 'Приседания',      icon: '🏋', move: 'squat', reps: 8,  note: 'укрепляет ноги и спину' },
    { id: 'stretch',  name: 'Наклоны',         icon: '🙆', move: 'bend',  reps: 6,  note: 'растягивает спину' },
    { id: 'arms',     name: 'Вращения руками', icon: '💪', move: 'arms',  reps: 8,  note: 'разогревает плечи' },
  ];

  const YOGA = [
    { id: 'tree',    name: 'Поза дерева',     icon: '🌳', move: 'tree',  note: 'баланс и устойчивость' },
    { id: 'cobra',   name: 'Кобра',           icon: '🐍', move: 'cobra', note: 'раскрывает грудную клетку' },
    { id: 'child',   name: 'Поза ребёнка',    icon: '🧎', move: 'child', note: 'расслабляет поясницу' },
    { id: 'warrior', name: 'Воин',            icon: '⚔️', move: 'warrior', note: 'сила ног и уверенность' },
    { id: 'cat',     name: 'Кошка-корова',    icon: '🐈', move: 'cat',   note: 'гибкость позвоночника' },
    { id: 'corpse',  name: 'Шавасана',        icon: '😌', move: 'flat',  note: 'полное расслабление' },
  ];

  /* ================= ЗАРЯДКА ================= */
  const fitness = { open: false, step: 0, timer: 0, ex: null, taps: 0 };

  function openFitness() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    if (open._busy) return;
    open._busy = true;
    setTimeout(() => { open._busy = false; }, 400);

    fitness.open = true;
    fitness.step = 0;
    fitness.taps = 0;
    fitness._done = false;
    const ov = el('fitOverlay');
    if (!ov) return;
    ov.classList.add('on');
    el('fitStage').className = 'fit-stage';
    ov.querySelector('.fit-title').textContent = '💪 Утренняя зарядка';
    el('fitStage').innerHTML = `
      <svg class="fit-pet" id="fitPet" viewBox="0 0 24 19" shape-rendering="crispEdges"></svg>
      <div class="fit-mat"></div>
      <div class="fit-bubble" id="fitBubble">Готов? Начинаем!</div>`;
    H().paintTo(el('fitPet'), pet, 'happy');
    renderFitnessStep();
    startTimer();
  }

  function renderFitnessStep() {
    const box = el('fitControls');
    if (!box) return;
    if (fitness.step >= EX.length) { finishFitness(); return; }
    const ex = EX[fitness.step];
    fitness.ex = ex;
    fitness.taps = 0;
    box.innerHTML = `
      <div class="fit-ex">
        <span class="fit-ex-ic">${ex.icon}</span>
        <div class="fit-ex-meta">
          <div class="fit-ex-name">${ex.name}</div>
          <div class="muted small">${ex.note}</div>
        </div>
        <span class="fit-count" id="fitCount">0/${ex.reps}</span>
      </div>
      <button class="btn primary fit-do" id="fitDo">Делать упражнение</button>`;
    el('fitDo').onclick = doRep;
    el('fitStage').classList.remove('m-jump', 'm-squat', 'm-bend', 'm-arms');
    el('fitStage').classList.add('m-' + ex.move);
  }

  function doRep() {
    if (!fitness.ex) return;
    fitness.taps++;
    const c = el('fitCount');
    if (c) c.textContent = `${fitness.taps}/${fitness.ex.reps}`;
    H().beep(560 + fitness.taps * 30, .04);
    H().floatFxAt('#fitPet', ['💪', '✨', '🔥'][fitness.taps % 3]);
    if (fitness.taps >= fitness.ex.reps) {
      fitness.step++;
      H().melody([659, 880]);
      if (fitness.step >= EX.length) setTimeout(() => finishFitness(), 350);
      else setTimeout(renderFitnessStep, 400);
    }
  }

  function startTimer() {
    clearInterval(fitness.timer);
    let left = 90;
    const tEl = el('fitTime');
    fitness.timer = setInterval(() => {
      left--;
      if (tEl) tEl.textContent = left + 'с';
      if (left <= 0) finishFitness(true);
    }, 1000);
    if (tEl) tEl.textContent = left + 'с';
  }

  function finishFitness(timeout) {
    if (fitness._done) return;
    fitness._done = true;
    setTimeout(() => { fitness._done = false; }, 1500);
    clearInterval(fitness.timer);
    fitness.open = false;
    const pet = H().getPet();
    const done = fitness.step;
    const ov = el('fitOverlay');
    if (ov) ov.classList.remove('on');

    if (done === 0) { H().toast('Зарядка отменена'); return; }

    const good = done >= 3;
    H().addStat('energy', good ? 6 : 2);
    H().addStat('mood', good ? 8 : 3);
    H().addXp(6 + done * 3);
    H().addCoins(4 + done * 2);
    if (window.Skills) { Skills.addSkill(pet, 'focus', 2 + done); Skills.addSkill(pet, 'memory', done); }
    if (window.Growth) {
      Growth.addHabit(pet, 'fitness', 22);
      Growth.healthy(pet, 4, -8);
      Growth.touchAttention(pet, 2);
    }
    H().logSay(`Зарядка: ${done} из ${EX.length} упражнений` + (timeout ? ' (по времени)' : '') + '.');
    H().toast(good ? 'Зарядка сделана 💪' : 'Немного размялись');
    if (window.Praise && good) Praise.fire('fitness', pet);
    H().save(true);
    H().renderAll();
    if (window.School) School.maybeMorningQuestion(good);
  }

  /* ================= ЙОГА ================= */
  const yoga = { open: false, idx: 0, timer: 0, learned: {} };

  function openYoga() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    if (!pet.yogaUnlocked) {
      H().modal('🧘 Йога', 'Чтобы заниматься йогой, нужно сначала изучить основы в интернете.<br><br>' +
        'Открыть «Интернет» и пройти урок?',
        [{ label: 'Позже' }, { label: 'Учить йогу', primary: true, onClick: () => openInternet() }]);
      return;
    }
    yoga.open = true;
    yoga.idx = 0;
    yoga._done = false;
    const ov = el('fitOverlay');
    if (!ov) return;
    ov.classList.add('on');
    el('fitStage').className = 'fit-stage';
    ov.querySelector('.fit-title').textContent = '🧘 Йога';
    el('fitStage').innerHTML = `
      <svg class="fit-pet" id="fitPet" viewBox="0 0 24 19" shape-rendering="crispEdges"></svg>
      <div class="fit-mat yoga"></div>
      <div class="fit-bubble" id="fitBubble">Дышим спокойно…</div>`;
    H().paintTo(el('fitPet'), pet, 'happy');
    renderYogaStep();
    startYogaTimer();
  }

  function renderYogaStep() {
    const box = el('fitControls');
    if (!box) return;
    if (yoga.idx >= YOGA.length) { finishYoga(); return; }
    const y = YOGA[yoga.idx];
    box.innerHTML = `
      <div class="fit-ex">
        <span class="fit-ex-ic">${y.icon}</span>
        <div class="fit-ex-meta">
          <div class="fit-ex-name">${y.name}</div>
          <div class="muted small">${y.note}</div>
        </div>
        <span class="fit-count">${yoga.idx + 1}/${YOGA.length}</span>
      </div>
      <button class="btn primary fit-do" id="fitDo">Встать в позу</button>`;
    el('fitDo').onclick = () => {
      H().beep(520, .06);
      H().floatFxAt('#fitPet', '🌿');
      el('fitStage').classList.remove(...['m-tree','m-cobra','m-child','m-warrior','m-cat','m-flat']);
      el('fitStage').classList.add('m-' + y.move);
      const b = el('fitBubble');
      if (b) b.textContent = y.name + ' — держим дыхание';
      yoga.idx++;
      setTimeout(() => { if (yoga.idx >= YOGA.length) finishYoga(); else renderYogaStep(); }, 1600);
    };
    const stage = el('fitStage');
    if (stage) {
      stage.classList.remove(...['m-tree','m-cobra','m-child','m-warrior','m-cat','m-flat']);
      stage.classList.add('m-' + y.move);
    }
  }

  function startYogaTimer() {
    clearInterval(yoga.timer);
    let left = 120;
    const tEl = el('fitTime');
    yoga.timer = setInterval(() => {
      left--;
      if (tEl) tEl.textContent = left + 'с';
      if (left <= 0) finishYoga(true);
    }, 1000);
    if (tEl) tEl.textContent = left + 'с';
  }

  function finishYoga(timeout) {
    if (yoga._done) return;
    yoga._done = true;
    setTimeout(() => { yoga._done = false; }, 1500);
    clearInterval(yoga.timer);
    yoga.open = false;
    const pet = H().getPet();
    const done = yoga.idx;
    const ov = el('fitOverlay');
    if (ov) ov.classList.remove('on');
    if (done === 0) { H().toast('Йога отменена'); return; }

    H().addStat('mood', 6 + done);
    H().addStat('energy', 3);
    H().addXp(5 + done * 2);
    if (window.Skills) { Skills.addSkill(pet, 'focus', 3 + done); Skills.addSkill(pet, 'empathy', 2); }
    if (window.Growth) {
      Growth.addHabit(pet, 'yoga', 20);
      Growth.healthy(pet, 5, -14);
    }
    H().logSay(`Йога: ${done} поз. Стресс снизился, здоровье укрепилось.`);
    H().toast('Йога: спокойствие и гибкость 🧘');
    if (window.Praise) Praise.fire('yoga', pet);
    H().save(true);
    H().renderAll();
    if (!timeout && done >= 4) H().modal('🧘 Йога завершена',
      `Питомец прошёл ${done} поз. Стресс снизился, здоровье укрепилось.<br><br>
       <span class="muted small">Регулярная йога формирует привычку и защищает здоровье.</span>`,
      [{ label: 'Намасте 🙏', primary: true }]);
  }

  /* ================= ШКОЛА =================
     Задачи по возрасту: счёт, логика, вопросы по миру.
     Уровень интеллекта (средний навык) влияет на награды.
  ================================================= */
  const TASKS = {
    easy: [
      { q: 'Сколько будет 3 + 4?', a: ['6', '7', '9'], ok: 1 },
      { q: 'Какое слово лишнее: яблоко, груша, морковь?', a: ['яблоко', 'груша', 'морковь'], ok: 2 },
      { q: 'Сколько лап у кошки?', a: ['2', '4', '6'], ok: 1 },
      { q: 'Что нужно делать перед едой?', a: ['Мыть руки', 'Прыгать', 'Спать'], ok: 0 },
      { q: 'Сколько дней в неделе?', a: ['5', '7', '10'], ok: 1 },
      { q: 'Какое время года самое холодное?', a: ['Лето', 'Зима', 'Весна'], ok: 1 },
    ],
    mid: [
      { q: '7 × 8 = ?', a: ['54', '56', '64'], ok: 1 },
      { q: 'Продолжи: 2, 4, 8, 16, ?', a: ['24', '32', '20'], ok: 1 },
      { q: 'Столица России?', a: ['Москва', 'Париж', 'Берлин'], ok: 0 },
      { q: 'Сколько минут в часе?', a: ['60', '100', '30'], ok: 0 },
      { q: 'Какое вещество нужно растениям для роста?', a: ['Свет', 'Соль', 'Песок'], ok: 0 },
      { q: 'Что тяжелее: килограмм ваты или железа?', a: ['Вата', 'Железо', 'Одинаково'], ok: 2 },
    ],
    hard: [
      { q: 'Сколько градусов в прямом угле?', a: ['45', '90', '180'], ok: 1 },
      { q: 'Кто написал «Евгения Онегина»?', a: ['Пушкин', 'Толстой', 'Гоголь'], ok: 0 },
      { q: 'Формула площади круга?', a: ['2πr', 'πr²', 'πd'], ok: 1 },
      { q: 'Что такое ДНК?', a: ['Молекула наследственности', 'Витамин', 'Гормон'], ok: 0 },
      { q: 'Сколько планет в Солнечной системе?', a: ['7', '8', '9'], ok: 1 },
      { q: 'Что разрушает алкоголь в первую очередь?', a: ['Кора головного мозга', 'Ногти', 'Волосы'], ok: 0 },
    ],
  };

  const school = { session: null };

  function openSchool() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    if (!pet.created) return;
    const g = window.Growth ? Growth.periodOf(pet) : null;
    const allowed = ['school', 'teen', 'youth', 'adult', 'maturity'].includes(g && g.id);
    if (!allowed) {
      H().toast('Школа откроется в школьном возрасте (этап «Подросток»)');
      return;
    }
    startSchoolSession();
  }

  function startSchoolSession() {
    const pet = H().getPet();
    const lvl = window.Growth ? Growth.periodIndex(pet) : 2;
    const pool = lvl <= 2 ? TASKS.easy : lvl === 3 ? TASKS.mid : TASKS.hard;
    const picks = pool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    school.session = { picks, i: 0, correct: 0 };
    renderSchoolStep();
  }

  function renderSchoolStep() {
    const s = school.session;
    if (!s) return;
    const ov = el('schoolOverlay');
    if (!ov) return;
    ov.classList.add('on');
    if (s.i >= s.picks.length) return finishSchool();
    const t = s.picks[s.i];
    const body = el('schoolBody');
    body.innerHTML = `
      <div class="school-progress">${s.i + 1} / ${s.picks.length}</div>
      <div class="school-q">${t.q}</div>
      <div class="school-opts">${t.a.map((a, i) =>
        `<button class="school-opt" data-i="${i}">${a}</button>`).join('')}</div>`;
    body.querySelectorAll('.school-opt').forEach(b => {
      b.onclick = () => answerSchool(Number(b.dataset.i), t);
    });
  }

  function answerSchool(i, t) {
    const s = school.session;
    const ok = i === t.ok;
    if (ok) { s.correct++; H().beep(880, .06); }
    else H().beep(220, .12, 'sawtooth');
    el('schoolBody').querySelectorAll('.school-opt').forEach(b => {
      b.disabled = true;
      if (Number(b.dataset.i) === t.ok) b.classList.add('right');
      else if (Number(b.dataset.i) === i) b.classList.add('wrong');
    });
    setTimeout(() => { s.i++; renderSchoolStep(); }, 700);
  }

  function finishSchool() {
    const s = school.session;
    const pet = H().getPet();
    const ov = el('schoolOverlay');
    if (ov) ov.classList.remove('on');
    if (!s) return;
    school.session = null;

    const coins = 6 + s.correct * 4;
    const xp = 8 + s.correct * 6;
    H().addCoins(coins);
    H().addXp(xp);
    if (window.Skills) {
      Skills.addSkill(pet, 'logic', 2 + s.correct * 1.5);
      Skills.addSkill(pet, 'memory', 1 + s.correct);
    }
    if (window.Growth) {
      Growth.addHabit(pet, 'reading', 16);
      Growth.touchAttention(pet, 2);
      Growth.healthy(pet, 1, -3);
    }
    pet.schoolWins = (pet.schoolWins || 0) + s.correct;
    if (!pet.schoolMarks) pet.schoolMarks = [];
    if (s.correct === s.picks.length) {
      pet.schoolMarks.push({ t: Date.now(), mark: 'отлично' });
      H().modal('🎒 Отличная работа!',
        `Все ${s.picks.length} задания решены. +${coins}◉ +${xp} опыта.<br><br>
         <span class="muted small">За успехи в школе дают награды — они помогут в университете и на работе.</span>`,
        [{ label: 'Супер!', primary: true }]);
    } else {
      H().toast(`Школа: ${s.correct} из ${s.picks.length} · +${coins}◉`);
    }
    H().logSay(`Школа: ${s.correct} из ${s.picks.length} верно, +${coins}◉.`);
    if (window.Praise && s.correct >= Math.ceil(s.picks.length / 2)) Praise.fire('school', pet);
    H().save(true);
    H().renderAll();
  }

  // утренний вопрос после зарядки
  function maybeMorningQuestion(good) {
    if (!good) return;
    const pet = H().getPet();
    if (!pet || pet.sleeping) return;
    const bank = [
      { q: 'Сколько минут в день полезно двигаться?', a: ['5', '30–60', '240'], ok: 1 },
      { q: 'Что полезнее перед сном?', a: ['Растяжка', 'Кофе', 'Телефон'], ok: 0 },
      { q: 'Зачем нужна разминка?', a: ['Разогреть мышцы', 'Чтобы устать', 'Просто так'], ok: 0 },
    ];
    const t = bank[Math.floor(Math.random() * bank.length)];
    setTimeout(() => {
      H().modal('💪 Вопрос от тренера', t.q, [
        ...t.a.map((a, i) => ({ label: a, onClick: () => {
          if (i === t.ok) { H().addCoins(5); H().addXp(5); H().toast('Верно! +5◉'); }
          else H().toast('Не совсем — правильный ответ: ' + t.a[t.ok]);
        } })),
      ]);
    }, 1200);
  }

  /* ================= ИНТЕРНЕТ: изучение йоги ================= */
  function openInternet() {
    const pet = H().getPet();
    const ov = el('netOverlay');
    if (!ov) return;
    ov.classList.add('on');
    renderInternet();
  }

  function renderInternet() {
    const pet = H().getPet();
    const body = el('netBody');
    if (!body) return;
    const yogaLessons = [
      { id: 'y1', name: 'Дыхание и осанка', text: 'Дыши носом, спина прямая. Вдох 4 секунды, выдох 4.' },
      { id: 'y2', name: 'Поза дерева', text: 'Стой на одной ноге, стопа у колена, ладони вместе. Держи баланс.' },
      { id: 'y3', name: 'Кобра', text: 'Лёжа на животе, поднимай грудь руками. Не запрокидывай шею.' },
      { id: 'y4', name: 'Поза ребёнка', text: 'Сядь на пятки, тянись руками вперёд, лоб на коврике.' },
      { id: 'y5', name: 'Воин', text: 'Широкая стойка, руки в стороны, смотри вперёд. Дыши ровно.' },
      { id: 'y6', name: 'Шавасана', text: 'Ляг на спину, руки вдоль тела, расслабь всё тело на 5 минут.' },
    ];
    body.innerHTML = `
      <div class="net-head">
        <span class="net-logo">🌐</span>
        <span class="net-url">yoga.pixel/learn</span>
      </div>
      <div class="net-lessons">${yogaLessons.map(l => `
        <button class="net-lesson" data-lesson="${l.id}">
          <span class="net-l-name">${l.name}</span>
          <span class="net-l-text">${l.text}</span>
          <span class="net-l-state">${pet.yogaLearned && pet.yogaLearned[l.id] ? '✓ изучено' : 'изучить'}</span>
        </button>`).join('')}
      </div>
      <div class="net-actions">
        <button class="btn primary" id="netQuiz">🧠 Проверить знания</button>
        <button class="btn" id="netClose">Закрыть</button>
      </div>`;

    body.querySelectorAll('[data-lesson]').forEach(b => {
      b.onclick = () => {
        pet.yogaLearned = pet.yogaLearned || {};
        const id = b.dataset.lesson;
        if (pet.yogaLearned[id]) return;
        pet.yogaLearned[id] = true;
        H().beep(760, .05);
        H().toast('Урок изучен ✨');
        if (window.Skills) Skills.addSkill(pet, 'focus', 1);
        H().save(true);
        renderInternet();
        const all = yogaLessons.every(l => pet.yogaLearned[l.id]);
        if (all && !pet.yogaUnlocked) {
          pet.yogaUnlocked = true;
          H().modal('🧘 Йога открыта!',
            'Все уроки изучены. Теперь можно заниматься йогой — коврик уже ждёт.<br><br>' +
            '<span class="muted small">Йога снижает стресс и укрепляет здоровье.</span>',
            [{ label: 'Начать', primary: true, onClick: () => openYoga() }]);
          H().save(true);
        }
      };
    });
    el('netQuiz').onclick = startYogaQuiz;
    el('netClose').onclick = () => { el('netOverlay').classList.remove('on'); H().renderAll(); };
  }

  /* ---------- викторина по йоге и зарядке ---------- */
  const QUIZ = [
    { q: 'Сколько поз в классической утренней йоге достаточно новичку?', a: ['1', '4–6', '20'], ok: 1 },
    { q: 'Зачем нужна шавасана?', a: ['Расслабиться', 'Накачать мышцы', 'Согреться'], ok: 0 },
    { q: 'Как дышать в позе дерева?', a: ['Задерживать', 'Ровно и глубоко', 'Часто'], ok: 1 },
    { q: 'Что делает разминка перед упражнениями?', a: ['Разогревает мышцы', 'Охлаждает', 'Ничего'], ok: 0 },
    { q: 'Сколько минут двигаться в день — рекомендация ВОЗ?', a: ['5', '30–60', '180'], ok: 1 },
    { q: 'Что полезнее для спины?', a: ['Поза ребёнка', 'Долго сидеть', 'Тяжёлый рюкзак'], ok: 0 },
    { q: 'Что разрушает алкоголь?', a: ['Кору мозга', 'Ногти', 'Зрение только'], ok: 0 },
    { q: 'Сигареты повреждают...', a: ['ДНК и лёгкие', 'Только волосы', 'Ничего'], ok: 0 },
  ];

  function startYogaQuiz() {
    const picks = QUIZ.slice().sort(() => Math.random() - 0.5).slice(0, 4);
    let i = 0, correct = 0;
    const body = el('netBody');
    const show = () => {
      if (i >= picks.length) return done();
      const t = picks[i];
      body.innerHTML = `
        <div class="net-head"><span class="net-logo">🧠</span><span class="net-url">quiz · ${i + 1}/${picks.length}</span></div>
        <div class="school-q">${t.q}</div>
        <div class="school-opts">${t.a.map((a, k) => `<button class="school-opt" data-i="${k}">${a}</button>`).join('')}</div>`;
      body.querySelectorAll('.school-opt').forEach(b => {
        b.onclick = () => {
          const ok = Number(b.dataset.i) === t.ok;
          if (ok) { correct++; H().beep(880, .06); } else H().beep(220, .12, 'sawtooth');
          body.querySelectorAll('.school-opt').forEach(x => {
            x.disabled = true;
            if (Number(x.dataset.i) === t.ok) x.classList.add('right');
            else if (x === b) x.classList.add('wrong');
          });
          i++;
          setTimeout(show, 700);
        };
      });
    };
    const done = () => {
      const pet = H().getPet();
      H().addCoins(4 + correct * 3);
      H().addXp(5 + correct * 4);
      if (window.Skills) Skills.addSkill(pet, 'memory', 1 + correct);
      if (correct >= picks.length) {
        pet.yogaUnlocked = true;
        H().toast('Отлично! Йога доступна 🧘');
      }
      renderInternet();
      H().save(true);
      H().renderAll();
    };
    show();
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.Fitness = {
    exercises: EX, yoga: YOGA,
    open: openFitness,
    openYoga,
    isBusy: () => fitness.open || yoga.open,
    _state: () => ({ fit: fitness.open, yoga: yoga.open, step: fitness.step, taps: fitness.taps, yidx: yoga.idx }),
  };

  window.School = {
    tasks: TASKS,
    open: openSchool,
    maybeMorningQuestion,
    openInternet,
    isOpen: () => !!school.session,
    _session: () => school.session,
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-fit], [data-net]').forEach(b => {
      b.onclick = () => {
        if (b.dataset.fit === 'overlay') el('fitOverlay').classList.remove('on');
        if (b.dataset.net === 'overlay') el('netOverlay').classList.remove('on');
      };
    });
  });
})();

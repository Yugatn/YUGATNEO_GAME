/* =========================================================
   ПОДСКАЗКИ ПО РАЗВИТИЮ
   Питомец сам подсказывает, что важно сделать на этом этапе
   window.Hints
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  // проверки: условия «что сейчас нужно»
  function gather(pet) {
    const out = [];
    const per = window.Growth ? Growth.periodOf(pet) : null;
    const perId = per ? per.id : 'early';
    const st = pet.stats;
    const sk = pet.skills || {};
    const habits = pet.habits || {};
    const b = pet.balance ? pet.balance : null;
    const house = window.House ? House.ensure(pet) : null;
    const dirty = house ? House.dirtyCount(pet) : 0;

    // базовые потребности
    if (st.hunger < 35) out.push({ id: 'hunger', icon: '🍎', text: 'Питомец голоден — покорми или приготовь что-нибудь', act: 'feed', prio: 10 });
    if (st.energy < 30) out.push({ id: 'energy', icon: '⚡', text: 'Мало сил — стоит поспать', act: 'sleep', prio: 9 });
    if (st.clean < 35) out.push({ id: 'clean', icon: '🫧', text: 'Пора помыться', act: 'clean', prio: 8 });
    if (st.mood < 30) out.push({ id: 'mood', icon: '🎈', text: 'Настроение низкое — погладь или погуляй', act: 'pet', prio: 9 });
    if (dirty > 0) out.push({ id: 'dirty', icon: '🧹', text: `В ${dirty} комнат${dirty === 1 ? 'е' : 'ах'} пора убирать — дисциплина растёт от регулярности`, act: 'cleanup', prio: 7 });
    if (b && Balance.isSick(pet)) out.push({ id: 'sick', icon: '🤒', text: 'Переел(а): полежи, не корми пока — мера важна', act: null, prio: 11 });
    if (b && b.addiction >= 40) out.push({ id: 'addict', icon: '🚨', text: 'Слишком много игр — интеллект снижается. Почитай или погуляй', act: 'internet', prio: 8 });
    if (b && b.metabolism < 50) out.push({ id: 'metab', icon: '🥗', text: 'Обмен веществ замедлился — побольше овощей и рыбы', act: 'cook', prio: 6 });

    // развитие по периодам
    if (perId === 'infancy') {
      out.push({ id: 'p-love', icon: '💗', text: 'Младенцу важнее всего внимание: гладь и корми почаще', act: 'pet', prio: 5 });
    }
    if (perId === 'early') {
      out.push({ id: 'p-play', icon: '🧸', text: 'Раннее детство — время игры: «Играть» и простые загадки', act: 'play', prio: 5 });
    }
    if (perId === 'school') {
      out.push({ id: 'p-school', icon: '🎒', text: 'Школьнику нужны задачи: школа держит интеллект в тонусе', act: 'school', prio: 5 });
      if ((sk.logic || 0) < 30) out.push({ id: 'p-logic', icon: '🧠', text: 'Логика ниже 30 — шахматы и судоку помогут', act: 'play', prio: 4 });
    }
    if (perId === 'teen') {
      out.push({ id: 'p-friends', icon: '👋', text: 'Подростку важны друзья: знакомься и общайся', act: 'meet', prio: 5 });
      out.push({ id: 'p-sport', icon: '💪', text: 'Спорт формирует привычку — зарядка каждый день', act: 'fitness', prio: 4 });
    }
    if (['youth', 'adult', 'maturity'].includes(perId)) {
      if (!pet.career || !pet.career.job) out.push({ id: 'p-job', icon: '💼', text: 'Пора выбрать профессию — открой «Работа»', act: 'work', prio: 6 });
      if (pet.coins < 25 && window.NetJob) out.push({ id: 'p-money', icon: '💻', text: 'Мало монет — можно заработать онлайн (игры и приложения)', act: 'netjob', prio: 6 });
      if (!pet.family && perId !== 'youth') out.push({ id: 'p-family', icon: '💍', text: 'Можно создать семью, если есть близкий друг', act: 'family', prio: 3 });
    }
    if (perId === 'youth') {
      out.push({ id: 'p-path', icon: '🎓', text: 'Юность — выбор пути: навыки и профессия решают будущее', act: 'work', prio: 4 });
    }

    // привычки
    if ((habits.fitness || 0) < 20) out.push({ id: 'h-fit', icon: '🏃', text: 'Зарядка ещё не привычка — начни с 5 минут', act: 'fitness', prio: 3 });
    if ((habits.yoga || 0) < 20 && pet.yogaUnlocked) out.push({ id: 'h-yoga', icon: '🧘', text: 'Йога снижает стресс — позанимайся сегодня', act: 'yoga', prio: 3 });
    if ((habits.discipline || 0) < 20) out.push({ id: 'h-disc', icon: '🧹', text: 'Уборка и план дня формируют дисциплинированность', act: 'planner', prio: 3 });

    // обучение
    if (!pet.yogaUnlocked && perId !== 'infancy') out.push({ id: 'h-learn', icon: '🌐', text: 'Изучи йогу в Интернете — появится новый вид занятия', act: 'internet', prio: 2 });

    // план дня
    if (window.Planner) {
      const c = Planner.completion(0);
      if (!c.total) out.push({ id: 'plan', icon: '🗓', text: 'Собери план дня — так проще ничего не забыть', act: 'planner', prio: 2 });
    }

    out.sort((a, b2) => b2.prio - a.prio);
    return out;
  }

  function top(pet) {
    const list = gather(pet || H().getPet());
    return list[0] || null;
  }

  function render() {
    const host = el('hintCard');
    if (!host) return;
    const pet = H().getPet();
    const list = gather(pet).slice(0, 3);
    if (!list.length) {
      host.innerHTML = `<div class="hint-empty">✨ Всё в порядке: потребности закрыты, привычки растут.</div>`;
      return;
    }
    host.innerHTML = list.map((h, i) => `
      <div class="hint-row${i === 0 ? ' main' : ''}">
        <span class="hint-ic">${h.icon}</span>
        <span class="hint-tx">${h.text}</span>
        ${h.act ? `<button class="pmini hint-go" data-hint-act="${h.act}">›</button>` : ''}
      </div>`).join('');
    host.querySelectorAll('[data-hint-act]').forEach(b => {
      b.onclick = () => run(b.dataset.hintAct);
    });
  }

  function run(action) {
    const pet = H().getPet();
    switch (action) {
      case 'feed': H().actions.feed && H().actions.feed(); break;
      case 'sleep': H().actions.sleepPrompt && H().actions.sleepPrompt(); break;
      case 'clean': H().actions.clean && H().actions.clean(); break;
      case 'pet': H().actions.play && H().actions.play(); break;
      case 'cook': if (window.Food) Food.openCook(); break;
      case 'play': if (window.Skills) Skills.startGame('riddle'); break;
      case 'school': if (window.School) School.open(); break;
      case 'internet': if (window.School) School.openInternet(); break;
      case 'fitness': if (window.Fitness) Fitness.open(); break;
      case 'yoga': if (window.Fitness) Fitness.openYoga(); break;
      case 'meet': if (window.Friend) Friend.meet(); break;
      case 'work': if (window.Career) Career.startWork(); break;
      case 'family': if (window.Family) Family.open(); break;
      case 'cleanup': if (window.House) House.open(); break;
      case 'netjob': if (window.NetJob) NetJob.open(); break;
      case 'planner': if (window.Planner) Planner.open(); break;
      default: break;
    }
  }

  // мягкая подсказка в пузыре: не чаще раза в 3 минуты
  let lastBubble = 0;
  function maybeBubble() {
    if (Date.now() - lastBubble < 180000) return;
    const pet = H().getPet();
    if (pet.sleeping) return;
    const t = top(pet);
    if (!t || t.prio < 7) return;
    lastBubble = Date.now();
    H().bubble(`${t.icon} ${t.text.split('—')[0].trim()}`);
  }

  window.Hints = {
    gather,
    top,
    render,
    run,
    maybeBubble,
  };
})();

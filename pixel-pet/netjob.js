/* =========================================================
   ОНЛАЙН-ЗАРАБОТОК: разработка игр и полезных приложений
   window.NetJob
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  const PRODUCTS = [
    { id: 'game',   name: 'Пиксельная игра',   icon: '🎮', need: { logic: 20, creativity: 20 }, hours: 3, base: 26,
      desc: 'мини-игра с уровнями и рекордами' },
    { id: 'app',    name: 'Полезное приложение', icon: '📱', need: { logic: 35, focus: 30 }, hours: 4, base: 38,
      desc: 'трекер привычек или дневник сна' },
    { id: 'tool',   name: 'Инструмент для учёбы', icon: '🛠', need: { logic: 45, memory: 35 }, hours: 5, base: 52,
      desc: 'тренажёр задач и карточек' },
    { id: 'site',   name: 'Сайт для друзей',    icon: '🌐', need: { creativity: 40, comm: 25 }, hours: 4, base: 44,
      desc: 'лендинг с историями и фото' },
  ];

  function ensure(pet) {
    if (!pet.net) pet.net = { products: [], sold: 0, earned: 0, projects: [], lastProject: 0, publishing: false };
    if (!Array.isArray(pet.net.projects)) pet.net.projects = [];
    if (!Array.isArray(pet.net.products)) pet.net.products = [];
    return pet.net;
  }

  function ready(pet, p) {
    const sk = pet.skills || {};
    return Object.entries(p.need).every(([k, v]) => (sk[k] || 0) >= v);
  }

  const QUALITY_NAMES = ['сырая', 'простая', 'аккуратная', 'ладная', 'отличная', 'блестящая'];

  function open() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    const n = ensure(pet);
    if (n.publishing) { H().toast('Проект ещё в работе…'); return; }
    el('netJobOverlay').classList.add('on');
    render();
  }

  function render() {
    const pet = H().getPet();
    const n = ensure(pet);
    const body = el('netJobBody');
    if (!body) return;
    const sk = pet.skills || {};
    const money = pet.coins;

    body.innerHTML = `
      <div class="cook-head">💻 Онлайн-заработок <span class="muted small">${money}◉</span>
        <button class="fit-close" id="netJobX">✕</button></div>
      <div class="muted small">Разработка игр и полезных приложений: сделал — продал — получил монеты.
        Заработок растёт от навыков, а не от кнопок.</div>
      <div class="netjob-list">
        ${PRODUCTS.map(p => {
          const ok = ready(pet, p);
          const lvl = Math.round(Object.entries(p.need).reduce((a, [k]) => a + (sk[k] || 0), 0) / Object.keys(p.need).length);
          const can = ok && pet.stats.energy >= 20;
          return `<div class="netjob${ok ? '' : ' locked'}">
            <span class="netjob-ic">${p.icon}</span>
            <div class="netjob-meta">
              <div class="netjob-name">${p.name}</div>
              <div class="muted small">${p.desc}</div>
              <div class="muted small">${Object.entries(p.need).map(([k, v]) =>
                `${H().skillIcon(k)} ≥${v}`).join(' · ')} <span class="${ok ? 'ok' : 'no'}">${ok ? 'навыки есть' : 'не хватает навыков'}</span></div>
              <div class="muted small">≈ ${Math.round(p.base * (0.7 + lvl / 100))}◉ · ${p.hours} ч работы</div>
            </div>
            <button class="btn small-btn" data-proj="${p.id}" ${can ? '' : 'disabled'}>Сделать</button>
          </div>`;
        }).join('')}
      </div>
      <div class="netjob-hist">
        <div class="muted small">Готово проектов: <b>${n.projects.length}</b> · заработано: <b>${n.earned}◉</b></div>
        ${n.projects.slice(-4).reverse().map(p => `<div class="netjob-done">${p.icon} ${p.name}
          <span class="muted small">${p.quality} · +${p.price}◉</span></div>`).join('')}
      </div>
      <div class="muted small">Первый проект делается за минуту — каждая следующая работа приносит больше.</div>`;

    el('netJobX').onclick = close;
    body.querySelectorAll('[data-proj]').forEach(b => {
      b.onclick = () => startProject(b.dataset.proj);
    });
  }

  function close() {
    el('netJobOverlay').classList.remove('on');
  }

  function startProject(id) {
    const pet = H().getPet();
    const n = ensure(pet);
    const p = PRODUCTS.find(x => x.id === id);
    if (!p) return;
    if (!ready(pet, p)) { H().toast('Сначала подрасти в навыках'); return; }
    if (pet.stats.energy < 20) { H().toast('Нет сил — отдохни 💤'); return; }

    n.publishing = true;
    close();
    const steps = [
      { t: 'Придумываю идею…', ms: 900 },
      { t: 'Рисую пиксели…', ms: 1000 },
      { t: 'Пишу код…', ms: 1200 },
      { t: 'Тестирую…', ms: 900 },
      { t: 'Публикую…', ms: 800 },
    ];
    H().toast(`${p.icon} ${p.name}: работа пошла`);

    let i = 0;
    const step = () => {
      if (i >= steps.length) return finish(p);
      const s = steps[i++];
      H().bubble(s.t);
      H().beep(520 + i * 70, .05);
      setTimeout(step, s.ms);
    };
    step();
  }

  function finish(p) {
    const pet = H().getPet();
    const n = ensure(pet);
    const sk = pet.skills || {};
    const lvl = Object.entries(p.need).reduce((a, [k]) => a + (sk[k] || 0), 0) / Object.keys(p.need).length;
    const qIdx = Math.max(0, Math.min(5, Math.round(lvl / 18)));
    const quality = QUALITY_NAMES[qIdx];
    const price = Math.round(p.base * (0.7 + lvl / 100) * (1 + qIdx * 0.06));

    H().addCoins(price);
    H().addStat('energy', -14);
    H().addXp(14);
    if (window.Skills) {
      Skills.addSkill(pet, 'logic', 3);
      Skills.addSkill(pet, 'focus', 2);
      Skills.addSkill(pet, 'creativity', 2);
    }
    n.projects.push({ icon: p.icon, name: p.name, quality, price, at: Date.now() });
    if (n.projects.length > 20) n.projects = n.projects.slice(-20);
    n.earned += price;
    n.sold++;
    n.publishing = false;
    if (window.Journal) { Journal.touch('netjob'); Journal.add(`Опубликован(а) «${p.name}» (${quality})`, { icon: '💻' }); }

    H().melody([784, 988, 1175]);
    H().floatFxAt('#petMover', '💾');
    H().modal(`${p.icon} ${p.name} готов!`,
      `Качество: <b>${quality}</b><br>
       Покупатели довольны — на счёт пришло <b>+${price}◉</b><br><br>
       <span class="muted small">Чем выше навыки — тем лучше продукт и дороже покупка.</span>`,
      [{ label: 'Отлично!', primary: true }]);
    H().logSay(`Опубликован(а) «${p.name}» (${quality}) — +${price}◉`);
    if (window.Praise) Praise.fire('project', pet);
    H().save(true);
    H().renderAll();
  }

  // подсказка для нужды в деньгах
  function canEarn(pet) {
    ensure(pet);
    return PRODUCTS.some(p => ready(pet, p)) && pet.stats.energy >= 20;
  }

  window.NetJob = {
    products: PRODUCTS,
    ensure,
    open,
    close,
    render,
    startProject,
    canEarn,
    ready,
    bestPrice: (pet) => {
      const sk = pet.skills || {};
      const avail = PRODUCTS.filter(p => ready(pet, p));
      if (!avail.length) return 0;
      return Math.max(...avail.map(p => {
        const lvl = Object.entries(p.need).reduce((a, [k]) => a + (sk[k] || 0), 0) / Object.keys(p.need).length;
        return Math.round(p.base * (0.7 + lvl / 100));
      }));
    },
  };
})();

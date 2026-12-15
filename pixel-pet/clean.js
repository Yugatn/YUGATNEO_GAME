/* =========================================================
   УБОРКА И ДИСЦИПЛИНА
   Грязь копится в комнатах; регулярная уборка формирует
   привычку «Дисциплинированность»
   window.House
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  const CHORES = [
    { id: 'room',   name: 'Детская',   icon: '🛏', hint: 'игрушки, пыль, вещи',      energy: 6, coins: 2 },
    { id: 'living', name: 'Гостиная',  icon: '🎮', hint: 'диван, пол, провода',      energy: 8, coins: 3 },
    { id: 'kitchen',name: 'Кухня',     icon: '🍳', hint: 'посуда, стол, плита',      energy: 9, coins: 3 },
    { id: 'bath',   name: 'Ванная',    icon: '🛁', hint: 'раковина, зеркало, пол',   energy: 7, coins: 2 },
  ];

  const DIRT_THRESHOLD = 55;   // с этого уровня комнату пора убирать

  function ensureHouse(pet) {
    if (!pet.house) pet.house = {};
    const h = pet.house;
    if (!h.dirt) h.dirt = {};
    CHORES.forEach(c => { if (typeof h.dirt[c.id] !== 'number') h.dirt[c.id] = 10 + Math.random() * 12; });
    if (typeof h.total !== 'number') h.total = 0;           // всего уборок
    if (!h.streakDay) h.streakDay = '';
    if (typeof h.streak !== 'number') h.streak = 0;         // дней подряд с уборкой
    if (typeof h.lastDirt !== 'number') h.lastDirt = Date.now();
    return h;
  }

  // грязь растёт со временем
  function tickHouse(pet, dtSec) {
    const h = ensureHouse(pet);
    const hrs = dtSec / 3600;
    CHORES.forEach(c => {
      // быстрее грязнится, если питомец маленький (много играет и ест)
      const speed = 2.4 + (pet.poops ? pet.poops.length * 0.4 : 0);
      h.dirt[c.id] = Math.min(100, h.dirt[c.id] + hrs * speed);
    });
    // день сменился — проверяем серию
    const today = dayKey();
    if (h.streakDay !== today && h.streakDay) {
      const prev = dayKey(new Date(Date.now() - 86400000));
      if (h.streakDay !== prev) h.streak = 0;
    }
  }

  function dayKey(d = new Date()) {
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dirtLevel(pet) {
    const h = ensureHouse(pet);
    const avg = CHORES.reduce((a, c) => a + h.dirt[c.id], 0) / CHORES.length;
    return Math.round(avg);
  }

  function dirtWord(v) {
    if (v >= 75) return { name: 'очень грязно', icon: '🤢', cls: 'bad' };
    if (v >= DIRT_THRESHOLD) return { name: 'пора убрать', icon: '🧹', cls: 'warn' };
    if (v >= 30) return { name: 'немного пыльно', icon: '🌫', cls: '' };
    return { name: 'чисто', icon: '✨', cls: 'good' };
  }

  /* ---------- ЭКРАН УБОРКИ ---------- */
  const busy = { on: false };

  function open() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    ensureHouse(pet);
    el('cleanOverlay').classList.add('on');
    render();
  }

  function close() {
    el('cleanOverlay').classList.remove('on');
  }

  function render() {
    const pet = H().getPet();
    const h = ensureHouse(pet);
    const body = el('cleanBody');
    if (!body) return;
    const avg = dirtLevel(pet);
    const w = dirtWord(avg);
    const poopsN = (pet.poops || []).length;
    const anyDirty = CHORES.some(c => h.dirt[c.id] >= 8) || poopsN > 0;

    body.innerHTML = `
      <div class="cook-head">🧹 Уборка <span class="muted small">${w.icon} ${w.name}</span>
        <button class="fit-close" id="cleanX">✕</button></div>
      <div class="house-row">
        <div class="house-meta">
          <div class="muted small">Уборок всего: <b>${h.total}</b> · подряд дней: <b>${h.streak}</b></div>
          <div class="muted small">Регулярность формирует дисциплинированность</div>
        </div>
        <div class="house-bar"><b style="width:${100 - avg}%;background:linear-gradient(90deg,#ff9ecd,#7ce38b)"></b></div>
      </div>
      <div class="chore-list">
        ${CHORES.map(c => {
          const d = Math.round(h.dirt[c.id]);
          const dw = dirtWord(d);
          const need = d >= 8 || poopsN > 0;
          return `<div class="chore${dw.cls === 'bad' ? ' bad' : ''}">
            <span class="chore-ic">${c.icon}</span>
            <div class="chore-meta">
              <div class="chore-name">${c.name} <span class="muted small">${dw.name}</span></div>
              <div class="chore-bar"><b style="width:${d}%;background:${d >= DIRT_THRESHOLD ? '#ff9ecd' : '#7ce38b'}"></b></div>
              <div class="muted small">${c.hint}</div>
            </div>
            <button class="btn small-btn" data-chore="${c.id}" ${need ? '' : 'disabled'}>
              ${need ? 'Убрать' : 'чисто'}
            </button>
          </div>`;
        }).join('')}
      </div>
      ${(pet.poops || []).length ? `<div class="chore-floor">🗑 На полу мусор: <b>${pet.poops.length}</b> — уберётся вместе с комнатой</div>` : ''}
      <div class="cook-actions">
        <button class="btn primary" id="cleanAll" ${anyDirty ? '' : 'disabled'}>Убрать всё разом</button>
      </div>
      <div class="muted small">Дисциплина растёт от регулярности: одна уборка — шаг, серия дней — привычка.</div>`;

    el('cleanX').onclick = close;
    body.querySelectorAll('[data-chore]').forEach(b => {
      b.onclick = () => doChore(b.dataset.chore);
    });
    el('cleanAll').onclick = () => doAll();
  }

  function gain(pet, coins, energy, xp, habit, noteText) {
    H().addCoins(coins);
    H().addStat('energy', -energy);
    H().addXp(xp);
    if (window.Growth) Growth.addHabit(pet, 'discipline', habit);
    if (window.Planner) Planner.note('cleanup', { silent: true });
    if (window.Journal) {
      Journal.touch('cleanup');
      if (noteText) Journal.add(noteText, { icon: '🧹' });
    }
  }

  // общая анимация уборки: швабра, пыль и исчезающий мусор
  function sweepFx(strong) {
    const host = document.getElementById('cleanFx');
    if (!host) return;
    host.innerHTML = '';
    host.classList.remove('on');
    void host.offsetWidth;
    host.classList.add('on');
    const n = strong ? 16 : 9;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'cf-puff';
      p.style.left = (8 + Math.random() * 78) + '%';
      p.style.bottom = (6 + Math.random() * 26) + '%';
      p.style.animationDelay = (i * 55) + 'ms';
      p.textContent = ['✨', '💨', '🫧'][i % 3];
      host.appendChild(p);
    }
    // швабра проезжает по комнате
    const mop = document.createElement('span');
    mop.className = 'cf-mop';
    mop.textContent = '🧹';
    host.appendChild(mop);
    setTimeout(() => host.classList.remove('on'), 1500);
  }

  // убираем мусор с пола: рисуем «призраков» в слое анимации,
  // чтобы перерисовка пола не съедала анимацию
  function sweepPoops(pet) {
    const n = (pet.poops || []).length;
    if (!n) return 0;
    const host = document.getElementById('cleanFx');
    const nodes = Array.from(document.querySelectorAll('#poops .poop'));
    if (host && nodes.length) {
      host.classList.add('on');
      const box = document.getElementById('poops').getBoundingClientRect();
      nodes.forEach((node, i) => {
        const r = node.getBoundingClientRect();
        const ghost = document.createElement('span');
        ghost.className = 'cf-poop';
        ghost.style.left = ((r.left - box.left) / box.width * 100) + '%';
        ghost.style.bottom = ((box.bottom - r.bottom) / box.height * 100 + 4) + '%';
        ghost.style.animationDelay = (i * 90) + 'ms';
        host.appendChild(ghost);
      });
    }
    pet.poops = [];
    setTimeout(() => {
      const box = document.getElementById('poops');
      if (box) { box.innerHTML = ''; box.dataset.ids = ''; }
    }, 60);
    pet.stats.clean = Math.min(100, pet.stats.clean + Math.min(18, n * 4));
    if (window.Journal) Journal.add(`Собрал(а) мусор с пола: ${n} шт.`, { icon: '🧹' });
    return n;
  }

  function doChore(id) {
    const pet = H().getPet();
    const h = ensureHouse(pet);
    const c = CHORES.find(x => x.id === id);
    if (!c) return;
    const poopsHere = (pet.poops || []).length;
    if (h.dirt[id] < 8 && !poopsHere) { H().toast('Здесь уже чисто ✨'); return; }
    if (pet.stats.energy < c.energy) { H().toast('Нет сил — сначала отдохни 💤'); return; }

    h.dirt[id] = Math.max(0, h.dirt[id] - 80);
    h.total++;
    sweepFx(false);
    const swept = sweepPoops(pet);
    const today = dayKey();
    if (h.streakDay !== today) { h.streak = h.streak + 1; h.streakDay = today; }
    pet.stats.clean = Math.min(100, pet.stats.clean + 12);
    pet.stats.mood = Math.min(100, pet.stats.mood + 2);

    gain(pet, c.coins, c.energy, 5, 12, `Убрал(а) ${c.name}`);
    H().beep(620, .05); setTimeout(() => H().beep(820, .05), 80);
    H().floatFxAt('#petMover', '✨');
    H().dust ? H().dust(600) : null;
    H().logSay(`Убрал(а) ${c.name}: чисто и спокойно. +${c.coins}◉`);
    H().save(true);
    render();
    H().renderAll();
    if (swept) H().logSay(`Мусор на полу собран: ${swept} шт. Пол снова чистый.`);
    praise('clean', pet);
  }

  function doAll() {
    const pet = H().getPet();
    const h = ensureHouse(pet);
    const poopsN = (pet.poops || []).length;
    const dirty = CHORES.filter(c => h.dirt[c.id] >= 8);
    // мусор на полу — тоже уборка: «чистые» зоны не отменяют вынос мусора (t_house)
    if (!dirty.length && !poopsN) { H().toast('Всё уже блестит ✨'); return; }
    const energy = dirty.reduce((a, c) => a + Math.round(c.energy * 0.6), 0) + (poopsN ? 2 : 0);
    if (pet.stats.energy < energy) { H().toast('Не хватит сил на генеральную уборку 💤'); return; }
    let coins = poopsN * 2;
    dirty.forEach(c => {
      h.dirt[c.id] = 0;
      h.total++;
      coins += Math.round(c.coins * 0.6);
    });
    sweepFx(true);
    const sweptAll = sweepPoops(pet);
    const today = dayKey();
    if (h.streakDay !== today) { h.streak = h.streak + 1; h.streakDay = today; }
    pet.stats.clean = Math.min(100, pet.stats.clean + 30);
    gain(pet, coins, energy, 12, 26, 'Генеральная уборка: весь дом блестит');
    H().melody([659, 784, 988]);
    H().floatFxAt('#petMover', '✨');
    H().logSay(`Генеральная уборка: весь дом блестит. +${coins}◉`);
    H().save(true);
    render();
    H().renderAll();
    if (sweptAll) H().logSay(`Мусор собран весь: ${sweptAll} шт.`);
    praise('bigclean', pet);
  }

  /* ---------- БЛОК НА ГЛАВНОЙ ---------- */
  function renderBadge() {
    const host = el('houseBadge');
    if (!host) return;
    const pet = H().getPet();
    const v = dirtLevel(pet);
    const w = dirtWord(v);
    host.innerHTML = `${w.icon} <b class="${w.cls}">${w.name}</b>`;
    host.classList.toggle('need', v >= DIRT_THRESHOLD);
  }

  function praise(kind, pet) {
    if (window.Praise) Praise.fire(kind, pet);
  }

  window.House = {
    chores: CHORES,
    ensure: ensureHouse,
    tickHouse,
    dirtLevel,
    dirtWord,
    open,
    close,
    doChore,
    doAll,
    render,
    renderBadge,
    sweepPoops,
    sweepFx,
    dirtyCount: (pet) => {
      const h = ensureHouse(pet);
      return CHORES.filter(c => h.dirt[c.id] >= DIRT_THRESHOLD).length;
    },
  };
})();

/* =========================================================
   ЕДА И БАЛАНС: ингредиенты, готовка, полезная/вредная еда,
   переедание, обмен веществ, зависимость от игр
   window.Food    — готовка и приём пищи
   window.Balance — метаболизм, переедание, игровая зависимость
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  /* ================= ИНГРЕДИЕНТЫ ================= */
  const INGREDIENTS = [
    { id: 'bread',   name: 'Хлеб',      icon: '🍞', price: 5,  kind: 'carb',  nutrition: 12, health: 0 },
    { id: 'egg',     name: 'Яйцо',      icon: '🥚', price: 6,  kind: 'protein', nutrition: 10, health: 2 },
    { id: 'milk',    name: 'Молоко',    icon: '🥛', price: 7,  kind: 'protein', nutrition: 9,  health: 2 },
    { id: 'veg',     name: 'Овощи',     icon: '🥕', price: 6,  kind: 'veg',   nutrition: 8,  health: 4 },
    { id: 'fruit',   name: 'Фрукты',    icon: '🍎', price: 6,  kind: 'veg',   nutrition: 7,  health: 4 },
    { id: 'cheese',  name: 'Сыр',       icon: '🧀', price: 9,  kind: 'protein', nutrition: 12, health: 1 },
    { id: 'rice',    name: 'Рис',       icon: '🍚', price: 5,  kind: 'carb',  nutrition: 13, health: 1 },
    { id: 'fish',    name: 'Рыба',      icon: '🐟', price: 12, kind: 'protein', nutrition: 14, health: 5 },
    { id: 'sugar',   name: 'Сахар',     icon: '🍬', price: 4,  kind: 'sweet', nutrition: 10, health: -6 },
    { id: 'choco',   name: 'Шоколад',   icon: '🍫', price: 8,  kind: 'sweet', nutrition: 12, health: -7 },
    { id: 'cake',    name: 'Тортик',    icon: '🍰', price: 11, kind: 'sweet', nutrition: 18, health: -10 },
  ];

  const ingById = id => INGREDIENTS.find(i => i.id === id) || null;

  /* ================= РЕЦЕПТЫ ================= */
  const RECIPES = [
    // полезные
    { id: 'omelette', name: 'Омлет',        icon: '🍳', need: ['egg', 'milk'],              hunger: 26, health: 7,  mood: 4, taste: 'Домашний и лёгкий' },
    { id: 'salad',    name: 'Салат',        icon: '🥗', need: ['veg', 'fruit'],             hunger: 20, health: 9,  mood: 2, taste: 'Свежий и витаминный' },
    { id: 'soup',     name: 'Суп',          icon: '🍲', need: ['veg', 'rice'],              hunger: 32, health: 6,  mood: 5, taste: 'Согревает' },
    { id: 'fishrice', name: 'Рыба с рисом', icon: '🍱', need: ['fish', 'rice'],             hunger: 34, health: 8,  mood: 5, taste: 'Сытный обед' },
    { id: 'sandwich', name: 'Бутерброд',    icon: '🥪', need: ['bread', 'cheese'],          hunger: 24, health: 3,  mood: 3, taste: 'Быстро и вкусно' },
    { id: 'pancake',  name: 'Блинчики',     icon: '🥞', need: ['milk', 'bread', 'sugar'],   hunger: 30, health: -5, mood: 8, taste: 'Сладко — но не каждый день', junk: true },
    // вредные
    { id: 'cakeplate',name: 'Тортик к чаю', icon: '🍰', need: ['cake', 'milk'],             hunger: 34, health: -12, mood: 10, taste: 'Сахарный удар', junk: true },
    { id: 'chocobar', name: 'Шоколад',      icon: '🍫', need: ['choco', 'sugar'],           hunger: 18, health: -14, mood: 9,  taste: 'Слишком много сахара', junk: true },
    { id: 'fruitsalad',name:'Фруктовый салат', icon: '🥣', need: ['fruit', 'milk', 'sugar'], hunger: 22, health: 2, mood: 6, taste: 'Полусладкое' },
  ];

  function matchRecipe(ids) {
    const key = ids.slice().sort().join(',');
    return RECIPES.find(r => r.need.slice().sort().join(',') === key) || null;
  }

  /* ================= БАЛАНС И ЗДОРОВЬЕ ================= */
  function ensureBalance(pet) {
    if (!pet.balance) {
      pet.balance = {
        metabolism: 80,     // обмен веществ 0..100
        addiction: 0,       // игровая зависимость 0..100
        gamesToday: 0,
        gamesDay: '',
        sickUntil: 0,        // до какого времени питомцу плохо
        sickReason: '',
        overeatCount: 0,
        junkToday: 0,
        lastDecay: Date.now(),
      };
    }
    if (typeof pet.balance.metabolism !== 'number') pet.balance.metabolism = 80;
    if (typeof pet.balance.addiction !== 'number') pet.balance.addiction = 0;
    return pet.balance;
  }

  function dayKey(d = new Date()) {
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function isSick(pet) {
    ensureBalance(pet);
    return pet.balance.sickUntil > Date.now();
  }

  // приём готового блюда
  function eatDish(pet, dish, fromFree) {
    ensureBalance(pet);
    const b = pet.balance;
    const res = { ok: true, messages: [] };

    // переедание — мера важна
    if (pet.stats.hunger > 92) {
      b.overeatCount++;
      b.sickUntil = Date.now() + 25 * 60 * 1000;
      b.sickReason = 'переел';
      pet.stats.mood = Math.max(0, pet.stats.mood - 12);
      if (window.Growth) Growth.healthy(pet, -10, 12);
      b.metabolism = Math.max(0, b.metabolism - 6);
      res.ok = false;
      res.messages.push('Переел! Питомцу плохо — полежим немного 🥴');
      H().logSay('Переел(а): стало плохо. Нужно соблюдать меру.');
      H().setFace('sad', 3000);
    } else {
      pet.stats.hunger = Math.min(100, pet.stats.hunger + dish.hunger);
      pet.stats.mood = Math.min(100, pet.stats.mood + (dish.mood || 0));
      if (window.Growth) Growth.healthy(pet, dish.health || 0, dish.junk ? 3 : -1);
      // обмен веществ
      if (dish.junk) {
        b.metabolism = Math.max(0, b.metabolism - 7);
        b.junkToday++;
        if (b.metabolism < 45) {
          res.messages.push('Обмен веществ замедлился — поменьше сладкого 🍬');
        }
        if (b.junkToday >= 2) {
          res.messages.push('Много сладкого за день: здоровье страдает');
        }
      } else {
        b.metabolism = Math.min(100, b.metabolism + 4);
      }
      res.messages.push(`${dish.icon} ${dish.name}: сытость +${dish.hunger}`);
    }
    H().save(true);
    H().renderAll();
    return res;
  }

  /* ================= ГОТОВКА ================= */
  const cook = { sel: [], open: false };

  function ensurePantry(pet) {
    if (!pet.pantry) pet.pantry = { bread: 2, egg: 2, milk: 1, veg: 1, fruit: 1, rice: 1, fish: 0, cheese: 0, sugar: 1, choco: 0, cake: 0 };
    INGREDIENTS.forEach(i => { if (typeof pet.pantry[i.id] !== 'number') pet.pantry[i.id] = 0; });
    return pet.pantry;
  }

  function openCook() {
    const pet = H().getPet();
    if (pet.sleeping) { H().toast('Питомец спит 💤'); return; }
    ensurePantry(pet);
    cook.open = true;
    cook.sel = [];
    el('cookOverlay').classList.add('on');
    renderCook();
  }

  function renderCook() {
    const pet = H().getPet();
    const pn = ensurePantry(pet);
    const body = el('cookBody');
    if (!body) return;

    const shelf = INGREDIENTS.map(i => `
      <button class="ing${pn[i.id] ? '' : ' empty'}${cook.sel.includes(i.id) ? ' on' : ''}" data-ing="${i.id}" ${pn[i.id] ? '' : 'disabled'}>
        <span class="ing-ic">${i.icon}</span>
        <span class="ing-name">${i.name}</span>
        <span class="ing-cnt">${pn[i.id]}</span>
      </button>`).join('');

    const selNames = cook.sel.map(id => { const i = ingById(id); return i ? i.icon + ' ' + i.name : ''; }).join(' + ');
    const guess = matchRecipe(cook.sel);

    const hints = RECIPES.map(r => `
      <div class="recipe${guess && guess.id === r.id ? ' hit' : ''}">
        <span class="recipe-ic">${r.icon}</span>
        <span class="recipe-name">${r.name}</span>
        <span class="recipe-need">${r.need.map(id => ingById(id).icon).join('')}</span>
        <span class="recipe-stats${r.junk ? ' junk' : ''}">+${r.hunger}🍽 ${r.health >= 0 ? '+' : ''}${r.health}❤️</span>
      </div>`).join('');

    body.innerHTML = `
      <div class="cook-head">🍳 Кухня <span class="muted small">выберите 2–3 ингредиента</span>
        <button class="fit-close" id="cookX">✕</button></div>
      <div class="cook-picked">${selNames || '<span class="muted small">пока пусто…</span>'}</div>
      <div class="cook-shelf">${shelf}</div>
      <div class="cook-actions">
        <button class="btn primary" id="cookGo" ${cook.sel.length < 2 ? 'disabled' : ''}>Готовить</button>
        <button class="btn" id="cookClear">Сбросить</button>
        <button class="btn" id="cookShop">🛒 Купить продукты</button>
      </div>
      <div class="cook-hints">${hints}</div>`;

    body.querySelectorAll('[data-ing]').forEach(b => {
      b.onclick = () => {
        const id = b.dataset.ing;
        if (cook.sel.includes(id)) cook.sel = cook.sel.filter(x => x !== id);
        else if (cook.sel.length < 3) cook.sel.push(id);
        else { H().toast('Максимум 3 ингредиента'); return; }
        H().beep(560, .04);
        renderCook();
      };
    });
    el('cookX').onclick = () => { el('cookOverlay').classList.remove('on'); cook.open = false; };
    el('cookClear').onclick = () => { cook.sel = []; renderCook(); };
    el('cookShop').onclick = openShop;
    el('cookGo').onclick = doCook;
  }

  function doCook() {
    const pet = H().getPet();
    const pn = ensurePantry(pet);
    const recipe = matchRecipe(cook.sel);
    if (!recipe) {
      // эксперимент: неизвестное блюдо
      const avgH = cook.sel.reduce((a, id) => a + ingById(id).nutrition, 0);
      const hasSweet = cook.sel.some(id => ingById(id).kind === 'sweet');
      const dish = {
        id: 'experiment', name: 'Экспериментальное блюдо', icon: '🥘',
        hunger: Math.round(avgH * 1.3), health: hasSweet ? -5 : 1, mood: hasSweet ? 6 : 1,
        junk: hasSweet, taste: 'Получилось неожиданно',
      };
      finishCook(pet, dish, 'Эксперимент удался не полностью — рецепт лучше знать.');
      return;
    }
    // списываем ингредиенты
    recipe.need.forEach(id => { pn[id] = Math.max(0, pn[id] - 1); });
    finishCook(pet, recipe, recipe.taste);
  }

  function finishCook(pet, dish, note) {
    cook.sel = [];
    H().beep(760, .06); setTimeout(() => H().beep(980, .06), 100);
    if (window.Skills) Skills.addSkill(pet, 'creativity', 3);
    H().addXp(5);
    pet.cooked = (pet.cooked || 0) + 1;
    if (window.Journal) { Journal.touch('cook'); Journal.add(`Готовка: ${dish.name}`, { icon: '🍳' }); }

    el('cookOverlay').classList.remove('on');
    cook.open = false;
    H().modal(`${dish.icon} ${dish.name}`,
      `${note}<br><br>
       Сытость <b>+${dish.hunger}</b> · настроение <b>+${dish.mood || 0}</b><br>
       Здоровье <b>${dish.health >= 0 ? '+' : ''}${dish.health}</b>
       ${dish.junk ? '<br><span class="sweet-warn">Сладкое: сытость выше, но здоровье и обмен веществ страдают</span>' : ''}`,
      [
        { label: 'Съесть', primary: true, onClick: () => {
          const r = eatDish(pet, dish);
          if (r.messages.length) H().toast(r.messages[r.messages.length - 1]);
          H().logSay(`Приготовил(а) и съел(а): ${dish.name}.`);
          if (window.Praise) Praise.fire('cook', pet);
        } },
        { label: 'Оставить' },
      ]);
    H().save(true);
    H().renderAll();
  }

  /* ================= МАГАЗИН ПРОДУКТОВ ================= */
  function openShop() {
    const pet = H().getPet();
    ensurePantry(pet);
    const body = el('cookBody');
    el('cookOverlay').classList.add('on');
    body.innerHTML = `
      <div class="cook-head">🛒 Продукты <span class="muted small">монет: ${pet.coins}◉</span>
        <button class="fit-close" id="shopX">✕</button></div>
      <div class="shop-grid2">${INGREDIENTS.map(i => `
        <button class="ing shop-ing" data-buy="${i.id}">
          <span class="ing-ic">${i.icon}</span>
          <span class="ing-name">${i.name}</span>
          <span class="ing-cnt">${i.price}◉</span>
        </button>`).join('')}</div>
      <div class="cook-actions">
        <button class="btn primary" id="shopBack">← Назад к готовке</button>
      </div>`;
    body.querySelectorAll('[data-buy]').forEach(b => {
      b.onclick = () => {
        const i = ingById(b.dataset.buy);
        if (pet.coins < i.price) { H().toast('Мало монет'); return; }
        H().addCoins(-i.price);
        pet.pantry[i.id] = (pet.pantry[i.id] || 0) + 1;
        H().beep(740, .05);
        H().toast(`Куплено: ${i.name}`);
        H().save(true);
        openShop();
      };
    });
    el('shopX').onclick = () => { el('cookOverlay').classList.remove('on'); cook.open = false; };
    el('shopBack').onclick = () => { renderCook(); };
  }

  // быстрый перекус из того, что есть
  function quickSnack() {
    const pet = H().getPet();
    ensurePantry(pet);
    const has = INGREDIENTS.filter(i => pet.pantry[i.id] > 0 && i.kind !== 'sweet');
    if (!has.length) { openCook(); return; }
    const i = has[0];
    pet.pantry[i.id]--;
    const dish = { id: i.id, name: i.name, icon: i.icon, hunger: i.nutrition, health: i.health, mood: 1 };
    const r = eatDish(pet, dish);
    H().logSay(`Перекусил(а): ${i.name}.`);
    H().renderAll();
    return r;
  }

  /* ================= ИГРОВАЯ ЗАВИСИМОСТЬ ================= */
  const PLAY_LIMIT = 4;         // безопасное число сессий в день
  const ADDICTION_STEP = 8;

  function registerGameSession(pet, gameId) {
    ensureBalance(pet);
    const b = pet.balance;
    const today = dayKey();
    if (b.gamesDay !== today) { b.gamesDay = today; b.gamesToday = 0; b.junkToday = 0; }
    b.gamesToday++;
    const excess = b.gamesToday - PLAY_LIMIT;
    if (excess <= 0) {
      return { addiction: b.addiction, penalty: false, count: b.gamesToday };
    }
    // сверх меры — растёт зависимость, падает интеллект
    b.addiction = Math.min(100, b.addiction + ADDICTION_STEP + excess * 3);
    const drop = Math.min(2, 0.5 + excess * 0.4);
    if (window.Skills) {
      Skills.addSkill(pet, 'memory', -drop);
      Skills.addSkill(pet, 'focus', -drop);
      Skills.addSkill(pet, 'logic', -drop * 0.6);
    }
    H().addStat('mood', -2);
    if (window.Growth) Growth.healthy(pet, -2, 3);
    return { addiction: b.addiction, penalty: true, count: b.gamesToday, drop };
  }

  function addictionLabel(pet) {
    ensureBalance(pet);
    const a = pet.balance.addiction;
    if (a >= 70) return { name: 'зависимость', icon: '🚨', color: '#ff6b6b' };
    if (a >= 40) return { name: 'риск зависимости', icon: '⚠️', color: '#ffd166' };
    if (a >= 15) return { name: 'много играет', icon: '🟡', color: '#ffd166' };
    return { name: 'в норме', icon: '🟢', color: '#7ce38b' };
  }

  // ежедневное восстановление
  function tickBalance(pet) {
    ensureBalance(pet);
    const b = pet.balance;
    const now = Date.now();
    if (now - b.lastDecay > 6 * 3600 * 1000) {
      b.lastDecay = now;
      b.addiction = Math.max(0, b.addiction - 2);
      b.metabolism = Math.min(100, b.metabolism + 1);
    }
    // болезнь: пока плохо — падает настроение
    if (isSick(pet)) {
      pet.stats.mood = Math.max(0, pet.stats.mood - 0.02);
      pet.stats.energy = Math.max(0, pet.stats.energy - 0.01);
    }
    // низкий метаболизм бьёт по сытости
    if (b.metabolism < 40 && Math.random() < 0.004) {
      pet.stats.hunger = Math.max(0, pet.stats.hunger - 2);
    }
  }

  function renderBalanceBlock() {
    const host = el('balanceBlock');
    if (!host) return;
    const pet = H().getPet();
    ensureBalance(pet);
    const b = pet.balance;
    const add = addictionLabel(pet);
    const sick = isSick(pet);
    host.innerHTML = `
      <div class="bal-row${sick ? ' bad' : ''}">
        <span>${sick ? '🤒 Плохо' : '😊 Самочувствие'}</span>
        <b>${sick ? 'переел' : 'норма'}</b>
      </div>
      <div class="bal-row"><span>🔥 Обмен веществ</span><b>${Math.round(b.metabolism)}%</b></div>
      <div class="hp-bar"><b style="width:${b.metabolism}%;background:linear-gradient(90deg,#ff9ecd,#7ce38b)"></b></div>
      <div class="bal-row"><span>${add.icon} Игры</span><b style="color:${add.color}">${add.name}</b></div>
      <div class="hp-bar"><b style="width:${b.addiction}%;background:linear-gradient(90deg,#7ce38b,#ff6b6b)"></b></div>
      <div class="muted small">Сегодня игр: ${b.gamesToday} из ${PLAY_LIMIT} безопасных · сладкого: ${b.junkToday}</div>`;
  }

  /* ================= ПУБЛИЧНОЕ API ================= */
  window.Food = {
    ingredients: INGREDIENTS,
    recipes: RECIPES,
    ensurePantry,
    openCook,
    openShop,
    quickSnack,
    eatDish,
    matchRecipe,
    isCooking: () => cook.open,
    _sel: () => cook.sel.slice(),
    _setSel: (arr) => { cook.sel = arr; renderCook(); },
  };

  window.Balance = {
    ensure: ensureBalance,
    isSick,
    registerGameSession,
    addictionLabel,
    tickBalance,
    renderBalanceBlock,
    playLimit: PLAY_LIMIT,
    _force: (pet, patch) => { Object.assign(ensureBalance(pet), patch); },
  };

  document.addEventListener('DOMContentLoaded', () => {
    const c = el('cookCloseBtn');
    if (c) c.onclick = () => el('cookOverlay').classList.remove('on');
  });
})();

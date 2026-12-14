/* =========================================================
   ЖИВОСТЬ: точки интереса в комнатах, самостоятельное поведение,
   подсказки-подсветки и эффекты предметов.
   window.Life — контроллер поведения питомца
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);

  /* ---------------- ТОЧКИ ИНТЕРЕСА ----------------
     x — положение в % по ширине сцены (0..100)
     sel — CSS-селектор предмета для подсветки
     act — что делаем при подтверждении
  ------------------------------------------------ */
  const SPOTS = {
    room: [
      { id: 'desk',   x: 24, icon: '💻', label: 'Посидеть за ноутбуком', sel: '.r-desk',   act: 'code' },
      { id: 'dresser',x: 60, icon: '👕', label: 'Приодеться',            sel: '.r-dresser',act: 'style' },
      { id: 'window', x: 80, icon: '🪟', label: 'Посмотреть в окно',     sel: '.r-window', act: 'window' },
      { id: 'bed',    x: 92, icon: '🛏', label: 'Полежать',              sel: '.r-rack',   act: 'rest' },
    ],
    kitchen: [
      { id: 'fridge', x: 22, icon: '🍎', label: 'Перекусить',   sel: '.r-fridge', act: 'eat' },
      { id: 'stove',  x: 52, icon: '🍳', label: 'Понюхать еду', sel: '.r-stove',  act: 'cook' },
      { id: 'table',  x: 78, icon: '🍽', label: 'Посидеть за столом', sel: '.r-table', act: 'table' },
      { id: 'door',   x: 94, icon: '🚪', label: 'Сходить гулять', sel: '.r-shelf', act: 'walk' },
    ],
    bath: [
      { id: 'tub',    x: 26, icon: '🛁', label: 'Искупаться',  sel: '.r-bathtub', act: 'wash' },
      { id: 'sink',   x: 62, icon: '🚿', label: 'Умыться',     sel: '.r-sink',    act: 'wash' },
      { id: 'mirror', x: 82, icon: '🪞', label: 'Полюбоваться собой', sel: '.r-mirror', act: 'mirror' },
    ],
    living: [
      { id: 'tv',     x: 24, icon: '🎮', label: 'Включить консоль', sel: '.r-tv-unit', act: 'game' },
      { id: 'sofa',   x: 62, icon: '🛋', label: 'Поваляться на диване', sel: '.r-sofa', act: 'sofa' },
      { id: 'popcorn',x: 82, icon: '🍿', label: 'Хрустнуть попкорном', sel: '.r-coffee', act: 'snack' },
      { id: 'window', x: 94, icon: '🪟', label: 'Посмотреть в окно', sel: '.r-window', act: 'window' },
    ],
  };

  const MICRO = {
    idle:   { face: 'idle',  ms: 0 },
    look:   { face: 'idle',  ms: 0 },
    happy:  { face: 'happy', ms: 1400 },
    sad:    { face: 'sad',   ms: 1600 },
    yawn:   { face: 'sleep', ms: 1800 },
    love:   { face: 'happy', ms: 2000 },
  };

  let state = {
    enabled: true,
    spot: null,          // текущая точка интереса
    spotSince: 0,
    nextWander: 0,
    nextMood: 0,
    wanderBusy: false,
    inZone: false,
    promptTimer: 0,
    lastAction: 0,
    moodTick: 0,
  };

  /* ---------------- ПОДСКАЗКИ ---------------- */
  function clearSpot() {
    document.querySelectorAll('.spot-lit').forEach(n => n.classList.remove('spot-lit'));
    const chip = el('spotChip');
    if (chip) chip.classList.remove('on');
    state.spot = null;
    state.inZone = false;
  }

  function lightSpot(spot) {
    clearSpot();
    state.spot = spot;
    state.spotSince = Date.now();
    state.inZone = true;
    document.querySelectorAll('.room[data-room]').forEach(r => {
      if (r.style.display === 'none') return;
      r.querySelectorAll(spot.sel).forEach(n => n.classList.add('spot-lit'));
    });
    const chip = el('spotChip');
    if (chip) {
      chip.innerHTML = `<span class="spot-ic">${spot.icon}</span><span class="spot-label">${spot.label}</span><span class="spot-tap">нажми</span>`;
      chip.classList.add('on');
      chip.onclick = () => doAction();
    }
  }

  /* ---------------- ДЕЙСТВИЯ ПРЕДМЕТОВ ---------------- */
  function doAction() {
    if (!state.spot) return;
    const a = state.spot.act;
    state.lastAction = Date.now();
    clearSpot();
    const api = H().actions || {};
    switch (a) {
      case 'game':
        // консоль / ТВ → мини-игра
        if (H().canPlay && !H().canPlay()) { H().toast('Сейчас не до игры'); return; }
        H().floatFxAt('.r-tv-unit', '🎮');
        api.play && api.play();
        break;
      case 'rest':
        H().floatFxAt('.r-rack', '💤');
        api.yawn && api.yawn();
        delayed(() => api.sleepPrompt && api.sleepPrompt(), 900);
        break;
      case 'wash':
        H().floatFxAt('.r-bathtub', '🫧');
        api.clean && api.clean();
        break;
      case 'eat':
        H().floatFxAt('.r-fridge', '🍎');
        api.feed && api.feed();
        break;
      case 'walk':
        H().floatFxAt('.r-shelf', '🌳');
        api.walk && api.walk();
        break;
      case 'code':
        api.code && api.code();
        break;
      case 'window':
        api.window && api.window();
        break;
      case 'style':
        api.dresser && api.dresser();
        break;
      case 'mirror':
        api.mirror && api.mirror();
        break;
      case 'sofa':
        api.sofa && api.sofa();
        break;
      case 'cook':
        api.cook && api.cook();
        break;
      case 'table':
        api.table && api.table();
        break;
      case 'snack':
        api.snack && api.snack();
        break;
    }
  }

  function delayed(fn, ms) { setTimeout(fn, ms); }

  /* ---------------- ПЕРЕМЕЩЕНИЕ ---------------- */
  const mover = () => el('petMover');

  // питомец идёт к точке x (%) и останавливается
  function walkTo(x, opts) {
    opts = opts || {};
    const m = mover();
    if (!m) return Promise.resolve();
    const scene = el('scene');
    if (!scene) return Promise.resolve();
    const box = scene.getBoundingClientRect();
    const prev = state.petX == null ? 50 : state.petX;
    const dist = Math.abs(x - prev);
    const ms = Math.max(320, Math.min(1600, dist * 22));
    state.petX = x;
    m.classList.add('walking');
    m.style.transition = `left ${ms}ms cubic-bezier(.4,0,.6,1)`;
    // держим в пределах, чтобы не уезжал под мебель
    m.style.left = Math.max(8, Math.min(92, x)) + '%';
    m.classList.toggle('flip', x < prev);
    H().dust && H().dust(ms);
    return new Promise(res => setTimeout(() => {
      m.classList.remove('walking');
      res();
    }, ms + 60));
  }

  /* ---------------- САМОСТОЯТЕЛЬНОЕ ПОВЕДЕНИЕ ---------------- */
  function spotsOfRoom() {
    const r = (window.Rooms && Rooms.current) || 'room';
    return SPOTS[r] || SPOTS.room;
  }

  function maybeSpot() {
    const pet = H().getPet();
    if (!pet || pet.sleeping || state.wanderBusy) return null;
    // выбираем точку, где питомцу интересно именно сейчас
    const list = spotsOfRoom().slice();
    const s = pet.stats;
    let pick = null;
    if (s.hunger < 45) pick = list.find(x => x.act === 'eat');
    if (!pick && s.clean < 45) pick = list.find(x => x.act === 'wash');
    if (!pick && s.energy < 35) pick = list.find(x => x.act === 'rest');
    if (!pick && s.mood < 45) pick = list.find(x => x.act === 'game' || x.act === 'sofa');
    if (!pick) pick = list[Math.floor(Math.random() * list.length)];
    return pick;
  }

  async function wander() {
    if (!state.enabled || state.wanderBusy) return;
    const pet = H().getPet();
    if (!pet || pet.sleeping) return;
    if (window.SleepRitual && SleepRitual.isRunning()) return;
    state.wanderBusy = true;
    try {
      const spot = maybeSpot();
      if (spot) {
        await walkTo(spot.x);
        // у точки интересно: подсветка + лицо
        lightSpot(spot);
        const reactions = ['happy', 'idle', 'look'];
        H().setFace(reactions[Math.floor(Math.random() * reactions.length)], 1200);
        // иногда питомец сам проявляет инициативу
        if (Math.random() < 0.4) {
          H().bubble(sayAbout(spot, pet));
        }
        await wait(2600 + Math.random() * 2600);
        // если игрок не отреагировал — питомец скучает и уходит
        if (state.inZone && Date.now() - state.spotSince > 4200) {
          if (Math.random() < 0.5) {
            H().setFace('sad', 1400);
            H().bubble('скучно… может, поиграем?');
            H().addStat('mood', -0.6);
          }
          clearSpot();
        }
      }
      // иногда просто гуляет по комнате, смотрит, прыгает
      await walkTo(30 + Math.random() * 50);
    } finally {
      state.wanderBusy = false;
      state.nextWander = Date.now() + 6000 + Math.random() * 9000;
    }
  }

  function sayAbout(spot, pet) {
    const lines = {
      code: ['хочу что-нибудь написать…', 'клавиши такие уютные', 'что тут у нас на мониторе?'],
      game: ['ой, консоль! можно?', 'так и тянет нажать кнопку', 'уровень сам себя не пройдёт'],
      rest: ['одеяло такое мягкое…', 'я бы прилёг на минутку'],
      wash: ['ванна пахнет пузырьками', 'может, искупаемся?'],
      eat: ['в холодильнике что-то есть…', 'живот урчит 🍎'],
      walk: ['пойдём погуляем?', 'за дверью столько интересного'],
      window: ['смотри, что там на улице!', 'облако похоже на рыбу'],
      style: ['может, приоденемся?', 'хочу новую шапку'],
      mirror: ['я сегодня милаха', 'ну и красота'],
      sofa: ['диван зовёт…', 'полежать бы'],
      cook: ['так вкусно пахнет', 'что готовим?'],
      table: ['посижу тут немножко', 'тут уютно'],
      snack: ['попкорн! 🍿', 'хрустит'],
    };
    const arr = lines[spot.act] || ['тут интересно'];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  /* ---------------- РЕАКЦИИ НА СТАТЫ ---------------- */
  function moodWave() {
    const pet = H().getPet();
    if (!pet || pet.sleeping) return;
    const s = pet.stats;
    if (s.hunger < 22) { H().setFace('sad', 2000); H().bubble('я голодный 🍎'); H().floatFxAt('#petMover', '🍎'); }
    else if (s.energy < 20) { H().setFace('sleep', 2000); H().bubble('глазки слипаются… 💤'); H().floatFxAt('#petMover', '💤'); }
    else if (s.clean < 22) { H().setFace('sad', 1800); H().bubble('я грязный, покупай меня 🫧'); H().floatFxAt('#petMover', '🫧'); }
    else if (s.mood > 92) { H().setFace('happy', 1600); H().floatFxAt('#petMover', '✨'); }
    else if (s.mood < 30) { H().setFace('sad', 1800); H().bubble('мне немного грустно…'); }
  }

  /* ---------------- ПИНГИ ---------------- */
  // если питомец стоит у точки и игрок нажал «нажми» — не даём подсветке пропасть
  function refreshSpot() {
    if (!state.spot) return;
    if (Date.now() - state.spotSince > 15000) clearSpot();
  }

  /* ---------------- ПУБЛИЧНОЕ API ---------------- */
  const api = {
    spots: SPOTS,
    start() {
      state.nextWander = Date.now() + 3500;
      state.nextMood = Date.now() + 8000;
      state.enabled = true;
    },
    stop() { state.enabled = false; clearSpot(); },
    tick() {
      if (!state.enabled) return;
      const now = Date.now();
      const pet = H().getPet();
      if (!pet) return;
      if (window.SleepRitual && SleepRitual.isRunning()) { clearSpot(); return; }
      if (pet.sleeping) { clearSpot(); return; }
      // не мешаем оверлеям
      const busy = document.body.classList.contains('sleep-lock') ||
        document.querySelector('.overlay.game.on, .overlay.med.on, .overlay.bath.on');
      if (busy) return;
      if (now > state.nextWander) wander();
      if (now > state.nextMood) { moodWave(); state.nextMood = now + 22000 + Math.random() * 16000; }
      refreshSpot();
    },
    currentSpot: () => state.spot,
    walkTo,
    lightSpot,
    clearSpot,
    doAction,
    petX: () => state.petX == null ? 50 : state.petX,
    resetPosition() { state.petX = 50; const m = mover(); if (m) m.style.left = '50%'; clearSpot(); },
  };

  window.Life = api;
})();

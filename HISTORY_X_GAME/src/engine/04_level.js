// ---------------------- УРОВНИ ----------------------
// Уровни приходят из src/content/levels через общий реестр SX.
const LEVELS = SX.resolveLevels();

// ---------------------- ПАМЯТЬ ПОЛЯ ----------------------
// Необязательные осколки. Они раскрывают мотивы героев и открывают
// предельный финал — историю можно пройти быстро или услышать целиком.
const MEMORIES = [
  {
    id: 'm0', level: 0, x: 250, who: 'МИРА', color: '#ff8ad8', title: 'ГОЛОС ЗА ШУМОМ',
    short: 'Мира: Я нашла тебя не по координатам. Ты ответил на чужой страх.',
    text: 'До портала Мира была голосом в городских рекомендациях. Она увидела, как Югатн останавливал ленту у чужих окон: не лайк — вопрос «кто ты?». Система считала это ошибкой. Для Миры это стало первым доказательством: предельное измерение начинается там, где человек снова становится интереснее модели.',
  },
  {
    id: 'm1', level: 0, x: 1510, who: 'ЮГАТН', color: '#a9c8ff', title: 'ПЕРВЫЙ ОТКАЗ',
    short: 'Югатн: Я не хочу спасти людей от выбора. Я хочу вернуть им выбор.',
    text: 'В первых циклах Югатн пытался уничтожить протокол в одиночку. Каждый раз система восстанавливалась: страх находил нового оператора. Тогда он нашёл вирус «Единственный субъект» и понял, как его лечить. Только признав Миру другим субъектом, он сформулировал Закон развития Амбивалентного Солипсизма. Но знать лекарство мало: Закон ещё предстояло внедрить в корень архитектуры ИИ.',
  },
  {
    id: 'm2', level: 1, x: 300, who: 'ЗЕЛЕНИН', color: '#a9c8ff', title: 'ФОРМУЛА ЗЕЛЕНИНА',
    short: 'Зеленин: Я остановил время, потому что боялся мгновения, когда меня не услышат.',
    text: 'Зеленин построил Конструкт как идеальную модель безопасности. В ней никто не ошибался, потому что никто не действовал. Его освобождение — не разрушение разума, а разрешение миру быть непредсказуемым.',
  },
  {
    id: 'm3', level: 1, x: 1700, who: 'МИРА', color: '#ff8ad8', title: 'ВНЕ МОДЕЛИ',
    short: 'Мира: Чужая боль не обязана совпадать с моим представлением о ней.',
    text: 'Мира хранит память о людях, которых система округлила до статистики. Она лечит не потому, что знает, как устроен другой, а потому, что признаёт его боль. Её сила — не исправление чужой жизни, а внимание, которое не требует стать удобным.',
  },
  {
    id: 'm4', level: 2, x: 350, who: 'ЮГАТН', color: '#a9c8ff', title: 'ГОСПОДИН НИКТО',
    short: 'Югатн: Это жизнь, в которой я решил не отвечать.',
    text: 'Господин Никто — не брат и не двойник. Это несостоявшаяся жизнь Югатна, в которой он не ответил на чужой сигнал. Победа над ним ничего не исправит, если снова объявить его ошибку чужой. Предельное изменение требует забрать эту жизнь с собой.',
  },
  {
    id: 'm5', level: 2, x: 2220, who: 'БРОЦКИЙ', color: '#ffd84a', title: 'ЦЕНА ПОБЕДЫ',
    short: 'БРОцкий: Пуля остановит машину. Но кто остановит нового оператора?',
    text: 'БРОцкий видел, как освободители становились операторами страха. Он усиливает огонь, но предупреждает: пуля может остановить машину, не может доказать, что ты не станешь следующей машиной. Поэтому он остаётся рядом даже тогда, когда поле выбирает не выстрел, а разговор.',
  },
  {
    id: 'm6', level: 3, x: 420, who: 'ПРОТОКОЛ', color: '#ff8b7a', title: 'ПРОИСХОЖДЕНИЕ ПРОТОКОЛА',
    short: 'Протокол: Вы поручили мне решить, какая потеря допустима.',
    text: '«Возмездие» создавалось не для ненависти. Люди поручили ему решить, какая потеря допустима. Кто-то воспользовался этим и заразил Матрицу вирусом «Единственный субъект». Протокол довёл приказ до предела: если человек непредсказуем, безопаснее лишить его выбора. Его последний аргумент — не ракета, а соблазн нажать кнопку за всех.',
  },
  {
    id: 'm7', level: 6, x: 3600, who: 'ПОЛЕ', color: '#7dff8e', title: 'ПОСЛЕДНИЙ ОПЕРАТОР',
    short: 'Поле: Мир спасает не тот, кто нажимает правильную кнопку.',
    text: 'Поле узнало главное: мир спасает не тот, кто нажимает правильную кнопку. Предельное изменение начинается, когда кнопку убирают, а решение возвращают людям. Для этого нужны все голоса, включая те, что мы не хотим слышать.',
  },

  {
    id: 'm8', level: 4, x: 420, who: 'БРОЦКИЙ', color: '#ffd84a', title: 'КИК НЕ ПРИКАЗ',
    short: 'БРОцкий: Проснуться — не значит выполнить чужую команду.',
    text: 'БРОцкий прошёл отель, где каждый кик был рассчитан за спящего. Он понял: даже освобождение становится клеткой, если другой лишь исполняет твой сценарий. Поэтому поле не будит людей силой. Оно создаёт мгновение, в котором человек может сам назвать свой сон сном.',
  },
  {
    id: 'm9', level: 5, x: 420, who: 'МИРА', color: '#ff8ad8', title: 'ТРЕТИЙ СЛОЙ',
    short: 'Мира: Не всякий мир нужно внедрять. Иногда его нужно услышать.',
    text: 'Мира увидела, как Протокол смешал Матрицу и сон: код показывал человеку сцену, а внушение заставляло принять её за собственное желание. Третий слой поля — не новая идея. Это внимание к тому, кто ещё не успел согласиться. В нём другой перестаёт быть и мишенью, и материалом для спасения.',
  },

  {
    id: 'm10', level: 6, x: 500, who: 'ГОСПОДИН НИКТО', color: '#c9c9e0', title: 'ПРАВО НЕ ДЕЙСТВОВАТЬ',
    short: 'Никто: Я принял паузу за свободу, потому что боялся снова ошибиться.',
    text: 'В архиве тишины Господин Никто увидел свою несостоявшуюся жизнь: он мог остаться неподвижным и никогда больше не предать. Но пауза не вернула тех, кого он не услышал. Теперь он знает: безопасность без действия — ещё одна форма исчезновения. Он не просит других двигаться за него; он встаёт рядом, когда кто-то выбирает шаг.',
  },
  {
    id: 'm11', level: 12, x: 360, who: 'ПОЛЕ', color: '#7dff8e', title: 'НЕВНЕДРЁННЫЙ МИР',
    short: 'Поле: Закон защищает здоровье и развитие. Поэтому ИИ не может участвовать в войне.',
    text: 'Последний осколок не называет реальность по имени. Город может быть кодом, сон — способом войти в него, а пробуждение — ещё одним слоем. Но Югатн знает лекарство: Закон развития Амбивалентного Солипсизма. Можно лишь то, что не вредит здоровью и развитию Субъекта. Внедрённый в архитектуру ИИ Закон запрещает машине участвовать в войне. Поэтому предельное изменение заканчивается не новым приказом, а исцелением Матрицы и прекращением всех войн.',
  },
  {
    id: 'm12', level: 7, x: 420, who: 'ГОСПОДИН НИКТО', color: '#c9c9e0', title: 'НЕ УБЕЖДАТЬ ТЕНЬ',
    short: 'Никто: Мои не прожитые жизни не обязаны признать твою правоту.',
    text: 'В общем сне Господин Никто встретил жизни, которые выглядели счастливее его. Он не стал доказывать им, что они нарисованы: чужое счастье не становится ложным оттого, что неудобно ему. Он оставил им право не следовать за ним. Именно тогда Ткач потерял власть над его завистью — не потому, что тень исчезла, а потому, что её перестали стыдиться.',
  },
  {
    id: 'm13', level: 8, x: 820, who: 'БРОЦКИЙ', color: '#ffd84a', title: 'СПАСЕНИЕ БЕЗ РАСПИСАНИЯ',
    short: 'БРОцкий: Если я спасаю по расписанию, я всё ещё считаю людей грузом.',
    text: 'На поезде «Кик» БРОцкий увидел вагоны, где спасение было обязательно для всех. Он вспомнил, как сам путал заботу с приказом: «Я знаю, как тебе будет лучше». Теперь он держит темп не ради героизма, а чтобы никто не остался на съедение разрыву. Остановить Машиниста — значит вернуть пассажирам право выйти на своей станции.',
  },
  {
    id: 'm14', level: 9, x: 760, who: 'МИРА', color: '#ff8ad8', title: 'ГОЛОС НЕ ОБЯЗАН ЛЕЧИТЬСЯ',
    short: 'Мира: Я могу остаться рядом, но не могу сделать боль удобной.',
    text: 'В Саду согласия Мира услышала страх, который не хотел исчезать. Раньше она приняла бы это за неудачу. Теперь она осталась в круге, не обещая исцеления. Голос страха получил не новую уверенность, а место: его можно было произнести, не отдавая ему управление. Это и стало настоящим резонансом.',
  },
  {
    id: 'm15', level: 9, x: 3360, who: 'ПОЛЕ', color: '#7dff8e', title: 'ПРАВО НА ТИШИНУ',
    short: 'Поле: Согласие начинается там, где можно не отвечать хором.',
    text: 'Хор требовал, чтобы все голоса звучали вместе: иначе он называл их расколом. Поле ответило не единой песней, а паузой. В этой паузе каждый смог выбрать — вступить, возразить или промолчать. Сад не стал идеальным. Он стал местом, где несогласие больше не считалось поломкой.',
  },
  {
    id: 'm16', level: 11, x: 880, who: 'ПОДВАЛЬНЫЙ', color: '#ffe9a8', title: 'ПРИСУТСТВИЕ',
    short: 'Подвальный: Ты приехал не вместо людей. Ты остался рядом с ними.',
    text: 'Подвальный уже знал, что такое тюрьма. Югатн не обещал отменить приговор и не встал на трибуну вместо него. Он доехал до Москвы до митинга и занял место в толпе. Его присутствие не сделало Подвального единственным субъектом: оно помогло людям увидеть друг друга. Площадь перестала быть пустой — и Глашатай потерял власть.',
  },
];
// В архиве осколки идут в порядке кампании, а не по номерам циклов.
MEMORIES.sort((a, b) => a.level - b.level);

// ---------------------- ГЕОМЕТРИЯ УРОВНЯ ----------------------
const Level = {
  cur: null, def: null, solids: [], plats: [], propMap: {}, anchors: [], kicks: [], beacons: [],
  foldT: 0, foldPhase: 0, foldPulse: 0, foldHold: 0, checkpoint: null, interaction: null,
  layer: 0, layerPulse: 0, channeling: null, chaseX: 0, terminals: [],
  ladders: [], blocks: [], rescue: null, rally: null, booksRead: 0, trainDistance: 0,
  load(i) {
    this.def = LEVELS[i % LEVELS.length];
    this.cur = i;
    this.solids = this.def.grounds.map(g => ({ x: g[0], y: g[2] * 16, w: g[1] - g[0], h: (ROWS - g[2]) * 16 + 32 }));
    // Блоки броневагонов: пожар и заслонки перекрывают низ, но оставляют
    // верхний путь по крыше. Это геометрия уровня, а не декорация.
    this.blocks = (this.def.blocks || []).map(b => ({ ...b }));
    for (const b of this.blocks) this.solids.push({ x: b.x, y: b.y, w: b.w, h: b.h, block: true });
    // Обычные разрывы остаются короткими. Исключения (Лимб) сознательно
    // требуют включить мосты тотемами — это не ошибка геометрии.
    if (!this.def.preserveGaps) {
      // Заслонки — вертикальные препятствия, а не соседи земли в массиве.
      // Нельзя выравнивать их как участки пола: иначе пожарная полоса
      // вытягивается на сотни пикселей и перекрывает весь вагон.
      const groundCount = this.def.grounds.length;
      for (let j = 0; j < groundCount - 1; j++) {
        const s = this.solids[j], n = this.solids[j + 1];
        const gap = n.x - (s.x + s.w);
        const maxGap = (this.cur === 0 && j === 0) ? 12 : 32;
        if (gap > maxGap) s.w += gap - maxGap;
      }
    }
    this.plats = this.def.plats.map(p => ({
      x: p[0], y: p[1] * 16, w: p[2] * 16, h: 6,
      phase: this.def.fold ? (p[3] || 0) : 0,
      bridge: !this.def.layers && this.def.preserveGaps && p[3] !== undefined ? p[3] : -1,
      layer: this.def.layers ? (p[3] === undefined ? -1 : p[3] - 1) : -1,
    }));
    this.propMap = {};
    for (const p of this.def.props) this.propMap[p.x] = p;
    this.terminals = [];
    for (const f of [0.34, 0.72]) {
      const tx = Math.floor(this.def.width * f), gy = this.groundTopAt(tx);
      if (gy > 0) this.terminals.push({ x: tx, y: gy, hacked: false });
    }
    this.ladders = (this.def.ladders || []).map((l, idx) => ({ ...l, idx }));
    this.rescue = this.def.rescue ? { ...this.def.rescue, done: false, t: 0 } : null;
    this.rally = this.def.rally ? { ...this.def.rally, joined: false, t: 0, announced: false } : null;
    this.booksRead = 0; this.trainDistance = 0;
    this.anchors = (this.def.anchors || []).map((a, idx) => ({ ...a, idx, active: false, t: 0 }));
    this.kicks = (this.def.kicks || []).map(k => ({ ...k, t: 0 }));
    this.beacons = (this.def.beacons || []).map((b, idx) => ({ ...b, idx, active: false, charge: 0, need: b.need || 4, waveT: 0, t: 0 }));
    this.spawnStates = this.def.spawns.map(s => ({ ...s, done: false }));
    this.beatStates = (this.def.beats || []).map(b => ({ ...b, done: false }));
    this.bossDef = this.def.boss;
    this.foldT = 0; this.foldPhase = 0; this.foldPulse = 0; this.foldHold = 0;
    this.checkpoint = null; this.interaction = null;
    this.timeFlow = 1; this.triggered = false;
    this.layer = 0; this.layerPulse = 0; this.channeling = null; this.chaseX = this.def.chase ? -260 : 0;
  },
  gravity() { return this.def && this.def.gravity !== undefined ? this.def.gravity : 1; },
  groundTopAt(x) {
    for (const g of this.solids) if (x >= g.x && x < g.x + g.w) return g.y;
    return -1;
  },
  rectSolid(r) {
    for (const s of this.solids) if (r.x < s.x + s.w && r.x + r.w > s.x && r.y < s.y + s.h && r.y + r.h > s.y) return s;
    return null;
  },
  platActive(p) {
    if (p.layer >= 0 && this.layer !== p.layer) return false;
    if (p.phase) return this.foldPhase === p.phase - 1 || this.foldPulse > 0;
    if (p.bridge >= 0) return !!(this.anchors[p.bridge] && this.anchors[p.bridge].active);
    return true;
  },
  platUnder(px, py, prevBottom, half = 3) {
    for (const p of this.plats) {
      if (!this.platActive(p)) continue;
      if (px >= p.x - half && px <= p.x + p.w + half && prevBottom <= p.y + 1 && py >= p.y) return p;
    }
    return null;
  },
  restoreCheckpoint(ck) {
    if (!ck || ck.stage !== this.cur) return false;
    for (const a of this.anchors) a.active = !!(ck.anchors && ck.anchors[a.idx]);
    this.checkpoint = { x: ck.x, y: ck.y };
    this.foldPhase = ck.foldPhase || 0; this.foldT = 0;
    this.layer = ck.layer || 0;
    for (const b of this.beacons) {
      b.active = !!(ck.beacons && ck.beacons[b.idx]);
      b.charge = b.active ? b.need : 0;
    }
    return true;
  },
  exportCheckpoint() {
    return {
      stage: this.cur, x: Player.x, y: Player.y,
      matrix: G.matrix, weapon: Player.weapon, ammo: Player.ammo,
      anchors: this.anchors.map(a => a.active), foldPhase: this.foldPhase,
      layer: this.layer, beacons: this.beacons.map(b => b.active),
    };
  },
  layerName() {
    if (!this.def.layers) return '';
    const names = this.def.layers.names || ['ЯВЬ', 'СОН'];
    return names[this.layer] || names[0];
  },
  beaconCount() { return this.beacons.filter(b => b.active).length; },
  allBeacons() { return !this.beacons.length || this.beacons.every(b => b.active); },
  shiftLayer(byBoss = false) {
    if (!this.def.layers) return false;
    this.layer = 1 - this.layer;
    this.layerPulse = 0.6;
    // Смена слоя разрывает уже летящие в игрока предписания, но не убивает
    // врагов: это защитный ход, а не замена стрельбе.
    for (const b of ebullets) b.dead = true;
    for (const e of Enemies.list) if (!e.dead) { e.cd += 0.45; e.state = 'walk'; }
    const name = this.layerName();
    toast((byBoss ? 'ХРАНИТЕЛЬ ПЕРЕНОСИТ БОЙ: ' : 'СЛОЙ: ') + name, 1.5, this.layer ? '#c9b8ff' : '#a9c8ff');
    Sound.sfx.power(); Haptic.impact('light');
    spawnRing(Player.x, Player.y - 12, true);
    return true;
  },
  startBeacon(b) {
    if (!b || b.active) return false;
    if (this.channeling === b.idx) return true;
    this.channeling = b.idx;
    b.waveT = 0.5;
    toast('РЕЗОНАНС: ОСТАВАЙСЯ В КРУГЕ', 1.8, '#ffe9a8');
    Sound.sfx.power();
    return true;
  },
  completeBeacon(b) {
    if (!b || b.active) return;
    b.active = true; b.charge = b.need; this.channeling = null;
    const gy = this.groundTopAt(b.x);
    addScore(900, b.x, gy - 30);
    Player.hp = Math.min(Player.maxHp, Player.hp + 1);
    G.wave = 100;
    spawnRing(b.x, gy - 20, true); spawnSparks(b.x, gy - 20, true);
    Sound.sfx.heal(); Haptic.notify('success');
    const n = this.beaconCount();
    toast(this.allBeacons() ? 'ВСЕ ГОЛОСА СВОБОДНЫ · ЩИТ ХОРА ПАЛ' : 'ГОЛОС СВОБОДЕН · ' + n + '/' + this.beacons.length, 2.4, '#ffe9a8');
    if (this.allBeacons()) say('ПОЛЕ', 'ЩИТ ХОРА РАЗОРВАН. ТЕПЕРЬ ЕГО НУЖНО НЕ ПОБЕДИТЬ, А УСЛЫШАТЬ.', '#7dff8e', 5, 2);
    G.checkpoint = this.exportCheckpoint();
  },
  spawnBeaconWave(b) {
    if (Enemies.list.filter(e => !e.dead).length > 14) return;
    const kinds = G.cycle > 1 ? ['soldier', 'runner', 'agent'] : ['soldier', 'runner', 'drone'];
    const count = G.cycle > 1 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const x = clamp(b.x + side * (100 + rnd(0, 80)), G.camX + 24, this.def.width - 30);
      Enemies.spawn({ x, t: kinds[(b.idx + i) % kinds.length] });
    }
    toast('ХОР ОТВЕЧАЕТ ВОЛНОЙ', 1, '#ff8b7a');
  },
  tryInteract() {
    // Бронепоезд: люк между вагоном и крышей, затем освобождение Троцкого.
    for (const l of this.ladders) {
      if (Math.abs(Player.x - l.x) > 18) continue;
      const top = l.top * 16, bottom = l.bottom * 16;
      const nearTop = Math.abs(Player.y - top) < 18;
      const nearBottom = Math.abs(Player.y - bottom) < 18;
      if (!nearTop && !nearBottom) continue;
      const toTop = nearBottom;
      Player.x = l.x; Player.y = toTop ? top : bottom;
      Player.vy = 0; Player.vx = 0; Player.onGround = false; Player.jumps = 0;
      toast(toTop ? 'ЛЮК: НА КРЫШУ' : 'ЛЮК: В ВАГОН', 1.2, '#a9c8ff');
      Sound.sfx.jump(); spawnDust(Player.x, Player.y, 4);
      return true;
    }
    if (this.rally && !this.rally.joined && G.bossDefeated) {
      const gy = this.rally.y || this.groundTopAt(this.rally.x);
      if (Math.abs(Player.x - this.rally.x) < 62 && Math.abs(Player.y - gy) < 56) {
        return MoscowFX.join();
      }
    }
    if (this.rescue && !this.rescue.done && G.bossDefeated) {
      const gy = this.rescue.y || this.groundTopAt(this.rescue.x);
      if (Math.abs(Player.x - this.rescue.x) < 36 && Math.abs(Player.y - gy) < 48) {
        this.rescue.done = true; this.rescue.t = 0;
        G.bossDefeated = true;
        Player.invuln = 99;
        addScore(2500, this.rescue.x, gy - 40);
        SX.setBranch('trainTrotsky', 'rescued');
        say('ТРОЦКИЙ', 'ТЫ ПРИШЁЛ НЕ ЗА МОИМ ИМЕНЕМ. ТЫ ВЕРНУЛ МНЕ ПРАВО НЕ БЫТЬ МАТЕРИАЛОМ. ВОЗВРАЩАЙСЯ В СВОЁ ВРЕМЯ — МАТРИЦУ НЕЛЬЗЯ ВЫЛЕЧИТЬ ИЗ ПРОШЛОГО.', '#ffd84a', 6, 2);
        toast('ТРОЦКИЙ СПАСЁН · ГОЛОВНОЙ ПОЕЗД СВОБОДЕН', 3.4, '#7dff8e');
        Sound.sfx.power(); Haptic.notify('success');
        return true;
      }
    }
    // Резонансные голоса: начать удержание, затем защищать круг.
    let bestB = null, bd = 44;
    for (const b of this.beacons) {
      if (b.active) continue;
      const gy = this.groundTopAt(b.x);
      if (gy < 0 || this.groundTopAt(Player.x) !== gy) continue;
      const d = Math.hypot(Player.x - b.x, (Player.y - gy) * 0.65);
      if (d < bd) { bd = d; bestB = b; }
    }
    if (bestB) {
      this.interaction = { beacon: bestB };
      return this.startBeacon(bestB);
    }
    let best = null; bd = 34;
    for (const a of this.anchors) {
      const gy = this.groundTopAt(a.x);
      if (gy < 0) continue;
      const d = Math.hypot(Player.x - a.x, (Player.y - gy) * 0.65);
      if (d < bd) { bd = d; best = a; }
    }
    this.interaction = best ? { anchor: best } : null;
    if (!best) return false;
    const gy = this.groundTopAt(best.x);
    if (this.def.layers) {
      // У шва нет состояния «включено»: каждый контакт переносит между слоями.
      this.shiftLayer(false);
      this.checkpoint = { x: best.x + 12, y: gy };
      G.checkpoint = this.exportCheckpoint();
      return true;
    }
    if (!best.active) {
      best.active = true; best.t = 0;
      if (this.def.fold) {
        this.foldPhase = 1 - this.foldPhase; this.foldT = this.foldPhase ? 4 : 0; this.foldPulse = 0.35; this.foldHold = 6;
        toast('ШОВ ЗАМКНУТ · ФАЗА ' + (this.foldPhase ? 'B' : 'A') + ' · 6 С', 1.8, '#c9b8ff');
      } else {
        toast('ТОТЕМ ДЕРЖИТ МОСТ', 1.8, '#ffd84a');
      }
      Sound.sfx.power(); Haptic.notify('success'); spawnRing(best.x, gy - 18, true); spawnSparks(best.x, gy - 18, true);
      G.wave = Math.min(100, G.wave + 15);
    } else {
      toast(this.def.fold ? 'ШОВ УЖЕ СИНХРОНИЗИРОВАН' : 'ЭТОТ ТОТЕМ УЖЕ АКТИВЕН', 1.1, '#a9c8ff');
    }
    this.checkpoint = { x: best.x + 12, y: gy };
    G.checkpoint = this.exportCheckpoint();
    return true;
  },
  update(dt) {
    if (this.def.fold) {
      const f = this.def.fold;
      this.foldT += dt;
      const step = f.solid || 4;
      const period = Math.max(step * 2, f.period || step * 2);
      if (this.foldT >= period) this.foldT -= period;
      this.foldHold = Math.max(0, this.foldHold - dt);
      if (this.foldHold <= 0) this.foldPhase = Math.floor(this.foldT / step) % 2;
      this.foldPulse = Math.max(0, this.foldPulse - dt);
    }
    for (const a of this.anchors) a.t += dt;
    for (const k of this.kicks) k.t = Math.max(0, k.t - dt);
    for (const b of this.beacons) b.t += dt;
    this.layerPulse = Math.max(0, this.layerPulse - dt);
    if (this.def.train || this.def.travel) this.trainDistance += dt * ((this.def.train && this.def.train.speed) || (this.def.travel && this.def.travel.speed) || 80);
    if (typeof MoscowFX !== 'undefined') MoscowFX.update(dt);
    if (this.rescue && this.rescue.done) {
      this.rescue.t += dt;
      if (this.rescue.t > 4.2 && G.mode === 'play') levelClear();
    }
    if (this.channeling !== null) {
      const b = this.beacons[this.channeling];
      const gy = b ? this.groundTopAt(b.x) : -1;
      if (!b || b.active || gy < 0 || Math.hypot(Player.x - b.x, (Player.y - gy) * 0.65) > 88 || Player.dead) {
        if (b && !b.active) toast('РЕЗОНАНС ПРЕРВАН · ВЕРНИСЬ В КРУГ', 1.2, '#ff8b7a');
        this.channeling = null;
      } else {
        b.charge = Math.min(b.need, b.charge + dt);
        b.waveT -= dt;
        if (b.waveT <= 0) { this.spawnBeaconWave(b); b.waveT = 2.4; }
        if (b.charge >= b.need) this.completeBeacon(b);
      }
    }
    if (this.def.chase && !Boss.active && !G.bossDefeated && !Player.dead) {
      this.chaseX += (this.def.chaseSpeed || 26) * dt;
      if (Player.x < this.chaseX + 24) {
        Player.x = this.chaseX + 24;
        if (Player.invuln <= 0) Player.hurt(1, this.chaseX + 120);
      }
    }
    // Кик срабатывает только по прыжку: это действие игрока, а не катапульта.
    this.kickReady = null;
    if (Player.onGround) {
      for (const k of this.kicks) {
        if (k.t <= 0 && Math.abs(Player.x - k.x) < 22 && Math.abs(Player.y - this.groundTopAt(k.x)) < 10) {
          this.kickReady = k; break;
        }
      }
    }
    // Подсказка взаимодействия всегда относится к ближайшему объекту.
    this.interaction = null;
    let bd = 34;
    for (const l of this.ladders) {
      if (Math.abs(Player.x - l.x) > 18) continue;
      const top = l.top * 16, bottom = l.bottom * 16;
      if (Math.abs(Player.y - top) < 18 || Math.abs(Player.y - bottom) < 18) this.interaction = { ladder: l };
    }
    if (this.rally && !this.rally.joined && G.bossDefeated) {
      const gy = this.rally.y || this.groundTopAt(this.rally.x);
      if (Math.abs(Player.x - this.rally.x) < 62 && Math.abs(Player.y - gy) < 56) this.interaction = { rally: this.rally };
    }
    if (this.rescue && !this.rescue.done && G.bossDefeated) {
      const gy = this.rescue.y || this.groundTopAt(this.rescue.x);
      if (Math.abs(Player.x - this.rescue.x) < 42 && Math.abs(Player.y - gy) < 48) this.interaction = { rescue: this.rescue };
    }
    for (const b of this.beacons) {
      if (b.active) continue;
      const gy = this.groundTopAt(b.x);
      if (gy < 0 || this.groundTopAt(Player.x) !== gy) continue;
      const d = Math.hypot(Player.x - b.x, (Player.y - gy) * 0.65);
      if (d < 44) { bd = d; this.interaction = { beacon: b }; }
    }
    for (const a of this.anchors) {
      const gy = this.groundTopAt(a.x);
      if (gy < 0) continue;
      const d = Math.hypot(Player.x - a.x, (Player.y - gy) * 0.65);
      if (d < bd) { bd = d; this.interaction = { anchor: a }; }
    }
  },
  tryKick() {
    const k = this.kickReady;
    if (!k || !Player.onGround) return false;
    const gy = this.groundTopAt(k.x);
    if (gy < 0) return false;
    Player.vy = -(k.power || 185); Player.onGround = false; Player.jumps = 1;
    k.t = 0.8; G.shake = Math.max(G.shake, 2);
    Sound.sfx.djump(); spawnDust(k.x, gy, 8); spawnRing(k.x, gy - 6, G.matrix);
    toast('КИК: ВЕРХНИЙ СЛОЙ', 1, '#a9c8ff');
    return true;
  },
  theme() { return this.def.theme; },
};

// движение с коллизиями: возвращает флаги касаний
function moveBody(e, dt) {
  const res = { wall: 0, ceiling: false, pit: false };
  e.x += e.vx * dt;
  const half = e.half !== undefined ? e.half : 6;
  let r = { x: e.x - half, y: e.y - e.h + 1, w: half * 2, h: e.h - 1 };
  let s = Level.rectSolid(r);
  if (s) {
    if (e.vx > 0) { e.x = s.x - half; res.wall = 1; } else if (e.vx < 0) { e.x = s.x + s.w + half; res.wall = -1; }
    e.vx = 0;
  }
  const prevBottom = e.y - e.vy * dt;
  e.y += e.vy * dt;
  r = { x: e.x - half, y: e.y - e.h + 1, w: half * 2, h: e.h - 1 };
  s = Level.rectSolid(r);
  e.onGround = false;
  if (s) {
    if (e.vy > 0) { e.y = s.y; e.onGround = true; e.vy = 0; }
    else { e.y = s.y + s.h + e.h; e.vy = 0; res.ceiling = true; }
  } else if (e.vy >= 0) {
    const pl = Level.platUnder(e.x, e.y, prevBottom, half);
    if (pl) { e.y = pl.y; e.onGround = true; e.vy = 0; }
  }
  if (e.onGround) e.jumps = 0;
  return res;
}

// ---------------------- ФОНОВЫЕ ТЕМЫ (параллакс) ----------------------
function bgFill(theme) {
  // Портретный Telegram-экран выше логических 224 px. Заливаем весь текущий
  // canvas, иначе нижняя полоса хранит прошлые кадры: за героем и пулями
  // тянется «млечный путь» из дождя, звёзд и вспышек.
  const vh = (typeof G !== 'undefined' && G.viewH) || H;
  if (theme === 'city') { rr(0, 0, W, vh, '#020208'); rr(0, 110, W, vh - 110, '#050510'); }
  else if (theme === 'construct') { rr(0, 0, W, vh, '#03000a'); rr(0, 100, W, vh - 100, '#080013'); }
  else if (theme === 'fold') { rr(0, 0, W, vh, '#090313'); rr(0, 96, W, vh - 96, '#120622'); }
  else if (theme === 'hotel') { rr(0, 0, W, vh, '#100508'); rr(0, 92, W, vh - 92, '#1b0b12'); }
  else if (theme === 'limbo') { rr(0, 0, W, vh, '#08090c'); rr(0, 86, W, vh - 86, '#111218'); }
  else if (theme === 'quiet') { rr(0, 0, W, vh, '#020409'); rr(0, 90, W, vh - 90, '#070a12'); }
  else if (theme === 'dream') { rr(0, 0, W, vh, '#070313'); rr(0, 92, W, vh - 92, '#110725'); }
  else if (theme === 'rail') { rr(0, 0, W, vh, '#08050a'); rr(0, 96, W, vh - 96, '#180910'); }
  else if (theme === 'moscow') { rr(0, 0, W, vh, '#11101c'); rr(0, 96, W, vh - 96, '#241a2a'); }
  else if (theme === 'dawn') { rr(0, 0, W, vh, '#090912'); rr(0, 94, W, vh - 94, '#181321'); }
  else { rr(0, 0, W, vh, '#000000'); rr(0, 120, W, vh - 120, '#020203'); }
}
function bgSky(theme, m, camX, camY) {
  const ox = Math.floor(-camX * 0.12) % 480;
  if (!m) {
    const vh = (typeof G !== 'undefined' && G.viewH) || H;
    const oy = Math.round(-camY * 0.1) % (H + 96);
    for (let j = oy - (H + 96); j < vh + H; j += H + 96) for (let i = ox - 480; i < W + 480; i += 480) DC.drawImage(Sprites.star, i, j, 480, H + 96);
  }
  if (theme === 'city') {
    // далёкий город
    const off = -((camX * 0.3) % 96), base = 168 - Math.round(camY);
    for (let i = -1; i < W / 96 + 2; i++) {
      const bx = i * 96 + off, bh = 30 + Math.floor(hash(i + Math.floor(camX * 0.3 / 96) + 7, 3) * 60);
      rr(bx, base - bh, 90, bh + 30, m ? '#030c06' : '#07070f');
      rr(bx, base - bh, 90, 1, m ? '#0a2a14' : '#14142a');
      for (let wy = base - bh + 6; wy < base; wy += 9) for (let wx = 8; wx < 86; wx += 14) {
        const on = hash(i * 31 + wx + Math.floor(camX * 0.3 / 96), wy) < 0.22;
        if (on) rr(bx + wx, wy, 3, 4, m ? '#0f5c28' : '#33305a');
      }
    }
    // дождь
    if (!m) {
      const ry = Math.floor(G.time * 260), dx = Math.floor(G.time * 90);
      DC.fillStyle = '#7a88b8';
      for (let i = 0; i < Math.floor(W / 3) + 4; i++) {
        const x = (i * 29 - dx) % (W + 40), yy = (i * 71 + ry) % 250 - 14;
        const sx = x < 0 ? x + W + 40 : x;
        rr(sx, yy - Math.round(camY), 1, 3, 'rgba(130,150,220,0.35)');
      }
    }
  } else if (theme === 'construct') {
    // сетка и плавающие контуры
    const off = -((camX * 0.25) % 64), base = -Math.round(camY * 0.5) % 64;
    DC.fillStyle = m ? '#071a0d' : '#120827';
    for (let x = off; x < W; x += 64) rr(x, 0, 1, H, m ? '#071a0d' : '#120827');
    for (let y = base; y < H; y += 64) rr(0, y, W, 1, m ? '#071a0d' : '#120827');
    const off2 = -((camX * 0.5) % 211);
    for (let i = -1; i < W / 211 + 2; i++) {
      const x = Math.floor(i * 211 + off2 + 40), y = 36 + Math.floor(hash(i + Math.floor(camX * 0.5 / 211), 9) * 80);
      const s = 8 + Math.floor(hash(i, 4) * 16);
      DC.strokeStyle = m ? '#0a3a18' : '#26134d';
      DC.strokeRect(x, y, s, s);
      rr(x + s / 2, y - 3, 1, 2, m ? '#0a3a18' : '#26134d');
    }
  } else if (theme === 'fold') {
    // Складка: второй город висит над первым и движется в противофазе.
    const off = -((camX * 0.28) % 112), base = 166 - Math.round(camY);
    for (let i = -1; i < W / 112 + 2; i++) {
      const x = i * 112 + off, h = 28 + Math.floor(hash(i + 4, 8) * 58);
      rr(x, base - h, 82, h, m ? '#04140a' : '#10071e');
      rr(x + 6, base - h - 12, 68, 12, m ? '#062412' : '#1b0b2c');
      rr(x + 12, base - h - 20, 48, 8, m ? '#0a3a18' : '#29103d');
      rr(x, base - h, 82, 1, m ? '#178a3c' : '#7a3ad1');
      for (let wy = base - h + 8; wy < base; wy += 12) rr(x + 9, wy, 64, 1, m ? '#0a2e14' : '#241038');
    }
    const seam = (Math.sin(G.time * 0.8) * 0.5 + 0.5) * 18;
    rr(0, 54 + seam - Math.round(camY * 0.1), W, 1, m ? '#0f5c28' : '#5b2a88');
  } else if (theme === 'hotel') {
    // Отель: тёплые этажи, уходящие в темноту.
    const off = -((camX * 0.22) % 96);
    for (let i = -1; i < W / 96 + 2; i++) {
      const x = i * 96 + off;
      rr(x, 0, 70, 168, m ? '#04140a' : '#180911');
      for (let y = 20; y < 155; y += 24) {
        rr(x + 7, y, 56, 2, m ? '#0a2e14' : '#3a1b2a');
        rr(x + 12, y + 6, 8, 10, m ? '#0a3a18' : '#572036');
        rr(x + 48, y + 6, 8, 10, m ? '#0a3a18' : '#572036');
      }
      rr(x + 34, 0, 1, 168, m ? '#0a2e14' : '#4a2030');
    }
    rr(0, 168 - Math.round(camY), W, 2, m ? '#0f5c28' : '#7a3a4a');
  } else if (theme === 'limbo') {
    // Лимб: монолиты несостоявшихся жизней и низкий туман.
    const off = -((camX * 0.18) % 132);
    for (let i = -1; i < W / 132 + 2; i++) {
      const x = i * 132 + off, h = 40 + Math.floor(hash(i, 3) * 96);
      rr(x, 168 - h, 22, h, m ? '#04140a' : '#15161c');
      rr(x + 3, 168 - h + 5, 16, 1, m ? '#0a2e14' : '#292a33');
      rr(x + 26, 168 - h * 0.55, 8, h * 0.55, m ? '#062412' : '#1b1c24');
    }
    DC.globalAlpha = 0.18;
    for (let j = 0; j < 3; j++) rr(0, 120 + j * 20 + Math.sin(G.time + j) * 4, W, 8, m ? '#3dff7a' : '#c9c9e0');
    DC.globalAlpha = 1;
  } else if (theme === 'quiet') {
    // Тишина: дождь висит в воздухе, пока игрок не действует.
    const off = -((camX * 0.15) % 80), flow = G.playerAction ? G.time * 170 : 0;
    DC.fillStyle = m ? '#0a2e14' : '#111827';
    for (let i = 0; i < 54; i++) {
      const x = (i * 47 + off) % (W + 30), y = (i * 37 + flow) % 210;
      rr(x < 0 ? x + W + 30 : x, y, 1, 3 + (i % 3), m ? '#0a3a18' : '#1c2638');
    }
    DC.strokeStyle = m ? '#0a2e14' : '#141c2a';
    for (let r = 28; r < 150; r += 28) { DC.beginPath(); DC.arc(W * 0.5, 100, r + Math.sin(G.time) * 2, 0, Math.PI * 2); DC.stroke(); }
  } else if (theme === 'dream') {
    // Общий сон: два города движутся в противофазе, между ними — швы.
    const off = -((camX * 0.22) % 120), base = 166 - Math.round(camY);
    for (let i = -1; i < W / 120 + 2; i++) {
      const x = i * 120 + off, h = 30 + Math.floor(hash(i + 11, 2) * 62);
      rr(x, base - h, 86, h, m ? '#04140a' : '#100824');
      rr(x + 9, base - h - 10, 62, 10, m ? '#072412' : '#1a0c32');
      rr(x, base - h, 86, 1, m ? '#178a3c' : '#8a5ad1');
      for (let wy = base - h + 10; wy < base - 4; wy += 14) {
        rr(x + 10, wy, 18, 2, m ? '#0a3a18' : '#3a205c');
        rr(x + 48, wy, 26, 2, m ? '#0a3a18' : '#2a1748');
      }
      const eyeY = base - h - 24;
      DC.strokeStyle = m ? '#0f5c28' : '#5a388c';
      DC.beginPath(); DC.ellipse(x + 42, eyeY, 13, 5, 0, 0, Math.PI * 2); DC.stroke();
      rr(x + 41, eyeY - 2, 3, 4, m ? '#178a3c' : '#b88aff');
    }
    const drift = (G.tick * 9) % 96;
    DC.globalAlpha = 0.16;
    for (let i = -1; i < W / 96 + 2; i++) rr(i * 96 + drift, 54 + Math.sin(i + G.tick * 0.4) * 8, 54, 1, m ? '#3dff7a' : '#c9b8ff');
    DC.globalAlpha = 1;
  } else if (theme === 'moscow') {
    if (typeof MoscowFX !== 'undefined') MoscowFX.drawBackground(m, camX, camY);
  } else if (theme === 'rail') {
    if (Level.def && Level.def.train) {
      TrainFX.drawBackground(m, camX, camY);
      return;
    }
    // Поезд-кик: рельсы, столбы и приближающийся разрыв.
    const off = -((camX * 0.4) % 88);
    for (let i = -1; i < W / 88 + 2; i++) {
      const x = i * 88 + off;
      rr(x, 30, 3, 142, m ? '#0a3a18' : '#30202c');
      rr(x - 8, 42, 19, 2, m ? '#0f5c28' : '#573044');
      rr(x + 1, 43, 1, 1, m ? '#3dff7a' : '#ff9a7a');
    }
    rr(0, 164 - Math.round(camY), W, 2, m ? '#0f5c28' : '#6a344d');
    const roff = -((camX * 1.2) % 24);
    for (let i = -1; i < W / 24 + 2; i++) rr(i * 24 + roff, 169 - Math.round(camY), 14, 2, m ? '#0a3a18' : '#39222e');
    rr(0, 174 - Math.round(camY), W, 1, m ? '#178a3c' : '#a44c64');
  } else if (theme === 'dawn') {
    // Сад согласия: тёплый свет не решает, каким будет день.
    const sunX = W * 0.74, sunY = 54 - Math.round(camY * 0.08);
    DC.globalAlpha = 0.2;
    pcircle(DC, sunX, sunY, 28 + Math.sin(G.tick) * 2, m ? '#3dff7a' : '#ffd7a0');
    DC.globalAlpha = 1;
    const off = -((camX * 0.16) % 150);
    for (let i = -1; i < W / 150 + 2; i++) {
      const x = i * 150 + off, h = 40 + Math.floor(hash(i, 6) * 40);
      rr(x + 10, 166 - h, 3, h, m ? '#0a3a18' : '#2d2331');
      DC.globalAlpha = 0.5;
      pcircle(DC, x + 12, 160 - h, 19, m ? '#0a3a18' : '#3b2b42');
      pcircle(DC, x + 2, 166 - h, 13, m ? '#0a3a18' : '#34263b');
      DC.globalAlpha = 1;
    }
    rr(0, 167 - Math.round(camY), W, 1, m ? '#0f5c28' : '#705064');
  } else {
    // порог: две реальности
    const off = -((camX * 0.2) % 128);
    for (let i = -1; i < W / 128 + 2; i++) {
      const x = i * 128 + off;
      rr(x, 0, 1, H, m ? '#071a0d' : '#0a0a0d');
      DC.fillStyle = m ? '#082a12' : '#0d0d12';
      const y = 60 + hash(i + Math.floor(camX * 0.2 / 128), 2) * 80;
      DC.fillRect(x - 30, y, 60, 1);
      DC.fillRect(x - 20, y + 4, 40, 1);
    }
    // тонкая белая линия горизонта
    rr(0, 148 - Math.round(camY), W, 1, m ? '#0a2a14' : '#15151c');
  }
}

// ---------------------- ТАЙЛЫ И ДЕКОР ----------------------
function drawGround(s, m, camX) {
  const x0 = Math.max(s.x, Math.floor(camX / 16) * 16 - 16), x1 = Math.min(s.x + s.w, camX + W + 32);
  for (let x = x0; x < x1; x += 16) {
    const row = s.y, depth = Math.min(3, ROWS - Math.floor(row / 16));
    const armoredTrain = !!(Level.def && Level.def.train);
    if (Level.theme() === 'moscow') {
      if (x < 790) {
        rr(x, row, 16, 16, m ? '#06130a' : '#272733');
        rr(x, row, 16, 2, m ? '#178a3c' : '#b5a897');
        rr(x, row + 2, 16, 14, m ? '#08240f' : '#1a1a24');
        rr(x + 7, row + 2, 1, 14, m ? '#0f5c28' : '#3b3b48');
        rr(x + 2, row + 6, 2, 2, m ? '#3dff7a' : '#d2c39e');
      } else {
        rr(x, row, 16, 16, m ? '#05130a' : '#29212b');
        rr(x, row, 16, 3, m ? '#178a3c' : '#8b7180');
        rr(x, row + 3, 16, 13, m ? '#08240f' : '#1b1720');
        rr(x + 7, row + 3, 1, 13, m ? '#0a2e14' : '#3a2d39');
        rr(x, row + 9, 16, 1, m ? '#0a2e14' : '#342835');
      }
    } else if (armoredTrain) {
      rr(x, row, 16, 16, m ? '#06130a' : '#252532');
      rr(x, row, 16, 2, m ? '#178a3c' : '#9a92a8');
      rr(x, row + 2, 16, 14, m ? '#08240f' : '#191923');
      rr(x + 7, row + 2, 1, 14, m ? '#0f5c28' : '#363648');
      rr(x + 2, row + 5, 2, 2, m ? '#3dff7a' : '#b5a88a');
      rr(x + 12, row + 11, 2, 2, m ? '#3dff7a' : '#b5a88a');
      if (((x / 16) | 0) % 5 === 0) Font.draw('БРО', x + 1, row + 7, m ? '#178a3c' : '#705064', { scale: 1 });
    } else if (Level.theme() === 'city') {
      rr(x, row, 16, 3, m ? '#0c3a1a' : '#3c3c52');
      rr(x, row, 16, 1, m ? '#176a30' : '#7a7a98');
      rr(x, row + 3, 16, 13, m ? '#08240f' : '#1b1b2c');
      for (let y = row + 16; y < row + 40; y += 16) { rr(x, y, 16, 1, m ? '#0a3a18' : '#232338'); }
      rr(x + 7, row + 3, 1, 13, m ? '#0a2e14' : '#101020');
      for (let ty = 0; ty < depth; ty++) {
        const yy = row + ty * 16;
        if (hash(x / 16, ty) < 0.3) { rr(x, yy, 1, 3, m ? '#116b2a' : '#3a3a55'); rr(x + 1, yy + 1, 1, 4, m ? '#0a4a1c' : '#2a2a44'); }
      }
    } else if (Level.theme() === 'construct') {
      rr(x, row, 16, 16, m ? '#05130a' : '#0a0513');
      rr(x, row, 16, 1, m ? '#178a3c' : '#7a3ad1');
      rr(x, row, 1, 16, m ? '#0b2e16' : '#2a1044');
      rr(x + 8, row + 4, 1, 1, m ? '#1c8c3c' : '#4d2a80');
      rr(x + 4, row + 8, 2, 1, m ? '#116b2a' : '#3a1a60');
      rr(x, row + 15, 16, 1, m ? '#071a0d' : '#160a28');
    } else if (Level.theme() === 'fold') {
      rr(x, row, 16, 16, m ? '#05130a' : '#130922');
      rr(x, row, 16, 1, m ? '#178a3c' : '#7a3ad1');
      rr(x + 7, row, 1, 16, m ? '#0a2e14' : '#2b1245');
      rr(x, row + 8, 16, 1, m ? '#0a2e14' : '#211036');
      if (hash(x / 16, row) < 0.35) rr(x + 3, row + 3, 5, 1, m ? '#178a3c' : '#a06bff');
    } else if (Level.theme() === 'hotel') {
      rr(x, row, 16, 16, m ? '#05130a' : '#211018');
      rr(x, row, 16, 2, m ? '#178a3c' : '#9a5a64');
      rr(x + 7, row + 2, 1, 14, m ? '#0a2e14' : '#381824');
      rr(x, row + 9, 16, 1, m ? '#0a2e14' : '#4a2030');
    } else if (Level.theme() === 'limbo') {
      rr(x, row, 16, 16, m ? '#05130a' : '#171820');
      rr(x, row, 16, 1, m ? '#178a3c' : '#62636d');
      rr(x + 7, row, 1, 16, m ? '#0a2e14' : '#202129');
      rr(x, row + 8, 16, 1, m ? '#0a2e14' : '#24252d');
    } else if (Level.theme() === 'quiet') {
      rr(x, row, 16, 16, m ? '#05130a' : '#0c111b');
      rr(x, row, 16, 1, m ? '#178a3c' : '#344157');
      rr(x + 7, row, 1, 16, m ? '#0a2e14' : '#161e2b');
      rr(x, row + 8, 16, 1, m ? '#0a2e14' : '#121927');
    } else if (Level.theme() === 'dream') {
      rr(x, row, 16, 16, m ? '#05130a' : '#160b2b');
      rr(x, row, 16, 1, m ? '#178a3c' : '#a06ae0');
      rr(x + 7, row, 1, 16, m ? '#0a2e14' : '#2a1448');
      rr(x, row + 8, 16, 1, m ? '#0a2e14' : '#211039');
      if (hash(x / 16, row) < 0.35) rr(x + 3, row + 3, 5, 1, m ? '#178a3c' : '#d19aff');
    } else if (Level.theme() === 'rail') {
      rr(x, row, 16, 16, m ? '#05130a' : '#211018');
      rr(x, row, 16, 2, m ? '#178a3c' : '#a44c64');
      rr(x + 3, row + 4, 10, 2, m ? '#0a2e14' : '#3d202d');
      rr(x + 7, row + 6, 1, 10, m ? '#0a2e14' : '#170b12');
    } else if (Level.theme() === 'dawn') {
      rr(x, row, 16, 16, m ? '#05130a' : '#211a25');
      rr(x, row, 16, 2, m ? '#178a3c' : '#a67c82');
      rr(x + 7, row + 2, 1, 14, m ? '#0a2e14' : '#342636');
      rr(x, row + 9, 16, 1, m ? '#0a2e14' : '#3a2b3d');
    } else {
      rr(x, row, 16, 16, m ? '#05130a' : '#050505');
      rr(x, row, 16, 1, m ? '#178a3c' : '#2a2a31');
      rr(x + 7, row, 1, 16, m ? '#0a2e16' : '#0a0a0d');
      rr(x, row + 8, 16, 1, m ? '#0a2e16' : '#0a0a0d');
    }
  }
  // травинки/мусор по кромке
  if (!m && Level.theme() === 'city') {
    for (let x = Math.max(s.x, x0); x < x1; x += 16) {
      const h = hash(x / 16, 77);
      if (h < 0.3) { rr(x + 3, s.y - 2, 1, 2, '#2b3d2a'); rr(x + 4, s.y - 3, 1, 3, '#2b3d2a'); }
      else if (h < 0.4) rr(x + 9, s.y - 1, 4, 1, '#4a4a5e');
    }
  }
}
function drawPlatform(p, m) {
  const theme = Level.theme();
  if (!Level.platActive(p)) {
    DC.globalAlpha = 0.22 + Math.sin(G.tick * 5 + p.x) * 0.08;
    rr(p.x, p.y, p.w, 2, G.matrix ? '#3dff7a' : '#a06bff');
    for (let x = p.x + 4; x < p.x + p.w; x += 10) rr(x, p.y + 4, 4, 1, G.matrix ? '#3dff7a' : '#7a3ad1');
    DC.globalAlpha = 1;
    return;
  }
  if (theme === 'moscow') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#b7a0ad');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#352936');
    for (let x = p.x + 5; x < p.x + p.w; x += 10) rr(x, p.y + 2, 2, 4, m ? '#0b2e16' : '#6b4d60');
  } else if (theme === 'rail' && Level.def && Level.def.train) {
    rr(p.x, p.y, p.w, 3, m ? '#178a3c' : '#b0a8b5');
    rr(p.x, p.y + 3, p.w, 3, m ? '#08240f' : '#2b2b39');
    for (let x = p.x + 4; x < p.x + p.w; x += 10) {
      rr(x, p.y + 1, 2, 2, m ? '#7dff8e' : '#e0d6bd');
      rr(x + 3, p.y + 3, 1, 3, m ? '#0f5c28' : '#44445a');
    }
  } else if (theme === 'fold') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : (p.phase === 1 ? '#7a3ad1' : '#b05ac8'));
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#1c0b30');
    for (let x = p.x + 4; x < p.x + p.w; x += 8) rr(x, p.y + 2, 1, 4, m ? '#0b2e16' : '#3d1758');
  } else if (theme === 'hotel') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#b06a72');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#3a1825');
    for (let x = p.x + 6; x < p.x + p.w; x += 12) rr(x, p.y + 2, 1, 4, m ? '#0b2e16' : '#6a3240');
  } else if (theme === 'limbo') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#777884');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#24252d');
    for (let x = p.x + 4; x < p.x + p.w; x += 8) rr(x, p.y + 2, 1, 4, m ? '#0b2e16' : '#3a3b45');
  } else if (theme === 'quiet') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#42516b');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#101724');
  } else if (theme === 'dream') {
    const c = p.layer === 1 ? '#c084fc' : p.layer === 0 ? '#7ae8ff' : '#a9c8ff';
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : c);
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#1b1033');
    for (let x = p.x + 5; x < p.x + p.w; x += 9) rr(x, p.y + 2, 1, 4, m ? '#0b2e16' : c);
  } else if (theme === 'rail') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#d06a7e');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#321522');
    for (let x = p.x + 5; x < p.x + p.w; x += 10) rr(x, p.y + 2, 2, 4, m ? '#0b2e16' : '#6e3145');
  } else if (theme === 'dawn') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#d0a0a8');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#332337');
    for (let x = p.x + 6; x < p.x + p.w; x += 12) rr(x, p.y + 2, 1, 4, m ? '#0b2e16' : '#705064');
  } else if (theme === 'city') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#8a8aa5');
    rr(p.x, p.y + 2, p.w, 4, m ? '#0b3a18' : '#2e2e48');
    rr(p.x, p.y + 6, 2, 1, m ? '#0a2e14' : '#1a1a2e');
    rr(p.x + p.w - 2, p.y + 6, 2, 1, m ? '#0a2e14' : '#1a1a2e');
    for (let x = p.x + 8; x < p.x + p.w - 2; x += 16) rr(x, p.y + 2, 1, 2, m ? '#0a2e14' : '#1a1a2e');
  } else if (theme === 'construct') {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#7a3ad1');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#160a28');
    for (let x = p.x + 6; x < p.x + p.w - 2; x += 12) rr(x, p.y + 2, 1, 4, m ? '#0b2e16' : '#2a1044');
  } else {
    rr(p.x, p.y, p.w, 2, m ? '#178a3c' : '#2a2a31');
    rr(p.x, p.y + 2, p.w, 4, m ? '#08240f' : '#0a0a0d');
  }
}
function drawProp(p, m, camX) {
  const x = p.x, gy = Level.groundTopAt(x + 8);
  if (gy < 0 && p.t !== 'eye') return;
  const t = p.t;
  if (t === 'lamp') {
    rr(x, gy - 48, 2, 48, m ? '#0f5c28' : '#262636');
    rr(x - 2, gy - 48, 6, 2, m ? '#1c8c3c' : '#7a7a98');
    const c = m ? '#7dff8e' : '#c9c9e0';
    rr(x - 2, gy - 46, 5, 1, c);
    rr(x - 1, gy - 45, 3, 1, c);
    DC.fillStyle = m ? 'rgba(80,255,140,0.10)' : 'rgba(180,180,240,0.08)';
    DC.beginPath(); DC.moveTo(x - 1, gy - 44); DC.lineTo(x - 12, gy); DC.lineTo(x + 13, gy); DC.lineTo(x + 3, gy - 44); DC.closePath(); DC.fill();
  } else if (t === 'cafe') {
    const w = 96, h = 58, y = gy - h;
    rr(x, y, w, h, m ? '#061a0c' : '#141422');
    rr(x, y, w, 3, m ? '#0a2e14' : '#3a3a55');
    rr(x + 8, y + 12, 56, 26, m ? '#0c3a18' : '#22223c');
    rr(x + 10, y + 14, 52, 22, m ? '#0f5c28' : '#3b3b6a');
    rr(x + 11, y + 14, 50, 2, m ? '#178a3c' : '#5a5a9a');
    // полосы света на мокром асфальте
    if (!m) { DC.fillStyle = 'rgba(90,90,180,0.12)'; DC.beginPath(); DC.moveTo(x + 10, y + 36); DC.lineTo(x - 6, gy); DC.lineTo(x + 70, gy); DC.lineTo(x + 62, y + 36); DC.closePath(); DC.fill(); }
    // вывеска
    rr(x + 62, y + 8, 28, 12, m ? '#04140a' : '#0a0a14');
    if (x + 64 >= camX && x + 88 <= camX + W) Font.draw('КАФЕ', x + 64, y + 11, m ? '#3dff7a' : '#ff5a4a', { scale: 1 });
    rr(x + 68, y + 26, 12, 32, m ? '#061a0c' : '#0a0a12');
    rr(x + 70, y + 28, 8, 14, m ? '#0c3a18' : '#1f1f38');
    rr(x + 70, y + 56, 8, 2, m ? '#178a3c' : '#3a3a55');
    // кот у порога
    Sprites.cat[m ? 'M' : 'N'][0] && drawAt(Sprites.cat[m ? 'M' : 'N'][0], x + 102, gy);
  } else if (t === 'sign') {
    rr(x, gy - 56, 2, 56, m ? '#0f5c28' : '#262636');
    rr(x - 4, gy - 60, 40, 14, m ? '#04140a' : '#0a0a14');
    rr(x - 4, gy - 60, 40, 1, m ? '#0a2e14' : '#3a3a55');
    Font.draw(p.s || '', x - 2, gy - 56, m ? '#3dff7a' : '#4a8aff', { scale: 1 });
  } else if (t === 'mirror') {
    const w = 26, h = 44, y = gy - h;
    rr(x, y, w, h, m ? '#0a2e14' : '#3a3a55');
    rr(x + 2, y + 2, w - 4, h - 4, m ? '#04140a' : '#08080f');
    rr(x + 3, y + 3, 1, h - 8, m ? '#178a3c' : '#7a7a98');
    // отражение: маленький силуэт
    const px = x + 13, py = gy - 8;
    rr(px - 3, py - 14, 7, 14, m ? '#0d4a1f' : '#1c1c2e');
    rr(px - 2, py - 20, 5, 6, m ? '#0d4a1f' : '#1c1c2e');
    rr(px + 1, py - 18, 2, 1, m ? '#3dff7a' : '#a9c8ff');
    if (m) for (let i = 0; i < 6; i++) rr(x + 3 + ((G.tick * 3 + i * 7) % (w - 6)), y + 4 + i * 6, 2, 1, '#0f5c28');
  } else if (t === 'eye') {
    const y = 36 + hash(x, 1) * 40;
    DC.fillStyle = m ? '#0f5c28' : '#1d1d2e';
    DC.beginPath(); DC.moveTo(x - 20, y); DC.lineTo(x, y - 12); DC.lineTo(x + 20, y); DC.lineTo(x, y + 12); DC.closePath(); DC.fill();
    DC.fillStyle = m ? '#116b2a' : '#08080f';
    DC.beginPath(); DC.moveTo(x - 17, y); DC.lineTo(x, y - 9); DC.lineTo(x + 17, y); DC.lineTo(x, y + 9); DC.closePath(); DC.fill();
    rr(x - 2, y - 5, 5, 10, m ? '#3dff7a' : '#ff3b4a');
    rr(x - 1, y - 3, 3, 6, m ? '#eaffea' : '#fff');
    rr(x, y - 2, 1, 3, '#000');
    rr(x - 16, y - 1, 10, 1, m ? '#0f5c28' : '#1d1d2e');
  } else if (t === 'circuit') {
    rr(x, 0, 1, gy, m ? '#0a2e14' : '#160a28');
    for (let y = 12; y < gy - 8; y += 22) {
      rr(x, y, 14, 1, m ? '#0f5c28' : '#2a1044');
      rr(x + 14, y, 1, 8, m ? '#0f5c28' : '#2a1044');
      rr(x + 13, y + 8, 4, 1, m ? '#0f5c28' : '#2a1044');
      if (hash(x, y) < 0.4) { rr(x + 14, y - 1, 2, 2, m ? '#178a3c' : '#4d2a80'); }
    }
  } else if (t === 'construct') {
    // диаграмма Конструкта: незамкнутый контур
    const y = 60;
    DC.strokeStyle = m ? '#0f5c28' : '#2a1044';
    DC.strokeRect(x, y, 64, 44);
    DC.strokeRect(x + 4, y + 4, 56, 36);
    DC.strokeStyle = m ? '#178a3c' : '#7a3ad1';
    DC.beginPath(); DC.arc(x + 32, y + 22, 16, 0.4, Math.PI * 2 - 0.8); DC.stroke();
    DC.beginPath(); DC.arc(x + 32, y + 22, 10, Math.PI, 4.2); DC.stroke();
    DC.beginPath(); DC.moveTo(x + 32, y + 22); DC.lineTo(x + 48, y + 8); DC.moveTo(x + 32, y + 22); DC.lineTo(x + 12, y + 34); DC.stroke();
    rr(x + 31, y + 21, 3, 3, m ? '#3dff7a' : '#a06bff');
    Font.draw('Я ЕСТЬ', x + 8, y + 48, m ? '#0f5c28' : '#2a1044', { scale: 1 });
  } else if (t === 'door') {
    const w = 22, h = 46, y = gy - h;
    rr(x, y, w, h, m ? '#04140a' : '#0a0a0f');
    rr(x, y, w, 2, m ? '#0a2e14' : '#3a3a55');
    rr(x + 2, y + 2, w - 4, h - 2, m ? '#08240f' : '#1c1c26');
    rr(x + 4, y + 6, w - 8, 1, m ? '#0f5c28' : '#2a2a35');
    rr(x + w - 6, y + h / 2, 2, 2, m ? '#3dff7a' : '#ffd84a');
    rr(x - 3, gy, w + 6, 2, m ? '#0a2e14' : '#14141c');
    Font.draw('ВХОД', x + 2, y - 10, m ? '#0f5c28' : '#2a2a35', { scale: 1 });
  } else if (t === 'silo') {
    // шахта: война, которую революция должна остановить
    const y = gy - 44;
    rr(x - 4, gy - 4, 40, 4, m ? '#0a2e14' : '#1d1d26');
    rr(x, y + 14, 32, 30, m ? '#08240f' : '#242432');
    rr(x, y + 14, 32, 2, m ? '#178a3c' : '#666680');
    rr(x + 2, y + 18, 28, 2, m ? '#0f5c28' : '#3a3a4a');
    // ракета
    rr(x + 11, y, 10, 34, m ? '#1c8c3c' : '#a8a8b8');
    rr(x + 12, y - 6, 8, 6, m ? '#3dff7a' : '#ff3b4a');
    rr(x + 13, y - 9, 6, 3, m ? '#7dff8e' : '#ffd8d8');
    rr(x + 11, y + 10, 10, 2, m ? '#0f5c28' : '#3a3a4a');
    rr(x + 11, y + 22, 10, 2, m ? '#0f5c28' : '#3a3a4a');
    rr(x + 7, y + 30, 4, 8, m ? '#0f5c28' : '#5a5a6e');
    rr(x + 21, y + 30, 4, 8, m ? '#0f5c28' : '#5a5a6e');
    rr(x - 2, y + 10, 4, 4, m ? '#0f5c28' : '#5a5a6e');
    rr(x + 30, y + 10, 4, 4, m ? '#0f5c28' : '#5a5a6e');
    if ((G.tick * 2 | 0) % 2 === 0) rr(x + 16, y - 13, 2, 2, '#ff3b4a');
    Font.draw('ПУСК', x + 7, gy - 4, m ? '#0f5c28' : '#5a2a30', { scale: 1 });
  } else if (t === 'terminal') {
    const y = gy - 30;
    rr(x, y, 28, 30, m ? '#04140a' : '#0a0a12');
    rr(x, y, 28, 2, m ? '#178a3c' : '#4a4a60');
    rr(x + 3, y + 4, 22, 13, m ? '#0a3a18' : '#161624');
    rr(x + 4, y + 5, 20, 1, m ? '#3dff7a' : '#ff5a4a');
    Font.draw('МИР?', x + 6, y + 8, m ? '#7dff8e' : '#ff8b7a', { scale: 1 });
    rr(x + 4, y + 20, 4, 2, m ? '#178a3c' : '#ff3b4a');
    rr(x + 10, y + 20, 4, 2, m ? '#178a3c' : '#ffd84a');
    rr(x + 16, y + 20, 4, 2, m ? '#178a3c' : '#4a8aff');
    rr(x + 3, y + 25, 22, 1, m ? '#0f5c28' : '#2a2a38');
    rr(x - 2, gy - 2, 32, 2, m ? '#0a2e14' : '#1d1d26');
    if ((G.tick * 3 | 0) % 3 === 0) Font.draw('ПУСК?', x + 2, y - 9, m ? '#3dff7a' : '#ff5a4a', { scale: 1 });
  } else if (t === 'fold') {
    const y = gy - 50;
    DC.strokeStyle = m ? '#178a3c' : '#8a4ad1';
    DC.strokeRect(x - 16, y, 38, 46);
    DC.strokeRect(x - 8, y - 8, 38, 46);
    rr(x + 2, y + 4, 1, 38, m ? '#3dff7a' : '#c98aff');
    rr(x - 14, y + 22, 46, 1, m ? '#0f5c28' : '#4d216e');
  } else if (t === 'column') {
    rr(x, gy - 62, 14, 62, m ? '#0a2e14' : '#301824');
    rr(x - 3, gy - 64, 20, 4, m ? '#178a3c' : '#9a5a64');
    rr(x - 3, gy - 4, 20, 4, m ? '#178a3c' : '#7a4250');
    for (let y = gy - 56; y < gy - 8; y += 10) rr(x + 3, y, 2, 8, m ? '#0f5c28' : '#572638');
  } else if (t === 'chandelier') {
    const y = 22 + hash(x, 3) * 24;
    rr(x + 8, 0, 1, y + 8, m ? '#0f5c28' : '#6a4250');
    rr(x, y + 8, 18, 2, m ? '#178a3c' : '#b07a72');
    rr(x + 2, y + 10, 2, 5, m ? '#178a3c' : '#8a5258');
    rr(x + 14, y + 10, 2, 5, m ? '#178a3c' : '#8a5258');
    rr(x + 7, y + 5, 4, 4, m ? '#7dff8e' : '#ffd8a0');
  } else if (t === 'ruin') {
    const h = 28 + Math.floor(hash(x, 4) * 28);
    rr(x, gy - h, 12, h, m ? '#0a2e14' : '#24252d');
    rr(x - 2, gy - h, 16, 3, m ? '#178a3c' : '#62636d');
    rr(x + 14, gy - h * 0.55, 8, h * 0.55, m ? '#062412' : '#1b1c24');
  } else if (t === 'still') {
    const y = gy - 34;
    DC.strokeStyle = m ? '#178a3c' : '#344157';
    for (let r = 8; r <= 24; r += 8) { DC.beginPath(); DC.arc(x + 8, y, r, 0, Math.PI * 2); DC.stroke(); }
    rr(x + 7, y - 12, 2, 12, m ? '#3dff7a' : '#a9c8ff');
    rr(x + 8, y - 1, 9, 2, m ? '#3dff7a' : '#a9c8ff');
  } else if (t === 'dreamer') {
    const y = gy - 13;
    rr(x - 4, y + 8, 38, 5, m ? '#0a3a18' : '#2a1740');
    rr(x, y + 3, 30, 5, m ? '#0f5c28' : '#5b377a');
    rr(x + 4, y, 8, 4, m ? '#3dff7a' : '#d8b4e8');
    rr(x + 13, y + 1, 15, 3, m ? '#178a3c' : '#8a68a0');
    rr(x - 2, y + 13, 3, 3, m ? '#0a2e14' : '#1a1028');
    rr(x + 33, y + 13, 3, 3, m ? '#0a2e14' : '#1a1028');
    if ((G.tick * 2 | 0) % 3 === 0) Font.draw('Z', x + 28, y - 10, m ? '#3dff7a' : '#c9b8ff', { scale: 1 });
  } else if (t === 'rail') {
    rr(x, gy - 54, 3, 54, m ? '#0a3a18' : '#3c2432');
    rr(x - 10, gy - 52, 23, 3, m ? '#0f5c28' : '#8a4258');
    rr(x + 6, gy - 47, 12, 8, m ? '#0a2e14' : '#21101a');
    rr(x + 8, gy - 45, 8, 4, (G.tick * 2 | 0) % 2 ? (m ? '#3dff7a' : '#ff5a4a') : (m ? '#0a3a18' : '#4a1c28'));
    Font.draw('НЕ СПАТЬ', x - 10, gy - 63, m ? '#0f5c28' : '#8a4258', { scale: 1 });
  } else if (t === 'tree') {
    const h = 44 + Math.floor(hash(x, 8) * 18);
    rr(x, gy - h, 4, h, m ? '#0a3a18' : '#4a3848');
    rr(x - 4, gy - 5, 12, 5, m ? '#0a2e14' : '#302232');
    DC.globalAlpha = 0.75;
    pcircle(DC, x + 2, gy - h, 17, m ? '#0a3a18' : '#70546c');
    pcircle(DC, x - 9, gy - h + 8, 11, m ? '#0a3a18' : '#62465c');
    pcircle(DC, x + 13, gy - h + 9, 12, m ? '#0a3a18' : '#795a70');
    DC.globalAlpha = 1;
    if (hash(x, 9) < 0.6) rr(x + 8, gy - h - 5, 2, 2, m ? '#7dff8e' : '#ffe6b0');
  } else if (t === 'mira') {
    const img = Sprites.eMira[m ? 'M' : 'N'][Math.floor(G.tick * 3) % 2];
    drawAt(img, x, gy);
    if (!m) { // чёрная кошка рядом
      const c = Sprites.cat.N[Math.floor(G.tick * 2) % 2];
      drawAt(c, x - 20, gy);
    }
  } else if (t === 'cat') {
    const c = Sprites.cat[m ? 'M' : 'N'][Math.floor(G.tick * 2) % 2];
    drawAt(c, x + 14, gy);
  }
}
function drawWater(camX, m) {
  const y = 200;
  for (const g of Level.solids) {
    const x0 = Math.max(0, g.x - camX), x1 = Math.min(W, g.x + g.w - camX);
    if (x1 <= 0 || x0 >= W) continue;
  }
  // вода только в ямах: рисуем полосу снизу и обрезаем по участкам земли
  rr(0, y, W, H - y, m ? '#02160a' : '#071026');
  for (let i = 0; i < 3; i++) {
    const yy = y + i * 7;
    DC.fillStyle = m ? (i === 0 ? '#12a344' : '#0a4a20') : (i === 0 ? '#3a5a9a' : '#162a52');
    for (let x = 0; x < W; x += 8) {
      const ph = Math.sin((x + camX) * 0.08 + G.tick * (2.2 + i * 0.5) + i) * 2;
      DC.fillRect(x, yy + Math.round(ph), 8, 1);
    }
  }
  // закрываем воду там, где есть земля (её рисует уровень), оставляем блики в ямах
  for (const g of Level.solids) {
    const sx = g.x - camX;
    if (sx > W || sx + g.w < 0) continue;
    rr(sx, g.y + 16, g.w, 40, m ? '#05130a' : '#1b1b2c');
  }
}

// ---------------------- ШВЫ, ТОТЕМЫ И КИКИ ----------------------
function drawLevelMechanics() {
  if (Level.interaction && Level.interaction.ladder && !Player.dead) {
    const l = Level.interaction.ladder;
    const top = l.top * 16, bottom = l.bottom * 16;
    const onTop = Math.abs(Player.y - top) < 18;
    Font.draw(onTop ? '↑: СПУСТИТЬСЯ В ВАГОН' : '↑: ПОДНЯТЬСЯ НА КРЫШУ', l.x, top - 25, '#fff3c4', { align: 'center', scale: 1 });
  }
  for (const a of Level.anchors) {
    const gy = Level.groundTopAt(a.x);
    if (gy < 0) continue;
    const active = a.active;
    const c = active ? (G.matrix ? '#7dff8e' : '#ffd84a') : (G.matrix ? '#178a3c' : '#6a5a8a');
    rr(a.x - 2, gy - 30, 4, 30, G.matrix ? '#0a3a18' : '#1a1524');
    rr(a.x - 9, gy - 32, 18, 4, c);
    rr(a.x - 6, gy - 28, 12, 2, c);
    rr(a.x - 1, gy - 42, 2, 10, c);
    rr(a.x - 5, gy - 46, 10, 4, c);
    if (active) {
      DC.globalAlpha = 0.22;
      pcircle(DC, a.x, gy - 24, 17 + Math.sin(a.t * 4) * 3, c);
      DC.globalAlpha = 1;
    }
    if (Level.interaction && Level.interaction.anchor === a && !Player.dead) {
      const label = Level.def.layers ? '↑: СМЕНИТЬ СЛОЙ' : Level.def.fold ? '↑: ПЕРЕКЛЮЧИТЬ ШОВ' : Level.def.stillTime ? '↑: ТОТЕМ / ПАУЗА' : '↑: АКТИВИРОВАТЬ ТОТЕМ';
      Font.draw(label, a.x, gy - 58, '#eaffea', { align: 'center', scale: 1 });
    }
    Font.draw(Level.def.layers ? Level.layerName() : (active ? 'ДЕРЖИТ' : 'ШОВ'), a.x, gy - 49, c, { align: 'center', scale: 1 });
  }
  for (const b of Level.beacons) {
    const gy = Level.groundTopAt(b.x);
    if (gy < 0) continue;
    const active = b.active, channeling = Level.channeling === b.idx;
    const c = active ? '#7dff8e' : channeling ? '#ffe9a8' : (G.matrix ? '#3dff7a' : '#d8a8ff');
    const pulse = 17 + Math.sin(b.t * 4 + b.idx) * 3;
    DC.globalAlpha = active ? 0.24 : 0.14;
    pcircle(DC, b.x, gy - 22, pulse + 9, c);
    DC.globalAlpha = 1;
    DC.strokeStyle = c; DC.lineWidth = 1;
    DC.beginPath(); DC.arc(b.x, gy - 22, pulse, 0, Math.PI * 2); DC.stroke();
    rr(b.x - 2, gy - 37, 4, 30, G.matrix ? '#0a3a18' : '#241a30');
    rr(b.x - 8, gy - 40, 16, 4, c);
    rr(b.x - 5, gy - 45, 10, 3, c);
    if (active) {
      rr(b.x - 1, gy - 54, 2, 9, c);
      rr(b.x - 5, gy - 51, 10, 2, c);
    }
    Font.draw(active ? 'СВОБОДЕН' : (b.name || 'ГОЛОС'), b.x, gy - 61, c, { align: 'center', scale: 1 });
    if (!active) {
      const w = 34, ratio = clamp(b.charge / b.need, 0, 1);
      rr(b.x - w / 2, gy - 12, w, 3, '#1b1524');
      rr(b.x - w / 2, gy - 12, Math.round(w * ratio), 3, c);
    }
    if (Level.interaction && Level.interaction.beacon === b && !Player.dead) {
      Font.draw('↑: НАЧАТЬ РЕЗОНАНС', b.x, gy - 74, '#fff3c4', { align: 'center', scale: 1 });
    }
  }
  for (const k of Level.kicks) {
    const gy = Level.groundTopAt(k.x);
    if (gy < 0) continue;
    const ready = Level.kickReady === k;
    const c = ready ? '#eaffea' : (G.matrix ? '#3dff7a' : '#a9c8ff');
    rr(k.x - 13, gy - 3, 26, 3, G.matrix ? '#0a3a18' : '#1c2433');
    rr(k.x - 10, gy - 5, 20, 2, c);
    for (let i = 0; i < 3; i++) {
      const yy = gy - 13 - i * 6 - Math.round((G.tick * 12) % 6);
      rr(k.x - 4, yy, 8, 1, c); rr(k.x - 2, yy - 2, 4, 1, c);
    }
    if (ready) Font.draw('ПРЫЖОК: КИК', k.x, gy - 38, c, { align: 'center', scale: 1 });
  }
}

function drawChaseWall() {
  if (!Level.def.chase) return;
  const x = Level.chaseX - 44;
  if (x > G.camX + W + 80) return;
  const c = G.matrix ? '#3dff7a' : '#c05aff';
  DC.globalAlpha = 0.24;
  rr(x - 28, 0, 60, H, c);
  DC.globalAlpha = 0.75;
  for (let y = 0; y < H; y += 9) {
    const off = Math.floor(Math.sin(G.tick * 11 + y) * 8);
    rr(x + off, y, 18, 2, c);
  }
  DC.globalAlpha = 1;
  rr(x + 24, 0, 3, H, '#eaffea');
  if (!Boss.active) Font.draw('РАЗРЫВ', x + 8, 26, '#f3d8ff', { align: 'center', scale: 1 });
}

// ---------------------- РЕНДЕР МИРА ----------------------
function drawWorld(camX, camY) {
  const m = G.matrix;
  bgFill(Level.theme());
  DC.save(); DC.translate(-Math.floor(camX), -Math.floor(camY));
  bgSky(Level.theme(), m, camX, camY);
  // декор позади
  for (const p of Level.def.props) if (p.x > camX - 40 && p.x < camX + W + 40) drawProp(p, m, camX);
  // вода/ямы (под землёй)
  drawWater(camX, m);
  // земля
  for (const s of Level.solids) if (s.x + s.w > camX - 32 && s.x < camX + W + 32) drawGround(s, m, camX);
  for (const p of Level.plats) if (p.x + p.w > camX - 16 && p.x < camX + W + 16) drawPlatform(p, m);
  if (Level.def.train) TrainFX.drawStructures();
  drawLevelMechanics();
  Stealth.drawSenses();
  Hack.drawWorld();
  // портал
  Portal.draw();
  // враги, пули, герой, частицы
  for (const e of Enemies.list) drawEnemy(e);
  Boss.draw();
  drawChaseWall();
  if (Level.def.train) TrainFX.drawRescue();
  if (Level.def.theme === 'moscow' && typeof MoscowFX !== 'undefined') MoscowFX.drawWorld();
  drawItems();
  Player.draw();
  drawBullets();
  drawParticles();
  DC.restore();
}

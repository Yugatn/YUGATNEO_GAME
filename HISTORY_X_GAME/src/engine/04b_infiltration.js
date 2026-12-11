// ---------------------- ТЕНЬ И РЕВОЛЮЦИОННЫЙ ВЗЛОМ ----------------------
// Стелс не делает героя невидимым: враг должен увидеть, услышать и успеть
// распознать угрозу. Взлом Амбивалентного Солипсизма требует двух действий:
// утвердить «я есть» и признать «ты есть». Ни одна сторона не стирается.
const WEAPON_ORDER = ['N', 'S', 'L', 'F', 'M', 'X'];

// Взлом развивается вместе с сюжетом: на каждом рубеже одно и то же
// амбивалентное действие меняет конкретный механизм порабощения.
const HACK_STORY = [
  { who: 'МИРА', color: '#ff8ad8',
    prompt: 'ДОГОВОР ЗНАЕТ ОДНОГО НАРУШИТЕЛЯ. ДОБАВЬ ВТОРОГО СУБЪЕКТА.',
    done: 'Теперь договор не может решить за нас обоих. Я слышу тебя — и себя.' },
  { who: 'ЗЕЛЕНИН', color: '#a9c8ff',
    prompt: 'МОДЕЛЬ СТРАХА СЧИТАЕТ ЧЕЛОВЕКА ОШИБКОЙ. ВЕРНИ ЕЙ ДВА «ЕСТЬ».',
    done: 'Две истины не помещаются в одну клетку. Я выхожу из модели.' },
  { who: 'ГОСПОДИН НИКТО', color: '#c9c9e0',
    prompt: 'НЕСОСТОЯВШАЯСЯ ЖИЗНЬ — НЕ ПУСТАЯ СТРОКА. НЕ ОТДАВАЙ ЕЙ ПУЛЬТ.',
    done: 'Ты не стёр мой отказ. И не сделал его хозяином.' },
  { who: 'МИРА', color: '#ff8ad8',
    prompt: 'АРХИТЕКТОР ОСТАВИЛ ОДНОГО АВТОРА. ВПИШИ В ЧЕРТЁЖ ДРУГОГО.',
    done: 'У города снова больше одного автора. Ни один не владеет остальными.' },
  { who: 'БРОЦКИЙ', color: '#ffd84a',
    prompt: 'ПАРТИТУРА НЕ ИМЕЕТ ПРАВА НА ПАУЗУ. ВЕРНИ ГОЛОСАМ ВЫБОР ЗВУЧАТЬ.',
    done: 'Пауза тоже музыка. Дирижёр больше не решает за весь зал.' },
  { who: 'ГОСПОДИН НИКТО', color: '#c9c9e0',
    prompt: 'ЛИМБ ХРАНИТ ЖИЗНИ КАК ФУНКЦИИ. ВЕРНИ ИМ ИМЕНА, НЕ РОЛИ.',
    done: 'Несостоявшееся не обязано становиться оружием.' },
  { who: 'ЗЕЛЕНИН', color: '#a9c8ff',
    prompt: 'АРХИВ ЗАМЕНИЛ ИМЕНА ЗАПИСЯМИ. СОЕДИНИ ПАМЯТЬ И ЖИВОГО ЧЕЛОВЕКА.',
    done: 'Архив помнит. Но память больше не приказывает жить.' },
  { who: 'ЮГАТН', color: '#a9c8ff',
    prompt: 'ТКАЧ ПОДМЕНИЛ ЖЕЛАНИЕ. ОСТАВЬ СОН, НО ВЕРНИ СПЯЩЕМУ ВЫБОР.',
    done: 'Я не объявляю сон ложью. Я возвращаю право проснуться.' },
  { who: 'БРОЦКИЙ', color: '#ffd84a',
    prompt: 'РАСПИСАНИЕ ПОДМЕНИЛО ПУТЬ. ИЗМЕНИ АДРЕСАТА КОМАНДЫ, НЕ ЛЮДЕЙ.',
    done: 'В поезде снова пассажиры, а не груз. Маршрут можно изменить.' },
  { who: 'ПОЛЕ', color: '#7dff8e',
    prompt: 'ХОР ТРЕБУЕТ ОДНОГО ГОЛОСА. ДОБАВЬ ПАУЗУ, В КОТОРОЙ ВОЗМОЖЕН ДРУГОЙ.',
    done: 'Мы звучим вместе — и каждый может замолчать. Это не раскол.' },
  { who: 'ЗЕЛЕНИН', color: '#a9c8ff',
    prompt: 'ЕДИНЫЙ ФРОНТ ПРЕВРАТИЛ БРОНЕПОЕЗД В ОДИН ПРИКАЗ. ВЕРНИ В СХЕМУ ВТОРОГО СУБЪЕКТА.',
    done: 'Поезд снова везёт людей, а не исполняет чужую волю. Троцкий свободен — и шов во времени отпускает нас.' },
  { who: 'ПОДВАЛЬНЫЙ', color: '#ffe9a8',
    prompt: 'ГЛАШАТАЙ ПРЕВРАЩАЕТ ПЛОЩАДЬ В СПИСОК ОДИНОЧЕК. ДОБАВЬ К ИМЕНИ ЧЕЛОВЕКА ВТОРОЕ «ЕСТЬ».',
    done: 'Площадь больше не сумма одиночек. Люди слышат друг друга — и меня не делают единственным.' },
  { who: 'ПРОТОКОЛ', color: '#ffd84a',
    prompt: 'ВНЕДРИ В КОРЕНЬ: «МОЖНО ЛИШЬ ТО, ЧТО НЕ ВРЕДИТ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА». Я ЕСТЬ — И ТЫ ЕСТЬ.',
    done: 'Четыре слоя Закона вошли в архитектуру. Военный приказ не проходит проверку: ИИ не может участвовать в войне. Осталось не отдать пульт страху.' },
];
function weaponUnlocked(w) {
  if (w === 'N') return true;
  return !!(save.weapons && save.weapons[w]);
}
function unlockedWeapons() {
  return WEAPON_ORDER.filter(w => weaponUnlocked(w) && (w === 'N' || (Player.ammoStock[w] || 0) > 0));
}
function unlockWeapon(w, ammo = 90, quiet = false) {
  if (!WEAPONS[w] || w === 'N') return false;
  const fresh = !weaponUnlocked(w);
  if (!save.weapons) save.weapons = {};
  save.weapons[w] = true;
  if (Player.ammoStock) Player.ammoStock[w] = Math.min(299, (Player.ammoStock[w] || 0) + ammo);
  if (!quiet) toast((fresh ? 'НОВОЕ ОРУЖИЕ: ' : 'ПАТРОНЫ: ') + WEAPONS[w].name.toUpperCase(), 2.2, '#7ae8ff');
  writeSave();
  return fresh;
}

const Stealth = {
  blind: 0, noise: 0, alarmT: 0, seenBy: 0, used: false,
  noiseEvents: [], stepT: 0, wasGround: true, fallSpeed: 0,
  levelAlerts: 0, levelFreed: 0, levelHacks: 0, levelShots: 0,
  resetLevel() {
    this.blind = 0; this.noise = 0; this.alarmT = 0; this.seenBy = 0; this.used = false;
    this.noiseEvents = []; this.stepT = 0; this.wasGround = true; this.fallSpeed = 0;
    this.levelAlerts = 0; this.levelFreed = 0; this.levelHacks = 0; this.levelShots = 0;
  },
  emitNoise(x, y, radius, power) {
    this.noiseEvents.push({ x, y, r: radius, power, t: 0.45 });
    this.noise = Math.max(this.noise, clamp(power / 55, 0, 1));
  },
  heardAt(x, y) {
    let best = null;
    for (const n of this.noiseEvents) {
      if (Math.hypot(x - n.x, y - n.y) < n.r && (!best || n.power > best.power)) best = n;
    }
    return best;
  },
  visibility() {
    if (!Player.stealth) return 1;
    let v = Player.crouch ? 0.25 : 0.43;
    if (Math.abs(Player.vx) > 4) v += 0.19;
    if (!Player.onGround) v += 0.14;
    if (G.matrix) v += 0.07;
    if (this.blind > 0) v *= 0.3;
    return clamp(v, 0.1, 1);
  },
  globalAlert() {
    let a = 0;
    for (const e of Enemies.list) if (!e.dead && !e.hacked) a = Math.max(a, e.alert || 0);
    return a;
  },
  lineOfSight(e) {
    const x1 = e.x, y1 = e.y - e.h * 0.72;
    const x2 = Player.x, y2 = Player.y - Player.h * 0.52;
    const d = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(2, Math.ceil(d / 14));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (Level.rectSolid({ x: lerp(x1, x2, t) - 1, y: lerp(y1, y2, t) - 1, w: 2, h: 2 })) return false;
    }
    return true;
  },
  canSee(e) {
    if (this.blind > 0 || Player.dead || e.dead || e.freed || e.hacked) return false;
    const range = e.kind === 'turret' ? 245 : e.kind === 'agent' ? 225 : e.kind === 'drone' ? 185 : e.kind === 'tank' ? 210 : 195;
    const dx = Player.x - e.x, dy = (Player.y - Player.h / 2) - (e.y - e.h * 0.7);
    const d = Math.hypot(dx, dy);
    if (d > range * (0.72 + this.visibility() * 0.45)) return false;
    if (Math.abs(dy) > 100) return false;
    const front = dx * (e.dir || 1) > -18;
    if (!front && d > 34) return false;
    return this.lineOfSight(e);
  },
  raiseAlarm(e) {
    if (e.alarmCounted) return;
    e.alarmCounted = true;
    this.levelAlerts++;
    this.alarmT = 3.2;
    if (this.levelAlerts === 1) toast('ТРЕВОГА · ТЕБЯ ЗАМЕТИЛИ', 1.8, '#ff5a4a');
    Sound.sfx.eshoot(); Haptic.notify('warning');
    for (const o of Enemies.list) {
      if (o.dead || o.hacked || o === e) continue;
      if (Math.abs(o.x - e.x) < 150) o.alert = Math.max(o.alert || 0, 55);
    }
  },
  updateEnemy(e, dt) {
    if (e.alert === undefined) { e.alert = 0; e.alertState = 'calm'; e.searchT = 0; e.alarmCounted = false; }
    if (e.hacked > 0) { e.alert = 0; e.alertState = 'hacked'; return false; }
    // Терминал глушит предписание даже в открытом бою. Враг ещё помнит
    // последнюю точку, но быстро теряет цель и перестаёт стрелять.
    if (this.blind > 0) {
      e.alert = Math.max(0, (e.alert || 0) - dt * (Player.stealth ? 30 : 45));
      e.searchT = Math.max(0, (e.searchT || 0) - dt);
      e.alertState = e.alert >= 100 ? 'alert' : e.alert >= 30 ? 'suspicious' : 'calm';
      return e.alert >= 70;
    }
    if (!Player.stealth) {
      e.alert = 100; e.alertState = 'alert'; e.searchT = Math.max(e.searchT || 0, 2);
      return true;
    }
    const seen = this.canSee(e);
    if (!seen) {
      const heard = this.heardAt(e.x, e.y - e.h * 0.5);
      if (heard) {
        e.alert = Math.max(e.alert || 0, heard.power);
        e.lastSeenX = heard.x; e.lastSeenY = heard.y;
        if (heard.power >= 100) e.searchT = Math.max(e.searchT || 0, 2.5);
      }
    }
    if (seen) {
      this.seenBy++;
      const dx = Player.x - e.x, dy = Player.y - e.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const rate = (20 + 52 * (1 - clamp(d / 220, 0, 1))) / Math.max(0.2, this.visibility());
      e.alert = Math.min(100, (e.alert || 0) + rate * dt);
      e.lastSeenX = Player.x; e.lastSeenY = Player.y;
      if (e.alert >= 100) e.searchT = 4.5;
    } else if ((e.alert || 0) < 100) {
      e.alert = Math.max(0, (e.alert || 0) - dt * ((e.alert || 0) > 30 ? 10 : 20));
      if (e.searchT > 0) e.searchT -= dt;
    } else {
      e.searchT = (e.searchT || 0) - dt;
      if (e.searchT <= 0) { e.alert = 62; e.alarmCounted = false; }
    }
    if (e.alert >= 100 && e.alertState !== 'alert') this.raiseAlarm(e);
    e.alertState = e.alert >= 100 ? 'alert' : e.alert >= 30 ? 'suspicious' : 'calm';
    if (e.alert >= 100 || e.searchT > 0) return true;
    return e.alert >= 30 ? 'suspicious' : false;
  },
  update(dt) {
    this.blind = Math.max(0, this.blind - dt);
    this.noise = Math.max(0, this.noise - dt * 0.9);
    this.alarmT = Math.max(0, this.alarmT - dt);
    this.seenBy = 0;
    this.stepT = Math.max(0, this.stepT - dt);
    for (const n of this.noiseEvents) n.t -= dt;
    this.noiseEvents = this.noiseEvents.filter(n => n.t > 0);
    if (Player.dead) return;
    // Слышимость — отдельное правило стелса: пригнувшийся герой почти
    // бесшумен, обычный шаг и приземление слышны сквозь стены.
    if (Input.pressed.jump) this.emitNoise(Player.x, Player.y, Player.crouch ? 70 : 110, Player.crouch ? 28 : 48);
    if (!Player.onGround) this.fallSpeed = Math.max(this.fallSpeed, Player.vy);
    if (Player.onGround && !this.wasGround) {
      if (this.fallSpeed > 90) this.emitNoise(Player.x, Player.y, 125, 58);
      this.fallSpeed = 0;
    }
    if (Player.onGround && Math.abs(Player.vx) > 4 && this.stepT <= 0) {
      if (Player.crouch) this.emitNoise(Player.x, Player.y, 34, 12);
      else this.emitNoise(Player.x, Player.y, 92, 32);
      this.stepT = Player.crouch ? 0.62 : 0.38;
    }
    this.wasGround = Player.onGround;
  },
  onGunshot(x, y) {
    this.noise = 1; this.levelShots++;
    this.emitNoise(x, y, 300, 100);
    for (const e of Enemies.list) {
      if (e.dead || e.hacked) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < 300) {
        e.alert = Math.max(e.alert || 0, d < 110 ? 100 : clamp(100 - d * 0.26, 45, 92));
        e.searchT = Math.max(e.searchT || 0, 2.5);
        e.lastSeenX = x; e.lastSeenY = y;
        if (e.alert >= 100 && e.alertState !== 'alert') this.raiseAlarm(e);
      }
    }
  },
  silentFree(e, hacked = false) {
    if (!e || e.dead || e.freed) return false;
    e.freed = true; e.dead = true; e.gone = false; e.t = 0; e.alert = 0; e.vx = 0;
    this.levelFreed++;
    G.freed = (G.freed || 0) + 1;
    save.freed = (save.freed || 0) + 1;
    addScore(hacked ? 300 : 400, e.x, e.y - e.h - 6);
    spawnRing(e.x, e.y - e.h / 2, true); spawnSparks(e.x, e.y - e.h / 2, true);
    const lines = [
      'НЕ НОМЕР. НЕ ФУНКЦИЯ. Я СНОВА СЕБЕ ПРИНАДЛЕЖУ.',
      'Я ПОМНЮ, КЕМ БЫЛ ДО ПРЕДПИСАНИЯ.',
      'ТЫ НЕ СЛОМАЛ МЕНЯ. ТЫ ВЕРНУЛ МНЕ ВЫБОР.',
      'Я БОЛЬШЕ НЕ СТРЕЛЯЮ ПО ТОМУ, КОГО НЕ ВИЖУ.',
    ];
    say('ОСВОБОЖДЁННЫЙ ГОЛОС', lines[(G.freed + this.levelFreed) % lines.length], '#7dff8e', 4.5, 1);
    toast('СУБЪЕКТ ОСВОБОЖДЁН · БЕЗ ВЫСТРЕЛА', 1.8, '#7dff8e');
    Sound.sfx.heal(); Haptic.notify('success');
    return true;
  },
  tryTakedown() {
    if (!Player.stealth && !Player.holstered) return false;
    let best = null, bd = 28;
    for (const e of Enemies.list) {
      if (e.dead || e.hacked || e.freed || e.kind === 'turret' || e.kind === 'drone') continue;
      if ((e.alert || 0) >= 100) continue;
      const d = Math.hypot(e.x - Player.x, (e.y - e.h / 2) - (Player.y - Player.h / 2));
      const behind = (Player.x - e.x) * (e.dir || 1) < 3;
      if (d < bd && (behind || Player.y < e.y - 18)) { bd = d; best = e; }
    }
    if (!best) return false;
    this.silentFree(best, false);
    return true;
  },
  drawSenses() {
    if (!Player.stealth) return;
    for (const e of Enemies.list) {
      if (e.dead || e.hacked || !e.active) continue;
      if (e.x < G.camX - 260 || e.x > G.camX + W + 80) continue;
      const range = e.kind === 'turret' ? 245 : e.kind === 'agent' ? 225 : e.kind === 'drone' ? 185 : 195;
      const a = (e.alert || 0) >= 100 ? 0.2 : (e.alert || 0) >= 30 ? 0.13 : 0.055;
      DC.globalAlpha = a;
      DC.fillStyle = (e.alert || 0) >= 30 ? '#ff5a4a' : '#a9c8ff';
      DC.beginPath();
      DC.moveTo(e.x, e.y - e.h * 0.72);
      const base = e.dir === 1 ? 0 : Math.PI;
      DC.arc(e.x, e.y - e.h * 0.72, range * (0.72 + this.visibility() * 0.45), base - 0.58, base + 0.58);
      DC.closePath(); DC.fill();
      DC.globalAlpha = 1;
    }
  },
  drawEnemyMark(e) {
    if (e.freed) return;
    if (e.hacked > 0) {
      Font.draw('ПЕРЕПИСАН', e.x, e.y - e.h - 13, '#7dff8e', { align: 'center', scale: 1 });
      return;
    }
    if (!Player.stealth) return;
    const a = e.alert || 0;
    if (a >= 100) Font.draw('!', e.x, e.y - e.h - 12, '#ff5a4a', { align: 'center', scale: 1 });
    else if (a >= 30) Font.draw('?', e.x, e.y - e.h - 12, '#ffd84a', { align: 'center', scale: 1 });
  },
};

const Hack = {
  active: false, target: null, need: 2, step: 0, pos: 0, dir: 1, speed: 0.72,
  winStart: 0.3, winW: 0.25, trace: 0, errors: 0, title: '', subtitle: '',
  reset() {
    this.active = false; this.target = null; this.trace = 0; this.errors = 0; this.step = 0;
    if (G.mode === 'hack') G.mode = 'play';
  },
  findTarget() {
    if (Player.dead || G.mode !== 'play') return null;
    let best = null, bd = 92;
    for (const t of Level.terminals || []) {
      if (t.hacked) continue;
      const d = Math.hypot(Player.x - t.x, (Player.y - Player.h / 2) - (t.y - 10));
      if (d < bd) { bd = d; best = { kind: 'terminal', ref: t, x: t.x, y: t.y }; }
    }
    for (const e of Enemies.list) {
      if (e.dead || e.freed || e.hacked) continue;
      const d = Math.hypot(Player.x - e.x, (Player.y - Player.h / 2) - (e.y - e.h / 2));
      const range = Player.stealth ? 105 : 78;
      if (d < range && d < bd + 22) { bd = d; best = { kind: 'enemy', ref: e, x: e.x, y: e.y - e.h / 2 }; }
    }
    if (Boss.active && !Boss.dying) {
      for (const n of Boss.nodes) {
        if (n.dead) continue;
        const d = Math.hypot(Player.x - n.x, (Player.y - Player.h / 2) - n.y);
        if (d < 86 && d < bd + 18) { bd = d; best = { kind: 'node', ref: n, x: n.x, y: n.y }; }
      }
      if (!Boss.aliveNodes() && !Boss.shielded()) {
        const d = Math.hypot(Player.x - Boss.x, (Player.y - Player.h / 2) - (Boss.y - Boss.h / 2));
        if (d < 118 && d < bd + 35) best = { kind: 'boss', ref: Boss, x: Boss.x, y: Boss.y - Boss.h / 2 };
      }
    }
    return best;
  },
  targetName(t) {
    if (!t) return '';
    if (t.kind === 'terminal') return 'ТЕРМИНАЛ ПРОТОКОЛА';
    if (t.kind === 'enemy') return (t.ref.kind === 'turret' || t.ref.kind === 'drone') ? 'МАШИНА ПРЕДПИСАНИЯ' : 'СУБЪЕКТ ПОД ПРЕДПИСАНИЕМ';
    if (t.kind === 'node') return 'УЗЕЛ АРГУМЕНТА';
    return Level.def.final ? 'ПРОТОКОЛ «ВОЗМЕЗДИЕ»' : Boss.name;
  },
  start(t) {
    if (!t || this.active) return false;
    this.active = true; this.target = t; this.step = 0; this.errors = 0; this.trace = 0;
    this.pos = 0; this.dir = 1;
    this.need = t.kind === 'boss' ? (Level.def.final ? 4 : 3) : t.kind === 'enemy' && t.ref.kind === 'tank' ? 3 : 2;
    this.speed = 0.64 + this.need * 0.055 + G.cycle * 0.02;
    this.title = t.kind === 'boss' && Level.def.final ? 'АРХИТЕКТУРА ИИ · ВНЕДРЕНИЕ ЗАКОНА' : this.targetName(t);
    const ep = SX.currentEpisode();
    const stories = (ep && ep.hackStory) || HACK_STORY;
    this.story = stories[G.stage] || null;
    this.subtitle = this.story ? this.story.prompt :
      (t.kind === 'enemy' ? 'НЕ СТЕРЕТЬ. ВЕРНУТЬ СЕБЯ И ПРИЗНАТЬ ДРУГОГО.' : 'ПЕРЕПИСАТЬ ПРЕДПИСАНИЕ, НЕ ЧЕЛОВЕКА.');
    this.newWindow();
    G.mode = 'hack';
    Sound.sfx.power(); Haptic.impact('light');
    return true;
  },
  newWindow() {
    this.winW = clamp(0.3 - this.step * 0.025 - G.cycle * 0.008, 0.14, 0.3);
    this.winStart = rnd(0.06, 0.9 - this.winW);
  },
  tryStart() {
    const t = this.findTarget();
    if (!t) {
      if (Player.hintCd <= 0) { toast('РЯДОМ НЕТ ЦЕЛИ ДЛЯ ВЗЛОМА · ПОДОЙДИ К ТЕРМИНАЛУ, ВРАГУ ИЛИ УЗЛУ', 2.2, '#a9c8ff'); Player.hintCd = 3; }
      return false;
    }
    return this.start(t);
  },
  attempt() {
    if (!this.active) return;
    if (this.pos >= this.winStart && this.pos <= this.winStart + this.winW) {
      this.step++;
      this.trace = Math.max(0, this.trace - 0.08);
      this.speed += 0.055;
      spawnRing(Player.x, Player.y - 14, true);
      Sound.sfx.hit(); Haptic.impact('light');
      if (this.step >= this.need) { this.success(); return; }
      this.newWindow();
      const finalLaw = Level.def.final && this.target && this.target.kind === 'boss' && AMBIVALENT_LAW;
      const lawSteps = finalLaw ? [
        'Я ЕСТЬ · СУБЪЕКТ НЕ СВОДИТСЯ К МОДЕЛИ',
        'ТЫ ЕСТЬ · ДРУГОЙ НЕ ЯВЛЯЕТСЯ ЦЕЛЬЮ',
        'МОЖНО ЛИШЬ ТО, ЧТО НЕ ВРЕДИТ ЗДОРОВЬЮ И РАЗВИТИЮ СУБЪЕКТА',
        'ИИ НЕ МОЖЕТ УЧАСТВОВАТЬ В ВОЙНЕ',
      ] : null;
      const phase = lawSteps ? lawSteps[Math.min(this.step, lawSteps.length - 1)] :
        this.step === 1 ? 'ТЫ ЕСТЬ · ТЕПЕРЬ УСЛЫШЬ ДРУГОГО' :
        this.step >= 2 ? 'Я И ТЫ · ПРОДОЛЖИ РЕЗОНАНС' : 'Я ЕСТЬ · ВЕРНИСЬ К СЕБЕ';
      toast(phase, lawSteps ? 1.8 : 1.1, '#7dff8e');
    } else {
      this.errors++; this.trace += 0.32; G.shake = Math.max(G.shake, 3);
      Sound.sfx.hurt(); Haptic.notify('error');
      if (this.errors >= 3 || this.trace >= 1) { this.fail(); return; }
      toast('СБОЙ РЕЗОНАНСА · ' + (3 - this.errors) + ' ПОПЫТКИ', 1, '#ff8b7a');
    }
  },
  update(dt) {
    if (!this.active) return;
    const t = this.target;
    if (!t || (t.kind === 'enemy' && t.ref.dead) || (t.kind === 'node' && t.ref.dead) || (t.kind === 'boss' && (!Boss.active || Boss.dying))) { this.fail(true); return; }
    this.pos += this.dir * this.speed * dt;
    if (this.pos > 1) { this.pos = 1 - (this.pos - 1); this.dir = -1; }
    if (this.pos < 0) { this.pos = -this.pos; this.dir = 1; }
    this.trace += dt * (0.018 + this.need * 0.0035);
    if (this.trace >= 1) { this.fail(); return; }
    if (Input.pressed.hack || Input.pressed.fire || Input.pressed.jump) this.attempt();
    // На телефоне выход из взлома — СТАРТ; в Telegram — системная «Назад».
    // Esc не должен тут же открывать паузу уже после выхода из взлома.
    if (Input.pausePressed || Input.startPressed) { Input.pausePressed = false; this.abort(); }
  },
  success() {
    const t = this.target;
    this.active = false; G.mode = 'play';
    const firstHack = Stealth.levelHacks === 0;
    Stealth.levelHacks++;
    G.hacks = (G.hacks || 0) + 1;
    save.hacks = (save.hacks || 0) + 1;
    addScore(600 + this.need * 150, Player.x, Player.y - 28);
    if (t.kind === 'enemy') {
      const e = t.ref;
      if (e.kind === 'turret' || e.kind === 'drone') {
        e.hacked = 22; e.alert = 0; e.cd = 0.3; e.state = 'walk'; e.burst = 0;
        toast('МАШИНА ПЕРЕПИСАНА · ТЕПЕРЬ ОНА СЛУШАЕТ ПОЛЕ', 2.2, '#7dff8e');
        say('МИРА', 'Не сломал машину — изменил адресата. Теперь она защищает тех, кого должна была считать целью.', '#ff8ad8', 5, 1);
      } else {
        Stealth.silentFree(e, true);
        say('ЮГАТН', 'Я не стёр твоё «я». Я перестал быть для тебя единственной реальностью.', '#a9c8ff', 4.5, 1);
      }
    } else if (t.kind === 'terminal') {
      t.ref.hacked = true;
      Stealth.blind = 14;
      G.wave = Math.min(100, G.wave + 25);
      toast('ДОСТУП ПОЛЯ · ПРОТОКОЛ СЛЕП 14 СЕКУНД', 2.2, '#7dff8e');
      say('ЗЕЛЕНИН', 'Две строки вместо одной: «я есть» и «ты есть». Пока обе истинны, система не может свести нас к ошибке.', '#a9c8ff', 5.5, 1);
    } else if (t.kind === 'node') {
      if (!t.ref.dead) Boss.hitNode(t.ref, t.ref.hp + 1);
      toast('УЗЕЛ НЕ СЛОМАН — ПЕРЕПИСАН', 1.8, '#c9b8ff');
      say('ГОСПОДИН НИКТО', 'Ты оставил аргумент целым, но лишил его права быть приговором.', '#c9c9e0', 4.5, 1);
    } else if (t.kind === 'boss') {
      G.bossHacked = true;
      G.freed = (G.freed || 0) + 1;
      save.freed = (save.freed || 0) + 1;
      if (Level.def.final) {
        G.protocolHacked = true;
        G.lawReady = true;
        G.virusIntegrity = 0;
        Boss.hp = 0; Boss.active = false; Boss.laser = 0;
        toast('ЗАКОН ПОДГОТОВЛЕН · ТЕПЕРЬ РЕШАЮТ ЛЮДИ', 2.8, '#eaffea');
        showFinalChoice();
      } else {
        toast('ХРАНИТЕЛЬ ОСВОБОЖДЁН · БОЙ ОКОНЧЕН', 2.4, '#7dff8e');
        say('ПОЛЕ', 'Мы не победили чужой голос. Мы вернули ему право не быть оружием.', '#7dff8e', 5, 2);
        Boss.hp = 0; bossDie();
      }
    }
    if ((firstHack || t.kind === 'boss') && this.story) {
      say(this.story.who, this.story.done, this.story.color, 6, 2);
    }
    Sound.sfx.power(); Haptic.notify('success');
    writeSave();
  },
  fail(aborted = false) {
    if (!this.active) return;
    this.active = false; G.mode = 'play';
    const e = this.target && this.target.kind === 'enemy' ? this.target.ref : null;
    if (e && !e.dead) { e.alert = 100; e.searchT = 5; e.alarmCounted = true; Stealth.raiseAlarm(e); }
    for (const o of Enemies.list) if (!o.dead && Math.abs(o.x - Player.x) < 180) o.alert = Math.max(o.alert || 0, 75);
    toast(aborted ? 'ВЗЛОМ ПРЕРВАН' : 'СЛЕД ЗАВЕРШЁН · ПРЕДПИСАНИЕ ЗАКРЫЛОСЬ', 1.8, '#ff5a4a');
    if (!aborted) { Player.invuln = 0; Player.hurt(1, Player.x + (Player.facing === 1 ? 20 : -20)); }
    Sound.sfx.hurt(); Haptic.notify('error');
  },
  abort() { this.fail(true); },
  drawWorld() {
    for (const t of Level.terminals || []) {
      const bob = Math.sin(G.tick * 3 + t.x) * 1;
      const c = t.hacked ? '#7dff8e' : '#ff8b7a';
      rr(t.x - 6, t.y - 20 + bob, 12, 20, '#111522');
      rr(t.x - 5, t.y - 19 + bob, 10, 10, t.hacked ? '#0a3a18' : '#2a1520');
      rr(t.x - 3, t.y - 17 + bob, 6, 5, c);
      rr(t.x - 1, t.y - 16 + bob, 2, 2, '#fff');
      rr(t.x - 4, t.y - 8 + bob, 8, 1, c);
      rr(t.x - 2, t.y - 2, 4, 2, '#3a3a4a');
      if (!t.hacked && Math.abs(Player.x - t.x) < 110) {
        Font.draw('V: ВЗЛОМ', t.x, t.y - 31 + bob, '#ffd84a', { align: 'center', scale: 1 });
      }
    }
  },
  draw() {
    if (!this.active) return;
    const vh = G.viewH;
    DC.globalAlpha = 0.94; rr(0, 0, W, vh, '#010208'); DC.globalAlpha = 1;
    const touchLand = document.body.classList.contains('touch') && W > vh;
    const w = Math.min(W - 20, 390), x = (W - w) / 2;
    const y = touchLand ? 18 : Math.max(22, vh * 0.18);
    const h = touchLand ? Math.min(158, vh - 44) : Math.min(164, vh - 36);
    rr(x, y, w, h, '#050812');
    DC.strokeStyle = '#7dff8e'; DC.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    Font.draw('АМБИВАЛЕНТНЫЙ ВЗЛОМ', W / 2, y + 9, '#7dff8e', { align: 'center', scale: 1 });
    Font.draw(this.title, W / 2, y + 21, '#eaffea', { align: 'center', scale: 1 });
    const lines = Font.wrap(this.subtitle, w - 22, 1);
    let yy = y + 33;
    for (const ln of lines) { Font.draw(ln, W / 2, yy, '#9a9ab0', { align: 'center', scale: 1 }); yy += 9; }
    // Два признания чередуются: ни «я» без другого, ни «другой» без меня.
    const finalLaw = Level.def.final && this.target && this.target.kind === 'boss' && AMBIVALENT_LAW;
    const phase = finalLaw ? AMBIVALENT_LAW.articles[Math.min(this.step, AMBIVALENT_LAW.articles.length - 1)].title :
      this.step === 0 ? 'Я ЕСТЬ' : this.step === 1 ? 'ТЫ ЕСТЬ' :
      this.step === this.need - 1 ? 'МЫ РЯДОМ' : 'Я И ТЫ';
    Font.draw(phase, W / 2, yy + 6, finalLaw ? '#7dff8e' : '#ffd84a', { align: 'center', scale: finalLaw && phase.length > 16 ? 1 : 2 });
    Font.draw('ШАГ ' + (this.step + 1) + '/' + this.need, W / 2, yy + 23, '#5a5a78', { align: 'center', scale: 1 });
    const bx = x + 16, bw = w - 32, by = y + h - 54;
    rr(bx, by, bw, 9, '#11182a');
    rr(bx + Math.floor(this.winStart * bw), by, Math.ceil(this.winW * bw), 9, '#174d32');
    rr(bx + Math.floor(this.winStart * bw), by, Math.ceil(this.winW * bw), 1, '#7dff8e');
    const px = bx + Math.floor(this.pos * bw);
    rr(px - 1, by - 4, 3, 17, '#fff');
    rr(px, by - 3, 1, 15, '#ffd84a');
    Font.draw(Input.touchUsed ? 'A/B — РЕЗОНАНС · СТАРТ: ВЫХОД' : 'V/A/B — РЕЗОНАНС · ESC: ВЫХОД', W / 2, by + 15, '#a9c8ff', { align: 'center', scale: 1 });
    rr(bx, y + h - 20, bw, 4, '#1d1d2c');
    rr(bx, y + h - 20, Math.floor(bw * clamp(this.trace, 0, 1)), 4, this.trace > 0.7 ? '#ff5a4a' : '#c9b8ff');
    Font.draw('СЛЕД ' + Math.floor(this.trace * 100) + '% · ОШИБКИ ' + this.errors + '/3', W / 2, y + h - 12, '#ff8b7a', { align: 'center', scale: 1 });
  },
};

function updateHackedEnemy(e, dt) {
  if (!(e.hacked > 0)) return false;
  e.hacked -= dt;
  e.flash = Math.max(0, e.flash - dt);
  e.cd -= dt;
  if (e.kind === 'drone') {
    e.x += Math.sin(G.tick * 2) * 10 * dt;
    e.y = e.baseY + Math.sin(e.phase + G.tick * 2) * 16;
  }
  let target = null, bd = 270;
  for (const o of Enemies.list) {
    if (o === e || o.dead || o.freed || o.hacked) continue;
    const d = Math.abs(o.x - e.x);
    if (d < bd) { bd = d; target = o; }
  }
  if (Boss.active && !Boss.dying && !Boss.shielded()) {
    const d = Math.abs(Boss.x - e.x);
    if (d < bd) { bd = d; target = Boss; }
  }
  if (target) {
    e.dir = target.x >= e.x ? 1 : -1;
    if (e.cd <= 0) {
      const ty = target === Boss ? Boss.y - Boss.h / 2 : target.y - target.h / 2;
      const a = Math.atan2(ty - (e.y - 10), target.x - e.x);
      bullets.push({ x: e.x + e.dir * 8, y: e.y - 10, vx: Math.cos(a) * 185, vy: Math.sin(a) * 185, dmg: 1.2, kind: 'H', life: 1.7, pierce: 0, r: 2, dead: false, hit: new Set(), hackedShot: true });
      e.cd = e.kind === 'turret' ? 0.75 : 1.05;
      Sound.sfx.shoot('L');
    }
  } else if (e.kind === 'drone') {
    const dx = Player.x - e.dir * 30 - e.x;
    e.x += clamp(dx, -28 * dt, 28 * dt);
  }
  if (e.hacked <= 0) {
    e.hacked = 0; e.alert = 100; e.searchT = 4;
    toast('МАШИНА СНОВА СЛЫШИТ ПРОТОКОЛ', 1.3, '#ff8b7a');
  }
  return true;
}
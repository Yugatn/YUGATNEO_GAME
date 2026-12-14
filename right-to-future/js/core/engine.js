/* engine.js — игровой цикл, сцены, переходы между локациями (внутри страницы и между HTML-страницами),
 * загрузка глав, завершение главы, «режим орка», снимок забега для отдельных страниц-локаций. */
(function () {
  'use strict';
  var RTF = window.RTF, $ = RTF.$, S = RTF.S, U = RTF.util, clamp = U.clamp, ui = RTF.ui, reg = RTF.registry;
  var E = RTF.engine = { scenes: {}, scene: null, carried: null, last: 0 };

  RTF.env = {
    get persistent() { try { var k = '__rtf_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; } },
    get inlineOnly() { return /[?&]inline=1/.test(location.search); }
  };

  /* ---------- сцены ---------- */
  E.registerScene = function (id, impl) { impl.id = id; E.scenes[id] = impl; };
  E.setScene = function (id, params) { E.scene = E.scenes[id]; E.sceneName = id; if (E.scene.activate) E.scene.activate(params || {}); };

  /* ---------- правила игры (общий API для модулей контента) ---------- */
  E.limitLife = function () {
    var l = S.life; ['focus', 'education', 'support', 'risk', 'reputation', 'rank', 'quality', 'fitness', 'dna', 'brain', 'repro', 'stress'].forEach(function (k) { if (l[k] != null) l[k] = clamp(l[k], 0, 100); });
    if (l.brainCap != null) { l.brainCap = clamp(l.brainCap, 20, 100); if (l.brain > l.brainCap) l.brain = l.brainCap; }
    l.karma = clamp(l.karma, -100, 100);
  };
  E.once = function (id, fn) { var key = S.sceneId + ':' + id; if (S.visited.has(key)) return false; S.visited.add(key); fn(); E.limitLife(); ui.hud(); return true; };
  E.resume = function () {
    S.state = 'playing'; ui.hide();
    ui.msg(S.sceneId === 'street' ? 'Цель — добраться до зелёной двери.' : 'Исследуй помещение. F или кнопка действия — взаимодействие.');
    RTF.events.emit('resume');
  };
  E.addPoints = function (n) { S.points += n; };
  /** Единая выдача награды. fx: { education:2, focus:1, brain:2, karma:1, … }, pts — очки главы.
   *  opts.persist — сразу записать в сохранение (для разовых наград: теория, достижения, мини-игры).
   *  Награды заданий главы НЕ сохраняются сразу: они попадают в сохранение при завершении главы. */
  E.reward = function (fx, pts, opts) {
    opts = opts || {}; var l = S.life, save = RTF.save.data; if (!l) return;
    Object.keys(fx || {}).forEach(function (k) {
      if (k === 'brain') { if (RTF.health && RTF.health.heal) RTF.health.heal(fx[k]); else l.brain = (l.brain || 0) + fx[k]; }
      else l[k] = (l[k] || 0) + fx[k];
    });
    S.points += pts || 0; E.limitLife();
    if (opts.persist) { Object.keys(fx || {}).forEach(function (k) { save.life[k] = l[k]; }); if (fx.brain) save.life.brain = l.brain; RTF.save.persist(); }
    ui.hud();
  };
  RTF.heroLook = function () { return RTF.Character.look(RTF.save.appearance, { age: S.level ? S.level.age : 18, n: S.n }); };

  /* ---------- миссии ---------- */
  function missionImpl() { return S.mission ? reg.missions[S.mission.kind] : null; }
  E.missionReady = function () { var m = missionImpl(); return !S.mission || !m || m.ready(S.mission); };
  E.missionHint = function () { var m = missionImpl(); return m ? m.hint(S.mission) : ''; };
  function makeMission(lv) { var m = lv && lv.mission && reg.missions[lv.mission]; return m ? m.create(lv) : null; }
  E.makeMission = makeMission;
  RTF.events.on('hud', function () {
    var m = missionImpl(), el = $('missionProgress'); if (!el) return;
    var text = m ? m.hint(S.mission) + (m.hud ? m.hud(S.mission) : '') : '';
    if (el.textContent !== text) el.textContent = text;
  });

  /* ---------- пауза, помощь, действия ---------- */
  E.pause = function () {
    if (S.state === 'playing') { S.state = 'paused'; ui.show('Пауза', 'Твоя цель — развитие, а не драки.', [['Продолжить', E.resume], ['Начать заново', function () { E.loadLevel(S.n); }]]); }
    else if (S.state === 'paused') E.resume();
  };
  RTF.actions = {
    pause: E.pause,
    help: function () { if (S.state !== 'playing' || RTF.Street.data && RTF.Street.data.police) return; if (S.conflict) return RTF.social.conflictTalk(); if (E.scene.help) E.scene.help(); else ui.msg('Подойди к собеседнику или используй телефон.'); },
    interact: function () {
      var sd = RTF.Street.data;
      if (S.orcMode) return; if (S.state !== 'playing' || (sd && sd.police)) return;
      if (S.training) { RTF.training.stop(); return; }
      if (E.sceneName === 'book') { E.scene.exit(false); return; }
      if (S.conflict) { RTF.actions.help(); return; }
      if (S.p.z > 0) { ui.msg('Сначала приземлись.'); return; }
      E.scene.interact();
    },
    phone: function () { if (S.state !== 'playing' || E.sceneName === 'book' || E.sceneName === 'ride') return; RTF.social.phone(); }
  };

  /* ---------- загрузка главы ---------- */
  E.loadLevel = function (i, opts) {
    opts = opts || {};
    var save = RTF.save.data, lv = reg.levels[i]; if (!lv) return;
    S.n = i; S.level = lv; S.training = null; S.sport = { pull: 0, push: 0, rested: false }; S.tvState = {};
    S.mission = makeMission(lv); S.life = Object.assign({}, save.life); S.orcMode = !!S.life.orc; S.visited = new Set();
    S.news = Array.isArray(save.news) ? save.news.map(function (a) { return Object.assign({}, a); }) : [];
    S.choice = null; S.eventSeen = false; S.impair = 0; S.points = 0; S.encounters = 0; S.notice = 0; S.stamina = 100; S.conflict = null; S.cam = 0; S.t = 0; S.anim = 0; S.shake = 0;
    S.loc = null; S.sceneId = 'street'; S.standalone = false; E.carried = null;
    S.p = { x: 55, y: 315, hp: S.life.orc ? 10 : clamp(Math.round(S.life.quality + 15 + S.life.fitness * .15), 55, 100), dir: 1, flash: 0, moving: false, pose: 'idle', z: 0, vz: 0, jumpHeld: false };
    RTF.Street.begin(i, opts); E.setScene('street');
    RTF.input.clearAll();
    ui.renderLevels(); var ob = $('objective'); if (ob) ob.textContent = lv.area + ' · ' + lv.brief + ' Цель: ' + lv.goal;
    RTF.events.emit('level:load', lv);
    S.state = S.life.orc ? 'orc' : 'intro'; ui.hud();
    if (opts.spawnAt) { RTF.Street.placeAt(opts.spawnAt); S.state = 'playing'; ui.hide(); ui.msg(opts.message || 'Ты вернулся в город.'); return; }
    if (S.life.orc) { ui.show('Враждебный орк', 'Текущая траектория остановилась. Можно ругаться, смотреть телевизор — или попросить о помощи: путь назад существует.', [['Ругаться', orcSwear], ['Смотреть телевизор', orcTV], ['Попросить о помощи', orcHelp]]); return; }
    var extra = (lv.introExtra ? lv.introExtra() : '') + (RTF.health ? RTF.health.introNote(lv) : '');
    var card = RTF.story && RTF.story.intro ? RTF.safe('story.intro', function () { return RTF.story.intro(lv, extra); }) : null;
    var acts = [['Начать миссию', function () { E.resume(); if (lv.startEvent) RTF.Street.eventDialog(); }], ['👕 Внешность', function () { RTF.appearance.open(); }]];
    if (RTF.journal) acts.push(['📖 Журнал', function () { RTF.journal.open(); }]);
    ui.show(card ? card.title : (i + 1) + '. ' + lv.title, card ? card.body : lv.brief + extra, acts, card && card.opts);
  };

  E.finishLevel = function () {
    var sd = RTF.Street.data, save = RTF.save.data, life = S.life, n = S.n;
    if (sd.police || !E.missionReady()) return;
    S.state = 'won'; S.points += 100 + (S.encounters === 0 ? 100 : 0);
    var first = !(n in save.decisions), notes = [], ctx = { n: n, first: first, notes: notes, save: save, level: S.level };
    RTF.events.emit('level:finish', ctx);            // модули дополняют итог главы (сюжет, задания, навыки, достижения, теория)
    save.results[n] = Math.max(save.results[n] || 0, S.points);
    if (first) {
      if (life.member) { life.education -= 4; life.focus -= 3; life.quality -= 4; life.reputation -= 3; life.karma -= 2; }
      life.conflicts += S.encounters; if (S.level.educationStage) life.education += 4; life.focus += 3; life.risk += S.encounters * 2; E.limitLife();
      save.life = Object.assign({}, life); save.news = S.news.map(function (a) { return Object.assign({}, a); });
      save.decisions[n] = { choice: S.choice, encounters: S.encounters, life: Object.assign({}, life), mission: S.mission ? { kind: S.mission.kind, completed: E.missionReady(), result: S.mission.result || null } : null,
        cleanup: { disposed: sd.cleanup.disposed, total: sd.litter.length, bottles: sd.cleanup.bottles, butts: sd.cleanup.butts, bonus: sd.cleanup.bonus }, sport: { pull: S.sport.pull, push: S.sport.push } };
    }
    save.unlocked = Math.max(save.unlocked, Math.min(reg.levels.length - 1, n + 1));
    RTF.save.persist(); ui.renderLevels(); ui.hud();
    var lastStage = n === reg.levels.length - 1;
    RTF.events.emit('level:finished', ctx);          // после записи сохранения: достижения, эпилог
    ui.show(lastStage ? 'Будущее в твоих руках' : 'Цель достигнута!',
      [(S.encounters === 0 ? 'Без единого столкновения. ' : 'Столкновений: ' + S.encounters + '. ') + 'Очки: ' + S.points + '. Убрано мусора: ' + sd.cleanup.disposed + '/' + sd.litter.length + '. ' +
      (lastStage ? 'Твоя траектория: ' + RTF.careers.profession() + '. Восстановление и образование доступны в любом возрасте.' : 'Решения влияют на дальнейшие главы.') + (!first ? ' Повтор не изменил сохранённую историю.' : '')].concat(notes),
      [[lastStage ? 'Вернуться к первой главе' : 'Следующий уровень', function () { E.loadLevel(lastStage ? 0 : n + 1); }], ['Повторить уровень', function () { E.loadLevel(n); }]].concat(RTF.journal ? [['📖 Журнал', function () { RTF.journal.open(); }]] : []), { wide: notes.length > 1 });
  };
  E.defeat = function () { S.state = 'lost'; ui.show('Путь прерван', 'Обратись за помощью и попробуй другой маршрут. Драки не являются целью игры.', [['Повторить', function () { E.loadLevel(S.n); }]]); };

  /* ---------- орк (ДНК = 0) ---------- */
  E.triggerOrc = function () {
    var l = S.life; if (l.orc) return;
    l.dna = 0; l.brain = 0; l.orc = true; l.quality = 0; l.focus = 0; l.education = 0; l.support = 0; l.risk = 100; l.reputation = 0; l.rank = 0; l.karma = -100; l.job = ''; l.earned = 0; S.p.hp = 10; S.orcMode = true;
    RTF.save.data.life = Object.assign({}, l); RTF.save.persist(); ui.hud(); S.state = 'orc'; RTF.input.clearAll();
    ui.show('Враждебный орк', 'Целостность ДНК достигла нуля. В рамках фантастического игрового сценария герой превратился во враждебного орка с минимальным здоровьем. Продолжение обычной жизни заблокировано. Остаются только два действия: ругаться или смотреть телевизор.', [['Ругаться', orcSwear], ['Смотреть телевизор', orcTV], ['Попросить о помощи', orcHelp]]);
  };
  /* Путь назад: просьба о помощи возвращает герою человеческий облик. Цена высока (максимум мозга не восстанавливается), но выход есть. */
  function orcHelp() {
    var l = S.life; l.orc = false; S.orcMode = false; l.dna = 35; l.brain = Math.min(30, l.brainCap == null ? 100 : l.brainCap); l.focus = 30; l.support = 30; l.quality = 30; l.risk = 60; l.karma = Math.max(l.karma, 0); l.stress = 60;
    S.p.hp = 50; RTF.save.data.life = Object.assign({}, l); RTF.save.persist(); S.state = 'decision'; ui.hud();
    ui.show('Рука помощи', ['Ты сказал вслух: «Мне нужна помощь». Рядом оказался взрослый, которому можно доверять, и это изменило всё.', 'В игре восстановление долгое: ДНК и мозг поднялись лишь частично, максимум здоровья мозга остаётся сниженным. Зато ты снова в пути — и такой первый шаг делают люди в любом возрасте.', 'В жизни при зависимости, срывах и тяжёлом состоянии обращайся к врачу или на телефон доверия 8-800-2000-122.'], [['Продолжить путь', function () { E.loadLevel(S.n); }]]);
  }
  function orcSwear() { S.state = 'orc'; var l = S.life; l.reputation = clamp(l.reputation - 1, 0, 100); l.karma = clamp(l.karma - 1, -100, 100); RTF.save.data.life = Object.assign({}, l); RTF.save.persist(); ui.show('Орк ругается', 'Орк кричит ругательства и не способен вернуться к прежней жизненной траектории.', [['Ругаться ещё', orcSwear], ['Смотреть телевизор', orcTV], ['Попросить о помощи', orcHelp]]); }
  function orcTV() { S.state = 'orc'; S.life.orcTv++; RTF.save.data.life = Object.assign({}, S.life); RTF.save.persist(); ui.show('Телевизор', 'Орк садится перед телевизором. Он может смотреть передачи, но не способен продолжать учёбу, работу или социальное развитие.', [['Ругаться', orcSwear], ['Смотреть телевизор ещё', orcTV], ['Попросить о помощи', orcHelp]]); }

  /* ---------- локации ---------- */
  function canNavigate() { return !RTF.env.inlineOnly && RTF.env.persistent && /^(https?|file):$/.test(location.protocol); }

  E.snapshot = function (extra) {
    var street = RTF.Street.ready ? RTF.Street.serialize() : E.carried;
    var mod = {}; RTF.events.emit('snapshot', mod);
    return Object.assign({ v: 1, mod: mod, ts: Date.now(), n: S.n, life: S.life, hp: S.p && S.p.hp, points: S.points, stamina: S.stamina, impair: S.impair, encounters: S.encounters, choice: S.choice, eventSeen: S.eventSeen,
      visited: Array.from(S.visited), homeFinal: !!S.homeFinal, mission: S.mission, news: S.news, sport: S.sport, tvState: S.tvState, street: street, orc: S.orcMode }, extra || {});
  };
  E.restoreRun = function (run) {
    var save = RTF.save.data;
    S.n = clamp(run.n || 0, 0, reg.levels.length - 1); S.level = reg.levels[S.n]; S.life = Object.assign(RTF.save.fresh(), run.life || save.life); S.points = run.points || 0; S.stamina = run.stamina == null ? 100 : run.stamina;
    S.impair = run.impair || 0; S.encounters = run.encounters || 0; S.choice = run.choice == null ? null : run.choice; S.eventSeen = !!run.eventSeen; S.visited = new Set(run.visited || []);
    S.homeFinal = !!run.homeFinal; S.mission = run.mission || makeMission(S.level); S.news = run.news || []; S.sport = run.sport || { pull: 0, push: 0, rested: false }; S.tvState = run.tvState || {}; S.orcMode = !!S.life.orc; S.training = null; S.conflict = null; S.notice = 0;
    S.p = { x: 85, y: 320, hp: run.hp || 100, dir: 1, flash: 0, moving: false, pose: 'idle', z: 0, vz: 0, jumpHeld: false };
    E.carried = run.street || null;
    RTF.events.emit('restore', run.mod || {});
  };

  /** Открыть локацию: внутри страницы или отдельной HTML-страницей (по настройке entry в манифесте). */
  E.openLocation = function (id, opts) {
    opts = opts || {}; var loc = reg.locations[id];
    if (!loc) { ui.msg('Эта локация пока недоступна.'); return false; }
    if (loc.available && !loc.available(opts)) { ui.msg(loc.lockedMessage || 'Сюда пока нельзя.'); return false; }
    if (loc.entry === 'page' && !opts.inline && canNavigate()) {
      ui.msg('Загрузка: ' + (loc.title || id) + '…');
      RTF.save.session.save(E.snapshot({ target: id, opts: { spawn: opts.spawn, final: opts.final, from: opts.from } }));
      location.href = RTF.url(loc.page); return true;
    }
    RTF.Room.enter(loc, opts); return true;
  };
  /** Открыть отдельную HTML-страницу (например, мини-игру) и вернуться в текущую локацию через target. */
  E.launchPage = function (url, target, opts) {
    if (!canNavigate()) { ui.msg('Мини-игры открываются в браузере со страницы сайта (не во встроенном просмотре).'); return false; }
    ui.msg('Запуск…'); RTF.save.persist(); RTF.save.session.save(E.snapshot({ target: target, opts: opts || {} })); location.href = RTF.url(url); return true;
  };
  /** Вернуться на улицу (в память или через index.html). */
  E.returnToStreet = function (opts) {
    opts = opts || {};
    if (RTF.Street.ready) { E.setScene('street'); S.sceneId = 'street'; S.loc = null; RTF.Street.afterReturn(opts); return; }
    if (E.pageMode === 'location' && canNavigate()) {
      RTF.save.session.save(E.snapshot({ target: 'street', opts: opts })); location.href = RTF.url('index.html?resume=1'); return;
    }
    var save = RTF.save.data;
    if (E.carried) { RTF.Street.begin(S.n, { enemyCount: E.carried.enemyCount }); RTF.Street.restore(E.carried); E.setScene('street'); S.sceneId = 'street'; RTF.Street.afterReturn(opts); return; }
    var home = save.world.homeLevel != null ? save.world.homeLevel : save.unlocked;
    E.loadLevel(home, { spawnAt: opts.spawnAt || 'station', message: 'Ты вернулся в город.' });
  };

  /* ---------- цикл ---------- */
  function frame(now) {
    var dt = Math.min(.045, (now - E.last) / 1000 || 0); E.last = now;
    if (S.state === 'playing') {
      RTF.safe('сцена «' + E.sceneName + '».update', function () { E.scene.update(dt); });
      reg.systems.forEach(function (s) { RTF.guard(s, 'update', dt); });
    }
    var g = RTF.draw.g; g.setTransform(1, 0, 0, 1, 0, 0);
    if (E.scene) { g.save(); try { E.scene.draw(g); g.restore(); } catch (e) { for (var k = 0; k < 12; k++) g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; RTF.log.error('сцена «' + E.sceneName + '».draw', e); } }
    reg.systems.forEach(function (s) { RTF.guard(s, 'drawOverlay', g); });
    requestAnimationFrame(frame);
  }
  E.start = function () { requestAnimationFrame(frame); };
})();

/* street.js — уличная сцена главы: ходьба, компании, столкновения, события, мусор, здания-входы.
 * Здания берутся из реестра локаций (location.street), поэтому новая локация появляется на улице сама. */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, U = RTF.util, clamp = U.clamp, dist = U.dist, D = RTF.draw, ui = RTF.ui, reg = RTF.registry, E = RTF.engine, held = function () { return RTF.input.held.apply(null, arguments); };
  var W = RTF.W, H = RTF.H;
  var attack = 0, cool = 0, combo = 0, comboTimer = 0;

  var Street = RTF.Street = { ready: false, data: null };

  /* ---------- общее движение (используется и комнатами) ---------- */
  RTF.motion = {
    updateJump: function (dt) {
      var p = S.p, down = held('jump');
      if (down && !p.jumpHeld && p.z === 0 && !attack && !held('k') && !held('c')) { p.vz = 265; p.z = .01; }
      p.jumpHeld = down;
      if (p.z > 0) { p.z += p.vz * dt; p.vz -= 900 * dt; if (p.z <= 0) { p.z = 0; p.vz = 0; } }
    }
  };

  function makeObstacles(i, length) {
    var theme = reg.levels[i].theme;
    return [{ x: length * .31, y: 312, w: 42, d: 22, h: 19, type: theme === 'beach' ? 'sand' : 'crate' },
      { x: length * .52, y: 287, w: 72, d: 24, h: 25, type: theme === 'sport' ? 'bench' : 'planter' },
      { x: length * .73, y: 355, w: 44, d: 22, h: 18, type: theme === 'work' ? 'crate' : 'curb' },
      { x: length * .66, y: 345, w: 88, d: 27, h: 65, type: 'car' }];
  }
  function depth(x, y, o) { return Math.max(0, o.w / 2 + 8 - Math.abs(x - o.x)) * Math.max(0, o.d / 2 + 7 - Math.abs(y - o.y)); }
  function canMove(x, y) { var p = S.p; return Street.data.obstacles.every(function (o) { return p.z >= o.h || depth(x, y, o) <= depth(p.x, p.y, o); }); }
  function moveStreet(dx, dy) { var p = S.p, w = Street.data.world, x = clamp(p.x + dx, 24, w - 20), y = clamp(p.y + dy, 220, 372); if (canMove(x, p.y)) p.x = x; if (canMove(p.x, y)) p.y = y; }

  /* ---------- построение главы ---------- */
  Street.begin = function (i, opts) {
    opts = opts || {}; var lv = reg.levels[i], world = 1460 + i * 55, life = S.life;
    var d = Street.data = { world: world, police: null, companions: [], escort: null, streetReturn: null };
    RTF.cleanup.init(i, world);
    d.obstacles = makeObstacles(i, world);
    d.civilian = { id: 'civilian', x: world * .48, y: 365, label: 'Прохожий', phase: 1, variant: 1, dir: 1, pose: 'idle', alert: 0 };
    d.townsfolk = [{ id: 'neighbor', x: world * .17, y: 285, label: 'Сосед', phase: .4, variant: 0, dir: 1, pose: 'idle', alert: 0 },
      { id: 'mentor', x: world * .37, y: 345, label: 'Наставник', phase: 1.1, variant: 2, dir: -1, pose: 'idle', alert: 0 },
      { id: 'friend', x: world * .88, y: 320, label: 'Друг', phase: 2, variant: 1, dir: -1, pose: 'idle', alert: 0 }];
    var ctx = { n: i, level: lv, mission: lv.mission, world: world };
    var buildings = Object.keys(reg.locations).map(function (id) { return reg.locations[id]; }).filter(function (l) { return l.street && (!l.street.when || l.street.when(ctx)); })
      .map(function (l) { return { id: l.id, x: world * l.street.at, y: 224, label: typeof l.street.label === 'function' ? l.street.label(ctx) : (l.street.label || l.title), color: l.street.color, building: true }; });
    d.places = [d.civilian].concat(d.townsfolk, d.bins, buildings, [{ id: 'car', x: world * .66, y: 345, label: 'АВТОМОБИЛЬ' }]);
    var m = S.mission && reg.missions[S.mission.kind]; if (m && m.spawnStreet) m.spawnStreet(d, lv);
    var count = opts.enemyCount != null ? opts.enemyCount : 2 + Math.floor(i / 4) + Math.floor(life.risk / 40);
    d.enemyCount = count;
    d.enemies = Array.from({ length: count }, function (_, j) { return { x: 330 + j * (world - 570) / count, y: 232 + (j % 3) * 28, base: 330 + j * (world - 570) / count, phase: j * 1.7, alert: 0, done: false, hp: 3, cd: .5, flash: 0, dir: 1, variant: j % 3, pose: 'idle', drunk: j % 3 === 0 }; });
    d.books = Array.from({ length: 3 }, function (_, j) { return { x: 200 + j * (world - 370) / 3, y: 355 - (j % 2) * 18, taken: false }; });
    attack = 0; cool = 0; combo = 0; comboTimer = 0;
    Street.ready = true; return d;
  };

  Street.serialize = function () {
    var d = Street.data; if (!d) return null;
    return { n: S.n, enemyCount: d.enemyCount, enemies: d.enemies.map(function (e) { return { done: e.done, alert: 0 }; }), taken: d.litter.filter(function (a) { return a.taken; }).map(function (a) { return a.id; }),
      bag: d.cleanup.bag, cleanup: d.cleanup, books: d.books.map(function (b) { return b.taken; }), escort: d.escort ? { x: d.escort.x, y: d.escort.y } : null, streetReturn: d.streetReturn, cam: S.cam };
  };
  Street.restore = function (s) {
    var d = Street.data; if (!s || !d) return;
    (s.enemies || []).forEach(function (e, i) { if (d.enemies[i]) d.enemies[i].done = e.done; });
    d.litter.forEach(function (a) { if ((s.taken || []).indexOf(a.id) >= 0) a.taken = true; });
    if (s.cleanup) Object.assign(d.cleanup, s.cleanup);
    (s.books || []).forEach(function (t, i) { if (d.books[i]) d.books[i].taken = t; });
    if (s.escort && d.escort) { d.escort.x = s.escort.x; d.escort.y = s.escort.y; }
    d.streetReturn = s.streetReturn || null; S.cam = s.cam || 0;
    if (d.streetReturn) { S.p.x = d.streetReturn.x; S.p.y = d.streetReturn.y; S.cam = d.streetReturn.cam; }
    S.p.z = 0; S.p.vz = 0; S.p.pose = 'idle';
  };
  Street.placeAt = function (id) {
    var q = Street.data.places.filter(function (o) { return o.id === id; })[0], p = S.p;
    if (q) { p.x = q.x; p.y = 320; S.cam = clamp(p.x - W * .42, 0, Street.data.world - W); }
  };
  Street.afterReturn = function (opts) {
    var d = Street.data, r = d.streetReturn, p = S.p;
    if (opts && opts.spawnAt) Street.placeAt(opts.spawnAt); else if (r) { Object.assign(p, { x: r.x, y: r.y }); S.cam = r.cam; }
    Object.assign(p, { pose: 'idle', z: 0, vz: 0, jumpHeld: false }); S.notice = 0; RTF.input.clearAll();
    if (S.state === 'paused' || S.state === 'activity') S.state = 'playing';
    ui.hide(); S.state = 'playing'; ui.msg('Ты вернулся на улицу. Продолжай путь.');
    if (S.homeFinal) { S.homeFinal = false; E.finishLevel(); }
  };
  Street.enterLocation = function (id) {
    var d = Street.data, p = S.p;
    if (S.conflict || d.police || p.z > 0) return false;
    d.streetReturn = { x: p.x, y: p.y, cam: S.cam };
    return E.openLocation(id, { from: 'street' });
  };

  /* ---------- событие главы ---------- */
  Street.eventDialog = function () {
    if (S.eventSeen) return; S.eventSeen = true; var e = S.level.event; if (!e) { S.choice = 0; return; }
    S.state = 'decision';
    if (RTF.dilemma && RTF.safe('сцена выбора', function () { return RTF.dilemma.open(e); }, false)) return;   // психологическая сцена выбора (js/systems/dilemma.js)
    ui.show(e.title, S.level.drinking ? [e.text, '⚠ Справка: алкоголь повреждает кору головного мозга, репродуктивную систему и ДНК. ' + RTF.health.FACTS[1]] : e.text, [[e.safe, function () { Street.decide(0); }], [e.risky, function () { Street.decide(1); }], [e.support, function () { Street.decide(2); }]]);
  };
  Street.decide = function (v) {
    var life = S.life, lv = S.level, reason = ''; S.choice = v;
    if (v === 1 && lv.drinking) { life.exposures++; life.focus -= 12; life.risk += 14; life.education -= lv.educationStage ? 10 : 3; var dmg = RTF.health.applyAlcohol(1);
      reason = RTF.health.report(dmg).concat('Повторные эпизоды усиливают неблагоприятную траекторию: снижаются внимание и учебные возможности, растёт риск конфликтов.'); }
    else if (v === 1) { life.risk += 8; life.education -= lv.educationStage ? 12 : 3; if (lv.id === 'walk-together') life.conflicts++; reason = 'Выбор осложнил достижение цели. В дальнейшем можно изменить направление.'; }
    else if (v === 2) { life.support += 12; life.risk -= 9; life.focus += 5; if (lv.educationStage) life.education += 8; S.points += 40; reason = 'Поддержка открывает путь к восстановлению и обучению.'; }
    else { if (lv.drinking) { life.karma += 2; RTF.health.heal(4, 'отказ от алкоголя — выбор в пользу себя.'); } life.focus += 4; life.risk -= 5; if (lv.educationStage) life.education += 10; S.points += 50; reason = 'Ты сохранил возможность продолжить развитие.'; }
    E.limitLife(); if (life.dna <= 0) { E.triggerOrc(); return; }
    if (v === 1) Street.data.enemies.forEach(function (e) { if (!e.done) e.alert = Math.min(55, e.alert + 20); });
    S.state = 'decision'; ui.hud();
    var extra = RTF.dilemma ? RTF.safe('итог выбора', function () { return RTF.dilemma.after(v); }, []) : [];
    ui.show('Последствия выбора', [].concat(reason, v === 1 && lv.drinking ? [] : ['Показатели условные, не медицинский прогноз.'], extra), [['Продолжить миссию', function () { if (!RTF.dilemma) { E.resume(); return; } try { RTF.dilemma.followup(v, E.resume); } catch (err) { RTF.log.error('план и цель', err); E.resume(); } }]], { wide: true });
  };

  Street.resolve = function (e, peace) {
    if (!e || e.done) return; e.done = true; e.alert = 0; S.conflict = null; if (peace) S.points += 30; combo = 0; comboTimer = 0;
    ui.msg(peace ? 'Конфликт завершён без продолжения драки.' : 'Аркадное столкновение завершено. Продолжай путь.');
  };

  /* ---------- взаимодействие ---------- */
  Street.nearObject = function () {
    var d = Street.data, p = S.p, list = d.places.concat(d.litter.filter(function (o) { return !o.taken; }));
    var c = list.map(function (o) { return { o: o, d: dist(p, o) }; }).filter(function (a) { return a.d < (a.o.kind === 'litter' ? 35 : 76); }).sort(function (a, b) { return a.d - b.d; })[0];
    return c ? c.o : null;
  };
  Street.interact = function () {
    var d = Street.data, o = Street.nearObject(); if (!o) { ui.msg('Подойди к двери или предмету.'); return; }
    if (o.kind === 'litter') { RTF.cleanup.collect(o); return; }
    if (o.kind === 'bin') { RTF.cleanup.dispose(); return; }
    if (o.id === 'escort') { RTF.missions.escort.talk(); return; }
    if (d.townsfolk.indexOf(o) >= 0) { RTF.social.talkTown(o); return; }
    if (o.id === 'car' || o.id === 'civilian') {
      S.state = 'activity'; var car = o.id === 'car', life = S.life, actions = [[car ? 'Пройти мимо' : 'Поздороваться и продолжить', E.resume]];
      if (life.member) actions.push([car ? 'Попытка кражи (сюжет)' : 'Нападение (сюжет)', function () { E.resume(); RTF.social.recordOffence(car ? 'car' : 'assault'); }]);
      ui.show(car ? 'Чужой автомобиль' : 'Прохожий', car ? 'Машина принадлежит другому человеку.' : 'Прохожий не представляет угрозы.', actions); return;
    }
    Street.enterLocation(o.id);
  };
  Street.help = function () {
    var d = Street.data, p = S.p, life = S.life;
    var near = d.townsfolk.filter(function (o) { return dist(p, o) < 76; }).sort(function (a, b) { return dist(p, a) - dist(p, b); });
    if (near.length) { RTF.social.talkTown(near[0]); return; }
    if (d.enemies.some(function (e) { return !e.done && dist(p, e) < 120; })) {
      S.state = 'activity';
      ui.show('Разговор во дворе', 'Некоторые участники нетрезвы. Компания оказывает давление на сверстников.', [[life.member ? 'Продолжить самостоятельно' : 'Отказаться вступать', E.resume],
        [life.member ? 'Выйти из группировки' : 'Вступить в группировку', function () { if (life.member) RTF.social.leave(); else RTF.social.join(); E.resume(); }]]);
    } else ui.msg('Подойди к компании или используй телефон.');
  };
  Street.activate = function () { };

  /* ---------- обновление ---------- */
  Street.update = function (dt) {
    if (S.orcMode) return;
    var d = Street.data, p = S.p, life = S.life;
    if (RTF.social.step(dt)) return;
    S.t += dt; S.impair = Math.max(0, S.impair - dt); cool = Math.max(0, cool - dt); attack = Math.max(0, attack - dt); S.shake = Math.max(0, S.shake - dt); comboTimer = Math.max(0, comboTimer - dt); if (!comboTimer) combo = 0; p.flash = Math.max(0, p.flash - dt);
    RTF.motion.updateJump(dt);
    var stealth = held('c') && !p.z, guard = held('k') && !attack && !p.z, run = held('Shift') && !S.conflict && !stealth && !guard && S.stamina > 12;
    var dx = Number(held('ArrowRight')) - Number(held('ArrowLeft')), dy = Number(held('ArrowDown')) - Number(held('ArrowUp')), len = Math.hypot(dx, dy) || 1;
    p.moving = !!(dx || dy); p.pose = p.z > 0 ? 'jump' : attack ? 'attack' : guard ? 'guard' : stealth ? 'stealth' : p.moving ? (run ? 'run' : 'walk') : 'idle';
    S.stamina = clamp(S.stamina + dt * (run && p.moving ? -22 : guard ? -3 : 17 * RTF.perk('regen') * (RTF.mind ? RTF.mind.regen() : 1)), 0, 100);
    var speed = attack ? 45 : guard ? 65 : S.conflict ? 85 : stealth ? 78 : run ? 245 : 155, eff = speed * (S.impair > 0 ? .72 : 1);
    moveStreet(dx / len * eff * dt, dy / len * eff * .65 * dt); if (dx && !attack) p.dir = Math.sign(dx);
    S.anim += dt * (p.pose === 'run' ? 13 : p.pose === 'stealth' ? 5 : p.moving ? 8 : 2);
    S.notice = 0;
    d.enemies.forEach(function (e) {
      if (e.done) return; e.flash = Math.max(0, e.flash - dt);
      if (e !== S.conflict) { var old = e.x; e.x = e.base + Math.sin(S.t * .65 + e.phase) * 54 + (e.drunk ? Math.sin(S.t * 2 + e.phase) * 5 : 0); e.dir = Math.sign(e.x - old) || e.dir; e.pose = 'walk'; }
      var dd = dist(p, e);
      if (e !== S.conflict) {
        var radius = stealth ? 54 : run ? 155 : 108;
        e.alert = clamp(e.alert + (dd < radius ? dt * (run ? 85 : stealth ? 24 : 48) * (1 + life.risk / 160 + (S.impair > 0 ? .35 : 0)) : -dt * 55), 0, 100); S.notice = Math.max(S.notice, e.alert);
        if (!S.conflict && (dd < 29 || e.alert >= 100)) { S.conflict = e; S.encounters++; e.alert = 100; e.cd = 1.05; ui.msg('Столкновение! Бег заблокирован. Диалог / помощь или аркадная самооборона.'); }
      }
      if (e === S.conflict) {
        S.notice = 100; var ex = p.x - e.x, ey = p.y - e.y, ln = Math.hypot(ex, ey) || 1; e.dir = Math.sign(ex) || e.dir;
        if (dd > 40 && !e.flash) { e.x += ex / ln * 95 * dt; e.y += ey / ln * 62 * dt; }
        e.cd -= dt; e.pose = e.flash ? 'hurt' : e.cd < .32 && dd < 70 ? 'windup' : dd > 40 ? 'walk' : 'guard';
        if (held('j') && !guard && cool <= 0) {
          attack = .27; cool = .44; p.pose = 'attack'; p.dir = Math.sign(e.x - p.x) || p.dir;
          if (dd < 65) { e.hp--; e.flash = .25; e.cd = Math.max(e.cd, .45); combo = Math.min(3, combo + 1); comboTimer = 1.3; S.shake = .11; e.x = clamp(e.x + Math.sign(e.x - p.x || 1) * 19, 24, d.world - 20); if (e.hp <= 0) { Street.resolve(e, false); return; } }
        }
        if (dd < 48 && e.cd <= 0) { p.hp = clamp(p.hp - (guard ? 2 : 10) * RTF.perk('hit'), 0, 100); p.flash = .25; S.shake = .12; e.cd = 1.05; }
      }
    });
    d.books.forEach(function (b) { if (!b.taken && dist(p, b) < 30) { b.taken = true; S.points += 25; ui.msg('Книга найдена: +25 очков развития.'); } });
    S.cam = clamp(p.x - W * .42, 0, d.world - W); ui.hud();
    if (p.hp <= 0) { E.defeat(); return; }
    if (!S.eventSeen && !S.conflict && p.x >= d.world * .4) { Street.eventDialog(); return; }
    if (d.escort) RTF.missions.escort.update(dt);
    if (p.x >= d.world - 85 && !S.conflict && S.eventSeen && S.choice !== null && p.z === 0) {
      if (!E.missionReady()) ui.msg(E.missionHint());
      else if (S.level.endAt && !S.homeFinal) { S.homeFinal = true; Street.enterLocation(S.level.endAt); return; }
      else { E.finishLevel(); return; }
    }
    var o = Street.nearObject(); var near = RTF.$('near'); var txt = o ? 'Рядом: ' + o.label + ' · ' + RTF.labelKey('f') + ' / действие' : ''; if (near.textContent !== txt) near.textContent = txt;
  };

  /* ---------- отрисовка ---------- */
  function R(x, y, w, h, c) { D.rect(x, y, w, h, c); }
  function actor(a, hero) {
    var g = D.g, cam = S.cam;
    if (hero) {
      var age = S.level.age, scale = 1.12 + Math.min(age - 12, 20) * .014;
      RTF.Character.sprite(g, { x: a.x - cam, y: a.y, dir: a.dir, scale: scale, pose: a.pose, frame: S.anim, flash: a.flash, z: a.z, moving: a.moving, look: RTF.heroLook() });
    } else {
      RTF.Character.sprite(g, { x: a.x - cam, y: a.y, dir: a.dir, scale: 1.22, pose: a.pose, frame: S.t * 5 + a.phase, flash: a.flash, moving: a.pose === 'walk', look: RTF.Character.npcLook(a.variant) });
      if (a.drunk) D.txt('~', a.x - cam - 4, a.y - 68, '#e5c090', 12);
      if (a.alert > 0) { var xx = a.x - cam; R(xx - 18, a.y - 64, 36, 4, '#242d2a'); R(xx - 18, a.y - 64, 36 * a.alert / 100, 4, '#f0a46e'); if (a === S.conflict) D.txt(a.cd < .32 ? '!' : '•', xx - 4, a.y - 70, '#ffd48f', 15); }
    }
  }
  function drawObstacle(o) {
    var cam = S.cam, x = o.x - cam, y = o.y, w = o.w, h = o.h;
    if (o.type === 'car') { R(x - 44, y - 26, 88, 24, '#253843'); R(x - 28, y - 39, 54, 15, '#6c8995'); R(x - 12, y - 37, 22, 11, '#2d4855'); R(x - 35, y - 5, 14, 8, '#171d21'); R(x + 21, y - 5, 14, 8, '#171d21'); R(x + 35, y - 22, 8, 5, '#e1c481'); return; }
    R(x - w / 2 - 3, y - 3, w + 6, 7, '#202924');
    var col = ({ crate: '#8d7050', planter: '#888b78', bench: '#9b7954', curb: '#a5a89a', sand: '#bda875' })[o.type];
    R(x - w / 2, y - h, w, h, col); R(x - w / 2, y - h, w, 5, '#bbb399');
    if (o.type === 'planter') { for (var j = 0; j < 5; j++) R(x - w / 2 + 5 + j * 12, y - h - 8, 9, 9, '#597b54'); }
    else if (o.type === 'crate') { R(x - w / 2 + 5, y - h + 5, 3, h - 6, '#564a38'); R(x + w / 2 - 8, y - h + 5, 3, h - 6, '#564a38'); }
    else if (o.type === 'bench') { R(x - w / 2 + 5, y - 7, 5, 10, '#363b37'); R(x + w / 2 - 10, y - 7, 5, 10, '#363b37'); }
  }

  Street.draw = function (g) {
    var d = Street.data, lv = S.level, cam = S.cam, world = d.world, theme = reg.themes[lv.theme] || reg.themes.default || {}, p = S.p, t = S.t;
    D.g = g; g.save(); if (S.shake) g.translate(Math.sin(t * 90) * 2, 0);
    R(-4, -4, W + 8, H + 8, theme.bg || '#35444b');
    if (RTF.fx && RTF.fx.sky) RTF.fx.sky(g, lv, cam, t); else R(0, 0, W, 35, theme.sky || '#455761');
    for (var j = 0; j < Math.ceil(world / 130); j++) {
      var x = j * 130 - cam * .75, h = 105 + (j % 3) * 21; R(x, 188 - h, 118, h, ['#626964', '#545c60', '#777263'][j % 3]);
      for (var a = 0; a < 4; a++) for (var b = 0; b < 3; b++) R(x + 10 + a * 27, 195 - h + b * 26, 13, 17, (RTF.fx && RTF.fx.lit ? RTF.fx.lit(a, b, j) : (a + b + j) % 5 === 0) ? '#d8bb79' : '#303d42'); R(x - 3, 185, 123, 5, '#424a46');
    }
    if (theme.backdrop) theme.backdrop(g, cam);
    R(0, 190, W, 24, theme.sidewalk || '#8d8d80'); R(0, 214, W, 186, '#454b4b');
    if (RTF.fx && RTF.fx.ground) RTF.fx.ground(g, cam, world, lv);
    for (j = 0; j < world / 65; j++) R(j * 65 - cam, 383, 38, 2, '#888d83');
    for (j = 0; j < world / 260; j++) { var lx = 95 + j * 260 - cam; R(lx, 189, 4, 30, '#38413b'); R(lx - 9, 187, 21, 4, '#273a32'); }
    d.places.forEach(function (q) {
      if (!q.building) return; var x = q.x - cam; if (x < -120 || x > W + 120) return;
      if (RTF.fx && RTF.fx.building) { RTF.fx.building(g, x, q, false); return; }
      R(x - 48, 137, 96, 77, q.color || '#5b655e'); R(x - 18, 174, 36, 40, '#263d33'); R(x - 48, 143, 96, 17, '#26382e');
      D.txt(q.label, x, 155, '#b9e5bc', q.label.length > 12 ? 9 : 10, 'center'); R(x - 13, 219, 26, 4, '#96d7a3');
    });
    var goal = world - 85 - cam;
    if (RTF.fx && RTF.fx.building) RTF.fx.building(g, goal, { label: lv.goalLabel ? lv.goalLabel() : lv.goal, color: theme.goal || '#596f60' }, true);
    else { R(goal - 48, 135, 92, 78, theme.goal || '#596f60'); R(goal - 24, 170, 48, 43, '#285d41'); R(goal - 42, 143, 80, 20, '#17271e');
      D.txt(lv.goalLabel ? lv.goalLabel() : lv.goal, goal, 156, '#a0f4b0', 9, 'center'); }
    g.strokeStyle = '#87e5a2'; g.lineWidth = 2; g.strokeRect(goal - 30, 218, 60, 158); D.txt('→', goal - 8, 245, '#a0f4b0', 22);
    d.books.forEach(function (bk) { if (!bk.taken) { var x = bk.x - cam; R(x - 9, bk.y - 12, 18, 12, '#b9d67c'); R(x - 1, bk.y - 12, 2, 12, '#3b6d46'); } });
    d.enemies.forEach(function (e) {
      if (e.done) return; g.fillStyle = e === S.conflict ? '#dd765925' : '#e7ac5b14'; g.beginPath();
      var run = held('Shift') && !S.conflict && S.stamina > 12; g.ellipse(e.x - cam, e.y, held('c') ? 54 : run ? 155 : 108, held('c') ? 36 : run ? 103 : 72, 0, 0, Math.PI * 2); g.fill();
    });
    var list = [].concat(d.enemies.filter(function (e) { return !e.done; }).map(function (e) { return { a: e }; }), d.companions.map(function (e) { return { a: e }; }), d.townsfolk.map(function (e) { return { a: e }; }),
      d.escort ? [{ a: d.escort }] : [], [{ a: d.civilian }], d.obstacles.map(function (a) { return { a: a, obstacle: true }; }), d.bins.map(function (a) { return { a: a, bin: true }; }),
      d.litter.filter(function (a) { return !a.taken; }).map(function (a) { return { a: a, trash: true }; }), [{ a: p, h: true }]);
    list.sort(function (a, b) { return a.a.y - b.a.y; }).forEach(function (o) { if (o.obstacle) drawObstacle(o.a); else if (o.bin) RTF.cleanup.drawBin(o.a); else if (o.trash) RTF.cleanup.drawLitter(o.a); else actor(o.a, o.h); });
    R(0, 0, W, 28, '#0c1715d9'); D.txt(lv.area + '  /  ' + (S.n + 1) + ' из ' + reg.levels.length, 12, 19, '#cde6d3', 15);
    R(W - 165, 9, 150, 7, '#31473b'); R(W - 165, 9, 150 * clamp(p.x / (world - 85), 0, 1), 7, '#9be9a8');
    if (S.life.member) D.txt('КОМПАНИЯ · статус ' + S.life.rank, 12, 48, '#e5bb83', 13);
    if (d.police) { var pl = d.police, px = pl.x - cam, py = pl.y; R(px - 42, py - 30, 84, 25, '#c9d6dd'); R(px - 32, py - 34, 64, 6, '#344c66'); R(px - 12, py - 39, 24, 5, pl.elapsed % 0.4 < 0.2 ? '#779ef2' : '#e97f83'); R(px - 35, py - 8, 13, 8, '#151b22'); R(px + 22, py - 8, 13, 8, '#151b22'); D.txt('ПОЛИЦИЯ', px - 30, py - 14, '#263447', 11); }
    if (S.impair > 0) D.txt('ВНИМАНИЕ СНИЖЕНО', W / 2 - 90, 90, '#ffd09a', 14);
    if (S.conflict) { D.txt('САМОБОРОНА', W / 2 - 65, 50, '#ffd09a', 16); if (combo > 1) D.txt('СЕРИЯ ×' + combo, W / 2 - 44, 70, '#efdd9d', 14); }
    g.restore();
  };
  RTF.Street.update = Street.update;
  E.registerScene('street', Street);
})();

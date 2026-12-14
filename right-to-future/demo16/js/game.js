/* game.js — демо-сцена «Двор у дома · вечер». Системы: World/Level, Hero (CharacterManager), Thug (EnemyManager),
 * Effects (пул частиц), UI (HUD, диалог, итоги). Обмен с основной игрой не ведётся — это изолированный прототип. */
(function (root) {
  'use strict';
  var P16 = root.P16, W = P16.W, H = P16.H, In = P16.Input, F = P16.Font, Au = P16.Audio, SM = P16.SpriteManager;
  var WORLD = 1280, GY = 134, YMIN = 142, YMAX = 170;
  var G = P16.game = { state: 'boot', t: 0 };
  var R, cam, hero, thug, street, items = [], bins = [], pops = [], fx, freeze = 0, mood = 'dusk';
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- Effects: пул частиц с жёстким лимитом ---------- */
  var MAXP = 96; fx = { pool: [], n: 0 };
  for (var i = 0; i < MAXP; i++) fx.pool.push({ on: false });
  function emit(o) { for (var i = 0; i < MAXP; i++) { var p = fx.pool[i]; if (!p.on) { p.on = true; for (var k in o) p[k] = o[k]; p.age = 0; return p; } } return null; }
  function burst(x, y, n, colors, spd, life, grav) { for (var i = 0; i < n; i++) { var a = rnd(0, 6.28), s = rnd(.4, 1) * spd; emit({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * .3, g: grav == null ? 260 : grav, life: rnd(.5, 1) * life, c: colors[i % colors.length], s: 1 + (i % 3 === 0 ? 1 : 0), world: true }); } }
  function popup(txt, x, y, color) { pops.push({ t: txt, x: x, y: y, c: color || '#ffffac', age: 0 }); if (pops.length > 6) pops.shift(); }
  function updateFx(dt) {
    for (var i = 0; i < MAXP; i++) { var p = fx.pool[i]; if (!p.on) continue; p.age += dt; if (p.age > p.life) { p.on = false; continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.leaf) { p.x += Math.sin(p.age * 3 + p.ph) * 10 * dt; if (p.y > 176) p.on = false; } }
    if (G.state === 'play' || G.state === 'title') { G.leafT = (G.leafT || 0) - dt; if (G.leafT <= 0) { G.leafT = .35; emit({ x: cam.x + rnd(0, W + 40), y: -4, vx: rnd(-18, -4), vy: rnd(14, 26), g: 0, life: 9, c: ['#ce9034', '#ce5734', '#ceac34'][Math.floor(rnd(0, 3))], s: 2, leaf: true, ph: rnd(0, 6), world: true }); } }
    for (var j = pops.length - 1; j >= 0; j--) { pops[j].age += dt; pops[j].y -= 14 * dt; if (pops[j].age > 1.1) pops.splice(j, 1); }
  }
  function drawFx(g) {
    for (var i = 0; i < MAXP; i++) { var p = fx.pool[i]; if (!p.on) continue; g.fillStyle = p.c; var a = 1 - p.age / p.life; if (a < .25 && !p.leaf) g.globalAlpha = a * 4; g.fillRect(Math.round(p.x - (p.world ? cam.ix() : 0)), Math.round(p.y), p.s, p.s); g.globalAlpha = 1; }
  }

  /* ---------- уровень ---------- */
  /* ---------- уровни (данные) ---------- */
  var LEVELS = [
    { id: 'yard', menu: 'Двор у дома · вечер', title: 'Двор у дома', sub: 'Ульяновск · вечер', sky: 'bg_sky', far: 'bg_far', mid: 'bg_mid', near: 'bg_near', fg: 'fg', street: 'street', midTile: true, midW: 640,
      npc: 'thug', npcName: 'Незнакомец', npcX: 735, music: 'street', after: { talk: 'title', fight: 'road' },
      litter: [[250, 158, 0], [470, 150, 1], [790, 165, 2], [940, 148, 0], [1110, 160, 1]],
      dlg: { line: '«Эй, ты! Покажи, что у тебя в рюкзаке. Или мне самому глянуть?»', a: '[E] Спокойно: «Нет. Давай без этого.»', b: '[Q] Дать отпор', bOut: 'fight',
        ta: 'Ты: «Нет. Это моё, и я иду дальше. Спокойно.» Голос ровный, плечи опущены. Он смотрит на тебя и пожимает плечами…', tb: 'Ты сжимаешь кулаки. Это сработает, но риск — твой: он сильнее, чем кажется.' } },
    { id: 'school', menu: 'Школьный двор · утро', title: 'Школьный двор', sub: 'Ульяновск · утро', sky: 'bg_sky2', far: 'bg_far2', mid: 'bg_mid2', near: 'bg_near2', fg: 'fg2', street: 'street2', midTile: false, midW: 704,
      npc: 'peer', npcName: 'Гоша', npcX: 790, music: 'school', after: { talk: 'title', yield: 'waltz' },
      litter: [[220, 156, 0], [420, 150, 1], [640, 166, 2], [900, 148, 1], [1050, 160, 0], [1180, 168, 2]],
      dlg: { line: '«Пошли за гаражи, покурим? Все уже там. Ты что, струсил?»', a: '[E] «Нет, я не буду. Идите без меня.»', b: '[Q] «Ладно… один раз.»', bOut: 'yield',
        ta: 'Ты: «Нет. Мне это не нужно, и мне нормально без этого.» Голос ровный. Гоша пожимает плечами: «Ну и ладно».', tb: 'Ты идёшь следом. Дым першит в горле, голова тяжелеет. «Все так делают» — но решаешь ты.' } }
  ];
  G.level = 0; G.LEVELS = LEVELS;
  function LV() { return LEVELS[G.level]; }
  function reset(li) {
    if (li != null) G.level = li; var L = LV(); street = SM.json[L.street]; cam = new P16.Camera(WORLD);
    hero = { x: 60, y: 156, z: 0, vz: 0, dir: 1, hp: 100, hpShow: 100, st: 'idle', an: new P16.Animator(new P16.Sheet('hero')), timer: 0, inv: 0, cool: 0, gcool: 0, gt: 0, carried: 0, hitDone: false, karma: 0, points: 0, run: false, stepFlip: 0 };
    hero.an.play('idle');
    thug = { x: L.npcX, y: 158, dir: -1, hp: 4, st: 'wait', an: new P16.Animator(new P16.Sheet(L.npc)), timer: 0, cool: 0, hitDone: false, fade: 1, flash: 0 }; thug.an.play('idle');
    items = L.litter.map(function (l) { return { x: l[0], y: l[1], k: l[2], taken: false }; });
    bins = street.bin.map(function (x) { return { x: x, y: 147, full: false }; });
    fx.pool.forEach(function (p) { p.on = false; }); pops = [];
    G.met = false; G.outcome = null; G.msg = ''; G.msgT = 0; G.titleT = 0; G.deposited = 0; G.dodges = 0; G.hits = 0; G.cardT = 3.2; G.endT = 0;
  }
  G.music = function (n, o) { G.want = n; G.wantOpts = o; Au.track(n, o); };
  function say(t, s) { G.msg = t; G.msgT = s || 2.6; }

  /* ---------- герой ---------- */
  function heroLocked() { return ['attack', 'hit', 'guard', 'interact', 'defeat', 'victory'].indexOf(hero.st) >= 0; }
  function setHero(st, force) { hero.st = st; hero.an.play(st === 'run' ? 'run' : st, force); }
  function updateHero(dt) {
    var h = hero, a = h.an; h.cool = Math.max(0, h.cool - dt); h.inv = Math.max(0, h.inv - dt);
    var canAct = G.state === 'play' && !G.dialog;
    var mx = (In.down.right ? 1 : 0) - (In.down.left ? 1 : 0), my = (In.down.down ? 1 : 0) - (In.down.up ? 1 : 0);
    if (!canAct) { mx = my = 0; }
    if (!heroLocked() || h.st === 'jump') {
      if (mx && h.st !== 'attack') h.dir = mx;
    }
    if (h.st === 'victory' || h.st === 'defeat') { a.update(dt); return; }
    // действия
    if (canAct && !heroLocked()) {
      if (In.take('jump') && h.z === 0) { h.vz = 150; h.st = 'jump'; a.play('jump', true); Au.sfx('jump'); burst(h.x, h.y, 4, ['#acacce', '#9074ac'], 30, .4, 0); }
      else if (In.take('attack') && h.cool <= 0 && h.z === 0) { h.st = 'attack'; a.play('attack', true); h.hitDone = false; h.cool = .42; Au.sfx('whoosh'); }
      else if (In.take('block') && h.z === 0 && h.gcool <= 0) { h.st = 'guard'; a.play('guard', true); h.gt = 0; h.inv = .3; Au.sfx('dodge'); burst(h.x + h.dir * 10, h.y - 24, 4, ['#acacce', '#cecece'], 30, .3, 0); }
      else if (In.take('act')) interact();
    }
    // движение
    var sp = 0;
    if (h.st === 'jump') { sp = (In.down.run ? 92 : 46) * (mx ? 1 : 0); }
    else if (h.st === 'guard') { sp = 0; }
    else if (h.st === 'attack') { sp = 0; }
    else if (h.st === 'hit') { sp = 0; }
    else if (h.st === 'interact') { sp = 0; }
    else { sp = (In.down.run ? 92 : 46); }
    var moveX = mx;
    if (h.st !== 'attack' && h.st !== 'hit' && h.st !== 'interact') { h.x += moveX * sp * dt; if (h.st !== 'jump') h.y += my * 32 * dt; else if (h.st === 'jump') h.y += my * 28 * dt; }
    if (h.st === 'hit') h.x += -h.dir * 40 * dt * (a.t < 1.2 ? 1 : 0);
    h.x = clamp(h.x, 14, WORLD - 14); h.y = clamp(h.y, YMIN, YMAX);
    // прыжок
    if (h.z > 0 || h.vz > 0) { h.vz -= 520 * dt; h.z += h.vz * dt; if (h.z <= 0) { h.z = 0; h.vz = 0; if (h.st === 'jump') { h.st = 'idle'; Au.sfx('land'); burst(h.x, h.y, 5, ['#acacce', '#9074ac'], 35, .35, 0); } } }
    // состояния
    if (h.st === 'idle' || h.st === 'walk' || h.st === 'run') {
      var mv = mx || my; var ns = mv ? (In.down.run ? 'run' : 'walk') : 'idle';
      if (ns !== h.st) { h.st = ns; a.play(ns); }
      if (mv) { var f = a.frame(); if (f !== h.lastF && (f === 0 || f === 4)) { Au.sfx('step'); if (h.st === 'run') burst(h.x - h.dir * 4, h.y, 2, ['#acacce', '#9074ac'], 22, .3, 0); } h.lastF = f; }
    }
    if (h.st === 'attack') {
      var f2 = a.frame();
      if (!h.hitDone && f2 >= 1 && thug.st !== 'wait' && thug.st !== 'defeat' && thug.st !== 'leave') {
        var dx = (thug.x - h.x) * h.dir, dy = Math.abs(thug.y - h.y);
        if (dx > -4 && dx < 34 && dy < 11) { h.hitDone = true; hitThug(); }
      }
    }
    h.gcool = Math.max(0, (h.gcool || 0) - dt);
    if (h.st === 'guard') { h.gt += dt; if (h.gt >= .3 && !In.down.block) { h.st = 'idle'; a.play('idle'); h.gcool = .2; } }
    if (h.st === 'interact') { h.timer += dt; if (!h.did && h.timer > .3) { h.did = true; doInteract(); } if (a.done) { h.st = 'idle'; a.play('idle'); h.did = false; } }
    if ((h.st === 'attack' || h.st === 'hit') && a.done) { h.st = 'idle'; a.play('idle'); }
    a.update(dt);
    if (h.st === 'jump' && h.z === 0 && h.vz === 0 && a.done) { h.st = 'idle'; a.play('idle'); }
    h.hpShow += (h.hp - h.hpShow) * Math.min(1, dt * 6);
    if (h.hp <= 0 && h.st !== 'defeat') { h.st = 'defeat'; a.play('defeat', true); Au.sfx('bad'); thug.st = thug.st === 'wait' ? 'wait' : 'idle'; G.endT = 0; G.outcome = 'defeat'; G.music('lose', { loop: false, then: 'waltz' }); }
  }
  function nearest(list, r) { var best = null, bd = r; list.forEach(function (o) { if (o.taken) return; var d = Math.hypot(o.x - hero.x, (o.y - hero.y) * 1.6); if (d < bd) { bd = d; best = o; } }); return best; }
  function targetObj() {
    if (G.dialog || G.state !== 'play') return null;
    var l = nearest(items, 26); if (l) return { type: 'litter', o: l, label: 'Подобрать мусор' };
    var b = null, bd = 30; bins.forEach(function (o) { var d = Math.hypot(o.x - hero.x, (o.y - hero.y) * 1.6); if (d < bd) { bd = d; b = o; } });
    if (b && hero.carried > 0) return { type: 'bin', o: b, label: 'Выбросить в урну (' + hero.carried + ')' };
    if (b) return { type: 'bin0', o: b, label: 'Урна. Сначала найди мусор' };
    return null;
  }
  function interact() { var t = targetObj(); if (!t || t.type === 'bin0') { if (t) say('Нечего выбрасывать: подбери мусор во дворе.', 2); return; } hero.st = 'interact'; hero.an.play('interact', true); hero.timer = 0; hero.did = false; hero.target = t; }
  function doInteract() {
    var t = hero.target; if (!t) return;
    if (t.type === 'litter') { t.o.taken = true; hero.carried++; Au.sfx('pick'); popup('+1 мусор', hero.x, hero.y - 50, '#90ceac'); burst(t.o.x, t.o.y - 6, 5, ['#ffffce', '#90ceac'], 40, .4); }
    else if (t.type === 'bin') { var n = hero.carried; hero.carried = 0; hero.karma += n; G.deposited += n; hero.points += n * 5; t.o.full = true; Au.sfx('good'); popup('Карма +' + n, hero.x, hero.y - 50, '#ffffac'); burst(t.o.x, t.o.y - 20, 8, ['#ffffac', '#ffce57', '#ffffce'], 55, .6); say('Двор стал чище. Это решение — твоё.', 2.4); }
  }
  function hitThug() {
    thug.hp--; thug.st = 'hit'; thug.an.play('hit', true); thug.timer = .38; thug.flash = .12; freeze = .06; cam.shake(1, .12); Au.sfx('hit');
    thug.x = clamp(thug.x + hero.dir * 12, 20, WORLD - 20); burst(thug.x - hero.dir * 4, thug.y - 22, 9, ['#ffffce', '#ffce57', '#ff9057'], 90, .35); G.hits++;
    if (thug.hp <= 0) { thug.st = 'defeat'; thug.an.play('defeat', true); thug.timer = 0; endConflict('fight'); }
  }

  /* ---------- задира ---------- */
  function hurtHero(n) {
    if (hero.inv > 0 || hero.st === 'defeat' || hero.st === 'victory') return false;
    if (hero.z > 8) return false;
    hero.hp = Math.max(0, hero.hp - n); hero.st = 'hit'; hero.an.play('hit', true); hero.inv = .7; freeze = .07; cam.shake(1.5, .15); Au.sfx('hurt');
    burst(hero.x, hero.y - 22, 8, ['#ff9090', '#ffce57', '#ffffff'], 80, .35); return true;
  }
  /* удар задиры по герою: в блоке — удар гасится (первые .3 с — идеальный блок), иначе обычный урон */
  function guardedHit(n) {
    var h = hero;
    if (h.st === 'guard' && h.inv > 0) { G.dodges++; popup('Блок!', h.x, h.y - 50, '#90ceff'); Au.sfx('good'); h.points += 3; burst(h.x + h.dir * 12, h.y - 26, 8, ['#ffffff', '#90ceff', '#ffffac'], 70, .3); freeze = .05; return; }
    if (h.st === 'guard') { h.hp = Math.max(0, h.hp - Math.ceil(n * .25)); popup('Блок', h.x, h.y - 50, '#acacce'); Au.sfx('block'); freeze = .04; cam.shake(.8, .1); burst(h.x + h.dir * 12, h.y - 26, 5, ['#ffffff', '#acacce'], 50, .25); return; }
    hurtHero(n);
  }
  function updateThug(dt) {
    var t = thug, h = hero; t.an.update(dt); t.flash = Math.max(0, t.flash - dt); t.cool -= dt;
    if (t.st === 'wait') { t.dir = h.x < t.x ? -1 : 1; if (!G.met && Math.abs(h.x - t.x) < 115 && G.state === 'play') { G.met = true; G.dialog = { step: 0, sel: 0 }; Au.sfx('alert'); G.music('waltz'); t.an.play('idle'); } return; }
    if (t.st === 'idle') { t.an.play('idle'); return; }
    if (t.st === 'leave') { t.x += t.dir * 52 * dt; t.fade -= dt * .5; t.an.play('walk'); return; }
    if (t.st === 'defeat') { t.fade = Math.max(0, t.fade - dt * .35); return; }
    if (h.st === 'defeat' || h.st === 'victory') { t.an.play('idle'); return; }
    var dx = h.x - t.x, dy = h.y - t.y; t.dir = dx < 0 ? -1 : 1; var ad = Math.abs(dx);
    if (t.st === 'hit') { t.timer -= dt; if (t.timer <= 0) { t.st = 'approach'; t.cool = .5; t.an.play('walk'); } return; }
    if (t.st === 'approach') {
      t.an.play('walk');
      if (ad > 26) t.x += t.dir * 42 * dt; if (Math.abs(dy) > 4) t.y += Math.sign(dy) * 26 * dt;
      if (ad <= 30 && Math.abs(dy) < 10 && t.cool <= 0) { t.st = 'windup'; t.timer = .5; t.an.play('attack', true); t.an.t = 0; t.hitDone = false; }
    } else if (t.st === 'windup') {      // телеграф: кадр замаха удерживается, над головой «!»
      t.timer -= dt; t.an.t = Math.min(t.an.t, .9);
      if (t.timer <= 0) { t.st = 'strike'; t.timer = .3; t.an.play('attack', true); t.an.t = 1; }
    } else if (t.st === 'strike') {
      t.timer -= dt;
      if (!t.hitDone && t.timer < .2) { t.hitDone = true; if (Math.abs(h.x - t.x) < 36 && Math.abs(h.y - t.y) < 12) { guardedHit(14); } }
      if (t.timer <= 0) { t.st = 'approach'; t.cool = .85; t.an.play('walk'); }
    }
    t.x = clamp(t.x, 20, WORLD - 20);
  }
  function endConflict(how) {
    G.outcome = how; G.dialog = null; if (how !== 'yield') G.music('win', { loop: false, then: LV().after[how] || 'title' });
    if (how === 'yield') {
      hero.hp = Math.max(1, hero.hp - 20); hero.karma -= 1; hero.points = Math.max(0, hero.points - 5); thug.st = 'leave'; thug.dir = 1; hero.st = 'hit'; hero.an.play('hit', true); freeze = .05;
      popup('−20 здоровья · карма −1', hero.x - 30, hero.y - 54, '#ff9090'); Au.sfx('bad'); G.music('lose', { loop: false, then: 'waltz' }); say('Ты поддался. Это можно исправить: в следующий раз скажи «нет» раньше.', 3.4); return;
    }
    if (how === 'talk') { hero.points += 25; thug.st = 'leave'; thug.dir = 1; popup('+25 · Умение договориться', hero.x - 20, hero.y - 54, '#90ceff'); Au.sfx('good'); say('Он ушёл. Спокойный тон сработал без драки.', 3); }
    else { hero.points += 10; say('Ты отбился. Но у драки есть цена — береги здоровье.', 3); Au.sfx('good'); }
    setTimeout(function () { if (hero.st !== 'defeat') { hero.st = 'victory'; hero.an.play('victory', true); G.victT = 0; } }, 600);
  }
  function chooseDialog(opt) {
    var d = G.dialog; if (!d) return;
    if (d.step === 0) { if (opt === 'talk') { Au.sfx('talk'); d.step = 1; d.pick = 'talk'; } else { Au.sfx('menu'); d.step = 1; d.pick = LV().dlg.bOut; } }
    else if (d.step === 1) { if (d.pick === 'talk') { endConflict('talk'); } else if (d.pick === 'yield') { G.dialog = null; endConflict('yield'); } else { G.dialog = null; G.music('tension'); thug.st = 'approach'; thug.cool = .6; thug.an.play('walk'); say('Бой: Q — удар, E — блок (держи), Space — прыжок. Над ним «!» — готовься.', 4); } }
  }

  /* ---------- состояния ---------- */
  function startGame(li) { reset(li); G.state = 'play'; G.music(LV().music); Au.start(); Au.sfx('start'); }
  function update(dt) {
    G.t += dt;
    if (In.take('mute')) Au.toggleMute();
    if (G.state === 'boot') return;
    if (G.state === 'title') {
      G.titleT += dt; updateFx(dt); cam.follow(60 + G.titleT * 12, dt); cam.x = Math.min(cam.x, 200);
      var ms = G.menu = G.menu || { sel: 0 }, n = LEVELS.length + 1;
      if (In.take('down')) { ms.sel = (ms.sel + 1) % n; menuPreview(); Au.sfx('menu'); } if (In.take('up')) { ms.sel = (ms.sel + n - 1) % n; menuPreview(); Au.sfx('menu'); }
      if (In.take('start') || In.take('jump') || In.take('act')) press(ms.sel < LEVELS.length ? 'lvl' + ms.sel : 'hero');
      return;
    }
    if (G.state === 'hero') { updateHeroScreen(dt); return; }
    if (G.paused) { if (In.take('pause')) setPause(false); return; }
    if (G.state === 'play' && In.take('pause')) { setPause(true); return; }
    if (freeze > 0) { freeze -= dt; return; }
    if (G.state === 'result') { updateFx(dt); G.endT += dt; if (In.take('start') || In.take('act')) startGame(); else if (In.take('pause')) toMenu(); return; }
    // dialog
    if (G.dialog) {
      if (In.take('talk') || In.take('block') || In.take('act')) chooseDialog('talk'); else if (In.take('attack') || In.take('fight')) chooseDialog('fight');
    }
    updateHero(dt); updateThug(dt); updateFx(dt);
    cam.follow(hero.x, dt, hero.dir * 18);
    G.cardT -= dt; G.msgT -= dt;
    if (G.outcome && (hero.st === 'victory' || hero.st === 'defeat' || G.outcome === 'yield')) { G.endT += dt; if (G.endT > (G.outcome === 'defeat' ? 1.6 : G.outcome === 'yield' ? 3.4 : 3.5)) { G.state = 'result'; G.endT = 0;  } }
    if (hero.x > 1230 && !G.outcome && G.met) say('Сначала реши, как поступить с незнакомцем.', 2);
    if (hero.x > 1230 && !G.met) say('Дальше по двору — встреча. Иди направо.', 2);
    if (G.outcome === 'talk' || G.outcome === 'fight') { if (hero.x > 1230 && hero.st !== 'victory') { hero.st = 'victory'; hero.an.play('victory', true); } }
  }
  function setPause(v) { G.paused = v; document.body.classList.toggle('paused', v); if (v) Au.pause(); else if (G.want) G.music(G.want, G.wantOpts); var el = document.getElementById('pausePanel'); if (el) el.hidden = !v; }
  P16.setPause = setPause;

  /* ---------- рисование ---------- */
  function tile(g, img, x, w, y) { x = ((x % w) + w) % w; g.drawImage(img, -x, y || 0); g.drawImage(img, w - x, y || 0); }
  function panel(g, x, y, w, h, bg) {
    g.fillStyle = '#000034'; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2);
    g.fillStyle = '#ffffce'; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = bg || '#343457'; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    g.fillStyle = '#575790'; g.fillRect(x + 2, y + 2, w - 4, 1);
  }
  function actorsSorted() {
    var L = [];
    bins.forEach(function (b) { L.push({ y: b.y + 8, d: function (g, cx) { var im = SM.img('props'); g.drawImage(im, 48 + (b.full ? 32 : 0), 4, 32, 28, Math.round(b.x - 16 - cx), Math.round(b.y + 2 - 24), 32, 28); } }); });
    items.forEach(function (it) { if (!it.taken) L.push({ y: it.y, d: function (g, cx) { var x = Math.round(it.x - 8 - cx); g.drawImage(SM.img('props'), it.k * 16, 10, 16, 20, x, Math.round(it.y - 22), 16, 20); } }); });
    L.push({ y: thug.y, d: function (g, cx) { drawThug(g, cx); } });
    L.push({ y: hero.y, d: function (g, cx) { drawHero(g, cx); } });
    return L.sort(function (a, b) { return a.y - b.y; });
  }
  function shadow(g, x, y, w) { g.fillStyle = 'rgba(20,16,42,.45)'; g.fillRect(Math.round(x - w / 2 + 2), Math.round(y - 1), w - 4, 1); g.fillRect(Math.round(x - w / 2), Math.round(y), w, 2); g.fillRect(Math.round(x - w / 2 + 2), Math.round(y + 2), w - 4, 1); }
  function drawHero(g, cx) {
    var h = hero; shadow(g, h.x - cx, h.y, 22 - Math.min(8, h.z / 2));
    var a = (h.inv > 0 && h.st !== 'guard' && Math.floor(G.t * 20) % 2) ? .4 : 1;
    h.an.draw(g, Math.round(h.x - cx), Math.round(h.y - h.z), h.dir < 0, a);
    var t = targetObj(); if (t && !heroLocked()) { var bob = Math.floor(G.t * 4) % 2; g.drawImage(SM.img('props'), 112, 4, 16, 16, Math.round(t.o.x - cx - 8), Math.round(t.o.y - 62 + bob), 16, 16); }
  }
  function drawThug(g, cx) {
    var t = thug; if (t.fade <= 0) return; shadow(g, t.x - cx, t.y, 22);
    if (t.flash > 0) { /* вспышка: рисуем светлым силуэтом */ }
    t.an.draw(g, Math.round(t.x - cx), Math.round(t.y), t.dir < 0, t.fade);
    if (t.st === 'windup' && Math.floor(G.t * 16) % 2 === 0) F.draw(g, '!', Math.round(t.x - cx - 2), Math.round(t.y - 56), '#ff7474');
    if (t.st === 'defeat' || t.st === 'leave') return;
    if (t.st !== 'wait' && t.st !== 'idle') { var w = 14; g.fillStyle = '#000034'; g.fillRect(Math.round(t.x - cx - w / 2 - 1), Math.round(t.y - 52), w + 2, 4); g.fillStyle = '#ce5734'; g.fillRect(Math.round(t.x - cx - w / 2), Math.round(t.y - 51), Math.round(w * t.hp / 4), 2); }
  }
  function drawWorld(g) {
    var cx = cam.ix(), sx = cam.sx, sy = cam.sy; g.save(); g.translate(sx, sy);
    var L = LV(); g.drawImage(SM.img(L.sky), 0, 0);
    tile(g, SM.img(L.far), cx * .15, 640); if (L.midTile) tile(g, SM.img(L.mid), cx * .4, L.midW); else g.drawImage(SM.img(L.mid), -Math.round(cx * .4), 0);
    g.drawImage(SM.img(L.near), -cx, 0);
    // свет фонарей (аддитивный, с мерцанием по шагам)
    g.globalCompositeOperation = 'lighter'; var fl = .26 + (Math.floor(G.t * 7) % 3) * .02; g.globalAlpha = fl; if (!street.lamps.length) g.globalAlpha = 0;
    street.lamps.forEach(function (lx) { var x = lx + 12 - cx; if (x > -60 && x < W + 60) g.drawImage(SM.img('glow'), Math.round(x - 48), 82 - 48 + 4); });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    actorsSorted().forEach(function (o) { o.d(g, cx); });
    var fgx = Math.round(cx * (1600 - W) / (WORLD - W)); g.drawImage(SM.img(L.fg), -fgx, 0);
    drawFx(g); g.restore();
    // виньетка из 2 полос
    g.fillStyle = 'rgba(20,16,42,.22)'; g.fillRect(0, 0, W, 3); g.fillRect(0, H - 3, W, 3);
  }
  function drawHUD(g) {
    var h = hero; g.fillStyle = 'rgba(20,16,42,.38)'; g.fillRect(2, 2, 104, 40); g.fillRect(W - 66, 14, 64, 14); g.drawImage(SM.img('props'), 144, 6, 16, 12, 4, 4, 16, 12);
    g.fillStyle = '#000034'; g.fillRect(20, 5, 62, 8); g.fillStyle = '#ffffce'; g.fillRect(21, 6, 60, 6); g.fillStyle = '#343457'; g.fillRect(22, 7, 58, 4);
    g.fillStyle = '#ff9057'; g.fillRect(22, 7, Math.round(58 * Math.max(0, h.hpShow) / 100), 4); g.fillStyle = '#ce5734'; g.fillRect(22, 7, Math.round(58 * Math.max(0, h.hp) / 100), 4); g.fillStyle = '#ffac74'; g.fillRect(22, 7, Math.round(58 * Math.max(0, h.hp) / 100), 1);
    g.drawImage(SM.img('props'), 128, 6, 16, 12, 4, 17, 16, 12); F.draw(g, 'Карма ' + h.karma, 22, 18, '#ffffac');
    var got = items.filter(function (i) { return i.taken; }).length; F.draw(g, 'Мусор ' + got + '/' + items.length + (h.carried ? ' · в руках ' + h.carried : ''), 4, 31, '#90ceac');
    F.draw(g, 'Очки ' + h.points, W - 4 - F.width('Очки ' + h.points), 17, '#ffffce');
    var tg = targetObj(); if (tg && !G.dialog) { var s = '[F] ' + tg.label; F.center(g, s, 162, '#ffffff'); }
    if (G.msgT > 0 && G.msg && !G.dialog) { var ls = F.wrap(G.msg, 270); panel(g, 22, 44, 276, ls.length * 11 + 8); ls.forEach(function (l, i) { F.center(g, l, 48 + i * 11, '#ffffce'); }); }
    pops.forEach(function (p) { F.draw(g, p.t, Math.round(p.x - cam.ix() - F.width(p.t) / 2), Math.round(p.y), p.c); });
    if (G.cardT > 0 && G.state === 'play') { var a = Math.min(1, G.cardT), y = 70; g.globalAlpha = a; panel(g, 60, y, 200, 38); F.center(g, LV().title, y + 6, '#ffffac'); F.center(g, LV().sub, y + 20, '#acacce'); g.globalAlpha = 1; }
  }
  function drawDialog(g) {
    var d = G.dialog; if (!d) return; var L = LV(), D = L.dlg; g.fillStyle = 'rgba(20,16,42,.5)'; g.fillRect(0, 0, W, H);
    panel(g, 14, 70, 292, 104);
    g.fillStyle = '#000034'; g.fillRect(20, 76, 38, 38); g.fillStyle = '#573474'; g.fillRect(21, 77, 36, 36);
    g.save(); g.beginPath(); g.rect(21, 77, 36, 36); g.clip(); g.drawImage(SM.img(L.npc), 0, 0, 64, 64, -2, 77 - 18, 64, 64); g.restore();
    F.draw(g, L.npcName, 64, 76, '#ff9090');
    if (d.step === 0) {
      F.wrap(D.line, 236).forEach(function (l, i) { F.draw(g, l, 64, 88 + i * 11, '#ffffce'); });
      optBtn(g, 20, 120, 280, D.a, '#90ceff', 'talk'); optBtn(g, 20, 144, 280, D.b, '#ff9090', 'fight');
    } else {
      F.wrap(d.pick === 'talk' ? D.ta : D.tb, 236).forEach(function (l, i) { F.draw(g, l, 64, 88 + i * 11, '#ffffce'); });
      optBtn(g, 20, 144, 280, '[F] Продолжить', '#ffffac', 'next');
    }
  }
  var btns = [];
  function optBtn(g, x, y, w, label, col, id, sel, h) {
    h = h || 20; btns.push({ x: x, y: y, w: w, h: h, id: id }); g.fillStyle = '#000034'; g.fillRect(x, y, w, h); g.fillStyle = col; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = sel ? '#573474' : '#343457'; g.fillRect(x + 2, y + 2, w - 4, h - 4);
    F.draw(g, label, x + 8, y + Math.round((h - 10) / 2), col);
  }

  /* ---------- меню, экран героя ---------- */
  function menuPreview() { var m = G.menu; if (m.sel < LEVELS.length) reset(m.sel); }
  function toMenu() { G.state = 'title'; G.paused = false; var m = G.menu = G.menu || { sel: 0 }; reset(m.sel < LEVELS.length ? m.sel : G.level); G.music('title'); }
  var hv = null, Wd = null;
  function enterHero() { Wd = P16.Wardrobe; G.state = 'hero'; G.hsel = 0; G.hmsg = ''; G.hT = 0; hv = { an: new P16.Animator(new P16.Sheet('hero')), seq: 0, t: 0 }; hv.an.play('idle'); Au.sfx('menu'); }
  function hchange(row, d) { var k = Wd.ROWS[row][0], n = Wd.CAT[k].length; Wd.sel[k] = (Wd.sel[k] + d + n) % n; Wd.apply(); Wd.save(); Wd.fromGame = false; Au.sfx('menu'); }
  function hImport() { var n = Wd.importFromGame(); if (n) { Wd.apply(); G.hmsg = 'Взято из игры: ' + n + ' из 5.'; Au.sfx('good'); } else { G.hmsg = 'Внешность из игры не найдена. Настройте героя в основной игре.'; Au.sfx('bad'); } }
  function updateHeroScreen(dt) {
    G.hT += dt; var seq = ['idle', 'walk', 'run', 'attack', 'jump', 'victory']; hv.t += dt;
    if (hv.t > 2) { hv.t = 0; hv.seq = (hv.seq + 1) % seq.length; hv.an.play(seq[hv.seq], true); }
    hv.an.sheet.img = SM.imgs.hero; hv.an.update(dt);
    if (In.take('down')) { G.hsel = (G.hsel + 1) % 7; Au.sfx('menu'); } if (In.take('up')) { G.hsel = (G.hsel + 6) % 7; Au.sfx('menu'); }
    if (G.hsel < 5) { if (In.take('left')) hchange(G.hsel, -1); if (In.take('right')) hchange(G.hsel, 1); }
    if (In.take('start') || In.take('act') || In.take('jump')) { if (G.hsel === 5) hImport(); else if (G.hsel === 6) toMenu(); else hchange(G.hsel, 1); }
    if (In.take('pause')) toMenu();
  }
  function drawHeroScreen(g) {
    var Wd = P16.Wardrobe; g.fillStyle = '#000034'; g.fillRect(0, 0, W, H); g.fillStyle = '#343457'; for (var yy = 0; yy < H; yy += 4) for (var xx = (yy / 4 % 2) * 2; xx < W; xx += 4) g.fillRect(xx, yy, 1, 1);
    panel(g, 6, 6, 196, 170); F.draw(g, 'МОЙ ГЕРОЙ', 14, 11, '#ffffac');
    Wd.ROWS.forEach(function (r, i) {
      var y = 26 + i * 18, k = r[0], c = Wd.CAT[k][Wd.sel[k]], hexv = k === 'skin' ? c[2] : c[0], nm = k === 'skin' ? c[1] : c[1], sel = G.hsel === i;
      btns.push({ x: 10, y: y, w: 188, h: 16, id: 'row' + i }); g.fillStyle = sel ? '#ffffac' : '#000034'; g.fillRect(10, y, 188, 16); g.fillStyle = sel ? '#573474' : '#343457'; g.fillRect(11, y + 1, 186, 14);
      F.draw(g, r[1], 15, y + 3, sel ? '#ffffff' : '#acacce'); if (sel) { F.draw(g, '<', 178, y + 3, '#ffffac'); F.draw(g, '>', 189, y + 3, '#ffffac'); }
      g.fillStyle = '#000034'; g.fillRect(82, y + 3, 10, 10); g.fillStyle = Wd._hex(hexv); g.fillRect(83, y + 4, 8, 8); F.draw(g, nm, 96, y + 3, '#ffffce');
    });
    optBtn(g, 10, 118, 188, 'Взять внешность из игры', '#90ceff', 'imp', G.hsel === 5, 16); optBtn(g, 10, 138, 188, 'Готово', '#ffffac', 'done', G.hsel === 6, 16);
    if (G.hmsg) F.wrap(G.hmsg, 186).slice(0, 2).forEach(function (l, i) { F.draw(g, l, 12, 155 + i * 9, '#90ceff'); });
    panel(g, 208, 6, 106, 170); F.draw(g, 'Предпросмотр', 224, 11, '#acacce');
    g.save(); g.beginPath(); g.rect(210, 24, 102, 148); g.clip(); g.fillStyle = '#573474'; g.fillRect(210, 24, 102, 148); g.fillStyle = '#745790'; g.fillRect(210, 128, 102, 44);
    g.fillStyle = 'rgba(20,16,42,.45)'; g.fillRect(237, 143, 44, 2); g.fillRect(241, 141, 36, 2); g.translate(259, 144); g.scale(2, 2); hv.an.draw(g, 0, 0, false); g.restore();
    F.draw(g, { idle: 'стойка', walk: 'ходьба', run: 'бег', attack: 'удар', jump: 'прыжок', victory: 'победа' }[hv.an.name] || '', 214, 160, '#acacce');
  }
  function drawTitle(g) {
    g.fillStyle = 'rgba(20,16,42,.55)'; g.fillRect(0, 0, W, H);
    g.save(); g.scale(2, 2); var t = 'ПРАВО НА БУДУЩЕЕ'; F.draw(g, t, Math.round((W / 2 - F.width(t)) / 2), 14, '#ffffac', '#903490'); g.restore();
    F.center(g, '16-BIT · демо-сцены', 50, '#90ceff');
    var items = LEVELS.map(function (l, i) { return ['lvl' + i, 'Играть: ' + l.menu]; }).concat([['hero', 'Мой герой · внешность']]), m = G.menu = G.menu || { sel: 0 };
    items.forEach(function (it, i) { optBtn(g, 50, 68 + i * 24, 220, (m.sel === i ? '> ' : '  ') + it[1], m.sel === i ? '#ffffac' : '#acacce', it[0], m.sel === i); });
    F.center(g, 'Стрелки вверх/вниз — выбор · Enter — ввод', 144, '#ffffce');
    F.center(g, 'WASD или стрелки — ходьба · Shift — бег · Space — прыжок', 156, '#acacce'); F.center(g, 'Q — удар · E — блок (держи) · F — действие · P — пауза', 166, '#acacce');
  }
  function drawResult(g) {
    g.fillStyle = 'rgba(20,16,42,.7)'; g.fillRect(0, 0, W, H); panel(g, 40, 18, 240, 144);
    var o = G.outcome, win = o === 'talk' || o === 'fight', how = { talk: LV().id === 'school' ? 'Ты отказался спокойно и остался собой' : 'Ты договорился без драки', fight: 'Ты отбился, но заплатил здоровьем', yield: 'Ты поддался давлению «все так делают»', defeat: 'Тебя сбили с ног. Это не конец.' }[o];
    F.center(g, win ? 'ФРАГМЕНТ ПРОЙДЕН' : o === 'yield' ? 'ЕСТЬ ЧТО ИСПРАВИТЬ' : 'ПОПРОБУЙ ЕЩЁ РАЗ', 26, win ? '#ffffac' : '#ff9090'); F.wrap(how, 220).forEach(function (l, i) { F.center(g, l, 40 + i * 10, '#ffffce'); });
    var rows = [['Мусор убран', G.deposited + '/' + items.length], ['Карма', (hero.karma >= 0 ? '+' : '') + hero.karma], ['Блоки', '' + G.dodges], ['Здоровье', Math.round(hero.hp) + '/100'], ['Очки', '' + hero.points]];
    rows.forEach(function (r, i) { F.draw(g, r[0], 70, 62 + i * 12, '#acacce'); F.draw(g, r[1], 250 - F.width(r[1]), 62 + i * 12, '#ffffff'); });
    var tip = { talk: LV().id === 'school' ? 'Подсказка: отказ — это короткая фраза и ровный голос. Объяснять не обязательно.' : 'Подсказка: спокойный тон — тоже навык.', fight: 'Подсказка: в игре есть и другой выход — разговор.', yield: 'Приём давления: «Все так делают». Ответ — короткий и спокойный отказ.', defeat: 'Подсказка: над врагом «!» — время для уклона K.' }[o];
    F.wrap(tip, 216).forEach(function (l, i) { F.center(g, l, 124 + i * 10, '#90ceff'); }); if (Math.floor(G.t * 2) % 2) F.center(g, 'Enter — ещё раз · Esc — меню', 150, '#ffffff');
  }
  function press(id, x) {
    Au.start();
    if (id.indexOf('lvl') === 0) { startGame(+id.slice(3)); return; }
    if (id === 'hero') { enterHero(); return; }
    if (id === 'talk' || id === 'fight' || id === 'next') { chooseDialog(id === 'fight' ? 'fight' : 'talk'); return; }
    if (id === 'imp') { G.hsel = 5; hImport(); return; }
    if (id === 'done') { toMenu(); return; }
    if (id.indexOf('row') === 0) { var r = +id.slice(3); G.hsel = r; hchange(r, x < 120 ? -1 : 1); }
  }
  function render() {
    var g = R.g; btns = []; g.imageSmoothingEnabled = false;
    if (G.state === 'boot') { g.fillStyle = '#000034'; g.fillRect(0, 0, W, H); R.present(); return; }
    if (G.state === 'hero') { drawHeroScreen(g); R.present(); return; }
    drawWorld(g);
    if (G.state === 'title') drawTitle(g);
    else { drawHUD(g); drawDialog(g); if (G.state === 'result') drawResult(g); }
    R.present();
  }

  /* ---------- главный цикл ---------- */
  function loop(ts) {
    var dt = Math.min(.05, (ts - (G.last || ts)) / 1000); G.last = ts;
    if (document.hidden) { requestAnimationFrame(loop); return; }
    if (G.state !== 'boot') update(dt); render(); In.endFrame(); requestAnimationFrame(loop);
  }
  function tap(e) {
    var rect = R.canvas.getBoundingClientRect(), x = (e.clientX - rect.left) / rect.width * W, y = (e.clientY - rect.top) / rect.height * H;
    Au.start();
    if (G.state === 'result') { startGame(); return; }
    for (var i = 0; i < btns.length; i++) { var b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { press(b.id, x); return; } }
  }
  P16.start = function () {
    R = P16.Renderer.instance = new P16.Renderer(document.getElementById('screen')); P16.R = R; Au.load(); In.init();
    ['pointerdown', 'keydown'].forEach(function (ev) { root.addEventListener(ev, function () { Au.start(); }, { passive: true }); });
    R.canvas.addEventListener('pointerdown', tap);
    SM.load('assets/', ['hero.png', 'hero.json', 'thug.png', 'thug.json', 'bg_sky.png', 'bg_far.png', 'bg_mid.png', 'bg_near.png', 'fg.png', 'glow.png', 'props.png', 'font.png', 'font.json', 'street.json', 'hero_mask.png', 'peer.png', 'peer.json', 'bg_sky2.png', 'bg_far2.png', 'bg_mid2.png', 'bg_near2.png', 'fg2.png', 'street2.json']).then(function () {
      F.init(); P16.Wardrobe.load(); P16.Wardrobe.apply(); reset(0); G.music('title'); G.state = 'title'; document.body.classList.add('ready'); requestAnimationFrame(loop);
    }).catch(function (e) { var el = document.getElementById('err'); if (el) { el.hidden = false; el.textContent = 'Ошибка загрузки: ' + e.message; } });
  };
  G.debug = { get hero() { return hero; }, get thug() { return thug; }, get cam() { return cam; }, items: function () { return items; }, emitCount: function () { return fx.pool.filter(function (p) { return p.on; }).length; }, startGame: startGame, chooseDialog: chooseDialog, bins: function () { return bins; } };
})(window);

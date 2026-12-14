/* mind.js — эмоциональная сторона игры: напряжение, техники саморегуляции, привязанности, забота о времени за экраном.
 *
 * Напряжение (life.stress, 0–100) — не «плохой» показатель, а обратная связь тела: растёт в конфликте, у «вредного» ТВ,
 * при усталости; снижается от спорта, отдыха, разговоров, дыхательной паузы. Высокое напряжение слегка замедляет
 * восстановление энергии и в сцене выбора предлагает сначала сделать паузу (регулируй состояние — потом решай).
 *
 * API: RTF.mind.stress()  .add(n)  .relief(n)  .regen()  .view(box, {tech,onDone})  .open()  .bond(id,n)  .bonds()
 *      .bondOf(id)  .state() — {mind}-раздел сохранения  .run — счётчики текущей главы */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, E = RTF.engine, ui = RTF.ui, $ = RTF.$, clamp = RTF.util.clamp;
  RTF.save.extendLife({ stress: 15, calmUses: 0 });

  var KEYHINT = (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? '' : ' (B)';   // на сенсорных экранах клавиши нет
  var BASE = 15, BOND_START = { mom: 30, lena: 15, neighbor: 10, mentor: 0, coach: 0, librarian: 0, gosha: 0 };
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function st() { var j = RTF.save.data.journal; j.mind = j.mind || {}; ['plans', 'emotions', 'bonds', 'tactics'].forEach(function (k) { j.mind[k] = j.mind[k] || {}; }); ['breaths', 'refusals', 'allies', 'calmChapters', 'reflections'].forEach(function (k) { j.mind[k] = j.mind[k] || 0; }); return j.mind; }
  function life() { return S.life || RTF.save.data.life; }
  var run = { breaths: 0, labels: 0, plans: 0, allies: 0, delayed: 0 }, lastCalm = -1e9, playMs = 0, nextBreak = 45 * 60 * 1000;

  var mind = {
    run: run,
    state: st,
    stress: function () { var l = life(); return l.stress == null ? BASE : l.stress; },
    level: function () { var s = mind.stress(); return s >= 70 ? 'high' : s >= 40 ? 'mid' : 'low'; },
    add: function (n) { var l = life(); l.stress = clamp((l.stress == null ? BASE : l.stress) + n * (n > 0 ? RTF.perk('calm') : 1), 2, 100); mind.refreshHud(); },
    relief: function (n) { var l = life(); l.stress = clamp((l.stress == null ? BASE : l.stress) - n, 2, 100); mind.refreshHud(); },
    regen: function () { return mind.stress() >= 70 ? .75 : 1; },
    bond: function (id, n) {
      var b = st().bonds; if (b[id] == null) b[id] = BOND_START[id] || 0;
      var before = b[id]; b[id] = clamp(b[id] + n, 0, 100);
      if (before < 30 && b[id] >= 30 && RTF.toast) { var p = RTF.storyData && RTF.storyData.cast[id]; RTF.toast((p ? p.name : id) + ' теперь тот, на кого можно опереться.', { icon: '🤝', kind: 'good', title: 'Доверие выросло' }); }
      RTF.events.emit('bond', { id: id, value: b[id] });
    },
    bondOf: function (id) { var b = st().bonds; return b[id] == null ? (BOND_START[id] || 0) : b[id]; },
    bonds: function () { var o = {}; Object.keys(BOND_START).forEach(function (k) { o[k] = mind.bondOf(k); }); return o; },
    refreshHud: function () {
      var v = Math.round(mind.stress()), t = $('stressTop'), b = $('stressbar'), n = $('stressNote'); if (!t) return;
      t.textContent = v; if (b) { b.style.width = v + '%'; b.style.background = v >= 70 ? '#e07a5a' : v >= 40 ? '#e0c25a' : '#8af4a5'; }
      if (n) n.textContent = v >= 70 ? 'Высокое: сделай паузу' + KEYHINT : v >= 40 ? 'Среднее' : 'Спокойно';
    },

    /* ---------- техники: интерфейс внутри любого контейнера ---------- */
    view: function (box, o) {
      o = o || {}; var timer = null;
      function stop() { if (timer) { clearInterval(timer); timer = null; } }
      function done(kind, n, note) {
        stop(); var gap = Date.now() - lastCalm, k = gap < 60000 ? .5 : 1; lastCalm = Date.now();
        var rel = Math.round(n * k * (1 + (RTF.perk('heal') - 1) * .5)); mind.relief(rel);
        var m = st(); m.breaths++; run.breaths++; life().calmUses = (life().calmUses || 0) + 1; if (S.stamina != null) S.stamina = Math.max(S.stamina, 85);
        RTF.save.persist(); if (RTF.toast) RTF.toast('Напряжение −' + rel + '. ' + (k < 1 ? 'Повторная пауза подряд работает слабее — дай телу минуту.' : note), { icon: '🫁', kind: 'good', title: 'Пауза сделана' });
        RTF.events.emit('calm', kind); ui.hud();
        box.replaceChildren(); box.append(h('h3', null, 'Готово. Как ты сейчас?'), h('p', null, 'Напряжение: ' + Math.round(mind.stress()) + ' из 100. ' + note));
        var ok = h('button', 'primary', o.onDone ? 'Продолжить' : 'Хорошо'); ok.onclick = function () { if (o.onDone) o.onDone(); else menu(); }; box.append(ok); ok.focus();
      }
      function menu() {
        stop(); box.replaceChildren();
        var v = Math.round(mind.stress()); box.append(h('p', 'muted', 'Напряжение сейчас: ' + v + ' из 100. Это обратная связь тела, а не оценка тебя. Техники занимают от 30 секунд.'));
        var grid = h('div', 'tgrid');
        [['breath', '🫁', 'Дыхание 4–6', 'Вдох на 4 счёта, выдох на 6. Длинный выдох помогает успокоиться.'], ['ground', '👀', 'Заземление 5-4-3-2-1', 'Вернуться «сюда и сейчас» через пять чувств.'], ['stop', '✋', 'Техника СТОП', 'Четыре шага перед трудным решением.']].forEach(function (t) {
          var c = h('button', 'tcard'); c.append(h('span', 'ticon', t[1])); var x = h('span', 'ttxt'); x.append(h('b', null, t[2]), h('small', null, t[3])); c.append(x); c.onclick = function () { start(t[0]); }; grid.append(c);
        }); box.append(grid);
        box.append(h('p', 'muted small', 'Если тебе тяжело долго или страшно — расскажи близкому взрослому. Детский телефон доверия: 8-800-2000-122 (бесплатно, анонимно). При опасности — 112.'));
      }
      function start(t) { if (t === 'breath') breath(); else if (t === 'ground') ground(); else stop_(); }
      function breath() {
        box.replaceChildren(); var total = 4, orb = h('div', 'orb'), lab = h('p', 'orbtxt', 'Приготовься…'), prog = h('p', 'muted', ''), t0 = Date.now() + 1200;
        box.append(h('h3', null, '🫁 Дыхание 4–6'), h('p', 'muted', 'Следи за кругом: он растёт — вдох носом на 4, уменьшается — медленный выдох на 6. Плечи расслаблены.'), orb, lab, prog);
        var fin = h('button', 'primary', 'Закончить'); fin.hidden = true; box.append(fin); var cycles = 0, lastSide = '';
        timer = setInterval(function () {
          var t = (Date.now() - t0) / 1000; if (t < 0) return; var c = Math.floor(t / 10), ph = t % 10;
          orb.style.animationPlayState = 'running'; orb.className = 'orb go';
          var side = ph < 4 ? 'inhale' : 'exhale'; if (side !== lastSide) { lastSide = side; if (RTF.sound) RTF.sound.cue(side); }
          lab.textContent = ph < 4 ? 'Вдох… ' + Math.ceil(4 - ph) : 'Выдох… ' + Math.ceil(10 - ph); cycles = c; prog.textContent = 'Круг ' + Math.min(total, c + 1) + ' из ' + total;
          if (c >= 1) fin.hidden = false; if (c >= total) { fin.onclick(); }
        }, 100);
        fin.onclick = function () { var c = Math.max(1, Math.min(total, cycles)); done('breath', 7 * c, 'Медленный выдох включает «тормоз» нервной системы. Возвращайся к этому в любой момент.'); };
      }
      function ground() {
        stop(); var steps = [['👀', 'Назови 5 вещей, которые ты видишь.'], ['✋', 'Назови 4 вещи, которых можешь коснуться.'], ['👂', 'Назови 3 звука, которые слышишь.'], ['👃', 'Назови 2 запаха (или представь любимые).'], ['👅', 'Назови 1 вкус или сделай глоток воды.']], i = 0;
        function show() {
          box.replaceChildren(); box.append(h('h3', null, '👀 Заземление 5-4-3-2-1'), h('p', 'muted', 'Шаг ' + (i + 1) + ' из 5. Можно вслух или про себя.')); var big = h('p', 'bigstep', steps[i][0] + ' ' + steps[i][1]); box.append(big);
          var nx = h('button', 'primary', i + 1 < steps.length ? 'Готово, дальше' : 'Завершить'); nx.onclick = function () { i++; if (i < steps.length) show(); else done('ground', 15, 'Внимание к внешнему миру помогает выйти из круга тревожных мыслей.'); }; box.append(nx); nx.focus();
        }
        show();
      }
      function stop_() {
        stop(); var steps = [['✋', 'С — Стоп.', 'Остановись на секунду, не действуй сразу.'], ['🌬', 'Т — Вдох.', 'Сделай медленный вдох и выдох.'], ['🔍', 'О — Осмотрись.', 'Что я чувствую? Что происходит? Какие у меня варианты?'], ['🧭', 'П — Продолжай.', 'Выбери действие, которое подходит твоим целям и ценностям.']], i = 0;
        function show() {
          box.replaceChildren(); box.append(h('h3', null, '✋ Техника СТОП'), h('p', 'muted', 'Шаг ' + (i + 1) + ' из 4.')); box.append(h('p', 'bigstep', steps[i][0] + ' ' + steps[i][1] + ' ' + steps[i][2]));
          var nx = h('button', 'primary', i + 1 < steps.length ? 'Дальше' : 'Завершить'); nx.onclick = function () { i++; if (i < steps.length) show(); else done('stop', 9, 'Эта пауза между импульсом и действием — главный навык самоконтроля.'); }; box.append(nx); nx.focus();
        }
        show();
      }
      if (o.tech) start(o.tech); else menu();
      return { stop: stop };
    },

    /** Окно «Пауза» (кнопка 🫁 и клавиша B). cb — вызвать после закрытия, если окно открыто из сцены выбора. */
    open: function (cb) {
      var prevState = S.state, prevLast = ui.last, root = h('div', 'journal'), box = h('div', 'jbox'), handle;
      root.append(box);
      function close() {
        if (handle) handle.stop(); if (cb) { cb(); return; }
        if (prevState === 'playing') E.resume(); else if (prevLast) { S.state = prevState; ui.show.apply(null, prevLast); } else ui.hide();
      }
      ui.show('🫁 Пауза', '', [[cb ? 'Вернуться к выбору' : 'Закрыть', close]], { wide: true, node: root, noRemember: true, noFocus: true });
      handle = mind.view(box, { onDone: close });
    }
  };
  RTF.registerSystem('mind', mind);

  /* ---------- динамика напряжения ---------- */
  var acc = 0, hintShown = 0;
  mind.update = function (dt) {
    if (S.state !== 'playing' || !S.life) return;
    playMs += dt * 1000;
    var up = 0, down = 0, p = S.p || {}, tvx = RTF.tv && RTF.tv.exposure || 0;
    if (S.conflict) up += 3;
    if (tvx >= 50) up += .8;
    if (S.stamina != null && S.stamina < 15) up += .4;
    if (S.notice > 60) up += .5;
    if (S.training) down += 1.5; else if (S.sceneId !== 'street') down += .4; else if (!p.moving) down += .25;
    var cur = mind.stress(), drift = cur > BASE ? .12 : 0;
    var rate = up * RTF.perk('calm') - down - drift; if (rate === 0) return;
    S.life.stress = clamp(cur + rate * dt, 2, 100); acc += dt;
    if (acc > .4) { acc = 0; mind.refreshHud(); }
    if (S.life.stress >= 80 && S.t - hintShown > 40) { hintShown = S.t; ui.msg('Тело в напряжении. Нажми B или кнопку «🫁 Пауза» — это поможет.'); }
    if (playMs >= nextBreak) { nextBreak += 45 * 60 * 1000; if (RTF.toast) RTF.toast(RTF.dilemmaData ? RTF.dilemmaData.text.breakRemind : 'Сделай паузу от экрана.', { icon: '💧', kind: 'info', title: 'Время для паузы', ms: 9000 }); }
  };

  RTF.events.on('boot', function () {
    var karma = $('karmaTop'); if (!karma || $('stressTop')) return; var cell = karma.closest('.stat'); if (!cell) return;
    var s = h('div', 'stat stressstat'); s.innerHTML = '😮‍💨 Напряжение<b id="stressTop">15</b><div class="bar"><i id="stressbar"></i></div><small id="stressNote"></small><button id="calmBtn" class="mini">🫁 Пауза' + KEYHINT + '</button>';
    cell.insertAdjacentElement('afterend', s);
    $('calmBtn').onclick = function () { if (S.state === 'playing') mind.open(); else ui.msg('Сначала закрой открытое окно.'); };
    document.addEventListener('keydown', function (ev) {
      if ((ev.key === 'b' || ev.key === 'и' || ev.key === 'B') && !ev.ctrlKey && !ev.metaKey && !ev.altKey && S.state === 'playing' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { ev.preventDefault(); mind.open(); }
    });
    mind.refreshHud();
  });
  RTF.events.on('hud', function () { mind.refreshHud(); });

  /* ---------- жизненный цикл главы ---------- */
  RTF.events.on('level:load', function () {
    run.breaths = run.labels = run.plans = run.allies = run.delayed = 0; var l = life();
    if (l) l.stress = Math.max(10, (l.stress == null ? BASE : l.stress) - 15);   // ночь между главами: сон снижает напряжение
    mind.refreshHud();
  });
  RTF.events.on('snapshot', function (m) { m.mindRun = Object.assign({}, run); });
  RTF.events.on('restore', function (m) { Object.assign(run, { breaths: 0, labels: 0, plans: 0, allies: 0, delayed: 0 }, m.mindRun || {}); mind.refreshHud(); });
  RTF.events.on('level:finish', function (ctx) {
    var l = life(); if (run.delayed > 0) { mind.add(run.delayed); ctx.notes.push('😮‍💨 Облегчение от рискованного выбора было коротким: к вечеру напряжение вернулось (+' + run.delayed + ').'); run.delayed = 0; }
    var v = Math.round(mind.stress()); ctx.notes.push('🧘 Напряжение к концу главы: ' + v + ' из 100' + (v <= 25 ? ' — спокойный день.' : v >= 70 ? ' — выручит пауза на дыхание.' : '.'));
    if (ctx.first && v <= 25) { st().calmChapters++; }
    // знакомые из главы: время вместе укрепляет доверие
    var c = RTF.storyData && RTF.storyData.chapters[ctx.level.id]; if (c && c.cast) c.cast.forEach(function (id) { if (id !== 'gosha') mind.bond(id, 2); });
  });
  RTF.events.on('talk', function (npc) { var map = { neighbor: 'neighbor', mentor: 'mentor', friend: 'lena' }; if (map[npc]) mind.bond(map[npc], 6); mind.relief(4); });
  RTF.events.on('location:enter', function (l) {
    if (!l) return; var map = { library: 'librarian', gym: 'coach' }; if (map[l.id] && !(S.visited && S.visited.has('bond:' + l.id))) { S.visited.add('bond:' + l.id); mind.bond(map[l.id], 4); }
  });
  RTF.events.on('resume', function () { mind.refreshHud(); });
})();

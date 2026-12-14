/* health.js — здоровье мозга, последствия алкоголя, справка и образовательные подсказки.
 *
 * Показатели в life (всё условное, не медицинский прогноз):
 *   brain     0…100  здоровье мозга (кора). Падает рядом с «вредным» ТВ и от алкоголя, медленно восстанавливается.
 *   brainCap  20…100 верхняя граница: каждый эпизод с алкоголем снижает её (потери частично необратимы).
 *   repro     0…100  репродуктивная система (от алкоголя; сама не восстанавливается).
 *   dna       0…100  целостность ДНК (от алкоголя; не восстанавливается). При 0 — режим «орка».
 *
 * API:  RTF.health.applyAlcohol(k) → {brain, repro, dna, cap}   (k — «сила» эпизода, 1 = обычный)
 *       RTF.health.report(d)       → массив абзацев для ui.show
 *       RTF.health.heal(n, why)    RTF.health.tvDrain(dt, k, exposure)   RTF.health.openGuide()
 */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, D = RTF.draw, U = RTF.util, $ = RTF.$;

  var FACTS = [
    'Мозг человека формируется примерно до 25 лет. Алкоголь в юности сильнее всего бьёт по лобной коре — части мозга, которая отвечает за самоконтроль, планирование и принятие решений.',
    'Алкоголь нарушает связи между нервными клетками: ухудшаются память, внимание и способность учиться. Поэтому после алкоголя падает успеваемость.',
    'В организме алкоголь превращается в ацетальдегид — токсичное вещество, которое повреждает ДНК клеток. Международное агентство по изучению рака (IARC) относит алкоголь к канцерогенам группы 1.',
    'Алкоголь влияет на репродуктивную систему: у мужчин ухудшается качество сперматозоидов и снижается тестостерон, у женщин нарушается цикл. Во время беременности алкоголь может необратимо нарушить развитие ребёнка.',
    'По данным ВОЗ, безопасного уровня употребления алкоголя для здоровья не существует.',
    'Чем раньше человек начинает пить, тем выше риск зависимости во взрослой жизни.',
    'Алкоголь ухудшает качество сна: кажется, что он расслабляет, но восстановиться мозгу не даёт.',
    'Фраза «Нет, спасибо, мне это неинтересно» — полноценный ответ. Отказаться — не слабость, а самоуважение.',
    'Реклама и телепередачи, где алкоголь, сигареты и фастфуд показывают как «норму жизни», формируют привычки. Выключить или отойти — тоже выбор.',
    'Брошенные бутылки и окурки вредят городу: стекло ранит людей и животных, окурки годами загрязняют почву и воду. Собрал и выбросил в урну — карма растёт.'
  ];
  var factIdx = 0, factTimer = 40, lastShown = -1, warned = { 60: false, 30: false, 10: false };

  function life() { return S.life; }
  function maxBrain() { var l = life(); return U.clamp(l.brainCap == null ? 100 : l.brainCap, 20, 100); }
  function ensure() { var l = life(); if (!l) return; if (l.brain == null) l.brain = 100; if (l.brainCap == null) l.brainCap = 100; if (l.repro == null) l.repro = 100; if (l.drinks == null) l.drinks = 0; }
  function level(v) { return v >= 70 ? ['В норме', '#8af4a5'] : v >= 40 ? ['Снижено', '#e8b24a'] : v >= 15 ? ['Опасно низкое', '#e0674f'] : ['Критическое', '#c0392b']; }
  function nextFact() { var f = FACTS[factIdx % FACTS.length]; factIdx++; return f; }

  var h = RTF.health = {
    FACTS: FACTS, level: level, maxBrain: maxBrain, nextFact: nextFact,

    /** Эпизод употребления алкоголя. Возвращает величины потерь. */
    applyAlcohol: function (k) {
      k = k == null ? 1 : k; var l = life(); ensure();
      var d = { brain: Math.round(18 * k), repro: Math.round(10 * k), dna: Math.round(10 * k), cap: Math.round(5 * k) };
      l.brain = Math.max(0, l.brain - d.brain); l.brainCap = Math.max(20, l.brainCap - d.cap); l.brain = Math.min(l.brain, l.brainCap);
      l.repro = Math.max(0, l.repro - d.repro); l.dna = Math.max(0, l.dna - d.dna); l.drinks = (l.drinks || 0) + 1;
      S.impair = Math.max(S.impair, 12 + 6 * k); S.stamina = Math.min(S.stamina, 65);
      h.refresh(); return d;
    },
    /** Подробное объяснение последствий — три «мишени» алкоголя. */
    report: function (d) {
      var l = life();
      return [
        '🧠 Кора головного мозга: −' + d.brain + ' к здоровью мозга (максимум теперь ' + Math.round(maxBrain()) + '). Алкоголь нарушает работу лобной коры: страдают самоконтроль, внимание и память, хуже даётся учёба. Нейроны не восстанавливаются полностью, поэтому верхняя граница снижается.',
        '🧬 Репродуктивная система: −' + d.repro + ' (сейчас ' + Math.round(l.repro) + '). Алкоголь нарушает работу половых гормонов и ухудшает качество половых клеток, а позже повышает риск проблем у будущих детей.',
        '🧪 ДНК: −' + d.dna + ' (сейчас ' + Math.round(l.dna) + '). Продукт распада этанола — ацетальдегид — повреждает ДНК клеток. В игре целостность ДНК сама не восстанавливается.',
        'Показатели условные и не заменяют медицинской консультации.'
      ];
    },
    heal: function (n, why) {
      n *= RTF.perk('heal'); var l = life(); ensure(); var before = l.brain; l.brain = Math.min(maxBrain(), l.brain + n); h.refresh();
      if (why && l.brain > before) ui.msg('🧠 +' + Math.round(l.brain - before) + ' к здоровью мозга: ' + why);
    },
    /** Выпить: общий сценарий для кафе и баров. */
    drinkNow: function (k) {
      var l = life(); ensure(); l.exposures = (l.exposures || 0) + 1; l.focus -= 12; l.risk += 14; var d = h.applyAlcohol(k || 1); E.limitLife(); ui.hud();
      if (l.dna <= 0) { E.triggerOrc(); return; }
      S.state = 'activity'; RTF.input.clearAll(); ui.show('Последствия: алкоголь', h.report(d), [['Продолжить', E.resume]]);
    },
    harm: function (n) { var l = life(); ensure(); l.brain = Math.max(0, l.brain - n); h.refresh(); },
    /** Влияние «вредного» ТВ: чем ближе и дольше — тем быстрее падает здоровье мозга. */
    tvDrain: function (dt, k, exposure) {
      if (k <= 0 || exposure < 20) return; var l = life(); ensure();
      l.brain = Math.max(0, l.brain - (exposure / 100) * (.35 + .75 * k) * .8 * dt);
    },
    introNote: function (lv) {
      if (!lv) return ''; var t = lv.drinking ? ' Справка: ' + FACTS[0] : '';
      return t;
    },
    update: function (dt) {
      var l = life(); if (!l || S.state !== 'playing') return; ensure();
      var tvOn = RTF.tv && RTF.tv.exposure >= 20;
      if (!tvOn && l.brain < maxBrain()) l.brain = Math.min(maxBrain(), l.brain + .035 * dt);
      if (l.brain > maxBrain()) l.brain = maxBrain();
      if (l.brain < 50) l.focus = Math.min(l.focus, 30 + l.brain * 1.2);
      if (l.brain < 25) S.impair = Math.max(S.impair, 1);
      [60, 30, 10].forEach(function (t) {
        if (l.brain < t && !warned[t]) { warned[t] = true; ui.msg('⚠ Здоровье мозга ниже ' + t + '%: падают внимание и самоконтроль. Отойди от телевизора, займись спортом или чтением.'); }
        if (l.brain >= t + 8) warned[t] = false;
      });
      factTimer -= dt;
      if (factTimer <= 0 && !S.conflict && !S.training) { factTimer = 80; ui.msg('💡 ' + nextFact()); }
      if (Math.round(l.brain) !== lastShown) h.refresh();
    },
    refresh: function () {
      var l = life(); if (!l || !$('brain')) return; ensure();
      var v = Math.round(l.brain); lastShown = v; var lv = level(l.brain);
      $('brain').textContent = v; var bar = $('brainbar'); bar.style.width = l.brain + '%'; bar.style.background = lv[1];
      var cap = $('braincap'); if (cap) cap.style.width = (100 - maxBrain()) + '%';
      $('brainNote').textContent = lv[0] + ' · репродуктивная система: ' + Math.round(l.repro);
      var k = $('karmaTop'); if (k) k.textContent = Math.round(l.karma || 0);
    },
    drawOverlay: function (g) {
      var l = life(); if (!l || l.brain == null || !RTF.engine.scene) return;
      var x = RTF.W - 190, y = 36;
      g.save(); g.globalAlpha = .9; D.rect(x - 4, y - 12, 184, 24, 'rgba(8,16,12,.7)'); D.txt('МОЗГ ' + Math.round(l.brain), x, y + 2, '#dff3e3', 12);
      D.rect(x + 68, y - 4, 104, 8, '#25352d'); D.rect(x + 68, y - 4, 104 * l.brain / 100, 8, level(l.brain)[1]);
      if (maxBrain() < 100) D.rect(x + 68 + 104 * maxBrain() / 100, y - 4, 104 * (100 - maxBrain()) / 100, 8, '#5a2a2a'); g.restore();
      if (l.brain < 40) {
        var a = (40 - l.brain) / 40 * .32, gr = g.createRadialGradient(RTF.W / 2, RTF.H / 2, 160, RTF.W / 2, RTF.H / 2, 560);
        gr.addColorStop(0, 'rgba(70,60,110,0)'); gr.addColorStop(1, 'rgba(70,60,110,' + (a + .04 * Math.sin(S.t * 2)) + ')'); g.fillStyle = gr; g.fillRect(0, 0, RTF.W, RTF.H);
      }
    },
    openGuide: function () {
      var prev = S.state; if (['playing', 'intro', 'paused', 'won'].indexOf(prev) < 0) { ui.msg('Сначала закрой текущее окно.'); return; }
      var last = ui.last; if (prev === 'playing') S.state = 'paused';
      var body = [
        '🧠 Индикатор «Здоровье мозга» показывает состояние коры головного мозга (условно). Он снижается, если стоять рядом с включённым телевизором с вредной рекламой, и резко падает от алкоголя. Чем он ниже, тем меньше внимание и хуже самоконтроль, а при низких значениях экран темнеет и герой замедляется.',
        'Как восстановить: уйти от экрана или выключить телевизор, заниматься спортом, читать книги, отдыхать. Но после алкоголя максимум здоровья мозга снижается навсегда (красная часть шкалы).',
        '🍺 Алкоголь вредит сразу трём системам. Кора головного мозга: страдают самоконтроль, память и учёба (мозг развивается до ~25 лет). Репродуктивная система: нарушаются гормоны и качество половых клеток, растёт риск для будущих детей. ДНК: ацетальдегид, продукт распада этанола, повреждает ДНК; алкоголь признан канцерогеном группы 1.',
        '📺 Телевизор: в эфире идут деструктивные программы, которые подают алкоголь, сигареты и вредную еду как норму. Дома можно переключить канал или выключить телевизор, в общественных местах — отойти.',
        '🧹 Карма: подними мусор (бутылки, окурки) и выброси его в урну — за каждый предмет карма +1, а если очистить всю улицу — ещё +5. Мусор вредит городу и людям, а твоя забота — это вклад в общее будущее.',
        'Все показатели в игре условные и не являются медицинским прогнозом.'
      ];
      ui.show('Справка: мозг, алкоголь, карма', body, [['Закрыть', function () { if (prev === 'playing') E.resume(); else if (last) ui.show(last[0], last[1], last[2], last[3]); else { S.state = prev; ui.hide(); } }]], { wide: true });
      ui.last = last;
    }
  };

  RTF.registerSystem('healthSys', { update: h.update, drawOverlay: h.drawOverlay });
  RTF.events.on('hud', h.refresh);
  RTF.events.on('boot', function () { ensure(); });
})();

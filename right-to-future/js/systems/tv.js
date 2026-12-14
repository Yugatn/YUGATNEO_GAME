/* tv.js — телевизоры. Включённый телевизор в помещении «заражает» окружающее пространство:
 * рядом с ним растёт шкала «Влияние ТВ». Объяснение в игре: в эфире — деструктивные социальные программы,
 * продвигающие алкоголь, сигареты и вредную еду.
 *
 * Объект в манифесте локации:
 *   { id:'tv', kind:'tv', x:230, y:258, mount:'stand'|'wall', channel:'ads', switchable:true, radius:260, label:'Телевизор' }
 */
(function () {
  'use strict';
  var RTF = window.RTF, S = RTF.S, ui = RTF.ui, E = RTF.engine, D = RTF.draw, U = RTF.util, dist = U.dist, $ = RTF.$;

  var THEMES = [
    { id: 'alcohol', title: 'Реклама алкоголя', text: 'На экране красиво показывают застолье: смех, бокалы, «так отдыхают все». Хочется «просто попробовать».',
      bad: function (life) { life.exposures++; life.focus -= 8; life.risk += 10; return RTF.health.report(RTF.health.applyAlcohol(.5)).slice(0, 3); },
      badText: 'В рамках игры такой «эпизод» повышает риск осложнений и снижает целостность ДНК.' },
    { id: 'tobacco', title: 'Реклама сигарет', text: 'Ведущий уверяет, что «одна сигарета — не страшно», а курящие герои выглядят успешными и спокойными.',
      bad: function (life) { life.risk += 8; life.quality -= 5; life.focus -= 5; S.p.hp = Math.max(1, S.p.hp - 6); S.stamina = Math.min(S.stamina, 60); RTF.health.harm(5); return ['🧠 Здоровье мозга −5: никотин и бездумное «залипание» у экрана снижают внимание.']; },
      badText: 'Курение в игре снижает здоровье и выносливость, а привычка закрепляется.' },
    { id: 'food', title: 'Реклама вредной еды', text: 'Огромные бургеры, сладкие напитки и чипсы показывают крупным планом: «ешь больше — думай меньше».',
      bad: function (life) { life.quality -= 4; life.focus -= 4; life.risk += 3; S.stamina = Math.min(S.stamina, 45); RTF.health.harm(3); return ['🧠 Здоровье мозга −3: сладкое и жирное вместо нормальной еды ухудшает концентрацию.']; },
      badText: 'Переедание вредной еды снижает энергию и концентрацию.' },
    { id: 'feed', title: 'Бесконечная лента', text: 'Короткие ролики сменяют друг друга без паузы: «ещё один — и хватит». Время идёт незаметно, а ты уже не помнишь, зачем включил экран.',
      bad: function (life) { life.focus -= 7; life.risk += 3; S.stamina = Math.min(S.stamina, 55); RTF.health.harm(2); if (RTF.mind) RTF.mind.add(6); return ['🧠 Здоровье мозга −2: рваное внимание, короткие «награды» вместо дела.', '😮‍💨 Напряжение +6: после ленты часто остаётся усталость и тревога «что я упустил».']; },
      badText: 'Бесконечная прокрутка забирает время и внимание: потом сложнее сосредоточиться и уснуть. Помогает «стоп-сигнал»: таймер, пауза, дело в руках.' },
    { id: 'challenge', title: 'Челлендж ради лайков', text: 'Ведущий хвалит тех, кто повторяет опасные трюки ради просмотров: «Смотри, как набрал миллион! Слабо повторить?»',
      bad: function (life) { life.risk += 9; life.focus -= 4; life.karma -= 1; S.p.hp = Math.max(1, S.p.hp - 8); RTF.health.harm(2); if (RTF.mind) RTF.mind.add(4); return ['🧠 Здоровье мозга −2: риск травмы головы выше, чем кажется на видео.', '❤ Здоровье −8: в игре трюк «ради лайков» закончился ушибами.']; },
      badText: 'Ролик показывает только удачные дубли. Травмы настоящие, а одобрение незнакомцев быстро заканчивается.' }
  ];
  var tv = {
    name: 'tv', exposure: 0, speedMul: 1, THEMES: THEMES,
    stateOf: function (o) {
      var key = (S.loc ? S.loc.id : 'x') + ':' + o.id;
      return S.tvState[key] || (S.tvState[key] = { channel: o.channel || 'ads', quieted: false });
    },
    list: function () { return (E.sceneName === 'room' && S.loc) ? RTF.Room.objects().filter(function (o) { return o.kind === 'tv'; }) : []; },
    radius: function (o) { return o.radius || 260; },
    /** Сила влияния телевизора на игрока: 0…1. */
    strength: function (o) {
      var st = tv.stateOf(o); if (st.channel !== 'ads') return 0;
      var d = dist(S.p, o), r = tv.radius(o) * (st.quieted ? .7 : 1);
      return d < r ? 1 - d / r : 0;
    },
    update: function (dt) {
      var list = tv.list(), a = S.life, k = 0;
      if (!list.length) { tv.exposure = Math.max(0, tv.exposure - 12 * dt); tv.speedMul = 1; tv.refresh(false); return; }
      list.forEach(function (o) { k = Math.max(k, tv.strength(o)); });
      if (S.training) k *= 0.9;
      if (k > 0) tv.exposure = Math.min(100, tv.exposure + (2 + 9 * k) * dt * RTF.perk('tv')); else tv.exposure = Math.max(0, tv.exposure - 6 * dt);
      var e = tv.exposure;
      tv.speedMul = e >= 50 ? .85 : 1;
      if (e >= 50 && k > 0) { a.focus = U.clamp(a.focus - .5 * dt, 0, 100); S.stamina = Math.min(S.stamina, 95); }
      RTF.health.tvDrain(dt, k, e);
      var save = RTF.save.data;
      if (e >= 20 && !save.flags.tvIntro) { save.flags.tvIntro = true; RTF.save.persist(); tv.intro(); return; }
      if (e >= 100) { tv.episode(); return; }
      tv.refresh(true);
    },
    refresh: function (inRoom) {
      var box = $('tvmeter'); if (!box) return; var e = tv.exposure, show = inRoom || e > 1; box.hidden = !show; if (!show) return;
      var bar = $('tvbar'); bar.style.width = Math.round(e) + '%'; bar.style.background = e >= 70 ? '#e0674f' : e >= 40 ? '#e8b24a' : '#8af4a5';
      var note = e >= 70 ? 'Опасно: тянет поддаться рекламе — отойди или выключи' : e >= 40 ? 'Падают внимание и выносливость' : e >= 20 ? 'В эфире — вредная реклама: лучше не стоять рядом' : 'В зоне телевизора — вредные программы';
      if ($('tvnote').textContent !== note) $('tvnote').textContent = note;
    },
    intro: function () {
      S.state = 'activity';
      ui.show('Телевизор включён', ['В этом помещении работает телевизор. В эфире идут деструктивные социальные программы: ток-шоу и реклама, которые подают алкоголь, сигареты и вредную еду как норму жизни.',
        'Чем ближе ты стоишь и чем дольше смотришь, тем выше шкала «Влияние ТВ»: падают внимание и выносливость, а затем появляется соблазн. Отойди от экрана, переключи канал или выключи телевизор, если это возможно.',
        '🧠 Пока ты рядом с таким экраном, снижается индикатор «Здоровье мозга»: хуже внимание и самоконтроль.'], [['Понятно', E.resume]]);
    },
    episode: function () {
      var life = S.life, th = THEMES[(life.tvEpisodes || 0) % THEMES.length], list = tv.list(), near = list.filter(function (o) { return tv.strength(o) > 0; }).sort(function (a, b) { return tv.strength(b) - tv.strength(a); })[0];
      life.tvEpisodes = (life.tvEpisodes || 0) + 1; tv.exposure = 45; S.state = 'decision';
      var st = near && tv.stateOf(near), actions = [['Отвернуться и отойти от экрана', function () { life.focus += 2; life.karma += 1; life.support += 1; E.limitLife(); tv.exposure = 15; var nx = near ? near.x : S.p.x; S.p.x = U.clamp(S.p.x + (S.p.x >= nx ? 1 : -1) * 220, 40, S.loc.width ? S.loc.width - 40 : 920); E.resume(); ui.msg('Ты отошёл от экрана. Влияние ТВ снижается.'); }]];
      if (near && near.switchable) actions.push(['Выключить телевизор', function () { st.channel = 'off'; life.karma += 2; life.focus += 1; E.limitLife(); tv.exposure = 10; E.resume(); RTF.health.heal(3); ui.msg('Телевизор выключен. Стало тише и спокойнее: мозг отдыхает.'); }]);
      else actions.push(['Попросить сделать тише', function () { if (st) st.quieted = true; life.karma += 1; tv.exposure = 25; E.resume(); ui.msg('Громкость уменьшили: зона влияния сократилась.'); }]);
      actions.push(['Поддаться рекламе', function () {
        var extra = th.bad(life) || []; E.limitLife(); ui.hud();
        if (life.dna <= 0) { E.triggerOrc(); return; }
        S.state = 'decision'; ui.show('Последствия', [th.badText].concat(extra, ['Показатели условные, не медицинский прогноз.']), [['Продолжить', E.resume]]);
      }]);
      RTF.input.clearAll();
      ui.show(th.title, [th.text, 'Это деструктивная социальная программа: она нормализует вредные привычки. Как поступишь?'], actions);
    },
    /** Меню взаимодействия с телевизором (клавиша F). */
    interact: function (o) {
      var st = tv.stateOf(o); S.state = 'activity'; var life = S.life;
      var explain = 'В эфире — деструктивные социальные программы: реклама алкоголя, сигарет и вредной еды. Рядом с включённым телевизором вредно находиться долго.';
      if (!o.switchable) {
        ui.show(o.label || 'Телевизор', [explain, 'Это общественное место: телевизор тебе не принадлежит, переключить канал нельзя.'],
          [['Попросить сделать тише', function () { st.quieted = true; E.resume(); ui.msg('Громкость уменьшили: зона влияния сократилась.'); }], ['Отойти', E.resume]]); return;
      }
      var set = function (ch, then) { return function () { st.channel = ch; if (then) then(); else E.resume(); }; };
      ui.show('Телевизор · ' + ({ ads: 'развлекательный канал', news: 'новости', edu: 'учебный канал', off: 'выключен' })[st.channel], [explain, 'Что включить?'], [
        ['Вечерние новости', set('news', function () { tv.news(); })],
        ['Учебный канал / фильм', set('edu', function () { E.once('film', function () { life.focus += 2; S.points += 15; }); S.state = 'activity'; ui.show('Кино', 'История о дружбе, выборе и ответственности. Как поступил бы ты?', [['Вернуться в комнату', E.resume]]); })],
        ['Развлекательный канал (реклама)', set('ads')], ['Выключить телевизор', function () { st.channel = 'off'; E.once('tv-off', function () { life.karma += 1; S.points += 10; RTF.health.heal(3); }); E.resume(); ui.msg('Телевизор выключен.'); }], ['Отойти', E.resume]]);
    },
    news: function () {
      var pending = S.news.filter(function (a) { return !a.read; }); pending.forEach(function (a) { a.read = true; }); S.state = 'activity';
      ui.show('Вечерние новости', pending.length ? 'В выпуске сообщили о правонарушениях: ' + pending.map(function (a) { return a.kind === 'assault' ? 'нападение на прохожего' : 'посягательство на чужой автомобиль'; }).join('; ') + '. Возможны ответственность и возмещение ущерба.' : 'Сегодня в выпуске: городские события, образование и безопасность. Новых сообщений о твоих поступках нет.', [['Выключить телевизор', function () { var o = tv.list()[0]; if (o) tv.stateOf(o).channel = 'off'; E.resume(); }], ['Оставить новости', E.resume]]);
    },
    /** Зона влияния на полу (рисуется перед персонажами). */
    drawZone: function (g, o) {
      var st = tv.stateOf(o); if (st.channel !== 'ads') return;
      var r = tv.radius(o) * (st.quieted ? .7 : 1), x = o.x - S.cam, pulse = .06 + .03 * Math.sin(S.t * 3) + tv.exposure / 1000;
      g.save(); g.fillStyle = 'rgba(235,100,70,' + pulse + ')'; g.beginPath(); g.ellipse(x, o.y + 40, r, r / 1.5 * .8, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(240,130,90,.35)'; g.setLineDash([6, 8]); g.lineWidth = 2; g.stroke(); g.restore();
    },
    drawOverlay: function (g) {
      if (tv.exposure < 40 || E.sceneName !== 'room') return;
      var a = (tv.exposure - 40) / 60 * .35; g.save();
      var gr = g.createRadialGradient(RTF.W / 2, RTF.H / 2, 180, RTF.W / 2, RTF.H / 2, 560); gr.addColorStop(0, 'rgba(120,20,10,0)'); gr.addColorStop(1, 'rgba(120,20,10,' + a + ')');
      g.fillStyle = gr; g.fillRect(0, 0, RTF.W, RTF.H); g.restore();
    }
  };
  RTF.registerSystem('tv', tv);
})();

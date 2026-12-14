/* ui.js — оболочка страницы (HUD, холст, кнопки), модальные окна, обновление показателей. */
(function () {
  'use strict';
  var RTF = window.RTF, $ = RTF.$, S = RTF.S;

  var SHELL = [
    '<main>',
    '<header><div><small>YUGATNEO GAME · СОЦИАЛЬНОЕ ПРИКЛЮЧЕНИЕ · v' + RTF.VERSION + '</small><h1>Право на будущее</h1></div>',
    '<div class="topbtns"><a href="#" id="homeLink">Все игры</a> <button id="appearanceBtn">👕 Внешность</button> <button id="healthBtn">🧠 Справка</button> <button id="mapBtn">🗺 Карта мира</button> <button id="full">На весь экран</button></div></header>',
    '<div class="hud">',
    '<div class="stat">Здоровье<b id="health">100</b><div class="bar"><i id="hpbar"></i></div></div>',
    '<div class="stat">ДНК<b id="dna">100</b><div class="bar"><i id="dnabar"></i></div></div>',
    '<div class="stat brainstat">🧠 Здоровье мозга<b id="brain">100</b><div class="bar brainbar"><i id="brainbar"></i><u id="braincap"></u></div><small id="brainNote"></small></div>',
    '<div class="stat">Карма<b id="karmaTop">0</b><small>+1 за каждый выброшенный в урну мусор</small></div>',
    '<div class="stat">Заметность<b id="notice">0%</b><div class="bar"><i id="nbar"></i></div></div>',
    '<div class="stat">Очки развития<b id="score">0</b><small id="age">12 лет</small><small id="mode" style="display:block">Ходьба</small></div></div>',
    '<div class="screen" id="screen"><canvas id="game" width="960" height="400" aria-label="Игровая сцена"></canvas>',
    '<div class="tvmeter" id="tvmeter" hidden><span>📺 Влияние ТВ</span><div class="bar"><i id="tvbar"></i></div><small id="tvnote"></small></div>',
    '<div class="overlay" id="overlay"><div class="modal" id="modal"></div></div></div>',
    '<div id="cleanupHud" class="stat sub"></div><div id="sportHud" class="stat sub"></div>',
    '<div id="near"></div><div id="status" role="status">Выберите свой путь.</div>',
    '<div class="controls"><div class="pad"><span></span><button data-key="ArrowUp" aria-label="Вверх">↑</button><span></span><button data-key="ArrowLeft" aria-label="Влево">←</button><button data-key="ArrowDown" aria-label="Вниз">↓</button><button data-key="ArrowRight" aria-label="Вправо">→</button></div>',
    '<div class="actions"><button data-key="Shift">Бег</button><button data-key="c">Стелс</button><button data-key="j">Удар</button><button data-key="k">Блок</button><button data-key="jump">Прыжок</button><button id="interact">Войти / действие</button><button id="help">Диалог / помощь</button><button id="phone">Телефон</button><button id="pause">Пауза</button></div></div>',
    '<section class="panel" id="lifePanel"><b>Жизненная траектория</b><div class="hud">',
    '<div class="stat">Внимание<b id="focus">85</b></div><div class="stat">Образование<b id="edu">20</b></div><div class="stat">Поддержка<b id="support">35</b></div><div class="stat">Риск осложнений<b id="risk">0</b></div><div class="stat">Эпизоды употребления<b id="exposures">0</b></div><div class="stat">Целостность ДНК<b id="dnaText">100</b></div><div class="stat">Сложности с конфликтами<b id="conflicts">0</b></div><div class="stat">Деньги (усл. ед.)<b id="money">0</b></div><div class="stat">Влияние ТВ (эпизодов)<b id="tvEp">0</b></div></div>',
    '<p id="career"></p><p id="careerPlan"></p><div class="hud"><div class="stat">Репутация в городе<b id="rep">65</b></div><div class="stat">Статус в группе<b id="rank">0</b></div><div class="stat">Качество жизни<b id="quality">85</b></div><div class="stat">Карма (игровая)<b id="karma">0</b></div><div class="stat">Правонарушения<b id="offences">0</b></div><div class="stat">Социальная ветка<b id="affiliation">Независимый</b></div></div><p id="gangNote"></p>',
    '<small>Игровая модель, не медицинские измерения. Решения закрепляются при завершении новой главы; повтор уже завершённой главы не меняет историю.</small></section>',
    '<section class="panel" id="campaignPanel"><b>Кампания</b><div id="levels" class="levels"></div><p id="objective"></p><p id="missionProgress" aria-live="polite"></p><button id="restart">Начать уровень заново</button> <button id="reset">Сбросить кампанию</button></section>',
    '<details class="panel" id="settings"><summary>Настройки управления на ПК</summary><p>Нажмите кнопку нужного действия, затем новую клавишу. Повторяющиеся назначения не допускаются. Сохраняется на этом устройстве.</p><div id="keygrid" class="keygrid"></div><button id="keyreset">Восстановить стандартные клавиши</button><p id="keymsg" role="status"></p></details>',
    '<details class="panel"><summary>Управление и правила</summary>',
    '<p>Стрелки или WASD — движение. Shift — бег, C — стелс, Q — аркадный удар, E — блок, пробел — прыжок, R — диалог / помощь, F — взаимодействие, T — телефон, Esc — пауза. Все назначения можно изменить в настройках. На телефоне удерживайте экранные кнопки.</p>',
    '<p>Дойдите до зелёной двери справа. Промежуточные здания необязательны: подойдите к двери и нажмите «Войти / действие». Внутри можно ходить и взаимодействовать с предметами; у выхода нажмите ту же кнопку. Бутылки и окурки можно добровольно собрать (F) и выбросить в урну. В реальной жизни не подбирайте окурки или стекло голыми руками.</p>',
    '<p><b>Спорт.</b> У турника и коврика нажимайте «Прыжок» один раз на каждое повторение и дожидайтесь конца движения. Награды условные: реальная тренировка не лечит травмы мгновенно.</p>',
    '<p><b>Телевизоры.</b> В некоторых помещениях включён телевизор. В эфире идут деструктивные социальные программы: они продвигают алкоголь, сигареты и вредную еду. Чем ближе вы стоите и чем дольше смотрите, тем сильнее шкала «Влияние ТВ». Отойдите, смените канал или выключите телевизор (дома это можно, в общественных местах — нельзя).</p>',
    '<p><b>Внешность.</b> Кнопка «Внешность» открывает гардероб: одежда, обувь, причёска, аксессуары. Гардероб есть и дома (шкаф).</p>',
    '<p><b>Путешествия.</b> На вокзале (с 10-й главы) можно купить билет, поехать в Москву, оттуда — в аэропорт и далее во Вьетнам. Цены и маршруты условные.</p>',
    '<p>Это вымышленная игра, а не инструкция по поведению на улице. В реальности при угрозе уходите в безопасное место и обращайтесь к взрослым или экстренным службам.</p></details>',
    '<details class="panel" id="modulesPanel"><summary>Модули и локации (для разработчиков)</summary><div id="modules"></div></details>',
    '<details class="panel"><summary>Научная справка и исторический контекст</summary>',
    '<p>Алкоголь может нарушать развитие мозга; при тяжёлом и повторном употреблении связан с изменениями структуры и функций мозга. Злоупотребление алкоголем может нарушать эндокринную и репродуктивную функцию, а метаболит ацетальдегид способен повреждать ДНК. В игре эти сложные процессы сведены к условному индикатору «ДНК» и не являются медицинским прогнозом.</p>',
    '<p>Реклама и «социальные программы», нормализующие алкоголь, табак и вредную еду, — одна из причин, по которой ВОЗ рекомендует ограничивать такой маркетинг, особенно в отношении детей и подростков. В игре это отражено условной шкалой «Влияние ТВ».</p>',
    '<p><a href="https://www.niaaa.nih.gov/publications/alcohol-and-adolescent-brain">NIAAA: алкоголь и мозг подростка</a> · <a href="https://www.who.int/news-room/fact-sheets/detail/alcohol">ВОЗ: алкоголь</a> · <a href="https://www.asrm.org/practice-guidance/practice-committee-documents/tobacco-or-marijuana-use/">ASRM: табак и фертильность</a> · <a href="https://www.kommersant.ru/doc/2298407">Исторический контекст Ульяновска</a>.</p>',
    '<p>Использованы реальные топонимы, но события, персонажи и маршруты вымышлены. <a href="https://base.garant.ru/74969650/53f89421bbdaf741eb2d1ecc4ddb4c33/">Реестр улиц</a> · <a href="https://www.rupor73.ru/kriminal/1881-ulyanovsk-kriminalnyj-opg-lidery-territorialnoe-delenie">Историческая публикация</a>. Неблагоприятная траектория возможна, но не предопределена: разовый эпизод не равен доказанному необратимому повреждению коры, профессия не определяет достоинство человека.</p></details>',
    '</main>'
  ].join('');

  var cache = {};
  function setText(id, v) { v = String(v); if (cache[id] !== v) { cache[id] = v; var el = $(id); if (el) el.textContent = v; } }
  function setWidth(id, v) { var k = id + ':w', s = v + '%'; if (cache[k] !== s) { cache[k] = s; var el = $(id); if (el) el.style.width = s; } }

  var ui = RTF.ui = {
    mount: function (mode) {
      $('app').innerHTML = SHELL;
      document.body.classList.toggle('location-mode', mode === 'location');
      var home = $('homeLink'); home.href = RTF.url('../games/'); // каталог игр рядом с папкой игры
      if (mode === 'location') { $('campaignPanel').hidden = true; }
      var cv = $('game'); RTF.draw.g = cv.getContext('2d'); RTF.draw.g.imageSmoothingEnabled = false;
    },
    msg: function (s) { setText('status', s); },
    show: function (title, body, actions, opts) {
      if (S.state === 'playing') S.state = 'paused';
      RTF.input.clearAll(); $('overlay').hidden = false;
      var box = $('modal'); box.replaceChildren(); box.className = 'modal' + (opts && opts.wide ? ' wide' : '');
      if (!(opts && opts.noRemember)) ui.last = [title, body, actions, opts];
      var h = document.createElement('h2'); h.textContent = title; box.append(h);
      (Array.isArray(body) ? body : [body]).forEach(function (t) { if (t === null || t === undefined || t === '') return; var p = document.createElement('p'); if (t instanceof Node) p.append(t); else p.textContent = t; box.append(p); });
      if (opts && opts.node) box.append(opts.node);
      var acts = document.createElement('div'); acts.className = 'macts'; box.append(acts);   // панель кнопок закреплена внизу окна
      (actions || []).forEach(function (a, i) {
        var b = document.createElement('button'); b.textContent = a[0]; if (i === 0 && !(opts && opts.noPrimary)) b.className = 'primary';
        if (a[2]) b.disabled = true; b.onclick = a[1]; acts.append(b);
      });
      try {   // на узких экранах окно может оказаться за пределами видимой части страницы — подводим его в поле зрения
        var rr = box.getBoundingClientRect();
        if (rr.top < 0 || rr.bottom > window.innerHeight) box.scrollIntoView({ block: rr.height < window.innerHeight ? 'center' : 'start' });
      } catch (e) {}
      var first = box.querySelector('button:not(:disabled)'); if (first && !(opts && opts.noFocus)) { try { first.focus({ preventScroll: true }); } catch (e) {} }
    },
    hide: function () { $('overlay').hidden = true; },
    hud: function () {
      var life = S.life, p = S.p; if (!life || !p) return;
      var A = RTF.actions || {}, lv = S.level;
      setText('dna', Math.round(life.dna)); setText('dnaText', Math.round(life.dna)); setWidth('dnabar', life.dna);
      setText('rep', Math.round(life.reputation)); setText('rank', Math.round(life.rank)); setText('quality', Math.round(life.quality)); setText('karma', Math.round(life.karma));
      setText('offences', life.offences); setText('affiliation', life.member ? 'В группировке' : 'Независимый');
      setText('gangNote', life.member ? 'Принадлежность не гарантирует безопасность. Выход через телефон.' : 'Сохраняй самостоятельность или выбери другую социальную траекторию.');
      [['focus', 'focus'], ['edu', 'education'], ['support', 'support'], ['risk', 'risk'], ['exposures', 'exposures'], ['conflicts', 'conflicts']].forEach(function (a) { setText(a[0], Math.round(life[a[1]])); });
      setText('money', Math.round(life.earned || 0)); setText('tvEp', life.tvEpisodes || 0);
      var C = RTF.careers;
      setText('career', S.n >= 9 && C ? 'Профессиональные возможности: ' + C.profession() : '');
      setText('careerPlan', (C ? C.summary() : '') + ' · Работа: ' + (life.job || 'не выбрана') + ' · Заработано: ' + (life.earned || 0) + ' усл. ед.');
      setText('health', Math.ceil(p.hp)); setWidth('hpbar', p.hp);
      setText('notice', Math.round(S.notice) + '%'); setWidth('nbar', S.notice); setText('score', S.points);
      setText('age', lv ? lv.age + ' лет' : '');
      setText('mode', (S.conflict ? 'Самооборона' : p.pose === 'jump' ? 'Прыжок' : p.pose === 'run' ? 'Бег' : p.pose === 'stealth' ? 'Стелс' : p.pose === 'guard' ? 'Блок' : 'Ходьба') + ' · энергия ' + Math.round(S.stamina) + '%');
      RTF.events.emit('hud');
    },
    renderLevels: function () {
      var el = $('levels'); if (!el) return; el.replaceChildren();
      var save = RTF.save.data;
      RTF.registry.levels.forEach(function (l, i) {
        var b = document.createElement('button'); b.textContent = i + 1; b.title = l.title; b.disabled = i > save.unlocked;
        b.className = (i === S.n ? 'current ' : '') + (save.results[i] ? 'done' : ''); b.onclick = function () { RTF.engine.loadLevel(i); }; el.append(b);
      });
    },
    renderModules: function () {
      var box = $('modules'); if (!box) return; box.replaceChildren();
      var reg = RTF.registry, h = document.createElement('p');
      h.textContent = 'Загружено пакетов: ' + Object.keys(reg.packs).length + ' · глав: ' + reg.levels.length + ' · локаций: ' + Object.keys(reg.locations).length + ' · типов миссий: ' + Object.keys(reg.missions).length + '. Описание архитектуры — docs/ARCHITECTURE.md.';
      box.append(h);
      var ul = document.createElement('ul');
      Object.keys(reg.locations).forEach(function (id) {
        var l = reg.locations[id], li = document.createElement('li');
        li.append(document.createTextNode((l.title || id) + ' · ' + (l.entry === 'page' ? 'отдельная страница ' : 'внутри игры ')));
        if (l.entry === 'page') { var a = document.createElement('a'); a.href = RTF.url(l.page); a.textContent = l.page; li.append(a); }
        ul.append(li);
      });
      box.append(ul);
    }
  };
  RTF.msg = ui.msg; RTF.show = ui.show;
})();

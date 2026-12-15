/* =========================================================
   ПЛАНИРОВЩИК ДЕЛ И КАЛЕНДАРЬ
   День · 3 дня · неделя, шаблоны дня, таймеры действий и сна
   window.Planner
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);
  const KEY = 'tama_planner_v1';

  /* ---------- СПРАВОЧНИК ДЕЛ ---------- */
  const KINDS = {
    sleep:   { name: 'Сон',        icon: '🌙', at: 'care' },
    nap:     { name: 'Дневной сон', icon: '💤', at: 'care' },
    breakfast:{ name: 'Завтрак',   icon: '🍽', at: 'feed' },
    lunch:   { name: 'Обед',       icon: '🥗', at: 'feed' },
    dinner:  { name: 'Ужин',       icon: '🍲', at: 'feed' },
    cook:    { name: 'Готовка',    icon: '🍳', at: 'cook' },
    wash:    { name: 'Купание',    icon: '🫧', at: 'clean' },
    clean:   { name: 'Уборка',     icon: '🧹', at: 'cleanup' },
    fitness: { name: 'Зарядка',    icon: '💪', at: 'fitness' },
    yoga:    { name: 'Йога',       icon: '🧘', at: 'yoga' },
    meditate:{ name: 'Медитация',  icon: '🧘', at: 'meditate' },
    school:  { name: 'Школа',      icon: '🎒', at: 'school' },
    internet:{ name: 'Интернет',   icon: '🌐', at: 'internet' },
    play:    { name: 'Играть',     icon: '🎮', at: 'play' },
    walk:    { name: 'Прогулка',   icon: '🌳', at: 'walk' },
    friend:  { name: 'Друг',       icon: '👋', at: 'meet' },
    work:    { name: 'Работа',     icon: '💼', at: 'work' },
    net:     { name: 'Онлайн-проект', icon: '💻', at: 'netjob' },
    family:  { name: 'Семья',      icon: '💍', at: 'family' },
    free:    { name: 'Свободное',  icon: '🎈', at: 'play' },
  };

  // шаблон дня (как в Sims: слоты по времени)
  const TEMPLATE = [
    { h: 8,  kind: 'breakfast' },
    { h: 9,  kind: 'fitness' },
    { h: 10, kind: 'school' },
    { h: 12, kind: 'lunch' },
    { h: 13, kind: 'internet' },
    { h: 15, kind: 'walk' },
    { h: 16, kind: 'clean' },
    { h: 17, kind: 'play' },
    { h: 18, kind: 'dinner' },
    { h: 19, kind: 'family' },
    { h: 20, kind: 'meditate' },
    { h: 21, kind: 'wash' },
    { h: 22, kind: 'sleep' },
  ];

  /* ---------- ХРАНИЛИЩЕ ---------- */
  // план: { 'YYYY-M-D': { часы: 24 записи [{kind, done}] } }
  const state = { plan: {}, view: 'day', tab: 'cal', offset: 0, timer: null, timers: [] };

  function todayKey(d = new Date()) {
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dayDate(offset = 0) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
  }

  function ensureDay(offset = 0, fill) {
    const key = todayKey(dayDate(offset));
    if (!state.plan[key]) {
      state.plan[key] = { items: {}, filled: false };
      if (fill) applyTemplateOffset(offset);
    }
    return state.plan[key];
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      state.plan = raw.plan || {};
    } catch (e) { state.plan = {}; }
  }

  function savePlanner() {
    try { localStorage.setItem(KEY, JSON.stringify({ plan: state.plan })); } catch (e) {}
  }

  function applyTemplateOffset(offset) {
    const day = ensureDay(offset);
    let prev = '';
    TEMPLATE.forEach(t => {
      let kind = adaptKind(t.kind);
      if (!kind) return;
      // не дублируем одно и то же дело подряд
      if (kind === prev) kind = 'free';
      if (kind === 'free' && prev === 'free') return;
      day.items[t.h] = { kind, done: false };
      prev = kind;
    });
    day.filled = true;
    savePlanner();
  }

  // адаптация шаблона под период развития
  function adaptKind(kind) {
    const pet = H().getPet();
    const per = window.Growth ? Growth.periodOf(pet).id : 'early';
    if ((kind === 'school' || kind === 'internet') && ['infancy', 'early'].includes(per)) return 'play';
    if (kind === 'work' && !['youth', 'adult', 'maturity'].includes(per)) return 'walk';
    if (kind === 'family' && !['adult', 'maturity', 'youth'].includes(per)) return 'play';
    if (kind === 'yoga' && !(pet.yogaUnlocked)) return 'fitness';
    return kind;
  }

  /* ---------- СОСТОЯНИЕ ПЛАНА ---------- */
  function itemsFor(offset) {
    const day = ensureDay(offset);
    return Object.entries(day.items)
      .map(([h, v]) => ({ hour: +h, ...v }))
      .sort((a, b) => a.hour - b.hour);
  }

  function setItem(offset, hour, kind) {
    const day = ensureDay(offset);
    if (!kind) delete day.items[hour];
    else day.items[hour] = { kind, done: false };
    savePlanner();
    render();
  }

  function toggleDone(offset, hour) {
    const day = ensureDay(offset);
    if (day.items[hour]) {
      day.items[hour].done = !day.items[hour].done;
      savePlanner();
      render();
    }
  }

  function completion(offset) {
    const items = itemsFor(offset);
    if (!items.length) return { total: 0, done: 0, pct: 0 };
    const done = items.filter(i => i.done).length;
    return { total: items.length, done, pct: Math.round(done / items.length * 100) };
  }

  function weekStats() {
    let total = 0, done = 0;
    for (let i = 0; i < 7; i++) {
      const c = completion(i);
      total += c.total; done += c.done;
    }
    return { total, done, pct: total ? Math.round(done / total * 100) : 0 };
  }

  // отметка выполненного дела (вызывается из действий игры)
  function note(actionId, opt = {}) {
    let hit = false;
    for (let off = 0; off <= 6; off++) {
      const day = ensureDay(off);
      Object.entries(day.items).forEach(([h, v]) => {
        const k = KINDS[v.kind];
        if (!k || v.done) return;
        if (k.at === actionId) {
          // отмечаем, только если время пришло (в пределах 3 часов)
          const now = new Date().getHours() + new Date().getMinutes() / 60;
          const diff = Math.abs(now - (+h));
          if (off === 0 && diff <= 3) { v.done = true; hit = true; }
        }
      });
    }
    if (hit) {
      savePlanner();
      if (!opt.silent) H().toast('Дело из плана выполнено ✅');
      if (window.Growth) Growth.addHabit(H().getPet(), 'discipline', 4);
      if (window.Journal) { const jj = Journal.ensure(H().getPet()); jj.marks.planCount = (jj.marks.planCount || 0) + 1; Journal.add('Дело из плана выполнено', { icon: '✅' }); }
      if (window.Praise) Praise.fire('plan');
      H().addXp(3);
      H().addCoins(1);
    }
    return hit;
  }

  /* ---------- ТАЙМЕРЫ ---------- */
  const TIMER_PRESETS = [
    { id: 'sleep',  name: 'Сон',        icon: '🌙', mins: 20, onEnd: 'sleep' },
    { id: 'clean',  name: 'Уборка',     icon: '🧹', mins: 5,  onEnd: 'clean' },
    { id: 'study',  name: 'Учёба',      icon: '📚', mins: 15, onEnd: 'skill' },
    { id: 'play',   name: 'Игры',       icon: '🎮', mins: 10, onEnd: 'play' },
    { id: 'work',   name: 'Работа',     icon: '💼', mins: 15, onEnd: 'work' },
  ];

  function openTimer(presetId, mins) {
    stopTimer(true);
    const preset = TIMER_PRESETS.find(p => p.id === presetId) || TIMER_PRESETS[0];
    const total = (mins || preset.mins) * 60;
    state.timer = { id: preset.id, name: preset.name, icon: preset.icon, onEnd: preset.onEnd,
      total, left: total, started: Date.now(), paused: false };
    renderTimer();
    H().toast(`${preset.icon} ${preset.name}: ${Math.round(total / 60)} мин`);
    H().beep(680, .06);
    runTimer();
  }

  function runTimer() {
    stopTimer(false);
    state.timers.push(setInterval(() => {
      const t = state.timer;
      if (!t || t.paused) return;
      t.left = Math.max(0, t.total - Math.floor((Date.now() - t.started) / 1000));
      renderTimer();
      if (t.left <= 0) { finishTimer(); }
    }, 500));
  }

  function stopTimer(clear) {
    state.timers.forEach(clearInterval);
    state.timers = [];
    if (clear) { state.timer = null; renderTimer(); }
  }

  function finishTimer() {
    const t = state.timer;
    stopTimer(false);
    if (!t) return;
    state.timer = null;
    renderTimer();
    H().melody([880, 1046, 1318]);
    const pet = H().getPet();
    if (t.onEnd === 'sleep') {
      // мягкий сон по таймеру
      if (window.SleepRitual) { H().toast('Время сна 🌙'); }
      else H().toast('Пора спать 🌙');
      H().logSay(`Таймер сна закончился — пора в кроватку.`);
      if (window.Planner) Planner.addSlotToday('sleep');
    }
    if (t.onEnd === 'clean') {
      note('cleanup');
      H().toast('Уборка по таймеру — вперёд 🧹');
      if (window.House) House.open();
    }
    if (t.onEnd === 'play') {
      note('play');
      H().addStat('mood', 3);
      H().toast('Игровое время вышло — отдохни глазами 👀');
    }
    if (t.onEnd === 'work') {
      note('work');
      if (window.NetJob) NetJob.open();
    }
    if (t.onEnd === 'skill') {
      H().addXp(6);
      H().toast('Учебное время вышло — сделано 💡');
    }
    H().logSay(`Таймер «${t.name}» завершён.`);
    H().save(true);
  }

  function skipTimer() {
    stopTimer(true);
    H().toast('Таймер отменён');
  }

  function renderTimer() {
    const host = el('timerBar');
    if (!host) return;
    const t = state.timer;
    if (!t) { host.classList.remove('on'); host.innerHTML = ''; return; }
    host.classList.add('on');
    const pct = Math.round((1 - t.left / t.total) * 100);
    const mm = String(Math.floor(t.left / 60)).padStart(2, '0');
    const ss = String(t.left % 60).padStart(2, '0');
    host.innerHTML = `
      <div class="tb-inner">
        <span class="tb-ic">${t.icon}</span>
        <div class="tb-meta">
          <div class="tb-name">${t.name} <b>${mm}:${ss}</b></div>
          <div class="tb-bar"><b style="width:${pct}%"></b></div>
        </div>
        <button class="tb-btn" id="tbPause">${t.paused ? '▶' : '⏸'}</button>
        <button class="tb-btn" id="tbStop">✕</button>
      </div>`;
    el('tbPause').onclick = () => {
      if (!t.paused) { t.paused = true; t.pauseAt = Date.now(); }
      else { t.started += Date.now() - t.pauseAt; t.paused = false; }
      renderTimer();
    };
    el('tbStop').onclick = skipTimer;
  }

  /* ---------- РЕНДЕР ЭКРАНА ---------- */
  function seed(days = 3) {
    // пустые ближайшие дни заполняем шаблоном
    for (let i = 0; i < days; i++) {
      const day = ensureDay(i);
      if (!day.filled && !Object.keys(day.items).length) applyTemplateOffset(i);
    }
  }

  function open() {
    // ящики взаимно исключают друг друга
    if (window.Panel && Panel.state && Panel.state.open) Panel.close();
    el('plannerOverlay').classList.add('on');
    const bd = el('pdBackdrop'); if (bd) bd.classList.add('on');
    const e = el('edgeRight'); if (e) e.classList.add('on');
    document.body.classList.add('planner-docked'); // док-режим на широких экранах (CSS)
    render();
  }

  function close() {
    el('plannerOverlay').classList.remove('on');
    const bd = el('pdBackdrop'); if (bd) bd.classList.remove('on');
    const e = el('edgeRight'); if (e) e.classList.remove('on');
    document.body.classList.remove('planner-docked');
  }

  function render() {
    const body = el('plannerBody');
    if (!body) return;
    const pet = H().getPet();

    let inner = tabsBar();
    if (state.tab === 'cal') {
      if (state.view === 'day') inner += renderDayView();
      else if (state.view === '3') inner += render3View();
      else if (state.view === 'grid') {
        // Google-сетка (Этап 7): модуль calendar-grid.js
        inner += window.CalendarGrid ? CalendarGrid.renderBody() : '<div class="muted">Модуль сетки не загружен</div>';
      } else inner += renderWeekView();
    } else if (state.tab === 'tasks') inner += renderTasksTab();
    else if (state.tab === 'notes') inner += renderNotesTab();
    else inner += renderStatsTab();
    body.innerHTML = inner;

    if (state.tab === 'cal' && state.view === 'grid' && window.CalendarGrid) CalendarGrid.bindBody();
    bindView();
  }

  /* ---------- вкладки панели (Этап 3) ---------- */
  function tabsBar() {
    const t = (id, ic, nm) =>
      `<button class="ptab${state.tab === id ? ' on' : ''}" data-ptab="${id}">${ic} ${nm}</button>`;
    // на вкладке «Календарь» закрытие живёт в шапке вида — без дубля id
    const close = state.tab === 'cal' ? '' : '<button class="fit-close" id="plannerX">✕</button>';
    return `<div class="ptabs">
      ${t('cal', '📅', 'Календарь')}${t('tasks', '✅', 'Задачи')}${t('notes', '📝', 'Заметки')}${t('stats', '📊', 'Статистика')}
      <button class="pmini padd" id="pAdd" title="Новое событие">＋</button>${close}
    </div>`;
  }

  const STATUS_LABEL = {
    planned: 'запланирована', waiting: 'ожидает', doing: 'выполняется', done: 'готова',
    missed: 'пропущена', postponed: 'перенесена', cancelled: 'отменена',
    conflict: 'ждёт решения', unconfirmed: 'не подтверждена',
  };
  function fmtHM(m) {
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function taskRow(e, todayK) {
    return `<div class="ptask-row st-${e.status}">
      <span class="pt-ic">${e.icon}</span>
      <div class="pt-meta">
        <b>${esc(e.title)}</b>
        <div class="muted small">${e.date === todayK ? 'сегодня' : e.date} · ${fmtHM(e.startMin)}–${fmtHM(e.endMin)} · ${STATUS_LABEL[e.status] || e.status}</div>
      </div>
      <div class="pt-btns">
        ${e.status !== 'done'
          ? `<button class="pmini ok" data-task-done="${e.id}" title="Выполнено">✓</button>`
          : `<button class="pmini" data-task-undo="${e.id}" title="Вернуть">↺</button>`}
        <button class="pmini" data-task-edit="${e.id}" title="Изменить">✎</button>
        <button class="pmini del" data-task-cancel="${e.id}" title="Отменить">✕</button>
      </div>
    </div>`;
  }

  function renderTasksTab() {
    const g = window.CalendarGrid;
    const todayK = todayKey();
    const list = g ? g.state.events.filter(e => (e.type || 'event') !== 'note' && e.status !== 'cancelled') : [];
    const overdue = list.filter(e => e.date < todayK && e.status !== 'done');
    const today = list.filter(e => e.date === todayK);
    const soon = list.filter(e => e.date > todayK)
      .sort((a, b) => (a.date + a.startMin) < (b.date + b.startMin) ? -1 : 1).slice(0, 12);
    const sec = (title, arr) => arr.length
      ? `<div class="ptask-sec">${title}</div>${arr.map(e => taskRow(e, todayK)).join('')}`
      : '';
    return `${head('Задачи', 'просроченные · сегодня · ближайшие')}
      <div class="ptask-list">
        ${sec('⏰ Просроченные', overdue)}
        ${sec('☀️ Сегодня', today)}
        ${sec('📅 Ближайшие', soon)}
        ${(!overdue.length && !today.length && !soon.length)
          ? '<div class="muted small">Задач пока нет. Нажмите «＋» и назначьте дело питомцу.</div>' : ''}
      </div>
      <div class="muted small">✓ — отметить выполненной, ✎ — изменить, ✕ — отменить (задача остаётся в истории).</div>`;
  }

  function renderNotesTab() {
    const g = window.CalendarGrid;
    const notes = g ? g.state.events.filter(e => (e.type || '') === 'note') : [];
    return `${head('Заметки', 'без привязки ко времени')}
      <div class="pnote-add">
        <input class="tool-in" id="pnTitle" maxlength="60" placeholder="Новая заметка…">
        <button class="btn primary" id="pnAdd">Добавить</button>
      </div>
      ${notes.length
        ? notes.map(n => `<div class="pnote-row"><span>📝</span><div class="grow">${esc(n.title)}</div>
            <button class="pmini del" data-note-del="${n.id}" title="Удалить">✕</button></div>`).join('')
        : '<div class="muted small">Заметок пока нет — они помогают не забывать мелочи.</div>'}`;
  }

  function renderStatsTab() {
    const c = completion(0);
    const ws = weekStats();
    const an = (window.PlannerExt && PlannerExt.analysis) ? PlannerExt.analysis() : null;
    return `${head('Статистика', 'план и факт')}
      <div class="pstats">
        <div class="ps-row"><span>Сегодня</span><b>${c.done}/${c.total} (${c.pct}%)</b></div>
        <div class="pbar"><b style="width:${c.pct}%"></b></div>
        <div class="ps-row"><span>Неделя</span><b>${ws.done}/${ws.total} (${ws.pct}%)</b></div>
        <div class="pbar"><b style="width:${ws.pct}%"></b></div>
        ${an ? `<div class="ps-row"><span>Серия дней ≥60%</span><b>${an.streak}</b></div>
        <div class="ps-row"><span>Лучший день</span><b>${an.best}</b></div>` : ''}
      </div>
      <div class="muted small">Детальная аналитика план/факт по категориям — на Этапе 8. 📊 в шапке открывает анализ недели.</div>`;
  }

  function head(title, sub) {
    return `<div class="cook-head">🗓 ${title} <span class="muted small">${sub}</span>
      <button class="fit-close" id="plannerTpls" title="Шаблоны дня">🧩</button>
      <button class="fit-close" id="plannerStats" title="Анализ выполнения">📊</button>
      <button class="fit-close" id="plannerMonth" title="Календарь на месяц">📅</button>
      <button class="fit-close" id="plannerX">✕</button></div>`;
  }

  function viewsBar() {
    const b = (id, label) => `<button class="pview${state.view === id ? ' on' : ''}" data-view="${id}">${label}</button>`;
    return `<div class="pviews">${b('day', 'День')}${b('3', '3 дня')}${b('week', 'Неделя')}${b('grid', '📅 Сетка')}</div>`;
  }

  function renderDayView() {
    const off = state.offset;
    const d = dayDate(off);
    const items = itemsFor(off);
    const c = completion(off);
    const dayNames = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const label = off === 0 ? 'сегодня' : off === 1 ? 'завтра' : off === -1 ? 'вчера'
      : d.getDate() + '.' + (d.getMonth() + 1);

    const kinds = Object.entries(KINDS);
    const slots = [];
    const nowH = state.offset === 0 ? new Date().getHours() : -1;
    for (let h = 7; h <= 23; h++) {
      const it = items.find(i => i.hour === h);
      const k = it ? KINDS[it.kind] : null;
      slots.push(`<div class="pslot${it ? ' filled' : ''}${it && it.done ? ' done' : ''}${h === nowH ? ' now' : ''}">
        <span class="pslot-h">${String(h).padStart(2, '0')}:00</span>
        <span class="pslot-k">${k ? k.icon + ' ' + k.name : '<span class="muted small">свободно</span>'}</span>
        <div class="pslot-btns">
          <button class="pmini" data-set="${h}">${k ? '✎' : '+'}</button>
          ${it ? `<button class="pmini ok" data-done="${h}">${it.done ? '↺' : '✓'}</button>` : ''}
          ${it ? `<button class="pmini del" data-del="${h}">✕</button>` : ''}
        </div>
      </div>`);
    }

    return `${head('Планировщик', `${dayNames[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1} · ${label}`)}
      ${viewsBar()}
      <div class="pnav">
        <button class="pmini" id="pPrev">←</button>
        <button class="pmini" id="pToday">сегодня</button>
        <button class="pmini" id="pNext">→</button>
        <span class="pct">выполнено ${c.done}/${c.total} (${c.pct}%)</span>
      </div>
      <div class="pbar"><b style="width:${c.pct}%"></b></div>
      <div class="pslots">${slots.join('')}</div>
      ${items.length ? '' : '<div class="muted small center">День пуст — как в календаре. Нажмите «＋» на свободном часе, чтобы добавить своё дело, или «Автошаблон дня».</div>'}
      <div class="cook-actions">
        <button class="btn primary" id="pTemplate">Автошаблон дня</button>
        <button class="btn" id="pTimer">⏱ Таймер</button>
      </div>
      <div class="ptimer-presets">
        ${TIMER_PRESETS.map(p => `<button class="pill-s" data-timer="${p.id}">${p.icon} ${p.name} ${p.mins}м</button>`).join('')}
      </div>
      <div class="muted small">Дела отмечаются сами, когда питомец их выполняет +ожно собрать день заранее.</div>`;
  }

  function render3View() {
    const rows = [0, 1, 2].map(i => {
      const off = state.offset + i;
      const d = dayDate(off);
      const items = itemsFor(off);
      const c = completion(off);
      const list = items.length
        ? items.map(it => `<span class="chip-d${it.done ? ' done' : ''}" data-jump="${off}:${it.hour}">
            ${KINDS[it.kind].icon}<b>${String(it.hour).padStart(2, '0')}</b></span>`).join('')
        : '<span class="muted small">не спланировано</span>';
      const label = off === 0 ? 'сегодня' : off === 1 ? 'завтра' : off === -1 ? 'вчера'
        : d.getDate() + '.' + (d.getMonth() + 1);
      return `<div class="p3row">
        <div class="p3head">
          <span>${label}</span>
          <span class="muted small">${d.getDate()}.${d.getMonth() + 1} · ${c.done}/${c.total}</span>
        </div>
        <div class="p3list">${list}</div>
        <div class="pbar"><b style="width:${c.pct}%"></b></div>
      </div>`;
    });
    return `${head('Три дня', 'обзор')}${viewsBar()}
      <div class="pnav">
        <button class="pmini" id="pPrev">←</button>
        <button class="pmini" id="pToday">сегодня</button>
        <button class="pmini" id="pNext">→</button>
      </div>
      <div class="p3wrap">${rows.join('')}</div>`;
  }

  function renderWeekView() {
    const days = [];
    let wTotal = 0, wDone = 0;
    for (let i = 0; i < 7; i++) {
      const off = state.offset + i;
      const d = dayDate(off);
      const c = completion(off);
      wTotal += c.total; wDone += c.done;
      const names = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
      days.push(`<div class="pweek-day${off === 0 ? ' today' : ''}" data-jump="${off}:0">
        <div class="pwd-nm">${names[d.getDay()]}</div>
        <div class="pwd-num">${d.getDate()}</div>
        <div class="pwd-bar"><b style="height:${Math.max(6, c.pct)}%"></b></div>
        <div class="pwd-pct">${c.total ? c.pct + '%' : '—'}</div>
      </div>`);
    }
    const ws = { total: wTotal, done: wDone, pct: wTotal ? Math.round(wDone / wTotal * 100) : 0 };
    return `${head('Неделя', `выполнено ${ws.done}/${ws.total}`)}${viewsBar()}
      <div class="pnav">
        <button class="pmini" id="pPrev">←</button>
        <button class="pmini" id="pToday">сегодня</button>
        <button class="pmini" id="pNext">→</button>
      </div>
      <div class="pweek">${days.join('')}</div>
      <div class="pbar"><b style="width:${ws.pct}%"></b></div>
      <div class="muted small">${ws.pct >= 70 ? 'Отличная неделя — дисциплина растёт 📈'
        : ws.pct >= 40 ? 'Неплохо, но есть куда расти 🙂'
        : 'Пока план выполняется редко — попробуй автошаблон дня 🗓'}</div>`;
  }

  function bindView() {
    const body = el('plannerBody');
    const x = el('plannerX');
    if (x) x.onclick = close;
    const mo = el('plannerMonth');
    if (mo) mo.onclick = () => { close(); if (window.Panel) Panel.openCalendar(); };
    const tp = el('plannerTpls');
    if (tp) tp.onclick = () => { if (window.PlannerExt) PlannerExt.openTemplates(); };
    const st = el('plannerStats');
    if (st) st.onclick = () => { if (window.PlannerExt) PlannerExt.openAnalysis(); };
    const as = el('plannerAssist');
    if (as) as.onclick = () => { if (window.PlannerExt) PlannerExt.openAssistant(); };
    const ns = el('plannerSet');
    if (ns) ns.onclick = () => { if (window.PlannerExt) PlannerExt.openNotifSettings(); };
    const stp = el('cgSaveTpl');
    if (stp) stp.onclick = () => {
      const name = prompt('Название шаблона', 'Мой шаблон');
      if (name === null) return;
      const g = window.CalendarGrid;
      const ok = !!(g && window.PlannerExt && PlannerExt.saveCustomFromDay(name, 0)); // план СЕГОДНЯ
      if (window.TamaHooks && TamaHooks.toast) TamaHooks.toast(ok ? '✅ День сохранён как шаблон' : '⚠ День пуст — нечего сохранять');
    };
    body.querySelectorAll('[data-view]').forEach(b => {
      b.onclick = () => { state.view = b.dataset.view; render(); };
    });
    const prev = el('pPrev'), next = el('pNext'), today = el('pToday');
    if (prev) prev.onclick = () => { state.offset--; render(); };
    if (next) next.onclick = () => { state.offset++; render(); };
    if (today) today.onclick = () => { state.offset = 0; render(); };

    body.querySelectorAll('[data-done]').forEach(b => {
      b.onclick = () => toggleDone(state.offset, +b.dataset.done);
    });
    body.querySelectorAll('[data-del]').forEach(b => {
      b.onclick = () => setItem(state.offset, +b.dataset.del, null);
    });
    body.querySelectorAll('[data-set]').forEach(b => {
      b.onclick = () => pickKind(state.offset, +b.dataset.set);
    });
    body.querySelectorAll('[data-jump]').forEach(b => {
      b.onclick = () => {
        const [off, hour] = b.dataset.jump.split(':').map(Number);
        state.offset = off; state.view = 'day'; render();
        if (hour) pickKind(off, hour);
      };
    });
    const tpl = el('pTemplate');
    if (tpl) tpl.onclick = () => {
      applyTemplateOffset(state.offset);
      H().toast('День заполнен по шаблону 🗓');
      H().beep(700, .05);
      render();
    };
    const tim = el('pTimer');
    if (tim) tim.onclick = () => { openTimer('study', 15); H().toast('Таймер 15 минут запущен ⏱'); };
    body.querySelectorAll('[data-timer]').forEach(b => {
      b.onclick = () => { openTimer(b.dataset.timer); close(); };
    });

    // ---- вкладки панели и действия списков (Этап 3) ----
    body.querySelectorAll('[data-ptab]').forEach(b => {
      b.onclick = () => { state.tab = b.dataset.ptab; render(); };
    });
    const pAdd = el('pAdd');
    if (pAdd) pAdd.onclick = () => {
      state.tab = 'cal';
      const now = new Date();
      const start = Math.min(22 * 60, (now.getHours() + 1) * 60);
      render();
      if (window.CalendarGrid) CalendarGrid.openEditor(null, todayKey(), start);
    };
    body.querySelectorAll('[data-task-done]').forEach(b => {
      b.onclick = () => { if (window.CalendarGrid) CalendarGrid.setStatus(b.dataset.taskDone, 'done'); };
    });
    body.querySelectorAll('[data-task-undo]').forEach(b => {
      b.onclick = () => { if (window.CalendarGrid) CalendarGrid.setStatus(b.dataset.taskUndo, 'planned'); };
    });
    body.querySelectorAll('[data-task-cancel]').forEach(b => {
      b.onclick = () => { if (window.CalendarGrid) CalendarGrid.setStatus(b.dataset.taskCancel, 'cancelled'); };
    });
    body.querySelectorAll('[data-task-edit]').forEach(b => {
      b.onclick = () => {
        const g = window.CalendarGrid;
        const ev = g && g.state.events.find(x => x.id === b.dataset.taskEdit);
        if (ev) g.openEditor(ev);
      };
    });
    const pnAdd = el('pnAdd');
    const pnTitle = el('pnTitle');
    const addNote = () => {
      const v = pnTitle ? pnTitle.value : '';
      if (!v.trim()) return;
      if (window.CalendarGrid) CalendarGrid.createNote(v);
      H().beep(660, .05);
    };
    if (pnAdd) pnAdd.onclick = addNote;
    if (pnTitle) pnTitle.onkeydown = e => { if (e.key === 'Enter') addNote(); };
    body.querySelectorAll('[data-note-del]').forEach(b => {
      b.onclick = () => { if (window.CalendarGrid) CalendarGrid.removeEvent(b.dataset.noteDel); };
    });
  }

  /* ---------- ВЫБОР ДЕЛА ---------- */
  function pickKind(offset, hour) {
    const body = el('plannerBody');
    const kinds = Object.entries(KINDS);
    body.innerHTML = `${head('Что в ' + String(hour).padStart(2, '0') + ':00?', 'выберите дело')}
      <div class="pkind-grid">
        ${kinds.map(([id, k]) => `<button class="pkind" data-kind="${id}">
          <span class="pk-ic">${k.icon}</span><span class="pk-nm">${k.name}</span></button>`).join('')}
        <button class="pkind del" data-kind=""><span class="pk-ic">🗑</span><span class="pk-nm">Убрать</span></button>
      </div>
      <div class="cook-actions"><button class="btn" id="pBack">← Назад</button></div>`;
    el('plannerX').onclick = close;
    const mo2 = el('plannerMonth');
    if (mo2) mo2.onclick = () => { close(); if (window.Panel) Panel.openCalendar(); };
    el('pBack').onclick = render;
    body.querySelectorAll('[data-kind]').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.kind || null;
        setItem(offset, hour, k);
        H().beep(660, .05);
      };
    });
  }

  function addSlotToday(kind) {
    const now = new Date().getHours();
    const day = ensureDay(0);
    if (!day.items[now]) { day.items[now] = { kind, done: false }; savePlanner(); }
  }

  function renderHomeCard() {
    const host = el('planHomeCard');
    if (!host) return;
    const c = completion(0);
    const items = itemsFor(0);
    const now = new Date().getHours();
    const next = items.find(i => i.hour >= now && !i.done);
    host.innerHTML = `
      <div class="ph-row">
        <span class="ph-ic">🗓</span>
        <div class="ph-meta">
          <div class="ph-title">План на сегодня <span class="muted small">${c.done}/${c.total}</span></div>
          <div class="muted small">${next ? `дальше: ${KINDS[next.kind].icon} ${KINDS[next.kind].name} в ${String(next.hour).padStart(2, '0')}:00`
            : c.total ? 'всё по плану сделано ✨' : 'плана пока нет — соберём?'}</div>
        </div>
      </div>
      <div class="pbar"><b style="width:${c.pct}%"></b></div>`;
  }

  /* ---------- ПУБЛИЧНОЕ API ---------- */
  window.Planner = {
    kinds: KINDS,
    template: TEMPLATE,
    timers: TIMER_PRESETS,
    state,
    open,
    close,
    render,
    renderTimer,
    note,
    openTimer,
    skipTimer,
    toggleDone,
    addSlotToday,
    setItem,
    itemsFor,
    completion,
    weekStats,
    renderHomeCard,
    ensureDay,
    load,
    seed,
  };

  document.addEventListener('DOMContentLoaded', () => {
    load();
    renderTimer();
    const b = el('plannerOpenBtn');
    if (b) b.onclick = open;
    const bd = el('pdBackdrop');
    if (bd) bd.onclick = close;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && el('plannerOverlay').classList.contains('on')) close();
    });
  });
})();

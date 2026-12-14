/* =========================================================
   CALENDAR GRID — Google-сетка для планировщика (ТЗ §7, Этап 7)
   window.CalendarGrid
   - виды: день / 3 дня / неделя; шкала времени, индикатор «сейчас», «Сегодня»;
   - карточка события: название, описание, дата/время, категория, приоритет,
     статус, напоминание, повторение, цвет, иконка;
   - создание кликом по интервалу, перетаскивание (мышь/палец), изменение
     длительности за нижний край, удаление;
   - хранение: tama_planner_v2 (миграция слотов tama_planner_v1, синхронизация
     обратно в v1 для старых видов «День/3 дня/Неделя»);
   - выполнение дела: +фокус/дисциплина, БЕЗ наказаний за невыполненные.
   ========================================================= */
(function () {
  'use strict';
  const H = () => window.TamaHooks;
  const EV_KEY = 'tama_planner_v2';
  const H0 = 6, H1 = 24;          // шкала 6:00–24:00
  const SLOT = 44;                 // px на час
  const SNAP = 15;                 // шаг сетки, мин
  const COLORS = ['#8ee6ff', '#7ef2a2', '#ffcf5c', '#ff8fa3', '#c9a0ff', '#ffa14e'];
  const ICONS = ['📌', '🎓', '💼', '🎮', '🌳', '🍽', '💪', '🧘', '🫧', '🧹', '🌙', '👨‍👩‍👧', '🎉', '📖', '💻', '💬'];
  // глифы статусов (Этап 5: визуально различимы)
  const STATUS_GLYPH = {
    planned: '', waiting: '⏳', doing: '▶', done: '✓', missed: '⏭',
    postponed: '⏰', cancelled: '✕', conflict: '⚠', unconfirmed: '❓',
  };

  /* ---------- повторы (Этап 6): серия = один объект repeat ---------- */
  function repeatObj(ev) {
    const r = ev && ev.repeat;
    if (r && typeof r === 'object') {
      return {
        freq: r.freq || 'none', every: r.every || 1,
        days: Array.isArray(r.days) ? r.days : [],
        until: r.until || null,
        exdates: Array.isArray(r.exdates) ? r.exdates : [],
      };
    }
    return { freq: (r && r !== 'none') ? r : 'none', every: 1, days: [], until: null, exdates: [] };
  }
  function repeatNone() { return { freq: 'none', every: 1, days: [], until: null, exdates: [] }; }
  function isSeries(ev) { return repeatObj(ev).freq !== 'none'; }

  const state = {
    events: [],      // см. поле event ниже
    migrated: false,
    gview: 'week',   // 'day' | 'd3' | 'week'
    startOffset: 0,  // смещение первого дня колонок от сегодня
  };

  /* event: {id, date:'YYYY-M-D', startMin, endMin, title, icon, desc, category,
             priority:'low|normal|high', status:'planned|doing|done|postponed|cancelled',
             reminder:bool, repeat:'none|daily|weekly', color, source} */

  /* ---------- даты ---------- */
  function todayNoon() { const d = new Date(); d.setHours(12, 0, 0, 0); return d; }
  function dayByOffset(off) { const d = todayNoon(); d.setDate(d.getDate() + off); return d; }
  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dateFromKey(k) {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  function offsetOfKey(k) {
    return Math.round((dateFromKey(k) - todayNoon()) / 86400000);
  }
  const DAY_NAMES = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  function fmtMin(m) {
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  /* ---------- хранение + синхронизация v1 ↔ v2 ---------- */
  function load() {
    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(EV_KEY) || '{}');
      state.events = raw.events || [];
      state.migrated = !!raw.migrated;
    } catch (e) { state.events = []; state.migrated = false; raw = null; }
    // ТЗ §20: бэкап ДО миграции — данные пользователя не меняем без копии
    const needMigrate = !!raw && Array.isArray(raw.events) && raw.events.some(e =>
      typeof e.repeat === 'string' || (e.reminder === true && e.reminderMin == null) || !e.actual);
    if (needMigrate && !localStorage.getItem('tama_planner_bak_v1')) {
      try {
        localStorage.setItem('tama_planner_bak_v1', JSON.stringify({
          ts: Date.now(), note: 'автобэкап до миграции (Этап 7)', data: raw,
        }));
      } catch (e) { /* нет места — миграцию всё равно делаем, но без потери исходника */ }
    }
    // миграция-лайт: поля type/actionId/params/durationMin (Этапы 3–4)
    // + статусы Этапа 5 (waiting/missed/conflict/unconfirmed) и actual
    const STATUSES = ['planned', 'waiting', 'doing', 'done', 'missed', 'postponed', 'cancelled', 'conflict', 'unconfirmed'];
    state.events.forEach(e => {
      if (!e.type) e.type = 'event';
      if (!e.params) e.params = {};
      if (e.actionId === undefined) e.actionId = null;
      if (e.durationMin == null) e.durationMin = Math.max(15, (e.endMin || 0) - (e.startMin || 0)) || 60;
      if (STATUSES.indexOf(e.status) < 0) e.status = 'planned';
      if (!e.actual) e.actual = { startedAt: null, endedAt: null, result: null };
      e.repeat = repeatObj(e); // строка 'daily' → объект (Этап 6)
      // Этап 7: старое «напомнить» → за сколько минут (по умолчанию 10)
      if (e.reminderMin == null && e.reminder) e.reminderMin = 10;
      if (e.reminderMin != null) e.reminder = true;
    });
    syncFromV1();
  }
  function save() {
    try {
      localStorage.setItem(EV_KEY, JSON.stringify({ v: 2, migrated: state.migrated, events: state.events }));
    } catch (e) { /* переполнение не должно ронять планер */ }
  }

  function v1keyOf(ev) { return ev.date + '#' + Math.floor(ev.startMin / 60); }

  let suspendSync = false; // на время записи в v1 (setItem рендерит и зовёт syncFromV1)

  /** Идемпотентный обмен с планировщиком v1: слоты → события и обратно.
   *  Слоты, добавленные позже (seed шаблона), подхватываются; удалённые — убираются. */
  function syncFromV1() {
    if (suspendSync) return;
    try {
      const plan = (window.Planner && Planner.state && Planner.state.plan) || {};
      const kinds = (window.Planner && Planner.kinds) || {};
      const keys = new Set();
      Object.entries(plan).forEach(([date, day]) => {
        Object.entries((day && day.items) || {}).forEach(([h, it]) => {
          const v1key = date + '#' + h;
          keys.add(v1key);
          if (!state.events.some(e => e.v1key === v1key)) {
            const k = kinds[it.kind] || {};
            state.events.push({
              id: 'v1-' + date + '-' + h, v1key,
              date, startMin: (+h) * 60, endMin: (+h) * 60 + 60,
              title: k.name || it.kind, icon: k.icon || '📌', desc: '',
              category: it.kind, priority: 'normal',
              status: it.done ? 'done' : 'planned',
              reminder: false, repeat: 'none', color: '#8ee6ff',
              source: 'v1',
            });
          }
        });
      });
      // события из v1, чьи слоты удалены в планировщике (и не перенесены в grid)
      state.events = state.events.filter(e =>
        e.source !== 'v1' || (e.v1key && keys.has(e.v1key)));
    } catch (e) { /* Planner может быть ещё не загружен */ }
    save();
  }

  /* запись события → слот v1 (старые виды «День/3 дня/Неделя» видят те же дела) */
  function syncV1(ev, remove) {
    if (!window.Planner || !Planner.setItem) return;
    const kinds = Planner.kinds || {};
    suspendSync = true;
    try {
      // убрать прежний слот события (если время/дата изменились)
      if (ev.v1key && (remove || v1keyOf(ev) !== ev.v1key)) {
        const [d, h] = ev.v1key.split('#');
        Planner.setItem(offsetOfKey(d), +h, null);
        ev.v1key = null;
        if (remove) return;
      }
      if (remove) return;
      if (isSeries(ev)) return; // серии в почасовые слоты не пишем
      if (ev.type === 'note' || ev.startMin == null) { ev.source = 'custom'; return; } // без времени — без слота
      if (kinds[ev.category]) {
        ev.v1key = v1keyOf(ev); // claim до записи — syncFromV1 не создаст дубль
        Planner.setItem(offsetOfKey(ev.date), Math.floor(ev.startMin / 60), ev.category);
      } else {
        ev.source = 'custom'; // без слота в v1
      }
    } finally { suspendSync = false; }
  }

  /* ---------- события: выборка под дату ---------- */
  /* попадает ли событие на дату (серии: daily/weekdays/weekends/weekly/
     monthly/custom + every + until + exdates-исключения) */
  function occursOn(ev, dateKey, dateObj) {
    const r = repeatObj(ev);
    if (r.exdates.indexOf(dateKey) >= 0) return false;
    if (ev.date === dateKey) return true;
    if (r.freq === 'none') return false;
    if (dateKey < ev.date) return false;
    if (r.until && dateKey > r.until) return false;
    const base = dateFromKey(ev.date);
    const diff = Math.round((dateObj - base) / 86400000);
    const every = Math.max(1, r.every || 1);
    if (r.freq === 'daily') return diff % every === 0;
    if (r.freq === 'weekdays') return dateObj.getDay() >= 1 && dateObj.getDay() <= 5;
    if (r.freq === 'weekends') return dateObj.getDay() === 0 || dateObj.getDay() === 6;
    if (r.freq === 'weekly') return diff % (7 * every) === 0;
    if (r.freq === 'monthly') {
      const months = (dateObj.getFullYear() - base.getFullYear()) * 12 + (dateObj.getMonth() - base.getMonth());
      return months >= 0 && months % every === 0 && dateObj.getDate() === base.getDate();
    }
    if (r.freq === 'custom') {
      if (!r.days.length || r.days.indexOf(dateObj.getDay()) < 0) return false;
      return Math.floor(diff / 7) % every === 0;
    }
    return false;
  }
  function eventsFor(dateObj) {
    const k = key(dateObj);
    return state.events.filter(e => occursOn(e, k, dateObj));
  }

  /* ---------- разметка сетки ---------- */
  function colsCount() { return state.gview === 'day' ? 1 : state.gview === 'd3' ? 3 : 7; }

  function renderBody() {
    syncFromV1();
    const n = colsCount();
    const days = [];
    for (let i = 0; i < n; i++) days.push(dayByOffset(state.startOffset + i));
    const todayK = key(todayNoon());

    const nav = `
      <div class="cg-top">
        <button class="pmini" id="cgPrev" aria-label="Назад">‹</button>
        <button class="pmini" id="cgToday">Сегодня</button>
        <button class="pmini" id="cgNext" aria-label="Вперёд">›</button>
        <span class="cg-range muted small">${days[0].getDate()}.${days[0].getMonth() + 1} – ${days[n - 1].getDate()}.${days[n - 1].getMonth() + 1}</span>
        <span class="cg-vbtns">
          <button class="pview${state.gview === 'day' ? ' on' : ''}" data-gview="day">День</button>
          <button class="pview${state.gview === 'd3' ? ' on' : ''}" data-gview="d3">3 дня</button>
          <button class="pview${state.gview === 'week' ? ' on' : ''}" data-gview="week">Неделя</button>
        </span>
      </div>`;

    const heads = days.map(d => {
      const isToday = key(d) === todayK;
      return `<div class="cg-dhead${isToday ? ' today' : ''}">
        ${DAY_NAMES[d.getDay()]} <b>${d.getDate()}</b>${isToday ? ' · сегодня' : ''}
      </div>`;
    }).join('');

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const nowTop = ((nowMin - H0 * 60) / 60) * SLOT;

    const cols = days.map((d, di) => {
      const evs = eventsFor(d).filter(e => (e.type || 'event') !== 'note'); // заметки не на сетке
      // пересечения интервалов (Этап 6): помечаем обе карточки
      const ov = new Set();
      for (let i = 0; i < evs.length; i++) {
        for (let j = i + 1; j < evs.length; j++) {
          const a = evs[i], b = evs[j];
          if ((a.startMin || 0) < (b.endMin || 0) && (b.startMin || 0) < (a.endMin || 0)) {
            ov.add(a.id); ov.add(b.id);
          }
        }
      }
      const cards = evs.map(ev => {
        const top = Math.max(0, (ev.startMin - H0 * 60) / 60 * SLOT);
        const h = Math.max(22, (ev.endMin - ev.startMin) / 60 * SLOT);
        const isToday = key(d) === todayK;
        const nowMark = isToday && nowMin >= ev.startMin && nowMin < ev.endMin ? ' now' : '';
        return `<div class="cg-ev st-${ev.status}${nowMark}${ov.has(ev.id) ? ' overlap' : ''}" data-id="${ev.id}" data-occ="${key(d)}"
            style="top:${top}px;height:${h}px;border-left-color:${ev.color}">
            <div class="cg-ev-t">${ev.icon} ${escapeHtml(ev.title)}${STATUS_GLYPH[ev.status] ? ` <span class="cg-st-ic">${STATUS_GLYPH[ev.status]}</span>` : ''}</div>
            <div class="cg-ev-time muted">${fmtMin(ev.startMin)}–${fmtMin(ev.endMin)}${isSeries(ev) ? ' · 🔁' : ''}${ev.reminder ? ' · 🔔' : ''}</div>
            <div class="cg-ev-resize" data-resize="${ev.id}"></div>
          </div>`;
      }).join('');
      const isToday = key(d) === todayK;
      return `<div class="cg-col${isToday ? ' today' : ''}" data-date="${key(d)}" data-col="${di}">
        ${cards}
        ${isToday && nowTop >= 0 && nowTop < (H1 - H0) * SLOT
          ? `<div class="cg-now" style="top:${nowTop}px"><i></i></div>` : ''}
      </div>`;
    }).join('');

    const hours = [];
    for (let h = H0; h < H1; h++) {
      hours.push(`<div class="cg-hour"><span>${String(h).padStart(2, '0')}:00</span></div>`);
    }

    return `<div class="cook-head">🗓 Планировщик · Сетка <span class="muted small">Google-вид</span>
        <button class="fit-close" id="plannerAssist" title="Помощник планирования">✨</button>
        <button class="fit-close" id="cgSaveTpl" title="Сохранить день как шаблон">💾</button>
        <button class="fit-close" id="plannerSet" title="Настройки уведомлений">⚙</button>
        <button class="fit-close" id="plannerTpls" title="Шаблоны дня">🧩</button>
        <button class="fit-close" id="plannerStats" title="Анализ выполнения">📊</button>
        <button class="fit-close" id="plannerMonth" title="Календарь на месяц">📅</button>
        <button class="fit-close" id="plannerX">✕</button></div>
      ${nav}
      <div class="cg-wrap">
        <div class="cg-grid" style="grid-template-columns:44px repeat(${n},minmax(110px,1fr))">
          <div class="cg-corner"></div>
          ${heads}
          <div class="cg-hours">${hours.join('')}</div>
          ${cols}
        </div>
      </div>
      <div class="muted small cg-hint">Кликните по свободному интервалу — создайте дело. Карточку можно перетащить; за нижний край — растянуть.</div>`;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  /* ---------- привязка ---------- */
  function bindBody() {
    const body = document.getElementById('plannerBody');
    if (!body) return;
    const $ = sel => body.querySelector(sel);

    const prev = $('#cgPrev'), next = $('#cgNext'), today = $('#cgToday');
    if (prev) prev.onclick = () => { state.startOffset -= colsCount(); Planner.render(); };
    if (next) next.onclick = () => { state.startOffset += colsCount(); Planner.render(); };
    if (today) today.onclick = () => {
      state.startOffset = state.gview === 'day' ? 0 : state.gview === 'd3'
        ? -Math.min(1, Math.max(0, offsetOfKey(key(todayNoon())) - 1)) : -todayNoon().getDay() + 1;
      if (state.gview === 'week') state.startOffset = 1 - ((todayNoon().getDay() + 6) % 7 + 1);
      // неделя начинается с понедельника
      if (state.gview === 'week') {
        const wd = todayNoon().getDay();       // 0=вс
        state.startOffset = wd === 0 ? -6 : 1 - wd;
      } else if (state.gview === 'd3') {
        state.startOffset = -1;
      } else {
        state.startOffset = 0;
      }
      Planner.render();
    };
    body.querySelectorAll('[data-gview]').forEach(b => {
      b.onclick = () => {
        state.gview = b.dataset.gview;
        if (state.gview === 'week') {
          const wd = todayNoon().getDay();
          state.startOffset = wd === 0 ? -6 : 1 - wd;
        } else if (state.gview === 'd3') state.startOffset = -1;
        else state.startOffset = 0;
        Planner.render();
      };
    });

    // клик по пустому интервалу → создание
    body.querySelectorAll('.cg-col').forEach(col => {
      col.addEventListener('click', (e) => {
        if (e.target.closest('.cg-ev')) return;
        const rect = col.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const mins = H0 * 60 + Math.floor(y / SLOT * 60 / 30) * 30;
        openEditor(null, col.dataset.date, Math.min(Math.max(mins, H0 * 60), (H1 - 1) * 60));
      });
    });

    // карточки: клик / перетаскивание / ресайз
    body.querySelectorAll('.cg-ev').forEach(card => {
      const id = card.dataset.id;
      card.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.cg-ev-resize')) return; // ресайз ниже
        startDrag(e, id, 'move', card);
      });
    });
    body.querySelectorAll('.cg-ev-resize').forEach(h => {
      h.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        startDrag(e, h.dataset.resize, 'resize', h.closest('.cg-ev'));
      });
    });
  }

  /* ---------- перетаскивание (мышь/палец) ---------- */
  function startDrag(e, id, mode, card) {
    const ev = state.events.find(x => x.id === id);
    if (!ev) return;
    e.preventDefault();
    const startY = e.clientY, startX = e.clientX;
    const orig = { startMin: ev.startMin, endMin: ev.endMin, date: ev.date };
    const colEl = card && card.closest('.cg-col');
    const occDate = (card && card.dataset.occ) || (colEl && colEl.dataset.date) || ev.date;
    let moved = false;

    function onMove(mv) {
      const dy = mv.clientY - startY, dx = mv.clientX - startX;
      if (!moved && Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      moved = true;
      if (mode === 'move') {
        const dMin = Math.round(dy / SLOT * 60 / SNAP) * SNAP;
        ev.startMin = clampMin(orig.startMin + dMin);
        const dur = orig.endMin - orig.startMin;
        ev.endMin = clampMin(ev.startMin + dur);
        // смена колонки-даты по горизонтали
        const cols = Array.from(document.querySelectorAll('.cg-col'));
        for (const c of cols) {
          const r = c.getBoundingClientRect();
          if (mv.clientX >= r.left && mv.clientX <= r.right) {
            ev.date = c.dataset.date;
            break;
          }
        }
      } else {
        const dMin = Math.round(dy / SLOT * 60 / SNAP) * SNAP;
        ev.endMin = clampMin(Math.max(orig.endMin + dMin, ev.startMin + 30));
      }
      // живая перерисовка карточки
      card.style.top = ((ev.startMin - H0 * 60) / 60 * SLOT) + 'px';
      card.style.height = Math.max(22, (ev.endMin - ev.startMin) / 60 * SLOT) + 'px';
    }
    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      if (!moved) {
        openEditor(ev, null, null, occDate);
        return;
      }
      if (isSeries(ev)) {
        // перенос/resize вхождения серии → «только этот день»: исключение + копия,
        // сама серия не меняется (ТЗ §10: правка одного vs серии)
        const newDate = ev.date, newStart = ev.startMin, newEnd = ev.endMin;
        ev.date = orig.date; ev.startMin = orig.startMin; ev.endMin = orig.endMin;
        const r = repeatObj(ev);
        if (r.exdates.indexOf(occDate) < 0) r.exdates.push(occDate);
        ev.repeat = r;
        const copy = {
          id: 'ev-' + Date.now() + '-' + Math.floor(Math.random() * 999),
          seriesId: ev.id,
          type: ev.type || 'event', title: ev.title, icon: ev.icon, desc: ev.desc || '',
          actionId: ev.actionId || null, params: Object.assign({}, ev.params || {}),
          date: newDate, startMin: newStart, endMin: newEnd, durationMin: newEnd - newStart,
          category: ev.category, priority: ev.priority, status: 'planned',
          repeat: repeatNone(), reminder: ev.reminder, color: ev.color, source: ev.source || 'custom',
          actual: { startedAt: null, endedAt: null, result: null },
        };
        state.events.push(copy);
        syncV1(copy, false);
        save();
        Planner.render();
        return;
      }
      syncV1(ev, false);
      save();
      Planner.render();
    }
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }
  function clampMin(m) { return Math.min(Math.max(m, H0 * 60), H1 * 60 - 30); }

  /* ---------- редактор события ---------- */
  let editing = null, pickedColor = COLORS[0], editingOcc = null;

  function openEditor(ev, date, startMin, occDate) {
    editing = ev || null;
    editingOcc = occDate || (ev && ev.date) || date || null;
    pickedColor = (ev && ev.color) || COLORS[0];
    const dlg = ensureDialog();
    const e = ev || {
      title: '', icon: '📌', desc: '', date: date || key(todayNoon()),
      startMin: startMin != null ? startMin : 600, endMin: (startMin != null ? startMin : 600) + 60,
      category: 'free', priority: 'normal', status: 'planned', reminder: false, repeat: 'none',
    };
    dlg.querySelector('#evTitle').value = e.title;
    dlg.querySelector('#evDesc').value = e.desc || '';
    dlg.querySelector('#evDate').value = toDateInput(ev && isSeries(ev) ? editingOcc : e.date);
    dlg.querySelector('#evStart').value = fmtMin(e.startMin);
    dlg.querySelector('#evEnd').value = fmtMin(e.endMin);
    dlg.querySelector('#evCategory').value = e.category || 'free';
    dlg.querySelector('#evPriority').value = e.priority || 'normal';
    dlg.querySelector('#evStatus').value = e.status || 'planned';
    // Этап 6: повторы-серии
    const r = repeatObj(e);
    dlg.querySelector('#evRepeat').value = r.freq;
    dlg.querySelector('#evRepeatEvery').value = r.every || 1;
    dlg.querySelector('#evRepeatUntil').value = r.until ? toDateInput(r.until) : '';
    dlg.querySelectorAll('.rp-day').forEach(b => {
      b.classList.toggle('on', r.days.indexOf(+b.dataset.day) >= 0);
    });
    syncRepeatUI(dlg);
    const series = !!(ev && isSeries(ev));
    dlg.querySelector('#evScopeRow').style.display = series ? '' : 'none';
    if (series) dlg.querySelector('#evScope').value = 'series';
    dlg.querySelector('#evDelete').style.display = (ev && !series) ? '' : 'none';
    dlg.querySelector('#evDelOne').style.display = series ? '' : 'none';
    dlg.querySelector('#evDelSeries').style.display = series ? '' : 'none';
    // Этап 7: напоминание за N минут (старое «галочка» = за 10 минут)
    const rMin = (e.reminderMin != null) ? e.reminderMin : (e.reminder ? 10 : null);
    const rSel = dlg.querySelector('#evRemindMin');
    if (rMin == null) rSel.value = '';
    else if ([0, 5, 10, 15, 30].indexOf(rMin) >= 0) rSel.value = String(rMin);
    else { rSel.value = 'custom'; dlg.querySelector('#evRemindCustom').value = rMin; }
    syncRemindUI(dlg);
    dlg.querySelector('#evIcon').value = ICONS.includes(e.icon) ? e.icon : '📌';
    dlg.querySelectorAll('.cg-swatch').forEach(s => {
      s.classList.toggle('on', s.dataset.color === pickedColor);
    });
    // Этап 4: тип, действие, длительность, параметры
    dlg.querySelector('#evType').value = e.type || 'event';
    dlg.querySelector('#evAction').value = e.actionId || '';
    dlg.querySelector('#evDurMin').value = Math.max(5, (e.endMin - e.startMin) || 60);
    dlg.querySelector('#evRun').style.display = e.actionId ? '' : 'none';
    renderParams(dlg, e.actionId || '', e.params || {});
    dlg.classList.add('on');
  }
  function toDateInput(k) {
    const [y, m, d] = k.split('-').map(Number);
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function fromDateInput(v) {
    const [y, m, d] = v.split('-').map(Number);
    return y + '-' + m + '-' + d;
  }
  function parseHM(s) {
    const [h, m] = String(s).split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  function ensureDialog() {
    let dlg = document.getElementById('cgDialog');
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = 'cgDialog';
    dlg.className = 'cg-dialog';
    const kinds = (window.Planner && Planner.kinds) || {};
    const kindOpts = Object.entries(kinds)
      .map(([id, k]) => `<option value="${id}">${k.icon} ${k.name}</option>`).join('');
    const pa = window.PlannerActions;
    const actOpts = (pa ? pa.CATS : []).map(c => {
      const opts = pa.list(c.id).map(a => `<option value="${a.id}">${a.icon} ${a.name}</option>`).join('');
      return opts ? `<optgroup label="${c.icon} ${c.name}">${opts}</optgroup>` : '';
    }).join('');
    dlg.innerHTML = `
      <div class="cg-dlg-inner">
        <div class="cook-head">📌 Событие <button class="fit-close" id="evClose">✕</button></div>
        <div class="cg-row2">
          <div><label class="cg-lbl">Тип</label><select id="evType" class="cg-input">
            <option value="event">📌 Событие</option>
            <option value="task">✅ Задача</option>
            <option value="reminder">🔔 Напоминание</option>
            <option value="note">📝 Заметка</option>
          </select></div>
          <div><label class="cg-lbl">Действие питомца</label><select id="evAction" class="cg-input">
            <option value="">— без действия —</option>${actOpts}
          </select></div>
        </div>
        <div id="evParams" class="cg-params" style="display:none"></div>
        <label class="cg-lbl">Название</label>
        <input id="evTitle" class="cg-input" maxlength="60" placeholder="Что планируем?">
        <label class="cg-lbl">Описание</label>
        <textarea id="evDesc" class="cg-input" rows="2" maxlength="200" placeholder="Детали (необязательно)"></textarea>
        <div class="cg-row2">
          <div><label class="cg-lbl">Дата</label><input id="evDate" type="date" class="cg-input"></div>
          <div><label class="cg-lbl">Иконка</label><select id="evIcon" class="cg-input">${ICONS.map(i => `<option>${i}</option>`).join('')}</select></div>
        </div>
        <div class="cg-row2">
          <div><label class="cg-lbl">Начало</label><input id="evStart" type="time" class="cg-input" step="900"></div>
          <div><label class="cg-lbl">Конец</label><input id="evEnd" type="time" class="cg-input" step="900"></div>
        </div>
        <label class="cg-lbl">Продолжительность, мин</label>
        <div class="cg-durs">
          <input id="evDurMin" class="cg-input" type="number" min="5" max="720" value="60">
          ${[5, 10, 15, 30, 45, 60, 90, 120].map(m => `<button class="pill-s" data-dur="${m}">${m >= 60 ? (m / 60) + ' ч' : m + ' мин'}</button>`).join('')}
        </div>
        <div class="cg-row2">
          <div><label class="cg-lbl">Категория</label><select id="evCategory" class="cg-input">${kindOpts}<option value="custom">Другое</option></select></div>
          <div><label class="cg-lbl">Приоритет</label><select id="evPriority" class="cg-input">
            <option value="low">Низкий</option><option value="normal">Обычный</option><option value="high">Высокий</option>
          </select></div>
        </div>
        <div class="cg-row2">
          <div><label class="cg-lbl">Статус</label><select id="evStatus" class="cg-input">
            <option value="planned">Запланирована</option><option value="waiting">Ожидает</option>
            <option value="doing">Выполняется</option><option value="done">Готова</option>
            <option value="missed">Пропущена</option><option value="postponed">Перенесена</option>
            <option value="cancelled">Отменена</option><option value="conflict">Ждёт решения</option>
            <option value="unconfirmed">Не подтверждена</option>
          </select></div>
          <div><label class="cg-lbl">Повторение</label><select id="evRepeat" class="cg-input">
            <option value="none">Нет</option><option value="daily">Ежедневно</option>
            <option value="weekdays">Будни (пн–пт)</option><option value="weekends">Выходные (сб–вс)</option>
            <option value="weekly">Еженедельно</option><option value="monthly">Ежемесячно</option>
            <option value="custom">Свои дни недели</option>
          </select></div>
        </div>
        <div class="cg-row2" id="evRepeatRow2">
          <div><label class="cg-lbl">Каждые N</label><input id="evRepeatEvery" class="cg-input" type="number" min="1" max="30" value="1"></div>
          <div><label class="cg-lbl">До (дата)</label><input id="evRepeatUntil" class="cg-input" type="date"></div>
        </div>
        <div class="rp-days" id="evRepeatDays"><span class="muted small">Дни:</span>${[[1, 'пн'], [2, 'вт'], [3, 'ср'], [4, 'чт'], [5, 'пт'], [6, 'сб'], [0, 'вс']].map(([d, n]) => `<button type="button" class="rp-day" data-day="${d}">${n}</button>`).join('')}</div>
        <div class="cg-row2" id="evScopeRow" style="display:none">
          <div><label class="cg-lbl">Применить к</label><select id="evScope" class="cg-input">
            <option value="series">Всей серии</option><option value="one">Только этому дню</option>
          </select></div>
          <div></div>
        </div>
        <div class="cg-row2">
          <div><label class="cg-lbl">Напоминание</label><select id="evRemindMin" class="cg-input">
            <option value="">Нет</option>
            <option value="0">В момент начала</option>
            <option value="5">За 5 минут</option>
            <option value="10">За 10 минут</option>
            <option value="15">За 15 минут</option>
            <option value="30">За 30 минут</option>
            <option value="custom">Своё…</option>
          </select></div>
          <div id="evRemindCustomWrap" style="display:none"><label class="cg-lbl">За N минут</label><input id="evRemindCustom" class="cg-input" type="number" min="1" max="180" value="10"></div>
        </div>
        <div class="cg-row2">
          <div><label class="cg-lbl">Цвет</label>
            <div class="cg-swatches">${COLORS.map(c => `<button class="cg-swatch" data-color="${c}" style="background:${c}"></button>`).join('')}</div>
          </div>
        </div>
        <div class="cg-dlg-btns">
          <button class="btn-main" id="evSave">💾 Сохранить</button>
          <button class="btn-ghost" id="evRun" style="display:none">▶ Выполнить</button>
          <button class="btn-ghost" id="evDelete">🗑 Удалить</button>
          <button class="btn-ghost" id="evDelOne" style="display:none">🗑 Этот день</button>
          <button class="btn-ghost" id="evDelSeries" style="display:none">🗑 Всю серию</button>
        </div>
      </div>`;
    document.body.appendChild(dlg);

    dlg.querySelector('#evClose').onclick = () => dlg.classList.remove('on');
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.classList.remove('on');
      const sw = e.target.closest('.cg-swatch');
      if (sw) {
        pickedColor = sw.dataset.color;
        dlg.querySelectorAll('.cg-swatch').forEach(s => s.classList.toggle('on', s === sw));
      }
      const rd = e.target.closest('.rp-day');
      if (rd) rd.classList.toggle('on');
    });
    dlg.querySelector('#evRepeat').onchange = () => syncRepeatUI(dlg);
    dlg.querySelector('#evRemindMin').onchange = () => syncRemindUI(dlg);
    dlg.querySelector('#evSave').onclick = () => saveFromDialog(dlg);
    dlg.querySelector('#evDelete').onclick = () => {
      if (editing) {
        syncV1(editing, true);
        state.events = state.events.filter(x => x.id !== editing.id);
        save();
      }
      dlg.classList.remove('on');
      Planner.render();
    };
    // Этап 6: удаление «только этот день» vs «вся серия»
    dlg.querySelector('#evDelOne').onclick = () => {
      if (editing) {
        const r = repeatObj(editing);
        const occ = editingOcc || editing.date;
        if (r.exdates.indexOf(occ) < 0) r.exdates.push(occ);
        editing.repeat = r;
        save();
      }
      dlg.classList.remove('on');
      Planner.render();
    };
    dlg.querySelector('#evDelSeries').onclick = () => {
      if (editing) {
        syncV1(editing, true);
        state.events = state.events.filter(x => x.id !== editing.id);
        save();
      }
      dlg.classList.remove('on');
      Planner.render();
    };

    // ---- Этап 4: действие, длительность, параметры ----
    function syncEndFromDur() {
      const start = parseHM(dlg.querySelector('#evStart').value);
      const dur = Math.max(5, +dlg.querySelector('#evDurMin').value || 60);
      dlg.querySelector('#evEnd').value = fmtMin(Math.min(start + dur, H1 * 60));
    }
    function syncDurFromEnd() {
      const start = parseHM(dlg.querySelector('#evStart').value);
      const end = parseHM(dlg.querySelector('#evEnd').value);
      dlg.querySelector('#evDurMin').value = Math.max(5, end - start);
    }
    dlg.querySelector('#evStart').addEventListener('change', syncDurFromEnd);
    dlg.querySelector('#evEnd').addEventListener('change', syncDurFromEnd);
    dlg.querySelector('#evDurMin').addEventListener('input', syncEndFromDur);
    dlg.querySelectorAll('[data-dur]').forEach(b => {
      b.onclick = () => { dlg.querySelector('#evDurMin').value = b.dataset.dur; syncEndFromDur(); };
    });
    dlg.querySelector('#evAction').addEventListener('change', () => {
      const id = dlg.querySelector('#evAction').value;
      const a = window.PlannerActions && PlannerActions.get(id);
      if (a) {
        const t = dlg.querySelector('#evTitle');
        if (!t.value.trim()) t.value = a.name;
        const ic = dlg.querySelector('#evIcon');
        if (ICONS.includes(a.icon)) ic.value = a.icon;
        dlg.querySelector('#evDurMin').value = a.def;
        const catSel = dlg.querySelector('#evCategory');
        if (a.kind && catSel.querySelector('option[value="' + a.kind + '"]')) catSel.value = a.kind;
        syncEndFromDur();
      }
      dlg.querySelector('#evRun').style.display = id ? '' : 'none';
      renderParams(dlg, id, {});
    });
    dlg.querySelector('#evRun').onclick = () => {
      const id = dlg.querySelector('#evAction').value;
      if (!id || !window.PlannerActions) return;
      const miss = PlannerActions.missingRequires(id);
      if (miss.length) {
        const h2 = H();
        if (h2 && h2.toast) h2.toast('Нужен предмет: ' + miss.map(m => m.label).join(', '));
        return;
      }
      const res = PlannerActions.run(id, readParams(dlg)) || { ok: true };
      const h2 = H();
      if (res.ok) {
        if (h2 && h2.toast) h2.toast('▶ Действие запущено');
        dlg.classList.remove('on');
        if (window.Planner) Planner.render();
      } else if (h2 && h2.toast) h2.toast('Не получилось: ' + (res.why || ''));
    };
    return dlg;
  }

  /* ---------- параметры действий (Этап 4, ТЗ §6.3) ---------- */
  function escAttr(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function renderParams(dlg, actionId, params) {
    const host = dlg.querySelector('#evParams');
    const a = window.PlannerActions && PlannerActions.get(actionId);
    if (!a || !a.params || !a.params.length) {
      host.innerHTML = '';
      host.style.display = 'none';
      return;
    }
    host.style.display = '';
    host.innerHTML = a.params.map(p => {
      const v = (params && params[p.id]) || '';
      if (p.type === 'select') {
        return `<div><label class="cg-lbl">${p.label}</label>
          <select class="cg-input" data-pid="${p.id}">${p.options.map(o =>
            `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select></div>`;
      }
      const t = p.type === 'number' ? 'number' : p.type === 'time' ? 'time' : 'text';
      return `<div><label class="cg-lbl">${p.label}</label>
        <input class="cg-input" data-pid="${p.id}" type="${t}" value="${escAttr(v)}"></div>`;
    }).join('');
  }
  function readParams(dlg) {
    const out = {};
    dlg.querySelectorAll('#evParams [data-pid]').forEach(i => {
      const v = i.value == null ? '' : String(i.value).trim();
      if (v) out[i.dataset.pid] = v;
    });
    return out;
  }

  function saveFromDialog(dlg) {
    const title = dlg.querySelector('#evTitle').value.trim() || 'Дело';
    const startMin = parseHM(dlg.querySelector('#evStart').value);
    let endMin = parseHM(dlg.querySelector('#evEnd').value);
    if (endMin <= startMin) endMin = Math.min(startMin + 60, H1 * 60);
    const status = dlg.querySelector('#evStatus').value;
    const data = {
      title,
      desc: dlg.querySelector('#evDesc').value.trim(),
      date: fromDateInput(dlg.querySelector('#evDate').value),
      startMin: clampMin(startMin), endMin: Math.max(endMin, startMin + 15),
      type: dlg.querySelector('#evType').value,
      actionId: dlg.querySelector('#evAction').value || null,
      params: readParams(dlg),
      icon: dlg.querySelector('#evIcon').value,
      category: dlg.querySelector('#evCategory').value,
      priority: dlg.querySelector('#evPriority').value,
      status,
      repeat: readRepeat(dlg),
      reminderMin: readRemind(dlg),
      reminder: readRemind(dlg) != null,
      color: pickedColor,
    };
    data.durationMin = data.endMin - data.startMin;
    // Заметка не занимает время (ТЗ §2, сценарий S11): без времени и без слота в «Распорядке».
    if (data.type === 'note') { data.startMin = null; data.endMin = null; data.durationMin = 0; }

    // Этап 6: детектор пересечений — показываем ОБЕ задачи, решение за пользователем.
    // «Последняя выигрывает» запрещено: оба дела сохранятся, если решите оставить.
    // Заметки и напоминания не занимают время — конфликтов не бывает (t_plan2.S11).
    const editingSeries = !!(editing && isSeries(editing));
    const scopeOne = editingSeries && dlg.querySelector('#evScope').value === 'one';
    const checkDate = (editingSeries && !scopeOne) ? (editingOcc || data.date) : data.date;
    const timed = data.type !== 'note' && data.type !== 'reminder';
    const conflicts = (editing && editing.source === 'v1' || !timed) ? [] : findConflicts(data, checkDate, editing ? editing.id : null);
    if (conflicts.length && !dlg._ccOk) { showConflictDlg(dlg, data, conflicts); return; }
    dlg._ccOk = false;

    // правка «только этому дню» (Этап 6): исключение серии + отдельное событие
    if (scopeOne) {
      const base = editing;
      const r = repeatObj(base);
      const occ = editingOcc || base.date;
      if (r.exdates.indexOf(occ) < 0) r.exdates.push(occ);
      base.repeat = r;
      const copy = Object.assign({}, data, {
        id: 'ev-' + Date.now() + '-' + Math.floor(Math.random() * 999),
        seriesId: base.id, repeat: repeatNone(), source: 'custom',
        actual: { startedAt: null, endedAt: null, result: null },
      });
      state.events.push(copy);
      syncV1(copy, false);
      save();
      dlg.classList.remove('on');
      if (status === 'done') rewardDone(copy);
      Planner.render();
      return;
    }
    if (editingSeries) data.date = editing.date; // якорь серии не двигаем (правим всю серию)

    if (editing) {
      Object.assign(editing, data);
    } else {
      const ev = Object.assign({ id: 'ev-' + Date.now() + '-' + Math.floor(Math.random() * 999), type: 'event' }, data);
      state.events.push(ev);
      editing = ev;
    }
    syncV1(editing, false);
    save();
    dlg.classList.remove('on');
    if (status === 'done') rewardDone(editing);
    Planner.render();
  }

  /* ---------- Этап 6: повторы, пересечения, диалог конфликта ---------- */
  function syncRepeatUI(dlg) {
    const freq = dlg.querySelector('#evRepeat').value;
    dlg.querySelector('#evRepeatRow2').style.display = freq === 'none' ? 'none' : '';
    dlg.querySelector('#evRepeatDays').style.display = freq === 'custom' ? '' : 'none';
  }
  function syncRemindUI(dlg) {
    dlg.querySelector('#evRemindCustomWrap').style.display =
      dlg.querySelector('#evRemindMin').value === 'custom' ? '' : 'none';
  }
  function readRemind(dlg) {
    const v = dlg.querySelector('#evRemindMin').value;
    if (v === '') return null;
    if (v === 'custom') return Math.max(1, Math.min(180, parseInt(dlg.querySelector('#evRemindCustom').value, 10) || 10));
    return parseInt(v, 10);
  }
  function readRepeat(dlg) {
    const freq = dlg.querySelector('#evRepeat').value;
    const every = Math.max(1, parseInt(dlg.querySelector('#evRepeatEvery').value, 10) || 1);
    const untilRaw = dlg.querySelector('#evRepeatUntil').value;
    const until = untilRaw ? fromDateInput(untilRaw) : null;
    const days = [];
    dlg.querySelectorAll('.rp-day.on').forEach(b => days.push(+b.dataset.day));
    return { freq, every, days, until, exdates: [] };
  }
  function findConflicts(data, dateKey, excludeId) {
    const dObj = dateFromKey(dateKey);
    return state.events.filter(o => {
      if (o.id === excludeId) return false;
      if (o.source === 'v1') return false; // слоты «Распорядка» — фоновый слой
      const t = o.type || 'event';
      if (t === 'note' || t === 'reminder') return false;
      if (!occursOn(o, dateKey, dObj)) return false;
      return (o.startMin || 0) < (data.endMin || 0) && (data.startMin || 0) < (o.endMin || 0);
    });
  }
  function ensureConflictDlg() {
    let dlg = document.getElementById('cgConflictDlg');
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = 'cgConflictDlg';
    dlg.innerHTML = `
      <div class="cc-card">
        <div class="cc-head">⚠️ Пересечение по времени</div>
        <div class="cc-both" id="ccList"></div>
        <div class="muted small">«Последняя выигрывает» запрещено — оба дела сохранятся, если решите оставить.</div>
        <div class="cc-btns">
          <button class="btn-main" id="ccForce">Всё равно сохранить</button>
          <button class="btn-ghost" id="ccShift">Сдвинуть на 30 минут</button>
          <button class="btn-ghost" id="ccCancel">Отмена</button>
        </div>
      </div>`;
    document.body.appendChild(dlg);
    return dlg;
  }
  function showConflictDlg(srcDlg, data, conflicts) {
    const dlg = ensureConflictDlg();
    const rows = conflicts.map(c =>
      `<div class="cc-row"><span>⏳</span><b>Уже в плане:</b> ${c.icon || '📌'} ${escapeHtml(c.title)} · ${fmtMin(c.startMin)}–${fmtMin(c.endMin)}</div>`);
    rows.push(`<div class="cc-row"><span>🆕</span><b>Новое:</b> ${data.icon || '📌'} ${escapeHtml(data.title)} · ${fmtMin(data.startMin)}–${fmtMin(data.endMin)}</div>`);
    dlg.querySelector('#ccList').innerHTML = rows.join('');
    dlg.querySelector('#ccForce').onclick = () => { dlg.classList.remove('on'); srcDlg._ccOk = true; saveFromDialog(srcDlg); };
    dlg.querySelector('#ccShift').onclick = () => {
      dlg.classList.remove('on');
      const s = parseHM(srcDlg.querySelector('#evStart').value) + 30;
      const e2 = parseHM(srcDlg.querySelector('#evEnd').value) + 30;
      srcDlg.querySelector('#evStart').value = fmtMin(Math.min(s, H1 * 60 - 15));
      srcDlg.querySelector('#evEnd').value = fmtMin(Math.min(e2, H1 * 60));
      srcDlg.querySelector('#evDurMin').value = e2 - s;
      saveFromDialog(srcDlg);
    };
    dlg.querySelector('#ccCancel').onclick = () => dlg.classList.remove('on');
    dlg.classList.add('on');
  }

  let lastReward = 0;
  function rewardDone(ev) {
    const h = H();
    if (!h) return;
    const now = Date.now();
    if (now - lastReward < 3 * 60000) return; // не чаще раза в 3 минуты — анти-фарм
    lastReward = now;
    const pet = h.getPet && h.getPet();
    if (pet && window.Skills && Skills.addSkill) Skills.addSkill(pet, 'focus', 0.4);
    if (h.addXp) h.addXp(3);
    if (h.logSay) h.logSay('выполнил дело «' + ev.title + '» по плану (+фокус)');
    if (h.save) h.save();
    if (h.renderAll) h.renderAll();
  }

  /* ---------- заметки и статусы (Этап 3, API панели) ---------- */
  function createNote(title) {
    const t = String(title || '').trim();
    if (!t) return null;
    const ev = {
      id: 'n-' + Date.now() + '-' + Math.floor(Math.random() * 999),
      type: 'note', title: t, icon: '📝', desc: '', date: key(todayNoon()),
      startMin: 0, endMin: 0, category: 'free', priority: 'normal', status: 'planned',
      reminder: false, repeat: 'none', color: '#ffe08a', source: 'custom',
    };
    state.events.push(ev);
    save();
    if (window.Planner) Planner.render();
    return ev;
  }

  function removeEvent(id) {
    const ev = state.events.find(x => x.id === id);
    if (!ev) return;
    syncV1(ev, true);
    state.events = state.events.filter(x => x.id !== id);
    save();
    if (window.Planner) Planner.render();
  }

  function setStatus(id, status) {
    const ev = state.events.find(x => x.id === id);
    if (!ev) return;
    ev.status = status;
    save();
    if (status === 'done') rewardDone(ev);
    if (window.Planner) Planner.render();
  }

  /* ---------- публичное API ---------- */
  window.CalendarGrid = {
    state, load, save, renderBody, bindBody, openEditor,
    eventsFor, createNote, removeEvent, setStatus,
    // для тестов
    _internal: { syncFromV1, syncV1, occursOn, repeatObj, isSeries },
  };

  document.addEventListener('DOMContentLoaded', () => {
    load();
    // кнопка «Сетка» уже в viewsBar планировщика; при открытии планировщика
    // Planner.render() сам вызовет CalendarGrid.renderBody через ветку grid
  });
})();

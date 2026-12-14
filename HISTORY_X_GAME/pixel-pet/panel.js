/* =========================================================
   БОКОВОЕ МЕНЮ: подсказки, календарь с автоделами,
   калькулятор, таймер, будильник, забота владельца
   window.Panel
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;
  const el = id => document.getElementById(id);
  const LS_ALARMS = 'tama_alarms_v1';
  const LS_CAL = 'tama_calendar_v1';

  /* ---------- состояние ---------- */
  const st = {
    open: false,
    tool: 'calc',
    calc: { expr: '', result: null },
    timer: { total: 600, left: 600, started: 0, running: false, paused: false, tick: null },
    alarms: [],
    fired: {},
    autoExec: true,
    cal: { month: null, sel: null },
  };

  /* ---------- забота владельца ---------- */
  function ensureCare(pet) {
    if (!pet.care) pet.care = { score: 40, checks: 0, lastCheck: 0, streakDay: '', streak: 0, today: 0, todayDay: '' };
    const c = pet.care;
    const today = dayKey();
    if (c.todayDay !== today) { c.todayDay = today; c.today = 0; }
    return c;
  }

  function dayKey(d = new Date()) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function checkPet() {
    const pet = H().getPet();
    const c = ensureCare(pet);
    c.checks++;
    c.today++;
    c.lastCheck = Date.now();
    const today = dayKey();
    if (c.streakDay !== today) {
      const prev = dayKey(new Date(Date.now() - 86400000));
      c.streak = c.streakDay === prev ? c.streak + 1 : 1;
      c.streakDay = today;
    }
    // забота даёт питомцу тепло, а не механический бонус
    c.score = Math.min(100, c.score + 6);
    H().addStat('mood', 5);
    H().addXp(2);
    H().setFace('happy', 2200);
    H().floatFxAt('#petMover', '💗');
    H().bubble('ты зашёл(ла) — как хорошо 💗');
    H().beep(920, .05);
    if (window.Growth) { Growth.touchAttention(pet, 2); Growth.addHabit(pet, 'social', 2); }
    H().logSay('Владелец проверил питомца — тот почувствовал заботу.');
    if (window.Praise) Praise.fire('care', pet);
    if (c.today === 3) H().toast('Три проверки за день — питомец чувствует внимание 🫶');
    H().save(true);
    H().renderAll();
    render();
  }

  function tickCare(pet, dtSec) {
    const c = ensureCare(pet);
    const hrs = dtSec / 3600;
    // чем дольше не проверяли, тем сильнее падает чувство заботы
    const idleH = (Date.now() - (c.lastCheck || 0)) / 3600000;
    if (idleH > 3) c.score = Math.max(0, c.score - hrs * 1.6);
    else c.score = Math.min(100, c.score + hrs * 0.4);
    // мало проверок → питомец скучает
    if (c.score < 25 && Math.random() < 0.003) {
      H().bubble('скучаю по тебе…');
      H().addStat('mood', -1);
    }
  }

  /* =========================================================
     КАЛЬКУЛЯТОР
     ========================================================= */
  function calcPress(key) {
    const c = st.calc;
    if (key === 'C') { c.expr = ''; c.result = null; }
    else if (key === 'del') c.expr = c.expr.slice(0, -1);
    else if (key === '=') {
      const v = safeEval(c.expr);
      c.result = v;
      c.expr = v === null ? c.expr : String(v);
      H().beep(760, .05);
    } else {
      if (c.result !== null) { c.expr = ''; c.result = null; }
      c.expr += key;
    }
    renderCalc();
  }

  function safeEval(expr) {
    if (!expr || !/^[\d+\-*/().\s]+$/.test(expr)) return null;
    try {
      // балансировка скобок
      const open = (expr.match(/\(/g) || []).length, close = (expr.match(/\)/g) || []).length;
      const fixed = expr + ')'.repeat(Math.max(0, open - close));
      const val = Function('"use strict";return (' + fixed + ')')();
      if (!isFinite(val)) return '∞';
      return Math.round(val * 1e8) / 1e8;
    } catch (e) { return null; }
  }

  function renderCalc() {
    const d = el('calcDisp');
    if (!d) return;
    d.textContent = st.calc.expr || '0';
    d.classList.toggle('res', st.calc.result !== null);
  }

  /* =========================================================
     ТАЙМЕР ОБРАТНОГО ОТСЧЁТА
     ========================================================= */
  function timerStart(mins) {
    const t = st.timer;
    const m = Math.max(1, Math.min(180, +mins || 10));
    t.total = m * 60; t.left = t.total; t.started = Date.now(); t.running = true; t.paused = false;
    clearInterval(t.tick);
    t.tick = setInterval(timerStep, 250);
    renderTimerTool();
    H().toast(`⏱ Таймер на ${m} мин`);
  }

  function timerStep() {
    const t = st.timer;
    if (!t.running || t.paused) return;
    t.left = Math.max(0, t.total - Math.floor((Date.now() - t.started) / 1000));
    renderTimerTool();
    if (t.left <= 0) {
      clearInterval(t.tick);
      t.running = false;
      H().melody([880, 1046, 1318, 1046]);
      H().toast('⏱ Время вышло!');
      H().bubble('время вышло ⏱');
      H().logSay('Таймер из меню закончился.');
      H().setFace('happy', 2500);
    }
  }

  function timerPause() {
    const t = st.timer;
    if (!t.running) return;
    if (!t.paused) { t.paused = true; t.pauseAt = Date.now(); }
    else { t.started += Date.now() - t.pauseAt; t.paused = false; }
    renderTimerTool();
  }

  function timerReset() {
    const t = st.timer;
    clearInterval(t.tick);
    t.running = false; t.paused = false;
    t.left = t.total;
    renderTimerTool();
  }

  function fmt(sec) {
    const m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderTimerTool() {
    const d = el('timerDisp');
    if (!d) return;
    d.textContent = fmt(st.timer.left);
    d.classList.toggle('run', st.timer.running && !st.timer.paused);
    const p = el('timerPause');
    if (p) p.textContent = st.timer.paused ? '▶ Продолжить' : '⏸ Пауза';
  }

  /* =========================================================
     БУДИЛЬНИК
     ========================================================= */
  function loadAlarms() {
    try { st.alarms = JSON.parse(localStorage.getItem(LS_ALARMS) || '[]') || []; } catch (e) { st.alarms = []; }
  }
  function saveAlarms() {
    try { localStorage.setItem(LS_ALARMS, JSON.stringify(st.alarms)); } catch (e) {}
  }

  function addAlarm() {
    const t = el('alarmTime').value || '08:00';
    const label = (el('alarmLabel').value || '').trim();
    if (st.alarms.some(a => a.time === t)) { H().toast('Такой будильник уже есть'); return; }
    st.alarms.push({ time: t, label: label || 'Пора вставать', on: true });
    st.alarms.sort((a, b) => a.time.localeCompare(b.time));
    saveAlarms();
    renderAlarms();
    H().toast(`⏰ Будильник на ${t}`);
    H().beep(700, .05);
  }

  function toggleAlarm(i) {
    st.alarms[i].on = !st.alarms[i].on;
    saveAlarms(); renderAlarms();
  }

  function delAlarm(i) {
    st.alarms.splice(i, 1);
    saveAlarms(); renderAlarms();
  }

  function renderAlarms() {
    const host = el('alarmList');
    if (!host) return;
    host.innerHTML = st.alarms.length ? st.alarms.map((a, i) => `
      <div class="alarm${a.on ? '' : ' off'}">
        <span class="al-time">${a.time}</span>
        <span class="al-lb">${a.label}</span>
        <button class="pmini" data-alarm-toggle="${i}">${a.on ? '🔔' : '🔕'}</button>
        <button class="pmini del" data-alarm-del="${i}">✕</button>
      </div>`).join('') : '<div class="muted small">Пока нет будильников</div>';
    host.querySelectorAll('[data-alarm-toggle]').forEach(b => b.onclick = () => toggleAlarm(+b.dataset.alarmToggle));
    host.querySelectorAll('[data-alarm-del]').forEach(b => b.onclick = () => delAlarm(+b.dataset.alarmDel));
  }

  function alarmTick() {
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const key = dayKey() + ' ' + hhmm;
    if (st.fired[key]) return;
    const hit = st.alarms.find(a => a.on && a.time === hhmm);
    if (!hit) return;
    st.fired[key] = true;
    ring(hit);
  }

  function ring(alarm) {
    H().melody([1046, 880, 1046, 880, 1318]);
    H().bubble('⏰ ' + (alarm.label || 'будильник'));
    H().modal('⏰ Будильник: ' + alarm.time,
      `${alarm.label || 'Пора вставать'}<br><br><span class="muted small">Что сделаем?</span>`,
      [
        { label: 'Разбудить', primary: true, onClick: () => {
          const pet = H().getPet();
          if (pet.sleeping) { pet.sleeping = false; pet.sleepStart = 0; H().logSay('Будильник разбудил питомца.'); H().renderAll(); H().bubble('доброе утро!'); }
          else H().toast('Питомец и так не спит');
        } },
        { label: 'Покормить', onClick: () => { H().addStat('hunger', 16); H().addStat('mood', 3); H().logSay('Будильник: завтрак по расписанию.'); H().renderAll(); } },
        { label: 'Отложить 5 мин', onClick: () => {
          const d = new Date(Date.now() + 5 * 60000);
          st.alarms.push({ time: String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), label: (alarm.label || '') + ' (отложен)', on: true });
          saveAlarms(); renderAlarms();
        } },
      ]);
    H().logSay('Сработал будильник ' + alarm.time + '.');
  }

  /* =========================================================
     КАЛЕНДАРЬ С АВТОИСПОЛНЕНИЕМ
     ========================================================= */
  function plan() {
    if (window.Planner) return Planner.state.plan;
    return {};
  }

  function openCalendar() {
    if (window.Planner) Planner.seed(7);
    st.cal.month = st.cal.month || new Date();
    el('calendarOverlay').classList.add('on');
    renderCalendar();
  }
  function closeCalendar() { el('calendarOverlay').classList.remove('on'); }

  function offsetOf(d) {
    const a = new Date(); a.setHours(12, 0, 0, 0);
    const b = new Date(d); b.setHours(12, 0, 0, 0);
    return Math.round((b - a) / 86400000);
  }

  function itemsOfOffset(off) {
    if (!window.Planner) return [];
    return Planner.itemsFor(off);
  }

  function renderCalendar() {
    const body = el('calendarBody');
    if (!body) return;
    const m = st.cal.month;
    const year = m.getFullYear(), month = m.getMonth();
    const first = new Date(year, month, 1);
    const startDow = (first.getDay() + 6) % 7;         // пн = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    const dows = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

    let cells = '';
    for (let i = 0; i < startDow; i++) cells += '<div class="cal-cell empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const off = offsetOf(date);
      const items = itemsOfOffset(off);
      const done = items.filter(i => i.done).length;
      const isToday = off === 0;
      const selected = st.cal.sel != null && offsetOf(st.cal.sel) === off;
      cells += `<div class="cal-cell${isToday ? ' today' : ''}${selected ? ' sel' : ''}${items.length ? ' has' : ''}" data-day="${d}">
        <span class="cal-num">${d}</span>
        ${items.length ? `<span class="cal-dots">${items.slice(0, 4).map(i => {
          const k = (window.Planner && Planner.kinds[i.kind]) || { icon: '•' };
          return `<i class="${i.done ? 'done' : ''}">${k.icon}</i>`;
        }).join('')}</span>` : ''}
        ${items.length ? `<span class="cal-cnt">${done}/${items.length}</span>` : ''}
      </div>`;
    }

    const sel = st.cal.sel;
    const selItems = sel ? itemsOfOffset(offsetOf(sel)) : [];

    body.innerHTML = `
      <div class="cook-head">📅 Календарь дел <span class="muted small">${st.autoExec ? 'автоисполнение вкл' : 'автоисполнение выкл'}</span>
        <button class="fit-close" id="calX">✕</button></div>
      <div class="cal-nav">
        <button class="pmini" id="calPrev">←</button>
        <b>${monthNames[month]} ${year}</b>
        <button class="pmini" id="calNext">→</button>
      </div>
      <div class="cal-dows">${dows.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="cal-grid">${cells}</div>
      <button class="btn ${st.autoExec ? 'primary' : ''}" id="calAuto">${st.autoExec ? '🤖 Автоисполнение включено' : '🤖 Включить автоисполнение'}</button>
      <div class="muted small">Когда дело наступает по времени, питомец выполняет его сам: ест, спит, занимается, убирает. Выполнение видно в дневнике.</div>
      ${sel ? `<div class="cal-day">
        <div class="cal-day-h">${sel.getDate()}.${sel.getMonth() + 1} — ${selItems.length} дел</div>
        <div class="cal-items">${selItems.length ? selItems.map(i => {
          const k = (window.Planner && Planner.kinds[i.kind]) || { icon: '•', name: i.kind };
          return `<div class="cal-item${i.done ? ' done' : ''}">
            <span>${String(i.hour).padStart(2, '0')}:00</span><span>${k.icon} ${k.name}</span>
            <button class="pmini" data-cal-done="${i.hour}">${i.done ? '↺' : '✓'}</button>
          </div>`;
        }).join('') : '<div class="muted small">На этот день дел нет</div>'}</div>
        <div class="cook-actions">
          <button class="btn" id="calTemplate">Заполнить шаблоном</button>
          <button class="btn" id="calPlanner">Открыть планировщик</button>
        </div>
      </div>` : '<div class="muted small">Нажмите на день, чтобы увидеть дела</div>'}`;

    el('calX').onclick = closeCalendar;
    el('calPrev').onclick = () => { st.cal.month = new Date(year, month - 1, 1); renderCalendar(); };
    el('calNext').onclick = () => { st.cal.month = new Date(year, month + 1, 1); renderCalendar(); };
    el('calAuto').onclick = () => {
      st.autoExec = !st.autoExec;
      H().toast(st.autoExec ? 'Автоисполнение включено 🤖' : 'Автоисполнение выключено');
      renderCalendar(); render();
    };
    body.querySelectorAll('[data-day]').forEach(c => {
      c.onclick = () => {
        st.cal.sel = new Date(year, month, +c.dataset.day);
        renderCalendar();
      };
    });
    body.querySelectorAll('[data-cal-done]').forEach(b => {
      b.onclick = () => {
        const off = offsetOf(st.cal.sel);
        const items = itemsOfOffset(off);
        const it = items.find(i => i.hour === +b.dataset.calDone);
        if (it) { Planner.toggleDone(off, it.hour); renderCalendar(); }
      };
    });
    const tpl = el('calTemplate');
    if (tpl) tpl.onclick = () => {
      const off = offsetOf(st.cal.sel);
      Planner.ensureDay(off);
      Planner.open(); Planner.close();
      // заполняем шаблоном нужный день
      const day = Planner.ensureDay(off);
      if (!Object.keys(day.items).length) {
        const t = Planner.template || [];
        t.forEach(x => { day.items[x.h] = { kind: x.kind, done: false }; });
        day.filled = true;
        try { localStorage.setItem('tama_planner_v1', JSON.stringify({ plan: Planner.state.plan })); } catch (e) {}
      }
      H().toast('День заполнен шаблоном');
      renderCalendar();
    };
    const pbtn = el('calPlanner');
    if (pbtn) pbtn.onclick = () => { closeCalendar(); Planner.open(); };
  }

  /* ---------- автоисполнение дел ---------- */
  function execKind(pet, kind) {
    const ok = { kind, text: '' };
    switch (kind) {
      case 'breakfast': case 'lunch': case 'dinner':
        if (pet.stats.hunger < 92) { H().addStat('hunger', 16); H().addStat('mood', 2); ok.text = 'поел(а) по плану'; }
        else { ok.text = 'не голоден(на) — пропустил(а) приём'; }
        break;
      case 'cook': H().addStat('hunger', 12); ok.text = 'приготовил(а) обед'; break;
      case 'sleep': case 'nap':
        pet.sleeping = true; pet.sleepStart = Date.now(); ok.text = 'лёг(ла) спать по плану';
        document.getElementById('scene')?.classList.add('sleeping');
        break;
      case 'fitness':
        H().addStat('energy', -4); H().addStat('mood', 3);
        if (window.Growth) { Growth.healthy(pet, 3, -4); Growth.addHabit(pet, 'fitness', 8); }
        ok.text = 'сделал(а) зарядку'; break;
      case 'yoga':
        H().addStat('energy', 2);
        if (window.Growth) { Growth.healthy(pet, 2, -6); Growth.addHabit(pet, 'yoga', 8); }
        ok.text = 'подышал(а) в йоге'; break;
      case 'meditate':
        if (window.Growth) Growth.healthy(pet, 1, -8);
        H().addStat('mood', 3); ok.text = 'помедитировал(а)'; break;
      case 'clean': case 'cleanup':
        if (window.House) {
          const h = House.ensure(pet);
          Object.keys(h.dirt).forEach(k => { h.dirt[k] = Math.max(0, h.dirt[k] - 45); });
          if (window.Growth) Growth.addHabit(pet, 'discipline', 10);
        }
        if (window.House && (pet.poops || []).length) House.sweepPoops(pet);
        H().addStat('clean', 18); ok.text = 'убрался(ась)'; break;
      case 'wash': H().addStat('clean', 22); ok.text = 'помылся(ась)'; break;
      case 'school':
        if (window.Skills) { Skills.addSkill(pet, 'logic', 2); Skills.addSkill(pet, 'memory', 2); }
        H().addXp(6); ok.text = 'позанимался(ась) в школе'; break;
      case 'internet':
        if (window.Skills) Skills.addSkill(pet, 'focus', 2);
        H().addXp(4); ok.text = 'поучился(ась) в интернете'; break;
      case 'play':
        if (window.Skills) Skills.addSkill(pet, 'creativity', 1);
        H().addStat('mood', 4); ok.text = 'поиграл(а)'; break;
      case 'walk': H().addStat('mood', 5); H().addCoins(2); ok.text = 'погулял(а)'; break;
      case 'friend': H().addStat('mood', 4); if (window.Growth) Growth.addHabit(pet, 'social', 4); ok.text = 'пообщался(ась) с другом'; break;
      case 'work':
        if (pet.career && pet.career.job) { H().addCoins(8); H().addXp(5); ok.text = 'отработал(а) смену'; }
        else { H().addCoins(3); ok.text = 'подработал(а) немного'; }
        break;
      case 'net': H().addCoins(6); ok.text = 'поработал(а) над проектом'; break;
      case 'family': H().addStat('mood', 5); ok.text = 'провёл(а) время с семьёй'; break;
      default: ok.text = 'отдохнул(а)'; H().addStat('mood', 1);
    }
    return ok;
  }

  let lastAutoScan = 0;
  function autoExecScan() {
    if (!st.autoExec || !window.Planner) return;
    const pet = H().getPet();
    if (pet.sleeping) return;
    const nowMs = Date.now();
    if (nowMs - lastAutoScan < 20000) return;
    lastAutoScan = nowMs;
    const hourNow = new Date().getHours();
    const items = Planner.itemsFor(0);
    const due = items.filter(i => !i.done && i.hour <= hourNow && i.hour >= hourNow - 2 && i.kind !== 'sleep');
    if (!due.length) return;
    const it = due[0];
    const r = execKind(pet, it.kind);
    Planner.toggleDone(0, it.hour);
    const k = Planner.kinds[it.kind] || { icon: '•', name: it.kind };
    H().logSay(`Автодело (${String(it.hour).padStart(2, '0')}:00 ${k.name}): ${r.text}.`);
    if (window.Journal) Journal.add(`Автодело: ${k.icon} ${k.name} — ${r.text}`, { icon: '🤖' });
    H().toast(`🤖 ${r.text}`);
    H().floatFxAt('#petMover', k.icon);
    H().save(true);
    H().renderAll();
  }

  /* =========================================================
     БОКОВОЕ МЕНЮ: РЕНДЕР
     ========================================================= */
  function openSidebar() {
    st.open = true;
    // ящики взаимно исключают друг друга
    if (window.Planner) Planner.close();
    el('sidebar').classList.add('on');
    el('sbBackdrop').classList.add('on');
    const e = el('edgeLeft'); if (e) e.classList.add('on');
    render();
    H().beep(600, .04);
  }
  function closeSidebar() {
    st.open = false;
    el('sidebar').classList.remove('on');
    el('sbBackdrop').classList.remove('on');
    const e = el('edgeLeft'); if (e) e.classList.remove('on');
  }

  function setTool(tool) {
    st.tool = tool;
    try { localStorage.setItem('tama_tool_tab', tool); } catch (e) {}
    document.querySelectorAll('.sb-tab').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
    ['calc', 'timer', 'alarm'].forEach(t => {
      const box = el('tool' + t.charAt(0).toUpperCase() + t.slice(1));
      if (box) box.style.display = t === tool ? 'block' : 'none';
    });
    if (tool === 'timer') renderTimerTool();
    if (tool === 'alarm') renderAlarms();
  }

  function render() {
    const pet = H().getPet();
    if (!pet) return;
    if (window.Planner) Planner.seed(3);
    const c = ensureCare(pet);

    // подсказки
    const hintsHost = el('sbHints');
    if (hintsHost && window.Hints) {
      const list = Hints.gather(pet).slice(0, 3);
      hintsHost.innerHTML = list.length ? list.map(h => `
        <div class="sb-hint">
          <span class="hint-ic">${h.icon}</span>
          <span class="hint-tx">${h.text}</span>
          ${h.act ? `<button class="pmini hint-go" data-hint-act="${h.act}">›</button>` : ''}
        </div>`).join('') : '<div class="muted small">✨ Всё в порядке</div>';
      hintsHost.querySelectorAll('[data-hint-act]').forEach(b => b.onclick = () => { closeSidebar(); Hints.run(b.dataset.hintAct); });
    }

    // мини-план
    const planHost = el('sbPlanMini');
    if (planHost && window.Planner) {
      const cc = Planner.completion(0);
      const items = Planner.itemsFor(0).filter(i => !i.done).slice(0, 3);
      planHost.innerHTML = `
        <div class="sb-plan-row">🗓 Сегодня: <b>${cc.done}/${cc.total}</b></div>
        <div class="pbar"><b style="width:${cc.pct}%"></b></div>
        ${items.map(i => {
          const k = Planner.kinds[i.kind] || { icon: '•', name: i.kind };
          return `<div class="sb-plan-item">${String(i.hour).padStart(2, '0')}:00 ${k.icon} ${k.name}</div>`;
        }).join('') || '<div class="muted small">всё сделано ✨</div>'}`;
    }

    // забота
    const careHost = el('sbCare');
    if (careHost) {
      const idleH = Math.round((Date.now() - (c.lastCheck || 0)) / 3600000);
      careHost.innerHTML = `
        <div class="sb-care-row"><span>🫶 Забота владельца</span><b>${Math.round(c.score)}%</b></div>
        <div class="pbar"><b style="width:${c.score}%;background:linear-gradient(90deg,#ff9ecd,#ffd166)"></b></div>
        <div class="muted small">проверок сегодня: ${c.today} · подряд дней: ${c.streak}
          ${c.lastCheck ? ` · давно: ${idleH} ч` : ''}</div>`;
    }

    // учебник
    const bp = el('sbBookProgress');
    if (bp && window.Textbook) {
      const pr = Textbook.progress(pet);
      bp.innerHTML = `пройдено ${pr.done} из ${pr.total} уроков (${pr.subjects} предметов)
        <div class="pbar"><b style="width:${pr.pct}%;background:linear-gradient(90deg,#8fe3ff,#7ce38b)"></b></div>`;
    }
  }

  /* ---------- привязка ---------- */
  function bind() {
    const open = el('sbOpen');
    if (open) open.onclick = () => st.open ? closeSidebar() : openSidebar();
    const close = el('sbClose');
    if (close) close.onclick = closeSidebar;
    const bd = el('sbBackdrop');
    if (bd) bd.onclick = closeSidebar;

    // видимые краешки выдвижных ящиков управляются из drawers.js
    // (тап/перетаскивание); если тот файл не загрузился — простой тап-фолбэк
    if (!window.__edgeTabsBound) {
      const eLf = el('edgeLeft');
      if (eLf) eLf.onclick = () => st.open ? closeSidebar() : openSidebar();
      const eRf = el('edgeRight');
      if (eRf) eRf.onclick = () => {
        if (!window.Planner) return;
        const o = el('plannerOverlay');
        if (o && o.classList.contains('on')) Planner.close();
        else Planner.open();
      };
    }

    document.querySelectorAll('.sb-tab').forEach(b => b.onclick = () => setTool(b.dataset.tool));

    document.querySelectorAll('[data-c]').forEach(b => {
      b.onclick = () => { calcPress(b.dataset.c); H().beep(620, .03); };
    });

    document.addEventListener('keydown', e => {
      if (!st.open) return;
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (e.key === 'Escape') { closeSidebar(); return; }
      if (st.tool !== 'calc') return;
      const k = e.key;
      if (/^[0-9+\-*/().]$/.test(k)) { calcPress(k); e.preventDefault(); }
      else if (k === 'Enter') { calcPress('='); e.preventDefault(); }
      else if (k === 'Backspace') { calcPress('del'); e.preventDefault(); }
    });

    const tStart = el('timerStart');
    if (tStart) tStart.onclick = () => timerStart(el('timerMin').value);
    const tPause = el('timerPause');
    if (tPause) tPause.onclick = timerPause;
    const tReset = el('timerReset');
    if (tReset) tReset.onclick = timerReset;
    document.querySelectorAll('[data-tmin]').forEach(b => b.onclick = () => {
      el('timerMin').value = b.dataset.tmin;
      timerStart(b.dataset.tmin);
    });

    const aAdd = el('alarmAdd');
    if (aAdd) aAdd.onclick = addAlarm;
    const aLabel = el('alarmLabel');
    if (aLabel) aLabel.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); addAlarm(); }
    });
    const tMin = el('timerMin');
    if (tMin) tMin.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); timerStart(tMin.value); }
    });

    document.querySelectorAll('[data-sb]').forEach(b => b.onclick = () => {
      const k = b.dataset.sb;
      if (k === 'calendar') openCalendar();
      if (k === 'check') checkPet();
      if (k === 'book') { closeSidebar(); Textbook.open(); }
      if (k === 'tour') { closeSidebar(); Helper.openHelp('tour'); }
      if (k === 'glossary') { closeSidebar(); Helper.openHelp('glossary'); }
    });

    loadAlarms();
    renderAlarms();
    let savedTool = 'calc';
    try { savedTool = localStorage.getItem('tama_tool_tab') || 'calc'; } catch (e) {}
    setTool(['calc', 'timer', 'alarm'].includes(savedTool) ? savedTool : 'calc');
    renderCalc();
    renderTimerTool();
    setInterval(alarmTick, 15000);
    setInterval(() => { if (st.timer.running) renderTimerTool(); }, 1000);
    setInterval(autoExecScan, 10000);
  }

  window.Panel = {
    state: st,
    open: openSidebar,
    close: closeSidebar,
    render,
    checkPet,
    tickCare,
    autoExecScan,
    openCalendar,
    closeCalendar,
    calcPress,
    safeEval,
    timerStart,
    timerPause,
    timerReset,
    addAlarm: (time, label) => { el('alarmTime') && (el('alarmTime').value = time); el('alarmLabel') && (el('alarmLabel').value = label || ''); addAlarm(); },
    alarms: () => st.alarms,
    ensureCare,
    execKind,
    _bind: bind,
  };

  function init() {
    if (!H() || !H().getPet || !H().getPet()) return setTimeout(init, 300);
    bind();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

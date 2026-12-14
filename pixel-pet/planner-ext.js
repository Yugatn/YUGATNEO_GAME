/* =========================================================
   PLANNER EXT — шаблоны и анализ выполнения (ТЗ §7.4, Этап 8)
   window.PlannerExt
   - пресеты шаблонов дня (утро/учёба/работа/отдых/спорт/вечер/полный);
   - пользовательские шаблоны (сохранить текущий день);
   - применение к дню или ко всей неделе;
   - анализ выполнения за 7 дней (проценты, серия, лучший день) — без наказаний.
   ========================================================= */
(function () {
  'use strict';
  const TPL_KEY = 'tama_planner_templates_v1';
  const P = () => window.Planner;
  const H = () => window.TamaHooks;

  /* ---------- пресеты шаблонов дня (час → дело из KINDS) ---------- */
  const PRESETS = {
    morning: { name: '🌅 Утро', items: { 7: 'free', 8: 'breakfast', 9: 'fitness' } },
    school: {
      name: '🎒 Учёба', items: {
        8: 'breakfast', 9: 'fitness', 10: 'school', 12: 'lunch', 13: 'internet',
        15: 'walk', 17: 'play', 18: 'dinner', 20: 'meditate', 22: 'sleep',
      },
    },
    work: {
      name: '💼 Работа', items: {
        8: 'breakfast', 9: 'work', 12: 'lunch', 13: 'work', 16: 'clean',
        18: 'dinner', 19: 'family', 21: 'wash', 22: 'sleep',
      },
    },
    rest: {
      name: '🏖 Отдых', items: {
        9: 'breakfast', 10: 'play', 12: 'lunch', 13: 'walk', 15: 'friend',
        18: 'dinner', 19: 'family', 20: 'meditate', 22: 'sleep',
      },
    },
    sport: {
      name: '💪 Спорт', items: {
        8: 'breakfast', 9: 'fitness', 10: 'yoga', 12: 'lunch', 15: 'walk',
        17: 'fitness', 18: 'dinner', 21: 'wash', 22: 'sleep',
      },
    },
    usual: {
      name: '📋 Обычный день', items: {
        8: 'breakfast', 9: 'free', 12: 'lunch', 13: 'free', 15: 'walk',
        18: 'dinner', 20: 'meditate', 22: 'sleep',
      },
    },
    weekend: {
      name: '🌤 Выходной', items: {
        9: 'breakfast', 10: 'play', 12: 'lunch', 13: 'walk', 15: 'friend',
        18: 'dinner', 19: 'family', 21: 'wash', 22: 'sleep',
      },
    },
    family: {
      name: '👨‍👩‍👧 Семейный', items: {
        8: 'breakfast', 10: 'family', 12: 'lunch', 13: 'walk', 15: 'play',
        18: 'dinner', 19: 'family', 20: 'meditate', 22: 'sleep',
      },
    },
    evening: { name: '🌙 Вечер', items: { 18: 'dinner', 19: 'family', 20: 'meditate', 21: 'wash', 22: 'sleep' } },
    full: { name: '🗓 Полный день', items: null }, // = Planner.template
  };

  function presetItems(id) {
    if (id === 'full') {
      const out = {};
      (P().template || []).forEach(t => { out[t.h] = t.kind; });
      return out;
    }
    return PRESETS[id] ? PRESETS[id].items : null;
  }

  /* ---------- пользовательские шаблоны ---------- */
  function userTemplates() {
    try {
      const raw = JSON.parse(localStorage.getItem(TPL_KEY) || '{}');
      return raw.user || [];
    } catch (e) { return []; }
  }
  function saveUserTemplates(list) {
    try { localStorage.setItem(TPL_KEY, JSON.stringify({ user: list })); } catch (e) { /* noop */ }
  }

  /* ---------- применение шаблона ---------- */
  function applyItems(offset, items) {
    const pl = P();
    if (!pl) return;
    // очистка дня
    pl.itemsFor(offset).forEach(it => pl.setItem(offset, it.hour, null));
    Object.entries(items).forEach(([h, kind]) => {
      if (pl.kinds[kind]) pl.setItem(offset, +h, kind);
    });
  }
  function applyPreset(id, toWeek) {
    const items = presetItems(id);
    if (!items) return;
    const n = toWeek ? 7 : 1;
    for (let i = 0; i < n; i++) applyItems(i, items);
    if (P()) P().render();
  }
  function saveCustomFromDay(name, offset) {
    const pl = P();
    if (!pl) return;
    const items = {};
    pl.itemsFor(offset || 0).forEach(it => { items[it.hour] = it.kind; });
    if (!Object.keys(items).length) return false;
    const list = userTemplates();
    list.push({ id: 'u-' + Date.now(), name: name || ('Мой шаблон ' + (list.length + 1)), items });
    saveUserTemplates(list);
    return true;
  }
  function deleteCustom(id) {
    saveUserTemplates(userTemplates().filter(t => t.id !== id));
  }

  /* ---------- анализ выполнения ---------- */
  function analysis() {
    const pl = P();
    const days = [];
    let total = 0, done = 0;
    const dayNames = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    for (let off = -6; off <= 0; off++) {
      const c = pl.completion(off);
      const d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() + off);
      days.push({ off, name: dayNames[d.getDay()], date: d.getDate(), ...c });
      total += c.total;
      done += c.done;
    }
    const pct = total ? Math.round(done / total * 100) : 0;
    const best = days.reduce((a, b) => (b.pct > (a ? a.pct : -1) ? b : a), null);
    // серия дней с ≥60% (сегодня назад)
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].pct >= 60) streak++;
      else break;
    }
    return { days, total, done, pct, best, streak };
  }

  /* ---------- диалоги ---------- */
  function dialogShell(id, title) {
    let dlg = document.getElementById(id);
    if (dlg) return dlg;
    dlg = document.createElement('div');
    dlg.id = id;
    dlg.className = 'cg-dialog';
    dlg.innerHTML = `
      <div class="cg-dlg-inner">
        <div class="cook-head">${title} <button class="fit-close" data-close>✕</button></div>
        <div class="dlg-body"></div>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').onclick = () => dlg.classList.remove('on');
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
    return dlg;
  }

  function openTemplates() {
    const dlg = dialogShell('tplDialog', '🧩 Шаблоны дня');
    const body = dlg.querySelector('.dlg-body');
    const toWeek = { v: false };

    function renderList() {
      const presets = Object.entries(PRESETS)
        .map(([id, p]) => `<button class="chip tpl-preset" data-id="${id}">${p.name}</button>`).join('');
      const user = userTemplates()
        .map(t => `<button class="chip tpl-user" data-id="${t.id}">${escapeHtml(t.name)}</button>
                   <button class="chip tpl-del" data-del="${t.id}" title="Удалить">🗑</button>`).join('');
      body.innerHTML = `
        <div class="muted small">Шаблон заполняет день распорядком. Ничего не наказывается — просто план.</div>
        <label class="cg-lbl">Готовые шаблоны</label>
        <div class="tpl-row">${presets}</div>
        <label class="cg-lbl">Мои шаблоны</label>
        <div class="tpl-row">${user || '<span class="muted small">пока нет</span>'}</div>
        <label class="cg-check"><input type="checkbox" id="tplWeek"> 🗓 Применить ко всей неделе (7 дней)</label>
        <label class="cg-lbl">Сохранить текущий день как шаблон</label>
        <div class="tpl-row">
          <input id="tplName" class="cg-input" style="flex:1" maxlength="30" placeholder="Название шаблона">
          <button class="btn-main" id="tplSave">💾</button>
        </div>
        <div class="muted small" id="tplStatus"></div>`;

      body.querySelector('#tplWeek').checked = toWeek.v;
      body.querySelector('#tplWeek').onchange = (e) => { toWeek.v = e.target.checked; };
      body.querySelectorAll('.tpl-preset').forEach(b => {
        b.onclick = () => {
          applyPreset(b.dataset.id, toWeek.v);
          body.querySelector('#tplStatus').textContent =
            '✅ Шаблон «' + PRESETS[b.dataset.id].name + '» применён' + (toWeek.v ? ' ко всей неделе' : '');
        };
      });
      body.querySelectorAll('.tpl-user').forEach(b => {
        b.onclick = () => {
          const t = userTemplates().find(x => x.id === b.dataset.id);
          if (!t) return;
          const n = toWeek.v ? 7 : 1;
          for (let i = 0; i < n; i++) applyItems(i, t.items);
          P().render();
          body.querySelector('#tplStatus').textContent = '✅ Шаблон «' + t.name + '» применён';
        };
      });
      body.querySelectorAll('.tpl-del').forEach(b => {
        b.onclick = () => {
          deleteCustom(b.dataset.del);
          renderList();
        };
      });
      body.querySelector('#tplSave').onclick = () => {
        const name = body.querySelector('#tplName').value.trim();
        if (saveCustomFromDay(name, 0)) {
          renderList();
          body.querySelector('#tplStatus').textContent = '✅ Шаблон сохранён';
        } else {
          body.querySelector('#tplStatus').textContent = '⚠ День пуст — нечего сохранять';
        }
      };
    }
    renderList();
    dlg.classList.add('on');
  }

  /* ---------- план-факт (ТЗ §17, Этап 8) ----------
     Срезы день/неделя/месяц: план (минуты дел) vs факт (журнал план/факт),
     распределение по категориям. Информативно БЕЗ давления: без оценок,
     штрафов и «серий успеха» — только понимание привычек.
     Считаются ПОЛЬЗОВАТЕЛЬСКИЕ дела (слоты «Распорядка» — фоновый слой). */
  function planFact(period) {
    const g = window.CalendarGrid;
    const pl = P();
    const dayCount = period === 'day' ? 1 : period === 'week' ? 7 : 28;
    const now = new Date(); now.setHours(12, 0, 0, 0);
    const keyOf = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    const dayNames = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
    const buckets = [];
    for (let i = dayCount - 1; i >= 0; i--) {
      const d = new Date(now.getTime());
      d.setDate(d.getDate() - i);
      buckets.push({
        dateKey: keyOf(d), name: dayNames[d.getDay()], day: d.getDate(),
        planMin: 0, factMin: 0, done: 0, missed: 0,
      });
    }
    const byCat = {};
    const catOf = (id, cat) => {
      const k = id || cat || 'other';
      if (!byCat[k]) {
        let name = 'Прочее', icon = '📌';
        const act = window.PlannerActions && PlannerActions.get && PlannerActions.get(id);
        if (act) { name = act.name; icon = act.icon || '📌'; }
        else if (pl && pl.kinds && pl.kinds[cat]) { name = pl.kinds[cat].name; icon = pl.kinds[cat].icon || '📌'; }
        byCat[k] = { id: k, name, icon, planMin: 0, factMin: 0, done: 0 };
      }
      return byCat[k];
    };
    // ПЛАН: суммы длительностей дел по дням (серии считаются каждое вхождение)
    if (g && g.eventsFor) {
      buckets.forEach(b => {
        const p = b.dateKey.split('-').map(Number);
        const dObj = new Date(p[0], p[1] - 1, p[2], 12);
        g.eventsFor(dObj).forEach(e => {
          if (e.source === 'v1') return; // слоты «Распорядка» — фон, не в счёте
          const t = e.type || 'event';
          if (t === 'note') return;
          if ((e.status || 'planned') === 'cancelled') return;
          const m = e.durationMin != null ? e.durationMin : (e.endMin || 0) - (e.startMin || 0);
          b.planMin += m;
          catOf(e.actionId, e.category).planMin += m;
        });
      });
    }
    // ФАКТ: журнал план/факт (kind 'done' — факт, 'missed' — пропуски)
    const hist = (window.PlannerSchedule && PlannerSchedule.histLoad) ? PlannerSchedule.histLoad() : { log: [] };
    (hist.log || []).forEach(l => {
      if (l.ts == null) return;
      const b = buckets.find(x => x.dateKey === keyOf(new Date(l.ts)));
      if (!b) return;
      if (l.kind === 'done') {
        const m = l.factMin != null ? l.factMin : (l.planMin || 0);
        b.factMin += m; b.done++;
        const c = catOf(l.cat, null);
        c.factMin += m; c.done++;
      } else if (l.kind === 'missed') {
        b.missed++;
      }
    });
    let totalPlan = 0, totalFact = 0, doneCount = 0, missedCount = 0;
    buckets.forEach(b => {
      totalPlan += b.planMin; totalFact += b.factMin;
      doneCount += b.done; missedCount += b.missed;
    });
    const cats = Object.values(byCat)
      .sort((x, y) => (y.factMin - x.factMin) || (y.planMin - x.planMin));
    return {
      period, days: buckets,
      totalPlanMin: totalPlan, totalFactMin: totalFact,
      doneCount, missedCount, byCat: cats,
    };
  }

  function openAnalysis() {
    const dlg = dialogShell('anDialog', '📊 Анализ выполнения');
    const body = dlg.querySelector('.dlg-body');
    let period = 'week';
    const periodName = { day: 'День', week: 'Неделя', month: 'Месяц' };
    function render() {
      const a = analysis();
      const pf = planFact(period);
      const rows7 = a.days.map(d => `
        <div class="an-row">
          <span>${d.name} ${d.date}</span>
          <span class="an-bar"><b style="width:${d.pct}%"></b></span>
          <span>${d.done}/${d.total} · ${d.pct}%</span>
        </div>`).join('');
      // столбики «план vs факт»: день/неделя — по дням, месяц — по неделям
      let bars = [], barsLabel = 'по дням';
      if (period === 'month') {
        barsLabel = 'по неделям';
        for (let w = 0; w < 4; w++) {
          const chunk = pf.days.slice(w * 7, w * 7 + 7);
          if (!chunk.length) continue;
          bars.push({
            name: 'Нед. ' + (w + 1),
            planMin: chunk.reduce((s, b) => s + b.planMin, 0),
            factMin: chunk.reduce((s, b) => s + b.factMin, 0),
          });
        }
      } else {
        bars = pf.days.map(b => ({ name: b.name + ' ' + b.day, planMin: b.planMin, factMin: b.factMin }));
      }
      const scale = Math.max(1, ...bars.map(b => Math.max(b.planMin, b.factMin)));
      const barRows = bars.map(b => `
        <div class="pf-row">
          <span class="pf-name">${b.name}</span>
          <span class="pf-bar">
            <i class="plan" style="width:${Math.round(b.planMin / scale * 96)}%"></i>
            <i class="fact" style="width:${Math.round(b.factMin / scale * 96)}%"></i>
          </span>
          <span class="pf-val">${b.planMin}/${b.factMin}</span>
        </div>`).join('');
      const catScale = Math.max(1, ...pf.byCat.map(c => Math.max(c.planMin, c.factMin)));
      const catRows = pf.byCat.length ? pf.byCat.map(c => `
        <div class="pf-row">
          <span class="pf-name">${c.icon} ${escapeHtml(c.name)}</span>
          <span class="pf-bar">
            <i class="plan" style="width:${Math.round(c.planMin / catScale * 96)}%"></i>
            <i class="fact" style="width:${Math.round(c.factMin / catScale * 96)}%"></i>
          </span>
          <span class="pf-val">${c.planMin}/${c.factMin}</span>
        </div>`).join('') : '<div class="muted small">Пока нет дел за период.</div>';
      body.innerHTML = `
        <div class="muted small">План и факт — по вашим делам (слоты «Распорядка» — фон).
        Статистика для понимания привычек: без оценок и давления.</div>
        <div class="tpl-row">
          ${['day', 'week', 'month'].map(p => `<button class="chip an-period${p === period ? ' on' : ''}" data-period="${p}">${periodName[p]}</button>`).join('')}
        </div>
        <label class="cg-lbl">План vs факт (${periodName[period].toLowerCase()})</label>
        <div class="pf-sum">План: <b>${pf.totalPlanMin} мин</b> · Факт: <b>${pf.totalFactMin} мин</b> · Выполнено: <b>${pf.doneCount}</b></div>
        <div class="pf-bar-big"><i style="width:${pf.totalPlanMin ? Math.min(100, Math.round(pf.totalFactMin / pf.totalPlanMin * 100)) : 0}%"></i></div>
        <div class="muted small">${barsLabel} (план/факт, мин)</div>
        ${barRows}
        <label class="cg-lbl">Распределение (план/факт, мин)</label>
        ${catRows}
        <div class="muted small">Пропущено: ${pf.missedCount} — пропуски ничего не стоят, их можно перенести.</div>
        <label class="cg-lbl">По дням (7 дней)</label>
        ${rows7}
        <label class="cg-lbl">Итог</label>
        <div class="an-row"><span>Выполнено</span><span></span><span>${a.done}/${a.total} · ${a.pct}%</span></div>
        <div class="an-row"><span>Серия ≥60%</span><span></span><span>${a.streak} дн.</span></div>
        <div class="an-row"><span>Лучший день</span><span></span><span>${a.best ? a.best.name + ' ' + a.best.date + ' (' + a.best.pct + '%)' : '—'}</span></div>
        <div class="muted small" style="margin-top:8px">Это просто информация о ваших привычках — без оценок.</div>`;
      body.querySelectorAll('.an-period').forEach(b => {
        b.onclick = () => { period = b.dataset.period; render(); };
      });
    }
    render();
    dlg.classList.add('on');
  }

  /* ---------- помощник планирования (ТЗ §11, Этап 6) ----------
     ТОЛЬКО ПРЕДЛАГАЕТ: карточки «Добавить» / «Пропустить».
     Ничего не меняет и не удаляет сам; пользовательские задачи неприкосновенны. */
  function todayKeyStr() {
    const d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function suggestions() {
    const g = window.CalendarGrid;
    const pet = H() && H().getPet && H().getPet();
    const out = [];
    const tK = todayKeyStr();
    const evs = g ? g.state.events : [];
    const todays = g && g.eventsFor ? g.eventsFor(new Date()) : evs.filter(e => e.date === tK);
    const todaysUser = todays.filter(e => e.source !== 'v1');
    // 1) дела «ждут решения» → предложение переноса (меняем только по кнопке «Добавить»)
    evs.filter(e => e.status === 'conflict' && e.date === tK).forEach(e => {
      out.push({
        icon: '⚠️', title: 'Перенести «' + e.title + '» на 30 минут',
        why: 'дело ждёт решения после конфликта', act: 'postpone', evId: e.id,
      });
    });
    const hasAction = (id) => todaysUser.some(e => e.actionId === id && e.status !== 'cancelled');
    // окно свободно, если не занято ПОЛЬЗОВАТЕЛЬСКИМИ делами (слоты «Распорядка» — фон)
    const slotFree = (from, to) => !todaysUser.some(e =>
      (e.type || 'event') !== 'note' && (e.startMin || 0) < to && from < (e.endMin || 0));
    // 2) сон
    if (!hasAction('sleep')) {
      out.push({ icon: '🌙', title: 'Лечь спать в 22:00', why: 'в плане на сегодня нет сна', act: 'add',
        ev: { title: 'Лечь спать', icon: '🌙', actionId: 'sleep', startMin: 22 * 60, durationMin: 60 } });
    }
    // 3) еда — состояние питомца (ТЗ §11: голод/энергия)
    if (pet && pet.stats && pet.stats.hunger < 45 && !hasAction('feed') && slotFree(12 * 60, 13 * 60)) {
      out.push({ icon: '🍽', title: 'Обед в 12:30', why: 'голод ниже нормы — пора поесть', act: 'add',
        ev: { title: 'Обед', icon: '🍽', actionId: 'feed', startMin: 12 * 60 + 30, durationMin: 30 } });
    }
    // 4) прогулка — энергии много
    if (pet && pet.stats && pet.stats.energy > 55 && !hasAction('walk') && slotFree(16 * 60, 17 * 60)) {
      out.push({ icon: '🌳', title: 'Прогулка в 16:00', why: 'энергии много — самое время погулять', act: 'add',
        ev: { title: 'Прогулка', icon: '🌳', actionId: 'walk', startMin: 16 * 60, durationMin: 45 } });
    }
    // 5) свободное окно вечером → чтение
    if (!hasAction('read') && slotFree(19 * 60, 20 * 60)) {
      out.push({ icon: '📕', title: 'Чтение в 19:00', why: 'свободное окно вечером', act: 'add',
        ev: { title: 'Чтение книги', icon: '📕', actionId: 'read', startMin: 19 * 60, durationMin: 30 } });
    }
    return out.slice(0, 5);
  }

  function applyIdea(s) {
    const g = window.CalendarGrid;
    const h = H();
    if (!g) return;
    if (s.act === 'postpone') {
      const ev = g.state.events.find(e => e.id === s.evId);
      if (ev) {
        ev.startMin = Math.min((ev.startMin || 0) + 30, 23 * 60);
        ev.endMin = ev.startMin + (ev.durationMin || 30);
        if (ev.status === 'conflict') ev.status = 'planned';
        g.save();
      }
    } else if (s.act === 'add' && s.ev) {
      const d = new Date();
      const date = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
      g.state.events.push({
        id: 'as-' + Date.now() + '-' + Math.floor(Math.random() * 999),
        type: 'task', title: s.ev.title, icon: s.ev.icon, desc: 'предложение помощника',
        actionId: s.ev.actionId || null, params: {}, date,
        startMin: s.ev.startMin, endMin: s.ev.startMin + s.ev.durationMin, durationMin: s.ev.durationMin,
        category: 'free', priority: 'normal', status: 'planned',
        repeat: { freq: 'none', every: 1, days: [], until: null, exdates: [] },
        reminder: false, color: '#c9a0ff', source: 'assistant',
        actual: { startedAt: null, endedAt: null, result: null },
      });
      g.save();
    }
    if (P()) P().render();
    if (h && h.toast) h.toast('✨ Помощник: применено');
  }

  function openAssistant() {
    const dlg = dialogShell('asDialog', '✨ Помощник планирования');
    const body = dlg.querySelector('.dlg-body');
    let items = suggestions();
    function render() {
      if (!items.length) {
        body.innerHTML = '<div class="muted">Предложений нет — план на сегодня выглядит хорошо ✨</div>';
        return;
      }
      body.innerHTML = `
        <div class="muted small">Помощник только ПРЕДЛАГАЕТ — ничего не меняет сам. Ваши задачи неприкосновенны.</div>
        ${items.map((s, i) => `
          <div class="as-card" data-i="${i}">
            <div class="as-t">${s.icon} <b>${escapeHtml(s.title)}</b></div>
            <div class="muted small">${escapeHtml(s.why)}</div>
            <div class="as-btns">
              <button class="btn-main as-add" data-i="${i}">Добавить</button>
              <button class="btn-ghost as-skip" data-i="${i}">Пропустить</button>
            </div>
          </div>`).join('')}`;
      body.querySelectorAll('.as-add').forEach(b => {
        b.onclick = () => {
          applyIdea(items[+b.dataset.i]);
          items.splice(+b.dataset.i, 1);
          render();
        };
      });
      body.querySelectorAll('.as-skip').forEach(b => {
        b.onclick = () => { items.splice(+b.dataset.i, 1); render(); };
      });
    }
    render();
    dlg.classList.add('on');
  }

  /* ---------- настройки уведомлений (ТЗ §15, Этап 7) ----------
     Браузерные уведомления — ТОЛЬКО по явному нажатию, никогда при открытии. */
  function openNotifSettings() {
    const dlg = dialogShell('nsDialog', '⚙ Настройки уведомлений');
    const body = dlg.querySelector('.dlg-body');
    function render() {
      const hs = (window.PlannerSchedule && PlannerSchedule.settings) ? PlannerSchedule.settings() : {};
      const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
      const notifyOn = !!hs.notify && perm === 'granted';
      body.innerHTML = `
        <div class="muted small">Системные уведомления включаются только вашим нажатием — никогда автоматически.</div>
        <div class="as-card">
          <div class="as-t">🔔 Системные (браузерные) уведомления</div>
          <div class="muted small">Состояние: ${perm === 'granted' ? 'разрешены' : perm === 'denied' ? 'заблокированы в браузере' : 'не запрошены'}</div>
          <div class="as-btns">
            <button class="btn-main" id="nsBrowser" ${perm === 'denied' ? 'disabled' : ''}>
              ${notifyOn ? 'Выключить системные уведомления' : 'Разрешить системные уведомления'}
            </button>
          </div>
        </div>
        <label class="cg-check"><input type="checkbox" id="nsSound" ${hs.sound !== false ? 'checked' : ''}> 🔊 Звук напоминаний</label>
        <div class="muted small">Напоминания работают в игре (тост + метка на панели + звук) независимо от системных.</div>`;
      body.querySelector('#nsBrowser').onclick = () => {
        const ps = window.PlannerSchedule;
        if (notifyOn) {
          if (ps) ps.saveSettings({ notify: false });
          render();
          return;
        }
        if (typeof Notification === 'undefined') {
          if (H()) H().toast('Браузер не поддерживает уведомления');
          return;
        }
        Notification.requestPermission().then(p => {
          if (ps) ps.saveSettings({ notify: p === 'granted' });
          if (H()) H().toast(p === 'granted' ? '✅ Системные уведомления включены' : 'Без системных уведомлений — игра работает дальше');
          render();
        }).catch(() => render());
      };
      body.querySelector('#nsSound').onchange = (e) => {
        if (window.PlannerSchedule) PlannerSchedule.saveSettings({ sound: e.target.checked });
      };
    }
    render();
    dlg.classList.add('on');
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  window.PlannerExt = {
    PRESETS, presetItems, applyPreset, applyItems,
    userTemplates, saveCustomFromDay, deleteCustom,
    analysis, openTemplates, openAnalysis, planFact,
    openAssistant, suggestions, openNotifSettings,
  };
})();

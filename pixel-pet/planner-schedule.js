/* ============================================================
   planner-schedule.js — Этап 5 «Движок расписания» (ТЗ §7, §12–14)
   window.PlannerSchedule: питомец сам выполняет дела по плану.
   - тик ПОДПИСАН на существующий tick() app.js — своего интервала
     времени НЕТ (ТЗ §19 «не создавай дублирующие системы времени»);
   - статусы: planned/waiting/doing/done/missed/postponed/cancelled/
     conflict/unconfirmed (визуально различимы, drawers.css);
   - невозможное НИКОГДА не принуждается: конфликт + уведомление +
     предложение «перенести / пропустить / выполнить вручную»,
     ничего не удаляется, «последняя выигрывает» запрещено;
   - эффекты масштабируются длительностью (ТЗ §13), пропуски НЕ наказывают;
   - журнал план/факт: tama_planner_hist_v1 (+ Дневник).
   ============================================================ */
(function () {
  const H = () => window.TamaHooks;
  const G = () => window.CalendarGrid;
  const HIST_KEY = 'tama_planner_hist_v1';

  /* ---- часы: реальные + смещение для тестов (офлайн-расчёт — Этап 7) ---- */
  let clockOffset = 0;
  function nowMs() { return Date.now() + clockOffset; }
  function nowMin() { const d = new Date(nowMs()); return d.getHours() * 60 + d.getMinutes(); }
  function todayKey() {
    const d = new Date(nowMs());
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  /* ---- состояние движка ---- */
  const st = {
    active: null,        // {ev, endsAtMs} — одно дело за раз (ТЗ §12)
    bg: [],              // фоновые (музыка/видео) — параллельно
    conflictQueue: [],   // очередь конфликтов для диалога
    currentConflict: null,
    hudReady: false,
    dlgReady: false,
  };

  const ACT_TYPES = { event: 1, task: 1 }; // заметки и напоминания движок не исполняет
  function isRunnable(ev) {
    return ev && ACT_TYPES[ev.type || 'event'] && ev.actionId;
  }
  /* серии (Этап 6): одно событие = серия вхождений; каждый день выполняется заново */
  function isSeries(ev) {
    const r = ev && ev.repeat;
    return !!r && (typeof r === 'object' ? (r.freq && r.freq !== 'none') : r !== 'none');
  }
  function prioRank(e) { return e.priority === 'high' ? 2 : e.priority === 'low' ? 0 : 1; }

  /* ---- Этап 7: офлайн-честность (ТЗ §14/§20) ----
     При перезапуске считаем прошедшее время; «done» ставим ТОЛЬКО там,
     где завершение правдоподобно (сон/фоновые идут сами); иначе —
     'unconfirmed' (не подтверждена) или 'missed'. Ничего не подделываем. */
  let reconciled = false;
  const CONFIRMABLE = { sleep: 1, music: 1, film: 1 }; // завершаются без участия
  function evStartMs(ev) {
    const p = String(ev.date || '').split('-').map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1, 0, 0, 0).getTime() + (ev.startMin || 0) * 60000;
  }
  function durMs(ev) {
    return ((ev.durationMin != null ? ev.durationMin : (ev.endMin || 0) - (ev.startMin || 0)) || 30) * 60000;
  }
  function clearActiveIf(ev) {
    if (st.active && st.active.ev === ev) { st.active = null; hudHide(); }
    st.bg = st.bg.filter(b => b.ev !== ev);
  }
  function saveLastSeen(ms) {
    // только settings — журнал ПЕРЕЧИТЫВАЕМ, чтобы не затереть свежие записи
    const h = histLoad();
    h.settings = h.settings || {};
    h.settings.lastSeenMs = ms;
    try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
  }
  function reconcileOffline(force) {
    const g = G();
    if (!g || !g.state || !Array.isArray(g.state.events)) return;
    const h = histLoad();
    h.settings = h.settings || {};
    const gapStart = h.settings.lastSeenMs || nowMs();
    const gapEnd = nowMs();
    if (!force && gapEnd - gapStart < 2 * 60000) {
      saveLastSeen(gapEnd);
      return;
    }
    g.state.events.slice().forEach(ev => {
      if (ev.status !== 'doing') return;
      const need = (ev.actual && ev.actual.startedAt ? ev.actual.startedAt : gapStart) + durMs(ev);
      clearActiveIf(ev);
      if (need <= gapEnd && CONFIRMABLE[ev.actionId]) {
        // правдоподобно завершилось само (сон и т.п.)
        ev.actual = ev.actual || { startedAt: need - durMs(ev), endedAt: null, result: null };
        ev.actual.endedAt = need;
        finish(ev, { via: 'offline' });
      } else if (need <= gapEnd) {
        // время было, но подтвердить не можем — честно «не подтверждена»
        ev.status = 'unconfirmed';
        ev.actual = ev.actual || {};
        ev.actual.endedAt = need;
        hist('unconfirmed', ev, { via: 'offline' });
        persist();
      } else if (evStartMs(ev) + durMs(ev) >= gapEnd) {
        // окно ещё открыто — вернём в план, движок запустит заново
        ev.status = 'planned';
        ev.actual = { startedAt: null, endedAt: null, result: null };
        persist();
      } else {
        // прервано и время ушло — пропуск (без наказаний)
        ev.status = 'missed';
        ev.actual = { startedAt: null, endedAt: null, result: null };
        hist('missed', ev, { via: 'offline' });
        persist();
      }
    });
    saveLastSeen(gapEnd);
    persist();
  }

  /* ---- журнал план/факт (ТЗ §16) ---- */
  function histLoad() {
    try { return JSON.parse(localStorage.getItem(HIST_KEY) || 'null') || { v: 1, log: [], settings: {} }; }
    catch (e) { return { v: 1, log: [], settings: {} }; }
  }
  function hist(kind, ev, extra) {
    const h = histLoad();
    h.log.push(Object.assign({
      ts: nowMs(), evId: ev && ev.id, kind,
      title: ev && ev.title, cat: ev && ev.actionId,
      planMin: ev && ev.durationMin, factMin: null,
    }, extra || {}));
    if (h.log.length > 400) h.log = h.log.slice(-400);
    try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
    if (window.Journal && Journal.add) {
      const icons = { started: '▶️', done: '✅', missed: '⏭', conflict: '⚠️', postponed: '⏰', remind: '🔔', unconfirmed: '❓' };
      const words = { started: 'Начал по плану', done: 'Выполнил по плану', missed: 'Пропустил (без последствий)', conflict: 'Не получилось', postponed: 'Перенёс', remind: 'Напоминание', unconfirmed: 'Не подтвердилось (был офлайн)' };
      if (words[kind]) Journal.add(words[kind] + ': ' + (ev ? ev.icon + ' ' + ev.title : ''), { icon: icons[kind] });
    }
  }

  /* ---- Этап 7: напоминания за N минут (ТЗ §15) ---- */
  function fireReminder(ev, leadMin) {
    hist('remind', ev, { leadMin });
    const when = leadMin > 0 ? 'через ' + leadMin + ' мин' : 'сейчас';
    const h = H();
    if (h && h.toast) h.toast('⏰ «' + ev.title + '» — ' + when);
    const hs = histLoad().settings || {};
    if (hs.sound !== false && h && h.beep) {
      h.beep(880, 0.07);
      setTimeout(function () { h.beep(660, 0.09); }, 150);
    }
    // индикатор на кнопке планировщика (колокольчик-метка)
    const btn = document.getElementById('plannerOpenBtn') || document.querySelector('.edge-tab');
    if (btn) {
      btn.classList.add('has-remind');
      btn.title = '⏰ Скоро: ' + ev.title;
    }
    // браузерные — ТОЛЬКО если пользователь явно включил в ⚙ (никогда при первом открытии)
    if (hs.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try { new Notification('Pixel Pet: скоро дело', { body: ev.title + ' — ' + when }); } catch (e) {}
    }
  }
  function settings() { return histLoad().settings || {}; }
  function saveSettings(patch) {
    const h = histLoad();
    h.settings = Object.assign(h.settings || {}, patch || {});
    try { localStorage.setItem(HIST_KEY, JSON.stringify(h)); } catch (e) {}
    return h.settings;
  }

  /* ---- уведомления (ТЗ §15: внутриигровые; браузерные — Этап 7) ---- */
  function notify(title, text) {
    const h = H();
    if (h && h.toast) h.toast('⚠️ ' + title + (text ? ': ' + text : ''));
    if (h && h.beep) h.beep(180, 0.12, 'sawtooth');
    if (h && h.logSay) h.logSay(title + (text ? ' — ' + text : ''));
  }

  /* ---- HUD: подпись + прогресс на сцене (ТЗ §7) ---- */
  function ensureHud() {
    if (st.hudReady || !document.body) return;
    const el = document.createElement('div');
    el.id = 'psHud';
    el.innerHTML = '<span id="psHudIc"></span><b id="psHudTxt"></b><div class="ps-bar"><i id="psBarFill"></i></div>';
    document.body.appendChild(el);
    st.hudReady = true;
  }
  function hudShow(ev, startedAt, endsAt) {
    ensureHud();
    const el = document.getElementById('psHud');
    if (!el) return;
    el.classList.add('on');
    document.getElementById('psHudIc').textContent = ev.icon || '📌';
    document.getElementById('psHudTxt').textContent = ev.title;
    hudProgress(startedAt, endsAt);
  }
  function hudProgress(startedAt, endsAt) {
    const fill = document.getElementById('psBarFill');
    if (!fill) return;
    const pct = Math.max(0, Math.min(100, ((nowMs() - startedAt) / Math.max(1, endsAt - startedAt)) * 100));
    fill.style.width = pct.toFixed(1) + '%';
  }
  function hudHide() {
    const el = document.getElementById('psHud');
    if (el) el.classList.remove('on');
  }

  /* ---- диалог конфликта (ТЗ §7.2: перенос / пропустить / вручную) ---- */
  function ensureDialog() {
    if (st.dlgReady || !document.body) return;
    const dlg = document.createElement('div');
    dlg.id = 'psConflict';
    dlg.innerHTML = `
      <div class="psc-card">
        <div class="psc-head">⚠️ <b id="pscTitle"></b></div>
        <div class="psc-why" id="pscWhy"></div>
        <div class="psc-both" id="pscBoth"></div>
        <div class="muted small">Ничего не удаляется и не выполняется само — решайте сами.</div>
        <div class="psc-btns">
          <button class="btn-main" id="pscPostpone">⏰ Перенести на 30 минут</button>
          <button class="btn-ghost" id="pscSkip">⏭ Пропустить</button>
          <button class="btn-ghost" id="pscManual">🖐 Выполнить вручную</button>
          <button class="btn-ghost" id="pscLater">✕ Решу позже</button>
        </div>
      </div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('#pscPostpone').onclick = () => resolveConflict('postpone');
    dlg.querySelector('#pscSkip').onclick = () => resolveConflict('skip');
    dlg.querySelector('#pscManual').onclick = () => resolveConflict('manual');
    dlg.querySelector('#pscLater').onclick = () => resolveConflict('later');
    st.dlgReady = true;
  }

  function conflict(ev, reason, partner) {
    ev.status = 'conflict';
    ev.conflictReason = reason;
    persist();
    hist('conflict', ev, { reason: reason, partner: partner && partner.title });
    notify('Не получилось: ' + ev.title, reason);
    if (!ev.conflictPrompted) {
      ev.conflictPrompted = true;
      st.conflictQueue.push({ ev: ev, reason: reason, partner: partner || null });
      showNextConflict();
    }
  }

  function showNextConflict() {
    if (st.currentConflict) return;
    ensureDialog();
    const item = st.conflictQueue.shift();
    if (!item) { const d = document.getElementById('psConflict'); if (d) d.classList.remove('on'); return; }
    st.currentConflict = item;
    const ev = item.ev;
    const dlg = document.getElementById('psConflict');
    if (!dlg) { st.currentConflict = null; return; }
    dlg.querySelector('#pscTitle').textContent = ev.icon + ' ' + ev.title + ' · не получилось';
    dlg.querySelector('#pscWhy').textContent = item.reason + (ev.conflictReason ? '' : '');
    const rows = [];
    rows.push('<div class="psc-row"><span>🎯</span><b>По плану:</b> ' + ev.icon + ' ' +
      esc(ev.title) + ' · ' + fmt(ev.startMin) + '–' + fmt(ev.endMin) + '</div>');
    if (item.partner) {
      rows.push('<div class="psc-row"><span>⏳</span><b>Сейчас:</b> ' + item.partner.icon + ' ' +
        esc(item.partner.title) + ' · ' + fmt(item.partner.startMin) + '–' + fmt(item.partner.endMin) + '</div>');
    }
    dlg.querySelector('#pscBoth').innerHTML = rows.join('');
    dlg.classList.add('on');
  }

  function resolveConflict(choice) {
    const item = st.currentConflict;
    const dlg = document.getElementById('psConflict');
    if (dlg) dlg.classList.remove('on');
    st.currentConflict = null;
    if (item && item.ev) {
      const ev = item.ev;
      if (choice === 'postpone') {
        ev.startMin = Math.min(ev.startMin + 30, 23 * 60);
        ev.endMin = ev.startMin + (ev.durationMin || 30);
        ev.status = 'postponed';
        ev.conflictPrompted = false;
        hist('postponed', ev);
        notify('Перенесено', ev.title + ' → ' + fmt(ev.startMin));
      } else if (choice === 'skip') {
        ev.status = 'missed';           // пропуск БЕЗ наказаний (ТЗ §13)
        hist('missed', ev);
      } else if (choice === 'manual') {
        const h = H(); const pet = h && h.getPet && h.getPet();
        if (pet && pet.sleeping && h.actions && h.actions.sleepToggle) h.actions.sleepToggle();
        PlannerActions.run(ev.actionId, ev.params);  // настоящий обработчик
        ev.actual = ev.actual || { startedAt: nowMs(), endedAt: null, result: null };
        ev.actual.endedAt = nowMs();
        finish(ev, { manual: true });
        persist();
        showNextConflict();
        return;
      }
      // 'later' — остаётся в статусе conflict «ждёт решения»
    }
    persist();
    showNextConflict();
  }

  /* ---- вспомогательные ---- */
  function fmt(m) {
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m) % 60).padStart(2, '0');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  function persist() {
    const g = G();
    if (g && g.save) g.save();
    if (window.Planner && Planner.render) Planner.render();
  }
  function scaleFor(ev) {
    const def = (window.PlannerActions && PlannerActions.get(ev.actionId)) || null;
    const base = (def && def.def) || 30;
    return Math.max(0.5, Math.min(2, (ev.durationMin || base) / base));
  }

  /* ---- запуск дела ---- */
  function startEvent(ev) {
    const h = H();
    const pet = h && h.getPet && h.getPet();
    const mode = (window.PlannerActions && PlannerActions.modeOf(ev.actionId)) || 'active';

    // «Проснуться» прерывает текущий сон-слот мягко
    if (ev.actionId === 'wake' && st.active && st.active.ev.actionId === 'sleep') {
      finish(st.active.ev, {});
    }

    ev.status = 'doing';
    ev.actual = { startedAt: nowMs(), endedAt: null, result: null };
    hist('started', ev);
    const res = PlannerActions.run(ev.actionId, ev.params, { auto: true, scale: scaleFor(ev) });
    if (res && res.ok === false) {
      conflict(ev, res.why || 'действие не запустилось', null);
      return;
    }
    if (h && h.bubble) h.bubble((ev.icon || '▶') + ' ' + ev.title + '…');
    if (h && h.setFace) h.setFace('happy', 1200);
    if (mode === 'bg') {
      st.bg.push({ ev: ev, endsAtMs: ev.actual.startedAt + (ev.durationMin || 30) * 60000 });
    } else {
      st.active = { ev: ev, endsAtMs: ev.actual.startedAt + (ev.durationMin || 30) * 60000, mode: mode };
      hudShow(ev, ev.actual.startedAt, st.active.endsAtMs);
    }
    persist();
  }

  function finish(ev, extra) {
    ev.status = 'done';
    if (!ev.actual) ev.actual = { startedAt: nowMs(), endedAt: null, result: null };
    ev.actual.endedAt = ev.actual.endedAt || nowMs();
    const factMin = Math.max(0, Math.round((ev.actual.endedAt - (ev.actual.startedAt || ev.actual.endedAt)) / 60000));
    hist('done', ev, Object.assign({ factMin: factMin }, extra || {}));
    if (st.active && st.active.ev === ev) { st.active = null; hudHide(); }
    st.bg = st.bg.filter(b => b.ev !== ev);
    const g = G();
    if (g && g.setStatus) g.setStatus(ev.id, 'done');   // награда как за ручное дело
    else persist();
    const h = H();
    if (h && h.bubble) h.bubble('✅ ' + ev.title);
    if (h && h.setFace) h.setFace('happy', 1400);
    if (isSeries(ev)) {
      // серия живёт каждый день: возвращаем в план, факт уже в журнале
      ev.status = 'planned';
      ev.actual = { startedAt: null, endedAt: null, result: null };
      ev.conflictPrompted = false;
      persist();
    }
  }

  /* ---- тик: один вызов из tick() app.js (ТЗ §19) ---- */
  function tick() {
    const g = G();
    if (!g || !g.state || !Array.isArray(g.state.events)) return;
    const evs = g.state.events;
    const tK = todayKey();
    const nMin = nowMin();

    // 0) первый тик сессии — сверка офлайна; каждый тик — «последний визит»
    if (!reconciled) { reconciled = true; reconcileOffline(); }
    saveLastSeen(nowMs());

    // 1) завершение (длительность истекла)
    if (st.active && nowMs() >= st.active.endsAtMs) finish(st.active.ev, {});
    st.bg.slice().forEach(b => { if (nowMs() >= b.endsAtMs) finish(b.ev, {}); });

    // 2) пропуски: время ушло, дело с назначенным действием не начиналось.
    //    Пропуск БЕЗ наказаний (ТЗ §13) — только статус + журнал.
    //    Ожидающие очереди (waiting) не «пропускаются»: они честно ждали
    //    освобождения питомца и стартуют с опозданием (§12 «последняя не выигрывает»).
    //    Серии не помечаются missed — у них каждое вхождение живёт своим днём.
    evs.forEach(ev => {
      if (!isRunnable(ev) || isSeries(ev)) return;
      if (ev.status !== 'planned' && ev.status !== 'waiting') return;
      const pastDay = ev.date < tK;
      const pastTime = ev.status === 'planned' && ev.date === tK && (ev.endMin || 0) <= nMin;
      if (pastDay || pastTime) {
        ev.status = 'missed';
        hist('missed', ev);
        persist();
      }
    });

    // 3) напоминания (Этап 7): за N минут, один раз на вхождение (ТЗ §15)
    const todayObj = new Date(nowMs()); todayObj.setHours(12, 0, 0, 0);
    const todays = new Set(
      (g.eventsFor ? g.eventsFor(todayObj) : evs.filter(e => e.date === tK)).map(e => e.id)
    );
    evs.forEach(ev => {
      if (ev.type === 'note') return;
      if (ev.status !== 'planned' && ev.status !== 'waiting') return;
      const rm = ev.reminderMin;
      if (rm == null || !todays.has(ev.id) || ev.remindedOn === tK) return;
      const at = (ev.startMin || 0) - rm;
      if (nMin >= at && nMin <= (ev.endMin || 0)) {
        ev.remindedOn = tK;
        persist();
        fireReminder(ev, rm);
      }
    });

    // 4) запуск наступивших (по времени старта; очередь — «последняя» НЕ выигрывает).
    //    Серии попадают в отбор через occursOn (каждый день своё вхождение).
    const due = evs.filter(ev => {
      if (!isRunnable(ev)) return false;
      if (ev.status !== 'planned' && ev.status !== 'waiting' && ev.status !== 'postponed') return false;
      if (!todays.has(ev.id)) return false;
      if ((ev.startMin || 0) > nMin) return false;
      if (ev.status === 'planned' && (ev.endMin || 0) < nMin) return false; // окно прошло → missed выше
      return true;
    }).sort((a, b) => (a.startMin - b.startMin) || (prioRank(b) - prioRank(a)) || String(a.id).localeCompare(String(b.id)));

    for (let i = 0; i < due.length; i++) {
      const ev = due[i];
      const pet = H() && H().getPet && H().getPet();
      const mode = (window.PlannerActions && PlannerActions.modeOf(ev.actionId)) || 'active';
      const activeEv = st.active && st.active.ev;

      // сон vs всё остальное → конфликт, НЕ принуждаем (ТЗ §7.2)
      const sleeping = (pet && pet.sleeping) || (activeEv && activeEv.actionId === 'sleep');
      if (sleeping && ev.actionId !== 'wake' && ev.actionId !== 'sleep') {
        conflict(ev, 'Питомец спит 💤 — сон и дело несовместимы', activeEv || { title: 'Сон', icon: '🌙', startMin: 0, endMin: 0 });
        continue;
      }
      if (activeEv && activeEv.actionId !== 'sleep' && ev.actionId === 'sleep') {
        conflict(ev, 'Не может лечь спать: выполняется другое дело', activeEv);
        continue;
      }
      // предметы (ТЗ §7.2 «недоступно»)
      const miss = (window.PlannerActions && PlannerActions.missingRequires(ev.actionId)) || [];
      if (miss.length) {
        conflict(ev, 'Нужен предмет: ' + miss.map(m => m.label).join(', '), null);
        continue;
      }
      // усталость — только для активных дел
      if ((mode === 'active' || mode === 'social') && pet && pet.stats && pet.stats.energy < 10) {
        conflict(ev, 'Слишком устал — нужен отдых', null);
        continue;
      }
      // одно дело за раз: фоновые идут параллельно, остальные ждут очереди
      if (st.active && mode !== 'bg') {
        if (ev.status === 'planned') { ev.status = 'waiting'; persist(); }
        continue;
      }
      if (st.bg.some(b => b.ev.actionId === ev.actionId)) {
        if (ev.status === 'planned') { ev.status = 'waiting'; persist(); }
        continue;
      }
      startEvent(ev);
    }

    // 4) прогресс HUD
    if (st.active) hudProgress(st.active.ev.actual.startedAt, st.active.endsAtMs);
  }

  /* ---- API ---- */
  window.PlannerSchedule = {
    tick: tick,
    tickNow: tick,
    state: st,
    histLoad: histLoad,
    hist: hist,
    settings: settings,
    saveSettings: saveSettings,
    reconcileOffline: reconcileOffline,
    setClockMs: function (ms) { clockOffset = ms - Date.now(); },
    advanceMs: function (ms) { clockOffset += ms; },
    getClockMs: function () { return nowMs(); },
  };

  /* тестовый мост (аналог __ckDebug) */
  window.__psDebug = {
    advance: function (ms) { clockOffset += ms; tick(); },
    setClock: function (ms) { clockOffset = ms - Date.now(); tick(); },
    resetClock: function () { clockOffset = 0; },
    tick: tick,
    reconcile: function () { reconcileOffline(true); },
    state: st,
  };
})();

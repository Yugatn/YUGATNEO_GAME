/* =========================================================
   HOUSING — жилище: мебель, редактор комнат, уровни, новые комнаты
   (ТЗ §18, Этап 10) · window.Housing
   - каталог: data/furniture.json (мебель, техника, декор, растения, роскошь);
   - покупка за монеты, размещение по сетке 8×4, перемещение, продажа (50%);
   - уровень комнаты: комфорт/функциональность, ремонт (модернизация);
   - новые комнаты: детская, кабинет, спортзал, кинотеатр;
   - привязка к состоянию: сон, настроение, работа, спорт, досуг, навыки;
   - хранение: pet.housing (в основном сохранении), без дублей.
   ========================================================= */
(function () {
  'use strict';
  const H = () => window.TamaHooks;
  const GRID_W = 8, GRID_H = 4;

  /* резервный каталог (если fetch недоступен) */
  const FALLBACK = {
    version: 1,
    categories: [
      { id: 'mebel', name: '🛏 Мебель' }, { id: 'tech', name: '📺 Техника' },
      { id: 'decor', name: '🖼 Декор' }, { id: 'plants', name: '🪴 Растения' },
      { id: 'lux', name: '💎 Роскошь' },
    ],
    items: [
      { id: 'bed2', name: 'Кровать', icon: '🛏', cat: 'mebel', price: 120, comfort: 8, func: 4, bonus: { sleep: 0.08 }, desc: 'Мягкая кровать — сон крепче' },
      { id: 'wardrobe', name: 'Шкаф', icon: '🚪', cat: 'mebel', price: 90, comfort: 4, func: 6, desc: 'Порядок в вещах' },
      { id: 'desk', name: 'Письменный стол', icon: '🪑', cat: 'mebel', price: 100, comfort: 3, func: 8, bonus: { work: 0.05 }, desc: 'Место для учёбы и работы' },
      { id: 'chairs', name: 'Стулья', icon: '🪑', cat: 'mebel', price: 45, comfort: 3, func: 2, desc: 'Гостям есть где сесть' },
      { id: 'sofa', name: 'Диван', icon: '🛋', cat: 'mebel', price: 160, comfort: 10, func: 3, bonus: { mood: 0.05 }, desc: 'Уютные вечера' },
      { id: 'rugbig', name: 'Ковёр', icon: '🟪', cat: 'mebel', price: 70, comfort: 6, func: 0, desc: 'Тепло и уют' },
      { id: 'tv', name: 'Телевизор', icon: '📺', cat: 'tech', price: 150, comfort: 5, func: 5, bonus: { fun: 0.08 }, desc: 'Кино и мультики' },
      { id: 'laptop2', name: 'Ноутбук', icon: '💻', cat: 'tech', price: 180, comfort: 2, func: 9, bonus: { work: 0.08 }, desc: 'Работа и проекты' },
      { id: 'console', name: 'Игровая консоль', icon: '🎮', cat: 'tech', price: 140, comfort: 4, func: 4, bonus: { fun: 0.1 }, desc: 'Развлечения' },
      { id: 'fridge', name: 'Холодильник', icon: '🧊', cat: 'tech', price: 130, comfort: 2, func: 8, desc: 'Еда свежая' },
      { id: 'stereo', name: 'Музыкальный центр', icon: '🎵', cat: 'tech', price: 110, comfort: 5, func: 3, bonus: { mood: 0.05 }, desc: 'Музыка дома' },
      { id: 'poster2', name: 'Постер', icon: '🖼', cat: 'decor', price: 35, comfort: 3, func: 0, desc: 'Стены скучать не будут' },
      { id: 'candles', name: 'Свечи', icon: '🕯', cat: 'decor', price: 30, comfort: 4, func: 0, bonus: { mood: 0.03 }, desc: 'Атмосфера' },
      { id: 'mirror', name: 'Зеркало', icon: '🪞', cat: 'decor', price: 55, comfort: 3, func: 2, desc: 'Всегда в форме' },
      { id: 'painting', name: 'Картина', icon: '🎨', cat: 'decor', price: 80, comfort: 5, func: 0, desc: 'Искусство' },
      { id: 'plant2', name: 'Растение', icon: '🪴', cat: 'plants', price: 40, comfort: 5, func: 1, bonus: { mood: 0.03 }, desc: 'Зелень' },
      { id: 'flowers', name: 'Цветы', icon: '🌷', cat: 'plants', price: 30, comfort: 4, func: 0, desc: 'Яркие краски' },
      { id: 'aquarium', name: 'Аквариум', icon: '🐠', cat: 'lux', price: 220, comfort: 8, func: 2, bonus: { mood: 0.06 }, desc: 'Рыбки' },
      { id: 'piano', name: 'Рояль', icon: '🎹', cat: 'lux', price: 350, comfort: 6, func: 8, bonus: { skill: 0.05 }, desc: 'Музыка вдохновляет' },
      { id: 'trophy', name: 'Трофеи', icon: '🏆', cat: 'lux', price: 200, comfort: 6, func: 3, desc: 'Стенд достижений' },
      { id: 'jacuzzi', name: 'Джакузи', icon: '🛁', cat: 'lux', price: 420, comfort: 12, func: 4, bonus: { mood: 0.08 }, desc: 'СПА дома' },
    ],
    rooms: [
      { id: 'nursery', name: 'Детская', icon: '🧒', price: 250, desc: 'Комната для малыша' },
      { id: 'office', name: 'Кабинет', icon: '📚', price: 300, desc: '+10% дохода от работы' },
      { id: 'gym', name: 'Спортзал', icon: '🏋', price: 350, desc: 'Зарядка и йога +15%' },
      { id: 'cinema', name: 'Кинотеатр', icon: '🎬', price: 400, desc: 'Отдых и настроение +15%' },
    ],
  };

  let CAT = FALLBACK;
  fetch('data/furniture.json')
    .then(r => r.ok ? r.json() : null)
    .then(j => { if (j && j.items) { CAT = j; if (window.Rooms) Rooms.refreshFurnishings(); } })
    .catch(() => { /* офлайн — резервный каталог */ });

  const itemById = id => CAT.items.find(i => i.id === id);
  const roomDef = id => CAT.rooms.find(r => r.id === id);
  const BASE_ROOMS = ['room', 'kitchen', 'bath', 'living'];

  /* ---------- состояние ---------- */
  function ensureHousing() {
    const h = H();
    const pet = h && h.getPet && h.getPet();
    if (!pet) return null;
    if (!pet.housing || typeof pet.housing !== 'object') {
      pet.housing = { ownedRooms: BASE_ROOMS.slice(), rooms: {}, stats: { spent: 0, earned: 0 } };
    }
    const hs = pet.housing;
    if (!Array.isArray(hs.ownedRooms)) hs.ownedRooms = BASE_ROOMS.slice();
    if (!hs.rooms) hs.rooms = {};
    if (!hs.stats) hs.stats = { spent: 0, earned: 0 };
    hs.ownedRooms.forEach(id => {
      if (!hs.rooms[id]) hs.rooms[id] = { reno: 0, items: [] };
      if (!Array.isArray(hs.rooms[id].items)) hs.rooms[id].items = [];
    });
    return hs;
  }
  function save() {
    const h = H();
    if (h && h.save) h.save();
  }

  function isOwned(roomId) {
    const hs = ensureHousing();
    return !!hs && hs.ownedRooms.indexOf(roomId) >= 0;
  }

  /* ---------- уровни комнат: комфорт / функциональность ---------- */
  function roomStats(roomId) {
    const hs = ensureHousing();
    let comfort = 0, func = 0;
    if (hs && hs.rooms[roomId]) {
      const r = hs.rooms[roomId];
      comfort += (r.reno || 0) * 5; // ремонт повышает комфорт
      r.items.forEach(it => {
        const def = itemById(it.id);
        if (def) { comfort += def.comfort || 0; func += def.func || 0; }
      });
    }
    const level = comfort >= 70 ? 5 : comfort >= 45 ? 4 : comfort >= 25 ? 3 : comfort >= 10 ? 2 : 1;
    return { comfort, func, level };
  }

  function renoCost(roomId) {
    const hs = ensureHousing();
    const lvl = hs && hs.rooms[roomId] ? (hs.rooms[roomId].reno || 0) : 0;
    return 80 * (lvl + 1);
  }

  /* ---------- бонусы к состоянию питомца ---------- */
  function bonuses() {
    const hs = ensureHousing();
    const out = { comfort: 0, sleep: 1, mood: 1, work: 1, fun: 1, sport: 1, skill: 1 };
    if (!hs) return out;
    const add = { sleep: 0, mood: 0, work: 0, fun: 0, skill: 0 };
    hs.ownedRooms.forEach(id => {
      const st = roomStats(id);
      out.comfort += st.comfort;
      (hs.rooms[id] ? hs.rooms[id].items : []).forEach(it => {
        const def = itemById(it.id);
        if (def && def.bonus) {
          Object.entries(def.bonus).forEach(([k, v]) => {
            if (k in add) add[k] += v;
            else if (k === 'sport') add.fun += 0; // спорт идёт от комнаты
          });
        }
      });
    });
    const cap = v => 1 + Math.min(0.3, v);
    out.sleep = cap(add.sleep);
    out.mood = cap(add.mood);
    out.work = cap(add.work);
    out.fun = cap(add.fun);
    out.skill = cap(add.skill);
    // специальные комнаты работают при комфорте ≥ 8
    if (isOwned('office') && roomStats('office').comfort >= 8) out.work += 0.10;
    if (isOwned('gym') && roomStats('gym').comfort >= 8) out.sport = 1.15;
    if (isOwned('cinema') && roomStats('cinema').comfort >= 8) out.fun += 0.15;
    return out;
  }

  /* ---------- пассивный эффект (по ТЗ §18: привязка к состоянию) ---------- */
  let lastTick = Date.now();
  function applyTick(dtH) {
    const h = H();
    const pet = h && h.getPet && h.getPet();
    if (!pet || !pet.stats) return;
    if (dtH == null) {
      const now = Date.now();
      dtH = Math.min(24, (now - lastTick) / 3600e3);
      lastTick = now;
      if (dtH <= 0) return;
    }
    const b = bonuses();
    if (pet.sleeping) {
      pet.stats.energy = Math.min(100, (pet.stats.energy || 0) + b.sleep * 2.0 * dtH);
    } else {
      pet.stats.mood = Math.min(100, (pet.stats.mood || 0) + (b.mood - 1) * 8 * dtH + b.comfort * 0.02 * dtH);
    }
  }
  setInterval(() => {
    applyTick();
    if (window.__housingTouched) { window.__housingTouched = false; save(); }
  }, 60000);

  /* ---------- операции с мебелью ---------- */
  function place(roomId, itemId, x, y) {
    const hs = ensureHousing();
    if (!hs || !hs.rooms[roomId]) return false;
    const occupied = hs.rooms[roomId].items.some(it => it.x === x && it.y === y);
    if (occupied) return false;
    hs.rooms[roomId].items.push({ id: itemId, x, y, uid: Date.now() + '-' + Math.floor(Math.random() * 999) });
    window.__housingTouched = true;
    save();
    if (window.Rooms) Rooms.refreshFurnishings(roomId);
    return true;
  }
  function move(roomId, uid, x, y) {
    const hs = ensureHousing();
    const r = hs && hs.rooms[roomId];
    if (!r) return false;
    const it = r.items.find(i => i.uid === uid);
    if (!it || r.items.some(o => o.uid !== uid && o.x === x && o.y === y)) return false;
    it.x = x; it.y = y;
    save();
    if (window.Rooms) Rooms.refreshFurnishings(roomId);
    return true;
  }
  function sell(roomId, uid) {
    const hs = ensureHousing();
    const r = hs && hs.rooms[roomId];
    if (!r) return 0;
    const idx = r.items.findIndex(i => i.uid === uid);
    if (idx < 0) return 0;
    const def = itemById(r.items[idx].id);
    const refund = Math.floor((def ? def.price : 0) * 0.5);
    r.items.splice(idx, 1);
    hs.stats.earned += refund;
    const h = H();
    if (h && h.addCoins) h.addCoins(refund);
    save();
    if (window.Rooms) Rooms.refreshFurnishings(roomId);
    return refund;
  }
  function buyItem(itemId, roomId, x, y) {
    const def = itemById(itemId);
    const h = H();
    const pet = h && h.getPet && h.getPet();
    if (!def || !pet) return { ok: false, error: 'нет товара' };
    if ((pet.coins || 0) < def.price) return { ok: false, error: 'мало монет (нужно ' + def.price + '◉)' };
    if (!place(roomId, itemId, x, y)) return { ok: false, error: 'клетка занята' };
    h.addCoins(-def.price);
    ensureHousing().stats.spent += def.price;
    save();
    return { ok: true };
  }
  function buyRoom(roomId) {
    const def = roomDef(roomId);
    const h = H();
    const pet = h && h.getPet && h.getPet();
    const hs = ensureHousing();
    if (!def || !pet || !hs) return { ok: false, error: 'нет комнаты' };
    if (hs.ownedRooms.indexOf(roomId) >= 0) return { ok: false, error: 'уже куплена' };
    if ((pet.coins || 0) < def.price) return { ok: false, error: 'мало монет (нужно ' + def.price + '◉)' };
    h.addCoins(-def.price);
    hs.stats.spent += def.price;
    hs.ownedRooms.push(roomId);
    hs.rooms[roomId] = { reno: 0, items: [] };
    save();
    const dlg = document.getElementById('hsRoomsDlg');
    if (dlg) dlg.classList.remove('on'); // вернуться в редактор
    if (window.Rooms) Rooms.refreshFurnishings(roomId);
    if (window.initRooms) initRooms(); // обновить вкладки комнат
    return { ok: true };
  }
  function renovate(roomId) {
    const hs = ensureHousing();
    const h = H();
    const pet = h && h.getPet && h.getPet();
    const r = hs && hs.rooms[roomId];
    if (!r || !pet) return { ok: false };
    if ((r.reno || 0) >= 4) return { ok: false, error: 'максимальный уровень ремонта' };
    const cost = renoCost(roomId);
    if ((pet.coins || 0) < cost) return { ok: false, error: 'мало монет (нужно ' + cost + '◉)' };
    h.addCoins(-cost);
    hs.stats.spent += cost;
    r.reno = (r.reno || 0) + 1;
    save();
    if (window.Rooms) Rooms.refreshFurnishings(roomId);
    return { ok: true, reno: r.reno };
  }

  /* ---------- виджет для сцены комнаты (generic) ---------- */
  function furnishingsHtml(roomId) {
    const hs = ensureHousing();
    const r = hs && hs.rooms[roomId];
    if (!r) return '';
    return r.items.map(it => {
      const def = itemById(it.id);
      if (!def) return '';
      return `<span class="hs-furn" style="grid-column:${it.x + 1};grid-row:${it.y + 1}" title="${def.name}">${def.icon}</span>`;
    }).join('');
  }

  /* ---------- UI: карточка в «Доме» + диалоги ---------- */
  function injectButton() {
    const grid = document.getElementById('decorGrid');
    if (!grid) return;
    const card = grid.closest('.card');
    if (!card || document.getElementById('hsOpenBtn')) return;
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <div class="h">🛋 Мебель и ремонт</div>
      <div class="muted small">Покупайте мебель, планируйте комнаты и улучшайте жилище — комфорт влияет на сон и настроение.</div>
      <div class="cg-dlg-btns" style="margin-top:8px">
        <button class="btn-main" id="hsOpenBtn">🛋 Открыть жилище</button>
      </div>`;
    card.insertAdjacentElement('afterend', div);
    div.querySelector('#hsOpenBtn').onclick = openEditor;
  }

  let edRoom = 'room';
  let selUid = null;
  let placing = null; // {itemId} — режим размещения после покупки

  function openEditor() {
    ensureHousing();
    let dlg = document.getElementById('hsDialog');
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'hsDialog';
      dlg.className = 'cg-dialog';
      dlg.innerHTML = `
        <div class="cg-dlg-inner">
          <div class="cook-head">🛋 Жилище <button class="fit-close" id="hsClose">✕</button></div>
          <div class="dlg-body"></div>
        </div>`;
      document.body.appendChild(dlg);
      dlg.querySelector('#hsClose').onclick = () => dlg.classList.remove('on');
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
    }
    edRoom = isOwned(edRoom) ? edRoom : 'room';
    renderEditor(dlg.querySelector('.dlg-body'));
    dlg.classList.add('on');
  }

  function renderEditor(body) {
    const hs = ensureHousing();
    const pet = H().getPet();
    const st = roomStats(edRoom);
    const r = hs.rooms[edRoom] || { reno: 0, items: [] };
    const def = roomDef(edRoom);
    const name = def ? def.name : (window.Rooms && Rooms.info(edRoom) ? Rooms.info(edRoom).name : edRoom);
    const b = bonuses();

    const tabs = hs.ownedRooms.map(id => {
      const d = roomDef(id);
      const nm = d ? d.icon + ' ' + d.name : (Rooms.info(id) ? Rooms.info(id).icon + ' ' + Rooms.info(id).name : id);
      return `<button class="chip hs-tab${id === edRoom ? ' on' : ''}" data-room="${id}">${nm}</button>`;
    }).join('');

    const cells = [];
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const it = r.items.find(i => i.x === x && i.y === y);
        const def2 = it ? itemById(it.id) : null;
        cells.push(`<button class="hs-cell${it ? ' filled' : ''}${it && it.uid === selUid ? ' sel' : ''}${placing ? ' placing' : ''}"
          data-x="${x}" data-y="${y}" ${it ? `data-uid="${it.uid}"` : ''}>${def2 ? def2.icon : ''}</button>`);
      }
    }

    body.innerHTML = `
      <div class="hs-tabs">${tabs}<button class="chip" id="hsBuyRoom">➕ Комната</button></div>
      <div class="hs-room-head">
        <b>${name}</b>
        <span class="muted small">Комфорт ${st.comfort} · Функциональность ${st.func} · Уровень ${'★'.repeat(st.level)}</span>
      </div>
      <div class="hs-grid">${cells.join('')}</div>
      <div class="muted small">${placing ? '🟢 Режим размещения: выберите свободную клетку' : 'Кликните по мебели — переместите или продайте'}</div>
      <div class="cg-dlg-btns">
        <button class="btn-main" id="hsCatalog">🛒 Каталог мебели</button>
        <button class="btn-ghost" id="hsReno">🔧 Ремонт (${renoCost(edRoom)}◉)</button>
      </div>
      <div class="hs-selbar" id="hsSelBar"></div>
      <div class="muted small">Бонусы жилища: сон ×${b.sleep.toFixed(2)} · настроение ×${b.mood.toFixed(2)} · работа ×${b.work.toFixed(2)} · досуг ×${b.fun.toFixed(2)}</div>
      <div class="muted small" id="hsStatus"></div>`;

    body.querySelectorAll('.hs-tab').forEach(t => {
      t.onclick = () => { edRoom = t.dataset.room; selUid = null; placing = null; renderEditor(body); };
    });
    body.querySelector('#hsBuyRoom').onclick = () => openRoomsShop(body);
    body.querySelector('#hsCatalog').onclick = () => openCatalog(body);
    body.querySelector('#hsReno').onclick = () => {
      const res = renovate(edRoom);
      const s = body.querySelector('#hsStatus');
      s.textContent = res.ok ? '✅ Ремонт выполнен! Комфорт +' + (res.reno * 5) : '⚠ ' + (res.error || 'не удалось');
      renderEditor(body);
      body.querySelector('#hsStatus').textContent = s.textContent;
    };

    body.querySelectorAll('.hs-cell').forEach(c => {
      c.onclick = () => {
        const x = +c.dataset.x, y = +c.dataset.y;
        const uid = c.dataset.uid;
        const s = body.querySelector('#hsStatus');
        if (placing) {
          const res = buyItem(placing.itemId, edRoom, x, y);
          placing = null;
          if (res.ok) { renderEditor(body); body.querySelector('#hsStatus').textContent = '✅ Куплено и размещено!'; }
          else { renderEditor(body); body.querySelector('#hsStatus').textContent = '⚠ ' + res.error; }
          return;
        }
        if (uid) {
          if (selUid === uid) { selUid = null; renderEditor(body); return; }
          selUid = uid;
          renderEditor(body);
          const bar = body.querySelector('#hsSelBar');
          const it = (ensureHousing().rooms[edRoom].items.find(i => i.uid === uid));
          const d2 = it ? itemById(it.id) : null;
          if (bar && d2) {
            bar.innerHTML = `<span>${d2.icon} ${d2.name} · комфорт ${d2.comfort}</span>
              <button class="chip" id="hsSell">💸 Продать (${Math.floor(d2.price * 0.5)}◉)</button>`;
            bar.querySelector('#hsSell').onclick = () => {
              const got = sell(edRoom, uid);
              selUid = null;
              renderEditor(body);
              body.querySelector('#hsStatus').textContent = '✅ Продано за ' + got + '◉';
            };
          }
          return;
        }
        if (selUid) {
          const ok = move(edRoom, selUid, x, y);
          selUid = null;
          renderEditor(body);
          body.querySelector('#hsStatus').textContent = ok ? '✅ Перемещено' : '⚠ Клетка занята';
        }
      };
    });
  }

  /* каталог: покупка → режим размещения */
  function openCatalog(body) {
    let dlg = document.getElementById('hsCatalogDlg');
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'hsCatalogDlg';
      dlg.className = 'cg-dialog';
      dlg.innerHTML = `
        <div class="cg-dlg-inner">
          <div class="cook-head">🛒 Каталог мебели <button class="fit-close" id="hsCatClose">✕</button></div>
          <div class="dlg-body"></div>
        </div>`;
      document.body.appendChild(dlg);
      dlg.querySelector('#hsCatClose').onclick = () => dlg.classList.remove('on');
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
    }
    const cb = dlg.querySelector('.dlg-body');
    const pet = H().getPet();
    let rows = '';
    CAT.categories.forEach(cat => {
      rows += `<label class="cg-lbl">${cat.name}</label><div class="hs-cat-row">`;
      CAT.items.filter(i => i.cat === cat.id).forEach(i => {
        rows += `<div class="hs-cat-item">
          <div class="hs-cat-ic">${i.icon}</div>
          <div class="hs-cat-name">${i.name}</div>
          <div class="muted small">уют ${i.comfort} · польза ${i.func}</div>
          <button class="chip hs-buy" data-id="${i.id}">${i.price}◉</button>
        </div>`;
      });
      rows += '</div>';
    });
    cb.innerHTML = `<div class="muted small">Монет: ${pet ? pet.coins : 0}◉ · после покупки выберите клетку в комнате</div>${rows}`;
    cb.querySelectorAll('.hs-buy').forEach(btn => {
      btn.onclick = () => {
        placing = { itemId: btn.dataset.id };
        selUid = null;
        dlg.classList.remove('on');
        renderEditor(body);
        body.querySelector('#hsStatus').textContent = '🟢 Выберите свободную клетку для размещения';
      };
    });
    dlg.classList.add('on');
  }

  /* магазин комнат */
  function openRoomsShop(body) {
    let dlg = document.getElementById('hsRoomsDlg');
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'hsRoomsDlg';
      dlg.className = 'cg-dialog';
      dlg.innerHTML = `
        <div class="cg-dlg-inner">
          <div class="cook-head">➕ Новые комнаты <button class="fit-close" id="hsRoomsClose">✕</button></div>
          <div class="dlg-body"></div>
        </div>`;
      document.body.appendChild(dlg);
      dlg.querySelector('#hsRoomsClose').onclick = () => dlg.classList.remove('on');
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
    }
    const rb = dlg.querySelector('.dlg-body');
    const pet = H().getPet();
    const hs = ensureHousing();
    rb.innerHTML = `<div class="muted small">Монет: ${pet ? pet.coins : 0}◉</div>` +
      CAT.rooms.map(rm => {
        const owned = hs.ownedRooms.indexOf(rm.id) >= 0;
        return `<div class="hs-room-item">
          <div class="hs-cat-ic">${rm.icon}</div>
          <div><b>${rm.name}</b><div class="muted small">${rm.desc}</div></div>
          <button class="chip hs-buyroom" data-id="${rm.id}" ${owned ? 'disabled' : ''}>${owned ? '✓ есть' : rm.price + '◉'}</button>
        </div>`;
      }).join('');
    rb.querySelectorAll('.hs-buyroom').forEach(btn => {
      btn.onclick = () => {
        const res = buyRoom(btn.dataset.id);
        if (res.ok) {
          btn.disabled = true;
          btn.textContent = '✓ есть';
          H().toast && H().toast('✅ Комната куплена! Она появилась в переключателе комнат.');
          dlg.classList.remove('on'); // магазин закрыт — возвращаемся в редактор
          renderEditor(body);
        } else {
          const st = rb.querySelector('#hsRoomStatus') || (() => {
            const d = document.createElement('div');
            d.id = 'hsRoomStatus';
            d.className = 'muted small';
            rb.appendChild(d);
            return d;
          })();
          st.textContent = '⚠ ' + res.error;
        }
      };
    });
    dlg.classList.add('on');
  }

  /* ---------- старт ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    ensureHousing();
    injectButton();
  });

  window.Housing = {
    ensureHousing, isOwned, roomStats, bonuses, applyTick,
    place, move, sell, buyItem, buyRoom, renovate, renoCost,
    furnishingsHtml, openEditor, injectButton,
    get catalog() { return CAT; },
  };
})();

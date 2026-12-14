/* =========================================================
   КОМНАТЫ — пиксельные интерьеры
   Комната (стол, стул, ноутбук, 2-й монитор, комод, вешалка),
   Кухня, Ванная, Гостиная (ТВ + игровая консоль)
   Всё рисуется CSS/DOM, без картинок.
   ========================================================= */
(function () {
  const ROOMS = [
    {
      id: 'room',
      name: 'Комната',
      icon: '🛋',
      floor: 'wood',
      hint: 'ноутбук · 2-й монитор · комод · вешалка',
    },
    { id: 'kitchen', name: 'Кухня', icon: '🍳', floor: 'tile', hint: 'холодильник · плита · стол' },
    { id: 'bath', name: 'Ванная', icon: '🛁', floor: 'tileblue', hint: 'ванна · раковина · полотенца' },
    { id: 'living', name: 'Гостиная', icon: '🎮', floor: 'carpet', hint: 'диван · ТВ · игровая консоль' },
    // Новые комнаты (Этап 10): сцена строится из мебели Housing
    { id: 'nursery', name: 'Детская', icon: '🧒', floor: 'wood', generic: true, hint: 'мебель из каталога жилища' },
    { id: 'office', name: 'Кабинет', icon: '📚', floor: 'wood', generic: true, hint: 'мебель из каталога жилища' },
    { id: 'gym', name: 'Спортзал', icon: '🏋', floor: 'tileblue', generic: true, hint: 'мебель из каталога жилища' },
    { id: 'cinema', name: 'Кинотеатр', icon: '🎬', floor: 'carpet', generic: true, hint: 'мебель из каталога жилища' },
  ];

  let currentRoom = 'room';
  let onRoomChange = null;

  /* ---------- строительные блоки ---------- */
  const el = (tag, cls, style, html) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (style) n.style.cssText = style;
    if (html != null) n.innerHTML = html;
    return n;
  };

  function windowView(night) {
    return el('div', 'r-window' + (night ? ' night' : ''),
      null,
      `<div class="r-window-glass">
         <div class="r-cloud"></div>
         <div class="r-sun"></div>
       </div>
       <div class="r-window-sill"></div>
       <div class="r-curtain left"></div>
       <div class="r-curtain right"></div>`);
  }

  function rug(color) {
    return el('div', 'r-rug', `background:${color}`);
  }

  /* ---------- КОМНАТА ---------- */
  function roomBedroom() {
    const r = el('div', 'room room-bedroom');
    r.appendChild(windowView(false));

    // стол + ноутбук + второй монитор
    const desk = el('div', 'r-desk', null,
      `<div class="r-desk-top"></div>
       <div class="r-desk-leg l"></div>
       <div class="r-desk-leg r"></div>
       <div class="r-laptop">
         <div class="r-laptop-screen"><div class="r-code"></div></div>
         <div class="r-laptop-base"></div>
       </div>
       <div class="r-monitor">
         <div class="r-monitor-screen"><div class="r-monitor-ui"></div></div>
         <div class="r-monitor-stand"></div>
       </div>
       <div class="r-mug"></div>
       <div class="r-keyboard"></div>`);
    r.appendChild(desk);

    // стул
    r.appendChild(el('div', 'r-chair', null,
      `<div class="r-chair-back"></div>
       <div class="r-chair-seat"></div>
       <div class="r-chair-leg l"></div>
       <div class="r-chair-leg r"></div>`));

    // комод для одежды
    r.appendChild(el('div', 'r-dresser', null,
      `<div class="r-dresser-top"></div>
       <div class="r-drawer"><span class="r-handle"></span></div>
       <div class="r-drawer"><span class="r-handle"></span></div>
       <div class="r-drawer"><span class="r-handle"></span></div>
       <div class="r-dresser-feet"></div>`));

    // вешалка на стене
    r.appendChild(el('div', 'r-rack', null,
      `<div class="r-rack-bar"></div>
       <div class="r-hanger h1"><span></span></div>
       <div class="r-hanger h2"><span></span></div>
       <div class="r-hanger h3"><span></span></div>`));

    r.appendChild(rug('#6b4f8f'));
    r.appendChild(el('div', 'r-floor'));
    return r;
  }

  /* ---------- КУХНЯ ---------- */
  function roomKitchen() {
    const r = el('div', 'room room-kitchen');
    r.appendChild(windowView(false));

    r.appendChild(el('div', 'r-fridge', null,
      `<div class="r-fridge-body">
         <div class="r-fridge-door"></div>
         <div class="r-fridge-handle"></div>
         <div class="r-fridge-magnet"></div>
       </div>`));

    r.appendChild(el('div', 'r-counter', null,
      `<div class="r-counter-top"></div>
       <div class="r-cabinet"><span></span></div>
       <div class="r-cabinet"><span></span></div>`));

    r.appendChild(el('div', 'r-stove', null,
      `<div class="r-stove-top">
         <div class="r-burner on"></div><div class="r-burner"></div>
         <div class="r-burner"></div><div class="r-burner"></div>
       </div>
       <div class="r-oven"><span class="r-oven-glass"></span><span class="r-knob"></span></div>
       <div class="r-pot"><div class="r-steam"></div></div>`));

    r.appendChild(el('div', 'r-table', null,
      `<div class="r-table-top">
         <div class="r-plate"></div>
         <div class="r-cup"></div>
       </div>
       <div class="r-table-leg l"></div>
       <div class="r-table-leg r"></div>`));

    r.appendChild(el('div', 'r-stool', null,
      `<div class="r-stool-seat"></div><div class="r-stool-leg"></div>`));

    r.appendChild(el('div', 'r-shelf', null,
      `<div class="r-shelf-board"></div>
       <div class="r-jar j1"></div><div class="r-jar j2"></div><div class="r-jar j3"></div>`));

    r.appendChild(rug('#8a5a34'));
    r.appendChild(el('div', 'r-floor'));
    return r;
  }

  /* ---------- ВАННАЯ ---------- */
  function roomBath() {
    const r = el('div', 'room room-bath');
    r.appendChild(windowView(false));

    r.appendChild(el('div', 'r-bathtub', null,
      `<div class="r-tub-rim"></div>
       <div class="r-tub-body"><div class="r-tub-water"></div></div>
       <div class="r-tub-leg l"></div>
       <div class="r-tub-leg r"></div>
       <div class="r-faucet"></div>`));

    r.appendChild(el('div', 'r-sink', null,
      `<div class="r-mirror"></div>
       <div class="r-sink-bowl"></div>
       <div class="r-sink-pipe"></div>
       <div class="r-tap"></div>`));

    r.appendChild(el('div', 'r-toilet', null,
      `<div class="r-toilet-tank"></div>
       <div class="r-toilet-bowl"></div>`));

    r.appendChild(el('div', 'r-towel', null,
      `<div class="r-towel-bar"></div>
       <div class="r-towel-cloth t1"></div>
       <div class="r-towel-cloth t2"></div>`));

    r.appendChild(el('div', 'r-tiles'));
    r.appendChild(el('div', 'r-floor'));
    return r;
  }

  /* ---------- ГОСТИНАЯ: ТВ + консоль ---------- */
  function roomLiving() {
    const r = el('div', 'room room-living');
    r.appendChild(windowView(true));

    // телевизор на тумбе
    r.appendChild(el('div', 'r-tv-unit', null,
      `<div class="r-tv">
         <div class="r-tv-screen">
           <div class="r-tv-game">
             <span class="r-pixel p1"></span><span class="r-pixel p2"></span>
             <span class="r-pixel p3"></span><span class="r-pixel p4"></span>
             <span class="r-tv-score">P1 9999</span>
           </div>
           <div class="r-tv-scan"></div>
         </div>
         <div class="r-tv-stand"></div>
       </div>
       <div class="r-console">
         <div class="r-console-body">
           <span class="r-console-led"></span>
           <span class="r-console-slot"></span>
         </div>
         <div class="r-pad">
           <span class="r-dpad"></span>
           <span class="r-btn a"></span>
           <span class="r-btn b"></span>
         </div>
       </div>
       <div class="r-unit-cab"><span></span><span></span></div>`));

    // диван
    r.appendChild(el('div', 'r-sofa', null,
      `<div class="r-sofa-back"></div>
       <div class="r-sofa-seat"><div class="r-cushion c1"></div><div class="r-cushion c2"></div></div>
       <div class="r-sofa-arm l"></div>
       <div class="r-sofa-arm r"></div>
       <div class="r-sofa-leg l"></div>
       <div class="r-sofa-leg r"></div>`));

    // столик с попкорном
    r.appendChild(el('div', 'r-coffee', null,
      `<div class="r-coffee-top"><div class="r-popcorn"></div></div>
       <div class="r-coffee-leg"></div>`));

    // колонки и постер
    r.appendChild(el('div', 'r-poster', null, `<div class="r-poster-art"></div>`));
    r.appendChild(rug('#3f6ea8'));
    r.appendChild(el('div', 'r-floor'));
    return r;
  }

  const BUILDERS = {
    room: roomBedroom,
    kitchen: roomKitchen,
    bath: roomBath,
    living: roomLiving,
  };

  /** Общая сцена для новых комнат: оболочка + мебель из жилища (Этап 10) */
  function roomGeneric(id) {
    const info = ROOMS.find(r => r.id === id) || {};
    const node = el('div', 'room room-generic gen-' + id + ' floor-' + (info.floor || 'wood'));
    node.innerHTML =
      '<div class="gen-wall"></div><div class="gen-floor"></div>' +
      '<div class="gen-badge">' + (info.icon || '🏠') + '</div>' +
      '<div class="room-furn" data-furn="' + id + '"></div>';
    return node;
  }
  ['nursery', 'office', 'gym', 'cinema'].forEach(id => { BUILDERS[id] = () => roomGeneric(id); });

  /* ---------- публичное API ---------- */
  const api = {
    list: ROOMS,
    get current() { return currentRoom; },
    info(id) { return ROOMS.find(r => r.id === (id || currentRoom)); },

    mount(host, opts) {
      opts = opts || {};
      onRoomChange = opts.onChange || null;
      if (!host) return;
      if (!host.querySelector('.room')) {
        Object.keys(BUILDERS).forEach(id => {
          const node = BUILDERS[id]();
          node.dataset.room = id;
          node.style.display = id === currentRoom ? 'block' : 'none';
          host.appendChild(node);
        });
      }
      this.refreshFurnishings();
      this.set(currentRoom, true);
    },

    set(id, silent) {
      if (!BUILDERS[id]) return;
      currentRoom = id;
      document.querySelectorAll('.room[data-room]').forEach(n => {
        n.style.display = n.dataset.room === id ? 'block' : 'none';
      });
      document.querySelectorAll('.room-tab').forEach(b => {
        b.classList.toggle('on', b.dataset.room === id);
      });
      const info = this.info(id);
      const label = document.getElementById('roomName');
      if (label && info) label.textContent = info.name;
      const hint = document.getElementById('roomHint');
      if (hint && info) hint.textContent = info.hint;
      if (!silent && onRoomChange) onRoomChange(id, info);
      return info;
    },

    next(dir) {
      // новые комнаты участвуют в переключении только после покупки (Этап 10)
      const list = ROOMS.filter(r => !r.generic || (window.Housing && Housing.isOwned && Housing.isOwned(r.id)));
      const i = list.findIndex(r => r.id === currentRoom);
      const n = (i + (dir > 0 ? 1 : -1) + list.length) % list.length;
      return this.set(list[n].id);
    },

    /** Обновить мебель в generic-комнатах (вызывается Housing) */
    refreshFurnishings(id) {
      const ids = id ? [id] : ROOMS.filter(r => r.generic).map(r => r.id);
      ids.forEach(rid => {
        const host = document.querySelector('.room[data-room="' + rid + '"] .room-furn');
        if (host) host.innerHTML = window.Housing && Housing.furnishingsHtml ? Housing.furnishingsHtml(rid) : '';
      });
    },
  };

  window.Rooms = api;
})();

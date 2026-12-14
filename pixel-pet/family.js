/* ============================================================
   family.js — Этап 11 «Семья» (ТЗ §19)
   Отношения, дети, наследование, древо поколений.
   Расширение window.Family (career.js) — старые входы работают:
   data-act="family" → Family.open() теперь открывает семейный центр.
   Данные живут в единственном сохранении: pet.family + pet.tree (tama_pet_v1).
   ============================================================ */
(function () {
  const H = () => window.TamaHooks;

  const CHILD_NAMES = ['Малыш', 'Пиксель-мл.', 'Крошка', 'Пуговка', 'Звёздочка', 'Огонёк', 'Капелька', 'Лучик'];
  const TRAITS = [
    { id: 'logic', name: 'Логик', icon: '🧩' },
    { id: 'memory', name: 'Память', icon: '🧠' },
    { id: 'comm', name: 'Оратор', icon: '🎤' },
    { id: 'empathy', name: 'Душа', icon: '💗' },
    { id: 'creativity', name: 'Художник', icon: '🎨' },
    { id: 'focus', name: 'Трудяга', icon: '🎯' },
  ];
  const LOVE_CAP_DAY = 30;   // предел роста любви в день (анти-фарм)
  const CARE_CAP_DAY = 30;   // предел роста заботы в день
  const TREE_CAP = 24;

  /* ---------- состояние и миграция ---------- */
  function ensure() {
    const pet = H().getPet();
    if (!pet) return null;
    if (!pet.tree) pet.tree = [];
    const f = pet.family;
    if (f) {
      if (!f.children) {
        f.children = [];
        if (typeof f.child === 'string') {
          f.children.push({ name: f.child, born: f.childBorn || Date.now(), colors: null, trait: null, care: 0 });
        }
      }
      if (f.love == null) f.love = 50;
      if (!f.status) f.status = 'married'; // создание семьи в legacy = свадьба
      if (!f.dayKey) f.dayKey = '';
      if (f.loveDay == null) f.loveDay = 0;
      if (f.careDay == null) f.careDay = 0;
      f.child = f.children[0] ? f.children[0].name : null; // легаси-поле синхронизируем
    }
    return pet.family;
  }

  function dayReset(f) {
    const key = new Date().toISOString().slice(0, 10);
    if (f.dayKey !== key) { f.dayKey = key; f.loveDay = 0; f.careDay = 0; }
  }

  function save() { const h = H(); if (h && h.save) h.save(true); }

  /* ---------- оттенки для детей (смесь цветов родителей) ---------- */
  function mixHex(a, b) {
    if (!a || !b) return a || b || '#9b8cf5';
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    return '#' + pa.map((v, i) => Math.round((v + pb[i]) / 2).toString(16).padStart(2, '0')).join('');
  }

  /* ---------- отношения ---------- */
  function relationActions() {
    const pet = H().getPet();
    const f = ensure();
    if (!f) return;
    dayReset(f);

    function love(n) {
      const room = Math.max(0, LOVE_CAP_DAY - f.loveDay);
      const add = Math.min(n, room);
      f.love = Math.max(0, Math.min(100, f.love + add));
      f.loveDay += add;
    }

    return {
      walk() {
        if (pet.sleeping) return H().toast('Питомец спит 💤');
        if (pet.stats.energy < 10) return H().toast('Нет сил на прогулку — нужен отдых');
        H().addStat('energy', -6);
        H().addStat('mood', 6);
        love(6);
        if (pet.friendCtx && pet.friendCtx.friend) pet.friendCtx.friend.trust = Math.min(100, pet.friendCtx.friend.trust + 2);
        H().logSay(`Прогулка вдвоём с ${f.partner}. Любовь ${Math.round(f.love)}%.`);
        H().setFace('happy', 1500);
        H().save(true);
        refresh();
      },
      dinner() {
        if (pet.sleeping) return H().toast('Питомец спит 💤');
        if (pet.stats.energy < 10) return H().toast('Нет сил на ужин');
        if ((pet.coins || 0) < 10) return H().toast('Нужно 10◉ на ужин');
        H().addCoins(-10);
        H().addStat('energy', -6);
        H().addStat('hunger', 10);
        love(8);
        H().logSay(`Ужин при свечах с ${f.partner}.`);
        H().melody([523, 659, 784]);
        H().save(true);
        refresh();
      },
      gift() {
        if ((pet.coins || 0) < 25) return H().toast('Подарок стоит 25◉');
        H().addCoins(-25);
        H().addStat('mood', 6);
        love(10);
        H().logSay(`Подарок для ${f.partner}: любовь ${Math.round(f.love)}%.`);
        H().floatFxAt && H().floatFxAt('#fmPartner', '💝');
        H().save(true);
        refresh();
      },
    };
  }

  /* ---------- дети ---------- */
  function childStage(c) {
    const h = (Date.now() - (c.born || Date.now())) / 3600e3;
    if (h < 48) return { name: 'Малыш', icon: '👶' };
    if (h < 120) return { name: 'Школьник', icon: '🧒' };
    return { name: 'Взрослый', icon: '🧑' };
  }

  function addChild() {
    const pet = H().getPet();
    const f = ensure();
    if (!f) return;
    if (f.children.length >= 3) return H().toast('В семье уже трое детей 👨‍👩‍👧‍👦');
    const used = f.children.map(c => c.name);
    const pool = CHILD_NAMES.filter(n => used.indexOf(n) < 0);
    const name = pool[Math.floor(Math.random() * pool.length)] || ('Малыш ' + (f.children.length + 1));
    const petColors = (pet.colors || {});
    const partnerColors = f.partnerColors || {};
    const trait = TRAITS[Math.floor(Math.random() * TRAITS.length)];
    f.children.push({
      name,
      born: Date.now(),
      colors: {
        body: mixHex(petColors.body, partnerColors.body),
        accent: mixHex(petColors.accent, partnerColors.accent),
      },
      trait: Object.assign({}, trait),
      care: 10,
    });
    f.child = f.children[0].name;
    H().addStat('mood', 25);
    H().melody([784, 988, 1175]);
    H().logSay(`В семье появился ребёнок: ${name}.`);
    save();
    refresh();
    H().modal('👶 Пополнение!', `В семье появился <b>${name}</b>.<br>
      <span class="muted small">Черта характера: ${trait.icon} ${trait.name}. Заботьтесь — ребёнок станет наследником.</span>`,
      [{ label: 'Ура!', primary: true }]);
  }

  function childActions() {
    const pet = H().getPet();
    const f = ensure();
    if (!f) return {};
    dayReset(f);

    function care(i, n, mood) {
      const room = Math.max(0, CARE_CAP_DAY - f.careDay);
      const add = Math.min(n, room);
      const c = f.children[i];
      if (!c) return 0;
      c.care = Math.max(0, Math.min(100, c.care + add));
      f.careDay += add;
      if (mood) H().addStat('mood', mood);
      return add;
    }

    return {
      play(i) {
        if (pet.sleeping) return H().toast('Питомец спит 💤');
        if (pet.stats.energy < 6) return H().toast('Нет сил играть');
        H().addStat('energy', -4);
        care(i, 8, 5);
        if (window.Skills) Skills.addSkill(pet, 'empathy', 2);
        H().logSay(`Играет с ребёнком ${f.children[i].name}.`);
        H().setFace('happy', 1200);
        save();
        refresh();
      },
      teach(i) {
        if (pet.sleeping) return H().toast('Питомец спит 💤');
        if (pet.stats.energy < 6) return H().toast('Нет сил заниматься');
        H().addStat('energy', -5);
        care(i, 8, 4);
        if (window.Skills) Skills.addSkill(pet, 'focus', 2);
        H().logSay(`Занимается с ребёнком ${f.children[i].name} (${f.children[i].trait ? f.children[i].trait.name : 'развитие'}).`);
        save();
        refresh();
      },
    };
  }

  /* ---------- древо поколений ---------- */
  function topSkill(pet) {
    const s = pet.skills || {};
    let best = null, bv = -1;
    Object.keys(s).forEach(k => { if (s[k] > bv) { bv = s[k]; best = k; } });
    return best;
  }

  function pushTreeSnapshot() {
    const pet = H().getPet();
    const f = ensure();
    if (!pet || pet.tree.some(e => e.gen === (pet.generation || 1) && e.role === 'self')) return;
    pet.tree.push({
      name: pet.name, gen: pet.generation || 1, role: 'self', born: pet.born,
      color: (pet.colors && pet.colors.body) || '#9b8cf5', trait: topSkill(pet),
    });
    if (f) {
      pet.tree.push({
        name: f.partner, gen: pet.generation || 1, role: 'partner',
        color: (f.partnerColors && f.partnerColors.body) || '#f58ca8', trait: 'empathy',
      });
      f.children.forEach(c => {
        pet.tree.push({
          name: c.name, gen: pet.generation || 1, role: 'child',
          color: (c.colors && c.colors.body) || '#8cf5b8', trait: c.trait ? c.trait.id : null,
        });
      });
    }
    while (pet.tree.length > TREE_CAP) pet.tree.shift();
  }

  /* ---------- наследование (перерождение) ---------- */
  function heirInfo() {
    const f = ensure();
    const out = { coinsPct: 0, traitBonus: [], children: [] };
    if (!f) return out;
    f.children.forEach(c => {
      const heir = c.care >= 50;
      if (heir) out.coinsPct = 10;
      out.children.push({ name: c.name, care: Math.round(c.care), heir, trait: c.trait });
      if (heir && c.trait) out.traitBonus.push(c.trait);
    });
    return out;
  }

  // оборачиваем перерождение: снимок в древо + бонусы наследника.
  // ВАЖНО: app.js грузится ПОСЛЕ family.js — ставим обёртку на DOMContentLoaded.
  function installReincarnateWrap() {
    const h = H();
    if (!h || typeof h.reincarnate !== 'function' || h.__famWrapped) return;
    h.__famWrapped = true;
    const orig = h.reincarnate;
    h.reincarnate = function (data) {
      const pet = h.getPet();
      const preCoins = pet ? (pet.coins || 0) : 0;
      pushTreeSnapshot();
      const heir = heirInfo();
      const r = orig(data);
      // бонусы наследника: +10% к унаследованным монетам, черта → +5 навыка
      const pet2 = h.getPet();
      if (pet2 && heir.coinsPct > 0) {
        h.addCoins(Math.round((preCoins * 0.5 + 20) * heir.coinsPct / 100));
      }
      if (pet2 && heir.traitBonus.length) {
        if (!pet2.skills) pet2.skills = {};
        heir.traitBonus.forEach(t => {
          pet2.skills[t.id] = (pet2.skills[t.id] || 0) + 5;
        });
        h.logSay && h.logSay('Наследник(и) передали черты семьи новому поколению ✨');
      }
      return r;
    };
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installReincarnateWrap);
  } else {
    installReincarnateWrap();
  }

  /* ---------- пассивный эффект: любовь греет настроение ---------- */
  let lastTick = Date.now();
  function applyTick(dtH) {
    const h = H();
    const pet = h && h.getPet && h.getPet();
    const f = pet && pet.family;
    if (!pet || !pet.stats || !f) return;
    if (dtH == null) {
      const now = Date.now();
      dtH = Math.min(24, (now - lastTick) / 3600e3);
      lastTick = now;
      if (dtH <= 0) return;
    }
    if (f.love >= 80) pet.stats.mood = Math.min(100, (pet.stats.mood || 0) + 0.3 * dtH);
  }

  /* ---------- UI: семейный центр ---------- */
  function refresh() {
    const body = document.querySelector('#fmDialog .dlg-body');
    if (body && document.getElementById('fmDialog').classList.contains('on')) render(body, currentTab);
  }
  let currentTab = 'rel';

  function open() {
    ensure();
    let dlg = document.getElementById('fmDialog');
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'fmDialog';
      dlg.className = 'cg-dialog';
      dlg.innerHTML = `
        <div class="cg-dlg-inner fm-inner">
          <div class="cook-head">👨‍👩‍👧 Семья <button class="fit-close" id="fmClose">✕</button></div>
          <div class="fm-tabs" id="fmTabs">
            <button class="fm-tab on" data-t="rel">💑 Отношения</button>
            <button class="fm-tab" data-t="kids">👶 Дети</button>
            <button class="fm-tab" data-t="tree">🌳 Древо</button>
            <button class="fm-tab" data-t="heir">🏛 Наследие</button>
          </div>
          <div class="dlg-body"></div>
        </div>`;
      document.body.appendChild(dlg);
      dlg.querySelector('#fmClose').onclick = () => dlg.classList.remove('on');
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
      dlg.querySelectorAll('.fm-tab').forEach(b => {
        b.onclick = () => {
          currentTab = b.dataset.t;
          dlg.querySelectorAll('.fm-tab').forEach(x => x.classList.toggle('on', x === b));
          render(dlg.querySelector('.dlg-body'), currentTab);
        };
      });
    }
    render(dlg.querySelector('.dlg-body'), currentTab);
    dlg.classList.add('on');
  }

  function render(body, tab) {
    if (tab === 'rel') renderRel(body);
    else if (tab === 'kids') renderKids(body);
    else if (tab === 'tree') renderTree(body);
    else renderHeir(body);
  }

  function loveBar(v) {
    return `<div class="fm-bar"><div class="fm-bar-fill" style="width:${Math.round(v)}%"></div>
      <span class="fm-bar-t">${Math.round(v)}%</span></div>`;
  }

  function renderRel(body) {
    const pet = H().getPet();
    const f = ensure();
    const friend = pet.friendCtx && pet.friendCtx.friend;
    const per = window.Growth ? Growth.periodOf(pet) : null;
    const adult = per && ['adult', 'maturity'].indexOf(per.id) >= 0;

    if (!f) {
      const trust = friend ? Math.round(friend.trust) : 0;
      body.innerHTML = `
        <div class="fm-card">
          <div class="fm-h">💑 Отношения</div>
          ${friend
            ? `<div class="fm-partner" id="fmPartner">
                 <div class="fm-ava" style="background:${(friend.colors && friend.colors.body) || '#9b8cf5'}"></div>
                 <div><b>${friend.name}</b><div class="muted small">Доверие ${trust}% · нужно 55%</div></div>
               </div>
               ${loveBar(trust)}`
            : `<div class="muted small">Сначала познакомьтесь с другом (кнопка «👋 Друг» на главном экране).</div>`}
        </div>
        <div class="fm-card">
          <button class="btn primary" id="fmCreate" ${(!friend || trust < 55 || !adult) ? 'disabled' : ''}>💍 Создать семью</button>
          <div class="muted small">${!adult
            ? 'Семью создают во взрослости (этап «Взрослый»).'
            : (!friend ? 'Нужен друг.' : (trust < 55 ? `Доверие друга: ${trust}% / 55%. Общайтесь чаще!` : 'Всё готово для семьи!'))}</div>
        </div>`;
      const b = body.querySelector('#fmCreate');
      if (b && !b.disabled) {
        b.onclick = () => {
          pet.family = {
            partner: friend.name,
            partnerColors: friend.colors ? Object.assign({}, friend.colors) : null,
            status: 'married', love: 50, since: Date.now(),
            child: null, children: [], dayKey: '', loveDay: 0, careDay: 0,
          };
          H().melody([523, 659, 784, 1046]);
          H().addStat('mood', 20);
          H().logSay(`Создана семья с ${friend.name}.`);
          save();
          refresh();
        };
      }
      return;
    }

    const acts = relationActions();
    body.innerHTML = `
      <div class="fm-card">
        <div class="fm-h">💑 Семья с ${f.partner} <span class="fm-badge">💍 ${f.status === 'married' ? 'в браке' : 'встречаются'}</span></div>
        <div class="fm-partner" id="fmPartner">
          <div class="fm-ava" style="background:${(f.partnerColors && f.partnerColors.body) || '#f58ca8'}"></div>
          <div><b>${f.partner}</b><div class="muted small">вместе с ${new Date(f.since || Date.now()).toLocaleDateString('ru-RU')}</div></div>
        </div>
        <div class="fm-label">Любовь</div>
        ${loveBar(f.love)}
        <div class="muted small">Сегодня +${f.loveDay || 0}/${LOVE_CAP_DAY} (предел в день)</div>
      </div>
      <div class="fm-card">
        <div class="fm-h">Вместе</div>
        <div class="fm-acts">
          <button class="btn" id="fmWalk">🚶 Прогулка</button>
          <button class="btn" id="fmDinner">🍽 Ужин (10◉)</button>
          <button class="btn" id="fmGift">🎁 Подарок (25◉)</button>
        </div>
        <div class="muted small">Общее время укрепляет семью и поднимает настроение. Высокая любовь (80%+) дарит уют: настроение растёт само.</div>
      </div>`;
    body.querySelector('#fmWalk').onclick = acts.walk;
    body.querySelector('#fmDinner').onclick = acts.dinner;
    body.querySelector('#fmGift').onclick = acts.gift;
  }

  function renderKids(body) {
    const f = ensure();
    const acts = childActions();
    const kids = f ? f.children : [];
    body.innerHTML = `
      <div class="fm-card">
        <div class="fm-h">👶 Дети <span class="muted small">${kids.length}/3</span></div>
        ${kids.length === 0 ? '<div class="muted small">В семье пока нет детей.</div>' : ''}
        ${kids.map((c, i) => {
          const stg = childStage(c);
          return `
          <div class="fm-child">
            <div class="fm-ava" style="background:${(c.colors && c.colors.body) || '#8cf5b8'}"></div>
            <div class="fm-child-info">
              <b>${stg.icon} ${c.name}</b>
              <div class="muted small">${stg.name}${c.trait ? ' · ' + c.trait.icon + ' ' + c.trait.name : ''}</div>
              <div class="fm-label">Забота</div>
              ${loveBar(c.care)}
            </div>
            <div class="fm-child-acts">
              <button class="chip" data-play="${i}">🎲 Поиграть</button>
              <button class="chip" data-teach="${i}">📖 Занятия</button>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="fm-card">
        <button class="btn primary" id="fmAddChild" ${(!f || kids.length >= 3) ? 'disabled' : ''}>👶 Завести ребёнка</button>
        <div class="muted small">Забота растёт от общения (предел ${CARE_CAP_DAY}/день). При заботе 50%+ ребёнок становится наследником.</div>
      </div>`;
    body.querySelectorAll('[data-play]').forEach(b => { b.onclick = () => acts.play(+b.dataset.play); });
    body.querySelectorAll('[data-teach]').forEach(b => { b.onclick = () => acts.teach(+b.dataset.teach); });
    const add = body.querySelector('#fmAddChild');
    if (add && !add.disabled) add.onclick = addChild;
  }

  function renderTree(body) {
    const pet = H().getPet();
    const f = ensure();
    const tree = (pet.tree || []).slice();
    const gen = pet.generation || 1;

    function node(e) {
      const roleName = e.role === 'self' ? 'питомец' : (e.role === 'partner' ? 'партнёр' : 'ребёнок');
      return `
        <div class="fm-node fm-${e.role}">
          <div class="fm-ava" style="background:${e.color}"></div>
          <div><b>${e.name}</b><div class="muted small">пок. ${e.gen} · ${roleName}${e.trait ? ' · ' + e.trait : ''}</div></div>
        </div>`;
    }

    body.innerHTML = `
      <div class="fm-card">
        <div class="fm-h">🌳 Древо семьи</div>
        ${tree.length === 0 ? '<div class="muted small">Древо заполнится по мере поколений: каждое перерождение сохраняет ветвь.</div>' : ''}
        ${tree.map(node).join('')}
      </div>
      <div class="fm-card">
        <div class="fm-h">Текущее поколение ${gen}</div>
        ${node({ name: pet.name, gen, role: 'self', color: (pet.colors && pet.colors.body) || '#9b8cf5', trait: topSkill(pet) })}
        ${f ? node({ name: f.partner, gen, role: 'partner', color: (f.partnerColors && f.partnerColors.body) || '#f58ca8', trait: 'empathy' }) : ''}
        ${f ? f.children.map(c => node({ name: c.name, gen, role: 'child', color: (c.colors && c.colors.body) || '#8cf5b8', trait: c.trait ? c.trait.id : null })).join('') : ''}
      </div>`;
  }

  function renderHeir(body) {
    const pet = H().getPet();
    const heir = heirInfo();
    body.innerHTML = `
      <div class="fm-card">
        <div class="fm-h">🏛 Наследование</div>
        <div class="muted small">При перерождении новое поколение получает половину монет и часть навыков (как и раньше). Семья добавляет своё:</div>
        <ul class="fm-heir-list">
          <li>💰 <b>+${heir.coinsPct}% монет</b> ${heir.coinsPct ? '— ребёнок с заботой 50%+ передаёт накопления' : '— станет доступно, когда забота о ребёнке достигнет 50%'}</li>
          ${heir.children.length
            ? heir.children.map(c => `<li>${c.heir ? '✅' : '▫️'} <b>${c.name}</b> — забота ${c.care}%${c.trait ? ' · черта ' + c.trait.icon + ' ' + c.trait.name + (c.heir ? ' → +5 навыка наследнику' : '') : ''}</li>`).join('')
            : '<li>▫️ Детей пока нет</li>'}
        </ul>
        <div class="muted small">Имя и внешность нового питомца вы выбираете сами при перерождении — семья передаёт черты и накопления.</div>
      </div>
      <div class="fm-card">
        <div class="fm-h">Что перейдёт</div>
        <div class="muted small">
          Монеты: <b>${Math.round((pet.coins || 0) * 0.5) + 20}◉</b> (50% + 20)${heir.coinsPct ? ' + <b>' + heir.coinsPct + '% семейный бонус</b>' : ''}<br>
          Поколение: <b>${(pet.generation || 1) + 1}</b> · Древо сохранит эту ветвь 🌳
        </div>
      </div>`;
  }

  /* ---------- публичное API (расширение legacy Family) ---------- */
  window.Family = Object.assign(window.Family || {}, {
    open,                       // новый семейный центр (суперсет старых модалок)
    ensure,                     // состояние + миграция
    applyTick,
    heirInfo,
    childStage,
  });
})();

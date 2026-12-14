/* =========================================================
   РОЖДЕНИЕ И ПЕРЕРОЖДЕНИЕ
   Выбор внешности до появления на свет + перерождение в старости
   window.Birth.open(mode, opts)
   ========================================================= */
(function () {
  const H = () => window.TamaHooks;

  const SPECIES = [
    { id: 'blob', name: 'Слизень' },
    { id: 'cat', name: 'Кот' },
    { id: 'dog', name: 'Пёс' },
    { id: 'bunny', name: 'Заяц' },
    { id: 'dragon', name: 'Дракон' },
    { id: 'frog', name: 'Жабка' },
    { id: 'bird', name: 'Птенец' },
  ];

  const EYES = [
    { id: 'open', name: 'Круглые' },
    { id: 'sleepy', name: 'Сонные' },
    { id: 'star', name: 'Звёзды' },
    { id: 'dot', name: 'Точки' },
  ];

  const PALETTE = [
    '#8ce38c', '#5bbf5b', '#6bc7ff', '#3d8fdb', '#c9a0ff', '#8b5cf6',
    '#ff9ecd', '#ff6b9d', '#ffd166', '#ffb347', '#ff8a65', '#f4f4f4',
    '#c7d2fe', '#8a5a34', '#2b2b3d', '#7ce3d8',
  ];

  const NAME_SUGGEST = ['Пиксель', 'Крош', 'Молния', 'Бублик', 'Плюш', 'Мятный', 'Соня', 'Вжух', 'Пуфик', 'Клякса'];

  let draft = null;
  let mode = 'birth';
  let doneCb = null;

  const pick = a => a[Math.floor(Math.random() * a.length)];

  function randomDraft() {
    return {
      name: pick(NAME_SUGGEST),
      species: pick(SPECIES).id,
      colors: { body: pick(PALETTE), accent: pick(PALETTE) },
      eyes: pick(EYES).id,
      blush: Math.random() > .5,
      freckles: Math.random() > .65,
    };
  }

  function overlay() {
    let ov = document.getElementById('birthOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'birthOverlay';
      ov.className = 'overlay birth';
      document.getElementById('app').appendChild(ov);
    }
    return ov;
  }

  function paintPreview() {
    const svg = document.getElementById('birthPreview');
    if (!svg || !H()) return;
    const pet = H().getPet();
    H().paintTo(svg, Object.assign({}, draft, { outfit: (pet && pet.outfit) || {} }), 'happy');
  }

  function render() {
    const pet = H().getPet();
    const isRebirth = mode === 'rebirth';
    const gen = (pet.generation || 1);

    const ov = overlay();
    ov.innerHTML = `
      <div class="birth-box">
        <div class="birth-head">
          <div class="birth-title">${isRebirth ? '🔄 Перерождение' : '🥚 Кто появится на свет?'}</div>
          <div class="birth-sub">${isRebirth
            ? `Поколение ${gen} → <b>${gen + 1}</b>. Внешность выбираешь заново: навыки, монеты и гардероб частично перейдут дальше.`
            : 'Выбери внешность заранее — питомец родится уже таким.'}</div>
        </div>

        <div class="birth-preview-wrap">
          <svg id="birthPreview" viewBox="0 0 24 19" shape-rendering="crispEdges"></svg>
          <div class="birth-glow"></div>
        </div>

        <div class="birth-fields">
          <div class="field">
            <div class="lbl"><span>1. Имя</span></div>
            <input type="text" id="birthName" maxlength="14" placeholder="Имя питомца">
          </div>

          <div class="field">
            <div class="lbl"><span>2. Вид</span></div>
            <div class="pills" id="birthSpecies"></div>
          </div>

          <div class="field">
            <div class="lbl"><span>3. Цвет тела</span></div>
            <div class="swatches" id="birthBody"></div>
          </div>

          <div class="field">
            <div class="lbl"><span>4. Акцент</span></div>
            <div class="swatches" id="birthAccent"></div>
          </div>

          <div class="field">
            <div class="lbl"><span>5. Глаза</span></div>
            <div class="pills" id="birthEyes"></div>
          </div>

          <div class="field">
            <div class="lbl"><span>6. Детали</span></div>
            <div class="pills">
              <button class="pill" id="birthBlush">Румянец</button>
              <button class="pill" id="birthFreckles">Веснушки</button>
            </div>
          </div>
        </div>

        ${isRebirth ? `<div class="birth-legacy">
          <div class="birth-legacy-t">Что перейдёт дальше</div>
          <div class="birth-legacy-row">${legacySummary()}</div>
        </div>` : ''}

        <div class="birth-actions">
          <button class="btn" id="birthRandom">🎲 Случайно</button>
          <button class="btn primary" id="birthGo">${isRebirth ? 'Возродиться' : 'Родиться!'}</button>
        </div>
      </div>`;

    ov.classList.add('on');

    // имя
    const name = document.getElementById('birthName');
    name.value = draft.name || '';
    name.addEventListener('input', () => { draft.name = name.value.slice(0, 14); });

    // виды
    const spHost = document.getElementById('birthSpecies');
    SPECIES.forEach(s => {
      const b = document.createElement('button');
      b.className = 'pill' + (draft.species === s.id ? ' on' : '');
      b.textContent = s.name;
      b.onclick = () => { draft.species = s.id; H().beep(700, .05); render(); };
      spHost.appendChild(b);
    });

    const swatches = (host, key) => {
      PALETTE.forEach(c => {
        const d = document.createElement('div');
        d.className = 'sw' + (draft.colors[key] === c ? ' on' : '');
        d.style.background = c;
        d.onclick = () => { draft.colors[key] = c; H().beep(key === 'body' ? 640 : 680, .04); render(); };
        host.appendChild(d);
      });
    };
    swatches(document.getElementById('birthBody'), 'body');
    swatches(document.getElementById('birthAccent'), 'accent');

    const eyeHost = document.getElementById('birthEyes');
    EYES.forEach(e => {
      const b = document.createElement('button');
      b.className = 'pill' + (draft.eyes === e.id ? ' on' : '');
      b.textContent = e.name;
      b.onclick = () => { draft.eyes = e.id; H().beep(760, .04); render(); };
      eyeHost.appendChild(b);
    });

    const bl = document.getElementById('birthBlush');
    bl.classList.toggle('on', !!draft.blush);
    bl.onclick = () => { draft.blush = !draft.blush; render(); };
    const fr = document.getElementById('birthFreckles');
    fr.classList.toggle('on', !!draft.freckles);
    fr.onclick = () => { draft.freckles = !draft.freckles; render(); };

    document.getElementById('birthRandom').onclick = () => {
      const name = draft.name;
      draft = randomDraft();
      draft.name = name || draft.name;
      H().melody([620, 760, 900]);
      render();
    };

    document.getElementById('birthGo').onclick = confirmBirth;

    paintPreview();
  }

  function legacySummary() {
    const pet = H().getPet();
    const parts = [];
    parts.push(`<span class="leg-chip">◉ ${pet.coins}</span>`);
    parts.push(`<span class="leg-chip">👕 гардероб ${pet.owned.length}</span>`);
    const carried = H().legacySkills();
    const top = Object.entries(carried).sort((a, b) => b[1] - a[1]).slice(0, 3)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `${H().skillIcon(k)} ${Math.round(v)}`);
    if (top.length) parts.push(`<span class="leg-chip">🧠 ${top.join(' · ')}</span>`);
    if (pet.friendCtx && pet.friendCtx.friend) parts.push(`<span class="leg-chip">👋 ${pet.friendCtx.friend.name} помнит</span>`);
    return parts.join('');
  }

  function confirmBirth() {
    if (!H()) return;
    const name = (draft.name || '').trim() || pick(NAME_SUGGEST);
    const data = {
      name: name.slice(0, 14),
      species: draft.species,
      colors: { body: draft.colors.body, accent: draft.colors.accent },
      eyes: draft.eyes,
      blush: draft.blush,
      freckles: draft.freckles,
    };

    if (mode === 'rebirth') {
      H().reincarnate(data);
    } else {
      H().bornWith(data);
    }

    const ov = overlay();
    ov.classList.remove('on');
    ov.innerHTML = '';
    H().melody([523, 659, 784, 1046, 1318]);
    if (doneCb) { const cb = doneCb; doneCb = null; cb(data); }
  }

  window.Birth = {
    open(m, opts) {
      opts = opts || {};
      mode = m || 'birth';
      doneCb = opts.onDone || null;
      draft = opts.draft || randomDraft();
      render();
    },
    random: randomDraft,
    close() {
      const ov = document.getElementById('birthOverlay');
      if (ov) { ov.classList.remove('on'); ov.innerHTML = ''; }
    },
    get isOpen() {
      const ov = document.getElementById('birthOverlay');
      return !!ov && ov.classList.contains('on');
    },
  };
})();

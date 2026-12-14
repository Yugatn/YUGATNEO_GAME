/* Academy sidebar: course rewards, shared pet wallet, local pet module and chess. */
(() => {
  'use strict';
  const SAVE_KEY = 'yugatneo-academy-game-v1';
  const scriptUrl = document.currentScript?.src || location.href;
  const BASE = new URL('.', scriptUrl).href;
  const PET_URL = new URL('pet/index.html', BASE).href;
  const STUDENT_DB = 'yugatneo-academy:student';
  const REWARD = 10;
  const initial = { coins: 0, xp: 0, totalNewLessons: 0, done: [], items: [], purchases: {}, pendingPetItems: [], pendingStudyRewards: [], rewardedLessons: [], studyDays: [], streakRewards: [], achievements: [], daily: { date: '', count: 0, claimed: false }, lastStudyLesson: '', progressInitialized: false, walletLinked: false };
  let state;
  try { state = { ...initial, ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; }
  catch (_) { state = { ...initial }; }
  state.done = Array.isArray(state.done) ? state.done : [];
  state.items = Array.isArray(state.items) ? state.items : [];
  state.purchases = state.purchases || {};
  state.pendingPetItems = Array.isArray(state.pendingPetItems) ? state.pendingPetItems : [];
  state.pendingStudyRewards = Array.isArray(state.pendingStudyRewards) ? state.pendingStudyRewards : [];
  state.studyDays = Array.isArray(state.studyDays) ? state.studyDays : [];
  state.streakRewards = Array.isArray(state.streakRewards) ? state.streakRewards : [];
  state.achievements = Array.isArray(state.achievements) ? state.achievements : [];
  state.daily = state.daily || { date: '', count: 0, claimed: false };
  state.rewardedLessons = Array.isArray(state.rewardedLessons) ? state.rewardedLessons : [];
  let drawer, frame, lessonMap = [], petConnected = false, syncing = false;
  let board, turn = 'w', selected = null;

  const lessons = [
    { id: 'theory', icon: '📘', title: 'Теория: основы шахмат', text: 'Доска состоит из 64 клеток. Белые начинают. Цель — поставить мат королю. Ладья ходит по прямой, слон — по диагонали, ферзь — в любом направлении, конь — буквой «Г».' },
    { id: 'logic', icon: '🧠', title: 'Логическая задача', text: 'Две двери: за одной выход, за другой тупик. Один страж всегда врёт, второй говорит правду. Спроси любого, какую дверь указал бы другой страж, и выбери противоположную.' },
    { id: 'practice', icon: '🎯', title: 'Практика: центр доски', text: 'Начни партию на доске ниже. Выбери белую фигуру и клетку хода; цель упражнения — вывести коня и занять центр.' },
  ];
  const goods = [
    { id: 'food', icon: '🍎', title: 'Еда питомцу', cost: 8, repeatable: true, desc: 'сытость +25' },
    { id: 'game', icon: '🕹️', title: 'Новая игра', cost: 20, repeatable: false, desc: 'открывает игру «Повтори узор»' },
    { id: 'soap', icon: '🧼', title: 'Мыло', cost: 12, repeatable: true, desc: 'чистота +35' },
    { id: 'clothes', icon: '🧥', title: 'Одежда', cost: 25, repeatable: false, desc: 'новая вещь в гардероб' },
    { id: 'computer', icon: '💻', title: 'Компьютер', cost: 55, repeatable: false, desc: 'учебный бонус · логика +2' },
    { id: 'medicine', icon: '🧪', title: 'Лекарство', cost: 18, repeatable: true, desc: 'энергия +25' },
  ];
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {} };
  const toast = (text) => { let el = document.getElementById('yg-toast'); if (!el) { el = document.createElement('div'); el.id = 'yg-toast'; drawer?.append(el); } el.textContent = text; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2200); };

  function sendPet(type, payload = {}) {
    if (!frame?.contentWindow || !petConnected) return false;
    frame.contentWindow.postMessage({ type, ...payload }, location.origin);
    return true;
  }
  function sendWallet() { sendPet('academy:wallet:set', { coins: state.coins }); }
  function flushItems() {
    if (!petConnected) return;
    for (const item of state.pendingPetItems) sendPet('academy:pet:item', item);
    for (const reward of state.pendingStudyRewards) sendPet('academy:learning:reward', reward);
  }
  function localDayKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  }
  function streakLength() {
    const days=new Set(state.studyDays);let cursor=new Date();
    if(!days.has(localDayKey(cursor))){cursor.setDate(cursor.getDate()-1);if(!days.has(localDayKey(cursor)))return 0;}
    let count=0;while(days.has(localDayKey(cursor))){count++;cursor.setDate(cursor.getDate()-1);}return count;
  }
  function skillsForCourse(courseId='') {
    if(/analytics|software-development|linux|cybersecurity|spreadsheets/.test(courseId))return ['logic'];
    if(/ai/.test(courseId))return ['memory','logic'];
    if(/languages|soft-skills|business/.test(courseId))return ['comm'];
    if(/psychology/.test(courseId))return ['empathy','focus'];
    if(/design|vibe-coding|video/.test(courseId))return ['creativity'];
    if(/effectiveness/.test(courseId))return ['focus'];
    if(/engineering/.test(courseId))return ['logic','creativity'];
    return ['logic'];
  }
  function queueStudyReward(lesson) {
    const receiptId=`study-${lesson.id}`;
    if(state.pendingStudyRewards.some(x=>x.receiptId===receiptId))return;
    state.pendingStudyRewards.push({receiptId,lessonId:lesson.id,courseId:lesson.courseId||'chess',title:lesson.title||'Шахматный урок',skills:lesson.skills||skillsForCourse(lesson.courseId||'chess')});
  }
  function acceptPetReady(coins) {
    const petCoins = Math.max(0, Math.floor(Number(coins) || 0));
    if (!state.walletLinked) {
      // One-time migration: combine the legacy Academy and pet balances exactly once.
      state.coins = Math.max(0, Math.floor(Number(state.coins) || 0)) + petCoins;
      state.walletLinked = true;
      persist();
    }
    petConnected = true;
    paintBalance();
    sendWallet();
    flushItems();
    toast('🐣 Питомец подключён к общему кошельку');
  }
  function onPetMessage(event) {
    if (event.origin !== location.origin || event.source !== frame?.contentWindow || !event.data) return;
    const msg = event.data;
    if (msg.type === 'pet:ready') { acceptPetReady(msg.coins); return; }
    if (msg.type === 'pet:wallet') {
      if (!state.walletLinked) { acceptPetReady(msg.coins); return; }
      const next = Math.max(0, Math.floor(Number(msg.coins) || 0));
      if (next !== state.coins) { state.coins = next; persist(); paintBalance(); }
      return;
    }
    if (msg.type === 'pet:item:ack') {
      state.pendingPetItems = state.pendingPetItems.filter(item => item.receiptId !== msg.receiptId);
      persist();
    }
    if (msg.type === 'pet:study:ack') {
      state.pendingStudyRewards = state.pendingStudyRewards.filter(item => item.receiptId !== msg.receiptId);
      persist();
    }
  }
  window.addEventListener('message', onPetMessage);
  window.addEventListener('storage', (event) => {
    if (event.key !== SAVE_KEY || !event.newValue) return;
    try { state = { ...initial, ...JSON.parse(event.newValue) }; paint(); sendWallet(); } catch (_) {}
  });

  function buy(index) {
    const item = goods[index]; if (!item) return;
    if (!item.repeatable && state.items.includes(item.id)) return;
    if (state.coins < item.cost) { toast('Не хватает монет ◉'); return; }
    state.coins -= item.cost;
    state.purchases[item.id] = (state.purchases[item.id] || 0) + 1;
    if (!item.repeatable) state.items.push(item.id);
    const receiptId = `buy-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    state.pendingPetItems.push({ receiptId, itemId: item.id });
    persist(); paint(); sendWallet(); flushItems();
    toast(`${item.icon} Покупка отправлена питомцу`);
  }
  function unlockAchievements() {
    const checks=[
      ['first-lesson','🌱 Первый шаг',state.totalNewLessons>=1],
      ['five-lessons','📚 Ученик',state.totalNewLessons>=5],
      ['twenty-lessons','🔭 Исследователь',state.totalNewLessons>=20],
      ['three-day-streak','🔥 Серия 3 дня',streakLength()>=3],
      ['week-streak','🏅 Неделя учёбы',streakLength()>=7],
      ['chess-practice','♟ Шахматист',state.done.includes('practice')],
    ];
    const fresh=[];for(const [id,label,ok] of checks)if(ok&&!state.achievements.includes(id)){state.achievements.push(id);fresh.push(label);}return fresh;
  }
  function rewardLearning(entries) {
    if(!entries.length)return;
    const today=localDayKey();
    if(state.daily.date!==today)state.daily={date:today,count:0,claimed:false};
    state.totalNewLessons+=entries.length;state.xp=(state.xp||0)+entries.length*15;
    state.coins+=entries.length*REWARD;state.daily.count+=entries.length;
    state.studyDays=[...new Set([...state.studyDays,today])];
    entries.forEach(entry=>{state.lastStudyLesson=entry.title||'Новый урок';queueStudyReward(entry);});
    let bonus=0;
    if(state.daily.count>=1&&!state.daily.claimed){state.daily.claimed=true;bonus+=15;}
    const streak=streakLength();
    if(streak>=3&&!state.streakRewards.includes(3)){state.streakRewards.push(3);bonus+=10;}
    if(streak>=7&&!state.streakRewards.includes(7)){state.streakRewards.push(7);bonus+=25;}
    state.coins+=bonus;
    const badges=unlockAchievements();
    persist();paint();sendWallet();flushItems();
    const oldLevel=Math.floor(((state.xp||0)-entries.length*15)/100)+1,newLevel=Math.floor(state.xp/100)+1;
    toast(`🎓 ${entries.length} урок(ов): +${entries.length*REWARD+bonus} ◉, +${entries.length*15} XP${newLevel>oldLevel?' · новый уровень Academy!':''}${badges.length?' · '+badges.join(', '):''}`);
  }
  function completeMiniLesson(id) {
    if (state.done.includes(id)) return;
    const lesson=lessons.find(item=>item.id===id);if(!lesson)return;
    state.done.push(id);state.score=(state.score||0)+1;
    rewardLearning([{id:`mini-${id}`,courseId:'chess',title:lesson.title,skills:['logic','focus']}]);
  }
  function paintBalance() {
    document.querySelectorAll('[data-yg-balance]').forEach(el => { el.textContent = String(state.coins); });
  }
  function paint() {
    paintBalance();
    const completedEl=document.getElementById('yg-study-count');if(completedEl)completedEl.textContent=String(state.rewardedLessons.length+state.done.length);
    const streakEl=document.getElementById('yg-study-streak');if(streakEl)streakEl.textContent=String(streakLength());
    const level=Math.floor((state.xp||0)/100)+1,xpInto=(state.xp||0)%100;
    const levelEl=document.getElementById('yg-acad-level');if(levelEl)levelEl.textContent=String(level);
    const xpEl=document.getElementById('yg-acad-xp');if(xpEl)xpEl.textContent=`${xpInto}/100 XP`;
    const xpBar=document.getElementById('yg-acad-xpbar');if(xpBar)xpBar.style.width=`${xpInto}%`;
    const dailyEl=document.getElementById('yg-daily-progress');if(dailyEl){const todayState=state.daily?.date===localDayKey();dailyEl.textContent=todayState&&state.daily?.claimed?'Выполнено ✓ · +15 ◉':`${todayState?Math.min(state.daily?.count||0,1):0}/1 · награда +15 ◉`;}
    const badgesEl=document.getElementById('yg-badges');if(badgesEl)badgesEl.innerHTML=state.achievements.map(id=>({ 'first-lesson':'🌱 Первый шаг','five-lessons':'📚 Ученик','twenty-lessons':'🔭 Исследователь','three-day-streak':'🔥 Серия 3 дня','week-streak':'🏅 Неделя учёбы','chess-practice':'♟ Шахматист' }[id]||id)).map(x=>`<span class="yg-badge">${x}</span>`).join('')||'<small class="yg-muted">Награды появятся по ходу занятий.</small>';
    const buddyEl=document.getElementById('yg-study-buddy');if(buddyEl)buddyEl.textContent=state.lastStudyLesson?`Последний урок: ${state.lastStudyLesson} · питомец получил опыт и профильный навык.`:'Уроки дают питомцу опыт и развивают профильные навыки.';
    const courseHost = document.getElementById('yg-lessons');
    const shopHost = document.getElementById('yg-shop');
    if (!courseHost || !shopHost) return;
    courseHost.innerHTML = lessons.map(lesson => `<article class="yg-card"><div class="yg-lesson-title"><span>${lesson.icon}</span><b>${lesson.title}</b></div><p>${lesson.text}</p><button class="yg-action" data-lesson="${lesson.id}" ${state.done.includes(lesson.id) ? 'disabled' : ''}>${state.done.includes(lesson.id) ? 'Пройдено ✓' : `Завершить урок · +${REWARD} ◉ / 15 XP`}</button></article>`).join('');
    shopHost.innerHTML = goods.map((item, i) => {
      const owned = !item.repeatable && state.items.includes(item.id);
      const count = state.purchases[item.id] || 0;
      return `<button class="yg-good" data-good="${i}" ${owned ? 'disabled' : ''}><span class="yg-good-icon">${item.icon}</span><span class="yg-good-copy"><b>${item.title}</b><small>${item.desc}${count ? ` · куплено ${count}` : ''}</small></span><strong>${owned ? '✓' : `${item.cost} ◉`}</strong></button>`;
    }).join('');
    courseHost.onclick = event => { const button = event.target.closest('[data-lesson]'); if (button) completeMiniLesson(button.dataset.lesson); };
    shopHost.onclick = event => { const button = event.target.closest('[data-good]'); if (button) buy(Number(button.dataset.good)); };
    paintBalance();
  }

  async function loadLessonMap() {
    try {
      const response = await fetch(new URL('gamification-lessons.json', BASE), { cache: 'no-cache' });
      if (!response.ok) return;
      lessonMap = await response.json();
    } catch (_) { lessonMap = []; }
  }
  function pollAcademyProgress() {
    if (!('indexedDB' in window) || !lessonMap.length || document.hidden) return;
    let request;
    try { request = indexedDB.open('yugatneo-academy:student'); } catch (_) { return; }
    request.onerror = () => {};
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('profiles')) { db.close(); return; }
      let tx;
      try { tx = db.transaction('profiles', 'readonly'); } catch (_) { db.close(); return; }
      const get = tx.objectStore('profiles').get('active');
      get.onsuccess = () => {
        const profile = get.result?.data;
        if (!profile) return;
        const marks = profile.marks || [];
        const units = new Set(marks.map(mark => mark.unitId));
        const completed = lessonMap.filter(lesson => lesson.requiredUnits.every(id => units.has(id))).map(lesson => lesson.id);
        if (!state.progressInitialized) {
          // Do not mint coins for work completed before the wallet was introduced.
          state.rewardedLessons = [...new Set([...state.rewardedLessons, ...completed])];
          state.progressInitialized = true; persist(); paint(); return;
        }
        const newlyCompleted = lessonMap.filter(lesson => completed.includes(lesson.id) && !state.rewardedLessons.includes(lesson.id));
        if (!newlyCompleted.length) return;
        state.rewardedLessons.push(...newlyCompleted.map(lesson=>lesson.id));
        rewardLearning(newlyCompleted);
      };
      tx.oncomplete = () => db.close(); tx.onerror = () => db.close();
    };
  }

  function initBoard() {
    const back = ['♜','♞','♝','♛','♚','♝','♞','♜'];
    board = [back.map(x => 'b' + x), Array(8).fill('b♟'), ...Array.from({ length: 4 }, () => Array(8).fill('')), Array(8).fill('w♟'), back.map(x => 'w' + x)];
    turn = 'w'; selected = null; renderBoard();
  }
  function renderBoard() {
    const host = document.getElementById('yg-chess'); if (!host || !board) return;
    const names = { '♜':'ладья','♞':'конь','♝':'слон','♛':'ферзь','♚':'король','♟':'пешка' };
    const whiteGlyph = { '♜':'♖','♞':'♘','♝':'♗','♛':'♕','♚':'♔','♟':'♙' };
    host.innerHTML = board.flatMap((row, r) => row.map((piece, c) => {
      const side = piece ? (piece[0] === 'w' ? 'white' : 'black') : '';
      const square = String.fromCharCode(97 + c) + (8 - r);
      const glyph = piece ? (side === 'white' ? whiteGlyph[piece.slice(1)] : piece.slice(1)) : '';
      return `<button type="button" class="yg-square ${(r+c)%2?'d':'l'} ${selected?.[0]===r&&selected?.[1]===c?'sel':''}" data-r="${r}" data-c="${c}" aria-label="${square}${piece ? `, ${side==='white'?'белые':'чёрные'} ${names[piece.slice(1)]}` : ''}"><span class="yg-piece ${side}" style="color:${side==='white'?'#fffaf0':'#211b2b'}!important;-webkit-text-stroke:${side==='white'?'.8px #352e40':'0 transparent'}">${glyph}</span></button>`;
    })).join('');
    const hint = document.getElementById('yg-turn'); if (hint) hint.textContent = `${turn === 'w' ? 'Белые' : 'Чёрные'} ходят · базовые правила, без шаха и рокировки`;
  }
  function pathClear(fromR, fromC, toR, toC) {
    const dr=Math.sign(toR-fromR), dc=Math.sign(toC-fromC);let r=fromR+dr,c=fromC+dc;
    while(r!==toR||c!==toC){if(board[r][c])return false;r+=dr;c+=dc;}return true;
  }
  function legalMove(fromR, fromC, toR, toC) {
    if(fromR===toR&&fromC===toC)return false;
    const piece=board[fromR][fromC], target=board[toR][toC];if(!piece||target&&target[0]===piece[0])return false;
    const side=piece[0],kind=piece.slice(1),dr=toR-fromR,dc=toC-fromC,ar=Math.abs(dr),ac=Math.abs(dc);
    if(kind==='♟'){
      const dir=side==='w'?-1:1,start=side==='w'?6:1;
      if(dc===0&&!target&&dr===dir)return true;
      if(dc===0&&!target&&fromR===start&&dr===2*dir&&!board[fromR+dir][fromC])return true;
      return ac===1&&dr===dir&&!!target&&target[0]!==side;
    }
    if(kind==='♞')return (ar===2&&ac===1)||(ar===1&&ac===2);
    if(kind==='♝')return ar===ac&&pathClear(fromR,fromC,toR,toC);
    if(kind==='♜')return (dr===0||dc===0)&&pathClear(fromR,fromC,toR,toC);
    if(kind==='♛')return (dr===0||dc===0||ar===ac)&&pathClear(fromR,fromC,toR,toC);
    if(kind==='♚')return Math.max(ar,ac)===1;
    return false;
  }
  function boardClick(event) {
    const cell = event.target.closest('[data-r]'); if (!cell) return;
    const r = Number(cell.dataset.r), c = Number(cell.dataset.c), piece = board[r][c];
    if (!selected) { if (piece && piece[0] === turn) selected = [r, c]; }
    else {
      const [fromR, fromC] = selected;
      if (fromR === r && fromC === c) selected = null;
      else if (piece && piece[0] === turn) selected = [r, c];
      else if (legalMove(fromR,fromC,r,c)) {
        const moving=board[fromR][fromC];board[r][c]=moving;board[fromR][fromC]='';
        if(moving.slice(1)==='♟'&&(r===0||r===7))board[r][c]=moving[0]+'♛';
        selected=null;turn=turn==='w'?'b':'w';
      } else { toast('Так фигура не ходит'); }
    }
    renderBoard();
  }

  function mount() {
    if (document.getElementById('yg-drawer')) return;
    const style = document.createElement('style');
    style.textContent = `
      #yg-tab{position:fixed;right:0;top:42%;z-index:99999;border:1px solid #58e6a0;border-right:0;border-radius:14px 0 0 14px;background:#10241d;color:#caffdf;padding:12px 9px;cursor:pointer;font:700 13px system-ui;box-shadow:0 8px 30px #0007}
      #yg-drawer{position:fixed;z-index:99998;right:0;top:0;height:100dvh;width:min(420px,96vw);overflow:auto;box-sizing:border-box;padding:18px;background:#101814;color:#edf8f1;border-left:1px solid #375347;box-shadow:-15px 0 50px #0009;transform:translateX(105%);transition:transform .28s ease;font:14px/1.5 system-ui,sans-serif}
      #yg-drawer.open{transform:translateX(0)}#yg-drawer button{cursor:pointer}#yg-close{float:right;background:#26392f;color:white;border:0;border-radius:8px;padding:7px 12px;font-size:20px}
      .yg-heading{font-size:20px;font-weight:800;margin:10px 0}.yg-card{background:#1a2821;border:1px solid #30483b;border-radius:13px;padding:12px;margin:10px 0}.yg-card h3{font-size:15px;margin:0 0 7px}.yg-card p{font-size:12px;color:#bdcfc4;margin:8px 0}.yg-balance{color:#ffd56c;font-weight:800}.yg-study-card{background:linear-gradient(135deg,#193727,#192c36);border-color:#38644a}.yg-study-numbers{display:flex;gap:24px;margin-top:10px}.yg-study-numbers strong,.yg-study-numbers small{display:block}.yg-study-numbers strong{font-size:21px;color:#9df3bb}.yg-study-numbers small{font-size:10px;color:#bdcfc4}.yg-study-card p{margin-bottom:0}.yg-level-line{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:11px}.yg-level-line span{color:#9df3bb}.yg-xpbar{height:7px;border-radius:7px;background:#30443a;overflow:hidden;margin-top:5px}.yg-xpbar i{display:block;width:0;height:100%;background:linear-gradient(90deg,#55cf8a,#b9f88a);transition:width .25s}.yg-daily{font-size:11px!important;margin-top:10px!important}.yg-daily b{display:block;color:#ffd56c}.yg-badges{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.yg-badge{font-size:10px;padding:4px 7px;border-radius:999px;background:#314d3c;color:#caffdc}.yg-muted{font-size:10px;color:#9fb2a7}
      .yg-pet-card{padding:10px}.yg-pet-frame{display:block;width:100%;height:min(68vh,660px);min-height:470px;border:1px solid #355346;border-radius:10px;background:#0c0e11}.yg-pet-link{display:block;margin:8px 2px;color:#88e7ad;font-weight:700;text-decoration:none}
      .yg-lesson-title{display:flex;gap:8px;align-items:center}.yg-lesson-title span{font-size:22px}.yg-action{border:1px solid #3c6d54;border-radius:9px;background:#183b2a;color:#c9ffdc;padding:8px 10px;margin-top:4px}.yg-action:disabled{opacity:.6}
      .yg-shop{display:grid;grid-template-columns:1fr 1fr;gap:7px}.yg-good{display:grid;grid-template-columns:26px 1fr auto;align-items:center;gap:7px;background:#1a2821;color:#fff;border:1px solid #30483b;border-radius:10px;padding:9px 7px;text-align:left}.yg-good:disabled{opacity:.62}.yg-good-icon{font-size:21px}.yg-good-copy b,.yg-good-copy small{display:block}.yg-good-copy b{font-size:11px}.yg-good-copy small{font-size:9px;color:#bdcfc4}.yg-good strong{font-size:10px;color:#ffd56c}.yg-board{display:grid;width:min(100%,360px);aspect-ratio:1;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));gap:0;margin:12px auto;border:3px solid #647468;overflow:hidden}.yg-square{appearance:none;display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;width:100%;height:100%;margin:0;padding:0;border:0!important;border-radius:0!important;box-sizing:border-box;line-height:1;font-size:clamp(21px,6vw,38px);font-family:system-ui,"Apple Symbols","Noto Sans Symbols 2",serif}.yg-square.l{background:#eadcc2}.yg-square.d{background:#987e60}.yg-piece{line-height:1}.yg-square.sel{box-shadow:inset 0 0 0 3px #f6d75e!important}.yg-square:focus-visible{outline:3px solid #63e99b;outline-offset:-3px}.yg-toast{position:sticky;bottom:8px;padding:9px 12px;border-radius:10px;background:#245538;color:white;opacity:0;transform:translateY(8px);transition:.2s;pointer-events:none}.yg-toast.show{opacity:1;transform:translateY(0)}
      @media(max-width:420px){#yg-drawer{padding:14px}.yg-pet-frame{height:65vh;min-height:430px}.yg-shop{grid-template-columns:1fr 1fr}}@media(prefers-reduced-motion:reduce){#yg-drawer,.yg-toast{transition:none}}
    `;
    document.head.append(style);
    const tab = document.createElement('button'); tab.id = 'yg-tab'; tab.type = 'button'; tab.textContent = '🎮 Учёба +'; tab.setAttribute('aria-controls','yg-drawer'); tab.setAttribute('aria-expanded','false');
    document.body.append(tab);
    drawer = document.createElement('aside'); drawer.id = 'yg-drawer'; drawer.setAttribute('aria-label','Геймификация и питомец');
    drawer.innerHTML = `<button id="yg-close" type="button" aria-label="Закрыть панель">×</button><div class="yg-heading">🎮 Учёба и питомец</div><p>За новые пройденные уроки Academy автоматически начисляет монеты. Старые балансы питомца и Academy объединяются один раз.</p><div class="yg-card yg-balance">Баланс: <b data-yg-balance>0</b> ◉</div><section class="yg-card yg-study-card"><b>🎓 Учёба → развитие питомца</b><div class="yg-study-numbers"><span><strong id="yg-study-count">0</strong><small>уроков освоено</small></span><span><strong id="yg-study-streak">0</strong><small>дней серия</small></span></div><p id="yg-study-buddy">Уроки дают питомцу опыт и развивают профильные навыки.</p><div class="yg-level-line"><b>Уровень Academy <span id="yg-acad-level">1</span></b><span id="yg-acad-xp">0/100 XP</span></div><div class="yg-xpbar"><i id="yg-acad-xpbar"></i></div><p class="yg-daily">🎯 Цель дня: пройти один новый урок <b id="yg-daily-progress">0/1 · награда +15 ◉</b></p><div class="yg-badges" id="yg-badges"><small class="yg-muted">Награды появятся по ходу занятий.</small></div></section><section class="yg-card yg-pet-card"><h3>🐣 Питомец внутри Academy</h3><p>Это локальная копия игры. Монеты и покупки связаны с общим кошельком.</p><iframe class="yg-pet-frame" id="yg-pet-frame" title="Питомец — тамагочи" src="about:blank" data-src="${PET_URL}" referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="yg-pet-link" href="${PET_URL}" target="_blank" rel="noopener">Открыть питомца отдельно ↗</a></section><h3>♟ Шахматный мини-курс</h3><div id="yg-lessons"></div><div class="yg-card"><h3>♟ Учебная партия</h3><p id="yg-turn">Белые ходят</p><div class="yg-board" id="yg-chess" aria-label="Шахматная доска"></div><button class="yg-action" id="yg-reset" type="button">Новая партия</button></div><h3>Лавка питомца</h3><div class="yg-shop" id="yg-shop"></div><div id="yg-toast" class="yg-toast" role="status" aria-live="polite"></div>`;
    document.body.append(drawer);
    frame = drawer.querySelector('#yg-pet-frame');
    tab.onclick = () => { const open = drawer.classList.toggle('open'); tab.setAttribute('aria-expanded',String(open)); if(open && frame.src==='about:blank') frame.src=frame.dataset.src; };
    drawer.querySelector('#yg-close').onclick = () => { drawer.classList.remove('open'); tab.setAttribute('aria-expanded','false'); };
    drawer.querySelector('#yg-chess').onclick = boardClick;
    drawer.querySelector('#yg-reset').onclick = initBoard;
    document.addEventListener('keydown', event => { if(event.key==='Escape'&&drawer.classList.contains('open')){drawer.classList.remove('open');tab.setAttribute('aria-expanded','false');} });
    paint(); initBoard();
  }

  function themedImagesFallback() {
    // Data covers are primary. This only rescues legacy packs still pointing at the shared fallback.
    const themes=[['программ','⌨','#65c7ff'],['аналитик','▥','#42d6ad'],['дизайн','✳','#f28ad4'],['инженер','⚙','#ffae55'],['язык','文','#70baff'],['искусственн','✦','#b698ff'],['кибербезопас','⬡','#4ce0d0'],['эффективност','◷','#ffc965'],['предприним','↗','#ff8e72'],['психолог','◉','#e99ed4'],['excel','▦','#8bd878'],['linux','⌘','#d6c187'],['soft skills','♧','#7fe0ae'],['vibe coding','⌁','#e4a0ff']];
    const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
    function update(){
      const imgs=[...document.querySelectorAll('a[href*="#/courses/"] img')], counts=new Map();
      for(const img of imgs){const src=img.currentSrc||img.src;counts.set(src,(counts.get(src)||0)+1)}
      for(const img of imgs){const src=img.currentSrc||img.src;if(!/hero-studio/.test(src)&&counts.get(src)<2)continue;const card=img.closest('a');if(!card)continue;
        const title=(card.querySelector('h1,h2,h3,strong')?.textContent||card.innerText||'Курс').trim().split('\n')[0].replace(/\s+/g,' ').slice(0,40);let hash=0;for(const ch of card.href)hash=((hash*31)+ch.charCodeAt(0))>>>0;
        const theme=themes.find(([key])=>title.toLowerCase().includes(key));const color=theme?.[2]||['#73caff','#ff9c77','#8dde88','#e2a1ff','#ffd166','#64dfcf'][hash%6],glyph=theme?.[1]||['✦','◈','⌘','⬡','⚙','▤'][hash%6];
        const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#111d1a"/><stop offset="1" stop-color="${color}" stop-opacity=".72"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="${130+hash%360}" cy="${90+(hash>>>8)%160}" r="${18+hash%34}" fill="#fff" opacity=".32"/><text x="320" y="205" text-anchor="middle" font-size="112" font-family="system-ui" fill="#f8fff9">${escape(glyph)}</text><text x="320" y="318" text-anchor="middle" font-size="22" font-family="system-ui" fill="#effff6">${escape(title)}</text></svg>`;
        img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);img.alt=`Иллюстрация курса: ${title}`;
      }
    }
    new MutationObserver(update).observe(document.body,{childList:true,subtree:true});update();
  }

  mount();
  loadLessonMap().then(pollAcademyProgress);
  setInterval(pollAcademyProgress, 3500);
  document.addEventListener('visibilitychange',pollAcademyProgress);
})();

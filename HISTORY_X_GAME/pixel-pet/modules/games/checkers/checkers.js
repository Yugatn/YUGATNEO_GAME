/* PIXEL PET · modules/games/checkers/checkers.js
 * Русские шашки — модуль Модульной системы (ТЗ §6).
 * Правила: checkers-rules.js (Приказ Минспорта РФ: взятие обязательно, серии,
 * турецкий удар, дамка, превращение в бою п.6.1.5.15).
 * ИИ: Web Worker (ai-worker.js), 6 уровней. Режимы: против ИИ, вдвоём.
 * Работает в iframe (протокол v1) и автономно.
 */
(function () {
  'use strict';

  const PROTO = window.PIXEL_MODULE_PROTOCOL || {
    v: 1, INIT: 'INIT', READY: 'READY', RESULT: 'RESULT', SAVE: 'SAVE', LOAD: 'LOAD',
    SAVED: 'SAVED', LOADED: 'LOADED', CLOSE: 'CLOSE',
  };
  const inIframe = window.parent !== window;
  function post(type, payload) {
    if (!inIframe) return;
    window.parent.postMessage({ v: 1, type, payload: payload || {} }, '*');
  }

  const R = window.CheckersRules;
  const FILES = R.FILES;
  const LVL_NAMES = ['', '🎲 Случайный', '🌱 Лёгкий', '⚔️ Средний', '🧠 Продвинутый', '💪 Сильный', '👑 Эксперт'];

  /* ---------- состояние ---------- */
  let board = null;
  let mode = 'ai';                 // 'ai' | '2p'
  let level = 3;
  let humanColor = 'w';
  let turn = 'w';
  let sel = null;                  // выбранная шашка (индекс)
  let cand = [];                   // кандидаты-серии для выбранной шашки
  let stepIdx = 0;                 // шаг внутри серии
  let thinking = false;
  let startedAt = 0, timerId = 0;
  let wTime = 0, bTime = 0;
  let mistakes = 0;
  let moveNo = 0, quietPlies = 0;  // для ничьей: 30 ходов без взятий/простых
  let posCount = {};
  let over = false;
  let stats = { games: 0, wins: 0, draws: 0, losses: 0, bestLevel: 3, perLevel: {} };

  /* ---------- DOM ---------- */
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), statusEl = $('status'), histEl = $('hist');
  for (let i = 0; i < 64; i++) {
    const c = document.createElement('button');
    c.className = 'sq'; c.dataset.i = i;
    c.onclick = () => onSquare(i);
    boardEl.appendChild(c);
  }
  const sqEls = () => Array.from(boardEl.children);
  function setStatus(txt, cls) {
    statusEl.textContent = txt;
    statusEl.className = 'status' + (cls ? ' ' + cls : '');
  }
  function name(i) { return FILES[i % 8] + (((i / 8) | 0) + 1); }

  /* ---------- отрисовка ---------- */
  function render() {
    if (!board) return;
    const stepTargets = sel !== null ? new Set(cand.map(m => m.path[stepIdx])) : new Set();
    const movable = new Set(R.legalMoves(board, turn).map(m => m.from));
    sqEls().forEach((el, i) => {
      const f = i % 8, r = (i / 8) | 0;
      const dark = R.isDark(f, r);
      const p = board[i];
      el.className = 'sq' + (dark ? ' dark' : '') +
        (sel === i ? ' sel' : '') +
        (stepTargets.has(i) ? ' target' : '') +
        (thinking ? '' : movable.has(i) && p && p.c === turn ? ' movable' : '');
      el.innerHTML = (p
        ? `<span class="disc ${p.c === 'w' ? 'w' : 'b'}">${p.k ? '<i class=\"crown\">♛</i>' : ''}</span>`
        : '') +
        (f === 0 ? `<i class="coord r">${r + 1}</i>` : '') +
        (r === 7 ? `<i class="coord f">${FILES[f]}</i>` : '');
    });

    const h = histEl.dataset.hist ? JSON.parse(histEl.dataset.hist) : [];
    histEl.innerHTML = h.length
      ? h.map((x, i) => `<div class="hrow"><span>${i + 1}.</span><span>${x}</span></div>`).join('')
      : '<div class="hrow muted">Ходов пока нет</div>';
    histEl.scrollTop = histEl.scrollHeight;

    $('wTime').textContent = fmt(wTime);
    $('bTime').textContent = fmt(bTime);
    $('sGames').textContent = stats.games;
    $('sWins').textContent = stats.wins;
    $('sDraws').textContent = stats.draws;
    $('sLoss').textContent = stats.losses;
    $('sLvl').textContent = level;
    $('sBest').textContent = stats.bestLevel;
    $('lvlName').textContent = LVL_NAMES[level] || '';
  }
  function fmt(s) {
    const m = Math.floor(s / 60), ss = s % 60;
    return m + ':' + String(ss).padStart(2, '0');
  }
  function pushHist(notation) {
    const h = histEl.dataset.hist ? JSON.parse(histEl.dataset.hist) : [];
    h.push(notation);
    histEl.dataset.hist = JSON.stringify(h);
  }

  /* ---------- ходы ---------- */
  function onSquare(i) {
    if (!gameActive() || thinking) return;
    const legal = R.legalMoves(board, turn);

    if (sel !== null) {
      // продолжение серии или выбор посадки
      const matching = cand.filter(m => m.path[stepIdx] === i);
      if (matching.length) {
        cand = matching;
        stepIdx++;
        const done = cand.find(m => m.path.length === stepIdx);
        if (done) { applyHuman(done); return; }
        render();
        return;
      }
    }

    const p = board[i];
    if (p && p.c === turn) {
      const mine = legal.filter(m => m.from === i);
      if (!mine.length) {
        const anyCap = legal.some(m => m.captures.length);
        setStatus(anyCap ? '⚠ Есть обязательное взятие другой шашкой!' : 'Эта шашка не может ходить');
        return;
      }
      sel = i; cand = mine; stepIdx = 0;
      render();
      return;
    }
    sel = null; cand = []; stepIdx = 0;
    render();
  }

  function moveNotation(m) {
    return name(m.from) + (m.captures.length ? ':' : '-') + m.path.map(name).join(m.captures.length ? ':' : '-');
  }

  function applyHuman(m) {
    const notation = moveNotation(m);
    pushHist(notation);
    moveNo++;
    if (m.captures.length) quietPlies = 0;
    else quietPlies++;
    board = R.applyMove(board, m);
    sel = null; cand = []; stepIdx = 0;
    if (afterMove(notation)) return;
    if (mode === 'ai' && turn !== humanColor) {
      thinking = true;
      setStatus('Соперник думает…');
      askWorker();
    }
    render();
  }

  /** true если игра завершилась */
  function afterMove() {
    const opp = turn === 'w' ? 'b' : 'w';
    const legal = R.legalMoves(board, opp);
    const durationSec = Math.round((Date.now() - startedAt) / 1000);
    const moves = moveNo;

    if (!legal.length) {
      finish(turn === humanColor || mode === '2p' ? 'win' : 'lose',
        mode === '2p'
          ? '🎉 Победа ' + (turn === 'w' ? 'белых' : 'чёрных') + '! Шашки соперника взяты или заблокированы.'
          : (turn === humanColor ? '🎉 Победа! Шашки соперника взяты или заблокированы.' : '😔 Соперник победил.'),
        moves, durationSec);
      return true;
    }

    // ничья: троекратное повторение или 60 ходов без взятий и ходов простыми
    const key = R.positionKey(board, opp);
    posCount[key] = (posCount[key] || 0) + 1;
    if (posCount[key] >= 3) {
      finish('draw', '🤝 Троекратное повторение позиции — ничья.', moves, durationSec);
      return true;
    }
    if (quietPlies >= 60) {
      finish('draw', '🤝 30 ходов без взятий и ходов простыми — ничья.', moves, durationSec);
      return true;
    }

    turn = opp;
    setStatus('Ход ' + (turn === 'w' ? 'белых ⚪' : 'чёрных ⚫') +
      (R.legalMoves(board, turn).some(m => m.captures.length) ? ' · есть взятие — бей!' : ''));
    return false;
  }

  function finish(result, txt, moves, durationSec) {
    over = true;
    thinking = false;
    setStatus(txt, result === 'win' ? 'win' : result === 'lose' ? 'lose' : '');
    stats.games++;
    stats.perLevel[level] = stats.perLevel[level] || { w: 0, d: 0, l: 0 };
    const pl = stats.perLevel[level];
    if (result === 'win') { stats.wins++; pl.w++; }
    else if (result === 'draw') { stats.draws++; pl.d++; }
    else { stats.losses++; pl.l++; }
    if (result === 'win' && level >= stats.bestLevel) stats.bestLevel = Math.min(6, level + 1);
    saveStats();
    render();
    post(PROTO.RESULT, {
      gameId: 'checkers', mode, difficulty: level, result, moves, mistakes,
      durationSec, score: result === 'win' ? 100 + level * 15 - mistakes * 5 : result === 'draw' ? 55 : 15,
    });

    const total = pl.w + pl.d + pl.l;
    if (mode === 'ai' && total >= 5) {
      const wr = pl.w / total;
      if (wr >= 0.65 && level < 6) suggest('🔥 Уровень даётся легко! Попробовать уровень ' + (level + 1) + '?', level + 1);
      else if (wr <= 0.25 && level > 1) suggest('🌱 Снизить уровень до ' + (level - 1) + '? Так спокойнее учиться.', level - 1);
    }
    return true;
  }

  function gameActive() { return !over; }

  function suggest(text, lvl) {
    const adaptEl = $('adapt');
    adaptEl.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = text;
    const btn = document.createElement('button');
    btn.className = 'chip on'; btn.textContent = 'Ок, уровень ' + lvl;
    btn.onclick = () => { setLevel(lvl); adaptEl.classList.remove('show'); newGame(); };
    const no = document.createElement('button');
    no.className = 'chip'; no.textContent = 'Позже';
    no.onclick = () => adaptEl.classList.remove('show');
    adaptEl.append(span, btn, no);
    adaptEl.classList.add('show');
  }

  /* ---------- ИИ-воркер ---------- */
  let worker = null, workerSeq = 0;
  function askWorker() {
    if (!worker) {
      try { worker = new Worker('ai-worker.js'); }
      catch (e) { worker = null; }
    }
    const moves = R.legalMoves(board, turn);
    if (!worker) {
      thinking = false;
      const m = moves[Math.floor(Math.random() * moves.length)];
      if (m) applyAi(m);
      return;
    }
    const id = ++workerSeq;
    worker.onmessage = (e) => {
      if (!e.data || e.data.id !== id) return;
      thinking = false;
      if (!e.data.ok || !e.data.move) return;
      if (e.data.score >= 250 && mode === 'ai' && turn !== humanColor) mistakes++;
      applyAi(e.data.move);
    };
    worker.onerror = () => {
      thinking = false;
      const m = moves[Math.floor(Math.random() * moves.length)];
      if (m) applyAi(m);
    };
    worker.postMessage({ id, board, color: turn, level });
  }
  function applyAi(m) {
    const notation = moveNotation(m);
    pushHist(notation);
    moveNo++;
    if (m.captures.length) quietPlies = 0; else quietPlies++;
    board = R.applyMove(board, m);
    afterMove();
    render();
  }

  /* ---------- таймеры ---------- */
  function startClock() {
    stopClock();
    timerId = setInterval(() => {
      if (!gameActive() || thinking) return;
      if (turn === 'w') wTime++; else bTime++;
      $('wTime').textContent = fmt(wTime);
      $('bTime').textContent = fmt(bTime);
    }, 1000);
  }
  function stopClock() { if (timerId) { clearInterval(timerId); timerId = 0; } }

  /* ---------- статистика ---------- */
  function saveStats() {
    if (inIframe) post(PROTO.SAVE, { gameId: 'checkers', key: 'stats', data: stats });
    else {
      try { localStorage.setItem('tama_mod_checkers_stats', JSON.stringify(stats)); } catch (e) { /* noop */ }
    }
  }
  function loadStats(cb) {
    if (inIframe) {
      window.__ckLoadCb = (data) => { if (data) stats = Object.assign(stats, data); render(); cb && cb(); };
      post(PROTO.LOAD, { gameId: 'checkers', key: 'stats' });
      setTimeout(() => { if (window.__ckLoadCb) { const c = window.__ckLoadCb; window.__ckLoadCb = null; c(null); } }, 500);
    } else {
      try {
        const d = JSON.parse(localStorage.getItem('tama_mod_checkers_stats'));
        if (d) stats = Object.assign(stats, d);
      } catch (e) { /* noop */ }
      render(); cb && cb();
    }
  }
  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || msg.v !== 1) return;
    if (msg.type === PROTO.LOADED && window.__ckLoadCb) {
      const cb = window.__ckLoadCb; window.__ckLoadCb = null;
      cb(msg.payload && msg.payload.data);
    }
    if (msg.type === PROTO.INIT && msg.payload && msg.payload.difficulty) {
      setLevel(Number(msg.payload.difficulty) || 3);
    }
  });

  /* ---------- управление ---------- */
  function newGame() {
    board = R.initialBoard();
    turn = 'w'; sel = null; cand = []; stepIdx = 0;
    thinking = false; over = false; mistakes = 0;
    moveNo = 0; quietPlies = 0; posCount = {};
    wTime = 0; bTime = 0;
    startedAt = Date.now();
    histEl.dataset.hist = '[]';
    $('adapt').classList.remove('show');
    if (mode === 'ai' && humanColor === 'b') {
      thinking = true;
      setStatus('Соперник думает…');
      askWorker();
    } else {
      setStatus('Ход белых ⚪');
    }
    render();
    startClock();
  }

  function setMode(m) {
    mode = m;
    $('modeAi').classList.toggle('on', m === 'ai');
    $('mode2p').classList.toggle('on', m === '2p');
    $('sideRow').style.display = m === 'ai' ? '' : 'none';
    newGame();
  }
  function setLevel(l) {
    level = Math.max(1, Math.min(6, Number(l) || 3));
    document.querySelectorAll('.chip.lvl').forEach(b => b.classList.toggle('on', Number(b.dataset.lvl) === level));
    render();
  }

  $('modeAi').onclick = () => setMode('ai');
  $('mode2p').onclick = () => setMode('2p');
  document.querySelectorAll('.chip.lvl').forEach(b => { b.onclick = () => { setLevel(b.dataset.lvl); newGame(); }; });
  $('sideW').onclick = () => { humanColor = 'w'; $('sideW').classList.add('on'); $('sideB').classList.remove('on'); newGame(); };
  $('sideB').onclick = () => { humanColor = 'b'; $('sideB').classList.add('on'); $('sideW').classList.remove('on'); newGame(); };
  $('btnNew').onclick = newGame;
  $('btnReset').onclick = () => {
    stats = { games: 0, wins: 0, draws: 0, losses: 0, bestLevel: level, perLevel: {} };
    saveStats(); render();
    setStatus('Статистика сброшена 🧹');
    setTimeout(newGame, 600);
  };

  /* ---------- старт ---------- */
  loadStats();
  newGame();
  post(PROTO.READY, { gameId: 'checkers', version: 1 });

  // отладочный хук для тестов (по образцу DreamArcade._maze)
  window.__ckDebug = {
    loadPos(list, nextTurn) {
      const b = new Array(64).fill(null);
      for (const s of list) {
        const p = s.split(' ');
        b[(Number(p[1][1]) - 1) * 8 + FILES.indexOf(p[1][0])] = { c: p[0][0], k: p[0].length > 1 };
      }
      board = b; turn = nextTurn || 'w'; over = false; sel = null; cand = []; stepIdx = 0;
      moveNo = 0; quietPlies = 0; posCount = {};
      startedAt = Date.now();
      histEl.dataset.hist = '[]';
      setStatus('Ход ' + (turn === 'w' ? 'белых ⚪' : 'чёрных ⚫'));
      render();
    },
    state() { return { turn, over, moves: moveNo }; },
  };
})();

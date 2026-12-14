/* PIXEL PET · modules/games/tic-tac-toe/ttt.js
 * Крестики-нолики — пилотный модуль Модульной системы (ТЗ §7).
 * Работает в iframe (протокол postMessage v1) и автономно (открыть напрямую).
 * ИИ: 1 случайный · 2 центр/углы · 3 блокировки · 4 блокировки+вилки · 5 minimax.
 * Обучение: анализ вариантов (подсказка лучшего хода), прогнозирование.
 * (c) Pixel Pet
 */
(function () {
  'use strict';

  /* ---------- протокол (с fallback для автономного запуска) ---------- */
  const PROTO = window.PIXEL_MODULE_PROTOCOL || {
    v: 1, INIT: 'INIT', READY: 'READY', RESULT: 'RESULT', SAVE: 'SAVE', LOAD: 'LOAD',
    SAVED: 'SAVED', LOADED: 'LOADED', CLOSE: 'CLOSE',
  };
  const inIframe = window.parent !== window;
  function post(type, payload) {
    if (!inIframe) return;
    window.parent.postMessage({ v: 1, type, payload: payload || {} }, '*');
  }

  /* ---------- состояние ---------- */
  const LVL_NAMES = ['', '🎲 Случайный', '🧠 Простая тактика', '🛡 Блокировки', '⚔️ Вилки и блокировки', '👑 Минимакс (идеально)'];
  let board = Array(9).fill('');       // '' | 'X' | 'O'
  let turn = 'X';
  let mode = 'ai';                     // 'ai' | '2p'
  let level = 3;
  let humanSide = 'X';                 // в режиме ИИ: сторона человека
  let firstIsHuman = true;
  let over = false, winLine = null, moves = 0, mistakes = 0;
  let startedAt = 0, thinking = false;
  let stats = { games: 0, wins: 0, draws: 0, losses: 0, bestLevel: 3, perLevel: {} };

  /* ---------- DOM ---------- */
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), statusEl = $('status'), adaptEl = $('adapt');
  for (let i = 0; i < 9; i++) {
    const c = document.createElement('button');
    c.className = 'cell'; c.dataset.i = i; c.setAttribute('role', 'gridcell');
    c.setAttribute('aria-label', 'Клетка ' + (i + 1));
    c.onclick = () => onCell(i);
    boardEl.appendChild(c);
  }
  const cells = () => Array.from(boardEl.children);

  function setStatus(txt, cls) {
    statusEl.textContent = txt;
    statusEl.className = 'status' + (cls ? ' ' + cls : '');
  }

  /* ---------- правила ---------- */
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];
  function winner(b) {
    for (const [a, c, d] of LINES) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return { side: b[a], line: [a, c, d] };
    }
    return b.every(x => x) ? { side: null, line: null } : null;
  }
  function freeCells(b) {
    const out = [];
    for (let i = 0; i < 9; i++) if (!b[i]) out.push(i);
    return out;
  }
  /** Находит выигрышный ход стороны (или блокировку): индекс или -1. */
  function findTactic(b, side) {
    for (const [a, c, d] of LINES) {
      const s = [b[a], b[c], b[d]];
      const empties = [a, c, d].filter((_, i) => !s[i]);
      const filled = s.filter(Boolean);
      if (empties.length === 1 && filled.length === 2 && filled[0] === side && filled[1] === side) return empties[0];
    }
    return -1;
  }
  function findFork(b, side) {
    // клетка, после которой у стороны возникают две угрозы
    for (const i of freeCells(b)) {
      const b2 = b.slice(); b2[i] = side;
      let threats = 0;
      for (const [a, c, d] of LINES) {
        const s = [b2[a], b2[c], b2[d]];
        const empties = [a, c, d].filter((_, k) => !s[k]);
        const filled = s.filter(Boolean);
        if (empties.length === 1 && filled.length === 2 && filled[0] === side && filled[1] === side) threats++;
      }
      if (threats >= 2) return i;
    }
    return -1;
  }

  /* ---------- ИИ ---------- */
  function aiMove() {
    const side = humanSide === 'X' ? 'O' : 'X';
    const free = freeCells(board);
    if (!free.length) return -1;

    if (level >= 3) {
      const win = findTactic(board, side);
      if (win >= 0) return win;
      const block = findTactic(board, humanSide);
      if (block >= 0) return block;
    }
    if (level >= 4) {
      const fork = findFork(board, side);
      if (fork >= 0) return fork;
      const bFork = findFork(board, humanSide);
      if (bFork >= 0) return bFork;
    }
    if (level >= 5) return bestMoveMinimax(board, side);

    if (level === 2) {
      if (!board[4] && Math.random() < 0.8) return 4;
      const corners = [0, 2, 6, 8].filter(i => !board[i]);
      if (corners.length && Math.random() < 0.7) return corners[Math.floor(Math.random() * corners.length)];
    }
    return free[Math.floor(Math.random() * free.length)];
  }

  /** Минимакс с альфа-бета (полный поиск — поле 3×3). Возвращает индекс хода. */
  function bestMoveMinimax(b, side) {
    let best = -Infinity, bestI = -1;
    for (const i of freeCells(b)) {
      b[i] = side;
      const sc = minimax(b, side, side === 'X' ? 'O' : 'X', 0, -Infinity, Infinity);
      b[i] = '';
      if (sc > best) { best = sc; bestI = i; }
    }
    return bestI;
  }
  function minimax(b, aiSide, turnSide, depth, alpha, beta) {
    const w = winner(b);
    if (w) {
      if (!w.side) return 0;
      return w.side === aiSide ? 10 - depth : depth - 10;
    }
    const maximizing = turnSide === aiSide;
    if (maximizing) {
      let best = -Infinity;
      for (const i of freeCells(b)) {
        b[i] = turnSide;
        best = Math.max(best, minimax(b, aiSide, turnSide === 'X' ? 'O' : 'X', depth + 1, alpha, beta));
        b[i] = '';
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const i of freeCells(b)) {
        b[i] = turnSide;
        best = Math.min(best, minimax(b, aiSide, turnSide === 'X' ? 'O' : 'X', depth + 1, alpha, beta));
        b[i] = '';
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  /* ---------- ходы ---------- */
  function onCell(i) {
    if (over || thinking || board[i]) return;
    if (mode === 'ai' && turn !== humanSide) return;
    place(i);
    if (mode === 'ai' && !over) {
      thinking = true;
      setStatus('Соперник думает…');
      setTimeout(() => {
        const m = aiMove();
        thinking = false;
        if (m >= 0) place(m);
      }, 260 + Math.random() * 320);
    }
  }

  function place(i) {
    board[i] = turn;
    moves++;
    // Ошибка: пропустил немедленную угрозу соперника после своего хода (только ИИ, уровень ≥3)
    if (mode === 'ai' && level >= 3 && turn === humanSide) {
      const threat = findTactic(board, humanSide === 'X' ? 'O' : 'X');
      if (threat >= 0) mistakes++;
    }
    render();
    const w = winner(board);
    if (w) {
      over = true;
      winLine = w.line;
      render();
      finish(w.side);
      return;
    }
    turn = turn === 'X' ? 'O' : 'X';
    if (!over && mode === 'ai') {
      setStatus(turn === humanSide ? 'Ваш ход ' + (humanSide === 'X' ? '✕' : '◯') : 'Соперник думает…');
    } else if (!over) {
      setStatus('Ход ' + (turn === 'X' ? '✕' : '◯'));
    }
  }

  function render() {
    cells().forEach((c, i) => {
      c.textContent = board[i] === 'X' ? '✕' : board[i] === 'O' ? '◯' : '';
      c.className = 'cell' + (board[i] ? ' ' + board[i].toLowerCase() : '') +
        (winLine && winLine.includes(i) ? ' win' : '');
    });
    $('sGames').textContent = stats.games;
    $('sWins').textContent = stats.wins;
    $('sDraws').textContent = stats.draws;
    $('sLoss').textContent = stats.losses;
    $('sLvl').textContent = level;
    $('sBest').textContent = stats.bestLevel;
    $('lvlName').textContent = LVL_NAMES[level] || '';
  }

  /* ---------- завершение партии ---------- */
  function finish(winnerSide) {
    const durationSec = Math.round((Date.now() - startedAt) / 1000);
    let result, statusTxt, cls;
    if (!winnerSide) {
      result = 'draw'; statusTxt = '🤝 Ничья!'; cls = '';
      if (mode === 'ai' || mode === '2p') stats.draws++;
    } else if (mode === '2p') {
      result = 'win';
      statusTxt = '🎉 Победил ' + (winnerSide === 'X' ? '✕' : '◯') + '!';
      cls = 'win'; stats.wins++;
    } else if (winnerSide === humanSide) {
      result = 'win'; statusTxt = '🎉 Вы победили!'; cls = 'win'; stats.wins++;
      if (level >= stats.bestLevel) stats.bestLevel = Math.min(5, level + 0);
    } else {
      result = 'lose'; statusTxt = '😔 Соперник победил. Ещё разок?'; cls = 'lose'; stats.losses++;
    }
    stats.games++;
    stats.perLevel[level] = stats.perLevel[level] || { w: 0, d: 0, l: 0 };
    const pl = stats.perLevel[level];
    if (result === 'win') pl.w++; else if (result === 'draw') pl.d++; else pl.l++;
    setStatus(statusTxt, cls);
    saveStats();
    render();

    // Отчёт ядру (анти-фарм и награды — на стороне ядра)
    post(PROTO.RESULT, {
      gameId: 'tic-tac-toe',
      mode, difficulty: level,
      result, moves, mistakes, durationSec,
      score: result === 'win' ? 100 + level * 10 + Math.max(0, 50 - mistakes * 10) : result === 'draw' ? 50 : 10,
    });

    // Адаптивная сложность: ≥5 партий на уровне → предложение (winrate ≥65% вверх, ≤25% вниз)
    const total = pl.w + pl.d + pl.l;
    if (mode === 'ai' && total >= 5) {
      const wr = pl.w / total;
      if (wr >= 0.65 && level < 5) suggest('🔥 Отличный прогресс! Попробовать уровень ' + (level + 1) + '?', level + 1);
      else if (wr <= 0.25 && level > 1) suggest('🌱 Пониже уровень (' + (level - 1) + ') — так спокойнее учиться.', level - 1);
    }
  }

  function suggest(text, lvl) {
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

  /* ---------- статистика: сохранение (SAVE/LOAD протокола или localStorage) ---------- */
  function saveStats() {
    if (inIframe) post(PROTO.SAVE, { gameId: 'tic-tac-toe', key: 'stats', data: stats });
    else {
      try { localStorage.setItem('tama_mod_ttt_stats', JSON.stringify(stats)); } catch (e) { /* noop */ }
    }
  }
  function loadStats(cb) {
    if (inIframe) {
      window.__tttLoadCb = (data) => { if (data) stats = Object.assign(stats, data); render(); cb && cb(); };
      post(PROTO.LOAD, { gameId: 'tic-tac-toe', key: 'stats' });
      setTimeout(() => { if (window.__tttLoadCb) { window.__tttLoadCb(null); } }, 500); // ядро может не ответить
    } else {
      try {
        const d = JSON.parse(localStorage.getItem('tama_mod_ttt_stats'));
        if (d) stats = Object.assign(stats, d);
      } catch (e) { /* noop */ }
      render(); cb && cb();
    }
  }
  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || msg.v !== 1) return;
    if (msg.type === PROTO.LOADED && window.__tttLoadCb) {
      const cb = window.__tttLoadCb; window.__tttLoadCb = null;
      cb(msg.payload && msg.payload.data);
    }
    if (msg.type === PROTO.INIT && msg.payload) {
      if (msg.payload.mode) setMode(msg.payload.mode);
      if (msg.payload.difficulty) setLevel(Number(msg.payload.difficulty) || 3);
    }
  });

  /* ---------- управление ---------- */
  function newGame() {
    board = Array(9).fill('');
    over = false; winLine = null; moves = 0; mistakes = 0; thinking = false;
    startedAt = Date.now();
    turn = 'X';
    adaptEl.classList.remove('show');
    if (mode === 'ai') {
      humanSide = 'X'; // фиксируем: человек — всегда ✕ (простота и честность статистики)
      turn = 'X';
      if (!firstIsHuman) {
        setStatus('Соперник думает…');
        thinking = true;
        setTimeout(() => {
          const m = aiMove(); thinking = false;
          turn = 'O';
          if (m >= 0) place(m);
        }, 350);
        render();
        return;
      }
      setStatus('Ваш ход ✕');
    } else {
      setStatus('Ход ✕');
    }
    render();
  }

  function setMode(m) {
    mode = m;
    $('modeAi').classList.toggle('on', m === 'ai');
    $('mode2p').classList.toggle('on', m === '2p');
    $('lvlRow').style.display = m === 'ai' ? '' : 'none';
    $('firstMe').style.display = m === 'ai' ? '' : 'none';
    $('firstAi').style.display = m === 'ai' ? '' : 'none';
    newGame();
  }
  function setLevel(l) {
    level = Math.max(1, Math.min(5, Number(l) || 3));
    document.querySelectorAll('.chip.lvl').forEach(b => b.classList.toggle('on', Number(b.dataset.lvl) === level));
    render();
  }

  $('modeAi').onclick = () => setMode('ai');
  $('mode2p').onclick = () => setMode('2p');
  document.querySelectorAll('.chip.lvl').forEach(b => { b.onclick = () => { setLevel(b.dataset.lvl); newGame(); }; });
  $('firstMe').onclick = () => { firstIsHuman = true; $('firstMe').classList.add('on'); $('firstAi').classList.remove('on'); newGame(); };
  $('firstAi').onclick = () => { firstIsHuman = false; $('firstAi').classList.add('on'); $('firstMe').classList.remove('on'); newGame(); };
  $('btnNew').onclick = newGame;
  $('btnReset').onclick = () => {
    stats = { games: 0, wins: 0, draws: 0, losses: 0, bestLevel: level, perLevel: {} };
    saveStats(); render();
    setStatus('Статистика сброшена 🧹');
    setTimeout(newGame, 600);
  };
  $('btnHint').onclick = () => {
    if (over || thinking) return;
    cells().forEach(c => c.classList.remove('hint'));
    const side = mode === '2p' ? turn : humanSide;
    const i = level >= 5 ? bestMoveMinimax(board.slice(), side) : (() => {
      const t = findTactic(board, side);
      if (t >= 0) return t;
      const b2 = findTactic(board, side === 'X' ? 'O' : 'X');
      return b2 >= 0 ? b2 : (board[4] ? [0, 2, 6, 8].find(c => !board[c]) ?? freeCells(board)[0] : 4);
    })();
    if (i >= 0) {
      cells()[i].classList.add('hint');
      setStatus('💡 Подсказка: посмотрите на подсвеченную клетку');
    }
  };

  /* ---------- старт ---------- */
  loadStats();
  newGame();
  post(PROTO.READY, { gameId: 'tic-tac-toe', version: 1 });
})();

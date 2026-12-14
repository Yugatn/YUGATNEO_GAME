/* PIXEL PET · modules/games/color-balls/balls.js
 * Цветные шарики (Lines) — модуль Модульной системы (ТЗ §8).
 * Поле N×N, перемещение шарика только по свободному пути (BFS, 4 направления),
 * линии из 5+ шаров по горизонтали/вертикали/диагонали удаляются.
 * Обучение: пространственному мышлению (подсветка достижимых клеток).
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

  /* ---------- состояние ---------- */
  const COLORS = ['#ef5d60', '#ffcf5c', '#7ef2a2', '#8ee6ff', '#c9a0ff', '#ff9ecd', '#ffa14e', '#7ce3d8'];
  const LVL = {
    1: { sz: 7, cl: 5, tp: 2 }, 2: { sz: 7, cl: 6, tp: 2 }, 3: { sz: 9, cl: 6, tp: 3 },
    4: { sz: 9, cl: 7, tp: 3 }, 5: { sz: 9, cl: 7, tp: 3 }, 6: { sz: 9, cl: 8, tp: 3 },
  };
  const LVL_NAMES = ['', '🌱 Лёгкий', '🎲 Простой', '⚔️ Средний', '🧠 Продвинутый', '💪 Сильный', '👑 Эксперт'];

  let size = 9, colorsCount = 6, perTurn = 3, level = 3;
  let board = [];          // null | индекс цвета
  let nextColors = [];
  let score = 0, moves = 0, linesTotal = 0;
  let sel = -1;            // выбранная клетка
  let reachable = new Set();
  let over = true, startedAt = 0, timerId = 0;
  let stats = { games: 0, best: 0, total: 0, lines: 0, bestLvl: 0 };

  /* ---------- DOM ---------- */
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), statusEl = $('status');

  function setStatus(txt, cls) {
    statusEl.textContent = txt;
    statusEl.className = 'status' + (cls ? ' ' + cls : '');
  }
  function fmt(s) {
    const m = Math.floor(s / 60), ss = s % 60;
    return m + ':' + String(ss).padStart(2, '0');
  }

  /* ---------- утилиты поля ---------- */
  const idx = (r, c) => r * size + c;
  const rc = i => [(i / size) | 0, i % size];
  function randomColor() { return Math.floor(Math.random() * colorsCount); }

  function emptyCells() {
    const out = [];
    for (let i = 0; i < board.length; i++) if (board[i] === null) out.push(i);
    return out;
  }

  /** BFS: достижимые пустые клетки из from (4 направления) */
  function reachableFrom(from) {
    const seen = new Set([from]);
    const q = [from];
    while (q.length) {
      const cur = q.shift();
      const [r, c] = rc(cur);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const ni = idx(nr, nc);
        if (seen.has(ni)) continue;
        if (board[ni] !== null) continue;
        seen.add(ni);
        q.push(ni);
      }
    }
    seen.delete(from);
    return seen;
  }

  /** Линии из 5+ одного цвета, проходящие через клетку i */
  function linesAt(i) {
    const color = board[i];
    if (color === null) return [];
    const [r, c] = rc(i);
    const out = [];
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const cells = [i];
      for (const sgn of [1, -1]) {
        let nr = r + dr * sgn, nc = c + dc * sgn;
        while (nr >= 0 && nr < size && nc >= 0 && nc < size && board[idx(nr, nc)] === color) {
          cells.push(idx(nr, nc));
          nr += dr * sgn; nc += dc * sgn;
        }
      }
      if (cells.length >= 5) out.push(cells);
    }
    return out;
  }

  /* ---------- отрисовка ---------- */
  function render() {
    boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    if (boardEl.children.length !== size * size) {
      boardEl.innerHTML = '';
      for (let i = 0; i < size * size; i++) {
        const d = document.createElement('button');
        d.className = 'cell'; d.dataset.i = i;
        d.setAttribute('role', 'gridcell');
        d.onclick = () => onCell(i);
        boardEl.appendChild(d);
      }
    }
    Array.from(boardEl.children).forEach((el, i) => {
      const color = board[i];
      el.className = 'cell' +
        (i === sel ? ' sel' : '') +
        (reachable.has(i) ? ' reach' : '');
      el.innerHTML = color === null ? '' : `<span class="ball" style="background:${COLORS[color]}"></span>`;
    });
    $('score').textContent = score;
    $('best').textContent = Math.max(stats.best, score);
    $('moves').textContent = moves;
    $('sGames').textContent = stats.games;
    $('sBest').textContent = stats.best;
    $('sTotal').textContent = stats.total;
    $('sLines').textContent = stats.lines;
    $('sBestLvl').textContent = stats.bestLvl;
    $('lvlName').textContent = LVL_NAMES[level] || '';
    $('next').innerHTML = nextColors
      .map(c => `<span class="mini" style="background:${COLORS[c]}"></span>`).join('');
  }

  /* ---------- игровые события ---------- */
  function placeNewBalls(count) {
    const empties = emptyCells();
    const placed = [];
    for (let k = 0; k < count && empties.length; k++) {
      const j = Math.floor(Math.random() * empties.length);
      const cell = empties.splice(j, 1)[0];
      board[cell] = nextColors[k] !== undefined ? nextColors[k] : randomColor();
      placed.push(cell);
    }
    return placed;
  }

  function refillNext() {
    nextColors = [];
    for (let k = 0; k < perTurn; k++) nextColors.push(randomColor());
  }

  function clearLines(cellsList) {
    let gained = 0, cleared = 0;
    const all = new Set();
    for (const cells of cellsList) {
      for (const c of cells) all.add(c);
      const n = cells.length;
      gained += n * (n - 4) * 2; // 5→10, 6→24, 7→42...
      cleared++;
    }
    for (const c of all) board[c] = null;
    score += gained;
    linesTotal += cleared;
    return { gained, cleared };
  }

  function checkGameOver() {
    if (emptyCells().length > 0) return false;
    over = true;
    stopClock();
    const durationSec = Math.round((Date.now() - startedAt) / 1000);
    const target = 60 * level;
    const result = score >= target ? 'win' : score >= target / 3 ? 'draw' : 'lose';
    setStatus(
      result === 'win' ? `🎉 Игра окончена! Отличный счёт: ${score}`
        : `Игра окончена. Счёт: ${score} (цель уровня — ${target})`,
      result === 'win' ? 'win' : '');
    stats.games++;
    stats.total += score;
    if (score > stats.best) stats.best = score;
    if (score > stats.bestLvl) stats.bestLvl = score;
    stats.lines += linesTotal;
    saveStats();
    render();
    post(PROTO.RESULT, {
      gameId: 'color-balls', mode: 'solo', difficulty: level,
      result, moves, mistakes: 0, durationSec, score,
    });
    return true;
  }

  function afterMove(movedTo) {
    // линии только что поставленного шарика
    const lines = linesAt(movedTo);
    if (lines.length) {
      const { gained } = clearLines(lines);
      setStatus(`✨ Линия! +${gained} очков`, 'win');
      render();
      checkGameOver();
      return;
    }
    // новые шары
    const placed = placeNewBalls(perTurn);
    refillNext();
    // новые шары могли собрать линию
    let extra = [];
    for (const p of placed) {
      const ls = linesAt(p);
      if (ls.length) extra = extra.concat(ls);
    }
    if (extra.length) {
      const { gained } = clearLines(extra);
      setStatus(`✨ Линия из новых шаров! +${gained} очков`, 'win');
    } else {
      setStatus('Выберите шарик');
    }
    render();
    checkGameOver();
  }

  function onCell(i) {
    if (over) return;
    if (board[i] !== null) {
      sel = i;
      reachable = reachableFrom(i);
      render();
      setStatus(reachable.size
        ? 'Выберите клетку для перемещения (подсвечены достижимые)'
        : 'Этот шарик никуда не может пойти 🚫');
      return;
    }
    if (sel >= 0 && reachable.has(i)) {
      board[i] = board[sel];
      board[sel] = null;
      sel = -1;
      reachable = new Set();
      moves++;
      afterMove(i);
      return;
    }
    sel = -1;
    reachable = new Set();
    render();
    setStatus('Выберите шарик');
  }

  /* ---------- таймер ---------- */
  function startClock() {
    stopClock();
    startedAt = Date.now();
    timerId = setInterval(() => {
      if (over) return;
      $('time').textContent = fmt(Math.round((Date.now() - startedAt) / 1000));
    }, 1000);
    $('time').textContent = '0:00';
  }
  function stopClock() { if (timerId) { clearInterval(timerId); timerId = 0; } }

  /* ---------- статистика ---------- */
  function saveStats() {
    if (inIframe) post(PROTO.SAVE, { gameId: 'color-balls', key: 'stats', data: stats });
    else {
      try { localStorage.setItem('tama_mod_balls_stats', JSON.stringify(stats)); } catch (e) { /* noop */ }
    }
  }
  function loadStats(cb) {
    if (inIframe) {
      window.__bbLoadCb = (data) => { if (data) stats = Object.assign(stats, data); render(); cb && cb(); };
      post(PROTO.LOAD, { gameId: 'color-balls', key: 'stats' });
      setTimeout(() => { if (window.__bbLoadCb) { const c = window.__bbLoadCb; window.__bbLoadCb = null; c(null); } }, 500);
    } else {
      try {
        const d = JSON.parse(localStorage.getItem('tama_mod_balls_stats'));
        if (d) stats = Object.assign(stats, d);
      } catch (e) { /* noop */ }
      render(); cb && cb();
    }
  }
  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || msg.v !== 1) return;
    if (msg.type === PROTO.LOADED && window.__bbLoadCb) {
      const cb = window.__bbLoadCb; window.__bbLoadCb = null;
      cb(msg.payload && msg.payload.data);
    }
    if (msg.type === PROTO.INIT && msg.payload && msg.payload.difficulty) {
      setLevel(Number(msg.payload.difficulty) || 3);
    }
  });

  /* ---------- управление ---------- */
  function newGame() {
    board = new Array(size * size).fill(null);
    sel = -1;
    reachable = new Set();
    score = 0; moves = 0; linesTotal = 0;
    over = false;
    refillNext();
    placeNewBalls(perTurn + 2);
    refillNext();
    setStatus('Выберите шарик');
    render();
    startClock();
    $('adapt').classList.remove('show');
  }

  function endGame() {
    if (over) return;
    checkGameOver();
  }

  function setLevel(l) {
    level = Math.max(1, Math.min(6, Number(l) || 3));
    const p = LVL[level];
    size = p.sz; colorsCount = p.cl; perTurn = p.tp;
    document.querySelectorAll('.chip.lvl').forEach(b => b.classList.toggle('on', Number(b.dataset.lvl) === level));
    syncSettingChips();
    newGame();
  }
  function syncSettingChips() {
    document.querySelectorAll('.chip.sz').forEach(b => b.classList.toggle('on', Number(b.dataset.sz) === size));
    document.querySelectorAll('.chip.cl').forEach(b => b.classList.toggle('on', Number(b.dataset.cl) === colorsCount));
    document.querySelectorAll('.chip.tp').forEach(b => b.classList.toggle('on', Number(b.dataset.tp) === perTurn));
  }

  document.querySelectorAll('.chip.lvl').forEach(b => { b.onclick = () => setLevel(b.dataset.lvl); });
  document.querySelectorAll('.chip.sz').forEach(b => {
    b.onclick = () => { size = Number(b.dataset.sz); syncSettingChips(); newGame(); };
  });
  document.querySelectorAll('.chip.cl').forEach(b => {
    b.onclick = () => { colorsCount = Number(b.dataset.cl); syncSettingChips(); newGame(); };
  });
  document.querySelectorAll('.chip.tp').forEach(b => {
    b.onclick = () => { perTurn = Number(b.dataset.tp); syncSettingChips(); newGame(); };
  });
  $('btnNew').onclick = newGame;
  $('btnEnd').onclick = endGame;
  $('btnReset').onclick = () => {
    stats = { games: 0, best: 0, total: 0, lines: 0, bestLvl: 0 };
    saveStats(); render();
    setStatus('Статистика сброшена 🧹');
    setTimeout(newGame, 600);
  };

  /* ---------- старт ---------- */
  loadStats();
  newGame();
  post(PROTO.READY, { gameId: 'color-balls', version: 1 });

  // отладочный хук для тестов (по образцу DreamArcade._maze)
  window.__bbDebug = {
    /** cells: [[idx, colorIdx], ...]; next: [colorIdx, ...] */
    loadBoard(cells, next, keepScore) {
      board = new Array(size * size).fill(null);
      for (const [i, c] of cells) board[i] = c;
      nextColors = next && next.length ? next.slice() : [randomColor(), randomColor(), randomColor()];
      if (!keepScore) score = 0;
      moves = 0; sel = -1; reachable = new Set(); over = false;
      startedAt = Date.now();
      setStatus('Выберите шарик');
      render();
    },
    setSize(sz) { size = sz; syncSettingChips(); board = new Array(size * size).fill(null); render(); },
    setPerTurn(n) { perTurn = n; syncSettingChips(); },
    state() { return { score, moves, over, empties: emptyCells().length }; },
  };
})();

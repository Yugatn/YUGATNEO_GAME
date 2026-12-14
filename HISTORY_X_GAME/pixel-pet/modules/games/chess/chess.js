/* PIXEL PET · modules/games/chess/chess.js
 * Шахматы — модуль Модульной системы (ТЗ §5).
 * Правила: chess.js 0.10.3 (BSD-2-Clause, vendor/chess.js) — рокировка, взятие на проходе,
 * превращение, шах/мат/пат, ничьи (повторение, 50 ходов, материал).
 * ИИ: Web Worker (ai-worker.js), 6 уровней. Режимы: против ИИ, вдвоём, задачи.
 * Работает в iframe (протокол v1) и автономно.
 */
(function () {
  'use strict';

  /* ---------- протокол ---------- */
  const PROTO = window.PIXEL_MODULE_PROTOCOL || {
    v: 1, INIT: 'INIT', READY: 'READY', RESULT: 'RESULT', SAVE: 'SAVE', LOAD: 'LOAD',
    SAVED: 'SAVED', LOADED: 'LOADED', CLOSE: 'CLOSE',
  };
  const inIframe = window.parent !== window;
  function post(type, payload) {
    if (!inIframe) return;
    window.parent.postMessage({ v: 1, type, payload: payload || {} }, '*');
  }

  /* ---------- задачи (мат в 1 ход; каждая проверена chess.js) ---------- */
  const PUZZLES = [
    { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', sol: 'a1a8', name: 'Ладья по первой линии' },
    { fen: '7k/6pp/8/8/8/8/8/R6K w - - 0 1', sol: 'a1a8', name: 'Восьмая линия' },
    { fen: 'k7/8/1K6/8/8/8/8/7R w - - 0 1', sol: 'h1h8', name: 'Король в углу' },
    { fen: '6k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', sol: 'b1b8', name: 'Пешечный заслон' },
    { fen: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1', sol: 'g6g7', name: 'Ферзь и король' },
    { fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', sol: 'g5f7', name: 'Задушенный мат' },
    { fen: '7k/8/6K1/8/8/8/8/7Q w - - 0 1', sol: 'h1h7', name: 'Ферзь рядом' },
    { fen: '7k/R7/8/8/8/8/8/1R5K w - - 0 1', sol: 'b1b8', name: 'Лестница' },
  ];

  const LVL_NAMES = ['', '🎲 Знакомство', '🌱 Лёгкий', '⚔️ Средний', '🧠 Продвинутый', '💪 Сильный', '👑 Эксперт'];
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const FILES = 'abcdefgh';

  /* ---------- состояние ---------- */
  let game = null;                    // объект Chess
  let mode = 'ai';                    // 'ai' | '2p' | 'puzzle'
  let level = 3;
  let humanColor = 'w';
  let flipped = false;
  let selected = null;                // выбранная клетка
  let targets = [];                   // доступные ходы [{to, promotion}]
  let thinking = false;
  let startedAt = 0, timerId = 0;
  let wTime = 0, bTime = 0;
  let mistakes = 0;
  let puzzleIdx = 0, puzzleAttempts = 0, puzzleSolved = 0;
  let stats = { games: 0, wins: 0, draws: 0, losses: 0, bestLevel: 3, perLevel: {}, solved: [] };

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

  /** индекс 0..63 → клетка вида 'e4' с учётом переворота */
  function iToSq(i) {
    const dispR = Math.floor(i / 8), dispF = i % 8;
    const r = flipped ? dispR : 7 - dispR;
    const f = flipped ? 7 - dispF : dispF;
    return FILES[f] + (r + 1);
  }
  function sqToI(sq) {
    const f = FILES.indexOf(sq[0]), r = Number(sq[1]) - 1;
    const dispR = flipped ? r : 7 - r;
    const dispF = flipped ? 7 - f : f;
    return dispR * 8 + dispF;
  }

  /* ---------- отрисовка ---------- */
  function render() {
    if (!game) return;
    const last = game.history({ verbose: true });
    const lastMove = last.length ? last[last.length - 1] : null;
    const checkSq = game.in_check() ? findKing(game.turn()) : null;

    sqEls().forEach((el, i) => {
      const sq = iToSq(i);
      const p = game.get(sq);
      const dark = (FILES.indexOf(sq[0]) + Number(sq[1])) % 2 === 0;
      el.className = 'sq' + (dark ? ' dark' : '') +
        (selected === sq ? ' sel' : '') +
        (lastMove && (lastMove.from === sq || lastMove.to === sq) ? ' last' : '') +
        (checkSq === sq ? ' check' : '') +
        (targets.some(t => t.to === sq) ? (p ? ' cap' : ' move') : '');
      el.innerHTML = (p ? `<span class="pc ${p.color === 'w' ? 'w' : 'b'}">${GLYPH[p.type]}</span>` : '') +
        (sq[0] === (flipped ? 'h' : 'a') ? `<i class="coord r">${sq[1]}</i>` : '') +
        (sq[1] === (flipped ? '8' : '1') ? `<i class="coord f">${sq[0]}</i>` : '');
    });

    // история
    const h = game.history();
    let rows = '';
    for (let i = 0; i < h.length; i += 2) {
      rows += `<div class="hrow"><span>${i / 2 + 1}.</span><span>${h[i] || ''}</span><span>${h[i + 1] || ''}</span></div>`;
    }
    histEl.innerHTML = rows || '<div class="hrow muted">Ходов пока нет</div>';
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
    $('puzInfo').textContent = mode === 'puzzle'
      ? `Задача ${puzzleIdx + 1}/${PUZZLES.length} · «${PUZZLES[puzzleIdx].name}» · решено: ${puzzleSolved}`
      : '';
  }
  function fmt(s) {
    const m = Math.floor(s / 60), ss = s % 60;
    return m + ':' + String(ss).padStart(2, '0');
  }
  function findKing(color) {
    for (let r = 1; r <= 8; r++) for (const f of FILES) {
      const p = game.get(f + r);
      if (p && p.type === 'k' && p.color === color) return f + r;
    }
    return null;
  }

  /* ---------- выбор и ход ---------- */
  function onSquare(i) {
    if (!game || thinking) return;
    if (game.game_over()) return;
    const sq = iToSq(i);
    const p = game.get(sq);

    // режим задач: ходит только белая сторона
    if (mode === 'puzzle' && game.turn() !== 'w') return;

    if (mode === 'ai' && game.turn() !== humanColor) return;

    if (selected && targets.some(t => t.to === sq)) {
      const t = targets.find(t => t.to === sq);
      if (t && t.promotion) { askPromotion(selected, sq); return; }
      doMove(selected, sq);
      return;
    }
    if (p && p.color === game.turn()) {
      selected = sq;
      targets = game.moves({ square: sq, verbose: true }).map(m => ({ to: m.to, promotion: m.promotion }));
      render();
      return;
    }
    selected = null; targets = [];
    render();
  }

  function doMove(from, to, promotion) {
    const mv = game.move({ from, to, promotion: promotion || 'q' });
    if (!mv) return false;
    selected = null; targets = [];
    render();
    afterMove(mv);
    return true;
  }

  function afterMove(mv) {
    if (mode === 'puzzle') {
      const p = PUZZLES[puzzleIdx];
      if (mv.from + mv.to === p.sol || mv.san === p.sol) {
        puzzleSolved++;
        stats.solved = stats.solved || [];
        const fresh = !stats.solved.includes(puzzleIdx);
        if (fresh) stats.solved.push(puzzleIdx);
        setStatus(fresh ? '✅ Верно! ' + mv.san : '✅ Верно! (повторно — без награды)', 'win');
        render();
        saveStats();
        if (fresh) report({ result: 'win', moves: puzzleAttempts + 1, score: Math.max(10, 100 - puzzleAttempts * 15) });
        return;
      }
      puzzleAttempts++;
      setStatus('🤔 Не туда. Попробуйте ещё раз' + (puzzleAttempts >= 2 ? ' (подсказка: ' + p.sol.slice(0, 2) + ')' : ''), 'lose');
      setTimeout(() => {
        game.undo();
        if (puzzleAttempts >= 2) {
          selected = p.sol.slice(0, 2);
          targets = [{ to: p.sol.slice(2, 4) }];
        }
        render();
      }, 550);
      return;
    }

    if (checkGameOver()) return;

    if (mode === 'ai' && game.turn() !== humanColor) {
      thinking = true;
      setStatus('Соперник думает…');
      askWorker(level);
    } else {
      setStatus('Ход ' + (game.turn() === 'w' ? 'белых ⚪' : 'чёрных ⚫'));
    }
  }

  function checkGameOver() {
    if (!game.game_over()) return false;
    const durationSec = Math.round((Date.now() - startedAt) / 1000);
    const moves = game.history().length;
    let result, txt, cls = '';
    if (game.in_checkmate()) {
      const humanWon = mode === '2p'
        ? true
        : game.turn() !== humanColor; // тому, чей ход — мат
      result = mode === '2p' ? 'win' : (humanWon ? 'win' : 'lose');
      txt = mode === '2p'
        ? '🎉 Мат! Победа ' + (game.turn() === 'w' ? 'чёрных ⚫' : 'белых ⚪') + '!'
        : (humanWon ? '🎉 Шах и мат! Вы победили!' : '😔 Мат. Соперник победил.');
      cls = humanWon || mode === '2p' ? 'win' : 'lose';
    } else if (game.in_stalemate()) {
      result = 'draw'; txt = '🤝 Пат — ничья.';
    } else if (game.in_threefold_repetition()) {
      result = 'draw'; txt = '🤝 Троекратное повторение — ничья.';
    } else if (game.insufficient_material()) {
      result = 'draw'; txt = '🤝 Мало материала — ничья.';
    } else {
      result = 'draw'; txt = '🤝 Ничья (правило 50 ходов).';
    }
    setStatus(txt, cls);

    stats.games++;
    stats.perLevel[level] = stats.perLevel[level] || { w: 0, d: 0, l: 0 };
    const pl = stats.perLevel[level];
    if (result === 'win') { stats.wins++; pl.w++; }
    else if (result === 'draw') { stats.draws++; pl.d++; }
    else { stats.losses++; pl.l++; }
    if (level >= stats.bestLevel && result === 'win') stats.bestLevel = Math.min(6, level + 1);
    saveStats();
    render();
    report({ result, moves, score: result === 'win' ? 100 + level * 15 - mistakes * 5 : result === 'draw' ? 55 : 15 });

    // Адаптивная сложность: ≥5 партий на уровне
    const total = pl.w + pl.d + pl.l;
    if (mode === 'ai' && total >= 5) {
      const wr = pl.w / total;
      if (wr >= 0.65 && level < 6) suggest('🔥 Уровень даётся легко! Попробовать уровень ' + (level + 1) + '?', level + 1);
      else if (wr <= 0.25 && level > 1) suggest('🌱 Снизить уровень до ' + (level - 1) + '? Так спокойнее учиться.', level - 1);
    }
    return true;
  }

  function report(extra) {
    post(PROTO.RESULT, Object.assign({
      gameId: 'chess', mode, difficulty: level,
      result: 'draw', moves: 0, mistakes,
      durationSec: Math.round((Date.now() - startedAt) / 1000), score: 0,
    }, extra));
  }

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

  /* ---------- превращение пешки ---------- */
  function askPromotion(from, to) {
    const box = $('promo');
    box.classList.add('on');
    box.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        box.classList.remove('on');
        doMove(from, to, b.dataset.p);
      };
    });
  }

  /* ---------- ИИ-воркер ---------- */
  let worker = null, workerSeq = 0, pendingCb = null;
  function askWorker(lvl, cb) {
    if (!worker) {
      try { worker = new Worker('ai-worker.js'); }
      catch (e) { worker = null; }
    }
    if (!worker) { // fallback: случайный ход
      const ms = game.moves({ verbose: true });
      const m = ms[Math.floor(Math.random() * ms.length)];
      thinking = false;
      if (m) doMove(m.from, m.to, m.promotion);
      return;
    }
    const id = ++workerSeq;
    pendingCb = cb || null;
    worker.onmessage = (e) => {
      if (!e.data || e.data.id !== id) return;
      thinking = false;
      if (!e.data.ok || !e.data.move) return;
      const mv = e.data.move;
      if (pendingCb) { const cb2 = pendingCb; pendingCb = null; cb2(mv); return; }
      // ошибка человека: соперник получает решающий перевес
      if (e.data.move.score >= 300 && mode === 'ai' && game.turn() !== humanColor) mistakes++;
      doMove(mv.from, mv.to, mv.promotion);
    };
    worker.onerror = () => {
      thinking = false;
      const ms = game.moves({ verbose: true });
      const m = ms[Math.floor(Math.random() * ms.length)];
      if (m) doMove(m.from, m.to, m.promotion);
    };
    worker.postMessage({ id, fen: game.fen(), level: lvl });
  }

  /* ---------- таймеры ---------- */
  function startClock() {
    stopClock();
    timerId = setInterval(() => {
      if (!game || game.game_over() || mode === 'puzzle') return;
      if (game.turn() === 'w') wTime++; else bTime++;
      $('wTime').textContent = fmt(wTime);
      $('bTime').textContent = fmt(bTime);
    }, 1000);
  }
  function stopClock() { if (timerId) { clearInterval(timerId); timerId = 0; } }

  /* ---------- статистика ---------- */
  function saveStats() {
    if (inIframe) post(PROTO.SAVE, { gameId: 'chess', key: 'stats', data: stats });
    else {
      try { localStorage.setItem('tama_mod_chess_stats', JSON.stringify(stats)); } catch (e) { /* noop */ }
    }
  }
  function loadStats(cb) {
    if (inIframe) {
      window.__chLoadCb = (data) => { if (data) stats = Object.assign(stats, data); render(); cb && cb(); };
      post(PROTO.LOAD, { gameId: 'chess', key: 'stats' });
      setTimeout(() => { if (window.__chLoadCb) { const c = window.__chLoadCb; window.__chLoadCb = null; c(null); } }, 500);
    } else {
      try {
        const d = JSON.parse(localStorage.getItem('tama_mod_chess_stats'));
        if (d) stats = Object.assign(stats, d);
      } catch (e) { /* noop */ }
      render(); cb && cb();
    }
  }
  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!msg || msg.v !== 1) return;
    if (msg.type === PROTO.LOADED && window.__chLoadCb) {
      const cb = window.__chLoadCb; window.__chLoadCb = null;
      cb(msg.payload && msg.payload.data);
    }
    if (msg.type === PROTO.INIT && msg.payload) {
      if (msg.payload.difficulty) setLevel(Number(msg.payload.difficulty) || 3);
    }
  });

  /* ---------- управление партией ---------- */
  function newGame() {
    game = new Chess();
    selected = null; targets = []; thinking = false; mistakes = 0;
    wTime = 0; bTime = 0;
    startedAt = Date.now();
    $('adapt').classList.remove('show');

    if (mode === 'puzzle') {
      flipped = false;
      const p = PUZZLES[puzzleIdx];
      game.load(p.fen);
      puzzleAttempts = 0;
      setStatus('🧩 ' + p.name + ': мат в один ход. Ваш ход.');
    } else {
      flipped = mode === 'ai' && humanColor === 'b';
      if (mode === 'ai' && humanColor === 'b') {
        setStatus('Соперник думает…');
        thinking = true;
        askWorker(level);
      } else {
        setStatus('Ход белых ⚪');
      }
    }
    render();
    startClock();
  }

  function setMode(m) {
    mode = m;
    $('modeAi').classList.toggle('on', m === 'ai');
    $('mode2p').classList.toggle('on', m === '2p');
    $('modePuz').classList.toggle('on', m === 'puzzle');
    $('lvlRow').style.display = m === 'ai' ? '' : 'none';
    $('sideRow').style.display = m === 'ai' ? '' : 'none';
    $('btnHint').style.display = m === 'puzzle' ? 'none' : '';
    newGame();
  }
  function setLevel(l) {
    level = Math.max(1, Math.min(6, Number(l) || 3));
    document.querySelectorAll('.chip.lvl').forEach(b => b.classList.toggle('on', Number(b.dataset.lvl) === level));
    render();
  }

  $('modeAi').onclick = () => setMode('ai');
  $('mode2p').onclick = () => setMode('2p');
  $('modePuz').onclick = () => { puzzleIdx = 0; setMode('puzzle'); };
  document.querySelectorAll('.chip.lvl').forEach(b => { b.onclick = () => { setLevel(b.dataset.lvl); newGame(); }; });
  $('sideW').onclick = () => { humanColor = 'w'; $('sideW').classList.add('on'); $('sideB').classList.remove('on'); newGame(); };
  $('sideB').onclick = () => { humanColor = 'b'; $('sideB').classList.add('on'); $('sideW').classList.remove('on'); newGame(); };
  $('btnNew').onclick = newGame;
  $('btnUndo').onclick = () => {
    if (!game || thinking || mode === 'puzzle') return;
    game.undo();
    if (mode === 'ai' && game.turn() !== humanColor) game.undo(); // откатить и ответ ИИ
    selected = null; targets = [];
    render();
    setStatus('↩ Ход отменён');
  };
  $('btnNextPuz').onclick = () => {
    puzzleIdx = (puzzleIdx + 1) % PUZZLES.length;
    newGame();
  };
  $('btnHint').onclick = () => {
    if (!game || thinking || game.game_over()) return;
    thinking = true;
    setStatus('💡 Ищу подсказку…');
    askWorker(Math.max(3, level), (mv) => {
      thinking = false;
      selected = mv.from;
      targets = [{ to: mv.to }];
      render();
      setStatus('💡 Подсказка: смотрите на подсвеченные клетки');
    });
  };
  $('btnReset').onclick = () => {
    stats = { games: 0, wins: 0, draws: 0, losses: 0, bestLevel: level, perLevel: {}, solved: [] };
    puzzleSolved = 0;
    saveStats(); render();
    setStatus('Статистика сброшена 🧹');
    setTimeout(newGame, 600);
  };

  /* ---------- старт ---------- */
  loadStats();
  newGame();
  post(PROTO.READY, { gameId: 'chess', version: 1 });
})();

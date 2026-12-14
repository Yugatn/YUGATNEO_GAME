/* PIXEL PET · modules/games/chess/ai-worker.js
 * ИИ-шахматист в Web Worker (не блокирует интерфейс).
 * negamax + альфа-бета, оценка: материал + piece-square tables + подвижность.
 * Уровни: 1 случайный · 2 глубина 1 · 3 глубина 2 · 4 глубина 3 · 5 глубина 4 · 6 итеративный до 5+.
 * Правила — chess.js (BSD-2-Clause, vendor/chess.js).
 */
importScripts('./vendor/chess.js');

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const MATE = 100000;

// Piece-square tables (классические упрощённые, Tomasz Michniewski — public domain)
const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, -20, -20, 10, 10, 5,
    5, -5, -10, 0, 0, -10, -5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, 5, 10, 25, 25, 10, 5, 5,
    10, 10, 20, 30, 30, 20, 10, 10,
    50, 50, 50, 50, 50, 50, 50, 50,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 5, 5, 0, 0, 0,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    5, 10, 10, 10, 10, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -10, 5, 5, 5, 5, 5, 0, -10,
    0, 0, 5, 5, 5, 5, 0, -5,
    -5, 0, 5, 5, 5, 5, 0, -5,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    20, 30, 10, 0, 0, 10, 30, 20,
    20, 20, 0, 0, 0, 0, 20, 20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
  ],
};

const FILES = 'abcdefgh';
function sqIndex(sq) {
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]) - 1;
  return r * 8 + f;
}

/** Оценка позиции с точки зрения стороны, чей ход. */
function evaluate(game) {
  const board = game.board(); // [rank8..rank1][file a..h]
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p) continue;
      const idx = (7 - r) * 8 + f; // PST в ориентации белых
      const v = VAL[p.type] + (PST[p.type] ? PST[p.type][p.color === 'w' ? idx : 63 - idx] : 0);
      score += p.color === 'w' ? v : -v;
    }
  }
  return game.turn() === 'w' ? score : -score;
}

function orderMoves(moves) {
  // взятия и шахи первыми (MVV-LVA упрощённо)
  return moves.slice().sort((a, b) => {
    const sa = (a.captured ? VAL[a.captured] * 10 - VAL[a.piece] : 0) + (a.san.includes('+') ? 50 : 0);
    const sb = (b.captured ? VAL[b.captured] * 10 - VAL[b.piece] : 0) + (b.san.includes('+') ? 50 : 0);
    return sb - sa;
  });
}

let deadline = 0;
function timeUp() { return deadline && Date.now() > deadline; }

function negamax(game, depth, alpha, beta, ply) {
  if (game.in_checkmate()) return -MATE + ply;
  if (game.in_draw() || game.in_stalemate()) return 0;
  if (depth <= 0 || timeUp()) return evaluate(game);
  const moves = orderMoves(game.moves({ verbose: true }));
  if (!moves.length) return evaluate(game);
  let best = -Infinity;
  for (const m of moves) {
    game.move(m);
    const s = -negamax(game, depth - 1, -beta, -alpha, ply + 1);
    game.undo();
    if (s > best) best = s;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
    if (timeUp()) break;
  }
  return best;
}

function searchBest(game, level) {
  const moves = orderMoves(game.moves({ verbose: true }));
  if (!moves.length) return null;

  // Уровень 1: почти случайный выбор (среди взятий чаще)
  if (level <= 1) {
    const caps = moves.filter(m => m.captured);
    const pool = caps.length && Math.random() < 0.5 ? caps : moves;
    const m = pool[Math.floor(Math.random() * pool.length)];
    return { from: m.from, to: m.to, promotion: m.promotion || 'q', score: 0, depth: 0 };
  }

  const maxDepth = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 }[level] || 2;
  const capMs = { 2: 400, 3: 900, 4: 2200, 5: 4000, 6: 8000 }[level] || 1200;
  deadline = Date.now() + capMs;

  let bestMove = moves[0], bestScore = -Infinity;
  for (let d = 1; d <= maxDepth; d++) {
    let localBest = null, localScore = -Infinity;
    for (const m of orderMoves(moves)) {
      game.move(m);
      const s = -negamax(game, d - 1, -Infinity, Infinity, 1);
      game.undo();
      if (s > localScore) { localScore = s; localBest = m; }
      if (timeUp()) break;
    }
    if (localBest) { bestMove = localBest; bestScore = localScore; }
    if (timeUp()) break;
    // мат найден — раньше выходим
    if (Math.abs(bestScore) > MATE - 100) break;
  }
  return {
    from: bestMove.from, to: bestMove.to,
    promotion: bestMove.promotion || 'q',
    score: bestScore, depth: maxDepth,
  };
}

self.onmessage = function (e) {
  const { id, fen, level } = e.data || {};
  try {
    const game = new Chess(fen);
    const result = searchBest(game, Number(level) || 3);
    self.postMessage({ id, ok: true, move: result, turn: game.turn() });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err) });
  }
};

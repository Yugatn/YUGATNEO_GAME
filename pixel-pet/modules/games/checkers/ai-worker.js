/* PIXEL PET · modules/games/checkers/ai-worker.js
 * ИИ в русские шашки (Web Worker). negamax + альфа-бета, оценка: материал+продвижение+подвижность.
 * Уровни: 1 случайный · 2 глубина 1 · 3 глубина 2 · 4 глубина 3 · 5 глубина 4 · 6 глубина 5.
 * Правила — checkers-rules.js (русские шашки).
 */
importScripts('./checkers-rules.js');
const R = self.CheckersRules;

const MAN = 100, KING = 340;
let deadline = 0;
function timeUp() { return deadline && Date.now() > deadline; }

function evaluate(board, color) {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const r = (i / 8) | 0, f = i % 8;
    let v = p.k ? KING : MAN;
    if (!p.k) v += p.c === 'w' ? r * 7 : (7 - r) * 7;      // продвижение
    if (!p.k && (f === 0 || f === 7)) v += 6;               // безопасность у края
    if (!p.k && (p.c === 'w' ? r === 0 : r === 7)) v += 12; // защита своего ряда
    s += p.c === color ? v : -v;
  }
  return s;
}

function negamax(board, color, depth, alpha, beta) {
  const moves = R.legalMoves(board, color);
  if (!moves.length) return -90000; // нет ходов = поражение
  if (depth <= 0 || timeUp()) return evaluate(board, color);
  const opp = color === 'w' ? 'b' : 'w';
  // взятия первыми
  moves.sort((a, b) => b.captures.length - a.captures.length);
  let best = -Infinity;
  for (const m of moves) {
    const nb = R.applyMove(board, m);
    const s = -negamax(nb, opp, depth - 1, -beta, -alpha);
    if (s > best) best = s;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
    if (timeUp()) break;
  }
  return best;
}

function searchBest(board, color, level) {
  const moves = R.legalMoves(board, color);
  if (!moves.length) return null;
  if (level <= 1) {
    const caps = moves.filter(m => m.captures.length);
    const pool = caps.length && Math.random() < 0.6 ? caps : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const maxDepth = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 }[level] || 2;
  const capMs = { 2: 400, 3: 900, 4: 2000, 5: 3500, 6: 6000 }[level] || 1200;
  deadline = Date.now() + capMs;

  const opp = color === 'w' ? 'b' : 'w';
  let bestMove = moves[0], bestScore = -Infinity;
  for (let d = 1; d <= maxDepth; d++) {
    let localBest = null, localScore = -Infinity;
    const ordered = moves.slice().sort((a, b) => b.captures.length - a.captures.length);
    for (const m of ordered) {
      const nb = R.applyMove(board, m);
      const s = -negamax(nb, opp, d - 1, -Infinity, Infinity);
      if (s > localScore) { localScore = s; localBest = m; }
      if (timeUp()) break;
    }
    if (localBest) { bestMove = localBest; bestScore = localScore; }
    if (timeUp()) break;
  }
  return { move: bestMove, score: bestScore };
}

self.onmessage = function (e) {
  const { id, board, color, level } = e.data || {};
  try {
    const result = searchBest(board, color, Number(level) || 3);
    self.postMessage({ id, ok: true, move: result && result.move, score: result && result.score });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err) });
  }
};

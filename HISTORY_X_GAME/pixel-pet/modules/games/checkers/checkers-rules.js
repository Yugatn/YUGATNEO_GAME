/* PIXEL PET · modules/games/checkers/checkers-rules.js
 * Правила РУССКИХ шашек (по Правилам вида спорта «шашки», Минспорт России):
 *  - доска 8×8, играются тёмные поля (a1 — тёмное);
 *  - простая ходит на 1 поле вперёд по диагонали, бьёт вперёд И назад;
 *  - дамка ходит и бьёт на любое расстояние по диагонали (в обе стороны);
 *  - взятие обязательно; при нескольких вариантах выбор за берущим (без «мажорити»);
 *  - серия взятий обязательна (продолжать бой, пока возможно);
 *  - взятые шашки снимаются после хода целиком; через одну шашку дважды нельзя (турецкий удар);
 *  - простая, достигшая последней горизонтали ВО ВРЕМЯ боя, немедленно становится дамкой
 *    и продолжает бой на правах дамки (п. 6.1.5.15);
 *  - нет ходов = поражение; ничья: троекратное повторение или 30 ходов без взятий и ходов простыми.
 * Общий модуль для UI и воркера (подключается и как window, и через importScripts).
 */
(function (root) {
  'use strict';

  const FILES = 'abcdefgh';
  /** тёмные поля: a1 — тёмное (файл+номер ряда нечётный ⇔ (f+r) чётный) */
  function isDark(f, r) { return (f + r) % 2 === 0; }
  function sqName(f, r) { return FILES[f] + (r + 1); }
  function sqFR(sq) { return [FILES.indexOf(sq[0]), Number(sq[1]) - 1]; }
  function inBoard(f, r) { return f >= 0 && f < 8 && r >= 0 && r < 8; }

  /** Стартовая расстановка: 12 шашек, белые — ряды 1–3. board[64]: null | {c:'w'|'b', k:bool} */
  function initialBoard() {
    const b = new Array(64).fill(null);
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        if (!isDark(f, r)) continue;
        const i = r * 8 + f;
        if (r < 3) b[i] = { c: 'w', k: false };
        if (r > 4) b[i] = { c: 'b', k: false };
      }
    }
    return b;
  }

  const DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  /** Ходы взятия одной шашки/дамки: возвращает список {path:[sq...], captures:[sq...], promoted} */
  function captureOptions(board, f, r, frozen) {
    const out = [];
    const piece = board[r * 8 + f];
    if (!piece) return out;
    const isKing = piece.k;
    const lastRow = piece.c === 'w' ? 7 : 0;
    // копия: движущаяся шашка покидает поле — можно вернуться на него в серии
    const b = board.slice();
    b[r * 8 + f] = null;

    (function dfs(cf, cr, king, captured, path) {
      let extended = false;
      for (const [df, dr] of DIRS) {
        if (king) {
          // дамка: летит по диагонали, первая непустая — шашка; за ней любые свободные поля
          let x = cf + df, y = cr + dr, victim = null;
          while (inBoard(x, y)) {
            const i = y * 8 + x;
            const cell = b[i];
            const isFrozen = captured.indexOf(i) >= 0;
            if (cell && !isFrozen) {
              if (cell.c === piece.c || victim) break; // своя или вторая шашка — путь закрыт
              victim = i;
            } else if (cell && isFrozen) {
              break; // через сбитую дважды нельзя
            } else if (victim !== null) {
              // пустое поле за сбитой — варианты посадки
              captured.push(victim);
              path.push(y * 8 + x);
              dfs(x, y, true, captured, path);
              path.pop();
              captured.pop();
              extended = true;
            }
            x += df; y += dr;
          }
        } else {
          // простая: перепрыгивает соседнюю шашку на следующее свободное поле
          const mx = cf + df, my = cr + dr, lx = cf + 2 * df, ly = cr + 2 * dr;
          if (!inBoard(lx, ly) || !inBoard(mx, my)) continue;
          const mi = my * 8 + mx, li = ly * 8 + lx;
          const mid = b[mi];
          if (!mid || mid.c === piece.c || captured.indexOf(mi) >= 0) continue;
          if (b[li] || captured.indexOf(li) >= 0) continue;
          captured.push(mi);
          path.push(li);
          dfs(lx, ly, ly === lastRow, captured, path); // п. 6.1.5.15: стала дамкой — дальше бьёт как дамка
          path.pop();
          captured.pop();
          extended = true;
        }
      }
      if (!extended && path.length) {
        out.push({ path: path.slice(), captures: captured.slice() });
      }
    })(f, r, isKing, [], []);

    // дедупликация + флаг превращения (побывала на последней горизонтали в бою)
    const seen = new Set();
    return out.filter(o => {
      const k = o.path.join(',') + '|' + o.captures.slice().sort((a, b) => a - b).join(',');
      if (seen.has(k)) return false;
      seen.add(k);
      o.promoted = o.path.some(sq => ((sq / 8) | 0) === lastRow) || isKing;
      return true;
    });
  }

  /** Тихие ходы одной шашки */
  function quietOptions(board, f, r) {
    const out = [];
    const piece = board[r * 8 + f];
    if (!piece) return out;
    if (piece.k) {
      for (const [df, dr] of DIRS) {
        let x = f + df, y = r + dr;
        while (inBoard(x, y) && !board[y * 8 + x]) {
          out.push({ path: [y * 8 + x], captures: [] });
          x += df; y += dr;
        }
      }
    } else {
      const dr = piece.c === 'w' ? 1 : -1;
      for (const df of [-1, 1]) {
        const x = f + df, y = r + dr;
        if (inBoard(x, y) && !board[y * 8 + x]) out.push({ path: [y * 8 + x], captures: [] });
      }
    }
    return out;
  }

  /** Все легальные ходы цвета: [{from:idx, path:[idx...], captures:[idx...]}] — взятия обязательны */
  function legalMoves(board, color) {
    const captures = [], quiets = [];
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || p.c !== color) continue;
      const f = i % 8, r = (i / 8) | 0;
      for (const o of captureOptions(board, f, r, [])) {
        captures.push(Object.assign({ from: i }, o));
      }
    }
    if (captures.length) return captures;
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || p.c !== color) continue;
      const f = i % 8, r = (i / 8) | 0;
      for (const o of quietOptions(board, f, r)) {
        quiets.push(Object.assign({ from: i }, o));
      }
    }
    return quiets;
  }

  /** Применить ход: возвращает НОВУЮ доску */
  function applyMove(board, move) {
    const nb = board.slice();
    const piece = Object.assign({}, nb[move.from]);
    nb[move.from] = null;
    for (const c of move.captures) nb[c] = null;
    const last = move.path[move.path.length - 1];
    nb[last] = piece;
    // превращение: финальная горизонталь ИЛИ побывал на ней в бою (п. 6.1.5.15)
    const lastRow = piece.c === 'w' ? 7 : 0;
    const promoted = move.promoted || ((last / 8) | 0) === lastRow ||
      move.path.some(sq => ((sq / 8) | 0) === lastRow);
    if (!piece.k && promoted) piece.k = true;
    return nb;
  }

  /** key позиции + чей ход (для троекратного повторения) */
  function positionKey(board, color) {
    let s = color;
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      s += p ? (p.c + (p.k ? 'K' : 'm')) : '.';
    }
    return s;
  }

  root.CheckersRules = {
    FILES, isDark, sqName, sqFR,
    initialBoard, legalMoves, captureOptions, quietOptions,
    applyMove, positionKey,
  };
})(typeof self !== 'undefined' ? self : window);

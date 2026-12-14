/* checkers-engine.js — русские шашки (8×8). Бить обязательно (в т.ч. назад), дамка ходит и бьёт «летая»,
 * простая, дошедшая до последней горизонтали во время боя, становится дамкой и продолжает бить.
 * Клетки 0..63 (0 = a8). Тёмные клетки: (ряд + колонка) нечётно. 'w'/'b' — шашки, 'W'/'B' — дамки. */
(function (root) {
  'use strict';
  var DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  function initial() {
    var b = []; for (var i = 0; i < 64; i++) { var r = i >> 3, c = i & 7, v = null; if (((r + c) & 1) === 1) { if (r < 3) v = 'b'; else if (r > 4) v = 'w'; } b.push(v); }
    return { b: b, turn: 'w', quiet: 0 };
  }
  function isOpp(p, col) { return p && p.toLowerCase() !== col; }
  function inb(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

  function canCap(board, sq, col, king, taken) {
    var r = sq >> 3, c = sq & 7;
    for (var d = 0; d < 4; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1];
      if (!king) { var r2 = r + 2 * dr, c2 = c + 2 * dc; if (inb(r2, c2)) { var mid = (r + dr) * 8 + c + dc; if (isOpp(board[mid], col) && taken.indexOf(mid) < 0 && !board[r2 * 8 + c2]) return true; } }
      else { var rr = r + dr, cc = c + dc; while (inb(rr, cc) && !board[rr * 8 + cc]) { rr += dr; cc += dc; }
        if (inb(rr, cc) && isOpp(board[rr * 8 + cc], col) && taken.indexOf(rr * 8 + cc) < 0 && inb(rr + dr, cc + dc) && !board[(rr + dr) * 8 + cc + dc]) return true; }
    }
    return false;
  }
  function captures(b, sq0, col) {
    var board = b.slice(), out = []; var king0 = b[sq0] === col.toUpperCase(); board[sq0] = null; var last = col === 'w' ? 0 : 7;
    function dfs(sq, king, taken, path) {
      var found = false, r = sq >> 3, c = sq & 7;
      for (var d = 0; d < 4; d++) {
        var dr = DIRS[d][0], dc = DIRS[d][1];
        if (!king) {
          var r2 = r + 2 * dr, c2 = c + 2 * dc; if (!inb(r2, c2)) continue; var mid = (r + dr) * 8 + c + dc, land = r2 * 8 + c2;
          if (isOpp(board[mid], col) && taken.indexOf(mid) < 0 && !board[land]) { found = true; dfs(land, r2 === last, taken.concat(mid), path.concat(land)); }
        } else {
          var rr = r + dr, cc = c + dc; while (inb(rr, cc) && !board[rr * 8 + cc]) { rr += dr; cc += dc; }
          if (!inb(rr, cc)) continue; var m = rr * 8 + cc; if (!isOpp(board[m], col) || taken.indexOf(m) >= 0) continue;
          var lands = [], lr = rr + dr, lc = cc + dc; while (inb(lr, lc) && !board[lr * 8 + lc]) { lands.push(lr * 8 + lc); lr += dr; lc += dc; }
          if (!lands.length) continue; found = true; var nt = taken.concat(m);
          var more = lands.filter(function (l) { return canCap(board, l, col, true, nt); }); if (more.length) lands = more;
          lands.forEach(function (l) { dfs(l, true, nt, path.concat(l)); });
        }
      }
      if (!found && taken.length) out.push({ from: sq0, path: path, caps: taken, cap: true });
    }
    dfs(sq0, king0, [], [sq0]);
    return out;
  }
  function simple(b, sq, col) {
    var out = [], r = sq >> 3, c = sq & 7, king = b[sq] === col.toUpperCase(), fwd = col === 'w' ? -1 : 1;
    for (var d = 0; d < 4; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1];
      if (!king) { if (dr !== fwd) continue; var rr = r + dr, cc = c + dc; if (inb(rr, cc) && !b[rr * 8 + cc]) out.push({ from: sq, path: [sq, rr * 8 + cc], caps: [] }); }
      else { var r1 = r + dr, c1 = c + dc; while (inb(r1, c1) && !b[r1 * 8 + c1]) { out.push({ from: sq, path: [sq, r1 * 8 + c1], caps: [] }); r1 += dr; c1 += dc; } }
    }
    return out;
  }
  function moves(s) {
    var col = s.turn, caps = [], sims = [];
    for (var i = 0; i < 64; i++) { var p = s.b[i]; if (!p || p.toLowerCase() !== col) continue; caps = caps.concat(captures(s.b, i, col)); }
    if (caps.length) return caps;
    for (i = 0; i < 64; i++) { p = s.b[i]; if (!p || p.toLowerCase() !== col) continue; sims = sims.concat(simple(s.b, i, col)); }
    return sims;
  }
  function apply(s, m) {
    var b = s.b.slice(), col = s.turn, p = b[m.from], end = m.path[m.path.length - 1], last = col === 'w' ? 0 : 7, king = p === p.toUpperCase();
    b[m.from] = null; m.caps.forEach(function (x) { b[x] = null; });
    if (!king && m.path.some(function (q) { return (q >> 3) === last; })) king = true;
    b[end] = king ? col.toUpperCase() : col;
    return { b: b, turn: col === 'w' ? 'b' : 'w', quiet: (m.cap || !(p === p.toUpperCase())) ? 0 : s.quiet + 1 };
  }
  function status(s, ms) { ms = ms || moves(s); if (!ms.length) return s.turn === 'w' ? 'black' : 'white'; if (s.quiet >= 30) return 'draw'; return 'play'; }
  function evaluate(s) {
    var sc = 0;
    for (var i = 0; i < 64; i++) { var p = s.b[i]; if (!p) continue; var w = p.toLowerCase() === 'w', king = p === p.toUpperCase(), r = i >> 3, c = i & 7, v;
      if (king) v = 320 + (3.5 - Math.abs(3.5 - c)) * 2; else { var adv = w ? 7 - r : r; v = 100 + adv * 6 + ((c === 0 || c === 7) ? 3 : 0) + ((w ? r === 7 : r === 0) ? 8 : 0); }
      sc += w ? v : -v; }
    return s.turn === 'w' ? sc : -sc;
  }
  function search(s, depth, alpha, beta, ply) {
    var ms = moves(s); if (!ms.length) return -100000 + ply; if (s.quiet >= 30) return 0; if (depth <= 0) return evaluate(s);
    var best = -Infinity; for (var i = 0; i < ms.length; i++) { var sc = -search(apply(s, ms[i]), depth - 1, -beta, -alpha, ply + 1); if (sc > best) best = sc; if (best > alpha) alpha = best; if (alpha >= beta) break; } return best;
  }
  function bestMove(s, level) {
    var ms = moves(s); if (!ms.length) return null; if (ms.length === 1) return ms[0]; level = level || 2;
    var depth = level === 1 ? 2 : level === 2 ? 5 : 8, scored = [];
    for (var i = 0; i < ms.length; i++) scored.push({ m: ms[i], sc: -search(apply(s, ms[i]), depth - 1, -Infinity, Infinity, 1) });
    scored.sort(function (a, b) { return b.sc - a.sc; });
    if (level === 1 && Math.random() < .3) { var top = scored.slice(0, Math.min(3, scored.length)); return top[Math.floor(Math.random() * top.length)].m; }
    var bs = scored[0].sc, ties = scored.filter(function (x) { return x.sc >= bs - 1; }); return ties[Math.floor(Math.random() * ties.length)].m;
  }
  function name(i) { return 'abcdefgh'[i & 7] + (8 - (i >> 3)); }
  function notation(m) { return m.path.map(name).join(m.cap ? ':' : '-'); }
  var API = { initial: initial, moves: moves, apply: apply, status: status, bestMove: bestMove, evaluate: evaluate, notation: notation };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Checkers = API;
})(typeof window !== 'undefined' ? window : this);

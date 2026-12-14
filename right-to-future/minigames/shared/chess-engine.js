/* chess-engine.js — правила шахмат и небольшой ИИ (альфа-бета). Чистая логика, без интерфейса.
 * Клетки: индекс 0..63 (0 = a8, 7 = h8, 56 = a1, 63 = h1). Фигуры: PNBRQK — белые, pnbrqk — чёрные. */
(function (root) {
  'use strict';
  var N8 = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var K8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var DG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], OR = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

  function initial() {
    var rows = ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'], b = [];
    rows.forEach(function (r) { r.split('').forEach(function (ch) { b.push(ch === '.' ? null : ch); }); });
    return { b: b, turn: 'w', cast: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1, half: 0, full: 1 };
  }
  function fromFen(fen) {
    var p = fen.split(' '), b = [];
    p[0].split('/').forEach(function (r) { r.split('').forEach(function (ch) { if (/\d/.test(ch)) for (var i = 0; i < +ch; i++) b.push(null); else b.push(ch); }); });
    var ep = p[3] && p[3] !== '-' ? (8 - +p[3][1]) * 8 + (p[3].charCodeAt(0) - 97) : -1;
    return { b: b, turn: p[1] || 'w', cast: { K: /K/.test(p[2]) ? 1 : 0, Q: /Q/.test(p[2]) ? 1 : 0, k: /k/.test(p[2]) ? 1 : 0, q: /q/.test(p[2]) ? 1 : 0 }, ep: ep, half: +p[4] || 0, full: +p[5] || 1 };
  }
  function color(p) { return p === p.toUpperCase() ? 'w' : 'b'; }
  function sqName(s) { return 'abcdefgh'[s & 7] + (8 - (s >> 3)); }

  function attacked(b, sq, by) {
    var r = sq >> 3, c = sq & 7, i, d, rr, cc, p;
    var pr = by === 'w' ? r + 1 : r - 1, pawn = by === 'w' ? 'P' : 'p';
    if (pr >= 0 && pr < 8) { if (c > 0 && b[pr * 8 + c - 1] === pawn) return true; if (c < 7 && b[pr * 8 + c + 1] === pawn) return true; }
    var kn = by === 'w' ? 'N' : 'n', ki = by === 'w' ? 'K' : 'k', ro = by === 'w' ? 'R' : 'r', bi = by === 'w' ? 'B' : 'b', qu = by === 'w' ? 'Q' : 'q';
    for (i = 0; i < 8; i++) { rr = r + N8[i][0]; cc = c + N8[i][1]; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === kn) return true; }
    for (i = 0; i < 8; i++) { rr = r + K8[i][0]; cc = c + K8[i][1]; if (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === ki) return true; }
    for (i = 0; i < 4; i++) { d = OR[i]; rr = r + d[0]; cc = c + d[1]; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { p = b[rr * 8 + cc]; if (p) { if (p === ro || p === qu) return true; break; } rr += d[0]; cc += d[1]; } }
    for (i = 0; i < 4; i++) { d = DG[i]; rr = r + d[0]; cc = c + d[1]; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { p = b[rr * 8 + cc]; if (p) { if (p === bi || p === qu) return true; break; } rr += d[0]; cc += d[1]; } }
    return false;
  }
  function kingSq(b, col) { var k = col === 'w' ? 'K' : 'k'; for (var i = 0; i < 64; i++) if (b[i] === k) return i; return -1; }
  function inCheck(s, col) { col = col || s.turn; var k = kingSq(s.b, col); return k >= 0 && attacked(s.b, k, col === 'w' ? 'b' : 'w'); }

  function pseudo(s) {
    var b = s.b, me = s.turn, op = me === 'w' ? 'b' : 'w', out = [], sq, p, r, c, i, d, rr, cc, t, q;
    for (sq = 0; sq < 64; sq++) {
      p = b[sq]; if (!p || color(p) !== me) continue; r = sq >> 3; c = sq & 7; var lp = p.toLowerCase();
      if (lp === 'p') {
        var dir = me === 'w' ? -1 : 1, start = me === 'w' ? 6 : 1, last = me === 'w' ? 0 : 7;
        rr = r + dir; if (rr >= 0 && rr < 8 && !b[rr * 8 + c]) {
          t = rr * 8 + c;
          if (rr === last) ['q', 'r', 'b', 'n'].forEach(function (x) { out.push({ f: sq, t: t, p: x }); }); else out.push({ f: sq, t: t });
          if (r === start && !b[(r + 2 * dir) * 8 + c]) out.push({ f: sq, t: (r + 2 * dir) * 8 + c, e: 'dbl' });
        }
        for (var dc = -1; dc <= 1; dc += 2) {
          cc = c + dc; if (cc < 0 || cc > 7 || rr < 0 || rr > 7) continue; t = rr * 8 + cc; q = b[t];
          if (q && color(q) === op) { if (rr === last) ['q', 'r', 'b', 'n'].forEach(function (x) { out.push({ f: sq, t: t, p: x }); }); else out.push({ f: sq, t: t }); }
          else if (!q && t === s.ep) out.push({ f: sq, t: t, e: 'ep' });
        }
      } else if (lp === 'n' || lp === 'k') {
        var arr = lp === 'n' ? N8 : K8;
        for (i = 0; i < 8; i++) { rr = r + arr[i][0]; cc = c + arr[i][1]; if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue; t = rr * 8 + cc; q = b[t]; if (!q || color(q) === op) out.push({ f: sq, t: t }); }
        if (lp === 'k') {
          var home = me === 'w' ? 60 : 4;
          if (sq === home && !attacked(b, sq, op)) {
            var ks = me === 'w' ? s.cast.K : s.cast.k, qs = me === 'w' ? s.cast.Q : s.cast.q, rk = me === 'w' ? 'R' : 'r';
            if (ks && b[home + 3] === rk && !b[home + 1] && !b[home + 2] && !attacked(b, home + 1, op) && !attacked(b, home + 2, op)) out.push({ f: sq, t: home + 2, e: 'ck' });
            if (qs && b[home - 4] === rk && !b[home - 1] && !b[home - 2] && !b[home - 3] && !attacked(b, home - 1, op) && !attacked(b, home - 2, op)) out.push({ f: sq, t: home - 2, e: 'cq' });
          }
        }
      } else {
        var dirs = lp === 'b' ? DG : lp === 'r' ? OR : DG.concat(OR);
        for (i = 0; i < dirs.length; i++) { d = dirs[i]; rr = r + d[0]; cc = c + d[1]; while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) { t = rr * 8 + cc; q = b[t]; if (!q) out.push({ f: sq, t: t }); else { if (color(q) === op) out.push({ f: sq, t: t }); break; } rr += d[0]; cc += d[1]; } }
      }
    }
    return out;
  }
  function make(s, m) {
    var b = s.b.slice(), p = b[m.f], me = s.turn, cap = b[m.t], cast = { K: s.cast.K, Q: s.cast.Q, k: s.cast.k, q: s.cast.q }, ep = -1;
    b[m.t] = m.p ? (me === 'w' ? m.p.toUpperCase() : m.p) : p; b[m.f] = null;
    if (m.e === 'ep') b[me === 'w' ? m.t + 8 : m.t - 8] = null;
    if (m.e === 'ck') { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = null; }
    if (m.e === 'cq') { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = null; }
    if (m.e === 'dbl') ep = (m.f + m.t) / 2;
    if (p === 'K') { cast.K = cast.Q = 0; } if (p === 'k') { cast.k = cast.q = 0; }
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(function (x) { if (m.f === x[0] || m.t === x[0]) cast[x[1]] = 0; });
    return { b: b, turn: me === 'w' ? 'b' : 'w', cast: cast, ep: ep, half: (p.toLowerCase() === 'p' || cap) ? 0 : s.half + 1, full: s.full + (me === 'b' ? 1 : 0) };
  }
  function legal(s) {
    var me = s.turn; return pseudo(s).filter(function (m) { var n = make(s, m); var k = kingSq(n.b, me); return !attacked(n.b, k, me === 'w' ? 'b' : 'w'); });
  }
  function insufficient(b) {
    var pcs = []; for (var i = 0; i < 64; i++) if (b[i] && b[i].toLowerCase() !== 'k') pcs.push(b[i].toLowerCase());
    if (!pcs.length) return true; if (pcs.length === 1 && (pcs[0] === 'n' || pcs[0] === 'b')) return true; return false;
  }
  function status(s, moves) {
    moves = moves || legal(s);
    if (!moves.length) return inCheck(s) ? 'mate' : 'stalemate';
    if (s.half >= 100) return 'fifty'; if (insufficient(s.b)) return 'insufficient'; return 'play';
  }

  /* ---- оценка и поиск ---- */
  var CEN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 0, 0, 5, 10, 10, 10, 10, 5, 0, 0, 5, 10, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 10, 5, 0, 0, 5, 10, 10, 10, 10, 5, 0, 0, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  function evaluate(s) {
    var score = 0, b = s.b;
    for (var i = 0; i < 64; i++) {
      var p = b[i]; if (!p) continue; var lp = p.toLowerCase(), w = p === p.toUpperCase(), v = VAL[lp], r = i >> 3, bonus = 0;
      if (lp === 'p') bonus = (w ? (6 - r) : (r - 1)) * 6 + CEN[i] / 2; else if (lp === 'n' || lp === 'b') bonus = CEN[i] * 1.2; else if (lp === 'q') bonus = CEN[i] / 2;
      else if (lp === 'k') { var back = w ? r === 7 : r === 0; bonus = back ? 12 : -10; }
      score += (w ? 1 : -1) * (v + bonus);
    }
    return s.turn === 'w' ? score : -score;
  }
  function order(s, ms) {
    return ms.map(function (m) { var cap = s.b[m.t], sc = 0; if (cap) sc += 10 * VAL[cap.toLowerCase()] - VAL[s.b[m.f].toLowerCase()] / 10 + 1000; if (m.p) sc += 800; if (m.e === 'ep') sc += 900; return { m: m, sc: sc }; })
      .sort(function (a, b) { return b.sc - a.sc; }).map(function (x) { return x.m; });
  }
  var nodes = 0, deadline = 0;
  function quiesce(s, alpha, beta, qd) {
    var stand = evaluate(s); if (qd <= 0) return stand; if (stand >= beta) return stand; if (stand > alpha) alpha = stand;
    var caps = legal(s).filter(function (m) { return s.b[m.t] || m.e === 'ep' || m.p; });
    caps = order(s, caps);
    for (var i = 0; i < caps.length; i++) { var sc = -quiesce(make(s, caps[i]), -beta, -alpha, qd - 1); if (sc >= beta) return sc; if (sc > alpha) alpha = sc; }
    return alpha;
  }
  function search(s, depth, alpha, beta, ply) {
    nodes++;
    var ms = legal(s);
    if (!ms.length) return inCheck(s) ? -100000 + ply : 0;
    if (s.half >= 100) return 0;
    if (depth <= 0) return quiesce(s, alpha, beta, 3);
    ms = order(s, ms); var best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var sc = -search(make(s, ms[i]), depth - 1, -beta, -alpha, ply + 1);
      if (sc > best) best = sc; if (best > alpha) alpha = best; if (alpha >= beta) break;
    }
    return best;
  }
  /** Лучший ход. level: 1 — лёгкий (мелкие ошибки), 2 — средний, 3 — сложный. */
  function bestMove(s, level) {
    var ms = legal(s); if (!ms.length) return null; level = level || 2;
    var depth = level === 1 ? 1 : level === 2 ? 3 : 4; nodes = 0;
    ms = order(s, ms); var scored = [];
    var alpha = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var sc = -search(make(s, ms[i]), depth - 1, -Infinity, -(level === 1 ? -Infinity : alpha), 1);
      scored.push({ m: ms[i], sc: sc }); if (level !== 1 && sc > alpha) alpha = sc;
    }
    if (level === 1) { scored.sort(function (a, b) { return b.sc - a.sc; }); var top = scored.slice(0, Math.min(3, scored.length)); return (Math.random() < .35 ? top[Math.floor(Math.random() * top.length)] : top[0]).m; }
    scored.sort(function (a, b) { return b.sc - a.sc; });
    var bestScore = scored[0].sc, ties = scored.filter(function (x) { return x.sc >= bestScore - 2; }); return ties[Math.floor(Math.random() * ties.length)].m;
  }
  function perft(s, d) { if (d === 0) return 1; var ms = legal(s), n = 0; if (d === 1) return ms.length; for (var i = 0; i < ms.length; i++) n += perft(make(s, ms[i]), d - 1); return n; }
  function san(s, m) {
    var p = s.b[m.f], lp = p.toLowerCase(), cap = s.b[m.t] || m.e === 'ep', txt;
    if (m.e === 'ck') txt = 'O-O'; else if (m.e === 'cq') txt = 'O-O-O';
    else { txt = (lp === 'p' ? (cap ? 'abcdefgh'[m.f & 7] : '') : p.toUpperCase()) + (cap ? 'x' : '') + sqName(m.t) + (m.p ? '=' + m.p.toUpperCase() : ''); }
    var n = make(s, m), st = status(n); return txt + (st === 'mate' ? '#' : inCheck(n) ? '+' : '');
  }
  var API = { initial: initial, fromFen: fromFen, legal: legal, make: make, status: status, inCheck: inCheck, bestMove: bestMove, evaluate: evaluate, perft: perft, color: color, sqName: sqName, san: san, kingSq: kingSq };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Chess = API;
})(typeof window !== 'undefined' ? window : this);

/* sudoku-engine.js — генерация судоку с единственным решением и подсчёт решений. Сетка — массив из 81 числа (0 = пусто). */
(function (root) {
  'use strict';
  var BOX = []; for (var i = 0; i < 81; i++) BOX.push(Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3));
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function masks(g) { var R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0); for (var i = 0; i < 81; i++) if (g[i]) { var bit = 1 << g[i]; R[(i / 9) | 0] |= bit; C[i % 9] |= bit; B[BOX[i]] |= bit; } return { R: R, C: C, B: B }; }
  /** Считает решения (до limit). */
  function count(g, limit) {
    g = g.slice(); var m = masks(g), n = 0;
    function rec() {
      var best = -1, bestMask = 0, bestCnt = 10;
      for (var i = 0; i < 81; i++) if (!g[i]) { var used = m.R[(i / 9) | 0] | m.C[i % 9] | m.B[BOX[i]], free = ~used & 0x3fe, c = 0, x = free; while (x) { c++; x &= x - 1; } if (c < bestCnt) { bestCnt = c; best = i; bestMask = free; if (c <= 1) break; } }
      if (best < 0) { n++; return n >= limit; }
      if (bestCnt === 0) return false;
      for (var d = 1; d <= 9; d++) if (bestMask & (1 << d)) { var bit = 1 << d, r = (best / 9) | 0, c2 = best % 9, b = BOX[best]; g[best] = d; m.R[r] |= bit; m.C[c2] |= bit; m.B[b] |= bit; var stop = rec(); g[best] = 0; m.R[r] &= ~bit; m.C[c2] &= ~bit; m.B[b] &= ~bit; if (stop) return true; }
      return false;
    }
    rec(); return n;
  }
  function solved() {
    var g = Array(81).fill(0), m = masks(g);
    function rec(i) {
      if (i === 81) return true; var r = (i / 9) | 0, c = i % 9, b = BOX[i], used = m.R[r] | m.C[c] | m.B[b];
      var ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (var k = 0; k < 9; k++) { var d = ds[k], bit = 1 << d; if (used & bit) continue; g[i] = d; m.R[r] |= bit; m.C[c] |= bit; m.B[b] |= bit; if (rec(i + 1)) return true; g[i] = 0; m.R[r] &= ~bit; m.C[c] &= ~bit; m.B[b] &= ~bit; }
      return false;
    }
    rec(0); return g;
  }
  function generate(clues) {
    var sol = solved(), p = sol.slice(), order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; })), left = 81;
    for (var k = 0; k < 81 && left > clues; k++) { var i = order[k], v = p[i]; p[i] = 0; if (count(p, 2) !== 1) p[i] = v; else left--; }
    return { puzzle: p, solution: sol, clues: left };
  }
  function conflicts(g) {
    var bad = {}; function scan(idx) { var seen = {}; idx.forEach(function (i) { if (!g[i]) return; if (seen[g[i]] != null) { bad[i] = 1; bad[seen[g[i]]] = 1; } else seen[g[i]] = i; }); }
    for (var r = 0; r < 9; r++) { scan(Array.from({ length: 9 }, function (_, c) { return r * 9 + c; })); }
    for (var c = 0; c < 9; c++) { scan(Array.from({ length: 9 }, function (_, r2) { return r2 * 9 + c; })); }
    for (var b = 0; b < 9; b++) { scan(Array.from({ length: 81 }, function (_, i) { return i; }).filter(function (i) { return BOX[i] === b; })); }
    return bad;
  }
  var API = { generate: generate, count: count, conflicts: conflicts, BOX: BOX };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Sudoku = API;
})(typeof window !== 'undefined' ? window : this);

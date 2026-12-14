/* =========================================================
   МИНИ-ИГРА: пиксельный ТЕТРИС
   Самодостаточный модуль: window.TetrisGame.open({ onEnd })
   ========================================================= */
(function () {
  const COLS = 10, ROWS = 18;

  const SHAPES = {
    I: { color: '#6bc7ff', m: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
    O: { color: '#ffd166', m: [[1,1],[1,1]] },
    T: { color: '#c9a0ff', m: [[0,1,0],[1,1,1],[0,0,0]] },
    S: { color: '#7ce38b', m: [[0,1,1],[1,1,0],[0,0,0]] },
    Z: { color: '#ff6b6b', m: [[1,1,0],[0,1,1],[0,0,0]] },
    J: { color: '#6b8cff', m: [[1,0,0],[1,1,1],[0,0,0]] },
    L: { color: '#ffb347', m: [[0,0,1],[1,1,1],[0,0,0]] },
  };
  const KEYS = Object.keys(SHAPES);

  let canvas, ctx, nextCanvas, nextCtx;
  let cell = 18, dpr = 1;
  let grid, cur, nextKey, score, lines, level, dropAcc, dropEvery;
  let running = false, over = false;
  let rafId = 0, lastTs = 0;
  let onEndCb = null;
  let keyHandler = null, pointerStart = null;
  let onScoreCb = null;

  const el = id => document.getElementById(id);

  function newGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function randomKey() {
    return KEYS[Math.floor(Math.random() * KEYS.length)];
  }

  function spawn() {
    const key = nextKey || randomKey();
    nextKey = randomKey();
    const shape = SHAPES[key];
    const m = shape.m.map(r => r.slice());
    cur = { key, m, color: shape.color, x: Math.floor((COLS - m[0].length) / 2), y: key === 'I' ? -1 : 0 };
    if (collides(cur.m, cur.x, cur.y)) { gameOver(); }
    drawNext();
  }

  function collides(m, ox, oy) {
    for (let y = 0; y < m.length; y++) {
      for (let x = 0; x < m[y].length; x++) {
        if (!m[y][x]) continue;
        const gx = ox + x, gy = oy + y;
        if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
        if (gy >= 0 && grid[gy][gx]) return true;
      }
    }
    return false;
  }

  function rotate(m) {
    const n = m.length;
    const out = Array.from({ length: n }, () => Array(n).fill(0));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[x][n - 1 - y] = m[y][x];
    return out;
  }

  function merge() {
    cur.m.forEach((row, y) => row.forEach((v, x) => {
      if (v && cur.y + y >= 0) grid[cur.y + y][cur.x + x] = cur.color;
    }));
  }

  function clearLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (grid[y].every(c => c)) {
        grid.splice(y, 1);
        grid.unshift(Array(COLS).fill(null));
        cleared++;
        y++;
      }
    }
    if (!cleared) return;
    const table = [0, 100, 300, 500, 800];
    score += table[Math.min(cleared, 4)] * level;
    lines += cleared;
    const newLevel = 1 + Math.floor(lines / 8);
    if (newLevel > level) {
      level = newLevel;
      beepLocal(880, .08);
      setTimeout(() => beepLocal(1180, .08), 90);
    }
    dropEvery = Math.max(130, 720 - (level - 1) * 70);
    beepLocal(cleared >= 4 ? 1046 : 720, .06);
    updateHud();
  }

  function beepLocal(freq, dur) {
    try {
      if (!window.__tamaBeep) return;
      window.__tamaBeep(freq, dur);
    } catch (e) {}
  }

  function lockPiece() {
    merge();
    clearLines();
    spawn();
    updateHud();
  }

  function move(dx) {
    if (!running || over) return;
    if (!collides(cur.m, cur.x + dx, cur.y)) { cur.x += dx; beepLocal(420, .02); draw(); }
  }

  function softDrop() {
    if (!running || over) return;
    if (!collides(cur.m, cur.x, cur.y + 1)) { cur.y++; score += 1; updateHud(); draw(); }
    else lockPiece();
  }

  function hardDrop() {
    if (!running || over) return;
    let n = 0;
    while (!collides(cur.m, cur.x, cur.y + 1)) { cur.y++; n++; }
    score += n * 2;
    beepLocal(300, .06);
    lockPiece();
    draw();
  }

  function turn() {
    if (!running || over) return;
    const r = rotate(cur.m);
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks) {
      if (!collides(r, cur.x + k, cur.y)) {
        cur.m = r; cur.x += k;
        beepLocal(560, .03);
        draw();
        return;
      }
    }
  }

  function drawCell(c, x, y, size, color) {
    c.fillStyle = color;
    c.fillRect(x, y, size, size);
    const b = Math.max(1, Math.round(size * 0.18));
    c.fillStyle = 'rgba(255,255,255,.32)';
    c.fillRect(x, y, size, b);
    c.fillRect(x, y, b, size);
    c.fillStyle = 'rgba(0,0,0,.26)';
    c.fillRect(x, y + size - b, size, b);
    c.fillRect(x + size - b, y, b, size);
  }

  function draw() {
    if (!ctx) return;
    const W = COLS * cell, H = ROWS * cell;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b0a1e';
    ctx.fillRect(0, 0, W, H);

    // сетка
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * cell + .5, 0); ctx.lineTo(x * cell + .5, H); ctx.stroke();
    }
    for (let y = 1; y < ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * cell + .5); ctx.lineTo(W, y * cell + .5); ctx.stroke();
    }

    // стек
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (grid[y][x]) drawCell(ctx, x * cell, y * cell, cell, grid[y][x]);
      }
    }

    if (cur) {
      // тень падения
      let gy = cur.y;
      while (!collides(cur.m, cur.x, gy + 1)) gy++;
      ctx.globalAlpha = .22;
      cur.m.forEach((row, y) => row.forEach((v, x) => {
        if (v && gy + y >= 0) {
          ctx.fillStyle = cur.color;
          ctx.fillRect((cur.x + x) * cell, (gy + y) * cell, cell, cell);
        }
      }));
      ctx.globalAlpha = 1;
      // фигура
      cur.m.forEach((row, y) => row.forEach((v, x) => {
        if (v && cur.y + y >= 0) drawCell(ctx, (cur.x + x) * cell, (cur.y + y) * cell, cell, cur.color);
      }));
    }
  }

  function drawNext() {
    if (!nextCtx) return;
    const size = 12;
    nextCtx.clearRect(0, 0, 60, 60);
    const s = SHAPES[nextKey];
    const m = s.m;
    const w = m[0].length, h = m.length;
    const ox = Math.floor((60 - w * size) / 2);
    const oy = Math.floor((60 - h * size) / 2);
    m.forEach((row, y) => row.forEach((v, x) => {
      if (v) drawCell(nextCtx, ox + x * size, oy + y * size, size, s.color);
    }));
  }

  function updateHud() {
    if (el('tgScore')) el('tgScore').textContent = score;
    if (el('tgLines')) el('tgLines').textContent = lines;
    if (el('tgLevel')) el('tgLevel').textContent = level;
    if (onScoreCb) onScoreCb({ score, lines, level });
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = ts - lastTs;
    lastTs = ts;
    if (!over) {
      dropAcc += dt;
      if (dropAcc >= dropEvery) {
        dropAcc = 0;
        if (!collides(cur.m, cur.x, cur.y + 1)) cur.y++;
        else lockPiece();
      }
      draw();
    }
    rafId = requestAnimationFrame(loop);
  }

  function fit() {
    if (!canvas) return;
    const field = canvas.parentElement;
    const availW = Math.max(140, field.clientWidth || 260);
    const availH = Math.max(200, Math.min(window.innerHeight * 0.55, 520));
    cell = Math.floor(Math.min(availW / COLS, availH / ROWS));
    const W = COLS * cell, H = ROWS * cell;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (nextCanvas) {
      nextCanvas.width = 60 * dpr;
      nextCanvas.height = 60 * dpr;
      nextCanvas.style.width = '60px';
      nextCanvas.style.height = '60px';
      nextCtx = nextCanvas.getContext('2d');
      nextCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      nextCtx.imageSmoothingEnabled = false;
    }
    draw();
    drawNext();
  }

  function start() {
    grid = newGrid();
    score = 0; lines = 0; level = 1;
    dropAcc = 0; dropEvery = 720;
    over = false; running = true; lastTs = 0;
    nextKey = randomKey();
    if (el('tgOver')) el('tgOver').classList.remove('on');
    updateHud();
    fit();
    spawn();
    draw();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function gameOver() {
    if (over) return;
    over = true;
    beepLocal(220, .18);
    if (el('tgOver')) {
      el('tgOver').classList.add('on');
      el('tgOver').innerHTML = `Игра окончена<br><span>${score} очков · ${lines} линий</span>`;
    }
  }

  function result() {
    return { score: score || 0, lines: lines || 0, level: level || 1 };
  }

  function bindKeys() {
    keyHandler = function (e) {
      if (!running) return;
      const k = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(k)) e.preventDefault();
      if (k === 'ArrowLeft') move(-1);
      else if (k === 'ArrowRight') move(1);
      else if (k === 'ArrowDown') softDrop();
      else if (k === 'ArrowUp') turn();
      else if (k === ' ') hardDrop();
    };
    window.addEventListener('keydown', keyHandler);
  }

  function bindPointer() {
    const field = canvas && canvas.parentElement;
    if (!field) return;
    field.addEventListener('pointerdown', e => {
      pointerStart = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    field.addEventListener('pointerup', e => {
      if (!pointerStart) return;
      const dx = e.clientX - pointerStart.x;
      const dy = e.clientY - pointerStart.y;
      const dt = Date.now() - pointerStart.t;
      pointerStart = null;
      if (Date.now() - (field._lastTap || 0) < 260) { turn(); field._lastTap = 0; return; }
      field._lastTap = Date.now();
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) { if (dt < 400) turn(); return; }
      if (Math.abs(dx) > Math.abs(dy)) {
        move(dx > 0 ? 1 : -1);
        if (Math.abs(dx) > 90) { move(dx > 0 ? 1 : -1); }
      } else if (dy > 40) {
        if (dy > 140) hardDrop(); else softDrop();
      } else if (dy < -40) turn();
    });
  }

  function bindPad() {
    document.querySelectorAll('[data-g]').forEach(b => {
      const act = () => {
        if (over) return;
        const g = b.dataset.g;
        if (g === 'left') move(-1);
        if (g === 'right') move(1);
        if (g === 'down') softDrop();
        if (g === 'rot') turn();
        if (g === 'drop') hardDrop();
      };
      b.onclick = act;
      b.addEventListener('touchstart', e => { e.preventDefault(); act(); }, { passive: false });
    });
  }

  const api = {
    open(opts) {
      opts = opts || {};
      onEndCb = opts.onEnd || null;
      onScoreCb = opts.onScore || null;
      canvas = el('tgCanvas');
      nextCanvas = el('tgNext');
      if (!canvas) return;
      bindKeys();
      bindPointer();
      bindPad();
      const restart = el('tgRestart');
      if (restart) restart.onclick = () => start();
      window.addEventListener('resize', fit);
      requestAnimationFrame(() => { start(); });
    },
    restart: start,
    close() {
      running = false;
      cancelAnimationFrame(rafId);
      if (keyHandler) window.removeEventListener('keydown', keyHandler);
      window.removeEventListener('resize', fit);
      const res = result();
      const cb = onEndCb;
      onEndCb = null; onScoreCb = null;
      if (cb) cb(res);
      return res;
    },
    isRunning() { return running && !over; }
  };

  window.TetrisGame = api;
})();

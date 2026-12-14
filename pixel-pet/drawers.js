/* =========================================================
   КРАЕШКИ ЯЩИКОВ: тап и перетаскивание
   Краешок можно просто тапнуть — или потянуть за него,
   как настоящую выдвижную панель.
   ========================================================= */
(function () {
  const el = id => document.getElementById(id);
  const DRAG_OPEN = 0.35;   // доля ширины ящика, после которой он открывается
  const TAP_MAX = 8;        // px: движение меньше этого — обычный тап

  function drawerOf(side) { return el(side === 'left' ? 'sidebar' : 'plannerOverlay'); }
  function backdropOf(side) { return el(side === 'left' ? 'sbBackdrop' : 'pdBackdrop'); }

  function isOpen(side) {
    const d = drawerOf(side);
    return !!(d && d.classList.contains('on'));
  }

  function toggle(side) {
    if (side === 'left') {
      if (!window.Panel) return;
      isOpen('left') ? Panel.close() : Panel.open();
    } else {
      if (!window.Planner) return;
      isOpen('right') ? Planner.close() : Planner.open();
    }
  }

  function setDrawer(side, open) {
    if (side === 'left') {
      if (!window.Panel) return;
      open ? Panel.open() : Panel.close();
    } else {
      if (!window.Planner) return;
      open ? Planner.open() : Planner.close();
    }
  }

  function bindTab(tab, side) {
    let startX = 0, startY = 0, moved = 0, dragging = false;
    let startP = 0, width = 320, pid = null, suppressClick = false;

    // доля открытости 0..1 из смещения пальца (dx в px от точки касания)
    const progressAt = dx => {
      const delta = (side === 'left' ? dx : -dx) / width;
      return Math.max(0, Math.min(1, startP + delta));
    };

    const applyLive = p => {
      const d = drawerOf(side);
      const bd = backdropOf(side);
      if (d) d.style.transform = `translateX(${side === 'left' ? (p - 1) * 100 : (1 - p) * 100}%)`;
      if (bd) bd.classList.toggle('on', p > 0.06);
    };

    const cleanup = () => {
      const d = drawerOf(side);
      const bd = backdropOf(side);
      if (d) { d.style.transition = ''; d.style.transform = ''; }
      if (bd && !isOpen(side)) bd.classList.remove('on');
    };

    tab.addEventListener('pointerdown', e => {
      if (e.button !== undefined && e.button !== 0) return;
      pid = e.pointerId;
      startX = e.clientX; startY = e.clientY;
      moved = 0; dragging = false;
      startP = isOpen(side) ? 1 : 0;
      const d = drawerOf(side);
      width = (d && d.getBoundingClientRect().width) || 320;
      try { tab.setPointerCapture(pid); } catch (err) {}
    });

    tab.addEventListener('pointermove', e => {
      if (pid === null || e.pointerId !== pid) return;
      moved = Math.max(moved, Math.abs(e.clientX - startX), Math.abs(e.clientY - startY));
      if (!dragging && moved > TAP_MAX) {
        dragging = true;
        const d = drawerOf(side);
        if (d) d.style.transition = 'none';
      }
      if (!dragging) return;
      e.preventDefault();
      applyLive(progressAt(e.clientX - startX));
    });

    const finish = e => {
      if (pid === null || (e.pointerId !== undefined && e.pointerId !== pid)) return;
      try { tab.releasePointerCapture(pid); } catch (err) {}
      pid = null;
      if (!dragging) return; // тап — обработает click
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 400);
      const p = progressAt((e.clientX || startX) - startX);
      cleanup();
      setDrawer(side, p >= DRAG_OPEN);
      dragging = false;
    };

    tab.addEventListener('pointerup', finish);
    tab.addEventListener('pointercancel', () => {
      if (pid === null) return;
      try { tab.releasePointerCapture(pid); } catch (err) {}
      pid = null;
      dragging = false;
      cleanup();
    });

    // обычный тап и клавиатура (Enter/Space) приходят как click
    tab.addEventListener('click', e => {
      if (suppressClick) {
        suppressClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      toggle(side);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const left = el('edgeLeft'), right = el('edgeRight');
    if (left) bindTab(left, 'left');
    if (right) bindTab(right, 'right');
    window.__edgeTabsBound = true;
  });
  window.__edgeTabsBound = true;
})();

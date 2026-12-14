/* toast.js — всплывающие уведомления: RTF.toast('Текст', { icon:'🏆', kind:'gold|good|info', ms:4200, title:'Заголовок' }).
 * Никогда не блокирует игру; очередь ограничена тремя сообщениями. */
(function () {
  'use strict';
  var RTF = window.RTF, box = null;
  function host() {
    if (box && document.body.contains(box)) return box;
    box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); return box;
  }
  RTF.toast = function (text, o) {
    o = o || {}; var b = host(), t = document.createElement('div');
    t.className = 'toast ' + (o.kind || 'info');
    var ic = document.createElement('span'); ic.className = 'ti'; ic.textContent = o.icon || '✨'; t.appendChild(ic);
    var tx = document.createElement('div'); tx.className = 'tt';
    if (o.title) { var h = document.createElement('b'); h.textContent = o.title; tx.appendChild(h); }
    var p = document.createElement('span'); p.textContent = text; tx.appendChild(p); t.appendChild(tx);
    b.appendChild(t); while (b.children.length > 3) b.removeChild(b.firstChild);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400); }, o.ms || 4200);
    return t;
  };
  RTF.toast.queueEnabled = true;
})();

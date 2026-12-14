/* =========================================================
   BACKUP — резервная копия и перенос данных (ТЗ §13, Этап 9)
   window.Backup
   - экспорт: единый JSON-дамп всех ключей tama_* (localStorage);
   - импорт: восстановление из JSON (с проверкой структуры);
   - карточка в «Профиле» + диалог.
   ========================================================= */
(function () {
  'use strict';
  const PREFIX = 'tama_';

  function collect() {
    const keys = {};
    let count = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf(PREFIX) === 0) {
        keys[k] = localStorage.getItem(k);
        count++;
      }
    }
    return { app: 'pixel-pet', v: 1, exportedAt: new Date().toISOString(), count, keys };
  }

  function exportText() {
    return JSON.stringify(collect(), null, 2);
  }

  function exportFile() {
    const blob = new Blob([exportText()], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = 'pixel-pet-backup-' + d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    return a.download;
  }

  /** Импорт: obj или JSON-строка. Возвращает {ok, count} / {ok:false, error} */
  function importText(text) {
    let obj;
    try { obj = typeof text === 'string' ? JSON.parse(text) : text; }
    catch (e) { return { ok: false, error: 'Не удалось прочитать JSON' }; }
    if (!obj || typeof obj !== 'object' || !obj.keys || typeof obj.keys !== 'object') {
      return { ok: false, error: 'Файл не похож на резервную копию Pixel Pet' };
    }
    let count = 0;
    Object.entries(obj.keys).forEach(([k, v]) => {
      if (typeof k !== 'string' || k.indexOf(PREFIX) !== 0) return; // только наши ключи
      if (typeof v !== 'string') return;
      try {
        localStorage.setItem(k, v);
        count++;
      } catch (e) { /* переполнение — пропускаем ключ */ }
    });
    return { ok: true, count };
  }

  /* ---------- диалог ---------- */
  function openDialog() {
    let dlg = document.getElementById('bkDialog');
    if (!dlg) {
      dlg = document.createElement('div');
      dlg.id = 'bkDialog';
      dlg.className = 'cg-dialog';
      dlg.innerHTML = `
        <div class="cg-dlg-inner">
          <div class="cook-head">📦 Резервная копия <button class="fit-close" id="bkClose">✕</button></div>
          <div class="muted small">Все данные (питомец, планы, настройки, игры) сохраняются в один JSON-файл.
          Импорт восстанавливает их на другом устройстве или браузере.</div>
          <div class="cg-dlg-btns">
            <button class="btn-main" id="bkExport">⬇ Скачать JSON</button>
            <button class="btn-ghost" id="bkCopy">📋 Скопировать</button>
          </div>
          <label class="cg-lbl">Или вставьте JSON резервной копии:</label>
          <textarea id="bkText" class="cg-input" rows="5" placeholder='{"app":"pixel-pet", ...}'></textarea>
          <div class="cg-dlg-btns">
            <button class="btn-main" id="bkImport">⬆ Импортировать</button>
            <label class="btn-ghost" style="cursor:pointer">📄 Из файла<input type="file" id="bkFile" accept=".json,application/json" style="display:none"></label>
          </div>
          <div class="muted small" id="bkStatus"></div>
        </div>`;
      document.body.appendChild(dlg);
      const $ = id => dlg.querySelector('#' + id);
      $('bkClose').onclick = () => dlg.classList.remove('on');
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.classList.remove('on'); });
      $('bkExport').onclick = () => {
        const name = exportFile();
        $('bkStatus').textContent = '✅ Файл ' + name + ' сохранён';
      };
      $('bkCopy').onclick = async () => {
        try {
          await navigator.clipboard.writeText(exportText());
          $('bkStatus').textContent = '✅ JSON скопирован в буфер обмена';
        } catch (e) {
          $('bkText').value = exportText();
          $('bkStatus').textContent = 'Скопируйте текст из поля ниже';
        }
      };
      $('bkImport').onclick = () => {
        const r = importText($('bkText').value);
        finishImport(r, $('bkStatus'));
      };
      $('bkFile').onchange = (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          $('bkText').value = rd.result;
          const r = importText(rd.result);
          finishImport(r, $('bkStatus'));
        };
        rd.readAsText(f);
      };
    }
    dlg.querySelector('#bkStatus').textContent = 'Ключей tama_* в этом браузере: ' + collect().count;
    dlg.classList.add('on');
  }

  function finishImport(r, statusEl) {
    if (!r.ok) {
      statusEl.textContent = '⚠ ' + r.error;
      return;
    }
    statusEl.textContent = '✅ Импортировано ключей: ' + r.count + '. Обновите страницу.';
    const btn = document.createElement('button');
    btn.className = 'btn-main';
    btn.style.marginTop = '8px';
    btn.textContent = '🔄 Обновить страницу';
    btn.onclick = () => location.reload();
    statusEl.appendChild(document.createElement('br'));
    statusEl.appendChild(btn);
  }

  /* карточка для «Профиля» */
  function injectProfileCard(host) {
    const div = document.createElement('div');
    div.className = 'card';
    div.innerHTML = `
      <div class="h">📦 Данные</div>
      <div class="muted small">Резервная копия всех данных одним файлом — перенос и страховка от потери.</div>
      <div class="cg-dlg-btns" style="margin-top:8px">
        <button class="btn-main" id="profBackup">📦 Резервная копия</button>
      </div>`;
    host.appendChild(div);
    const b = div.querySelector('#profBackup');
    if (b) b.onclick = openDialog;
  }

  window.Backup = {
    collect, exportText, exportFile, importText, openDialog, injectProfileCard,
  };
})();

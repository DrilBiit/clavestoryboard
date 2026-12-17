/**
 * Capa de sincronización remota (Google Sheets + Google Drive via Apps Script)
 * con respaldo automático en localStorage cuando no hay URL configurada.
 */
(function () {
  const STORAGE_KEY = 'clave_hub_state_v1';
  const COLLECTIONS = ['storyboard', 'metas', 'eventos', 'clientes', 'referencias'];

  let status = 'local'; // 'local' | 'connected' | 'syncing' | 'error'
  let lastSyncAt = null;
  let lastError = null;
  let pollTimer = null;
  let listeners = { status: [], data: [] };

  function getEndpoint() {
    const cfg = window.CLAVE_CONFIG || {};
    return (cfg.APPS_SCRIPT_URL || '').trim();
  }

  function isRemoteConfigured() {
    return getEndpoint().length > 0;
  }

  function setStatus(newStatus, errMsg) {
    status = newStatus;
    lastError = errMsg || null;
    listeners.status.forEach(function (fn) {
      try {
        fn({ status: status, lastSyncAt: lastSyncAt, lastError: lastError, isRemote: isRemoteConfigured() });
      } catch (e) {
        console.error('Error en listener de estado:', e);
      }
    });
  }

  function readLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return normalizeState(parsed);
    } catch (e) {
      console.warn('No se pudo leer localStorage:', e);
      return null;
    }
  }

  function writeLocal(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
    } catch (e) {
      console.warn('No se pudo guardar en localStorage (posible límite de cuota):', e);
    }
  }

  function normalizeState(raw) {
    const out = {};
    COLLECTIONS.forEach(function (col) {
      out[col] = Array.isArray(raw && raw[col]) ? raw[col] : [];
    });
    return out;
  }

  function isStateEmpty(state) {
    return COLLECTIONS.every(function (col) {
      return !state[col] || state[col].length === 0;
    });
  }

  async function postToScript(payload) {
    const url = getEndpoint();
    if (!url) throw new Error('APPS_SCRIPT_URL no configurada');

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error('Error HTTP ' + res.status);
    }
    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Error desconocido en Apps Script');
    }
    return json;
  }

  async function fetchRemoteAll() {
    const url = getEndpoint();
    if (!url) return null;

    const sep = url.indexOf('?') === -1 ? '?' : '&';
    const res = await fetch(url + sep + 'action=readAll&_t=' + Date.now(), {
      method: 'GET'
    });
    if (!res.ok) {
      throw new Error('Error HTTP ' + res.status);
    }
    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Error al leer datos remotos');
    }
    return normalizeState(json.data);
  }

  async function init(seedDataFactory) {
    if (!isRemoteConfigured()) {
      let local = readLocal();
      if (!local || isStateEmpty(local)) {
        local = normalizeState(seedDataFactory());
        writeLocal(local);
      }
      lastSyncAt = new Date().toISOString();
      setStatus('local');
      return local;
    }

    setStatus('syncing');
    try {
      let remote = await fetchRemoteAll();
      if (isStateEmpty(remote)) {
        const seed = normalizeState(seedDataFactory());
        await postToScript({ action: 'seed', data: seed });
        remote = seed;
      }
      writeLocal(remote);
      lastSyncAt = new Date().toISOString();
      setStatus('connected');
      startPolling();
      return remote;
    } catch (err) {
      console.error('Fallo al conectar con Apps Script, usando respaldo local:', err);
      let fallback = readLocal();
      if (!fallback || isStateEmpty(fallback)) {
        fallback = normalizeState(seedDataFactory());
        writeLocal(fallback);
      }
      setStatus('error', err.message);
      startPolling();
      return fallback;
    }
  }

  async function syncNow() {
    if (!isRemoteConfigured()) {
      setStatus('local');
      return readLocal();
    }
    setStatus('syncing');
    try {
      const remote = await fetchRemoteAll();
      writeLocal(remote);
      lastSyncAt = new Date().toISOString();
      setStatus('connected');
      listeners.data.forEach(function (fn) {
        try { fn(remote); } catch (e) { console.error(e); }
      });
      return remote;
    } catch (err) {
      setStatus('error', err.message);
      return null;
    }
  }

  function startPolling() {
    stopPolling();
    if (!isRemoteConfigured()) return;
    const interval = (window.CLAVE_CONFIG && window.CLAVE_CONFIG.POLL_INTERVAL_MS) || 15000;
    pollTimer = setInterval(function () {
      if (document.hidden) return;
      if (status === 'syncing') return;
      syncNow();
    }, interval);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  async function upsertItem(collection, item, fullState) {
    writeLocal(fullState);
    if (!isRemoteConfigured()) return { ok: true, local: true };

    setStatus('syncing');
    try {
      const res = await postToScript({ action: 'upsert', collection: collection, item: item });
      lastSyncAt = new Date().toISOString();
      setStatus('connected');
      return res;
    } catch (err) {
      setStatus('error', err.message);
      throw err;
    }
  }

  async function deleteItem(collection, id, fullState) {
    writeLocal(fullState);
    if (!isRemoteConfigured()) return { ok: true, local: true };

    setStatus('syncing');
    try {
      const res = await postToScript({ action: 'delete', collection: collection, id: id });
      lastSyncAt = new Date().toISOString();
      setStatus('connected');
      return res;
    } catch (err) {
      setStatus('error', err.message);
      throw err;
    }
  }

  function readFileAsBase64(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        const result = reader.result || '';
        const commaIdx = result.indexOf(',');
        resolve({
          dataUrl: result,
          base64: commaIdx >= 0 ? result.slice(commaIdx + 1) : result
        });
      };
      reader.onerror = function () {
        reject(new Error('No se pudo leer el archivo ' + file.name));
      };
      reader.readAsDataURL(file);
    });
  }

  async function uploadFile(file) {
    const maxMb = (window.CLAVE_CONFIG && window.CLAVE_CONFIG.MAX_UPLOAD_MB) || 12;
    if (file.size > maxMb * 1024 * 1024) {
      throw new Error('El archivo supera el límite de ' + maxMb + ' MB.');
    }

    const encoded = await readFileAsBase64(file);

    if (!isRemoteConfigured()) {
      // Modo local: guardamos DataURL directamente para vista previa y descarga
      return {
        ok: true,
        local: true,
        fileId: null,
        url: encoded.dataUrl,
        previewUrl: encoded.dataUrl,
        downloadUrl: encoded.dataUrl,
        size: file.size
      };
    }

    setStatus('syncing');
    try {
      const res = await postToScript({
        action: 'uploadFile',
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64Data: encoded.base64
      });
      lastSyncAt = new Date().toISOString();
      setStatus('connected');
      return res;
    } catch (err) {
      setStatus('error', err.message);
      throw err;
    }
  }

  async function deleteFile(fileId) {
    if (!fileId || !isRemoteConfigured()) return { ok: true };
    try {
      return await postToScript({ action: 'deleteFile', fileId: fileId });
    } catch (err) {
      console.warn('No se pudo eliminar archivo en Drive:', err);
      return { ok: false, error: err.message };
    }
  }

  window.ClaveSync = {
    init: init,
    syncNow: syncNow,
    upsertItem: upsertItem,
    deleteItem: deleteItem,
    uploadFile: uploadFile,
    deleteFile: deleteFile,
    isRemoteConfigured: isRemoteConfigured,
    getStatus: function () {
      return { status: status, lastSyncAt: lastSyncAt, lastError: lastError, isRemote: isRemoteConfigured() };
    },
    onStatusChange: function (fn) {
      listeners.status.push(fn);
    },
    onRemoteData: function (fn) {
      listeners.data.push(fn);
    }
  };
})();

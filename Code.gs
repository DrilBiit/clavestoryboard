/**
 * CLAVE Hub - Backend en Google Apps Script
 * Base de datos en Google Sheets + Almacenamiento de archivos en Google Drive.
 *
 * INSTRUCCIONES RÁPIDAS:
 * 1. Crea una carpeta en Google Drive y pega su ID en DRIVE_FOLDER_ID.
 * 2. Abre un Google Sheet nuevo > Extensiones > Apps Script.
 * 3. Pega este código, guarda e implementa como "Aplicación web":
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona
 */

const DRIVE_FOLDER_ID = '1FkH--NTixA4S0mQaqZCg31LNx2PbCXre';

const COLLECTIONS = ['storyboard', 'metas', 'eventos', 'clientes', 'referencias'];

/**
 * Maneja peticiones GET (?action=readAll | ?action=ping)
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'readAll';

    if (action === 'ping') {
      return jsonResponse({ ok: true, status: 'online', timestamp: new Date().toISOString() });
    }

    if (action === 'readAll') {
      ensureSheets_();
      const data = {};
      COLLECTIONS.forEach(function (name) {
        data[name] = readCollection_(name);
      });
      return jsonResponse({
        ok: true,
        timestamp: new Date().toISOString(),
        data: data
      });
    }

    return jsonResponse({ ok: false, error: 'Acción GET no soportada: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

/**
 * Maneja peticiones POST (upsert, delete, seed, uploadFile, deleteFile)
 * Nota: El frontend envía Content-Type: text/plain para evitar preflight CORS.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Cuerpo de petición vacío.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;

    ensureSheets_();

    if (action === 'upsert') {
      validateCollection_(payload.collection);
      if (!payload.item || !payload.item.id) {
        return jsonResponse({ ok: false, error: 'El ítem debe tener un id válido.' });
      }
      upsertItem_(payload.collection, payload.item);
      return jsonResponse({ ok: true, id: payload.item.id, timestamp: new Date().toISOString() });
    }

    if (action === 'delete') {
      validateCollection_(payload.collection);
      if (!payload.id) {
        return jsonResponse({ ok: false, error: 'Falta el id a eliminar.' });
      }
      const deleted = deleteItem_(payload.collection, payload.id);
      return jsonResponse({ ok: true, deleted: deleted, id: payload.id });
    }

    if (action === 'seed') {
      const seeded = seedIfEmpty_(payload.data || {});
      return jsonResponse({ ok: true, seeded: seeded });
    }

    if (action === 'uploadFile') {
      if (!payload.fileName || !payload.base64Data) {
        return jsonResponse({ ok: false, error: 'Faltan fileName o base64Data.' });
      }
      const uploaded = uploadToDrive_(payload.fileName, payload.mimeType || 'application/octet-stream', payload.base64Data);
      return jsonResponse(Object.assign({ ok: true }, uploaded));
    }

    if (action === 'deleteFile') {
      if (!payload.fileId) {
        return jsonResponse({ ok: false, error: 'Falta fileId.' });
      }
      const trashed = deleteFromDrive_(payload.fileId);
      return jsonResponse({ ok: true, trashed: trashed });
    }

    return jsonResponse({ ok: false, error: 'Acción POST no soportada: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Crea las hojas necesarias si no existen aún.
 */
function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  COLLECTIONS.forEach(function (name) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.appendRow(['id', 'data', 'updatedAt']);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastRow() === 0) {
      sheet.appendRow(['id', 'data', 'updatedAt']);
      sheet.setFrozenRows(1);
    }
  });
}

function validateCollection_(name) {
  if (COLLECTIONS.indexOf(name) === -1) {
    throw new Error('Colección inválida: ' + name);
  }
}

function readCollection_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() <= 1) return [];

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
  const items = [];
  values.forEach(function (row) {
    if (row[0] && row[1]) {
      try {
        items.push(JSON.parse(row[1]));
      } catch (e) {
        // Ignorar filas corruptas
      }
    }
  });
  return items;
}

function upsertItem_(collection, item) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(collection);
  const now = new Date().toISOString();
  const serialized = JSON.stringify(item);
  const lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(item.id)) {
        const rowNumber = i + 2;
        sheet.getRange(rowNumber, 2, 1, 2).setValues([[serialized, now]]);
        return;
      }
    }
  }

  sheet.appendRow([String(item.id), serialized, now]);
}

function deleteItem_(collection, id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(collection);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return false;

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(id)) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

function seedIfEmpty_(seedData) {
  let hasAnyData = false;
  COLLECTIONS.forEach(function (name) {
    if (readCollection_(name).length > 0) {
      hasAnyData = true;
    }
  });
  if (hasAnyData) return false;

  const now = new Date().toISOString();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  COLLECTIONS.forEach(function (name) {
    const list = Array.isArray(seedData[name]) ? seedData[name] : [];
    if (list.length > 0) {
      const sheet = ss.getSheetByName(name);
      const rows = list.map(function (item) {
        return [String(item.id), JSON.stringify(item), now];
      });
      sheet.getRange(2, 1, rows.length, 3).setValues(rows);
    }
  });
  return true;
}

function getTargetFolder_() {
  if (DRIVE_FOLDER_ID && DRIVE_FOLDER_ID !== '1FkH--NTixA4S0mQaqZCg31LNx2PbCXre') {
    return DriveApp.getFolderById(DRIVE_FOLDER_ID);
  }
  return DriveApp.getRootFolder();
}

function uploadToDrive_(fileName, mimeType, base64Data) {
  const bytes = Utilities.base64Decode(base64Data);
  const blob = Utilities.newBlob(bytes, mimeType, fileName);
  const folder = getTargetFolder_();
  const file = folder.createFile(blob);

  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  const fileId = file.getId();
  const url = 'https://drive.google.com/file/d/' + fileId + '/view';
  const downloadUrl = 'https://drive.google.com/uc?export=download&id=' + fileId;
  const previewUrl = mimeType.indexOf('image/') === 0
    ? 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w1200'
    : 'https://drive.google.com/file/d/' + fileId + '/preview';

  return {
    fileId: fileId,
    url: url,
    downloadUrl: downloadUrl,
    previewUrl: previewUrl,
    size: file.getSize()
  };
}

function deleteFromDrive_(fileId) {
  try {
    const file = DriveApp.getFileById(fileId);
    file.setTrashed(true);
    return true;
  } catch (e) {
    return false;
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

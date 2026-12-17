# CLAVE Hub — Storyboard y Gestión Creativa

Aplicación web estática para la agencia **CLAVE** con pizarra Kanban, metas con checklists, calendario de producción, directorio de clientes y banco de referencias/archivos, sincronizada en tiempo real mediante **Google Sheets + Google Drive (Apps Script)** y lista para **GitHub Pages**.

## Estructura del proyecto

```text
.
├── index.html          # Estructura principal y modales
├── styles.css          # Sistema de diseño oscuro CLAVE
├── app.js              # Lógica interactiva de las 6 secciones
├── config.js           # URL de Apps Script e intervalo de sincronización
├── sync.js             # Sincronización remota + respaldo en localStorage
├── logotipo.svg        # Isotipo de CLAVE (sidebar y favicon)
├── backend/
│   └── Code.gs         # Backend Google Apps Script (Sheets + Drive)
└── README.md
```

---

## Puesta en marcha en remoto (Google Drive + Google Sheets + GitHub Pages)

### 1. Crear carpeta en Google Drive y Google Sheet
1. Crea una carpeta en Google Drive (ej. `CLAVE Hub Archivos`).
2. Copia el **ID de la carpeta** desde su URL (`https://drive.google.com/drive/folders/ESTE_ES_EL_ID`).
3. Crea un **Google Sheet** nuevo (ej. `CLAVE Hub DB`).

### 2. Configurar `backend/Code.gs` como Web App
1. En el Google Sheet ve a **Extensiones → Apps Script**.
2. Borra el contenido por defecto y pega todo el contenido de [`backend/Code.gs`](./backend/Code.gs).
3. En la línea `DRIVE_FOLDER_ID`, pega el ID de tu carpeta de Drive.
4. Haz clic en **Guardar** (Ctrl+S).
5. Haz clic en **Implementar → Nueva implementación**:
   - Tipo: **Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
6. Autoriza los permisos de Sheets y Drive y copia la **URL de la aplicación web** (`https://script.google.com/macros/s/.../exec`).

### 3. Conectar `config.js`
1. Abre [`config.js`](./config.js) y pega la URL dentro de `APPS_SCRIPT_URL`:
   ```js
   APPS_SCRIPT_URL: 'https://script.google.com/macros/s/TU_ID_AQUI/exec',
   ```
2. Guarda el archivo. (Si se deja vacío, la app funciona en **Modo local** con `localStorage`).

### 4. Publicar en GitHub Pages (`DrilBiit/clavestoryboard`)
1. Sube todos los archivos a la rama `main` del repositorio `DrilBiit/clavestoryboard`.
2. En GitHub ve a **Settings → Pages**.
3. En **Source**, selecciona **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
4. Guarda y espera ~1 minuto. Tu hub quedará disponible en:
   `https://drilbiit.github.io/clavestoryboard/`

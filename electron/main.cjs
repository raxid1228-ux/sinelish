const { app, BrowserWindow, desktopCapturer, ipcMain, session } = require('electron');
const path = require('path');

let selectedDesktopSourceId = null;

function registerDesktopIpcHandlers() {
  ipcMain.handle('proscreen:get-sources', async () => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
        thumbnailSize: { width: 320, height: 180 },
        fetchWindowIcons: false,
      });

      return sources.map((src) => ({
        id: src.id,
        name: src.name,
        thumbnailDataUrl: src.thumbnail.toDataURL(),
        kind: src.id.startsWith('screen:') ? 'screen' : 'window',
      }));
    } catch {
      return [];
    }
  });

  ipcMain.handle('proscreen:select-source', (_event, sourceId) => {
    if (typeof sourceId === 'string' && sourceId.length > 0 && sourceId.length <= 128) {
      selectedDesktopSourceId = sourceId;
      return true;
    }
    selectedDesktopSourceId = null;
    return false;
  });
}

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0B0F19',
    title: 'ProScreen Studio Pro — UyghurAI',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Security: block all external navigation & popups (100% offline-first per UyghurAI RULES v2.0)
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!targetUrl.startsWith('file://')) {
      event.preventDefault();
    }
  });

  // Enable native getDisplayMedia() screen/window + loopback audio capture using user-picked source
  session.defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen', 'window'] });
      if (sources.length === 0) {
        callback({});
        return;
      }
      const chosen =
        (selectedDesktopSourceId && sources.find((s) => s.id === selectedDesktopSourceId)) ||
        sources[0];
      selectedDesktopSourceId = null;
      callback({ video: chosen, audio: 'loopback' });
    } catch {
      callback({});
    }
  });

  // Grant local media permissions (camera, microphone, display-capture) only
  const allowedPermissions = new Set(['media', 'display-capture', 'audioCapture', 'videoCapture']);
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowedPermissions.has(permission));
  });

  // Load locally bundled offline app
  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  mainWindow.loadFile(indexPath);
}

app.whenReady().then(() => {
  registerDesktopIpcHandlers();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

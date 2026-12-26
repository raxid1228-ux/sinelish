const {
  app,
  BrowserWindow,
  desktopCapturer,
  globalShortcut,
  ipcMain,
  screen,
  session,
} = require('electron');
const path = require('path');

let mainWindow = null;
let countdownWindow = null;
let selectedDesktopSourceId = null;

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyDesktopWindowMode(win, mode) {
  if (!win || win.isDestroyed()) return;
  const workArea = screen.getPrimaryDisplay().workArea;

  if (mode === 'expanded') {
    win.setAlwaysOnTop(false);
    const w = Math.min(1440, Math.max(960, workArea.width - 40));
    const h = Math.min(900, Math.max(660, workArea.height - 40));
    win.setMinimumSize(920, 620);
    win.setSize(w, h, true);
    win.center();
    win.focus();
    return;
  }

  if (mode === 'recording-compact') {
    if (win.isMaximized()) win.unmaximize();
    win.setMinimumSize(520, 108);
    const w = Math.min(720, workArea.width - 40);
    const h = 116;
    const x = Math.round(workArea.x + (workArea.width - w) / 2);
    const y = Math.round(workArea.y + workArea.height - h - 20);
    win.setBounds({ x, y, width: w, height: h }, true);
    win.setAlwaysOnTop(true, 'floating');
    return;
  }

  // Default: Compact Mini Tool Mode
  if (win.isMaximized()) win.unmaximize();
  win.setMinimumSize(540, 260);
  const w = Math.min(890, workArea.width - 40);
  const h = 348;
  const x = Math.round(workArea.x + (workArea.width - w) / 2);
  const y = Math.round(workArea.y + 48);
  win.setBounds({ x, y, width: w, height: h }, true);
  win.setAlwaysOnTop(true, 'floating');
}

function updateDesktopCountdownOverlay(value, hintText) {
  if (value === null || value === undefined || Number(value) <= 0) {
    if (countdownWindow && !countdownWindow.isDestroyed()) {
      countdownWindow.close();
      countdownWindow = null;
    }
    return;
  }

  const digit = Math.max(1, Math.min(9, Math.floor(Number(value))));
  const safeHint = escapeHtml(hintText || 'F10');
  const workArea = screen.getPrimaryDisplay().workArea;
  const w = 460;
  const h = 320;
  const x = Math.round(workArea.x + (workArea.width - w) / 2);
  const y = Math.round(workArea.y + (workArea.height - h) / 2);

  if (!countdownWindow || countdownWindow.isDestroyed()) {
    countdownWindow = new BrowserWindow({
      width: w,
      height: h,
      x,
      y,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      focusable: false,
      skipTaskbar: true,
      hasShadow: false,
      alwaysOnTop: true,
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    countdownWindow.setIgnoreMouseEvents(true);
    countdownWindow.setAlwaysOnTop(true, 'screen-saver');
  }

  const html = `<!doctype html><html><body style="margin:0;width:100vw;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:transparent;font-family:system-ui,-apple-system,sans-serif;overflow:hidden;user-select:none;">
    <div style="width:190px;height:190px;border-radius:9999px;background:rgba(15,23,42,0.88);border:6px solid #E11D48;box-shadow:0 20px 50px rgba(225,29,72,0.45);display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-size:108px;font-weight:800;font-variant-numeric:tabular-nums;">${digit}</div>
    <div style="padding:8px 18px;border-radius:12px;background:rgba(15,23,42,0.88);border:1px solid rgba(148,163,184,0.3);color:#F8FAFC;font-size:14px;font-weight:600;text-align:center;">${safeHint}</div>
  </body></html>`;

  countdownWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
}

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

  ipcMain.handle('proscreen:set-window-mode', (_event, mode) => {
    if (mode === 'compact' || mode === 'expanded' || mode === 'recording-compact') {
      applyDesktopWindowMode(mainWindow, mode);
      return true;
    }
    return false;
  });

  ipcMain.handle('proscreen:countdown-overlay', (_event, value, hintText) => {
    updateDesktopCountdownOverlay(value, hintText);
    return true;
  });
}

function createMainWindow() {
  const workArea = screen.getPrimaryDisplay().workArea;
  const initW = Math.min(890, workArea.width - 40);
  const initH = 348;

  mainWindow = new BrowserWindow({
    width: initW,
    height: initH,
    x: Math.round(workArea.x + (workArea.width - initW) / 2),
    y: Math.round(workArea.y + 48),
    minWidth: 540,
    minHeight: 100,
    backgroundColor: '#0B0F19',
    title: 'ProScreen Studio Pro — UyghurAI',
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });

  // Security: block all external navigation & popups (100% offline-first per UyghurAI RULES v2.0)
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!targetUrl.startsWith('file://')) {
      event.preventDefault();
    }
  });

  mainWindow.on('closed', () => {
    updateDesktopCountdownOverlay(null);
    mainWindow = null;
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

  // Register OS-level global F10 shortcut to stop & save recording even when unfocused
  try {
    globalShortcut.register('F10', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('proscreen:global-stop-recording');
      }
    });
  } catch {
    // ignore if F10 is exclusively grabbed by OS
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  updateDesktopCountdownOverlay(null);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

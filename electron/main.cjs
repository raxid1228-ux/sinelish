const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  desktopCapturer,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
  session,
} = require('electron');
const path = require('path');

let mainWindow = null;
let countdownWindow = null;
let systemTray = null;
let selectedDesktopSourceId = null;
let isDesktopRecording = false;
let currentWindowMode = 'compact';

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeSetContentProtection(win, enabled) {
  try {
    if (win && !win.isDestroyed() && typeof win.setContentProtection === 'function') {
      win.setContentProtection(Boolean(enabled));
    }
  } catch {
    // ignore on platforms without content protection support
  }
}

function applyDesktopWindowMode(win, mode) {
  if (!win || win.isDestroyed()) return;
  const workArea = screen.getPrimaryDisplay().workArea;
  currentWindowMode = mode;

  if (mode === 'expanded') {
    isDesktopRecording = false;
    safeSetContentProtection(win, false);
    win.setSkipTaskbar(false);
    win.setAlwaysOnTop(false);
    const w = Math.min(1440, Math.max(960, workArea.width - 40));
    const h = Math.min(900, Math.max(660, workArea.height - 40));
    win.setMinimumSize(920, 620);
    win.setSize(w, h, false);
    win.center();
    if (!win.isVisible()) win.show();
    if (win.isMinimized()) win.restore();
    win.focus();
    updateTrayMenu();
    return;
  }

  if (mode === 'recording-tray') {
    isDesktopRecording = true;
    safeSetContentProtection(win, true);
    win.setSkipTaskbar(true);
    if (win.isMaximized()) win.unmaximize();
    win.hide();
    updateTrayMenu();
    return;
  }

  if (mode === 'recording-compact') {
    isDesktopRecording = true;
    safeSetContentProtection(win, true);
    win.setSkipTaskbar(true);
    if (win.isMaximized()) win.unmaximize();
    win.setMinimumSize(460, 72);
    const w = Math.min(580, workArea.width - 40);
    const h = 84;
    const x = Math.round(workArea.x + (workArea.width - w) / 2);
    const y = Math.round(workArea.y + workArea.height - h - 18);
    win.setBounds({ x, y, width: w, height: h }, false);
    win.setAlwaysOnTop(true, 'floating');
    if (!win.isVisible()) win.show();
    updateTrayMenu();
    return;
  }

  // Default: Modern Frameless Floating Mini Widget ('compact')
  isDesktopRecording = false;
  safeSetContentProtection(win, false);
  win.setSkipTaskbar(false);
  if (win.isMaximized()) win.unmaximize();
  win.setMinimumSize(520, 210);
  const w = Math.min(760, workArea.width - 40);
  const h = 258;
  const x = Math.round(workArea.x + (workArea.width - w) / 2);
  const y = Math.round(workArea.y + 36);
  win.setBounds({ x, y, width: w, height: h }, false);
  win.setAlwaysOnTop(true, 'floating');
  if (!win.isVisible()) win.show();
  if (win.isMinimized()) win.restore();
  win.focus();
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!systemTray || systemTray.isDestroyed()) return;

  systemTray.setToolTip(
    isDesktopRecording
      ? '● سىنغا ئېلىۋاتىدۇ — توختىتىش: F10 | Recording (Press F10 to Stop)'
      : 'كۆزنەك ئىكران سىنغا ئېلىش قۇرالى — ProScreen Studio Pro'
  );

  const template = isDesktopRecording
    ? [
        {
          label: '■ سىنغا ئېلىشنى توختىتىش (F10) · Stop Recording',
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            applyDesktopWindowMode(mainWindow, 'expanded');
            mainWindow.webContents.send('proscreen:global-stop-recording');
          },
        },
        {
          label: 'لەيلىمە بالداقنى كۆرسىتىش · Show Floating Strip',
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            applyDesktopWindowMode(mainWindow, 'recording-compact');
          },
        },
        {
          label: 'تولۇق ستۇدىيىنى ئېچىش · Open Full Studio',
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            mainWindow.setSkipTaskbar(false);
            mainWindow.show();
            mainWindow.focus();
            mainWindow.webContents.send('proscreen:request-view-mode', 'full');
          },
        },
        { type: 'separator' },
        {
          label: 'چىقىش · Quit',
          click: () => app.quit(),
        },
      ]
    : [
        {
          label: 'كىچىك لەيلىمە قورال · Floating Mini Tool',
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            applyDesktopWindowMode(mainWindow, 'compact');
            mainWindow.webContents.send('proscreen:request-view-mode', 'compact');
          },
        },
        {
          label: 'تولۇق كۆزنەكنى ئېچىش · Open Full Studio',
          click: () => {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            applyDesktopWindowMode(mainWindow, 'expanded');
            mainWindow.webContents.send('proscreen:request-view-mode', 'full');
          },
        },
        { type: 'separator' },
        {
          label: 'چىقىش · Quit',
          click: () => app.quit(),
        },
      ];

  systemTray.setContextMenu(Menu.buildFromTemplate(template));
}

function createSystemTray() {
  if (systemTray && !systemTray.isDestroyed()) return;
  try {
    const iconPath = path.join(__dirname, 'icon.png');
    const trayImg = nativeImage.createFromPath(iconPath).resize({ width: 20, height: 20 });
    systemTray = new Tray(trayImg);
    updateTrayMenu();

    systemTray.on('click', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (isDesktopRecording) {
        if (mainWindow.isVisible()) {
          applyDesktopWindowMode(mainWindow, 'recording-tray');
        } else {
          applyDesktopWindowMode(mainWindow, 'recording-compact');
        }
      } else {
        if (!mainWindow.isVisible()) {
          mainWindow.show();
        }
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.focus();
      }
    });
  } catch {
    // Ignore tray initialization error on headless environments
  }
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
  const w = 480;
  const h = 330;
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
    safeSetContentProtection(countdownWindow, true);
  }

  const html = `<!doctype html><html><body style="margin:0;width:100vw;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:transparent;font-family:system-ui,-apple-system,sans-serif;overflow:hidden;user-select:none;">
    <div style="width:190px;height:190px;border-radius:9999px;background:rgba(9,23,53,0.92);border:5px solid #E5B94C;box-shadow:0 20px 50px rgba(200,30,58,0.45);display:flex;align-items:center;justify-content:center;color:#FFF9EC;font-size:108px;font-weight:800;font-variant-numeric:tabular-nums;">${digit}</div>
    <div style="padding:8px 18px;border-radius:12px;background:rgba(9,23,53,0.92);border:1px solid rgba(229,185,76,0.45);color:#FFF9EC;font-size:14px;font-weight:600;text-align:center;">${safeHint}</div>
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
    if (
      mode === 'compact' ||
      mode === 'expanded' ||
      mode === 'recording-compact' ||
      mode === 'recording-tray'
    ) {
      applyDesktopWindowMode(mainWindow, mode);
      return true;
    }
    return false;
  });

  ipcMain.handle('proscreen:window-control', (_event, action) => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    if (action === 'minimize') {
      mainWindow.minimize();
      return true;
    }
    if (action === 'toggle-maximize') {
      if (mainWindow.isMaximized()) {
        mainWindow.unmaximize();
      } else {
        mainWindow.maximize();
      }
      return true;
    }
    if (action === 'hide-to-tray') {
      mainWindow.setSkipTaskbar(true);
      mainWindow.hide();
      return true;
    }
    if (action === 'close') {
      mainWindow.close();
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
  const initW = Math.min(760, workArea.width - 40);
  const initH = 258;

  mainWindow = new BrowserWindow({
    width: initW,
    height: initH,
    x: Math.round(workArea.x + (workArea.width - initW) / 2),
    y: Math.round(workArea.y + 36),
    minWidth: 520,
    minHeight: 72,
    frame: false,
    transparent: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: 'كۆزنەك ئىكران سىنغا ئېلىش قۇرالى — ProScreen Studio Pro',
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
  createSystemTray();

  // Register OS-level global F10 shortcut: stop recording + restore from System Tray + open Full Studio immediately
  try {
    globalShortcut.register('F10', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (isDesktopRecording || currentWindowMode === 'recording-tray' || currentWindowMode === 'recording-compact') {
        applyDesktopWindowMode(mainWindow, 'expanded');
      }
      mainWindow.webContents.send('proscreen:global-stop-recording');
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
  if (systemTray && !systemTray.isDestroyed()) {
    systemTray.destroy();
    systemTray = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

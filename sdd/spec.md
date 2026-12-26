# Technical Specification — ProScreen Studio Pro

**تەۋەلىكى:** زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI)  
**نەشرى:** `v1.3.0`

---

## 1. سىستېما قۇرۇلمىسى (System Architecture)

ProScreen Studio Pro بولسا پۈتۈنلەي خېرىدار تەرەپتە (100% Client-Side SPA + Offline Frameless Electron Desktop Shell) ئىجرا بولىدىغان React + TypeScript + HTML5 Canvas + Web Audio API قوللىنىشچان پروگراممىسىدۇر.

```
[Startup: Modern Frameless Floating Mini HUD (viewMode = 'compact')]
  ├─ Electron: BrowserWindow({ frame: false, transparent: true, alwaysOnTop: true, 760×258 })
  ├─ UI: Uyghur National Craft (Hotan Adlas ribbon, Kashgar Lapis + Gold, -webkit-app-region: drag)
  └─ Click "تولۇق كۆزنەك" ─► Full Studio ('expanded', 1440×900, custom frameless window controls)
           │
           ▼
[Start Recording ─► Full-Screen Centered Big Countdown (3 → 2 → 1)]
  ├─ Browser: Full-viewport CountdownOverlay (fixed inset-0 z-[100])
  └─ Electron: Frameless transparent click-through centered BrowserWindow (480×330, setContentProtection(true))
           │ (countdown clears + 120ms pre-record settle)
           ▼
[Auto-Hide to Bottom-Right Windows System Tray ('recording-tray')]
  ├─ Electron: win.setSkipTaskbar(true) + win.setContentProtection(true) + win.hide()
  ├─ System Tray (Tray + Menu): Custom Uyghur icon in bottom-right notification area
  ├─ Persistent Off-Layout Master Canvas (<canvas ref={masterCanvasRef} />) + backgroundThrottling: false
  └─ MediaRecorder API (canvas.captureStream(fps) + Web Audio API mixed stream)
           │
           ▼ (Press F10 anywhere / Electron globalShortcut('F10') / Tray Stop / Auto-Stop)
[Instant Stop & Restore from Tray ─► Full Studio ('expanded', setSkipTaskbar(false), show & focus)]
```

---

## 2. `v1.3.0` يېڭى مودۇل ۋە تېخنىكىلىق لايىھىلەر

### 2.1 رامكىسىز زامانىۋىي لەيلىمە Mini HUD (`frame: false, transparent: true`)
- **Electron (`electron/main.cjs`):**
  - `BrowserWindow` سۈكۈتتە `frame: false`, `transparent: true`, `hasShadow: false`, `backgroundColor: '#00000000'`, `alwaysOnTop: true` بىلەن قوزغىلىدۇ (`760×258`، ئېكراننىڭ يۇقىرى ئوتتۇرىسىدا).
  - Renderer (`src/App.tsx`) Electron مۇھىتىدا `viewMode === 'compact'` بولغاندا `<html class="desktop-floating-transparent">` نى ئاكتىپلاپ تەگلىكنى %100 سۈزۈك قىلىدۇ؛ شۇنىڭ بىلەن پەقەت ئۇيغۇرچە نەقىشلىك يۇمىلاق لەيلىمە قوراللا Windows ئۈستەل يۈزىدە لەيلەپ كۆرۈنىدۇ.
  - `.desktop-drag` (`-webkit-app-region: drag`) ۋە `.desktop-no-drag` (`-webkit-app-region: no-drag`) ئارقىلىق لەيلىمە قورال ۋە چوڭ كۆزنەك بالدىقىنى سۆرەپ يۆتكىگىلى بولىدۇ؛ `proscreen:window-control` IPC قانىلى (`minimize` / `toggle-maximize` / `hide-to-tray` / `close`) خاس كۆزنەك كۇنۇپكىلىرىنى باشقۇرىدۇ.

### 2.2 سىنغا ئېلىش جەريانىدا ۋەزىپە بالدىقىدىن يوقىلىپ System Tray دا تۇرۇش (`recording-tray`)
- **`createSystemTray()` (`electron/main.cjs`):**
  - `electron/icon.png` نى `nativeImage.createFromPath(...).resize({ width: 20, height: 20 })` بىلەن Windows نىڭ ئوڭ تەرەپ ئاستىدىكى سىنبەلگە رايونىغا (`Tray`) قوشىدۇ.
  - سىنغا ئېلىش باشلانغان ھامان (`viewMode === 'compact'` ۋە `status === 'recording' | 'paused'`):
    1. `bridge.setWindowMode('recording-tray')` چاقىرىلىدۇ.
    2. `win.setSkipTaskbar(true)` — Windows ۋەزىپە بالدىقىدىن (Taskbar) پۈتۈنلەي چىقىرىۋېتىلىدۇ.
    3. `win.setContentProtection(true)` — كۆزنەك قايتا كۆرسىتىلسىمۇ سىنغا چۈشۈپ قېلىشىنىڭ ئالدىنى ئالىدۇ (`WDA_EXCLUDEFROMCAPTURE`).
    4. `win.hide()` — كۆزنەك پۈتۈنلەي ئوڭ ئاستىدىكى Tray سىنبەلگىسىگە يىغىلىدۇ؛ `backgroundThrottling: false` سايىسىدا `masterCanvas` ۋە `MediaRecorder` 60fps سۈرئەتتە ئۈزۈلمەي داۋاملىشىدۇ.
  - سىنبەلگىنى بىر چەككەندە كىچىك لەيلىمە سىن بالدىقى (`recording-compact`, `580×84`, `skipTaskbar: true`, `contentProtection: true`) كۆرۈنىدۇ ياكى قايتا يوشۇرۇلىدۇ؛ ئوڭ چەككەندە **«سىنغا ئېلىشنى توختىتىش (F10)»** تاللانمىسى چىقىدۇ.

### 2.3 `F10` بىلەن دەرھال توختىتىپ چوڭ ئېكران ستۇدىيە ھالىتىگە ئۆتۈش
- **Electron `globalShortcut.register('F10')`:**
  - `F10` بېسىلغان ھامان `applyDesktopWindowMode(mainWindow, 'expanded')` (`setSkipTaskbar(false)`, `setContentProtection(false)`, `show()`, `restore()`, `center()`, `focus()`) نى دەرھال ئىجرا قىلىپ، `proscreen:global-stop-recording` سىگنالىنى Renderer قا ئەۋەتىدۇ.
- **Renderer (`src/App.tsx`):**
  - `onGlobalStopRecording` ۋە `window` `keydown (F10)` ھەر ئىككىلىسى `recorder.stopRecording()` بىلەن بىر ۋاقىتتا دەرھال `setViewMode('full')` ۋە `window.proScreenDesktop?.setWindowMode?.('expanded')` نى ئىجرا قىلىدۇ؛ شۇنداقلا `onRecordingFinished` دىمۇ چوڭ ئېكران ھالىتىگە كاپالەتلىك قىلىدۇ.

### 2.4 ئورالما سىنبەلگىسى ۋە GitHub Release تۇرۇبىسى (`v1.3.0`)
- `public/app-icon.png` (`256×256` PNG) — توركۆرگۈچ Favicon ۋە UI.
- `electron/icon.png` (`512×512` PNG) — Electron `BrowserWindow` ۋە Windows System Tray سىنبەلگىسى.
- `packaging/icon.ico` + `packaging/icon.png` — ئايرىم Git باشقۇرىدىغان `buildResources: packaging` مۇندەرىجىسىدە ساقلىنىپ، `electron-builder.yml` ئارقىلىق `ProScreen-Studio-Pro-Setup-1.3.0.exe` قا بىرىكتۈرۈلىدۇ.
- `.github/workflows/release-windows.yml` — `main`/`master`/`v*` push ۋە `workflow_dispatch` دا ئاپتوماتىك `15/15` تېست، Vite build، NSIS `Setup.exe` ئورالمىسى، SHA-256 تەكشۈرۈش كودى ياساپ `softprops/action-gh-release@v2` ئارقىلىق GitHub Releases قا يوللايدۇ.

---

## 3. بىخەتەرلىك مودېلى (Security & Privacy Model)

- كۇنۇپكا كۆرسەتكۈچى `INPUT` / `TEXTAREA` / `contentEditable` ئىچىدە ئاپتوماتىك ئېتىلىدۇ.
- Electron دا `contextIsolation: true`، `nodeIntegration: false`، `sandbox: true`، بارلىق سىرتقى URL ۋە يېڭى كۆزنەكلەر چەكلەنگەن؛ `globalShortcut` ۋە `Tray` پروگرامما تاقالغاندا پاكىز بىكار قىلىنىدۇ.
- %100 تورسىز، نۆل سىرتقا ئۇلىنىش، خىتاي API/CDN/AI مودېللىرى نۆل.

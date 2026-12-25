# Technical Specification — ProScreen Studio Pro

**تەۋەلىكى:** زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI)  
**نەشرى:** `v1.2.0`

---

## 1. سىستېما قۇرۇلمىسى (System Architecture)

ProScreen Studio Pro بولسا پۈتۈنلەي خېرىدار تەرەپتە (100% Client-Side SPA + Optional Offline Electron Shell) ئىجرا بولىدىغان React + TypeScript + HTML5 Canvas + Web Audio API قوللىنىشچان پروگراممىسىدۇر.

```
[Startup: Compact Mini Tool Mode (viewMode = 'compact')]
  ├─ Electron Window: 860×280, alwaysOnTop: true, backgroundThrottling: false
  ├─ Actions: Pick Screen / Region Capture / Webcam-Only / Mic / PiP / Start Rec / Expand Full Studio
  └─ Click "Expand" ─► Full Studio Workspace (Electron 1440×900, resizable)
           │
           ▼
[Start Recording ─► Full-Screen Centered Big Countdown (3 → 2 → 1)]
  ├─ Browser: Full-viewport CountdownOverlay (fixed inset-0 z-[100])
  └─ Electron: Frameless transparent click-through centered BrowserWindow (460×320)
           │ (after countdown clears + 120ms pre-record settle)
           ▼
[Auto-Collapse to Compact Recording Mode ('recording-compact')]
  ├─ Persistent Off-Layout Master Canvas (<canvas ref={masterCanvasRef} />)
  │   └─ Never unmounts across compact ↔ full transitions (zero dropped frames)
  │   └─ Preview blit to visible <StudioCanvas> ONLY runs when viewMode === 'full'
  ├─ Canvas 2D Compositor (16:9 / 9:16 / 1:1 / 4:3, 30/60fps) + Web Audio API Mixer
  └─ MediaRecorder API (canvas.captureStream(fps) + mixed audio)
           │
           ▼ (Press F10 anywhere / Electron globalShortcut('F10') / Stop Button / Auto-Stop Timer)
[Stop & Save Clip ─► Auto-Expand to Full Studio & Session Library / Quick Trimmer]
```

---

## 2. `v1.2.0` يېڭى مودۇل ۋە تېخنىكىلىق لايىھىلەر

### 2.1 كىچىك قورال ھالىتى ۋە ئۈزۈلمەس Canvas بىرىكتۈرۈش (`masterCanvasRef` Architecture)
- **كۆرۈنۈش ھالىتى (`viewMode: 'compact' | 'full'`):**
  - سۈكۈتتە `'compact'` ھالەتتە قوزغىلىدۇ (`CompactStudioBar.tsx`).
  - تولۇق كۆزنەك (`'full'`) كە كېڭەيگەندە `TopBar`، `StudioCanvas`، `StudioInspector` ۋە `SessionLibrary` كۆرۈنىدۇ.
- **مۇقىم ئارقا قاتلام Master Canvas:**
  - `masterCanvasRef` پۈتۈن ئەپ ھاياتىدا ئۈزۈلمەي DOM دا تۇرىدۇ (كۆرۈنمەيدىغان ئورۇندا). `canvas.captureStream(fps)` بىۋاسىتە شۇ `masterCanvasRef` تىن ئېلىنىدۇ.
  - `viewMode === 'full'` بولغاندىلا `previewCanvasRef` قا كادىر كۆچۈرۈلىدۇ (`drawImage`). سىنغا ئېلىش جەريانىدا دېتال `'compact'` قا كىچىكلىگەندە چوڭ كۆزنەك قايتا سىزىلمايدۇ — CPU/GPU يۈكى تۆۋەنلەپ سىن سۈپىتى ۋە 60fps مۇقىملىقىغا كاپالەتلىك قىلىنىدۇ.

### 2.2 چوڭ تەتۈر ساناق ۋە 120ms تىنچلىنىش كېچىكتۈرۈشى
- **`CountdownOverlay.tsx`:** توركۆرگۈچتە پۈتۈن كۆرۈنۈش ئوتتۇرىسىدا چوڭ سان (`text-[110px]` / `text-[150px]`)، ئۇيغۇرچە يېتەكچى ۋە `F10` ئەسكەرتمىسى كۆرسىتىدۇ.
- **Electron Countdown Window (`electron/main.cjs`):** `proscreen:countdown-overlay` IPC قانىلى ئارقىلىق ئاساسىي ئېكراننىڭ دەل ئوتتۇرىسىدا رامكىسىز، سۈزۈك، چېكىش ئۆتىدىغان (`setIgnoreMouseEvents(true)`) `460×320` كۆزنەك ئېچىپ ساننى كۆرسىتىدۇ ۋە تۈگىگەندە دەرھال تاقايدۇ.
- **`120ms` تىنچلىنىش (`useRecorderEngine.ts`):** تەتۈر ساناق نۆلگە يېتىپ يوشۇرۇنغاندىن كېيىن `120ms` ساقلاپ ئاندىن `MediaRecorder.start(250)` نى قوزغىتىدۇ؛ بۇ ئارقىلىق تەتۈر ساناق قاتلىمىنىڭ سىننىڭ بىرىنچى كادىرىغا چۈشۈپ قېلىشىنىڭ ئالدى ئېلىنىدۇ.

### 2.3 Electron كۆزنەك ھالەتلىرى ۋە `F10` سىستېما تېزلەتمىسى
- **IPC قاناللىرى (`electron/preload.cjs` + `src/types/desktop.d.ts`):**
  - `proscreen:set-window-mode`:
    - `'compact'` — `860×280`، ئېكران ئوتتۇرىسىدا، `alwaysOnTop: true`.
    - `'recording-compact'` — `680×104`، ئېكراننىڭ يۇقىرىقى ئوتتۇرىسىدا، `alwaysOnTop: true` (سىنغا ئېلىش جەريانىدا ئېكراننى توسمايدۇ).
    - `'expanded'` — `1440×900` (ئېكران چوڭلۇقىغا ماسلىشىدۇ)، `alwaysOnTop: false`.
  - `globalShortcut.register('F10', ...)`: باشقا پروگراممىلار ئۈستىدە ئىشلەۋاتقان تەقدىردىمۇ `F10` باسقاندا `proscreen:global-stop-recording` سىگنالىنى ئەۋەتىپ سىننى دەرھال توختىتىپ ساقلايدۇ، ھەمدە `will-quit` دا تېزلەتمىنى پاكىز بىكار قىلىدۇ.
  - `webPreferences.backgroundThrottling: false`: كۆزنەك فوكۇستىن چىققاندا `requestAnimationFrame` ۋە `MediaRecorder` نىڭ ئاستىلاپ قېلىشىنىڭ ئالدىنى ئالىدۇ.

### 2.4 مەخسۇس ئەپ سىنبەلگىسى (App Icon Assets)
- `public/app-icon.png` (`256×256` PNG) — توركۆرگۈچ Favicon، `TopBar`، `CompactStudioBar`، `AboutModal`.
- `electron/icon.png` (`512×512` PNG) — Electron `BrowserWindow` ۋە ۋەزىپە بالدىقى سىنبەلگىسى.
- `build/icon.ico` (كۆپ ئۆلچەملىك `256/128/64/48/32/16` ICO) + `build/icon.png` — `electron-builder.yml` ئارقىلىق Windows `Setup.exe` قاچىلىغۇچ ۋە قوزغىتىش ھۆججىتىگە بىرىكتۈرۈلىدۇ.

---

## 3. ئىلگىرىكى يادرولۇق مودۇللار (`v1.0.0` – `v1.1.0`)

- **دائىرە تاللاپ سىنغا ئېلىش (`CaptureRegion`):** `0..1` نورماللاشتۇرۇلغان كوئوردىنات، `computeRegionCropRect()` ئارقىلىق دەل پىكسېل كېسىش، `Free / 16:9 / 9:16 / 4:3 / 1:1` نىسبەتلىرى.
- **چىقىرىش نىسبىتى (`resolveCanvasDimensions`):** `16:9`، `9:16`، `1:1`، `4:3`.
- **ئۈسكۈنە تاللاش (`enumerateDevices`):** مىكروفون ۋە كامېرا تاللاش، `devicechange` ئاپتوماتىك يېڭىلاش.
- **كۇنۇپكا كۆرسەتكۈچى (Keystroke HUD):** `INPUT`/`TEXTAREA`/`contentEditable` دا مەخپىيەتلىك ئۈچۈن ئاپتوماتىك توختىتىلىدۇ.
- **ئاپتوماتىك توختىتىش (`autoStopMinutes`) ۋە بۆلەك بەلگىسى (`Alt + K` / `ClipMarker`).**
- **Electron `desktopCapturer` IPC مەنبە تاللىغۇچ (`SourcePickerModal`).**

---

## 4. بىخەتەرلىك مودېلى (Security & Privacy Model)

- كۇنۇپكا كۆرسەتكۈچى `INPUT` / `TEXTAREA` / `contentEditable` ئىچىدە ئاپتوماتىك ئېتىلىدۇ.
- Electron دا `contextIsolation: true`، `nodeIntegration: false`، بارلىق سىرتقى URL ۋە يېڭى كۆزنەكلەر چەكلەنگەن؛ `globalShortcut` پروگرامما تاقالغاندا پاكىز بىكار قىلىنىدۇ.
- %100 تورسىز، نۆل سىرتقا ئۇلىنىش، خىتاي API/CDN/AI مودېللىرى نۆل.
